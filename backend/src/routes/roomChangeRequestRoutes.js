const express = require('express');
const { protect, authorize } = require('../middleware/authMiddleware');
const roomChangeRequestController = require('../controllers/roomChangeRequestController');
const { roomChangeRequestRules, requestStatusRule } = require('../utils/validators');

const router = express.Router();

router.use(protect);

router.param('id', (req, res, next, id) => {
  if (!/^\d+$/.test(id)) {
    return res.status(400).json({ message: 'Invalid id' });
  }
  next();
});

// Resident: request a room change and track their own history.
router.post('/', authorize('resident'), roomChangeRequestRules(), roomChangeRequestController.submitRequest);
router.get('/me', authorize('resident'), roomChangeRequestController.listMine);
router.get('/room-types', authorize('resident'), roomChangeRequestController.listRoomTypes);

// Admin/Warden: review the hostel's room change requests.
router.get('/', authorize('admin', 'warden'), roomChangeRequestController.listRequests);
router.patch(
  '/:id',
  authorize('admin', 'warden'),
  [requestStatusRule()],
  roomChangeRequestController.updateStatus
);

module.exports = router;
