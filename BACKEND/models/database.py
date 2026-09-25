"""Unified Database connection and table initialization module.

Supports PostgreSQL via DATABASE_URL (psycopg2) with automatic fallback
to local SQLite (sqlite3) if PostgreSQL environment variable is not configured.
Provides unified query execution and row dictionaries for all API endpoints.
"""

from __future__ import annotations

import os
import sqlite3
import hashlib
import uuid
from pathlib import Path
from typing import Optional, Any, List, Dict

try:
    from dotenv import load_dotenv
    # Load .env from BACKEND/.env or root
    backend_env = Path(__file__).resolve().parent.parent / ".env"
    if backend_env.exists():
        load_dotenv(backend_env)
    else:
        load_dotenv()
except ImportError:
    pass

try:
    import psycopg2
    import psycopg2.extras
    _PSYCOPG2_AVAILABLE = True
except ImportError:
    _PSYCOPG2_AVAILABLE = False


DEFAULT_SQLITE_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), "app.db")
DB_PATH = DEFAULT_SQLITE_PATH


def get_database_url() -> str:
    """Return cleaned DATABASE_URL or empty string."""
    url = os.getenv("DATABASE_URL", "").strip()
    # If it's a Supabase URL and sslmode is not set, append sslmode=require
    if ("supabase.co" in url or "pooler.supabase.com" in url) and "sslmode=" not in url:
        sep = "&" if "?" in url else "?"
        url = f"{url}{sep}sslmode=require"
    return url


def is_postgres() -> bool:
    """Return True if DATABASE_URL points to a PostgreSQL database."""
    url = get_database_url()
    return bool(url and (url.startswith("postgresql://") or url.startswith("postgres://")))


class DBWrapper:
    """Unified wrapper around SQLite or PostgreSQL connection cursor."""

    def __init__(self, conn, is_pg: bool = False):
        self.conn = conn
        self.is_pg = is_pg
        if self.is_pg:
            self._cursor = conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor)
        else:
            self._cursor = conn.cursor()

    def _convert_sql(self, sql: str) -> str:
        """Convert SQLite parameter placeholder (?) to PostgreSQL placeholder (%s)."""
        if self.is_pg:
            return sql.replace("?", "%s")
        return sql

    def execute(self, sql: str, params: tuple = ()):
        converted_sql = self._convert_sql(sql)
        self._cursor.execute(converted_sql, params)
        return self

    def fetchone(self) -> Optional[Dict[str, Any]]:
        row = self._cursor.fetchone()
        if row is None:
            return None
        return dict(row)

    def fetchall(self) -> List[Dict[str, Any]]:
        rows = self._cursor.fetchall()
        return [dict(r) for r in rows]

    def commit(self):
        self.conn.commit()

    def close(self):
        try:
            self._cursor.close()
        except Exception:
            pass
        try:
            self.conn.close()
        except Exception:
            pass


def get_db_connection():
    """Return an active connection object for PostgreSQL or SQLite."""
    url = get_database_url()
    if is_postgres() and _PSYCOPG2_AVAILABLE:
        try:
            conn = psycopg2.connect(url)
            return conn, True
        except Exception as exc:
            print(f"[Database] PostgreSQL connection to {url.split('@')[-1] if '@' in url else 'host'} failed: {exc}. Falling back to SQLite...")
    
    conn = sqlite3.connect(DEFAULT_SQLITE_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn, False


def get_db():
    """FastAPI Dependency yielding a DBWrapper connection cursor."""
    conn, is_pg = get_db_connection()
    wrapper = DBWrapper(conn, is_pg=is_pg)
    try:
        yield wrapper
    finally:
        wrapper.close()


def init_db():
    """Initialize database tables for PostgreSQL or SQLite on startup."""
    conn, is_pg = get_db_connection()
    cursor = conn.cursor()
    
    # Auto-mapping data types for SQLite vs PostgreSQL
    id_type = "VARCHAR(64)" if is_pg else "TEXT"
    text_type = "TEXT"
    timestamp_type = "TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP" if is_pg else "TIMESTAMP DEFAULT CURRENT_TIMESTAMP"

    try:
        # Users table
        cursor.execute(f"""
            CREATE TABLE IF NOT EXISTS users (
                id {id_type} PRIMARY KEY,
                name {text_type} NOT NULL,
                email {text_type} UNIQUE NOT NULL,
                password_hash {text_type} NOT NULL,
                role {text_type} DEFAULT 'user',
                status {text_type} DEFAULT 'active',
                phone {text_type},
                department {text_type} DEFAULT 'IT',
                two_factor_enabled INTEGER DEFAULT 0,
                notification_prefs {text_type},
                app_settings {text_type},
                created_at {timestamp_type}
            )
        """)

        # Add missing columns to users table if already created earlier
        user_columns = [
            ("phone", "TEXT", "VARCHAR(50)"),
            ("department", "TEXT DEFAULT 'IT'", "VARCHAR(100) DEFAULT 'IT'"),
            ("two_factor_enabled", "INTEGER DEFAULT 0", "INTEGER DEFAULT 0"),
            ("notification_prefs", "TEXT", "TEXT"),
            ("app_settings", "TEXT", "TEXT"),
        ]
        for col_name, sqlite_def, pg_def in user_columns:
            try:
                if is_pg:
                    cursor.execute(f"ALTER TABLE users ADD COLUMN IF NOT EXISTS {col_name} {pg_def}")
                else:
                    cursor.execute("PRAGMA table_info(users)")
                    existing = [r[1] for r in cursor.fetchall()]
                    if col_name not in existing:
                        cursor.execute(f"ALTER TABLE users ADD COLUMN {col_name} {sqlite_def}")
            except Exception:
                pass
        
        # Complaints table
        cursor.execute(f"""
            CREATE TABLE IF NOT EXISTS complaints (
                id {id_type} PRIMARY KEY,
                user_id {text_type},
                title {text_type} NOT NULL,
                description {text_type} NOT NULL,
                category {text_type} NOT NULL,
                confidence REAL DEFAULT 0.85,
                priority {text_type} NOT NULL,
                department {text_type} NOT NULL,
                status {text_type} DEFAULT 'Pending',
                assigned_to {text_type} DEFAULT 'Unassigned',
                created_at {timestamp_type}
            )
        """)
        
        # Categories table
        cursor.execute(f"""
            CREATE TABLE IF NOT EXISTS categories (
                id {id_type} PRIMARY KEY,
                name {text_type} UNIQUE NOT NULL,
                description {text_type},
                priority {text_type} DEFAULT 'Medium',
                department {text_type} DEFAULT 'General'
            )
        """)

        # Predictions history table
        cursor.execute(f"""
            CREATE TABLE IF NOT EXISTS predictions (
                id {id_type} PRIMARY KEY,
                text {text_type} NOT NULL,
                category {text_type} NOT NULL,
                confidence REAL NOT NULL,
                priority {text_type} NOT NULL,
                department {text_type} NOT NULL,
                needs_review INTEGER DEFAULT 0,
                created_at {timestamp_type}
            )
        """)

        # Notifications table
        cursor.execute(f"""
            CREATE TABLE IF NOT EXISTS notifications (
                id {id_type} PRIMARY KEY,
                user_id {text_type},
                title {text_type} NOT NULL,
                message {text_type} NOT NULL,
                is_read INTEGER DEFAULT 0,
                created_at {timestamp_type}
            )
        """)
        
        # Default admin user if not exists
        check_sql = "SELECT * FROM users WHERE email = %s" if is_pg else "SELECT * FROM users WHERE email = ?"
        cursor.execute(check_sql, ("admin@example.com",))
        if not cursor.fetchone():
            pwd_hash = hashlib.sha256("admin123".encode()).hexdigest()
            insert_sql = (
                "INSERT INTO users (id, name, email, password_hash, role) VALUES (%s, %s, %s, %s, %s)"
                if is_pg else
                "INSERT INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)"
            )
            cursor.execute(insert_sql, (str(uuid.uuid4()), "Admin User", "admin@example.com", pwd_hash, "admin"))

        # Recalibrate any existing complaints with incorrect or default priorities
        try:
            select_sql = "SELECT id, title, description, category, priority FROM complaints"
            cursor.execute(select_sql)
            rows = cursor.fetchall()
            high_cats = ("Battery Issue", "Physical Damage", "Defective Product", "Missing Item")
            low_cats = ("Irrelevant/Unclear", "Irrelevant or Unclear")
            for r in rows:
                if is_pg:
                    c_id, c_title, c_desc, c_cat, c_prio = r["id"], r.get("title", ""), r.get("description", ""), r.get("category", ""), r.get("priority", "")
                else:
                    c_id, c_title, c_desc, c_cat, c_prio = r[0], r[2], r[3], r[4], r[6]
                
                combined = f"{c_title or ''} {c_desc or ''}".lower()
                new_prio = "Medium"
                if c_cat in high_cats or any(k in combined for k in ["battery", "overheat", "fire", "spark", "burn", "smoke", "shock", "shatter", "crack", "broken", "dead", "defective", "stolen", "missing", "hazard", "urgent", "emergency"]):
                    new_prio = "High"
                elif c_cat in low_cats or (any(k in combined for k in ["inquiry", "question", "feedback", "suggestion", "just asking"]) and c_cat not in high_cats):
                    new_prio = "Low"
                else:
                    new_prio = "Medium"

                if new_prio != c_prio:
                    update_sql = "UPDATE complaints SET priority = %s WHERE id = %s" if is_pg else "UPDATE complaints SET priority = ? WHERE id = ?"
                    cursor.execute(update_sql, (new_prio, c_id))
        except Exception:
            pass
            
        conn.commit()
        db_type_str = "Supabase PostgreSQL" if is_pg else "SQLite"
        print(f"[Database] Successfully initialized {db_type_str} database tables.")
    except Exception as exc:
        print(f"[Database] Error initializing database tables: {exc}")
    finally:
        cursor.close()
        conn.close()
