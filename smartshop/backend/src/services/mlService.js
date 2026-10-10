const axios = require('axios');
const supabase = require('../config/supabase');

const ML_API_URL = process.env.ML_API_URL || 'http://localhost:8000';

/**
 * ML Service abstraction layer
 * Handles communication with the external FastAPI ML backend
 * for complaint classification.
 *
 * The ML backend is a SEPARATE application that will be connected later.
 * This service gracefully handles the case where the ML backend is not available.
 */

/**
 * Send a review to the ML backend for classification
 * POST ${ML_API_URL}/predict
 *
 * @param {Object} reviewData - { review_id, product_id, rating, review_text }
 * @returns {Object|null} ML prediction or null if service unavailable
 */
const classifyReview = async (reviewData) => {
  try {
    const response = await axios.post(`${ML_API_URL}/predict`, {
      review_id: reviewData.review_id,
      product_id: reviewData.product_id,
      rating: reviewData.rating,
      text: reviewData.review_text,
      review_text: reviewData.review_text,
    }, {
      timeout: 10000, // 10 second timeout
      headers: { 'Content-Type': 'application/json' },
    });

    const prediction = response.data;

    // If ML service returned a valid prediction, update the review in database
    if (prediction && prediction.category) {
      await supabase
        .from('reviews')
        .update({
          ml_processed: true,
          ml_category: prediction.category,
          ml_confidence: prediction.confidence,
          ml_severity: prediction.severity_score,
          ml_priority: prediction.priority,
          ml_department: prediction.department,
        })
        .eq('id', reviewData.review_id);

      console.log(`ML classification for review ${reviewData.review_id}: ${prediction.category} (${prediction.confidence})`);
    }

    return prediction;
  } catch (err) {
    // ML service is not available — this is expected during development
    console.log(`ML Service unavailable: ${err.message}`);
    return null;
  }
};

/**
 * Process an existing review through the ML pipeline
 * Used for batch processing or retry
 *
 * @param {number} reviewId - The review ID to process
 * @returns {Object|null} ML prediction or null
 */
const processReview = async (reviewId) => {
  try {
    const { data: review, error: dbError } = await supabase
      .from('reviews')
      .select('id, product_id, rating, review_text')
      .eq('id', reviewId)
      .single();

    if (dbError || !review) {
      throw new Error('Review not found');
    }

    return await classifyReview({
      review_id: review.id,
      product_id: review.product_id,
      rating: review.rating,
      review_text: review.review_text,
    });
  } catch (err) {
    console.error(`Error processing review ${reviewId}:`, err.message);
    return null;
  }
};

/**
 * Batch process all unprocessed reviews
 * Useful for when the ML service comes online after reviews were submitted
 *
 * @returns {number} Number of reviews processed
 */
const processUnclassifiedReviews = async () => {
  try {
    const { data: reviews, error: dbError } = await supabase
      .from('reviews')
      .select('id, product_id, rating, review_text')
      .eq('ml_processed', false);

    if (dbError) throw dbError;

    let processedCount = 0;
    for (const review of reviews) {
      const result = await classifyReview({
        review_id: review.id,
        product_id: review.product_id,
        rating: review.rating,
        review_text: review.review_text,
      });
      if (result) processedCount++;
    }

    return processedCount;
  } catch (err) {
    console.error('Error in batch processing:', err.message);
    return 0;
  }
};

module.exports = {
  classifyReview,
  processReview,
  processUnclassifiedReviews,
};
