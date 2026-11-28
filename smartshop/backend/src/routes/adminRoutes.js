const express = require('express');
const router = express.Router();
const { getDashboardStats, getUsers, getAllReviews } = require('../controllers/adminController');
const { auth } = require('../middleware/auth');
const { admin, requireGeneralAdmin } = require('../middleware/admin');

// All admin routes require valid authentication
router.use(auth);

// Dashboard overview & reviews: Accessible by both General Admin and Team Admins
router.get('/dashboard', admin, getDashboardStats);
router.get('/reviews', admin, getAllReviews);

// User and admin management: Strict RBAC - Only General Admin can access
router.get('/users', requireGeneralAdmin, getUsers);

module.exports = router;
