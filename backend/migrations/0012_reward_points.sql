-- Points of customers. The ledger is the record; the balance is a copy of its
-- sum, changed in the same batch. Times are Unix seconds.

-- No points expire before this moment. It is set when the program is turned on
-- again or the expiry gets shorter, so nobody loses points without warning.
ALTER TABLE reward_program ADD COLUMN expiry_not_before INTEGER NOT NULL DEFAULT 0;

-- What the order earns once it is completed, fixed when it is placed.
ALTER TABLE orders ADD COLUMN reward_points INTEGER CHECK (reward_points > 0);

CREATE TABLE IF NOT EXISTS reward_accounts (
    customer_id         TEXT PRIMARY KEY REFERENCES customers (id) ON DELETE CASCADE,
    balance             INTEGER NOT NULL CHECK (balance >= 0),
    -- Last completed order, or points added by staff. Expiry counts from here.
    last_activity_at    INTEGER NOT NULL
);

-- Append-only.
CREATE TABLE IF NOT EXISTS reward_ledger_entries (
    seq             INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id     TEXT NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
    kind            TEXT NOT NULL CHECK (kind IN
                        ('earned', 'spent', 'returned', 'refunded', 'expired', 'adjusted')),
    points          INTEGER NOT NULL CHECK (
                        CASE WHEN kind IN ('earned', 'returned') THEN points > 0
                             WHEN kind = 'adjusted' THEN points <> 0
                             ELSE points < 0 END),
    order_id        TEXT REFERENCES orders (id) ON DELETE SET NULL,
    -- Of an adjustment, for staff only.
    reason          TEXT,
    actor_id        TEXT,
    created_at      INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_reward_ledger_customer
    ON reward_ledger_entries (customer_id, seq);
-- An order earns, spends, or gives back points once.
CREATE UNIQUE INDEX IF NOT EXISTS idx_reward_ledger_order
    ON reward_ledger_entries (order_id, kind) WHERE order_id IS NOT NULL;
