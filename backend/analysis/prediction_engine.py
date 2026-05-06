import os
import pandas as pd
import psycopg2
from psycopg2 import extras
from dotenv import load_dotenv
import json
import numpy as np
from urllib.parse import urlparse, parse_qs

# Try to import XGBoost, fallback to RandomForest if not available
try:
    from xgboost import XGBClassifier
    HAS_XGB = True
except ImportError:
    from sklearn.ensemble import RandomForestClassifier
    HAS_XGB = False

# Load environment variables
load_dotenv(os.path.join(os.path.dirname(__file__), '../.env'))
DATABASE_URL = os.getenv('DATABASE_URL')

def get_connection():
    parsed_url = urlparse(DATABASE_URL)
    query_params = parse_qs(parsed_url.query)
    schema = query_params.get('schema', ['public'])[0]
    clean_db_url = DATABASE_URL.split('?')[0]
    conn = psycopg2.connect(clean_db_url)
    return conn, schema

def train_and_predict():
    print(f"Starting AI Prediction Engine ({'XGBoost' if HAS_XGB else 'RandomForest'})...")
    conn, schema = get_connection()
    cur = conn.cursor(cursor_factory=extras.RealDictCursor)
    cur.execute(f"SET search_path TO {schema}")

    # 1. Get all lotteries
    cur.execute("SELECT id, name, \"totalNumbers\" FROM lottery_info")
    lotteries = cur.fetchall()

    for lottery in lotteries:
        print(f"--- Training AI for {lottery['name']} ---")
        
        # 2. Get all draws
        cur.execute("SELECT numbers, \"contestNumber\" FROM lottery_draws WHERE \"lotteryId\" = %s ORDER BY \"contestNumber\" ASC", (lottery['id'],))
        draws_data = cur.fetchall()
        
        if len(draws_data) < 10:
            print(f"  Skipping {lottery['name']}: Not enough data for training.")
            continue

        # 3. Get Advanced Stats for features
        cur.execute("SELECT number, \"advancedData\" FROM lottery_number_stats WHERE \"lotteryId\" = %s", (lottery['id'],))
        stats_data = {s['number']: s['advancedData'] for s in cur.fetchall()}

        # Build training set
        X = []
        y = []
        
        draws_list = [set(d['numbers']) for d in draws_data]
        total_contests = len(draws_list)
        
        # Training window: we look at past states to predict the "next" draw
        # To make it robust, we'll use a sliding window
        for i in range(max(0, total_contests - 50), total_contests - 1):
            next_draw = draws_list[i+1]
            
            for num in range(1, lottery['totalNumbers'] + 1):
                # Features from that point in time (simplified for demo, 
                # but ideally we'd re-calculate stats for each point.
                # For now we use the latest stats mixed with point-in-time gap)
                
                # Dynamic Point-in-time gap
                last_seen = -1
                for j in range(i, -1, -1):
                    if num in draws_list[j]:
                        last_seen = j
                        break
                gap = i - last_seen if last_seen != -1 else i
                
                # Fetch static-ish features from heavy_analysis
                adv = stats_data.get(num, {})
                trend = adv.get('trendScore', 1.0)
                poisson = adv.get('poissonProb', 0.0)
                volatility = adv.get('cycleVolatility', 0.0)
                
                feat = [gap, trend, poisson, volatility, num % 2]
                X.append(feat)
                y.append(1 if num in next_draw else 0)

        # 4. Train Model
        probs = []
        if len(X) >= 20:
            if HAS_XGB:
                model = XGBClassifier(
                    n_estimators=100, 
                    max_depth=5, 
                    learning_rate=0.1, 
                    random_state=42,
                    verbosity=0,
                    use_label_encoder=False
                )
            else:
                model = RandomForestClassifier(n_estimators=100, max_depth=8, random_state=42)
            
            model.fit(np.array(X), np.array(y))

            # 5. Predict for current state
            X_now = []
            for num in range(1, lottery['totalNumbers'] + 1):
                last_seen = -1
                for j in range(total_contests-1, -1, -1):
                    if num in draws_list[j]:
                        last_seen = j
                        break
                gap = total_contests - last_seen if last_seen != -1 else total_contests
                
                adv = stats_data.get(num, {})
                X_now.append([
                    gap, 
                    adv.get('trendScore', 1.0), 
                    adv.get('poissonProb', 0.0), 
                    adv.get('cycleVolatility', 0.0), 
                    num % 2
                ])
            
            # Get probability of being 1 (selected)
            probs = model.predict_proba(np.array(X_now))[:, 1]
            
            # Normalize scores to 0-100 scale
            max_p = max(probs) if len(probs) > 0 and max(probs) > 0 else 1
            scores = [(p / max_p) * 100 for p in probs]
        else:
            print("  Insufficient feature variance. Keeping old scores.")
            continue

        # 6. Update Database
        for idx, score in enumerate(scores):
            num = idx + 1
            ai_score = round(float(score), 2)
            
            adv_data = stats_data.get(num, {}) or {}
            adv_data['aiScore'] = ai_score
            
            cur.execute("UPDATE lottery_number_stats SET \"advancedData\" = %s WHERE \"lotteryId\" = %s AND \"number\" = %s", 
                       (json.dumps(adv_data), lottery['id'], num))

        print(f"  AI scores updated for {lottery['name']}.")
        conn.commit()

    cur.close()
    conn.close()

if __name__ == "__main__":
    train_and_predict()
