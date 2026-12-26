"""Food Studio: ingredients, their photos, recipes, and linked choices."""

import pytest

from app.db.d1 import Statement
from tests.images import encoded, jpeg, webp
from tests.test_catalog_admin_api import (  # noqa: F401  (admin is a fixture)
    MENU,
    OPTIONS,
    RESTAURANTS,
    _signed_in,
    admin,
    error,
    import_csv,
)

STUDIO = "/api/v1/cms/food-studio"
INGREDIENTS = f"{STUDIO}/ingredients"


def add(client, name="Ranch", kind="sauce", drawing="sauce-ranch"):
    response = client.post(INGREDIENTS, json={"name": name, "kind": kind, "drawing": drawing})
    assert response.status_code == 201, response.text
    return response.json()


def upload(client, ingredient, *files, replaces=None):
    files = files or (webp(400, 300), webp(800, 600))
    return client.put(
        f"{INGREDIENTS}/{ingredient['id']}/photo",
        json={"files": [encoded(file) for file in files], "replaces": replaces},
    )


def approve(client, ingredient, photo_id):
    return client.post(
        f"{INGREDIENTS}/{ingredient['id']}/photo/approve", json={"photoId": photo_id}
    )


def add_photo(client, ingredient, *files):
    draft = photo_of(upload(client, ingredient, *files).json(), "draft")
    assert approve(client, ingredient, draft["photoId"]).status_code == 200
    return draft["photoId"]


def photo_of(ingredient, state):
    return next((photo for photo in ingredient["photos"] if photo["state"] == state), None)


def link(client, option_name, ingredient_id):
    body = {"links": [{"optionName": option_name, "ingredientId": ingredient_id}]}
    return client.put(f"{STUDIO}/option-links", json=body)


def save_recipe(client, product_id, *ingredients, replaces=None):
    parts = [{"ingredientId": item["id"], "label": "", "place": "stack"} for item in ingredients]
    return client.put(
        f"{STUDIO}/recipes/{product_id}", json={"parts": parts, "replaces": replaces}
    )


def detail(client, product_id="wings", restaurant_id="a"):
    response = client.get(f"/api/v1/restaurants/{restaurant_id}/menu/products/{product_id}")
    assert response.status_code == 200, response.text
    return response.json()


def option(client, product_id="wings"):
    return detail(client, product_id)["variants"][0]["modifierGroups"][0]["options"][0]


def stored(d1):
    return sorted(p.name for p in (d1.path.parent / "media").rglob("*") if p.is_file())


def actions(d1):
    return [
        row["action"]
        for row in d1.rows(
            "SELECT action FROM audit_events WHERE action LIKE 'ingredient%' "
            "OR action LIKE 'recipe.%' OR action LIKE 'choices.%' ORDER BY rowid"
        )
    ]


def test_only_admins_use_the_studio(admin, d1, make_client) -> None:  # noqa: F811
    editor = _signed_in(d1, make_client, "editor")
    anonymous = make_client()
    for method, path in [
        ("get", STUDIO),
        ("post", f"{STUDIO}/setup"),
        ("post", INGREDIENTS),
        ("patch", f"{INGREDIENTS}/x"),
        ("delete", f"{INGREDIENTS}/x?updatedAt=x"),
        ("put", f"{INGREDIENTS}/x/photo"),
        ("post", f"{INGREDIENTS}/x/photo/approve"),
        ("delete", f"{INGREDIENTS}/x/photo?photoId=x"),
        ("put", f"{STUDIO}/recipes/wings"),
        ("put", f"{STUDIO}/option-links"),
    ]:
        kwargs = {} if method in ("get", "delete") else {"json": {}}
        assert getattr(anonymous, method)(path, **kwargs).status_code == 401, path
        assert getattr(editor, method)(path, **kwargs).status_code == 403, path
    assert admin.get(STUDIO).headers["cache-control"] == "no-store"
    assert actions(d1) == []


def test_add_edit_and_remove(admin, d1) -> None:  # noqa: F811
    ranch = add(admin)
    assert ranch["id"] == "ranch" and ranch["photos"] == []
    same_name = {"name": " RANCH ", "kind": "sauce", "drawing": None}
    assert error(admin.post(INGREDIENTS, json=same_name)) == (409, "ingredient_exists")
    # The same ID from another name, and a name without Latin letters.
    assert add(admin, "Ranch!")["id"].startswith("ranch-")
    assert add(admin, "زعتر")["id"].startswith("ingredient")

    url = f"{INGREDIENTS}/{ranch['id']}"
    edit = {"name": "House ranch", "kind": "sauce", "drawing": None}
    edited = admin.patch(url, json={**edit, "updatedAt": ranch["updatedAt"]}).json()
    assert (edited["name"], edited["drawing"]) == ("House ranch", None)
    stale = admin.patch(url, json={**edit, "name": "X", "updatedAt": ranch["updatedAt"]})
    assert error(stale) == (409, "edit_conflict")
    taken = admin.patch(url, json={**edit, "name": "ranch!", "updatedAt": edited["updatedAt"]})
    assert error(taken) == (409, "ingredient_exists")

    assert admin.delete(url, params={"updatedAt": ranch["updatedAt"]}).status_code == 409
    assert admin.delete(url, params={"updatedAt": edited["updatedAt"]}).status_code == 204
    assert admin.delete(url, params={"updatedAt": edited["updatedAt"]}).status_code == 404
    assert actions(d1) == ["ingredient.added"] * 3 + ["ingredient.updated", "ingredient.removed"]


@pytest.mark.parametrize(
    "change",
    [{"name": "  "}, {"kind": "metal"}, {"drawing": "../secret"}, {"name": "x" * 81}],
)
def test_invalid_ingredients_are_rejected(admin, change) -> None:  # noqa: F811
    body = {"name": "Ranch", "kind": "sauce", "drawing": None, **change}
    assert admin.post(INGREDIENTS, json=body).status_code == 422


def test_a_draft_photo_is_shown_only_after_approval(admin, d1, make_client) -> None:  # noqa: F811
    ranch = add(admin)
    assert link(admin, "Ranch", "ranch").status_code == 200
    visitor = make_client()
    assert option(visitor)["ingredient"]["files"] == []

    first = photo_of(upload(admin, ranch).json(), "draft")
    assert option(visitor)["ingredient"]["files"] == []
    assert error(upload(admin, ranch)) == (409, "edit_conflict")
    approved = approve(admin, ranch, first["photoId"]).json()
    assert [photo["state"] for photo in approved["photos"]] == ["approved"]
    shown = option(visitor)["ingredient"]
    assert (shown["id"], shown["kind"], shown["drawing"]) == ("ranch", "sauce", "sauce-ranch")
    assert shown["files"] == first["files"]
    assert visitor.get(shown["files"][0]["url"]).content == webp(400, 300)

    # A new draft leaves the approved photo in place until it is approved too.
    second = photo_of(upload(admin, ranch, jpeg(500, 500)).json(), "draft")
    assert option(visitor)["ingredient"]["files"] == first["files"]
    assert stored(d1) == ["400.webp", "500.jpg", "800.webp"]
    assert error(approve(admin, ranch, first["photoId"])) == (409, "edit_conflict")
    assert approve(admin, ranch, second["photoId"]).status_code == 200
    assert option(visitor)["ingredient"]["files"] == second["files"]
    assert stored(d1) == ["500.jpg"]

    url = f"{INGREDIENTS}/ranch/photo"
    assert admin.delete(url, params={"photoId": first["photoId"]}).status_code == 404
    assert admin.delete(url, params={"photoId": second["photoId"]}).json()["photos"] == []
    assert option(visitor)["ingredient"]["files"] == []
    assert stored(d1) == []
    assert actions(d1)[2:] == [
        "ingredient.photo_uploaded",
        "ingredient.photo_approved",
        "ingredient.photo_uploaded",
        "ingredient.photo_approved",
        "ingredient.photo_removed",
    ]


def test_bad_photos_store_nothing(admin, d1) -> None:  # noqa: F811
    ranch = add(admin)
    assert error(upload(admin, ranch, b"not a photo")) == (422, "invalid_photo")
    assert error(upload(admin, {"id": "nope"})) == (404, "ingredient_not_found")
    assert stored(d1) == []


def test_one_photo_changes_every_product_that_uses_it(admin) -> None:  # noqa: F811
    lettuce = add(admin, "Lettuce", "topping", "lettuce")
    bun = add(admin, "Bun", "bread", "bun-bottom")
    assert save_recipe(admin, "wings", bun, lettuce).status_code == 200
    assert save_recipe(admin, "soda", lettuce).status_code == 200
    photo_id = add_photo(admin, lettuce)

    wings = detail(admin)["recipe"]
    assert [part["ingredient"]["name"] for part in wings] == ["Bun", "Lettuce"]
    soda = detail(admin, "soda")["recipe"]
    assert photo_id in wings[1]["ingredient"]["files"][0]["url"]
    assert soda[0]["ingredient"] == wings[1]["ingredient"]


def test_recipe_order_labels_and_conflicts(admin, d1) -> None:  # noqa: F811
    bun, lettuce = add(admin, "Bun", "bread", None), add(admin, "Lettuce", "topping", None)
    url = f"{STUDIO}/recipes/wings"
    parts = [
        {"ingredientId": "lettuce", "label": " Crisp lettuce ", "place": "side"},
        {"ingredientId": "bun"},
        {"ingredientId": "lettuce"},
    ]
    saved = admin.put(url, json={"parts": parts, "replaces": None}).json()
    assert [part["ingredientId"] for part in saved["parts"]] == ["lettuce", "bun", "lettuce"]
    assert (saved["parts"][0]["label"], saved["parts"][0]["place"]) == ("Crisp lettuce", "side")
    assert saved["parts"][1]["place"] == "stack"

    assert error(save_recipe(admin, "wings", bun)) == (409, "edit_conflict")
    replaced = save_recipe(admin, "wings", bun, replaces=saved["updatedAt"])
    assert replaced.status_code == 200
    assert [part["ingredient"]["id"] for part in detail(admin)["recipe"]] == ["bun"]
    assert error(save_recipe(admin, "nope", bun)) == (404, "recipe_product_not_found")
    unknown = save_recipe(admin, "soda", {"id": "nope"})
    assert error(unknown) == (422, "unknown_ingredient")
    wrong_place = [{"ingredientId": "bun", "place": "roof"}]
    assert admin.put(url, json={"parts": wrong_place, "replaces": None}).status_code == 422

    # Still in a recipe, so it cannot be removed; lettuce no longer is.
    def remove(item):
        path = f"{INGREDIENTS}/{item['id']}"
        return admin.delete(path, params={"updatedAt": item["updatedAt"]})

    assert error(remove(bun)) == (409, "ingredient_in_use")
    assert remove(lettuce).status_code == 204
    assert actions(d1).count("recipe.updated") == 2


def test_any_choice_can_have_a_picture(admin) -> None:  # noqa: F811
    odd = OPTIONS.replace("Ranch", "Grandma's No. 7")
    import_csv(admin, restaurantsCsv=RESTAURANTS, menuCsv=MENU, modifiersCsv=odd)
    assert option(admin)["ingredient"] is None
    seven = add(admin, "Number seven", "sauce", None)
    # Capital letters and extra spaces make no difference.
    assert link(admin, " grandma's  NO. 7", seven["id"]).status_code == 200
    photo_id = add_photo(admin, seven)
    assert photo_id in option(admin)["ingredient"]["files"][0]["url"]

    path = f"{INGREDIENTS}/{seven['id']}"
    in_use = admin.delete(path, params={"updatedAt": seven["updatedAt"]})
    assert error(in_use) == (409, "ingredient_in_use")
    assert error(link(admin, "Ranch", "nope")) == (422, "unknown_ingredient")
    assert link(admin, "Grandma's No. 7", None).json() == {"links": []}
    assert option(admin)["ingredient"] is None


def test_import_and_restore_keep_everything(admin) -> None:  # noqa: F811
    ranch = add(admin)
    save_recipe(admin, "wings", ranch)
    link(admin, "Ranch", "ranch")
    photo_id = add_photo(admin, ranch)
    before = admin.get(STUDIO).json()

    # An import without the product, then one that brings it back.
    only_soda = "\n".join(line for line in MENU.splitlines() if "wings" not in line)
    import_csv(admin, restaurantsCsv=RESTAURANTS, menuCsv=only_soda)
    assert admin.get(STUDIO).json() == before
    import_csv(admin, restaurantsCsv=RESTAURANTS, menuCsv=MENU, modifiersCsv=OPTIONS)
    assert admin.get(STUDIO).json() == before
    assert photo_id in option(admin)["ingredient"]["files"][0]["url"]
    assert photo_id in detail(admin)["recipe"][0]["ingredient"]["files"][0]["url"]

    versions = admin.get("/api/v1/cms/menu-versions").json()["items"]
    current = next(item for item in versions if item["current"])
    restored = admin.post(
        f"/api/v1/cms/menu-versions/{versions[-1]['id']}/restore",
        json={"currentReleaseId": current["id"]},
    )
    assert restored.status_code == 200, restored.text
    assert photo_id in option(admin)["ingredient"]["files"][0]["url"]


def test_setup_adds_only_what_is_missing(admin, d1) -> None:  # noqa: F811
    mine = add(admin, "Lettuce", "other", None)
    save_recipe(admin, "wings", mine)
    link(admin, "Ranch", mine["id"])
    part = {"ingredientId": "bun", "label": "Toasted bun", "place": "stack"}
    body = {
        "ingredients": [
            {"id": "bun", "name": "Bun", "kind": "bread", "drawing": "bun-bottom"},
            {"id": "lettuce", "name": "Lettuce", "kind": "topping", "drawing": "lettuce"},
        ],
        "recipes": [
            {"productId": "wings", "parts": [part]},
            {"productId": "soda", "parts": [part]},
            {"productId": "not-on-the-menu", "parts": [part]},
        ],
        "links": [
            {"optionName": "ranch", "ingredientId": "bun"},
            {"optionName": "Hot", "ingredientId": "bun"},
        ],
    }
    library = admin.post(f"{STUDIO}/setup", json=body).json()
    kinds = {item["id"]: item["kind"] for item in library["ingredients"]}
    assert kinds == {"bun": "bread", "lettuce": "other"}
    recipes = {item["productId"]: item["parts"][0]["ingredientId"] for item in library["recipes"]}
    assert recipes == {"soda": "bun", "wings": "lettuce"}
    links = {item["optionName"]: item["ingredientId"] for item in library["links"]}
    assert links == {"Hot": "bun", "Ranch": "lettuce"}

    assert admin.post(f"{STUDIO}/setup", json=body).json() == library
    assert actions(d1).count("ingredients.set_up") == 1
    body["links"] = [{"optionName": "New", "ingredientId": "nope"}]
    assert error(admin.post(f"{STUDIO}/setup", json=body)) == (422, "unknown_ingredient")


def test_without_storage_everything_but_photos_works(d1, make_client, admin) -> None:  # noqa: F811
    from app.features.ingredients.router import get_ingredient_service
    from app.features.ingredients.repository import D1IngredientRepository
    from app.features.ingredients.service import IngredientService
    from fastapi import Request

    from app.db.dependencies import get_d1_database

    def no_storage(request: Request) -> IngredientService:
        return IngredientService(D1IngredientRepository(get_d1_database(request)), None)

    admin.app.dependency_overrides[get_ingredient_service] = no_storage
    ranch = add(admin)
    assert admin.get(STUDIO).json()["storageReady"] is False
    assert error(upload(admin, ranch)) == (503, "media_storage_unavailable")
    assert save_recipe(admin, "wings", ranch).status_code == 200


def part(ingredient=None, *, group=None, size="normal", place="stack"):
    return {
        "ingredientId": ingredient["id"] if ingredient else None,
        "optionGroup": group,
        "label": "",
        "place": place,
        "size": size,
    }


def save_dish(client, style, *parts, replaces=None):
    body = {"style": style, "parts": list(parts), "replaces": replaces}
    return client.put(f"{STUDIO}/recipes/wings", json=body)


def test_a_recipe_keeps_its_style_sizes_and_choice(admin) -> None:  # noqa: F811
    bun, lettuce = add(admin, "Bun", "bread", "bun-bottom"), add(admin, "Lettuce", "topping", None)
    parts = [part(bun, size="large"), part(group="Choose a Sauce"), part(lettuce)]
    saved = save_dish(admin, "stack", *parts)
    assert saved.status_code == 200, saved.text
    assert (saved.json()["style"], saved.json()["parts"]) == ("stack", parts)
    assert admin.get(STUDIO).json()["recipes"][0]["parts"] == parts

    seen = detail(admin)
    assert seen["recipeStyle"] == "stack"
    assert [(item["ingredient"] or {}).get("name") for item in seen["recipe"]] == ["Bun", None, "Lettuce"]
    assert [item["optionGroup"] for item in seen["recipe"]] == [None, "Choose a Sauce", None]
    assert [item["size"] for item in seen["recipe"]] == ["large", "normal", "normal"]
    # A choice is not an ingredient, so it does not keep one from being removed.
    unused = add(admin, "Unused", "topping", None)
    url = f"{INGREDIENTS}/{unused['id']}"
    assert admin.delete(url, params={"updatedAt": unused["updatedAt"]}).status_code == 204


def test_changing_only_the_style_is_saved(admin) -> None:  # noqa: F811
    bun, rice = add(admin, "Bun", "bread", None), add(admin, "Rice", "side", None)
    first = save_dish(admin, "stack", part(bun), part(rice)).json()
    second = save_dish(admin, "bowl", part(bun), part(rice), replaces=first["updatedAt"]).json()
    assert second["style"] == "bowl"
    assert detail(admin)["recipeStyle"] == "bowl"


def test_recipes_from_before_have_no_style(admin, d1) -> None:  # noqa: F811
    assert detail(admin)["recipeStyle"] is None
    add(admin, "Bun", "bread", None)
    old = Statement(
        "INSERT INTO product_recipes (product_id, parts_json, updated_at) VALUES ('wings', ?, 'x')",
        ('[{"ingredientId":"bun","label":"","place":"stack"}]',),
    )
    d1.run(lambda database: database.run_batch([old]))
    assert admin.get(STUDIO).json()["recipes"][0]["style"] is None
    seen = detail(admin)
    assert (seen["recipeStyle"], seen["recipe"][0]["size"]) == (None, "normal")
    assert seen["recipe"][0]["optionGroup"] is None


@pytest.mark.parametrize(
    "change",
    [
        {"ingredientId": "bun", "optionGroup": "Choose a Sauce"},
        {"ingredientId": None, "optionGroup": None},
        {"optionGroup": " ", "ingredientId": None},
        {"size": "huge"},
    ],
)
def test_bad_recipe_parts_are_refused(admin, change) -> None:  # noqa: F811
    bun = add(admin, "Bun", "bread", None)
    assert save_dish(admin, None, {**part(bun), **change}).status_code == 422


def test_a_dish_that_opens_needs_two_layers(admin) -> None:  # noqa: F811
    bun = add(admin, "Bun", "bread", None)
    assert save_dish(admin, "stack", part(bun), part(bun, place="side")).status_code == 422
    assert save_dish(admin, "none", part(bun)).status_code == 200


def test_a_style_counts_without_any_parts(admin) -> None:  # noqa: F811
    assert save_dish(admin, "none").status_code == 200
    seen = detail(admin)
    assert (seen["recipeStyle"], seen["recipe"]) == ("none", [])


def test_a_picture_made_with_ai_says_so(admin) -> None:  # noqa: F811
    ranch = add(admin)
    link(admin, "Ranch", "ranch")
    files = [encoded(webp(400, 300))]
    url = f"{INGREDIENTS}/ranch/photo"
    draft = photo_of(admin.put(url, json={"files": files, "replaces": None, "aiMade": True}).json(), "draft")
    assert draft["aiMade"] is True
    approve(admin, ranch, draft["photoId"])
    assert option(admin)["ingredient"]["aiMade"] is True
    add_photo(admin, ranch)
    assert option(admin)["ingredient"]["aiMade"] is False
