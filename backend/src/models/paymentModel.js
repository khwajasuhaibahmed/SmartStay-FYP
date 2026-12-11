const pool = require('../config/db');

// =========================================================
// RESIDENT & PAYMENT MANAGEMENT (Module 3)
// Payments always belong to a resident; a hostel is reached through the
// resident's user row, same as residentModel.
// =========================================================

const PAYMENT_COLUMNS = `
  p.id, p.resident_id, p.amount, p.type, p.status, p.due_date, p.paid_date,
  p.receipt_number, p.recorded_by, p.created_at,
  u.full_name AS resident_name, bd.bed_label, r.room_number`;

const PAYMENT_JOINS = `
  FROM payments p
  JOIN residents res ON res.id = p.resident_id
  JOIN users u ON u.id = res.user_id
  LEFT JOIN beds bd ON bd.id = res.bed_id
  LEFT JOIN rooms r ON r.id = bd.room_id`;

// A receipt number unique enough to print, e.g. RCPT-000123-4821.
function makeReceiptNumber(paymentId) {
  return `RCPT-${String(paymentId).padStart(6, '0')}-${Math.floor(1000 + Math.random() * 9000)}`;
}

async function findPayment(id, hostelId) {
  const result = await pool.query(
    `SELECT ${PAYMENT_COLUMNS} ${PAYMENT_JOINS}
     WHERE p.id = $1 AND u.hostel_id = $2`,
    [id, hostelId]
  );
  return result.rows[0];
}

async function listPaymentsForResident(residentId, hostelId) {
  const result = await pool.query(
    `SELECT ${PAYMENT_COLUMNS} ${PAYMENT_JOINS}
     WHERE p.resident_id = $1 AND u.hostel_id = $2
     ORDER BY p.created_at DESC`,
    [residentId, hostelId]
  );
  return result.rows;
}

// Every payment in the hostel; `status` optionally narrows it (e.g. dues page
// only wants 'pending'/'overdue').
async function listPaymentsForHostel(hostelId, status = null) {
  const result = await pool.query(
    `SELECT ${PAYMENT_COLUMNS} ${PAYMENT_JOINS}
     WHERE u.hostel_id = $1 AND ($2::payment_status IS NULL OR p.status = $2)
     ORDER BY p.due_date NULLS LAST, p.created_at DESC`,
    [hostelId, status]
  );
  return result.rows;
}

// Dues older than their due date are shown as overdue, not just "pending".
async function markOverdue(hostelId) {
  await pool.query(
    `UPDATE payments p SET status = 'overdue'
     FROM residents res JOIN users u ON u.id = res.user_id
     WHERE p.resident_id = res.id AND u.hostel_id = $1
       AND p.status = 'pending' AND p.due_date < CURRENT_DATE`,
    [hostelId]
  );
}

// A new payment entry (e.g. next month's rent, a fine, a refund). Paid on
// creation only if the Warden records it as already collected.
async function recordPayment({ residentId, amount, type, status, dueDate, recordedBy }) {
  const paid = status === 'paid';
  const result = await pool.query(
    `INSERT INTO payments (resident_id, amount, type, status, due_date, paid_date, recorded_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [residentId, amount, type, status, dueDate || null, paid ? new Date() : null, recordedBy]
  );
  const payment = result.rows[0];
  if (paid) {
    const receipt = makeReceiptNumber(payment.id);
    const updated = await pool.query(
      `UPDATE payments SET receipt_number = $1 WHERE id = $2 RETURNING *`,
      [receipt, payment.id]
    );
    return updated.rows[0];
  }
  return payment;
}

// Marks an existing due as collected and stamps a receipt number.
async function markPaid(id, hostelId) {
  const existing = await findPayment(id, hostelId);
  if (!existing || existing.status === 'paid') return existing;

  const receipt = makeReceiptNumber(id);
  const result = await pool.query(
    `UPDATE payments SET status = 'paid', paid_date = CURRENT_DATE, receipt_number = $1
     WHERE id = $2
     RETURNING *`,
    [receipt, id]
  );
  return result.rows[0];
}

// One row per resident with money owed right now (pending or overdue),
// used for the Outstanding Dues list and its in-app reminder badges.
async function getDuesSummary(hostelId) {
  const result = await pool.query(
    `SELECT res.id AS resident_id, u.full_name, bd.bed_label, r.room_number,
            COALESCE(SUM(p.amount) FILTER (WHERE p.status IN ('pending', 'overdue')), 0) AS total_due,
            COUNT(p.id) FILTER (WHERE p.status = 'overdue')::int AS overdue_count
     FROM residents res
     JOIN users u ON u.id = res.user_id
     LEFT JOIN beds bd ON bd.id = res.bed_id
     LEFT JOIN rooms r ON r.id = bd.room_id
     LEFT JOIN payments p ON p.resident_id = res.id
     WHERE u.hostel_id = $1 AND res.status = 'active'
     GROUP BY res.id, u.full_name, bd.bed_label, r.room_number
     HAVING COALESCE(SUM(p.amount) FILTER (WHERE p.status IN ('pending', 'overdue')), 0) > 0
     ORDER BY overdue_count DESC, total_due DESC`,
    [hostelId]
  );
  return result.rows;
}

// Collected vs. due, by type, for one calendar month (Monthly Financial Reports).
async function getMonthlyReport(hostelId, year, month) {
  const result = await pool.query(
    `SELECT p.type,
            COALESCE(SUM(p.amount) FILTER (WHERE p.status = 'paid'), 0) AS collected,
            COALESCE(SUM(p.amount) FILTER (WHERE p.status IN ('pending', 'overdue')), 0) AS outstanding
     FROM payments p
     JOIN residents res ON res.id = p.resident_id
     JOIN users u ON u.id = res.user_id
     WHERE u.hostel_id = $1
       AND EXTRACT(YEAR FROM COALESCE(p.paid_date, p.due_date, p.created_at)) = $2
       AND EXTRACT(MONTH FROM COALESCE(p.paid_date, p.due_date, p.created_at)) = $3
     GROUP BY p.type`,
    [hostelId, year, month]
  );
  return result.rows;
}

module.exports = {
  findPayment,
  listPaymentsForResident,
  listPaymentsForHostel,
  markOverdue,
  recordPayment,
  markPaid,
  getDuesSummary,
  getMonthlyReport,
};
