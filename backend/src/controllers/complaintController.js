const { validationResult } = require('express-validator');
const complaintModel = require('../models/complaintModel');
const residentModel = require('../models/residentModel');
const auditModel = require('../models/auditModel');

// =========================================================
// COMPLAINTS (Module 4 - Resident Portal)
// =========================================================

// Resident: submit a new complaint against their own hostel stay.
async function submitComplaint(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const resident = await residentModel.findResidentByUserId(req.user.id);
    if (!resident) {
      return res.status(409).json({ message: 'Only onboarded residents can file a complaint.' });
    }

    const { category, priority, description } = req.body;
    const complaint = await complaintModel.submitComplaint({
      residentId: resident.id,
      category,
      priority,
      description,
    });
    return res.status(201).json({ message: 'Complaint submitted.', complaint });
  } catch (err) {
    console.error('SubmitComplaint error:', err);
    return res.status(500).json({ message: 'Server error while submitting your complaint' });
  }
}

// Resident: their own complaint history.
async function listMine(req, res) {
  try {
    const resident = await residentModel.findResidentByUserId(req.user.id);
    if (!resident) {
      return res.json({ complaints: [] });
    }
    const complaints = await complaintModel.listForResident(resident.id);
    return res.json({ complaints });
  } catch (err) {
    console.error('ListMyComplaints error:', err);
    return res.status(500).json({ message: 'Server error while fetching your complaints' });
  }
}

// Admin/Warden/Staff: the hostel's complaint queue, optionally filtered by status.
async function listComplaints(req, res) {
  try {
    const complaints = await complaintModel.listComplaints(req.user.hostelId, req.query.status);
    return res.json({ complaints });
  } catch (err) {
    console.error('ListComplaints error:', err);
    return res.status(500).json({ message: 'Server error while fetching complaints' });
  }
}

// Admin/Warden/Staff: triage a complaint (pick up or resolve).
async function updateStatus(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const id = Number(req.params.id);
  const { status } = req.body;

  try {
    const complaint = await complaintModel.findComplaint(id, req.user.hostelId);
    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }

    const updated = await complaintModel.updateStatus(id, {
      status,
      assignedStaffId: status === 'in_progress' ? req.user.id : null,
    });
    await auditModel.logAction(req.user.id, 'COMPLAINT_UPDATED', `Complaint #${id} set to ${status}`);
    return res.json({ message: 'Complaint updated.', complaint: updated });
  } catch (err) {
    console.error('UpdateComplaintStatus error:', err);
    return res.status(500).json({ message: 'Server error while updating the complaint' });
  }
}

module.exports = { submitComplaint, listMine, listComplaints, updateStatus };
