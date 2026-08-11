import express from 'express'
import cors from 'cors'
import path from 'path'
import { fileURLToPath } from 'url'

import authRoutes from './routes/auth.js'
import userRoutes from './routes/users.js'
import complaintRoutes from './routes/complaints.js'
import categoryRoutes from './routes/categories.js'
import notificationRoutes from './routes/notifications.js'
import dashboardRoutes from './routes/dashboard.js'
import reportRoutes from './routes/reports.js'
import settingsRoutes from './routes/settings.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const app = express()
const PORT = process.env.PORT || 5000

app.use(cors())
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true }))

// Simple request logger
app.use((req, _res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`)
  next()
})

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'solvex-api', timestamp: new Date().toISOString() })
})

// ── Module routes ────────────────────────────────────────
// 1. Auth: sign up → login → OTP → reset password
app.use('/api/auth', authRoutes)
// 2. Users: profile + admin user management
app.use('/api/users', userRoutes)
// 3. Complaints: CRUD + AI prediction + comments + timeline
app.use('/api/complaints', complaintRoutes)
// 4. Categories: complaint categories management
app.use('/api/categories', categoryRoutes)
// 5. Notifications: user alerts
app.use('/api/notifications', notificationRoutes)
// 6. Dashboard: stats + charts
app.use('/api/dashboard', dashboardRoutes)
// 7. Reports: analytics for admins
app.use('/api/reports', reportRoutes)
// 8. Settings: system configuration
app.use('/api/settings', settingsRoutes)

// 404 for unknown API routes
app.use('/api', (_req, res) => {
  res.status(404).json({ message: 'API endpoint not found' })
})

// Global error handler
app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err)
  res.status(500).json({ message: 'Internal server error' })
})

app.listen(PORT, () => {
  console.log(`
  ╔══════════════════════════════════════════════╗
  ║   SolveX Backend API                         ║
  ║   http://localhost:${PORT}/api                ║
  ║   Health: http://localhost:${PORT}/api/health ║
  ╚══════════════════════════════════════════════╝
  `)
})
