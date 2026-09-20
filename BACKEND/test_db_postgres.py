"""Test script for verifying PostgreSQL database integration in BACKEND."""
import os
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(BACKEND_DIR))

from models.database import is_postgres, get_db_connection, DBWrapper, init_db

def test_db():
    db_url = os.getenv("DATABASE_URL", "not set")
    print(f"DATABASE_URL: {db_url}")
    print(f"is_postgres(): {is_postgres()}")

    print("\nRunning init_db()...")
    init_db()

    print("\nOpening connection and inserting test complaint...")
    conn, is_pg = get_db_connection()
    db = DBWrapper(conn, is_pg=is_pg)
    
    test_id = "CMP-POSTGRES-TEST-1"
    db.execute("DELETE FROM complaints WHERE id = ?", (test_id,))
    db.execute(
        """INSERT INTO complaints (id, user_id, title, description, category, confidence, priority, department, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (test_id, "user-pg", "PostgreSQL Test Complaint", "Testing PostgreSQL insert and fetch", "Technical Support", 0.95, "High", "IT Support", "Pending")
    )
    db.commit()

    print("\nFetching test complaint from database...")
    row = db.execute("SELECT * FROM complaints WHERE id = ?", (test_id,)).fetchone()
    print(f"Fetched Row: {row}")
    assert row is not None
    assert row["id"] == test_id
    assert row["category"] == "Technical Support"

    db.close()
    print("\nDatabase Test PASSED SUCCESSFULLY!")

if __name__ == "__main__":
    test_db()
