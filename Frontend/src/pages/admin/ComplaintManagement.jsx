import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, Filter, Download, FileText, ChevronDown, ChevronUp, 
  Eye, UserPlus, Edit3, Trash2, CheckSquare, Square, X, AlertCircle 
} from 'lucide-react';
import Swal from 'sweetalert2';

// Mock Service - replace with actual imports
const complaintService = {
  getAll: () => Promise.resolve([
    { id: 'COMP-001', title: 'Network Issue', user: 'John Doe', category: 'IT', priority: 'High', status: 'Pending', department: 'IT Support', date: '2023-10-25' },
    { id: 'COMP-002', title: 'Leaking Faucet', user: 'Jane Smith', category: 'Maintenance', priority: 'Medium', status: 'In Progress', department: 'Facilities', date: '2023-10-24' },
    { id: 'COMP-003', title: 'Payroll Question', user: 'Bob Johnson', category: 'HR', priority: 'Low', status: 'Resolved', department: 'Human Resources', date: '2023-10-20' },
  ]),
  exportCSV: () => console.log('Exporting CSV'),
  exportPDF: () => console.log('Exporting PDF'),
};

const ComplaintManagement = () => {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState([]);
  
  // Modals state
  const [assignModal, setAssignModal] = useState({ open: false, complaintId: null });
  const [statusModal, setStatusModal] = useState({ open: false, complaintId: null });

  useEffect(() => {
    complaintService.getAll().then(data => {
      setComplaints(data);
      setLoading(false);
    });
  }, []);

  const handleSelectAll = (e) => {
    if (e.target.checked) setSelected(complaints.map(c => c.id));
    else setSelected([]);
  };

  const handleSelect = (id) => {
    setSelected(prev => prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]);
  };

  const handleDelete = (id) => {
    Swal.fire({
      title: 'Are you sure?',
      text: "You won't be able to revert this!",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Yes, delete it!'
    }).then((result) => {
      if (result.isConfirmed) {
        setComplaints(complaints.filter(c => c.id !== id));
        Swal.fire('Deleted!', 'The complaint has been deleted.', 'success');
      }
    });
  };

  const getPriorityBadge = (priority) => {
    const colors = { High: 'badge-high', Medium: 'badge-medium', Low: 'badge-low' };
    return <span className={`px-2 py-1 rounded text-xs ${colors[priority] || 'bg-gray-500'}`}>{priority}</span>;
  };

  const getStatusBadge = (status) => {
    const colors = { Pending: 'badge-pending', 'In Progress': 'badge-progress', Resolved: 'badge-resolved' };
    return <span className={`px-2 py-1 rounded text-xs ${colors[status] || 'bg-gray-500'}`}>{status}</span>;
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Complaint Management</h1>
        <div className="flex gap-2">
          <button className="btn btn-secondary flex items-center gap-2" onClick={complaintService.exportCSV}>
            <FileText size={16} /> Export CSV
          </button>
          <button className="btn btn-secondary flex items-center gap-2" onClick={complaintService.exportPDF}>
            <Download size={16} /> Export PDF
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        {['Total', 'Pending', 'In Progress', 'Resolved'].map((stat, i) => (
          <div key={i} className="glass p-4 rounded-lg flex flex-col justify-center items-center">
            <span className="text-[var(--text-muted)] text-sm">{stat}</span>
            <span className="text-2xl font-bold text-[var(--text-primary)]">
              {stat === 'Total' ? complaints.length : complaints.filter(c => c.status === stat).length || 0}
            </span>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex justify-between items-center gap-4 bg-[var(--glass-bg)] p-4 rounded-lg border border-[var(--glass-border)]">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={18} />
          <input 
            type="text" 
            placeholder="Search complaints..." 
            className="form-input pl-10 w-full bg-transparent border-[var(--border-color)] text-[var(--text-primary)]"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
           <button className="btn btn-secondary flex items-center gap-2"><Filter size={16} /> Filter</button>
        </div>
      </div>

      {/* Bulk Actions */}
      <AnimatePresence>
        {selected.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }} 
            animate={{ opacity: 1, y: 0 }} 
            exit={{ opacity: 0, y: -10 }}
            className="bg-blue-500/10 border border-blue-500/20 p-3 rounded-lg flex justify-between items-center"
          >
            <span className="text-sm font-medium text-blue-400">{selected.length} selected</span>
            <div className="flex gap-2">
              <button className="btn btn-secondary text-sm py-1">Assign</button>
              <button className="btn btn-secondary text-sm py-1">Change Status</button>
              <button className="btn bg-red-500/20 text-red-400 text-sm py-1 border-none">Delete</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Table */}
      <div className="glass rounded-lg overflow-hidden border border-[var(--glass-border)]">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[var(--border-color)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] text-sm">
              <th className="p-4"><input type="checkbox" onChange={handleSelectAll} checked={selected.length === complaints.length && complaints.length > 0} /></th>
              <th className="p-4">ID</th>
              <th className="p-4">Title</th>
              <th className="p-4">User</th>
              <th className="p-4">Category</th>
              <th className="p-4">Priority</th>
              <th className="p-4">Status</th>
              <th className="p-4">Date</th>
              <th className="p-4 text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
               <tr><td colSpan="9" className="text-center p-4 text-[var(--text-muted)]">Loading...</td></tr>
            ) : complaints.filter(c => c.title.toLowerCase().includes(search.toLowerCase())).map(complaint => (
              <tr key={complaint.id} className="border-b border-[var(--border-color)] hover:bg-[var(--bg-secondary)]/50 transition-colors">
                <td className="p-4"><input type="checkbox" checked={selected.includes(complaint.id)} onChange={() => handleSelect(complaint.id)} /></td>
                <td className="p-4 text-sm font-medium text-[var(--text-primary)]">{complaint.id}</td>
                <td className="p-4 text-sm text-[var(--text-primary)]">{complaint.title}</td>
                <td className="p-4 text-sm text-[var(--text-secondary)]">{complaint.user}</td>
                <td className="p-4 text-sm text-[var(--text-secondary)]">{complaint.category}</td>
                <td className="p-4">{getPriorityBadge(complaint.priority)}</td>
                <td className="p-4">{getStatusBadge(complaint.status)}</td>
                <td className="p-4 text-sm text-[var(--text-secondary)]">{complaint.date}</td>
                <td className="p-4 flex justify-center gap-2">
                  <button className="p-1 hover:text-blue-400 transition-colors"><Eye size={16} /></button>
                  <button className="p-1 hover:text-green-400 transition-colors" onClick={() => setAssignModal({ open: true, complaintId: complaint.id })}><UserPlus size={16} /></button>
                  <button className="p-1 hover:text-yellow-400 transition-colors" onClick={() => setStatusModal({ open: true, complaintId: complaint.id })}><Edit3 size={16} /></button>
                  <button className="p-1 hover:text-red-400 transition-colors" onClick={() => handleDelete(complaint.id)}><Trash2 size={16} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Assign Modal Placeholder */}
      <AnimatePresence>
        {assignModal.open && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50"
          >
            <motion.div 
              initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
              className="glass p-6 rounded-lg w-[400px] border border-[var(--glass-border)]"
            >
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-bold text-[var(--text-primary)]">Assign Complaint</h3>
                <button onClick={() => setAssignModal({ open: false, complaintId: null })}><X size={20} className="text-[var(--text-muted)]" /></button>
              </div>
              <div className="space-y-4">
                <select className="form-input w-full bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-primary)] rounded-md p-2">
                    <option>Select Agent</option>
                    <option>Agent A</option>
                    <option>Agent B</option>
                </select>
                <div className="flex justify-end gap-2 mt-4">
                  <button className="btn btn-secondary" onClick={() => setAssignModal({ open: false, complaintId: null })}>Cancel</button>
                  <button className="btn btn-primary" onClick={() => setAssignModal({ open: false, complaintId: null })}>Assign</button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

       {/* Status Modal Placeholder */}
       <AnimatePresence>
        {statusModal.open && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50"
          >
            <motion.div 
              initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
              className="glass p-6 rounded-lg w-[400px] border border-[var(--glass-border)]"
            >
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-bold text-[var(--text-primary)]">Change Status</h3>
                <button onClick={() => setStatusModal({ open: false, complaintId: null })}><X size={20} className="text-[var(--text-muted)]" /></button>
              </div>
              <div className="space-y-4">
                <select className="form-input w-full bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-primary)] rounded-md p-2">
                    <option>Pending</option>
                    <option>In Progress</option>
                    <option>Resolved</option>
                </select>
                <textarea className="form-input w-full bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-primary)] rounded-md p-2 h-24" placeholder="Notes..."></textarea>
                <div className="flex justify-end gap-2 mt-4">
                  <button className="btn btn-secondary" onClick={() => setStatusModal({ open: false, complaintId: null })}>Cancel</button>
                  <button className="btn btn-primary" onClick={() => setStatusModal({ open: false, complaintId: null })}>Save</button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ComplaintManagement;
