# Uber Invoice Extractor

A local, personal-use tool that logs into **your own** Uber rider account with
a real (visible) browser, walks your trip history, and exports fares +
invoice PDFs into an Excel workbook.

This is a standalone tool, unrelated to the rest of this monorepo — it runs
entirely on your own machine and only ever touches your own Uber account.

## Read this first: reliability & Terms of Service

- **Uber's Terms of Service prohibit automated access/bots against your
  account**, even for pulling your own data. This tool exists for personal,
  one-off use — run it deliberately, not on a schedule, and expect that Uber
  may rate-limit, challenge, or (in the worst case) flag the account if it
  looks automated. You're accepting that risk by running this.
- **2FA is always manual.** The script pauses and asks you to type in
  whatever code Uber sends you. It never tries to read, intercept, or bypass
  it.
- **Session persistence is best-effort.** After a successful login we save
  cookies/localStorage via Playwright's `storage_state` and try to reuse them
  next run. Uber may still expire the session quickly or re-challenge you
  regardless — if a "resumed" run bounces back to the login page, that's
  expected, not a bug; just log in (and 2FA) again.
- **Selectors are best-effort guesses.** This was built without access to
  Uber's live page markup, so every CSS selector in
  `src/uber_invoice_extractor/selectors.py` is a fallback chain of educated
  guesses, not verified against the real site. Expect to need to fix a few
  after your first run — see "If extraction breaks" below.
- **Before you reach for this at all**, consider checking Uber's own
  **Privacy Center → Download your data** export. If it covers what you need,
  it's the ToS-compliant, zero-scraping-risk option.

## Setup

```bash
cd tools/uber-invoice-extractor
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
playwright install chromium
```

Set your credentials as environment variables (recommended), or just leave
them unset and the tool will prompt you interactively at runtime:

```bash
export UBER_EMAIL="you@example.com"
export UBER_PASSWORD="your-password"        # prompted securely (hidden input) if omitted
```

Never commit real credentials. `.env` and `config.json` are git-ignored;
`.env.example` and `config.example.json` are the templates.

Optionally copy the config template and adjust defaults:

```bash
cp config.example.json config.json
```

CLI flags always override `config.json`, which overrides the built-in
defaults.

## Running it

```bash
python run.py --from 2024-01-01 --to 2025-01-01
```

Useful flags:

| Flag | Meaning |
|---|---|
| `--from YYYY-MM-DD` / `--to YYYY-MM-DD` | Date range to include (default: all trips found) |
| `--output PATH` | Output `.xlsx` path (default `Uber_Trips.xlsx`) |
| `--invoices-dir PATH` | Where invoice PDFs are saved (default `invoices/`) |
| `--headless` | Run headless *after* login (login itself is always visible, for 2FA) |
| `--max-trips N` | Stop after N trips — good for a smoke-test run |
| `--debug` | Verbose logging; pauses with the live page/URL printed whenever a selector can't be found, so you can inspect and fix it |
| `--no-resume` | Ignore previous progress and re-scrape everything |
| `--retry-attempts N` | Retries per page load before giving up on a trip (default 3) |
| `--scroll-pause SECONDS` | Delay between trip-list scrolls (default 1.2s) |

On first run:
1. A visible Chromium window opens and navigates to Uber's login page.
2. Enter your email/password (or they're read from env vars).
3. When Uber sends a verification code, the terminal will prompt you to type
   it in — check your phone/email and enter it.
4. Once logged in, press Enter in the terminal to continue; the session is
   saved to `data/session_state.json` for next time.

The tool then scrolls through your trip history, opens each trip's receipt
page, extracts the data, downloads the invoice PDF if one is offered, and
prints progress (`Processed 45/230 trips`) as it goes.

## Resuming after a crash

Every successfully-extracted trip is flushed to `data/progress.json`
immediately. If the script crashes or you Ctrl-C it, just run the same
command again — already-recorded trips are skipped, and the final Excel file
is rebuilt from everything gathered so far (including previous runs).

## If extraction breaks (selectors out of date)

Uber's web app markup changes over time, and this tool wasn't built against
a live copy of it. If you see `[debug]` messages (with `--debug`) saying a
field couldn't be found, or the output has a lot of blank cells:

1. Re-run with `--debug --max-trips 3` to iterate quickly on a small sample.
2. When it pauses, use your browser's DevTools (right-click → Inspect) on
   the field it couldn't find.
3. Open `src/uber_invoice_extractor/selectors.py` and add the real selector
   as the *first* entry in the relevant list (e.g. `PICKUP_ADDRESS`,
   `FARE_BREAKDOWN_CONTAINER`). All extraction logic reads from this one
   file, so you never need to touch `scraper.py` itself.

## Output

- `Uber_Trips.xlsx` (or wherever `--output` points):
  - **Trips** sheet — one row per trip: trip ID, date/time, status, pickup/
    dropoff, fare breakdown (base fare, surge, fees, tip, taxes, total),
    payment method, driver name, vehicle type, invoice PDF path, and any
    extraction notes (e.g. "fare breakdown not found"). Header row is bold,
    frozen, and filterable; columns are auto-sized.
  - **Summary** sheet — total trips, completed/cancelled counts, total
    spend, a spend-by-month table, and a bar chart of spend by month.
- `invoices/` — downloaded invoice PDFs, named `<date>_<trip_id>.pdf`. If
  Uber doesn't offer a direct download for a given trip, the tool tries to
  print the receipt page to PDF as a fallback (only works when the page was
  loaded headless); trips where neither works are flagged in the Notes
  column instead of failing the whole run.

## Notes on cancelled trips / partial data

Cancelled trips typically have no fare breakdown or driver — those fields
are simply left blank rather than causing an error, and `status` is marked
`cancelled` so you can filter them out of spend totals easily (the Summary
sheet already excludes cancelled trips from total spend).
