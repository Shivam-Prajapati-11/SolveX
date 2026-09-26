import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Edit2, Trash2, X, RefreshCw } from 'lucide-react';
import Swal from 'sweetalert2';
import { categoryService, getErrorMessage } from '../../services/api';

const DEFAULT_CATEGORIES = [
  { name: 'Battery Issue', description: 'Battery life or condition problems', priority: 'High', department: 'QA Team' },
  { name: 'Charging Issue', description: 'Charging or charger problems', priority: 'Medium', department: 'QA Team' },
  { name: 'Power Issue', description: 'Powering on, off, or staying powered', priority: 'Medium', department: 'QA Team' },
  { name: 'Performance Issue', description: 'Slow, lagging, or freezing performance', priority: 'Medium', department: 'QA Team' },
  { name: 'Connectivity Issue', description: 'Network or device connection problems', priority: 'Medium', department: 'QA Team' },
  { name: 'Software Issue', description: 'Software, firmware, or application problems', priority: 'Medium', department: 'QA Team' },
  { name: 'Display Issue', description: 'Screen or display problems', priority: 'Medium', department: 'QA Team' },
  { name: 'Audio Issue', description: 'Speaker, microphone, or sound problems', priority: 'Medium', department: 'QA Team' },
  { name: 'Physical Damage', description: 'Physical damage to the product', priority: 'High', department: 'QA Team' },
  { name: 'Defective Product', description: 'Unspecified product failure', priority: 'High', department: 'QA Team' },
  { name: 'Build Quality Issue', description: 'Construction or durability problems', priority: 'Medium', department: 'QA Team' },
  { name: 'Product Quality Issue', description: 'General product quality complaints', priority: 'Medium', department: 'QA Team' },
  { name: 'Packaging Issue', description: 'Packaging or protection problems', priority: 'Medium', department: 'Logistics' },
  { name: 'Delivery Issue', description: 'Shipping or delivery problems', priority: 'Medium', department: 'Logistics' },
  { name: 'Wrong Product', description: 'Received a different product or variant', priority: 'Medium', department: 'Fulfillment' },
  { name: 'Missing Item', description: 'Expected item or accessory is missing', priority: 'High', department: 'Logistics' },
  { name: 'Compatibility Issue', description: 'Product does not work with another system', priority: 'Medium', department: 'QA Team' },
  { name: 'Feature Issue', description: 'Specific advertised feature does not work', priority: 'Medium', department: 'QA Team' },
  { name: 'Product Information Issue', description: 'Listing or specification information is incorrect', priority: 'Medium', department: 'General' },
  { name: 'Return/Refund Issue', description: 'Return or refund problems', priority: 'Medium', department: 'Returns' },
  { name: 'Warranty/Service Issue', description: 'Warranty, repair, or service problems', priority: 'Medium', department: 'Service' },
  { name: 'Irrelevant or Unclear', description: 'Positive, unclear, or unclassifiable review', priority: 'Low', department: 'General' },
];

const presetColors = ['#ef4444', '#f97316', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6'];

const formatCategory = (cat, index = 0) => ({
  id: cat.id || `cat-${index + 1}`,
  name: cat.name,
  icon: cat.icon || '•',
  color: cat.color || '#2563eb',
  department: cat.department || 'General',
  total: cat.total || 0,
  resolved: cat.resolved || 0,
  priority: cat.priority || (cat.name === 'Irrelevant or Unclear' ? 'Low' : 'Medium'),
  desc: cat.description || cat.desc || `${cat.name} complaints`,
});

const CategoryManagement = () => {
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES.map(formatCategory));
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    department: 'General',
    priority: 'Medium',
    icon: '•',
    color: '#3b82f6',
    desc: '',
  });

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const data = await categoryService.getAll();
      if (data && data.length > 0) {
        setCategories(data.map(formatCategory));
      }
    } catch (err) {
      console.warn('Could not fetch categories from server:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleSync = async () => {
    try {
      setSyncing(true);
      const res = await categoryService.sync();
      Swal.fire({
        title: 'Synchronized!',
        text: `Successfully synced ${res.count || categories.length} ML categories to database.`,
        icon: 'success',
        timer: 2000,
        showConfirmButton: false,
      });
      fetchCategories();
    } catch (err) {
      Swal.fire('Sync Failed', getErrorMessage(err), 'error');
    } finally {
      setSyncing(false);
    }
  };

  const handleDelete = (id, name) => {
    Swal.fire({
      title: `Delete "${name}"?`,
      text: "Complaints in this category will need to be reassigned.",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Yes, delete it!'
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await categoryService.delete(id);
        } catch (e) {
          console.warn('Backend delete category error:', e);
        }
        setCategories(prev => prev.filter(c => c.id !== id));
        Swal.fire('Deleted!', 'Category has been deleted.', 'success');
      }
    });
  };

  const openModal = (cat = null) => {
    setEditingCat(cat);
    if (cat) {
      setFormData({
        name: cat.name,
        department: cat.department,
        priority: cat.priority,
        icon: cat.icon || '•',
        color: cat.color || '#3b82f6',
        desc: cat.desc || '',
      });
    } else {
      setFormData({
        name: '',
        department: 'General',
        priority: 'Medium',
        icon: '•',
        color: '#3b82f6',
        desc: '',
      });
    }
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!formData.name.trim()) {
      Swal.fire('Validation Error', 'Category name cannot be empty', 'error');
      return;
    }

    const payload = {
      name: formData.name.trim(),
      description: formData.desc.trim(),
      priority: formData.priority,
      department: formData.department,
    };

    try {
      if (editingCat) {
        await categoryService.update(editingCat.id, payload);
      } else {
        await categoryService.create(payload);
      }
      setModalOpen(false);
      Swal.fire('Success', `Category ${editingCat ? 'updated' : 'created'} successfully!`, 'success');
      fetchCategories();
    } catch (err) {
      // Optimistic local update
      if (editingCat) {
        setCategories(prev => prev.map(c => c.id === editingCat.id ? { ...c, ...formData } : c));
      } else {
        setCategories(prev => [...prev, formatCategory({ ...formData, id: `cat-${Date.now()}` })]);
      }
      setModalOpen(false);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Category Management</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {categories.length} ML categories synchronized across Model & Database
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={handleSync}
            disabled={syncing}
            className="btn bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)] flex items-center gap-2 hover:bg-[var(--bg-hover)]"
          >
            <RefreshCw size={16} className={syncing ? "animate-spin" : ""} />
            {syncing ? 'Syncing...' : 'Sync ML Categories'}
          </button>
          <button 
            onClick={() => openModal()}
            className="btn bg-gradient-to-r from-blue-600 to-purple-600 text-white flex items-center gap-2 hover:from-blue-700 hover:to-purple-700 border-none"
          >
            <Plus size={18} /> Add Category
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-20 text-[var(--text-muted)]">Loading categories...</div>
      ) : categories.length === 0 ? (
        <div className="text-center py-20 text-[var(--text-muted)]">No categories found. Add one to get started.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((cat, index) => (
            <motion.div 
              key={cat.id || index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.03 }}
              className="glass p-5 rounded-xl border border-[var(--glass-border)] card-hover relative group"
            >
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center text-xl" style={{ backgroundColor: `${cat.color}20` }}>
                    {cat.icon}
                  </div>
                  <div>
                    <h3 className="font-bold text-[var(--text-primary)] flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: cat.color }}></span>
                      {cat.name}
                    </h3>
                    <span className="text-xs text-[var(--text-muted)]">{cat.department}</span>
                  </div>
                </div>
                <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
                  <button onClick={() => openModal(cat)} className="p-1.5 bg-[var(--bg-secondary)] rounded-md text-[var(--text-secondary)] hover:text-blue-400 transition-colors"><Edit2 size={14} /></button>
                  <button onClick={() => handleDelete(cat.id, cat.name)} className="p-1.5 bg-[var(--bg-secondary)] rounded-md text-[var(--text-secondary)] hover:text-red-400 transition-colors"><Trash2 size={14} /></button>
                </div>
              </div>

              <p className="text-sm text-[var(--text-secondary)] mb-4 line-clamp-2 min-h-[40px]">{cat.desc}</p>

              <div className="flex justify-between items-end border-t border-[var(--border-color)] pt-4">
                <div className="flex flex-col gap-1">
                   <span className="text-xs text-[var(--text-muted)]">Department</span>
                   <div className="flex items-center gap-2 text-sm text-[var(--text-primary)]">
                      <span className="font-medium text-[var(--text-primary)]">{cat.department}</span>
                   </div>
                </div>
                <div>
                   <span className={`px-2 py-1 rounded text-xs ${cat.priority === 'High' ? 'badge-high' : cat.priority === 'Medium' ? 'badge-medium' : 'badge-low'}`}>
                      {cat.priority} Priority
                   </span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Modal */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          >
            <motion.div 
              initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
              className="glass w-full max-w-md p-6 rounded-xl border border-[var(--glass-border)]"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-[var(--text-primary)]">{editingCat ? 'Edit Category' : 'Add New Category'}</h2>
                <button onClick={() => setModalOpen(false)} className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"><X size={20}/></button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-[var(--text-secondary)] mb-1">Name</label>
                  <input 
                    type="text" 
                    value={formData.name} 
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Battery Issue"
                    className="form-input w-full bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-primary)] rounded-md p-2" 
                  />
                </div>
                <div className="flex gap-4">
                  <div className="flex-1">
                    <label className="block text-sm text-[var(--text-secondary)] mb-1">Department</label>
                    <select 
                      value={formData.department} 
                      onChange={e => setFormData({ ...formData, department: e.target.value })}
                      className="form-input w-full bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-primary)] rounded-md p-2"
                    >
                      <option>QA Team</option>
                      <option>Logistics</option>
                      <option>Fulfillment</option>
                      <option>Returns</option>
                      <option>Service</option>
                      <option>General</option>
                      <option>IT</option>
                      <option>HR</option>
                    </select>
                  </div>
                  <div className="flex-1">
                    <label className="block text-sm text-[var(--text-secondary)] mb-1">Priority</label>
                    <select 
                      value={formData.priority} 
                      onChange={e => setFormData({ ...formData, priority: e.target.value })}
                      className="form-input w-full bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-primary)] rounded-md p-2"
                    >
                      <option>High</option>
                      <option>Medium</option>
                      <option>Low</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm text-[var(--text-secondary)] mb-1">Color</label>
                  <div className="flex items-center gap-4">
                     <div className="flex gap-2">
                       {presetColors.map(color => (
                         <button 
                           key={color} 
                           type="button"
                           onClick={() => setFormData({ ...formData, color })}
                           className={`w-8 h-8 rounded-full border-2 transition-all ${formData.color === color ? 'border-white scale-110' : 'border-transparent'}`} 
                           style={{ backgroundColor: color }} 
                         />
                       ))}
                     </div>
                  </div>
                </div>
                <div>
                  <label className="block text-sm text-[var(--text-secondary)] mb-1">Description</label>
                  <textarea 
                    value={formData.desc} 
                    onChange={e => setFormData({ ...formData, desc: e.target.value })}
                    placeholder="Describe the complaint category..."
                    className="form-input w-full bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-primary)] rounded-md p-2 h-24"
                  />
                </div>
                
                <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-[var(--border-color)]">
                  <button onClick={() => setModalOpen(false)} className="btn btn-secondary">Cancel</button>
                  <button onClick={handleSave} className="btn btn-primary">Save Category</button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CategoryManagement;
