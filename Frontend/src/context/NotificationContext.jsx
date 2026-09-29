import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { notificationService } from '../services/api'
import { useAuth } from './AuthContext'

const NotificationContext = createContext()

export const NotificationProvider = ({ children }) => {
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(false)
  const { user } = useAuth()

  const fetchNotifications = useCallback(async () => {
    try {
      const data = await notificationService.getAll(user?.id)
      if (Array.isArray(data)) {
        setNotifications(data)
      }
    } catch (err) {
      console.warn('Failed to load notifications from server:', err)
    }
  }, [user?.id])

  useEffect(() => {
    fetchNotifications()
    // Poll every 30 seconds for live notifications
    const interval = setInterval(fetchNotifications, 30000)
    return () => clearInterval(interval)
  }, [fetchNotifications])

  const unreadCount = notifications.filter(n => !n.read && !n.isRead).length

  const markAsRead = useCallback(async (id) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true, isRead: true } : n))
    try {
      await notificationService.markRead(id)
    } catch (err) {
      console.error('Failed to mark read on server:', err)
    }
  }, [])

  const markAllRead = useCallback(async () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true, isRead: true })))
    try {
      await notificationService.markAllRead()
    } catch (err) {
      console.error('Failed to mark all read on server:', err)
    }
  }, [])

  const deleteNotification = useCallback(async (id) => {
    setNotifications(prev => prev.filter(n => n.id !== id))
    try {
      await notificationService.delete(id)
    } catch (err) {
      console.error('Failed to delete notification on server:', err)
    }
  }, [])

  const addNotification = useCallback((notif) => {
    setNotifications(prev => [{ ...notif, id: notif.id || `notif-${Date.now()}`, time: 'Just now', read: false, isRead: false }, ...prev])
  }, [])

  const broadcastNotification = useCallback(async ({ title, message, type = 'info' }) => {
    const res = await notificationService.broadcast({ title, message, type })
    await fetchNotifications()
    return res
  }, [fetchNotifications])

  return (
    <NotificationContext.Provider value={{ 
      notifications, 
      unreadCount, 
      loading, 
      refreshNotifications: fetchNotifications,
      markAsRead, 
      markAllRead, 
      deleteNotification, 
      addNotification,
      broadcastNotification
    }}>
      {children}
    </NotificationContext.Provider>
  )
}

export const useNotifications = () => {
  const context = useContext(NotificationContext)
  if (!context) throw new Error('useNotifications must be used within NotificationProvider')
  return context
}
