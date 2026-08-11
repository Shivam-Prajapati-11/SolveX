import { Router } from 'express'
import db from '../db/index.js'
import { authenticate, authorize } from '../middleware/auth.js'

const router = Router()

const getAllSettings = db.prepare('SELECT key, value FROM settings')
const getSetting = db.prepare('SELECT value FROM settings WHERE key = ?')
const upsertSetting = db.prepare(`
  INSERT INTO settings (key, value) VALUES (?, ?)
  ON CONFLICT(key) DO UPDATE SET value = excluded.value
`)

export const toObject = (rows) => {
  const obj = {}
  for (const row of rows) obj[row.key] = row.value
  return obj
}

// ── GET /api/settings ───────────────────────────────────
// Read settings (admin)
router.get('/', authenticate, authorize('admin'), (req, res) => {
  res.json(toObject(getAllSettings.all()))
})

// ── PUT /api/settings ───────────────────────────────────
// Update a batch of settings (admin)
router.put('/', authenticate, authorize('admin'), (req, res) => {
  const updates = req.body || {}
  if (typeof updates !== 'object' || Array.isArray(updates)) {
    return res.status(400).json({ message: 'Settings must be sent as an object' })
  }

  const tx = db.transaction(() => {
    for (const [key, value] of Object.entries(updates)) {
      upsertSetting.run(key, String(value))
    }
  })
  tx()

  res.json({ message: 'Settings saved successfully', settings: toObject(getAllSettings.all()) })
})

export default router
