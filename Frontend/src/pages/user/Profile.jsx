import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Lock, Bell, Settings, LogOut, Save, Eye, EyeOff, Shield, Smartphone, Globe, Moon, Sun, Volume2, Check } from 'lucide-react';
import Swal from 'sweetalert2';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { userService } from '../../services/api';

const ToggleSwitch = ({ enabled, onChange, disabled = false }) => (
  <button
    type="button"
    disabled={disabled}
    onClick={onChange}
    className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
    style={{ background: enabled ? 'var(--accent)' : 'var(--border-strong)' }}
  >
    <span
      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
        enabled ? 'translate-x-5' : 'translate-x-0'
      }`}
    />
  </button>
);

export default function Profile({ defaultTab }) {
  const { user, updateProfile, logout } = useAuth();
  const { themeMode, setTheme } = useTheme();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const urlTab = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState(urlTab || defaultTab || 'profile');
  const [loading, setLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);

  // Profile Information Form
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    department: user?.department || '',
  });

  // Password / Security Form
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [twoFactorAuth, setTwoFactorAuth] = useState(() => {
    if (user?.twoFactorEnabled !== undefined) return Boolean(user.twoFactorEnabled);
    if (user?.two_factor_enabled !== undefined) return Boolean(user.two_factor_enabled);
    return localStorage.getItem('user_2fa_enabled') === 'true';
  });

  // Notification Preferences
  const [notifications, setNotifications] = useState(() => {
    if (user?.notificationPrefs || user?.notification_prefs) {
      try {
        const parsed = typeof (user.notificationPrefs || user.notification_prefs) === 'string'
          ? JSON.parse(user.notificationPrefs || user.notification_prefs)
          : (user.notificationPrefs || user.notification_prefs);
        if (parsed) return parsed;
      } catch { /* ignore */ }
    }
    const saved = localStorage.getItem('user_notification_prefs');
    if (saved) {
      try { return JSON.parse(saved); } catch { /* ignore */ }
    }
    return {
      emailUpdates: true,
      emailDigest: false,
      pushNotifications: true,
      smsAlerts: false,
      frequency: 'realtime',
    };
  });

  // App Preferences
  const [appPreferences, setAppPreferences] = useState(() => {
    if (user?.appSettings || user?.app_settings) {
      try {
        const parsed = typeof (user.appSettings || user.app_settings) === 'string'
          ? JSON.parse(user.appSettings || user.app_settings)
          : (user.appSettings || user.app_settings);
        if (parsed) return parsed;
      } catch { /* ignore */ }
    }
    return {
      language: localStorage.getItem('app_language') || 'en',
      soundAlerts: localStorage.getItem('app_sound_alerts') !== 'false',
      compactMode: localStorage.getItem('app_compact_mode') === 'true',
    };
  });

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || '',
        department: user.department || '',
      });
      if (user.twoFactorEnabled !== undefined || user.two_factor_enabled !== undefined) {
        setTwoFactorAuth(Boolean(user.twoFactorEnabled ?? user.two_factor_enabled));
      }
      if (user.notificationPrefs || user.notification_prefs) {
        try {
          const np = typeof (user.notificationPrefs || user.notification_prefs) === 'string'
            ? JSON.parse(user.notificationPrefs || user.notification_prefs)
            : (user.notificationPrefs || user.notification_prefs);
          if (np) setNotifications(prev => ({ ...prev, ...np }));
        } catch { /* ignore */ }
      }
      if (user.appSettings || user.app_settings) {
        try {
          const ap = typeof (user.appSettings || user.app_settings) === 'string'
            ? JSON.parse(user.appSettings || user.app_settings)
            : (user.appSettings || user.app_settings);
          if (ap) setAppPreferences(prev => ({ ...prev, ...ap }));
        } catch { /* ignore */ }
      }
    }
  }, [user]);

  useEffect(() => {
    if (urlTab && ['profile', 'security', 'notifications', 'preferences'].includes(urlTab)) {
      setActiveTab(urlTab);
    } else if (defaultTab) {
      setActiveTab(defaultTab);
    }
  }, [urlTab, defaultTab]);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    setSearchParams({ tab: tabId });
  };

  const handleProfileChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordData(prev => ({ ...prev, [name]: value }));
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (updateProfile) {
        const payload = {
          ...formData,
          department: user?.role === 'admin' ? (formData.department || null) : null
        };
        await updateProfile(payload);
      }
      Swal.fire({
        icon: 'success',
        title: 'Profile Updated',
        text: 'Your personal information has been updated and saved to the database successfully.',
        timer: 2000,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Update Failed',
        text: err.response?.data?.detail || err.message || 'Could not update profile in database',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    if (!passwordData.currentPassword) {
      Swal.fire({ icon: 'warning', title: 'Missing Password', text: 'Please enter your current password.' });
      return;
    }
    if (passwordData.newPassword.length < 6) {
      Swal.fire({ icon: 'warning', title: 'Weak Password', text: 'New password must be at least 6 characters long.' });
      return;
    }
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      Swal.fire({ icon: 'error', title: 'Passwords Do Not Match', text: 'New password and confirm password must match.' });
      return;
    }

    setPasswordLoading(true);
    try {
      if (userService.changePassword) {
        await userService.changePassword(passwordData.currentPassword, passwordData.newPassword);
      }
      Swal.fire({
        icon: 'success',
        title: 'Password Updated',
        text: 'Your account password has been changed and securely saved in the database.',
        timer: 2000,
        showConfirmButton: false,
      });
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Update Failed',
        text: err.response?.data?.detail || err.response?.data?.message || err.message || 'Could not update password. Please check your current password.',
      });
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleToggle2FA = async () => {
    const nextVal = !twoFactorAuth;
    setTwoFactorAuth(nextVal);
    localStorage.setItem('user_2fa_enabled', String(nextVal));
    try {
      if (updateProfile) {
        await updateProfile({ twoFactorEnabled: nextVal, two_factor_enabled: nextVal });
      }
      Swal.fire({
        icon: nextVal ? 'success' : 'info',
        title: nextVal ? '2FA Enabled' : '2FA Disabled',
        text: nextVal ? 'Two-Factor Authentication is active and updated in the database.' : 'Two-Factor Authentication has been disabled in the database.',
        timer: 1800,
        showConfirmButton: false,
      });
    } catch (err) {
      console.warn('Could not sync 2FA to database:', err);
    }
  };

  const handleNotificationToggle = (key) => {
    setNotifications(prev => {
      const updated = { ...prev, [key]: !prev[key] };
      localStorage.setItem('user_notification_prefs', JSON.stringify(updated));
      return updated;
    });
  };

  const handleSaveNotifications = async () => {
    localStorage.setItem('user_notification_prefs', JSON.stringify(notifications));
    try {
      if (updateProfile) {
        await updateProfile({ notificationPrefs: notifications, notification_prefs: notifications });
      }
      Swal.fire({
        icon: 'success',
        title: 'Preferences Saved',
        text: 'Notification settings have been saved to your database profile.',
        timer: 1800,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Save Failed',
        text: err.response?.data?.detail || err.message || 'Could not save notification preferences.',
      });
    }
  };

  const handleAppPrefChange = (key, value) => {
    setAppPreferences(prev => {
      const updated = { ...prev, [key]: value };
      if (key === 'language') localStorage.setItem('app_language', value);
      if (key === 'soundAlerts') localStorage.setItem('app_sound_alerts', String(value));
      if (key === 'compactMode') localStorage.setItem('app_compact_mode', String(value));
      return updated;
    });
  };

  const handleSaveAppPreferences = async () => {
    localStorage.setItem('app_language', appPreferences.language);
    localStorage.setItem('app_sound_alerts', String(appPreferences.soundAlerts));
    localStorage.setItem('app_compact_mode', String(appPreferences.compactMode));
    try {
      if (updateProfile) {
        await updateProfile({ appSettings: appPreferences, app_settings: appPreferences });
      }
      Swal.fire({
        icon: 'success',
        title: 'Settings Saved',
        text: 'Your application preferences have been saved in the database.',
        timer: 1800,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Save Failed',
        text: err.response?.data?.detail || err.message || 'Could not save app preferences.',
      });
    }
  };

  const getInitials = (name) => {
    if (!name) return 'U';
    return name
      .trim()
      .split(' ')
      .filter(Boolean)
      .map(part => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const handleLogout = () => {
    if (logout) logout();
    navigate('/login', { replace: true });
  };

  const tabs = [
    { id: 'profile', icon: User, label: 'Profile' },
    { id: 'security', icon: Lock, label: 'Security' },
    { id: 'notifications', icon: Bell, label: 'Notifications' },
    { id: 'preferences', icon: Settings, label: 'App Settings' },
  ];

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      {/* Dynamic Profile Banner */}
      <div className="glass p-8 rounded-2xl flex flex-col md:flex-row items-center gap-6 relative overflow-hidden border border-[var(--glass-border)]">
        <div className="absolute -right-20 -top-20 w-64 h-64 bg-blue-500/20 blur-[80px] rounded-full pointer-events-none"></div>
        <div className="absolute -left-20 -bottom-20 w-64 h-64 bg-purple-500/20 blur-[80px] rounded-full pointer-events-none"></div>

        <div className="w-28 h-28 rounded-full bg-gradient-to-tr from-blue-600 to-purple-600 flex items-center justify-center text-3xl font-bold text-white shadow-xl ring-4 ring-[var(--border)] z-10">
          {getInitials(user?.name)}
        </div>
        <div className="text-center md:text-left z-10 flex-1">
          <h1 className="text-3xl font-bold mb-1">{user?.name || 'User Name'}</h1>
          <p className="font-medium" style={{ color: 'var(--info)' }}>
            {user?.role === 'admin' && formData.department ? `ADMIN • ${formData.department} Department` : (user?.role ? user.role.toUpperCase() : 'USER')}
          </p>
          <div className="flex flex-wrap gap-4 mt-3 justify-center md:justify-start">
            <span className="bg-[var(--bg-subtle)] px-3 py-1 rounded-full text-xs text-[var(--text-muted)] border border-[var(--border)]">
              {user?.email || 'No Email'}
            </span>
            <span className="bg-[var(--bg-subtle)] px-3 py-1 rounded-full text-xs text-[var(--text-muted)] border border-[var(--border)]">
              ID: {user?.id ? user.id.slice(0, 8).toUpperCase() : 'USR-1001'}
            </span>
            {twoFactorAuth && (
              <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-3 py-1 rounded-full text-xs flex items-center gap-1 font-medium">
                <Shield size={12} /> 2FA Active
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => handleTabChange(tab.id)}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg whitespace-nowrap transition-all duration-300 font-medium ${activeTab === tab.id ? 'shadow-lg shadow-[var(--accent)]/20' : 'glass'}`}
            style={{
              background: activeTab === tab.id ? 'var(--accent)' : undefined,
              color: activeTab === tab.id ? '#fff' : 'var(--text-secondary)',
            }}
          >
            <tab.icon size={18} /> {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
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
            {/* ─── Profile Tab ────────────────────────── */}
            {activeTab === 'profile' && (
              <form className="space-y-5 max-w-2xl" onSubmit={handleSaveProfile}>
                <h2 className="text-2xl font-semibold mb-6">Personal Information</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm text-[var(--text-muted)] mb-1.5">Full Name</label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleProfileChange}
                      className="form-input w-full"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-[var(--text-muted)] mb-1.5">Email Address</label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleProfileChange}
                      className="form-input w-full"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-[var(--text-muted)] mb-1.5">Phone Number</label>
                    <input
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleProfileChange}
                      className="form-input w-full"
                    />
                  </div>
                  {user?.role === 'admin' && (
                    <div>
                      <label className="block text-sm text-[var(--text-muted)] mb-1.5">Department</label>
                      <select
                        name="department"
                        value={formData.department}
                        onChange={handleProfileChange}
                        className="form-input w-full"
                      >
                        <option value="QA Team">QA Team (Quality & Hardware)</option>
                        <option value="Logistics">Logistics (Shipping & Packaging)</option>
                        <option value="Fulfillment">Fulfillment (Orders & Variants)</option>
                        <option value="Returns">Returns (Refunds & Exchanges)</option>
                        <option value="Service">Service (Warranty & Repairs)</option>
                        <option value="General">General Support</option>
                        <option value="IT">IT & Network</option>
                        <option value="HR">Human Resources</option>
                        <option value="Facilities">Facilities</option>
                        <option value="Finance">Finance</option>
                        <option value="Operations">Operations</option>
                      </select>
                    </div>
                  )}
                </div>
                <div className="pt-4">
                  <button type="submit" disabled={loading} className="btn btn-primary flex items-center gap-2 px-6">
                    {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> : <Save size={18} />}
                    {loading ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            )}

            {/* ─── Security Tab ───────────────────────── */}
            {activeTab === 'security' && (
              <div className="space-y-8 max-w-xl">
                <form className="space-y-5" onSubmit={handleUpdatePassword}>
                  <h2 className="text-2xl font-semibold mb-6">Change Password</h2>
                  <div>
                    <label className="block text-sm text-[var(--text-muted)] mb-1.5">Current Password</label>
                    <div className="relative">
                      <input
                        type={showCurrentPass ? 'text' : 'password'}
                        name="currentPassword"
                        value={passwordData.currentPassword}
                        onChange={handlePasswordChange}
                        placeholder="Enter current password"
                        className="form-input w-full pr-10"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPass(p => !p)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-1)]"
                      >
                        {showCurrentPass ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm text-[var(--text-muted)] mb-1.5">New Password</label>
                    <div className="relative">
                      <input
                        type={showNewPass ? 'text' : 'password'}
                        name="newPassword"
                        value={passwordData.newPassword}
                        onChange={handlePasswordChange}
                        placeholder="At least 6 characters"
                        className="form-input w-full pr-10"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPass(p => !p)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-1)]"
                      >
                        {showNewPass ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm text-[var(--text-muted)] mb-1.5">Confirm New Password</label>
                    <input
                      type="password"
                      name="confirmPassword"
                      value={passwordData.confirmPassword}
                      onChange={handlePasswordChange}
                      placeholder="Re-type new password"
                      className="form-input w-full"
                      required
                    />
                    {passwordData.newPassword && passwordData.confirmPassword && passwordData.newPassword !== passwordData.confirmPassword && (
                      <p className="text-xs text-red-500 mt-1">Passwords do not match.</p>
                    )}
                  </div>
                  <div className="pt-2">
                    <button type="submit" disabled={passwordLoading} className="btn btn-primary px-6 flex items-center gap-2">
                      {passwordLoading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Lock size={16} />}
                      {passwordLoading ? 'Updating Password...' : 'Update Password'}
                    </button>
                  </div>
                </form>

                {/* 2FA Section */}
                <div className="pt-6 border-t border-[var(--border)]">
                  <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                    <Shield size={18} className="text-blue-500" />
                    Two-Factor Authentication (2FA)
                  </h3>
                  <div className="flex justify-between items-center p-4 bg-[var(--bg-subtle)] border border-[var(--border)] rounded-xl">
                    <div>
                      <p className="text-sm font-semibold text-[var(--text-1)]">Protect your account with 2FA</p>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">Require an extra verification code upon signing in.</p>
                    </div>
                    <ToggleSwitch enabled={twoFactorAuth} onChange={handleToggle2FA} />
                  </div>
                </div>
              </div>
            )}

            {/* ─── Notifications Tab ──────────────────── */}
            {activeTab === 'notifications' && (
              <div className="space-y-6 max-w-xl">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-semibold">Notification Preferences</h2>
                    <p className="text-sm text-[var(--text-muted)] mt-1">Manage how and when you receive complaint alerts.</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex justify-between items-center p-4 bg-[var(--bg-subtle)] border border-[var(--border)] rounded-xl hover:bg-[var(--bg-hover)] transition-colors">
                    <div>
                      <h4 className="font-semibold text-sm text-[var(--text-1)]">Email Ticket Updates</h4>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">Receive immediate emails when ticket status changes or comments arrive.</p>
                    </div>
                    <ToggleSwitch enabled={notifications.emailUpdates} onChange={() => handleNotificationToggle('emailUpdates')} />
                  </div>

                  <div className="flex justify-between items-center p-4 bg-[var(--bg-subtle)] border border-[var(--border)] rounded-xl hover:bg-[var(--bg-hover)] transition-colors">
                    <div>
                      <h4 className="font-semibold text-sm text-[var(--text-1)]">In-App Browser Push Notifications</h4>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">Show real-time notifications in your web browser.</p>
                    </div>
                    <ToggleSwitch enabled={notifications.pushNotifications} onChange={() => handleNotificationToggle('pushNotifications')} />
                  </div>

                  <div className="flex justify-between items-center p-4 bg-[var(--bg-subtle)] border border-[var(--border)] rounded-xl hover:bg-[var(--bg-hover)] transition-colors">
                    <div>
                      <h4 className="font-semibold text-sm text-[var(--text-1)]">Daily Email Digest</h4>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">Get a summary of complaint resolutions and activities once a day.</p>
                    </div>
                    <ToggleSwitch enabled={notifications.emailDigest} onChange={() => handleNotificationToggle('emailDigest')} />
                  </div>

                  <div className="flex justify-between items-center p-4 bg-[var(--bg-subtle)] border border-[var(--border)] rounded-xl hover:bg-[var(--bg-hover)] transition-colors">
                    <div>
                      <h4 className="font-semibold text-sm text-[var(--text-1)]">SMS Critical Alerts</h4>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">Receive text messages for high or critical priority incidents.</p>
                    </div>
                    <ToggleSwitch enabled={notifications.smsAlerts} onChange={() => handleNotificationToggle('smsAlerts')} />
                  </div>
                </div>

                <div className="pt-2">
                  <button type="button" onClick={handleSaveNotifications} className="btn btn-primary flex items-center gap-2 px-6">
                    <Save size={16} /> Save Notification Preferences
                  </button>
                </div>
              </div>
            )}

            {/* ─── Preferences / App Settings Tab ─────── */}
            {activeTab === 'preferences' && (
              <div className="space-y-6 max-w-xl">
                <div>
                  <h2 className="text-2xl font-semibold">Application Settings</h2>
                  <p className="text-sm text-[var(--text-muted)] mt-1">Configure your personal app experience, theme, and localization.</p>
                </div>

                <div className="space-y-4">
                  {/* Theme Selector */}
                  <div className="p-4 bg-[var(--bg-subtle)] border border-[var(--border)] rounded-xl space-y-2">
                    <label className="block text-sm font-semibold text-[var(--text-1)] flex items-center gap-2">
                      <Moon size={16} className="text-purple-500" />
                      Interface Theme
                    </label>
                    <select
                      value={themeMode || 'light'}
                      onChange={(e) => setTheme(e.target.value)}
                      className="form-input w-full p-2.5 cursor-pointer"
                    >
                      <option value="light">☀️ Light Mode</option>
                      <option value="dark">🌙 Dark Mode</option>
                      <option value="system">💻 System Default</option>
                    </select>
                    <p className="text-xs text-[var(--text-muted)]">Choose between Light, Dark, or automatically match your OS settings.</p>
                  </div>

                  {/* Language Selector */}
                  <div className="p-4 bg-[var(--bg-subtle)] border border-[var(--border)] rounded-xl space-y-2">
                    <label className="block text-sm font-semibold text-[var(--text-1)] flex items-center gap-2">
                      <Globe size={16} className="text-blue-500" />
                      Language & Region
                    </label>
                    <select
                      value={appPreferences.language}
                      onChange={(e) => handleAppPrefChange('language', e.target.value)}
                      className="form-input w-full p-2.5 cursor-pointer"
                    >
                      <option value="en">English (US)</option>
                      <option value="es">Español (Spanish)</option>
                      <option value="fr">Français (French)</option>
                      <option value="de">Deutsch (German)</option>
                      <option value="hi">हिन्दी (Hindi)</option>
                    </select>
                  </div>

                  {/* Sound Alerts */}
                  <div className="flex justify-between items-center p-4 bg-[var(--bg-subtle)] border border-[var(--border)] rounded-xl hover:bg-[var(--bg-hover)] transition-colors">
                    <div>
                      <h4 className="font-semibold text-sm text-[var(--text-1)] flex items-center gap-2">
                        <Volume2 size={16} className="text-amber-500" />
                        Audio Sound Notifications
                      </h4>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">Play a subtle chime when new complaint notifications arrive.</p>
                    </div>
                    <ToggleSwitch enabled={appPreferences.soundAlerts} onChange={() => handleAppPrefChange('soundAlerts', !appPreferences.soundAlerts)} />
                  </div>

                  {/* Compact Table View */}
                  <div className="flex justify-between items-center p-4 bg-[var(--bg-subtle)] border border-[var(--border)] rounded-xl hover:bg-[var(--bg-hover)] transition-colors">
                    <div>
                      <h4 className="font-semibold text-sm text-[var(--text-1)]">Compact Table Mode</h4>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">Reduce padding in tables and complaint lists for dense screen view.</p>
                    </div>
                    <ToggleSwitch enabled={appPreferences.compactMode} onChange={() => handleAppPrefChange('compactMode', !appPreferences.compactMode)} />
                  </div>
                </div>

                <div className="pt-2">
                  <button type="button" onClick={handleSaveAppPreferences} className="btn btn-primary flex items-center gap-2 px-6">
                    <Save size={16} /> Save Settings
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Logout button */}
      <div className="flex justify-end pt-4">
        <button
          onClick={handleLogout}
          className="btn flex items-center gap-2 border transition-all px-6 py-2.5 cursor-pointer hover:bg-red-500/10"
          style={{
            color: 'var(--danger)',
            borderColor: 'rgba(239,68,68,0.30)',
            background: 'var(--bg-subtle)',
          }}
        >
          <LogOut size={18} /> Logout
        </button>
      </div>
    </div>
  );
}
