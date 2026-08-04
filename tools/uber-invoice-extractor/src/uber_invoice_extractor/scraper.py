"""Trip history pagination + per-trip receipt extraction."""

from __future__ import annotations

import re
from datetime import date, datetime
from pathlib import Path

from playwright.sync_api import Page, TimeoutError as PlaywrightTimeoutError

from . import selectors
from .config import Config
from .models import Trip
from .retry import retry

TRIP_ID_RE = re.compile(r"/trips/([a-zA-Z0-9-]+)")

# Label keywords used to bucket free-form fare-breakdown lines into the fixed
# Trip fields. Matched case-insensitively against the left-hand label of each
# "Label ... $amount" line scraped from the fare breakdown container.
FARE_LABEL_BUCKETS = {
    "base_fare": ["base fare", "trip fare", "fare"],
    "surge": ["surge", "high demand"],
    "fees": ["booking fee", "service fee", "fee"],
    "tip": ["tip"],
    "taxes": ["tax"],
    "total": ["total"],
}


def _debug_pause(config: Config, page: Page, what: str) -> None:
    if not config.debug:
        return
    print(f"[debug] Could not locate: {what}")
    print(f"[debug] Current page: {page.url!r} (title: {page.title()!r})")
    input("[debug] Inspect/fix in the browser if you want, then press Enter to continue... ")


def collect_trip_links(page: Page, config: Config) -> list[tuple[str, str]]:
    """Scroll the trip-history list, returning (trip_id, detail_url) pairs,
    newest first, for everything currently loaded in the DOM."""
    page.goto(config.trips_url, wait_until="domcontentloaded")

    seen: dict[str, str] = {}
    stable_rounds = 0
    max_stable_rounds = 3  # stop after this many scrolls add nothing new

    while stable_rounds < max_stable_rounds:
        anchors = page.locator("a[href*='/trips/']")
        count = anchors.count()
        before = len(seen)
        for i in range(count):
            href = anchors.nth(i).get_attribute("href") or ""
            match = TRIP_ID_RE.search(href)
            if not match:
                continue
            trip_id = match.group(1)
            if trip_id not in seen:
                seen[trip_id] = href if href.startswith("http") else f"https://riders.uber.com{href}"

        if len(seen) == before:
            stable_rounds += 1
        else:
            stable_rounds = 0

        load_more = selectors.find_first(page, selectors.LOAD_MORE_BUTTON, timeout_ms=800)
        if load_more is not None:
            try:
                load_more.click()
            except Exception:
                pass

        page.mouse.wheel(0, 4000)
        page.wait_for_timeout(int(config.scroll_pause_seconds * 1000))

        if config.max_trips and len(seen) >= config.max_trips:
            break

    return list(seen.items())


def _parse_fare_lines(raw_text: str) -> dict[str, str]:
    """Turn free-text like 'Base fare\\n$5.00\\nBooking Fee\\n$2.10\\nTotal\\n$7.10'
    into {'base_fare': '$5.00', 'fees': '$2.10', 'total': '$7.10', ...}, plus
    anything unmatched preserved for raw_fare_lines."""
    lines = [line.strip() for line in raw_text.splitlines() if line.strip()]
    pairs: list[tuple[str, str]] = []
    i = 0
    amount_re = re.compile(r"^[-+]?\$?\d")
    while i < len(lines) - 1:
        label, value = lines[i], lines[i + 1]
        if not amount_re.match(label) and amount_re.match(value):
            pairs.append((label, value))
            i += 2
        else:
            i += 1

    bucketed: dict[str, str] = {}
    unmatched: list[str] = []
    for label, value in pairs:
        label_lower = label.lower()
        matched_key = None
        for field_name, keywords in FARE_LABEL_BUCKETS.items():
            if any(kw in label_lower for kw in keywords):
                matched_key = field_name
                break
        if matched_key and matched_key not in bucketed:
            bucketed[matched_key] = value
        else:
            unmatched.append(f"{label}: {value}")

    bucketed["raw_fare_lines"] = "; ".join(unmatched)
    return bucketed


def _download_invoice_pdf(page: Page, trip: Trip, config: Config) -> str:
    button = selectors.find_first(page, selectors.DOWNLOAD_RECEIPT_BUTTON, timeout_ms=3000)
    if button is None:
        return ""

    config.invoices_dir.mkdir(parents=True, exist_ok=True)
    safe_date = (trip.date or "unknown-date").replace("/", "-")
    dest = config.invoices_dir / f"{safe_date}_{trip.trip_id}.pdf"

    try:
        with page.expect_download(timeout=15000) as download_info:
            button.click()
        download = download_info.value
        download.save_as(str(dest))
        return str(dest)
    except PlaywrightTimeoutError:
        # Some Uber builds render the receipt as an HTML page rather than
        # triggering a real download. Fall back to printing the current page
        # to PDF - only works when the page/browser was launched headless.
        try:
            page.pdf(path=str(dest))
            return str(dest)
        except Exception:
            return ""


def extract_trip(page: Page, trip_id: str, detail_url: str, config: Config) -> Trip:
    trip = Trip(trip_id=trip_id, detail_url=detail_url)

    def load():
        page.goto(detail_url, wait_until="domcontentloaded")
        page.wait_for_timeout(500)

    retry(load, attempts=config.retry_attempts, on_retry=lambda n, e: print(f"[scraper] retry {n} loading {detail_url}: {e}"))

    cancelled_marker = selectors.find_first(page, selectors.TRIP_CANCELLED_MARKER, timeout_ms=1500)
    trip.status = "cancelled" if cancelled_marker is not None else "completed"

    dt_locator = selectors.find_first(page, selectors.TRIP_DATETIME, timeout_ms=3000)
    if dt_locator is None:
        _debug_pause(config, page, "trip date/time")
    dt_text = selectors.text_or_default(dt_locator)
    trip.date, trip.time = _split_datetime(dt_text)

    trip.pickup_address = selectors.text_or_default(
        selectors.find_first(page, selectors.PICKUP_ADDRESS, timeout_ms=2000)
    )
    trip.dropoff_address = selectors.text_or_default(
        selectors.find_first(page, selectors.DROPOFF_ADDRESS, timeout_ms=2000)
    )

    fare_container = selectors.find_first(page, selectors.FARE_BREAKDOWN_CONTAINER, timeout_ms=3000)
    if fare_container is None:
        _debug_pause(config, page, "fare breakdown")
        trip.extraction_notes += "fare breakdown not found; "
    else:
        fare_text = selectors.text_or_default(fare_container)
        bucketed = _parse_fare_lines(fare_text)
        trip.base_fare = bucketed.get("base_fare", "")
        trip.surge = bucketed.get("surge", "")
        trip.fees = bucketed.get("fees", "")
        trip.tip = bucketed.get("tip", "")
        trip.taxes = bucketed.get("taxes", "")
        trip.total = bucketed.get("total", "")
        trip.raw_fare_lines = bucketed.get("raw_fare_lines", "")

    trip.payment_method = selectors.text_or_default(
        selectors.find_first(page, selectors.PAYMENT_METHOD, timeout_ms=2000)
    )
    trip.driver_name = selectors.text_or_default(
        selectors.find_first(page, selectors.DRIVER_NAME, timeout_ms=2000)
    )
    trip.vehicle_type = selectors.text_or_default(
        selectors.find_first(page, selectors.VEHICLE_TYPE, timeout_ms=2000)
    )

    trip.invoice_pdf = _download_invoice_pdf(page, trip, config)
    if not trip.invoice_pdf:
        trip.extraction_notes += "invoice PDF not available/downloadable; "

    return trip


def _split_datetime(text: str) -> tuple[str, str]:
    if not text:
        return "", ""
    for fmt in ("%B %d, %Y, %I:%M %p", "%b %d, %Y %I:%M %p", "%Y-%m-%d %H:%M"):
        try:
            dt = datetime.strptime(text, fmt)
            return dt.date().isoformat(), dt.time().strftime("%H:%M")
        except ValueError:
            continue
    # Couldn't confidently parse it - keep the raw text in the date column
    # rather than silently dropping it; a human can clean it up in Excel.
    return text, ""


def trip_in_range(trip: Trip, from_date: date | None, to_date: date | None) -> bool:
    if not trip.date:
        return True  # unknown date - don't silently drop it, let the user see it in the sheet
    try:
        parsed = date.fromisoformat(trip.date)
    except ValueError:
        return True
    if from_date and parsed < from_date:
        return False
    if to_date and parsed > to_date:
        return False
    return True
