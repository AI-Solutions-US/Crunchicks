from __future__ import annotations

from typing import Protocol

from app.features.catalog_import.models import CurrentState, ImportPlan, ImportSummary


class CatalogImportRepository(Protocol):
    async def load_state(self) -> CurrentState: ...

    async def apply(
        self, plan: ImportPlan, summary: ImportSummary, *, actor_id: str
    ) -> str | None:
        """Write the whole plan atomically; returns the new release ID, if any."""
        ...
