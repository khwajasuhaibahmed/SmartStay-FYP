const pool = require('../config/db');

const FREE_TRIAL_DAYS = 30;

async function findHostelById(id) {
  const result = await pool.query('SELECT * FROM hostels WHERE id = $1', [id]);
  return result.rows[0];
}

async function findHostelByCode(code) {
  const result = await pool.query('SELECT * FROM hostels WHERE UPPER(code) = UPPER($1)', [code]);
  return result.rows[0];
}

async function codeExists(code) {
  const result = await pool.query('SELECT 1 FROM hostels WHERE code = $1', [code]);
  return result.rowCount > 0;
}

// Hostels a resident can sign up for: name, city/area and rating summary,
// never the code (the resident picks by name instead of typing a code), and
// never a suspended hostel (BR-5: suspended hostels cannot accept sign-ups).
// `residentCity` (optional) puts hostels near the resident's own area first,
// flagged `is_near_you`, so Choose Hostel can show a "Near You" badge next
// to the star rating without any GPS or maps API. A hostel's `area` (e.g.
// "DHA Phase 2") is matched first, since a city alone is too coarse; a
// hostel with no area set falls back to matching its city instead.
async function listJoinableHostels(residentCity = null) {
  const result = await pool.query(
    `SELECT h.id, h.name, h.city, h.area,
            COALESCE(r.avg_rating, 0)::float AS avg_rating,
            COALESCE(r.review_count, 0)::int AS review_count,
            (
              $1::text IS NOT NULL AND (
                (h.area IS NOT NULL AND (h.area ILIKE '%' || $1 || '%' OR $1 ILIKE '%' || h.area || '%'))
                OR (h.area IS NULL AND LOWER(h.city) = LOWER($1))
              )
            ) AS is_near_you
     FROM hostels h
     LEFT JOIN (
       SELECT hostel_id, ROUND(AVG(rating)::numeric, 1) AS avg_rating, COUNT(*) AS review_count
       FROM hostel_reviews
       GROUP BY hostel_id
     ) r ON r.hostel_id = h.id
     WHERE h.status <> 'suspended'
     ORDER BY is_near_you DESC, h.name ASC`,
    [residentCity]
  );
  return result.rows;
}

// Hostels with their owner and user counts, for the Super Admin panel.
async function listHostels() {
  const result = await pool.query(
    `SELECT h.*,
            COUNT(u.id)::int AS user_count,
            COUNT(u.id) FILTER (WHERE u.role = 'resident')::int AS resident_count,
            (SELECT o.full_name FROM users o
              WHERE o.hostel_id = h.id AND o.role = 'admin'
              ORDER BY o.created_at LIMIT 1) AS owner_name,
            (SELECT o.email FROM users o
              WHERE o.hostel_id = h.id AND o.role = 'admin'
              ORDER BY o.created_at LIMIT 1) AS owner_email
     FROM hostels h
     LEFT JOIN users u ON u.hostel_id = h.id
     GROUP BY h.id
     ORDER BY h.created_at DESC`
  );
  return result.rows;
}

// Uses the given client so it can run inside a transaction with the owner's account.
async function createHostel(client, { name, city, area, code }) {
  const result = await client.query(
    `INSERT INTO hostels (name, city, area, code, status, trial_ends_at)
     VALUES ($1, $2, $3, $4, 'trial', CURRENT_DATE + $5::int)
     RETURNING *`,
    [name, city || null, area || null, code, FREE_TRIAL_DAYS]
  );
  return result.rows[0];
}

async function setHostelStatus(id, status) {
  const result = await pool.query('UPDATE hostels SET status = $1 WHERE id = $2 RETURNING *', [
    status,
    id,
  ]);
  return result.rows[0];
}

module.exports = {
  FREE_TRIAL_DAYS,
  findHostelById,
  findHostelByCode,
  codeExists,
  listJoinableHostels,
  listHostels,
  createHostel,
  setHostelStatus,
};
