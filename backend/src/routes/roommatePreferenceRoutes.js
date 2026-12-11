const express = require('express');
const { protect, authorize } = require('../middleware/authMiddleware');
const roommatePreferenceController = require('../controllers/roommatePreferenceController');
const { roommatePreferenceRules } = require('../utils/validators');

const router = express.Router();

router.use(protect);

// Resident: view and edit their own questionnaire.
router.get('/me', authorize('resident'), roommatePreferenceController.getMine);
router.put('/me', authorize('resident'), roommatePreferenceRules(), roommatePreferenceController.saveMine);

// Admin/Warden: every resident's preferences, to judge roommate compatibility.
router.get('/', authorize('admin', 'warden'), roommatePreferenceController.listPreferences);

module.exports = router;
