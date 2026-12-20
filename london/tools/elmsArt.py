"""Original botanical etudes, furrowed elm bark and Hyde Park hoggin.
Run from the workspace root with python3 london/tools/elmsArt.py (numpy, scipy, Pillow).
"""
from pathlib import Path
from math import sin, cos, tau, pi
import random
import numpy as np
from scipy.ndimage import map_coordinates, gaussian_filter
from scipy.spatial import cKDTree
from PIL import Image, ImageDraw

DEST = Path(__file__).resolve().parents[1] / 'assets'
rng = np.random.default_rng(1851)
R = random.Random(1870)
r = R.uniform


def colour(a):
    return np.uint8(np.clip(a, 0, 255))


def save(img, suffix, quality):
    path = DEST / ('elms' + suffix + '.webp')
    img.save(path, quality=quality, method=6, exact=True)
    print(path.name, round(path.stat().st_size / 1024, 1), 'KiB')


def noise(x, y, width, height=None):
    grid = rng.standard_normal((height or width, width))
    return map_coordinates(grid, [y * len(grid), x * width], order=3, mode='grid-wrap')


def cell(x, y, width, height):
    # A torus of longitudinally stretched channels, with distinct grain on each island.
    points = rng.random((width * height, 2)) * [width, height]
    tree = cKDTree(points, boxsize=[width, height])
    d, indices = tree.query(np.stack([x * width, y * height], axis=-1), 2)
    return d[:, :, 1] - d[:, :, 0], rng.uniform(-1, 1, len(points))[indices[:, :, 0]]


def bark():
    h, w = 736, 448
    y, x = np.mgrid[:h, :w] / np.array([h, w])[:, None, None]
    mottling = noise(x, y, 8, 11)
    grain = noise(x, y, 55, 30)
    dust = rng.standard_normal(x.shape)
    u = x + .013 * noise(x, y, 6, 8) + .006 * noise(x, y, 17, 15) + .0023 * grain + .0013 * noise(x, y, 96, 102)
    v = y + .036 * noise(x, y, 16, 5) + .014 * noise(x, y, 43, 13) + .004 * noise(x, y, 95, 25)
    cleft, tone = cell(u, v, 20, 5)
    scale, chips = cell(u, v, 49, 15)
    relief = (.48 + .1 * tone) * (1 - np.exp(-6 * cleft)) + .22 * (1 - np.exp(-5 * scale))
    relief += .08 * noise(u, v, 115, 24) + .037 * noise(u, v, 202, 84) + .035 * dust + .08 * chips
    relief = gaussian_filter(relief, .62, mode='wrap')
    light = 100 * (relief - np.roll(relief, 1, axis=1)) + 78 * (relief - np.roll(relief, 1, axis=0))
    value = (54 + relief * 99 + light + 6 * grain + 8 * dust + 5 * mottling - 6 * chips
             - 16 * np.exp(-21 * scale) - 19 * np.exp(-16 * cleft))
    # Silver lichen islands, pale high ridges, warm wet wood deep in splits.
    lichen = np.clip((noise(x, y, 12, 15) + noise(x, y, 50, 72) * .48 + .2 * dust - 1.24) * 2, 0, 1)
    ochre = noise(x, y, 7, 7) * 3.6 + .8 * mottling
    cool = 13 * relief + lichen * 14
    rgb = np.stack([value + ochre + 9 + 8 * lichen, value + cool - 13 + lichen * 8,
                    value + cool - 29 - ochre + 3 * mottling], axis=-1)
    save(Image.fromarray(colour(rgb)), 'Rind', 72)


def gravel():
    n = 480
    y, x = np.mgrid[:n, :n] / n
    grains = rng.standard_normal(x.shape)
    grit = noise(x, y, 181)
    large = noise(x, y, 11)
    h = 126 + large * 8 + noise(x, y, 36) * 7 + grit * 11 + grains * 8
    field = Image.new('L', (n, n))
    ink = ImageDraw.Draw(field)
    for _ in range(5000):
        u, v = R.randrange(n), R.randrange(n)
        size = .28 + r(0, 1)**4 * 2.6
        tilt = r(0, tau)
        pts = [(size * (cos(a) * cos(tilt) - .63 * sin(a) * sin(tilt)),
                size * (cos(a) * sin(tilt) + .63 * sin(a) * cos(tilt))) for a in (0, r(.6, 2), 2.7, 3.9, r(4.8, 5.8))]
        k = R.randint(65, 232)
        for i in ([u, u + n, u - n] if min(u, n - u) < 5 else [u]):
            for j in ([v, v + n, v - n] if min(v, n - v) < 5 else [v]):
                ink.polygon([(i + dx, j + dy) for dx, dy in pts], k)
    chip = gaussian_filter(np.asarray(field, dtype=float), .49, mode='wrap')
    h += .31 * (chip - gaussian_filter(chip, 2.8, mode='wrap')) + .35 * (chip - np.roll(chip, [1, 1], (0, 1)))
    save(Image.fromarray(colour(h)).convert('RGB'), 'Hoggin', 71)


# Complex numbers are points in the drawing plane. For each spray the root is
# (0,0) and it grows towards (0,1). The axis wobbles and leaves alternate.
S, SS = 256, 4
N = SS * S


def cis(a):
    return complex(cos(a), sin(a))


def pixel(p):
    return (round((.5 + p.real) * N), round((1 - p.imag) * N))


def tint(c, t):
    return tuple(min(255, round(k * t)) for k in c)


def line(a, b, c, w):
    pen.line([pixel(a), pixel(b)], c, max(1, round(w * N)))


def poly(ps, c):
    pen.polygon([pixel(p) for p in ps], c)


def blade(a, b, width, shade, frond=False):
    # Offset base and short petiole; serrations are scaled to the atlas texel.
    d = b - a
    green = tint((r(95, 139), r(147, 179), r(37, 71)), shade)
    q = r(-.14, .14) * 1j
    for s in (-1, 1):
        half = d * width * s * 1j * r(.74, 1.13)
        base = a + (.034 if s < 0 else -.071) * d
        edge = [a, base + half * .41]
        teeth = 3 if frond else 8
        for j in range(teeth):
            t = (j + .45) / teeth
            p = base + (b - base) * (t + q * sin(t * pi))
            x = half * sin((t * .84 + .16) * pi) ** .72
            edge.extend([p + .84 * x, p + x + d * .047])
        poly(edge + [b, a + d * (.56 + q * .91)], tint(green, .94 + .105 * s))
        if not frond and abs(d) > .074:
            for j in (1, 2, 3, 4):
                t = .16 * j
                line(a + d * (t + q * sin(t * pi)), edge[j * 2 + 2], tint(green, 1.09), .00065)
    line(a, a + d * (.6 + q), tint(green, 1.27), .0016)


def branch(a, b, reach, count, light, size, level):
    d = b - a
    last = a
    twist = r(-.25, .25)
    tips = []
    sign = R.choice((-1, 1))
    for i in range(count):
        t = (i + 1) / count
        p = a + d * (t + 1j * (sin(t * pi) * twist + r(-.04, .04)))
        line(last, p, tint((113, 96, 52), light * (.97 + .17 * t)), (.004 + .0032 * level) * (1.4 - t))
        last = p
        sign = -sign
        ang = r(.57, 1.42) * sign * (1.12 - .35 * t) if i < count - 1 else r(-.27, .27)
        if level:
            length = r(.71, 1.13) * reach * (1.2 - .55 * t)
            tip = p + length * d / abs(d) * cis(ang)
            tips.append((p, tip, length * .63, R.randint(5, 8), light * r(.83, 1.19), size, level - 1))
        else:
            tip = p + d / abs(d) * cis(ang) * r(.68, 1.3) * size
            k = light * r(.72, 1.18) * (.8 + .31 * t)
            blade(p, tip, r(.19, .395), k)
    for params in tips:
        branch(*params)


def fern():
    for i in range(6):
        theta = (i - 2.5) * .413 + r(-.1, .1)
        length = .947 - .32 * abs(theta)
        q = r(.77, 1.23)
        def curve(t):
            return length * t * cis(pi / 2 + theta * (.21 + t * .87))
        last = 0j
        for j in range(16):
            t = (j + 1) / 16
            p = curve(t)
            d = (p - last) / abs(p - last)
            line(last, p, tint((151, 169, 58), q), .006 * (1.55 - t))
            last = p
            for s in (-1, 1):
                blade(p, p + d * cis(s * 1.08) * (.119 - t**2 * .103), .24, q * (.78 + .33 * t), True)


def roundleaves():
    for i in range(20):
        a = r(pi / 2 - .94, pi / 2 + .94)
        p = cis(a) * r(.16, .8) * (.98 - abs(cos(a)) * .49)
        line(0j, p, (105, 146, 48), .012)
        size = r(.071, .16)
        hue = r(.76, 1.16) * (.7 + .48 * p.imag)
        leaf = tint((r(79, 114), r(135, 161), r(38, 61)), hue)
        scale = r(.42, .91)
        for j in range(-4, 5):
            fan = []
            for k in range(5):
                t = a + j * .58 + (k - 2) * .145
                fan.append(size * complex(cos(t), scale * sin(t)) * (.91 + .128 * sin(k * pi / 4)))
            poly([p] + [p + d for d in fan], tint(leaf, r(.88, 1.18)))
            poly([p + d * .62 for d in fan] + [p + d * .45 for d in reversed(fan)], tint(leaf, .71))
            line(p, p + fan[2] * .94, tint(leaf, 1.19), .003)


def bent_grass():
    for i in range(117):
        a = r(-.32, .32)
        height = r(.25, .91) * (1 - abs(a * 1.47))
        bend = r(-.26, .26) + a * .53
        width = r(.0041, .012)
        hue = tint((r(121, 178), r(150, 182), r(50, 83)), r(.69, 1.26))
        last = complex(a, -.01)
        for t in (.31, .65, 1):
            p = complex(a + bend * t * t, height * t)
            poly([last - width, last + width, p + width * (1 - t), p - width * (1 - t)], tint(hue, .46 + t * .64))
            width *= .69
            last = p
        if i % 8 == 1:
            for j in range(7):
                p = last + .015 * j * 1j
                line(p, p + complex(.031 * (-1)**j, .047), (201, 183, 104), .01)


def atlas():
    global pen
    full = Image.new('RGBA', (S * 3, S * 3))
    for i in range(9):
        tile = Image.new('RGBA', (N, N))
        pen = ImageDraw.Draw(tile)
        if i < 6:
            whips = (2, 2, 3, 4, 4, 7)[i]
            for j in range(whips):
                f = (j - (whips - 1) / 2) / whips
                branch(0j, complex(f * r(.59, .96), r(.62, .885) - abs(f) * .31), r(.147, .241),
                       R.randint(7, 11), r(.88, 1.09), (.112, .096, .082, .098, .088, .055)[i], 1)
        else:
            [fern, roundleaves, bent_grass][i - 6]()
        # Fit each silhouette to the cell, retaining clear gutters even in lower mips.
        left, top, right, _ = tile.getbbox()
        mid = (left + right) * .5
        dx = N * .5 - mid
        if i != 8:
            # Correcting the root to dead centre by shearing keeps every petiole attached.
            tile = tile.transform((N, N), Image.Transform.AFFINE, (1, dx / N, -dx, 0, 1, 0), Image.Resampling.BILINEAR)
            left, top, right, _ = tile.getbbox()
        margin = min(left, N - right)
        tile = tile.crop((margin, top, N - margin, N)).resize((S - 12, S - 12), Image.Resampling.LANCZOS)
        a = np.asarray(tile).copy()
        a[:, :, 3] = np.where(a[:, :, 3] > 103, 255, 0)
        a[a[:, :, 3] == 0] = 0
        full.paste(Image.fromarray(a), ((i % 3) * S + 6, (i // 3) * S + 6))
    save(full, 'Sprigs', 60)


if __name__ == '__main__':
    bark()
    gravel()
    atlas()
