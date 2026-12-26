-- Lists of choices, such as the sauces, that many questions share.
--
-- A question in `catalog_products.variants_json` names its list in
-- `modifierGroups[].listId`. The choices are read from here, so one edit counts
-- for every product, and for an earlier menu that is restored. The copy stored
-- in the question is used only when its list is gone.

CREATE TABLE IF NOT EXISTS shared_choice_lists (
    id              TEXT PRIMARY KEY CHECK (length(id) BETWEEN 1 AND 80),
    name            TEXT NOT NULL COLLATE NOCASE UNIQUE
                    CHECK (length(trim(name)) BETWEEN 1 AND 80),
    -- `[{optionId, name, price}]` in display order; `price` is "1.00" or null.
    options_json    TEXT NOT NULL
                    CHECK (json_valid(options_json) AND json_type(options_json) = 'array'),
    created_at      TEXT NOT NULL,
    updated_at      TEXT NOT NULL
);
