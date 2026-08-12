import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Lock, Bell, Settings, LogOut, Save } from 'lucide-react';
// import { useForm } from 'react-hook-form'; // assuming usage if fully implemented

export default function Profile() {
  const [activeTab, setActiveTab] = useState('profile');
  const [loading, setLoading] = useState(false);

  const tabs = [
    { id: 'profile', icon: User, label: 'Profile' },
    { id: 'security', icon: Lock, label: 'Security' },
    { id: 'notifications', icon: Bell, label: 'Notifications' },
    { id: 'preferences', icon: Settings, label: 'Preferences' },
  ];

  const handleSave = (e) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => setLoading(false), 1000);
  };

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="glass p-8 rounded-2xl flex flex-col md:flex-row items-center gap-6 relative overflow-hidden border border-[var(--glass-border)]">
        <div className="absolute -right-20 -top-20 w-64 h-64 bg-blue-500/20 blur-[80px] rounded-full pointer-events-none"></div>
        <div className="absolute -left-20 -bottom-20 w-64 h-64 bg-purple-500/20 blur-[80px] rounded-full pointer-events-none"></div>
        
        <div className="w-28 h-28 rounded-full bg-gradient-to-tr from-blue-600 to-purple-600 flex items-center justify-center text-4xl font-bold text-white shadow-xl ring-4 ring-[var(--border)] z-10">
          JD
        </div>
        <div className="text-center md:text-left z-10 flex-1">
          <h1 className="text-3xl font-bold mb-1">John Doe</h1>
          <p className="font-medium" style={{ color: 'var(--info)' }}>Software Engineer • IT Department</p>
          <div className="flex flex-wrap gap-4 mt-3 justify-center md:justify-start">
             <span className="bg-[var(--bg-subtle)] px-3 py-1 rounded-full text-xs text-[var(--text-muted)] border border-[var(--border)]">Joined March 2025</span>
             <span className="bg-[var(--bg-subtle)] px-3 py-1 rounded-full text-xs text-[var(--text-muted)] border border-[var(--border)]">ID: EMP-8492</span>
          </div>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg whitespace-nowrap transition-all duration-300 font-medium ${activeTab === tab.id ? 'shadow-lg shadow-[var(--accent)]/20' : 'glass'}`}
            style={{
              background: activeTab === tab.id ? 'var(--accent)' : undefined,
              color: activeTab === tab.id ? '#fff' : 'var(--text-secondary)',
            }}
            onMouseEnter={e => {
              if (activeTab !== tab.id) {
                e.currentTarget.style.background = 'var(--bg-subtle)';
                e.currentTarget.style.color = 'var(--text-1)';
              }
            }}
            onMouseLeave={e => {
              if (activeTab !== tab.id) {
                e.currentTarget.style.background = '';
                e.currentTarget.style.color = '';
              }
            }}
          >
            <tab.icon size={18} /> {tab.label}
          </button>
        ))}
      </div>

      <div className="glass p-6 md:p-8 rounded-2xl min-h-[450px] border border-[var(--glass-border)]">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
            className="h-full"
          >
            {activeTab === 'profile' && (
              <form className="space-y-5 max-w-2xl" onSubmit={handleSave}>
                <h2 className="text-2xl font-semibold mb-6">Personal Information</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm text-[var(--text-muted)] mb-1.5">Full Name</label>
                    <input type="text" defaultValue="John Doe" className="form-input w-full" />
                  </div>
                  <div>
                    <label className="block text-sm text-[var(--text-muted)] mb-1.5">Email</label>
                    <input type="email" defaultValue="john@example.com" className="form-input w-full" />
                  </div>
                  <div>
                    <label className="block text-sm text-[var(--text-muted)] mb-1.5">Phone Number</label>
                    <input type="tel" defaultValue="+1 234 567 890" className="form-input w-full" />
                  </div>
                  <div>
                    <label className="block text-sm text-[var(--text-muted)] mb-1.5">Department</label>
                    <select className="form-input w-full" defaultValue="IT">
                      <option value="IT">IT & Network</option>
                      <option value="HR">Human Resources</option>
                      <option value="Facilities">Facilities</option>
                    </select>
                  </div>
                </div>
                <div className="pt-4">
                  <button type="submit" disabled={loading} className="btn btn-primary flex items-center gap-2 px-6">
                    {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> : <Save size={18} />}
                    {loading ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            )}

            {activeTab === 'security' && (
              <form className="space-y-5 max-w-md" onSubmit={handleSave}>
                <h2 className="text-2xl font-semibold mb-6">Change Password</h2>
                <div>
                  <label className="block text-sm text-[var(--text-muted)] mb-1.5">Current Password</label>
                  <input type="password" placeholder="••••••••" className="form-input w-full" />
                </div>
                <div>
                  <label className="block text-sm text-[var(--text-muted)] mb-1.5">New Password</label>
                  <input type="password" placeholder="••••••••" className="form-input w-full" />
                </div>
                <div>
                  <label className="block text-sm text-[var(--text-muted)] mb-1.5">Confirm New Password</label>
                  <input type="password" placeholder="••••••••" className="form-input w-full" />
                </div>
                <div className="pt-4">
                  <button type="submit" disabled={loading} className="btn btn-primary px-6">Update Password</button>
                </div>
              </form>
            )}

            {activeTab === 'notifications' && (
              <div className="space-y-5 max-w-xl">
                <h2 className="text-2xl font-semibold mb-6">Notification Preferences</h2>
                <div className="space-y-3">
                  {[
                    { id: 'email', title: 'Email Notifications', desc: 'Receive updates via email' },
                    { id: 'push', title: 'Push Notifications', desc: 'Receive updates in browser' },
                    { id: 'sms', title: 'SMS Alerts', desc: 'Receive critical alerts via SMS' }
                  ].map((item, i) => (
                    <div key={item.id} className="flex justify-between items-center p-4 bg-[var(--bg-subtle)] border border-[var(--glass-border)] rounded-xl hover:bg-[var(--bg-hover)] transition-colors">
                      <div>
                        <h4 className="font-medium" style={{ color: 'var(--text-1)' }}>{item.title}</h4>
                        <p className="text-sm text-[var(--text-muted)] mt-0.5">{item.desc}</p>
                      </div>
                      <label className="toggle-switch">
                        <input type="checkbox" defaultChecked={i !== 2} />
                        <span className="toggle-track"></span>
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'preferences' && (
              <div className="space-y-6 max-w-md">
                <h2 className="text-2xl font-semibold mb-6">App Settings</h2>
                <div>
                  <label className="block text-sm text-[var(--text-muted)] mb-2">Theme</label>
                  <select className="form-input w-full p-3">
                    <option value="dark">Dark Mode</option>
                    <option value="light">Light Mode</option>
                    <option value="system">System Default</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-[var(--text-muted)] mb-2">Language</label>
                  <select className="form-input w-full p-3">
                    <option value="en">English (US)</option>
                    <option value="es">Español</option>
                    <option value="fr">Français</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-[var(--text-muted)] mb-2">Font Size</label>
                  <select className="form-input w-full p-3">
                    <option value="sm">Small</option>
                    <option value="md">Medium (Default)</option>
                    <option value="lg">Large</option>
                  </select>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="flex justify-end pt-4">
        <button className="btn flex items-center gap-2 border transition-all px-6 py-2.5"
          style={{
            color: 'var(--danger)',
            borderColor: 'rgba(239,68,68,0.30)',
            background: 'var(--bg-subtle)',
          }}
          onMouseEnter={e => {
            e.currentTarget.style.background = 'var(--danger-soft)';
            e.currentTarget.style.borderColor = 'var(--danger)';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.background = 'var(--bg-subtle)';
            e.currentTarget.style.borderColor = 'rgba(239,68,68,0.30)';
          }}
        >
          <LogOut size={18} /> Logout
        </button>
      </div>
    </div>
  );
}
