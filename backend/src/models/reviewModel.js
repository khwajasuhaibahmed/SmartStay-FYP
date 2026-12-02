const pool = require('../config/db');

// One review per resident per hostel: posting again edits the existing one.
async function upsertReview({ hostelId, userId, rating, comment }) {
  const result = await pool.query(
    `INSERT INTO hostel_reviews (hostel_id, user_id, rating, comment)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (hostel_id, user_id)
     DO UPDATE SET rating = EXCLUDED.rating, comment = EXCLUDED.comment, updated_at = NOW()
     RETURNING *`,
    [hostelId, userId, rating, comment || null]
  );
  return result.rows[0];
}

async function findMyReview(hostelId, userId) {
  const result = await pool.query(
    'SELECT * FROM hostel_reviews WHERE hostel_id = $1 AND user_id = $2',
    [hostelId, userId]
  );
  return result.rows[0];
}

// Most recent reviews for a hostel, with just the reviewer's first name
// (never the email or any other personal detail — this is shown publicly).
async function listReviewsForHostel(hostelId, limit = 5) {
  const result = await pool.query(
    `SELECT r.rating, r.comment, r.created_at,
            split_part(u.full_name, ' ', 1) AS reviewer_first_name
     FROM hostel_reviews r
     JOIN users u ON u.id = r.user_id
     WHERE r.hostel_id = $1
     ORDER BY r.created_at DESC
     LIMIT $2`,
    [hostelId, limit]
  );
  return result.rows;
}

// Average rating + count per hostel, for the public sign-up list.
async function ratingSummaryByHostel() {
  const result = await pool.query(
    `SELECT hostel_id,
            ROUND(AVG(rating)::numeric, 1) AS avg_rating,
            COUNT(*)::int AS review_count
     FROM hostel_reviews
     GROUP BY hostel_id`
  );
  const map = {};
  for (const row of result.rows) {
    map[row.hostel_id] = { avgRating: Number(row.avg_rating), reviewCount: row.review_count };
  }
  return map;
}

module.exports = {
  upsertReview,
  findMyReview,
  listReviewsForHostel,
  ratingSummaryByHostel,
};
