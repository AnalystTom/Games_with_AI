"""Make both new start buttons out of game captures, never painted screenshots.
Run test-night.mjs and test-exhibition.mjs, then use this script from project root.
"""
from pathlib import Path
import os
from PIL import Image, ImageEnhance, ImageOps

base = Path('london')
for name, path, frame in [
    ('night', os.environ.get('NIGHT', 'nightTest'), 'lift'),
    ('crystal', os.environ.get('HALL', 'hallTest'), 'glass'),
    ('drive', os.environ.get('DRIVE', 'motor'), os.environ.get('MOTOR_FRAME', 'drive-westminster')),
]:
    if os.environ.get('KEEP_HALL') and name == 'crystal':
        continue
    with Image.open(base / 'work' / path / (frame + '.jpg')) as source:
        image = ImageOps.fit(source, (510, 287), Image.Resampling.LANCZOS)
        image = ImageEnhance.Contrast(image).enhance(1.045)
        image = ImageEnhance.Color(image).enhance(1.082)
        image.save(base / 'assets' / ('view-' + name + '.webp'), quality=84, method=6)

# Character art is also a photo from the 3D game (tools/portraits.mjs).
for person in ['local', 'queen', 'freddie', 'amy', 'will', 'charlie']:
    folder = base / 'work' / os.environ.get('PORTRAITS', 'portraits')
    with Image.open(folder / (person + '.jpg')) as source:
        image = ImageOps.fit(source, (284, 326), Image.Resampling.LANCZOS)
        image = ImageEnhance.Brightness(image).enhance(1.11)
        image = ImageEnhance.Contrast(image).enhance(1.078)
        image.save(base / 'assets' / ('player-' + person + '.webp'), quality=86, method=6)
