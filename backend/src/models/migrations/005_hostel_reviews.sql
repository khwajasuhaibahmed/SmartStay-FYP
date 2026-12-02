-- ============================================================================
-- Migration 005: Hostel Reviews
-- Lets a resident rate and review the hostel they belong to, so a prospective
-- resident can compare hostels by reputation (not just name) at sign-up.
-- One review per resident per hostel (they can edit it, not post many).
-- ============================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS hostel_reviews (
    id SERIAL PRIMARY KEY,
    hostel_id INTEGER NOT NULL REFERENCES hostels(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE (hostel_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_hostel_reviews_hostel ON hostel_reviews (hostel_id);

COMMIT;
