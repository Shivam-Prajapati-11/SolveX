import axios from 'axios'
import { COMPLAINTS, CATEGORIES, USERS, STATS, MONTHLY_DATA, CATEGORY_DISTRIBUTION, EMPLOYEE_PERFORMANCE } from '../utils/mockData'

// Simulate network delay
const delay = (ms = 600) => new Promise(r => setTimeout(r, ms))

// Axios instance (ready for real backend)
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
})

apiClient.interceptors.request.use(config => {
  const user = JSON.parse(localStorage.getItem('authUser') || '{}')
  if (user?.token) {
    config.headers.Authorization = `Bearer ${user.token}`
  }
  return config
})

// ─── Complaint Services ────────────────────────────────────────────
let complaintsStore = [...COMPLAINTS]

export const complaintService = {
  getAll: async (filters = {}) => {
    await delay()
    let data = [...complaintsStore]
    if (filters.status) data = data.filter(c => c.status === filters.status)
    if (filters.category) data = data.filter(c => c.category === filters.category)
    if (filters.priority) data = data.filter(c => c.priority === filters.priority)
    if (filters.search) {
      const q = filters.search.toLowerCase()
      data = data.filter(c => c.title.toLowerCase().includes(q) || c.id.toLowerCase().includes(q) || c.category.toLowerCase().includes(q))
    }
    // Sort
    if (filters.sort === 'newest') data.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    if (filters.sort === 'oldest') data.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    if (filters.sort === 'priority') {
      const p = { Critical: 0, High: 1, Medium: 2, Low: 3 }
      data.sort((a, b) => (p[a.priority] || 3) - (p[b.priority] || 3))
    }
    // Paginate
    const page = filters.page || 1
    const limit = filters.limit || 10
    const total = data.length
    const paginated = data.slice((page - 1) * limit, page * limit)
    return { data: paginated, total, page, limit, totalPages: Math.ceil(total / limit) }
  },

  getById: async (id) => {
    await delay(400)
    const complaint = complaintsStore.find(c => c.id === id)
    if (!complaint) throw new Error('Complaint not found')
    return complaint
  },

  submit: async (complaintData) => {
    await delay(2000)
    const newId = `C-2024-${String(complaintsStore.length + 1).padStart(3, '0')}`
    const newComplaint = {
      id: newId,
      ...complaintData,
      status: 'Pending',
      assignedTo: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      resolvedAt: null,
      comments: [],
      timeline: [
        { status: 'Submitted', time: new Date().toISOString(), note: 'Complaint submitted by user' },
        { status: 'Categorized', time: new Date().toISOString(), note: `AI categorized as ${complaintData.category} - ${complaintData.priority} Priority` },
      ],
    }
    complaintsStore.unshift(newComplaint)
    return newComplaint
  },

  updateStatus: async (id, status) => {
    await delay(500)
    const idx = complaintsStore.findIndex(c => c.id === id)
    if (idx === -1) throw new Error('Not found')
    complaintsStore[idx] = { ...complaintsStore[idx], status, updatedAt: new Date().toISOString() }
    return complaintsStore[idx]
  },

  delete: async (id) => {
    await delay(500)
    complaintsStore = complaintsStore.filter(c => c.id !== id)
    return { success: true }
  },

  predictCategory: async (text) => {
    await delay(1500)
    const keywords = {
      'Technical Support': ['internet', 'network', 'app', 'crash', 'login', 'password', 'server', 'error', 'bug', 'software', 'hardware'],
      'Billing': ['bill', 'invoice', 'charge', 'payment', 'refund', 'price', 'fee', 'subscription', 'overcharge', 'money'],
      'Product Quality': ['defective', 'broken', 'quality', 'faulty', 'damage', 'product', 'replacement', 'warranty'],
      'Customer Service': ['rude', 'unhelpful', 'service', 'representative', 'agent', 'support', 'attitude', 'treatment'],
      'Delivery & Logistics': ['delivery', 'shipping', 'package', 'order', 'tracking', 'delay', 'lost', 'dispatch'],
      'Account & Access': ['account', 'access', 'locked', 'suspended', 'blocked', 'login', 'password', 'security'],
    }
    const lower = text.toLowerCase()
    const scores = {}
    for (const [cat, kws] of Object.entries(keywords)) {
      scores[cat] = kws.filter(k => lower.includes(k)).length
    }
    const top = Object.entries(scores).sort((a, b) => b[1] - a[1])
    const topCat = top[0][1] > 0 ? top[0][0] : 'Technical Support'
    const confidence = Math.min(95, 60 + (top[0][1] * 8) + Math.floor(Math.random() * 10))
    const priorities = { 'Account & Access': 'Critical', 'Technical Support': 'High', 'Billing': 'High', 'Delivery & Logistics': 'High', 'Product Quality': 'Medium', 'Customer Service': 'Medium' }
    const departments = { 'Technical Support': 'IT Support', 'Billing': 'Finance', 'Product Quality': 'Quality Assurance', 'Customer Service': 'Customer Relations', 'Delivery & Logistics': 'Logistics', 'Account & Access': 'IT Support' }
    const solutions = {
      'Technical Support': 'Our IT team will diagnose the issue and provide a solution within the estimated timeline.',
      'Billing': 'Finance team will review your account and process any applicable refunds.',
      'Product Quality': 'QA team will assess the defect and initiate a replacement or refund.',
      'Customer Service': 'Management will review the interaction and take corrective action.',
      'Delivery & Logistics': 'Logistics team will locate your shipment and expedite resolution.',
      'Account & Access': 'Security team will restore your access with priority handling.',
    }
    return {
      category: topCat,
      confidence,
      priority: priorities[topCat] || 'Medium',
      department: departments[topCat] || 'Operations',
      suggestedSolution: solutions[topCat],
      estimatedResolution: top[0][1] > 2 ? '1-2 business days' : '3-5 business days',
      allCategories: Object.entries(scores).map(([name, score]) => ({
        name,
        confidence: Math.max(1, Math.min(99, Math.round((score / Math.max(...Object.values(scores), 1)) * confidence))),
      })).sort((a, b) => b.confidence - a.confidence).slice(0, 4),
    }
  },

  addComment: async (id, text, user) => {
    await delay(500)
    const idx = complaintsStore.findIndex(c => c.id === id)
    if (idx === -1) throw new Error('Not found')
    const comment = { id: Date.now(), user: user.name, role: user.role === 'admin' ? 'Support Agent' : 'User', text, time: new Date().toISOString() }
    complaintsStore[idx].comments.push(comment)
    return comment
  },

  exportCSV: async (filters = {}) => {
    await delay(800)
    const { data } = await complaintService.getAll({ ...filters, limit: 1000 })
    const headers = ['ID', 'Title', 'Category', 'Priority', 'Status', 'Department', 'Created At']
    const rows = data.map(c => [c.id, c.title, c.category, c.priority, c.status, c.department, new Date(c.createdAt).toLocaleDateString()])
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `complaints-${Date.now()}.csv`
    a.click()
    return { success: true }
  },
}

// ─── Dashboard Services ────────────────────────────────────────────
export const dashboardService = {
  getStats: async () => {
    await delay(700)
    return STATS
  },
  getMonthlyData: async () => {
    await delay(600)
    return MONTHLY_DATA
  },
  getCategoryDistribution: async () => {
    await delay(500)
    return CATEGORY_DISTRIBUTION
  },
  getEmployeePerformance: async () => {
    await delay(600)
    return EMPLOYEE_PERFORMANCE
  },
}

// ─── Category Services ────────────────────────────────────────────
let categoriesStore = [...CATEGORIES]

export const categoryService = {
  getAll: async () => {
    await delay(500)
    return categoriesStore
  },
  create: async (data) => {
    await delay(600)
    const newCat = { id: Date.now(), totalComplaints: 0, resolved: 0, ...data }
    categoriesStore.push(newCat)
    return newCat
  },
  update: async (id, data) => {
    await delay(500)
    const idx = categoriesStore.findIndex(c => c.id === id)
    if (idx === -1) throw new Error('Not found')
    categoriesStore[idx] = { ...categoriesStore[idx], ...data }
    return categoriesStore[idx]
  },
  delete: async (id) => {
    await delay(500)
    categoriesStore = categoriesStore.filter(c => c.id !== id)
    return { success: true }
  },
}

// ─── User Services ────────────────────────────────────────────────
let usersStore = [...USERS]

export const userService = {
  getAll: async (filters = {}) => {
    await delay(600)
    let data = [...usersStore]
    if (filters.search) {
      const q = filters.search.toLowerCase()
      data = data.filter(u => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q))
    }
    if (filters.role) data = data.filter(u => u.role === filters.role)
    if (filters.status) data = data.filter(u => u.status === filters.status)
    return data
  },
  updateStatus: async (id, status) => {
    await delay(500)
    const idx = usersStore.findIndex(u => u.id === id)
    if (idx === -1) throw new Error('Not found')
    usersStore[idx] = { ...usersStore[idx], status }
    return usersStore[idx]
  },
  delete: async (id) => {
    await delay(500)
    usersStore = usersStore.filter(u => u.id !== id)
    return { success: true }
  },
}
