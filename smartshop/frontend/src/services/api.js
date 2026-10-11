import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Retrieve the active authentication token with strict tab session isolation.
 * Priority 1: sessionStorage (unique to this specific browser tab)
 * Priority 2: role-partitioned localStorage fallback for newly opened tabs
 */
export const getActiveToken = () => {
  // 1. Check tab-scoped sessionStorage first
  const sessionToken = sessionStorage.getItem('smartshop_token');
  if (sessionToken && sessionToken !== 'null' && sessionToken !== 'undefined') {
    return sessionToken;
  }

  // 2. Route-aware fallback from role-partitioned localStorage
  try {
    const isAdminPath = typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');
    if (isAdminPath) {
      const adminToken = localStorage.getItem('smartshop_admin_token');
      if (adminToken && adminToken !== 'null' && adminToken !== 'undefined') {
        sessionStorage.setItem('smartshop_token', adminToken);
        const adminUser = localStorage.getItem('smartshop_admin_user');
        if (adminUser) sessionStorage.setItem('smartshop_user', adminUser);
        return adminToken;
      }
    } else {
      const customerToken = localStorage.getItem('smartshop_customer_token');
      if (customerToken && customerToken !== 'null' && customerToken !== 'undefined') {
        sessionStorage.setItem('smartshop_token', customerToken);
        const custUser = localStorage.getItem('smartshop_customer_user');
        if (custUser) sessionStorage.setItem('smartshop_user', custUser);
        return customerToken;
      }
    }
  } catch (err) {
    console.warn('Storage access warning in getActiveToken:', err);
  }

  return null;
};

// Request interceptor — attach JWT token with tab isolation
api.interceptors.request.use(
  (config) => {
    const token = getActiveToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor — handle 401 auth expiration
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Clear tab-isolated session
      sessionStorage.removeItem('smartshop_token');
      sessionStorage.removeItem('smartshop_user');

      try {
        const isAdminPath = typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');
        if (isAdminPath) {
          localStorage.removeItem('smartshop_admin_token');
          localStorage.removeItem('smartshop_admin_user');
        } else {
          localStorage.removeItem('smartshop_customer_token');
          localStorage.removeItem('smartshop_customer_user');
        }
      } catch (_) {}

      // Only redirect if not already on login page
      if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
