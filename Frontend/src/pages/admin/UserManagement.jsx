import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Filter, MoreVertical, Edit, UserX, UserCheck, Trash2, X, Mail, Phone, Briefcase, Users, Shield, CheckCircle, Clock, Loader2, RefreshCw } from 'lucide-react';
import Swal from 'sweetalert2';
import { userService } from '../../services/api';

const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [roleFilter, setRoleFilter] = useState('All');

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    setIsLoading(true);
    try {
      const data = await userService.getAll();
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
    .filter(u => (u.name || '').toLowerCase().includes(search.toLowerCase()) || (u.email || '').toLowerCase().includes(search.toLowerCase()))
    .filter(u => roleFilter === 'All' ? true : (u.role || '').toLowerCase() === roleFilter.toLowerCase());

  const activeCount = users.filter(u => (u.status || '').toLowerCase() === 'active').length;
  const adminCount = users.filter(u => (u.role || '').toLowerCase() === 'admin').length;
  const regularCount = users.filter(u => (u.role || '').toLowerCase() === 'user').length;

  return (
    <div className="p-6 space-y-6 relative h-full overflow-hidden">
      {/* Header and Controls */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">User Management</h1>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Real accounts registered in the database ({users.length} total)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={loadUsers}
            className="btn btn-secondary flex items-center gap-1.5 px-3 py-2 text-xs rounded-lg cursor-pointer"
            title="Reload users"
          >
            <RefreshCw size={14} className={isLoading ? 'spin' : ''} />
            Refresh
          </button>

          <select 
            className="bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-xs outline-none"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="All">All Roles ({users.length})</option>
            <option value="Admin">Admins ({adminCount})</option>
            <option value="User">Regular Users ({regularCount})</option>
          </select>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={15} />
            <input 
              type="text" 
              placeholder="Search by name or email..." 
              className="pl-9 pr-3 py-2 text-xs bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-lg outline-none w-56 md:w-64"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Summary Chips */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="glass p-3 rounded-xl border border-[var(--border-color)] flex items-center gap-3">
          <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400">
            <Users size={18} />
          </div>
          <div>
            <div className="text-xs text-[var(--text-muted)] font-medium">Total Registered</div>
            <div className="text-lg font-bold text-[var(--text-primary)]">{users.length}</div>
          </div>
        </div>

        <div className="glass p-3 rounded-xl border border-[var(--border-color)] flex items-center gap-3">
          <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
            <CheckCircle size={18} />
          </div>
          <div>
            <div className="text-xs text-[var(--text-muted)] font-medium">Active Users</div>
            <div className="text-lg font-bold text-[var(--text-primary)]">{activeCount}</div>
          </div>
        </div>

        <div className="glass p-3 rounded-xl border border-[var(--border-color)] flex items-center gap-3">
          <div className="p-2 rounded-lg bg-purple-500/10 text-purple-400">
            <Shield size={18} />
          </div>
          <div>
            <div className="text-xs text-[var(--text-muted)] font-medium">Admins</div>
            <div className="text-lg font-bold text-[var(--text-primary)]">{adminCount}</div>
          </div>
        </div>

        <div className="glass p-3 rounded-xl border border-[var(--border-color)] flex items-center gap-3">
          <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400">
            <Clock size={18} />
          </div>
          <div>
            <div className="text-xs text-[var(--text-muted)] font-medium">Suspended</div>
            <div className="text-lg font-bold text-[var(--text-primary)]">{users.length - activeCount}</div>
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
          <Users size={40} className="mx-auto mb-3 opacity-40" />
          <p className="font-semibold text-[var(--text-primary)]">No matching users found</p>
          <p className="text-xs mt-1">Try adjusting your search query or role filter.</p>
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
                className="glass p-5 rounded-xl border border-[var(--glass-border)] card-hover cursor-pointer flex flex-col items-center text-center relative"
              >
                <div className={`absolute top-4 right-4 w-2.5 h-2.5 rounded-full ${isActive ? 'bg-emerald-500 ring-2 ring-emerald-500/20' : 'bg-red-500 ring-2 ring-red-500/20'}`}></div>
                
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center text-white text-lg font-bold mb-3 shadow-md">
                  {getInitials(user.name)}
                </div>
                
                <h3 className="text-base font-bold text-[var(--text-primary)] truncate max-w-[200px]" title={user.name}>{user.name}</h3>
                <p className="text-xs text-[var(--text-secondary)] mb-3 truncate max-w-[220px]" title={user.email}>{user.email}</p>
                
                <div className="flex items-center gap-1.5 mb-4">
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                    isAdmin 
                      ? 'bg-purple-500/10 text-purple-400 border-purple-500/20' 
                      : 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                  }`}>
                    {user.role}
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
                    <button 
                      onClick={() => handleToggleStatus(selectedUser)} 
                      className="p-2 bg-[var(--bg-secondary)] rounded-lg text-amber-400 hover:bg-amber-500/20 cursor-pointer"
                      title={selectedUser.status === 'Active' ? 'Suspend Account' : 'Activate Account'}
                    >
                      {selectedUser.status === 'Active' ? <UserX size={16} /> : <UserCheck size={16} />}
                    </button>
                    <button 
                      onClick={() => handleDelete(selectedUser.id, selectedUser.name)} 
                      className="p-2 bg-[var(--bg-secondary)] rounded-lg text-red-400 hover:bg-red-500/20 cursor-pointer"
                      title="Delete User"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                <div className="flex flex-col items-center mb-6">
                  <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center text-white text-2xl font-bold mb-3 shadow-lg">
                    {getInitials(selectedUser.name)}
                  </div>
                  <h2 className="text-xl font-bold text-[var(--text-primary)] text-center">{selectedUser.name}</h2>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">{selectedUser.email}</p>
                  
                  <div className="flex items-center gap-2 mt-3">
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
                        <span>{selectedUser.department || 'General'}</span>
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
