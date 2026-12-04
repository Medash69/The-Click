"""Cut original museum image atlases and encode two budgeted WebP sizes."""

import argparse
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageOps


IMAGE_ROOT = Path(__file__).resolve().parents[1] / 'public' / 'images'
TRANSFER_OVERHEAD = 400
LOW_BUDGET = 6 * 1024
PRODUCT_BUDGET = 24 * 1024
HERO_BUDGET = 112 * 1024
PRODUCT_SIZES = ((504, 336), (468, 312), (432, 288), (384, 256))
PRODUCT_LOW_SIZES = ((240, 160), (210, 140), (192, 128), (180, 120))

# Seams measured in the original 1254 px square atlases. Each row reads left to right.
ATLASES = (
    ((0, 418, 836, 1254), (
        'solar-energy', 'smart-batteries', 'smart-grid',
        'smart-cars', 'future-trains', 'public-transportation',
    )),
    ((0, 417, 835, 1254), (
        'smart-farming', 'smart-irrigation', 'clean-water',
        'smart-buildings', 'smart-recycling', 'smart-lighting',
    )),
    ((0, 392, 817, 1254), (
        'smart-communication', 'agentic-ai', 'physical-ai',
        'smart-textiles', 'sustainable-cosmetics', 'smart-healthcare',
    )),
)


def save_webp(image, path, sizes, budget, minimum_quality):
    for size in sizes:
        frame = ImageOps.fit(image, size, method=Image.Resampling.LANCZOS)
        result = None
        lower, upper = minimum_quality, 89
        while lower <= upper:
            quality = (lower + upper) // 2
            output = BytesIO()
            frame.save(output, format='WEBP', quality=quality, method=6)
            if output.tell() + TRANSFER_OVERHEAD <= budget:
                result = output.getvalue()
                lower = quality + 1
            else:
                upper = quality - 1
        if result is not None:
            path.write_bytes(result)
            return
    raise ValueError(f'{path.name} did not fit the {budget}-byte transfer budget')


def crop_products(path, rows, slugs):
    with Image.open(path) as atlas:
        image = atlas.convert('RGB')
    if image.size != (1254, 1254):
        raise ValueError(f'{path.name} has dimensions {image.size}, expected a 1254 px square atlas')

    for index, slug in enumerate(slugs):
        row, column = divmod(index, 2)
        # Keep the cut clear of blended edge pixels between neighbouring panels.
        left, right = column * 627 + 4, (column + 1) * 627 - 4
        product = image.crop((left, rows[row] + 4, right, rows[row + 1] - 4))
        save_webp(product, IMAGE_ROOT / 'products' / f'{slug}.webp', PRODUCT_SIZES, PRODUCT_BUDGET, 33)
        save_webp(product, IMAGE_ROOT / 'products' / f'{slug}-low.webp', PRODUCT_LOW_SIZES, LOW_BUDGET, 32)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('hero', type=Path)
    parser.add_argument('energy_mobility_atlas', type=Path)
    parser.add_argument('agriculture_habitat_atlas', type=Path)
    parser.add_argument('technology_humanity_atlas', type=Path)
    args = parser.parse_args()

    (IMAGE_ROOT / 'products').mkdir(parents=True, exist_ok=True)
    with Image.open(args.hero) as source:
        hero = source.convert('RGB')
    save_webp(hero, IMAGE_ROOT / 'hero-gallery.webp', ((1500, 750), (1440, 720), (1360, 680)), HERO_BUDGET, 40)
    save_webp(hero, IMAGE_ROOT / 'hero-gallery-low.webp', ((320, 160), (300, 150), (276, 138)), LOW_BUDGET, 31)

    sources = (args.energy_mobility_atlas, args.agriculture_habitat_atlas, args.technology_humanity_atlas)
    for path, (rows, slugs) in zip(sources, ATLASES, strict=True):
        crop_products(path, rows, slugs)


if __name__ == '__main__':
    main()
