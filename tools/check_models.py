"""Compare the browser calculators with exported Excel cells. Requires Node.js."""
from pathlib import Path
from math import isclose
from subprocess import check_output
import json



projects = Path(__file__).resolve().parents[1] / 'projects'
checks = []


def workbook(name):
    tables = json.loads((projects / 'tables' / (name + '.json')).read_text())
    cells = {}
    for table in tables:
        for row in table['rows']:
            for entry in row:
                if entry:
                    cells.setdefault(table['sheet'], {})[entry['cell']] = entry['value']
    return cells


def compare(sheet, cell, expression):
    checks.append((cell, sheet[cell], expression))


deal = workbook('merger')
compare(deal['Earnings'], 'B16', 'annualSynergies')
for i, column in enumerate('BCE'):
    for row, field in [(32, 'eps'), (33, 'impact')]:
        compare(deal['Earnings'], f'{column}{row}', f'merger(annualSynergies,1)[{i}].{field}')
for column in 'DEF':
    weight = deal['Model'][column + '45']
    for row, year in [(47, 0), (96, 2)]:
        compare(deal['Model'], f'{column}{row}', f'merger(annualSynergies,{weight})[{year}].impact')

valuation = workbook('valuation')
compare(valuation['Capital'], 'B18', 'baseWacc')
compare(valuation['DCF'], 'B30', 'dcf(baseWacc,.05)')
for row in range(4, 9):
    for col in 'CDEFG':
        growth = valuation['Sensitivity'][col + '3']
        compare(valuation['Sensitivity'], f'{col}{row}', f'dcf(baseWacc+({row}-6)/100,{growth})')

paints = workbook('paints')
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
