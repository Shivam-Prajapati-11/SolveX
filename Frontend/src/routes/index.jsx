import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

// Layouts
import PublicLayout from '../layouts/PublicLayout'
import UserLayout from '../layouts/UserLayout'
import AdminLayout from '../layouts/AdminLayout'

// Public Pages
import Landing from '../pages/Landing'
import Login from '../pages/auth/Login'
import Register from '../pages/auth/Register'
import ForgotPassword from '../pages/auth/ForgotPassword'
import OTPVerification from '../pages/auth/OTPVerification'
import ResetPassword from '../pages/auth/ResetPassword'
import OAuthCallback from '../pages/auth/OAuthCallback'
import Terms from '../pages/Terms'

// User Pages
import Dashboard from '../pages/user/Dashboard'
import Products from '../pages/user/Products'
import Orders from '../pages/user/Orders'
import SubmitComplaint from '../pages/user/SubmitComplaint'
import ComplaintHistory from '../pages/user/ComplaintHistory'
import ComplaintDetails from '../pages/user/ComplaintDetails'
import Profile from '../pages/user/Profile'
import Notifications from '../pages/user/Notifications'

// Admin Pages
import AdminDashboard from '../pages/admin/AdminDashboard'
import ComplaintManagement from '../pages/admin/ComplaintManagement'
import CategoryManagement from '../pages/admin/CategoryManagement'
import UserManagement from '../pages/admin/UserManagement'
import Reports from '../pages/admin/Reports'
import Settings from '../pages/admin/Settings'

// Error Pages
import NotFound404 from '../pages/errors/NotFound404'
import Forbidden403 from '../pages/errors/Forbidden403'
import ServerError500 from '../pages/errors/ServerError500'
import Offline from '../pages/errors/Offline'

const ProtectedRoute = ({ children, allowedRoles, requireGeneralAdmin = false }) => {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/403" replace />
  if (requireGeneralAdmin) {
    const isGeneral = Boolean(
      user.email === 'admin@example.com' ||
      user.adminType === 'GENERAL_ADMIN' ||
      user.admin_type === 'GENERAL_ADMIN' ||
      user.department === 'General' ||
      !user.department
    )
    if (!isGeneral) return <Navigate to="/403" replace />
  }
  return children
}

const GuestRoute = ({ children }) => {
  const { user } = useAuth()
  if (user) return <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} replace />
  return children
}

const AppRoutes = () => {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/otp-verification" element={<OTPVerification />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/auth/callback" element={<OAuthCallback />} />
          <Route path="/terms" element={<Terms />} />
        </Route>

        {/* User Routes */}
        <Route element={<ProtectedRoute allowedRoles={['user', 'admin', 'agent']}><UserLayout /></ProtectedRoute>}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/products" element={<Products />} />
          <Route path="/shop" element={<Products />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/submit-complaint" element={<SubmitComplaint />} />
          <Route path="/submit-problem" element={<SubmitComplaint />} />
          <Route path="/complaint-history" element={<ComplaintHistory />} />
          <Route path="/complaint/:id" element={<ComplaintDetails />} />
          <Route path="/complaints/:id" element={<ComplaintDetails />} />
          <Route path="/complaint-history/:id" element={<ComplaintDetails />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/settings" element={<Profile defaultTab="preferences" />} />
          <Route path="/notifications" element={<Notifications />} />
        </Route>

        {/* Admin Routes */}
        <Route element={<ProtectedRoute allowedRoles={['admin']}><AdminLayout /></ProtectedRoute>}>
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/complaints" element={<ComplaintManagement />} />
          <Route path="/admin/users" element={<UserManagement />} />
          <Route path="/admin/reports" element={<Reports />} />
          <Route
            path="/admin/categories"
            element={
              <ProtectedRoute allowedRoles={['admin']} requireGeneralAdmin>
                <CategoryManagement />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/settings"
            element={
              <ProtectedRoute allowedRoles={['admin']} requireGeneralAdmin>
                <Settings />
              </ProtectedRoute>
            }
          />
        </Route>

        {/* Error Pages */}
        <Route path="/403" element={<Forbidden403 />} />
        <Route path="/500" element={<ServerError500 />} />
        <Route path="/offline" element={<Offline />} />
        <Route path="*" element={<NotFound404 />} />
      </Routes>
    </BrowserRouter>
  )
}

export default AppRoutes
