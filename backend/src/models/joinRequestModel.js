const crypto = require('crypto');
const pool = require('../config/db');

const CODE_EXPIRY_MINUTES = 24 * 60; // 24 hours — the resident needs time to see the email
const MAX_CODE_ATTEMPTS = 5;

const hashCode = (code) => crypto.createHash('sha256').update(code).digest('hex');

// A resident requests (or re-requests) to join a hostel. One active request
// per resident: requesting again replaces the old one and starts over.
async function createOrReplaceRequest({ userId, hostelId }) {
  const result = await pool.query(
    `INSERT INTO hostel_join_requests (user_id, hostel_id, status)
     VALUES ($1, $2, 'pending')
     ON CONFLICT (user_id)
     DO UPDATE SET hostel_id = EXCLUDED.hostel_id, status = 'pending',
                   code_hash = NULL, code_expires_at = NULL, code_attempts = 0,
                   approved_by = NULL, approved_at = NULL, completed_at = NULL,
                   created_at = NOW()
     RETURNING *`,
    [userId, hostelId]
  );
  return result.rows[0];
}

async function findByUserId(userId) {
  const result = await pool.query(
    `SELECT jr.*, h.name AS hostel_name
     FROM hostel_join_requests jr
     JOIN hostels h ON h.id = jr.hostel_id
     WHERE jr.user_id = $1`,
    [userId]
  );
  return result.rows[0];
}

async function findById(id) {
  const result = await pool.query('SELECT * FROM hostel_join_requests WHERE id = $1', [id]);
  return result.rows[0];
}

// Pending requests for one hostel, for the Warden/Admin approval queue.
async function listPendingForHostel(hostelId) {
  const result = await pool.query(
    `SELECT jr.id, jr.created_at, u.id AS user_id, u.full_name, u.email, u.phone
     FROM hostel_join_requests jr
     JOIN users u ON u.id = jr.user_id
     WHERE jr.hostel_id = $1 AND jr.status = 'pending'
     ORDER BY jr.created_at ASC`,
    [hostelId]
  );
  return result.rows;
}

// Approve: generate a 6-digit code, hash it, email it (caller sends the email).
async function approve({ requestId, approvedBy }) {
  const code = String(Math.floor(100000 + Math.random() * 900000));
  const result = await pool.query(
    `UPDATE hostel_join_requests
     SET status = 'code_sent', code_hash = $1,
         code_expires_at = NOW() + ($2 || ' minutes')::interval,
         code_attempts = 0, approved_by = $3, approved_at = NOW()
     WHERE id = $4 AND status = 'pending'
     RETURNING *`,
    [hashCode(code), CODE_EXPIRY_MINUTES, approvedBy, requestId]
  );
  return { request: result.rows[0], code };
}

async function reject(requestId) {
  const result = await pool.query(
    `UPDATE hostel_join_requests SET status = 'rejected' WHERE id = $1 AND status = 'pending' RETURNING *`,
    [requestId]
  );
  return result.rows[0];
}

// Resident enters the code: on success, the caller sets users.hostel_id.
async function redeemCode({ userId, code }) {
  const request = await findByUserId(userId);
  if (!request || request.status !== 'code_sent') {
    return { result: 'invalid' };
  }
  if (new Date(request.code_expires_at) < new Date()) {
    return { result: 'expired' };
  }
  if (request.code_attempts >= MAX_CODE_ATTEMPTS) {
    return { result: 'too_many_attempts' };
  }
  if (hashCode(code) !== request.code_hash) {
    await pool.query(
      'UPDATE hostel_join_requests SET code_attempts = code_attempts + 1 WHERE id = $1',
      [request.id]
    );
    return { result: 'invalid' };
  }

  await pool.query(
    `UPDATE hostel_join_requests SET status = 'completed', completed_at = NOW() WHERE id = $1`,
    [request.id]
  );
  return { result: 'ok', hostelId: request.hostel_id };
}

module.exports = {
  CODE_EXPIRY_MINUTES,
  createOrReplaceRequest,
  findByUserId,
  findById,
  listPendingForHostel,
  approve,
  reject,
  redeemCode,
};
