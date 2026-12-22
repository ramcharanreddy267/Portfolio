"""Generate static reader pages. Run from the repo root with PyMuPDF and Pillow installed."""
from pathlib import Path
import fitz
from PIL import Image

for stem, key in [('UltraTech', 'merger'), ('Persistent', 'valuation'), ('Asian', 'paints')]:
    target = Path('projects/reports') / key
    target.mkdir(parents=True, exist_ok=True)
    with fitz.open(next(Path('_reports').glob(stem+'*.pdf'))) as pdf:
        for n, page in enumerate(pdf, 1):
            scale = 1920 / page.rect.width
            pix = page.get_pixmap(matrix=fitz.Matrix(scale, scale), alpha=False)
            image = Image.frombytes('RGB', (pix.width, pix.height), pix.samples)
            image.save(target / f'{n}.webp', quality=89, method=4)
            (target / f'{n}.txt').write_text(page.get_text(sort=True), encoding='utf8')
        print(stem, len(pdf), 'pages')
