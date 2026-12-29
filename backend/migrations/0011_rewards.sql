-- Rewards settings and the list of rewards. Points of customers come later.

-- One row. The program starts off, with starting values an admin can change.
CREATE TABLE IF NOT EXISTS reward_program (
    id                      INTEGER PRIMARY KEY CHECK (id = 1),
    enabled                 INTEGER NOT NULL CHECK (enabled IN (0, 1)),
    points_per_dollar       INTEGER NOT NULL CHECK (points_per_dollar BETWEEN 1 AND 100),
    expiry_days             INTEGER NOT NULL CHECK (expiry_days BETWEEN 30 AND 3650),
    rewards_per_order       INTEGER NOT NULL CHECK (rewards_per_order BETWEEN 1 AND 20),
    earning_orders_per_day  INTEGER NOT NULL CHECK (earning_orders_per_day BETWEEN 1 AND 50),
    updated_at              TEXT NOT NULL
);

INSERT OR IGNORE INTO reward_program VALUES (1, 0, 10, 180, 1, 3, '2026-12-29T00:00:00+00:00');

-- A size of a product that customers get for points. There is no foreign key to
-- the menu, because an import replaces menu versions; product IDs stay.
CREATE TABLE IF NOT EXISTS rewards (
    id              TEXT PRIMARY KEY CHECK (length(id) > 0),
    product_id      TEXT NOT NULL CHECK (length(product_id) > 0),
    variant_id      TEXT NOT NULL CHECK (length(variant_id) > 0),
    points          INTEGER NOT NULL CHECK (points BETWEEN 1 AND 100000),
    -- Position among rewards with the same points.
    display_order   INTEGER NOT NULL,
    published       INTEGER NOT NULL CHECK (published IN (0, 1)),
    created_at      TEXT NOT NULL,
    updated_at      TEXT NOT NULL,
    UNIQUE (product_id, variant_id)
);
