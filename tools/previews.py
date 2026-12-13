"""Export selected worksheet cells using Excel's cached results. Never save the workbook."""
import json
from datetime import datetime
from pathlib import Path

from openpyxl import load_workbook
from openpyxl.cell.cell import MergedCell

ROOT = Path(__file__).resolve().parents[1] / "projects"
MODELS = {
    "UltraTech_Kesoram_WSP": ["Model", "Summary", "Earnings", "Funding"],
    "Persistent_Systems_Project_2_Expanded": ["Summary", "DCF", "Capital", "Sensitivity"],
    "Asian_Paints_Revised": ["Overview", "Income", "Balance", "Cash"],
}


def display(value, fmt):
    if value is None:
        return ""
    if isinstance(value, datetime):
        return value.strftime("%d %b %Y")
    if fmt == "0.0000000":
        return f"{value:.7f}"
    if not isinstance(value, (int, float)) or fmt == "General":
        return str(value)
    if value == 0 and fmt.endswith(';"-"'):
        return "-"
    spec = fmt.split(";")[0]
    if spec == "0.00%":
        result = f"{abs(value):.2%}"
    elif spec == '0.00"x"':
        result = f"{abs(value):.2f}x"
    elif spec == "#,##0.00":
        result = f"{abs(value):,.2f}"
    else:
        raise ValueError(f"Unsupported Excel format {fmt}")
    if value < 0:
        return f"({result})" if ";" in fmt else "-" + result
    return result


def rgb(color):
    if color and color.type == "rgb":
        return "#" + color.rgb[-6:]


def formatted(cell, model):
    # These General cells have units defined by the Persistent worksheet headers.
    fmt = cell.number_format
    if model.startswith("Persistent_Systems") and fmt == "General":
        row, col = cell.row, cell.column
        if cell.parent.title == "Sensitivity" and 4 <= row <= 8 and col == 2:
            fmt = "0.00%"
        elif cell.parent.title == "Summary":
            if 3 <= row <= 8:
                fmt = {2: '0.00"x"', 6: '0.00%'}.get(col, "#,##0.00")
            elif 32 <= row <= 43:
                fmt = '0.00"x"' if col <= 4 else "#,##0.00"
            elif 47 <= row <= 56:
                fmt = '0.00"x"' if col == 4 else "#,##0.00"
    return display(cell.value, fmt)


def export(sheet, formulas, model):
    spans = {r.start_cell.coordinate: r.size["columns"] for r in sheet.merged_cells.ranges}
    widths = [13] * sheet.max_column
    for col in sheet.column_dimensions.values():
        for i in range(col.min, min(col.max, len(widths)) + 1):
            widths[i - 1] = round(col.width, 2)

    # The merger model uses B:I for content. Notes in I extend into blank columns.
    merger = sheet.title == "Model" and model == "UltraTech_Kesoram_WSP"
    if merger:
        widths = widths[1:9]
        widths[-1] = 24

    styles = []
    rows = []
    for row in sheet.rows:
        if not any(c.value is not None for c in formulas[sheet.title][row[0].row]):
            continue
        if merger:
            row = row[1:9]
            # Excel lets long headings spill over adjacent empty cells.
            if row[0].value and not any(c.value is not None for c in row[1:]):
                spans[row[0].coordinate] = len(row)
                row = row[:1]
        cells = []
        for c in row:
            if isinstance(c, MergedCell):
                continue
            if c.data_type == "e" or (c.value is None and formulas[sheet.title][c.coordinate].data_type == "f"):
                raise ValueError(f"Check saved result in {sheet.title}!{c.coordinate}")
            style = {
                "backgroundColor": rgb(c.fill.fgColor) if c.fill.patternType == "solid" else None,
                "color": rgb(c.font.color),
                "fontWeight": "bold" if c.font.bold else "normal",
                "fontStyle": "italic" if c.font.italic else "normal",
                "fontSize": f"{(c.font.sz or 10)/10}em",
                "textAlign": c.alignment.horizontal or ("right" if c.data_type == "n" else "left"),
            }
            style = {k: v for k, v in style.items() if v}
            if style not in styles:
                styles.append(style)
            cells.append([formatted(c, model), spans.get(c.coordinate, 1), styles.index(style)])
        rows.append(cells)
    return dict(widths=widths, styles=styles, rows=rows)


if __name__ == "__main__":
    (ROOT / "previews").mkdir(exist_ok=True)
    for name, sheets in MODELS.items():
        path = ROOT / (name + ".xlsx")
        values = load_workbook(path, data_only=True)
        formulas = load_workbook(path)
        data = {title: export(values[title], formulas, name) for title in sheets}
        (ROOT / "previews" / (name + ".json")).write_text(
            json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8"
        )
