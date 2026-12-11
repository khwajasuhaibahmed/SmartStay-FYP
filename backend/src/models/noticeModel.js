const pool = require('../config/db');

// =========================================================
// NOTICES (Module 4 - Resident Portal)
// Hostel-wide by default (branch_id NULL), or scoped to one branch.
// =========================================================

const NOTICE_COLUMNS = `
  n.id, n.title, n.body, n.branch_id, n.created_at,
  br.name AS branch_name, u.full_name AS created_by_name`;

const NOTICE_JOINS = `
  FROM notices n
  LEFT JOIN branches br ON br.id = n.branch_id
  LEFT JOIN users u ON u.id = n.created_by`;

// Every notice posted in this hostel, newest first (Admin/Warden view).
async function listForHostel(hostelId) {
  const result = await pool.query(
    `SELECT ${NOTICE_COLUMNS} ${NOTICE_JOINS} WHERE n.hostel_id = $1 ORDER BY n.created_at DESC`,
    [hostelId]
  );
  return result.rows;
}

// A resident sees hostel-wide notices plus ones scoped to their own branch.
async function listForResident(hostelId, branchId) {
  const result = await pool.query(
    `SELECT ${NOTICE_COLUMNS} ${NOTICE_JOINS}
     WHERE n.hostel_id = $1 AND (n.branch_id IS NULL OR n.branch_id = $2)
     ORDER BY n.created_at DESC`,
    [hostelId, branchId || null]
  );
  return result.rows;
}

async function findNotice(id, hostelId) {
  const result = await pool.query('SELECT * FROM notices WHERE id = $1 AND hostel_id = $2', [id, hostelId]);
  return result.rows[0];
}

async function createNotice({ hostelId, title, body, branchId, createdBy }) {
  const result = await pool.query(
    `INSERT INTO notices (hostel_id, title, body, branch_id, created_by)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [hostelId, title, body, branchId || null, createdBy]
  );
  return result.rows[0];
}

async function deleteNotice(id, hostelId) {
  const result = await pool.query('DELETE FROM notices WHERE id = $1 AND hostel_id = $2 RETURNING id', [
    id,
    hostelId,
  ]);
  return result.rowCount > 0;
}

module.exports = { listForHostel, listForResident, findNotice, createNotice, deleteNotice };
