import { createContext, useState, useEffect, useCallback, useContext } from 'react';
import cartService from '../services/cartService';
import { AuthContext } from './AuthContext';

export const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const { isAuthenticated } = useContext(AuthContext);
  const [cartItems, setCartItems] = useState([]);
  const [cartTotal, setCartTotal] = useState(0);
  const [cartCount, setCartCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const fetchCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCartItems([]);
      setCartTotal(0);
      setCartCount(0);
      return;
    }
    try {
      setLoading(true);
      const { data } = await cartService.getCart();
      const payload = data?.data || data || {};
      const items = payload.items || (Array.isArray(payload) ? payload : []);
      setCartItems(items);
      setCartTotal(payload.total || payload.subtotal || 0);
      setCartCount(items.reduce((sum, item) => sum + (item.quantity || 1), 0));
    } catch (err) {
      console.error('Failed to fetch cart:', err);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const addToCart = async (productId, quantity = 1) => {
    const { data } = await cartService.addToCart(productId, quantity);
    await fetchCart();
    return data;
  };

  const updateQuantity = async (cartItemId, quantity) => {
    await cartService.updateCartItem(cartItemId, quantity);
    await fetchCart();
  };

  const removeItem = async (cartItemId) => {
    await cartService.removeCartItem(cartItemId);
    await fetchCart();
  };

  const clearCart = async () => {
    await cartService.clearCart();
    setCartItems([]);
    setCartTotal(0);
    setCartCount(0);
  };

  const value = {
    cartItems,
    cartTotal,
    cartCount,
    loading,
    addToCart,
    updateQuantity,
    removeItem,
    clearCart,
    refreshCart: fetchCart,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};
