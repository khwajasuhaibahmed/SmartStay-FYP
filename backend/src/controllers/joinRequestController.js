const { validationResult } = require('express-validator');
const joinRequestModel = require('../models/joinRequestModel');
const hostelModel = require('../models/hostelModel');
const userModel = require('../models/userModel');
const auditModel = require('../models/auditModel');
const { sendOtpEmail } = require('../utils/mailer');

// =========================================================
// RESIDENT SIDE
// =========================================================

// Resident requests to join a hostel (or switches their pending request to
// a different one). Requires no hostel yet (BR: a resident joins only once).
async function requestToJoin(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  if (req.user.hostelId) {
    return res.status(409).json({ message: 'You already belong to a hostel.' });
  }

  const hostelId = Number(req.body.hostelId);

  try {
    const hostel = await hostelModel.findHostelById(hostelId);
    if (!hostel || hostel.status === 'suspended') {
      return res.status(400).json({ message: 'Please pick a hostel from the list.' });
    }

    const request = await joinRequestModel.createOrReplaceRequest({
      userId: req.user.id,
      hostelId,
    });
    return res.status(201).json({
      message: `Request sent to ${hostel.name}. You'll get an email once it's approved.`,
      request,
    });
  } catch (err) {
    console.error('RequestToJoin error:', err);
    return res.status(500).json({ message: 'Server error while sending your request' });
  }
}

// The resident's own request status, so the app knows which screen to show:
// no request yet / pending / code sent / rejected.
async function getMyRequest(req, res) {
  try {
    const request = await joinRequestModel.findByUserId(req.user.id);
    return res.json({ request: request || null });
  } catch (err) {
    console.error('GetMyRequest error:', err);
    return res.status(500).json({ message: 'Server error while fetching your request' });
  }
}

// Resident enters the code emailed to them after approval.
async function redeemCode(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const ERRORS = {
    invalid: 'Incorrect code. Please check the code and try again.',
    expired: 'This code has expired. Ask your warden to approve your request again.',
    too_many_attempts: 'Too many wrong attempts. Ask your warden to approve your request again.',
  };

  try {
    const { result, hostelId } = await joinRequestModel.redeemCode({
      userId: req.user.id,
      code: req.body.code,
    });
    if (result !== 'ok') {
      return res.status(400).json({ message: ERRORS[result] });
    }

    await userModel.setUserHostel(req.user.id, hostelId);
    await auditModel.logAction(req.user.id, 'HOSTEL_JOINED', null, hostelId);

    const user = await userModel.findUserById(req.user.id);
    return res.json({ message: 'Welcome! You have joined your hostel.', user });
  } catch (err) {
    console.error('RedeemCode error:', err);
    return res.status(500).json({ message: 'Server error while confirming your code' });
  }
}

// =========================================================
// WARDEN / ADMIN SIDE
// =========================================================

// Pending requests for the logged-in Warden/Admin's own hostel.
async function listPending(req, res) {
  try {
    const requests = await joinRequestModel.listPendingForHostel(req.user.hostelId);
    return res.json({ requests });
  } catch (err) {
    console.error('ListPending error:', err);
    return res.status(500).json({ message: 'Server error while fetching requests' });
  }
}

async function approveRequest(req, res) {
  const id = Number(req.params.id);

  try {
    const request = await joinRequestModel.findById(id);
    if (!request || request.hostel_id !== req.user.hostelId) {
      return res.status(404).json({ message: 'Request not found' });
    }
    if (request.status !== 'pending') {
      return res.status(409).json({ message: 'This request was already handled' });
    }

    const { request: updated, code } = await joinRequestModel.approve({
      requestId: id,
      approvedBy: req.user.id,
    });

    const resident = await userModel.findUserById(request.user_id);
    await sendOtpEmail({
      to: resident.email,
      name: resident.full_name,
      code,
      purpose: 'join_hostel',
      expiryMinutes: joinRequestModel.CODE_EXPIRY_MINUTES,
    });
    await auditModel.logAction(req.user.id, 'JOIN_REQUEST_APPROVED', `Approved ${resident.full_name}`);

    return res.json({ message: 'Approved. A join code has been emailed to the resident.', request: updated });
  } catch (err) {
    console.error('ApproveRequest error:', err);
    return res.status(500).json({ message: 'Server error while approving the request' });
  }
}

async function rejectRequest(req, res) {
  const id = Number(req.params.id);

  try {
    const request = await joinRequestModel.findById(id);
    if (!request || request.hostel_id !== req.user.hostelId) {
      return res.status(404).json({ message: 'Request not found' });
    }
    if (request.status !== 'pending') {
      return res.status(409).json({ message: 'This request was already handled' });
    }

    await joinRequestModel.reject(id);
    const resident = await userModel.findUserById(request.user_id);
    await auditModel.logAction(req.user.id, 'JOIN_REQUEST_REJECTED', `Rejected ${resident?.full_name || ''}`);

    return res.json({ message: 'Request rejected.' });
  } catch (err) {
    console.error('RejectRequest error:', err);
    return res.status(500).json({ message: 'Server error while rejecting the request' });
  }
}

module.exports = {
  requestToJoin,
  getMyRequest,
  redeemCode,
  listPending,
  approveRequest,
  rejectRequest,
};
