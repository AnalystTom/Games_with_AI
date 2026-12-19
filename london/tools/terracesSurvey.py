"""Re-extract the plan literal for src/terraces.mjs. Never edits the game.
From repo root: PYTHONPATH=london/work/python python3 -B london/tools/terracesSurvey.py
Local OSM XML © OpenStreetMap contributors, ODbL 1.0. No user or contact fields.
"""
from math import cos, sin, hypot
from pathlib import Path
import xml.etree.ElementTree as ET
import json
from shapely import Polygon, LineString, orient_polygons
import osmium as osmpbf

base = Path(__file__).resolve().parents[1] / 'work'
out = base / 'terraces'
out.mkdir(exist_ok=True)
osm = ET.parse(base / 'w').getroot()
c, s = cos(.0548), sin(.0548)

def project(node):
    e = (float(node.get('lon')) + .12455) * 69435
    south = (51.5009622 - float(node.get('lat'))) * 111257
    return round(c*e + s*south, 2), round(-s*e + c*south, 2)

nodes = {n.get('id'): project(n) for n in osm.findall('node')}
ways = {int(w.get('id')): w for w in osm.findall('way')}
relations = {int(r.get('id')): r for r in osm.findall('relation')}
# None of these relations needs stitching: every member is a complete closed way.
rel = {'treasury':78284, 'foreign':78291, 'centre':8244903}
foot = {'guild':39811548, 'surveyors':86101218, 'eleven':232703591, 'eight':113081337,
        'engineers':31116957, 'parliament':114715680, 'derby':46138969, 'lion':547238388,
        'white':547238387, 'brick':547238386, 'richmond':31117518, 'turret':1490173182, 'arch':547238381}
# Subdivisions and additional parts are not extra buildings.
parts = {'rotunda':547238394, 'lanternW':1172590369, 'lanternE':1172590370,
         'corner':1172590377, 'cornerN':1172590379, 'entry':1486332017,
         'towerW':1172590374, 'towerE':1172590373, 'india':1489424247, 'indiaN':1489424248,
         'office':547238390, 'riser':547238391, 'cornerHouse':547238392, 'two':547238401,
         'three':547238402, 'derbyHouse':547238403, 'gate':547238404}
lines = [959886224,959886226,1128473592,1128951589,239827025,239827027,547238395,256495268,674563182]

def coords(i):
    return [nodes[n.get('ref')] for n in ways[i].findall('nd')]

def ring(i, tol=.22):
    p = coords(i)
    assert p[0] == p[-1]
    f = Polygon(p)
    assert f.is_valid
    return list(orient_polygons(f.simplify(tol)).exterior.coords)[:-1]

def js(a):
    return json.dumps(a, separators=(',', ':'))

plan = {}
for key, r in rel.items():
    members = relations[r].findall('member')
    outer, = [int(m.get('ref')) for m in members if m.get('role') == 'outer']
    holes = [int(m.get('ref')) for m in members if m.get('role') == 'inner']
    print('R', r, 'outer', outer, 'inner', holes)
    plan[key] = ring(outer, .33)
    plan[key+'Courts'] = [ring(h, .4)[::-1] for h in holes]
    assert Polygon(plan[key],plan[key+'Courts']).is_valid
for k,i in {**foot,**parts}.items():
    plan[k] = ring(i, .11 if k in ('parliament','guild','rotunda') else .3)
# Keep the nearly collinear shared vertices of party walls. A geometric
# simplifier on individual polygons would leave slivers at these joins.
plan['turret'] = coords(foot['turret'])[:-1]
plan['lion'].insert(2, coords(foot['lion'])[2])
plan['surveyors'].insert(14, coords(foot['surveyors'])[17])
plan['eight'].insert(2, coords(foot['eight'])[4])
for key, p, members in [('tavern', 'parliament', ['office','riser','cornerHouse','rotunda']),
                        ('row', 'derby', ['two','three','derbyHouse','gate'])]:
    shell = Polygon(coords(foot[p]))
    for k in members:
        shell = shell.difference(Polygon(coords(parts[k])))
    if shell.geom_type == 'MultiPolygon': shell = max(shell.geoms, key=lambda p:p.area)
    plan[key] = list(orient_polygons(shell.simplify(.18)).exterior.coords)[:-1]
plan['railways'] = [list(LineString(coords(i)).simplify(.15).coords) for i in lines]
# The vanishing point of Great George Street is the edge of St James's Park,
# beyond the XML and the 440 local tree instances in geo.json. Coordinates
# only; heights and canopy shape are estimated at runtime.
park = []
proc = osmpbf.FileProcessor(str(base / 'greater.osm.pbf'))
for node in proc.with_filter(osmpbf.filter.EntityFilter(osmpbf.osm.NODE)).with_filter(osmpbf.filter.TagFilter(('natural','tree'))):
    if not (-.134 < node.lon < -.129 and 51.499 < node.lat < 51.503): continue
    e, south = (node.lon+.12455)*69435, (51.5009622-node.lat)*111257
    x,z = round(c*e+s*south,1),round(-s*e+c*south,1)
    if -554 < x < -365 and -154 < z < 14: park.append([x,z])
plan['park'] = sorted(park)
text = '\n'.join('const '+k+'='+js(p)+';' for k,p in plan.items())
text += '\nexport const terracesOmit='+js(list(foot.values()))+';\n'
text += 'export const terracesBlocks=['+','.join([*rel, *list(foot)[:-1]])+'];\n'
(out/'plan.txt').write_text(text)
for k in [*rel,*foot,*parts]:
    p = plan[k]
    print(k,len(p),', '.join(f'{i}: {round(x,1)} {round(z,1)} >{hypot(x-a,z-b):.1f}' for i,((x,z),(a,b)) in enumerate(zip(p,p[1:]+p[:1]))))
