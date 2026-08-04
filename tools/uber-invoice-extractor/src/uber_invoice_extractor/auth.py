"""Login + session persistence.

Design choices, deliberately:
  - The browser always launches visibly (headed) for the login step, even if
    --headless is set for the rest of the run, so you can see and solve any
    CAPTCHA/verification challenge yourself.
  - Credentials come from UBER_EMAIL / UBER_PASSWORD env vars, or an
    interactive prompt (password via getpass, never echoed, never logged).
  - 2FA/OTP: we never try to read, forward, or auto-fill a code. We pause and
    ask you to type it into the terminal after you receive it, then submit.
  - After a successful login we save cookies + localStorage via Playwright's
    `storage_state`. Uber's session may still expire quickly or re-challenge
    you (device fingerprinting, short-lived tokens) regardless of this file
    being present - that's a platform behavior we can't control, not a bug in
    this script. If you get bounced back to login on a "resumed" session,
    that's what's happening; you'll just need to log in (and 2FA) again.
"""

from __future__ import annotations

import getpass
import os
from pathlib import Path

from playwright.sync_api import BrowserContext, Page, sync_playwright

from . import selectors
from .config import Config


def get_credentials() -> tuple[str, str]:
    email = os.environ.get("UBER_EMAIL") or input("Uber account email: ").strip()
    password = os.environ.get("UBER_PASSWORD") or getpass.getpass("Uber account password: ")
    return email, password


def _fill_first(page: Page, chain: list[str], value: str, timeout_ms: int = 8000) -> bool:
    locator = selectors.find_first(page, chain, timeout_ms=timeout_ms)
    if locator is None:
        return False
    locator.fill(value)
    return True


def _click_first(page: Page, chain: list[str], timeout_ms: int = 8000) -> bool:
    locator = selectors.find_first(page, chain, timeout_ms=timeout_ms)
    if locator is None:
        return False
    locator.click()
    return True


def is_logged_in(page: Page, trips_url: str) -> bool:
    """Best-effort check: does the trips page load without bouncing to login?"""
    page.goto(trips_url, wait_until="domcontentloaded")
    page.wait_for_timeout(1500)
    url = page.url.lower()
    return "auth.uber.com" not in url and "login" not in url


def login(page: Page, config: Config) -> None:
    email, password = get_credentials()

    page.goto(config.login_url, wait_until="domcontentloaded")

    if not _fill_first(page, selectors.EMAIL_INPUT, email):
        print(
            "[auth] Could not find the email field with any known selector.\n"
            "       Uber's login page markup has likely changed - open devtools,\n"
            "       find the real selector, and update EMAIL_INPUT in selectors.py."
        )
        input("Once you've logged in manually in this browser window, press Enter to continue... ")
    else:
        _click_first(page, selectors.EMAIL_CONTINUE_BUTTON)

        if not _fill_first(page, selectors.PASSWORD_INPUT, password):
            print("[auth] Could not find the password field automatically.")
            input("Enter your password manually in the browser, then press Enter here to continue... ")
        else:
            _click_first(page, selectors.PASSWORD_SUBMIT_BUTTON)

    # 2FA / OTP - always manual, on purpose.
    otp_field = selectors.find_first(page, selectors.OTP_INPUT, timeout_ms=6000)
    if otp_field is not None:
        code = input("Uber sent you a verification code. Enter it here: ").strip()
        otp_field.fill(code)
        _click_first(page, selectors.OTP_SUBMIT_BUTTON)

    print("[auth] Waiting for login to complete (finish any challenge in the browser window)...")
    input("Press Enter once you're logged in and see your Uber account/home page... ")


def get_authenticated_context(playwright, config: Config) -> tuple[BrowserContext, Page]:
    """Reuse a saved session if present and still valid; otherwise log in fresh.

    A fresh login always happens in a headed (visible) browser, regardless of
    config.headless, so you can see and solve 2FA/CAPTCHA challenges. Only a
    successfully-reused session may run headless.
    """
    if config.session_file.exists():
        probe_browser = playwright.chromium.launch(headless=config.headless)
        context = probe_browser.new_context(storage_state=str(config.session_file))
        page = context.new_page()
        if is_logged_in(page, config.trips_url):
            print(f"[auth] Reused saved session from {config.session_file}")
            return context, page
        print("[auth] Saved session is no longer valid (expired or re-challenged). Logging in again.")
        context.close()
        probe_browser.close()

    browser = playwright.chromium.launch(headless=False)  # always headed for the login step
    context = browser.new_context()
    page = context.new_page()
    login(page, config)

    config.session_file.parent.mkdir(parents=True, exist_ok=True)
    context.storage_state(path=str(config.session_file))
    print(f"[auth] Saved session to {config.session_file}")

    return context, page
