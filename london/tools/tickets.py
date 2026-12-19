"""Rebuild the four walk selector thumbnails from actual browser test frames.

Use SHOOT=walk-qa node london/tools/test-walks.mjs before running this tool.
Only used for the menus; the game always draws its own city at runtime.
"""
from pathlib import Path
import os
from PIL import Image, ImageEnhance, ImageOps

base = Path('london')
shots = base / 'work' / os.getenv('SHOOT', 'walk-qa')
for stop in ('oxford', 'kings', 'old', 'hill'):
    with Image.open(shots / f'{stop}-0.jpg') as source:
        image = ImageOps.fit(source, (562, 354), Image.Resampling.LANCZOS)
        image = ImageEnhance.Color(image).enhance(1.06)
        image.save(base / 'assets' / f'view-{stop}.webp', quality=83, method=6)
