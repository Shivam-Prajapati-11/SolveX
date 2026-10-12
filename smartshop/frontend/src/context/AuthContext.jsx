import { createContext, useState, useEffect, useCallback } from 'react';
import authService from '../services/authService';

export const AuthContext = createContext(null);

/**
 * Helper to initialize tab session with tab isolation and role-aware persistence.
 * Prevents Cross-Tab Session Conflicts permanently.
 */
const getInitialSession = () => {
  // Clean up legacy unpartitioned storage keys that previously caused cross-tab pollution
  try {
    if (typeof localStorage !== 'undefined' && localStorage.getItem('smartshop_token')) {
      const legacyToken = localStorage.getItem('smartshop_token');
      const legacyUserStr = localStorage.getItem('smartshop_user');
      let legacyRole = 'CUSTOMER';
      try {
        if (legacyUserStr) {
          const u = JSON.parse(legacyUserStr);
          if (u?.role === 'ADMIN') legacyRole = 'ADMIN';
        }
      } catch (_) {}

      if (legacyRole === 'ADMIN') {
        if (!localStorage.getItem('smartshop_admin_token')) {
          localStorage.setItem('smartshop_admin_token', legacyToken);
          if (legacyUserStr) localStorage.setItem('smartshop_admin_user', legacyUserStr);
        }
      } else {
        if (!localStorage.getItem('smartshop_customer_token')) {
          localStorage.setItem('smartshop_customer_token', legacyToken);
          if (legacyUserStr) localStorage.setItem('smartshop_customer_user', legacyUserStr);
        }
      }
      localStorage.removeItem('smartshop_token');
      localStorage.removeItem('smartshop_user');
    }
  } catch (err) {
    console.warn('Legacy auth storage cleanup warning:', err);
  }

  // 1. Primary source of truth: Tab-isolated sessionStorage
  try {
    const tabToken = sessionStorage.getItem('smartshop_token');
    const tabUserStr = sessionStorage.getItem('smartshop_user');
    if (tabToken && tabToken !== 'null' && tabToken !== 'undefined') {
      let tabUser = null;
      try {
        tabUser = tabUserStr ? JSON.parse(tabUserStr) : null;
      } catch (_) {}
      return { token: tabToken, user: tabUser };
    }
  } catch (err) {
    console.warn('SessionStorage read warning:', err);
  }

  // 2. Secondary fallback for freshly launched tabs (based on URL route)
  try {
    const isAdminRoute = typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');
    if (isAdminRoute) {
      const adminToken = localStorage.getItem('smartshop_admin_token');
      const adminUserStr = localStorage.getItem('smartshop_admin_user');
      if (adminToken && adminToken !== 'null' && adminToken !== 'undefined') {
        let adminUser = null;
        try {
          adminUser = adminUserStr ? JSON.parse(adminUserStr) : null;
        } catch (_) {}
        // Copy to tab's sessionStorage for strict isolation going forward
        sessionStorage.setItem('smartshop_token', adminToken);
        if (adminUserStr) sessionStorage.setItem('smartshop_user', adminUserStr);
        return { token: adminToken, user: adminUser };
      }
    } else {
      const customerToken = localStorage.getItem('smartshop_customer_token');
      const customerUserStr = localStorage.getItem('smartshop_customer_user');
      if (customerToken && customerToken !== 'null' && customerToken !== 'undefined') {
        let customerUser = null;
        try {
          customerUser = customerUserStr ? JSON.parse(customerUserStr) : null;
        } catch (_) {}
        // Copy to tab's sessionStorage for strict isolation going forward
        sessionStorage.setItem('smartshop_token', customerToken);
        if (customerUserStr) sessionStorage.setItem('smartshop_user', customerUserStr);
        return { token: customerToken, user: customerUser };
      }
    }
  } catch (err) {
    console.warn('LocalStorage fallback read warning:', err);
  }

  return { token: null, user: null };
};

export const AuthProvider = ({ children }) => {
  const initial = getInitialSession();
  const [token, setToken] = useState(initial.token);
  const [user, setUser] = useState(initial.user);
  const [loading, setLoading] = useState(!!initial.token);

  const fetchUser = useCallback(async () => {
    const currentToken = sessionStorage.getItem('smartshop_token');
    if (!currentToken) {
      setUser(null);
      setToken(null);
      setLoading(false);
      return;
    }

    try {
      const { data } = await authService.getMe();
      const userData = data?.data || data?.user || data;
      setUser(userData);
      sessionStorage.setItem('smartshop_user', JSON.stringify(userData));

      // Update role-partitioned localStorage
      if (userData.role === 'ADMIN') {
        localStorage.setItem('smartshop_admin_user', JSON.stringify(userData));
      } else {
        localStorage.setItem('smartshop_customer_user', JSON.stringify(userData));
      }
    } catch (err) {
      console.error('Auth verification check failed:', err);
      if (err.response?.status === 401) {
        sessionStorage.removeItem('smartshop_token');
        sessionStorage.removeItem('smartshop_user');
        setToken(null);
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (token) {
      fetchUser();
    } else {
      setLoading(false);
    }
  }, [token, fetchUser]);

  const login = async (email, password, requestedRole = 'CUSTOMER') => {
    const { data } = await authService.login({ email, password, role: requestedRole });
    const payload = data?.data || data;
    const userData = payload?.user || payload;
    const newToken = payload?.token || data?.token;

    if (!newToken) {
      throw new Error(data?.message || 'Login failed: No authentication token received.');
    }

    // 1. Store in this tab's isolated sessionStorage
    sessionStorage.setItem('smartshop_token', newToken);
    sessionStorage.setItem('smartshop_user', JSON.stringify(userData));

    // 2. Store in role-partitioned localStorage (never overwrites other roles)
    if (userData.role === 'ADMIN') {
      localStorage.setItem('smartshop_admin_token', newToken);
      localStorage.setItem('smartshop_admin_user', JSON.stringify(userData));
    } else {
      localStorage.setItem('smartshop_customer_token', newToken);
      localStorage.setItem('smartshop_customer_user', JSON.stringify(userData));
    }

    setToken(newToken);
    setUser(userData);
    return userData;
  };

  const register = async (formData) => {
    const { data } = await authService.register(formData);
    const payload = data?.data || data;
    const userData = payload?.user || payload;
    const newToken = payload?.token || data?.token;

    if (!newToken) {
      throw new Error(data?.message || 'Registration failed: No authentication token received.');
    }

    sessionStorage.setItem('smartshop_token', newToken);
    sessionStorage.setItem('smartshop_user', JSON.stringify(userData));
    localStorage.setItem('smartshop_customer_token', newToken);
    localStorage.setItem('smartshop_customer_user', JSON.stringify(userData));

    setToken(newToken);
    setUser(userData);
    return userData;
  };

  const logout = () => {
    const currentRole = user?.role;

    // Clear current tab's isolated session
    sessionStorage.removeItem('smartshop_token');
    sessionStorage.removeItem('smartshop_user');

    // Clear matching role storage
    if (currentRole === 'ADMIN') {
      localStorage.removeItem('smartshop_admin_token');
      localStorage.removeItem('smartshop_admin_user');
    } else {
      localStorage.removeItem('smartshop_customer_token');
      localStorage.removeItem('smartshop_customer_user');
    }

    setToken(null);
    setUser(null);
  };

  const updateUser = (userData) => {
    setUser(userData);
    sessionStorage.setItem('smartshop_user', JSON.stringify(userData));
    if (userData.role === 'ADMIN') {
      localStorage.setItem('smartshop_admin_user', JSON.stringify(userData));
    } else {
      localStorage.setItem('smartshop_customer_user', JSON.stringify(userData));
    }
  };

  const value = {
    user,
    token,
    loading,
    isAuthenticated: !!user && !!token,
    isAdmin: user?.role === 'ADMIN',
    login,
    register,
    logout,
    updateUser,
    refreshUser: fetchUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
