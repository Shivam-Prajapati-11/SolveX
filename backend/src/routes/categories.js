import { Router } from 'express'
import db from '../db/index.js'
import { authenticate, authorize } from '../middleware/auth.js'

const router = Router()

const getAllCategories = db.prepare('SELECT * FROM categories ORDER BY id ASC')
const getCategoryById = db.prepare('SELECT * FROM categories WHERE id = ?')
const insertCategory = db.prepare(`
  INSERT INTO categories (name, department, color, icon, description, priority)
  VALUES (@name, @department, @color, @icon, @description, @priority)
`)
const updateCategory = db.prepare(`
  UPDATE categories SET name = @name, department = @department, color = @color,
    icon = @icon, description = @description, priority = @priority
  WHERE id = @id
`)
const deleteCategory = db.prepare('DELETE FROM categories WHERE id = ?')

// ── GET /api/categories ─────────────────────────────────
// List all categories (any authenticated user)
router.get('/', authenticate, (req, res) => {
  res.json(getAllCategories.all())
})

// ── POST /api/categories ────────────────────────────────
// Create a category (admin)
router.post('/', authenticate, authorize('admin'), (req, res) => {
  const { name, department, color, icon, description, priority } = req.body || {}
  if (!name || !name.trim()) {
    return res.status(400).json({ message: 'Category name is required' })
  }
  if (!department || !department.trim()) {
    return res.status(400).json({ message: 'Department is required' })
  }

  const exists = db.prepare('SELECT id FROM categories WHERE name = ?').get(name.trim())
  if (exists) {
    return res.status(409).json({ message: 'A category with this name already exists' })
  }

  const info = insertCategory.run({
    name: name.trim(),
    department: department.trim(),
    color: color || '#2563EB',
    icon: icon || '📁',
    description: description || '',
    priority: priority || 'Medium',
  })

  res.status(201).json(getCategoryById.get(info.lastInsertRowid))
})

// ── PUT /api/categories/:id ─────────────────────────────
// Update a category (admin)
router.put('/:id', authenticate, authorize('admin'), (req, res) => {
  const existing = getCategoryById.get(Number(req.params.id))
  if (!existing) {
    return res.status(404).json({ message: 'Category not found' })
  }

  const { name, department, color, icon, description, priority } = req.body || {}
  updateCategory.run({
    id: existing.id,
    name: name?.trim() || existing.name,
    department: department?.trim() || existing.department,
    color: color || existing.color,
    icon: icon || existing.icon,
    description: description ?? existing.description,
    priority: priority || existing.priority,
  })

  res.json(getCategoryById.get(existing.id))
})

// ── DELETE /api/categories/:id ──────────────────────────
// Delete a category (admin)
router.delete('/:id', authenticate, authorize('admin'), (req, res) => {
  const existing = getCategoryById.get(Number(req.params.id))
  if (!existing) {
    return res.status(404).json({ message: 'Category not found' })
  }
  const inUse = db.prepare('SELECT COUNT(*) AS count FROM complaints WHERE category = ?').get(existing.name).count
  if (inUse > 0) {
    return res.status(400).json({ message: `Cannot delete: ${inUse} complaint(s) still use this category` })
  }
  deleteCategory.run(existing.id)
  res.json({ message: 'Category deleted successfully' })
})

export default router
