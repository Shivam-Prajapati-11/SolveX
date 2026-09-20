"""Setup and seed tables directly in Supabase PostgreSQL database.

Usage:
    python BACKEND/setup_supabase.py --url "postgresql://postgres:YOUR_PASSWORD@db.zucnawxgiruurzhlfhtz.supabase.co:5432/postgres?sslmode=require"
    OR
    python BACKEND/setup_supabase.py  (reads DATABASE_URL from BACKEND/.env)
"""

import os
import sys
import argparse
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(BACKEND_DIR))

try:
    from dotenv import load_dotenv
    load_dotenv(BACKEND_DIR / ".env")
except ImportError:
    pass

import psycopg2
import psycopg2.extras

SCHEMA_FILE = BACKEND_DIR / "supabase_schema.sql"

def main():
    parser = argparse.ArgumentParser(description="Setup Supabase Database Schema & Data")
    parser.add_argument("--url", default=os.getenv("DATABASE_URL", ""), help="Supabase PostgreSQL connection string")
    args = parser.parse_args()

    db_url = args.url.strip()
    if not db_url:
        print("[Error] No DATABASE_URL provided.")
        print("Please pass --url or set DATABASE_URL in BACKEND/.env")
        print("\nExample:")
        print("  python BACKEND/setup_supabase.py --url \"postgresql://postgres:YOUR_PASSWORD@db.zucnawxgiruurzhlfhtz.supabase.co:5432/postgres?sslmode=require\"")
        sys.exit(1)

    if ("supabase.co" in db_url or "pooler.supabase.com" in db_url) and "sslmode=" not in db_url:
        sep = "&" if "?" in db_url else "?"
        db_url = f"{db_url}{sep}sslmode=require"

    print(f"Connecting to Supabase PostgreSQL at {db_url.split('@')[-1]}...")
    try:
        conn = psycopg2.connect(db_url)
        conn.autocommit = True
        cursor = conn.cursor()
        print("Successfully connected to Supabase PostgreSQL!")
    except Exception as exc:
        print(f"[Connection Error]: {exc}")
        sys.exit(1)

    print(f"\nReading schema and seed data from {SCHEMA_FILE.name}...")
    with open(SCHEMA_FILE, "r", encoding="utf-8") as f:
        sql_content = f.read()

    print("Executing SQL schema creation and data seeding...")
    try:
        cursor.execute(sql_content)
        print("Schema and initial data created successfully!")
    except Exception as exc:
        print(f"[Execution Error]: {exc}")
        sys.exit(1)

    print("\n--- Verifying Tables and Rows in Supabase ---")
    tables = ["users", "categories", "complaints", "predictions", "notifications"]
    for table in tables:
        try:
            cursor.execute(f"SELECT COUNT(*) FROM public.{table};")
            count = cursor.fetchone()[0]
            print(f"  Table public.{table:14} -> {count} rows")
        except Exception as e:
            print(f"  Table public.{table:14} -> error: {e}")

    cursor.close()
    conn.close()
    print("\nSupabase setup is COMPLETE! Your backend can now fetch and store data directly in Supabase.")

if __name__ == "__main__":
    main()
