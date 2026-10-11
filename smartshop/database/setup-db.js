/**
 * SmartShop Database Setup Script
 * Creates tables and seeds data into Supabase
 * 
 * Usage: node setup-db.js
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Load env from backend
require('dotenv').config({ path: path.join(__dirname, '..', 'backend', '.env') });

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in backend/.env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// ============================================================
// Category and Product data
// ============================================================

const categories = [
  { name: 'Mobiles', description: 'Smartphones and mobile phones from top brands like Samsung, Vivo, Realme, and more', image_url: 'https://cdn.dummyjson.com/product-images/smartphones/samsung-galaxy-s8/thumbnail.webp' },
  { name: 'Laptops', description: 'Laptops for work, gaming, and everyday use from Lenovo, HP, Dell, ASUS, and Acer', image_url: 'https://cdn.dummyjson.com/product-images/laptops/new-dell-xps-13-9300-laptop/thumbnail.webp' },
  { name: 'Headphones', description: 'Wired and wireless headphones, earbuds, and noise-cancelling audio gear', image_url: 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-airpods-max-silver/thumbnail.webp' },
  { name: 'Smart Watches', description: 'Fitness trackers and smart watches with health monitoring features', image_url: 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-watch-series-4-gold/thumbnail.webp' },
  { name: 'Accessories', description: 'Phone cases, chargers, cables, stands, and other mobile accessories', image_url: 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-airpower-wireless-charger/thumbnail.webp' },
  { name: 'Power Banks', description: 'Portable power banks for charging on the go with fast charging support', image_url: 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-magsafe-battery-pack/thumbnail.webp' },
  { name: 'Computer Accessories', description: 'Keyboards, mice, webcams, USB hubs, SSDs, and laptop cooling pads', image_url: 'https://cdn.dummyjson.com/product-images/laptops/asus-zenbook-pro-dual-screen-laptop/thumbnail.webp' },
  { name: 'Tablets', description: 'Tablets for entertainment, productivity, and creative work', image_url: 'https://cdn.dummyjson.com/product-images/tablets/ipad-mini-2021-starlight/thumbnail.webp' },
];

// Products grouped by category name
const productsByCategory = {
  'Mobiles': [
    { name: 'Vivo T3x 5G', description: 'Vivo T3x 5G powered by Snapdragon 6 Gen 1 processor with 6GB RAM and 128GB storage. Features a 6.72-inch FHD+ display with 120Hz refresh rate, 50MP dual camera setup, and a massive 6000mAh battery with 44W fast charging for all-day usage.', price: 12999.00, discount_price: 10999.00, stock: 50, image_url: 'https://cdn.dummyjson.com/product-images/smartphones/vivo-s1/thumbnail.webp', rating: 4.2, review_count: 128 },
    { name: 'Samsung Galaxy A35 5G', description: 'Samsung Galaxy A35 5G with a stunning 6.6-inch Super AMOLED display running at 120Hz. Powered by Exynos 1380 chipset with 8GB RAM and 128GB internal storage. Sports a versatile 50MP triple camera system with OIS and a 5000mAh battery with 25W fast charging.', price: 25999.00, discount_price: 21999.00, stock: 35, image_url: 'https://cdn.dummyjson.com/product-images/smartphones/samsung-galaxy-s8/thumbnail.webp', rating: 4.3, review_count: 245 },
    { name: 'OnePlus Nord CE 4 Lite 5G', description: 'OnePlus Nord CE 4 Lite 5G featuring a 6.67-inch AMOLED display with 120Hz refresh rate and 2100 nits peak brightness. Snapdragon 695 processor with 8GB RAM, 128GB storage, 50MP AI camera, and 5500mAh battery with 80W SuperVOOC fast charging.', price: 19999.00, discount_price: 16999.00, stock: 40, image_url: 'https://cdn.dummyjson.com/product-images/smartphones/oppo-f19-pro-plus/thumbnail.webp', rating: 4.4, review_count: 312 },
    { name: 'Redmi Note 13 Pro 5G', description: 'Redmi Note 13 Pro 5G with a brilliant 6.67-inch AMOLED display at 120Hz. Qualcomm Snapdragon 7s Gen 2 chipset, 8GB RAM, 256GB storage, 200MP OIS main camera for stunning photos, and 5100mAh battery with 67W turbo charging.', price: 24999.00, discount_price: 21499.00, stock: 60, image_url: 'https://cdn.dummyjson.com/product-images/smartphones/realme-c35/thumbnail.webp', rating: 4.5, review_count: 456 },
    { name: 'Motorola Edge 50 Fusion', description: 'Motorola Edge 50 Fusion featuring a 6.7-inch pOLED display with 144Hz refresh rate and HDR10+ support. Powered by Snapdragon 7s Gen 2, 8GB RAM, 128GB storage. 50MP OIS camera with Sony LYTIA sensor, 5000mAh battery, and 68W TurboPower charging.', price: 22999.00, discount_price: 19999.00, stock: 30, image_url: 'https://cdn.dummyjson.com/product-images/smartphones/oppo-a57/thumbnail.webp', rating: 4.1, review_count: 89 },
    { name: 'Realme 12 Pro Plus 5G', description: 'Realme 12 Pro Plus 5G with a curved 6.7-inch AMOLED display at 120Hz. Features a periscope telephoto camera with 64MP primary lens and 3x optical zoom. Snapdragon 7s Gen 2 processor, 8GB RAM, 256GB storage, and 5000mAh battery with 67W SUPERVOOC.', price: 29999.00, discount_price: 25999.00, stock: 25, image_url: 'https://cdn.dummyjson.com/product-images/smartphones/realme-xt/thumbnail.webp', rating: 4.3, review_count: 178 },
    { name: 'iPhone 15', description: 'Apple iPhone 15 with the powerful A16 Bionic chip and Dynamic Island. Features a 6.1-inch Super Retina XDR display, 48MP advanced dual-camera system, USB-C connectivity, Ceramic Shield front, and all-day battery life with MagSafe wireless charging.', price: 79900.00, discount_price: 69999.00, stock: 20, image_url: 'https://cdn.dummyjson.com/product-images/smartphones/iphone-13-pro/thumbnail.webp', rating: 4.7, review_count: 892 },
  ],
  'Laptops': [
    { name: 'Lenovo IdeaPad Slim 3', description: 'Lenovo IdeaPad Slim 3 powered by AMD Ryzen 5 7520U processor with 8GB DDR5 RAM and 512GB SSD. Features a 15.6-inch Full HD IPS display with narrow bezels, Dolby Audio speakers, HD webcam with privacy shutter, and up to 10 hours of battery life.', price: 45990.00, discount_price: 38990.00, stock: 25, image_url: 'https://cdn.dummyjson.com/product-images/laptops/lenovo-yoga-920/thumbnail.webp', rating: 4.1, review_count: 234 },
    { name: 'HP Pavilion 15', description: 'HP Pavilion 15 with 13th Gen Intel Core i5-1335U, 16GB DDR4 RAM, and 512GB PCIe NVMe SSD. 15.6-inch Full HD IPS micro-edge display, Intel Iris Xe graphics, B&O audio with dual speakers, fingerprint reader, and backlit keyboard.', price: 62990.00, discount_price: 52990.00, stock: 15, image_url: 'https://cdn.dummyjson.com/product-images/laptops/huawei-matebook-x-pro/thumbnail.webp', rating: 4.3, review_count: 167 },
    { name: 'Dell Inspiron 15', description: 'Dell Inspiron 15 powered by 12th Gen Intel Core i5-1235U with 8GB DDR4 RAM and 512GB SSD. Featuring a 15.6-inch FHD WVA anti-glare display with ComfortView technology, integrated graphics, Waves MaxxAudio Pro, and carbon black finish.', price: 52490.00, discount_price: 44990.00, stock: 20, image_url: 'https://cdn.dummyjson.com/product-images/laptops/new-dell-xps-13-9300-laptop/thumbnail.webp', rating: 4.2, review_count: 198 },
    { name: 'ASUS Vivobook 15', description: 'ASUS Vivobook 15 featuring AMD Ryzen 5 5600H processor with 8GB RAM and 512GB SSD. 15.6-inch Full HD display with NanoEdge bezels, ASUS SonicMaster audio, ergonomic backlit keyboard with NumberPad 2.0, and up to 8 hours of battery life.', price: 42990.00, discount_price: 36990.00, stock: 30, image_url: 'https://cdn.dummyjson.com/product-images/laptops/asus-zenbook-pro-dual-screen-laptop/thumbnail.webp', rating: 4.0, review_count: 145 },
    { name: 'Acer Aspire 5', description: 'Acer Aspire 5 with 12th Gen Intel Core i5-1240P, 8GB DDR4 RAM, and 512GB Gen 4 SSD. Features a 14-inch Full HD IPS display, Intel Iris Xe graphics, Thunderbolt 4 port, fingerprint reader, backlit keyboard, and all-metal chassis.', price: 49990.00, discount_price: 42990.00, stock: 18, image_url: 'https://cdn.dummyjson.com/product-images/laptops/apple-macbook-pro-14-inch-space-grey/thumbnail.webp', rating: 4.4, review_count: 210 },
    { name: 'Lenovo LOQ 15', description: 'Lenovo LOQ 15 gaming laptop with 13th Gen Intel Core i5-13420H and NVIDIA GeForce RTX 3050 6GB. 15.6-inch Full HD IPS display with 144Hz refresh rate, 8GB DDR5 RAM, 512GB SSD, Nahimic 3D audio, and 60Whr battery with Rapid Charge Pro.', price: 64990.00, discount_price: 56990.00, stock: 12, image_url: 'https://cdn.dummyjson.com/product-images/laptops/lenovo-yoga-920/1.webp', rating: 4.5, review_count: 321 },
  ],
  'Headphones': [
    { name: 'Sony WH-1000XM5', description: 'Sony WH-1000XM5 industry-leading noise cancelling wireless headphones with Auto NC Optimizer, 30-hour battery life, multipoint connectivity, and exceptional Hi-Res audio quality. Features speak-to-chat, quick attention mode, and ultra-comfortable design.', price: 29990.00, discount_price: 24990.00, stock: 15, image_url: 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-airpods-max-silver/thumbnail.webp', rating: 4.8, review_count: 534 },
    { name: 'JBL Tune 770NC', description: 'JBL Tune 770NC wireless over-ear headphones with adaptive noise cancelling, JBL Pure Bass Sound, and up to 44 hours of battery life. Lightweight foldable design with soft padded headband, built-in microphone, and multi-point connection.', price: 7499.00, discount_price: 4999.00, stock: 45, image_url: 'https://cdn.dummyjson.com/product-images/mobile-accessories/beats-flex-wireless-earphones/thumbnail.webp', rating: 4.2, review_count: 278 },
    { name: 'boAt Rockerz 550', description: 'boAt Rockerz 550 over-ear wireless headphones with 50mm dynamic drivers for immersive audio. Features 20-hour playback, physical noise isolation, dual connectivity modes, soft padded ear cushions, and foldable design for easy portability.', price: 1999.00, discount_price: 1299.00, stock: 100, image_url: 'https://cdn.dummyjson.com/product-images/mobile-accessories/beats-flex-wireless-earphones/1.webp', rating: 4.0, review_count: 1245 },
    { name: 'boAt Nirvana Ion ANC', description: 'boAt Nirvana Ion ANC true wireless earbuds with active noise cancellation up to 32dB. Features 10mm drivers, crystal bionic sound, BEAST mode for low latency gaming, quad mics with ENx tech, IPX5 water resistance, and 32-hour total playtime.', price: 3499.00, discount_price: 1999.00, stock: 80, image_url: 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-airpods/thumbnail.webp', rating: 4.1, review_count: 678 },
    { name: 'OnePlus Buds 3', description: 'OnePlus Buds 3 flagship earbuds with 49dB adaptive noise cancellation and dual drivers (10.4mm + 6mm). Hi-Res Audio certified with LHDC 5.0 codec support, IP55 dust and water resistance, 44-hour total playtime, and sliding volume control.', price: 5499.00, discount_price: 4299.00, stock: 35, image_url: 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-airpods/1.webp', rating: 4.4, review_count: 345 },
    { name: 'Realme Buds Air 5 Pro', description: 'Realme Buds Air 5 Pro with 50dB active noise cancellation and dual-driver architecture (11mm + 6mm). Features 360-degree spatial audio, LDAC Hi-Res audio codec, up to 38 hours total playback, 6-mic AI call noise cancellation, and IP55 rating.', price: 4999.00, discount_price: 3499.00, stock: 55, image_url: 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-airpods/2.webp', rating: 4.3, review_count: 234 },
  ],
  'Smart Watches': [
    { name: 'Apple Watch Series 9', description: 'Apple Watch Series 9 GPS 41mm with the powerful S9 SiP chip and double tap gesture. Features an always-on Retina display up to 2000 nits, advanced health sensors including blood oxygen and ECG, crash detection, and up to 18 hours of battery life.', price: 41900.00, discount_price: 37900.00, stock: 15, image_url: 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-watch-series-4-gold/thumbnail.webp', rating: 4.7, review_count: 456 },
    { name: 'Samsung Galaxy Watch 6', description: 'Samsung Galaxy Watch 6 with a vibrant 1.5-inch Super AMOLED display and Exynos W930 processor. Comprehensive health monitoring with BioActive Sensor for heart rate, SpO2, body composition, sleep tracking, and up to 40 hours of battery life.', price: 28999.00, discount_price: 23999.00, stock: 20, image_url: 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-watch-series-4-gold/1.webp', rating: 4.4, review_count: 312 },
    { name: 'Noise ColorFit Pro 5', description: 'Noise ColorFit Pro 5 smartwatch with a 1.85-inch AMOLED display at 60Hz. Features Bluetooth calling, TruSync technology, 100+ sports modes, heart rate and SpO2 monitoring, smart DND mode, and up to 7 days of battery life with fast charging.', price: 4999.00, discount_price: 2999.00, stock: 70, image_url: 'https://cdn.dummyjson.com/product-images/mens-watches/brown-leather-belt-watch/thumbnail.webp', rating: 4.3, review_count: 567 },
    { name: 'boAt Wave Sigma 2', description: 'boAt Wave Sigma 2 smartwatch featuring a 2.01-inch HD display with 600 nits brightness. Includes Bluetooth calling, 100+ sports modes, SpO2, heart rate, and sleep monitoring. IP68 water resistance, smart notification alerts, and 10-day battery life.', price: 2499.00, discount_price: 1499.00, stock: 90, image_url: 'https://cdn.dummyjson.com/product-images/mens-watches/longines-master-collection/thumbnail.webp', rating: 4.0, review_count: 890 },
    { name: 'Fire-Boltt Phoenix Ultra', description: 'Fire-Boltt Phoenix Ultra luxury smartwatch with a 1.39-inch AMOLED display and stainless steel body. Features Bluetooth calling, always-on display, 120+ sports modes, SpO2 and heart rate tracking, rotating crown navigation, and 7-day battery.', price: 3999.00, discount_price: 1999.00, stock: 55, image_url: 'https://cdn.dummyjson.com/product-images/mens-watches/rolex-datejust/thumbnail.webp', rating: 3.9, review_count: 423 },
  ],
  'Accessories': [
    { name: 'Logitech M240 Wireless Mouse', description: 'Logitech M240 Silent Bluetooth wireless mouse with SilentTouch technology for near-silent clicks. Compact ambidextrous design, optical sensor with 1000 DPI, single AA battery lasting up to 18 months, and easy Bluetooth pairing with multiple devices.', price: 1495.00, discount_price: 1095.00, stock: 60, image_url: 'https://cdn.dummyjson.com/product-images/mobile-accessories/selfie-stick-monopod/thumbnail.webp', rating: 4.4, review_count: 234 },
    { name: 'Cosmic Byte CB-GK-18 Mechanical Keyboard', description: 'Cosmic Byte CB-GK-18 Firefly mechanical gaming keyboard with Outemu Blue switches and per-key RGB LED lighting. Features anti-ghosting with N-key rollover, durable metal chassis, detachable wrist rest, and braided USB-C cable for reliable connectivity.', price: 3499.00, discount_price: 2499.00, stock: 35, image_url: 'https://cdn.dummyjson.com/product-images/laptops/asus-zenbook-pro-dual-screen-laptop/1.webp', rating: 4.2, review_count: 156 },
    { name: 'Belkin USB-C to USB-C Cable 2m', description: 'Belkin BoostCharge USB-C to USB-C cable (2 meters) with 60W Power Delivery and 480 Mbps data transfer. Durable braided nylon exterior with reinforced stress points, aluminum connectors, and compatibility with all USB-C devices including laptops and phones.', price: 999.00, discount_price: 749.00, stock: 150, image_url: 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-iphone-charger/thumbnail.webp', rating: 4.5, review_count: 567 },
    { name: 'AmazonBasics Laptop Stand', description: 'AmazonBasics adjustable laptop stand with ventilated metal mesh platform. Supports laptops up to 15.6 inches, adjustable height and tilt angle, non-slip silicone pads, cable management system, and foldable design for portability.', price: 1899.00, discount_price: 1299.00, stock: 40, image_url: 'https://cdn.dummyjson.com/product-images/mobile-accessories/monopod/thumbnail.webp', rating: 4.3, review_count: 189 },
    { name: 'Spigen Tough Armor Phone Case', description: 'Spigen Tough Armor protective phone case with dual-layer construction — TPU interior and polycarbonate exterior. Features Air Cushion technology for drop protection, reinforced kickstand for hands-free viewing, raised lip for camera lens protection, and tactile buttons.', price: 1299.00, discount_price: 899.00, stock: 120, image_url: 'https://cdn.dummyjson.com/product-images/mobile-accessories/iphone-12-silicone-case-with-magsafe-plum/thumbnail.webp', rating: 4.6, review_count: 678 },
    { name: 'Belkin 15W Wireless Charger Pad', description: 'Belkin BoostCharge 15W wireless charging pad compatible with all Qi-enabled devices. Delivers up to 15W for supported devices, LED indicator for charging status, non-slip surface, slim and lightweight design, includes USB-C cable and power adapter.', price: 2499.00, discount_price: 1799.00, stock: 45, image_url: 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-airpower-wireless-charger/thumbnail.webp', rating: 4.2, review_count: 312 },
  ],
  'Power Banks': [
    { name: 'Mi Power Bank 3i 10000mAh', description: 'Xiaomi Mi Power Bank 3i with 10000mAh capacity and 22.5W fast charging output. Dual USB-A output ports and USB-C/Micro-USB input, 12-layer circuit protection, low-power charging mode for wearables, and compact aluminum alloy casing.', price: 1299.00, discount_price: 899.00, stock: 80, image_url: 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-magsafe-battery-pack/thumbnail.webp', rating: 4.3, review_count: 456 },
    { name: 'Ambrane 20000mAh Power Bank', description: 'Ambrane Stylo Pro 20000mAh power bank with 22.5W fast charging and PD Type-C output. Triple output ports (2x USB-A + 1x USB-C) for charging multiple devices simultaneously, LED battery indicator, built-in safeguards, and sleek matte finish.', price: 1999.00, discount_price: 1399.00, stock: 65, image_url: 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-magsafe-battery-pack/1.webp', rating: 4.1, review_count: 345 },
    { name: 'Anker PowerCore 20000mAh', description: 'Anker PowerCore 20000mAh portable charger with PowerIQ and VoltageBoost technology for optimized charging speed. Dual USB-A output ports delivering up to 18W, USB-C and Micro-USB input, MultiProtect safety system, and textured anti-slip surface.', price: 3499.00, discount_price: 2799.00, stock: 30, image_url: 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-magsafe-battery-pack/2.webp', rating: 4.5, review_count: 567 },
    { name: 'Portronics Power D 10K', description: 'Portronics Power D 10000mAh compact power bank with 22.5W fast output and 20W PD charging. Built-in LED digital display showing exact battery percentage, USB-C and USB-A dual output, short-circuit and overcharge protection, and pocket-friendly design.', price: 1499.00, discount_price: 999.00, stock: 100, image_url: 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-iphone-charger/1.webp', rating: 4.0, review_count: 234 },
    { name: 'Samsung 25W Battery Pack 10000mAh', description: 'Samsung 25W Battery Pack with 10000mAh capacity and USB-C PD fast charging at 25W. USB-C in/out port plus USB-A output for dual-device charging, battery level LED indicator, compact and slim profile, and compatibility with Samsung Super Fast Charging.', price: 2999.00, discount_price: 2299.00, stock: 25, image_url: 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-iphone-charger/2.webp', rating: 4.4, review_count: 189 },
  ],
  'Computer Accessories': [
    { name: 'Logitech C920 HD Pro Webcam', description: 'Logitech C920 HD Pro webcam with Full HD 1080p video at 30fps and dual stereo microphones with automatic noise reduction. Features HD autofocus, light correction, universal clip mount, and works with all major video conferencing platforms.', price: 8999.00, discount_price: 6999.00, stock: 20, image_url: 'https://cdn.dummyjson.com/product-images/mobile-accessories/tv-studio-camera-pedestal/thumbnail.webp', rating: 4.5, review_count: 345 },
    { name: 'Anker 4-Port USB 3.0 Hub', description: 'Anker 4-Port Ultra-Slim USB 3.0 data hub with transfer speeds up to 5Gbps. Features 4 USB-A 3.0 ports, compact and lightweight design, built-in 60cm cable, LED power indicator, and backward compatibility with USB 2.0 and 1.1 devices.', price: 1599.00, discount_price: 999.00, stock: 55, image_url: 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-iphone-charger/thumbnail.webp', rating: 4.3, review_count: 267 },
    { name: 'Logitech MK270r Wireless Keyboard & Mouse Combo', description: 'Logitech MK270r wireless combo with full-size keyboard and ambidextrous mouse. Plug-and-play nano USB receiver, spill-resistant keyboard design, 8 multimedia hotkeys, optical mouse with 1000 DPI, and up to 24-month keyboard battery life.', price: 1995.00, discount_price: 1495.00, stock: 40, image_url: 'https://cdn.dummyjson.com/product-images/laptops/asus-zenbook-pro-dual-screen-laptop/2.webp', rating: 4.2, review_count: 456 },
    { name: 'Samsung 870 EVO 500GB SSD', description: 'Samsung 870 EVO 500GB 2.5-inch SATA III internal SSD with sequential read speeds up to 560 MB/s and write speeds up to 530 MB/s. Features V-NAND technology, AES 256-bit encryption, Intelligent TurboWrite buffer, and TRIM support.', price: 4499.00, discount_price: 3499.00, stock: 35, image_url: 'https://cdn.dummyjson.com/product-images/laptops/huawei-matebook-x-pro/1.webp', rating: 4.7, review_count: 789 },
    { name: 'KLIM Wind Laptop Cooling Pad', description: 'KLIM Wind laptop cooling pad with 4 high-performance fans spinning at 1200 RPM for maximum airflow. Supports laptops up to 17 inches, adjustable height with 2 positions, built-in dual USB ports, LED lighting effects, and ultra-quiet operation under 26dB.', price: 2499.00, discount_price: 1799.00, stock: 30, image_url: 'https://cdn.dummyjson.com/product-images/laptops/new-dell-xps-13-9300-laptop/1.webp', rating: 4.1, review_count: 178 },
  ],
  'Tablets': [
    { name: 'Samsung Galaxy Tab S6 Lite', description: 'Samsung Galaxy Tab S6 Lite with a 10.4-inch TFT display, Exynos 1280 processor, 4GB RAM, and 64GB expandable storage. Includes S Pen in the box, AKG-tuned dual speakers with Dolby Atmos, 7040mAh battery, and One UI for seamless multitasking.', price: 26999.00, discount_price: 21999.00, stock: 20, image_url: 'https://cdn.dummyjson.com/product-images/tablets/samsung-galaxy-tab-s8-plus-grey/thumbnail.webp', rating: 4.3, review_count: 345 },
    { name: 'Lenovo Tab M10 Plus 3rd Gen', description: 'Lenovo Tab M10 Plus 3rd Gen with a 10.61-inch 2K IPS display (2000x1200) and quad speakers with Dolby Atmos. MediaTek Helio G80 processor, 4GB RAM, 128GB storage, 7700mAh battery with 20W fast charging, and Google Kids Space for family entertainment.', price: 17999.00, discount_price: 13999.00, stock: 35, image_url: 'https://cdn.dummyjson.com/product-images/tablets/samsung-galaxy-tab-white/thumbnail.webp', rating: 4.1, review_count: 234 },
    { name: 'Redmi Pad SE', description: 'Redmi Pad SE featuring an 11-inch FHD+ display with 90Hz refresh rate and Dolby Atmos quad speakers. Snapdragon 680 processor, 6GB RAM, 128GB storage, 8000mAh battery lasting up to 10 hours of video playback, and a slim 7.36mm metal body.', price: 14999.00, discount_price: 12499.00, stock: 45, image_url: 'https://cdn.dummyjson.com/product-images/tablets/ipad-mini-2021-starlight/thumbnail.webp', rating: 4.2, review_count: 189 },
    { name: 'OnePlus Pad Go', description: 'OnePlus Pad Go with an 11.35-inch 2.4K IPS display (2408x1720) and Dolby Atmos quad speakers. MediaTek Helio G99 processor, 8GB RAM, 128GB storage, 8000mAh battery with 33W SUPERVOOC charging, optional stylus support, and AI-powered features.', price: 19999.00, discount_price: 16999.00, stock: 25, image_url: 'https://cdn.dummyjson.com/product-images/tablets/samsung-galaxy-tab-s8-plus-grey/1.webp', rating: 4.0, review_count: 156 },
    { name: 'Realme Pad 2', description: 'Realme Pad 2 featuring an 11.5-inch 2K display with 120Hz refresh rate and Dolby Atmos quad speakers. MediaTek Helio G99 processor, 6GB RAM (expandable to 12GB via Dynamic RAM), 128GB storage, 8360mAh battery with 33W Dart Charge, and stylus support.', price: 17999.00, discount_price: 14999.00, stock: 30, image_url: 'https://cdn.dummyjson.com/product-images/tablets/samsung-galaxy-tab-white/1.webp', rating: 4.1, review_count: 123 },
  ],
};

// ============================================================
// Main setup function
// ============================================================
async function setupDatabase() {
  console.log('🚀 SmartShop Database Setup');
  console.log('='.repeat(50));

  // Step 1: Insert categories
  console.log('\n📂 Step 1: Inserting categories...');
  const { data: insertedCategories, error: catError } = await supabase
    .from('categories')
    .upsert(categories, { onConflict: 'name', ignoreDuplicates: false })
    .select();

  if (catError) {
    console.error('❌ Failed to insert categories:', catError.message);
    console.log('\n⚠️  Make sure you have run schema.sql first in the Supabase SQL Editor.');
    console.log('   Go to: Supabase Dashboard → SQL Editor → paste schema.sql → Run');
    process.exit(1);
  }

  console.log(`✅ ${insertedCategories.length} categories inserted/updated`);
  insertedCategories.forEach(c => console.log(`   • ${c.name} (id: ${c.id})`));

  // Build a name → id map
  const categoryMap = {};
  insertedCategories.forEach(c => { categoryMap[c.name] = c.id; });

  // Step 2: Insert products
  console.log('\n📦 Step 2: Inserting products...');
  let totalInserted = 0;

  for (const [categoryName, products] of Object.entries(productsByCategory)) {
    const categoryId = categoryMap[categoryName];
    if (!categoryId) {
      console.error(`❌ Category "${categoryName}" not found. Skipping...`);
      continue;
    }

    const productsWithCategoryId = products.map(p => ({
      ...p,
      category_id: categoryId,
    }));

    const { data: insertedProducts, error: prodError } = await supabase
      .from('products')
      .upsert(productsWithCategoryId, { onConflict: 'name', ignoreDuplicates: true })
      .select('id, name');

    if (prodError) {
      console.error(`❌ Failed to insert ${categoryName} products:`, prodError.message);
      
      // Fallback: insert one by one
      console.log(`   ↻ Trying individual inserts for ${categoryName}...`);
      for (const prod of productsWithCategoryId) {
        const { error: singleErr } = await supabase
          .from('products')
          .insert(prod);
        if (singleErr) {
          if (singleErr.message.includes('duplicate') || singleErr.code === '23505') {
            console.log(`   ⊘ Skipped (exists): ${prod.name}`);
          } else {
            console.error(`   ✗ Failed: ${prod.name} — ${singleErr.message}`);
          }
        } else {
          totalInserted++;
          console.log(`   ✓ ${prod.name}`);
        }
      }
    } else {
      totalInserted += insertedProducts?.length || 0;
      console.log(`   ✅ ${categoryName}: ${insertedProducts?.length || 0} products`);
    }
  }

  // Step 3: Verify
  console.log('\n📊 Step 3: Verification...');
  const { count: productCount } = await supabase
    .from('products')
    .select('*', { count: 'exact', head: true });

  const { count: categoryCount } = await supabase
    .from('categories')
    .select('*', { count: 'exact', head: true });

  console.log(`   Categories in DB: ${categoryCount}`);
  console.log(`   Products in DB:   ${productCount}`);

  console.log('\n' + '='.repeat(50));
  console.log('✅ Database setup complete!');
  console.log('='.repeat(50));
}

setupDatabase().catch(err => {
  console.error('💥 Unexpected error:', err);
  process.exit(1);
});
