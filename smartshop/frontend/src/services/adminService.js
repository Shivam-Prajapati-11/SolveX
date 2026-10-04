import api from './api';

export const adminService = {
  getDashboardStats: () => api.get('/admin/dashboard'),
  getUsers: () => api.get('/admin/users'),
  getAllReviews: () => api.get('/admin/reviews'),
  updateOrderStatus: (id, status) => api.put(`/orders/${id}/status`, { status }),
};

export default adminService;
