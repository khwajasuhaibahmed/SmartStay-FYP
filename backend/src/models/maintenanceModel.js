const pool = require('../config/db');

// =========================================================
// MAINTENANCE REQUESTS (Module 4 - Resident Portal)
// Tied to a room (not just a resident), since a fault (e.g. a broken fan)
// belongs to the room even if the resident who reported it later moves out.
// =========================================================

const REQUEST_COLUMNS = `
  m.id, m.room_id, m.resident_id, m.issue_description, m.status,
  m.created_at, m.completed_at,
  r.room_number, f.floor_number, f.label AS floor_label, b.name AS branch_name,
  u.full_name AS resident_name`;

const REQUEST_JOINS = `
  FROM maintenance_requests m
  JOIN rooms r ON r.id = m.room_id
  JOIN floors f ON f.id = r.floor_id
  JOIN branches b ON b.id = f.branch_id
  LEFT JOIN residents res ON res.id = m.resident_id
  LEFT JOIN users u ON u.id = res.user_id`;

// Every maintenance request in this hostel, newest first. Optional status filter.
async function listForHostel(hostelId, status) {
  const params = [hostelId];
  let where = 'WHERE b.hostel_id = $1';
  if (status) {
    params.push(status);
    where += ` AND m.status = $${params.length}`;
  }
  const result = await pool.query(
    `SELECT ${REQUEST_COLUMNS} ${REQUEST_JOINS} ${where} ORDER BY m.created_at DESC`,
    params
  );
  return result.rows;
}

async function findRequest(id, hostelId) {
  const result = await pool.query(
    `SELECT ${REQUEST_COLUMNS} ${REQUEST_JOINS} WHERE m.id = $1 AND b.hostel_id = $2`,
    [id, hostelId]
  );
  return result.rows[0];
}

// A resident's own maintenance requests (via their residents.id).
async function listForResident(residentId) {
  const result = await pool.query(
    `SELECT ${REQUEST_COLUMNS} ${REQUEST_JOINS} WHERE m.resident_id = $1 ORDER BY m.created_at DESC`,
    [residentId]
  );
  return result.rows;
}

// The room a resident currently occupies, so they can report a fault
// without having to pick a room number themselves.
async function findResidentRoom(residentId) {
  const result = await pool.query(
    `SELECT r.id AS room_id, r.room_number, f.floor_number, f.label AS floor_label, b.name AS branch_name
     FROM residents res
     JOIN beds bd ON bd.id = res.bed_id
     JOIN rooms r ON r.id = bd.room_id
     JOIN floors f ON f.id = r.floor_id
     JOIN branches b ON b.id = f.branch_id
     WHERE res.id = $1`,
    [residentId]
  );
  return result.rows[0];
}

async function submitRequest({ roomId, residentId, issueDescription }) {
  const result = await pool.query(
    `INSERT INTO maintenance_requests (room_id, resident_id, issue_description)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [roomId, residentId, issueDescription]
  );
  return result.rows[0];
}

// Staff/Admin/Warden triage: pick up (in_progress) or mark complete
// (resolved, stamps completed_at).
async function updateStatus(id, status) {
  const result = await pool.query(
    `UPDATE maintenance_requests
     SET status = $1::ticket_status,
         completed_at = CASE WHEN $1::ticket_status = 'resolved' THEN NOW() ELSE completed_at END
     WHERE id = $2
     RETURNING *`,
    [status, id]
  );
  return result.rows[0];
}

module.exports = {
  listForHostel,
  findRequest,
  listForResident,
  findResidentRoom,
  submitRequest,
  updateStatus,
};
