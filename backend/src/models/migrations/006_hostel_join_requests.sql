-- ============================================================================
-- Migration 006: Hostel Join Requests
-- Residents sign up with no hostel at all. After logging in, they browse
-- hostels (with reviews) and request to join one. A Warden/Admin approves
-- the request, the system emails a one-time code, and the resident enters it
-- to finish joining. Replaces "hostel code required at sign-up".
-- ============================================================================

BEGIN;

-- Residents may now have hostel_id = NULL until they finish joining one.
-- Every other role still must belong to exactly one hostel.
ALTER TABLE users DROP CONSTRAINT IF EXISTS chk_user_hostel;
ALTER TABLE users ADD CONSTRAINT chk_user_hostel CHECK (
    (role = 'super_admin' AND hostel_id IS NULL) OR
    (role = 'resident') OR
    (role NOT IN ('super_admin', 'resident') AND hostel_id IS NOT NULL)
);

CREATE TYPE join_request_status AS ENUM ('pending', 'code_sent', 'completed', 'rejected');

CREATE TABLE IF NOT EXISTS hostel_join_requests (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    hostel_id INTEGER NOT NULL REFERENCES hostels(id) ON DELETE CASCADE,
    status join_request_status NOT NULL DEFAULT 'pending',
    code_hash VARCHAR(64),
    code_expires_at TIMESTAMP,
    code_attempts SMALLINT NOT NULL DEFAULT 0,
    approved_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    approved_at TIMESTAMP,
    completed_at TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_join_requests_hostel ON hostel_join_requests (hostel_id, status);

COMMIT;
