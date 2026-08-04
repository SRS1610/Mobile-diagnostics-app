"""Entry point: orchestrates login -> scrape -> Excel export."""

from __future__ import annotations

import sys

from playwright.sync_api import sync_playwright

from . import auth, scraper
from .config import load_config
from .excel_writer import write_workbook
from .state import ProgressStore


def main(argv: list[str] | None = None) -> int:
    config = load_config(argv)

    if not config.resume and config.state_file.exists():
        print(f"[cli] --no-resume: ignoring existing progress at {config.state_file}")
        store = ProgressStore(config.state_file)
        store.trips.clear()
    else:
        store = ProgressStore(config.state_file)
        if store.count():
            print(f"[cli] Resuming: {store.count()} trips already recorded from a previous run.")

    with sync_playwright() as playwright:
        context, page = auth.get_authenticated_context(playwright, config)

        print("[cli] Loading trip history list (this may take a while for a large history)...")
        try:
            trip_links = scraper.collect_trip_links(page, config)
        except Exception as exc:
            print(f"[cli] Failed to load trip history: {exc}", file=sys.stderr)
            context.close()
            return 1

        print(f"[cli] Found {len(trip_links)} trips in the list. Extracting details...")

        total = len(trip_links)
        processed_this_run = 0
        for idx, (trip_id, detail_url) in enumerate(trip_links, start=1):
            if config.max_trips and idx > config.max_trips:
                print(f"[cli] Reached --max-trips={config.max_trips}, stopping.")
                break

            if store.has(trip_id):
                continue

            try:
                trip = scraper.extract_trip(page, trip_id, detail_url, config)
            except Exception as exc:
                print(f"[cli] Warning: failed to extract trip {trip_id} after retries: {exc}")
                continue

            if not scraper.trip_in_range(trip, config.from_date, config.to_date):
                continue

            store.add(trip)
            processed_this_run += 1
            print(f"[cli] Processed {idx}/{total} trips ({processed_this_run} new this run, trip {trip_id})")

        context.close()

    print(f"[cli] Writing {store.count()} trips to {config.output_path}")
    write_workbook(store.all_trips(), config.output_path)
    print("[cli] Done.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
