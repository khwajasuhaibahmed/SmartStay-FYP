const { validationResult } = require('express-validator');
const residentModel = require('../models/residentModel');
const auditModel = require('../models/auditModel');

// =========================================================
// RESIDENT & PAYMENT MANAGEMENT (Module 3)
// =========================================================

async function listResidents(req, res) {
  try {
    const residents = await residentModel.listResidents(req.user.hostelId);
    const pending = await residentModel.listPendingOnboarding(req.user.hostelId);
    return res.json({ residents, pending });
  } catch (err) {
    console.error('ListResidents error:', err);
    return res.status(500).json({ message: 'Server error while fetching residents' });
  }
}

async function getFreeBeds(req, res) {
  try {
    const beds = await residentModel.listFreeBeds(req.user.hostelId);
    return res.json({ beds });
  } catch (err) {
    console.error('GetFreeBeds error:', err);
    return res.status(500).json({ message: 'Server error while fetching free beds' });
  }
}

async function onboardResident(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { userId, bedId, cnic, guardianName, guardianContact, emergencyContact, checkInDate } = req.body;

  try {
    const existing = await residentModel.findResidentByUserId(userId);
    if (existing) {
      return res.status(409).json({ message: 'This resident is already onboarded.' });
    }

    const resident = await residentModel.onboardResident({
      userId,
      bedId,
      cnic,
      guardianName,
      guardianContact,
      emergencyContact,
      checkInDate: checkInDate || new Date().toISOString().slice(0, 10),
      documentUrls: [],
      recordedBy: req.user.id,
    });

    await auditModel.logAction(req.user.id, 'RESIDENT_ONBOARDED', `Onboarded resident #${resident.id}`);
    return res.status(201).json({ message: 'Resident onboarded and bed assigned.', resident });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ message: 'That bed is already taken, or this CNIC is already on file.' });
    }
    console.error('OnboardResident error:', err);
    return res.status(500).json({ message: 'Server error while onboarding the resident' });
  }
}

async function checkOutResident(req, res) {
  const id = Number(req.params.id);
  const deductions = Number(req.body.deductions) || 0;

  try {
    const resident = await residentModel.findResident(id, req.user.hostelId);
    if (!resident) {
      return res.status(404).json({ message: 'Resident not found' });
    }
    if (resident.status === 'checked_out') {
      return res.status(409).json({ message: 'This resident has already checked out.' });
    }

    const settlement = await residentModel.checkOutResident(id, { deductions, settledBy: req.user.id });
    await auditModel.logAction(req.user.id, 'RESIDENT_CHECKED_OUT', `Checked out resident #${id}`);
    return res.json({ message: 'Resident checked out and deposit settled.', settlement });
  } catch (err) {
    console.error('CheckOutResident error:', err);
    return res.status(500).json({ message: 'Server error while checking out the resident' });
  }
}

module.exports = {
  listResidents,
  getFreeBeds,
  onboardResident,
  checkOutResident,
};
