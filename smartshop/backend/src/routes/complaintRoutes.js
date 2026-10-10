const express = require('express');
const router = express.Router();
const {
  createComplaint,
  getMyComplaints,
  getOrderComplaints,
  updateComplaintStatus,
} = require('../controllers/complaintController');
const { auth } = require('../middleware/auth');

router.post('/', auth, createComplaint);
router.get('/my', auth, getMyComplaints);
router.get('/order/:orderId', auth, getOrderComplaints);
router.put('/:ticketId/status', updateComplaintStatus);

module.exports = router;
