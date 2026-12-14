from typing import Protocol


class DatabaseConnection(Protocol):
    """Application lifecycle contract; feature data access uses repository ports."""

    async def connect(self) -> None: ...

    async def ping(self) -> None: ...

    async def close(self) -> None: ...
