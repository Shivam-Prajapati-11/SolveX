import bcrypt from 'bcryptjs'
import db from './index.js'

// Tables are created automatically when db/index.js is imported

const NOW = new Date().toISOString()

const daysAgo = (days, hours = 0) =>
  new Date(Date.now() - (days * 86400000 + hours * 3600000)).toISOString()

const hash = (pw) => bcrypt.hashSync(pw, 10)

// Clear existing data (keep table structure)
for (const t of ['notifications', 'otp_codes', 'timeline_events', 'comments', 'complaints', 'categories', 'users', 'settings']) {
  db.prepare(`DELETE FROM ${t}`).run()
  db.prepare(`DELETE FROM sqlite_sequence WHERE name = ?`).run(t)
}

// ── Users ──────────────────────────────────────────────
const insertUser = db.prepare(`
  INSERT INTO users (name, email, password, role, status, phone, department, joinDate, complaintsCount, resolvedCount, createdAt)
  VALUES (@name, @email, @password, @role, @status, @phone, @department, @joinDate, @complaintsCount, @resolvedCount, @createdAt)
`)

const seedUsers = [
  { name: 'Alex Johnson', email: 'user@demo.com', password: hash('password123'), role: 'user', status: 'Active', phone: '+1 (555) 123-4567', department: 'Marketing', joinDate: '2024-01-15', complaintsCount: 12, resolvedCount: 9, createdAt: daysAgo(200) },
  { name: 'Sarah Admin', email: 'admin@demo.com', password: hash('admin123'), role: 'admin', status: 'Active', phone: '+1 (555) 987-6543', department: 'Operations', joinDate: '2023-06-01', complaintsCount: 0, resolvedCount: 0, createdAt: daysAgo(430) },
  { name: 'Michael Brown', email: 'michael@demo.com', password: hash('password123'), role: 'user', status: 'Active', phone: '+1 (555) 234-5678', department: 'Engineering', joinDate: '2024-02-20', complaintsCount: 8, resolvedCount: 7, createdAt: daysAgo(170) },
  { name: 'Emma Wilson', email: 'emma@demo.com', password: hash('password123'), role: 'user', status: 'Suspended', phone: '+1 (555) 345-6789', department: 'Sales', joinDate: '2024-03-10', complaintsCount: 3, resolvedCount: 2, createdAt: daysAgo(150) },
  { name: 'David Lee', email: 'david@demo.com', password: hash('password123'), role: 'user', status: 'Active', phone: '+1 (555) 456-7890', department: 'Finance', joinDate: '2023-11-05', complaintsCount: 15, resolvedCount: 14, createdAt: daysAgo(270) },
  { name: 'Jennifer Taylor', email: 'jennifer@demo.com', password: hash('password123'), role: 'user', status: 'Active', phone: '+1 (555) 567-8901', department: 'HR', joinDate: '2024-04-12', complaintsCount: 6, resolvedCount: 5, createdAt: daysAgo(120) },
  { name: 'Robert Martinez', email: 'robert@demo.com', password: hash('password123'), role: 'user', status: 'Active', phone: '+1 (555) 678-9012', department: 'Operations', joinDate: '2023-09-15', complaintsCount: 20, resolvedCount: 18, createdAt: daysAgo(320) },
  { name: 'Lisa Anderson', email: 'lisa@demo.com', password: hash('password123'), role: 'agent', status: 'Active', phone: '+1 (555) 789-0123', department: 'IT Support', joinDate: '2023-07-20', complaintsCount: 0, resolvedCount: 0, createdAt: daysAgo(380) },
]

const userIds = {}
for (const u of seedUsers) {
  const info = insertUser.run(u)
  userIds[u.email] = info.lastInsertRowid
}

// ── Categories ──────────────────────────────────────────
const insertCategory = db.prepare(`
  INSERT INTO categories (name, department, color, icon, description, priority, totalComplaints, resolved)
  VALUES (@name, @department, @color, @icon, @description, @priority, @totalComplaints, @resolved)
`)

const seedCategories = [
  { name: 'Technical Support', department: 'IT Support', color: '#2563EB', icon: '💻', description: 'Hardware, software, network and system issues', priority: 'High', totalComplaints: 145, resolved: 128 },
  { name: 'Billing', department: 'Finance', color: '#10B981', icon: '💰', description: 'Invoice, payment, refund and billing disputes', priority: 'High', totalComplaints: 89, resolved: 85 },
  { name: 'Product Quality', department: 'Quality Assurance', color: '#F59E0B', icon: '📦', description: 'Defective products, quality complaints', priority: 'Medium', totalComplaints: 67, resolved: 58 },
  { name: 'Customer Service', department: 'Customer Relations', color: '#7C3AED', icon: '🎧', description: 'Service experience and support quality', priority: 'Medium', totalComplaints: 112, resolved: 98 },
  { name: 'Delivery & Logistics', department: 'Logistics', color: '#EF4444', icon: '🚚', description: 'Shipping delays, lost packages, delivery issues', priority: 'High', totalComplaints: 78, resolved: 71 },
  { name: 'Account & Access', department: 'IT Support', color: '#06B6D4', icon: '🔐', description: 'Login issues, account security, access rights', priority: 'Critical', totalComplaints: 45, resolved: 44 },
]

const catIds = {}
for (const c of seedCategories) {
  const info = insertCategory.run(c)
  catIds[c.name] = info.lastInsertRowid
}

// ── Complaints ──────────────────────────────────────────
const insertComplaint = db.prepare(`
  INSERT INTO complaints (id, title, description, category, priority, status, department, userId, userName, userEmail, assignedTo, confidence, estimatedResolution, suggestedSolution, attachments, createdAt, updatedAt, resolvedAt)
  VALUES (@id, @title, @description, @category, @priority, @status, @department, @userId, @userName, @userEmail, @assignedTo, @confidence, @estimatedResolution, @suggestedSolution, @attachments, @createdAt, @updatedAt, @resolvedAt)
`)

const insertComment = db.prepare(`
  INSERT INTO comments (complaintId, userId, userName, role, text, createdAt)
  VALUES (?, ?, ?, ?, ?, ?)
`)

const insertTimeline = db.prepare(`
  INSERT INTO timeline_events (complaintId, status, note, createdAt)
  VALUES (?, ?, ?, ?)
`)

const alexId = userIds['user@demo.com']
const sarahId = userIds['admin@demo.com']

const seedComplaints = [
  {
    id: 'C-2024-001',
    title: 'Internet service down for 3 days',
    description: 'My internet connection has been completely down for the past 3 days. I work from home and this is severely impacting my productivity. I have tried restarting the router multiple times and contacted customer service but have not received any proper resolution.',
    category: 'Technical Support', priority: 'High', status: 'Resolved', department: 'IT Support',
    userId: alexId, userName: 'Alex Johnson', userEmail: 'user@demo.com', assignedTo: 'Mike Chen',
    confidence: 94, estimatedResolution: '2-3 business days', suggestedSolution: 'Check router configuration, reset to factory settings, or dispatch a technician.',
    attachments: JSON.stringify(['screenshot1.png', 'error_log.txt']),
    createdAt: daysAgo(14, 3), updatedAt: daysAgo(12), resolvedAt: daysAgo(12),
  },
  {
    id: 'C-2024-002',
    title: 'Billing overcharge on last invoice',
    description: 'I have been charged $150 extra on my last invoice without any explanation. The bill shows charges for services I did not subscribe to. This needs to be refunded immediately.',
    category: 'Billing', priority: 'High', status: 'In Progress', department: 'Finance',
    userId: alexId, userName: 'Alex Johnson', userEmail: 'user@demo.com', assignedTo: 'Sarah Williams',
    confidence: 89, estimatedResolution: '3-5 business days', suggestedSolution: 'Review billing records and issue refund for unauthorized charges.',
    attachments: JSON.stringify(['invoice_july.pdf']),
    createdAt: daysAgo(10, 5), updatedAt: daysAgo(9, 2), resolvedAt: null,
  },
  {
    id: 'C-2024-003',
    title: 'Product quality below standard',
    description: 'The product I received last week is defective. The build quality is very poor and it stopped working after just 3 days. I need a replacement or a full refund as per the warranty policy.',
    category: 'Product Quality', priority: 'Medium', status: 'Pending', department: 'Quality Assurance',
    userId: alexId, userName: 'Alex Johnson', userEmail: 'user@demo.com', assignedTo: null,
    confidence: 82, estimatedResolution: '5-7 business days', suggestedSolution: 'Inspect product quality, initiate replacement or refund process.',
    attachments: JSON.stringify(['product_photo.jpg', 'receipt.pdf']),
    createdAt: daysAgo(8, 2), updatedAt: daysAgo(8, 2), resolvedAt: null,
  },
  {
    id: 'C-2024-004',
    title: 'Rude customer service representative',
    description: 'During my call with customer service on August 2nd, the representative was extremely rude and unhelpful. They hung up before my issue was resolved. This behavior is unacceptable.',
    category: 'Customer Service', priority: 'Medium', status: 'In Progress', department: 'Customer Relations',
    userId: alexId, userName: 'Alex Johnson', userEmail: 'user@demo.com', assignedTo: 'James Park',
    confidence: 91, estimatedResolution: '1-2 business days', suggestedSolution: 'Review call recording, address behavior with representative, provide callback.',
    attachments: JSON.stringify([]),
    createdAt: daysAgo(9, 9), updatedAt: daysAgo(7, 3), resolvedAt: null,
  },
  {
    id: 'C-2024-005',
    title: 'App crashes on login',
    description: 'The mobile application crashes every time I try to login. I have reinstalled the app three times but the issue persists. I am using iPhone 15 with iOS 17.',
    category: 'Technical Support', priority: 'High', status: 'Pending', department: 'IT Support',
    userId: alexId, userName: 'Alex Johnson', userEmail: 'user@demo.com', assignedTo: null,
    confidence: 96, estimatedResolution: '1-3 business days', suggestedSolution: 'Investigate iOS 17 compatibility issue, push hotfix or provide workaround.',
    attachments: JSON.stringify(['crash_log.txt']),
    createdAt: daysAgo(6, 6), updatedAt: daysAgo(6, 6), resolvedAt: null,
  },
  {
    id: 'C-2024-006',
    title: 'Delivery delayed by 2 weeks',
    description: 'My order #ORD-789456 was supposed to be delivered on July 20th but it is still not here. The tracking shows "In Transit" for 2 weeks. I need this urgently for a business event.',
    category: 'Delivery & Logistics', priority: 'High', status: 'Resolved', department: 'Logistics',
    userId: alexId, userName: 'Alex Johnson', userEmail: 'user@demo.com', assignedTo: 'Lisa Chen',
    confidence: 88, estimatedResolution: '1-2 business days', suggestedSolution: 'Locate shipment, expedite delivery, provide compensation if applicable.',
    attachments: JSON.stringify([]),
    createdAt: daysAgo(17, 1), updatedAt: daysAgo(15, 8), resolvedAt: daysAgo(15, 8),
  },
  // Extra complaints for other users, giving stats more depth
  {
    id: 'C-2024-007',
    title: 'VPN not connecting from home',
    description: 'The corporate VPN fails to connect from my home network since the latest update. Error 809 shown every time. Other team members are also affected.',
    category: 'Technical Support', priority: 'High', status: 'In Progress', department: 'IT Support',
    userId: userIds['michael@demo.com'], userName: 'Michael Brown', userEmail: 'michael@demo.com', assignedTo: 'Mike Chen',
    confidence: 90, estimatedResolution: '1-2 business days', suggestedSolution: 'Roll back VPN client update and test connectivity.',
    attachments: JSON.stringify(['vpn_error.png']),
    createdAt: daysAgo(5, 4), updatedAt: daysAgo(4, 1), resolvedAt: null,
  },
  {
    id: 'C-2024-008',
    title: 'Salary slip not generated',
    description: 'My salary slip for this month has not been generated even though payroll has been processed. HR promised it would be available by the 5th.',
    category: 'Customer Service', priority: 'Low', status: 'Resolved', department: 'Customer Relations',
    userId: userIds['jennifer@demo.com'], userName: 'Jennifer Taylor', userEmail: 'jennifer@demo.com', assignedTo: 'James Park',
    confidence: 77, estimatedResolution: '1-2 business days', suggestedSolution: 'Regenerate salary slip and notify employee.',
    attachments: JSON.stringify([]),
    createdAt: daysAgo(4, 7), updatedAt: daysAgo(3, 2), resolvedAt: daysAgo(3, 2),
  },
  {
    id: 'C-2024-009',
    title: 'Expense reimbursement delayed',
    description: 'My travel expense reimbursement from last month is still pending. The finance team has not responded to my follow-up emails for over a week.',
    category: 'Billing', priority: 'Medium', status: 'Pending', department: 'Finance',
    userId: userIds['david@demo.com'], userName: 'David Lee', userEmail: 'david@demo.com', assignedTo: null,
    confidence: 84, estimatedResolution: '3-5 business days', suggestedSolution: 'Expedite reimbursement processing and follow up with finance.',
    attachments: JSON.stringify(['expense_report.xlsx']),
    createdAt: daysAgo(3, 5), updatedAt: daysAgo(3, 5), resolvedAt: null,
  },
  {
    id: 'C-2024-010',
    title: 'Office chair replacement needed',
    description: 'The ergonomic office chair in the engineering pod is broken and unsafe to use. Requesting an immediate replacement to avoid injury.',
    category: 'Product Quality', priority: 'Low', status: 'Resolved', department: 'Quality Assurance',
    userId: userIds['robert@demo.com'], userName: 'Robert Martinez', userEmail: 'robert@demo.com', assignedTo: 'Lisa Chen',
    confidence: 73, estimatedResolution: '2-4 business days', suggestedSolution: 'Order replacement chair; inspect remaining stock for defects.',
    attachments: JSON.stringify(['chair_photo.jpg']),
    createdAt: daysAgo(2, 2), updatedAt: daysAgo(1, 3), resolvedAt: daysAgo(1, 3),
  },
]

for (const c of seedComplaints) {
  insertComplaint.run(c)

  const timelineNotes = {
    Submitted: 'Complaint submitted by user',
    Categorized: `AI categorized as ${c.category} - ${c.priority} Priority`,
    Assigned: c.assignedTo ? `Assigned to ${c.assignedTo}` : null,
  }
  insertTimeline.run(c.id, 'Submitted', timelineNotes.Submitted, c.createdAt)
  insertTimeline.run(c.id, 'Categorized', timelineNotes.Categorized, new Date(new Date(c.createdAt).getTime() + 60000).toISOString())
  if (c.assignedTo) insertTimeline.run(c.id, 'Assigned', timelineNotes.Assigned, new Date(new Date(c.createdAt).getTime() + 3600000).toISOString())
  if (c.status === 'In Progress') insertTimeline.run(c.id, 'In Progress', 'Work began on resolving the issue', c.updatedAt)
  if (c.status === 'Resolved') insertTimeline.run(c.id, 'Resolved', 'Issue resolved successfully', c.resolvedAt)

  if (c.id === 'C-2024-001') {
    insertComment.run(c.id, sarahId, 'Mike Chen', 'Support Agent', 'We have identified the issue with your line. A technician will be dispatched tomorrow.', daysAgo(13, 5))
    insertComment.run(c.id, alexId, 'Alex Johnson', 'User', 'Thank you. Please make sure someone is available between 2-4 PM.', daysAgo(13, 4))
    insertComment.run(c.id, sarahId, 'Mike Chen', 'Support Agent', 'Issue resolved. Signal strength restored to optimal levels.', daysAgo(12, 1))
  }
  if (c.id === 'C-2024-002') {
    insertComment.run(c.id, sarahId, 'Sarah Williams', 'Finance Agent', 'We are reviewing your billing records. This will take 2-3 business days.', daysAgo(9, 6))
  }
}

// ── Notifications ───────────────────────────────────────
const insertNotification = db.prepare(`
  INSERT INTO notifications (userId, title, message, type, read, createdAt)
  VALUES (?, ?, ?, ?, ?, ?)
`)

const seedNotifications = [
  { userId: alexId, title: 'Complaint Resolved', message: 'Your complaint #C-2024-001 has been resolved.', type: 'success', read: 0, createdAt: daysAgo(12) },
  { userId: alexId, title: 'Comment Added', message: 'A new comment was added to complaint #C-2024-002.', type: 'info', read: 0, createdAt: daysAgo(9) },
  { userId: alexId, title: 'Priority Updated', message: 'Complaint #C-2024-005 priority changed to High.', type: 'warning', read: 0, createdAt: daysAgo(6) },
  { userId: alexId, title: 'Status Update', message: 'Complaint #C-2024-004 is now In Progress.', type: 'info', read: 1, createdAt: daysAgo(7) },
  { userId: alexId, title: 'AI Model Updated', message: 'AI categorization model updated to v2.1.0.', type: 'info', read: 1, createdAt: daysAgo(2) },
  { userId: sarahId, title: 'New Complaint Submitted', message: 'A new complaint #C-2024-009 is waiting for review.', type: 'info', read: 0, createdAt: daysAgo(3) },
  { userId: userIds['michael@demo.com'], title: 'Complaint Assigned', message: 'Complaint #C-2024-007 is now In Progress.', type: 'info', read: 0, createdAt: daysAgo(4) },
]

for (const n of seedNotifications) {
  insertNotification.run(n.userId, n.title, n.message, n.type, n.read, n.createdAt)
}

// ── Settings ─────────────────────────────────────────────
const insertSetting = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)')
const defaultSettings = {
  appName: 'Smart Complaint Categorizer',
  contactEmail: 'admin@example.com',
  timezone: 'Asia/Kolkata',
  language: 'en',
  maintenanceMode: '0',
  emailNotifications: '1',
  slackWebhook: '',
  notificationFrequency: 'realtime',
  twoFactorAuth: '0',
  sessionTimeout: '30',
  ipWhitelist: '',
  passwordPolicy: 'strict',
  aiModel: 'v2.1',
  confidenceThreshold: '85',
  autoCategorize: '1',
  autoPriority: '1',
  autoBackup: 'daily',
}
for (const [k, v] of Object.entries(defaultSettings)) {
  insertSetting.run(k, v)
}

console.log('✅ Seed complete:')
console.log(`   Users: ${seedUsers.length}`)
console.log(`   Categories: ${seedCategories.length}`)
console.log(`   Complaints: ${seedComplaints.length}`)
console.log(`   Notifications: ${seedNotifications.length}`)
console.log('')
console.log('   Demo accounts:')
console.log('   Admin: admin@demo.com / admin123')
console.log('   User:  user@demo.com / password123')
