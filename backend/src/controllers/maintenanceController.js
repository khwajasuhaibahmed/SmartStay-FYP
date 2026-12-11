const { validationResult } = require('express-validator');
const maintenanceModel = require('../models/maintenanceModel');
const residentModel = require('../models/residentModel');
const auditModel = require('../models/auditModel');

// =========================================================
// MAINTENANCE REQUESTS (Module 4 - Resident Portal)
// =========================================================

// Resident: report a fault in the room they currently occupy.
async function submitRequest(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const resident = await residentModel.findResidentByUserId(req.user.id);
    if (!resident) {
      return res.status(409).json({ message: 'Only onboarded residents can report a maintenance issue.' });
    }

    const room = await maintenanceModel.findResidentRoom(resident.id);
    if (!room) {
      return res.status(409).json({ message: 'You are not currently assigned to a room.' });
    }

    const request = await maintenanceModel.submitRequest({
      roomId: room.room_id,
      residentId: resident.id,
      issueDescription: req.body.issueDescription,
    });
    return res.status(201).json({ message: 'Maintenance request submitted.', request });
  } catch (err) {
    console.error('SubmitMaintenanceRequest error:', err);
    return res.status(500).json({ message: 'Server error while submitting your request' });
  }
}

// Resident: their own maintenance request history.
async function listMine(req, res) {
  try {
    const resident = await residentModel.findResidentByUserId(req.user.id);
    if (!resident) {
      return res.json({ requests: [] });
    }
    const requests = await maintenanceModel.listForResident(resident.id);
    return res.json({ requests });
  } catch (err) {
    console.error('ListMyMaintenanceRequests error:', err);
    return res.status(500).json({ message: 'Server error while fetching your requests' });
  }
}

// Admin/Warden/Staff: the hostel's maintenance queue, optionally filtered by status.
async function listRequests(req, res) {
  try {
    const requests = await maintenanceModel.listForHostel(req.user.hostelId, req.query.status);
    return res.json({ requests });
  } catch (err) {
    console.error('ListMaintenanceRequests error:', err);
    return res.status(500).json({ message: 'Server error while fetching maintenance requests' });
  }
}

// Admin/Warden/Staff: triage a request (pick up or mark complete).
async function updateStatus(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const id = Number(req.params.id);
  const { status } = req.body;

  try {
    const request = await maintenanceModel.findRequest(id, req.user.hostelId);
    if (!request) {
      return res.status(404).json({ message: 'Maintenance request not found' });
    }

    const updated = await maintenanceModel.updateStatus(id, status);
    await auditModel.logAction(req.user.id, 'MAINTENANCE_UPDATED', `Maintenance request #${id} set to ${status}`);
    return res.json({ message: 'Maintenance request updated.', request: updated });
  } catch (err) {
    console.error('UpdateMaintenanceStatus error:', err);
    return res.status(500).json({ message: 'Server error while updating the request' });
  }
}

module.exports = { submitRequest, listMine, listRequests, updateStatus };
