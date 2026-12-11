const express = require('express');
const { protect, authorize } = require('../middleware/authMiddleware');
const residentController = require('../controllers/residentController');
const { onboardResidentRules } = require('../utils/validators');

const router = express.Router();

// Admin + Warden only: Resident & Payment Management is a staff-side module.
router.use(protect, authorize('admin', 'warden'));

router.param('id', (req, res, next, id) => {
  if (!/^\d+$/.test(id)) {
    return res.status(400).json({ message: 'Invalid id' });
  }
  next();
});

router.get('/', residentController.listResidents);
router.get('/free-beds', residentController.getFreeBeds);
router.post('/onboard', onboardResidentRules(), residentController.onboardResident);
router.post('/:id/check-out', residentController.checkOutResident);

module.exports = router;
