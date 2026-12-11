const pool = require('../config/db');

// =========================================================
// COMPLAINTS (Module 4 - Resident Portal)
// =========================================================

const COMPLAINT_COLUMNS = `
  c.id, c.category, c.priority, c.description, c.status,
  c.assigned_staff_id, c.created_at, c.resolved_at,
  res.id AS resident_id, u.full_name AS resident_name,
  staff.full_name AS assigned_staff_name`;

const COMPLAINT_JOINS = `
  FROM complaints c
  JOIN residents res ON res.id = c.resident_id
  JOIN users u ON u.id = res.user_id
  LEFT JOIN users staff ON staff.id = c.assigned_staff_id`;

// Every complaint in this hostel, newest first. Optional status filter for
// the queue (open / in_progress / resolved).
async function listComplaints(hostelId, status) {
  const params = [hostelId];
  let where = 'WHERE u.hostel_id = $1';
  if (status) {
    params.push(status);
    where += ` AND c.status = $${params.length}`;
  }
  const result = await pool.query(
    `SELECT ${COMPLAINT_COLUMNS} ${COMPLAINT_JOINS} ${where} ORDER BY c.created_at DESC`,
    params
  );
  return result.rows;
}

async function findComplaint(id, hostelId) {
  const result = await pool.query(
    `SELECT ${COMPLAINT_COLUMNS} ${COMPLAINT_JOINS} WHERE c.id = $1 AND u.hostel_id = $2`,
    [id, hostelId]
  );
  return result.rows[0];
}

// A resident's own complaint history.
async function listForResident(residentId) {
  const result = await pool.query(
    `SELECT ${COMPLAINT_COLUMNS} ${COMPLAINT_JOINS} WHERE c.resident_id = $1 ORDER BY c.created_at DESC`,
    [residentId]
  );
  return result.rows;
}

async function submitComplaint({ residentId, category, priority, description }) {
  const result = await pool.query(
    `INSERT INTO complaints (resident_id, category, priority, description)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [residentId, category || null, priority || 'medium', description]
  );
  return result.rows[0];
}

// Staff/Admin/Warden triage: pick up (in_progress, assigns themselves) or
// resolve. Moving to "resolved" stamps resolved_at.
async function updateStatus(id, { status, assignedStaffId }) {
  const result = await pool.query(
    `UPDATE complaints
     SET status = $1::ticket_status,
         assigned_staff_id = COALESCE($2, assigned_staff_id),
         resolved_at = CASE WHEN $1::ticket_status = 'resolved' THEN NOW() ELSE resolved_at END
     WHERE id = $3
     RETURNING *`,
    [status, assignedStaffId || null, id]
  );
  return result.rows[0];
}

module.exports = {
  listComplaints,
  findComplaint,
  listForResident,
  submitComplaint,
  updateStatus,
};
