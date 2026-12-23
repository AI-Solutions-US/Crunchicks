"""The R2 adapter, against a stand-in that answers like the Workers Python SDK."""

import asyncio

import pytest

from app.storage.media import MediaStorageError, R2MediaStorage


class FakeObject:
    def __init__(self, data: bytes) -> None:
        self._data = data

    async def arrayBuffer(self):  # noqa: N802
        return memoryview(self._data)


class FakeBucket:
    def __init__(self) -> None:
        self.objects: dict[str, tuple[bytes, dict]] = {}

    async def put(self, key, data, options):
        self.objects[key] = (data, options)

    async def get(self, key):
        return FakeObject(self.objects[key][0]) if key in self.objects else None

    async def delete(self, keys):
        for key in keys:
            self.objects.pop(key, None)


class BrokenBucket:
    async def _fail(self, *_):
        raise RuntimeError("R2 is down")

    put = get = delete = _fail


def test_round_trip() -> None:
    async def scenario():
        bucket = FakeBucket()
        storage = R2MediaStorage(bucket)
        await storage.put("a", b"image", "image/webp")
        assert bucket.objects["a"][1] == {"httpMetadata": {"contentType": "image/webp"}}
        data = await storage.get("a")
        assert type(data) is bytes and data == b"image"
        await storage.delete(["a", "gone"])
        assert await storage.get("a") is None

    asyncio.run(scenario())


@pytest.mark.parametrize("call", [("put", "a", b"", "image/png"), ("get", "a"), ("delete", ["a"])])
def test_failures_are_reported(call) -> None:
    name, *args = call
    with pytest.raises(MediaStorageError):
        asyncio.run(getattr(R2MediaStorage(BrokenBucket()), name)(*args))
