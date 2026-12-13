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

1. Recalculate and save the workbook in Excel so formula results are cached.
   Replace the matching file in `projects/` using the same name and case.
2. From the repository root, run the following with Python 3 in a virtual
   environment. Only preview generation requires openpyxl.

   ```sh
   python3 -m pip install 'openpyxl>=3.1,<4'
   python3 tools/previews.py
   ```

3. Compare the generated tables with Excel, especially after changing sheet
   names, layouts or formats. Update the selected sheets in `MODELS` and the
   Persistent Systems unit rules in `formatted()` if the relevant rows moved.
   Check that the project text still matches the model. Commit the workbook
   and its regenerated `projects/previews/*.json` together.

The generator reads saved values without recalculating or saving workbooks.
It exports selected rows, horizontal merges, column proportions, basic cell
styles and number formats. It skips empty rows and embedded charts. Some
Persistent Systems cells use Excel General format, so the preview displays
their units using worksheet headers and rounds to two decimal places.
Download Excel for formulas, charts, sources and full precision.

### Add a project

Add the workbook to `projects/` and map its filename without the extension to
an ordered list of worksheet names in `tools/previews.py`. The first sheet
opens by default. Run the generator above. Copy a featured article in
`index.html` and a corresponding detail page in `projects/`. Update the text,
page metadata, accessible labels, links and both `data-model` attributes
to match the new workbook stem. Keep paths relative for GitHub Pages.
Test both pages using the local server, including keyboard controls, mobile
scrolling, the Excel download and the link back to Projects.
