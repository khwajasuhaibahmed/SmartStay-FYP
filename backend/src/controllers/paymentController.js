const { validationResult } = require('express-validator');
const paymentModel = require('../models/paymentModel');
const residentModel = require('../models/residentModel');
const auditModel = require('../models/auditModel');

// =========================================================
// RESIDENT & PAYMENT MANAGEMENT (Module 3)
// =========================================================

async function listPayments(req, res) {
  try {
    await paymentModel.markOverdue(req.user.hostelId);
    const status = req.query.status || null;
    const payments = await paymentModel.listPaymentsForHostel(req.user.hostelId, status);
    return res.json({ payments });
  } catch (err) {
    console.error('ListPayments error:', err);
    return res.status(500).json({ message: 'Server error while fetching payments' });
  }
}

async function listForResident(req, res) {
  const residentId = Number(req.params.residentId);
  try {
    const resident = await residentModel.findResident(residentId, req.user.hostelId);
    if (!resident) {
      return res.status(404).json({ message: 'Resident not found' });
    }
    const payments = await paymentModel.listPaymentsForResident(residentId, req.user.hostelId);
    return res.json({ payments });
  } catch (err) {
    console.error('ListForResident error:', err);
    return res.status(500).json({ message: 'Server error while fetching payment history' });
  }
}

async function getDues(req, res) {
  try {
    await paymentModel.markOverdue(req.user.hostelId);
    const dues = await paymentModel.getDuesSummary(req.user.hostelId);
    return res.json({ dues });
  } catch (err) {
    console.error('GetDues error:', err);
    return res.status(500).json({ message: 'Server error while fetching outstanding dues' });
  }
}

async function recordPayment(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const residentId = Number(req.body.residentId);
  const { amount, type, status, dueDate } = req.body;

  try {
    const resident = await residentModel.findResident(residentId, req.user.hostelId);
    if (!resident) {
      return res.status(404).json({ message: 'Resident not found' });
    }

    const payment = await paymentModel.recordPayment({
      residentId,
      amount,
      type,
      status,
      dueDate,
      recordedBy: req.user.id,
    });

    await auditModel.logAction(req.user.id, 'PAYMENT_RECORDED', `Recorded ${type} of Rs ${amount} for resident #${residentId}`);
    return res.status(201).json({ message: 'Payment recorded.', payment });
  } catch (err) {
    console.error('RecordPayment error:', err);
    return res.status(500).json({ message: 'Server error while recording the payment' });
  }
}

async function markPaid(req, res) {
  const id = Number(req.params.id);
  try {
    const existing = await paymentModel.findPayment(id, req.user.hostelId);
    if (!existing) {
      return res.status(404).json({ message: 'Payment not found' });
    }
    const payment = await paymentModel.markPaid(id, req.user.hostelId);
    await auditModel.logAction(req.user.id, 'PAYMENT_COLLECTED', `Marked payment #${id} as paid, receipt ${payment.receipt_number}`);
    return res.json({ message: `Payment collected. Receipt ${payment.receipt_number}.`, payment });
  } catch (err) {
    console.error('MarkPaid error:', err);
    return res.status(500).json({ message: 'Server error while marking the payment as paid' });
  }
}

async function getMonthlyReport(req, res) {
  const year = Number(req.query.year) || new Date().getFullYear();
  const month = Number(req.query.month) || new Date().getMonth() + 1;

  try {
    const report = await paymentModel.getMonthlyReport(req.user.hostelId, year, month);
    return res.json({ year, month, report });
  } catch (err) {
    console.error('GetMonthlyReport error:', err);
    return res.status(500).json({ message: 'Server error while building the report' });
  }
}

module.exports = {
  listPayments,
  listForResident,
  getDues,
  recordPayment,
  markPaid,
  getMonthlyReport,
};
