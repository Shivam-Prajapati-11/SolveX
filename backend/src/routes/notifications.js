import { Router } from 'express'
import db from '../db/index.js'
import { authenticate } from '../middleware/auth.js'

const router = Router()

const getMyNotifications = db.prepare('SELECT * FROM notifications WHERE userId = ? ORDER BY createdAt DESC')
const getUnreadCount = db.prepare('SELECT COUNT(*) AS count FROM notifications WHERE userId = ? AND read = 0')
const markRead = db.prepare('UPDATE notifications SET read = 1 WHERE id = ? AND userId = ?')
const markAllRead = db.prepare('UPDATE notifications SET read = 1 WHERE userId = ?')
const deleteNotification = db.prepare('DELETE FROM notifications WHERE id = ? AND userId = ?')

// ── GET /api/notifications ──────────────────────────────
// List current user's notifications
router.get('/', authenticate, (req, res) => {
  const rows = getMyNotifications.all(req.user.id).map(n => ({
    ...n,
    read: Boolean(n.read),
  }))
  const unreadCount = getUnreadCount.get(req.user.id).count

  res.json({ notifications: rows, unreadCount })
})

// ── PUT /api/notifications/read-all ─────────────────────
// Mark all as read
router.put('/read-all', authenticate, (req, res) => {
  markAllRead.run(req.user.id)
  res.json({ message: 'All notifications marked as read' })
})

// ── PUT /api/notifications/:id/read ─────────────────────
// Mark a single notification as read
router.put('/:id/read', authenticate, (req, res) => {
  const info = markRead.run(Number(req.params.id), req.user.id)
  if (info.changes === 0) {
    return res.status(404).json({ message: 'Notification not found' })
  }
  res.json({ message: 'Notification marked as read' })
})

// ── DELETE /api/notifications/:id ───────────────────────
// Delete a notification
router.delete('/:id', authenticate, (req, res) => {
  const info = deleteNotification.run(Number(req.params.id), req.user.id)
  if (info.changes === 0) {
    return res.status(404).json({ message: 'Notification not found' })
  }
  res.json({ message: 'Notification deleted' })
})

export default router
