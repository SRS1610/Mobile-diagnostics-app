"""Build the output .xlsx: a Trips sheet and a Summary sheet."""

from __future__ import annotations

import re
from collections import defaultdict
from pathlib import Path

from openpyxl import Workbook
from openpyxl.chart import BarChart, Reference
from openpyxl.styles import Font
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.worksheet import Worksheet

from .models import Trip

_AMOUNT_RE = re.compile(r"-?\d[\d,]*\.?\d*")


def _parse_amount(value: str) -> float:
    if not value:
        return 0.0
    match = _AMOUNT_RE.search(value.replace(",", ""))
    if not match:
        return 0.0
    try:
        return float(match.group())
    except ValueError:
        return 0.0


def _autofit_columns(ws: Worksheet, headers: list[str]) -> None:
    widths = [len(h) for h in headers]
    for row in ws.iter_rows(min_row=2):
        for cell in row:
            if cell.value is None:
                continue
            idx = cell.column - 1
            widths[idx] = max(widths[idx], len(str(cell.value)))
    for idx, width in enumerate(widths, start=1):
        ws.column_dimensions[get_column_letter(idx)].width = min(width + 2, 60)


def _write_trips_sheet(wb: Workbook, trips: list[Trip]) -> None:
    ws = wb.active
    ws.title = "Trips"
    headers = Trip.excel_columns()
    ws.append(headers)
    for cell in ws[1]:
        cell.font = Font(bold=True)
    ws.freeze_panes = "A2"

    trips_sorted = sorted(trips, key=lambda t: t.date, reverse=True)
    for trip in trips_sorted:
        ws.append(trip.as_row())

    ws.auto_filter.ref = ws.dimensions
    _autofit_columns(ws, headers)


def _write_summary_sheet(wb: Workbook, trips: list[Trip]) -> None:
    ws = wb.create_sheet("Summary")

    completed = [t for t in trips if t.status == "completed"]
    cancelled = [t for t in trips if t.status == "cancelled"]
    total_spend = sum(_parse_amount(t.total) for t in completed)

    ws.append(["Metric", "Value"])
    ws["A1"].font = Font(bold=True)
    ws["B1"].font = Font(bold=True)
    ws.append(["Total trips", len(trips)])
    ws.append(["Completed trips", len(completed)])
    ws.append(["Cancelled trips", len(cancelled)])
    ws.append(["Total spend", round(total_spend, 2)])
    ws.append([])

    by_month: dict[str, list[float]] = defaultdict(list)
    for t in completed:
        month_key = t.date[:7] if t.date else "unknown"
        by_month[month_key].append(_parse_amount(t.total))

    start_row = ws.max_row + 1
    ws.append(["Month", "Trip Count", "Spend"])
    ws.cell(row=start_row, column=1).font = Font(bold=True)
    ws.cell(row=start_row, column=2).font = Font(bold=True)
    ws.cell(row=start_row, column=3).font = Font(bold=True)

    for month in sorted(by_month):
        amounts = by_month[month]
        ws.append([month, len(amounts), round(sum(amounts), 2)])

    end_row = ws.max_row

    if end_row > start_row:
        chart = BarChart()
        chart.title = "Spend by month"
        chart.y_axis.title = "Spend"
        chart.x_axis.title = "Month"
        data = Reference(ws, min_col=3, min_row=start_row, max_row=end_row)
        categories = Reference(ws, min_col=1, min_row=start_row + 1, max_row=end_row)
        chart.add_data(data, titles_from_data=True)
        chart.set_categories(categories)
        ws.add_chart(chart, f"E{start_row}")

    _autofit_columns(ws, ["Metric", "Value", ""])


def write_workbook(trips: list[Trip], output_path: Path) -> None:
    wb = Workbook()
    _write_trips_sheet(wb, trips)
    _write_summary_sheet(wb, trips)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    wb.save(str(output_path))
