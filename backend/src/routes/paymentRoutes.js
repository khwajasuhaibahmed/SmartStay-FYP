const express = require('express');
const { protect, authorize } = require('../middleware/authMiddleware');
const paymentController = require('../controllers/paymentController');
const { paymentRules } = require('../utils/validators');

const router = express.Router();

// Admin + Warden only: Resident & Payment Management is a staff-side module.
router.use(protect, authorize('admin', 'warden'));

router.param('id', (req, res, next, id) => {
  if (!/^\d+$/.test(id)) {
    return res.status(400).json({ message: 'Invalid id' });
  }
  next();
});

router.get('/', paymentController.listPayments);
router.get('/dues', paymentController.getDues);
router.get('/report', paymentController.getMonthlyReport);
router.get('/resident/:residentId', paymentController.listForResident);
router.post('/', paymentRules(), paymentController.recordPayment);
router.patch('/:id/mark-paid', paymentController.markPaid);

module.exports = router;
