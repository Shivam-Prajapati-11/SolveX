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
    } finally {
      setLoading(false)
    }
  }

  const register = async (name, email, password) => {
    setLoading(true)
    try {
      const data = await authService.register(name, email, password)
      const authData = { ...data.user, token: data.token }
      setUser(authData)
      localStorage.setItem('authUser', JSON.stringify(authData))
      return authData
    } finally {
      setLoading(false)
    }
  }

  const logout = useCallback(() => {
    setUser(null)
    localStorage.removeItem('authUser')
  }, [])

  const updateProfile = async (updates) => {
    const fresh = await authService.updateProfile(updates)
    setUser(prev => ({ ...prev, ...fresh.user }))
    localStorage.setItem('authUser', JSON.stringify({ ...user, ...fresh.user }))
    return fresh.user
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateProfile }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
