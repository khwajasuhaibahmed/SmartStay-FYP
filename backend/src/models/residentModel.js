const pool = require('../config/db');

// =========================================================
// RESIDENT & PAYMENT MANAGEMENT (Module 3)
// Every query is limited to one hostel, through the resident's bed -> room
// -> floor -> branch chain, same as Module 2's room queries.
// =========================================================

const RESIDENT_COLUMNS = `
  res.id, res.user_id, res.cnic, res.guardian_name, res.guardian_contact,
  res.emergency_contact, res.bed_id, res.check_in_date, res.check_out_date,
  res.status, res.document_urls, res.created_at,
  u.full_name, u.email, u.phone,
  bd.bed_label, r.id AS room_id, r.room_number, f.id AS floor_id, f.floor_number, f.label AS floor_label,
  b.id AS branch_id, b.name AS branch_name,
  rt.id AS room_type_id, rt.name AS room_type_name,
  rp.monthly_rate, rp.security_deposit`;

const RESIDENT_JOINS = `
  FROM residents res
  JOIN users u ON u.id = res.user_id
  LEFT JOIN beds bd ON bd.id = res.bed_id
  LEFT JOIN rooms r ON r.id = bd.room_id
  LEFT JOIN floors f ON f.id = r.floor_id
  LEFT JOIN branches b ON b.id = f.branch_id
  LEFT JOIN room_types rt ON rt.id = r.room_type_id
  LEFT JOIN LATERAL (
    SELECT monthly_rate, security_deposit FROM rent_packages
    WHERE room_type_id = rt.id AND effective_from <= CURRENT_DATE
    ORDER BY effective_from DESC, id DESC LIMIT 1
  ) rp ON TRUE`;

// ---------------------------------------------------------
// RESIDENTS
// ---------------------------------------------------------

// Every resident of this hostel, onboarded or checked out.
async function listResidents(hostelId) {
  const result = await pool.query(
    `SELECT ${RESIDENT_COLUMNS} ${RESIDENT_JOINS}
     WHERE u.hostel_id = $1
     ORDER BY res.status, res.created_at DESC`,
    [hostelId]
  );
  return result.rows;
}

async function findResident(id, hostelId) {
  const result = await pool.query(
    `SELECT ${RESIDENT_COLUMNS} ${RESIDENT_JOINS}
     WHERE res.id = $1 AND u.hostel_id = $2`,
    [id, hostelId]
  );
  return result.rows[0];
}

async function findResidentByUserId(userId) {
  const result = await pool.query('SELECT * FROM residents WHERE user_id = $1', [userId]);
  return result.rows[0];
}

// The branch a resident currently lives in, so Notices can be scoped to it.
async function findResidentBranchId(residentId) {
  const result = await pool.query(
    `SELECT b.id AS branch_id
     FROM residents res
     JOIN beds bd ON bd.id = res.bed_id
     JOIN rooms r ON r.id = bd.room_id
     JOIN floors f ON f.id = r.floor_id
     JOIN branches b ON b.id = f.branch_id
     WHERE res.id = $1`,
    [residentId]
  );
  return result.rows[0]?.branch_id || null;
}

// Residents who finished joining the hostel but have no bed yet (waiting
// for the Warden to onboard them with CNIC/guardian info and a bed).
async function listPendingOnboarding(hostelId) {
  const result = await pool.query(
    `SELECT u.id AS user_id, u.full_name, u.email, u.phone, u.created_at
     FROM users u
     LEFT JOIN residents res ON res.user_id = u.id
     WHERE u.hostel_id = $1 AND u.role = 'resident' AND res.id IS NULL
     ORDER BY u.created_at`,
    [hostelId]
  );
  return result.rows;
}

// Free beds this hostel can onboard a resident into, with their room/rent info.
async function listFreeBeds(hostelId) {
  const result = await pool.query(
    `SELECT bd.id, bd.bed_label, r.id AS room_id, r.room_number,
            f.floor_number, f.label AS floor_label, b.name AS branch_name,
            rt.name AS room_type_name, rp.monthly_rate, rp.security_deposit
     FROM beds bd
     JOIN rooms r ON r.id = bd.room_id
     JOIN floors f ON f.id = r.floor_id
     JOIN branches b ON b.id = f.branch_id
     LEFT JOIN room_types rt ON rt.id = r.room_type_id
     LEFT JOIN LATERAL (
       SELECT monthly_rate, security_deposit FROM rent_packages
       WHERE room_type_id = rt.id AND effective_from <= CURRENT_DATE
       ORDER BY effective_from DESC, id DESC LIMIT 1
     ) rp ON TRUE
     WHERE b.hostel_id = $1 AND bd.status = 'available'
     ORDER BY b.name, f.floor_number, r.room_number, bd.bed_label`,
    [hostelId]
  );
  return result.rows;
}

// Onboards a resident: creates their profile, occupies the bed (and the
// room if it is now full), and opens their first security deposit + rent
// dues. One transaction so a failure never leaves a half-onboarded resident.
async function onboardResident({
  userId,
  bedId,
  cnic,
  guardianName,
  guardianContact,
  emergencyContact,
  checkInDate,
  documentUrls,
  recordedBy,
}) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const resident = await client.query(
      `INSERT INTO residents
         (user_id, cnic, guardian_name, guardian_contact, emergency_contact, bed_id, check_in_date, document_urls)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        userId,
        cnic || null,
        guardianName || null,
        guardianContact || null,
        emergencyContact || null,
        bedId,
        checkInDate,
        documentUrls || [],
      ]
    );
    const residentId = resident.rows[0].id;

    await client.query(`UPDATE beds SET status = 'occupied' WHERE id = $1`, [bedId]);

    // The room is "occupied" only once every one of its beds is taken.
    const room = await client.query('SELECT room_id FROM beds WHERE id = $1', [bedId]);
    const roomId = room.rows[0].room_id;
    const freeBeds = await client.query(
      `SELECT COUNT(*)::int AS count FROM beds WHERE room_id = $1 AND status = 'available'`,
      [roomId]
    );
    if (freeBeds.rows[0].count === 0) {
      await client.query(`UPDATE rooms SET status = 'occupied' WHERE id = $1`, [roomId]);
    }

    // Current rent package for the room's type, so dues match today's rate.
    const rent = await client.query(
      `SELECT rp.monthly_rate, rp.security_deposit FROM rooms r
       JOIN room_types rt ON rt.id = r.room_type_id
       JOIN LATERAL (
         SELECT monthly_rate, security_deposit FROM rent_packages
         WHERE room_type_id = rt.id AND effective_from <= CURRENT_DATE
         ORDER BY effective_from DESC, id DESC LIMIT 1
       ) rp ON TRUE
       WHERE r.id = $1`,
      [roomId]
    );
    const { monthly_rate: monthlyRate, security_deposit: securityDeposit } = rent.rows[0] || {};

    if (securityDeposit > 0) {
      await client.query(
        `INSERT INTO payments (resident_id, amount, type, status, due_date, recorded_by)
         VALUES ($1, $2, 'security_deposit', 'pending', $3, $4)`,
        [residentId, securityDeposit, checkInDate, recordedBy]
      );
    }
    if (monthlyRate > 0) {
      await client.query(
        `INSERT INTO payments (resident_id, amount, type, status, due_date, recorded_by)
         VALUES ($1, $2, 'rent', 'pending', $3, $4)`,
        [residentId, monthlyRate, checkInDate, recordedBy]
      );
    }

    await client.query('COMMIT');
    return resident.rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// Check-out: frees the bed, settles the deposit, and marks the resident done.
async function checkOutResident(id, { deductions, settledBy }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const residentRes = await client.query('SELECT * FROM residents WHERE id = $1', [id]);
    const resident = residentRes.rows[0];
    if (!resident) {
      await client.query('ROLLBACK');
      return null;
    }

    await client.query(
      `UPDATE residents SET status = 'checked_out', check_out_date = CURRENT_DATE, bed_id = NULL WHERE id = $1`,
      [id]
    );

    if (resident.bed_id) {
      const bed = await client.query('SELECT room_id FROM beds WHERE id = $1', [resident.bed_id]);
      await client.query(`UPDATE beds SET status = 'available' WHERE id = $1`, [resident.bed_id]);
      if (bed.rows[0]) {
        await client.query(
          `UPDATE rooms SET status = 'available' WHERE id = $1 AND status = 'occupied'`,
          [bed.rows[0].room_id]
        );
      }
    }

    // Deposit paid so far (if any) is what gets settled back, minus deductions.
    const paidDeposit = await client.query(
      `SELECT COALESCE(SUM(amount), 0) AS total FROM payments
       WHERE resident_id = $1 AND type = 'security_deposit' AND status = 'paid'`,
      [id]
    );
    const depositAmount = Number(paidDeposit.rows[0].total);
    const refunded = Math.max(0, depositAmount - Number(deductions || 0));

    const settlement = await client.query(
      `INSERT INTO deposit_settlements (resident_id, deposit_amount, deductions, refunded_amount, settled_by)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [id, depositAmount, deductions || 0, refunded, settledBy]
    );

    await client.query('COMMIT');
    return settlement.rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = {
  listResidents,
  findResident,
  findResidentByUserId,
  findResidentBranchId,
  listPendingOnboarding,
  listFreeBeds,
  onboardResident,
  checkOutResident,
};
