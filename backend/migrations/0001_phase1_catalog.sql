-- Migration 0001: Phase 1 restaurant discovery and published catalog reads.
--
-- Applied by `wrangler d1 migrations apply` (remote/local D1) and by
-- `python -m scripts.d1.migrate` (local SQLite file or the D1 HTTP API).
-- Both record applied files in the wrangler-compatible `d1_migrations` table.
-- An applied migration is immutable: add a new numbered file for changes.
-- Do not add BEGIN/COMMIT here; D1 rejects explicit transaction statements.
--
-- JSON columns hold bounded nested documents whose shape is owned by the
-- feature contracts (docs/features/*/backend). Money is exact decimal text.

CREATE TABLE IF NOT EXISTS restaurants (
    id                  TEXT PRIMARY KEY CHECK (length(id) > 0),
    name                TEXT NOT NULL CHECK (length(name) > 0),
    status              TEXT NOT NULL CHECK (length(status) > 0),
    address_line        TEXT NOT NULL DEFAULT '',
    city                TEXT NOT NULL DEFAULT '',
    state               TEXT NOT NULL DEFAULT '',
    postal_code         TEXT NOT NULL DEFAULT '',
    country             TEXT NOT NULL DEFAULT '',
    timezone            TEXT NOT NULL DEFAULT 'UTC',
    latitude            REAL CHECK (latitude IS NULL OR latitude BETWEEN -90 AND 90),
    longitude           REAL CHECK (longitude IS NULL OR longitude BETWEEN -180 AND 180),
    hours_json          TEXT NOT NULL DEFAULT '[]'
                        CHECK (json_valid(hours_json) AND json_type(hours_json) = 'array'),
    service_modes_json  TEXT NOT NULL DEFAULT '[]'
                        CHECK (json_valid(service_modes_json) AND json_type(service_modes_json) = 'array'),
    external_refs_json  TEXT NOT NULL DEFAULT '{}'
                        CHECK (json_valid(external_refs_json) AND json_type(external_refs_json) = 'object'),
    created_at          TEXT NOT NULL,
    updated_at          TEXT NOT NULL,
    CHECK ((latitude IS NULL) = (longitude IS NULL))
);

-- Discovery lists are ordered by name.
CREATE INDEX IF NOT EXISTS idx_restaurants_name ON restaurants (name);

CREATE TABLE IF NOT EXISTS catalog_releases (
    id                  TEXT PRIMARY KEY CHECK (length(id) > 0),
    scope_id            TEXT NOT NULL CHECK (length(scope_id) > 0),
    version             INTEGER NOT NULL CHECK (version > 0),
    status              TEXT NOT NULL CHECK (status IN ('draft', 'published', 'retired')),
    categories_json     TEXT NOT NULL DEFAULT '[]'
                        CHECK (json_valid(categories_json) AND json_type(categories_json) = 'array'),
    created_at          TEXT NOT NULL,
    published_at        TEXT,
    UNIQUE (scope_id, version)
);

CREATE TABLE IF NOT EXISTS catalog_products (
    release_id          TEXT NOT NULL REFERENCES catalog_releases (id) ON DELETE CASCADE,
    product_id          TEXT NOT NULL CHECK (length(product_id) > 0),
    name                TEXT NOT NULL CHECK (length(name) > 0),
    description         TEXT NOT NULL DEFAULT '',
    media_refs_json     TEXT NOT NULL DEFAULT '[]'
                        CHECK (json_valid(media_refs_json) AND json_type(media_refs_json) = 'array'),
    category_ids_json   TEXT NOT NULL DEFAULT '[]'
                        CHECK (json_valid(category_ids_json) AND json_type(category_ids_json) = 'array'),
    display_order       INTEGER NOT NULL DEFAULT 0,
    status              TEXT NOT NULL CHECK (length(status) > 0),
    variants_json       TEXT NOT NULL DEFAULT '[]'
                        CHECK (json_valid(variants_json) AND json_type(variants_json) = 'array'),
    updated_at          TEXT NOT NULL,
    PRIMARY KEY (release_id, product_id)
);

-- Menu reads list a release's active products in display order.
CREATE INDEX IF NOT EXISTS idx_catalog_products_release_status_order
    ON catalog_products (release_id, status, display_order);

CREATE TABLE IF NOT EXISTS restaurant_catalogs (
    restaurant_id       TEXT PRIMARY KEY REFERENCES restaurants (id) ON DELETE CASCADE,
    active_release_id   TEXT NOT NULL REFERENCES catalog_releases (id),
    updated_at          TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS restaurant_menu_entries (
    restaurant_id           TEXT NOT NULL REFERENCES restaurants (id) ON DELETE CASCADE,
    release_id              TEXT NOT NULL,
    product_id              TEXT NOT NULL,
    variant_id              TEXT NOT NULL CHECK (length(variant_id) > 0),
    price_amount            TEXT NOT NULL
                            CHECK (price_amount NOT GLOB '*[^0-9.]*'
                                   AND price_amount GLOB '*[0-9].[0-9][0-9]'
                                   AND price_amount NOT GLOB '*.*.*'),
    currency                TEXT NOT NULL CHECK (length(currency) = 3),
    availability_json       TEXT NOT NULL DEFAULT '{}'
                            CHECK (json_valid(availability_json) AND json_type(availability_json) = 'object'),
    fulfillment_modes_json  TEXT NOT NULL DEFAULT '[]'
                            CHECK (json_valid(fulfillment_modes_json) AND json_type(fulfillment_modes_json) = 'array'),
    effective_from          TEXT,
    effective_to            TEXT,
    updated_at              TEXT NOT NULL,
    -- One price/availability row per store variant in a release. Variant IDs
    -- must therefore be unique within a release (the seed prefixes them with
    -- the product ID).
    PRIMARY KEY (restaurant_id, release_id, variant_id),
    FOREIGN KEY (release_id, product_id)
        REFERENCES catalog_products (release_id, product_id) ON DELETE CASCADE
);
