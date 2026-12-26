"""Making food pictures in the CMS, with a stand-in for the picture service."""

import asyncio
import base64

import pytest

from app.db.d1 import D1Database
from app.features.picture_maker.prompts import build_prompt
from app.pictures.ports import PictureAllowanceError, PictureMakerError, PictureRefusedError
from app.pictures import workers_ai
from app.pictures.workers_ai import BEST_MODEL, FAST_MODEL, WorkersAiPictureMaker
from app.storage.media import D1MediaStorage, LocalMediaStorage, MovedMediaStorage
from tests.images import jpeg, png
from tests.test_catalog_admin_api import _signed_in, audit_actions, error

URL = "/api/v1/cms/pictures"
DISH = {"subject": "dish", "name": "Fish Sandwich", "description": "Crispy fish, lettuce."}


class FakeMaker:
    def __init__(self, result=None) -> None:
        self.result = jpeg(1024, 1024) if result is None else result
        self.calls = []

    async def make(self, prompt, **options):
        self.calls.append((prompt, options))
        if isinstance(self.result, Exception):
            raise self.result
        return self.result


@pytest.fixture()
def studio(d1, make_client):
    client = _signed_in(d1, make_client, "admin")
    client.app.state.picture_maker = FakeMaker()
    return client


def test_only_admins_can_make_pictures(studio, d1, make_client) -> None:
    for client, status in ((_signed_in(d1, make_client, "editor"), 403), (make_client(), 401)):
        assert client.get(URL).status_code == status
        assert client.post(URL, json=DISH).status_code == status


def test_a_picture_is_made_from_the_name_and_description(studio, d1) -> None:
    response = studio.post(URL, json={**DISH, "details": "On a sesame bun"})
    assert response.status_code == 200, response.text
    body = response.json()
    assert base64.b64decode(body["image"]) == jpeg(1024, 1024)
    assert (body["contentType"], body["leftToday"]) == ("image/jpeg", 59)
    ((prompt, options),) = studio.app.state.picture_maker.calls
    for text in ("Fish Sandwich", "Crispy fish, lettuce", "On a sesame bun", "Photorealistic"):
        assert text in prompt
    assert options == {"width": 1024, "height": 1024, "guides": [], "best": False}
    assert "picture.requested" in audit_actions(d1)


def test_a_guide_picture_is_passed_on(studio) -> None:
    guide = base64.b64encode(png(500, 400)).decode()
    assert studio.post(URL, json={**DISH, "guide": guide, "best": True}).status_code == 200
    ((prompt, options),) = studio.app.state.picture_maker.calls
    assert options["guides"] == [png(500, 400)] and options["best"]
    assert "Image 1 shows the real Fish Sandwich" in prompt


@pytest.mark.parametrize("guide", ["%%%", base64.b64encode(b"text").decode(), base64.b64encode(png(512, 10)).decode()])
def test_a_bad_guide_costs_nothing(studio, guide) -> None:
    assert error(studio.post(URL, json={**DISH, "guide": guide})) == (422, "invalid_photo")
    assert studio.get(URL).json() == {"ready": True, "leftToday": 60}


def test_the_daily_limit_is_enforced_and_failures_count(d1, make_client) -> None:
    client = _signed_in(d1, make_client, "admin")
    client.app.state.settings.pictures_per_day = 2
    client.app.state.picture_maker = FakeMaker(PictureMakerError())
    assert error(client.post(URL, json=DISH)) == (502, "picture_maker_error")
    client.app.state.picture_maker = FakeMaker()
    assert client.post(URL, json=DISH).json()["leftToday"] == 0
    assert error(client.post(URL, json=DISH)) == (429, "picture_limit_reached")
    assert len(client.app.state.picture_maker.calls) == 1


def test_an_answer_that_is_no_picture_is_an_error(studio) -> None:
    studio.app.state.picture_maker = FakeMaker(b"<html>")
    assert error(studio.post(URL, json=DISH)) == (502, "picture_maker_error")


def test_without_a_service_the_cms_says_so(d1, make_client) -> None:
    client = _signed_in(d1, make_client, "admin")
    assert client.get(URL).json()["ready"] is False
    assert error(client.post(URL, json=DISH)) == (503, "picture_maker_unavailable")


def test_combo_extras_stay_out_of_the_picture() -> None:
    prompt = build_prompt(
        "dish", "Classic Tender",
        description="Crunchy tenders. Combo adds a small side and drink.",
        details="", guided=False,
    )
    assert "Crunchy tenders" in prompt and "small side" not in prompt


@pytest.mark.parametrize("kind", ["bread", "protein", "topping", "sauce", "side", "drink", "other"])
def test_ingredients_get_a_background_that_can_be_cut_away(kind) -> None:
    prompt = build_prompt(kind, "Lettuce", description="", details="", guided=False)
    assert "Lettuce" in prompt and "pure blue" in prompt and "{" not in prompt


# --- Workers AI ---------------------------------------------------------------


class FakeAi:
    def __init__(self, answer) -> None:
        self.answer, self.calls = answer, []

    async def run(self, model, options):
        self.calls.append((model, options["multipart"]))
        if isinstance(self.answer, Exception):
            raise self.answer
        return self.answer


def ask(monkeypatch, answer, **options):
    monkeypatch.setattr(workers_ai, "_multipart", lambda fields: fields)
    ai = FakeAi(answer)
    options = {"width": 1024, "height": 768, "guides": [], "best": False, **options}
    return ai, asyncio.run(WorkersAiPictureMaker(ai).make("A bun", **options))


def test_the_form_has_the_fields_of_the_model(monkeypatch) -> None:
    answer = {"image": base64.b64encode(b"picture").decode()}
    ai, data = ask(monkeypatch, answer, guides=[b"one"])
    assert data == b"picture"
    assert ai.calls == [
        (FAST_MODEL, [("prompt", "A bun"), ("width", "1024"), ("height", "768"), ("input_image_0", b"one")])
    ]
    assert ask(monkeypatch, answer, best=True)[0].calls[0][0] == BEST_MODEL


@pytest.mark.parametrize(
    ("answer", "expected"),
    [
        (RuntimeError("you have used up your daily free allocation of 10,000 neurons"), PictureAllowanceError),
        (RuntimeError("3030: Input prompt has been flagged"), PictureRefusedError),
        (RuntimeError("capacity"), PictureMakerError),
        ({}, PictureMakerError),
    ],
)
def test_failures_have_a_clear_reason(monkeypatch, answer, expected) -> None:
    with pytest.raises(expected):
        ask(monkeypatch, answer)


# --- Photos in the database ---------------------------------------------------


def test_files_are_kept_in_the_database_in_pieces(d1, monkeypatch) -> None:
    monkeypatch.setattr(D1MediaStorage, "PIECE", 10)
    data = bytes(range(256))

    async def scenario(database: D1Database) -> None:
        storage = D1MediaStorage(database)
        await storage.put("a", b"old and longer than the new one" * 20, "image/webp")
        await storage.put("a", data, "image/webp")
        await storage.put("b", b"other", "image/webp")
        assert await storage.get("a") == data
        await storage.delete(["a", "gone"])
        assert await storage.get("a") is None
        assert await storage.get("b") == b"other"

    d1.run(scenario)


def test_earlier_files_stay_readable_after_the_bucket_is_there(d1, tmp_path) -> None:
    async def scenario(database: D1Database) -> None:
        earlier = D1MediaStorage(database)
        await earlier.put("old", b"old", "image/webp")
        bucket = LocalMediaStorage(tmp_path / "bucket")
        storage = MovedMediaStorage(bucket, earlier)
        await storage.put("new", b"new", "image/webp")
        assert await storage.get("old") == b"old"
        assert await bucket.get("new") == b"new" and await earlier.get("new") is None
        await storage.delete(["old", "new"])
        assert await storage.get("old") is None and await storage.get("new") is None

    d1.run(scenario)
