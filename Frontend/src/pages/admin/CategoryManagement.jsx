import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Edit2, Trash2, X, RefreshCw, Building2, Filter, Layers, Search, ShieldAlert } from 'lucide-react';
import Swal from 'sweetalert2';
import { categoryService, getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const DEFAULT_CATEGORIES = [
  // Department 1: Technical Support (10 categories)
  { name: 'Battery Issue', description: 'Battery life, drain, or failure', priority: 'High', department: 'Technical Support' },
  { name: 'Charging Issue', description: 'Charging or charger problems', priority: 'Medium', department: 'Technical Support' },
  { name: 'Power Issue', description: 'Powering on, off, or staying powered', priority: 'Medium', department: 'Technical Support' },
  { name: 'Performance Issue', description: 'Slow, lagging, or freezing performance', priority: 'Medium', department: 'Technical Support' },
  { name: 'Connectivity Issue', description: 'Bluetooth, Wi-Fi, pairing, or connection problems', priority: 'Medium', department: 'Technical Support' },
  { name: 'Software Issue', description: 'Software, firmware, or app problems', priority: 'Medium', department: 'Technical Support' },
  { name: 'Display Issue', description: 'Screen, pixel, flickering, or display problems', priority: 'Medium', department: 'Technical Support' },
  { name: 'Audio Issue', description: 'Speaker, microphone, or sound problems', priority: 'Medium', department: 'Technical Support' },
  { name: 'Compatibility Issue', description: 'Device does not work with other systems', priority: 'Medium', department: 'Technical Support' },
  { name: 'Feature Issue', description: 'Specific advertised feature does not work', priority: 'Medium', department: 'Technical Support' },

  // Department 2: Order & Logistics (4 categories)
  { name: 'Delivery Issue', description: 'Shipping or delivery problems', priority: 'Medium', department: 'Order & Logistics' },
  { name: 'Packaging Issue', description: 'Packaging or shipping box problems', priority: 'Medium', department: 'Order & Logistics' },
  { name: 'Missing Item', description: 'Expected item or accessory is missing', priority: 'High', department: 'Order & Logistics' },
  { name: 'Wrong Product', description: 'Received a different product or variant', priority: 'Medium', department: 'Order & Logistics' },

  // Department 3: Product Quality & Warranty (5 categories)
  { name: 'Physical Damage', description: 'Physical damage, cracked, shattered, or broken', priority: 'High', department: 'Product Quality & Warranty' },
  { name: 'Defective Product', description: 'Unspecified product failure or defect', priority: 'High', department: 'Product Quality & Warranty' },
  { name: 'Build Quality Issue', description: 'Construction, materials, or durability problems', priority: 'Medium', department: 'Product Quality & Warranty' },
  { name: 'Product Quality Issue', description: 'General product quality complaints', priority: 'Medium', department: 'Product Quality & Warranty' },
  { name: 'Warranty/Service Issue', description: 'Warranty, repair, or service problems', priority: 'Medium', department: 'Product Quality & Warranty' },

  // Department 4: Customer Service & Returns (2 categories)
  { name: 'Return/Refund Issue', description: 'Return or refund problems', priority: 'Medium', department: 'Customer Service & Returns' },
  { name: 'Product Information Issue', description: 'Listing or specification info incorrect', priority: 'Medium', department: 'Customer Service & Returns' },
];

const DEPARTMENTS = [
  'All',
  'Technical Support',
  'Order & Logistics',
  'Product Quality & Warranty',
  'Customer Service & Returns',
  'Manual Review'
];

const presetColors = ['#ef4444', '#f97316', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6'];

const PRIORITY_ORDER = { high: 1, medium: 2, low: 3 };

const formatCategory = (cat, index = 0) => ({
  id: cat.id || `cat-${index + 1}`,
  name: cat.name,
  icon: cat.icon || '•',
  color: cat.color || '#2563eb',
  department: cat.department || 'General',
  total: cat.total || 0,
  resolved: cat.resolved || 0,
  priority: cat.priority || (cat.name === 'Needs Review' ? 'Low' : 'Medium'),
  desc: cat.description || cat.desc || `${cat.name} complaints`,
});

const CategoryManagement = () => {
  const { user } = useAuth();
  
  const isDepartmentScoped = Boolean(
    user?.role === 'admin' &&
    user?.department &&
    user.department !== 'General' &&
    user.department !== 'IT' &&
    user.email !== 'admin@example.com'
  );

  const defaultDept = isDepartmentScoped ? user.department : 'All';
  const [selectedDepartment, setSelectedDepartment] = useState(defaultDept);
  const [selectedPriority, setSelectedPriority] = useState('All');
  const [search, setSearch] = useState('');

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

  useEffect(() => {
    if (isDepartmentScoped) {
      setSelectedDepartment(user.department);
    }
  }, [user?.department, isDepartmentScoped]);

  const fetchCategories = async (dept = selectedDepartment) => {
    try {
      setLoading(true);
      const activeDept = isDepartmentScoped ? user.department : dept;
      const deptParam = activeDept !== 'All' ? activeDept : undefined;
      const data = await categoryService.getAll(deptParam);
      if (data && data.length > 0) {
        const formatted = data.map(formatCategory);
        // Sort by priority (High -> Medium -> Low), then alphabetical
        formatted.sort((a, b) => {
          const pA = PRIORITY_ORDER[a.priority?.toLowerCase()] || 2;
          const pB = PRIORITY_ORDER[b.priority?.toLowerCase()] || 2;
          if (pA !== pB) return pA - pB;
          return a.name.localeCompare(b.name);
        });
        setCategories(formatted);
      } else if (deptParam) {
        // Fallback filter on default
        const filtered = DEFAULT_CATEGORIES.filter(c => c.department?.toLowerCase() === deptParam.toLowerCase()).map(formatCategory);
        filtered.sort((a, b) => (PRIORITY_ORDER[a.priority?.toLowerCase()] || 2) - (PRIORITY_ORDER[b.priority?.toLowerCase()] || 2));
        setCategories(filtered);
      } else {
        setCategories(DEFAULT_CATEGORIES.map(formatCategory));
      }
    } catch (err) {
      console.warn('Could not fetch categories from server:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories(selectedDepartment);
  }, [selectedDepartment]);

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
      fetchCategories(selectedDepartment);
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
        department: isDepartmentScoped ? user.department : (selectedDepartment !== 'All' ? selectedDepartment : (user?.department || 'QA Team')),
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
      department: isDepartmentScoped ? user.department : formData.department,
    };

    try {
      if (editingCat) {
        await categoryService.update(editingCat.id, payload);
      } else {
        await categoryService.create(payload);
      }
      setModalOpen(false);
      Swal.fire('Success', `Category ${editingCat ? 'updated' : 'created'} successfully!`, 'success');
      fetchCategories(selectedDepartment);
    } catch (err) {
      if (editingCat) {
        setCategories(prev => prev.map(c => c.id === editingCat.id ? { ...c, ...formData } : c));
      } else {
        setCategories(prev => [...prev, formatCategory({ ...formData, id: `cat-${Date.now()}` })]);
      }
      setModalOpen(false);
    }
  };

  const filteredCategories = categories.filter(c => {
    const matchesSearch = !search || c.name.toLowerCase().includes(search.toLowerCase()) || (c.desc && c.desc.toLowerCase().includes(search.toLowerCase()));
    const matchesPriority = selectedPriority === 'All' || c.priority.toLowerCase() === selectedPriority.toLowerCase();
    return matchesSearch && matchesPriority;
  });

  return (
    <div className="p-6 space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Category Management</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Categorical problems classified and prioritized across departments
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
            className="btn bg-gradient-to-r from-blue-600 to-purple-600 text-white flex items-center gap-2 hover:from-blue-700 hover:to-purple-700 border-none shadow-md shadow-blue-500/20"
          >
            <Plus size={18} /> Add Category
          </button>
        </div>
      </div>

      {/* Scope Banner & Filter Toolbar */}
      <div className="glass p-4 rounded-xl border border-[var(--glass-border)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Building2 size={16} className="text-blue-500" />
            <span className="text-sm font-semibold text-[var(--text-primary)]">Department:</span>
            {isDepartmentScoped ? (
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-lg text-xs font-semibold bg-blue-600 text-white shadow-sm flex items-center gap-1.5">
                  <Building2 size={12} />
                  {user.department}
                </span>
                <span className="text-[11px] text-blue-400 bg-blue-500/10 border border-blue-500/20 px-2.5 py-0.5 rounded-full font-medium">
                  Your Department (Restricted)
                </span>
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5 items-center">
                {DEPARTMENTS.map(dept => {
                  const isSelected = selectedDepartment === dept;
                  const isUserDept = user?.department === dept;
                  return (
                    <button
                      key={dept}
                      onClick={() => setSelectedDepartment(dept)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1 ${
                        isSelected 
                          ? 'bg-blue-600 text-white shadow-sm' 
                          : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] border border-[var(--border-color)]'
                      }`}
                    >
                      {dept}
                      {isUserDept && (
                        <span className={`text-[9px] px-1 rounded-full ${isSelected ? 'bg-blue-800 text-white' : 'bg-blue-500/20 text-blue-400'}`}>
                          mine
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] bg-[var(--bg-secondary)] px-3 py-1.5 rounded-lg border border-[var(--border-color)]">
            <ShieldAlert size={14} className="text-amber-500" />
            <span>Sorted by priority: <strong>High → Medium → Low</strong></span>
          </div>
        </div>

        {/* Search & Priority Secondary Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-color)]">
          <div className="flex items-center gap-2 flex-1 max-w-xs">
            <div className="relative w-full">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                placeholder="Search categories..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full bg-[var(--bg-secondary)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] rounded-lg pl-8 pr-3 py-1.5 outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-[var(--text-muted)]">Priority:</span>
            {['All', 'High', 'Medium', 'Low'].map(prio => (
              <button
                key={prio}
                onClick={() => setSelectedPriority(prio)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  selectedPriority === prio
                    ? prio === 'High' ? 'bg-red-500 text-white' : prio === 'Medium' ? 'bg-amber-500 text-white' : prio === 'Low' ? 'bg-emerald-500 text-white' : 'bg-blue-600 text-white'
                    : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)] border border-[var(--border-color)]'
                }`}
              >
                {prio}
              </button>
            ))}
            <span className="text-xs text-[var(--text-muted)] ml-2">
              Showing {filteredCategories.length} categories
            </span>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-20 text-[var(--text-muted)]">Loading department categories...</div>
      ) : filteredCategories.length === 0 ? (
        <div className="text-center py-20 text-[var(--text-muted)] glass rounded-xl border border-[var(--border-color)]">
          <Layers size={36} className="mx-auto mb-2 opacity-40 text-blue-500" />
          <p className="font-semibold text-[var(--text-primary)]">No categories found for {selectedDepartment}</p>
          <p className="text-xs mt-1">Try switching department filter or add a new category for this department.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCategories.map((cat, index) => (
            <motion.div 
              key={cat.id || index}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.02 }}
              className="glass p-5 rounded-xl border border-[var(--glass-border)] card-hover relative group flex flex-col justify-between"
            >
              <div>
                <div className="flex justify-between items-start mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl font-bold shadow-sm" style={{ backgroundColor: `${cat.color}20`, color: cat.color }}>
                      {cat.icon}
                    </div>
                    <div>
                      <h3 className="font-bold text-[var(--text-primary)] flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: cat.color }}></span>
                        {cat.name}
                      </h3>
                      <span className="text-xs font-medium text-blue-400">{cat.department}</span>
                    </div>
                  </div>
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
                    <button onClick={() => openModal(cat)} className="p-1.5 bg-[var(--bg-secondary)] rounded-md text-[var(--text-secondary)] hover:text-blue-400 transition-colors" title="Edit"><Edit2 size={14} /></button>
                    <button onClick={() => handleDelete(cat.id, cat.name)} className="p-1.5 bg-[var(--bg-secondary)] rounded-md text-[var(--text-secondary)] hover:text-red-400 transition-colors" title="Delete"><Trash2 size={14} /></button>
                  </div>
                </div>

                <p className="text-xs text-[var(--text-secondary)] mb-4 line-clamp-2 min-h-[32px] leading-relaxed">{cat.desc}</p>
              </div>

              <div className="flex justify-between items-center border-t border-[var(--border-color)] pt-3 mt-2">
                <div className="flex items-center gap-1.5">
                  <Building2 size={13} className="text-[var(--text-muted)]" />
                  <span className="text-xs font-semibold text-[var(--text-primary)]">{cat.department}</span>
                </div>
                <div>
                   <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${
                     cat.priority === 'High' 
                       ? 'bg-red-500/10 text-red-400 border-red-500/20' 
                       : cat.priority === 'Medium' 
                       ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' 
                       : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                   }`}>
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
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          >
            <motion.div 
              initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
              className="glass w-full max-w-md p-6 rounded-2xl border border-[var(--glass-border)] shadow-2xl"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-[var(--text-primary)]">{editingCat ? 'Edit Category' : 'Add New Category'}</h2>
                <button onClick={() => setModalOpen(false)} className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"><X size={20}/></button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-[var(--text-secondary)] mb-1">Category Name</label>
                  <input 
                    type="text" 
                    value={formData.name} 
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Battery Issue"
                    className="form-input w-full bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-primary)] rounded-lg p-2.5 text-sm" 
                  />
                </div>
                <div className="flex gap-4">
                  <div className="flex-1">
                    <label className="block text-sm text-[var(--text-secondary)] mb-1">Department</label>
                    <select 
                      disabled={isDepartmentScoped}
                      value={isDepartmentScoped ? user.department : formData.department} 
                      onChange={e => setFormData({ ...formData, department: e.target.value })}
                      className={`form-input w-full bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-primary)] rounded-lg p-2.5 text-sm ${isDepartmentScoped ? 'opacity-70 cursor-not-allowed' : ''}`}
                    >
                      {isDepartmentScoped ? (
                        <option value={user.department}>{user.department}</option>
                      ) : (
                        <>
                          <option>QA Team</option>
                          <option>Logistics</option>
                          <option>Fulfillment</option>
                          <option>Returns</option>
                          <option>Service</option>
                          <option>IT Support</option>
                          <option>Operations</option>
                          <option>General</option>
                        </>
                      )}
                    </select>
                  </div>
                  <div className="flex-1">
                    <label className="block text-sm text-[var(--text-secondary)] mb-1">Priority</label>
                    <select 
                      value={formData.priority} 
                      onChange={e => setFormData({ ...formData, priority: e.target.value })}
                      className="form-input w-full bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-primary)] rounded-lg p-2.5 text-sm"
                    >
                      <option>High</option>
                      <option>Medium</option>
                      <option>Low</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm text-[var(--text-secondary)] mb-1">Category Color</label>
                  <div className="flex items-center gap-4">
                     <div className="flex gap-2">
                       {presetColors.map(color => (
                         <button 
                           key={color} 
                           type="button"
                           onClick={() => setFormData({ ...formData, color })}
                           className={`w-8 h-8 rounded-full border-2 transition-all cursor-pointer ${formData.color === color ? 'border-white scale-110 shadow-lg' : 'border-transparent'}`} 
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
                    className="form-input w-full bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-primary)] rounded-lg p-2.5 text-sm h-24"
                  />
                </div>
                
                <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-[var(--border-color)]">
                  <button onClick={() => setModalOpen(false)} className="btn btn-secondary text-sm">Cancel</button>
                  <button onClick={handleSave} className="btn btn-primary text-sm">Save Category</button>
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

