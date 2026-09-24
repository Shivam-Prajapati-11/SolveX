import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Edit2, Trash2, X } from 'lucide-react';
import Swal from 'sweetalert2';

const PHASE1_CATEGORIES = [
  ['Battery Issue', 'Battery life or condition problems'],
  ['Charging Issue', 'Charging or charger problems'],
  ['Power Issue', 'Powering on, off, or staying powered'],
  ['Performance Issue', 'Slow, lagging, or freezing performance'],
  ['Connectivity Issue', 'Network or device connection problems'],
  ['Software Issue', 'Software, firmware, or application problems'],
  ['Display Issue', 'Screen or display problems'],
  ['Audio Issue', 'Speaker, microphone, or sound problems'],
  ['Physical Damage', 'Physical damage to the product'],
  ['Defective Product', 'Unspecified product failure'],
  ['Build Quality Issue', 'Construction or durability problems'],
  ['Product Quality Issue', 'General product quality complaints'],
  ['Packaging Issue', 'Packaging or protection problems'],
  ['Delivery Issue', 'Shipping or delivery problems'],
  ['Wrong Product', 'Received a different product or variant'],
  ['Missing Item', 'Expected item or accessory is missing'],
  ['Compatibility Issue', 'Product does not work with another system'],
  ['Feature Issue', 'Specific advertised feature does not work'],
  ['Product Information Issue', 'Listing or specification information is incorrect'],
  ['Return/Refund Issue', 'Return or refund problems'],
  ['Warranty/Service Issue', 'Warranty, repair, or service problems'],
  ['Irrelevant or Unclear', 'Positive, unclear, or unclassifiable review'],
];

const categoryFixtures = PHASE1_CATEGORIES.map(([name, desc], index) => ({
  id: index + 1,
  name,
  icon: '•',
  color: '#2563eb',
  department: 'General',
  total: 0,
  resolved: 0,
  priority: name === 'Irrelevant or Unclear' ? 'Low' : 'Medium',
  desc,
}));

const presetColors = ['#ef4444', '#f97316', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6'];

const CategoryManagement = () => {
  const [categories, setCategories] = useState([
    ...categoryFixtures,
  ]);
  
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState(null);

  const handleDelete = (id) => {
    Swal.fire({
      title: 'Delete Category?',
      text: "Complaints in this category will need to be reassigned.",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Yes, delete it!'
    }).then((result) => {
      if (result.isConfirmed) {
        setCategories(categories.filter(c => c.id !== id));
        Swal.fire('Deleted!', 'Category has been deleted.', 'success');
      }
    });
  };

  const openModal = (cat = null) => {
    setEditingCat(cat);
    setModalOpen(true);
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Category Management</h1>
        <button 
          onClick={() => openModal()}
          className="btn bg-gradient-to-r from-blue-600 to-purple-600 text-white flex items-center gap-2 hover:from-blue-700 hover:to-purple-700 border-none"
        >
          <Plus size={18} /> Add Category
        </button>
      </div>

      {categories.length === 0 ? (
        <div className="text-center py-20 text-[var(--text-muted)]">No categories found. Add one to get started.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((cat, index) => (
            <motion.div 
              key={cat.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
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
                  <button onClick={() => handleDelete(cat.id)} className="p-1.5 bg-[var(--bg-secondary)] rounded-md text-[var(--text-secondary)] hover:text-red-400 transition-colors"><Trash2 size={14} /></button>
                </div>
              </div>

              <p className="text-sm text-[var(--text-secondary)] mb-4 line-clamp-2 min-h-[40px]">{cat.desc}</p>

              <div className="flex justify-between items-end border-t border-[var(--border-color)] pt-4">
                <div className="flex flex-col gap-1">
                   <span className="text-xs text-[var(--text-muted)]">Stats</span>
                   <div className="flex items-center gap-2 text-sm text-[var(--text-primary)]">
                      <span className="font-semibold">{cat.total}</span> Total
                      <span className="text-[var(--border-color)]">|</span>
                      <span className="font-semibold" style={{ color: 'var(--success)' }}>{cat.resolved}</span> Resolved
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
                  <input type="text" defaultValue={editingCat?.name} className="form-input w-full bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-primary)] rounded-md p-2" />
                </div>
                <div className="flex gap-4">
                  <div className="flex-1">
                    <label className="block text-sm text-[var(--text-secondary)] mb-1">Department</label>
                    <select defaultValue={editingCat?.department} className="form-input w-full bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-primary)] rounded-md p-2">
                      <option>IT</option>
                      <option>Facilities</option>
                      <option>HR</option>
                    </select>
                  </div>
                  <div className="flex-1">
                    <label className="block text-sm text-[var(--text-secondary)] mb-1">Priority</label>
                    <select defaultValue={editingCat?.priority} className="form-input w-full bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-primary)] rounded-md p-2">
                      <option>High</option>
                      <option>Medium</option>
                      <option>Low</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm text-[var(--text-secondary)] mb-1">Color & Icon</label>
                  <div className="flex items-center gap-4">
                     <input type="text" placeholder="Emoji (e.g. 💻)" defaultValue={editingCat?.icon} className="form-input w-24 bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-primary)] rounded-md p-2 text-center text-xl" />
                     <div className="flex gap-2">
                       {presetColors.map(color => (
                         <button key={color} className="w-8 h-8 rounded-full border-2 border-transparent hover:border-white transition-all" style={{ backgroundColor: color }} />
                       ))}
                     </div>
                  </div>
                </div>
                <div>
                  <label className="block text-sm text-[var(--text-secondary)] mb-1">Description</label>
                  <textarea defaultValue={editingCat?.desc} className="form-input w-full bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-primary)] rounded-md p-2 h-24"></textarea>
                </div>
                
                <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-[var(--border-color)]">
                  <button onClick={() => setModalOpen(false)} className="btn btn-secondary">Cancel</button>
                  <button onClick={() => setModalOpen(false)} className="btn btn-primary">Save Category</button>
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
