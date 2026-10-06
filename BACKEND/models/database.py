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

# Synchronized with Section 7 Official Department Mapping
DEFAULT_ML_CATEGORIES = [
    # TECHNICAL SUPPORT (10 categories)
    {"id": "cat-tech-1", "name": "Audio Issue", "description": "Speaker, microphone, or sound problems", "priority": "Medium", "department": "Technical Support"},
    {"id": "cat-tech-2", "name": "Charging Issue", "description": "Charging or charger port problems", "priority": "Medium", "department": "Technical Support"},
    {"id": "cat-tech-3", "name": "Connectivity Issue", "description": "Bluetooth, Wi-Fi, pairing, or connection problems", "priority": "Medium", "department": "Technical Support"},
    {"id": "cat-tech-4", "name": "Battery Issue", "description": "Battery life, drain, or battery failure", "priority": "High", "department": "Technical Support"},
    {"id": "cat-tech-5", "name": "Display Issue", "description": "Screen, pixels, flickering, or display problems", "priority": "Medium", "department": "Technical Support"},
    {"id": "cat-tech-6", "name": "Software Issue", "description": "Software, firmware, app, or freezing issues", "priority": "Medium", "department": "Technical Support"},
    {"id": "cat-tech-7", "name": "Compatibility Issue", "description": "Device does not work with other systems or OS", "priority": "Medium", "department": "Technical Support"},
    {"id": "cat-tech-8", "name": "Performance Issue", "description": "Slow, lagging, or sluggish responsiveness", "priority": "Medium", "department": "Technical Support"},
    {"id": "cat-tech-9", "name": "Feature Issue", "description": "Advertised feature or sensor not functioning", "priority": "Medium", "department": "Technical Support"},
    {"id": "cat-tech-10", "name": "Power Issue", "description": "Will not power on, random shutoffs, dead", "priority": "Medium", "department": "Technical Support"},

    # PRODUCT SUPPORT (6 categories)
    {"id": "cat-prod-1", "name": "Defective Product", "description": "General defect or dead-on-arrival product", "priority": "High", "department": "Product Support"},
    {"id": "cat-prod-2", "name": "Physical Damage", "description": "Cracked, scratched, shattered, or broken hardware", "priority": "High", "department": "Product Support"},
    {"id": "cat-prod-3", "name": "Build Quality Issue", "description": "Loose parts, cheap materials, poor durability", "priority": "Medium", "department": "Product Support"},
    {"id": "cat-prod-4", "name": "Product Quality Issue", "description": "Overall product craftsmanship or finish quality", "priority": "Medium", "department": "Product Support"},
    {"id": "cat-prod-5", "name": "Product Information Issue", "description": "Specs or description misleading / incorrect", "priority": "Medium", "department": "Product Support"},
    {"id": "cat-prod-6", "name": "Warranty/Service Issue", "description": "Warranty claim, repair, or service center problems", "priority": "Medium", "department": "Product Support"},

    # ORDER / DELIVERY TEAM (5 categories)
    {"id": "cat-order-1", "name": "Return/Refund Issue", "description": "Refund delays, return process, money back", "priority": "Medium", "department": "Order / Delivery Team"},
    {"id": "cat-order-2", "name": "Packaging Issue", "description": "Torn package, dented box, poor shipping pack", "priority": "Medium", "department": "Order / Delivery Team"},
    {"id": "cat-order-3", "name": "Missing Item", "description": "Missing accessory, cable, part, or empty parcel", "priority": "High", "department": "Order / Delivery Team"},
    {"id": "cat-order-4", "name": "Delivery Issue", "description": "Late delivery, courier delay, shipment tracking", "priority": "Medium", "department": "Order / Delivery Team"},
    {"id": "cat-order-5", "name": "Wrong Product", "description": "Received incorrect model, color, or item", "priority": "Medium", "department": "Order / Delivery Team"},
]

# Seed sample products for Customer Website Flow
DEFAULT_PRODUCTS = [
    {
        "id": "prod-101",
        "name": "AcousticPro ANC Wireless Headphones",
        "category": "Audio",
        "price": 149.99,
        "description": "Active Noise Cancelling over-ear Bluetooth headphones with 40-hour battery life and deep bass.",
        "rating": 4.5,
        "stock": 42
    },
    {
        "id": "prod-102",
        "name": "VoltFast 65W GaN Fast Charger",
        "category": "Accessories",
        "price": 34.99,
        "description": "Compact dual USB-C GaN wall charger supporting fast charging for laptops, tablets, and phones.",
        "rating": 4.8,
        "stock": 85
    },
    {
        "id": "prod-103",
        "name": "PulseFit Pro Smartwatch",
        "category": "Wearables",
        "price": 199.99,
        "description": "Fitness tracking smartwatch with AMOLED display, heart rate sensor, sleep tracking, and 7-day battery.",
        "rating": 4.3,
        "stock": 30
    },
    {
        "id": "prod-104",
        "name": "StreamLine 4K UHD Gaming Monitor",
        "category": "Display",
        "price": 379.99,
        "description": "27-inch 4K HDR 144Hz IPS display with 1ms response time and ultra-thin bezels.",
        "rating": 4.7,
        "stock": 18
    },
    {
        "id": "prod-105",
        "name": "BassWave Waterproof Bluetooth Speaker",
        "category": "Audio",
        "price": 59.99,
        "description": "IPX7 waterproof portable speaker with 360-degree surround sound and 12-hour playtime.",
        "rating": 4.6,
        "stock": 64
    },
    {
        "id": "prod-106",
        "name": "PowerCore 20,000mAh Ultra Power Bank",
        "category": "Charging",
        "price": 49.99,
        "description": "High-capacity external battery pack with Power Delivery fast charging and LED battery display.",
        "rating": 4.4,
        "stock": 50
    },
]


def get_database_url() -> str:
    url = os.getenv("DATABASE_URL", "").strip()
    if ("supabase.co" in url or "pooler.supabase.com" in url) and "sslmode=" not in url:
        sep = "&" if "?" in url else "?"
        url = f"{url}{sep}sslmode=require"
    return url


def is_postgres() -> bool:
    url = get_database_url()
    return bool(url and (url.startswith("postgresql://") or url.startswith("postgres://")))


class DBWrapper:
    def __init__(self, conn, is_pg: bool = False):
        self.conn = conn
        self.is_pg = is_pg
        if self.is_pg:
            self._cursor = conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor)
        else:
            self._cursor = conn.cursor()

    def _convert_sql(self, sql: str) -> str:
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
    url = get_database_url()
    if is_postgres() and _PSYCOPG2_AVAILABLE:
        try:
            conn = psycopg2.connect(url)
            return conn, True
        except Exception as exc:
            print(f"[Database] PostgreSQL connection failed: {exc}. Falling back to SQLite...")
    
    conn = sqlite3.connect(DEFAULT_SQLITE_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn, False


def get_db():
    conn, is_pg = get_db_connection()
    wrapper = DBWrapper(conn, is_pg=is_pg)
    try:
        yield wrapper
    finally:
        wrapper.close()


def init_db():
    conn, is_pg = get_db_connection()
    cursor = conn.cursor()

    id_type = "VARCHAR(64)" if is_pg else "TEXT"
    text_type = "TEXT"
    timestamp_type = "TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP" if is_pg else "TIMESTAMP DEFAULT CURRENT_TIMESTAMP"

    try:
        # 1. Users table
        cursor.execute(f"""
            CREATE TABLE IF NOT EXISTS users (
                id {id_type} PRIMARY KEY,
                name {text_type} NOT NULL,
                email {text_type} UNIQUE NOT NULL,
                password_hash {text_type} NOT NULL,
                role {text_type} DEFAULT 'user',
                status {text_type} DEFAULT 'active',
                phone {text_type},
                department {text_type},
                two_factor_enabled INTEGER DEFAULT 0,
                notification_prefs {text_type},
                app_settings {text_type},
                created_at {timestamp_type}
            )
        """)

        # 2. Complaints table (conforming to Section 16 requirements)
        cursor.execute(f"""
            CREATE TABLE IF NOT EXISTS complaints (
                id {id_type} PRIMARY KEY,
                user_id {text_type},
                order_id {text_type},
                product_id {text_type},
                product_name {text_type},
                title {text_type} NOT NULL,
                description {text_type} NOT NULL,
                category {text_type} NOT NULL,
                confidence REAL DEFAULT 0.85,
                priority {text_type} NOT NULL,
                department {text_type},
                status {text_type} DEFAULT 'Pending',
                assigned_to {text_type} DEFAULT 'Unassigned',
                reviewed_by {text_type},
                final_category {text_type},
                final_department {text_type},
                resolved_at {timestamp_type},
                created_at {timestamp_type}
            )
        """)

        # Ensure department column is nullable (for Irrelevant or Unclear and Low Confidence)
        try:
            if is_pg:
                cursor.execute("ALTER TABLE complaints ALTER COLUMN department DROP NOT NULL")
            else:
                cursor.execute("PRAGMA table_info(complaints)")
                cols = cursor.fetchall()
                dept_col = next((c for c in cols if c[1] == 'department'), None)
                if dept_col and dept_col[3] == 1:
                    cursor.execute("ALTER TABLE complaints RENAME TO complaints_old")
                    cursor.execute("""
                        CREATE TABLE complaints (
                            id TEXT PRIMARY KEY,
                            user_id TEXT,
                            order_id TEXT,
                            product_id TEXT,
                            product_name TEXT,
                            title TEXT NOT NULL,
                            description TEXT NOT NULL,
                            category TEXT NOT NULL,
                            confidence REAL DEFAULT 0.85,
                            priority TEXT NOT NULL,
                            department TEXT,
                            status TEXT DEFAULT 'Pending',
                            assigned_to TEXT DEFAULT 'Unassigned',
                            reviewed_by TEXT,
                            final_category TEXT,
                            final_department TEXT,
                            resolved_at TIMESTAMP,
                            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                        )
                    """)
                    old_col_names = [c[1] for c in cols]
                    common_cols = [c for c in ["id", "user_id", "title", "description", "category", "confidence", "priority", "department", "status", "assigned_to", "created_at"] if c in old_col_names]
                    cols_str = ", ".join(common_cols)
                    cursor.execute(f"INSERT INTO complaints ({cols_str}) SELECT {cols_str} FROM complaints_old")
                    cursor.execute("DROP TABLE complaints_old")
        except Exception as e:
            print(f"[Database] Migration note: {e}")

        # Add missing columns to complaints table if upgrading existing schema
        complaint_cols = [
            ("order_id", "TEXT", "VARCHAR(64)"),
            ("product_id", "TEXT", "VARCHAR(64)"),
            ("product_name", "TEXT", "VARCHAR(255)"),
            ("reviewed_by", "TEXT", "VARCHAR(100)"),
            ("final_category", "TEXT", "VARCHAR(100)"),
            ("final_department", "TEXT", "VARCHAR(100)"),
            ("resolved_at", "TIMESTAMP", "TIMESTAMP WITH TIME ZONE"),
        ]
        for col_name, sqlite_def, pg_def in complaint_cols:
            try:
                if is_pg:
                    cursor.execute(f"ALTER TABLE complaints ADD COLUMN IF NOT EXISTS {col_name} {pg_def}")
                else:
                    cursor.execute("PRAGMA table_info(complaints)")
                    existing = [r[1] for r in cursor.fetchall()]
                    if col_name not in existing:
                        cursor.execute(f"ALTER TABLE complaints ADD COLUMN {col_name} {sqlite_def}")
            except Exception:
                pass

        # 3. Categories table
        cursor.execute(f"""
            CREATE TABLE IF NOT EXISTS categories (
                id {id_type} PRIMARY KEY,
                name {text_type} UNIQUE NOT NULL,
                description {text_type},
                priority {text_type} DEFAULT 'Medium',
                department {text_type}
            )
        """)

        # Sync categories table with official 22 ML Categories and mappings
        for cat in DEFAULT_ML_CATEGORIES:
            if is_pg:
                cat_sql = """
                    INSERT INTO categories (id, name, description, priority, department)
                    VALUES (%s, %s, %s, %s, %s)
                    ON CONFLICT (name) DO UPDATE SET
                        description = EXCLUDED.description,
                        priority = EXCLUDED.priority,
                        department = EXCLUDED.department
                """
            else:
                cat_sql = """
                    INSERT INTO categories (id, name, description, priority, department)
                    VALUES (?, ?, ?, ?, ?)
                    ON CONFLICT(name) DO UPDATE SET
                        description = excluded.description,
                        priority = excluded.priority,
                        department = excluded.department
                """
            try:
                cursor.execute(cat_sql, (cat["id"], cat["name"], cat["description"], cat["priority"], cat["department"]))
            except Exception:
                pass

        # 4. Products table (Section 8: Customer Website Flow)
        cursor.execute(f"""
            CREATE TABLE IF NOT EXISTS products (
                id {id_type} PRIMARY KEY,
                name {text_type} NOT NULL,
                category {text_type} NOT NULL,
                price REAL NOT NULL,
                description {text_type},
                rating REAL DEFAULT 4.5,
                stock INTEGER DEFAULT 50,
                created_at {timestamp_type}
            )
        """)

        # Seed initial products
        for p in DEFAULT_PRODUCTS:
            if is_pg:
                p_sql = """
                    INSERT INTO products (id, name, category, price, description, rating, stock)
                    VALUES (%s, %s, %s, %s, %s, %s, %s)
                    ON CONFLICT (id) DO UPDATE SET
                        name = EXCLUDED.name,
                        price = EXCLUDED.price,
                        description = EXCLUDED.description
                """
            else:
                p_sql = """
                    INSERT INTO products (id, name, category, price, description, rating, stock)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                    ON CONFLICT(id) DO UPDATE SET
                        name = excluded.name,
                        price = excluded.price,
                        description = excluded.description
                """
            try:
                cursor.execute(p_sql, (p["id"], p["name"], p["category"], p["price"], p["description"], p["rating"], p["stock"]))
            except Exception:
                pass

        # 5. Orders table (Section 8: Customer Website Flow)
        cursor.execute(f"""
            CREATE TABLE IF NOT EXISTS orders (
                id {id_type} PRIMARY KEY,
                customer_id {text_type} NOT NULL,
                customer_name {text_type},
                product_id {text_type} NOT NULL,
                product_name {text_type} NOT NULL,
                quantity INTEGER DEFAULT 1,
                total_amount REAL NOT NULL,
                status {text_type} DEFAULT 'Delivered',
                created_at {timestamp_type}
            )
        """)

        # Seed sample delivered orders for user-1 so customer review flow works right away
        sample_orders = [
            ("ORD-7001", "user-1", "John Customer", "prod-101", "AcousticPro ANC Wireless Headphones", 1, 149.99, "Delivered"),
            ("ORD-7002", "user-1", "John Customer", "prod-102", "VoltFast 65W GaN Fast Charger", 1, 34.99, "Delivered"),
            ("ORD-7003", "user-1", "John Customer", "prod-103", "PulseFit Pro Smartwatch", 1, 199.99, "Delivered"),
        ]
        for o_id, c_id, c_name, p_id, p_name, qty, amt, st in sample_orders:
            if is_pg:
                o_sql = """
                    INSERT INTO orders (id, customer_id, customer_name, product_id, product_name, quantity, total_amount, status)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                    ON CONFLICT (id) DO NOTHING
                """
            else:
                o_sql = """
                    INSERT INTO orders (id, customer_id, customer_name, product_id, product_name, quantity, total_amount, status)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    ON CONFLICT(id) DO NOTHING
                """
            try:
                cursor.execute(o_sql, (o_id, c_id, c_name, p_id, p_name, qty, amt, st))
            except Exception:
                pass

        # 6. Predictions history table
        cursor.execute(f"""
            CREATE TABLE IF NOT EXISTS predictions (
                id {id_type} PRIMARY KEY,
                text {text_type} NOT NULL,
                category {text_type} NOT NULL,
                confidence REAL NOT NULL,
                priority {text_type} NOT NULL,
                department {text_type},
                needs_review INTEGER DEFAULT 0,
                created_at {timestamp_type}
            )
        """)

        # 7. Notifications table
        cursor.execute(f"""
            CREATE TABLE IF NOT EXISTS notifications (
                id {id_type} PRIMARY KEY,
                user_id {text_type},
                title {text_type} NOT NULL,
                message {text_type} NOT NULL,
                type {text_type} DEFAULT 'info',
                is_read INTEGER DEFAULT 0,
                created_at {timestamp_type}
            )
        """)

        # 8. Settings table
        cursor.execute(f"""
            CREATE TABLE IF NOT EXISTS system_settings (
                key {id_type} PRIMARY KEY,
                value {text_type} NOT NULL,
                updated_at {timestamp_type}
            )
        """)

        # Add missing type column to notifications table if created earlier
        try:
            if is_pg:
                cursor.execute("ALTER TABLE notifications ADD COLUMN IF NOT EXISTS type VARCHAR(50) DEFAULT 'info'")
            else:
                cursor.execute("PRAGMA table_info(notifications)")
                cols = [r[1] for r in cursor.fetchall()]
                if "type" not in cols:
                    cursor.execute("ALTER TABLE notifications ADD COLUMN type TEXT DEFAULT 'info'")
        except Exception:
            pass
        
        # Department-specific unique admin passwords
        dept_passwords_map = {
            'General':               'generalpass123',
            'Technical Support':     'techpass123',
            'Product Support':       'productpass123',
            'Order / Delivery Team': 'deliverypass123',
            'Manual Review':         'reviewpass123',
            # Legacy departments
            'QA Team':               'qateampass123',
            'Logistics':             'logisticspass123',
            'Fulfillment':           'fulfillmentpass123',
            'Returns':               'returnspass123',
            'Service':               'servicepass123',
            'IT Support':            'itsupportpass123',
            'Operations':            'operationspass123',
        }

        # 9. Default accounts for departments & testing
        default_admins = [
            ("General Admin", "admin@example.com", "admin", "General"),
            ("Technical Support Admin", "admin.tech@example.com", "admin", "Technical Support"),
            ("Product Support Admin", "admin.product@example.com", "admin", "Product Support"),
            ("Order Delivery Admin", "admin.delivery@example.com", "admin", "Order / Delivery Team"),
            ("Manual Review Admin", "admin.review@example.com", "admin", "Manual Review"),
        ]

        for a_name, a_email, a_role, a_dept in default_admins:
            dept_pwd = dept_passwords_map.get(a_dept, "generalpass123")
            admin_pwd_hash = hashlib.sha256(dept_pwd.encode()).hexdigest()
            check_sql = "SELECT id FROM users WHERE email = %s" if is_pg else "SELECT id FROM users WHERE email = ?"
            cursor.execute(check_sql, (a_email,))
            existing_user = cursor.fetchone()
            if not existing_user:
                insert_sql = (
                    "INSERT INTO users (id, name, email, password_hash, role, department, status) VALUES (%s, %s, %s, %s, %s, %s, %s)"
                    if is_pg else
                    "INSERT INTO users (id, name, email, password_hash, role, department, status) VALUES (?, ?, ?, ?, ?, ?, ?)"
                )
                cursor.execute(insert_sql, (str(uuid.uuid4()), a_name, a_email, admin_pwd_hash, a_role, a_dept, "active"))
            else:
                update_sql = (
                    "UPDATE users SET role = %s, department = %s, password_hash = %s WHERE email = %s"
                    if is_pg else
                    "UPDATE users SET role = ?, department = ?, password_hash = ? WHERE email = ?"
                )
                cursor.execute(update_sql, (a_role, a_dept, admin_pwd_hash, a_email))

        # Ensure regular user exists
        user_pwd_hash = hashlib.sha256("user123".encode()).hexdigest()
        check_user_sql = "SELECT id FROM users WHERE email = %s" if is_pg else "SELECT id FROM users WHERE email = ?"
        cursor.execute(check_user_sql, ("user@example.com",))
        if not cursor.fetchone():
            insert_user = (
                "INSERT INTO users (id, name, email, password_hash, role, department, status) VALUES (%s, %s, %s, %s, %s, %s, %s)"
                if is_pg else
                "INSERT INTO users (id, name, email, password_hash, role, department, status) VALUES (?, ?, ?, ?, ?, ?, ?)"
            )
            cursor.execute(insert_user, ("user-1", "John Customer", "user@example.com", user_pwd_hash, "user", None, "active"))

        # Re-align any old complaints to official departments & status
        try:
            cursor.execute("UPDATE complaints SET category = 'Needs Review', department = NULL, status = 'Manual Review Required' WHERE category IN ('Irrelevant or Unclear', 'Needs Review')")
            cursor.execute("UPDATE complaints SET department = 'Technical Support' WHERE category IN ('Battery Issue', 'Charging Issue', 'Audio Issue', 'Connectivity Issue', 'Display Issue', 'Software Issue', 'Compatibility Issue', 'Performance Issue', 'Feature Issue', 'Power Issue') AND (department IS NULL OR department IN ('QA Team', 'General', 'IT Support', 'Service'))")
            cursor.execute("UPDATE complaints SET department = 'Product Support' WHERE category IN ('Defective Product', 'Physical Damage', 'Build Quality Issue', 'Product Quality Issue', 'Product Information Issue', 'Warranty/Service Issue') AND (department IS NULL OR department IN ('QA Team', 'General', 'IT Support', 'Service'))")
            cursor.execute("UPDATE complaints SET department = 'Order / Delivery Team' WHERE category IN ('Return/Refund Issue', 'Packaging Issue', 'Missing Item', 'Delivery Issue', 'Wrong Product') AND (department IS NULL OR department IN ('Logistics', 'Fulfillment', 'Returns', 'General'))")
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
