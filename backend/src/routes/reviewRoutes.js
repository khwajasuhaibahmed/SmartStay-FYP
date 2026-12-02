const express = require('express');
const { protect, authorize } = require('../middleware/authMiddleware');
const { reviewRules } = require('../utils/validators');
const reviewController = require('../controllers/reviewController');

const router = express.Router();

// Only Residents rate their own hostel; one review per resident, editable.
router.post('/', protect, authorize('resident'), reviewRules(), reviewController.submitReview);
router.get('/me', protect, authorize('resident'), reviewController.getMyReview);

module.exports = router;
