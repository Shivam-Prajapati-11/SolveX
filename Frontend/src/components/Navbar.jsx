import { useState, useRef, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Bell, Menu, Sun, Moon, Search, ChevronDown, LogOut, User, Settings, Shield, Check } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'
import { useNotifications } from '../context/NotificationContext'

const Navbar = ({ onMenuToggle, onMobileMenuToggle, role }) => {
  const { isDark, toggleTheme } = useTheme()
  const { user, logout } = useAuth()
  const { unreadCount, notifications, markAsRead } = useNotifications()
  const navigate = useNavigate()
  const [profileOpen, setProfileOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const dropdownRef = useRef(null)

  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setProfileOpen(false)
        setNotifOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const handleLogout = () => {
    setProfileOpen(false)
    logout()
    navigate('/login', { replace: true })
  }

  const initials = user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'U'

  const iconBtn = `p-2 rounded-lg transition-all duration-150 cursor-pointer border`
  const iconBtnStyle = {
    color: 'var(--text-secondary)',
    background: 'var(--bg-secondary)',
    borderColor: 'var(--border-color)',
  }

  return (
    <nav
      className="sticky top-0 z-30 flex items-center gap-2 px-4 lg:px-5 h-14 border-b"
      style={{
        background: 'var(--navbar-bg)',
        backdropFilter: 'blur(16px)',
        borderColor: 'var(--border-color)',
        boxShadow: 'var(--shadow-xs)',
      }}
    >
      {/* Mobile menu */}
      <button
        onClick={onMobileMenuToggle}
        className={`lg:hidden ${iconBtn}`}
        style={iconBtnStyle}
      >
        <Menu size={17} />
      </button>

      {/* Desktop menu toggle */}
      <button
        onClick={onMenuToggle}
        className={`hidden lg:flex ${iconBtn}`}
        style={iconBtnStyle}
      >
        <Menu size={17} />
      </button>

      {/* Search bar */}
      <div className="flex-1 max-w-sm hidden sm:block">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
          <input
            type="text"
            placeholder="Search complaints..."
            className="form-input pl-8 text-sm"
            style={{ height: '36px', padding: '0 12px 0 32px', fontSize: '0.85rem' }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && e.target.value.trim()) {
                const query = encodeURIComponent(e.target.value.trim());
                if (user?.role === 'admin') {
                  navigate(`/admin/complaints?search=${query}`);
                } else {
                  navigate(`/complaint-history?search=${query}`);
                }
              }
            }}
          />
        </div>
      </div>

      <div className="flex-1" />

      {/* Right actions */}
      <div className="flex items-center gap-1.5" ref={dropdownRef}>

        {/* Mobile search */}
        <button
          onClick={() => setSearchOpen(p => !p)}
          className={`sm:hidden ${iconBtn}`}
          style={iconBtnStyle}
        >
          <Search size={16} />
        </button>

        {/* Theme toggle */}
        <motion.button
          onClick={toggleTheme}
          className={iconBtn}
          style={iconBtnStyle}
          whileTap={{ scale: 0.9 }}
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {isDark
            ? <Sun size={16} style={{ color: '#F59E0B' }} />
            : <Moon size={16} />
          }
        </motion.button>

        {/* Notifications */}
        <div className="relative">
          <motion.button
            onClick={() => { setNotifOpen(p => !p); setProfileOpen(false) }}
            className={`relative ${iconBtn}`}
            style={iconBtnStyle}
            whileTap={{ scale: 0.9 }}
          >
            <Bell size={16} />
            {unreadCount > 0 && (
              <span
                className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full text-white flex items-center justify-center font-bold"
                style={{ background: '#EF4444', fontSize: '10px' }}
              >
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </motion.button>

          <AnimatePresence>
            {notifOpen && (
              <motion.div
                className="absolute right-0 top-11 w-80 rounded-xl border overflow-hidden z-50"
                style={{
                  background: 'var(--bg-secondary)',
                  borderColor: 'var(--border-color)',
                  boxShadow: 'var(--shadow-xl)',
                }}
                initial={{ opacity: 0, y: -8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.97 }}
                transition={{ duration: 0.15 }}
              >
                <div className="px-4 py-3 border-b flex items-center justify-between" style={{ borderColor: 'var(--border-color)' }}>
                  <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                    Notifications
                    {unreadCount > 0 && (
                      <span
                        className="ml-2 px-1.5 py-0.5 rounded-full text-xs font-semibold"
                        style={{ background: '#EF4444', color: 'white' }}
                      >
                        {unreadCount}
                      </span>
                    )}
                  </span>
                  <Link
                    to="/notifications"
                    onClick={() => setNotifOpen(false)}
                    className="text-xs font-medium"
                    style={{ color: 'var(--accent)' }}
                  >
                    View all
                  </Link>
                </div>
                <div className="max-h-72 overflow-y-auto">
                  {notifications.slice(0, 5).map(n => (
                    <div
                      key={n.id}
                      onClick={() => {
                        markAsRead(n.id);
                        setNotifOpen(false);
                        const match = (n.title || '').match(/CMP-[A-Za-z0-9-]+/i) || (n.message || '').match(/CMP-[A-Za-z0-9-]+/i);
                        if (match) {
                          if (user?.role === 'admin') {
                            navigate(`/admin/complaints?search=${encodeURIComponent(match[0])}`);
                          } else {
                            navigate(`/complaint/${match[0]}`);
                          }
                        }
                      }}
                      className="px-4 py-3 border-b cursor-pointer transition-colors"
                      style={{
                        borderColor: 'var(--border-color)',
                        background: n.read ? 'transparent' : 'var(--accent-light)',
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-tertiary)'}
                      onMouseLeave={e => e.currentTarget.style.background = n.read ? 'transparent' : 'var(--accent-light)'}
                    >
                      <div className="flex gap-3 items-start">
                        <div
                          className="w-1.5 h-1.5 mt-2 rounded-full flex-shrink-0"
                          style={{ background: n.read ? 'var(--border-color)' : 'var(--accent)' }}
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{n.title}</p>
                          <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>{n.message}</p>
                          <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>{n.time}</p>
                        </div>
                        {n.read && <Check size={12} style={{ color: 'var(--text-muted)', flexShrink: 0, marginTop: '2px' }} />}
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Divider */}
        <div className="w-px h-5 mx-0.5" style={{ background: 'var(--border-color)' }} />

        {/* Profile menu */}
        <div className="relative">
          <div className="flex items-center gap-2">
            {user?.department && user?.role === 'admin' && (
              <span
                className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border shadow-xs"
                style={{
                  background: 'rgba(37, 99, 235, 0.12)',
                  borderColor: 'rgba(37, 99, 235, 0.25)',
                  color: '#2563EB',
                }}
              >
                <Shield size={11} className="text-blue-500" />
                {user.department} Admin
              </span>
            )}

            <button
              onClick={() => { setProfileOpen(p => !p); setNotifOpen(false) }}
              className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-lg transition-colors cursor-pointer"
              style={{ background: profileOpen ? 'var(--bg-tertiary)' : 'transparent' }}
              onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-tertiary)'}
              onMouseLeave={e => !profileOpen && (e.currentTarget.style.background = 'transparent')}
            >
              {/* Avatar */}
              <div
                className="w-7 h-7 rounded-lg flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                style={{ background: '#4F46E5', fontSize: '11px' }}
              >
                {initials}
              </div>
              <div className="hidden md:block text-left">
                <p className="text-sm font-semibold leading-tight" style={{ color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
                  {user?.name?.split(' ')[0]}
                </p>
              </div>
              <ChevronDown size={13} style={{ color: 'var(--text-muted)' }} />
            </button>
          </div>

          <AnimatePresence>
            {profileOpen && (
              <motion.div
                className="absolute right-0 top-11 w-56 rounded-xl border overflow-hidden z-50 shadow-xl"
                style={{
                  background: 'var(--bg-secondary)',
                  borderColor: 'var(--border-color)',
                  boxShadow: 'var(--shadow-xl)',
                }}
                initial={{ opacity: 0, y: -8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.97 }}
                transition={{ duration: 0.15 }}
              >
                {/* User info */}
                <div className="px-3.5 py-3 border-b" style={{ borderColor: 'var(--border-color)' }}>
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                      style={{ background: '#4F46E5' }}
                    >
                      {initials}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{user?.name}</p>
                      <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{user?.email}</p>
                      <div className="mt-1.5 flex items-center gap-1.5">
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-500 border border-blue-500/20">
                          {user?.role === 'admin' ? `${user?.department || 'System'} Admin` : 'User'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Menu items */}
                <div className="py-1">
                  {[
                    { icon: User, label: 'Profile', to: '/profile' },
                    { icon: Bell, label: 'Notifications', to: '/notifications' },
                    ...(role === 'admin' ? [{ icon: Shield, label: 'Admin Panel', to: '/admin' }] : []),
                    { icon: Settings, label: 'Settings', to: role === 'admin' ? '/admin/settings' : '/settings' },
                  ].map(item => (
                    <Link
                      key={item.label}
                      to={item.to}
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 px-3.5 py-2 text-sm transition-colors"
                      style={{ color: 'var(--text-secondary)' }}
                      onMouseEnter={e => { e.currentTarget.style.background = 'var(--bg-tertiary)'; e.currentTarget.style.color = 'var(--text-primary)' }}
                      onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--text-secondary)' }}
                    >
                      <item.icon size={14} />
                      {item.label}
                    </Link>
                  ))}
                </div>

                {/* Logout */}
                <div className="border-t py-1" style={{ borderColor: 'var(--border-color)' }}>
                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-2.5 px-3.5 py-2 text-sm w-full text-left transition-colors"
                    style={{ color: '#EF4444' }}
                    onMouseEnter={e => e.currentTarget.style.background = '#FEF2F2'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  >
                    <LogOut size={14} />
                    Sign out
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Mobile search expand */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            className="absolute left-0 top-14 w-full px-4 py-2 border-b sm:hidden z-40"
            style={{
              background: 'var(--navbar-bg)',
              borderColor: 'var(--border-color)',
              backdropFilter: 'blur(16px)',
            }}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
          >
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
              <input
                autoFocus
                type="text"
                placeholder="Search..."
                className="form-input text-sm"
                style={{ height: '36px', paddingLeft: '32px', fontSize: '0.85rem' }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  )
}

export default Navbar
