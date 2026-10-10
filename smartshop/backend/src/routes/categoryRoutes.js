const express = require('express');
const router = express.Router();
const { getCategories, createCategory } = require('../controllers/categoryController');
const { auth } = require('../middleware/auth');
const { admin } = require('../middleware/admin');

router.get('/', getCategories);
router.post('/', auth, admin, createCategory);

module.exports = router;
