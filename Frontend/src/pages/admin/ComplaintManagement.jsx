import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { 
  Search, Filter, Download, FileText, ChevronDown, ChevronUp, 
  Eye, UserPlus, Edit3, Trash2, CheckSquare, Square, X, AlertCircle, 
  Building2, Layers, AlertTriangle, CheckCircle2, Sparkles, HelpCircle, ArrowRight,
  ShoppingBag, Globe, RefreshCw
} from 'lucide-react';
import Swal from 'sweetalert2';

import { complaintService, userService, integrationService } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const DEPT_MAP = {
  // Department 1: Technical Support (10 categories)
  "Battery Issue": "Technical Support",
  "Charging Issue": "Technical Support",
  "Power Issue": "Technical Support",
  "Performance Issue": "Technical Support",
  "Connectivity Issue": "Technical Support",
  "Software Issue": "Technical Support",
  "Display Issue": "Technical Support",
  "Audio Issue": "Technical Support",
  "Compatibility Issue": "Technical Support",
  "Feature Issue": "Technical Support",

  // Department 2: Order & Logistics (4 categories)
  "Delivery Issue": "Order & Logistics",
  "Packaging Issue": "Order & Logistics",
  "Missing Item": "Order & Logistics",
  "Wrong Product": "Order & Logistics",

  // Department 3: Product Quality & Warranty (5 categories)
  "Physical Damage": "Product Quality & Warranty",
  "Defective Product": "Product Quality & Warranty",
  "Build Quality Issue": "Product Quality & Warranty",
  "Product Quality Issue": "Product Quality & Warranty",
  "Warranty/Service Issue": "Product Quality & Warranty",

  // Department 4: Customer Service & Returns (2 categories)
  "Return/Refund Issue": "Customer Service & Returns",
  "Product Information Issue": "Customer Service & Returns",
};

const VALID_CATEGORIES = Object.keys(DEPT_MAP);

const ComplaintManagement = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [selected, setSelected] = useState([]);
  
  // Department filter is strictly locked to logged in admin's department if scoped
  const isGeneralAdmin = Boolean(
    user?.email === 'admin@example.com' ||
    user?.adminType === 'GENERAL_ADMIN' ||
    user?.admin_type === 'GENERAL_ADMIN' ||
    user?.isGeneralAdmin ||
    user?.department === 'General' ||
    !user?.department
  );
  const isDepartmentScoped = !isGeneralAdmin;

  const defaultDept = isDepartmentScoped
    ? (user?.department || 'QA Team')
    : 'All';
  const [selectedDepartment, setSelectedDepartment] = useState(defaultDept);
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [sourceFilter, setSourceFilter] = useState('All');
  const [isSyncing, setIsSyncing] = useState(false);

  // Modals state
  const [assignModal, setAssignModal] = useState({ open: false, complaintId: null, selectedAgent: '' });
  const [statusModal, setStatusModal] = useState({ open: false, complaintId: null, selectedStatus: 'Pending', note: '' });
  const [viewModal, setViewModal] = useState({ open: false, complaint: null });
  const [manualReviewModal, setManualReviewModal] = useState({
    open: false,
    complaint: null,
    finalCategory: 'Battery Issue',
    finalDepartment: 'Technical Support',
    reviewedBy: user?.name || 'Lead Reviewer',
    notes: ''
  });

  const [agents, setAgents] = useState([]);

  useEffect(() => {
    const qSearch = searchParams.get('search');
    if (qSearch) {
      setSearch(qSearch);
      setSelectedDepartment('All');
    }
  }, [searchParams]);

  useEffect(() => {
    loadComplaints();
    loadAgents();
  }, [sourceFilter, user?.department, isDepartmentScoped]);

  const loadComplaints = async () => {
    setLoading(true);
    try {
      const filters = {};
      if (sourceFilter && sourceFilter !== 'All') {
        filters.source = sourceFilter;
      }
      if (isDepartmentScoped) {
        filters.department = user?.department || 'QA Team';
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

  const handleSyncSmartShop = async () => {
    setIsSyncing(true);
    try {
      const res = await integrationService.syncSmartShop();
      if (res.success) {
        Swal.fire({
          title: 'SmartShop Synced Successfully!',
          html: `
            <div style="text-align: left; font-size: 13px; color: #334155; line-height: 1.6;">
              <p><strong>Status:</strong> <span style="color: #16a34a; font-weight: 600;">Active API Link</span></p>
              <p><strong>New Complaints Imported:</strong> <strong>${res.synced_count}</strong></p>
              <p class="text-xs text-gray-500 mt-2">${res.message}</p>
            </div>
          `,
          icon: 'success'
        });
        loadComplaints();
      } else {
        Swal.fire({
          title: 'SmartShop Sync Notice',
          text: res.message || 'SmartShop backend did not return new complaints.',
          icon: 'info'
        });
      }
    } catch (err) {
      Swal.fire({
        title: 'SmartShop Connection Notice',
        html: `
          <div style="text-align: left; font-size: 13px; color: #334155;">
            <p>Could not reach SmartShop backend on <code>http://localhost:5001</code>.</p>
            <p class="mt-2 text-xs text-gray-500">Ensure the SmartShop backend server is running so complaints can be polled automatically.</p>
          </div>
        `,
        icon: 'warning'
      });
    } finally {
      setIsSyncing(false);
    }
  };

  const loadAgents = async () => {
    try {
      const allUsers = await userService.getAll();
      if (Array.isArray(allUsers)) {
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
      title: 'Delete Complaint?',
      text: "This record will be permanently deleted from the data base.",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Yes, delete it'
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await complaintService.delete(id);
          setComplaints(prev => prev.filter(c => c.id !== id));
          setSelected(prev => prev.filter(item => item !== id));
          Swal.fire('Deleted', 'Complaint deleted successfully', 'success');
        } catch (err) {
          Swal.fire('Error', err.message || 'Failed to delete complaint', 'error');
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
      await complaintService.updateStatus(assignModal.complaintId, target?.status === 'Pending' ? 'In Progress' : (target?.status || 'Assigned'), '', assignModal.selectedAgent);
      setComplaints(prev => prev.map(c => c.id === assignModal.complaintId ? { ...c, assignedTo: assignModal.selectedAgent, status: target?.status === 'Pending' ? 'In Progress' : target?.status } : c));
      setAssignModal({ open: false, complaintId: null, selectedAgent: '' });
      Swal.fire('Assigned', `Complaint assigned to ${assignModal.selectedAgent}`, 'success');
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
      Swal.fire('Updated', 'Status updated successfully', 'success');
    } catch (err) {
      Swal.fire('Error', err.message || 'Failed to update status', 'error');
    }
  };

  // Section 11: Save human reviewer manual decision
  const handleSaveManualDecision = async () => {
    if (!manualReviewModal.complaint) return;
    const cid = manualReviewModal.complaint.id;
    try {
      const res = await complaintService.manualReviewDecision(cid, {
        final_category: manualReviewModal.finalCategory,
        final_department: manualReviewModal.finalDepartment,
        reviewed_by: manualReviewModal.reviewedBy || user?.name || 'Reviewer'
      });

      Swal.fire({
        title: 'Complaint Routed Successfully!',
        html: `
          <div style="text-align: left; font-size: 13px; color: #334155; line-height: 1.6;">
            <p><strong>Complaint ID:</strong> <span style="font-family: monospace; color: #2563eb;">${cid}</span></p>
            <p><strong>Decided Category:</strong> <strong>${res.finalCategory}</strong></p>
            <p><strong>Destination Department:</strong> <strong style="color: #2563eb;">${res.finalDepartment || 'Manual Review Queue'}</strong></p>
            <p><strong>Status:</strong> <span style="color: #16a34a; font-weight: 600;">${res.status}</span></p>
          </div>
        `,
        icon: 'success'
      });

      setManualReviewModal({ open: false, complaint: null, finalCategory: 'Battery Issue', finalDepartment: 'Technical Support', reviewedBy: '', notes: '' });
      loadComplaints();
    } catch (err) {
      Swal.fire('Error', err.message || 'Failed to apply manual review decision', 'error');
    }
  };

  const handleDismissAsIrrelevant = async () => {
    if (!manualReviewModal.complaint) return;
    const cid = manualReviewModal.complaint.id;
    try {
      await complaintService.manualReviewDecision(cid, {
        final_category: 'Irrelevant or Unclear',
        final_department: null,
        reviewed_by: user?.name || 'Reviewer'
      });

      Swal.fire({
        title: 'Review Dismissed / Closed',
        html: `
          <div style="text-align: left; font-size: 13px; color: #334155; line-height: 1.6;">
            <p><strong>Complaint ID:</strong> <span style="font-family: monospace; color: #2563eb;">${cid}</span></p>
            <p><strong>Decision:</strong> Confirmed Non-Complaint / Irrelevant.</p>
            <p><strong>Department:</strong> <strong style="color: #dc2626;">NONE (Not Dispatched)</strong></p>
            <p><strong>Status:</strong> <span style="color: #16a34a; font-weight: 600;">Resolved</span></p>
          </div>
        `,
        icon: 'info'
      });

      setManualReviewModal({ open: false, complaint: null, finalCategory: 'Battery Issue', finalDepartment: 'Technical Support', reviewedBy: '', notes: '' });
      loadComplaints();
    } catch (err) {
      Swal.fire('Error', err.message || 'Failed to dismiss review', 'error');
    }
  };

  const getPriorityBadge = (priority) => {
    const colors = { High: 'badge-high', Medium: 'badge-medium', Low: 'badge-low' };
    return <span className={`px-2 py-0.5 rounded text-xs font-semibold ${colors[priority] || 'bg-gray-500 text-white'}`}>{priority}</span>;
  };

  const getStatusBadge = (status) => {
    if (status === 'Needs Manual Review') {
      return (
        <span className="px-2 py-0.5 rounded text-xs font-bold bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-700 flex items-center gap-1">
          <AlertCircle size={11} /> Needs Manual Review
        </span>
      );
    }
    if (status === 'Assigned') {
      return <span className="px-2 py-0.5 rounded text-xs font-semibold bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300">Assigned</span>;
    }
    const colors = { 
      Pending: 'badge-pending', 
      'In Progress': 'badge-progress', 
      Progress: 'badge-progress',
      Resolved: 'badge-resolved' 
    };
    return <span className={`px-2 py-0.5 rounded text-xs font-semibold ${colors[status] || 'bg-gray-500 text-white'}`}>{status}</span>;
  };

  // Official Departments List (Section 7 & 17)
  const availableDepartments = isDepartmentScoped
    ? [user?.department || 'QA Team']
    : [
        'All', 
        'Technical Support', 
        'Order & Logistics', 
        'Product Quality & Warranty', 
        'Customer Service & Returns', 
        'Needs Manual Review'
      ];

  // Helper to determine if a complaint needs manual review / triage
  const isNeedsReview = (c) => {
    return !c.department || 
           c.department === 'Manual Review' || 
           c.department === 'Needs Review' ||
           c.status === 'Needs Manual Review' || 
           c.status === 'Manual Review Required' || 
           (c.category || '') === 'Needs Review' || 
           (c.category || '') === 'Irrelevant or Unclear';
  };

  // Check department compatibility taking aliases into account
  const isDepartmentMatch = (complaintDept, filterDept) => {
    if (isDepartmentScoped) {
      const myDept = (user?.department || 'QA Team').toLowerCase().trim();
      const cDept = (complaintDept || '').toLowerCase().trim();
      return cDept === myDept || (myDept === 'qa team' && (cDept === 'qa' || cDept === 'quality assurance'));
    }
    if (!filterDept || filterDept === 'All') return true;
    if (filterDept === 'Needs Manual Review' || filterDept === 'Manual Review') {
      return !complaintDept || complaintDept === 'Manual Review' || complaintDept === 'Needs Review';
    }
    const cDept = (complaintDept || '').toLowerCase().trim();
    const fDept = filterDept.toLowerCase().trim();
    if (cDept === fDept) return true;

    const groups = {
      'technical support': ['technical support', 'it support', 'it'],
      'order & logistics': ['order & logistics', 'order / delivery team', 'logistics', 'fulfillment', 'delivery', 'packaging'],
      'product quality & warranty': ['product quality & warranty', 'product support', 'qa team', 'qa', 'quality assurance', 'service', 'warranty'],
      'customer service & returns': ['customer service & returns', 'returns', 'customer service', 'service'],
      'order / delivery team': ['order & logistics', 'order / delivery team', 'logistics', 'fulfillment', 'returns', 'delivery'],
      'product support': ['product quality & warranty', 'product support', 'service'],
      'qa team': ['qa team', 'qa', 'quality assurance', 'product quality & warranty'],
      'logistics': ['logistics', 'order & logistics', 'order / delivery team'],
      'fulfillment': ['fulfillment', 'order & logistics', 'order / delivery team'],
      'returns': ['returns', 'customer service & returns', 'order & logistics', 'order / delivery team'],
      'service': ['service', 'product quality & warranty', 'customer service & returns', 'product support'],
      'it support': ['it support', 'technical support', 'it'],
      'operations': [
        'technical support', 'order & logistics', 'product quality & warranty',
        'customer service & returns', 'product support', 'order / delivery team',
        'qa team', 'logistics', 'fulfillment', 'returns', 'service', 'operations'
      ],
    };

    const targetGroup = groups[fDept];
    if (targetGroup && targetGroup.includes(cDept)) return true;

    const sourceGroup = groups[cDept];
    if (sourceGroup && sourceGroup.includes(fDept)) return true;

    return false;
  };

  // Filter complaints in memory
  const filteredComplaints = complaints.filter(c => {
    const s = search.toLowerCase().trim();
    const matchesSearch = !s || (
      (c.title || '').toLowerCase().includes(s) ||
      (c.id || '').toLowerCase().includes(s) ||
      (c.ticketId || '').toLowerCase().includes(s) ||
      (c.ticket_id || '').toLowerCase().includes(s) ||
      (c.user || '').toLowerCase().includes(s) ||
      (c.userName || '').toLowerCase().includes(s) ||
      (c.customerName || '').toLowerCase().includes(s) ||
      (c.customerEmail || '').toLowerCase().includes(s) ||
      (c.productName || '').toLowerCase().includes(s) ||
      (c.orderId || '').toLowerCase().includes(s) ||
      (c.source || '').toLowerCase().includes(s) ||
      (c.category || '').toLowerCase().includes(s) ||
      (c.description || '').toLowerCase().includes(s) ||
      (c.reviewText || '').toLowerCase().includes(s)
    );
    const matchesStatus = statusFilter === 'All' || (c.status || '').toLowerCase() === statusFilter.toLowerCase();
    const matchesPriority = priorityFilter === 'All' || (c.priority || '').toLowerCase() === priorityFilter.toLowerCase();
    const matchesSource = sourceFilter === 'All' || (c.source || 'Solvex Web').toLowerCase() === sourceFilter.toLowerCase();

    let matchesDept = true;
    if (isDepartmentScoped) {
      matchesDept = isDepartmentMatch(c.department, user?.department || 'QA Team');
    } else if (selectedDepartment === 'All') {
      matchesDept = true;
    } else if (selectedDepartment === 'Needs Manual Review') {
      matchesDept = isNeedsReview(c);
    } else if (selectedDepartment) {
      matchesDept = isDepartmentMatch(c.department, selectedDepartment);
    }

    // When explicitly searching by ID or keyword, allow search results across complaints for general admins, but stay scoped for department admins
    const deptPass = isDepartmentScoped ? matchesDept : (s ? true : matchesDept);

    return matchesSearch && matchesStatus && matchesPriority && deptPass && matchesSource;
  });

  const manualReviewCount = complaints.filter(c => isNeedsReview(c)).length;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-[var(--text-primary)]">Department Complaint Dashboards</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-500 border border-blue-500/20 flex items-center gap-1">
              <Building2 size={12} />
              {isDepartmentScoped ? user.department : (selectedDepartment === 'All' ? 'All Departments' : selectedDepartment)}
            </span>
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Section 17: LightGBM classifies review &rarr; Backend routes to Technical Support, Order & Logistics, Product Quality & Warranty, Customer Service & Returns, or Needs Review.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* Department Selector */}
          {isDepartmentScoped ? (
            <div className="flex items-center gap-1.5 bg-[var(--bg-card,#1e293b)] px-3 py-1.5 rounded-lg border border-blue-500/30 shadow-xs">
              <Building2 size={15} className="text-blue-400 flex-shrink-0" />
              <span className="text-xs font-semibold text-[var(--text-primary)]">{user.department}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-400 font-bold uppercase tracking-wider">
                Department Scoped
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
                    {dept === 'All' ? '🏢 All Complaints' : dept === 'Needs Manual Review' ? `⚡ Needs Manual Review (${manualReviewCount})` : `🏢 ${dept}`}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button 
            className="btn btn-secondary flex items-center gap-1.5 text-xs py-1.5 px-3 bg-purple-600/15 text-purple-400 hover:bg-purple-600/25 border border-purple-500/30 transition-all" 
            onClick={handleSyncSmartShop}
            disabled={isSyncing}
            title="Poll and import customer complaints from SmartShop product store"
          >
            <RefreshCw size={13} className={isSyncing ? "animate-spin" : ""} />
            <span>{isSyncing ? "Syncing..." : "Sync SmartShop"}</span>
          </button>
          <button className="btn btn-secondary flex items-center gap-1.5 text-xs py-1.5 px-3" onClick={() => complaintService.exportCSV(filteredComplaints)}>
            <FileText size={15} /> Export CSV
          </button>
          <button className="btn btn-secondary flex items-center gap-1.5 text-xs py-1.5 px-3" onClick={() => complaintService.exportPDF(filteredComplaints)}>
            <Download size={15} /> Export PDF
          </button>
        </div>
      </div>

      {/* Department Tabs Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {availableDepartments.map(dept => {
          const count = dept === 'All' 
            ? complaints.length 
            : dept === 'Needs Manual Review'
              ? manualReviewCount
              : complaints.filter(c => isDepartmentMatch(c.department, dept)).length;

          const isActive = selectedDepartment === dept;
          const isManual = dept === 'Needs Manual Review';

          return (
            <button
              key={dept}
              onClick={() => setSelectedDepartment(dept)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
                isActive
                  ? (isManual ? 'bg-amber-600 text-white shadow-md shadow-amber-600/20' : 'bg-blue-600 text-white shadow-md shadow-blue-500/20')
                  : 'bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] border border-[var(--border-color)]'
              }`}
            >
              <span>{dept === 'All' ? 'All Complaints' : dept}</span>
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                isActive 
                  ? 'bg-white/20 text-white' 
                  : (isManual && count > 0 ? 'bg-amber-500/20 text-amber-500' : 'bg-[var(--bg-secondary)] text-[var(--text-muted)]')
              }`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: 'Total In View', count: filteredComplaints.length, color: 'text-blue-500' },
          { label: 'Manual Review Queue', count: manualReviewCount, color: 'text-amber-500' },
          { label: 'Pending', count: filteredComplaints.filter(c => (c.status || '').toLowerCase() === 'pending').length, color: 'text-sky-500' },
          { label: 'In Progress / Assigned', count: filteredComplaints.filter(c => ['in progress', 'progress', 'assigned'].includes((c.status || '').toLowerCase())).length, color: 'text-purple-500' },
          { label: 'Resolved', count: filteredComplaints.filter(c => (c.status || '').toLowerCase() === 'resolved').length, color: 'text-emerald-500' }
        ].map((stat, i) => (
          <div key={i} className="glass p-3.5 rounded-xl flex flex-col justify-center items-center border border-[var(--glass-border)]">
            <span className="text-[var(--text-muted)] text-[11px] font-medium uppercase tracking-wider">{stat.label}</span>
            <span className={`text-xl font-bold mt-1 ${stat.color}`}>
              {stat.count}
            </span>
          </div>
        ))}
      </div>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-3 bg-[var(--glass-bg)] p-3 rounded-xl border border-[var(--glass-border)]">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={16} />
          <input 
            type="text" 
            placeholder="Search by ID, review text, customer, or product..." 
            className="form-input pl-9 w-full bg-transparent border-[var(--border-color)] text-[var(--text-primary)] text-xs h-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select 
            value={statusFilter} 
            onChange={(e) => setStatusFilter(e.target.value)}
            className="form-input bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-primary)] py-1.5 px-2.5 rounded-lg text-xs"
          >
            <option value="All">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Needs Manual Review">Needs Manual Review</option>
            <option value="Assigned">Assigned</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
          </select>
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
          <select 
            value={sourceFilter} 
            onChange={(e) => setSourceFilter(e.target.value)}
            className="form-input bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-primary)] py-1.5 px-2.5 rounded-lg text-xs font-medium"
          >
            <option value="All">🌐 All Sources</option>
            <option value="SmartShop">🛍️ SmartShop</option>
            <option value="Solvex Web">🌐 Solvex Web</option>
          </select>
        </div>
      </div>

      {/* Complaints Table */}
      <div className="glass rounded-xl border border-[var(--glass-border)] overflow-hidden shadow-xs">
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
                <th className="p-3">Source</th>
                <th className="p-3">Review Text</th>
                <th className="p-3">Product / Order</th>
                <th className="p-3">Category</th>
                <th className="p-3">Conf.</th>
                <th className="p-3">Department</th>
                <th className="p-3">Status</th>
                <th className="p-3">Date</th>
                <th className="p-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="11" className="text-center py-12 text-[var(--text-muted)] text-sm">
                    Loading complaints...
                  </td>
                </tr>
              ) : filteredComplaints.length === 0 ? (
                <tr>
                  <td colSpan="11" className="text-center py-12 text-[var(--text-muted)] text-sm">
                    No complaints found matching the criteria.
                  </td>
                </tr>
              ) : (
                filteredComplaints.map(complaint => {
                  const isUnclear = complaint.status === 'Needs Manual Review' || complaint.status === 'Manual Review Required' || complaint.category === 'Needs Review' || complaint.category === 'Irrelevant or Unclear' || complaint.department === null;

                  return (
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
                      <td className="p-3 whitespace-nowrap">
                        {complaint.source === 'SmartShop' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-400 text-[10px] font-bold border border-purple-500/30">
                            <ShoppingBag size={11} />
                            SmartShop
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 text-[10px] font-medium border border-blue-500/20">
                            <Globe size={11} />
                            Solvex Web
                          </span>
                        )}
                      </td>
                      <td className="p-3 font-medium text-[var(--text-primary)] max-w-xs">
                        <div className="truncate font-medium" title={complaint.description || complaint.title}>
                          {complaint.description || complaint.title}
                        </div>
                        {(complaint.customerName || complaint.customerEmail) && (
                          <div className="text-[10px] text-[var(--text-muted)] truncate mt-0.5">
                            From: {complaint.customerName || 'Customer'} {complaint.customerEmail ? `• ${complaint.customerEmail}` : ''}
                          </div>
                        )}
                      </td>
                      <td className="p-3 text-[var(--text-secondary)] max-w-[140px]" title={complaint.productName || 'Product'}>
                        <div className="truncate font-semibold text-[var(--text-primary)]">{complaint.productName || 'Product'}</div>
                        {complaint.orderId && complaint.orderId !== 'N/A' && (
                          <div className="text-[10px] text-[var(--text-muted)] font-mono truncate">Order #{complaint.orderId}</div>
                        )}
                      </td>
                      <td className="p-3 text-[var(--text-secondary)] font-medium">
                        {complaint.category}
                      </td>
                      <td className="p-3 text-[var(--text-muted)] font-mono text-[11px]">
                        {complaint.confidence ? `${Math.round(complaint.confidence * 100)}%` : 'N/A'}
                      </td>
                      <td className="p-3">
                        {isUnclear ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-500/10 text-rose-500 text-[11px] font-bold border border-rose-500/20">
                            Needs Review
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 text-[11px] font-semibold border border-blue-500/20">
                            <Building2 size={11} />
                            {complaint.department}
                          </span>
                        )}
                      </td>
                      <td className="p-3">
                        {getStatusBadge(complaint.status)}
                      </td>
                      <td className="p-3 text-[var(--text-muted)] whitespace-nowrap">
                        {complaint.date || complaint.createdAt?.slice(0, 10) || 'N/A'}
                      </td>
                      <td className="p-3">
                        <div className="flex items-center justify-center gap-1.5">
                          {isUnclear && (
                            <button
                              title="Triage in Manual Review Queue"
                              className="px-2 py-1 rounded bg-amber-500/20 text-amber-500 hover:bg-amber-500/30 text-[11px] font-bold flex items-center gap-1 border border-amber-500/30 transition-all"
                              onClick={() => {
                                const initialCat = (complaint.category && complaint.category !== 'Irrelevant or Unclear' && complaint.category !== 'Needs Review') ? complaint.category : 'Battery Issue';
                                setManualReviewModal({
                                  open: true,
                                  complaint,
                                  finalCategory: initialCat,
                                  finalDepartment: DEPT_MAP[initialCat] || 'Technical Support',
                                  reviewedBy: user?.name || 'Lead Reviewer',
                                  notes: ''
                                });
                              }}
                            >
                              <AlertCircle size={12} />
                              <span>Route</span>
                            </button>
                          )}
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
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Section 11: Dedicated Manual Review Queue Modal */}
      <AnimatePresence>
        {manualReviewModal.open && manualReviewModal.complaint && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          >
            <motion.div 
              initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
              className="glass p-6 rounded-2xl w-full max-w-lg border border-[var(--glass-border)] shadow-2xl"
            >
              <div className="flex justify-between items-center pb-3 border-b border-[var(--border-color)] mb-4">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-500">
                    <AlertTriangle size={18} />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[var(--text-primary)]">
                      Manual Review Queue & Decision
                    </h3>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      Complaint ID: {manualReviewModal.complaint.id} &bull; Section 11 Workflow
                    </span>
                  </div>
                </div>
                <button onClick={() => setManualReviewModal({ open: false, complaint: null, finalCategory: 'Battery Issue', finalDepartment: 'Technical Support', reviewedBy: '', notes: '' })}>
                  <X size={18} className="text-[var(--text-muted)]" />
                </button>
              </div>

              <div className="space-y-4 text-xs">
                {/* Review Text */}
                <div className="p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)]">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1">
                    Submitted Review Text
                  </span>
                  <p className="text-[var(--text-primary)] italic leading-relaxed">
                    "{manualReviewModal.complaint.description || manualReviewModal.complaint.title}"
                  </p>
                </div>

                {/* Metadata Row */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-2.5 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)]">
                    <span className="text-[10px] font-semibold text-[var(--text-muted)] block">Customer & Order</span>
                    <span className="font-bold text-[var(--text-primary)] block truncate">{manualReviewModal.complaint.user || 'Customer'}</span>
                    <span className="font-mono text-[11px] text-blue-400">{manualReviewModal.complaint.orderId || 'ORD-7001'}</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)]">
                    <span className="text-[10px] font-semibold text-[var(--text-muted)] block">Purchased Product</span>
                    <span className="font-bold text-[var(--text-primary)] block truncate">{manualReviewModal.complaint.productName || 'Tech Product'}</span>
                    <span className="text-[11px] text-[var(--text-muted)]">{manualReviewModal.complaint.date || 'Recent'}</span>
                  </div>
                </div>

                {/* ML Prediction Snapshot */}
                <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">LightGBM Prediction:</span>
                    <span className="font-bold px-2 py-0.5 rounded bg-blue-500/20 text-blue-300">
                      {manualReviewModal.complaint.category} ({Math.round(manualReviewModal.complaint.confidence * 100)}%)
                    </span>
                  </div>
                  <span className="text-[11px] opacity-80 block mt-1">
                    Flagged for manual review because review was predicted as rejection class or confidence was below threshold.
                  </span>
                </div>

                {/* Human Manual Decision */}
                <div className="space-y-2 pt-1">
                  <label className="block font-bold text-[var(--text-primary)]">
                    1. Select Final Categorization (Manual Decision)
                  </label>
                  <select
                    value={manualReviewModal.finalCategory}
                    onChange={(e) => {
                      const newCat = e.target.value;
                      const newDept = DEPT_MAP[newCat] || 'Technical Support';
                      setManualReviewModal(prev => ({
                        ...prev,
                        finalCategory: newCat,
                        finalDepartment: newDept
                      }));
                    }}
                    className="form-input w-full bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-primary)] rounded-lg p-2.5 text-xs font-semibold"
                  >
                    <optgroup label="Technical Support">
                      <option value="Battery Issue">Battery Issue</option>
                      <option value="Charging Issue">Charging Issue</option>
                      <option value="Power Issue">Power Issue</option>
                      <option value="Performance Issue">Performance Issue</option>
                      <option value="Connectivity Issue">Connectivity Issue</option>
                      <option value="Software Issue">Software Issue</option>
                      <option value="Display Issue">Display Issue</option>
                      <option value="Audio Issue">Audio Issue</option>
                      <option value="Compatibility Issue">Compatibility Issue</option>
                      <option value="Feature Issue">Feature Issue</option>
                    </optgroup>
                    <optgroup label="Order & Logistics">
                      <option value="Delivery Issue">Delivery Issue</option>
                      <option value="Packaging Issue">Packaging Issue</option>
                      <option value="Missing Item">Missing Item</option>
                      <option value="Wrong Product">Wrong Product</option>
                    </optgroup>
                    <optgroup label="Product Quality & Warranty">
                      <option value="Physical Damage">Physical Damage</option>
                      <option value="Defective Product">Defective Product</option>
                      <option value="Build Quality Issue">Build Quality Issue</option>
                      <option value="Product Quality Issue">Product Quality Issue</option>
                      <option value="Warranty/Service Issue">Warranty/Service Issue</option>
                    </optgroup>
                    <optgroup label="Customer Service & Returns">
                      <option value="Return/Refund Issue">Return/Refund Issue</option>
                      <option value="Product Information Issue">Product Information Issue</option>
                    </optgroup>
                  </select>
                </div>

                {/* Destination Department Live Preview */}
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider block text-emerald-500/80">
                      Destination Department
                    </span>
                    <span className="font-extrabold text-sm text-emerald-400">
                      {manualReviewModal.finalDepartment}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-[11px] font-semibold bg-emerald-500/20 px-2.5 py-1 rounded-md">
                    <CheckCircle2 size={13} />
                    <span>Auto-Mapped</span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--border-color)]">
                  <button
                    type="button"
                    onClick={handleDismissAsIrrelevant}
                    className="px-3 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 border border-rose-500/30 text-xs font-bold flex items-center gap-1.5 transition-all"
                  >
                    <X size={14} />
                    <span>Dismiss as Irrelevant (Close)</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button 
                      className="btn btn-secondary text-xs py-2 px-3" 
                      onClick={() => setManualReviewModal({ open: false, complaint: null, finalCategory: 'Battery Issue', finalDepartment: 'Technical Support', reviewedBy: '', notes: '' })}
                    >
                      Cancel
                    </button>
                    <button 
                      className="btn btn-primary text-xs py-2 px-4 flex items-center gap-1.5" 
                      onClick={handleSaveManualDecision}
                    >
                      <span>Route to {manualReviewModal.finalDepartment}</span>
                      <ArrowRight size={13} />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* View Modal */}
      <AnimatePresence>
        {viewModal.open && viewModal.complaint && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          >
            <motion.div 
              initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
              className="glass p-6 rounded-2xl w-[500px] border border-[var(--glass-border)]"
            >
              <div className="flex justify-between items-center mb-4">
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-[var(--text-primary)]">Complaint Details</h3>
                  {viewModal.complaint.source === 'SmartShop' ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-400 text-[10px] font-bold border border-purple-500/30">
                      <ShoppingBag size={11} /> SmartShop
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 text-[10px] font-medium border border-blue-500/20">
                      <Globe size={11} /> Solvex Web
                    </span>
                  )}
                </div>
                <button onClick={() => setViewModal({ open: false, complaint: null })}>
                  <X size={18} className="text-[var(--text-muted)] hover:text-white" />
                </button>
              </div>
              <div className="space-y-3 text-xs">
                <div className="flex justify-between items-center p-2 rounded-lg bg-[var(--bg-secondary)]/50">
                  <div>
                    <span className="text-[var(--text-muted)] block text-[10px]">TICKET ID</span>
                    <span className="font-mono font-bold text-blue-500">{viewModal.complaint.id}</span>
                  </div>
                  {viewModal.complaint.orderId && viewModal.complaint.orderId !== 'N/A' && (
                    <div>
                      <span className="text-[var(--text-muted)] block text-[10px]">ORDER ID</span>
                      <span className="font-mono font-semibold text-[var(--text-primary)]">#{viewModal.complaint.orderId}</span>
                    </div>
                  )}
                  <div>
                    <span className="text-[var(--text-muted)] block text-[10px]">PRODUCT</span>
                    <span className="font-semibold text-[var(--text-primary)]">{viewModal.complaint.productName || 'General Product'}</span>
                  </div>
                </div>

                {(viewModal.complaint.customerName || viewModal.complaint.customerEmail) && (
                  <div className="p-2.5 rounded-lg bg-[var(--bg-secondary)]/40 border border-[var(--border-color)]">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1">Customer Information</span>
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-semibold text-[var(--text-primary)]">{viewModal.complaint.customerName || 'Customer'}</span>
                      <span className="text-[var(--text-muted)] font-mono">{viewModal.complaint.customerEmail || 'No email provided'}</span>
                    </div>
                  </div>
                )}

                <div>
                  <span className="font-semibold text-[var(--text-secondary)]">Review / Complaint Description:</span>
                  <p className="mt-1 p-3 bg-[var(--bg-secondary)] rounded-lg text-[var(--text-primary)] leading-relaxed">
                    {viewModal.complaint.description || viewModal.complaint.title}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2 p-2.5 rounded-lg bg-[var(--bg-secondary)]/30 border border-[var(--border-color)]">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-[var(--text-muted)] block">ML Category:</span>
                    <p className="text-[var(--text-primary)] font-semibold mt-0.5">{viewModal.complaint.category}</p>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase text-[var(--text-muted)] block">Confidence Score:</span>
                    <p className="text-[var(--text-primary)] font-semibold mt-0.5">
                      {viewModal.complaint.confidence ? `${Math.round(viewModal.complaint.confidence * 100)}%` : 'N/A'}
                    </p>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase text-[var(--text-muted)] block">Routed Department:</span>
                    <p className="text-[var(--text-primary)] font-semibold mt-0.5">{viewModal.complaint.department || 'NONE (Manual Review)'}</p>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase text-[var(--text-muted)] block">Status:</span>
                    <p className="text-[var(--text-primary)] font-semibold mt-0.5">{viewModal.complaint.status}</p>
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-4 border-t border-[var(--border-color)] mt-4">
                <button 
                  onClick={() => setViewModal({ open: false, complaint: null })} 
                  className="btn btn-secondary text-xs py-1.5 px-3"
                >
                  Close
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
                    Select Agent or Officer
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
                    <option value="Technical Support Specialist">Technical Support Specialist</option>
                    <option value="Product Support Lead">Product Support Lead</option>
                    <option value="Order & Logistics Coordinator">Order & Logistics Coordinator</option>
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
                    <option value="Needs Manual Review">Needs Manual Review</option>
                    <option value="Assigned">Assigned</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Resolved">Resolved</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                    Resolution Note (Optional)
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
