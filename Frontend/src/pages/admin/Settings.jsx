import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Swal from 'sweetalert2';
import { 
  Save, Bell, Shield, Brain, Database, Settings as SettingsIcon, 
  Download, RefreshCw, Send, CheckCircle2, AlertTriangle, Info, Megaphone,
  Trash2, CheckCheck, Search, Filter, CheckCircle
} from 'lucide-react';
import { settingsService, notificationService } from '../../services/api';

const ToggleSwitch = ({ enabled, onChange }) => (
  <button
    type="button"
    onClick={onChange}
    className="relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none"
    style={{ background: enabled ? 'var(--accent)' : 'var(--border-strong)' }}
  >
    <span
      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
        enabled ? 'translate-x-5' : 'translate-x-0'
      }`}
    />
  </button>
);

export default function Settings() {
  const [activeTab, setActiveTab] = useState('general');
  const [isSaving, setIsSaving] = useState(false);
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [isBroadcasting, setIsBroadcasting] = useState(false);
  const [notificationsList, setNotificationsList] = useState([]);
  const [loadingNotifs, setLoadingNotifs] = useState(false);
  const [notifSearch, setNotifSearch] = useState('');
  const [notifTypeFilter, setNotifTypeFilter] = useState('All');
  
  const [broadcastForm, setBroadcastForm] = useState({
    title: '',
    message: '',
    type: 'info'
  });

  const [settings, setSettings] = useState({
    appName: 'SolveX',
    contactEmail: 'admin@example.com',
    timezone: 'UTC',
    language: 'en',
    maintenanceMode: false,
    emailNotifications: true,
    slackWebhook: '',
    notificationFrequency: 'realtime',
    twoFactorAuth: false,
    sessionTimeout: '30',
    ipWhitelist: '',
    passwordPolicy: 'strict',
    aiModel: 'v2.1',
    confidenceThreshold: 85,
    autoCategorize: true,
    autoPriority: true,
    autoBackup: 'daily',
    lastBackupTime: null,
    databaseSize: '0.12 MB'
  });

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const data = await settingsService.getAll();
      if (data) {
        setSettings(prev => ({ ...prev, ...data }));
      }
    } catch (err) {
      console.error('Failed to load system settings:', err);
    }
  };

  const handleToggle = (key) => {
    setSettings(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setSettings(prev => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await settingsService.update(settings);
      Swal.fire({
        icon: 'success',
        title: 'Settings Saved',
        text: 'Your system configuration has been saved to the database.',
        background: 'var(--bg-secondary)',
        color: 'var(--text-primary)',
        timer: 2000,
        showConfirmButton: false,
        customClass: {
          popup: 'border border-[var(--glass-border)] rounded-xl backdrop-blur-md'
        }
      });
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Error Saving Settings',
        text: err?.message || 'Could not persist configuration changes.',
        background: 'var(--bg-secondary)',
        color: 'var(--text-primary)',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleBackupNow = async () => {
    setIsBackingUp(true);
    try {
      const res = await settingsService.backupNow();
      setSettings(prev => ({
        ...prev,
        lastBackupTime: res.backupTime,
        databaseSize: res.size || prev.databaseSize
      }));
      Swal.fire({
        icon: 'success',
        title: 'Backup Created',
        text: `Created backup file ${res.backupFile} (${res.size}) successfully.`,
        background: 'var(--bg-secondary)',
        color: 'var(--text-primary)',
        timer: 2500,
        showConfirmButton: false
      });
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Backup Failed',
        text: err?.message || 'Failed to create database snapshot.',
        background: 'var(--bg-secondary)',
        color: 'var(--text-primary)',
      });
    } finally {
      setIsBackingUp(false);
    }
  };

  const handleDownloadBackup = () => {
    const downloadUrl = settingsService.downloadBackupUrl();
    window.open(downloadUrl, '_blank');
  };

  const handleBroadcast = async (e) => {
    e.preventDefault();
    if (!broadcastForm.title.trim() || !broadcastForm.message.trim()) {
      Swal.fire({
        icon: 'warning',
        title: 'Missing Fields',
        text: 'Please provide both a notification title and message.',
        background: 'var(--bg-secondary)',
        color: 'var(--text-primary)',
      });
      return;
    }

    setIsBroadcasting(true);
    try {
      await notificationService.broadcast(broadcastForm);
      Swal.fire({
        icon: 'success',
        title: 'Notification Broadcasted!',
        text: 'This notification has been sent out to all active users and portals.',
        background: 'var(--bg-secondary)',
        color: 'var(--text-primary)',
        timer: 2500,
        showConfirmButton: false
      });
      setBroadcastForm({ title: '', message: '', type: 'info' });
      await loadNotifications();
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Broadcast Failed',
        text: err?.message || 'Could not deliver notification to users.',
        background: 'var(--bg-secondary)',
        color: 'var(--text-primary)',
      });
    } finally {
      setIsBroadcasting(false);
    }
  };

  const loadNotifications = async () => {
    setLoadingNotifs(true);
    try {
      const data = await notificationService.getAll();
      setNotificationsList(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load notifications table:', err);
    } finally {
      setLoadingNotifs(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'notifications') {
      loadNotifications();
    }
  }, [activeTab]);

  const handleDeleteNotification = async (id) => {
    try {
      await notificationService.delete(id);
      setNotificationsList(prev => prev.filter(n => n.id !== id));
      Swal.fire({
        icon: 'success',
        title: 'Deleted',
        text: 'Notification removed from database.',
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire('Error', 'Failed to delete notification', 'error');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllRead();
      setNotificationsList(prev => prev.map(n => ({ ...n, read: true, isRead: true })));
      Swal.fire({
        icon: 'success',
        title: 'Updated',
        text: 'All notifications marked as read in database.',
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire('Error', 'Failed to mark notifications read', 'error');
    }
  };

  const tabs = [
    { id: 'general', label: 'General', icon: SettingsIcon },
    { id: 'notifications', label: 'Notifications & Broadcast', icon: Bell },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'ai', label: 'AI Settings', icon: Brain },
    { id: 'backup', label: 'Backup & Database', icon: Database },
  ];

  return (
    <div className="p-6 max-w-6xl mx-auto text-[var(--text-primary)]">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold gradient-text mb-2">System Settings</h1>
          <p className="text-[var(--text-secondary)]">Manage platform configurations, automated AI policies, and system broadcasts</p>
        </div>
        <button 
          onClick={handleSave} 
          disabled={isSaving}
          className="btn btn-primary flex items-center gap-2 px-6 py-2 rounded-lg transition-colors shadow-lg disabled:opacity-50"
        >
          <Save className="w-5 h-5" />
          {isSaving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>

      <div className="flex flex-col md:flex-row gap-6">
        <div className="w-full md:w-64 flex flex-col gap-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className="flex items-center gap-3 px-4 py-3 rounded-xl transition-all"
                style={{
                  background: activeTab === tab.id ? 'var(--accent)' : undefined,
                  color: activeTab === tab.id ? '#fff' : 'var(--text-secondary)',
                  boxShadow: activeTab === tab.id ? '0 10px 15px -3px rgba(0,0,0,0.1)' : undefined,
                }}
                onMouseEnter={e => {
                  if (activeTab !== tab.id) {
                    e.currentTarget.style.background = 'var(--glass-bg)';
                    e.currentTarget.style.color = 'var(--text-primary)';
                  }
                }}
                onMouseLeave={e => {
                  if (activeTab !== tab.id) {
                    e.currentTarget.style.background = '';
                    e.currentTarget.style.color = '';
                  }
                }}
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                <span className="font-medium text-sm text-left">{tab.label}</span>
              </button>
            );
          })}
        </div>

        <motion.div 
          key={activeTab}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3 }}
          className="flex-1 glass p-8 rounded-2xl border border-[var(--glass-border)] shadow-xl"
        >
          {activeTab === 'general' && (
            <div className="space-y-6">
              <h2 className="text-2xl font-semibold mb-6 border-b border-[var(--border-color)] pb-3">General Settings</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium mb-2 text-[var(--text-secondary)]">App Name</label>
                  <input type="text" name="appName" value={settings.appName} onChange={handleChange} className="form-input w-full p-3 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)] focus:ring-2 focus:ring-blue-500 outline-none transition-all" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2 text-[var(--text-secondary)]">Contact Email</label>
                  <input type="email" name="contactEmail" value={settings.contactEmail} onChange={handleChange} className="form-input w-full p-3 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)] focus:ring-2 focus:ring-blue-500 outline-none transition-all" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2 text-[var(--text-secondary)]">Timezone</label>
                  <select name="timezone" value={settings.timezone} onChange={handleChange} className="form-input w-full p-3 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)] focus:ring-2 focus:ring-blue-500 outline-none transition-all cursor-pointer">
                    <option value="UTC">UTC (Universal Coordinated Time)</option>
                    <option value="EST">EST (Eastern Standard Time)</option>
                    <option value="PST">PST (Pacific Standard Time)</option>
                    <option value="IST">IST (Indian Standard Time)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2 text-[var(--text-secondary)]">Language</label>
                  <select name="language" value={settings.language} onChange={handleChange} className="form-input w-full p-3 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)] focus:ring-2 focus:ring-blue-500 outline-none transition-all cursor-pointer">
                    <option value="en">English</option>
                    <option value="es">Spanish</option>
                    <option value="fr">French</option>
                  </select>
                </div>
              </div>
              <div className="flex items-center justify-between mt-8 p-5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)]">
                <div>
                  <h3 className="font-semibold text-[var(--text-primary)]">Maintenance Mode</h3>
                  <p className="text-sm text-[var(--text-muted)] mt-1">Disable access to the application for all non-admin users. Use during scheduled deployments.</p>
                </div>
                <ToggleSwitch enabled={settings.maintenanceMode} onChange={() => handleToggle('maintenanceMode')} />
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="space-y-8">
              {/* Broadcast Form (Notify All Users) */}
              <div className="p-6 rounded-xl bg-[var(--bg-secondary)] border border-[var(--accent)]/30 relative overflow-hidden">
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2.5 rounded-lg bg-indigo-500/10 text-indigo-400">
                    <Megaphone size={22} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-[var(--text-primary)]">Notify All Users (System Broadcast)</h3>
                    <p className="text-xs text-[var(--text-muted)]">Dispatch a real-time notification pop-up & announcement to all users</p>
                  </div>
                </div>

                <form onSubmit={handleBroadcast} className="space-y-4 mt-2">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="md:col-span-2">
                      <label className="block text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider mb-1.5">Notification Title</label>
                      <input 
                        type="text" 
                        placeholder="e.g., Scheduled Maintenance Downtime or New Feature"
                        value={broadcastForm.title}
                        onChange={(e) => setBroadcastForm(prev => ({ ...prev, title: e.target.value }))}
                        className="form-input w-full p-2.5 rounded-lg bg-[var(--bg-primary)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] outline-none focus:border-indigo-500"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider mb-1.5">Type / Urgency</label>
                      <select 
                        value={broadcastForm.type}
                        onChange={(e) => setBroadcastForm(prev => ({ ...prev, type: e.target.value }))}
                        className="form-input w-full p-2.5 rounded-lg bg-[var(--bg-primary)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] outline-none cursor-pointer"
                      >
                        <option value="info">Info (Standard)</option>
                        <option value="success">Success / Resolved</option>
                        <option value="warning">Warning / Attention</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider mb-1.5">Message Content</label>
                    <textarea 
                      rows={3}
                      placeholder="Write your announcement details here. This will be visible on user dashboards, notification bells, and history."
                      value={broadcastForm.message}
                      onChange={(e) => setBroadcastForm(prev => ({ ...prev, message: e.target.value }))}
                      className="form-input w-full p-2.5 rounded-lg bg-[var(--bg-primary)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] outline-none focus:border-indigo-500 resize-none"
                      required
                    />
                  </div>

                  <div className="flex justify-end pt-1">
                    <button 
                      type="submit" 
                      disabled={isBroadcasting}
                      className="btn btn-primary flex items-center gap-2 px-5 py-2 text-sm rounded-lg shadow-md disabled:opacity-50"
                    >
                      <Send size={15} />
                      {isBroadcasting ? 'Broadcasting...' : 'Broadcast to All Users'}
                    </button>
                  </div>
                </form>
              </div>

              {/* Notifications Database Records Table */}
              <div className="space-y-4 pt-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border-color)] pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-xl font-semibold text-[var(--text-primary)]">Notifications Database</h3>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/15 text-indigo-400 border border-indigo-500/20">
                        {notificationsList.length} Records
                      </span>
                      {notificationsList.some(n => !n.isRead && !n.read) && (
                        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-amber-500/15 text-amber-400 border border-amber-500/20">
                          {notificationsList.filter(n => !n.isRead && !n.read).length} Unread
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      Real-time audit log of all system broadcasts, welcome alerts, and complaint updates stored in the database.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={loadNotifications}
                      disabled={loadingNotifs}
                      className="btn btn-secondary flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg"
                      title="Refresh notifications"
                    >
                      <RefreshCw size={13} className={loadingNotifs ? 'animate-spin' : ''} />
                      Refresh
                    </button>
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      disabled={notificationsList.length === 0}
                      className="btn btn-secondary flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg text-emerald-400 hover:text-emerald-300 disabled:opacity-50"
                      title="Mark all notifications as read"
                    >
                      <CheckCheck size={14} />
                      Mark All Read
                    </button>
                  </div>
                </div>

                {/* Filter & Search Bar */}
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                    <input
                      type="text"
                      placeholder="Search title, message, recipient name or email..."
                      value={notifSearch}
                      onChange={(e) => setNotifSearch(e.target.value)}
                      className="form-input w-full pl-9 pr-3 py-2 text-xs rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)] outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <Filter size={14} className="text-[var(--text-muted)]" />
                    <select
                      value={notifTypeFilter}
                      onChange={(e) => setNotifTypeFilter(e.target.value)}
                      className="form-input px-3 py-2 text-xs rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)] outline-none cursor-pointer"
                    >
                      <option value="All">All Types</option>
                      <option value="info">Info</option>
                      <option value="success">Success</option>
                      <option value="warning">Warning</option>
                    </select>
                  </div>
                </div>

                {/* Database Table Container */}
                <div className="rounded-xl border border-[var(--border-color)] overflow-hidden bg-[var(--bg-secondary)]">
                  {loadingNotifs ? (
                    <div className="py-12 flex flex-col items-center justify-center text-[var(--text-muted)]">
                      <RefreshCw size={24} className="animate-spin mb-2 text-indigo-400" />
                      <p className="text-sm">Fetching notifications from database...</p>
                    </div>
                  ) : notificationsList.length === 0 ? (
                    <div className="py-12 text-center text-[var(--text-muted)]">
                      <Bell size={28} className="mx-auto mb-2 opacity-40" />
                      <p className="text-sm font-medium">No notifications in database</p>
                      <p className="text-xs mt-1">Broadcast an announcement or register new users to generate records.</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[var(--bg-primary)] border-b border-[var(--border-color)] sticky top-0 z-10 text-[var(--text-secondary)] font-semibold uppercase tracking-wider text-[11px]">
                          <tr>
                            <th className="py-3 px-4">Type</th>
                            <th className="py-3 px-4">Notification Content</th>
                            <th className="py-3 px-4">Recipient</th>
                            <th className="py-3 px-4">Status</th>
                            <th className="py-3 px-4">Timestamp</th>
                            <th className="py-3 px-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border-color)]">
                          {notificationsList
                            .filter(item => {
                              const searchLower = notifSearch.toLowerCase();
                              const matchesSearch = !notifSearch.trim() ||
                                (item.title && item.title.toLowerCase().includes(searchLower)) ||
                                (item.message && item.message.toLowerCase().includes(searchLower)) ||
                                (item.userName && item.userName.toLowerCase().includes(searchLower)) ||
                                (item.userEmail && item.userEmail.toLowerCase().includes(searchLower));
                              const matchesType = notifTypeFilter === 'All' || (item.type && item.type.toLowerCase() === notifTypeFilter.toLowerCase());
                              return matchesSearch && matchesType;
                            })
                            .map((notif) => {
                              const isRead = notif.isRead || notif.read;
                              return (
                                <tr key={notif.id} className="hover:bg-[var(--bg-primary)]/40 transition-colors">
                                  <td className="py-3 px-4 whitespace-nowrap">
                                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-medium ${
                                      notif.type === 'success' ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20' :
                                      notif.type === 'warning' ? 'bg-amber-500/15 text-amber-400 border border-amber-500/20' :
                                      'bg-blue-500/15 text-blue-400 border border-blue-500/20'
                                    }`}>
                                      {notif.type === 'success' && <CheckCircle size={11} />}
                                      {notif.type === 'warning' && <AlertTriangle size={11} />}
                                      {(!notif.type || notif.type === 'info') && <Info size={11} />}
                                      <span className="capitalize">{notif.type || 'info'}</span>
                                    </span>
                                  </td>
                                  <td className="py-3 px-4 max-w-xs md:max-w-md">
                                    <div className="font-semibold text-[var(--text-primary)] truncate">{notif.title}</div>
                                    <div className="text-[var(--text-muted)] line-clamp-2 mt-0.5">{notif.message}</div>
                                  </td>
                                  <td className="py-3 px-4 whitespace-nowrap">
                                    {notif.userName || notif.userEmail ? (
                                      <div>
                                        <div className="font-medium text-[var(--text-primary)]">{notif.userName || 'User'}</div>
                                        <div className="text-[11px] text-[var(--text-muted)]">{notif.userEmail}</div>
                                      </div>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                                        <Megaphone size={11} /> Global Broadcast
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-3 px-4 whitespace-nowrap">
                                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ${
                                      isRead ? 'bg-zinc-700/30 text-zinc-400' : 'bg-indigo-500/20 text-indigo-300 font-semibold'
                                    }`}>
                                      {isRead ? 'Read' : '• Unread'}
                                    </span>
                                  </td>
                                  <td className="py-3 px-4 whitespace-nowrap text-[11px] text-[var(--text-muted)]">
                                    {notif.createdAt ? new Date(notif.createdAt).toLocaleString(undefined, {
                                      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
                                    }) : 'Recent'}
                                  </td>
                                  <td className="py-3 px-4 whitespace-nowrap text-right">
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteNotification(notif.id)}
                                      className="p-1.5 rounded-lg text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors"
                                      title="Delete notification"
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>

              {/* Notification Preferences */}
              <div className="space-y-6 pt-2">
                <h3 className="text-xl font-semibold border-b border-[var(--border-color)] pb-3">Notification Preferences</h3>
                <div className="flex items-center justify-between p-5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)]">
                  <div>
                    <h4 className="font-semibold text-[var(--text-primary)]">Email Notifications</h4>
                    <p className="text-sm text-[var(--text-muted)] mt-1">Receive system alerts and daily resolution summaries via email.</p>
                  </div>
                  <ToggleSwitch enabled={settings.emailNotifications} onChange={() => handleToggle('emailNotifications')} />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2 text-[var(--text-secondary)]">Slack Webhook URL</label>
                  <input type="text" name="slackWebhook" value={settings.slackWebhook} onChange={handleChange} placeholder="https://hooks.slack.com/services/..." className="form-input w-full p-3 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)] focus:ring-2 focus:ring-blue-500 outline-none transition-all" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2 text-[var(--text-secondary)]">Notification Frequency</label>
                  <select name="notificationFrequency" value={settings.notificationFrequency} onChange={handleChange} className="form-input w-full p-3 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)] focus:ring-2 focus:ring-blue-500 outline-none transition-all cursor-pointer">
                    <option value="realtime">Real-time alerts</option>
                    <option value="hourly">Hourly Digest</option>
                    <option value="daily">Daily Digest</option>
                  </select>
                </div>
              </div>
            </div>
          )}
          
          {activeTab === 'security' && (
            <div className="space-y-6">
              <h2 className="text-2xl font-semibold mb-6 border-b border-[var(--border-color)] pb-3">Security Settings</h2>
              <div className="flex items-center justify-between p-5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)]">
                <div>
                  <h3 className="font-semibold text-[var(--text-primary)]">Two-Factor Authentication (2FA)</h3>
                  <p className="text-sm text-[var(--text-muted)] mt-1">Require 2FA for all admin and staff accounts.</p>
                </div>
                <ToggleSwitch enabled={settings.twoFactorAuth} onChange={() => handleToggle('twoFactorAuth')} />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                <div>
                  <label className="block text-sm font-medium mb-2 text-[var(--text-secondary)]">Session Timeout (minutes)</label>
                  <input type="number" name="sessionTimeout" value={settings.sessionTimeout} onChange={handleChange} className="form-input w-full p-3 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)] focus:ring-2 focus:ring-blue-500 outline-none transition-all" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2 text-[var(--text-secondary)]">Password Policy</label>
                  <select name="passwordPolicy" value={settings.passwordPolicy} onChange={handleChange} className="form-input w-full p-3 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)] focus:ring-2 focus:ring-blue-500 outline-none transition-all cursor-pointer">
                    <option value="standard">Standard (8+ chars)</option>
                    <option value="strict">Strict (12+ chars, special)</option>
                  </select>
                </div>
              </div>
              <div className="mt-6">
                <label className="block text-sm font-medium mb-2 text-[var(--text-secondary)]">IP Whitelist</label>
                <textarea name="ipWhitelist" value={settings.ipWhitelist} onChange={handleChange} placeholder="Enter IP addresses separated by commas (e.g. 192.168.1.1, 10.0.0.1)" rows={3} className="form-input w-full p-3 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)] focus:ring-2 focus:ring-blue-500 outline-none transition-all resize-none" />
              </div>
            </div>
          )}

          {activeTab === 'ai' && (
            <div className="space-y-6">
              <h2 className="text-2xl font-semibold mb-6 border-b border-[var(--border-color)] pb-3">AI Configuration</h2>
              <div>
                <label className="block text-sm font-medium mb-2 text-[var(--text-secondary)]">AI Model Version</label>
                <select name="aiModel" value={settings.aiModel} onChange={handleChange} className="form-input w-full p-3 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)] focus:ring-2 focus:ring-blue-500 outline-none transition-all cursor-pointer">
                  <option value="v1.0">v1.0 (Legacy NLP)</option>
                  <option value="v2.0">v2.0 (Stable Transformer)</option>
                  <option value="v2.1">v2.1 (Latest Multi-Class Pipeline - 93.9% Accuracy)</option>
                </select>
              </div>
              <div className="mt-8">
                <label className="block text-sm font-medium mb-4 text-[var(--text-secondary)] flex justify-between">
                  <span>Confidence Threshold</span>
                  <span className="font-bold" style={{ color: 'var(--accent)' }}>{settings.confidenceThreshold}%</span>
                </label>
                <input type="range" name="confidenceThreshold" min="50" max="100" value={settings.confidenceThreshold} onChange={handleChange} className="w-full h-2 rounded-lg appearance-none cursor-pointer accent-[var(--accent)]" style={{ background: 'var(--bg-subtle)' }} />
                <p className="text-sm text-[var(--text-muted)] mt-2">Minimum confidence required for the AI to auto-categorize tickets without manual human review.</p>
              </div>
              <div className="flex items-center justify-between p-5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] mt-8">
                <div>
                  <h3 className="font-semibold text-[var(--text-primary)]">Auto-Categorize</h3>
                  <p className="text-sm text-[var(--text-muted)] mt-1">Automatically assign categories to new complaints based on TF-IDF + Classifier.</p>
                </div>
                <ToggleSwitch enabled={settings.autoCategorize} onChange={() => handleToggle('autoCategorize')} />
              </div>
              <div className="flex items-center justify-between p-5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] mt-4">
                <div>
                  <h3 className="font-semibold text-[var(--text-primary)]">Auto-Priority</h3>
                  <p className="text-sm text-[var(--text-muted)] mt-1">Automatically assign priority levels (Low, Medium, High) based on issue impact and severity.</p>
                </div>
                <ToggleSwitch enabled={settings.autoPriority} onChange={() => handleToggle('autoPriority')} />
              </div>
            </div>
          )}

          {activeTab === 'backup' && (
            <div className="space-y-6">
              <h2 className="text-2xl font-semibold mb-6 border-b border-[var(--border-color)] pb-3">System Backup</h2>
              <div className="p-5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div>
                  <h3 className="font-semibold text-lg text-[var(--text-primary)]">Live Database Snapshot</h3>
                  <p className="text-[var(--text-secondary)] mt-1">
                    Last Backup: {settings.lastBackupTime ? settings.lastBackupTime : 'Not created yet'}
                  </p>
                  <p className="text-[var(--text-muted)] text-sm">Database Size: {settings.databaseSize || '0.12 MB'}</p>
                </div>
                <div className="flex gap-3 w-full md:w-auto">
                  <button 
                    onClick={handleDownloadBackup}
                    className="flex-1 md:flex-none btn btn-secondary flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-[var(--border-color)] hover:bg-[var(--glass-bg)] transition-colors"
                  >
                    <Download className="w-4 h-4" /> Download Backup
                  </button>
                  <button 
                    onClick={handleBackupNow}
                    disabled={isBackingUp}
                    className="flex-1 md:flex-none btn btn-primary flex items-center justify-center gap-2 px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
                  >
                    <RefreshCw className={`w-4 h-4 ${isBackingUp ? 'animate-spin' : ''}`} /> 
                    {isBackingUp ? 'Backing Up...' : 'Backup Now'}
                  </button>
                </div>
              </div>
              <div className="mt-8">
                <label className="block text-sm font-medium mb-2 text-[var(--text-secondary)]">Auto-Backup Schedule</label>
                <select name="autoBackup" value={settings.autoBackup} onChange={handleChange} className="form-input w-full p-3 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)] focus:ring-2 focus:ring-blue-500 outline-none transition-all cursor-pointer">
                  <option value="none">Disabled</option>
                  <option value="daily">Daily at 2:00 AM</option>
                  <option value="weekly">Weekly (Sunday at 2:00 AM)</option>
                  <option value="monthly">Monthly (1st of month at 2:00 AM)</option>
                </select>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
