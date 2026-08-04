"""Centralized, best-effort CSS/text selectors for Uber's rider web app.

We built this without access to Uber's live markup, so every selector below is
a *fallback chain* of educated guesses rather than a verified selector. When
you run this for real, `--debug` will pause and print the page URL/title any
time none of a chain's candidates match, so you can inspect the live DOM
(right-click -> Inspect) and add the real selector as a new entry at the top
of the relevant list. Keeping every selector in this one file is the point:
you should never need to touch auth.py/scraper.py to adapt to a markup change.
"""

from __future__ import annotations

from playwright.sync_api import Locator, Page, TimeoutError as PlaywrightTimeoutError

# --- Login ---------------------------------------------------------------

EMAIL_INPUT = [
    "input[name='EMAIL']",
    "input[type='email']",
    "#PHONE_NUMBER_or_EMAIL_ADDRESS",
    "input[autocomplete='username']",
]
EMAIL_CONTINUE_BUTTON = [
    "button[type='submit']",
    "button:has-text('Continue')",
    "button:has-text('Next')",
]
PASSWORD_INPUT = [
    "input[name='password']",
    "input[type='password']",
    "input[autocomplete='current-password']",
]
PASSWORD_SUBMIT_BUTTON = [
    "button[type='submit']",
    "button:has-text('Sign in')",
    "button:has-text('Log in')",
]
OTP_INPUT = [
    "input[name='code']",
    "input[autocomplete='one-time-code']",
    "input[inputmode='numeric']",
]
OTP_SUBMIT_BUTTON = [
    "button[type='submit']",
    "button:has-text('Continue')",
    "button:has-text('Verify')",
]

# --- Trip history list -----------------------------------------------------

TRIP_LIST_ITEM = [
    "[data-testid='trip-list-item']",
    "a[href*='/trips/']",
    "li:has(a[href*='/trips/'])",
]
TRIP_LIST_DATE_HEADER = [
    "[data-testid='trip-date-header']",
    "h3",
]
LOAD_MORE_BUTTON = [
    "button:has-text('Load more')",
    "button:has-text('Show more')",
]

# --- Trip detail / receipt page --------------------------------------------

TRIP_DATETIME = [
    "[data-testid='trip-datetime']",
    "time",
]
PICKUP_ADDRESS = [
    "[data-testid='pickup-address']",
    "[data-testid='trip-origin']",
]
DROPOFF_ADDRESS = [
    "[data-testid='dropoff-address']",
    "[data-testid='trip-destination']",
]
FARE_BREAKDOWN_CONTAINER = [
    "[data-testid='fare-breakdown']",
    "[data-testid='trip-fare-details']",
    "section:has-text('Total')",
]
PAYMENT_METHOD = [
    "[data-testid='payment-method']",
    "text=Payment",
]
DRIVER_NAME = [
    "[data-testid='driver-name']",
]
VEHICLE_TYPE = [
    "[data-testid='vehicle-type']",
    "[data-testid='product-name']",
]
DOWNLOAD_RECEIPT_BUTTON = [
    "button:has-text('Download receipt')",
    "a:has-text('Download receipt')",
    "button:has-text('Get invoice')",
    "a:has-text('Get invoice')",
]
TRIP_CANCELLED_MARKER = [
    "text=Trip cancelled",
    "text=You cancelled",
    "text=Driver cancelled",
]


def find_first(page: Page, selector_chain: list[str], timeout_ms: int = 4000) -> Locator | None:
    """Try each selector in order; return the first that resolves to a visible element."""
    for selector in selector_chain:
        locator = page.locator(selector).first
        try:
            locator.wait_for(state="visible", timeout=timeout_ms)
            return locator
        except PlaywrightTimeoutError:
            continue
    return None


def text_or_default(locator: Locator | None, default: str = "") -> str:
    if locator is None:
        return default
    try:
        return (locator.inner_text() or default).strip()
    except Exception:
        return default
