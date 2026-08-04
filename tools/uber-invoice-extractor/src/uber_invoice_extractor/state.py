"""Resumable progress store.

Every successfully-extracted trip is appended here and flushed to disk
immediately, so a crash/Ctrl-C mid-run only ever loses the trip currently in
flight - a restart skips everything already recorded and picks up where it
left off.
"""

from __future__ import annotations

import json
from pathlib import Path

from .models import Trip


class ProgressStore:
    def __init__(self, state_file: Path):
        self.state_file = state_file
        self.trips: dict[str, Trip] = {}
        self._load()

    def _load(self) -> None:
        if not self.state_file.exists():
            return
        try:
            raw = json.loads(self.state_file.read_text())
        except json.JSONDecodeError:
            return
        for trip_id, data in raw.get("trips", {}).items():
            self.trips[trip_id] = Trip.from_dict(data)

    def has(self, trip_id: str) -> bool:
        return trip_id in self.trips

    def add(self, trip: Trip) -> None:
        self.trips[trip.trip_id] = trip
        self.flush()

    def flush(self) -> None:
        self.state_file.parent.mkdir(parents=True, exist_ok=True)
        payload = {"trips": {tid: t.to_dict() for tid, t in self.trips.items()}}
        tmp_path = self.state_file.with_suffix(".tmp")
        tmp_path.write_text(json.dumps(payload, indent=2, default=str))
        tmp_path.replace(self.state_file)

    def all_trips(self) -> list[Trip]:
        return list(self.trips.values())

    def count(self) -> int:
        return len(self.trips)
