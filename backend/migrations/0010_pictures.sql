-- Pictures made in the CMS, and a place for photos while R2 is off.

-- 1 when the picture was made with AI, so that customers are told and staff can
-- find it and put a real photo in its place.
ALTER TABLE catalog_photos ADD COLUMN ai_made INTEGER NOT NULL DEFAULT 0
    CHECK (ai_made IN (0, 1));
ALTER TABLE food_ingredient_photos ADD COLUMN ai_made INTEGER NOT NULL DEFAULT 0
    CHECK (ai_made IN (0, 1));

-- Image files, used until the R2 bucket exists and read after that for the files
-- already here. Base64 text in pieces, because D1 takes values up to 2 MB.
CREATE TABLE IF NOT EXISTS media_files (
    file_key    TEXT NOT NULL CHECK (length(file_key) > 0),
    piece       INTEGER NOT NULL CHECK (piece >= 0),
    data        TEXT NOT NULL,
    PRIMARY KEY (file_key, piece)
);
