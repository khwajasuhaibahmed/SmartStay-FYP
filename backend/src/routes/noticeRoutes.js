const express = require('express');
const { protect, authorize } = require('../middleware/authMiddleware');
const noticeController = require('../controllers/noticeController');
const { noticeRules } = require('../utils/validators');

const router = express.Router();

router.use(protect);

router.param('id', (req, res, next, id) => {
  if (!/^\d+$/.test(id)) {
    return res.status(400).json({ message: 'Invalid id' });
  }
  next();
});

// Resident: notices for the hostel (and their branch).
router.get('/me', authorize('resident'), noticeController.listForResident);

// Admin/Warden: post and manage notices.
router.get('/', authorize('admin', 'warden'), noticeController.listNotices);
router.post('/', authorize('admin', 'warden'), noticeRules(), noticeController.createNotice);
router.delete('/:id', authorize('admin', 'warden'), noticeController.deleteNotice);

module.exports = router;
