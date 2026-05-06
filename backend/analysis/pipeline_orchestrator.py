import subprocess
import sys
import os
import psycopg2
from dotenv import load_dotenv
from urllib.parse import urlparse, parse_qs

# Load environment variables
load_dotenv(os.path.join(os.path.dirname(__file__), '../.env'))
DATABASE_URL = os.getenv('DATABASE_URL')

def check_db():
    print("[Pipeline] Checking database connection...")
    try:
        parsed_url = urlparse(DATABASE_URL)
        clean_db_url = DATABASE_URL.split('?')[0]
        conn = psycopg2.connect(clean_db_url)
        conn.close()
        print("[Pipeline] Database connection OK.")
        return True
    except Exception as e:
        print(f"[Pipeline] CRITICAL: Database connection failed: {e}")
        return False

def run_script(script_name):
    print(f"[Pipeline] Running {script_name}...")
    try:
        # Use sys.executable to use the same python interpreter
        result = subprocess.run([sys.executable, script_name], 
                              cwd=os.path.dirname(__file__),
                              capture_output=True, 
                              text=True)
        if result.returncode == 0:
            print(f"[Pipeline] {script_name} completed successfully.")
            # Print only summary/last lines if it's too long
            lines = result.stdout.splitlines()
            for line in lines[-5:]:
                print(f"  {line}")
        else:
            print(f"[Pipeline] ERROR in {script_name}:")
            print(result.stderr)
            return False
        return True
    except Exception as e:
        print(f"[Pipeline] Exception running {script_name}: {e}")
        return False

def main():
    print("=== Lottery Intelligence Pipeline ===")
    
    if not check_db():
        sys.exit(1)

    scripts = [
        "heavy_analysis.py",
        "prediction_engine.py",
        "backtest.py"
    ]

    for script in scripts:
        script_path = os.path.join(os.path.dirname(__file__), script)
        if os.path.exists(script_path):
            if not run_script(script_path):
                print(f"[Pipeline] Aborting due to error in {script}")
                sys.exit(1)
        else:
            print(f"[Pipeline] Skipping {script} (not found)")

    print("=== Pipeline Finished Successfully ===")

if __name__ == "__main__":
    main()
