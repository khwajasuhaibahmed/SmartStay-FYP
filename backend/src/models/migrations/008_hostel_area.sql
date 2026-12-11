-- ============================================================================
-- Migration 008: Hostel Area / Neighborhood
-- A hostel's city alone is too coarse to match a resident's own area
-- (e.g. "DHA Phase 2" vs. just "Karachi"). The Super Admin can now record
-- the hostel's neighborhood too, so Choose Hostel's "Near You" badge
-- (see migration 007) can match at that finer level.
-- ============================================================================

BEGIN;

ALTER TABLE hostels ADD COLUMN IF NOT EXISTS area VARCHAR(150);

COMMIT;
