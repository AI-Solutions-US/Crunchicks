"""Uploading, replacing, and removing product and category photos."""

import pytest

from app.features.photos.images import inspect_image
from tests.images import encoded, jpeg, png, webp
from tests.test_catalog_admin_api import (  # noqa: F401  (admin is a fixture)
    MENU,
    RESTAURANTS,
    _signed_in,
    admin,
    error,
    import_csv,
)

PHOTOS = "/api/v1/cms/photos"
WINGS = f"{PHOTOS}/product/wings"


def body(*files, replaces=None, alt="Six wings on a plate"):
    files = files or (webp(400, 300), webp(800, 600))
    return {"altText": alt, "replaces": replaces, "files": [encoded(file) for file in files]}


def upload(client, path=WINGS, **kwargs):
    response = client.put(path, json=body(**kwargs))
    assert response.status_code == 200, response.text
    return response.json()


def menu(client, restaurant_id="a"):
    return client.get(f"/api/v1/restaurants/{restaurant_id}/menu").json()


def product_refs(client):
    return {
        item["id"]: item["mediaRefs"] for section in menu(client)["sections"] for item in section["items"]
    }


def stored(d1):
    return sorted(p.name for p in (d1.path.parent / "media").rglob("*") if p.is_file())


def events(d1):
    return [
        (row["action"], row["resource_type"], row["resource_id"])
        for row in d1.rows("SELECT * FROM audit_events WHERE action LIKE 'photo.%' ORDER BY rowid")
    ]


def test_only_admins_change_photos(admin, d1, make_client) -> None:  # noqa: F811
    editor = _signed_in(d1, make_client, "editor")
    for client, expected in ((make_client(), 401), (editor, 403)):
        assert client.get(PHOTOS).status_code == expected
        assert client.put(WINGS, json=body()).status_code == expected
        assert client.patch(WINGS, json={"photoId": "x", "altText": "x"}).status_code == expected
        assert client.delete(WINGS, params={"photoId": "x"}).status_code == expected
    crossed = admin.put(WINGS, json=body(), headers={"Sec-Fetch-Site": "cross-site"})
    assert error(crossed) == (403, "cross_site_request")
    assert stored(d1) == []
    assert events(d1) == []


def test_upload_shows_on_the_menu_and_is_public(admin, make_client, d1) -> None:  # noqa: F811
    small, large = webp(400, 300), webp(800, 600)
    photo = admin.put(WINGS, json=body(large, small)).json()
    assert [file["width"] for file in photo["files"]] == [400, 800]
    ref = {key: photo[key] for key in ("photoId", "alt", "files", "aiMade")}

    visitor = make_client()
    assert product_refs(visitor) == {"wings": [ref], "soda": []}
    detail = visitor.get("/api/v1/restaurants/a/menu/products/wings")
    assert detail.status_code == 200 and ref["photoId"] in detail.text

    image = visitor.get(photo["files"][0]["url"])
    assert image.content == small
    assert image.headers["content-type"] == "image/webp"
    assert image.headers["cache-control"] == "public, max-age=31536000, immutable"
    assert image.headers["x-content-type-options"] == "nosniff"
    listed = admin.get(PHOTOS).json()
    assert listed["storageReady"] is True
    assert [item["targetId"] for item in listed["items"]] == ["wings"]
    assert events(d1) == [("photo.added", "product", "wings")]


def test_category_photo(admin, d1) -> None:  # noqa: F811
    photo = upload(admin, f"{PHOTOS}/category/wings")
    categories = {item["id"]: item["mediaRefs"] for item in menu(admin)["categories"]}
    assert categories["wings"][0]["photoId"] == photo["photoId"]
    assert categories["drinks"] == []
    assert product_refs(admin)["wings"] == []
    assert events(d1) == [("photo.added", "category", "wings")]


def test_replace_and_remove_clean_up(admin, d1) -> None:  # noqa: F811
    first = upload(admin)
    # Someone who did not see the first photo must not overwrite it.
    assert error(admin.put(WINGS, json=body())) == (409, "edit_conflict")
    replacement = body(jpeg(500, 500), replaces=first["photoId"])
    second = admin.put(WINGS, json=replacement).json()
    assert second["photoId"] != first["photoId"]
    assert stored(d1) == ["500.jpg"]
    assert admin.get(first["files"][0]["url"]).status_code == 404

    assert admin.delete(WINGS, params={"photoId": first["photoId"]}).status_code == 409
    assert admin.delete(WINGS, params={"photoId": second["photoId"]}).status_code == 204
    assert admin.delete(WINGS, params={"photoId": second["photoId"]}).status_code == 404
    assert stored(d1) == []
    assert product_refs(admin)["wings"] == []
    assert [event[0] for event in events(d1)] == ["photo.added", "photo.replaced", "photo.removed"]


def test_change_the_description(admin, d1) -> None:  # noqa: F811
    photo = upload(admin)
    change = {"photoId": photo["photoId"], "altText": "  Hot wings  "}
    assert admin.patch(WINGS, json=change).json()["alt"] == "Hot wings"
    assert product_refs(admin)["wings"][0]["alt"] == "Hot wings"
    assert admin.patch(WINGS, json={**change, "altText": "  "}).status_code == 422
    assert admin.patch(WINGS, json={**change, "photoId": "other"}).status_code == 409
    assert [event[0] for event in events(d1)] == ["photo.added", "photo.described"]


@pytest.mark.parametrize(
    ("files", "expected"),
    [
        ([b"<svg xmlns='http://www.w3.org/2000/svg'/>"], (422, "invalid_photo")),
        ([b"GIF89a" + b"\0" * 40], (422, "invalid_photo")),
        ([b"<script>alert(1)</script>"], (422, "invalid_photo")),
        ([jpeg(800, 600)[:-2]], (422, "invalid_photo")),
        ([png(400, 400)[:-20]], (422, "invalid_photo")),
        ([webp(800, 600) + b"tail"], (422, "invalid_photo")),
        ([webp(800, 600, animated=True)], (422, "invalid_photo")),
        ([webp(5000, 600)], (422, "invalid_photo")),
        ([webp(200, 200)], (422, "invalid_photo")),
        ([webp(400, 300), webp(800, 800)], (422, "invalid_photo")),
        ([webp(800, 600), webp(800, 600)], (422, "invalid_photo")),
        ([webp(800, 600)] * 5, (422, "validation_error")),
        ([webp(800, 600), b"\0" * (4 * 1024 * 1024)], (413, "photo_too_large")),
    ],
)
def test_bad_files_are_refused(admin, d1, files, expected) -> None:  # noqa: F811
    assert error(admin.put(WINGS, json=body(*files))) == expected
    assert stored(d1) == []


def test_broken_text_and_unknown_items_are_refused(admin, d1) -> None:  # noqa: F811
    broken = {**body(), "files": ["not base64!"]}
    assert error(admin.put(WINGS, json=broken)) == (422, "invalid_photo")
    for path in ("product/nope", "category/nope"):
        missing = admin.put(f"{PHOTOS}/{path}", json=body())
        assert error(missing) == (404, "photo_target_not_found")
    assert admin.put(f"{PHOTOS}/ingredient/bun", json=body()).status_code == 422
    assert stored(d1) == []


def test_photos_survive_a_new_menu(admin) -> None:  # noqa: F811
    photo = upload(admin)
    import_csv(admin, restaurantsCsv=RESTAURANTS, menuCsv=MENU)
    assert product_refs(admin)["wings"][0]["photoId"] == photo["photoId"]


def test_only_known_file_names_are_read(admin, d1) -> None:  # noqa: F811
    photo_id = upload(admin)["photoId"]
    for path in (
        f"{photo_id}/999.webp",
        f"{photo_id}/400.svg",
        f"{photo_id}/..%2F..%2Fd1.sqlite",
        "..%2F../d1.sqlite",
        f"{photo_id.upper()}/400.webp",
    ):
        assert admin.get(f"/api/v1/media/{path}").status_code == 404, path


def test_without_storage_the_rest_still_works(admin) -> None:  # noqa: F811
    admin.app.state.media_storage = None
    assert admin.get(PHOTOS).json() == {"storageReady": False, "items": []}
    assert error(admin.put(WINGS, json=body())) == (503, "media_storage_unavailable")
    assert menu(admin)["sections"]


def test_a_failed_save_leaves_no_files(admin, d1) -> None:  # noqa: F811
    storage = admin.app.state.media_storage
    real_put = storage.put

    async def fail_on_second(key, data, content_type):
        if key.endswith("800.webp"):
            raise OSError("disk full")
        await real_put(key, data, content_type)

    storage.put = fail_on_second
    assert admin.put(WINGS, json=body()).status_code == 500
    assert stored(d1) == []
    assert product_refs(admin)["wings"] == []


def test_sizes_are_read_from_the_file() -> None:
    for data, expected in (
        (jpeg(640, 480), ("jpg", 640, 480)),
        (png(320, 200), ("png", 320, 200)),
        (webp(1600, 1067), ("webp", 1600, 1067)),
        (b"RIFF", None),
        (b"", None),
    ):
        info = inspect_image(data)
        assert (info and (info.extension, info.width, info.height)) == expected


def test_a_picture_made_with_ai_says_so(admin) -> None:  # noqa: F811
    first = admin.put(WINGS, json={**body(), "aiMade": True}).json()
    assert first["aiMade"] is True
    assert product_refs(admin)["wings"][0]["aiMade"] is True
    # A real photo in its place takes the label away.
    admin.put(WINGS, json=body(replaces=first["photoId"]))
    assert product_refs(admin)["wings"][0]["aiMade"] is False
