-- ============================================================================
-- Migration 007: Resident Area / City
-- A resident gives their area or city at sign-up, so the Choose Hostel list
-- can surface hostels in their own city first (a "Near You" badge next to
-- the star rating), without needing GPS or a maps API.
-- ============================================================================

BEGIN;

ALTER TABLE users ADD COLUMN IF NOT EXISTS city VARCHAR(100);

COMMIT;
