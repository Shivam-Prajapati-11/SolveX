import { Router } from 'express'
import bcrypt from 'bcryptjs'
import db from '../db/index.js'
import { signToken, authenticate } from '../middleware/auth.js'

const router = Router()

const safeUser = (row) => {
  if (!row) return null
  const { password, ...user } = row
  return user
}

const getByEmail = db.prepare('SELECT * FROM users WHERE email = ?')
const getById = db.prepare('SELECT * FROM users WHERE id = ?')
const insertUser = db.prepare(`
  INSERT INTO users (name, email, password, role, status, department, joinDate, createdAt)
  VALUES (@name, @email, @password, 'user', 'Active', '', @joinDate, @createdAt)
`)
const insertOtp = db.prepare(`
  INSERT INTO otp_codes (email, code, purpose, expiresAt)
  VALUES (?, ?, ?, ?)
`)
const getLatestOtp = db.prepare(`
  SELECT * FROM otp_codes
  WHERE email = ? AND purpose = ? AND used = 0
  ORDER BY id DESC LIMIT 1
`)
const markOtpUsed = db.prepare('UPDATE otp_codes SET used = 1 WHERE id = ?')
const markOtpVerified = db.prepare('UPDATE otp_codes SET verified = 1 WHERE id = ?')
const updatePassword = db.prepare('UPDATE users SET password = ? WHERE id = ?')

const isValidEmail = (email) => /^\S+@\S+\.\S+$/.test(email || '')

// ── POST /api/auth/register ─────────────────────────────
// Sign up module: creates a new user account
router.post('/register', (req, res) => {
  const { name, email, password } = req.body || {}

  if (!name || !name.trim()) {
    return res.status(400).json({ message: 'Full name is required' })
  }
  if (!isValidEmail(email)) {
    return res.status(400).json({ message: 'A valid email address is required' })
  }
  if (!password || password.length < 6) {
    return res.status(400).json({ message: 'Password must be at least 6 characters' })
  }

  const normalizedEmail = email.trim().toLowerCase()

  if (getByEmail.get(normalizedEmail)) {
    return res.status(409).json({ message: 'Email already registered' })
  }

  const now = new Date()
  const user = {
    name: name.trim(),
    email: normalizedEmail,
    password: bcrypt.hashSync(password, 10),
    joinDate: now.toISOString().split('T')[0],
    createdAt: now.toISOString(),
  }

  const info = insertUser.run(user)
  const created = getById.get(info.lastInsertRowid)
  const token = signToken(created)

  res.status(201).json({ user: safeUser(created), token })
})

// ── POST /api/auth/login ────────────────────────────────
// Login module: authenticates returning users
router.post('/login', (req, res) => {
  const { email, password } = req.body || {}

  if (!isValidEmail(email) || !password) {
    return res.status(400).json({ message: 'Email and password are required' })
  }

  const user = getByEmail.get(email.trim().toLowerCase())
  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ message: 'Invalid email or password' })
  }

  if (user.status !== 'Active') {
    return res.status(403).json({ message: 'Your account is suspended. Contact support.' })
  }

  const token = signToken(user)
  res.json({ user: safeUser(user), token })
})

// ── GET /api/auth/me ────────────────────────────────────
// Returns the currently authenticated user
router.get('/me', authenticate, (req, res) => {
  const user = getById.get(req.user.id)
  if (!user) {
    return res.status(404).json({ message: 'User not found' })
  }
  res.json({ user: safeUser(user) })
})

// ── POST /api/auth/forgot-password ──────────────────────
// Generates a 6-digit OTP and (in dev) returns it
router.post('/forgot-password', (req, res) => {
  const { email } = req.body || {}
  if (!isValidEmail(email)) {
    return res.status(400).json({ message: 'A valid email address is required' })
  }

  const user = getByEmail.get(email.trim().toLowerCase())
  if (!user) {
    // Do not leak whether the account exists
    return res.json({ message: 'If an account exists for that email, a reset code has been sent.' })
  }

  const code = String(Math.floor(100000 + Math.random() * 900000))
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString()
  insertOtp.run(user.email, code, 'forgot-password', expiresAt)

  // Dev convenience: no mail server in this project, so return the code.
  res.json({
    message: 'Reset code sent to your email.',
    devCode: code,
    expiresInMinutes: 10,
  })
})

// ── POST /api/auth/verify-otp ───────────────────────────
// Verifies the 6-digit code before allowing a reset
router.post('/verify-otp', (req, res) => {
  const { email, code } = req.body || {}
  if (!email || !code) {
    return res.status(400).json({ message: 'Email and code are required' })
  }

  const otp = getLatestOtp.get(email.trim().toLowerCase(), 'forgot-password')
  if (!otp) {
    return res.status(400).json({ message: 'No verification code found for this email' })
  }
  if (otp.code !== String(code).trim()) {
    return res.status(400).json({ message: 'Invalid verification code' })
  }
  if (new Date(otp.expiresAt) < new Date()) {
    return res.status(400).json({ message: 'Verification code has expired. Request a new one.' })
  }

  markOtpVerified.run(otp.id)
  res.json({ message: 'Code verified successfully' })
})

// ── POST /api/auth/reset-password ───────────────────────
// Sets a new password using a verified code
router.post('/reset-password', (req, res) => {
  const { email, code, password } = req.body || {}

  if (!email || !code) {
    return res.status(400).json({ message: 'Email and code are required' })
  }
  if (!password || password.length < 6) {
    return res.status(400).json({ message: 'Password must be at least 6 characters' })
  }

  const user = getByEmail.get(email.trim().toLowerCase())
  if (!user) {
    return res.status(404).json({ message: 'Account not found' })
  }

  const otp = getLatestOtp.get(user.email, 'forgot-password')
  if (!otp || otp.code !== String(code).trim() || new Date(otp.expiresAt) < new Date() || otp.used || !otp.verified) {
    return res.status(400).json({ message: 'Verify the code first, or the code has expired' })
  }

  markOtpUsed.run(otp.id)
  updatePassword.run(bcrypt.hashSync(password, 10), user.id)

  res.json({ message: 'Password reset successfully. You can now sign in.' })
})

export default router
