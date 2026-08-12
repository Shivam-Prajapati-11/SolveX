import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Filter, MoreVertical, Edit, UserX, UserCheck, Trash2, X, Mail, Phone, Briefcase } from 'lucide-react';
import Swal from 'sweetalert2';

const UserManagement = () => {
  const [users, setUsers] = useState([
    { id: 1, name: 'Alice Smith', email: 'alice@company.com', role: 'Admin', status: 'Active', department: 'IT', phone: '555-0101', filed: 2, resolved: 45 },
    { id: 2, name: 'Bob Jones', email: 'bob@company.com', role: 'Agent', status: 'Active', department: 'Facilities', phone: '555-0102', filed: 0, resolved: 28 },
    { id: 3, name: 'Charlie Brown', email: 'charlie@company.com', role: 'User', status: 'Suspended', department: 'Sales', phone: '555-0103', filed: 15, resolved: 0 },
    { id: 4, name: 'Diana Prince', email: 'diana@company.com', role: 'Agent', status: 'Active', department: 'HR', phone: '555-0104', filed: 1, resolved: 12 },
  ]);

  const [view, setView] = useState('grid');
  const [search, setSearch] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [roleFilter, setRoleFilter] = useState('All');

  const handleToggleStatus = (user) => {
    const action = user.status === 'Active' ? 'Suspend' : 'Activate';
    Swal.fire({
      title: `${action} User?`,
      text: `Are you sure you want to ${action.toLowerCase()} ${user.name}?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: `Yes, ${action}!`
    }).then((result) => {
      if (result.isConfirmed) {
        setUsers(users.map(u => u.id === user.id ? { ...u, status: user.status === 'Active' ? 'Suspended' : 'Active' } : u));
        Swal.fire('Updated!', `User has been ${action.toLowerCase()}d.`, 'success');
        if(selectedUser?.id === user.id) setSelectedUser({...selectedUser, status: user.status === 'Active' ? 'Suspended' : 'Active'});
      }
    });
  };

  const handleDelete = (id) => {
    Swal.fire({
      title: 'Delete User?',
      text: "This action cannot be undone.",
      icon: 'error',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Yes, delete!'
    }).then((result) => {
      if (result.isConfirmed) {
        setUsers(users.filter(u => u.id !== id));
        setSelectedUser(null);
        Swal.fire('Deleted!', 'User has been deleted.', 'success');
      }
    });
  };

  const getInitials = (name) => name.split(' ').map(n => n[0]).join('').substring(0, 2);

  const filteredUsers = users
    .filter(u => u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase()))
    .filter(u => roleFilter === 'All' ? true : u.role === roleFilter);

  return (
    <div className="p-6 space-y-6 relative h-full overflow-hidden">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">User Management</h1>
        <div className="flex gap-3">
            <select 
              className="form-input bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-primary)] rounded-md p-2"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            >
                <option value="All">All Roles</option>
                <option value="Admin">Admin</option>
                <option value="Agent">Agent</option>
                <option value="User">User</option>
            </select>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={16} />
              <input 
                type="text" 
                placeholder="Search users..." 
                className="form-input pl-9 bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-primary)] rounded-md p-2"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filteredUsers.map((user) => (
          <motion.div 
            key={user.id}
            layoutId={`card-${user.id}`}
            onClick={() => setSelectedUser(user)}
            className="glass p-5 rounded-xl border border-[var(--glass-border)] card-hover cursor-pointer flex flex-col items-center text-center relative"
          >
            <div className={`absolute top-4 right-4 w-3 h-3 rounded-full ${user.status === 'Active' ? 'bg-green-500' : 'bg-red-500'}`}></div>
            
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-xl font-bold mb-3">
              {getInitials(user.name)}
            </div>
            
            <h3 className="text-lg font-bold text-[var(--text-primary)]">{user.name}</h3>
            <p className="text-sm text-[var(--text-secondary)] mb-2">{user.email}</p>
            
            <span className="px-3 py-1 rounded-full text-xs font-medium bg-[var(--bg-secondary)] text-[var(--text-primary)] border border-[var(--border-color)] mb-4">
              {user.role}
            </span>
            
            <div className="flex gap-4 w-full border-t border-[var(--border-color)] pt-4 mt-auto">
              <div className="flex-1">
                <p className="text-xs text-[var(--text-muted)]">Filed</p>
                <p className="text-sm font-semibold text-[var(--text-primary)]">{user.filed}</p>
              </div>
              <div className="w-px bg-[var(--border-color)]"></div>
              <div className="flex-1">
                <p className="text-xs text-[var(--text-muted)]">Resolved</p>
                <p className="text-sm font-semibold text-[var(--text-primary)]">{user.resolved}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Side Panel Detail View */}
      <AnimatePresence>
        {selectedUser && (
          <>
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setSelectedUser(null)}
              className="absolute inset-0 bg-black/20 backdrop-blur-sm z-40"
            />
            <motion.div
              initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="absolute top-0 right-0 bottom-0 w-[400px] glass border-l border-[var(--glass-border)] shadow-2xl z-50 overflow-y-auto"
            >
              <div className="p-6">
                <div className="flex justify-between items-start mb-8">
                  <button onClick={() => setSelectedUser(null)} className="p-2 bg-[var(--bg-secondary)] rounded-full text-[var(--text-muted)] hover:text-[var(--text-primary)]">
                    <X size={20} />
                  </button>
                  <div className="flex gap-2">
                    <button className="p-2 bg-[var(--bg-secondary)] rounded-md text-blue-400 hover:bg-blue-500/20"><Edit size={16} /></button>
                    <button onClick={() => handleToggleStatus(selectedUser)} className="p-2 bg-[var(--bg-secondary)] rounded-md text-yellow-400 hover:bg-yellow-500/20">
                      {selectedUser.status === 'Active' ? <UserX size={16} /> : <UserCheck size={16} />}
                    </button>
                    <button onClick={() => handleDelete(selectedUser.id)} className="p-2 bg-[var(--bg-secondary)] rounded-md text-red-400 hover:bg-red-500/20"><Trash2 size={16} /></button>
                  </div>
                </div>

                <div className="flex flex-col items-center mb-8">
                  <div className="w-24 h-24 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-3xl font-bold mb-4 shadow-lg">
                    {getInitials(selectedUser.name)}
                  </div>
                  <h2 className="text-2xl font-bold text-[var(--text-primary)]">{selectedUser.name}</h2>
                  <div className="flex items-center gap-2 mt-2">
                    <span className="px-3 py-1 rounded-full text-xs font-medium bg-[var(--bg-secondary)] border border-[var(--border-color)]">{selectedUser.role}</span>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium`}
                      style={{
                        background: selectedUser.status === 'Active' ? 'var(--success-soft)' : 'var(--danger-soft)',
                        color: selectedUser.status === 'Active' ? 'var(--success)' : 'var(--danger)',
                      }}
                    >
                      {selectedUser.status}
                    </span>
                  </div>
                </div>

                <div className="space-y-6">
                  <div>
                    <h4 className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-3">Contact Info</h4>
                    <div className="space-y-3">
                      <div className="flex items-center gap-3 text-sm text-[var(--text-secondary)]">
                        <Mail size={16} className="text-[var(--text-muted)]" /> {selectedUser.email}
                      </div>
                      <div className="flex items-center gap-3 text-sm text-[var(--text-secondary)]">
                        <Phone size={16} className="text-[var(--text-muted)]" /> {selectedUser.phone}
                      </div>
                      <div className="flex items-center gap-3 text-sm text-[var(--text-secondary)]">
                        <Briefcase size={16} className="text-[var(--text-muted)]" /> {selectedUser.department}
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-3">Performance</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-[var(--bg-secondary)] p-4 rounded-lg text-center border border-[var(--border-color)]">
                        <p className="text-2xl font-bold text-[var(--text-primary)]">{selectedUser.filed}</p>
                        <p className="text-xs text-[var(--text-muted)] mt-1">Complaints Filed</p>
                      </div>
                      <div className="bg-[var(--bg-secondary)] p-4 rounded-lg text-center border border-[var(--border-color)]">
                        <p className="text-2xl font-bold text-green-400">{selectedUser.resolved}</p>
                        <p className="text-xs text-[var(--text-muted)] mt-1">Resolved</p>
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
