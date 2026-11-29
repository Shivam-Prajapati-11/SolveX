const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const axios = require('axios');

const DB_FILE = path.join(__dirname, '..', '..', 'database', 'smartshop_local_db.json');
const SGP_INGEST_URL = 'http://127.0.0.1:8000/api/integrations/smartshop/ingest';
const API_KEY = 'sgp_live_smartshop_key_2026';

async function seed() {
  console.log('🔄 Loading SmartShop local database...');
  let data = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));

  const defaultHash = bcrypt.hashSync('Password123', 10);

  // 1. REAL CUSTOMERS
  const REAL_CUSTOMERS = [
    {
      id: 'cust-vijay-001',
      name: 'Vijay Prajapati',
      email: 'vijaynprajapati10@gmail.com',
      phone: '9313729240',
      address: '102 Green Park, Sector 4, Gandhinagar, Gujarat',
      password_hash: defaultHash,
      role: 'CUSTOMER',
      created_at: new Date(Date.now() - 86400000 * 15).toISOString(),
    },
    {
      id: 'cust-rahul-002',
      name: 'Rahul Sharma',
      email: 'rahul.sharma@gmail.com',
      phone: '9825123456',
      address: '404 Galaxy Heights, Bodakdev, Ahmedabad, Gujarat',
      password_hash: defaultHash,
      role: 'CUSTOMER',
      created_at: new Date(Date.now() - 86400000 * 12).toISOString(),
    },
    {
      id: 'cust-priya-003',
      name: 'Priya Patel',
      email: 'priya.patel@gmail.com',
      phone: '9879543210',
      address: '12 Palm Residency, Vesu, Surat, Gujarat',
      password_hash: defaultHash,
      role: 'CUSTOMER',
      created_at: new Date(Date.now() - 86400000 * 10).toISOString(),
    },
    {
      id: 'cust-amit-004',
      name: 'Amit Verma',
      email: 'amit.verma@outlook.com',
      phone: '9426011223',
      address: '88 Sun Enclave, Alkapuri, Vadodara, Gujarat',
      password_hash: defaultHash,
      role: 'CUSTOMER',
      created_at: new Date(Date.now() - 86400000 * 8).toISOString(),
    },
    {
      id: 'cust-neha-005',
      name: 'Neha Joshi',
      email: 'neha.joshi@gmail.com',
      phone: '9909988776',
      address: '23 Silver Park, Kalawad Road, Rajkot, Gujarat',
      password_hash: defaultHash,
      role: 'CUSTOMER',
      created_at: new Date(Date.now() - 86400000 * 6).toISOString(),
    },
    {
      id: 'cust-rajesh-006',
      name: 'Rajesh Mehta',
      email: 'rajesh.mehta@gmail.com',
      phone: '9824054321',
      address: '601 Lotus Towers, Kudasan, Gandhinagar, Gujarat',
      password_hash: defaultHash,
      role: 'CUSTOMER',
      created_at: new Date(Date.now() - 86400000 * 4).toISOString(),
    },
    {
      id: 'cust-sneha-007',
      name: 'Sneha Desai',
      email: 'sneha.desai@yahoo.com',
      phone: '9724567890',
      address: '15 Orchid Villa, Anand, Gujarat',
      password_hash: defaultHash,
      role: 'CUSTOMER',
      created_at: new Date(Date.now() - 86400000 * 3).toISOString(),
    }
  ];

  // Merge users (preserve admin)
  const adminUser = data.users.find(u => u.role === 'ADMIN') || {
    id: 'admin-user-001',
    name: 'Admin User',
    email: 'admin@example.com',
    phone: '9876543210',
    password_hash: defaultHash,
    role: 'ADMIN',
    created_at: new Date().toISOString()
  };

  data.users = [adminUser, ...REAL_CUSTOMERS];

  // 2. REAL DELIVERED ORDERS
  const REAL_ORDERS = [
    {
      id: 201,
      user_id: 'cust-rahul-002',
      total_amount: 69999,
      shipping_address: '404 Galaxy Heights, Bodakdev, Ahmedabad',
      phone: '9825123456',
      payment_method: 'Credit Card',
      status: 'DELIVERED',
      created_at: new Date(Date.now() - 86400000 * 9).toISOString(),
      items: [{ product_id: 6, quantity: 1, price: 69999, name: 'iPhone 15' }]
    },
    {
      id: 202,
      user_id: 'cust-priya-003',
      total_amount: 24990,
      shipping_address: '12 Palm Residency, Vesu, Surat',
      phone: '9879543210',
      payment_method: 'UPI',
      status: 'DELIVERED',
      created_at: new Date(Date.now() - 86400000 * 7).toISOString(),
      items: [{ product_id: 11, quantity: 1, price: 24990, name: 'Sony WH-1000XM5' }]
    },
    {
      id: 203,
      user_id: 'cust-amit-004',
      total_amount: 52990,
      shipping_address: '88 Sun Enclave, Alkapuri, Vadodara',
      phone: '9426011223',
      payment_method: 'Net Banking',
      status: 'DELIVERED',
      created_at: new Date(Date.now() - 86400000 * 5).toISOString(),
      items: [{ product_id: 8, quantity: 1, price: 52990, name: 'HP Pavilion 15' }]
    },
    {
      id: 204,
      user_id: 'cust-neha-005',
      total_amount: 1299,
      shipping_address: '23 Silver Park, Kalawad Road, Rajkot',
      phone: '9909988776',
      payment_method: 'Cash on Delivery',
      status: 'DELIVERED',
      created_at: new Date(Date.now() - 86400000 * 4).toISOString(),
      items: [{ product_id: 12, quantity: 1, price: 1299, name: 'boAt Rockerz 550' }]
    },
    {
      id: 205,
      user_id: 'cust-rajesh-006',
      total_amount: 21999,
      shipping_address: '601 Lotus Towers, Kudasan, Gandhinagar',
      phone: '9824054321',
      payment_method: 'UPI',
      status: 'DELIVERED',
      created_at: new Date(Date.now() - 86400000 * 3).toISOString(),
      items: [{ product_id: 2, quantity: 1, price: 21999, name: 'Samsung Galaxy A35 5G' }]
    },
    {
      id: 206,
      user_id: 'cust-vijay-001',
      total_amount: 2999,
      shipping_address: '102 Green Park, Sector 4, Gandhinagar',
      phone: '9313729240',
      payment_method: 'Cash on Delivery',
      status: 'DELIVERED',
      created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
      items: [{ product_id: 15, quantity: 1, price: 2999, name: 'Noise ColorFit Pro 5' }]
    },
    {
      id: 207,
      user_id: 'cust-sneha-007',
      total_amount: 3499,
      shipping_address: '15 Orchid Villa, Anand',
      phone: '9724567890',
      payment_method: 'Credit Card',
      status: 'DELIVERED',
      created_at: new Date(Date.now() - 86400000 * 1).toISOString(),
      items: [{ product_id: 21, quantity: 1, price: 3499, name: 'Samsung 870 EVO 500GB SSD' }]
    }
  ];

  // Save orders & order_items
  data.orders = REAL_ORDERS.map(o => ({
    id: o.id,
    user_id: o.user_id,
    total_amount: o.total_amount,
    shipping_address: o.shipping_address,
    phone: o.phone,
    payment_method: o.payment_method,
    status: o.status,
    created_at: o.created_at
  }));

  let orderItemId = 1;
  data.order_items = [];
  for (const o of REAL_ORDERS) {
    for (const it of o.items) {
      data.order_items.push({
        id: orderItemId++,
        order_id: o.id,
        product_id: it.product_id,
        quantity: it.quantity,
        price: it.price,
        created_at: o.created_at
      });
    }
  }

  // 3. REAL COMPLAINTS
  const COMPLAINT_DEFINITIONS = [
    {
      ticket_id: 'CMP-8101',
      order_id: 201,
      user_id: 'cust-rahul-002',
      customer_name: 'Rahul Sharma',
      customer_email: 'rahul.sharma@gmail.com',
      product_id: 6,
      product_name: 'iPhone 15',
      title: 'Display Flickering & Overheating During Fast Charging',
      description: 'The phone screen flickers on the bottom half when brightness is below 30%, and the device reaches abnormal temperatures during charging with the authentic 20W power adapter.',
      issue_type: 'Defective Product',
      category: 'Defective Product',
      priority: 'High',
      department: 'QA Team',
      status: 'In Progress',
    },
    {
      ticket_id: 'CMP-8102',
      order_id: 202,
      user_id: 'cust-priya-003',
      customer_name: 'Priya Patel',
      customer_email: 'priya.patel@gmail.com',
      product_id: 11,
      product_name: 'Sony WH-1000XM5',
      title: 'Static Buzzing in Right Ear Cup & ANC Failure',
      description: 'Active Noise Cancellation emits high-pitched buzzing in the right ear piece whenever Bluetooth audio is playing. Completely unwearable for work calls.',
      issue_type: 'Defective Product',
      category: 'Defective Product',
      priority: 'High',
      department: 'QA Team',
      status: 'Pending',
    },
    {
      ticket_id: 'CMP-8103',
      order_id: 203,
      user_id: 'cust-amit-004',
      customer_name: 'Amit Verma',
      customer_email: 'amit.verma@outlook.com',
      product_id: 8,
      product_name: 'HP Pavilion 15',
      title: 'Damaged Display Hinge on Delivery Package',
      description: 'The courier delivery box was visibly dented and crushed on the left edge. Upon unboxing, the laptop display hinge is cracked and creates a cracking sound when opening.',
      issue_type: 'Physical Damage',
      category: 'Physical Damage',
      priority: 'High',
      department: 'QA Team',
      status: 'In Progress',
    },
    {
      ticket_id: 'CMP-8104',
      order_id: 204,
      user_id: 'cust-neha-005',
      customer_name: 'Neha Joshi',
      customer_email: 'neha.joshi@gmail.com',
      product_id: 12,
      product_name: 'boAt Rockerz 550',
      title: 'Bluetooth Connection Drops Repeatedly',
      description: 'The wireless headphones drop connection every 2-3 minutes even while keeping phone in front pocket. Also the built-in microphone audio is severely muffled.',
      issue_type: 'Defective Product',
      category: 'Defective Product',
      priority: 'Medium',
      department: 'QA Team',
      status: 'Resolved',
    },
    {
      ticket_id: 'CMP-8105',
      order_id: 205,
      user_id: 'cust-rajesh-006',
      customer_name: 'Rajesh Mehta',
      customer_email: 'rajesh.mehta@gmail.com',
      product_id: 2,
      product_name: 'Samsung Galaxy A35 5G',
      title: 'Broken Seal and Delayed Courier Delivery',
      description: 'Order was delayed by 4 business days without tracking updates. On arrival, the security tamper seal on the Samsung retail box was already opened.',
      issue_type: 'Packaging Issue',
      category: 'Packaging Issue',
      priority: 'Medium',
      department: 'Logistics',
      status: 'Pending',
    },
    {
      ticket_id: 'CMP-8106',
      order_id: 206,
      user_id: 'cust-vijay-001',
      customer_name: 'Vijay Prajapati',
      customer_email: 'vijaynprajapati10@gmail.com',
      product_id: 15,
      product_name: 'Noise ColorFit Pro 5',
      title: 'Touch Screen Unresponsive on Right Corner',
      description: 'The smartwatch display does not register swipe gestures on the top right edge, making notification shade inaccessible. Heart rate sensor is accurate though.',
      issue_type: 'Defective Product',
      category: 'Defective Product',
      priority: 'High',
      department: 'QA Team',
      status: 'In Progress',
    }
  ];

  data.complaints = COMPLAINT_DEFINITIONS.map((c, idx) => ({
    id: idx + 1,
    ticket_id: c.ticket_id,
    order_id: c.order_id,
    user_id: c.user_id,
    product_id: c.product_id,
    title: c.title,
    description: c.description,
    status: c.status,
    created_at: new Date(Date.now() - 86400000 * (6 - idx)).toISOString()
  }));

  // 4. REAL REVIEWS
  const REVIEW_DEFINITIONS = [
    {
      id: 1,
      user_id: 'cust-rahul-002',
      customer_name: 'Rahul Sharma',
      customer_email: 'rahul.sharma@gmail.com',
      product_id: 1,
      product_name: 'Vivo T3x 5G',
      order_id: 201,
      rating: 5,
      review_text: 'Sensational battery life! 6000mAh easily lasts 2 full days with heavy usage. Smooth 120Hz display and solid performance in this price bracket.',
      created_at: new Date(Date.now() - 86400000 * 7).toISOString()
    },
    {
      id: 2,
      user_id: 'cust-priya-003',
      customer_name: 'Priya Patel',
      customer_email: 'priya.patel@gmail.com',
      product_id: 11,
      product_name: 'Sony WH-1000XM5',
      order_id: 202,
      rating: 4,
      review_text: 'Soundstage is incredible for acoustics and classical audio. ANC is top tier in noisy cafes. Only minor complaint is they don’t fold as compactly as XM4.',
      created_at: new Date(Date.now() - 86400000 * 5).toISOString()
    },
    {
      id: 3,
      user_id: 'cust-amit-004',
      customer_name: 'Amit Verma',
      customer_email: 'amit.verma@outlook.com',
      product_id: 20,
      product_name: 'Logitech C920 HD Pro Webcam',
      order_id: 203,
      rating: 5,
      review_text: 'Sharp Full HD video and stereo microphones work remarkably well for daily Google Meet and Zoom conferences. Plug and play on Windows 11.',
      created_at: new Date(Date.now() - 86400000 * 4).toISOString()
    },
    {
      id: 4,
      user_id: 'cust-neha-005',
      customer_name: 'Neha Joshi',
      customer_email: 'neha.joshi@gmail.com',
      product_id: 19,
      product_name: 'Anker PowerCore 20000mAh',
      order_id: 204,
      rating: 5,
      review_text: 'High quality build with sturdy casing. Charges my iPhone and tablet simultaneously with fast charge. Best travel companion!',
      created_at: new Date(Date.now() - 86400000 * 3).toISOString()
    },
    {
      id: 5,
      user_id: 'cust-rajesh-006',
      customer_name: 'Rajesh Mehta',
      customer_email: 'rajesh.mehta@gmail.com',
      product_id: 21,
      product_name: 'Samsung 870 EVO 500GB SSD',
      order_id: 205,
      rating: 5,
      review_text: 'Boot time reduced from 55 seconds to 7 seconds! Extremely fast SATA read/write performance. Breathing new life into my desktop PC.',
      created_at: new Date(Date.now() - 86400000 * 2).toISOString()
    },
    {
      id: 6,
      user_id: 'cust-vijay-001',
      customer_name: 'Vijay Prajapati',
      customer_email: 'vijaynprajapati10@gmail.com',
      product_id: 14,
      product_name: 'Apple Watch Series 9',
      order_id: 206,
      rating: 4,
      review_text: 'Double tap gesture is super intuitive. Always-on display is bright even in direct Gujarat sunlight. Battery lasts approx 30 hours per charge.',
      created_at: new Date(Date.now() - 86400000 * 1).toISOString()
    }
  ];

  data.reviews = REVIEW_DEFINITIONS;

  // Save back to JSON
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
  console.log(`✅ SmartShop local database seeded with ${data.users.length} users, ${data.orders.length} orders, ${data.complaints.length} complaints, and ${data.reviews.length} reviews.`);

  // 5. TRANSMIT ALL COMPLAINTS TO Solvex VIA API KEY
  console.log('\n🚀 Transmitting real complaints & reviews to Main Website (Solvex) via API Key...');

  for (const c of COMPLAINT_DEFINITIONS) {
    try {
      const resp = await axios.post(
        SGP_INGEST_URL,
        {
          type: 'complaint',
          order_id: c.order_id,
          product_id: c.product_id,
          product_name: c.product_name,
          customer_name: c.customer_name,
          customer_email: c.customer_email,
          title: c.title,
          description: c.description,
          issue_type: c.issue_type,
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'X-API-Key': API_KEY,
          },
          timeout: 5000,
        }
      );
      console.log(`  ✓ Transmitted Complaint [${c.ticket_id}]: ${c.title.slice(0, 40)}... (Solvex ID: ${resp.data?.complaint_id})`);
    } catch (err) {
      console.warn(`  ⚠️ Failed to send complaint ${c.ticket_id}: ${err.message}`);
    }
  }

  for (const r of REVIEW_DEFINITIONS) {
    try {
      const resp = await axios.post(
        SGP_INGEST_URL,
        {
          type: 'review',
          order_id: r.order_id,
          product_id: r.product_id,
          product_name: r.product_name,
          customer_name: r.customer_name,
          customer_email: r.customer_email,
          title: `Review on ${r.product_name} (${r.rating}★)`,
          review_text: r.review_text,
          rating: r.rating,
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'X-API-Key': API_KEY,
          },
          timeout: 5000,
        }
      );
      console.log(`  ✓ Transmitted Review on ${r.product_name}: ${r.rating}★ (Solvex ID: ${resp.data?.complaint_id})`);
    } catch (err) {
      console.warn(`  ⚠️ Failed to send review on ${r.product_name}: ${err.message}`);
    }
  }

  console.log('\n🎉 Real-time data pipeline execution completed successfully!');
}

seed().catch(console.error);
