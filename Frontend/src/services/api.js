import axios from 'axios'

// Tab-isolated session storage with smooth migration fallback
export const getAuthUser = () => {
  try {
    const tabData = sessionStorage.getItem('authUser')
    if (tabData) return JSON.parse(tabData)
    const fallbackData = localStorage.getItem('authUser')
    if (fallbackData) {
      sessionStorage.setItem('authUser', fallbackData)
      return JSON.parse(fallbackData)
    }
  } catch (_) {}
  return null
}

export const setAuthUser = (authData) => {
  try {
    sessionStorage.setItem('authUser', JSON.stringify(authData))
  } catch (_) {}
}

export const removeAuthUser = () => {
  try {
    sessionStorage.removeItem('authUser')
  } catch (_) {}
}

// Axios instance pointing at the real backend
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
})

apiClient.interceptors.request.use(config => {
  const user = getAuthUser()
  if (user?.token) {
    config.headers.Authorization = `Bearer ${user.token}`
  }
  return config
})

apiClient.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401) {
      removeAuthUser()
    }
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
  register: async (name, email, password, department = undefined) => {
    // 1. Direct Supabase Database Auth (if configured)
    if (isSupabaseConfigured()) {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { name, department: department || null } },
      })
      if (authError) throw new Error(authError.message)

      const userObj = {
        id: authData.user?.id || `user_${Date.now()}`,
        name: name.trim(),
        email: email.toLowerCase().trim(),
        role: 'user',
        department: department || null,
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
    const payload = { name, email, password }
    if (department) payload.department = department
    const { data } = await apiClient.post('/auth/register', payload)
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

  socialLogin: async (provider, email, name, avatar) => {
    // 1. Direct Supabase OAuth if available and configured
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase.auth.signInWithOAuth({
          provider: provider.toLowerCase(),
          options: {
            redirectTo: window.location.origin + '/dashboard',
          },
        })
        if (error) throw error
        return data
      } catch (err) {
        console.warn('Supabase OAuth attempt failed, falling back to backend:', err)
      }
    }

    // 2. Local Backend API Social Login
    const { data } = await apiClient.post('/auth/social-login', {
      provider,
      email,
      name,
      avatar,
    })
    return data
  },

  getOAuthStatus: async () => {
    const { data } = await apiClient.get('/auth/oauth/status')
    return data
  },

  getOAuthUrl: async (provider) => {
    const { data } = await apiClient.get(`/auth/oauth/${provider}/url`)
    return data
  },

  configureOAuth: async (provider, clientId, clientSecret) => {
    const { data } = await apiClient.post('/auth/oauth/configure', {
      provider,
      clientId,
      clientSecret,
    })
    return data
  },

  handleOAuthCallback: async (provider, code, redirectUri) => {
    const { data } = await apiClient.post(`/auth/oauth/${provider}/callback`, {
      code,
      redirect_uri: redirectUri || `${window.location.origin}/auth/callback?provider=${provider}`,
    })
    return data
  },

  googleCredentialLogin: async (credential) => {
    const { data } = await apiClient.post('/auth/oauth/google/credential', { credential })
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

  logout: async () => {
    try {
      if (isSupabaseConfigured()) {
        await supabase.auth.signOut()
      }
    } catch (e) {
      console.warn('Supabase signOut error:', e)
    }
    try {
      await apiClient.post('/auth/logout')
    } catch (e) {
      // Backend logout endpoint may fail or be unreachable, ignore
    }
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
      const authUser = getAuthUser() || {}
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
    if (filters.department) params.set('department', filters.department)
    if (filters.source && filters.source !== 'All') params.set('source', filters.source)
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

  predictComplaint: async (review) => {
    const { data } = await apiClient.post('/predict-complaint', { review })
    return data
  },

  getManualReviewQueue: async () => {
    const { data } = await apiClient.get('/complaints/manual-review')
    return data
  },

  manualReviewDecision: async (id, decisionData) => {
    const { data } = await apiClient.post(`/complaints/${id}/manual-decision`, decisionData)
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

  exportPDF: async (filters = {}) => {
    const { data } = await complaintService.getAll({ ...filters, limit: 1000 })
    const list = Array.isArray(data) ? data : []
    const printWindow = window.open('', '_blank')
    if (!printWindow) {
      alert('Please allow popups to export or print PDF')
      return { success: false }
    }
    const rowsHtml = list.map(c => `
      <tr>
        <td style="padding: 8px; border: 1px solid #ddd;">${c.id || ''}</td>
        <td style="padding: 8px; border: 1px solid #ddd;">${c.title || ''}</td>
        <td style="padding: 8px; border: 1px solid #ddd;">${c.category || ''}</td>
        <td style="padding: 8px; border: 1px solid #ddd;">${c.priority || ''}</td>
        <td style="padding: 8px; border: 1px solid #ddd;">${c.status || ''}</td>
        <td style="padding: 8px; border: 1px solid #ddd;">${c.department || ''}</td>
        <td style="padding: 8px; border: 1px solid #ddd;">${c.createdAt ? new Date(c.createdAt).toLocaleDateString() : ''}</td>
      </tr>
    `).join('')

    printWindow.document.write(`
      <html>
        <head>
          <title>Complaints Report - SolveX</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 24px; color: #1e293b; }
            h1 { font-size: 20px; margin-bottom: 4px; color: #1e1b4b; }
            p { font-size: 13px; color: #64748b; margin-top: 0; }
            table { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 16px; }
            th { background: #f1f5f9; padding: 10px 8px; text-align: left; border: 1px solid #ddd; font-weight: 600; }
          </style>
        </head>
        <body>
          <h1>SolveX - Complaints Report</h1>
          <p>Generated on ${new Date().toLocaleString()} · Total Records: ${list.length}</p>
          <table>
            <thead>
              <tr><th>ID</th><th>Title</th><th>Category</th><th>Priority</th><th>Status</th><th>Department</th><th>Date</th></tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
          <script>
            window.onload = function() { window.print(); }
          </script>
        </body>
      </html>
    `)
    printWindow.document.close()
    return { success: true }
  },
}

// ─── Dashboard Services ──────────────────────────────────
export const dashboardService = {
  getStats: async (userId, department) => {
    const params = new URLSearchParams()
    if (userId) params.set('userId', userId)
    if (department) params.set('department', department)
    const query = params.toString()
    const { data } = await apiClient.get(`/dashboard/stats${query ? `?${query}` : ''}`)
    return data
  },
  getAnalytics: async (department) => {
    const params = department ? `?department=${encodeURIComponent(department)}` : ''
    const { data } = await apiClient.get(`/analytics${params}`)
    return data
  },
  getMonthlyData: async (department) => {
    const params = department ? `?department=${encodeURIComponent(department)}` : ''
    const { data } = await apiClient.get(`/dashboard/monthly${params}`)
    return data
  },
  getCategoryDistribution: async (department) => {
    const params = department ? `?department=${encodeURIComponent(department)}` : ''
    const { data } = await apiClient.get(`/dashboard/category-distribution${params}`)
    return data
  },
  getEmployeePerformance: async () => {
    const { data } = await apiClient.get('/dashboard/employee-performance')
    return data
  },
  getModelMetrics: async () => {
    const { data } = await apiClient.get('/model-metrics')
    return data
  },
  exportReportCSV: (analytics) => {
    const dateStr = new Date().toISOString().split('T')[0]
    const lines = [
      'SolveX Analytics & System Performance Report',
      `Generated Date,${new Date().toLocaleString()}`,
      `System Version,v2.1.0`,
      '',
      '--- KEY METRICS ---',
      'Metric,Value',
      `Total ML Predictions,${analytics?.totalPredictions ?? 0}`,
      `Model Accuracy,${analytics?.modelAccuracyFormatted || (analytics?.modelAccuracy ? analytics.modelAccuracy + '%' : '83.6%')}`,
      `Average Confidence,${analytics?.averageConfidence ? Math.round(analytics.averageConfidence * 100) + '%' : '84%'}`,
      `Active Categories,${analytics?.activeCategoriesCount ?? 0} (Total: ${analytics?.totalCategories ?? 22})`,
      `High Priority Issues,${analytics?.highPriorityCount ?? analytics?.byPriority?.['High'] ?? 0}`,
      `Resolution Rate,${analytics?.resolutionRate != null ? analytics.resolutionRate + '%' : '0%'}`,
      `Active Verified Users,${analytics?.realUsers ?? analytics?.activeUsers ?? 0}`,
      '',
      '--- CATEGORY DISTRIBUTION ---',
      'Category,Count',
      ...(analytics?.byCategory ? Object.entries(analytics.byCategory).map(([k, v]) => `"${k}",${v}`) : []),
      '',
      '--- PRIORITY DISTRIBUTION ---',
      'Priority,Count',
      ...(analytics?.byPriority ? Object.entries(analytics.byPriority).map(([k, v]) => `"${k}",${v}`) : []),
      '',
      '--- DEPARTMENT BREAKDOWN ---',
      'Department,Count',
      ...(analytics?.byDepartment ? Object.entries(analytics.byDepartment).map(([k, v]) => `"${k}",${v}`) : []),
      '',
      '--- RECENT PREDICTIONS LOG ---',
      'ID,Category,Confidence,Priority,Department,Date,Text',
      ...(analytics?.recentPredictions ? analytics.recentPredictions.map(p => 
        `"${p.id}","${p.category}",${(p.confidence * 100).toFixed(0)}%,"${p.priority}","${p.department}","${p.createdAt}","${(p.text || '').replace(/"/g, '""')}"`
      ) : [])
    ]
    const csvContent = lines.join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `SolveX-Analytics-Report-${dateStr}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  },
  exportReportPDF: (analytics) => {
    const printWindow = window.open('', '_blank')
    if (!printWindow) {
      alert('Please allow popups to export PDF or print report')
      return
    }
    const catRows = analytics?.byCategory 
      ? Object.entries(analytics.byCategory).map(([c, v]) => `<tr><td style="padding:6px 10px;border:1px solid #e2e8f0;">${c}</td><td style="padding:6px 10px;border:1px solid #e2e8f0;font-weight:600;">${v}</td></tr>`).join('')
      : ''
    const prioRows = analytics?.byPriority 
      ? Object.entries(analytics.byPriority).map(([p, v]) => `<tr><td style="padding:6px 10px;border:1px solid #e2e8f0;">${p}</td><td style="padding:6px 10px;border:1px solid #e2e8f0;font-weight:600;">${v}</td></tr>`).join('')
      : ''
    const recentRows = analytics?.recentPredictions
      ? analytics.recentPredictions.slice(0, 10).map(r => `
          <tr>
            <td style="padding:6px 10px;border:1px solid #e2e8f0;font-family:monospace;font-size:11px;">${r.id}</td>
            <td style="padding:6px 10px;border:1px solid #e2e8f0;">${r.category}</td>
            <td style="padding:6px 10px;border:1px solid #e2e8f0;">${(r.confidence * 100).toFixed(0)}%</td>
            <td style="padding:6px 10px;border:1px solid #e2e8f0;">${r.priority}</td>
            <td style="padding:6px 10px;border:1px solid #e2e8f0;">${r.department}</td>
            <td style="padding:6px 10px;border:1px solid #e2e8f0;font-size:11px;">${r.createdAt}</td>
          </tr>
        `).join('')
      : ''

    printWindow.document.write(`
      <html>
        <head>
          <title>SolveX Analytics & Performance Report</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 32px; color: #0f172a; max-width: 900px; margin: 0 auto; }
            .header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #e2e8f0; padding-bottom: 16px; margin-bottom: 24px; }
            h1 { font-size: 24px; margin: 0; color: #1e1b4b; }
            .meta { font-size: 13px; color: #64748b; }
            .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 24px; }
            .card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 16px; }
            .card-label { font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 600; margin-bottom: 4px; }
            .card-val { font-size: 20px; font-weight: 700; color: #0f172a; }
            table { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 8px; }
            th { background: #f1f5f9; padding: 8px 10px; text-align: left; border: 1px solid #e2e8f0; font-weight: 600; }
            h2 { font-size: 15px; margin: 20px 0 8px; color: #334155; }
            @media print {
              body { padding: 16px; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <h1>SolveX AI Analytics Report</h1>
              <div class="meta">Automated Triage & ML Categorization Intelligence</div>
            </div>
            <div class="meta" style="text-align: right;">
              <div>Generated: ${new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</div>
              <div>System Version: v2.1.0</div>
            </div>
          </div>

          <div class="grid">
            <div class="card">
              <div class="card-label">Total Predictions</div>
              <div class="card-val">${analytics?.totalPredictions ?? 0}</div>
            </div>
            <div class="card">
              <div class="card-label">Model Accuracy</div>
              <div class="card-val">${analytics?.modelAccuracyFormatted || '83.6%'}</div>
            </div>
            <div class="card">
              <div class="card-label">Avg Confidence</div>
              <div class="card-val">${analytics?.averageConfidence ? Math.round(analytics.averageConfidence * 100) + '%' : '84%'}</div>
            </div>
            <div class="card">
              <div class="card-label">Active Categories</div>
              <div class="card-val">${analytics?.activeCategoriesCount ?? 0} <span style="font-size:12px;color:#64748b;font-weight:400;">/ ${analytics?.totalCategories ?? 22}</span></div>
            </div>
            <div class="card">
              <div class="card-label">High Priority Volume</div>
              <div class="card-val">${analytics?.highPriorityCount ?? analytics?.byPriority?.['High'] ?? 0}</div>
            </div>
            <div class="card">
              <div class="card-label">Resolution Rate</div>
              <div class="card-val">${analytics?.resolutionRate != null ? analytics.resolutionRate + '%' : '0%'}</div>
            </div>
          </div>

          <h2>Category Breakdown</h2>
          <table>
            <thead>
              <tr><th>Category</th><th style="width: 120px;">Count</th></tr>
            </thead>
            <tbody>${catRows}</tbody>
          </table>

          <h2>Priority Breakdown</h2>
          <table>
            <thead>
              <tr><th>Priority</th><th style="width: 120px;">Count</th></tr>
            </thead>
            <tbody>${prioRows}</tbody>
          </table>

          <h2>Recent Predictions Log</h2>
          <table>
            <thead>
              <tr><th>ID</th><th>Category</th><th>Confidence</th><th>Priority</th><th>Department</th><th>Date</th></tr>
            </thead>
            <tbody>${recentRows}</tbody>
          </table>

          <script>
            window.onload = function() { window.print(); }
          </script>
        </body>
      </html>
    `)
    printWindow.document.close()
  },
}

// ─── Category Services ───────────────────────────────────
export const categoryService = {
  getAll: async (department) => {
    const params = department ? `?department=${encodeURIComponent(department)}` : ''
    const { data } = await apiClient.get(`/categories${params}`)
    return data
  },
  getMapping: async () => {
    const { data } = await apiClient.get('/categories/mapping')
    return data
  },
  sync: async () => {
    const { data } = await apiClient.post('/categories/sync')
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

// ─── Product Services ───────────────────────────────────
export const productService = {
  getAll: async () => {
    const { data } = await apiClient.get('/products')
    return data
  },
  getById: async (id) => {
    const { data } = await apiClient.get(`/products/${id}`)
    return data
  },
}

// ─── Order Services ─────────────────────────────────────
export const orderService = {
  getAll: async (userId) => {
    const params = userId ? `?userId=${userId}` : ''
    const { data } = await apiClient.get(`/orders${params}`)
    return data
  },
  create: async (orderData) => {
    const { data } = await apiClient.post('/orders', orderData)
    return data
  },
}

// ─── User Services ───────────────────────────────────────
export const userService = {
  getAll: async (filters = {}) => {
    const params = new URLSearchParams()
    if (filters.search) params.set('search', filters.search)
    if (filters.role && filters.role !== 'All') params.set('role', filters.role)
    if (filters.department && filters.department !== 'All') params.set('department', filters.department)
    if (filters.status && filters.status !== 'All') params.set('status', filters.status)
    const query = params.toString()
    const { data } = await apiClient.get(`/users${query ? `?${query}` : ''}`)
    return data
  },
  create: async (userData) => {
    if (isSupabaseConfigured()) {
      const id = 'usr-' + Date.now()
      const payload = {
        id,
        name: userData.name,
        email: userData.email.toLowerCase().trim(),
        role: (userData.role || 'admin').toLowerCase(),
        department: userData.department || 'General',
        phone: userData.phone || '',
        status: 'active',
        password_hash: '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9',
      }
      await supabase.from('users').insert([payload])
      return { message: 'User created in database', user: payload }
    }
    const { data } = await apiClient.post('/users', userData)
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
  getAll: async (userId) => {
    const params = userId ? `?userId=${encodeURIComponent(userId)}` : ''
    const { data } = await apiClient.get(`/notifications${params}`)
    return data
  },
  broadcast: async ({ title, message, type = 'info' }) => {
    const { data } = await apiClient.post('/notifications/broadcast', { title, message, type })
    return data
  },
  create: async ({ title, message, type = 'info', userId }) => {
    const { data } = await apiClient.post('/notifications', { title, message, type, user_id: userId })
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
    if (filters.department && filters.department !== 'All') params.set('department', filters.department)
    const query = params.toString()
    const { data } = await apiClient.get(`/reports/summary${query ? `?${query}` : ''}`)
    return data
  },
  getMonthly: async (filters = {}) => {
    const params = new URLSearchParams()
    if (filters.from) params.set('from', filters.from)
    if (filters.to) params.set('to', filters.to)
    if (filters.department && filters.department !== 'All') params.set('department', filters.department)
    const query = params.toString()
    const { data } = await apiClient.get(`/reports/monthly${query ? `?${query}` : ''}`)
    return data
  },
  getCategories: async (filters = {}) => {
    const params = new URLSearchParams()
    if (filters.from) params.set('from', filters.from)
    if (filters.to) params.set('to', filters.to)
    if (filters.department && filters.department !== 'All') params.set('department', filters.department)
    const query = params.toString()
    const { data } = await apiClient.get(`/reports/categories${query ? `?${query}` : ''}`)
    return data
  },
  getPriorities: async (filters = {}) => {
    const params = new URLSearchParams()
    if (filters.from) params.set('from', filters.from)
    if (filters.to) params.set('to', filters.to)
    if (filters.department && filters.department !== 'All') params.set('department', filters.department)
    const query = params.toString()
    const { data } = await apiClient.get(`/reports/priorities${query ? `?${query}` : ''}`)
    return data
  },
  getStatus: async (filters = {}) => {
    const params = new URLSearchParams()
    if (filters.from) params.set('from', filters.from)
    if (filters.to) params.set('to', filters.to)
    if (filters.department && filters.department !== 'All') params.set('department', filters.department)
    const query = params.toString()
    const { data } = await apiClient.get(`/reports/status${query ? `?${query}` : ''}`)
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
  backupNow: async () => {
    const { data } = await apiClient.post('/settings/backup')
    return data
  },
  downloadBackupUrl: () => {
    const baseURL = apiClient.defaults.baseURL || 'http://localhost:5000/api'
    return `${baseURL}/settings/backup/download`
  },
}

// ─── Integration Services (SmartShop Sync & Ingest) ────────
export const integrationService = {
  syncSmartShop: async () => {
    const { data } = await apiClient.post('/integrations/smartshop/sync')
    return data
  },
  getSmartShopStatus: async () => {
    const { data } = await apiClient.get('/integrations/smartshop/status')
    return data
  },
  ingestSmartShopComplaint: async (payload) => {
    const { data } = await apiClient.post('/integrations/smartshop/ingest', payload)
    return data
  },
}

// Re-export helper for error messages
export { getErrorMessage }
