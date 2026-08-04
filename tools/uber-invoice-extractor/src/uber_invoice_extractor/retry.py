"""Small retry helper for flaky page loads/timeouts."""

from __future__ import annotations

import time
from typing import Callable, TypeVar

T = TypeVar("T")


def retry(
    fn: Callable[[], T],
    attempts: int = 3,
    base_delay_seconds: float = 2.0,
    on_retry: Callable[[int, Exception], None] | None = None,
) -> T:
    """Call fn(), retrying on exception with exponential backoff.

    Re-raises the last exception if every attempt fails.
    """
    last_exc: Exception | None = None
    for attempt in range(1, attempts + 1):
        try:
            return fn()
        except Exception as exc:  # noqa: BLE001 - intentionally broad, this wraps arbitrary Playwright calls
            last_exc = exc
            if attempt == attempts:
                break
            if on_retry:
                on_retry(attempt, exc)
            time.sleep(base_delay_seconds * (2 ** (attempt - 1)))
    assert last_exc is not None
    raise last_exc
