import os
from urllib.parse import parse_qs, urlparse

import psycopg2
from dotenv import load_dotenv
from psycopg2 import extras


load_dotenv(os.path.join(os.path.dirname(__file__), "../.env"))
DATABASE_URL = os.getenv("DATABASE_URL")


def report_validation():
    if not DATABASE_URL:
        raise RuntimeError("DATABASE_URL is not configured")
    schema = parse_qs(urlparse(DATABASE_URL).query).get("schema", ["public"])[0]
    connection = psycopg2.connect(DATABASE_URL.split("?")[0])
    cursor = connection.cursor(cursor_factory=extras.RealDictCursor)
    cursor.execute(f'SET search_path TO "{schema}"')
    cursor.execute(
        'SELECT DISTINCT ON (l.id) l.name, s."advancedData" '
        'FROM lottery_info l LEFT JOIN lottery_number_stats s ON s."lotteryId" = l.id '
        'ORDER BY l.id, s.number'
    )
    for row in cursor.fetchall():
        quality = (row["advancedData"] or {}).get("modelQuality")
        if not quality:
            print(f"{row['name']}: not evaluated")
            continue
        status = "validated" if quality.get("validated") else "rejected"
        print(
            f"{row['name']}: {status}; model={quality.get('modelBrier')}; "
            f"baseline={quality.get('baselineBrier')}; test_draws={quality.get('testDraws')}"
        )
    cursor.close()
    connection.close()


if __name__ == "__main__":
    report_validation()
