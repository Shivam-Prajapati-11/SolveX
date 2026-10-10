-- ============================================================
-- SmartShop Complete Database Setup
-- Run this ENTIRE script in the Supabase SQL Editor
-- ============================================================

-- ============================================================
-- STEP 1: CREATE TABLES
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. USERS TABLE
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    phone VARCHAR(20),
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'CUSTOMER' CHECK (role IN ('CUSTOMER', 'ADMIN')),
    address TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

-- 2. CATEGORIES TABLE
CREATE TABLE IF NOT EXISTS categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    image_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. PRODUCTS TABLE
CREATE TABLE IF NOT EXISTS products (
    id SERIAL PRIMARY KEY,
    category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL CHECK (price >= 0),
    discount_price DECIMAL(10, 2) CHECK (discount_price >= 0),
    stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
    image_url TEXT,
    rating DECIMAL(2, 1) DEFAULT 0 CHECK (rating >= 0 AND rating <= 5),
    review_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_rating ON products(rating);
CREATE INDEX IF NOT EXISTS idx_products_price ON products(price);

-- 4. ORDERS TABLE
CREATE TABLE IF NOT EXISTS orders (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    total_amount DECIMAL(10, 2) NOT NULL CHECK (total_amount >= 0),
    shipping_address TEXT NOT NULL,
    phone VARCHAR(20) NOT NULL,
    payment_method VARCHAR(50) NOT NULL DEFAULT 'Cash on Delivery',
    status VARCHAR(20) NOT NULL DEFAULT 'PLACED' CHECK (status IN ('PLACED', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);

-- 5. ORDER ITEMS TABLE
CREATE TABLE IF NOT EXISTS order_items (
    id SERIAL PRIMARY KEY,
    order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    price DECIMAL(10, 2) NOT NULL CHECK (price >= 0)
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);

-- 6. REVIEWS TABLE
CREATE TABLE IF NOT EXISTS reviews (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    review_text TEXT NOT NULL CHECK (char_length(review_text) >= 5),
    ml_processed BOOLEAN DEFAULT FALSE,
    ml_category VARCHAR(100),
    ml_confidence DECIMAL(4, 2),
    ml_severity DECIMAL(4, 1),
    ml_priority VARCHAR(20),
    ml_department VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, product_id, order_id)
);

CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id);
CREATE INDEX IF NOT EXISTS idx_reviews_user ON reviews(user_id);
CREATE INDEX IF NOT EXISTS idx_reviews_ml_processed ON reviews(ml_processed);

-- 7. CART ITEMS TABLE
CREATE TABLE IF NOT EXISTS cart_items (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_cart_items_user ON cart_items(user_id);

-- ============================================================
-- STEP 2: SEED CATEGORIES (8 categories)
-- ============================================================
INSERT INTO categories (name, description, image_url) VALUES
('Mobiles', 'Smartphones and mobile phones from top brands like Samsung, Vivo, Realme, and more', 'https://cdn.dummyjson.com/product-images/smartphones/samsung-galaxy-s8/thumbnail.webp'),
('Laptops', 'Laptops for work, gaming, and everyday use from Lenovo, HP, Dell, ASUS, and Acer', 'https://cdn.dummyjson.com/product-images/laptops/new-dell-xps-13-9300-laptop/thumbnail.webp'),
('Headphones', 'Wired and wireless headphones, earbuds, and noise-cancelling audio gear', 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-airpods-max-silver/thumbnail.webp'),
('Smart Watches', 'Fitness trackers and smart watches with health monitoring features', 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-watch-series-4-gold/thumbnail.webp'),
('Accessories', 'Phone cases, chargers, cables, stands, and other mobile accessories', 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-airpower-wireless-charger/thumbnail.webp'),
('Power Banks', 'Portable power banks for charging on the go with fast charging support', 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-magsafe-battery-pack/thumbnail.webp'),
('Computer Accessories', 'Keyboards, mice, webcams, USB hubs, SSDs, and laptop cooling pads', 'https://cdn.dummyjson.com/product-images/laptops/asus-zenbook-pro-dual-screen-laptop/thumbnail.webp'),
('Tablets', 'Tablets for entertainment, productivity, and creative work', 'https://cdn.dummyjson.com/product-images/tablets/ipad-mini-2021-starlight/thumbnail.webp')
ON CONFLICT (name) DO NOTHING;

-- ============================================================
-- STEP 3: SEED PRODUCTS (45 products across 8 categories)
-- ============================================================

INSERT INTO products (category_id, name, description, price, discount_price, stock, image_url, rating, review_count) VALUES

-- MOBILES (category_id = 1)
(1, 'Vivo T3x 5G', 'Vivo T3x 5G powered by Snapdragon 6 Gen 1 processor with 6GB RAM and 128GB storage. Features a 6.72-inch FHD+ display with 120Hz refresh rate, 50MP dual camera setup, and a massive 6000mAh battery with 44W fast charging for all-day usage.', 12999.00, 10999.00, 50, 'https://cdn.dummyjson.com/product-images/smartphones/vivo-s1/thumbnail.webp', 4.2, 128),
(1, 'Samsung Galaxy A35 5G', 'Samsung Galaxy A35 5G with a stunning 6.6-inch Super AMOLED display running at 120Hz. Powered by Exynos 1380 chipset with 8GB RAM and 128GB internal storage. Sports a versatile 50MP triple camera system with OIS and a 5000mAh battery with 25W fast charging.', 25999.00, 21999.00, 35, 'https://cdn.dummyjson.com/product-images/smartphones/samsung-galaxy-s8/thumbnail.webp', 4.3, 245),
(1, 'OnePlus Nord CE 4 Lite 5G', 'OnePlus Nord CE 4 Lite 5G featuring a 6.67-inch AMOLED display with 120Hz refresh rate and 2100 nits peak brightness. Snapdragon 695 processor with 8GB RAM, 128GB storage, 50MP AI camera, and 5500mAh battery with 80W SuperVOOC fast charging.', 19999.00, 16999.00, 40, 'https://cdn.dummyjson.com/product-images/smartphones/oppo-f19-pro-plus/thumbnail.webp', 4.4, 312),
(1, 'Redmi Note 13 Pro 5G', 'Redmi Note 13 Pro 5G with a brilliant 6.67-inch AMOLED display at 120Hz. Qualcomm Snapdragon 7s Gen 2 chipset, 8GB RAM, 256GB storage, 200MP OIS main camera for stunning photos, and 5100mAh battery with 67W turbo charging.', 24999.00, 21499.00, 60, 'https://cdn.dummyjson.com/product-images/smartphones/realme-c35/thumbnail.webp', 4.5, 456),
(1, 'Motorola Edge 50 Fusion', 'Motorola Edge 50 Fusion featuring a 6.7-inch pOLED display with 144Hz refresh rate and HDR10+ support. Powered by Snapdragon 7s Gen 2, 8GB RAM, 128GB storage. 50MP OIS camera with Sony LYTIA sensor, 5000mAh battery, and 68W TurboPower charging.', 22999.00, 19999.00, 30, 'https://cdn.dummyjson.com/product-images/smartphones/oppo-a57/thumbnail.webp', 4.1, 89),
(1, 'Realme 12 Pro Plus 5G', 'Realme 12 Pro Plus 5G with a curved 6.7-inch AMOLED display at 120Hz. Features a periscope telephoto camera with 64MP primary lens and 3x optical zoom. Snapdragon 7s Gen 2 processor, 8GB RAM, 256GB storage, and 5000mAh battery with 67W SUPERVOOC.', 29999.00, 25999.00, 25, 'https://cdn.dummyjson.com/product-images/smartphones/realme-xt/thumbnail.webp', 4.3, 178),
(1, 'iPhone 15', 'Apple iPhone 15 with the powerful A16 Bionic chip and Dynamic Island. Features a 6.1-inch Super Retina XDR display, 48MP advanced dual-camera system, USB-C connectivity, Ceramic Shield front, and all-day battery life with MagSafe wireless charging.', 79900.00, 69999.00, 20, 'https://cdn.dummyjson.com/product-images/smartphones/iphone-13-pro/thumbnail.webp', 4.7, 892),

-- LAPTOPS (category_id = 2)
(2, 'Lenovo IdeaPad Slim 3', 'Lenovo IdeaPad Slim 3 powered by AMD Ryzen 5 7520U processor with 8GB DDR5 RAM and 512GB SSD. Features a 15.6-inch Full HD IPS display with narrow bezels, Dolby Audio speakers, HD webcam with privacy shutter, and up to 10 hours of battery life.', 45990.00, 38990.00, 25, 'https://cdn.dummyjson.com/product-images/laptops/lenovo-yoga-920/thumbnail.webp', 4.1, 234),
(2, 'HP Pavilion 15', 'HP Pavilion 15 with 13th Gen Intel Core i5-1335U, 16GB DDR4 RAM, and 512GB PCIe NVMe SSD. 15.6-inch Full HD IPS micro-edge display, Intel Iris Xe graphics, B&O audio with dual speakers, fingerprint reader, and backlit keyboard.', 62990.00, 52990.00, 15, 'https://cdn.dummyjson.com/product-images/laptops/huawei-matebook-x-pro/thumbnail.webp', 4.3, 167),
(2, 'Dell Inspiron 15', 'Dell Inspiron 15 powered by 12th Gen Intel Core i5-1235U with 8GB DDR4 RAM and 512GB SSD. Featuring a 15.6-inch FHD WVA anti-glare display with ComfortView technology, integrated graphics, Waves MaxxAudio Pro, and carbon black finish.', 52490.00, 44990.00, 20, 'https://cdn.dummyjson.com/product-images/laptops/new-dell-xps-13-9300-laptop/thumbnail.webp', 4.2, 198),
(2, 'ASUS Vivobook 15', 'ASUS Vivobook 15 featuring AMD Ryzen 5 5600H processor with 8GB RAM and 512GB SSD. 15.6-inch Full HD display with NanoEdge bezels, ASUS SonicMaster audio, ergonomic backlit keyboard with NumberPad 2.0, and up to 8 hours of battery life.', 42990.00, 36990.00, 30, 'https://cdn.dummyjson.com/product-images/laptops/asus-zenbook-pro-dual-screen-laptop/thumbnail.webp', 4.0, 145),
(2, 'Acer Aspire 5', 'Acer Aspire 5 with 12th Gen Intel Core i5-1240P, 8GB DDR4 RAM, and 512GB Gen 4 SSD. Features a 14-inch Full HD IPS display, Intel Iris Xe graphics, Thunderbolt 4 port, fingerprint reader, backlit keyboard, and all-metal chassis.', 49990.00, 42990.00, 18, 'https://cdn.dummyjson.com/product-images/laptops/apple-macbook-pro-14-inch-space-grey/thumbnail.webp', 4.4, 210),
(2, 'Lenovo LOQ 15', 'Lenovo LOQ 15 gaming laptop with 13th Gen Intel Core i5-13420H and NVIDIA GeForce RTX 3050 6GB. 15.6-inch Full HD IPS display with 144Hz refresh rate, 8GB DDR5 RAM, 512GB SSD, Nahimic 3D audio, and 60Whr battery with Rapid Charge Pro.', 64990.00, 56990.00, 12, 'https://cdn.dummyjson.com/product-images/laptops/lenovo-yoga-920/1.webp', 4.5, 321),

-- HEADPHONES (category_id = 3)
(3, 'Sony WH-1000XM5', 'Sony WH-1000XM5 industry-leading noise cancelling wireless headphones with Auto NC Optimizer, 30-hour battery life, multipoint connectivity, and exceptional Hi-Res audio quality. Features speak-to-chat, quick attention mode, and ultra-comfortable design.', 29990.00, 24990.00, 15, 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-airpods-max-silver/thumbnail.webp', 4.8, 534),
(3, 'JBL Tune 770NC', 'JBL Tune 770NC wireless over-ear headphones with adaptive noise cancelling, JBL Pure Bass Sound, and up to 44 hours of battery life. Lightweight foldable design with soft padded headband, built-in microphone, and multi-point connection.', 7499.00, 4999.00, 45, 'https://cdn.dummyjson.com/product-images/mobile-accessories/beats-flex-wireless-earphones/thumbnail.webp', 4.2, 278),
(3, 'boAt Rockerz 550', 'boAt Rockerz 550 over-ear wireless headphones with 50mm dynamic drivers for immersive audio. Features 20-hour playback, physical noise isolation, dual connectivity modes, soft padded ear cushions, and foldable design for easy portability.', 1999.00, 1299.00, 100, 'https://cdn.dummyjson.com/product-images/mobile-accessories/beats-flex-wireless-earphones/1.webp', 4.0, 1245),
(3, 'boAt Nirvana Ion ANC', 'boAt Nirvana Ion ANC true wireless earbuds with active noise cancellation up to 32dB. Features 10mm drivers, crystal bionic sound, BEAST mode for low latency gaming, quad mics with ENx tech, IPX5 water resistance, and 32-hour total playtime.', 3499.00, 1999.00, 80, 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-airpods/thumbnail.webp', 4.1, 678),
(3, 'OnePlus Buds 3', 'OnePlus Buds 3 flagship earbuds with 49dB adaptive noise cancellation and dual drivers (10.4mm + 6mm). Hi-Res Audio certified with LHDC 5.0 codec support, IP55 dust and water resistance, 44-hour total playtime, and sliding volume control.', 5499.00, 4299.00, 35, 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-airpods/1.webp', 4.4, 345),
(3, 'Realme Buds Air 5 Pro', 'Realme Buds Air 5 Pro with 50dB active noise cancellation and dual-driver architecture (11mm + 6mm). Features 360-degree spatial audio, LDAC Hi-Res audio codec, up to 38 hours total playback, 6-mic AI call noise cancellation, and IP55 rating.', 4999.00, 3499.00, 55, 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-airpods/2.webp', 4.3, 234),

-- SMART WATCHES (category_id = 4)
(4, 'Apple Watch Series 9', 'Apple Watch Series 9 GPS 41mm with the powerful S9 SiP chip and double tap gesture. Features an always-on Retina display up to 2000 nits, advanced health sensors including blood oxygen and ECG, crash detection, and up to 18 hours of battery life.', 41900.00, 37900.00, 15, 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-watch-series-4-gold/thumbnail.webp', 4.7, 456),
(4, 'Samsung Galaxy Watch 6', 'Samsung Galaxy Watch 6 with a vibrant 1.5-inch Super AMOLED display and Exynos W930 processor. Comprehensive health monitoring with BioActive Sensor for heart rate, SpO2, body composition, sleep tracking, and up to 40 hours of battery life.', 28999.00, 23999.00, 20, 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-watch-series-4-gold/1.webp', 4.4, 312),
(4, 'Noise ColorFit Pro 5', 'Noise ColorFit Pro 5 smartwatch with a 1.85-inch AMOLED display at 60Hz. Features Bluetooth calling, TruSync technology, 100+ sports modes, heart rate and SpO2 monitoring, smart DND mode, and up to 7 days of battery life with fast charging.', 4999.00, 2999.00, 70, 'https://cdn.dummyjson.com/product-images/mens-watches/brown-leather-belt-watch/thumbnail.webp', 4.3, 567),
(4, 'boAt Wave Sigma 2', 'boAt Wave Sigma 2 smartwatch featuring a 2.01-inch HD display with 600 nits brightness. Includes Bluetooth calling, 100+ sports modes, SpO2, heart rate, and sleep monitoring. IP68 water resistance, smart notification alerts, and 10-day battery life.', 2499.00, 1499.00, 90, 'https://cdn.dummyjson.com/product-images/mens-watches/longines-master-collection/thumbnail.webp', 4.0, 890),
(4, 'Fire-Boltt Phoenix Ultra', 'Fire-Boltt Phoenix Ultra luxury smartwatch with a 1.39-inch AMOLED display and stainless steel body. Features Bluetooth calling, always-on display, 120+ sports modes, SpO2 and heart rate tracking, rotating crown navigation, and 7-day battery.', 3999.00, 1999.00, 55, 'https://cdn.dummyjson.com/product-images/mens-watches/rolex-datejust/thumbnail.webp', 3.9, 423),

-- ACCESSORIES (category_id = 5)
(5, 'Logitech M240 Wireless Mouse', 'Logitech M240 Silent Bluetooth wireless mouse with SilentTouch technology for near-silent clicks. Compact ambidextrous design, optical sensor with 1000 DPI, single AA battery lasting up to 18 months, and easy Bluetooth pairing with multiple devices.', 1495.00, 1095.00, 60, 'https://cdn.dummyjson.com/product-images/mobile-accessories/selfie-stick-monopod/thumbnail.webp', 4.4, 234),
(5, 'Cosmic Byte CB-GK-18 Mechanical Keyboard', 'Cosmic Byte CB-GK-18 Firefly mechanical gaming keyboard with Outemu Blue switches and per-key RGB LED lighting. Features anti-ghosting with N-key rollover, durable metal chassis, detachable wrist rest, and braided USB-C cable for reliable connectivity.', 3499.00, 2499.00, 35, 'https://cdn.dummyjson.com/product-images/laptops/asus-zenbook-pro-dual-screen-laptop/1.webp', 4.2, 156),
(5, 'Belkin USB-C to USB-C Cable 2m', 'Belkin BoostCharge USB-C to USB-C cable (2 meters) with 60W Power Delivery and 480 Mbps data transfer. Durable braided nylon exterior with reinforced stress points, aluminum connectors, and compatibility with all USB-C devices including laptops and phones.', 999.00, 749.00, 150, 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-iphone-charger/thumbnail.webp', 4.5, 567),
(5, 'AmazonBasics Laptop Stand', 'AmazonBasics adjustable laptop stand with ventilated metal mesh platform. Supports laptops up to 15.6 inches, adjustable height and tilt angle, non-slip silicone pads, cable management system, and foldable design for portability.', 1899.00, 1299.00, 40, 'https://cdn.dummyjson.com/product-images/mobile-accessories/monopod/thumbnail.webp', 4.3, 189),
(5, 'Spigen Tough Armor Phone Case', 'Spigen Tough Armor protective phone case with dual-layer construction — TPU interior and polycarbonate exterior. Features Air Cushion technology for drop protection, reinforced kickstand for hands-free viewing, raised lip for camera lens protection, and tactile buttons.', 1299.00, 899.00, 120, 'https://cdn.dummyjson.com/product-images/mobile-accessories/iphone-12-silicone-case-with-magsafe-plum/thumbnail.webp', 4.6, 678),
(5, 'Belkin 15W Wireless Charger Pad', 'Belkin BoostCharge 15W wireless charging pad compatible with all Qi-enabled devices. Delivers up to 15W for supported devices, LED indicator for charging status, non-slip surface, slim and lightweight design, includes USB-C cable and power adapter.', 2499.00, 1799.00, 45, 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-airpower-wireless-charger/thumbnail.webp', 4.2, 312),

-- POWER BANKS (category_id = 6)
(6, 'Mi Power Bank 3i 10000mAh', 'Xiaomi Mi Power Bank 3i with 10000mAh capacity and 22.5W fast charging output. Dual USB-A output ports and USB-C/Micro-USB input, 12-layer circuit protection, low-power charging mode for wearables, and compact aluminum alloy casing.', 1299.00, 899.00, 80, 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-magsafe-battery-pack/thumbnail.webp', 4.3, 456),
(6, 'Ambrane 20000mAh Power Bank', 'Ambrane Stylo Pro 20000mAh power bank with 22.5W fast charging and PD Type-C output. Triple output ports (2x USB-A + 1x USB-C) for charging multiple devices simultaneously, LED battery indicator, built-in safeguards, and sleek matte finish.', 1999.00, 1399.00, 65, 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-magsafe-battery-pack/1.webp', 4.1, 345),
(6, 'Anker PowerCore 20000mAh', 'Anker PowerCore 20000mAh portable charger with PowerIQ and VoltageBoost technology for optimized charging speed. Dual USB-A output ports delivering up to 18W, USB-C and Micro-USB input, MultiProtect safety system, and textured anti-slip surface.', 3499.00, 2799.00, 30, 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-magsafe-battery-pack/2.webp', 4.5, 567),
(6, 'Portronics Power D 10K', 'Portronics Power D 10000mAh compact power bank with 22.5W fast output and 20W PD charging. Built-in LED digital display showing exact battery percentage, USB-C and USB-A dual output, short-circuit and overcharge protection, and pocket-friendly design.', 1499.00, 999.00, 100, 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-iphone-charger/1.webp', 4.0, 234),
(6, 'Samsung 25W Battery Pack 10000mAh', 'Samsung 25W Battery Pack with 10000mAh capacity and USB-C PD fast charging at 25W. USB-C in/out port plus USB-A output for dual-device charging, battery level LED indicator, compact and slim profile, and compatibility with Samsung Super Fast Charging.', 2999.00, 2299.00, 25, 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-iphone-charger/2.webp', 4.4, 189),

-- COMPUTER ACCESSORIES (category_id = 7)
(7, 'Logitech C920 HD Pro Webcam', 'Logitech C920 HD Pro webcam with Full HD 1080p video at 30fps and dual stereo microphones with automatic noise reduction. Features HD autofocus, light correction, universal clip mount, and works with all major video conferencing platforms.', 8999.00, 6999.00, 20, 'https://cdn.dummyjson.com/product-images/mobile-accessories/tv-studio-camera-pedestal/thumbnail.webp', 4.5, 345),
(7, 'Anker 4-Port USB 3.0 Hub', 'Anker 4-Port Ultra-Slim USB 3.0 data hub with transfer speeds up to 5Gbps. Features 4 USB-A 3.0 ports, compact and lightweight design, built-in 60cm cable, LED power indicator, and backward compatibility with USB 2.0 and 1.1 devices.', 1599.00, 999.00, 55, 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-iphone-charger/thumbnail.webp', 4.3, 267),
(7, 'Logitech MK270r Wireless Keyboard & Mouse Combo', 'Logitech MK270r wireless combo with full-size keyboard and ambidextrous mouse. Plug-and-play nano USB receiver, spill-resistant keyboard design, 8 multimedia hotkeys, optical mouse with 1000 DPI, and up to 24-month keyboard battery life.', 1995.00, 1495.00, 40, 'https://cdn.dummyjson.com/product-images/laptops/asus-zenbook-pro-dual-screen-laptop/2.webp', 4.2, 456),
(7, 'Samsung 870 EVO 500GB SSD', 'Samsung 870 EVO 500GB 2.5-inch SATA III internal SSD with sequential read speeds up to 560 MB/s and write speeds up to 530 MB/s. Features V-NAND technology, AES 256-bit encryption, Intelligent TurboWrite buffer, and TRIM support.', 4499.00, 3499.00, 35, 'https://cdn.dummyjson.com/product-images/laptops/huawei-matebook-x-pro/1.webp', 4.7, 789),
(7, 'KLIM Wind Laptop Cooling Pad', 'KLIM Wind laptop cooling pad with 4 high-performance fans spinning at 1200 RPM for maximum airflow. Supports laptops up to 17 inches, adjustable height with 2 positions, built-in dual USB ports, LED lighting effects, and ultra-quiet operation under 26dB.', 2499.00, 1799.00, 30, 'https://cdn.dummyjson.com/product-images/laptops/new-dell-xps-13-9300-laptop/1.webp', 4.1, 178),

-- TABLETS (category_id = 8)
(8, 'Samsung Galaxy Tab S6 Lite', 'Samsung Galaxy Tab S6 Lite with a 10.4-inch TFT display, Exynos 1280 processor, 4GB RAM, and 64GB expandable storage. Includes S Pen in the box, AKG-tuned dual speakers with Dolby Atmos, 7040mAh battery, and One UI for seamless multitasking.', 26999.00, 21999.00, 20, 'https://cdn.dummyjson.com/product-images/tablets/samsung-galaxy-tab-s8-plus-grey/thumbnail.webp', 4.3, 345),
(8, 'Lenovo Tab M10 Plus 3rd Gen', 'Lenovo Tab M10 Plus 3rd Gen with a 10.61-inch 2K IPS display (2000x1200) and quad speakers with Dolby Atmos. MediaTek Helio G80 processor, 4GB RAM, 128GB storage, 7700mAh battery with 20W fast charging, and Google Kids Space for family entertainment.', 17999.00, 13999.00, 35, 'https://cdn.dummyjson.com/product-images/tablets/samsung-galaxy-tab-white/thumbnail.webp', 4.1, 234),
(8, 'Redmi Pad SE', 'Redmi Pad SE featuring an 11-inch FHD+ display with 90Hz refresh rate and Dolby Atmos quad speakers. Snapdragon 680 processor, 6GB RAM, 128GB storage, 8000mAh battery lasting up to 10 hours of video playback, and a slim 7.36mm metal body.', 14999.00, 12499.00, 45, 'https://cdn.dummyjson.com/product-images/tablets/ipad-mini-2021-starlight/thumbnail.webp', 4.2, 189),
(8, 'OnePlus Pad Go', 'OnePlus Pad Go with an 11.35-inch 2.4K IPS display (2408x1720) and Dolby Atmos quad speakers. MediaTek Helio G99 processor, 8GB RAM, 128GB storage, 8000mAh battery with 33W SUPERVOOC charging, optional stylus support, and AI-powered features.', 19999.00, 16999.00, 25, 'https://cdn.dummyjson.com/product-images/tablets/samsung-galaxy-tab-s8-plus-grey/1.webp', 4.0, 156),
(8, 'Realme Pad 2', 'Realme Pad 2 featuring an 11.5-inch 2K display with 120Hz refresh rate and Dolby Atmos quad speakers. MediaTek Helio G99 processor, 6GB RAM (expandable to 12GB via Dynamic RAM), 128GB storage, 8360mAh battery with 33W Dart Charge, and stylus support.', 17999.00, 14999.00, 30, 'https://cdn.dummyjson.com/product-images/tablets/samsung-galaxy-tab-white/1.webp', 4.1, 123);

-- ============================================================
-- DONE! Verify the data
-- ============================================================
SELECT 'Categories: ' || COUNT(*)::text AS result FROM categories
UNION ALL
SELECT 'Products: ' || COUNT(*)::text FROM products;
