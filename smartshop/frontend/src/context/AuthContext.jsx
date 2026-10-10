import { createContext, useState, useEffect, useCallback } from 'react';
import authService from '../services/authService';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('smartshop_token'));
  const [loading, setLoading] = useState(true);

  const fetchUser = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await authService.getMe();
      const userData = data?.data || data?.user || data;
      setUser(userData);
    } catch (err) {
      console.error('Auth check failed:', err);
      localStorage.removeItem('smartshop_token');
      localStorage.removeItem('smartshop_user');
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  const login = async (email, password) => {
    const { data } = await authService.login({ email, password });
    const payload = data?.data || data;
    const userData = payload?.user || payload;
    const newToken = payload?.token || data?.token;
    if (!newToken) {
      throw new Error(data?.message || 'Login failed: No authentication token received.');
    }
    localStorage.setItem('smartshop_token', newToken);
    localStorage.setItem('smartshop_user', JSON.stringify(userData));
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
    localStorage.setItem('smartshop_token', newToken);
    localStorage.setItem('smartshop_user', JSON.stringify(userData));
    setToken(newToken);
    setUser(userData);
    return userData;
  };

  const logout = () => {
    localStorage.removeItem('smartshop_token');
    localStorage.removeItem('smartshop_user');
    setToken(null);
    setUser(null);
  };

  const updateUser = (userData) => {
    setUser(userData);
    localStorage.setItem('smartshop_user', JSON.stringify(userData));
  };

  const value = {
    user,
    token,
    loading,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'ADMIN',
    login,
    register,
    logout,
    updateUser,
    refreshUser: fetchUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
