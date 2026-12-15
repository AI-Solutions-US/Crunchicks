-- Migration 0004: ordering settings per restaurant, orders, and order history.
--
-- Orders keep snapshots (restaurant, items, prices) and have no foreign key to
-- the catalog, so importing a new menu or removing a restaurant never changes
-- or deletes an order. Money is exact decimal text. Times are Unix seconds.

CREATE TABLE IF NOT EXISTS restaurant_ordering (
    restaurant_id       TEXT PRIMARY KEY REFERENCES restaurants (id) ON DELETE CASCADE,
    accepts_orders      INTEGER NOT NULL CHECK (accepts_orders IN (0, 1)),
    tax_rate_percent    TEXT NOT NULL CHECK (tax_rate_percent NOT GLOB '*[^0-9.]*'
                                             AND length(tax_rate_percent) > 0),
    prep_minutes        INTEGER NOT NULL CHECK (prep_minutes BETWEEN 5 AND 180),
    -- [{"day": 0-6 (Monday is 0), "open": "10:30", "close": "23:00"}]
    hours_json          TEXT NOT NULL CHECK (json_valid(hours_json) AND json_type(hours_json) = 'array'),
    updated_at          TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
    -- Random and unguessable: the order link is what lets a guest see the order.
    id                  TEXT PRIMARY KEY CHECK (length(id) >= 20),
    number              TEXT NOT NULL CHECK (length(number) > 0),
    idempotency_key     TEXT NOT NULL UNIQUE CHECK (length(idempotency_key) >= 16),
    customer_id         TEXT REFERENCES customers (id) ON DELETE SET NULL,
    restaurant_id       TEXT NOT NULL,
    restaurant_json     TEXT NOT NULL CHECK (json_valid(restaurant_json)),
    fulfillment_mode    TEXT NOT NULL CHECK (fulfillment_mode IN ('pickup', 'delivery')),
    status              TEXT NOT NULL CHECK (status IN ('received', 'preparing', 'ready', 'completed', 'cancelled')),
    contact_name        TEXT NOT NULL CHECK (length(contact_name) > 0),
    contact_phone       TEXT NOT NULL CHECK (length(contact_phone) > 0),
    ready_at            INTEGER NOT NULL,
    is_asap             INTEGER NOT NULL CHECK (is_asap IN (0, 1)),
    include_utensils    INTEGER NOT NULL CHECK (include_utensils IN (0, 1)),
    items_json          TEXT NOT NULL CHECK (json_valid(items_json) AND json_type(items_json) = 'array'),
    currency            TEXT NOT NULL CHECK (length(currency) = 3),
    subtotal            TEXT NOT NULL,
    tax_rate_percent    TEXT NOT NULL,
    tax                 TEXT NOT NULL,
    total               TEXT NOT NULL,
    created_at          INTEGER NOT NULL,
    updated_at          INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_orders_restaurant_status
    ON orders (restaurant_id, status, ready_at);
CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders (customer_id, created_at);

-- Append-only: who moved the order to which status, and when.
CREATE TABLE IF NOT EXISTS order_events (
    id                  TEXT PRIMARY KEY CHECK (length(id) > 0),
    order_id            TEXT NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
    status              TEXT NOT NULL CHECK (length(status) > 0),
    occurred_at         INTEGER NOT NULL,
    actor_type          TEXT NOT NULL CHECK (actor_type IN ('customer', 'staff', 'system')),
    actor_id            TEXT
);

CREATE INDEX IF NOT EXISTS idx_order_events_order ON order_events (order_id, occurred_at);
