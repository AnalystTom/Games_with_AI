"""Regenerate assets/metro.bin from the included Westminster survey.

Python 3 with Shapely 2.2. Source data © OpenStreetMap contributors, ODbL 1.0.
The street grid north of Parliament Square is deliberately fictional. It is NOT
an extract of actual London streets. The build consumes the precomputed file;
Shapely isn't needed to build or play. Run from the repository root.
"""
from pathlib import Path
import json
import zlib

from shapely import LineString, Polygon, box, union_all

assets = Path('london/assets')
base = json.loads(zlib.decompress((assets / 'borough.bin').read_bytes()))


def polygons(g):
    if g.is_empty:
        return
    if g.geom_type == 'Polygon':
        if g.area > 0.02:
            yield g
    elif hasattr(g, 'geoms'):
        for piece in g.geoms:
            yield from polygons(piece)


def pack(g):
    def coords(ring):
        p = [[round(x, 3), round(z, 3)] for x, z in list(ring.coords)[:-1]]
        return [v for i, v in enumerate(p) if v != p[i-1]]
    out = []
    for p in polygons(g):
        shell = coords(p.exterior)
        if len(shell) >= 3:
            out.append([shell] + [q for ring in p.interiors if len(q := coords(ring)) >= 3])
    return out


def read(key):
    return union_all([Polygon(p[0], p[1:]).buffer(0) for p in base[key]])


# Trim the survey *once*, not at runtime. Pavement, asphalt, road physics,
# collision queries, wet reflections and the atlas all consume the same rings.
old = read('street')
land = read('land').union(old)
replace = box(-401, -512, 55, -8.86).union(box(-401, -84, -204, -1.5))
cols = [-370, -240, -115, 28]
rows = [-429, -310, -198, -92]
avenues = [box(x - 6.45, -435.45, x + 6.45, z)
           for x, z in zip(cols, [-14, -6.7, 0, -8.86])]
avenues += [box(-376.45, z - 6.45, 34.45, z + 6.45) for z in rows]
avenues += [LineString([(-370, -14), (-240, -6.7), (-205, 0), (-191, 0)])
            .buffer(5.7, cap_style='flat')]
# Rounded kerbs clear the corners of double-deckers. Never round off either
# hand-built join at x=34 / 322 on the existing bridge.
road = union_all(avenues).buffer(4.8, quad_segs=4).buffer(-4.8, quad_segs=4)
road = road.difference(box(34, -13.42, 51, 13.42))
road = old.difference(replace).union(road)
road = road.difference(box(33.999, -8.86, 49, 8.86)).union(box(32, -8.86, 34, 8.86))
# Only this cut through an outer carriageway would otherwise end in the
# middle of the promenade. The edge of town is terraced instead.
road = road.difference(box(-441, -561, 54, -446))
paving = land.union(box(-460, -531, 57, -18)).difference(road)
# Trim the island turf back from the new network. A park with winding paths
# is modelled separately, with the same analytic heights at render and runtime.
grass = read('grass').difference(replace).intersection(paving)
prepared = dict(street=pack(road), land=pack(paving), grass=pack(grass))
for key in ['street', 'land', 'grass']:
    print(key, len(prepared[key]), 'polygons')
archive = json.dumps(prepared, separators=(',', ':')).encode()
(assets / 'metro.bin').write_bytes(zlib.compress(archive, level=9))
