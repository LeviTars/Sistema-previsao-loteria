import os
import pandas as pd
import psycopg2
from psycopg2 import extras
from dotenv import load_dotenv
import json
import numpy as np
from scipy.stats import poisson
from urllib.parse import urlparse, parse_qs

# Load environment variables
load_dotenv(os.path.join(os.path.dirname(__file__), '../.env'))

DATABASE_URL = os.getenv('DATABASE_URL')

def calculate_cycle_stats(draws_series, total_numbers, number):
    """Calcula a média de atraso (ciclo) para um número específico."""
    appearances = []
    # Reverse to process from oldest to newest
    reversed_draws = list(reversed(draws_series))
    for i, draw in enumerate(reversed_draws):
        if number in draw:
            appearances.append(i)
    
    if not appearances:
        return {"avgCycle": 0, "currentGap": len(draws_series), "cycleVolatility": 0}
    
    if len(appearances) < 2:
        return {"avgCycle": 0, "currentGap": len(draws_series) - 1 - appearances[-1], "cycleVolatility": 0}
    
    gaps = np.diff(appearances)
    avg_cycle = float(np.mean(gaps))
    current_gap = len(draws_series) - 1 - appearances[-1]
    
    return {
        "avgCycle": round(avg_cycle, 2),
        "currentGap": int(current_gap),
        "cycleVolatility": round(float(np.std(gaps)), 2)
    }

def run_analysis():
    print("Starting advanced mathematical analysis...")
    
    # Parse DATABASE_URL to get clean URL and schema
    parsed_url = urlparse(DATABASE_URL)
    query_params = parse_qs(parsed_url.query)
    schema = query_params.get('schema', ['public'])[0]
    
    # Remove query params for psycopg2
    clean_db_url = DATABASE_URL.split('?')[0]

    try:
        conn = psycopg2.connect(clean_db_url)
        cur = conn.cursor(cursor_factory=extras.RealDictCursor)
        
        # Set search path to current schema
        cur.execute(f"SET search_path TO {schema}")

        print(f"Using schema: {schema}")
        cur.execute("SELECT id, name, \"totalNumbers\" FROM lottery_info")
        lotteries = cur.fetchall()

        for lottery in lotteries:
            print(f"--- Analyzing {lottery['name']} with heavy math ---")
            
            cur.execute("SELECT numbers, \"contestNumber\" FROM lottery_draws WHERE \"lotteryId\" = %s ORDER BY \"contestNumber\" DESC", (lottery['id'],))
            draws_data = cur.fetchall()
            
            if not draws_data:
                continue

            # Convert to list of lists for cycle calculation
            draws_list = [d['numbers'] for d in draws_data]
            df = pd.DataFrame(draws_data)
            total_draws = len(df)
            
            # Individual Number Analysis
            all_numbers_flat = [num for sublist in df['numbers'] for num in sublist]
            freq_counts = pd.Series(all_numbers_flat).value_counts()
            
            # Global Lottery Stats (for sum distribution)
            all_sums = [sum(nums) for nums in df['numbers']]
            
            # Pairings analysis (Top 20 pairs)
            pair_counts = {}
            for nums in df['numbers']:
                nums.sort()
                for i in range(len(nums)):
                    for j in range(i+1, len(nums)):
                        pair = tuple(sorted((nums[i], nums[j])))
                        pair_counts[pair] = pair_counts.get(pair, 0) + 1
            
            top_pairs = sorted(pair_counts.items(), key=lambda x: x[1], reverse=True)[:20]
            top_pairs_formatted = [{"numbers": list(p[0]), "count": p[1]} for p in top_pairs]

            # Update database for each number
            # We use the configured totalNumbers for the lottery
            total_range = lottery['totalNumbers']
            
            for num in range(1, total_range + 1):
                num_freq = int(freq_counts.get(num, 0))
                
                # Math: Poisson Probability
                actual_lambda = num_freq / total_draws if total_draws > 0 else 0
                poisson_prob = float(poisson.pmf(1, actual_lambda)) if actual_lambda > 0 else 0
                
                # Math: Cycle Stats
                cycle_data = calculate_cycle_stats(draws_list, total_range, num)
                
                # Math: Trend Score (Last 20 vs historical)
                recent_df = df.head(20)
                recent_f = sum(1 for nums in recent_df['numbers'] if num in nums)
                historical_avg = num_freq / total_draws if total_draws > 0 else 0
                recent_avg = recent_f / 20 if len(recent_df) > 0 else 0
                trend_score = round(recent_avg / historical_avg, 2) if historical_avg > 0 else 1.0

                advanced_data = {
                    "trendScore": trend_score,
                    "poissonProb": round(poisson_prob * 100, 2),
                    "avgCycle": cycle_data["avgCycle"],
                    "currentGap": cycle_data["currentGap"],
                    "cycleVolatility": cycle_data["cycleVolatility"],
                    "topPairings": [p for p in top_pairs_formatted if num in p["numbers"]],
                    "expectedFreq": round(total_draws * (len(draws_list[0]) / total_range), 2)
                }

                cur.execute(f"""
                    UPDATE {schema}.lottery_number_stats 
                    SET "advancedData" = %s, frequency = %s, delay = %s
                    WHERE "lotteryId" = %s AND "number" = %s
                """, (json.dumps(advanced_data), num_freq, cycle_data["currentGap"], lottery['id'], num))
                
                if num % 10 == 0:
                    print(f"  Processed {num} numbers...")

        conn.commit()
        cur.close()
        conn.close()
        print("Advanced analysis completed successfully.")

    except Exception as e:
        print(f"Error during math analysis: {e}")

if __name__ == "__main__":
    run_analysis()
