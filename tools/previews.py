"""Export each Excel sheet via LibreOffice Calc without saving the originals."""
import json
import subprocess
from copy import deepcopy
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile

import fitz
from lxml import etree as xml
from openpyxl import load_workbook
from PIL import Image

ROOT = Path(__file__).resolve().parents[1] / "projects"
OUT = ROOT / "previews"
NS = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"


def render_copy(path, temp):
    # Preserve charts, formula caches and conditional rules in the OOXML package.
    with ZipFile(path) as src, ZipFile(temp / path.name, "w") as dest:
        styles = xml.fromstring(src.read("xl/styles.xml"))
        fonts = styles.find(NS + "fonts")
        formats = styles.find(NS + "cellXfs")
        changes = {}
        for index, sheet in enumerate(load_workbook(path, read_only=True).sheetnames, 1):
            key = f"xl/worksheets/sheet{index}.xml"
            tree = xml.fromstring(src.read(key))
            if path.stem == "UltraTech_Kesoram_WSP" and sheet == "Model":
                # Extend the export area to include the notes spilling beyond I.
                last = tree.find(f'.//{NS}row[@r="97"]')
                if last is not None and last.find(f'.//{NS}c[@r="M97"]') is None:
                    cell = xml.SubElement(last, NS + "c", r="M97", t="inlineStr")
                    xml.SubElement(xml.SubElement(cell, NS + "is"), NS + "t").text = " "
            if (path.stem, sheet) in {("Asian_Paints_Revised", "Overview"),
                                      ("UltraTech_Kesoram_WSP", "Funding")}:
                # Substitute fonts otherwise clip one label or omit the rupee glyph.
                address = "A16" if sheet == "Overview" else "A2"
                cell = tree.find(f'.//{NS}c[@r="{address}"]')
                style = deepcopy(formats[int(cell.get("s"))])
                if sheet == "Overview":
                    style.find(NS + "alignment").set("shrinkToFit", "1")
                else:
                    font = deepcopy(fonts[int(style.get("fontId"))])
                    font.find(NS + "name").set("val", "Carlito")
                    style.set("fontId", str(len(fonts)))
                    fonts.append(font)
                    fonts.set("count", str(len(fonts)))
                cell.set("s", str(len(formats)))
                formats.append(style)
                formats.set("count", str(len(formats)))
            changes[key] = xml.tostring(tree)
        changes["xl/styles.xml"] = xml.tostring(styles)
        for item in src.infolist():
            dest.writestr(item, changes.get(item.filename, src.read(item)))


def render(path, temp):
    render_copy(path, temp)
    subprocess.run([
        "soffice", "-env:UserInstallation=" + (temp / "profile").as_uri(),
        "--headless", "--convert-to",
        'pdf:calc_pdf_Export:{"SinglePageSheets":{"type":"boolean","value":"true"}}',
        "--outdir", str(temp), str(temp / path.name)
    ], check=True)
    export(path, temp)


def verify_sensitivity(sheet, page, image):
    """Compare rendered cells with the workbook's min/base/max colour scales."""
    for region in sheet.conditional_formatting:
        rule = sheet.conditional_formatting[region][0].colorScale
        colors = [bytes.fromhex(color.rgb[-6:]) for color in rule.color]
        cells = [c for row in sheet[str(region.sqref)] for c in row]
        values = [c.value for c in cells]
        base = sheet[rule.cfvo[1].val.replace("$", "")].value
        for cell in cells:
            value = cell.value
            if value <= base:
                low, high, start, end = min(values), base, colors[0], colors[1]
            else:
                low, high, start, end = base, max(values), colors[1], colors[2]
            fraction = (value - low) / (high - low)
            expected = [round(a + (b - a) * fraction) for a, b in zip(start, end)]
            # The two grids repeat the base case. Sample next to the printed value.
            matches = page.search_for(f"{value:,.2f}")
            rect = matches[-1 if cell.row == 12 else 0]
            pixel = image.getpixel((round((rect.x0 - 4) * 3), round((rect.y0 + rect.y1) * 1.5)))
            if any(abs(a - b) > 1 for a, b in zip(pixel, expected)):
                raise ValueError(f"Check conditional formatting at {cell.coordinate}")


def export(path, temp):
    workbook = load_workbook(path, data_only=True)
    with fitz.open(temp / (path.stem + ".pdf")) as pdf:
        if len(pdf) != len(workbook.sheetnames):
            raise ValueError(f"Unexpected page count in {path}")
        manifest = {}
        for page, sheet in zip(pdf, workbook):
            pixels = page.get_pixmap(matrix=fitz.Matrix(3, 3))
            image = Image.frombytes("RGB", (pixels.width, pixels.height), pixels.samples)
            if path.stem == "Persistent_Systems_Project_2_Expanded" and sheet.title == "Sensitivity":
                verify_sensitivity(sheet, page, image)
            name = f"{path.stem}-{page.number + 1}.webp"
            image.save(OUT / name, lossless=True, method=4)
            manifest[sheet.title] = name
        (OUT / (path.stem + ".json")).write_text(json.dumps(manifest, indent=2) + "\n")


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    with TemporaryDirectory() as directory:
        for path in sorted(ROOT.glob("*.xlsx")):
            render(path, Path(directory))
