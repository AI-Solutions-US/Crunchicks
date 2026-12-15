-- Migration 0003: customer accounts, sessions, and sign-in throttling.
--
-- Separate from CMS staff, so a customer session can never reach the CMS.
-- `email_verified_at` stays NULL until the project can send email. Until then
-- an address is only a claim: never link guest orders to an account by email.
-- Times compared in SQL are Unix seconds.

CREATE TABLE IF NOT EXISTS customers (
    id                  TEXT PRIMARY KEY CHECK (length(id) > 0),
    email               TEXT NOT NULL UNIQUE CHECK (email = lower(trim(email)) AND length(email) > 2),
    email_verified_at   TEXT,
    first_name          TEXT NOT NULL CHECK (length(first_name) > 0),
    last_name           TEXT NOT NULL CHECK (length(last_name) > 0),
    phone               TEXT,
    status              TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled')),
    password_hash       TEXT NOT NULL CHECK (length(password_hash) > 0),
    created_at          TEXT NOT NULL,
    updated_at          TEXT NOT NULL
);

-- Only the SHA-256 of a session token is stored.
CREATE TABLE IF NOT EXISTS customer_sessions (
    token_hash      TEXT PRIMARY KEY CHECK (length(token_hash) = 64),
    customer_id     TEXT NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
    created_at      INTEGER NOT NULL,
    expires_at      INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_customer_sessions_customer ON customer_sessions (customer_id);
CREATE INDEX IF NOT EXISTS idx_customer_sessions_expires ON customer_sessions (expires_at);

-- Failed sign-ins and every registration, counted per throttle key.
CREATE TABLE IF NOT EXISTS customer_auth_attempts (
    throttle_key    TEXT NOT NULL CHECK (length(throttle_key) > 0),
    attempted_at    INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_customer_auth_attempts_key
    ON customer_auth_attempts (throttle_key, attempted_at);
CREATE INDEX IF NOT EXISTS idx_customer_auth_attempts_time
    ON customer_auth_attempts (attempted_at);
