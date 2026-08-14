import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, CheckCircle, AlertTriangle, Trash2, CheckCheck, Info } from 'lucide-react';
// import { useNotifications } from '../../context/NotificationContext'; 

export default function Notifications() {
  const [activeTab, setActiveTab] = useState('all');
  
  // Mock notifications
  const [notifications, setNotifications] = useState([
    { id: 1, type: 'info', title: 'Complaint Assigned', message: 'Your complaint CMP-101 has been assigned to John Doe.', time: '2 mins ago', read: false },
    { id: 2, type: 'success', title: 'Issue Resolved', message: 'Complaint CMP-102 has been marked as resolved by Facilities.', time: '1 hour ago', read: false },
    { id: 3, type: 'warning', title: 'Action Required', message: 'Please provide more details for CMP-103 regarding software error codes.', time: '1 day ago', read: true },
    { id: 4, type: 'info', title: 'System Maintenance', message: 'Scheduled maintenance will occur this weekend.', time: '2 days ago', read: true },
  ]);

  const unreadCount = notifications.filter(n => !n.read).length;

  const filteredNotifs = notifications.filter(n => {
    if (activeTab === 'unread') return !n.read;
    if (activeTab === 'read') return n.read;
    return true;
  });

  const getIcon = (type) => {
    if (type === 'success') return <CheckCircle className="mt-1" style={{ color: 'var(--success)' }} size={24} />;
    if (type === 'warning') return <AlertTriangle className="mt-1" style={{ color: 'var(--warning)' }} size={24} />;
    if (type === 'info') return <Info className="mt-1" style={{ color: 'var(--info)' }} size={24} />;
    return <Bell className="mt-1" style={{ color: 'var(--text-muted)' }} size={24} />;
  };

  const getBgStyle = (type, read) => {
    if (read) return 'glass opacity-75';
    if (type === 'success') return 'bg-[var(--success-soft)] border border-[var(--success)]/30';
    if (type === 'warning') return 'bg-[var(--warning-soft)] border border-[var(--warning)]/30';
    return 'bg-[var(--info-soft)] border border-[var(--info)]/30';
  };

  const markAllRead = () => {
    setNotifications(notifications.map(n => ({ ...n, read: true })));
  };

  const markRead = (id) => {
    setNotifications(notifications.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const deleteNotif = (id, e) => {
    e.stopPropagation();
    setNotifications(notifications.filter(n => n.id !== id));
  };

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <div className="flex justify-between items-end pb-4 border-b border-[var(--glass-border)]">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            Notifications 
            {unreadCount > 0 && (
              <span className="text-white text-sm font-medium px-2.5 py-0.5 rounded-full shadow-lg" style={{ background: 'var(--accent)', boxShadow: '0 10px 15px -3px rgba(79,70,229,0.3)' }}>
                {unreadCount} New
              </span>
            )}
          </h1>
          <p className="text-[var(--text-muted)] mt-1">Stay updated on your complaints</p>
        </div>
        <button onClick={markAllRead} disabled={unreadCount === 0} className="btn btn-secondary flex items-center gap-2 text-sm py-2 px-4 disabled:opacity-50">
          <CheckCheck size={16} /> Mark all as read
        </button>
      </div>

      <div className="flex gap-2">
        {['all', 'unread', 'read'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-5 py-2 capitalize transition-all rounded-full text-sm font-medium ${activeTab === tab ? 'bg-[var(--accent)] text-white shadow-md shadow-[var(--accent)]/20' : 'text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-1)]'}`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="space-y-4 pt-2">
        <AnimatePresence mode="popLayout">
          {filteredNotifs.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }} 
              animate={{ opacity: 1, scale: 1 }} 
              exit={{ opacity: 0, scale: 0.9 }}
              className="glass p-16 text-center rounded-2xl flex flex-col items-center justify-center border border-[var(--glass-border)]"
            >
              <div className="w-20 h-20 bg-black/20 rounded-full flex items-center justify-center mb-4">
                <Bell className="text-[var(--text-muted)]" size={32} />
              </div>
              <h3 className="text-xl font-medium mb-1">No notifications</h3>
              <p className="text-[var(--text-muted)]">You're all caught up! Check back later.</p>
            </motion.div>
          ) : (
            filteredNotifs.map((notif, index) => (
              <motion.div
                key={notif.id}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0, transition: { delay: index * 0.05 } }}
                exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.2 } }}
                onClick={() => markRead(notif.id)}
                className={`p-5 rounded-xl flex gap-4 items-start cursor-pointer transition-all hover:-translate-y-0.5 ${getBgStyle(notif.type, notif.read)}`}
              >
                <div>{getIcon(notif.type)}</div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start gap-4 mb-1">
                    <h4 className={`font-semibold truncate ${notif.read ? 'text-[var(--text-secondary)]' : 'text-[var(--text-1)]'}`}>
                      {notif.title}
                    </h4>
                    <span className="text-xs text-[var(--text-muted)] whitespace-nowrap">{notif.time}</span>
                  </div>
                  <p className={`text-sm ${notif.read ? 'text-[var(--text-muted)]' : 'text-[var(--text-secondary)]'}`}>
                    {notif.message}
                  </p>
                </div>
                
                <div className="flex flex-col items-end gap-3 ml-2">
                  {!notif.read ? (
                     <div className="w-2.5 h-2.5 bg-blue-500 rounded-full shadow-[0_0_8px_rgba(37,99,235,0.8)]"></div>
                  ) : (
                     <div className="w-2.5 h-2.5"></div> // placeholder
                  )}
                  <button 
                    onClick={(e) => deleteNotif(notif.id, e)} 
                    className="p-1.5 text-gray-500 hover:bg-red-500/20 hover:text-red-400 rounded-md transition-colors opacity-0 group-hover:opacity-100 sm:opacity-100"
                    title="Delete notification"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
