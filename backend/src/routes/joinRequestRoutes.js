const express = require('express');
const { body } = require('express-validator');
const { protect, authorize } = require('../middleware/authMiddleware');
const { idRule } = require('../utils/validators');
const joinRequestController = require('../controllers/joinRequestController');

const router = express.Router();

const codeRule = body('code')
  .trim()
  .matches(/^\d{6}$/)
  .withMessage('The code must be 6 digits');

// Resident: request to join a hostel, check status, redeem the emailed code.
router.post(
  '/',
  protect,
  authorize('resident'),
  [idRule('hostelId', 'hostel')],
  joinRequestController.requestToJoin
);
router.get('/me', protect, authorize('resident'), joinRequestController.getMyRequest);
router.post('/redeem', protect, authorize('resident'), [codeRule], joinRequestController.redeemCode);

// Warden/Admin: review pending requests for their own hostel.
router.get('/', protect, authorize('admin', 'warden'), joinRequestController.listPending);
router.post('/:id/approve', protect, authorize('admin', 'warden'), joinRequestController.approveRequest);
router.post('/:id/reject', protect, authorize('admin', 'warden'), joinRequestController.rejectRequest);

module.exports = router;
