import api from './api';

export const reviewService = {
  getProductReviews: (productId) => api.get(`/products/${productId}/reviews`),
  createReview: (productId, data) => api.post(`/products/${productId}/reviews`, data),
};

export default reviewService;
