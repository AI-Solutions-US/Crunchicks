-- Photos staff upload in the CMS, one per product or category.
--
-- Rows point at the stable product or category ID, not at a release, so a menu
-- import or a restored menu keeps its photos. There is no foreign key for the
-- same reason. The image files are in the media bucket (or a local folder in
-- development) under `photos/{photo_id}/{name}`; `files_json` lists them.

CREATE TABLE IF NOT EXISTS catalog_photos (
    target_type     TEXT NOT NULL CHECK (target_type IN ('product', 'category')),
    target_id       TEXT NOT NULL CHECK (length(target_id) > 0),
    photo_id        TEXT NOT NULL UNIQUE CHECK (length(photo_id) = 32),
    alt_text        TEXT NOT NULL CHECK (length(trim(alt_text)) BETWEEN 1 AND 200),
    files_json      TEXT NOT NULL
                    CHECK (json_valid(files_json) AND json_type(files_json) = 'array'),
    created_at      TEXT NOT NULL,
    updated_at      TEXT NOT NULL,
    PRIMARY KEY (target_type, target_id)
);
