import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, Filter, MoreVertical, Edit, UserX, UserCheck, Trash2, X, 
  Mail, Phone, Briefcase, Users, Shield, CheckCircle, Clock, Loader2, 
  RefreshCw, Plus, UserPlus, Building2, Lock, Check, AlertCircle 
} from 'lucide-react';
import Swal from 'sweetalert2';
import { userService } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const DEPARTMENTS = [
  'All',
  'Registered Customers',
  'Technical Support',
  'Product Support',
  'Order / Delivery Team',
  'Manual Review',
  'General',
  'QA Team',
  'Logistics',
  'Fulfillment',
  'Returns',
  'Service',
  'IT Support',
  'Operations'
];

const DEPT_PASSWORDS = {
  'QA Team':    'qateampass123',
  Logistics:    'logisticspass123',
  Fulfillment:  'fulfillmentpass123',
  Returns:      'returnspass123',
  Service:      'servicepass123',
  'IT Support': 'itsupportpass123',
  Operations:   'operationspass123',
  General:      'generalpass123',
};

const UserManagement = () => {
  const { user } = useAuth();
  const isGeneralAdmin = Boolean(
    user?.email === 'admin@example.com' ||
    user?.adminType === 'GENERAL_ADMIN' ||
    user?.admin_type === 'GENERAL_ADMIN' ||
    user?.isGeneralAdmin ||
    user?.department === 'General' ||
    !user?.department
  );
  const isDepartmentScoped = !isGeneralAdmin;

  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [roleFilter, setRoleFilter] = useState('All');
  const [departmentFilter, setDepartmentFilter] = useState(
    isDepartmentScoped ? user.department : 'All'
  );
  
  // Modal for creating user / department admin
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    role: 'admin',
    department: isDepartmentScoped ? user.department : 'QA Team',
    password: DEPT_PASSWORDS[isDepartmentScoped ? user.department : 'QA Team'] || '',
    phone: '',
  });

  useEffect(() => {
    if (isDepartmentScoped && user?.department) {
      setDepartmentFilter(user.department);
      setFormData(prev => ({ ...prev, department: user.department }));
    }
  }, [user?.department, isDepartmentScoped]);

  useEffect(() => {
    loadUsers();
  }, [roleFilter, departmentFilter, isDepartmentScoped]);

  const loadUsers = async () => {
    setIsLoading(true);
    try {
      const activeDept = departmentFilter === 'All' 
        ? undefined 
        : departmentFilter === 'Registered Customers'
        ? 'registered customers'
        : (departmentFilter !== 'All' ? departmentFilter : (isDepartmentScoped ? user?.department : undefined));
      const data = await userService.getAll({
        role: roleFilter !== 'All' ? roleFilter : undefined,
        department: activeDept,
        search: search.trim() || undefined,
      });
      setUsers(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load users:', err);
      Swal.fire({
        icon: 'error',
        title: 'Failed to load users',
        text: 'Could not fetch user accounts from the server.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.email.trim()) {
      Swal.fire('Validation Error', 'Name and email are required.', 'error');
      return;
    }

    setCreating(true);
    try {
      const targetDept = isDepartmentScoped ? user.department : formData.department;
      const res = await userService.create({
        ...formData,
        department: targetDept,
      });
      Swal.fire({
        icon: 'success',
        title: 'Account Created!',
        text: res.message || `Successfully created ${targetDept} ${formData.role}!`,
        timer: 2000,
        showConfirmButton: false,
      });
      setCreateModalOpen(false);
      setFormData({
        name: '',
        email: '',
        role: 'admin',
        department: isDepartmentScoped ? user.department : 'QA Team',
        password: DEPT_PASSWORDS[isDepartmentScoped ? user.department : 'QA Team'] || '',
        phone: '',
      });
      loadUsers();
    } catch (err) {
      const msg = err.response?.data?.detail || err.message || 'Failed to create user';
      Swal.fire('Error', msg, 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleStatus = (user) => {
    const isCurrentlyActive = user.status?.toLowerCase() === 'active';
    const action = isCurrentlyActive ? 'Suspend' : 'Activate';
    const targetStatus = isCurrentlyActive ? 'suspended' : 'active';

    Swal.fire({
      title: `${action} User?`,
      text: `Are you sure you want to ${action.toLowerCase()} ${user.name}?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: `Yes, ${action}!`
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await userService.updateStatus(user.id, targetStatus);
          const updatedStatusFormatted = isCurrentlyActive ? 'Suspended' : 'Active';
          setUsers(users.map(u => u.id === user.id ? { ...u, status: updatedStatusFormatted } : u));
          if (selectedUser?.id === user.id) {
            setSelectedUser({ ...selectedUser, status: updatedStatusFormatted });
          }
          Swal.fire('Updated!', `User has been ${action.toLowerCase()}d.`, 'success');
        } catch (err) {
          Swal.fire('Error', err.message || 'Failed to update user status.', 'error');
        }
      }
    });
  };

  const handleDelete = (id, name) => {
    Swal.fire({
      title: 'Delete User?',
      text: `Are you sure you want to permanently delete ${name || 'this user'}? This action cannot be undone.`,
      icon: 'error',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Yes, delete!'
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await userService.delete(id);
          setUsers(users.filter(u => u.id !== id));
          if (selectedUser?.id === id) setSelectedUser(null);
          Swal.fire('Deleted!', 'User has been permanently removed.', 'success');
        } catch (err) {
          Swal.fire('Error', err.message || 'Failed to delete user.', 'error');
        }
      }
    });
  };

  const getInitials = (name) => {
    if (!name) return 'U';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.substring(0, 2).toUpperCase();
  };

  const filteredUsers = users
    .filter(u => {
      const matchSearch = !search || 
        (u.name || '').toLowerCase().includes(search.toLowerCase()) || 
        (u.email || '').toLowerCase().includes(search.toLowerCase()) ||
        (u.department || '').toLowerCase().includes(search.toLowerCase());
      const matchRole = roleFilter === 'All' || (u.role || '').toLowerCase() === roleFilter.toLowerCase();
      const matchDept = departmentFilter === 'All' 
        ? true 
        : departmentFilter === 'Registered Customers'
        ? ((u.role || '').toLowerCase() === 'user' || !u.department)
        : (u.department || '').toLowerCase() === departmentFilter.toLowerCase();
      return matchSearch && matchRole && matchDept;
    });

  const activeCount = users.filter(u => (u.status || '').toLowerCase() === 'active').length;
  const adminCount = users.filter(u => (u.role || '').toLowerCase() === 'admin').length;
  const regularCount = users.filter(u => (u.role || '').toLowerCase() === 'user').length;

  return (
    <div className="p-6 space-y-6 relative h-full overflow-hidden">
      {/* Header and Controls */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">User & Admin Management</h1>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Department-wise administrators and user accounts registered in the database ({users.length} total)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isGeneralAdmin && (
            <button
              onClick={() => setCreateModalOpen(true)}
              className="btn bg-gradient-to-r from-blue-600 to-purple-600 text-white flex items-center gap-1.5 px-3.5 py-2 text-xs rounded-lg cursor-pointer shadow-md hover:from-blue-700 hover:to-purple-700 font-semibold"
            >
              <UserPlus size={15} />
              <span>Create Department Admin</span>
            </button>
          )}

          <button
            onClick={loadUsers}
            className="btn btn-secondary flex items-center gap-1.5 px-3 py-2 text-xs rounded-lg cursor-pointer"
            title="Reload users"
          >
            <RefreshCw size={14} className={isLoading ? 'spin' : ''} />
            Refresh
          </button>

          <select 
            className="bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-lg px-2.5 py-2 text-xs outline-none cursor-pointer"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="All">All Roles ({users.length})</option>
            <option value="Admin">Admins ({adminCount})</option>
            <option value="User">Regular Users ({regularCount})</option>
          </select>

          {isDepartmentScoped ? (
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-[var(--bg-secondary)] rounded-lg border border-blue-500/30">
              <Building2 size={14} className="text-blue-400" />
              <span className="text-xs font-semibold text-[var(--text-primary)]">{user.department}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-400 font-bold uppercase tracking-wider">
                Restricted
              </span>
            </div>
          ) : (
            <select 
              className="bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-lg px-2.5 py-2 text-xs outline-none cursor-pointer"
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
            >
              {DEPARTMENTS.map(dept => (
                <option key={dept} value={dept}>
                  {dept === 'All' ? 'All Departments' : dept}
                </option>
              ))}
            </select>
          )}

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={15} />
            <input 
              type="text" 
              placeholder="Search name, email, dept..." 
              className="pl-9 pr-3 py-2 text-xs bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-lg outline-none w-52 md:w-60"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Department Quick Filter Tabs */}
      <div className="glass p-3 rounded-xl border border-[var(--border-color)] flex items-center gap-2 overflow-x-auto custom-scrollbar">
        <Building2 size={16} className="text-blue-500 flex-shrink-0 ml-1" />
        <span className="text-xs font-semibold text-[var(--text-secondary)] flex-shrink-0">Department:</span>
        <div className="flex items-center gap-1.5 flex-nowrap">
          {(isDepartmentScoped ? ['All', 'Registered Customers', user.department] : DEPARTMENTS).map(dept => {
            const isSelected = departmentFilter === dept;
            const deptCount = dept === 'All' 
              ? users.length 
              : dept === 'Registered Customers'
              ? users.filter(u => (u.role || '').toLowerCase() === 'user' || !u.department).length
              : users.filter(u => (u.department || '').toLowerCase() === dept.toLowerCase()).length;
            return (
              <button
                key={dept}
                onClick={() => setDepartmentFilter(dept)}
                className={`px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
                  isSelected 
                    ? 'bg-blue-600 text-white shadow-sm font-semibold' 
                    : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] border border-[var(--border-color)]'
                }`}
              >
                <span>{dept}</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${isSelected ? 'bg-blue-800 text-white' : 'bg-black/10 text-[var(--text-muted)]'}`}>
                  {deptCount}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Summary Chips */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="glass p-3 rounded-xl border border-[var(--border-color)] flex items-center gap-3">
          <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400">
            <Users size={18} />
          </div>
          <div>
            <div className="text-xs text-[var(--text-muted)] font-medium">Total Accounts</div>
            <div className="text-lg font-bold text-[var(--text-primary)]">{users.length}</div>
          </div>
        </div>

        <div className="glass p-3 rounded-xl border border-[var(--border-color)] flex items-center gap-3">
          <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
            <Users size={18} />
          </div>
          <div>
            <div className="text-xs text-[var(--text-muted)] font-medium">Registered Customers</div>
            <div className="text-lg font-bold text-[var(--text-primary)]">{regularCount}</div>
          </div>
        </div>

        <div className="glass p-3 rounded-xl border border-[var(--border-color)] flex items-center gap-3">
          <div className="p-2 rounded-lg bg-purple-500/10 text-purple-400">
            <Shield size={18} />
          </div>
          <div>
            <div className="text-xs text-[var(--text-muted)] font-medium">Department Admins</div>
            <div className="text-lg font-bold text-[var(--text-primary)]">{adminCount}</div>
          </div>
        </div>

        <div className="glass p-3 rounded-xl border border-[var(--border-color)] flex items-center gap-3">
          <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400">
            <CheckCircle size={18} />
          </div>
          <div>
            <div className="text-xs text-[var(--text-muted)] font-medium">Active Accounts</div>
            <div className="text-lg font-bold text-[var(--text-primary)]">{activeCount}</div>
          </div>
        </div>
      </div>

      {/* Users Grid */}
      {isLoading ? (
        <div className="p-16 flex flex-col items-center justify-center text-[var(--text-muted)] gap-3">
          <Loader2 size={32} className="spin text-blue-500" />
          <span className="text-sm">Loading verified user accounts from database...</span>
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="glass p-12 rounded-xl text-center text-[var(--text-muted)] border border-[var(--border-color)]">
          <Users size={40} className="mx-auto mb-3 opacity-40 text-blue-500" />
          <p className="font-semibold text-[var(--text-primary)]">No matching users found</p>
          <p className="text-xs mt-1">Try switching department filter or click "Create Department Admin" to add one.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredUsers.map((user) => {
            const isActive = (user.status || '').toLowerCase() === 'active';
            const isAdmin = (user.role || '').toLowerCase() === 'admin';
            return (
              <motion.div 
                key={user.id}
                layoutId={`card-${user.id}`}
                onClick={() => setSelectedUser(user)}
                className="glass p-5 rounded-xl border border-[var(--glass-border)] card-hover cursor-pointer flex flex-col items-center text-center relative group"
              >
                <div className={`absolute top-4 right-4 w-2.5 h-2.5 rounded-full ${isActive ? 'bg-emerald-500 ring-2 ring-emerald-500/20' : 'bg-red-500 ring-2 ring-red-500/20'}`} title={user.status}></div>
                
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center text-white text-lg font-bold mb-3 shadow-md group-hover:scale-105 transition-transform">
                  {getInitials(user.name)}
                </div>
                
                <h3 className="text-base font-bold text-[var(--text-primary)] truncate max-w-[200px]" title={user.name}>{user.name}</h3>
                <p className="text-xs text-[var(--text-secondary)] mb-2.5 truncate max-w-[220px]" title={user.email}>{user.email}</p>
                
                {/* Department Badge */}
                {user.department ? (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20 mb-3">
                    <Building2 size={12} />
                    <span>{user.department}</span>
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-[var(--text-muted)] bg-[var(--bg-subtle)] border border-[var(--border)] mb-3">
                    <span>No Department</span>
                  </div>
                )}

                <div className="flex items-center gap-1.5 mb-4">
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                    isAdmin 
                      ? 'bg-purple-500/10 text-purple-400 border-purple-500/20' 
                      : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                  }`}>
                    {isAdmin ? 'Department Admin' : 'Regular User'}
                  </span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                    isActive ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
                  }`}>
                    {user.status}
                  </span>
                </div>
                
                <div className="flex gap-4 w-full border-t border-[var(--border-color)] pt-3 mt-auto">
                  <div className="flex-1">
                    <p className="text-[11px] text-[var(--text-muted)]">Filed</p>
                    <p className="text-sm font-bold text-[var(--text-primary)]">{user.filed ?? 0}</p>
                  </div>
                  <div className="w-px bg-[var(--border-color)]"></div>
                  <div className="flex-1">
                    <p className="text-[11px] text-[var(--text-muted)]">Resolved</p>
                    <p className="text-sm font-bold text-emerald-400">{user.resolved ?? 0}</p>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Create Department Admin / User Modal */}
      <AnimatePresence>
        {createModalOpen && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          >
            <motion.div 
              initial={{ scale: 0.95 }} 
              animate={{ scale: 1 }} 
              exit={{ scale: 0.95 }}
              className="glass w-full max-w-md p-6 rounded-2xl border border-[var(--glass-border)] shadow-2xl relative"
            >
              <div className="flex justify-between items-center mb-5 pb-3 border-b border-[var(--border-color)]">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-blue-500/10 text-blue-500">
                    <UserPlus size={20} />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-[var(--text-primary)]">Create Department Admin</h2>
                    <p className="text-xs text-[var(--text-muted)]">Provision a new administrator scoped to a department</p>
                  </div>
                </div>
                <button 
                  onClick={() => setCreateModalOpen(false)} 
                  className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]"
                >
                  <X size={18}/>
                </button>
              </div>

              <form onSubmit={handleCreateUser} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Full Name *</label>
                  <input 
                    type="text" 
                    required
                    value={formData.name} 
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. QA Manager"
                    className="w-full bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-lg p-2.5 text-xs outline-none" 
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Email Address *</label>
                  <input 
                    type="email" 
                    required
                    value={formData.email} 
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    placeholder="e.g. admin.qa@example.com"
                    className="w-full bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-lg p-2.5 text-xs outline-none" 
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Department *</label>
                    {isDepartmentScoped ? (
                      <div className="w-full bg-[var(--bg-secondary)] border border-blue-500/30 text-[var(--text-primary)] rounded-lg p-2.5 text-xs flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <Building2 size={13} className="text-blue-400" />
                          <span className="font-semibold">{user.department}</span>
                        </div>
                        <span className="text-[10px] bg-blue-500/20 text-blue-400 font-bold px-1.5 py-0.5 rounded uppercase">Restricted</span>
                      </div>
                    ) : (
                      <select 
                        value={formData.department} 
                        onChange={e => setFormData({ ...formData, department: e.target.value })}
                        className="w-full bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-lg p-2.5 text-xs outline-none cursor-pointer"
                      >
                        {DEPARTMENTS.filter(d => d !== 'All').map(dept => (
                          <option key={dept} value={dept}>{dept}</option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Role *</label>
                    <select 
                      value={formData.role} 
                      onChange={e => setFormData({ ...formData, role: e.target.value })}
                      className="w-full bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-lg p-2.5 text-xs outline-none cursor-pointer"
                    >
                      <option value="admin">Admin</option>
                      <option value="user">Regular User</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Password</label>
                    <input 
                      type="text" 
                      value={formData.password} 
                      onChange={e => setFormData({ ...formData, password: e.target.value })}
                      placeholder="admin123"
                      className="w-full bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-lg p-2.5 text-xs outline-none font-mono" 
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Phone (Optional)</label>
                    <input 
                      type="text" 
                      value={formData.phone} 
                      onChange={e => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="+1 (555) 0123"
                      className="w-full bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-lg p-2.5 text-xs outline-none" 
                    />
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-blue-500/10 border border-blue-500/20 text-[11px] text-blue-400 flex items-start gap-2">
                  <Shield size={14} className="flex-shrink-0 mt-0.5" />
                  <span>Admins will automatically be assigned to the selected department dashboard and complaints filter.</span>
                </div>

                <div className="flex justify-end gap-3 pt-3 border-t border-[var(--border-color)]">
                  <button 
                    type="button"
                    onClick={() => setCreateModalOpen(false)} 
                    className="btn btn-secondary text-xs px-4 py-2"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    disabled={creating}
                    className="btn bg-gradient-to-r from-blue-600 to-purple-600 text-white text-xs px-4 py-2 rounded-lg font-semibold flex items-center gap-1.5"
                  >
                    {creating ? <Loader2 size={14} className="spin" /> : <Check size={14} />}
                    <span>{creating ? 'Creating...' : 'Create Account'}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Side Panel Detail View */}
      <AnimatePresence>
        {selectedUser && (
          <>
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setSelectedUser(null)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm z-40"
            />
            <motion.div
              initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="absolute top-0 right-0 bottom-0 w-full sm:w-[420px] glass border-l border-[var(--glass-border)] shadow-2xl z-50 overflow-y-auto"
              style={{ backgroundColor: 'var(--bg-card, #1e293b)' }}
            >
              <div className="p-6">
                <div className="flex justify-between items-start mb-6">
                  <button 
                    onClick={() => setSelectedUser(null)} 
                    className="p-2 bg-[var(--bg-secondary)] rounded-full text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <X size={18} />
                  </button>
                  <div className="flex gap-2">
                    {(() => {
                      const targetIsAdmin = (selectedUser.role || '').toLowerCase() === 'admin';
                      const canModify = isGeneralAdmin || (!targetIsAdmin && (selectedUser.department || '').toLowerCase() === (user?.department || '').toLowerCase());
                      if (!canModify || selectedUser.email === 'admin@example.com') return null;
                      return (
                        <>
                          <button 
                            onClick={() => handleToggleStatus(selectedUser)} 
                            className="p-2 bg-[var(--bg-secondary)] rounded-lg text-amber-400 hover:bg-amber-500/20 cursor-pointer"
                            title={selectedUser.status === 'Active' ? 'Suspend Account' : 'Activate Account'}
                          >
                            {selectedUser.status === 'Active' ? <UserX size={16} /> : <UserCheck size={16} />}
                          </button>
                          {selectedUser.id !== user?.id && (
                            <button 
                              onClick={() => handleDelete(selectedUser.id, selectedUser.name)} 
                              className="p-2 bg-[var(--bg-secondary)] rounded-lg text-red-400 hover:bg-red-500/20 cursor-pointer"
                              title="Delete User"
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                        </>
                      );
                    })()}
                  </div>
                </div>

                <div className="flex flex-col items-center mb-6">
                  <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center text-white text-2xl font-bold mb-3 shadow-lg">
                    {getInitials(selectedUser.name)}
                  </div>
                  <h2 className="text-xl font-bold text-[var(--text-primary)] text-center">{selectedUser.name}</h2>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">{selectedUser.email}</p>
                  
                  <div className="flex items-center gap-2 mt-3">
                    {selectedUser.department ? (
                      <span className="px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center gap-1">
                        <Building2 size={12} />
                        {selectedUser.department}
                      </span>
                    ) : (
                      <span className="px-3 py-1 rounded-full text-xs font-medium text-[var(--text-muted)] bg-[var(--bg-subtle)] border border-[var(--border)]">
                        No Department
                      </span>
                    )}
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)]">
                      {selectedUser.role}
                    </span>
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                      selectedUser.status === 'Active' 
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                        : 'bg-red-500/10 text-red-400 border-red-500/20'
                    }`}>
                      {selectedUser.status}
                    </span>
                  </div>
                </div>

                <div className="space-y-5">
                  <div className="p-4 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)]">
                    <h4 className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider mb-3">Contact Information</h4>
                    <div className="space-y-2.5 text-xs text-[var(--text-secondary)]">
                      <div className="flex items-center gap-3">
                        <Mail size={15} className="text-blue-400 flex-shrink-0" />
                        <span className="truncate">{selectedUser.email || 'N/A'}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <Phone size={15} className="text-emerald-400 flex-shrink-0" />
                        <span>{selectedUser.phone || 'N/A'}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <Briefcase size={15} className="text-purple-400 flex-shrink-0" />
                        <span>Department: <strong>{selectedUser.department || 'None (General User)'}</strong></span>
                      </div>
                      <div className="flex items-center gap-3">
                        <Clock size={15} className="text-amber-400 flex-shrink-0" />
                        <span>Registered: {selectedUser.createdAt ? new Date(selectedUser.createdAt).toLocaleDateString() : 'N/A'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)]">
                    <h4 className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider mb-3">Complaints Activity</h4>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-[var(--bg-tertiary,rgba(255,255,255,0.05))] p-3 rounded-lg text-center border border-[var(--border-color)]">
                        <p className="text-xl font-bold text-[var(--text-primary)]">{selectedUser.filed ?? 0}</p>
                        <p className="text-[11px] text-[var(--text-muted)] mt-0.5">Complaints Filed</p>
                      </div>
                      <div className="bg-[var(--bg-tertiary,rgba(255,255,255,0.05))] p-3 rounded-lg text-center border border-[var(--border-color)]">
                        <p className="text-xl font-bold text-emerald-400">{selectedUser.resolved ?? 0}</p>
                        <p className="text-[11px] text-[var(--text-muted)] mt-0.5">Resolved</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

export default UserManagement;
