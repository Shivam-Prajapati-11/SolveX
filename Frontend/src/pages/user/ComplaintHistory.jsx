import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Filter, SortAsc, Eye, Edit, Trash2, X } from 'lucide-react';
// import { complaintService } from '../../services/api'; // mocked for now

export default function ComplaintHistory() {
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [complaints, setComplaints] = useState([]);
  const [filters, setFilters] = useState({ status: '', priority: '', category: '' });

  useEffect(() => {
    // Mock fetch
    setTimeout(() => {
      setComplaints([
        { id: 'CMP-101', title: 'Network Down', status: 'pending', priority: 'high', category: 'IT', department: 'Operations', date: '2026-08-01' },
        { id: 'CMP-102', title: 'AC not working', status: 'resolved', priority: 'low', category: 'Facilities', department: 'HR', date: '2026-08-02' },
        { id: 'CMP-103', title: 'Software License Expired', status: 'progress', priority: 'medium', category: 'Software', department: 'Sales', date: '2026-08-04' },
      ]);
      setLoading(false);
    }, 1500);
  }, []);

  const handleRemoveFilter = (key) => {
    setFilters(prev => ({ ...prev, [key]: '' }));
  };

  const getStatusBadge = (status) => {
    if (status === 'resolved') return 'badge-resolved';
    if (status === 'pending') return 'badge-pending';
    return 'badge-progress';
  };

  const getPriorityBadge = (priority) => {
    if (priority === 'high') return 'badge-high';
    if (priority === 'medium') return 'badge-medium';
    return 'badge-low';
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold gradient-text">Complaint History</h1>
          <p className="text-sm text-[var(--text-muted)]">Dashboard / Complaints</p>
        </div>
      </div>

      <div className="glass p-4 rounded-xl flex flex-col md:flex-row gap-4 items-center">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-3 text-[var(--text-muted)]" size={20} />
          <input
            type="text"
            placeholder="Search complaints..."
            className="form-input w-full pl-10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-2 w-full md:w-auto overflow-x-auto">
          <div className="relative">
            <Filter className="absolute left-3 top-3 text-[var(--text-muted)]" size={16} />
            <select className="form-input pl-9" value={filters.status} onChange={(e) => setFilters({...filters, status: e.target.value})}>
              <option value="">Status</option>
              <option value="pending">Pending</option>
              <option value="progress">In Progress</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>
          <select className="form-input" value={filters.priority} onChange={(e) => setFilters({...filters, priority: e.target.value})}>
            <option value="">Priority</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <select className="form-input" value={filters.category} onChange={(e) => setFilters({...filters, category: e.target.value})}>
            <option value="">Category</option>
            <option value="IT">IT</option>
            <option value="Facilities">Facilities</option>
            <option value="Software">Software</option>
          </select>
          <button className="btn glass flex items-center gap-2"><SortAsc size={16} /> Sort</button>
        </div>
      </div>

      <div className="flex gap-2 flex-wrap min-h-[32px]">
        <AnimatePresence>
          {Object.entries(filters).map(([key, value]) => value && (
            <motion.div
              key={key}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="bg-[var(--glass-bg)] border border-[var(--glass-border)] px-3 py-1 rounded-full flex items-center gap-2 text-sm"
            >
              <span className="capitalize">{key}: {value}</span>
              <button onClick={() => handleRemoveFilter(key)} className="hover:text-red-400"><X size={14} /></button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <div className="space-y-4">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="glass p-6 rounded-xl animate-pulse flex gap-4">
               <div className="h-16 bg-[var(--bg-subtle)] rounded w-full"></div>
            </div>
          ))
        ) : complaints.length === 0 ? (
          <div className="text-center p-12 glass rounded-xl">
            <h3 className="text-xl">No complaints found</h3>
          </div>
        ) : (
          <AnimatePresence>
            {complaints.map(c => (
              <motion.div
                key={c.id}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="glass card-hover p-5 rounded-xl flex flex-col md:flex-row justify-between gap-4 border border-[var(--glass-border)]"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm text-[var(--text-muted)]">{c.id}</span>
                    <h3 className="text-lg font-semibold">{c.title}</h3>
                  </div>
                  <div className="flex flex-wrap gap-2 text-sm">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getStatusBadge(c.status)}`}>{c.status}</span>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getPriorityBadge(c.priority)}`}>{c.priority}</span>
                    <span className="bg-[var(--info-soft)] px-2 py-0.5 rounded-full text-xs font-medium" style={{ color: 'var(--info)' }}>{c.category}</span>
                    <span className="text-[var(--text-muted)] text-sm">Dept: {c.department}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3 md:flex-col md:items-end justify-between">
                  <span className="text-sm text-[var(--text-muted)]">{c.date}</span>
                  <div className="flex gap-2">
                    <button className="p-2 bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] rounded-lg transition-colors"><Eye size={18} /></button>
                    <button className="p-2 bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] rounded-lg transition-colors"><Edit size={18} /></button>
                    <button className="p-2 bg-[var(--bg-subtle)] hover:bg-[var(--danger-soft)] rounded-lg transition-colors" style={{ color: 'var(--danger)' }}><Trash2 size={18} /></button>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        )}
      </div>
      
      {!loading && complaints.length > 0 && (
        <div className="flex justify-between items-center glass p-4 rounded-xl">
          <span className="text-sm text-[var(--text-muted)]">Showing 1-3 of {complaints.length}</span>
          <div className="flex gap-2">
             <button className="btn btn-secondary px-3 py-1 text-sm">Prev</button>
             <button className="btn btn-primary px-3 py-1 text-sm">1</button>
             <button className="btn btn-secondary px-3 py-1 text-sm">Next</button>
          </div>
        </div>
      )}
    </div>
  );
}
