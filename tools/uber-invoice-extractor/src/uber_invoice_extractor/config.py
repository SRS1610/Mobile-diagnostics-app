"""Config loading: config.json defaults, overridden by CLI flags."""

from __future__ import annotations

import argparse
import json
import sys
from dataclasses import dataclass
from datetime import date
from pathlib import Path

TOOL_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_CONFIG_FILE = TOOL_ROOT / "config.json"


@dataclass
class Config:
    from_date: date | None
    to_date: date | None
    output_path: Path
    invoices_dir: Path
    state_file: Path
    session_file: Path
    headless: bool
    max_trips: int | None
    retry_attempts: int
    scroll_pause_seconds: float
    debug: bool
    resume: bool
    trips_url: str
    login_url: str


def _parse_date(value: str | None) -> date | None:
    if not value:
        return None
    return date.fromisoformat(value)


def _load_json_defaults(path: Path) -> dict:
    if not path.exists():
        return {}
    try:
        return json.loads(path.read_text())
    except json.JSONDecodeError as exc:
        print(f"[config] Warning: could not parse {path}: {exc}. Ignoring it.", file=sys.stderr)
        return {}


def build_arg_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="uber-invoice-extractor",
        description=(
            "Log into your personal Uber account, walk your trip history, and "
            "export fares + invoices to an Excel workbook."
        ),
    )
    parser.add_argument("--from", dest="from_date", default=None, help="Start date, YYYY-MM-DD (inclusive).")
    parser.add_argument("--to", dest="to_date", default=None, help="End date, YYYY-MM-DD (inclusive).")
    parser.add_argument("--output", dest="output_path", default=None, help="Path to the output .xlsx file.")
    parser.add_argument("--invoices-dir", dest="invoices_dir", default=None, help="Folder to save invoice PDFs into.")
    parser.add_argument("--state-file", dest="state_file", default=None, help="Resumable progress JSON file.")
    parser.add_argument("--session-file", dest="session_file", default=None, help="Saved browser session/cookies file.")
    parser.add_argument("--headless", dest="headless", action="store_true", default=None, help="Run the browser headless (default: visible).")
    parser.add_argument("--max-trips", dest="max_trips", type=int, default=None, help="Stop after this many trips (useful for a test run).")
    parser.add_argument("--retry-attempts", dest="retry_attempts", type=int, default=None, help="Retries for page loads/timeouts.")
    parser.add_argument("--scroll-pause", dest="scroll_pause_seconds", type=float, default=None, help="Seconds to wait between trip-list scrolls.")
    parser.add_argument("--debug", dest="debug", action="store_true", default=None, help="Verbose logging + pause for manual fixes when a selector can't be found.")
    parser.add_argument("--no-resume", dest="resume", action="store_false", default=None, help="Ignore existing progress and re-scrape everything.")
    parser.add_argument("--config", dest="config_file", default=None, help="Path to a config.json to use instead of the default.")
    return parser


def load_config(argv: list[str] | None = None) -> Config:
    parser = build_arg_parser()
    args = parser.parse_args(argv)

    config_file = Path(args.config_file) if args.config_file else DEFAULT_CONFIG_FILE
    defaults = _load_json_defaults(config_file)

    def pick(cli_value, key, fallback):
        if cli_value is not None:
            return cli_value
        return defaults.get(key, fallback)

    from_date = _parse_date(pick(args.from_date, "from_date", None))
    to_date = _parse_date(pick(args.to_date, "to_date", None))

    output_path = Path(pick(args.output_path, "output_path", str(TOOL_ROOT / "Uber_Trips.xlsx")))
    invoices_dir = Path(pick(args.invoices_dir, "invoices_dir", str(TOOL_ROOT / "invoices")))
    state_file = Path(pick(args.state_file, "state_file", str(TOOL_ROOT / "data" / "progress.json")))
    session_file = Path(pick(args.session_file, "session_file", str(TOOL_ROOT / "data" / "session_state.json")))

    return Config(
        from_date=from_date,
        to_date=to_date,
        output_path=output_path,
        invoices_dir=invoices_dir,
        state_file=state_file,
        session_file=session_file,
        headless=bool(pick(args.headless, "headless", False)),
        max_trips=pick(args.max_trips, "max_trips", None),
        retry_attempts=int(pick(args.retry_attempts, "retry_attempts", 3)),
        scroll_pause_seconds=float(pick(args.scroll_pause_seconds, "scroll_pause_seconds", 1.2)),
        debug=bool(pick(args.debug, "debug", False)),
        resume=bool(pick(args.resume, "resume", True)),
        trips_url=defaults.get("trips_url", "https://riders.uber.com/trips"),
        login_url=defaults.get("login_url", "https://auth.uber.com/login"),
    )
