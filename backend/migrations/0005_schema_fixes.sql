-- Migration 0005: database checks for order money and tax rates, and audit
-- lookups by customer, resource, and actor.
--
-- Money and tax-rate rules are triggers, not CHECK constraints: adding a CHECK
-- to an existing SQLite table means rebuilding it, and dropping `orders` would
-- cascade-delete `order_events`. The triggers guard new writes only; existing
-- rows are not re-checked.
--
-- Money: exact decimal text with two fraction digits, as in 0001 (`10.89`).
-- Tax rate: up to two whole digits and up to four fraction digits (`8.875`),
-- the rule of `OrderingSettingsModel` in app/features/orders/schemas.py.

CREATE TRIGGER IF NOT EXISTS orders_check_money_insert
BEFORE INSERT ON orders
WHEN NOT (
    NEW.subtotal NOT GLOB '*[^0-9.]*' AND NEW.subtotal GLOB '*[0-9].[0-9][0-9]' AND NEW.subtotal NOT GLOB '*.*.*'
    AND NEW.tax NOT GLOB '*[^0-9.]*' AND NEW.tax GLOB '*[0-9].[0-9][0-9]' AND NEW.tax NOT GLOB '*.*.*'
    AND NEW.total NOT GLOB '*[^0-9.]*' AND NEW.total GLOB '*[0-9].[0-9][0-9]' AND NEW.total NOT GLOB '*.*.*'
    AND NEW.tax_rate_percent NOT GLOB '*[^0-9.]*'
    AND (
        (instr(NEW.tax_rate_percent, '.') = 0 AND length(NEW.tax_rate_percent) BETWEEN 1 AND 2)
        OR (instr(NEW.tax_rate_percent, '.') BETWEEN 2 AND 3
            AND length(NEW.tax_rate_percent) - instr(NEW.tax_rate_percent, '.') BETWEEN 1 AND 4
            AND NEW.tax_rate_percent NOT GLOB '*.*.*')
    )
)
BEGIN
    SELECT RAISE(ABORT, 'orders: money must be decimal text with two fraction digits and a valid tax rate');
END;

CREATE TRIGGER IF NOT EXISTS orders_check_money_update
BEFORE UPDATE OF subtotal, tax_rate_percent, tax, total ON orders
WHEN NOT (
    NEW.subtotal NOT GLOB '*[^0-9.]*' AND NEW.subtotal GLOB '*[0-9].[0-9][0-9]' AND NEW.subtotal NOT GLOB '*.*.*'
    AND NEW.tax NOT GLOB '*[^0-9.]*' AND NEW.tax GLOB '*[0-9].[0-9][0-9]' AND NEW.tax NOT GLOB '*.*.*'
    AND NEW.total NOT GLOB '*[^0-9.]*' AND NEW.total GLOB '*[0-9].[0-9][0-9]' AND NEW.total NOT GLOB '*.*.*'
    AND NEW.tax_rate_percent NOT GLOB '*[^0-9.]*'
    AND (
        (instr(NEW.tax_rate_percent, '.') = 0 AND length(NEW.tax_rate_percent) BETWEEN 1 AND 2)
        OR (instr(NEW.tax_rate_percent, '.') BETWEEN 2 AND 3
            AND length(NEW.tax_rate_percent) - instr(NEW.tax_rate_percent, '.') BETWEEN 1 AND 4
            AND NEW.tax_rate_percent NOT GLOB '*.*.*')
    )
)
BEGIN
    SELECT RAISE(ABORT, 'orders: money must be decimal text with two fraction digits and a valid tax rate');
END;

CREATE TRIGGER IF NOT EXISTS restaurant_ordering_check_tax_insert
BEFORE INSERT ON restaurant_ordering
WHEN NOT (
    NEW.tax_rate_percent NOT GLOB '*[^0-9.]*'
    AND (
        (instr(NEW.tax_rate_percent, '.') = 0 AND length(NEW.tax_rate_percent) BETWEEN 1 AND 2)
        OR (instr(NEW.tax_rate_percent, '.') BETWEEN 2 AND 3
            AND length(NEW.tax_rate_percent) - instr(NEW.tax_rate_percent, '.') BETWEEN 1 AND 4
            AND NEW.tax_rate_percent NOT GLOB '*.*.*')
    )
)
BEGIN
    SELECT RAISE(ABORT, 'restaurant_ordering: invalid tax rate');
END;

CREATE TRIGGER IF NOT EXISTS restaurant_ordering_check_tax_update
BEFORE UPDATE OF tax_rate_percent ON restaurant_ordering
WHEN NOT (
    NEW.tax_rate_percent NOT GLOB '*[^0-9.]*'
    AND (
        (instr(NEW.tax_rate_percent, '.') = 0 AND length(NEW.tax_rate_percent) BETWEEN 1 AND 2)
        OR (instr(NEW.tax_rate_percent, '.') BETWEEN 2 AND 3
            AND length(NEW.tax_rate_percent) - instr(NEW.tax_rate_percent, '.') BETWEEN 1 AND 4
            AND NEW.tax_rate_percent NOT GLOB '*.*.*')
    )
)
BEGIN
    SELECT RAISE(ABORT, 'restaurant_ordering: invalid tax rate');
END;

-- The customer an event concerns (for example the owner of a refunded order),
-- and whether the action succeeded. Existing rows were all successful actions.
ALTER TABLE audit_events ADD COLUMN subject_customer_id TEXT;
ALTER TABLE audit_events ADD COLUMN outcome TEXT NOT NULL DEFAULT 'succeeded'
    CHECK (outcome IN ('succeeded', 'failed', 'denied'));

-- Support lookups: by customer, by affected resource, and by staff member.
CREATE INDEX IF NOT EXISTS idx_audit_events_subject
    ON audit_events (subject_customer_id, occurred_at, id);
CREATE INDEX IF NOT EXISTS idx_audit_events_resource
    ON audit_events (resource_type, resource_id, occurred_at, id);
CREATE INDEX IF NOT EXISTS idx_audit_events_actor
    ON audit_events (actor_id, occurred_at, id);
