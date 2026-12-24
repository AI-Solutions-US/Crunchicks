-- How a product comes apart. NULL: not set up, so the built-in drawing stays.
-- Parts in `parts_json` may now also have `size`, and `optionGroup` (the title
-- of a question) in place of `ingredientId`.

ALTER TABLE product_recipes ADD COLUMN style TEXT
    CHECK (style IS NULL OR style IN ('stack', 'bowl', 'none'));
