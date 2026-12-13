from collections.abc import Mapping


class ApplicationError(Exception):
    """Base class for expected application failures.

    Services raise this type (or a future subclass) for failures that should map
    to a specific HTTP status and stable API error code.
    """

    status_code: int = 500
    code: str = "internal_error"
    message: str = "An unexpected error occurred."

    def __init__(
        self,
        message: str | None = None,
        *,
        code: str | None = None,
        status_code: int | None = None,
        headers: Mapping[str, str] | None = None,
    ) -> None:
        self.message = message or type(self).message
        self.code = code or type(self).code
        self.status_code = status_code or type(self).status_code
        self.headers = dict(headers) if headers is not None else None
        super().__init__(self.message)
