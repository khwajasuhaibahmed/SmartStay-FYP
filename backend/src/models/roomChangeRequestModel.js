const pool = require('../config/db');

// =========================================================
// ROOM CHANGE REQUESTS (Module 4)
// A resident asks to move to a different room type; Admin/Warden
// approve or reject. Approval does not move them automatically —
// Admin/Warden still re-onboard them onto the new bed separately,
// same as any other room assignment.
// =========================================================

const REQUEST_COLUMNS = `
  rcr.id, rcr.resident_id, rcr.current_bed_id, rcr.requested_room_type_id,
  rcr.reason, rcr.status, rcr.reviewed_by, rcr.created_at, rcr.reviewed_at,
  u.full_name AS resident_name, r.room_number AS current_room_number,
  rt.name AS requested_room_type_name, reviewer.full_name AS reviewed_by_name`;

const REQUEST_JOINS = `
  FROM room_change_requests rcr
  JOIN residents res ON res.id = rcr.resident_id
  JOIN users u ON u.id = res.user_id
  LEFT JOIN beds bd ON bd.id = rcr.current_bed_id
  LEFT JOIN rooms r ON r.id = bd.room_id
  LEFT JOIN room_types rt ON rt.id = rcr.requested_room_type_id
  LEFT JOIN users reviewer ON reviewer.id = rcr.reviewed_by`;

async function listForHostel(hostelId, status) {
  const params = [hostelId];
  let where = 'WHERE u.hostel_id = $1';
  if (status) {
    params.push(status);
    where += ` AND rcr.status = $${params.length}::request_status`;
  }
  const result = await pool.query(
    `SELECT ${REQUEST_COLUMNS} ${REQUEST_JOINS} ${where} ORDER BY rcr.created_at DESC`,
    params
  );
  return result.rows;
}

async function findRequest(id, hostelId) {
  const result = await pool.query(
    `SELECT ${REQUEST_COLUMNS} ${REQUEST_JOINS} WHERE rcr.id = $1 AND u.hostel_id = $2`,
    [id, hostelId]
  );
  return result.rows[0];
}

async function listForResident(residentId) {
  const result = await pool.query(
    `SELECT ${REQUEST_COLUMNS} ${REQUEST_JOINS} WHERE rcr.resident_id = $1 ORDER BY rcr.created_at DESC`,
    [residentId]
  );
  return result.rows;
}

async function submitRequest({ residentId, currentBedId, requestedRoomTypeId, reason }) {
  const result = await pool.query(
    `INSERT INTO room_change_requests (resident_id, current_bed_id, requested_room_type_id, reason, status)
     VALUES ($1, $2, $3, $4, 'pending')
     RETURNING *`,
    [residentId, currentBedId || null, requestedRoomTypeId || null, reason]
  );
  return result.rows[0];
}

async function updateStatus(id, { status, reviewedBy }) {
  const result = await pool.query(
    `UPDATE room_change_requests
     SET status = $1::request_status,
         reviewed_by = $2,
         reviewed_at = NOW()
     WHERE id = $3
     RETURNING *`,
    [status, reviewedBy, id]
  );
  return result.rows[0];
}

// So a resident can pick a room type by name when requesting a change.
async function listRoomTypesForHostel(hostelId) {
  const result = await pool.query(
    `SELECT DISTINCT rt.id, rt.name, rt.is_ac, rt.sharing_capacity
     FROM room_types rt
     JOIN rooms r ON r.room_type_id = rt.id
     JOIN floors f ON f.id = r.floor_id
     JOIN branches b ON b.id = f.branch_id
     WHERE b.hostel_id = $1
     ORDER BY rt.name`,
    [hostelId]
  );
  return result.rows;
}

module.exports = {
  listForHostel,
  findRequest,
  listForResident,
  submitRequest,
  updateStatus,
  listRoomTypesForHostel,
};
