// End-to-end API smoke test — exercises every backend module.
const BASE = 'http://localhost:5000/api'
let passed = 0
let failed = 0

const log = (label, ok, extra = '') => {
  if (ok) { passed++; console.log(`  ✅ ${label}`) }
  else { failed++; console.log(`  ❌ ${label} ${extra}`) }
}

const req = async (method, path, body = null, token = null) => {
  const headers = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  const isGet = method === 'GET'
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: !isGet && body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  return { status: res.status, data }
}

console.log('\n=== 1. AUTH: SIGN UP ===')
const email = `test_${Date.now()}@example.com`
const signup = await req('POST', '/auth/register', { name: 'API Tester', email, password: 'secret123' })
log('register creates user', signup.status === 201 && !!signup.data.token && signup.data.user.email === email, JSON.stringify(signup.data.user))

const dup = await req('POST', '/auth/register', { name: 'API Tester', email, password: 'secret123' })
log('duplicate email rejected (409)', dup.status === 409, dup.status)

const badSignup = await req('POST', '/auth/register', { name: 'X', email: 'not-an-email', password: '123' })
log('invalid register data rejected (400)', badSignup.status === 400, badSignup.status)

console.log('\n=== 2. AUTH: LOGIN ===')
const userLogin = await req('POST', '/auth/login', { email, password: 'secret123' })
log('login succeeds', userLogin.status === 200 && !!userLogin.data.token, JSON.stringify(userLogin.data.user))
const userToken = userLogin.data.token

const wrongLogin = await req('POST', '/auth/login', { email, password: 'wrongpass' })
log('wrong password rejected (401)', wrongLogin.status === 401, wrongLogin.status)

const adminLogin = await req('POST', '/auth/login', { email: 'admin@demo.com', password: 'admin123' })
log('admin login succeeds', adminLogin.status === 200 && adminLogin.data.user.role === 'admin', JSON.stringify(adminLogin.data.user))
const adminToken = adminLogin.data.token

console.log('\n=== 3. AUTH: ME ===')
const me = await req('GET', '/auth/me', null, userToken)
log('me returns profile', me.status === 200 && me.data.user.email === email, me.status)
const noToken = await req('GET', '/auth/me')
log('me without token rejected (401)', noToken.status === 401, noToken.status)

console.log('\n=== 4. AUTH: FORGOT PASSWORD → OTP → RESET ===')
const forgot = await req('POST', '/auth/forgot-password', { email })
log('forgot-password returns dev code', forgot.status === 200 && !!forgot.data.devCode, JSON.stringify(forgot.data))
const otpCode = forgot.data.devCode

const verifyBad = await req('POST', '/auth/verify-otp', { email, code: '000000' })
log('wrong OTP rejected (400)', verifyBad.status === 400, verifyBad.status)

const verify = await req('POST', '/auth/verify-otp', { email, code: otpCode })
log('correct OTP verified', verify.status === 200, JSON.stringify(verify.data))

const reset = await req('POST', '/auth/reset-password', { email, code: otpCode, password: 'newpass456' })
log('password reset succeeds', reset.status === 200, JSON.stringify(reset.data))

const relogin = await req('POST', '/auth/login', { email, password: 'newpass456' })
log('login with new password works', relogin.status === 200, relogin.status)

console.log('\n=== 5. USERS & ADMIN MANAGEMENT ===')
const profile = await req('PUT', '/users/profile', { name: 'API Tester Updated', phone: '+1 555 0000', department: 'QA' }, relogin.data.token)
log('update own profile', profile.status === 200 && profile.data.user.name === 'API Tester Updated', JSON.stringify(profile.data.user).slice(0, 120))

const pwdChange = await req('PUT', '/users/profile/password', { currentPassword: 'newpass456', newPassword: 'finalpass789' }, relogin.data.token)
log('change own password', pwdChange.status === 200, JSON.stringify(pwdChange.data))

const usersList = await req('GET', '/users', null, adminToken)
log('admin lists users', usersList.status === 200 && usersList.data.length >= 8, `count=${usersList.data.length}`)

const forbiddenList = await req('GET', '/users', null, relogin.data.token)
log('non-admin cannot list users (403)', forbiddenList.status === 403, forbiddenList.status)

const target = usersList.data.find(u => u.role === 'user' && u.status === 'Active')
const susp = await req('PUT', `/users/${target.id}/status`, { status: 'Suspended' }, adminToken)
log('admin suspends user', susp.status === 200 && susp.data.user.status === 'Suspended', JSON.stringify(susp.data.user).slice(0, 120))
await req('PUT', `/users/${target.id}/status`, { status: 'Active' }, adminToken)

console.log('\n=== 6. COMPLAINTS + AI ===')
const predict = await req('POST', '/complaints/predict', { text: 'My internet connection is down and the app keeps crashing, please fix urgently' }, relogin.data.token)
log('AI predict works', predict.status === 200 && predict.data.category === 'Technical Support', JSON.stringify(predict.data).slice(0, 160))

const earlyComplaint = await req('GET', '/complaints', null, relogin.data.token)
log('list own complaints (fresh user = 0)', earlyComplaint.status === 200 && Array.isArray(earlyComplaint.data.data), `total=${earlyComplaint.data.total}`)

const submit = await req('POST', '/complaints', {
  title: 'Pothole on Main Street',
  description: 'There is a large pothole on Main Street causing traffic delays for everyone in the area today.',
  attachments: ['photo1.jpg'],
}, relogin.data.token)
log('submit complaint with AI categorization', submit.status === 201 && !!submit.data.id, JSON.stringify(submit.data).slice(0, 200))
const complaintId = submit.data.id

const list = await req('GET', '/complaints', { page: 1, limit: 10 }, relogin.data.token)
log('list complaints is paginated', list.status === 200 && list.data.total >= 1 && list.data.totalPages >= 1, `total=${list.data.total}`)

const detail = await req('GET', `/complaints/${complaintId}`, null, relogin.data.token)
log('get complaint detail with timeline', detail.status === 200 && detail.data.timeline?.length >= 2, `timeline=${detail.data.timeline?.length}`)

const comment = await req('POST', `/complaints/${complaintId}/comments`, { text: 'Please provide a status update as soon as possible.' }, relogin.data.token)
log('add comment', comment.status === 201 && !!comment.data.id, JSON.stringify(comment.data).slice(0, 120))

const adminComments = await req('GET', `/complaints/${complaintId}`, null, adminToken)
log('admin can view any complaint', adminComments.status === 200, adminComments.status)

const changeStatus = await req('PUT', `/complaints/${complaintId}/status`, { status: 'In Progress', assignedTo: 'Mike Chen' }, adminToken)
log('admin updates status', changeStatus.status === 200 && changeStatus.data.status === 'In Progress', JSON.stringify(changeStatus.data).slice(0, 150))

const resolve = await req('PUT', `/complaints/${complaintId}/status`, { status: 'Resolved' }, adminToken)
log('admin resolves complaint', resolve.status === 200 && resolve.data.status === 'Resolved', resolve.status)

const filter = await req('GET', '/complaints?status=Resolved', null, adminToken)
log('filter complaints by status', filter.status === 200 && filter.data.data.every(c => c.status === 'Resolved'), filter.status)

console.log('\n=== 7. CATEGORIES ===')
const cats = await req('GET', '/categories', null, relogin.data.token)
log('list categories', cats.status === 200 && cats.data.length === 6, `count=${cats.data.length}`)

const newCat = await req('POST', '/categories', { name: 'Payroll', department: 'HR', color: '#8B5CF6', icon: '🧾', description: 'Payroll and compensation issues', priority: 'Medium' }, adminToken)
log('admin creates category', newCat.status === 201 && newCat.data.name === 'Payroll', JSON.stringify(newCat.data).slice(0, 120))
const catId = newCat.data.id

const nonAdminCat = await req('POST', '/categories', { name: 'Bad', department: 'HR' }, relogin.data.token)
log('non-admin cannot create category (403)', nonAdminCat.status === 403, nonAdminCat.status)

await req('PUT', `/categories/${catId}`, { name: 'Payroll & HR', priority: 'High' }, adminToken)
const catUpdated = await req('GET', '/categories', null, adminToken)
log('category updated', catUpdated.data.find(c => c.id === catId)?.name === 'Payroll & HR', catUpdated.status)

console.log('\n=== 8. NOTIFICATIONS ===')
const notifs = await req('GET', '/notifications', null, relogin.data.token)
log('list my notifications', notifs.status === 200 && notifs.data.notifications.length >= 1, `count=${notifs.data.notifications.length}, unread=${notifs.data.unreadCount}`)

const firstNotif = notifs.data.notifications[0]
const markRead = await req('PUT', `/notifications/${firstNotif.id}/read`, null, relogin.data.token)
log('mark notification read', markRead.status === 200, markRead.status)

const readAll = await req('PUT', '/notifications/read-all', null, relogin.data.token)
const afterReadAll = await req('GET', '/notifications', null, relogin.data.token)
log('mark all read gives unreadCount 0', readAll.status === 200 && afterReadAll.data.unreadCount === 0, `unread=${afterReadAll.data.unreadCount}`)

console.log('\n=== 9. DASHBOARD ===')
const stats = await req('GET', '/dashboard/stats', null, relogin.data.token)
log('user dashboard stats', stats.status === 200 && typeof stats.data.total === 'number', JSON.stringify(stats.data))

const adminStats = await req('GET', '/dashboard/stats', null, adminToken)
log('admin dashboard stats', adminStats.status === 200 && adminStats.data.activeUsers >= 5, JSON.stringify(adminStats.data))

const monthly = await req('GET', '/dashboard/monthly', null, adminToken)
log('monthly chart data', monthly.status === 200 && monthly.data.length >= 3, `points=${monthly.data.length}`)

const catDist = await req('GET', '/dashboard/category-distribution', null, adminToken)
log('category distribution', catDist.status === 200 && catDist.data.length >= 1, JSON.stringify(catDist.data))

const perf = await req('GET', '/dashboard/employee-performance', null, adminToken)
log('employee performance (admin)', perf.status === 200, perf.status)
const perfDenied = await req('GET', '/dashboard/employee-performance', null, relogin.data.token)
log('employee performance denied for user (403)', perfDenied.status === 403, perfDenied.status)

const activity = await req('GET', '/dashboard/recent-activity', null, adminToken)
log('recent activity feed', activity.status === 200 && activity.data.length >= 1, `events=${activity.data.length}`)

console.log('\n=== 10. REPORTS (ADMIN) ===')
const rSummary = await req('GET', '/reports/summary', null, adminToken)
log('report summary', rSummary.status === 200 && typeof rSummary.data.total === 'number', JSON.stringify(rSummary.data))
const rMonthly = await req('GET', '/reports/monthly', null, adminToken)
log('report monthly', rMonthly.status === 200 && rMonthly.data.length >= 1, JSON.stringify(rMonthly.data.slice(-2)))
const rCats = await req('GET', '/reports/categories', null, adminToken)
log('report categories', rCats.status === 200 && rCats.data.length >= 1, JSON.stringify(rCats.data.slice(0, 2)))
const rPriorities = await req('GET', '/reports/priorities', null, adminToken)
log('report priorities', rPriorities.status === 200 && rPriorities.data.length >= 1, JSON.stringify(rPriorities.data))
const rStatus = await req('GET', '/reports/status', null, adminToken)
log('report status', rStatus.status === 200 && rStatus.data.length >= 1, JSON.stringify(rStatus.data))
const rDenied = await req('GET', '/reports/summary', null, relogin.data.token)
log('reports denied for user (403)', rDenied.status === 403, rDenied.status)

console.log('\n=== 11. SETTINGS (ADMIN) ===')
const settings = await req('GET', '/settings', null, adminToken)
log('get settings', settings.status === 200 && settings.data.appName, JSON.stringify(settings.data).slice(0, 100))
const settingsSave = await req('PUT', '/settings', { confidenceThreshold: '88', autoCategorize: '0' }, adminToken)
log('update settings', settingsSave.status === 200 && settingsSave.data.settings.confidenceThreshold === '88', JSON.stringify(settingsSave.data.settings).slice(0, 120))
const settingsDenied = await req('GET', '/settings', null, relogin.data.token)
log('settings denied for user (403)', settingsDenied.status === 403, settingsDenied.status)

console.log('\n=== 12. HEALTH ===')
const health = await req('GET', '/health')
log('health check', health.status === 200 && health.data.status === 'ok', health.status)

console.log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`)
console.log(`  PASSED: ${passed}   FAILED: ${failed}`)
console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`)
process.exit(failed > 0 ? 1 : 0)
