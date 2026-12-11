const { validationResult } = require('express-validator');
const noticeModel = require('../models/noticeModel');
const residentModel = require('../models/residentModel');
const auditModel = require('../models/auditModel');

// =========================================================
// NOTICES (Module 4 - Resident Portal)
// =========================================================

// Admin/Warden: every notice posted in this hostel.
async function listNotices(req, res) {
  try {
    const notices = await noticeModel.listForHostel(req.user.hostelId);
    return res.json({ notices });
  } catch (err) {
    console.error('ListNotices error:', err);
    return res.status(500).json({ message: 'Server error while fetching notices' });
  }
}

// Resident: hostel-wide notices plus ones scoped to their own branch.
async function listForResident(req, res) {
  try {
    const resident = await residentModel.findResidentByUserId(req.user.id);
    const branchId = resident ? await residentModel.findResidentBranchId(resident.id) : null;
    const notices = await noticeModel.listForResident(req.user.hostelId, branchId);
    return res.json({ notices });
  } catch (err) {
    console.error('ListNoticesForResident error:', err);
    return res.status(500).json({ message: 'Server error while fetching notices' });
  }
}

// Admin/Warden: post a notice, hostel-wide or scoped to one branch.
async function createNotice(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { title, body, branchId } = req.body;

  try {
    const notice = await noticeModel.createNotice({
      hostelId: req.user.hostelId,
      title,
      body,
      branchId,
      createdBy: req.user.id,
    });
    await auditModel.logAction(req.user.id, 'NOTICE_POSTED', `Posted notice "${title}"`);
    return res.status(201).json({ message: 'Notice posted.', notice });
  } catch (err) {
    console.error('CreateNotice error:', err);
    return res.status(500).json({ message: 'Server error while posting the notice' });
  }
}

// Admin/Warden: take down a notice.
async function deleteNotice(req, res) {
  const id = Number(req.params.id);

  try {
    const deleted = await noticeModel.deleteNotice(id, req.user.hostelId);
    if (!deleted) {
      return res.status(404).json({ message: 'Notice not found' });
    }
    await auditModel.logAction(req.user.id, 'NOTICE_DELETED', `Deleted notice #${id}`);
    return res.json({ message: 'Notice removed.' });
  } catch (err) {
    console.error('DeleteNotice error:', err);
    return res.status(500).json({ message: 'Server error while removing the notice' });
  }
}

module.exports = { listNotices, listForResident, createNotice, deleteNotice };
