import { Router } from 'express'
import bcrypt from 'bcryptjs'
import db from '../db/index.js'
import { authenticate, authorize } from '../middleware/auth.js'

const router = Router()

const safeUser = (row) => {
  if (!row) return null
  const { password, ...user } = row
  return user
}

const getById = db.prepare('SELECT * FROM users WHERE id = ?')
const getAllUsers = db.prepare('SELECT * FROM users ORDER BY id ASC')
const updateProfileStmt = db.prepare(`
  UPDATE users SET name = @name, phone = @phone, department = @department WHERE id = @id
`)
const updatePasswordStmt = db.prepare('UPDATE users SET password = ? WHERE id = ?')
const updateStatusStmt = db.prepare('UPDATE users SET status = ? WHERE id = ?')
const deleteUserStmt = db.prepare('DELETE FROM users WHERE id = ?')

// ── GET /api/users ──────────────────────────────────────
// Admin: list all users, optionally filtered by search/role/status
router.get('/', authenticate, authorize('admin'), (req, res) => {
  const { search, role, status } = req.query
  let rows = getAllUsers.all().map(safeUser)

  if (search) {
    const q = search.toLowerCase()
    rows = rows.filter(u => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q))
  }
  if (role && role !== 'All') rows = rows.filter(u => u.role === role.toLowerCase())
  if (status) rows = rows.filter(u => u.status === status)

  res.json(rows)
})

// ── GET /api/users/:id ──────────────────────────────────
// Get a single user (admin, or the user themselves)
router.get('/:id', authenticate, (req, res) => {
  const id = Number(req.params.id)
  if (req.user.role !== 'admin' && req.user.id !== id) {
    return res.status(403).json({ message: 'You do not have permission to view this user' })
  }
  const user = getById.get(id)
  if (!user) {
    return res.status(404).json({ message: 'User not found' })
  }
  res.json({ user: safeUser(user) })
})

// ── PUT /api/users/profile ──────────────────────────────
// Update own profile (name, phone, department)
router.put('/profile', authenticate, (req, res) => {
  const { name, phone, department } = req.body || {}
  const user = getById.get(req.user.id)
  if (!user) {
    return res.status(404).json({ message: 'User not found' })
  }

  updateProfileStmt.run({
    id: user.id,
    name: name?.trim() || user.name,
    phone: phone ?? user.phone ?? '',
    department: department ?? user.department ?? '',
  })

  res.json({ user: safeUser(getById.get(user.id)) })
})

// ── PUT /api/users/profile/password ─────────────────────
// Change own password (verifies current password)
router.put('/profile/password', authenticate, (req, res) => {
  const { currentPassword, newPassword } = req.body || {}
  const user = getById.get(req.user.id)
  if (!user) {
    return res.status(404).json({ message: 'User not found' })
  }
  if (!newPassword || newPassword.length < 6) {
    return res.status(400).json({ message: 'New password must be at least 6 characters' })
  }
  if (!bcrypt.compareSync(currentPassword || '', user.password)) {
    return res.status(400).json({ message: 'Current password is incorrect' })
  }

  updatePasswordStmt.run(bcrypt.hashSync(newPassword, 10), user.id)
  res.json({ message: 'Password updated successfully' })
})

// ── PUT /api/users/:id/status ───────────────────────────
// Admin: activate or suspend a user
router.put('/:id/status', authenticate, authorize('admin'), (req, res) => {
  const id = Number(req.params.id)
  const { status } = req.body || {}
  if (!['Active', 'Suspended'].includes(status)) {
    return res.status(400).json({ message: 'Status must be Active or Suspended' })
  }

  const user = getById.get(id)
  if (!user) {
    return res.status(404).json({ message: 'User not found' })
  }
  if (user.role === 'admin' && id === req.user.id) {
    return res.status(400).json({ message: 'You cannot change your own admin status' })
  }

  updateStatusStmt.run(status, id)
  res.json({ user: safeUser(getById.get(id)) })
})

// ── DELETE /api/users/:id ───────────────────────────────
// Admin: remove a user
router.delete('/:id', authenticate, authorize('admin'), (req, res) => {
  const id = Number(req.params.id)
  const user = getById.get(id)
  if (!user) {
    return res.status(404).json({ message: 'User not found' })
  }
  if (id === req.user.id) {
    return res.status(400).json({ message: 'You cannot delete your own account' })
  }

  deleteUserStmt.run(id)
  res.json({ message: 'User deleted successfully' })
})

export default router
