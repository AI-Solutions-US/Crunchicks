import logging
import sys

from app.core.request_context import get_request_id


class RequestIdFilter(logging.Filter):
    """Attach the active request identifier to log records when available."""

    def filter(self, record: logging.LogRecord) -> bool:
        record.request_id = get_request_id() or "-"
        return True


def configure_logging(level: str) -> None:
    """Configure application logs once, leaving third-party loggers untouched."""

    app_logger = logging.getLogger("app")
    app_logger.setLevel(level)
    app_logger.propagate = False

    if any(isinstance(handler, logging.StreamHandler) for handler in app_logger.handlers):
        return

    formatter = logging.Formatter(
        "%(asctime)s %(levelname)s [%(request_id)s] %(name)s: %(message)s"
    )
    # Cloudflare records everything on stderr as an error, so only warnings and
    # above go there.
    routine = logging.StreamHandler(sys.stdout)
    routine.addFilter(lambda record: record.levelno < logging.WARNING)
    problems = logging.StreamHandler(sys.stderr)
    problems.setLevel(logging.WARNING)
    for handler in (routine, problems):
        handler.setFormatter(formatter)
        handler.addFilter(RequestIdFilter())
        app_logger.addHandler(handler)
