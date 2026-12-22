"""Compare the browser calculators with saved Excel values. Requires Node.js and openpyxl."""
from pathlib import Path
from math import isclose
from subprocess import check_output
import json

from openpyxl import load_workbook

projects = Path(__file__).resolve().parents[1] / 'projects'
checks = []


def workbook(prefix):
    return load_workbook(next(projects.glob(prefix + '*.xlsx')), data_only=True)


def compare(sheet, cell, expression):
    checks.append((sheet.title + '!' + cell, sheet[cell].value, expression))


deal = workbook('UltraTech')
compare(deal['Earnings'], 'B16', 'annualSynergies')
for i, column in enumerate('BCE'):
    for row, field in [(32, 'eps'), (33, 'impact')]:
        compare(deal['Earnings'], f'{column}{row}', f'merger(annualSynergies,1)[{i}].{field}')
for column in 'DEF':
    weight = deal['Model'][column + '45'].value
    for row, year in [(47, 0), (96, 2)]:
        compare(deal['Model'], f'{column}{row}', f'merger(annualSynergies,{weight})[{year}].impact')

valuation = workbook('Persistent')
compare(valuation['Capital'], 'B18', 'baseWacc')
compare(valuation['DCF'], 'B30', 'dcf(baseWacc,.05)')
for row in range(4, 9):
    for col in 'CDEFG':
        growth = valuation['Sensitivity'][col + '3'].value
        compare(valuation['Sensitivity'], f'{col}{row}', f'dcf(baseWacc+({row}-6)/100,{growth})')

paints = workbook('Asian')
for i, col in enumerate('DEFGH'):
    for row, field in [(6, 'sales'), (8, 'revenue'), (9, 'ebitda'), (10, 'margin')]:
        compare(paints['Overview'], f'{col}{row}', f'paints(.10,baseMargin)[{i}].{field}')

js = (projects / 'models.js').read_text()
expressions = ','.join(expr for _, _, expr in checks)
results = json.loads(check_output(['node', '-e', js + f'\nconsole.log(JSON.stringify([{expressions}]));']))
for (label, expected, expr), result in zip(checks, results, strict=True):
    if not isclose(expected, result, rel_tol=1e-13, abs_tol=1e-13):
        raise ValueError(f'{label} has {expected}, but {expr} returned {result}')
print(f'{len(checks)} calculator values match Excel within floating-point precision.')
