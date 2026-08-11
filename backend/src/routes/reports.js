import { Router } from 'express'
import db from '../db/index.js'
import { authenticate, authorize } from '../middleware/auth.js'

const router = Router()

const monthName = (d) => d.toLocaleString('en-US', { month: 'short' })

// ── GET /api/reports/summary ────────────────────────────
// Aggregate report summary with date-range filtering
router.get('/summary', authenticate, authorize('admin'), (req, res) => {
  const { from, to } = req.query
  let complaints = db.prepare('SELECT * FROM complaints').all()

  if (from) complaints = complaints.filter(c => new Date(c.createdAt) >= new Date(from))
  if (to) complaints = complaints.filter(c => new Date(c.createdAt) <= new Date(to))

  const total = complaints.length
  const resolved = complaints.filter(c => c.status === 'Resolved').length
  const pending = complaints.filter(c => c.status === 'Pending').length
  const inProgress = complaints.filter(c => c.status === 'In Progress').length
  const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0

  const resolutionTimes = complaints
    .filter(c => c.status === 'Resolved' && c.resolvedAt)
    .map(c => (new Date(c.resolvedAt) - new Date(c.createdAt)) / 86400000)
  const avgResolutionDays = resolutionTimes.length > 0
    ? Math.round((resolutionTimes.reduce((a, b) => a + b, 0) / resolutionTimes.length) * 10) / 10
    : 0

  res.json({ total, resolved, pending, inProgress, resolutionRate, avgResolutionDays })
})

// ── GET /api/reports/monthly ────────────────────────────
// Monthly complaint trend data
router.get('/monthly', authenticate, authorize('admin'), (req, res) => {
  const { from, to } = req.query
  let complaints = db.prepare('SELECT * FROM complaints').all()
  if (from) complaints = complaints.filter(c => new Date(c.createdAt) >= new Date(from))
  if (to) complaints = complaints.filter(c => new Date(c.createdAt) <= new Date(to))

  const byMonth = {}
  for (const c of complaints) {
    const d = new Date(c.createdAt)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    if (!byMonth[key]) {
      byMonth[key] = { name: monthName(d), total: 0, resolved: 0 }
    }
    byMonth[key].total++
    if (c.status === 'Resolved') byMonth[key].resolved++
  }

  const result = Object.entries(byMonth)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, v]) => v)

  res.json(result)
})

// ── GET /api/reports/categories ─────────────────────────
// Complaints by category
router.get('/categories', authenticate, authorize('admin'), (req, res) => {
  const rows = db.prepare(`
    SELECT category AS name, COUNT(*) AS count
    FROM complaints
    GROUP BY category
    ORDER BY count DESC
  `).all()

  res.json(rows)
})

// ── GET /api/reports/priorities ─────────────────────────
// Complaints split by priority
router.get('/priorities', authenticate, authorize('admin'), (req, res) => {
  const rows = db.prepare(`
    SELECT priority AS name, COUNT(*) AS value
    FROM complaints
    GROUP BY priority
    ORDER BY value DESC
  `).all()

  res.json(rows)
})

// ── GET /api/reports/status ─────────────────────────────
// Complaints split by status
router.get('/status', authenticate, authorize('admin'), (req, res) => {
  const rows = db.prepare(`
    SELECT status AS name, COUNT(*) AS value
    FROM complaints
    GROUP BY status
    ORDER BY value DESC
  `).all()

  res.json(rows)
})

export default router
