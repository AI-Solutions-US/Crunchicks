from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel

from app.features.catalog_import.models import ImportReport, Issue

MAX_FILE_CHARACTERS = 1_500_000
MAX_REPORTED_ISSUES = 100


class _ApiModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class CatalogImportRequest(_ApiModel):
    restaurants_csv: str | None = Field(default=None, max_length=MAX_FILE_CHARACTERS)
    menu_csv: str | None = Field(default=None, max_length=MAX_FILE_CHARACTERS)
    modifiers_csv: str | None = Field(default=None, max_length=MAX_FILE_CHARACTERS)
    remove_missing_restaurants: bool = False
    # Checking is the default, so writing is always a deliberate choice.
    dry_run: bool = True


class ImportIssueResponse(_ApiModel):
    file: str
    row: int | None
    column: str | None
    message: str


class ImportSummaryResponse(_ApiModel):
    restaurants_added: list[str]
    restaurants_updated: int
    restaurants_removed: list[str]
    categories: int
    products: int
    variants: int
    prices: int
    modifier_options: int


class CatalogImportResponse(_ApiModel):
    valid: bool
    applied: bool
    release_id: str | None
    error_count: int
    errors: list[ImportIssueResponse]
    warnings: list[ImportIssueResponse]
    summary: ImportSummaryResponse

    @classmethod
    def from_report(cls, report: ImportReport) -> "CatalogImportResponse":
        def issues(items: list[Issue]) -> list[ImportIssueResponse]:
            return [
                ImportIssueResponse(
                    file=item.file,
                    row=item.row,
                    column=item.column,
                    message=item.message,
                )
                for item in items[:MAX_REPORTED_ISSUES]
            ]

        return cls(
            valid=not report.issues.errors,
            applied=report.applied,
            release_id=report.release_id,
            error_count=len(report.issues.errors),
            errors=issues(report.issues.errors),
            warnings=issues(report.issues.warnings),
            summary=ImportSummaryResponse(**vars(report.summary)),
        )
