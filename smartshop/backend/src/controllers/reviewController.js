const supabase = require('../config/supabase');
const { success, error } = require('../utils/response');
const mlService = require('../services/mlService');

/**
 * GET /api/products/:id/reviews
 */
const getProductReviews = async (req, res, next) => {
  try {
    const { id } = req.params;

    const { data: reviews, error: dbError } = await supabase
      .from('reviews')
      .select('*, users(id, name)')
      .eq('product_id', parseInt(id))
      .order('created_at', { ascending: false });

    if (dbError) throw dbError;

    return success(res, reviews);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/products/:id/reviews
 */
const createReview = async (req, res, next) => {
  try {
    const productId = parseInt(req.params.id);
    const { rating, review_text, order_id } = req.body;

    if (!order_id) {
      return error(res, 'Order ID is required to submit a review.', 400);
    }

    // Verify the user has a DELIVERED order for this product
    const { data: order } = await supabase
      .from('orders')
      .select('id, status, order_items(product_id)')
      .eq('id', order_id)
      .eq('user_id', req.user.id)
      .single();

    if (!order) {
      return error(res, 'Order not found.', 404);
    }

    if (order.status !== 'DELIVERED') {
      return error(res, 'You can only review products from delivered orders.', 400);
    }

    const hasProduct = order.order_items.some((item) => item.product_id === productId);
    if (!hasProduct) {
      return error(res, 'This product is not part of the specified order.', 400);
    }

    // Check if already reviewed
    const { data: existingReview } = await supabase
      .from('reviews')
      .select('id')
      .eq('user_id', req.user.id)
      .eq('product_id', productId)
      .eq('order_id', order_id)
      .single();

    if (existingReview) {
      return error(res, 'You have already reviewed this product for this order.', 409);
    }

    // Create review
    const { data: review, error: dbError } = await supabase
      .from('reviews')
      .insert({
        user_id: req.user.id,
        product_id: productId,
        order_id,
        rating,
        review_text,
      })
      .select('*, users(id, name)')
      .single();

    if (dbError) throw dbError;

    // Update product rating (average)
    const { data: allReviews } = await supabase
      .from('reviews')
      .select('rating')
      .eq('product_id', productId);

    if (allReviews && allReviews.length > 0) {
      const avgRating = allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length;
      await supabase
        .from('products')
        .update({
          rating: Math.round(avgRating * 10) / 10,
          review_count: allReviews.length,
        })
        .eq('id', productId);
    }

    // Trigger ML classification asynchronously (non-blocking)
    mlService.classifyReview({
      review_id: review.id,
      product_id: productId,
      rating: review.rating,
      review_text: review.review_text,
    }).catch((err) => {
      console.log('ML service not available (expected during development):', err.message);
    });

    return success(res, review, 'Review submitted successfully!', 201);
  } catch (err) {
    next(err);
  }
};

module.exports = { getProductReviews, createReview };
