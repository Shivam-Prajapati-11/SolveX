const supabase = require('../config/supabase');
const { success, error } = require('../utils/response');

/**
 * GET /api/cart
 */
const getCart = async (req, res, next) => {
  try {
    const { data: cartItems, error: dbError } = await supabase
      .from('cart_items')
      .select('*, products(id, name, price, discount_price, image_url, stock)')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: true });

    if (dbError) throw dbError;

    // Calculate totals
    let subtotal = 0;
    const items = cartItems.map((item) => {
      const price = item.products.discount_price || item.products.price;
      const itemTotal = price * item.quantity;
      subtotal += itemTotal;
      return { ...item, item_total: itemTotal };
    });

    return success(res, { items, subtotal, total: subtotal });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/cart
 */
const addToCart = async (req, res, next) => {
  try {
    const { product_id, quantity = 1 } = req.body;

    if (!product_id) {
      return error(res, 'Product ID is required.', 400);
    }

    // Check product exists and has stock
    const { data: product } = await supabase
      .from('products')
      .select('id, stock')
      .eq('id', product_id)
      .single();

    if (!product) {
      return error(res, 'Product not found.', 404);
    }

    if (product.stock < quantity) {
      return error(res, 'Insufficient stock available.', 400);
    }

    // Check if already in cart
    const { data: existing } = await supabase
      .from('cart_items')
      .select('id, quantity')
      .eq('user_id', req.user.id)
      .eq('product_id', product_id)
      .single();

    if (existing) {
      const newQty = existing.quantity + quantity;
      if (newQty > product.stock) {
        return error(res, 'Cannot add more than available stock.', 400);
      }

      const { data: updated, error: dbError } = await supabase
        .from('cart_items')
        .update({ quantity: newQty })
        .eq('id', existing.id)
        .select('*, products(id, name, price, discount_price, image_url, stock)')
        .single();

      if (dbError) throw dbError;
      return success(res, updated, 'Cart updated.');
    }

    const { data: cartItem, error: dbError } = await supabase
      .from('cart_items')
      .insert({ user_id: req.user.id, product_id, quantity })
      .select('*, products(id, name, price, discount_price, image_url, stock)')
      .single();

    if (dbError) throw dbError;

    return success(res, cartItem, 'Product added to cart.', 201);
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/cart/:id
 */
const updateCartItem = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { quantity } = req.body;

    if (!quantity || quantity < 1) {
      return error(res, 'Quantity must be at least 1.', 400);
    }

    // Get the cart item to check product stock
    const { data: cartItem } = await supabase
      .from('cart_items')
      .select('*, products(stock)')
      .eq('id', parseInt(id))
      .eq('user_id', req.user.id)
      .single();

    if (!cartItem) {
      return error(res, 'Cart item not found.', 404);
    }

    if (quantity > cartItem.products.stock) {
      return error(res, 'Cannot exceed available stock.', 400);
    }

    const { data: updated, error: dbError } = await supabase
      .from('cart_items')
      .update({ quantity })
      .eq('id', parseInt(id))
      .eq('user_id', req.user.id)
      .select('*, products(id, name, price, discount_price, image_url, stock)')
      .single();

    if (dbError) throw dbError;

    return success(res, updated, 'Cart item updated.');
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/cart/:id
 */
const removeCartItem = async (req, res, next) => {
  try {
    const { id } = req.params;

    const { error: dbError } = await supabase
      .from('cart_items')
      .delete()
      .eq('id', parseInt(id))
      .eq('user_id', req.user.id);

    if (dbError) throw dbError;

    return success(res, null, 'Item removed from cart.');
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/cart (clear all)
 */
const clearCart = async (req, res, next) => {
  try {
    const { error: dbError } = await supabase
      .from('cart_items')
      .delete()
      .eq('user_id', req.user.id);

    if (dbError) throw dbError;

    return success(res, null, 'Cart cleared.');
  } catch (err) {
    next(err);
  }
};

module.exports = { getCart, addToCart, updateCartItem, removeCartItem, clearCart };
