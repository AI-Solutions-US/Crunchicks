-- Migration 0002: CMS staff accounts, sessions, login throttling, and audit.
--
-- Staff accounts are separate from future customer accounts, whose identity
-- provider is still undecided. Times compared in SQL are Unix seconds.

CREATE TABLE IF NOT EXISTS staff_users (
    id              TEXT PRIMARY KEY CHECK (length(id) > 0),
    email           TEXT NOT NULL UNIQUE CHECK (email = lower(trim(email)) AND length(email) > 2),
    display_name    TEXT NOT NULL CHECK (length(display_name) > 0),
    role            TEXT NOT NULL CHECK (role IN ('admin', 'editor')),
    status          TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled')),
    password_hash   TEXT NOT NULL CHECK (length(password_hash) > 0),
    created_at      TEXT NOT NULL,
    updated_at      TEXT NOT NULL
);

-- Only the SHA-256 of a session token is stored.
CREATE TABLE IF NOT EXISTS staff_sessions (
    token_hash      TEXT PRIMARY KEY CHECK (length(token_hash) = 64),
    user_id         TEXT NOT NULL REFERENCES staff_users (id) ON DELETE CASCADE,
    created_at      INTEGER NOT NULL,
    expires_at      INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_staff_sessions_user ON staff_sessions (user_id);
CREATE INDEX IF NOT EXISTS idx_staff_sessions_expires ON staff_sessions (expires_at);

CREATE TABLE IF NOT EXISTS staff_login_failures (
    throttle_key    TEXT NOT NULL CHECK (length(throttle_key) > 0),
    failed_at       INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_staff_login_failures_key
    ON staff_login_failures (throttle_key, failed_at);
CREATE INDEX IF NOT EXISTS idx_staff_login_failures_failed_at
    ON staff_login_failures (failed_at);

-- Append-only. `actor_id` has no foreign key so history outlives accounts.
CREATE TABLE IF NOT EXISTS audit_events (
    id              TEXT PRIMARY KEY CHECK (length(id) > 0),
    occurred_at     TEXT NOT NULL,
    actor_type      TEXT NOT NULL CHECK (actor_type IN ('staff', 'system')),
    actor_id        TEXT,
    action          TEXT NOT NULL CHECK (length(action) > 0),
    resource_type   TEXT,
    resource_id     TEXT,
    request_id      TEXT,
    summary_json    TEXT NOT NULL DEFAULT '{}'
                    CHECK (json_valid(summary_json) AND json_type(summary_json) = 'object')
);

CREATE INDEX IF NOT EXISTS idx_audit_events_occurred ON audit_events (occurred_at, id);
