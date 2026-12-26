# Finance portfolio · Patlola Ramcharan Reddy

A static, project-first site for GitHub Pages. The main branch publishes from
the repository root. Run `python3 -m http.server 4173` to preview locally.

## Case studies

The original reports in `_reports/` are excluded from the Pages build.
Run `python3 tools/render_reports.py` with PyMuPDF and Pillow to prepare
WebP pages and text for the custom reader. Review page counts and controls
in the matching HTML files after replacing a report.

Keep Excel input files outside the repository. With openpyxl installed, run
`python3 tools/export_tables.py /path/to/models` to update the base-case
tables and formula references in `projects/tables/`. Each case uses one
saved summary for its comparison chart. The scenario controls and interactive
sensitivity tables use the unrounded inputs in `projects/models.js` and
`projects/scenario.js`. Use Python 3.10+ and Node.js to check the calculations
with `python3 tools/check_models.py`. Review all assumptions, output formatting,
text and charts before publishing a new version.

The public site contains research for educational use. The spreadsheet
tables are base cases. Visitor scenarios do not change those saved values.

The site self-hosts three WOFF2 families in `assets/` alongside their licences.
[General Sans Semibold](https://www.fontshare.com/fonts/general-sans) is the original Fontshare webfont for this site. [Manrope](https://github.com/google/fonts/tree/main/ofl/manrope) and [Geist Mono](https://github.com/google/fonts/tree/main/ofl/geistmono) are variable fonts from Google Fonts, compressed to WOFF2 using FontTools. The currency effect uses a separate symbol font.
