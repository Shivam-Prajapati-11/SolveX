-- =========================================================
-- SUPABASE POSTGRESQL SCHEMA & INITIAL DATA SEED
-- Project: Smart Complaint Resolution System
-- =========================================================

-- 1. Users Table
CREATE TABLE IF NOT EXISTS public.users (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(50) DEFAULT 'user',
    status VARCHAR(50) DEFAULT 'active',
    phone VARCHAR(50),
    department VARCHAR(100) DEFAULT 'IT',
    two_factor_enabled INTEGER DEFAULT 0,
    notification_prefs TEXT,
    app_settings TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Categories Table
CREATE TABLE IF NOT EXISTS public.categories (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    priority VARCHAR(50) DEFAULT 'Medium',
    department VARCHAR(100) DEFAULT 'General'
);

-- 3. Complaints Table
CREATE TABLE IF NOT EXISTS public.complaints (
    id VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(64),
    order_id VARCHAR(64),
    product_id VARCHAR(64),
    product_name VARCHAR(255),
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(100) NOT NULL,
    confidence REAL DEFAULT 0.85,
    priority VARCHAR(50) NOT NULL,
    department VARCHAR(100),
    status VARCHAR(50) DEFAULT 'Pending',
    assigned_to VARCHAR(100) DEFAULT 'Unassigned',
    reviewed_by VARCHAR(100),
    final_category VARCHAR(100),
    final_department VARCHAR(100),
    resolved_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Predictions History Table
CREATE TABLE IF NOT EXISTS public.predictions (
    id VARCHAR(64) PRIMARY KEY,
    text TEXT NOT NULL,
    category VARCHAR(100) NOT NULL,
    confidence REAL NOT NULL,
    priority VARCHAR(50) NOT NULL,
    department VARCHAR(100),
    needs_review INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. Notifications Table
CREATE TABLE IF NOT EXISTS public.notifications (
    id VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(64),
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(50) DEFAULT 'info',
    is_read INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 6. Products Table
CREATE TABLE IF NOT EXISTS public.products (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    category VARCHAR(100) NOT NULL,
    price REAL NOT NULL,
    description TEXT,
    rating REAL DEFAULT 4.5,
    stock INTEGER DEFAULT 50,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 7. Orders Table
CREATE TABLE IF NOT EXISTS public.orders (
    id VARCHAR(64) PRIMARY KEY,
    customer_id VARCHAR(64) NOT NULL,
    customer_name VARCHAR(255),
    product_id VARCHAR(64) NOT NULL,
    product_name VARCHAR(255) NOT NULL,
    quantity INTEGER DEFAULT 1,
    total_amount REAL NOT NULL,
    status VARCHAR(50) DEFAULT 'Delivered',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 8. System Settings Table
CREATE TABLE IF NOT EXISTS public.system_settings (
    key VARCHAR(64) PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- =========================================================
-- INITIAL DATA SEED
-- =========================================================

-- Seed Default Department-Wise Admins (Password for all: admin123)
INSERT INTO public.users (id, name, email, password_hash, role, department, status)
VALUES 
    ('usr-admin-gen', 'Admin User', 'admin@example.com', '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9', 'admin', 'General', 'active'),
    ('usr-admin-ops', 'Sarah Admin', 'admin@demo.com', '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9', 'admin', 'Operations', 'active'),
    ('usr-admin-qa', 'QA Admin', 'admin.qa@example.com', '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9', 'admin', 'QA Team', 'active'),
    ('usr-admin-log', 'Logistics Admin', 'admin.logistics@example.com', '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9', 'admin', 'Logistics', 'active'),
    ('usr-admin-ful', 'Fulfillment Admin', 'admin.fulfillment@example.com', '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9', 'admin', 'Fulfillment', 'active'),
    ('usr-admin-ret', 'Returns Admin', 'admin.returns@example.com', '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9', 'admin', 'Returns', 'active'),
    ('usr-admin-srv', 'Service Admin', 'admin.service@example.com', '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9', 'admin', 'Service', 'active'),
    ('usr-admin-it', 'IT Support Admin', 'admin.it@example.com', '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9', 'admin', 'IT Support', 'active')
ON CONFLICT (email) DO UPDATE SET
    role = EXCLUDED.role,
    department = EXCLUDED.department,
    password_hash = EXCLUDED.password_hash;

-- Seed Default Categories (Synchronized with 22 ML Categories)
INSERT INTO public.categories (id, name, description, priority, department)
VALUES
    ('cat-1', 'Battery Issue', 'Battery life or condition problems', 'High', 'QA Team'),
    ('cat-2', 'Charging Issue', 'Charging or charger problems', 'Medium', 'QA Team'),
    ('cat-3', 'Power Issue', 'Powering on, off, or staying powered', 'Medium', 'QA Team'),
    ('cat-4', 'Performance Issue', 'Slow, lagging, or freezing performance', 'Medium', 'QA Team'),
    ('cat-5', 'Connectivity Issue', 'Network or device connection problems', 'Medium', 'QA Team'),
    ('cat-6', 'Software Issue', 'Software, firmware, or application problems', 'Medium', 'QA Team'),
    ('cat-7', 'Display Issue', 'Screen or display problems', 'Medium', 'QA Team'),
    ('cat-8', 'Audio Issue', 'Speaker, microphone, or sound problems', 'Medium', 'QA Team'),
    ('cat-9', 'Physical Damage', 'Physical damage to the product', 'High', 'QA Team'),
    ('cat-10', 'Defective Product', 'Unspecified product failure', 'High', 'QA Team'),
    ('cat-11', 'Build Quality Issue', 'Construction or durability problems', 'Medium', 'QA Team'),
    ('cat-12', 'Product Quality Issue', 'General product quality complaints', 'Medium', 'QA Team'),
    ('cat-13', 'Packaging Issue', 'Packaging or protection problems', 'Medium', 'Logistics'),
    ('cat-14', 'Delivery Issue', 'Shipping or delivery problems', 'Medium', 'Logistics'),
    ('cat-15', 'Wrong Product', 'Received a different product or variant', 'Medium', 'Fulfillment'),
    ('cat-16', 'Missing Item', 'Expected item or accessory is missing', 'High', 'Logistics'),
    ('cat-17', 'Compatibility Issue', 'Product does not work with another system', 'Medium', 'QA Team'),
    ('cat-18', 'Feature Issue', 'Specific advertised feature does not work', 'Medium', 'QA Team'),
    ('cat-19', 'Product Information Issue', 'Listing or specification information is incorrect', 'Medium', 'General'),
    ('cat-20', 'Return/Refund Issue', 'Return or refund problems', 'Medium', 'Returns'),
    ('cat-21', 'Warranty/Service Issue', 'Warranty, repair, or service problems', 'Medium', 'Service'),
    ('cat-22', 'Irrelevant or Unclear', 'Positive, unclear, or unclassifiable review', 'Low', 'General')
ON CONFLICT (name) DO UPDATE SET
    description = EXCLUDED.description,
    priority = EXCLUDED.priority,
    department = EXCLUDED.department;

-- Seed Initial Complaints
INSERT INTO public.complaints (id, user_id, title, description, category, confidence, priority, department, status, assigned_to)
VALUES
    ('CMP-1001', 'usr-admin-001', 'Phone battery overheating and draining', 'My phone battery drains completely within 10 minutes of charging and gets hot.', 'Battery Issue', 0.98, 'High', 'QA Team', 'Pending', 'Alice Smith'),
    ('CMP-1002', 'usr-admin-001', 'Shattered screen inside box', 'Screen was completely cracked and broken upon opening the package.', 'Physical Damage', 0.94, 'High', 'QA Team', 'In Progress', 'Bob Jones'),
    ('CMP-1003', 'usr-admin-001', 'Package never arrived', 'The delivery courier tracking shows delivered but I never received the item.', 'Delivery Issue', 0.88, 'Medium', 'Logistics', 'Pending', 'Unassigned'),
    ('CMP-1004', 'usr-admin-001', 'Received wrong phone model', 'Ordered Blue 256GB but received Black 128GB version.', 'Wrong Product', 0.91, 'Medium', 'Fulfillment', 'Resolved', 'Charlie Davis'),
    ('CMP-1005', 'usr-admin-001', 'Charger missing from package', 'The box was unsealed and the charging cable and adapter were missing.', 'Missing Item', 0.93, 'High', 'Logistics', 'In Progress', 'Bob Jones')
ON CONFLICT (id) DO NOTHING;

-- Seed Initial ML Predictions History
INSERT INTO public.predictions (id, text, category, confidence, priority, department, needs_review)
VALUES
    ('PRED-001', 'My phone battery drains completely within 10 minutes of charging.', 'Battery Issue', 0.98, 'High', 'QA Team', 0),
    ('PRED-002', 'Screen was completely cracked and broken upon opening the package.', 'Physical Damage', 0.94, 'High', 'QA Team', 0),
    ('PRED-003', 'The delivery courier tracking says delivered but package never arrived.', 'Delivery Issue', 0.88, 'Medium', 'Logistics', 0),
    ('PRED-004', 'Ordered Blue 256GB but received Black 128GB version.', 'Wrong Product', 0.91, 'Medium', 'Fulfillment', 0),
    ('PRED-005', 'The box was unsealed and the charger was missing inside.', 'Missing Item', 0.93, 'High', 'Logistics', 0),
    ('PRED-006', 'The device makes a weird buzzing sound and turns off randomly.', 'Defective Product', 0.89, 'High', 'QA Team', 0),
    ('PRED-007', 'Outer carton was completely crushed and soaked in water.', 'Packaging Issue', 0.86, 'Medium', 'Logistics', 0),
    ('PRED-008', 'I really like the color of the phone wallpaper.', 'Irrelevant or Unclear', 0.62, 'Low', 'General', 1)
ON CONFLICT (id) DO NOTHING;

-- Create Indexes for Fast Queries
CREATE INDEX IF NOT EXISTS idx_complaints_status ON public.complaints(status);
CREATE INDEX IF NOT EXISTS idx_complaints_category ON public.complaints(category);
CREATE INDEX IF NOT EXISTS idx_predictions_created_at ON public.predictions(created_at DESC);
