const supabase = require('../config/supabase');
const { success, error } = require('../utils/response');

/**
 * GET /api/admin/dashboard
 * Returns aggregate statistics for the admin dashboard
 */
const getDashboardStats = async (req, res, next) => {
  try {
    // Total users
    const { count: totalUsers } = await supabase
      .from('users')
      .select('*', { count: 'exact', head: true });

    // Total products
    const { count: totalProducts } = await supabase
      .from('products')
      .select('*', { count: 'exact', head: true });

    // Total orders
    const { count: totalOrders } = await supabase
      .from('orders')
      .select('*', { count: 'exact', head: true });

    // Total reviews
    const { count: totalReviews } = await supabase
      .from('reviews')
      .select('*', { count: 'exact', head: true });

    // Total sales (sum of delivered orders)
    const { data: salesData } = await supabase
      .from('orders')
      .select('total_amount')
      .eq('status', 'DELIVERED');

    const totalSales = salesData
      ? salesData.reduce((sum, order) => sum + parseFloat(order.total_amount), 0)
      : 0;

    // Recent orders
    const { data: recentOrders } = await supabase
      .from('orders')
      .select('*, users(name, email)')
      .order('created_at', { ascending: false })
      .limit(5);

    // Orders by status
    const { data: allOrders } = await supabase
      .from('orders')
      .select('status');

    const ordersByStatus = {};
    if (allOrders) {
      allOrders.forEach((order) => {
        ordersByStatus[order.status] = (ordersByStatus[order.status] || 0) + 1;
      });
    }

    return success(res, {
      totalUsers,
      totalProducts,
      totalOrders,
      totalReviews,
      totalSales,
      recentOrders,
      ordersByStatus,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/admin/users
 */
const getUsers = async (req, res, next) => {
  try {
    const { data: users, error: dbError } = await supabase
      .from('users')
      .select('id, name, email, phone, role, created_at')
      .order('created_at', { ascending: false });

    if (dbError) throw dbError;

    return success(res, users);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/admin/reviews
 */
const getAllReviews = async (req, res, next) => {
  try {
    const { data: reviews, error: dbError } = await supabase
      .from('reviews')
      .select('*, users(id, name, email), products(id, name)')
      .order('created_at', { ascending: false });

    if (dbError) throw dbError;

    return success(res, reviews);
  } catch (err) {
    next(err);
  }
};

module.exports = { getDashboardStats, getUsers, getAllReviews };
