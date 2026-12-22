# Patlola Ramcharan Reddy — Finance Portfolio

A responsive personal portfolio for a B.Com (Hons.) Banking & Finance student,
interested in financial markets, business analysis, valuation and corporate
transactions.

The homepage links to three case studies. Each has a PDF, an Excel model,
an interactive chart and a read-only worksheet viewer. The site uses static
files, local fonts and relative URLs. No build or runtime dependencies are
required. The forecasts reflect student research and model assumptions.

## Local preview

```bash
python3 -m http.server 4173
```

Open `http://localhost:4173`.

## GitHub Pages

The site is published at:

https://ramcharanreddy267.github.io/Portfolio/

GitHub Pages should use the `main` branch and `/ (root)` folder.

## Finance projects

Each case study lives in `projects/` beside its workbook and PDF. Legacy
`*-workbook.html` links open the worksheet viewer on the relevant page.
The chart calculations live in `projects/models.js`. The controls in
`projects/scenario.js` preserve the workbook's unrounded base inputs.

- UltraTech uses Model's stock and new debt mix for ordinary consideration.
  The synergy control changes annual pre-tax benefits before the ramp.
- Persistent varies WACC and growth using the Sensitivity worksheet.
- Asian Paints varies second-half FY27 sales growth and full-year margin on
  net sales. Direct costs absorb the margin change. Later years keep their
  own assumptions. The saved worksheet images always show the base case.

### Check the models

With Node.js, Python 3.10+ and openpyxl installed, run
`python3 tools/check_models.py` from the root. The script checks the formulas
against cached workbook outputs, including sensitivity cells. After replacing
a workbook, review the report, card, case study, JavaScript inputs, ranges and
tests together. Reset each slider and check the display against Excel.

### Replace a workbook and refresh the previews

1. Recalculate and save the model in Excel. Replace the matching file in
   `projects/` with the same filename and case.
2. Install LibreOffice Calc with the `soffice` command available. Use the
   original fonts where licensed, or Carlito and Liberation Sans as substitutes.
   In a Python virtual environment run these commands from the repository root.

   ```sh
   python3 -m pip install openpyxl pymupdf Pillow lxml
   python3 tools/previews.py
   ```

3. Inspect the lossless WebP renders under `projects/previews/` against Excel.
   Check labels, cached figures, charts, heatmaps and number formats. Calc may
   recalculate formulas, display General numbers differently or substitute fonts.
   The generator exports one page per sheet at 216 dpi. It uses temporary
   copies to accommodate overflowing labels in Model, Overview and Funding.
   Check those cell addresses if the layouts change. Every worksheet is public.
4. Commit the workbook, JSON manifest and rendered images together. Update
   the viewer script query version in the detail pages to refresh browser
   caches. Remove obsolete images if sheets were removed.

### Assets

DM Sans and Newsreader are self-hosted with their licenses in `assets/`.
The skyline and sector illustrations are decorative. The chart data comes
from the Excel models.
