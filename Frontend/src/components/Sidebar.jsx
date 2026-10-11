import { NavLink } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  LayoutDashboard, Plus, History, Bell, User, X,
  BarChart3, Users, FolderKanban, FileText, Settings,
  MessageSquareWarning, Shield, Star
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const USER_NAV = [
  { icon: LayoutDashboard, label: 'Dashboard', to: '/dashboard' },
  { icon: Plus, label: 'Submit Problem', to: '/submit-complaint' },
  { icon: History, label: 'My Complaints', to: '/complaint-history' },
  { icon: Bell, label: 'Notifications', to: '/notifications' },
  { icon: User, label: 'Profile', to: '/profile' },
  { icon: Settings, label: 'Settings', to: '/settings' },
]

const ADMIN_NAV = [
  { icon: BarChart3, label: 'Dashboard', to: '/admin' },
  { icon: MessageSquareWarning, label: 'Complaints', to: '/admin/complaints' },
  { icon: FolderKanban, label: 'Categories', to: '/admin/categories' },
  { icon: Users, label: 'Users', to: '/admin/users' },
  { icon: FileText, label: 'Reports', to: '/admin/reports' },
  { icon: Settings, label: 'Settings', to: '/admin/settings' },
]

const Sidebar = ({ isOpen, role, onClose }) => {
  const { user } = useAuth()
  const isGeneralAdmin = Boolean(
    user?.email === 'admin@example.com' ||
    user?.adminType === 'GENERAL_ADMIN' ||
    user?.admin_type === 'GENERAL_ADMIN' ||
    user?.isGeneralAdmin ||
    user?.department === 'General' ||
    !user?.department
  )

  const adminNavItems = isGeneralAdmin
    ? ADMIN_NAV
    : ADMIN_NAV.filter(item => item.to !== '/admin/categories' && item.to !== '/admin/settings')

  const navItems = role === 'admin' ? adminNavItems : USER_NAV
  const width = isOpen ? 232 : 60

  return (
    <motion.aside
      className="sidebar-scroll h-full flex flex-col overflow-y-auto overflow-x-hidden border-r relative z-20"
      style={{
        width,
        background: 'var(--sidebar-bg)',
        borderColor: 'var(--border-color)',
        minWidth: isOpen ? 232 : 60,
        boxShadow: 'var(--shadow-sm)',
      }}
      animate={{ width }}
      transition={{ duration: 0.25, ease: 'easeInOut' }}
    >
      {/* Logo */}
      <div
        className="flex items-center gap-3 px-3.5 h-14 border-b flex-shrink-0"
        style={{ borderColor: 'var(--border-color)' }}
      >
        <div
          className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 shadow-sm"
          style={{ background: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)' }}
        >
          <Star size={14} className="text-white fill-white" />
        </div>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.05 }}
            className="flex-1 min-w-0"
          >
            <p
              className="font-bold text-sm leading-tight truncate"
              style={{ color: 'var(--text-primary)', fontFamily: 'Outfit, sans-serif', letterSpacing: '-0.01em' }}
            >
              SolveX

            </p>
            <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
              {role === 'admin' ? 'Admin Panel' : 'User Portal'}
            </p>
          </motion.div>
        )}
        {onClose && (
          <button
            onClick={onClose}
            className="ml-auto p-1 rounded-md transition-colors"
            style={{ color: 'var(--text-muted)' }}
            onMouseEnter={e => e.currentTarget.style.color = '#EF4444'}
            onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
          >
            <X size={15} />
          </button>
        )}
      </div>

      {/* Role chip */}
      {isOpen && (
        <div className="px-3.5 pt-3 pb-1">
          <div
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg"
            style={{ background: 'var(--accent-light)' }}
          >
            <Shield size={11} style={{ color: 'var(--accent)' }} />
            <span className="text-xs font-semibold truncate" style={{ color: 'var(--accent)' }}>
              {role === 'admin' ? (isGeneralAdmin ? 'General Admin' : (user?.department ? `${user.department} Admin` : 'QA Team Admin')) : 'User'}
            </span>
          </div>
        </div>
      )}

      {/* Nav section label */}
      {isOpen && (
        <div className="px-3.5 pt-4 pb-1">
          <span className="text-[10px] font-semibold tracking-wider uppercase" style={{ color: 'var(--text-muted)' }}>
            Navigation
          </span>
        </div>
      )}

      {/* Nav items */}
      <nav className="flex-1 px-2 py-1 space-y-0.5">
        {navItems.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/admin' || item.to === '/dashboard'}
            onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-all duration-150 ${
                isActive ? 'font-semibold' : 'font-medium'
              }`
            }
            style={({ isActive }) => ({
              background: isActive ? 'var(--accent-light)' : 'transparent',
              color: isActive ? 'var(--accent)' : 'var(--text-secondary)',
            })}
            onMouseEnter={e => {
              if (!e.currentTarget.dataset.active) {
                e.currentTarget.style.background = 'var(--bg-tertiary)'
                e.currentTarget.style.color = 'var(--text-primary)'
              }
            }}
            onMouseLeave={e => {
              if (!e.currentTarget.dataset.active) {
                e.currentTarget.style.background = 'transparent'
                e.currentTarget.style.color = 'var(--text-secondary)'
              }
            }}
          >
            {({ isActive }) => (
              <>
                <item.icon
                  size={16}
                  className="flex-shrink-0"
                  style={{ color: isActive ? 'var(--accent)' : 'var(--text-muted)' }}
                />
                {isOpen && (
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex-1 truncate"
                  >
                    {item.label}
                  </motion.span>
                )}
                {isOpen && isActive && (
                  <div
                    className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                    style={{ background: 'var(--accent)' }}
                  />
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      {isOpen && (
        <div className="p-3.5 border-t" style={{ borderColor: 'var(--border-color)' }}>
          <div
            className="rounded-lg p-3"
            style={{ background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)' }}
          >
            <p className="text-xs font-semibold mb-0.5" style={{ color: 'var(--text-primary)' }}>
              AI-Powered
            </p>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              v2.1.0 · 93.9% AI accuracy
            </p>
          </div>
        </div>
      )}
    </motion.aside>
  )
}

export default Sidebar
