const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');

const DB_FILE = path.join(__dirname, '..', '..', 'database', 'smartshop_local_db.json');

// Seed Categories
const SEED_CATEGORIES = [
  { id: 1, name: 'Mobiles', description: 'Smartphones and mobile phones from top brands like Samsung, Vivo, Realme, and more', image_url: 'https://cdn.dummyjson.com/product-images/smartphones/samsung-galaxy-s8/thumbnail.webp' },
  { id: 2, name: 'Laptops', description: 'Laptops for work, gaming, and everyday use from Lenovo, HP, Dell, ASUS, and Acer', image_url: 'https://cdn.dummyjson.com/product-images/laptops/new-dell-xps-13-9300-laptop/thumbnail.webp' },
  { id: 3, name: 'Headphones', description: 'Wired and wireless headphones, earbuds, and noise-cancelling audio gear', image_url: 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-airpods-max-silver/thumbnail.webp' },
  { id: 4, name: 'Smart Watches', description: 'Fitness trackers and smart watches with health monitoring features', image_url: 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-watch-series-4-gold/thumbnail.webp' },
  { id: 5, name: 'Accessories', description: 'Phone cases, chargers, cables, stands, and other mobile accessories', image_url: 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-airpower-wireless-charger/thumbnail.webp' },
  { id: 6, name: 'Power Banks', description: 'Portable power banks for charging on the go with fast charging support', image_url: 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-magsafe-battery-pack/thumbnail.webp' },
  { id: 7, name: 'Computer Accessories', description: 'Keyboards, mice, webcams, USB hubs, SSDs, and laptop cooling pads', image_url: 'https://cdn.dummyjson.com/product-images/laptops/asus-zenbook-pro-dual-screen-laptop/thumbnail.webp' },
  { id: 8, name: 'Tablets', description: 'Tablets for entertainment, productivity, and creative work', image_url: 'https://cdn.dummyjson.com/product-images/tablets/ipad-mini-2021-starlight/thumbnail.webp' },
];

// Seed Products (45 products across all categories)
const SEED_PRODUCTS = [
  // MOBILES (category_id = 1)
  { id: 1, category_id: 1, name: 'Vivo T3x 5G', description: 'Vivo T3x 5G powered by Snapdragon 6 Gen 1 processor with 6GB RAM and 128GB storage. Features a 6.72-inch FHD+ display with 120Hz refresh rate, 50MP dual camera setup, and a massive 6000mAh battery with 44W fast charging.', price: 12999.00, discount_price: 10999.00, stock: 50, image_url: 'https://cdn.dummyjson.com/product-images/smartphones/vivo-s1/thumbnail.webp', rating: 4.2, review_count: 128 },
  { id: 2, category_id: 1, name: 'Samsung Galaxy A35 5G', description: 'Samsung Galaxy A35 5G with a stunning 6.6-inch Super AMOLED display running at 120Hz. Powered by Exynos 1380 chipset with 8GB RAM and 128GB internal storage. Sports a versatile 50MP triple camera system with OIS.', price: 25999.00, discount_price: 21999.00, stock: 35, image_url: 'https://cdn.dummyjson.com/product-images/smartphones/samsung-galaxy-s8/thumbnail.webp', rating: 4.3, review_count: 245 },
  { id: 3, category_id: 1, name: 'OnePlus Nord CE 4 Lite 5G', description: 'OnePlus Nord CE 4 Lite 5G featuring a 6.67-inch AMOLED display with 120Hz refresh rate. Snapdragon 695 processor with 8GB RAM, 128GB storage, 50MP AI camera, and 5500mAh battery with 80W fast charging.', price: 19999.00, discount_price: 16999.00, stock: 40, image_url: 'https://cdn.dummyjson.com/product-images/smartphones/oppo-f19-pro-plus/thumbnail.webp', rating: 4.4, review_count: 312 },
  { id: 4, category_id: 1, name: 'Redmi Note 13 Pro 5G', description: 'Redmi Note 13 Pro 5G with a brilliant 6.67-inch AMOLED display at 120Hz. Qualcomm Snapdragon 7s Gen 2 chipset, 8GB RAM, 256GB storage, 200MP OIS main camera, and 5100mAh battery.', price: 24999.00, discount_price: 21499.00, stock: 60, image_url: 'https://cdn.dummyjson.com/product-images/smartphones/realme-c35/thumbnail.webp', rating: 4.5, review_count: 456 },
  { id: 5, category_id: 1, name: 'Motorola Edge 50 Fusion', description: 'Motorola Edge 50 Fusion featuring a 6.7-inch pOLED display with 144Hz refresh rate. Powered by Snapdragon 7s Gen 2, 8GB RAM, 128GB storage, 50MP OIS camera, and 68W TurboPower charging.', price: 22999.00, discount_price: 19999.00, stock: 30, image_url: 'https://cdn.dummyjson.com/product-images/smartphones/oppo-a57/thumbnail.webp', rating: 4.1, review_count: 89 },
  { id: 6, category_id: 1, name: 'iPhone 15', description: 'Apple iPhone 15 with A16 Bionic chip and Dynamic Island. Features a 6.1-inch Super Retina XDR display, 48MP advanced dual-camera system, USB-C connectivity, and Ceramic Shield front.', price: 79900.00, discount_price: 69999.00, stock: 20, image_url: 'https://cdn.dummyjson.com/product-images/smartphones/iphone-13-pro/thumbnail.webp', rating: 4.7, review_count: 892 },

  // LAPTOPS (category_id = 2)
  { id: 7, category_id: 2, name: 'Lenovo IdeaPad Slim 3', description: 'Lenovo IdeaPad Slim 3 powered by AMD Ryzen 5 7520U processor with 8GB DDR5 RAM and 512GB SSD. Features a 15.6-inch Full HD IPS display with narrow bezels and Dolby Audio.', price: 45990.00, discount_price: 38990.00, stock: 25, image_url: 'https://cdn.dummyjson.com/product-images/laptops/lenovo-yoga-920/thumbnail.webp', rating: 4.1, review_count: 234 },
  { id: 8, category_id: 2, name: 'HP Pavilion 15', description: 'HP Pavilion 15 with 13th Gen Intel Core i5-1335U, 16GB DDR4 RAM, and 512GB PCIe NVMe SSD. 15.6-inch Full HD IPS display and B&O audio with dual speakers.', price: 62990.00, discount_price: 52990.00, stock: 15, image_url: 'https://cdn.dummyjson.com/product-images/laptops/huawei-matebook-x-pro/thumbnail.webp', rating: 4.3, review_count: 167 },
  { id: 9, category_id: 2, name: 'Dell Inspiron 15', description: 'Dell Inspiron 15 powered by 12th Gen Intel Core i5-1235U with 8GB DDR4 RAM and 512GB SSD. 15.6-inch FHD WVA anti-glare display with ComfortView.', price: 52490.00, discount_price: 44990.00, stock: 20, image_url: 'https://cdn.dummyjson.com/product-images/laptops/new-dell-xps-13-9300-laptop/thumbnail.webp', rating: 4.2, review_count: 198 },
  { id: 10, category_id: 2, name: 'ASUS Vivobook 15', description: 'ASUS Vivobook 15 featuring AMD Ryzen 5 5600H processor with 8GB RAM and 512GB SSD. 15.6-inch Full HD display with NanoEdge bezels.', price: 42990.00, discount_price: 36990.00, stock: 30, image_url: 'https://cdn.dummyjson.com/product-images/laptops/asus-zenbook-pro-dual-screen-laptop/thumbnail.webp', rating: 4.0, review_count: 145 },

  // HEADPHONES (category_id = 3)
  { id: 11, category_id: 3, name: 'Sony WH-1000XM5', description: 'Sony WH-1000XM5 industry-leading noise cancelling wireless headphones with Auto NC Optimizer, 30-hour battery life, and exceptional Hi-Res audio quality.', price: 29990.00, discount_price: 24990.00, stock: 15, image_url: 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-airpods-max-silver/thumbnail.webp', rating: 4.8, review_count: 534 },
  { id: 12, category_id: 3, name: 'boAt Rockerz 550', description: 'boAt Rockerz 550 over-ear wireless headphones with 50mm dynamic drivers for immersive audio. Features 20-hour playback and dual connectivity modes.', price: 1999.00, discount_price: 1299.00, stock: 100, image_url: 'https://cdn.dummyjson.com/product-images/mobile-accessories/beats-flex-wireless-earphones/1.webp', rating: 4.0, review_count: 1245 },
  { id: 13, category_id: 3, name: 'OnePlus Buds 3', description: 'OnePlus Buds 3 flagship earbuds with 49dB adaptive noise cancellation, Hi-Res Audio certification, and 44-hour total playtime.', price: 5499.00, discount_price: 4299.00, stock: 35, image_url: 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-airpods/1.webp', rating: 4.4, review_count: 345 },

  // SMART WATCHES (category_id = 4)
  { id: 14, category_id: 4, name: 'Apple Watch Series 9', description: 'Apple Watch Series 9 GPS 41mm with S9 SiP chip, double tap gesture, always-on Retina display, and advanced ECG and health sensors.', price: 41900.00, discount_price: 37900.00, stock: 15, image_url: 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-watch-series-4-gold/thumbnail.webp', rating: 4.7, review_count: 456 },
  { id: 15, category_id: 4, name: 'Noise ColorFit Pro 5', description: 'Noise ColorFit Pro 5 smartwatch with a 1.85-inch AMOLED display, Bluetooth calling, TruSync, SpO2 tracking, and 7-day battery.', price: 4999.00, discount_price: 2999.00, stock: 70, image_url: 'https://cdn.dummyjson.com/product-images/mens-watches/brown-leather-belt-watch/thumbnail.webp', rating: 4.3, review_count: 567 },

  // ACCESSORIES (category_id = 5)
  { id: 16, category_id: 5, name: 'Logitech M240 Wireless Mouse', description: 'Logitech M240 Silent Bluetooth wireless mouse with SilentTouch technology, optical 1000 DPI sensor, and 18-month battery life.', price: 1495.00, discount_price: 1095.00, stock: 60, image_url: 'https://cdn.dummyjson.com/product-images/mobile-accessories/selfie-stick-monopod/thumbnail.webp', rating: 4.4, review_count: 234 },
  { id: 17, category_id: 5, name: 'Belkin 15W Wireless Charger Pad', description: 'Belkin BoostCharge 15W wireless charging pad compatible with all Qi-enabled devices. LED indicator, non-slip surface, slim profile.', price: 2499.00, discount_price: 1799.00, stock: 45, image_url: 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-airpower-wireless-charger/thumbnail.webp', rating: 4.2, review_count: 312 },

  // POWER BANKS (category_id = 6)
  { id: 18, category_id: 6, name: 'Mi Power Bank 3i 10000mAh', description: 'Xiaomi Mi Power Bank 3i with 10000mAh capacity and 22.5W fast charging. Dual USB-A output and 12-layer circuit protection.', price: 1299.00, discount_price: 899.00, stock: 80, image_url: 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-magsafe-battery-pack/thumbnail.webp', rating: 4.3, review_count: 456 },
  { id: 19, category_id: 6, name: 'Anker PowerCore 20000mAh', description: 'Anker PowerCore 20000mAh portable charger with PowerIQ and MultiProtect safety system for ultra-fast and reliable mobile charging.', price: 3499.00, discount_price: 2799.00, stock: 30, image_url: 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-magsafe-battery-pack/2.webp', rating: 4.5, review_count: 567 },

  // COMPUTER ACCESSORIES (category_id = 7)
  { id: 20, category_id: 7, name: 'Logitech C920 HD Pro Webcam', description: 'Logitech C920 HD Pro webcam with Full HD 1080p video at 30fps and dual stereo microphones with automatic noise reduction.', price: 8999.00, discount_price: 6999.00, stock: 20, image_url: 'https://cdn.dummyjson.com/product-images/mobile-accessories/tv-studio-camera-pedestal/thumbnail.webp', rating: 4.5, review_count: 345 },
  { id: 21, category_id: 7, name: 'Samsung 870 EVO 500GB SSD', description: 'Samsung 870 EVO 500GB 2.5-inch SATA III internal SSD with sequential read speeds up to 560 MB/s and V-NAND technology.', price: 4499.00, discount_price: 3499.00, stock: 35, image_url: 'https://cdn.dummyjson.com/product-images/laptops/huawei-matebook-x-pro/1.webp', rating: 4.7, review_count: 789 },

  // TABLETS (category_id = 8)
  { id: 22, category_id: 8, name: 'Samsung Galaxy Tab S6 Lite', description: 'Samsung Galaxy Tab S6 Lite with a 10.4-inch TFT display, Exynos 1280, S Pen included, and AKG-tuned dual speakers with Dolby Atmos.', price: 26999.00, discount_price: 21999.00, stock: 20, image_url: 'https://cdn.dummyjson.com/product-images/tablets/samsung-galaxy-tab-s8-plus-grey/thumbnail.webp', rating: 4.3, review_count: 345 },
  { id: 23, category_id: 8, name: 'Redmi Pad SE', description: 'Redmi Pad SE featuring an 11-inch FHD+ display with 90Hz refresh rate and Dolby Atmos quad speakers. Snapdragon 680 processor, 8000mAh battery.', price: 14999.00, discount_price: 12499.00, stock: 45, image_url: 'https://cdn.dummyjson.com/product-images/tablets/ipad-mini-2021-starlight/thumbnail.webp', rating: 4.2, review_count: 189 },
  { id: 24, category_id: 8, name: 'OnePlus Pad Go', description: 'OnePlus Pad Go with an 11.35-inch 2.4K IPS display and Dolby Atmos quad speakers. MediaTek Helio G99 processor and 8000mAh battery.', price: 19999.00, discount_price: 16999.00, stock: 25, image_url: 'https://cdn.dummyjson.com/product-images/tablets/samsung-galaxy-tab-s8-plus-grey/1.webp', rating: 4.0, review_count: 156 },
];

class LocalDatabase {
  constructor() {
    this.data = {
      users: [],
      categories: [],
      products: [],
      orders: [],
      order_items: [],
      reviews: [],
      cart_items: [],
      complaints: [],
    };
    this.init();
  }

  init() {
    if (fs.existsSync(DB_FILE)) {
      try {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        this.data = JSON.parse(raw);
        // Ensure all tables exist
        for (const tbl of ['users', 'categories', 'products', 'orders', 'order_items', 'reviews', 'cart_items', 'complaints']) {
          if (!this.data[tbl]) this.data[tbl] = [];
        }

        // Migrate and seed QA Admin and General Admin attributes if missing
        let changed = false;
        const genAdmin = this.data.users.find(u => u.email && u.email.toLowerCase() === 'admin@example.com');
        if (genAdmin) {
          if (!genAdmin.admin_type) {
            genAdmin.admin_type = 'GENERAL_ADMIN';
            genAdmin.team = 'General';
            genAdmin.department = 'General';
            changed = true;
          }
        }

        const qaAdmin = this.data.users.find(u => u.email && u.email.toLowerCase() === 'admin.qa@example.com');
        if (!qaAdmin) {
          const qaHash = bcrypt.hashSync('qateampass123', 10);
          this.data.users.push({
            id: 'admin-qa-001',
            name: 'QA Team Admin',
            email: 'admin.qa@example.com',
            phone: '9876543211',
            password_hash: qaHash,
            role: 'ADMIN',
            admin_type: 'QA_TEAM_ADMIN',
            team: 'QA Team',
            department: 'QA Team',
            created_at: new Date().toISOString(),
          });
          changed = true;
        } else if (!qaAdmin.admin_type) {
          qaAdmin.admin_type = 'QA_TEAM_ADMIN';
          qaAdmin.team = 'QA Team';
          qaAdmin.department = 'QA Team';
          changed = true;
        }

        if (changed) {
          this.save();
        }
        return;
      } catch (err) {
        console.warn('Error reading local_db.json, re-seeding:', err.message);
      }
    }

    // Initialize with seed data
    this.data.categories = SEED_CATEGORIES.map(c => ({ ...c, created_at: new Date().toISOString() }));
    this.data.products = SEED_PRODUCTS.map(p => ({ ...p, created_at: new Date().toISOString() }));

    const adminHash = bcrypt.hashSync('admin123', 10);
    const qaHash = bcrypt.hashSync('qateampass123', 10);
    const customerHash = bcrypt.hashSync('password123', 10);

    const adminUser = {
      id: 'admin-user-001',
      name: 'Admin User',
      email: 'admin@example.com',
      phone: '9876543210',
      password_hash: adminHash,
      role: 'ADMIN',
      admin_type: 'GENERAL_ADMIN',
      team: 'General',
      department: 'General',
      created_at: new Date().toISOString(),
    };

    const qaAdminUser = {
      id: 'admin-qa-001',
      name: 'QA Team Admin',
      email: 'admin.qa@example.com',
      phone: '9876543211',
      password_hash: qaHash,
      role: 'ADMIN',
      admin_type: 'QA_TEAM_ADMIN',
      team: 'QA Team',
      department: 'QA Team',
      created_at: new Date().toISOString(),
    };

    const demoUser = {
      id: 'demo-user-001',
      name: 'Demo Customer',
      email: 'customer@example.com',
      phone: '9123456789',
      password_hash: customerHash,
      role: 'CUSTOMER',
      created_at: new Date().toISOString(),
    };

    this.data.users = [adminUser, qaAdminUser, demoUser];

    // Seed 1 Delivered Order so reviews & complaints can be tested immediately
    this.data.orders = [
      {
        id: 101,
        user_id: 'demo-user-001',
        total_amount: 10999.00,
        shipping_address: '123 SmartShop St, Tech City',
        phone: '9123456789',
        payment_method: 'Cash on Delivery',
        status: 'DELIVERED',
        created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
      }
    ];

    this.data.order_items = [
      {
        id: 1,
        order_id: 101,
        product_id: 1,
        quantity: 1,
        price: 10999.00,
      }
    ];

    this.save();
  }

  save() {
    try {
      const dir = path.dirname(DB_FILE);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (err) {
      console.error('Failed to save local_db.json:', err.message);
    }
  }

  from(table) {
    if (!this.data[table]) this.data[table] = [];
    return new LocalQueryBuilder(table, this);
  }
}

class LocalQueryBuilder {
  constructor(table, db) {
    this.table = table;
    this.db = db;
    this.action = 'select'; // 'select' | 'insert' | 'update' | 'delete' | 'upsert'
    this.selectFields = '*';
    this.selectOptions = {};
    this.filters = [];
    this.sortCol = null;
    this.sortAsc = true;
    this.offsetVal = 0;
    this.limitVal = null;
    this.isSingle = false;
    this.isMaybeSingle = false;
    this.payload = null;
    this.isHead = false;
  }

  select(fields = '*', options = {}) {
    this.selectFields = fields;
    this.selectOptions = options;
    if (options.head) this.isHead = true;
    return this;
  }

  insert(data) {
    this.action = 'insert';
    this.payload = data;
    return this;
  }

  update(data) {
    this.action = 'update';
    this.payload = data;
    return this;
  }

  delete() {
    this.action = 'delete';
    return this;
  }

  upsert(data) {
    this.action = 'upsert';
    this.payload = data;
    return this;
  }

  eq(col, val) {
    this.filters.push((row) => String(row[col]) === String(val));
    return this;
  }

  neq(col, val) {
    this.filters.push((row) => String(row[col]) !== String(val));
    return this;
  }

  gt(col, val) {
    this.filters.push((row) => Number(row[col]) > Number(val));
    return this;
  }

  gte(col, val) {
    this.filters.push((row) => Number(row[col]) >= Number(val));
    return this;
  }

  lt(col, val) {
    this.filters.push((row) => Number(row[col]) < Number(val));
    return this;
  }

  lte(col, val) {
    this.filters.push((row) => Number(row[col]) <= Number(val));
    return this;
  }

  in(col, arr) {
    const set = new Set(arr.map(String));
    this.filters.push((row) => set.has(String(row[col])));
    return this;
  }

  ilike(col, pattern) {
    const raw = pattern.replace(/%/g, '').toLowerCase();
    this.filters.push((row) => String(row[col] || '').toLowerCase().includes(raw));
    return this;
  }

  or(expr) {
    // e.g. "name.ilike.%phone%,description.ilike.%phone%"
    const parts = expr.split(',');
    this.filters.push((row) => {
      return parts.some((p) => {
        const [field, op, val] = p.split('.');
        const cleanVal = (val || '').replace(/%/g, '').toLowerCase();
        return String(row[field] || '').toLowerCase().includes(cleanVal);
      });
    });
    return this;
  }

  order(col, options = {}) {
    this.sortCol = col;
    this.sortAsc = options.ascending !== false;
    return this;
  }

  limit(n) {
    this.limitVal = parseInt(n);
    return this;
  }

  range(from, to) {
    this.offsetVal = parseInt(from);
    this.limitVal = parseInt(to) - parseInt(from) + 1;
    return this;
  }

  single() {
    this.isSingle = true;
    return this;
  }

  maybeSingle() {
    this.isMaybeSingle = true;
    return this;
  }

  _resolveJoins(rows) {
    const cloned = rows.map((r) => ({ ...r }));

    if (this.table === 'products' && this.selectFields.includes('categories')) {
      for (const row of cloned) {
        const cat = this.db.data.categories.find((c) => c.id === row.category_id);
        row.categories = cat ? { id: cat.id, name: cat.name } : null;
      }
    }

    if (this.table === 'cart_items' && this.selectFields.includes('products')) {
      for (const row of cloned) {
        const prod = this.db.data.products.find((p) => p.id === row.product_id);
        row.products = prod ? { ...prod } : null;
      }
    }

    if (this.table === 'order_items' && this.selectFields.includes('products')) {
      for (const row of cloned) {
        const prod = this.db.data.products.find((p) => p.id === row.product_id);
        row.products = prod ? { ...prod } : null;
      }
    }

    if (this.table === 'orders') {
      for (const row of cloned) {
        if (this.selectFields.includes('order_items')) {
          const items = this.db.data.order_items.filter((i) => i.order_id === row.id);
          row.order_items = items.map((i) => {
            const prod = this.db.data.products.find((p) => p.id === i.product_id);
            return { ...i, products: prod ? { ...prod } : null };
          });
        }
        if (this.selectFields.includes('users')) {
          const u = this.db.data.users.find((user) => user.id === row.user_id);
          row.users = u ? { id: u.id, name: u.name, email: u.email } : null;
        }
      }
    }

    if (this.table === 'reviews') {
      for (const row of cloned) {
        if (this.selectFields.includes('users')) {
          const u = this.db.data.users.find((user) => user.id === row.user_id);
          row.users = u ? { id: u.id, name: u.name } : null;
        }
        if (this.selectFields.includes('products')) {
          const prod = this.db.data.products.find((p) => p.id === row.product_id);
          row.products = prod ? { id: prod.id, name: prod.name } : null;
        }
      }
    }

    return cloned;
  }

  async execute() {
    const list = this.db.data[this.table] || [];

    if (this.action === 'select') {
      let filtered = list;
      for (const fn of this.filters) {
        filtered = filtered.filter(fn);
      }

      const totalCount = filtered.length;

      if (this.isHead) {
        return { data: null, error: null, count: totalCount };
      }

      if (this.sortCol) {
        filtered.sort((a, b) => {
          let va = a[this.sortCol];
          let vb = b[this.sortCol];
          if (va < vb) return this.sortAsc ? -1 : 1;
          if (va > vb) return this.sortAsc ? 1 : -1;
          return 0;
        });
      }

      if (this.offsetVal > 0) {
        filtered = filtered.slice(this.offsetVal);
      }
      if (this.limitVal !== null && this.limitVal >= 0) {
        filtered = filtered.slice(0, this.limitVal);
      }

      const joined = this._resolveJoins(filtered);

      if (this.isSingle) {
        if (joined.length === 0) {
          return { data: null, error: { message: 'Row not found', code: 'PGRST116' }, count: 0 };
        }
        return { data: joined[0], error: null, count: 1 };
      }

      if (this.isMaybeSingle) {
        return { data: joined[0] || null, error: null, count: joined.length > 0 ? 1 : 0 };
      }

      return { data: joined, error: null, count: totalCount };
    }

    if (this.action === 'insert') {
      const items = Array.isArray(this.payload) ? this.payload : [this.payload];
      const inserted = [];

      for (const rawItem of items) {
        const item = { ...rawItem };

        // Generate ID
        if (!item.id) {
          if (this.table === 'users') {
            item.id = crypto.randomUUID();
          } else {
            const maxId = list.reduce((m, r) => Math.max(m, Number(r.id) || 0), 0);
            item.id = maxId + 1;
          }
        }

        if (!item.created_at) {
          item.created_at = new Date().toISOString();
        }

        list.push(item);
        inserted.push(item);
      }

      this.db.save();

      const joined = this._resolveJoins(inserted);
      if (this.isSingle || !Array.isArray(this.payload)) {
        return { data: joined[0], error: null };
      }
      return { data: joined, error: null };
    }

    if (this.action === 'update') {
      let updatedCount = 0;
      const updatedRows = [];

      for (let i = 0; i < list.length; i++) {
        let match = true;
        for (const fn of this.filters) {
          if (!fn(list[i])) { match = false; break; }
        }
        if (match) {
          Object.assign(list[i], this.payload);
          updatedRows.push({ ...list[i] });
          updatedCount++;
        }
      }

      this.db.save();

      if (this.isSingle) {
        return { data: updatedRows[0] || null, error: null };
      }
      return { data: updatedRows, error: null, count: updatedCount };
    }

    if (this.action === 'delete') {
      const remaining = [];
      const deleted = [];

      for (let i = 0; i < list.length; i++) {
        let match = true;
        for (const fn of this.filters) {
          if (!fn(list[i])) { match = false; break; }
        }
        if (match) {
          deleted.push(list[i]);
        } else {
          remaining.push(list[i]);
        }
      }

      this.db.data[this.table] = remaining;
      this.db.save();

      return { data: deleted, error: null };
    }

    if (this.action === 'upsert') {
      const items = Array.isArray(this.payload) ? this.payload : [this.payload];
      for (const item of items) {
        const idx = list.findIndex(r => r.name === item.name || r.id === item.id);
        if (idx >= 0) {
          Object.assign(list[idx], item);
        } else {
          if (!item.id) {
            const maxId = list.reduce((m, r) => Math.max(m, Number(r.id) || 0), 0);
            item.id = maxId + 1;
          }
          list.push(item);
        }
      }
      this.db.save();
      return { data: items, error: null };
    }

    return { data: null, error: null };
  }

  // Promise interface
  then(resolve, reject) {
    return this.execute().then(resolve, reject);
  }

  catch(reject) {
    return this.execute().catch(reject);
  }
}

module.exports = new LocalDatabase();
