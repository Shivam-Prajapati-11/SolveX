const express = require('express');
const router = express.Router();
const { processReview, processAllReviews } = require('../controllers/mlController');
const { auth } = require('../middleware/auth');
const { admin } = require('../middleware/admin');

// ML routes are admin-only
router.use(auth, admin);

router.post('/process-review', processReview);
router.post('/process-all', processAllReviews);

module.exports = router;
