const express = require('express');
const { protect, authorize } = require('../middleware/authMiddleware');
const maintenanceController = require('../controllers/maintenanceController');
const { maintenanceRules, ticketStatusRule } = require('../utils/validators');

const router = express.Router();

router.use(protect);

router.param('id', (req, res, next, id) => {
  if (!/^\d+$/.test(id)) {
    return res.status(400).json({ message: 'Invalid id' });
  }
  next();
});

// Resident: report a fault in their room and track their own history.
router.post('/', authorize('resident'), maintenanceRules(), maintenanceController.submitRequest);
router.get('/me', authorize('resident'), maintenanceController.listMine);

// Admin/Warden/Staff: triage the hostel's maintenance queue.
router.get('/', authorize('admin', 'warden', 'staff'), maintenanceController.listRequests);
router.patch(
  '/:id',
  authorize('admin', 'warden', 'staff'),
  [ticketStatusRule()],
  maintenanceController.updateStatus
);

module.exports = router;
