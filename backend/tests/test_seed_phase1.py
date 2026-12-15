import asyncio
from collections import Counter
from decimal import Decimal
import sqlite3
import sys

import pytest

from app.db.d1 import D1Database
from app.db.errors import DatabaseUnavailableError
from app.db.migrations import load_migrations
from scripts.d1 import seed_phase1
from scripts.d1.seed_phase1 import (
    DEFAULT_DRAFT,
    DEMO_RELEASE_ID,
    build_seed,
    build_statements,
    load_draft,
    render_sql,
    seed_database,
    select_observation,
)


def _seed():
    return build_seed(load_draft(DEFAULT_DRAFT))


def _entry(seed, restaurant_id: str, product_id: str, variant_id: str):
    return next(
        entry
        for entry in seed.entries
        if entry["restaurantId"] == restaurant_id
        and entry["productId"] == product_id
        and entry["variantId"] == variant_id
    )


# --- Draft -> seed records -------------------------------------------------


def test_seed_builds_demo_stores_products_and_entries() -> None:
    seed = _seed()

    assert len(seed.restaurants) == 3
    assert len(seed.products) == 40
    assert len(seed.entries) == 225
    assert seed.skipped == ["fountain-drink: no priced variant"]
    assert seed.release["id"] == DEMO_RELEASE_ID
    assert seed.release["status"] == "published"
    assert len(seed.catalogs) == 3
    assert all(c["activeReleaseId"] == DEMO_RELEASE_ID for c in seed.catalogs)


def test_seed_prefers_designed_board_prices_without_production_claim() -> None:
    seed = _seed()

    loaded_fries = _entry(seed, "7th-ave", "loaded-fries", "loaded-fries-combo")
    fish_sandwich = _entry(
        seed, "7th-ave", "fish-sandwich", "fish-sandwich-sandwich-only"
    )

    assert loaded_fries["price"]["amount"] == Decimal("10.89")
    assert fish_sandwich["price"]["amount"] == Decimal("8.89")
    assert "production" not in seed.release


def test_seed_uses_release_category_identifier_field() -> None:
    categories = _seed().release["categories"]
    assert categories
    assert all("id" in c and "categoryId" not in c for c in categories)


def test_seed_products_and_entries_have_unique_keys() -> None:
    seed = _seed()

    product_keys = [(p["releaseId"], p["productId"]) for p in seed.products]
    assert len(product_keys) == len(set(product_keys))

    counts = Counter(
        (e["restaurantId"], e["releaseId"], e["variantId"]) for e in seed.entries
    )
    assert max(counts.values()) == 1

    for product in seed.products:
        variant_ids = [v["variantId"] for v in product["variants"]]
        assert variant_ids and len(variant_ids) == len(set(variant_ids))
        for variant in product["variants"]:
            group_ids = [g["groupId"] for g in variant["modifierGroups"]]
            assert len(group_ids) == len(set(group_ids))
            option_ids = [
                o["optionId"] for g in variant["modifierGroups"] for o in g["options"]
            ]
            assert len(option_ids) == len(set(option_ids))


def test_seed_fills_documented_sauce_groups_from_signature_sauces() -> None:
    seed = _seed()

    def group(product_id: str, title: str):
        product = next(p for p in seed.products if p["productId"] == product_id)
        return next(
            g for g in product["variants"][0]["modifierGroups"] if g["title"] == title
        )

    fries_sauce = group("loaded-fries", "Dipping Sauce")
    assert (fries_sauce["minSelect"], fries_sauce["maxSelect"]) == (2, 2)
    assert len(fries_sauce["options"]) == 14

    nuggets_sauce = group("classic-nuggets", "Sauce")
    assert (nuggets_sauce["minSelect"], nuggets_sauce["maxSelect"]) == (1, 1)
    assert len(nuggets_sauce["options"]) == 14


def test_seed_preserves_unresolved_items_and_omits_unpriced_product() -> None:
    seed = _seed()
    product_ids = {p["productId"] for p in seed.products}
    assert "fountain-drink" not in product_ids
    assert "classic-whole-wing" in product_ids


def test_seed_entries_use_exact_decimal_money() -> None:
    for entry in _seed().entries:
        assert isinstance(entry["price"]["amount"], Decimal)
        assert entry["price"]["amount"] == entry["price"]["amount"].quantize(
            Decimal("0.01")
        )
        assert entry["price"]["currency"] == "USD"
        assert entry["availability"] == {"available": True}
        assert entry["fulfillmentModes"] == ["pickup", "delivery"]


def test_select_observation_prefers_designed_evidence() -> None:
    selected = select_observation(
        [
            {"amount": "16.89", "evidenceId": "client-image-2"},
            {"amount": "10.89", "evidenceId": "client-image-5"},
        ]
    )
    assert selected is not None and selected["amount"] == "10.89"


def test_build_seed_rejects_drafts_without_categories_or_products() -> None:
    with pytest.raises(ValueError):
        build_seed({"categories": [], "products": []})


# --- Seed -> D1 ------------------------------------------------------------


def _counts(path) -> dict[str, int]:
    connection = sqlite3.connect(path)
    try:
        return {
            table: connection.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0]
            for table in (
                "restaurants",
                "catalog_releases",
                "catalog_products",
                "restaurant_catalogs",
                "restaurant_menu_entries",
            )
        }
    finally:
        connection.close()


def _write(path, payload) -> list[str]:
    async def run() -> list[str]:
        database = D1Database.local(path)
        await database.connect()
        try:
            return await seed_database(database, payload)
        finally:
            await database.close()

    return asyncio.run(run())


def test_seed_writes_d1_and_is_idempotent(tmp_path) -> None:
    path = tmp_path / "d1.sqlite"
    payload = _seed()

    assert _write(path, payload) == [m.name for m in load_migrations()]
    expected = {
        "restaurants": 3,
        "catalog_releases": 1,
        "catalog_products": 40,
        "restaurant_catalogs": 3,
        "restaurant_menu_entries": 225,
    }
    assert _counts(path) == expected

    # Rerun: no migrations pending and no accumulated rows.
    assert _write(path, payload) == []
    assert _counts(path) == expected


def test_seed_preserves_restaurant_created_at_on_rerun(tmp_path) -> None:
    path = tmp_path / "d1.sqlite"
    _write(path, _seed())
    connection = sqlite3.connect(path)
    connection.execute("UPDATE restaurants SET created_at = 'original' WHERE id = 'astoria'")
    connection.commit()
    connection.close()

    _write(path, _seed())

    connection = sqlite3.connect(path)
    created = connection.execute(
        "SELECT created_at FROM restaurants WHERE id = 'astoria'"
    ).fetchone()[0]
    connection.close()
    assert created == "original"


def test_seed_batch_is_atomic_on_constraint_failure(tmp_path) -> None:
    path = tmp_path / "d1.sqlite"
    _write(path, _seed())

    broken = _seed()
    broken.entries.append(dict(broken.entries[0]))  # duplicate primary key

    with pytest.raises(DatabaseUnavailableError):
        _write(path, broken)

    # The failed rerun rolled back, including its delete statements.
    assert _counts(path)["restaurant_menu_entries"] == 225
    assert _counts(path)["catalog_products"] == 40


def test_rendered_sql_matches_parameterized_seed(tmp_path) -> None:
    payload = _seed()
    script = render_sql(build_statements(payload))
    assert "BEGIN" not in script and "COMMIT" not in script

    path = tmp_path / "rendered.sqlite"
    asyncio.run(_migrate_only(path))
    connection = sqlite3.connect(path)
    connection.execute("PRAGMA foreign_keys = ON")
    connection.executescript(script)
    connection.close()

    assert _counts(path)["restaurant_menu_entries"] == 225
    connection = sqlite3.connect(path)
    price = connection.execute(
        "SELECT price_amount FROM restaurant_menu_entries "
        "WHERE restaurant_id = '7th-ave' AND variant_id = 'loaded-fries-combo'"
    ).fetchone()[0]
    connection.close()
    assert price == "10.89"


async def _migrate_only(path) -> None:
    from app.db.migrations import apply_migrations

    database = D1Database.local(path)
    await database.connect()
    try:
        await apply_migrations(database)
    finally:
        await database.close()


def test_dry_run_does_not_connect(monkeypatch: pytest.MonkeyPatch) -> None:
    def fail(*args, **kwargs):
        raise AssertionError("dry-run must not construct a database")

    monkeypatch.setattr(seed_phase1.D1Database, "from_settings", fail)
    monkeypatch.setattr(sys, "argv", ["seed_phase1", "--dry-run"])

    seed_phase1.main()


def test_emit_sql_writes_file_without_connecting(
    tmp_path, monkeypatch: pytest.MonkeyPatch
) -> None:
    def fail(*args, **kwargs):
        raise AssertionError("--emit-sql must not construct a database")

    target = tmp_path / "out" / "seed.sql"
    monkeypatch.setattr(seed_phase1.D1Database, "from_settings", fail)
    monkeypatch.setattr(sys, "argv", ["seed_phase1", "--emit-sql", str(target)])

    seed_phase1.main()

    assert "INSERT INTO restaurant_menu_entries" in target.read_text(encoding="utf-8")


def test_default_draft_falls_back_to_compose_mount(
    tmp_path, monkeypatch: pytest.MonkeyPatch
) -> None:
    mounted = tmp_path / "seed" / "client-menu-seed-draft.json"
    mounted.parent.mkdir()
    mounted.write_text("{}", encoding="utf-8")
    monkeypatch.setattr(seed_phase1, "DEFAULT_DRAFT", tmp_path / "missing.json")
    monkeypatch.setattr(seed_phase1, "CONTAINER_DRAFT", mounted)

    assert seed_phase1.default_draft_path() == mounted


def test_missing_draft_exits_with_clear_message(
    tmp_path, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    monkeypatch.setattr(
        sys, "argv", ["seed_phase1", "--dry-run", "--file", str(tmp_path / "nope.json")]
    )
    with pytest.raises(SystemExit) as exit_info:
        seed_phase1.main()
    assert exit_info.value.code == 2
    assert "seed draft not found" in capsys.readouterr().err
