import api from './api';

export const cartService = {
  getCart: () => api.get('/cart'),
  addToCart: (product_id, quantity = 1) => api.post('/cart', { product_id, quantity }),
  updateCartItem: (id, quantity) => api.put(`/cart/${id}`, { quantity }),
  removeCartItem: (id) => api.delete(`/cart/${id}`),
  clearCart: () => api.delete('/cart/clear'),
};

export default cartService;
