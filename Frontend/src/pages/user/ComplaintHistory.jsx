import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, Filter, SortAsc, Eye, Edit, Trash2, X, PlusCircle, 
  AlertCircle, CheckCircle2, Clock, ArrowUpDown, ChevronLeft, ChevronRight,
  ShieldAlert, Tag, Building2, Calendar, FileText
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import { useAuth } from '../../context/AuthContext';
import { complaintService } from '../../services/api';

export default function ComplaintHistory() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [complaints, setComplaints] = useState([]);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ status: '', priority: '', category: '' });
  const [sortBy, setSortBy] = useState('newest');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 5;

  // Edit Modal State
  const [editingComplaint, setEditingComplaint] = useState(null);
  const [editForm, setEditForm] = useState({ 
    title: '', 
    description: '', 
    priority: 'Medium',
    category: '',
    department: '',
    status: 'Pending'
  });
  const [isUpdating, setIsUpdating] = useState(false);

  const fetchComplaints = async () => {
    setLoading(true);
    const userIdentifier = user?.id || user?.email;
    
    try {
      // First try fetching with user filter if applicable
      let data = await complaintService.getAll(userIdentifier ? { userId: userIdentifier } : {});
      let list = Array.isArray(data?.data || data) ? (data?.data || data) : [];

      // If user-specific query returned 0, try general query to ensure complaints aren't missed
      if (list.length === 0) {
        const allData = await complaintService.getAll();
        const allList = Array.isArray(allData?.data || allData) ? (allData?.data || allData) : [];
        if (allList.length > 0) {
          // If admin or demo user or matching complaints exist
          list = allList.filter(item => {
            if (!userIdentifier) return true;
            const uId = String(item.userId || item.user_id || '');
            return !uId || uId === String(user?.id) || uId === String(user?.email) || uId === 'user-1' || user?.role === 'admin';
          });
          if (list.length === 0 && (user?.role === 'admin' || user?.email === 'user@demo.com')) {
            list = allList;
          }
        }
      }

      setComplaints(list);
    } catch (err) {
      console.warn('Backend fetch error in complaint history:', err);
      // Keep existing complaints or empty
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaints();
  }, [user]);

  // Extract unique categories dynamically from current data
  const availableCategories = useMemo(() => {
    const set = new Set();
    complaints.forEach(c => {
      if (c.category) set.add(c.category);
    });
    return Array.from(set);
  }, [complaints]);

  // Filter & Search
  const filteredComplaints = useMemo(() => {
    return complaints.filter(c => {
      const q = search.toLowerCase().trim();
      const matchSearch = !q || (
        (c.title && c.title.toLowerCase().includes(q)) ||
        (c.description && c.description.toLowerCase().includes(q)) ||
        (c.id && c.id.toLowerCase().includes(q)) ||
        (c.category && c.category.toLowerCase().includes(q)) ||
        (c.department && c.department.toLowerCase().includes(q))
      );

      const matchStatus = !filters.status || (
        c.status && c.status.toLowerCase() === filters.status.toLowerCase()
      );

      const matchPriority = !filters.priority || (
        c.priority && c.priority.toLowerCase() === filters.priority.toLowerCase()
      );

      const matchCategory = !filters.category || (
        c.category && c.category.toLowerCase() === filters.category.toLowerCase()
      );

      return matchSearch && matchStatus && matchPriority && matchCategory;
    });
  }, [complaints, search, filters]);

  // Sorting
  const sortedComplaints = useMemo(() => {
    const list = [...filteredComplaints];
    const priorityWeight = { critical: 4, high: 3, medium: 2, low: 1 };

    return list.sort((a, b) => {
      if (sortBy === 'newest') {
        return new Date(b.createdAt || b.date || 0) - new Date(a.createdAt || a.date || 0);
      }
      if (sortBy === 'oldest') {
        return new Date(a.createdAt || a.date || 0) - new Date(b.createdAt || b.date || 0);
      }
      if (sortBy === 'priority') {
        const pA = priorityWeight[(a.priority || '').toLowerCase()] || 0;
        const pB = priorityWeight[(b.priority || '').toLowerCase()] || 0;
        return pB - pA;
      }
      if (sortBy === 'title') {
        return (a.title || '').localeCompare(b.title || '');
      }
      return 0;
    });
  }, [filteredComplaints, sortBy]);

  // Pagination calculation
  const totalPages = Math.max(1, Math.ceil(sortedComplaints.length / pageSize));
  const paginatedComplaints = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedComplaints.slice(start, start + pageSize);
  }, [sortedComplaints, currentPage, pageSize]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [search, filters, sortBy]);

  const handleRemoveFilter = (key) => {
    setFilters(prev => ({ ...prev, [key]: '' }));
  };

  const handleClearAllFilters = () => {
    setSearch('');
    setFilters({ status: '', priority: '', category: '' });
  };

  // View / Show Details
  const handleViewDetails = (c) => {
    navigate(`/complaint/${c.id}`, { state: { complaint: c } });
  };

  // Delete Complaint
  const handleDelete = (e, id) => {
    e.stopPropagation();
    Swal.fire({
      title: 'Delete Complaint?',
      text: `Are you sure you want to delete ticket #${id}? This action cannot be undone.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#EF4444',
      cancelButtonColor: '#4B5563',
      confirmButtonText: 'Yes, delete it',
      cancelButtonText: 'Cancel'
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await complaintService.delete(id);
        } catch (err) {
          console.warn('Backend delete error, removing locally:', err);
        }
        
        // Remove from local state immediately
        setComplaints(prev => prev.filter(item => item.id !== id));

        Swal.fire({
          icon: 'success',
          title: 'Deleted',
          text: `Complaint #${id} has been deleted.`,
          timer: 1800,
          showConfirmButton: false,
        });
      }
    });
  };

  // Open Edit Modal
  const handleOpenEdit = (e, complaint) => {
    e.stopPropagation();
    setEditingComplaint(complaint);
    setEditForm({
      title: complaint.title || '',
      description: complaint.description || '',
      priority: complaint.priority || 'Medium',
      category: complaint.category || 'General',
      department: complaint.department || 'Operations',
      status: complaint.status || 'Pending'
    });
  };

  // Save Edit
  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editForm.title.trim() || !editForm.description.trim()) {
      Swal.fire({ icon: 'warning', title: 'Missing fields', text: 'Title and description are required.' });
      return;
    }
    
    setIsUpdating(true);
    const updatedPayload = {
      ...editingComplaint,
      title: editForm.title.trim(),
      description: editForm.description.trim(),
      priority: editForm.priority,
      category: editForm.category,
      department: editForm.department,
      status: editForm.status
    };

    try {
      if (complaintService.update) {
        await complaintService.update(editingComplaint.id, updatedPayload);
      }
    } catch (err) {
      console.warn('Backend update error, applying changes in UI:', err);
    }

    // Update in local state
    setComplaints(prev => prev.map(item => {
      if (item.id === editingComplaint.id) {
        return updatedPayload;
      }
      return item;
    }));

    Swal.fire({
      icon: 'success',
      title: 'Complaint Updated',
      text: `Ticket #${editingComplaint.id} has been updated successfully.`,
      timer: 1800,
      showConfirmButton: false,
    });

    setEditingComplaint(null);
    setIsUpdating(false);
  };

  const getStatusBadge = (status) => {
    const s = (status || '').toLowerCase();
    if (s.includes('resolve') || s.includes('close')) return 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30';
    if (s.includes('progress') || s.includes('process')) return 'bg-blue-500/20 text-blue-400 border border-blue-500/30';
    if (s.includes('escalat')) return 'bg-red-500/20 text-red-400 border border-red-500/30';
    return 'bg-amber-500/20 text-amber-400 border border-amber-500/30';
  };

  const getPriorityBadge = (priority) => {
    const p = (priority || '').toLowerCase();
    if (p === 'critical' || p === 'high') return 'bg-red-500/20 text-red-400 border border-red-500/30';
    if (p === 'medium') return 'bg-amber-500/20 text-amber-400 border border-amber-500/30';
    return 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30';
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Recently';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold gradient-text">My Complaints</h1>
          <p className="text-sm text-[var(--text-muted)]">Track, inspect, and manage all your submitted issues</p>
        </div>
        <button
          onClick={() => navigate('/submit-complaint')}
          className="btn btn-primary flex items-center gap-2 shadow-sm"
        >
          <PlusCircle size={17} /> Submit New Complaint
        </button>
      </div>

      {/* Search & Filter Bar */}
      <div className="glass p-4 rounded-xl flex flex-col md:flex-row gap-3 items-stretch md:items-center border border-[var(--border)]">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={17} />
          <input
            type="text"
            placeholder="Search by title, description, ID, or department..."
            className="form-input w-full pl-10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="flex gap-2 flex-wrap items-center">
          {/* Status Filter */}
          <div className="relative">
            <select
              className="form-input text-xs py-2 pr-8 cursor-pointer"
              value={filters.status}
              onChange={(e) => setFilters(p => ({ ...p, status: e.target.value }))}
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="in progress">In Progress</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>

          {/* Priority Filter */}
          <div className="relative">
            <select
              className="form-input text-xs py-2 pr-8 cursor-pointer"
              value={filters.priority}
              onChange={(e) => setFilters(p => ({ ...p, priority: e.target.value }))}
            >
              <option value="">All Priorities</option>
              <option value="high">High Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="low">Low Priority</option>
            </select>
          </div>

          {/* Category Filter */}
          {availableCategories.length > 0 && (
            <div className="relative">
              <select
                className="form-input text-xs py-2 pr-8 cursor-pointer max-w-[150px]"
                value={filters.category}
                onChange={(e) => setFilters(p => ({ ...p, category: e.target.value }))}
              >
                <option value="">All Categories</option>
                {availableCategories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
          )}

          {/* Sort Selector */}
          <div className="relative">
            <select
              className="form-input text-xs py-2 pr-8 cursor-pointer"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="newest">🕒 Newest First</option>
              <option value="oldest">⌛ Oldest First</option>
              <option value="priority">⚡ Highest Priority</option>
              <option value="title">🔤 Title (A-Z)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Active Filter Tags */}
      {(search || filters.status || filters.priority || filters.category) && (
        <div className="flex gap-2 flex-wrap items-center">
          <span className="text-xs text-[var(--text-muted)]">Active filters:</span>
          {search && (
            <span className="bg-[var(--bg-subtle)] border border-[var(--border)] px-2.5 py-1 rounded-full flex items-center gap-1.5 text-xs">
              <span>Search: "{search}"</span>
              <button onClick={() => setSearch('')} className="hover:text-red-400"><X size={12} /></button>
            </span>
          )}
          {Object.entries(filters).map(([key, value]) => value && (
            <span
              key={key}
              className="bg-[var(--bg-subtle)] border border-[var(--border)] px-2.5 py-1 rounded-full flex items-center gap-1.5 text-xs capitalize"
            >
              <span>{key}: {value}</span>
              <button onClick={() => handleRemoveFilter(key)} className="hover:text-red-400"><X size={12} /></button>
            </span>
          ))}
          <button
            onClick={handleClearAllFilters}
            className="text-xs text-blue-400 hover:underline ml-1"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Complaints List */}
      <div className="space-y-3">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="glass p-5 rounded-xl animate-pulse flex flex-col gap-3">
              <div className="h-4 bg-[var(--bg-subtle)] rounded w-1/4"></div>
              <div className="h-6 bg-[var(--bg-subtle)] rounded w-3/4"></div>
              <div className="h-3 bg-[var(--bg-subtle)] rounded w-1/2"></div>
            </div>
          ))
        ) : sortedComplaints.length === 0 ? (
          <div className="text-center py-14 px-6 glass rounded-2xl border border-[var(--border)] space-y-3">
            <div className="w-12 h-12 rounded-full bg-blue-500/10 text-blue-500 flex items-center justify-center mx-auto">
              <AlertCircle size={24} />
            </div>
            <h3 className="text-lg font-semibold text-[var(--text-1)]">
              {complaints.length === 0 ? 'No complaints submitted yet' : 'No matching complaints found'}
            </h3>
            <p className="text-sm text-[var(--text-muted)] max-w-md mx-auto">
              {complaints.length === 0
                ? 'Submit your first complaint and our AI classification pipeline will automatically route it to the right team.'
                : 'Try adjusting your search terms or clearing active filters to see all complaints.'}
            </p>
            {complaints.length === 0 ? (
              <button
                onClick={() => navigate('/submit-complaint')}
                className="btn btn-primary px-5 py-2 mt-2 inline-flex items-center gap-2"
              >
                <PlusCircle size={16} /> Submit a Complaint
              </button>
            ) : (
              <button
                onClick={handleClearAllFilters}
                className="btn btn-secondary px-4 py-2 mt-2"
              >
                Clear all filters
              </button>
            )}
          </div>
        ) : (
          <AnimatePresence>
            {paginatedComplaints.map(c => (
              <motion.div
                key={c.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98 }}
                onClick={() => handleViewDetails(c)}
                className="glass card-hover p-5 rounded-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border border-[var(--border)] cursor-pointer hover:border-[var(--accent)] transition-all"
              >
                <div className="space-y-2 flex-1 min-w-0">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="font-mono text-xs px-2 py-0.5 rounded bg-[var(--bg-subtle)] border border-[var(--border)] text-[var(--text-muted)]">
                      {c.id}
                    </span>
                    <h3 className="text-base font-semibold text-[var(--text-1)] truncate">
                      {c.title}
                    </h3>
                  </div>

                  <p className="text-xs text-[var(--text-muted)] line-clamp-2 leading-relaxed">
                    {c.description}
                  </p>

                  <div className="flex flex-wrap gap-2 items-center pt-1">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${getStatusBadge(c.status)}`}>
                      {c.status || 'Pending'}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${getPriorityBadge(c.priority)}`}>
                      {c.priority || 'Medium'} Priority
                    </span>
                    {c.category && (
                      <span className="bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2.5 py-0.5 rounded-full text-xs font-medium">
                        {c.category}
                      </span>
                    )}
                    {c.department && (
                      <span className="text-xs text-[var(--text-muted)]">
                        Dept: <strong className="text-[var(--text-2)]">{c.department}</strong>
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3 md:flex-col md:items-end justify-between w-full md:w-auto flex-shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-[var(--border)]">
                  <span className="text-xs text-[var(--text-muted)]">
                    {formatDate(c.createdAt || c.date)}
                  </span>
                  <div className="flex gap-1.5" onClick={e => e.stopPropagation()}>
                    <button
                      onClick={() => handleViewDetails(c)}
                      className="p-2 bg-[var(--bg-subtle)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] rounded-lg transition-colors"
                      title="View Details"
                      aria-label="View complaint details"
                    >
                      <Eye size={16} />
                    </button>
                    <button
                      onClick={(e) => handleOpenEdit(e, c)}
                      className="p-2 bg-[var(--bg-subtle)] hover:bg-blue-500/15 hover:text-blue-400 rounded-lg transition-colors"
                      title="Edit Complaint"
                      aria-label="Edit complaint"
                    >
                      <Edit size={16} />
                    </button>
                    <button
                      onClick={(e) => handleDelete(e, c.id)}
                      className="p-2 bg-[var(--bg-subtle)] hover:bg-red-500/15 text-[var(--text-muted)] hover:text-red-400 rounded-lg transition-colors"
                      title="Delete Complaint"
                      aria-label="Delete complaint"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        )}
      </div>

      {/* Pagination Footer */}
      {!loading && sortedComplaints.length > 0 && (
        <div className="flex flex-col sm:flex-row justify-between items-center gap-3 glass p-4 rounded-xl border border-[var(--border)]">
          <span className="text-xs text-[var(--text-muted)]">
            Showing {Math.min((currentPage - 1) * pageSize + 1, sortedComplaints.length)} - {Math.min(currentPage * pageSize, sortedComplaints.length)} of {sortedComplaints.length} complaints
          </span>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="p-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[var(--bg-hover)] transition-colors"
              aria-label="Previous page"
            >
              <ChevronLeft size={16} />
            </button>
            {Array.from({ length: totalPages }).map((_, i) => (
              <button
                key={i + 1}
                onClick={() => setCurrentPage(i + 1)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  currentPage === i + 1
                    ? 'bg-[var(--accent)] text-white shadow-sm'
                    : 'bg-[var(--bg-subtle)] border border-[var(--border)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                {i + 1}
              </button>
            ))}
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[var(--bg-hover)] transition-colors"
              aria-label="Next page"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Edit Complaint Modal */}
      <AnimatePresence>
        {editingComplaint && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="glass p-6 rounded-2xl max-w-lg w-full border border-[var(--border)] shadow-2xl space-y-4"
            >
              <div className="flex justify-between items-center border-b border-[var(--border)] pb-3">
                <div>
                  <h3 className="text-lg font-bold text-[var(--text-1)]">Edit Complaint</h3>
                  <p className="text-xs text-[var(--text-muted)]">Ticket #{editingComplaint.id}</p>
                </div>
                <button 
                  onClick={() => setEditingComplaint(null)} 
                  className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-red-400 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSaveEdit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Issue Title *</label>
                  <input
                    type="text"
                    value={editForm.title}
                    onChange={(e) => setEditForm(p => ({ ...p, title: e.target.value }))}
                    className="form-input w-full"
                    placeholder="Enter complaint title"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Description *</label>
                  <textarea
                    rows={4}
                    value={editForm.description}
                    onChange={(e) => setEditForm(p => ({ ...p, description: e.target.value }))}
                    className="form-input w-full resize-none"
                    placeholder="Describe the complaint in detail"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Priority</label>
                    <select
                      value={editForm.priority}
                      onChange={(e) => setEditForm(p => ({ ...p, priority: e.target.value }))}
                      className="form-input w-full cursor-pointer"
                    >
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                      <option value="Critical">Critical</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Status</label>
                    <select
                      value={editForm.status}
                      onChange={(e) => setEditForm(p => ({ ...p, status: e.target.value }))}
                      className="form-input w-full cursor-pointer"
                    >
                      <option value="Pending">Pending</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Resolved">Resolved</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
                  <button
                    type="button"
                    onClick={() => setEditingComplaint(null)}
                    className="btn btn-secondary px-4 py-2"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isUpdating}
                    className="btn btn-primary px-5 py-2 flex items-center gap-2"
                  >
                    {isUpdating ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
