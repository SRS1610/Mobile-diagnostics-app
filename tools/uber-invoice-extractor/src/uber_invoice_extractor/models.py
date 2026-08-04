"""Data model for a single extracted trip."""

from __future__ import annotations

from dataclasses import dataclass, field, fields


@dataclass
class Trip:
    trip_id: str
    detail_url: str = ""
    date: str = ""
    time: str = ""
    status: str = "unknown"  # completed | cancelled | unknown
    pickup_address: str = ""
    dropoff_address: str = ""
    base_fare: str = ""
    surge: str = ""
    fees: str = ""
    tip: str = ""
    taxes: str = ""
    total: str = ""
    payment_method: str = ""
    driver_name: str = ""
    vehicle_type: str = ""
    invoice_pdf: str = ""
    raw_fare_lines: str = ""  # semicolon-joined "label: value" pairs, for anything we
    # couldn't confidently bucket into base_fare/surge/fees/tip/taxes/total.
    extraction_notes: str = field(default="")

    @staticmethod
    def excel_columns() -> list[str]:
        # Explicit, ordered column list -> this is what actually lands in the
        # spreadsheet header row. Kept separate from dataclass field order so we
        # can reorder/rename columns without touching extraction code.
        return [
            "Trip ID",
            "Date",
            "Time",
            "Status",
            "Pickup Address",
            "Dropoff Address",
            "Base Fare",
            "Surge",
            "Fees",
            "Tip",
            "Taxes",
            "Total",
            "Payment Method",
            "Driver Name",
            "Vehicle Type",
            "Invoice PDF",
            "Notes",
        ]

    def as_row(self) -> list[str]:
        return [
            self.trip_id,
            self.date,
            self.time,
            self.status,
            self.pickup_address,
            self.dropoff_address,
            self.base_fare,
            self.surge,
            self.fees,
            self.tip,
            self.taxes,
            self.total,
            self.payment_method,
            self.driver_name,
            self.vehicle_type,
            self.invoice_pdf,
            self.extraction_notes,
        ]

    def to_dict(self) -> dict:
        return {f.name: getattr(self, f.name) for f in fields(self)}

    @classmethod
    def from_dict(cls, data: dict) -> "Trip":
        known = {f.name for f in fields(cls)}
        return cls(**{k: v for k, v in data.items() if k in known})
