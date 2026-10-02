import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
  Search, Filter, Download, FileText, ChevronDown, ChevronUp, 
  Eye, UserPlus, Edit3, Trash2, CheckSquare, Square, X, AlertCircle, Building2, Layers
} from 'lucide-react';
import Swal from 'sweetalert2';

import { complaintService, userService } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const ComplaintManagement = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState([]);
  
  // Department filter is strictly locked to logged in admin's department if scoped
  const isDepartmentScoped = Boolean(
    user?.role === 'admin' &&
    user?.department &&
    user.department !== 'General' &&
    user.department !== 'IT' &&
    user.email !== 'admin@example.com'
  );

  const defaultDept = isDepartmentScoped ? user.department : (user?.department || 'All');
  const [selectedDepartment, setSelectedDepartment] = useState(defaultDept);
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');

  // Modals state
  const [assignModal, setAssignModal] = useState({ open: false, complaintId: null, selectedAgent: '' });
  const [statusModal, setStatusModal] = useState({ open: false, complaintId: null, selectedStatus: 'Pending', note: '' });
  const [viewModal, setViewModal] = useState({ open: false, complaint: null });
  const [agents, setAgents] = useState([]);

  useEffect(() => {
    if (isDepartmentScoped) {
      setSelectedDepartment(user.department);
    }
  }, [user?.department, isDepartmentScoped]);

  useEffect(() => {
    loadComplaints();
    loadAgents();
  }, [selectedDepartment, isDepartmentScoped]);

  const loadComplaints = async () => {
    setLoading(true);
    try {
      const filters = {};
      const activeDept = isDepartmentScoped ? user.department : selectedDepartment;
      if (activeDept && activeDept !== 'All') {
        filters.department = activeDept;
      }
      const data = await complaintService.getAll(filters);
      setComplaints(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error fetching complaints:', err);
      setComplaints([]);
    } finally {
      setLoading(false);
    }
  };

  const loadAgents = async () => {
    try {
      const allUsers = await userService.getAll();
      if (Array.isArray(allUsers)) {
        // Collect users who can be assigned: if department scoped, restrict to same department
        const staff = allUsers.filter(u => {
          const isStaff = u.role?.toLowerCase() === 'agent' || u.role?.toLowerCase() === 'admin';
          if (!isStaff) return false;
          if (isDepartmentScoped) {
            return (u.department || '').toLowerCase() === user.department.toLowerCase();
          }
          return true;
        });
        setAgents(staff);
      }
    } catch (err) {
      console.warn('Could not load agents:', err);
    }
  };


  const handleSelectAll = (e) => {
    if (e.target.checked) setSelected(filteredComplaints.map(c => c.id));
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
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await complaintService.delete(id);
          setComplaints(prev => prev.filter(c => c.id !== id));
          setSelected(prev => prev.filter(item => item !== id));
          Swal.fire('Deleted!', 'The complaint has been deleted.', 'success');
        } catch (err) {
          Swal.fire('Error', err.message || 'Failed to delete complaint', 'error');
        }
      }
    });
  };

  const handleBulkDelete = () => {
    if (selected.length === 0) return;
    Swal.fire({
      title: `Delete ${selected.length} complaints?`,
      text: "This action cannot be undone.",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Yes, delete selected!'
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await Promise.all(selected.map(id => complaintService.delete(id)));
          setComplaints(prev => prev.filter(c => !selected.includes(c.id)));
          setSelected([]);
          Swal.fire('Deleted!', 'Selected complaints have been deleted.', 'success');
        } catch (err) {
          Swal.fire('Error', 'Some complaints could not be deleted', 'error');
        }
      }
    });
  };

  const handleSaveAssign = async () => {
    if (!assignModal.complaintId || !assignModal.selectedAgent) {
      Swal.fire('Error', 'Please select an agent to assign', 'warning');
      return;
    }
    try {
      const target = complaints.find(c => c.id === assignModal.complaintId);
      await complaintService.updateStatus(assignModal.complaintId, target?.status || 'In Progress', '', assignModal.selectedAgent);
      setComplaints(prev => prev.map(c => c.id === assignModal.complaintId ? { ...c, assignedTo: assignModal.selectedAgent, status: target?.status === 'Pending' ? 'In Progress' : target?.status } : c));
      setAssignModal({ open: false, complaintId: null, selectedAgent: '' });
      Swal.fire('Assigned!', `Complaint assigned to ${assignModal.selectedAgent}`, 'success');
    } catch (err) {
      Swal.fire('Error', err.message || 'Failed to assign complaint', 'error');
    }
  };

  const handleSaveStatus = async () => {
    if (!statusModal.complaintId) return;
    try {
      await complaintService.updateStatus(statusModal.complaintId, statusModal.selectedStatus, statusModal.note);
      setComplaints(prev => prev.map(c => c.id === statusModal.complaintId ? { ...c, status: statusModal.selectedStatus } : c));
      setStatusModal({ open: false, complaintId: null, selectedStatus: 'Pending', note: '' });
      Swal.fire('Updated!', 'Complaint status updated successfully', 'success');
    } catch (err) {
      Swal.fire('Error', err.message || 'Failed to update status', 'error');
    }
  };

  const getPriorityBadge = (priority) => {
    const colors = { High: 'badge-high', Medium: 'badge-medium', Low: 'badge-low' };
    return <span className={`px-2 py-0.5 rounded text-xs font-semibold ${colors[priority] || 'bg-gray-500 text-white'}`}>{priority}</span>;
  };

  const getStatusBadge = (status) => {
    const colors = { 
      Pending: 'badge-pending', 
      'In Progress': 'badge-progress', 
      Progress: 'badge-progress',
      Resolved: 'badge-resolved' 
    };
    return <span className={`px-2 py-0.5 rounded text-xs font-semibold ${colors[status] || 'bg-gray-500 text-white'}`}>{status}</span>;
  };

  // Available departments list
  const availableDepartments = ['All', 'QA Team', 'Logistics', 'Fulfillment', 'Returns', 'Service', 'IT Support', 'General'];

  // Filter complaints in memory
  const filteredComplaints = complaints.filter(c => {
    const matchesSearch = (c.title || '').toLowerCase().includes(search.toLowerCase()) ||
                          (c.id || '').toLowerCase().includes(search.toLowerCase()) ||
                          (c.user || '').toLowerCase().includes(search.toLowerCase()) ||
                          (c.category || '').toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'All' || (c.status || '').toLowerCase() === statusFilter.toLowerCase();
    const matchesPriority = priorityFilter === 'All' || (c.priority || '').toLowerCase() === priorityFilter.toLowerCase();
    const matchesDept = isDepartmentScoped
      ? (c.department || '').toLowerCase() === user.department.toLowerCase()
      : (selectedDepartment === 'All' || (c.department || '').toLowerCase() === selectedDepartment.toLowerCase());

    return matchesSearch && matchesStatus && matchesPriority && matchesDept;
  });

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-[var(--text-primary)]">Complaint Management</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-500 border border-blue-500/20 flex items-center gap-1">
              <Building2 size={12} />
              {isDepartmentScoped ? user.department : (selectedDepartment === 'All' ? 'All Departments' : selectedDepartment)}
            </span>
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Review, triage, and route issues for {isDepartmentScoped ? `${user.department} department (Restricted)` : (selectedDepartment === 'All' ? 'all departments' : `${selectedDepartment} department`)}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* Department Selector / Locked Badge */}
          {isDepartmentScoped ? (
            <div className="flex items-center gap-1.5 bg-[var(--bg-card,#1e293b)] px-3 py-1.5 rounded-lg border border-blue-500/30 shadow-xs">
              <Building2 size={15} className="text-blue-400 flex-shrink-0" />
              <span className="text-xs font-semibold text-[var(--text-primary)]">{user.department}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-400 font-bold uppercase tracking-wider">
                Restricted
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 bg-[var(--bg-card,#1e293b)] px-3 py-1.5 rounded-lg border border-[var(--border-color,#334155)] shadow-xs">
              <Building2 size={15} className="text-blue-400 flex-shrink-0" />
              <select
                value={selectedDepartment}
                onChange={(e) => setSelectedDepartment(e.target.value)}
                className="bg-transparent text-xs font-semibold text-[var(--text-primary)] focus:outline-none cursor-pointer"
              >
                {availableDepartments.map((dept) => (
                  <option key={dept} value={dept} className="bg-[var(--bg-card,#1e293b)] text-[var(--text-primary)]">
                    {dept === 'All' ? '🏢 All Departments' : dept}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button className="btn btn-secondary flex items-center gap-1.5 text-xs py-1.5 px-3" onClick={() => complaintService.exportCSV(filteredComplaints)}>
            <FileText size={15} /> Export CSV
          </button>
          <button className="btn btn-secondary flex items-center gap-1.5 text-xs py-1.5 px-3" onClick={() => complaintService.exportPDF(filteredComplaints)}>
            <Download size={15} /> Export PDF
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total', count: filteredComplaints.length, color: 'text-blue-500' },
          { label: 'Pending', count: filteredComplaints.filter(c => (c.status || '').toLowerCase() === 'pending').length, color: 'text-amber-500' },
          { label: 'In Progress', count: filteredComplaints.filter(c => ['in progress', 'progress'].includes((c.status || '').toLowerCase())).length, color: 'text-purple-500' },
          { label: 'Resolved', count: filteredComplaints.filter(c => (c.status || '').toLowerCase() === 'resolved').length, color: 'text-emerald-500' }
        ].map((stat, i) => (
          <div key={i} className="glass p-4 rounded-xl flex flex-col justify-center items-center border border-[var(--glass-border)]">
            <span className="text-[var(--text-muted)] text-xs font-medium uppercase tracking-wider">{stat.label}</span>
            <span className={`text-2xl font-bold mt-1 ${stat.color}`}>
              {stat.count}
            </span>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-3 bg-[var(--glass-bg)] p-3 rounded-xl border border-[var(--glass-border)]">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={16} />
          <input 
            type="text" 
            placeholder="Search by ID, title, user, or category..." 
            className="form-input pl-9 w-full bg-transparent border-[var(--border-color)] text-[var(--text-primary)] text-xs h-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {/* Status Filter */}
          <select 
            value={statusFilter} 
            onChange={(e) => setStatusFilter(e.target.value)}
            className="form-input bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-primary)] py-1.5 px-2.5 rounded-lg text-xs"
          >
            <option value="All">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
          </select>

          {/* Priority Filter */}
          <select 
            value={priorityFilter} 
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="form-input bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-primary)] py-1.5 px-2.5 rounded-lg text-xs"
          >
            <option value="All">All Priorities</option>
            <option value="High">High Priority</option>
            <option value="Medium">Medium Priority</option>
            <option value="Low">Low Priority</option>
          </select>
        </div>
      </div>

      {/* Bulk Actions Bar */}
      <AnimatePresence>
        {selected.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }} 
            animate={{ opacity: 1, y: 0 }} 
            exit={{ opacity: 0, y: -10 }}
            className="bg-blue-500/10 border border-blue-500/20 p-3 rounded-lg flex justify-between items-center"
          >
            <span className="text-xs font-semibold text-blue-400">{selected.length} complaints selected</span>
            <div className="flex gap-2">
              <button onClick={handleBulkDelete} className="btn bg-red-500/20 text-red-400 hover:bg-red-500/30 text-xs py-1 px-3 border-none flex items-center gap-1.5">
                <Trash2 size={13} /> Delete Selected
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Table */}
      <div className="glass rounded-xl overflow-hidden border border-[var(--glass-border)] shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-color)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] text-xs font-semibold">
                <th className="p-3 w-10">
                  <input 
                    type="checkbox" 
                    onChange={handleSelectAll} 
                    checked={filteredComplaints.length > 0 && selected.length === filteredComplaints.length} 
                    className="cursor-pointer"
                  />
                </th>
                <th className="p-3">ID</th>
                <th className="p-3">Title</th>
                <th className="p-3">Department</th>
                <th className="p-3">Category</th>
                <th className="p-3">Priority</th>
                <th className="p-3">Status</th>
                <th className="p-3">Assigned To</th>
                <th className="p-3">Date</th>
                <th className="p-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="10" className="text-center py-12 text-[var(--text-muted)] text-sm">
                    Loading complaints...
                  </td>
                </tr>
              ) : filteredComplaints.length === 0 ? (
                <tr>
                  <td colSpan="10" className="text-center py-12 text-[var(--text-muted)] text-sm">
                    No complaints found matching the criteria.
                  </td>
                </tr>
              ) : (
                filteredComplaints.map(complaint => (
                  <tr key={complaint.id} className="border-b border-[var(--border-color)] hover:bg-[var(--bg-secondary)]/50 transition-colors text-xs">
                    <td className="p-3">
                      <input 
                        type="checkbox" 
                        checked={selected.includes(complaint.id)} 
                        onChange={() => handleSelect(complaint.id)} 
                        className="cursor-pointer"
                      />
                    </td>
                    <td className="p-3 font-mono font-semibold text-blue-500">
                      {complaint.id}
                    </td>
                    <td className="p-3 font-medium text-[var(--text-primary)] max-w-xs truncate" title={complaint.title}>
                      {complaint.title}
                    </td>
                    <td className="p-3 text-[var(--text-secondary)]">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--bg-tertiary,rgba(255,255,255,0.06))] text-[11px] font-medium border border-[var(--border-color)]">
                        <Building2 size={11} className="text-blue-400" />
                        {complaint.department || 'General'}
                      </span>
                    </td>
                    <td className="p-3 text-[var(--text-secondary)]">
                      {complaint.category}
                    </td>
                    <td className="p-3">
                      {getPriorityBadge(complaint.priority)}
                    </td>
                    <td className="p-3">
                      {getStatusBadge(complaint.status)}
                    </td>
                    <td className="p-3 text-[var(--text-muted)]">
                      {complaint.assignedTo || 'Unassigned'}
                    </td>
                    <td className="p-3 text-[var(--text-muted)]">
                      {complaint.date || complaint.createdAt?.slice(0, 10) || 'N/A'}
                    </td>
                    <td className="p-3">
                      <div className="flex items-center justify-center gap-1.5">
                        <button 
                          title="View Details"
                          className="p-1.5 rounded hover:bg-[var(--bg-card)] hover:text-blue-400 text-[var(--text-muted)] transition-colors"
                          onClick={() => setViewModal({ open: true, complaint })}
                        >
                          <Eye size={15} />
                        </button>
                        <button 
                          title="Assign Agent"
                          className="p-1.5 rounded hover:bg-[var(--bg-card)] hover:text-emerald-400 text-[var(--text-muted)] transition-colors"
                          onClick={() => setAssignModal({ open: true, complaintId: complaint.id, selectedAgent: complaint.assignedTo || '' })}
                        >
                          <UserPlus size={15} />
                        </button>
                        <button 
                          title="Update Status"
                          className="p-1.5 rounded hover:bg-[var(--bg-card)] hover:text-amber-400 text-[var(--text-muted)] transition-colors"
                          onClick={() => setStatusModal({ open: true, complaintId: complaint.id, selectedStatus: complaint.status || 'Pending', note: '' })}
                        >
                          <Edit3 size={15} />
                        </button>
                        <button 
                          title="Delete Complaint"
                          className="p-1.5 rounded hover:bg-[var(--bg-card)] hover:text-red-400 text-[var(--text-muted)] transition-colors"
                          onClick={() => handleDelete(complaint.id)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* View Details Modal */}
      <AnimatePresence>
        {viewModal.open && viewModal.complaint && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          >
            <motion.div 
              initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
              className="glass p-6 rounded-2xl max-w-lg w-full border border-[var(--glass-border)] space-y-4"
            >
              <div className="flex justify-between items-start border-b border-[var(--border-color)] pb-3">
                <div>
                  <span className="text-xs font-mono font-bold text-blue-500">{viewModal.complaint.id}</span>
                  <h3 className="text-lg font-bold text-[var(--text-primary)] mt-0.5">{viewModal.complaint.title}</h3>
                </div>
                <button onClick={() => setViewModal({ open: false, complaint: null })} className="text-[var(--text-muted)] hover:text-[var(--text-primary)]">
                  <X size={20} />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-2.5 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)]">
                  <span className="text-[var(--text-muted)] block text-[10px] uppercase font-semibold">Department</span>
                  <span className="font-semibold text-[var(--text-primary)] mt-0.5 block">{viewModal.complaint.department}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)]">
                  <span className="text-[var(--text-muted)] block text-[10px] uppercase font-semibold">Category</span>
                  <span className="font-semibold text-[var(--text-primary)] mt-0.5 block">{viewModal.complaint.category}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)]">
                  <span className="text-[var(--text-muted)] block text-[10px] uppercase font-semibold">Priority</span>
                  <div className="mt-1">{getPriorityBadge(viewModal.complaint.priority)}</div>
                </div>
                <div className="p-2.5 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)]">
                  <span className="text-[var(--text-muted)] block text-[10px] uppercase font-semibold">Status</span>
                  <div className="mt-1">{getStatusBadge(viewModal.complaint.status)}</div>
                </div>
              </div>

              <div>
                <span className="text-xs text-[var(--text-muted)] font-semibold uppercase block mb-1">Description</span>
                <div className="p-3 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)] text-xs text-[var(--text-secondary)] whitespace-pre-wrap max-h-40 overflow-y-auto">
                  {viewModal.complaint.description || 'No description provided.'}
                </div>
              </div>

              <div className="flex justify-between items-center pt-2 text-xs text-[var(--text-muted)] border-t border-[var(--border-color)]">
                <span>Submitted by: <strong>{viewModal.complaint.user || 'User'}</strong></span>
                <button 
                  onClick={() => {
                    const c = viewModal.complaint;
                    setViewModal({ open: false, complaint: null });
                    navigate(`/complaint/${c.id}`, { state: { complaint: c } });
                  }} 
                  className="btn btn-primary text-xs py-1.5 px-3"
                >
                  Full View & Activity
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Assign Modal */}
      <AnimatePresence>
        {assignModal.open && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          >
            <motion.div 
              initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
              className="glass p-6 rounded-2xl w-[400px] border border-[var(--glass-border)]"
            >
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-base font-bold text-[var(--text-primary)]">Assign Complaint Agent</h3>
                <button onClick={() => setAssignModal({ open: false, complaintId: null, selectedAgent: '' })}>
                  <X size={18} className="text-[var(--text-muted)]" />
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                    Select Agent or Department Officer
                  </label>
                  <select 
                    value={assignModal.selectedAgent}
                    onChange={(e) => setAssignModal(prev => ({ ...prev, selectedAgent: e.target.value }))}
                    className="form-input w-full bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-primary)] rounded-lg p-2 text-xs"
                  >
                    <option value="">-- Choose Agent --</option>
                    {agents.map((ag) => (
                      <option key={ag.id} value={ag.name}>
                        {ag.name} ({ag.department || 'General'})
                      </option>
                    ))}
                    <option value="QA Support Lead">QA Support Lead</option>
                    <option value="Logistics Coordinator">Logistics Coordinator</option>
                    <option value="Customer Care Specialist">Customer Care Specialist</option>
                  </select>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button className="btn btn-secondary text-xs py-1.5 px-3" onClick={() => setAssignModal({ open: false, complaintId: null, selectedAgent: '' })}>
                    Cancel
                  </button>
                  <button className="btn btn-primary text-xs py-1.5 px-3" onClick={handleSaveAssign}>
                    Assign Agent
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Status Modal */}
      <AnimatePresence>
        {statusModal.open && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          >
            <motion.div 
              initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
              className="glass p-6 rounded-2xl w-[400px] border border-[var(--glass-border)]"
            >
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-base font-bold text-[var(--text-primary)]">Change Complaint Status</h3>
                <button onClick={() => setStatusModal({ open: false, complaintId: null, selectedStatus: 'Pending', note: '' })}>
                  <X size={18} className="text-[var(--text-muted)]" />
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                    Status
                  </label>
                  <select 
                    value={statusModal.selectedStatus}
                    onChange={(e) => setStatusModal(prev => ({ ...prev, selectedStatus: e.target.value }))}
                    className="form-input w-full bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-primary)] rounded-lg p-2 text-xs"
                  >
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Resolved">Resolved</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                    Resolution / Progress Note (Optional)
                  </label>
                  <textarea 
                    value={statusModal.note}
                    onChange={(e) => setStatusModal(prev => ({ ...prev, note: e.target.value }))}
                    className="form-input w-full bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-primary)] rounded-lg p-2 h-20 text-xs" 
                    placeholder="Provide details about the status update..."
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button className="btn btn-secondary text-xs py-1.5 px-3" onClick={() => setStatusModal({ open: false, complaintId: null, selectedStatus: 'Pending', note: '' })}>
                    Cancel
                  </button>
                  <button className="btn btn-primary text-xs py-1.5 px-3" onClick={handleSaveStatus}>
                    Update Status
                  </button>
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
