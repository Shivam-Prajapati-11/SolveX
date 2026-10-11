const axios = require('axios');

const BASE_URL = 'http://localhost:5001/api';

async function runTests() {
  console.log('🚀 Running Multi-Tab Session Conflict & Role Verification Tests...\n');
  let passCount = 0;

  // 1. Tab 1 Simulation: Login as CUSTOMER using admin email
  console.log('Test 1: Tab 1 logs in with email admin@example.com requesting role=CUSTOMER');
  const tab1LoginRes = await axios.post(`${BASE_URL}/auth/login`, {
    email: 'admin@example.com',
    password: 'admin123',
    role: 'CUSTOMER',
  });
  const tab1Token = tab1LoginRes.data.data.token;
  const tab1User = tab1LoginRes.data.data.user;
  if (tab1User.role === 'CUSTOMER') {
    console.log('✅ PASS: Tab 1 received session role CUSTOMER');
    passCount++;
  } else {
    throw new Error(`FAIL: Tab 1 role was ${tab1User.role}, expected CUSTOMER`);
  }

  // 2. Tab 1 profile verification via /api/auth/me
  console.log('\nTest 2: Tab 1 verifies profile via GET /api/auth/me');
  const tab1MeRes = await axios.get(`${BASE_URL}/auth/me`, {
    headers: { Authorization: `Bearer ${tab1Token}` },
  });
  if (tab1MeRes.data.data.role === 'CUSTOMER') {
    console.log('✅ PASS: Tab 1 profile returns active session role CUSTOMER');
    passCount++;
  } else {
    throw new Error(`FAIL: Tab 1 /api/auth/me returned role ${tab1MeRes.data.data.role}`);
  }

  // 3. Tab 1 attempts to access admin endpoint (must return 403 Forbidden)
  console.log('\nTest 3: Tab 1 attempts to access GET /api/admin/dashboard');
  try {
    await axios.get(`${BASE_URL}/admin/dashboard`, {
      headers: { Authorization: `Bearer ${tab1Token}` },
    });
    throw new Error('FAIL: Customer session was able to access admin dashboard!');
  } catch (err) {
    if (err.response?.status === 403) {
      console.log('✅ PASS: Tab 1 correctly blocked with 403 Forbidden on admin endpoint');
      passCount++;
    } else {
      throw err;
    }
  }

  // 4. Tab 2 Simulation: Login as ADMIN using the SAME email admin@example.com
  console.log('\nTest 4: Tab 2 logs in with SAME email admin@example.com requesting role=ADMIN');
  const tab2LoginRes = await axios.post(`${BASE_URL}/auth/login`, {
    email: 'admin@example.com',
    password: 'admin123',
    role: 'ADMIN',
  });
  const tab2Token = tab2LoginRes.data.data.token;
  const tab2User = tab2LoginRes.data.data.user;
  if (tab2User.role === 'ADMIN') {
    console.log('✅ PASS: Tab 2 received session role ADMIN');
    passCount++;
  } else {
    throw new Error(`FAIL: Tab 2 role was ${tab2User.role}, expected ADMIN`);
  }

  // 5. Tab 2 accesses admin dashboard
  console.log('\nTest 5: Tab 2 accesses GET /api/admin/dashboard');
  const tab2AdminRes = await axios.get(`${BASE_URL}/admin/dashboard`, {
    headers: { Authorization: `Bearer ${tab2Token}` },
  });
  if (tab2AdminRes.data.success) {
    console.log('✅ PASS: Tab 2 successfully retrieved admin dashboard data');
    passCount++;
  } else {
    throw new Error('FAIL: Tab 2 failed to access admin dashboard');
  }

  // 6. Cross-tab isolation verification: Tab 1 MUST STILL BE CUSTOMER!
  console.log('\nTest 6: Verify Tab 1 remains CUSTOMER after Tab 2 logged in and performed actions');
  const tab1MeAfter = await axios.get(`${BASE_URL}/auth/me`, {
    headers: { Authorization: `Bearer ${tab1Token}` },
  });
  if (tab1MeAfter.data.data.role === 'CUSTOMER') {
    console.log('✅ PASS: Tab 1 remains securely isolated as CUSTOMER! No cross-tab session contamination!');
    passCount++;
  } else {
    throw new Error(`FAIL: Tab 1 session role changed to ${tab1MeAfter.data.data.role}!`);
  }

  // 7. Security: Regular customer cannot escalate privileges
  console.log('\nTest 7: Regular customer (customer@example.com) attempts to log in as ADMIN');
  try {
    await axios.post(`${BASE_URL}/auth/login`, {
      email: 'customer@example.com',
      password: 'password123',
      role: 'ADMIN',
    });
    throw new Error('FAIL: Non-admin was granted ADMIN session!');
  } catch (err) {
    if (err.response?.status === 403) {
      console.log('✅ PASS: Server-side RBAC rejected unauthorized admin request with 403 Forbidden');
      passCount++;
    } else {
      throw err;
    }
  }

  // 8. Tab 1 customer actions: cart and products
  console.log('\nTest 8: Tab 1 customer retrieves products and cart');
  const prods = await axios.get(`${BASE_URL}/products`);
  const cart = await axios.get(`${BASE_URL}/cart`, {
    headers: { Authorization: `Bearer ${tab1Token}` },
  });
  if (prods.data.success && cart.data.success) {
    console.log('✅ PASS: Customer operations work seamlessly in Tab 1');
    passCount++;
  }

  // 9. Tab 2 admin operations: fetch users
  console.log('\nTest 9: Tab 2 admin retrieves admin users list');
  const users = await axios.get(`${BASE_URL}/admin/users`, {
    headers: { Authorization: `Bearer ${tab2Token}` },
  });
  if (users.data.success) {
    console.log('✅ PASS: Admin operations work seamlessly in Tab 2');
    passCount++;
  }

  console.log(`\n🎉 ALL ${passCount} TESTS COMPLETED AND PASSED PERFECTLY!\n`);
}

runTests().catch((err) => {
  console.error('\n❌ Test execution failed:', err.response?.data || err.message);
  process.exit(1);
});
