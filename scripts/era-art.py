"""Package the six original 5-column × 3-row exhibition contact sheets."""

from io import BytesIO
from pathlib import Path
import sys

from PIL import Image, ImageOps

SUBJECTS = (
    ('solar-energy', 'smart-batteries', 'smart-grid'),
    ('smart-cars', 'future-trains', 'public-transportation'),
    ('smart-farming', 'smart-irrigation', 'clean-water'),
    ('smart-buildings', 'smart-recycling', 'smart-lighting'),
    ('smart-communication', 'agentic-ai', 'physical-ai'),
    ('smart-textiles', 'sustainable-cosmetics', 'smart-healthcare'),
)
YEARS = (2006, 2016, 2026, 2036, 2046)


def save(image, output, size, max_bytes):
    for scale in (1, .88, .75, .6):
        picture = ImageOps.fit(image, (round(size[0] * scale), round(size[1] * scale)), Image.Resampling.LANCZOS)
        for quality in range(79, 18, -5):
            stream = BytesIO()
            picture.save(stream, format='WEBP', quality=quality, method=6)
            if stream.tell() + 400 <= max_bytes:
                output.write_bytes(stream.getvalue())
                return
    raise ValueError(f'Asset exceeds budget: {output}')


def main(sheets):
    if len(sheets) != len(SUBJECTS):
        raise SystemExit('Supply six sheets: energy mobility agriculture habitat technology humanity')
    output = Path('public/images/eras')
    output.mkdir(parents=True, exist_ok=True)
    for sheet, subjects in zip(sheets, SUBJECTS):
        if sheet == '-':
            continue
        image = Image.open(sheet).convert('RGB')
        for row, slug in enumerate(subjects):
            for column, year in enumerate(YEARS):
                left = round(column * image.width / 5) + 4
                top = round(row * image.height / 3) + 4
                right = round((column + 1) * image.width / 5) - 4
                bottom = round((row + 1) * image.height / 3) - 4
                cell = image.crop((left, top, right, bottom))
                save(cell, output / f'{slug}-{year}.webp', (320, 240), 8704)
                save(cell, output / f'{slug}-{year}-low.webp', (192, 144), 4096)


if __name__ == '__main__':
    main(sys.argv[1:])
