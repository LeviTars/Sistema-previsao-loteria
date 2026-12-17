import json
import math
import os
from urllib.parse import parse_qs, urlparse

import numpy as np
import psycopg2
from dotenv import load_dotenv
from psycopg2 import extras


load_dotenv(os.path.join(os.path.dirname(__file__), "../.env"))
DATABASE_URL = os.getenv("DATABASE_URL")


def cycle_stats(draws_oldest_first, number):
    appearances = [index for index, draw in enumerate(draws_oldest_first) if number in draw]
    if not appearances:
        return {"average": None, "currentGap": len(draws_oldest_first), "volatility": None}
    current_gap = len(draws_oldest_first) - 1 - appearances[-1]
    if len(appearances) < 2:
        return {"average": None, "currentGap": current_gap, "volatility": None}
    gaps = np.diff(appearances)
    return {
        "average": round(float(np.mean(gaps)), 2),
        "currentGap": int(current_gap),
        "volatility": round(float(np.std(gaps)), 2),
    }


def run_analysis():
    if not DATABASE_URL:
        raise RuntimeError("DATABASE_URL is not configured")
    schema = parse_qs(urlparse(DATABASE_URL).query).get("schema", ["public"])[0]
    connection = psycopg2.connect(DATABASE_URL.split("?")[0])
    cursor = connection.cursor(cursor_factory=extras.RealDictCursor)
    cursor.execute(f'SET search_path TO "{schema}"')
    cursor.execute('SELECT id, name, "totalNumbers", config FROM lottery_info')

    for lottery in cursor.fetchall():
        config = lottery["config"] or {}
        if config.get("predictive") is False:
            print(f"Skipping unsupported statistics for {lottery['name']}.")
            continue
        cursor.execute(
            'SELECT numbers FROM lottery_draws WHERE "lotteryId" = %s ORDER BY "contestNumber" ASC',
            (lottery["id"],),
        )
        draws = [set(row["numbers"]) for row in cursor.fetchall()]
        if not draws:
            continue

        total_draws = len(draws)
        number_min = int(config.get("numberMin", 1))
        number_max = int(config.get("numberMax", lottery["totalNumbers"]))
        observed_draw_size = float(np.mean([len(draw) for draw in draws]))
        expected_rate = observed_draw_size / (number_max - number_min + 1)
        recent = draws[-min(20, total_draws):]

        cursor.execute(
            'SELECT number, "advancedData" FROM lottery_number_stats WHERE "lotteryId" = %s',
            (lottery["id"],),
        )
        existing = {row["number"]: row["advancedData"] or {} for row in cursor.fetchall()}

        for number in range(number_min, number_max + 1):
            frequency = sum(number in draw for draw in draws)
            historical_rate = frequency / total_draws
            recent_rate = sum(number in draw for draw in recent) / len(recent)
            variance = total_draws * expected_rate * (1 - expected_rate)
            deviation_z = (frequency - total_draws * expected_rate) / math.sqrt(variance) if variance else 0.0
            cycles = cycle_stats(draws, number)
            advanced = existing.get(number, {})
            advanced.update(
                {
                    "sampleSize": total_draws,
                    "historicalRate": round(historical_rate, 6),
                    "recentRate": round(recent_rate, 6),
                    "expectedRate": round(expected_rate, 6),
                    "frequencyDeviationZ": round(deviation_z, 4),
                    "trendRatio": round(recent_rate / historical_rate, 4) if historical_rate else None,
                    "avgCycle": cycles["average"],
                    "currentGap": cycles["currentGap"],
                    "cycleVolatility": cycles["volatility"],
                }
            )
            advanced.pop("poissonProb", None)
            advanced.pop("trendScore", None)
            cursor.execute(
                'UPDATE lottery_number_stats SET "advancedData" = %s, frequency = %s, delay = %s '
                'WHERE "lotteryId" = %s AND number = %s',
                (json.dumps(advanced), frequency, cycles["currentGap"], lottery["id"], number),
            )
        print(f"Analyzed {lottery['name']}: {total_draws} contests.")

    connection.commit()
    cursor.close()
    connection.close()


if __name__ == "__main__":
    run_analysis()
