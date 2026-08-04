#!/usr/bin/env python3
"""Thin wrapper so you can run `python run.py --from 2024-01-01 --to 2025-01-01`
from this directory without installing the package."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent / "src"))

from uber_invoice_extractor.cli import main  # noqa: E402

if __name__ == "__main__":
    raise SystemExit(main())
