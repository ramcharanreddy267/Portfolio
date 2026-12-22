"""Export selected base-case tables and formulas from an external directory of saved models."""
import json
from pathlib import Path
import sys
from openpyxl import load_workbook

source = Path(sys.argv[1])
destination = Path('projects/tables')
destination.mkdir(exist_ok=True)
# Each entry names the source sheet, label, first row (headings), last row and columns.
plans = {
    'merger': ('UltraTech', [
        ('Summary', 'EPS summary', 2, 8, 'ABCDEF'),
        ('Terms', 'Transaction terms', 2, 26, 'ABC'),
        ('Allocation', 'Purchase allocation', 2, 35, 'ABC'),
        ('Earnings', 'Operating assumptions', 2, 16, 'ABC'),
        ('Earnings', 'Earnings bridge', 17, 35, 'ABCDEF'),
        ('Funding', 'Funding scenarios', 4, 19, 'ABCDEF'),
        ('Model', 'Year 1 · offer price vs stock', 45, 48, 'CDEF'),
        ('Model', 'Run rate · offer price vs stock', 94, 97, 'CDEF'),
    ]),
    'valuation': ('Persistent', [
        ('Summary', 'Valuation summary', 2, 8, 'ABCDEF'),
        ('Capital', 'Cost of capital', 2, 22, 'ABC'),
        ('DCF', 'Discounted cash flows', 2, 19, 'ABCDEFG'),
        ('DCF', 'Equity bridge', 21, 31, 'AB'),
        ('Comparable Companies', 'Listed peers', 2, 16, 'ABCDEFG'),
        ('Precedent Transactions', 'Precedent transactions', 2, 12, 'ABCDEFG'),
        ('Sensitivity', 'WACC vs growth', 3, 8, 'BCDEFG'),
        ('Sensitivity', 'FY31 EBIT margin', 11, 12, 'ACDEFG'),
    ]),
    'paints': ('Asian', [
        ('Overview', 'Overview', 4, 22, 'ABCDEFGH'),
        ('Income', 'Income statement', 3, 23, 'ABCDEFGH'),
        ('Balance', 'Balance sheet', 3, 56, 'ABCDEFGH'),
        ('Cash', 'Cash flow statement', 2, 46, 'ABCDEFGH'),
        ('Drivers', 'Forecast drivers', 2, 34, 'ABCDEFGH'),
        ('Detail', 'Income detail', 2, 35, 'ABCDEFGH'),
    ])
}

for key, (prefix, plan) in plans.items():
    path = next(source.glob(prefix + '*.xlsx'))
    values = load_workbook(path, data_only=True)
    formulas = load_workbook(path)
    tables = []
    for sheet, title, start, end, columns in plan:
        rows = []
        for number in range(start, end+1):
            row = []
            for col in columns:
                addr = col + str(number)
                cell = values[sheet][addr]
                formula = formulas[sheet][addr]
                value = cell.value
                fmt = '%' if '%' in cell.number_format else ''
                if sheet == 'Model' and number == start and col == 'C':
                    value = 'Offer ₹ / stock'
                if sheet == 'Sensitivity' and number == 3 and col == 'B':
                    value = 'WACC / growth'
                if sheet == 'DCF' and addr == 'B21':
                    value = 'Value'
                if sheet == 'Summary' and key == 'valuation' and col == 'F' and number>start:
                    fmt = '%'
                if sheet == 'Model' and col != 'C':
                    fmt = '%'
                if number == start and sheet == 'Sensitivity' and col != columns[0]:
                    fmt = '%'
                if sheet == 'Sensitivity' and col == 'B' and number != start:
                    fmt = '%'
                if value is None:
                    row.append(None)
                    continue
                entry = {'cell':addr, 'value':value}
                if fmt:
                    entry['unit'] = fmt
                if formula.data_type == 'f' and number != start:
                    entry['formula'] = formula.value
                row.append(entry)
            if any(row):
                rows.append(row)
        tables.append(dict(title=title, sheet=sheet, rows=rows))
    (destination / (key+'.json')).write_text(json.dumps(tables, ensure_ascii=False, indent=1)+'\n')
