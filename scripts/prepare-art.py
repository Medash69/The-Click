"""Build bounded local WebP variants from two original museum illustrations."""

from io import BytesIO
from pathlib import Path
import sys

from PIL import Image, ImageOps


def save_bounded(image, path, size, limit):
    frame = ImageOps.fit(image.convert('RGB'), size, method=Image.Resampling.LANCZOS)
    for quality in range(88, 8, -3):
        output = BytesIO()
        frame.save(output, format='WEBP', quality=quality, method=6)
        if output.tell() + 400 <= limit:
            path.write_bytes(output.getvalue())
            return
    raise ValueError(f'Could not fit {path.name} under {limit} bytes')


def prepare(portal_source, collection_source):
    root = Path(__file__).resolve().parents[1] / 'public' / 'images'
    root.mkdir(parents=True, exist_ok=True)
    portal = Image.open(portal_source)
    save_bounded(portal, root / 'portal.webp', (1530, 960), 114688)
    save_bounded(portal, root / 'portal-low.webp', (320, 200), 6144)
    rooms = Image.open(collection_source)
    names = ('energy', 'mobility', 'agriculture', 'habitat', 'technology', 'humanity')
    for index, name in enumerate(names):
        column, row = index % 3, index // 3
        x, y = rooms.width / 3, rooms.height / 2
        room = rooms.crop((round(column * x) + 3, round(row * y) + 3, round((column + 1) * x) - 3, round((row + 1) * y) - 3))
        save_bounded(room, root / f'{name}.webp', (510, 322), 24576)
        save_bounded(room, root / f'{name}-low.webp', (245, 155), 6144)


if __name__ == '__main__':
    prepare(*sys.argv[1:])
