"""Handmade, tileable yellow stocks in a Flemish bond for King's Cross.
Optional re-paint: python3 london/tools/kingsStocks.py (Pillow and NumPy).
"""
from pathlib import Path
import numpy as np
from PIL import Image

rng = np.random.default_rng(1852)
W, H = 1152, 1024

def patina(w, h):
    # A periodic field at an arbitrary scale, including across the tile edge.
    small = np.tile(rng.standard_normal((h, w)).astype('f'), (3, 3))
    return np.asarray(Image.fromarray(small).resize((3*W, 3*H), Image.Resampling.BICUBIC))[H:2*H, W:2*W]

y, x = np.indices((H, W), dtype='f')
grains = rng.standard_normal((H,W)).astype('f')
sand = patina(318, 384)
wet = patina(16, 11)
fire = patina(78, 66)
x += .37*sand + .44*fire + .19*grains
y += .47*patina(131, 201) + .34*patina(46, 62) + .15*grains
row = np.floor(y/16).astype(int)
x += (row%2)*36
col = np.floor(x/72).astype(int)
header = (x%72 >= 48).astype(int)
u, v = x%72 - 48*header, y%16

def tint():
    return rng.standard_normal((64,32))[row%64,(2*col+header)%32]

# Small differences in mould size and height, broken arrises and lime pointing.
dx, dy = np.minimum(u, 48-24*header-u), np.minimum(v,16-v)
d = np.minimum(dx,dy) - 1.12 + .21*tint() - .18*abs(fire) - .06*grains**2
edge = np.clip(d+.62,0,1)
bevel = np.exp(-np.abs(d)*.76) * np.where((dx>dy) & (v<7),41,-39)
rough = 6*grains + 6*sand + 5*fire + 5*wet + 5*patina(29, 42)
value = 14*tint() + 9*tint() - 11*np.maximum(0, .94*tint()+.4*fire-.45) + rough
orange, grit = tint(), tint()
channels = []
for a,b,c,m in [(189,8,4,168),(147,1,3,149),(104,-8,3,127)]:
    brick = a + value + b*orange + c*grit
    channels.append(np.clip((brick*edge + (m+rough*.67)*(1-edge)) + bevel, 15,251))
image = Image.fromarray(np.dstack(channels).astype('uint8'))
image.save(Path(__file__).resolve().parents[1]/'assets/kingsStocks.webp', quality=79, method=6)
