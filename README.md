# Patlola Ramcharan Reddy — Finance Portfolio

A responsive personal portfolio for a B.Com (Hons.) Banking & Finance student,
interested in financial markets, business analysis, valuation and corporate
transactions.

The site uses a single-page editorial layout with responsive navigation,
project detail pages, read-only workbook previews, direct Excel downloads,
profile details and reduced-motion support. Model outputs and forecasts reflect
the assumptions in their workbooks and are not investment recommendations.

## Local preview

```bash
python3 -m http.server 4173
```

Open `http://localhost:4173`.

## GitHub Pages

The site is published at:

https://ramcharanreddy267.github.io/Portfolio/

GitHub Pages should use the `main` branch and `/ (root)` folder.

## Résumé

Upload the real PDF as `assets/resume.pdf` in the repository root (create
`assets/` if needed). Both links check for a PDF on each click. A missing
file triggers a temporary notice. No HTML edits are required after upload.

## Finance projects

Each featured project has a detail page and an original Excel workbook in
`projects/`. The former `*-workbook.html` links open the viewer on the detail
page. The homepage and detail pages share `projects/viewer.js` and
`projects/viewer.css`. The site serves static files and needs no runtime build.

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
   the viewer script query version in the homepage and detail pages to refresh
   browser caches. Remove obsolete images if sheets were removed.

### Add a project

Add the workbook to `projects/` and run the generator above. The first
sheet opens by default unless the workbook has a Sensitivity sheet, which
takes priority. Copy a featured article in
`index.html` and a corresponding detail page in `projects/`. Update the text,
page metadata, accessible labels, links and both `data-model` attributes
to match the new workbook stem. Keep paths relative for GitHub Pages.
Test both pages using the local server, including keyboard controls, mobile
scrolling, the Excel download and the link back to Projects.
