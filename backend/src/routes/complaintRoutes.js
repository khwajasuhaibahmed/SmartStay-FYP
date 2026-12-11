const express = require('express');
const { protect, authorize } = require('../middleware/authMiddleware');
const complaintController = require('../controllers/complaintController');
const { complaintRules, ticketStatusRule } = require('../utils/validators');

const router = express.Router();

router.use(protect);

router.param('id', (req, res, next, id) => {
  if (!/^\d+$/.test(id)) {
    return res.status(400).json({ message: 'Invalid id' });
  }
  next();
});

// Resident: file a complaint and track their own history.
router.post('/', authorize('resident'), complaintRules(), complaintController.submitComplaint);
router.get('/me', authorize('resident'), complaintController.listMine);

// Admin/Warden/Staff: triage the hostel's complaint queue.
router.get('/', authorize('admin', 'warden', 'staff'), complaintController.listComplaints);
router.patch(
  '/:id',
  authorize('admin', 'warden', 'staff'),
  [ticketStatusRule()],
  complaintController.updateStatus
);

module.exports = router;
