import axios from 'axios'

// Axios instance pointing at the real backend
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

apiClient.interceptors.response.use(
  response => response,
  error => {
    // Enhanced error handling for network issues
    if (!error.response) {
      // Network error - no response from server
      if (error.code === 'ECONNABORTED') {
        error.message = 'Request timeout. The server is not responding. Please make sure the backend server is running at ' + apiClient.defaults.baseURL
      } else if (error.message === 'Network Error' || error.code === 'ERR_NETWORK') {
        error.message = 'Network Error: Cannot connect to the server at ' + apiClient.defaults.baseURL + '. Please check: 1) Backend server is running, 2) API URL is correct, 3) Your internet connection'
      }
    }
    return Promise.reject(error)
  }
)

const getErrorMessage = (error) => {
  // Network errors
  if (!error.response) {
    if (error.code === 'ECONNABORTED') {
      return 'Request timeout. Server is not responding. Make sure the backend is running on ' + apiClient.defaults.baseURL
    }
    if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
      return 'Network Error: Cannot reach the server. Ensure backend is running at ' + apiClient.defaults.baseURL
    }
    return error.message || 'Network connection error'
  }
  
  // Server errors with response
  if (error.response?.data?.message) return error.response.data.message
  if (error.response?.status === 401) return 'Unauthorized. Please check your credentials.'
  if (error.response?.status === 403) return 'Access forbidden.'
  if (error.response?.status === 404) return 'Resource not found.'
  if (error.response?.status === 500) return 'Server error. Please try again later.'
  if (error.message) return error.message
  return 'Something went wrong'
}

import { supabase, isSupabaseConfigured } from './supabaseClient'

// ─── Auth Services ───────────────────────────────────────
export const authService = {
  register: async (name, email, password) => {
    // 1. Direct Supabase Database Auth (if configured)
    if (isSupabaseConfigured()) {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { name } },
      })
      if (authError) throw new Error(authError.message)

      const userObj = {
        id: authData.user?.id || `user_${Date.now()}`,
        name: name.trim(),
        email: email.toLowerCase().trim(),
        role: 'user',
      }

      try {
        await supabase.from('users').upsert(userObj)
      } catch (err) {
        console.warn('Could not insert to public.users table:', err)
      }

      return {
        token: authData.session?.access_token || `token_${userObj.id}`,
        user: userObj,
      }
    }

    // 2. Local Backend API Auth
    const { data } = await apiClient.post('/auth/register', { name, email, password })
    return data
  },

  login: async (email, password) => {
    // 1. Direct Supabase Database Auth (if configured)
    if (isSupabaseConfigured()) {
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      })
      if (authError) throw new Error(authError.message)

      let role = 'user'
      try {
        const { data: userRow } = await supabase
          .from('users')
          .select('*')
          .eq('email', email.toLowerCase().trim())
          .single()
        if (userRow?.role) role = userRow.role
      } catch (err) {
        console.warn('Could not read user role from public.users:', err)
      }

      const userObj = {
        id: authData.user?.id || 'user-1',
        name: authData.user?.user_metadata?.name || email.split('@')[0],
        email: email.toLowerCase().trim(),
        role,
      }

      return {
        token: authData.session?.access_token || `token_${userObj.id}`,
        user: userObj,
      }
    }

    // 2. Local Backend API Auth
    const { data } = await apiClient.post('/auth/login', { email, password })
    return data
  },

  me: async () => {
    if (isSupabaseConfigured()) {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      let profile = {}
      try {
        const { data: row } = await supabase
          .from('users')
          .select('*')
          .eq('email', user.email?.toLowerCase().trim())
          .single()
        if (row) profile = row
      } catch (err) {
        console.warn('Could not read user profile from Supabase:', err)
      }

      return {
        id: user.id,
        name: profile.name || user.user_metadata?.name || user.email?.split('@')[0],
        email: user.email,
        role: profile.role || 'user',
        phone: profile.phone || '',
        department: profile.department || 'IT',
        twoFactorEnabled: Boolean(profile.two_factor_enabled),
        notificationPrefs: profile.notification_prefs ? JSON.parse(profile.notification_prefs) : null,
        appSettings: profile.app_settings ? JSON.parse(profile.app_settings) : null,
      }
    }
    const { data } = await apiClient.get('/auth/me')
    return data.user
  },

  forgotPassword: async (email) => {
    if (isSupabaseConfigured()) {
      const { error } = await supabase.auth.resetPasswordForEmail(email)
      if (error) throw new Error(error.message)
      return { message: 'Password reset email sent' }
    }
    const { data } = await apiClient.post('/auth/forgot-password', { email })
    return data
  },

  verifyOtp: async (email, code) => {
    const { data } = await apiClient.post('/auth/verify-otp', { email, code })
    return data
  },

  resetPassword: async (email, code, password) => {
    const { data } = await apiClient.post('/auth/reset-password', { email, code, password })
    return data
  },

  updateProfile: async (profileData) => {
    if (isSupabaseConfigured()) {
      const authUser = JSON.parse(localStorage.getItem('authUser') || '{}')
      const payload = {}
      if (profileData.name !== undefined) payload.name = profileData.name
      if (profileData.email !== undefined) payload.email = profileData.email
      if (profileData.phone !== undefined) payload.phone = profileData.phone
      if (profileData.department !== undefined) payload.department = profileData.department
      if (profileData.twoFactorEnabled !== undefined || profileData.two_factor_enabled !== undefined) {
        payload.two_factor_enabled = (profileData.twoFactorEnabled ?? profileData.two_factor_enabled) ? 1 : 0
      }
      if (profileData.notificationPrefs !== undefined || profileData.notification_prefs !== undefined) {
        const p = profileData.notificationPrefs ?? profileData.notification_prefs
        payload.notification_prefs = typeof p === 'object' ? JSON.stringify(p) : p
      }
      if (profileData.appSettings !== undefined || profileData.app_settings !== undefined) {
        const s = profileData.appSettings ?? profileData.app_settings
        payload.app_settings = typeof s === 'object' ? JSON.stringify(s) : s
      }

      if (authUser?.email) {
        await supabase.from('users').update(payload).eq('email', authUser.email.toLowerCase().trim())
      }
      return { message: 'Profile updated in database', user: { ...authUser, ...profileData } }
    }
    const { data } = await apiClient.put('/users/profile', profileData)
    return data
  },
}

// ─── Complaint Services ──────────────────────────────────
export const complaintService = {
  getAll: async (filters = {}) => {
    const params = new URLSearchParams()
    if (filters.userId) params.set('userId', filters.userId)
    if (filters.user_id) params.set('userId', filters.user_id)
    if (filters.status) params.set('status', filters.status)
    if (filters.category) params.set('category', filters.category)
    if (filters.priority) params.set('priority', filters.priority)
    if (filters.search) params.set('search', filters.search)
    if (filters.sort) params.set('sort', filters.sort)
    if (filters.page) params.set('page', filters.page)
    if (filters.limit) params.set('limit', filters.limit)
    const query = params.toString()
    const { data } = await apiClient.get(`/complaints${query ? `?${query}` : ''}`)
    return data
  },

  getById: async (id) => {
    const { data } = await apiClient.get(`/complaints/${id}`)
    return data
  },

  submit: async (complaintData) => {
    const { data } = await apiClient.post('/complaints', complaintData)
    return data
  },

  update: async (id, complaintData) => {
    const { data } = await apiClient.put(`/complaints/${id}`, complaintData)
    return data
  },

  updateStatus: async (id, status, note, assignedTo) => {
    const { data } = await apiClient.put(`/complaints/${id}/status`, { status, note, assignedTo })
    return data
  },

  delete: async (id) => {
    const { data } = await apiClient.delete(`/complaints/${id}`)
    return data
  },

  predictCategory: async (text) => {
    const { data } = await apiClient.post('/complaints/predict', { text })
    return data
  },

  predictBatch: async (texts) => {
    const { data } = await apiClient.post('/complaints/predict/batch', { texts })
    return data
  },

  addComment: async (id, text) => {
    const { data } = await apiClient.post(`/complaints/${id}/comments`, { text })
    return data
  },

  exportCSV: async (filters = {}) => {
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

// ─── Dashboard Services ──────────────────────────────────
export const dashboardService = {
  getStats: async (userId) => {
    const params = userId ? `?userId=${encodeURIComponent(userId)}` : ''
    const { data } = await apiClient.get(`/dashboard/stats${params}`)
    return data
  },
  getAnalytics: async () => {
    const { data } = await apiClient.get('/analytics')
    return data
  },
  getMonthlyData: async () => {
    const { data } = await apiClient.get('/dashboard/monthly')
    return data
  },
  getCategoryDistribution: async () => {
    const { data } = await apiClient.get('/dashboard/category-distribution')
    return data
  },
  getEmployeePerformance: async () => {
    const { data } = await apiClient.get('/dashboard/employee-performance')
    return data
  },
}

// ─── Category Services ───────────────────────────────────
export const categoryService = {
  getAll: async () => {
    const { data } = await apiClient.get('/categories')
    return data
  },
  create: async (categoryData) => {
    const { data } = await apiClient.post('/categories', categoryData)
    return data
  },
  update: async (id, categoryData) => {
    const { data } = await apiClient.put(`/categories/${id}`, categoryData)
    return data
  },
  delete: async (id) => {
    const { data } = await apiClient.delete(`/categories/${id}`)
    return data
  },
}

// ─── User Services ───────────────────────────────────────
export const userService = {
  getAll: async (filters = {}) => {
    const params = new URLSearchParams()
    if (filters.search) params.set('search', filters.search)
    if (filters.role) params.set('role', filters.role)
    if (filters.status) params.set('status', filters.status)
    const query = params.toString()
    const { data } = await apiClient.get(`/users${query ? `?${query}` : ''}`)
    return data
  },
  updateStatus: async (id, status) => {
    const { data } = await apiClient.put(`/users/${id}/status`, { status })
    return data
  },
  delete: async (id) => {
    const { data } = await apiClient.delete(`/users/${id}`)
    return data
  },
  updateProfile: async (profileData) => {
    return authService.updateProfile(profileData)
  },
  changePassword: async (currentPassword, newPassword) => {
    if (isSupabaseConfigured()) {
      const { error } = await supabase.auth.updateUser({ password: newPassword })
      if (error) throw new Error(error.message)
      return { message: 'Password updated in database' }
    }
    const { data } = await apiClient.put('/users/profile/password', { currentPassword, newPassword })
    return data
  },
}

// ─── Notification Services ───────────────────────────────
export const notificationService = {
  getAll: async () => {
    const { data } = await apiClient.get('/notifications')
    return data
  },
  markRead: async (id) => {
    const { data } = await apiClient.put(`/notifications/${id}/read`)
    return data
  },
  markAllRead: async () => {
    const { data } = await apiClient.put('/notifications/read-all')
    return data
  },
  delete: async (id) => {
    const { data } = await apiClient.delete(`/notifications/${id}`)
    return data
  },
}

// ─── Report Services ─────────────────────────────────────
export const reportService = {
  getSummary: async (filters = {}) => {
    const params = new URLSearchParams()
    if (filters.from) params.set('from', filters.from)
    if (filters.to) params.set('to', filters.to)
    const query = params.toString()
    const { data } = await apiClient.get(`/reports/summary${query ? `?${query}` : ''}`)
    return data
  },
  getMonthly: async (filters = {}) => {
    const params = new URLSearchParams()
    if (filters.from) params.set('from', filters.from)
    if (filters.to) params.set('to', filters.to)
    const query = params.toString()
    const { data } = await apiClient.get(`/reports/monthly${query ? `?${query}` : ''}`)
    return data
  },
  getCategories: async () => {
    const { data } = await apiClient.get('/reports/categories')
    return data
  },
  getPriorities: async () => {
    const { data } = await apiClient.get('/reports/priorities')
    return data
  },
  getStatus: async () => {
    const { data } = await apiClient.get('/reports/status')
    return data
  },
}

// ─── Settings Services ───────────────────────────────────
export const settingsService = {
  getAll: async () => {
    const { data } = await apiClient.get('/settings')
    return data
  },
  update: async (updates) => {
    const { data } = await apiClient.put('/settings', updates)
    return data
  },
}

// Re-export helper for error messages
export { getErrorMessage }
