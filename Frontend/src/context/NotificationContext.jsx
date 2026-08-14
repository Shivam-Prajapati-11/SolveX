import { createContext, useContext, useState, useCallback } from 'react'

const NotificationContext = createContext()

const INITIAL_NOTIFICATIONS = [
  { id: 1, title: 'Complaint Resolved', message: 'Your complaint #C-2024-001 has been resolved.', time: '2 min ago', type: 'success', read: false },
  { id: 2, title: 'New Assignment', message: 'Complaint #C-2024-003 assigned to you.', time: '15 min ago', type: 'info', read: false },
  { id: 3, title: 'Priority Updated', message: 'Complaint #C-2024-005 priority changed to High.', time: '1 hr ago', type: 'warning', read: false },
  { id: 4, title: 'Comment Added', message: 'A new comment added to complaint #C-2024-002.', time: '3 hrs ago', type: 'info', read: true },
  { id: 5, title: 'System Update', message: 'AI model updated to version 2.1.0.', time: '1 day ago', type: 'info', read: true },
  { id: 6, title: 'Report Ready', message: 'Monthly report for July 2024 is ready.', time: '2 days ago', type: 'success', read: true },
]

export const NotificationProvider = ({ children }) => {
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS)

  const unreadCount = notifications.filter(n => !n.read).length

  const markAsRead = useCallback((id) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n))
  }, [])

  const markAllRead = useCallback(() => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })))
  }, [])

  const deleteNotification = useCallback((id) => {
    setNotifications(prev => prev.filter(n => n.id !== id))
  }, [])

  const addNotification = useCallback((notif) => {
    setNotifications(prev => [{ ...notif, id: Date.now(), time: 'Just now', read: false }, ...prev])
  }, [])

  return (
    <NotificationContext.Provider value={{ notifications, unreadCount, markAsRead, markAllRead, deleteNotification, addNotification }}>
      {children}
    </NotificationContext.Provider>
  )
}

export const useNotifications = () => {
  const context = useContext(NotificationContext)
  if (!context) throw new Error('useNotifications must be used within NotificationProvider')
  return context
}
