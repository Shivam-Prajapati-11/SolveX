const { success, error } = require('../utils/response');
const mlService = require('../services/mlService');

/**
 * POST /api/ml/process-review
 * Manually trigger ML processing for a review
 * Structured for future FastAPI integration
 */
const processReview = async (req, res, next) => {
  try {
    const { review_id } = req.body;

    if (!review_id) {
      return error(res, 'review_id is required.', 400);
    }

    const result = await mlService.processReview(review_id);

    if (!result) {
      return error(res, 'ML service is currently unavailable. The review will be processed when the service is online.', 503);
    }

    return success(res, result, 'Review processed by ML service.');
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/ml/process-all
 * Batch process all unclassified reviews
 */
const processAllReviews = async (req, res, next) => {
  try {
    const count = await mlService.processUnclassifiedReviews();
    return success(res, { processed: count }, `${count} reviews processed.`);
  } catch (err) {
    next(err);
  }
};

module.exports = { processReview, processAllReviews };
