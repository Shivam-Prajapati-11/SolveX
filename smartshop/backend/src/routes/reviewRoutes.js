const express = require('express');
const router = express.Router();
const { getProductReviews, createReview } = require('../controllers/reviewController');
const { auth } = require('../middleware/auth');
const { validate, reviewSchema } = require('../middleware/validate');

router.get('/products/:id/reviews', getProductReviews);
router.post('/products/:id/reviews', auth, validate(reviewSchema), createReview);

module.exports = router;
