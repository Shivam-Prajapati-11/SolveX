const express = require('express');
const router = express.Router();
const { getDashboardStats, getUsers, getAllReviews } = require('../controllers/adminController');
const { auth } = require('../middleware/auth');
const { admin } = require('../middleware/admin');

router.use(auth, admin);

router.get('/dashboard', getDashboardStats);
router.get('/users', getUsers);
router.get('/reviews', getAllReviews);

module.exports = router;
