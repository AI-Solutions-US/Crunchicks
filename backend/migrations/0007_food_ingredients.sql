-- Food Studio: ingredients, and which of them each product and choice uses.
--
-- Like photos, recipes point at the stable product ID and links at the name of
-- a choice, not at a release, so a menu import or a restored menu keeps them.

CREATE TABLE IF NOT EXISTS food_ingredients (
    id              TEXT PRIMARY KEY CHECK (length(id) BETWEEN 1 AND 80),
    name            TEXT NOT NULL COLLATE NOCASE UNIQUE
                    CHECK (length(trim(name)) BETWEEN 1 AND 80),
    kind            TEXT NOT NULL CHECK (kind IN
                    ('bread', 'protein', 'topping', 'sauce', 'side', 'drink', 'other')),
    -- File name in `frontend/public/food`, shown until a photo is approved.
    drawing         TEXT,
    created_at      TEXT NOT NULL,
    updated_at      TEXT NOT NULL
);

-- At most one approved photo, which customers see, and one draft beside it.
CREATE TABLE IF NOT EXISTS food_ingredient_photos (
    ingredient_id   TEXT NOT NULL REFERENCES food_ingredients (id) ON DELETE CASCADE,
    state           TEXT NOT NULL CHECK (state IN ('draft', 'approved')),
    photo_id        TEXT NOT NULL UNIQUE CHECK (length(photo_id) = 32),
    files_json      TEXT NOT NULL
                    CHECK (json_valid(files_json) AND json_type(files_json) = 'array'),
    created_at      TEXT NOT NULL,
    PRIMARY KEY (ingredient_id, state)
);

-- `parts_json` lists `{ingredientId, label, place}` from the bottom to the top.
CREATE TABLE IF NOT EXISTS product_recipes (
    product_id      TEXT PRIMARY KEY CHECK (length(product_id) > 0),
    parts_json      TEXT NOT NULL
                    CHECK (json_valid(parts_json) AND json_type(parts_json) = 'array'),
    updated_at      TEXT NOT NULL
);

-- `option_key` is the name of a choice in lower case with single spaces.
CREATE TABLE IF NOT EXISTS option_ingredients (
    option_key      TEXT PRIMARY KEY CHECK (length(option_key) > 0),
    option_name     TEXT NOT NULL,
    ingredient_id   TEXT NOT NULL REFERENCES food_ingredients (id),
    updated_at      TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_option_ingredients_ingredient
    ON option_ingredients (ingredient_id);
