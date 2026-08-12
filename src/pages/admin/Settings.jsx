import React, { useState } from 'react';
import { motion } from 'framer-motion';
import Swal from 'sweetalert2';
import { Save, Bell, Shield, Brain, Database, Settings as SettingsIcon, Download, RefreshCw } from 'lucide-react';

const ToggleSwitch = ({ enabled, onChange }) => (
  <button
    type="button"
    onClick={onChange}
    className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none`}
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
  const [settings, setSettings] = useState({
    appName: 'Smart Complaint Categorizer',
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
  });

  const handleToggle = (key) => {
    setSettings(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setSettings(prev => ({ ...prev, [name]: value }));
  };

  const handleSave = () => {
    Swal.fire({
      icon: 'success',
      title: 'Settings Saved',
      text: 'Your configuration has been updated successfully.',
      background: 'var(--glass-bg)',
      color: 'var(--text-primary)',
      timer: 2000,
      showConfirmButton: false,
      customClass: {
        popup: 'border border-[var(--glass-border)] rounded-xl backdrop-blur-md'
      }
    });
  };

  const tabs = [
    { id: 'general', label: 'General', icon: SettingsIcon },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'ai', label: 'AI Settings', icon: Brain },
    { id: 'backup', label: 'Backup', icon: Database },
  ];

  return (
    <div className="p-6 max-w-6xl mx-auto text-[var(--text-primary)]">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold gradient-text mb-2">System Settings</h1>
          <p className="text-[var(--text-secondary)]">Manage application configuration and preferences</p>
        </div>
        <button onClick={handleSave} className="btn btn-primary flex items-center gap-2 px-6 py-2 rounded-lg transition-colors shadow-lg">
          <Save className="w-5 h-5" />
          Save Changes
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
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all`}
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
                <Icon className="w-5 h-5" />
                <span className="font-medium">{tab.label}</span>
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
                  <p className="text-sm text-[var(--text-muted)] mt-1">Disable access to the application for all non-admin users. Use during updates.</p>
                </div>
                <ToggleSwitch enabled={settings.maintenanceMode} onChange={() => handleToggle('maintenanceMode')} />
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="space-y-6">
              <h2 className="text-2xl font-semibold mb-6 border-b border-[var(--border-color)] pb-3">Notification Preferences</h2>
              <div className="flex items-center justify-between p-5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)]">
                <div>
                  <h3 className="font-semibold text-[var(--text-primary)]">Email Notifications</h3>
                  <p className="text-sm text-[var(--text-muted)] mt-1">Receive system alerts and daily summaries via email.</p>
                </div>
                <ToggleSwitch enabled={settings.emailNotifications} onChange={() => handleToggle('emailNotifications')} />
              </div>
              <div className="mt-6">
                <label className="block text-sm font-medium mb-2 text-[var(--text-secondary)]">Slack Webhook URL</label>
                <input type="text" name="slackWebhook" value={settings.slackWebhook} onChange={handleChange} placeholder="https://hooks.slack.com/services/..." className="form-input w-full p-3 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)] focus:ring-2 focus:ring-blue-500 outline-none transition-all" />
              </div>
              <div className="mt-6">
                <label className="block text-sm font-medium mb-2 text-[var(--text-secondary)]">Notification Frequency</label>
                <select name="notificationFrequency" value={settings.notificationFrequency} onChange={handleChange} className="form-input w-full p-3 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)] focus:ring-2 focus:ring-blue-500 outline-none transition-all cursor-pointer">
                  <option value="realtime">Real-time alerts</option>
                  <option value="hourly">Hourly Digest</option>
                  <option value="daily">Daily Digest</option>
                </select>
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
                  <option value="v2.1">v2.1 (Latest LLM - Recommended)</option>
                </select>
              </div>
              <div className="mt-8">
                <label className="block text-sm font-medium mb-4 text-[var(--text-secondary)] flex justify-between">
                  <span>Confidence Threshold</span>
                  <span className="font-bold" style={{ color: 'var(--accent)' }}>{settings.confidenceThreshold}%</span>
                </label>
                <input type="range" name="confidenceThreshold" min="50" max="100" value={settings.confidenceThreshold} onChange={handleChange} className="w-full h-2 rounded-lg appearance-none cursor-pointer accent-[var(--accent)]" style={{ background: 'var(--bg-subtle)' }} />
                <p className="text-sm text-[var(--text-muted)] mt-2">Minimum confidence required for the AI to auto-categorize tickets without human review.</p>
              </div>
              <div className="flex items-center justify-between p-5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] mt-8">
                <div>
                  <h3 className="font-semibold text-[var(--text-primary)]">Auto-Categorize</h3>
                  <p className="text-sm text-[var(--text-muted)] mt-1">Automatically assign categories to new complaints based on AI analysis.</p>
                </div>
                <ToggleSwitch enabled={settings.autoCategorize} onChange={() => handleToggle('autoCategorize')} />
              </div>
              <div className="flex items-center justify-between p-5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] mt-4">
                <div>
                  <h3 className="font-semibold text-[var(--text-primary)]">Auto-Priority</h3>
                  <p className="text-sm text-[var(--text-muted)] mt-1">Automatically assign priority levels (Low, Medium, High) based on sentiment and keywords.</p>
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
                  <h3 className="font-semibold text-lg text-[var(--text-primary)]">Latest Database Backup</h3>
                  <p className="text-[var(--text-secondary)] mt-1">Created: Today at 02:00 AM</p>
                  <p className="text-[var(--text-muted)] text-sm">Size: 142.5 MB</p>
                </div>
                <div className="flex gap-3 w-full md:w-auto">
                  <button className="flex-1 md:flex-none btn btn-secondary flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-[var(--border-color)] hover:bg-[var(--glass-bg)] transition-colors">
                    <Download className="w-4 h-4" /> Download
                  </button>
                  <button className="flex-1 md:flex-none btn btn-primary flex items-center justify-center gap-2 px-4 py-2 rounded-lg transition-colors">
                    <RefreshCw className="w-4 h-4" /> Backup Now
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
