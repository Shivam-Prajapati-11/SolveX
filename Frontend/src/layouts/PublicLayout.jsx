import { Outlet, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'

const PublicLayout = () => {
  const location = useLocation()
  const { isDark, toggleTheme } = useTheme()

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg-primary)' }}>
      <AnimatePresence mode="wait">
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -16 }}
          transition={{ duration: 0.35, ease: 'easeInOut' }}
        >
          <Outlet />
        </motion.div>
      </AnimatePresence>
      <button
        type="button"
        onClick={toggleTheme}
        className="fixed bottom-5 right-5 z-[110] flex h-10 w-10 items-center justify-center rounded-full border shadow-lg transition-transform hover:scale-105"
        style={{ background: 'var(--bg-card)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
        title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      >
        {isDark ? <Sun size={18} style={{ color: '#F59E0B' }} /> : <Moon size={18} />}
      </button>
    </div>
  )
}

export default PublicLayout
