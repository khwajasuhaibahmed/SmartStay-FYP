const { validationResult } = require('express-validator');
const roomChangeRequestModel = require('../models/roomChangeRequestModel');
const residentModel = require('../models/residentModel');
const auditModel = require('../models/auditModel');

// =========================================================
// ROOM CHANGE REQUESTS (Module 4 - Resident Portal)
// =========================================================

// Resident: ask to move to a different room type.
async function submitRequest(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const resident = await residentModel.findResidentByUserId(req.user.id);
    if (!resident) {
      return res.status(409).json({ message: 'Only onboarded residents can request a room change.' });
    }

    const { requestedRoomTypeId, reason } = req.body;
    const request = await roomChangeRequestModel.submitRequest({
      residentId: resident.id,
      currentBedId: resident.bed_id,
      requestedRoomTypeId,
      reason,
    });
    return res.status(201).json({ message: 'Room change request submitted.', request });
  } catch (err) {
    console.error('SubmitRoomChangeRequest error:', err);
    return res.status(500).json({ message: 'Server error while submitting your request' });
  }
}

// Resident: their own request history.
async function listMine(req, res) {
  try {
    const resident = await residentModel.findResidentByUserId(req.user.id);
    if (!resident) {
      return res.json({ requests: [] });
    }
    const requests = await roomChangeRequestModel.listForResident(resident.id);
    return res.json({ requests });
  } catch (err) {
    console.error('ListMyRoomChangeRequests error:', err);
    return res.status(500).json({ message: 'Server error while fetching your requests' });
  }
}

// Admin/Warden: the hostel's request queue, optionally filtered by status.
async function listRequests(req, res) {
  try {
    const requests = await roomChangeRequestModel.listForHostel(req.user.hostelId, req.query.status);
    return res.json({ requests });
  } catch (err) {
    console.error('ListRoomChangeRequests error:', err);
    return res.status(500).json({ message: 'Server error while fetching room change requests' });
  }
}

// Admin/Warden: approve or reject a request.
async function updateStatus(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const id = Number(req.params.id);
  const { status } = req.body;

  try {
    const request = await roomChangeRequestModel.findRequest(id, req.user.hostelId);
    if (!request) {
      return res.status(404).json({ message: 'Room change request not found' });
    }

    const updated = await roomChangeRequestModel.updateStatus(id, { status, reviewedBy: req.user.id });
    await auditModel.logAction(req.user.id, 'ROOM_CHANGE_REQUEST_UPDATED', `Room change request #${id} set to ${status}`);
    return res.json({ message: 'Request updated.', request: updated });
  } catch (err) {
    console.error('UpdateRoomChangeRequest error:', err);
    return res.status(500).json({ message: 'Server error while updating the request' });
  }
}

// Resident: the room types they can request, for the submit form.
async function listRoomTypes(req, res) {
  try {
    const roomTypes = await roomChangeRequestModel.listRoomTypesForHostel(req.user.hostelId);
    return res.json({ roomTypes });
  } catch (err) {
    console.error('ListRoomChangeRoomTypes error:', err);
    return res.status(500).json({ message: 'Server error while fetching room types' });
  }
}

module.exports = { submitRequest, listMine, listRequests, updateStatus, listRoomTypes };
