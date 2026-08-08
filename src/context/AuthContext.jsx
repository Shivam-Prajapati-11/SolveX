import { createContext, useContext, useState, useEffect } from 'react'

const AuthContext = createContext()

const MOCK_USERS = [
  {
    id: 1,
    name: 'Alex Johnson',
    email: 'user@demo.com',
    password: 'password123',
    role: 'user',
    avatar: null,
    phone: '+1 (555) 123-4567',
    department: 'Marketing',
    joinDate: '2024-01-15',
    complaints: 12,
    resolved: 9,
  },
  {
    id: 2,
    name: 'Sarah Admin',
    email: 'admin@demo.com',
    password: 'admin123',
    role: 'admin',
    avatar: null,
    phone: '+1 (555) 987-6543',
    department: 'Operations',
    joinDate: '2023-06-01',
    complaints: 0,
    resolved: 0,
  },
]

const getRegisteredUsers = () => {
  try {
    return JSON.parse(localStorage.getItem('registeredUsers') || '[]')
  } catch {
    return []
  }
}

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

  const login = async (email, password) => {
    setLoading(true)
    await new Promise(r => setTimeout(r, 1200))
    const found = [...MOCK_USERS, ...getRegisteredUsers()].find(
      u => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password
    )
    if (!found) {
      setLoading(false)
      throw new Error('Invalid email or password')
    }
    const { password: _, ...safeUser } = found
    const token = btoa(JSON.stringify({ id: safeUser.id, role: safeUser.role, exp: Date.now() + 86400000 }))
    const authData = { ...safeUser, token }
    setUser(authData)
    localStorage.setItem('authUser', JSON.stringify(authData))
    setLoading(false)
    return authData
  }

  const register = async (name, email, password) => {
    setLoading(true)
    await new Promise(r => setTimeout(r, 1500))
    const normalizedEmail = email.trim().toLowerCase()
    const existingUsers = [...MOCK_USERS, ...getRegisteredUsers()]
    const exists = existingUsers.find(u => u.email.toLowerCase() === normalizedEmail)
    if (exists) {
      setLoading(false)
      throw new Error('Email already registered')
    }
    const newUser = {
      id: Date.now(),
      name,
      email: normalizedEmail,
      password,
      role: 'user',
      avatar: null,
      phone: '',
      department: '',
      joinDate: new Date().toISOString().split('T')[0],
      complaints: 0,
      resolved: 0,
    }
    localStorage.setItem('registeredUsers', JSON.stringify([...getRegisteredUsers(), newUser]))
    const token = btoa(JSON.stringify({ id: newUser.id, role: newUser.role, exp: Date.now() + 86400000 }))
    const authData = { ...newUser, token }
    setUser(authData)
    localStorage.setItem('authUser', JSON.stringify(authData))
    setLoading(false)
    return authData
  }

  const logout = () => {
    setUser(null)
    localStorage.removeItem('authUser')
  }

  const updateProfile = (updates) => {
    const updated = { ...user, ...updates }
    setUser(updated)
    localStorage.setItem('authUser', JSON.stringify(updated))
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
