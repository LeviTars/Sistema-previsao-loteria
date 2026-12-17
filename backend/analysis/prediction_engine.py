import json
import os
from datetime import datetime, timezone
from urllib.parse import parse_qs, urlparse

import numpy as np
import psycopg2
from dotenv import load_dotenv
from psycopg2 import extras
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import brier_score_loss


load_dotenv(os.path.join(os.path.dirname(__file__), "../.env"))
DATABASE_URL = os.getenv("DATABASE_URL")
MINIMUM_DRAWS = 100
WARMUP_DRAWS = 30


def get_connection():
    if not DATABASE_URL:
        raise RuntimeError("DATABASE_URL is not configured")
    parsed_url = urlparse(DATABASE_URL)
    schema = parse_qs(parsed_url.query).get("schema", ["public"])[0]
    return psycopg2.connect(DATABASE_URL.split("?")[0]), schema


def feature_vector(number, target_index, counts, last_seen, draws):
    previous_index = last_seen.get(number)
    gap = target_index if previous_index is None else target_index - previous_index - 1
    lifetime_rate = counts.get(number, 0) / target_index
    recent_10 = sum(number in draw for draw in draws[max(0, target_index - 10):target_index])
    recent_30 = sum(number in draw for draw in draws[max(0, target_index - 30):target_index])
    rate_10 = recent_10 / min(10, target_index)
    rate_30 = recent_30 / min(30, target_index)
    return [gap, lifetime_rate, rate_10, rate_30, rate_10 - rate_30]


def build_dataset(draws, numbers):
    features, labels, target_indexes = [], [], []
    counts = {number: 0 for number in numbers}
    last_seen = {}

    for index, draw in enumerate(draws[:WARMUP_DRAWS]):
        for number in draw:
            counts[number] = counts.get(number, 0) + 1
            last_seen[number] = index

    for target_index in range(WARMUP_DRAWS, len(draws)):
        target = draws[target_index]
        for number in numbers:
            features.append(feature_vector(number, target_index, counts, last_seen, draws))
            labels.append(1 if number in target else 0)
            target_indexes.append(target_index)
        for number in target:
            counts[number] = counts.get(number, 0) + 1
            last_seen[number] = target_index

    current_features = [
        feature_vector(number, len(draws), counts, last_seen, draws)
        for number in numbers
    ]
    return np.asarray(features), np.asarray(labels), np.asarray(target_indexes), np.asarray(current_features)


def create_model():
    return RandomForestClassifier(
        n_estimators=200,
        max_depth=6,
        min_samples_leaf=20,
        random_state=42,
        n_jobs=-1,
    )


def train_and_predict():
    print("Starting leakage-safe prediction validation...")
    connection, schema = get_connection()
    cursor = connection.cursor(cursor_factory=extras.RealDictCursor)
    cursor.execute(f'SET search_path TO "{schema}"')
    cursor.execute('SELECT id, name, "totalNumbers", config FROM lottery_info')

    for lottery in cursor.fetchall():
        config = lottery["config"] or {}
        if config.get("predictive") is False:
            print(f"  Skipping {lottery['name']}: unsupported prediction format.")
            continue

        cursor.execute(
            'SELECT numbers FROM lottery_draws WHERE "lotteryId" = %s ORDER BY "contestNumber" ASC',
            (lottery["id"],),
        )
        draws = [set(row["numbers"]) for row in cursor.fetchall()]
        if len(draws) < MINIMUM_DRAWS:
            print(f"  Skipping {lottery['name']}: {len(draws)}/{MINIMUM_DRAWS} draws.")
            continue

        number_min = int(config.get("numberMin", 1))
        number_max = int(config.get("numberMax", lottery["totalNumbers"]))
        numbers = list(range(number_min, number_max + 1))
        x_values, labels, groups, current_features = build_dataset(draws, numbers)
        split_draw = WARMUP_DRAWS + int((len(draws) - WARMUP_DRAWS) * 0.8)
        train_mask, test_mask = groups < split_draw, groups >= split_draw

        if len(np.unique(labels[train_mask])) < 2 or not np.any(test_mask):
            print(f"  Skipping {lottery['name']}: insufficient target variance.")
            continue

        model = create_model()
        model.fit(x_values[train_mask], labels[train_mask])
        model_probabilities = model.predict_proba(x_values[test_mask])[:, 1]
        baseline_probability = float(np.mean(labels[train_mask]))
        baseline_probabilities = np.full(np.sum(test_mask), baseline_probability)
        model_brier = float(brier_score_loss(labels[test_mask], model_probabilities))
        baseline_brier = float(brier_score_loss(labels[test_mask], baseline_probabilities))
        relative_improvement = (baseline_brier - model_brier) / baseline_brier if baseline_brier else 0.0
        test_draws = len(set(groups[test_mask].tolist()))
        validated = test_draws >= 20 and relative_improvement >= 0.01

        quality = {
            "validated": validated,
            "metric": "brier_score",
            "modelBrier": round(model_brier, 6),
            "baselineBrier": round(baseline_brier, 6),
            "relativeImprovement": round(relative_improvement, 6),
            "trainDraws": split_draw,
            "testDraws": test_draws,
            "evaluatedAt": datetime.now(timezone.utc).isoformat(),
        }

        predictions = None
        if validated:
            final_model = create_model()
            final_model.fit(x_values, labels)
            predictions = final_model.predict_proba(current_features)[:, 1]

        cursor.execute(
            'SELECT number, "advancedData" FROM lottery_number_stats WHERE "lotteryId" = %s',
            (lottery["id"],),
        )
        existing_stats = {row["number"]: row["advancedData"] or {} for row in cursor.fetchall()}
        for index, number in enumerate(numbers):
            advanced_data = existing_stats.get(number, {})
            advanced_data["modelQuality"] = quality
            if predictions is None:
                advanced_data.pop("aiScore", None)
                advanced_data.pop("predictedProbability", None)
            else:
                probability = round(float(predictions[index]), 6)
                advanced_data["predictedProbability"] = probability
                advanced_data["aiScore"] = round(probability * 100, 2)
            cursor.execute(
                'UPDATE lottery_number_stats SET "advancedData" = %s WHERE "lotteryId" = %s AND number = %s',
                (json.dumps(advanced_data), lottery["id"], number),
            )

        connection.commit()
        status = "validated" if validated else "rejected"
        print(
            f"  {lottery['name']}: {status}; model={model_brier:.6f}, "
            f"baseline={baseline_brier:.6f}, improvement={relative_improvement:.2%}."
        )

    cursor.close()
    connection.close()


if __name__ == "__main__":
    train_and_predict()
