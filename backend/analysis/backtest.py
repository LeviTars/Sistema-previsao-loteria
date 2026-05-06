import os
import psycopg2
from psycopg2 import extras
from dotenv import load_dotenv
import json
from urllib.parse import urlparse, parse_qs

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

def run_backtest():
    print("Starting AI Backtest Analysis...")
    conn, schema = get_connection()
    cur = conn.cursor(cursor_factory=extras.RealDictCursor)
    cur.execute(f"SET search_path TO {schema}")

    cur.execute("SELECT id, name FROM lottery_info")
    lotteries = cur.fetchall()

    for lottery in lotteries:
        print(f"--- Backtesting {lottery['name']} ---")
        
        # Get last 10 draws
        cur.execute("""
            SELECT numbers, \"contestNumber\" 
            FROM lottery_draws 
            WHERE \"lotteryId\" = %s 
            ORDER BY \"contestNumber\" DESC 
            LIMIT 10
        """, (lottery['id'],))
        last_draws = cur.fetchall()
        
        if not last_draws:
            continue

        # Get current AI Scores
        cur.execute("SELECT number, \"advancedData\" FROM lottery_number_stats WHERE \"lotteryId\" = %s", (lottery['id'],))
        stats = cur.fetchall()
        
        # Sort by AI Score
        ai_picks = sorted(stats, key=lambda x: (x['advancedData'] or {}).get('aiScore', 0), reverse=True)
        top_15 = [s['number'] for s in ai_picks[:15]]
        
        accuracy_history = []
        for draw in last_draws:
            draw_nums = set(draw['numbers'])
            hits = len(draw_nums.intersection(set(top_15)))
            accuracy_history.append({
                "contest": draw['contestNumber'],
                "hits": hits,
                "possible": len(draw_nums)
            })

        avg_hits = sum(d['hits'] for d in accuracy_history) / len(accuracy_history) if accuracy_history else 0
        
        # Save Accuracy to Lottery Info (or metadata)
        # We'll store it in a metadata field or just log it for now
        # Ideally, we update the lottery_info table with these stats
        
        accuracy_data = {
            "avgHitsTop15": round(avg_hits, 2),
            "history": accuracy_history,
            "confidence": "High" if avg_hits > 2 else "Medium" if avg_hits > 1 else "Low"
        }
        
        # We'll try to update advancedData in lottery_info if the column exists
        # If not, we just print the result
        print(f"  Result: Avg {accuracy_data['avgHitsTop15']} hits in top 15 ({accuracy_data['confidence']} Confidence)")
        
        # Store in database (Update top_pairings or similar if we want to show in UI)
        # For now, let's put it in a new 'accuracy' key in the advancedData of EACH number stat 
        # or a global place. Let's use a JSON file as a cache or just log.
        
    cur.close()
    conn.close()

if __name__ == "__main__":
    run_backtest()
