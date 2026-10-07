const supabase = require('../config/supabase');
const { success, error } = require('../utils/response');

/**
 * POST /api/orders
 * Creates an order from the user's cart
 */
const createOrder = async (req, res, next) => {
  try {
    const { shipping_address, phone, payment_method = 'Cash on Delivery' } = req.body;

    if (!shipping_address || !phone) {
      return error(res, 'Shipping address and phone are required.', 400);
    }

    // Get cart items
    const { data: cartItems, error: cartError } = await supabase
      .from('cart_items')
      .select('*, products(id, name, price, discount_price, stock)')
      .eq('user_id', req.user.id);

    if (cartError) throw cartError;

    if (!cartItems || cartItems.length === 0) {
      return error(res, 'Your cart is empty.', 400);
    }

    // Validate stock and calculate total
    let totalAmount = 0;
    const orderItemsData = [];

    for (const item of cartItems) {
      if (item.quantity > item.products.stock) {
        return error(res, `Insufficient stock for ${item.products.name}.`, 400);
      }
      const price = item.products.discount_price || item.products.price;
      totalAmount += price * item.quantity;
      orderItemsData.push({
        product_id: item.product_id,
        quantity: item.quantity,
        price: price,
      });
    }

    // Create the order
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert({
        user_id: req.user.id,
        total_amount: totalAmount,
        shipping_address,
        phone,
        payment_method,
        status: 'PLACED',
      })
      .select()
      .single();

    if (orderError) throw orderError;

    // Create order items
    const orderItems = orderItemsData.map((item) => ({
      ...item,
      order_id: order.id,
    }));

    const { error: itemsError } = await supabase
      .from('order_items')
      .insert(orderItems);

    if (itemsError) throw itemsError;

    // Decrement stock for each product
    for (const item of cartItems) {
      const newStock = item.products.stock - item.quantity;
      await supabase
        .from('products')
        .update({ stock: newStock })
        .eq('id', item.product_id);
    }

    // Clear cart
    await supabase
      .from('cart_items')
      .delete()
      .eq('user_id', req.user.id);

    // Fetch complete order with items
    const { data: completeOrder } = await supabase
      .from('orders')
      .select('*, order_items(*, products(id, name, image_url))')
      .eq('id', order.id)
      .single();

    return success(res, completeOrder, 'Order placed successfully!', 201);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/orders
 */
const getOrders = async (req, res, next) => {
  try {
    let query = supabase
      .from('orders')
      .select('*, order_items(*, products(id, name, image_url))')
      .order('created_at', { ascending: false });

    // Admin sees all orders, customer sees only their own
    if (req.user.role !== 'ADMIN') {
      query = query.eq('user_id', req.user.id);
    }

    const { data: orders, error: dbError } = await query;

    if (dbError) throw dbError;

    return success(res, orders);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/orders/:id
 */
const getOrderById = async (req, res, next) => {
  try {
    const { id } = req.params;

    let query = supabase
      .from('orders')
      .select('*, order_items(*, products(id, name, image_url, price, discount_price))')
      .eq('id', parseInt(id));

    if (req.user.role !== 'ADMIN') {
      query = query.eq('user_id', req.user.id);
    }

    const { data: order, error: dbError } = await query.single();

    if (dbError || !order) {
      return error(res, 'Order not found.', 404);
    }

    return success(res, order);
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/orders/:id/status (Admin only)
 */
const updateOrderStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ['PLACED', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
    if (!status || !validStatuses.includes(status)) {
      return error(res, `Status must be one of: ${validStatuses.join(', ')}`, 400);
    }

    const { data: order, error: dbError } = await supabase
      .from('orders')
      .update({ status })
      .eq('id', parseInt(id))
      .select()
      .single();

    if (dbError) throw dbError;

    if (!order) {
      return error(res, 'Order not found.', 404);
    }

    return success(res, order, `Order status updated to ${status}.`);
  } catch (err) {
    next(err);
  }
};

module.exports = { createOrder, getOrders, getOrderById, updateOrderStatus };
