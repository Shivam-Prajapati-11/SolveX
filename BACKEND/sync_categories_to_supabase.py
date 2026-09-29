"""Synchronize ML model categories to Supabase PostgreSQL database.

This script ensures that any changes, new categories, or updates from the ML model
are automatically updated and synchronized into the Supabase 'categories' table.

Usage:
    python BACKEND/sync_categories_to_supabase.py
    OR
    python BACKEND/sync_categories_to_supabase.py --url "postgresql://postgres:PASSWORD@db.zucnawxgiruurzhlfhtz.supabase.co:5432/postgres?sslmode=require"
"""

from __future__ import annotations

import os
import sys
import json
import argparse
from pathlib import Path
from typing import List, Dict, Any

BACKEND_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = BACKEND_DIR.parent
sys.path.insert(0, str(BACKEND_DIR))

try:
    from dotenv import load_dotenv
    load_dotenv(BACKEND_DIR / ".env")
except ImportError:
    pass

from models.database import DEFAULT_ML_CATEGORIES, get_database_url
from utils.predictor import PRIORITY_MAP, DEPARTMENT_MAP

try:
    import psycopg2
    import psycopg2.extras
    _PSYCOPG2 = True
except ImportError:
    _PSYCOPG2 = False


def load_ml_categories() -> List[Dict[str, Any]]:
    """Load categories from ML metadata if present, or fallback to DEFAULT_ML_CATEGORIES."""
    metadata_path = PROJECT_ROOT / "ML" / "outputs" / "model_metadata.json"
    
    categories = []
    if metadata_path.exists():
        try:
            with open(metadata_path, "r", encoding="utf-8") as f:
                data = json.load(f)
                ml_cat_names = data.get("categories", [])
                if ml_cat_names:
                    print(f"[Sync] Loaded {len(ml_cat_names)} categories from {metadata_path.name}")
                    for idx, name in enumerate(ml_cat_names, 1):
                        prio = PRIORITY_MAP.get(name, "Medium")
                        dept = DEPARTMENT_MAP.get(name, "General")
                        desc = f"{name} related customer issue or review"
                        # Look up richer description from DEFAULT_ML_CATEGORIES if available
                        match_def = next((c for c in DEFAULT_ML_CATEGORIES if c["name"] == name), None)
                        if match_def:
                            desc = match_def.get("description", desc)
                            prio = match_def.get("priority", prio)
                            dept = match_def.get("department", dept)
                            cat_id = match_def.get("id", f"cat-{idx}")
                        else:
                            cat_id = f"cat-{idx}"

                        categories.append({
                            "id": cat_id,
                            "name": name,
                            "description": desc,
                            "priority": prio,
                            "department": dept
                        })
                    return categories
        except Exception as e:
            print(f"[Sync] Warning loading metadata: {e}")

    print(f"[Sync] Using default catalog of {len(DEFAULT_ML_CATEGORIES)} categories")
    return DEFAULT_ML_CATEGORIES


def sync_to_supabase(db_url: str, categories: List[Dict[str, Any]]) -> bool:
    """Upsert categories into Supabase PostgreSQL."""
    if not _PSYCOPG2:
        print("[Error] psycopg2 is not installed. Please run: pip install psycopg2-binary")
        return False

    if ("supabase.co" in db_url or "pooler.supabase.com" in db_url) and "sslmode=" not in db_url:
        sep = "&" if "?" in db_url else "?"
        db_url = f"{db_url}{sep}sslmode=require"

    print(f"Connecting to Supabase at {db_url.split('@')[-1]}...")
    try:
        conn = psycopg2.connect(db_url)
        conn.autocommit = True
        cursor = conn.cursor()
    except Exception as err:
        print(f"[Error] Failed connecting to Supabase: {err}")
        return False

    try:
        # 1. Ensure table exists
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS public.categories (
                id VARCHAR(64) PRIMARY KEY,
                name VARCHAR(100) UNIQUE NOT NULL,
                description TEXT,
                priority VARCHAR(50) DEFAULT 'Medium',
                department VARCHAR(100) DEFAULT 'General'
            );
        """)

        # 2. Upsert each category
        upsert_query = """
            INSERT INTO public.categories (id, name, description, priority, department)
            VALUES (%s, %s, %s, %s, %s)
            ON CONFLICT (name) DO UPDATE SET
                description = EXCLUDED.description,
                priority = EXCLUDED.priority,
                department = EXCLUDED.department;
        """

        for cat in categories:
            cursor.execute(upsert_query, (
                cat["id"],
                cat["name"],
                cat["description"],
                cat["priority"],
                cat["department"]
            ))

        # 3. Query total count
        cursor.execute("SELECT COUNT(*) FROM public.categories;")
        total_count = cursor.fetchone()[0]
        print(f"[Success] Synchronized {len(categories)} categories into Supabase! Total in table: {total_count}")

        # List sample categories in DB
        cursor.execute("SELECT id, name, priority, department FROM public.categories ORDER BY id LIMIT 10;")
        rows = cursor.fetchall()
        print("\n--- Preview of Categories in Supabase ---")
        for r in rows:
            print(f"  [{r[0]}] {r[1]:<28} | Priority: {r[2]:<6} | Dept: {r[3]}")
        if total_count > 10:
            print(f"  ... and {total_count - 10} more categories")

        cursor.close()
        conn.close()
        return True
    except Exception as exc:
        print(f"[Execution Error] Failed syncing categories: {exc}")
        return False


def main():
    parser = argparse.ArgumentParser(description="Sync ML categories to Supabase")
    parser.add_argument("--url", default="", help="Supabase connection string (overrides DATABASE_URL)")
    args = parser.parse_args()

    db_url = args.url.strip() or get_database_url()
    categories = load_ml_categories()

    if not db_url:
        print("[Info] No Supabase DATABASE_URL specified. Syncing with local SQLite fallback...")
        from models.database import init_db
        init_db()
        print("[Success] Synchronized categories into local database.")
        print("\nTo sync directly with Supabase, run:")
        print("  python BACKEND/sync_categories_to_supabase.py --url \"postgresql://postgres:PASSWORD@db.zucnawxgiruurzhlfhtz.supabase.co:5432/postgres?sslmode=require\"")
        return

    sync_to_supabase(db_url, categories)


if __name__ == "__main__":
    main()
