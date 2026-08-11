import { Router } from 'express'
import db from '../db/index.js'
import { authenticate, authorize } from '../middleware/auth.js'
import { classifyComplaint } from '../services/aiClassifier.js'

const router = Router()

const getUserById = db.prepare('SELECT * FROM users WHERE id = ?')
const getComplaintById = db.prepare('SELECT * FROM complaints WHERE id = ?')
const getAllComplaints = db.prepare('SELECT * FROM complaints ORDER BY createdAt DESC')
const getMyComplaints = db.prepare('SELECT * FROM complaints WHERE userId = ? ORDER BY createdAt DESC')
const insertComplaint = db.prepare(`
  INSERT INTO complaints (id, title, description, category, priority, status, department, userId, userName, userEmail, assignedTo, confidence, estimatedResolution, suggestedSolution, attachments, createdAt, updatedAt, resolvedAt)
  VALUES (@id, @title, @description, @category, @priority, 'Pending', @department, @userId, @userName, @userEmail, @assignedTo, @confidence, @estimatedResolution, @suggestedSolution, @attachments, @createdAt, @updatedAt, @resolvedAt)
`)
const updateComplaint = db.prepare(`
  UPDATE complaints SET status = @status, assignedTo = @assignedTo, updatedAt = @updatedAt,
    resolvedAt = @resolvedAt, priority = @priority, category = @category, department = @department
  WHERE id = @id
`)
const deleteComplaint = db.prepare('DELETE FROM complaints WHERE id = ?')
const getComments = db.prepare('SELECT * FROM comments WHERE complaintId = ? ORDER BY createdAt ASC')
const insertComment = db.prepare(`
  INSERT INTO comments (complaintId, userId, userName, role, text, createdAt)
  VALUES (?, ?, ?, ?, ?, ?)
`)
const getTimeline = db.prepare('SELECT * FROM timeline_events WHERE complaintId = ? ORDER BY createdAt ASC')
const insertTimeline = db.prepare(`
  INSERT INTO timeline_events (complaintId, status, note, createdAt)
  VALUES (?, ?, ?, ?)
`)
const bumpCategory = db.prepare(`
  UPDATE categories SET totalComplaints = totalComplaints + 1,
    resolved = resolved + CASE WHEN @resolved = 1 THEN 1 ELSE 0 END
  WHERE name = @name
`)
const insertNotification = db.prepare(`
  INSERT INTO notifications (userId, title, message, type, read)
  VALUES (?, ?, ?, ?, 0)
`)

const now = () => new Date().toISOString()

const nextComplaintId = () => {
  const row = db.prepare('SELECT id FROM complaints ORDER BY id DESC LIMIT 1').get()
  const latest = row ? row.id : 'C-2024-000'
  const match = latest.match(/C-(\d{4})-(\d+)$/)
  const year = match ? match[1] : new Date().getFullYear()
  const num = match ? parseInt(match[2], 10) + 1 : 1
  return `C-${year}-${String(num).padStart(3, '0')}`
}

const hydrateComplaint = (c) => {
  if (!c) return null
  return {
    ...c,
    attachments: safeParse(c.attachments),
    comments: getComments.all(c.id),
    timeline: getTimeline.all(c.id),
  }
}

const safeParse = (str) => {
  try { return JSON.parse(str) } catch { return [] }
}

// ── POST /api/complaints/predict ────────────────────────
// AI module: classify text before submission
router.post('/predict', (req, res) => {
  const { text } = req.body || {}
  if (!text || !text.trim()) {
    return res.status(400).json({ message: 'Complaint text is required for analysis' })
  }
  res.json(classifyComplaint(text))
})

// ── GET /api/complaints ─────────────────────────────────
// List complaints with filters, sorting & pagination
router.get('/', authenticate, (req, res) => {
  const { search, status, category, priority, sort, page = 1, limit = 10 } = req.query
  const isAdmin = req.user.role === 'admin'
  const isAgent = req.user.role === 'agent'

  let data = isAdmin || isAgent
    ? getAllComplaints.all()
    : getMyComplaints.all(req.user.id)

  if (status) data = data.filter(c => c.status === status)
  if (category) data = data.filter(c => c.category === category)
  if (priority) data = data.filter(c => c.priority === priority)
  if (search) {
    const q = search.toLowerCase()
    data = data.filter(c =>
      c.title.toLowerCase().includes(q) ||
      c.id.toLowerCase().includes(q) ||
      c.category.toLowerCase().includes(q)
    )
  }

  const priorityOrder = { Critical: 0, High: 1, Medium: 2, Low: 3 }
  if (sort === 'newest') data.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  if (sort === 'oldest') data.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
  if (sort === 'priority') data.sort((a, b) => (priorityOrder[a.priority] ?? 3) - (priorityOrder[b.priority] ?? 3))

  const pageNum = Math.max(1, parseInt(page, 10) || 1)
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10))
  const total = data.length
  const paginated = data.slice((pageNum - 1) * limitNum, pageNum * limitNum)

  res.json({
    data: paginated.map(hydrateComplaint),
    total,
    page: pageNum,
    limit: limitNum,
    totalPages: Math.ceil(total / limitNum),
  })
})

// ── GET /api/complaints/:id ─────────────────────────────
// Single complaint with comments & timeline
router.get('/:id', authenticate, (req, res) => {
  const complaint = getComplaintById.get(req.params.id)
  if (!complaint) {
    return res.status(404).json({ message: 'Complaint not found' })
  }
  if (req.user.role !== 'admin' && req.user.role !== 'agent' && complaint.userId !== req.user.id) {
    return res.status(403).json({ message: 'You do not have permission to view this complaint' })
  }
  res.json(hydrateComplaint(complaint))
})

// ── POST /api/complaints ────────────────────────────────
// Submit a new complaint (runs AI categorization + notification)
router.post('/', authenticate, (req, res) => {
  const { title, description, priority, category, department, attachments = [] } = req.body || {}

  if (!title || !title.trim()) {
    return res.status(400).json({ message: 'Title is required' })
  }
  if (!description || description.trim().length < 20) {
    return res.status(400).json({ message: 'Description must be at least 20 characters' })
  }

  const user = getUserById.get(req.user.id)
  if (!user) {
    return res.status(404).json({ message: 'User not found' })
  }

  // AI categorization if the client did not supply one (or to enrichen it)
  const ai = classifyComplaint(description)
  const finalCategory = category || ai.category
  const finalDepartment = department || ai.department
  const finalPriority = priority || ai.priority

  const complaint = {
    id: nextComplaintId(),
    title: title.trim(),
    description: description.trim(),
    category: finalCategory,
    priority: finalPriority,
    department: finalDepartment,
    userId: user.id,
    userName: user.name,
    userEmail: user.email,
    assignedTo: null,
    confidence: ai.confidence,
    estimatedResolution: ai.estimatedResolution,
    suggestedSolution: ai.suggestedSolution,
    attachments: JSON.stringify(attachments || []),
    createdAt: now(),
    updatedAt: now(),
    resolvedAt: null,
  }

  const tx = db.transaction(() => {
    insertComplaint.run(complaint)
    insertTimeline.run(complaint.id, 'Submitted', 'Complaint submitted by user', complaint.createdAt)
    insertTimeline.run(complaint.id, 'Categorized', `AI categorized as ${finalCategory} - ${finalPriority} Priority`, new Date(Date.now() + 60000).toISOString())
    bumpCategory.run({ name: finalCategory, resolved: 0 })
    // Notify all admins about the new complaint
    const admins = db.prepare('SELECT id FROM users WHERE role = ?').all('admin')
    for (const admin of admins) {
      insertNotification.run(admin.id, 'New Complaint Submitted', `New complaint ${complaint.id} — ${complaint.title}`, 'info')
    }
    // Notify the submitting user
    insertNotification.run(user.id, 'Complaint Submitted', `Your complaint ${complaint.id} was submitted successfully.`, 'success')
  })

  tx()

  res.status(201).json(hydrateComplaint(getComplaintById.get(complaint.id)))
})

// ── PUT /api/complaints/:id/status ──────────────────────
// Update status / assignment (admin & agents)
router.put('/:id/status', authenticate, authorize('admin', 'agent'), (req, res) => {
  const { status, note, assignedTo } = req.body || {}
  const existing = getComplaintById.get(req.params.id)
  if (!existing) {
    return res.status(404).json({ message: 'Complaint not found' })
  }

  const validStatuses = ['Pending', 'In Progress', 'Resolved']
  if (status && !validStatuses.includes(status)) {
    return res.status(400).json({ message: `Status must be one of: ${validStatuses.join(', ')}` })
  }

  const newStatus = status || existing.status
  const wasResolved = existing.status !== 'Resolved' && newStatus === 'Resolved'

  const tx = db.transaction(() => {
    updateComplaint.run({
      id: existing.id,
      status: newStatus,
      assignedTo: assignedTo !== undefined ? assignedTo : existing.assignedTo,
      updatedAt: now(),
      resolvedAt: newStatus === 'Resolved' ? now() : null,
      priority: existing.priority,
      category: existing.category,
      department: existing.department,
    })

    if (status && status !== existing.status) {
      insertTimeline.run(existing.id, status, note || `Status changed to ${status}`, now())
      insertNotification.run(existing.userId, 'Status Updated', `Your complaint ${existing.id} is now ${status}.`, status === 'Resolved' ? 'success' : 'info')
    }
    if (assignedTo && assignedTo !== existing.assignedTo) {
      insertTimeline.run(existing.id, 'Assigned', `Assigned to ${assignedTo}`, now())
      insertNotification.run(existing.userId, 'Complaint Assigned', `Your complaint ${existing.id} was assigned to ${assignedTo}.`, 'info')
    }
    if (wasResolved) {
      bumpCategory.run({ name: existing.category, resolved: 1 })
      db.prepare('UPDATE users SET resolvedCount = resolvedCount + 1 WHERE id = ?').run(existing.userId)
    }
  })

  tx()
  res.json(hydrateComplaint(getComplaintById.get(existing.id)))
})

// ── POST /api/complaints/:id/comments ───────────────────
// Add a comment to a complaint
router.post('/:id/comments', authenticate, (req, res) => {
  const { text } = req.body || {}
  const complaint = getComplaintById.get(req.params.id)
  if (!complaint) {
    return res.status(404).json({ message: 'Complaint not found' })
  }
  if (!text || !text.trim()) {
    return res.status(400).json({ message: 'Comment text is required' })
  }

  const user = getUserById.get(req.user.id)
  const role = user.role === 'admin' || user.role === 'agent' ? 'Support Agent' : 'User'

  const tx = db.transaction(() => {
    const info = insertComment.run(complaint.id, user.id, user.name, role, text.trim(), now())
    // Notify the other party
    const otherUserId = user.id === complaint.userId
      ? (db.prepare('SELECT userId FROM comments WHERE complaintId = ? AND userId != ? LIMIT 1').get(complaint.id, user.id)?.userId ?? null)
      : complaint.userId
    if (otherUserId && Number(otherUserId) !== Number(user.id)) {
      insertNotification.run(otherUserId, 'New Comment', `${user.name} commented on complaint ${complaint.id}.`, 'info')
    }
    return info.lastInsertRowid
  })

  const commentId = tx()
  const comment = db.prepare('SELECT * FROM comments WHERE id = ?').get(commentId)
  res.status(201).json(comment)
})

// ── DELETE /api/complaints/:id ──────────────────────────
// Delete a complaint (admin only)
router.delete('/:id', authenticate, authorize('admin'), (req, res) => {
  const existing = getComplaintById.get(req.params.id)
  if (!existing) {
    return res.status(404).json({ message: 'Complaint not found' })
  }
  deleteComplaint.run(existing.id)
  res.json({ message: 'Complaint deleted successfully' })
})

export default router
