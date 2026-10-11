import api from './api';

export const complaintService = {
  createComplaint: (data) => api.post('/complaints', data),
  getMyComplaints: () => api.get('/complaints/my'),
  getOrderComplaints: (orderId) => api.get(`/complaints/order/${orderId}`),
};

export default complaintService;
