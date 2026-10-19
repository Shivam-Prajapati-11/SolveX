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

# Synchronized with Official 4-Department Mapping
DEFAULT_ML_CATEGORIES = [
    # Department 1: Technical Support (10 categories)
    {"id": "cat-tech-1", "name": "Battery Issue", "description": "Battery life, drain, or battery failure", "priority": "High", "department": "Technical Support"},
    {"id": "cat-tech-2", "name": "Charging Issue", "description": "Charging or charger port problems", "priority": "Medium", "department": "Technical Support"},
    {"id": "cat-tech-3", "name": "Power Issue", "description": "Will not power on, random shutoffs, dead", "priority": "Medium", "department": "Technical Support"},
    {"id": "cat-tech-4", "name": "Performance Issue", "description": "Slow, lagging, or sluggish responsiveness", "priority": "Medium", "department": "Technical Support"},
    {"id": "cat-tech-5", "name": "Connectivity Issue", "description": "Bluetooth, Wi-Fi, pairing, or connection problems", "priority": "Medium", "department": "Technical Support"},
    {"id": "cat-tech-6", "name": "Software Issue", "description": "Software, firmware, app, or freezing issues", "priority": "Medium", "department": "Technical Support"},
    {"id": "cat-tech-7", "name": "Display Issue", "description": "Screen, pixels, flickering, or display problems", "priority": "Medium", "department": "Technical Support"},
    {"id": "cat-tech-8", "name": "Audio Issue", "description": "Speaker, microphone, or sound problems", "priority": "Medium", "department": "Technical Support"},
    {"id": "cat-tech-9", "name": "Compatibility Issue", "description": "Device does not work with other systems or OS", "priority": "Medium", "department": "Technical Support"},
    {"id": "cat-tech-10", "name": "Feature Issue", "description": "Advertised feature or sensor not functioning", "priority": "Medium", "department": "Technical Support"},

    # Department 2: Order & Logistics (4 categories)
    {"id": "cat-order-1", "name": "Delivery Issue", "description": "Late delivery, courier delay, shipment tracking", "priority": "Medium", "department": "Order & Logistics"},
    {"id": "cat-order-2", "name": "Packaging Issue", "description": "Torn package, dented box, poor shipping pack", "priority": "Medium", "department": "Order & Logistics"},
    {"id": "cat-order-3", "name": "Missing Item", "description": "Missing accessory, cable, part, or empty parcel", "priority": "High", "department": "Order & Logistics"},
    {"id": "cat-order-4", "name": "Wrong Product", "description": "Received incorrect model, color, or item", "priority": "Medium", "department": "Order & Logistics"},

    # Department 3: Product Quality & Warranty (5 categories)
    {"id": "cat-prod-1", "name": "Physical Damage", "description": "Cracked, scratched, shattered, or broken hardware", "priority": "High", "department": "Product Quality & Warranty"},
    {"id": "cat-prod-2", "name": "Defective Product", "description": "General defect or dead-on-arrival product", "priority": "High", "department": "Product Quality & Warranty"},
    {"id": "cat-prod-3", "name": "Build Quality Issue", "description": "Loose parts, cheap materials, poor durability", "priority": "Medium", "department": "Product Quality & Warranty"},
    {"id": "cat-prod-4", "name": "Product Quality Issue", "description": "Overall product craftsmanship or finish quality", "priority": "Medium", "department": "Product Quality & Warranty"},
    {"id": "cat-prod-5", "name": "Warranty/Service Issue", "description": "Warranty claim, repair, or service center problems", "priority": "Medium", "department": "Product Quality & Warranty"},

    # Department 4: Customer Service & Returns (2 categories)
    {"id": "cat-cs-1", "name": "Return/Refund Issue", "description": "Refund delays, return process, money back", "priority": "Medium", "department": "Customer Service & Returns"},
    {"id": "cat-cs-2", "name": "Product Information Issue", "description": "Specs or description misleading / incorrect", "priority": "Medium", "department": "Customer Service & Returns"},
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
                confidence REAL DEFAULT 0.70,
                priority {text_type} NOT NULL,
                department {text_type},
                status {text_type} DEFAULT 'Pending',
                assigned_to {text_type} DEFAULT 'Unassigned',
                reviewed_by {text_type},
                final_category {text_type},
                final_department {text_type},
                resolved_at {timestamp_type},
                source {text_type} DEFAULT 'Solvex Web',
                customer_name {text_type},
                customer_email {text_type},
                rating REAL,
                issue_type {text_type},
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
                            confidence REAL DEFAULT 0.70,
                            priority TEXT NOT NULL,
                            department TEXT,
                            status TEXT DEFAULT 'Pending',
                            assigned_to TEXT DEFAULT 'Unassigned',
                            reviewed_by TEXT,
                            final_category TEXT,
                            final_department TEXT,
                            resolved_at TIMESTAMP,
                            source TEXT DEFAULT 'Solvex Web',
                            customer_name TEXT,
                            customer_email TEXT,
                            rating REAL,
                            issue_type TEXT,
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
            ("source", "TEXT DEFAULT 'Solvex Web'", "VARCHAR(64) DEFAULT 'Solvex Web'"),
            ("customer_name", "TEXT", "VARCHAR(255)"),
            ("customer_email", "TEXT", "VARCHAR(255)"),
            ("rating", "REAL", "NUMERIC"),
            ("issue_type", "TEXT", "VARCHAR(100)"),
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

        # Seed initial sample notifications if table is empty
        try:
            cursor.execute("SELECT COUNT(*) FROM notifications")
            cnt_row = cursor.fetchone()
            notif_cnt = cnt_row[0] if isinstance(cnt_row, (tuple, list)) else (cnt_row.get("count", 0) if isinstance(cnt_row, dict) else 0)
            if not notif_cnt:
                sample_notifs = [
                    ("notif-101", None, "System Ready", "SolveX AI complaint classification engine is online and routing tickets across departments.", "info", 0),
                    ("notif-102", "user-1", "Welcome to SolveX", "Your customer account is active. Browse products, check orders, and lodge tickets anytime.", "success", 0),
                    ("notif-103", None, "System Maintenance", "Platform database optimization running smoothly in real-time.", "warning", 1),
                ]
                for n_id, u_id, n_title, n_msg, n_type, n_read in sample_notifs:
                    if is_pg:
                        cursor.execute(
                            "INSERT INTO notifications (id, user_id, title, message, type, is_read) VALUES (%s, %s, %s, %s, %s, %s) ON CONFLICT (id) DO NOTHING",
                            (n_id, u_id, n_title, n_msg, n_type, n_read)
                        )
                    else:
                        cursor.execute(
                            "INSERT OR IGNORE INTO notifications (id, user_id, title, message, type, is_read) VALUES (?, ?, ?, ?, ?, ?)",
                            (n_id, u_id, n_title, n_msg, n_type, n_read)
                        )
        except Exception:
            pass
        
        # Department-specific unique admin passwords
        dept_passwords_map = {
            'General':                    'generalpass123',
            'Technical Support':          'techpass123',
            'Order & Logistics':          'logisticspass123',
            'Product Quality & Warranty': 'qualitypass123',
            'Customer Service & Returns': 'returnspass123',
            'Needs Review':               'reviewpass123',
            'Manual Review':              'reviewpass123',
            # Legacy departments
            'QA Team':                    'qateampass123',
            'Logistics':                  'logisticspass123',
            'Fulfillment':                'fulfillmentpass123',
            'Returns':                    'returnspass123',
            'Service':                    'servicepass123',
            'IT Support':                 'itsupportpass123',
            'Operations':                 'operationspass123',
        }

        # 9. Default accounts for departments & testing
        default_admins = [
            ("General Admin", "admin@example.com", "admin", "General"),
            ("Technical Support Admin", "admin.tech@example.com", "admin", "Technical Support"),
            ("Order & Logistics Admin", "admin.logistics@example.com", "admin", "Order & Logistics"),
            ("Product Quality Admin", "admin.quality@example.com", "admin", "Product Quality & Warranty"),
            ("Customer Service Admin", "admin.returns@example.com", "admin", "Customer Service & Returns"),
            ("Needs Review Admin", "admin.review@example.com", "admin", "Needs Review"),
            # Legacy alias support
            ("QA Team Admin", "admin.qa@example.com", "admin", "Technical Support"),
        ]

        for a_name, a_email, a_role, a_dept in default_admins:
            dept_pwd = dept_passwords_map.get(a_dept, "admin123")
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
                    "UPDATE users SET role = %s, department = %s WHERE email = %s"
                    if is_pg else
                    "UPDATE users SET role = ?, department = ? WHERE email = ?"
                )
                cursor.execute(update_sql, (a_role, a_dept, a_email))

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

        # Re-align any old complaints and predictions to official 4 departments & status
        try:
            cursor.execute("UPDATE complaints SET category = 'Needs Review', department = NULL, status = 'Manual Review Required' WHERE category IN ('Irrelevant or Unclear', 'Needs Review')")
            cursor.execute("UPDATE complaints SET department = 'Technical Support' WHERE category IN ('Battery Issue', 'Charging Issue', 'Audio Issue', 'Connectivity Issue', 'Display Issue', 'Software Issue', 'Compatibility Issue', 'Performance Issue', 'Feature Issue', 'Power Issue')")
            cursor.execute("UPDATE complaints SET department = 'Product Quality & Warranty' WHERE category IN ('Defective Product', 'Physical Damage', 'Build Quality Issue', 'Product Quality Issue', 'Warranty/Service Issue')")
            cursor.execute("UPDATE complaints SET department = 'Order & Logistics' WHERE category IN ('Packaging Issue', 'Missing Item', 'Delivery Issue', 'Wrong Product')")
            cursor.execute("UPDATE complaints SET department = 'Customer Service & Returns' WHERE category IN ('Return/Refund Issue', 'Product Information Issue')")
        except Exception as comp_align_err:
            print(f"[Database] Complaint align note: {comp_align_err}")

        # Seed sample QA Team complaints if QA Team has no complaints
        try:
            cursor.execute("SELECT COUNT(*) FROM complaints WHERE department = 'QA Team'")
            qa_cnt_row = cursor.fetchone()
            qa_cnt = qa_cnt_row[0] if isinstance(qa_cnt_row, (tuple, list)) else (qa_cnt_row.get("count", 0) if isinstance(qa_cnt_row, dict) else 0)
            if not qa_cnt:
                qa_complaints = [
                    ("CMP-QA-901", "user-1", "ORD-7001", "prod-101", "AcousticPro ANC Wireless Headphones", "Audio driver latency and QA compliance failure", "Hardware QA verification identified inconsistent Bluetooth latency in firmware build v2.4.", "Audio Issue", 0.95, "High", "QA Team", "In Progress"),
                    ("CMP-QA-902", "user-1", "ORD-7002", "prod-102", "VoltFast 65W GaN Fast Charger", "Overcurrent protection triggering premature shutdown", "Quality assurance bench test revealed current spike threshold triggers cutoff at 58W.", "Charging Issue", 0.92, "Medium", "QA Team", "Pending"),
                    ("CMP-QA-903", "user-1", "ORD-7003", "prod-103", "PulseFit Pro Smartwatch", "OLED pixel defect during thermal stress cycle", "Display QA stress test detected cluster of stuck pixels under 40C chamber testing.", "Display Issue", 0.94, "High", "QA Team", "Resolved"),
                    ("CMP-QA-904", "user-1", "ORD-7001", "prod-101", "AcousticPro ANC Wireless Headphones", "Battery cycle degradation exceeds 5% in 50 cycles", "QA endurance protocol flagged premature cell degradation exceeding specification tolerance.", "Battery Issue", 0.91, "Medium", "QA Team", "Pending"),
                ]
                for q_id, q_u, q_ord, q_pid, q_pname, q_title, q_desc, q_cat, q_conf, q_prio, q_dept, q_stat in qa_complaints:
                    if is_pg:
                        cursor.execute(
                            "INSERT INTO complaints (id, user_id, order_id, product_id, product_name, title, description, category, confidence, priority, department, status) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s) ON CONFLICT (id) DO NOTHING",
                            (q_id, q_u, q_ord, q_pid, q_pname, q_title, q_desc, q_cat, q_conf, q_prio, q_dept, q_stat)
                        )
                    else:
                        cursor.execute(
                            "INSERT OR IGNORE INTO complaints (id, user_id, order_id, product_id, product_name, title, description, category, confidence, priority, department, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                            (q_id, q_u, q_ord, q_pid, q_pname, q_title, q_desc, q_cat, q_conf, q_prio, q_dept, q_stat)
                        )
        except Exception as qa_seed_err:
            print(f"[Database] QA Seed note: {qa_seed_err}")

        try:
            cursor.execute("UPDATE predictions SET department = 'Technical Support' WHERE category IN ('Battery Issue', 'Charging Issue', 'Audio Issue', 'Connectivity Issue', 'Display Issue', 'Software Issue', 'Compatibility Issue', 'Performance Issue', 'Feature Issue', 'Power Issue')")
            cursor.execute("UPDATE predictions SET department = 'Product Quality & Warranty' WHERE category IN ('Defective Product', 'Physical Damage', 'Build Quality Issue', 'Product Quality Issue', 'Warranty/Service Issue')")
            cursor.execute("UPDATE predictions SET department = 'Order & Logistics' WHERE category IN ('Packaging Issue', 'Missing Item', 'Delivery Issue', 'Wrong Product')")
            cursor.execute("UPDATE predictions SET department = 'Customer Service & Returns' WHERE category IN ('Return/Refund Issue', 'Product Information Issue')")
            cursor.execute("UPDATE predictions SET department = 'Manual Review' WHERE category IN ('Needs Review', 'Irrelevant or Unclear', 'Irrelevant/Unclear')")
        except Exception as pred_align_err:
            print(f"[Database] Predictions align note: {pred_align_err}")

        # Seed rich sample complaints so every department dashboard has active data
        try:
            cursor.execute("SELECT COUNT(*) FROM complaints")
            cnt_row = cursor.fetchone()
            current_comp_count = cnt_row[0] if isinstance(cnt_row, (tuple, list)) else (cnt_row.get("count", 0) if isinstance(cnt_row, dict) else 0)
            if current_comp_count < 15:
                sample_complaints = [
                    ("CMP-3101", "user-1", "ORD-7001", "prod-101", "AcousticPro ANC Wireless Headphones", "Battery drains in 10 minutes", "The battery on my headphones drains completely within 10 minutes of unplugging even after a full overnight charge.", "Battery Issue", 0.96, "High", "Technical Support", "Pending"),
                    ("CMP-3102", "user-1", "ORD-7002", "prod-102", "VoltFast 65W GaN Fast Charger", "Charger becomes extremely hot while plugged in", "The charger port sparks slightly and the charging brick reaches alarming temperatures during charging.", "Charging Issue", 0.94, "Medium", "Technical Support", "In Progress"),
                    ("CMP-3103", "user-1", "ORD-7001", "prod-101", "AcousticPro ANC Wireless Headphones", "Audio crackling and left speaker failure", "Crackling popping noises occur when audio plays and left ear speaker drops out completely.", "Audio Issue", 0.92, "Medium", "Technical Support", "Pending"),
                    ("CMP-3104", "user-1", "ORD-7003", "prod-103", "PulseFit Pro Smartwatch", "Screen flickering with green lines", "Screen display shows flickering horizontal green lines and touch input is unresponsive in top half.", "Display Issue", 0.93, "Medium", "Technical Support", "In Progress"),
                    ("CMP-3105", "user-1", "ORD-7001", "prod-101", "AcousticPro ANC Wireless Headphones", "Bluetooth disconnecting intermittently", "Bluetooth drops connection repeatedly every 2 minutes when paired with phone or laptop.", "Connectivity Issue", 0.91, "Medium", "Technical Support", "Resolved"),
                    ("CMP-3106", "user-1", "ORD-7003", "prod-103", "PulseFit Pro Smartwatch", "Watch completely dead and will not turn on", "The device suddenly shut down during normal use and will not power back on even on charger.", "Power Issue", 0.95, "High", "Technical Support", "Pending"),
                    ("CMP-3107", "user-1", "ORD-7003", "prod-103", "PulseFit Pro Smartwatch", "Companion app crashing repeatedly on sync", "Firmware sync crashes the companion application and smartwatch freezes on bootup screen.", "Software Issue", 0.89, "Medium", "Technical Support", "Resolved"),
                    ("CMP-3201", "user-1", "ORD-7003", "prod-103", "PulseFit Pro Smartwatch", "Screen arrived shattered inside box", "Upon opening the package the front glass display was completely cracked and shattered.", "Physical Damage", 0.98, "High", "Product Quality & Warranty", "Pending"),
                    ("CMP-3202", "user-1", "ORD-7001", "prod-101", "AcousticPro ANC Wireless Headphones", "Headband hinge cracked on arrival", "Headphone headband hinge arrived fractured and broken. Unusable out of the box.", "Defective Product", 0.95, "High", "Product Quality & Warranty", "In Progress"),
                    ("CMP-3203", "user-1", "ORD-7002", "prod-102", "VoltFast 65W GaN Fast Charger", "Loose casing and rattling internal component", "Plastic casing feels flimsy and rattling sounds heard when moving the charger adapter.", "Build Quality Issue", 0.88, "Medium", "Product Quality & Warranty", "Resolved"),
                    ("CMP-3204", "user-1", "ORD-7001", "prod-101", "AcousticPro ANC Wireless Headphones", "Ear cushion stitching coming apart", "Synthetic leather ear cushions arrived unstitched with exposed foam padding.", "Product Quality Issue", 0.87, "Medium", "Product Quality & Warranty", "Pending"),
                    ("CMP-3205", "user-1", "ORD-7003", "prod-103", "PulseFit Pro Smartwatch", "Water resistance spec inaccurate", "Product advertised as 50m water resistant but suffered water damage from light hand washing.", "Product Information Issue", 0.86, "Medium", "Customer Service & Returns", "Resolved"),
                    ("CMP-3206", "user-1", "ORD-7001", "prod-101", "AcousticPro ANC Wireless Headphones", "Warranty claim denied without inspection", "Official service center rejected warranty repair despite active 1-year manufacturer guarantee.", "Warranty/Service Issue", 0.90, "Medium", "Product Quality & Warranty", "In Progress"),
                    ("CMP-3301", "user-1", "ORD-7001", "prod-101", "AcousticPro ANC Wireless Headphones", "Delivery 8 days late and no courier update", "Order tracking has been stuck at sorting hub for over a week past the estimated delivery date.", "Delivery Issue", 0.94, "Medium", "Order & Logistics", "Pending"),
                    ("CMP-3302", "user-1", "ORD-7002", "prod-102", "VoltFast 65W GaN Fast Charger", "Shipping box badly damaged and torn open", "Package was heavily crushed, torn open, and taped haphazardly upon arrival.", "Packaging Issue", 0.91, "Medium", "Order & Logistics", "In Progress"),
                    ("CMP-3303", "user-1", "ORD-7001", "prod-101", "AcousticPro ANC Wireless Headphones", "USB-C charging cable missing from package", "Headphones were received but USB-C fast charging cable and 3.5mm adapter were missing.", "Missing Item", 0.93, "High", "Order & Logistics", "Pending"),
                    ("CMP-3304", "user-1", "ORD-7003", "prod-103", "PulseFit Pro Smartwatch", "Wrong color model delivered", "Ordered midnight black model but received silver white version instead.", "Wrong Product", 0.92, "Medium", "Order & Logistics", "Resolved"),
                    ("CMP-3305", "user-1", "ORD-7002", "prod-102", "VoltFast 65W GaN Fast Charger", "Refund not credited after return pickup", "Item returned and picked up 9 days ago, but refund still not credited to payment account.", "Return/Refund Issue", 0.97, "Medium", "Customer Service & Returns", "In Progress"),
                    ("CMP-3306", "user-1", "ORD-7001", "prod-101", "AcousticPro ANC Wireless Headphones", "Package marked delivered but not received", "Status says delivered to front door but security camera confirms no courier arrived.", "Delivery Issue", 0.95, "High", "Order & Logistics", "Pending"),
                    ("CMP-3401", "user-1", "ORD-7001", "prod-101", "AcousticPro ANC Wireless Headphones", "General inquiry about product usage", "Hello, I am wondering if you sell extra earpads in different colors or if warranty covers them.", "Needs Review", 0.42, "Low", None, "Manual Review Required"),
                    ("CMP-3402", "user-1", "ORD-7003", "prod-103", "PulseFit Pro Smartwatch", "Unclear feedback note", "Interesting device, not completely sure about how the heart sensor calculates sleep data.", "Needs Review", 0.45, "Low", None, "Manual Review Required"),
                ]
                for sc in sample_complaints:
                    if is_pg:
                        cursor.execute(
                            "INSERT INTO complaints (id, user_id, order_id, product_id, product_name, title, description, category, confidence, priority, department, status) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s) ON CONFLICT (id) DO NOTHING",
                            sc
                        )
                    else:
                        cursor.execute(
                            "INSERT OR IGNORE INTO complaints (id, user_id, order_id, product_id, product_name, title, description, category, confidence, priority, department, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                            sc
                        )
        except Exception as seed_err:
            print(f"[Database] Seed note: {seed_err}")

        conn.commit()
        db_type_str = "Supabase PostgreSQL" if is_pg else "SQLite"
        print(f"[Database] Successfully initialized {db_type_str} database tables.")
    except Exception as exc:
        print(f"[Database] Error initializing database tables: {exc}")
    finally:
        cursor.close()
        conn.close()
