import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { authService } from '../services/api'

const AuthContext = createContext()

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('authUser')
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  })
  const [loading, setLoading] = useState(false)

  // Restore fresh profile whenever the app loads with a saved token
  useEffect(() => {
    const token = user?.token
    if (!token) return
    const restore = async () => {
      try {
        const fresh = await authService.me()
        setUser(prev => ({ ...fresh, token: prev?.token }))
        localStorage.setItem('authUser', JSON.stringify({ ...fresh, token }))
      } catch {
        // Token invalid/expired — sign out
        setUser(null)
        localStorage.removeItem('authUser')
      }
    }
    restore()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const login = async (email, password) => {
    setLoading(true)
    try {
      const data = await authService.login(email, password)
      const authData = { ...data.user, token: data.token }
      setUser(authData)
      localStorage.setItem('authUser', JSON.stringify(authData))
      return authData
    } catch (error) {
      // Extract meaningful error message
      let errorMsg = 'Login failed'
      
      if (!error.response) {
        // Network error
        if (error.code === 'ECONNABORTED') {
          errorMsg = 'Request timeout. Server at ' + (import.meta.env.VITE_API_URL || 'http://localhost:5000/api') + ' is not responding. Make sure the backend is running.'
        } else if (error.code === 'ERR_NETWORK' || error.message?.includes('Network Error')) {
          errorMsg = 'Network Error: Cannot connect to backend. Check if the server is running at ' + (import.meta.env.VITE_API_URL || 'http://localhost:5000/api')
        } else {
          errorMsg = error.message || 'Network connection error'
        }
      } else if (error.response?.status === 401 || error.response?.status === 400) {
        errorMsg = error.response.data?.message || 'Invalid email or password'
      } else if (error.response?.status === 500) {
        errorMsg = 'Server error. Please try again later.'
      } else {
        errorMsg = error.response?.data?.message || error.message || 'Login failed'
      }
      
      const err = new Error(errorMsg)
      err.code = error.code
      err.status = error.response?.status
      throw err
    } finally {
      setLoading(false)
    }
  }

  const register = async (name, email, password, department = undefined) => {
    setLoading(true)
    try {
      const data = await authService.register(name, email, password, department)
      const authData = { ...data.user, token: data.token }
      setUser(authData)
      localStorage.setItem('authUser', JSON.stringify(authData))
      return authData
    } catch (error) {
      let errorMsg = error.response?.data?.detail
        || error.response?.data?.message
        || error.message
        || 'Registration failed. Please try again.'

      if (!error.response && (error.code === 'ERR_NETWORK' || error.message?.includes('Network Error'))) {
        errorMsg = 'Cannot connect to backend server at http://localhost:5000.\n\nTo fix this:\n1) Start backend with: "npm run dev:backend" or "npm run dev:all"\nOR\n2) Add your Supabase Anon Key in Frontend/.env for direct Supabase database auth.'
      }

      const err = new Error(errorMsg)
      err.code = error.code
      err.status = error.response?.status
      throw err
    } finally {
      setLoading(false)
    }
  }

  const logout = useCallback(() => {
    setUser(null)
    localStorage.removeItem('authUser')
    sessionStorage.clear()
    try {
      Object.keys(localStorage).forEach(key => {
        if (key.startsWith('sb-') && key.endsWith('-auth-token')) {
          localStorage.removeItem(key)
        }
      })
    } catch {}
    authService.logout().catch(() => {})
  }, [])

  const updateProfile = async (updates) => {
    try {
      const fresh = await authService.updateProfile(updates)
      const updatedUser = { ...user, ...updates, ...(fresh?.user || {}) }
      setUser(updatedUser)
      localStorage.setItem('authUser', JSON.stringify(updatedUser))
      return updatedUser
    } catch {
      const updatedUser = { ...user, ...updates }
      setUser(updatedUser)
      localStorage.setItem('authUser', JSON.stringify(updatedUser))
      return updatedUser
    }
  }

  const socialLogin = async (provider, email, name, avatar) => {
    setLoading(true)
    try {
      const data = await authService.socialLogin(provider, email, name, avatar)
      if (data?.user && data?.token) {
        const authData = { ...data.user, token: data.token }
        setUser(authData)
        localStorage.setItem('authUser', JSON.stringify(authData))
        return authData
      }
      return data
    } catch (error) {
      let errorMsg = error.response?.data?.detail
        || error.response?.data?.message
        || error.message
        || 'Social sign-in failed'
      const err = new Error(errorMsg)
      err.code = error.code
      err.status = error.response?.status
      throw err
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateProfile, socialLogin }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
