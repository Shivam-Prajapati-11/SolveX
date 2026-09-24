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
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(100) NOT NULL,
    confidence REAL DEFAULT 0.85,
    priority VARCHAR(50) NOT NULL,
    department VARCHAR(100) NOT NULL,
    status VARCHAR(50) DEFAULT 'Pending',
    assigned_to VARCHAR(100) DEFAULT 'Unassigned',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Predictions History Table
CREATE TABLE IF NOT EXISTS public.predictions (
    id VARCHAR(64) PRIMARY KEY,
    text TEXT NOT NULL,
    category VARCHAR(100) NOT NULL,
    confidence REAL NOT NULL,
    priority VARCHAR(50) NOT NULL,
    department VARCHAR(100) NOT NULL,
    needs_review INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. Notifications Table
CREATE TABLE IF NOT EXISTS public.notifications (
    id VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(64),
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    is_read INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- =========================================================
-- INITIAL DATA SEED
-- =========================================================

-- Seed Default Admin User (Password: admin123)
INSERT INTO public.users (id, name, email, password_hash, role, status)
VALUES (
    'usr-admin-001',
    'Admin User',
    'admin@example.com',
    '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9',
    'admin',
    'active'
)
ON CONFLICT (email) DO NOTHING;

-- Seed Default Categories
INSERT INTO public.categories (id, name, description, priority, department)
VALUES
    ('cat-1', 'Battery Issue', 'Power, drain, and battery degradation problems', 'High', 'QA Team'),
    ('cat-2', 'Defective Product', 'Hardware defects and component failures', 'High', 'QA Team'),
    ('cat-3', 'Physical Damage', 'Broken, cracked, shattered screens or casings', 'High', 'QA Team'),
    ('cat-4', 'Missing Item', 'Items or accessories missing from delivery', 'High', 'Logistics'),
    ('cat-5', 'Delivery Issue', 'Delayed shipments, lost packages, courier issues', 'Medium', 'Logistics'),
    ('cat-6', 'Packaging Issue', 'Damaged, torn, or unsealed packaging boxes', 'Medium', 'Logistics'),
    ('cat-7', 'Wrong Product', 'Item shipped differs from ordered SKU', 'Medium', 'Fulfillment'),
    ('cat-8', 'Irrelevant/Unclear', 'General queries or ambiguous reviews', 'Low', 'General')
ON CONFLICT (name) DO NOTHING;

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
    ('PRED-008', 'I really like the color of the phone wallpaper.', 'Irrelevant/Unclear', 0.62, 'Low', 'General', 1)
ON CONFLICT (id) DO NOTHING;

-- Create Indexes for Fast Queries
CREATE INDEX IF NOT EXISTS idx_complaints_status ON public.complaints(status);
CREATE INDEX IF NOT EXISTS idx_complaints_category ON public.complaints(category);
CREATE INDEX IF NOT EXISTS idx_predictions_created_at ON public.predictions(created_at DESC);
