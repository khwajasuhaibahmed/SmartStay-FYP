const pool = require('../config/db');

// =========================================================
// ROOMMATE PREFERENCES (Module 4)
// One editable questionnaire per resident, used to help Admin/Warden
// judge roommate compatibility. resident_id is unique, so this is an
// upsert: insert on first submit, update on every edit after.
// =========================================================

async function findByResident(residentId) {
  const result = await pool.query('SELECT * FROM roommate_preferences WHERE resident_id = $1', [residentId]);
  return result.rows[0];
}

async function upsert({
  residentId,
  sleepSchedule,
  cleanlinessLevel,
  noiseTolerance,
  studyHabits,
  socialHabits,
  smokes,
  notes,
}) {
  const result = await pool.query(
    `INSERT INTO roommate_preferences
       (resident_id, sleep_schedule, cleanliness_level, noise_tolerance, study_habits, social_habits, smokes, notes)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     ON CONFLICT (resident_id) DO UPDATE SET
       sleep_schedule = EXCLUDED.sleep_schedule,
       cleanliness_level = EXCLUDED.cleanliness_level,
       noise_tolerance = EXCLUDED.noise_tolerance,
       study_habits = EXCLUDED.study_habits,
       social_habits = EXCLUDED.social_habits,
       smokes = EXCLUDED.smokes,
       notes = EXCLUDED.notes
     RETURNING *`,
    [
      residentId,
      sleepSchedule || null,
      cleanlinessLevel || null,
      noiseTolerance || null,
      studyHabits || null,
      socialHabits || null,
      smokes,
      notes || null,
    ]
  );
  return result.rows[0];
}

// For Admin/Warden: every resident of the hostel with their preferences
// (if filled in), so compatible roommates can be spotted at a glance.
async function listForHostel(hostelId) {
  const result = await pool.query(
    `SELECT res.id AS resident_id, u.full_name, bd.bed_label, r.room_number, b.name AS branch_name,
            rp.sleep_schedule, rp.cleanliness_level, rp.noise_tolerance, rp.study_habits, rp.social_habits, rp.smokes, rp.notes
     FROM residents res
     JOIN users u ON u.id = res.user_id
     LEFT JOIN beds bd ON bd.id = res.bed_id
     LEFT JOIN rooms r ON r.id = bd.room_id
     LEFT JOIN floors f ON f.id = r.floor_id
     LEFT JOIN branches b ON b.id = f.branch_id
     LEFT JOIN roommate_preferences rp ON rp.resident_id = res.id
     WHERE u.hostel_id = $1 AND res.status = 'active'
     ORDER BY b.name, r.room_number, bd.bed_label`,
    [hostelId]
  );
  return result.rows;
}

module.exports = { findByResident, upsert, listForHostel };
