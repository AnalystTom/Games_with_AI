"""Build the four neighbourhood tiles from routesSurvey.py, in local metres.
Map data © OpenStreetMap contributors (ODbL 1.0). Areas/ways only; no contacts,
addresses, user history, venue names or source XML are part of the packed data.
"""
from pathlib import Path
from math import hypot
import json
import random
import re
import zlib
import shapely as sg
from shapely.ops import unary_union
from routesSurvey import PLACES, ROOT


def number(s, default):
    try:
        return float(re.split(r'\s|;|m', str(s))[0])
    except (ValueError, TypeError):
        return default


def pts(seq, digits=1):
    return [[round(x, digits), round(z, digits)] for x,z in seq]


def shapes(g):
    if isinstance(g,sg.Polygon):
        if not g.is_empty and g.area>.08:
            yield g
    elif isinstance(g,(sg.MultiPolygon,sg.GeometryCollection)):
        for part in g.geoms:
            yield from shapes(part)


def rings(g):
    return [[pts(r.coords[:-1],2) for r in [a.exterior,*a.interiors]] for a in shapes(g)]


def bake(key):
    work = ROOT/'work'/key
    raw = json.loads((work/'survey.json').read_text())
    B, R, P, G, trees, props, paths = [], [], [], [], [], [], []
    hill = key=='hill'
    zone = sg.box(-650,-360,650,360) if key=='oxford' else sg.box(-520,-485,520,485)
    sizes = {'trunk':8.35, 'primary':7.1, 'secondary':6.84, 'tertiary':6.6,
             'trunk_link':4.5, 'primary_link':4.2, 'tertiary_link':4.1,
             'residential':5.86, 'unclassified':5.25, 'living_street':4.9}
    for src, (p,t) in raw['ways'].items():
        if len(p)<2 or t.get('tunnel') in ('yes','building_passage'):continue
        oid=int(src)
        road=t.get('highway')
        if road in sizes:
            l=sg.LineString(p).simplify(.28)
            if not l.intersects(zone):continue
            n=number(t.get('lanes'),0)
            width=number(t.get('width'),n*3.14+.5 if n else sizes[road])
            width=max(3.68,min(width,14.8))
            R.append([round(width,2),pts(l.coords)])
            P.append(l.buffer(width*.5,quad_segs=4))
            continue
        if road in ('footway','pedestrian','path','steps','cycleway'):
            if t.get('footway')=='sidewalk' and not hill:continue
            if not hill and road not in ('cycleway','pedestrian'):continue
            line=sg.LineString(p).simplify(.19)
            if line.intersects(zone) and line.length>2:paths.append(pts(line.coords))
            continue
        if len(p)<4 or p[-1]!=p[0]:continue
        f=sg.Polygon(p)
        if not f.is_valid:f=f.buffer(0)
        if f.area<8 or not f.intersects(zone):continue
        if t.get('leisure') in ('park','garden','common','recreation_ground') or t.get('landuse') in ('grass','meadow','village_green','recreation_ground','forest','greenfield') or t.get('natural') in ('grassland','wood','heath'):
            G.append(f)
            continue
        kind=t.get('building','no')
        if kind in ('no','shed','garage','canopy','roof','underground','hut','ruins','construction','greenhouse','entrance','kiosk','bunker','service') or hill:continue
        # Don't replace a forecourt or a station entrance with the extrusion
        # of the Underground station beneath it.
        if t.get('railway')=='subway_entrance' or 'Underground Station' in t.get('name',''):continue
        d=f.distance(sg.Point(0,0))
        if f.area < (16 if d<180 else 38 if d<360 else 170):continue
        r=random.Random(oid)
        h=number(t.get('height'),0)
        l=number(t.get('building:levels'),0)
        if not h:h=l*3.42+1.1 if l>0 else r.uniform(14,26) if f.area>118 else r.uniform(8,17)
        if h<3:continue
        h=min(h,311)
        style=0 if t.get('building:material')=='brick' or r.random()<.25 else 1 if h>44 or kind in ('office','hospital','commercial','hotel') and key!='oxford' else r.choice([2,2,3])
        for part in shapes(f):
            flat=part.simplify(.32 if d<185 else 1.1 if d<350 else 1.8)
            ring=pts(flat.exterior.coords[:-1])
            if len(ring)>=3:B.append([oid,round(h,1),style,ring])
    for oid,(p,t) in raw['nodes'].items():
        x,z=p
        if not zone.contains(sg.Point(x,z)):continue
        if t.get('natural')=='tree':
            h=number(t.get('height'),9.2+6.31*(int(oid)%79)/79)
            trees.append([x,z,round(min(21,max(5,h)),1),int(oid)%9751])
        elif t.get('highway') in ('street_lamp','traffic_signals','bus_stop'):
            props.append([t['highway'],x,z])
        elif t.get('amenity') in ('bench','telephone','post_box','waste_basket'):
            props.append([t['amenity'],x,z])
    beds=unary_union(P).intersection(zone).simplify(.097)
    land=sg.box(-2500,-2500,2500,2500).difference(beds)
    grass=unary_union(G).intersection(land).simplify(.276)
    data=dict(origin=raw['origin'],buildings=B,routes=R,paths=paths,land=rings(land),street=rings(beds),grass=rings(grass),
              trees=sorted(trees,key=lambda a:hypot(a[0],a[1]))[:250],props=props)
    (work/'tile.json').write_text(json.dumps(data,separators=(',',':')))
    print(key, {k:len(v) for k,v in data.items()})
    return data


if __name__=='__main__':
    data={key:bake(key) for key in PLACES}
    blob=zlib.compress(json.dumps(data,separators=(',',':')).encode(),9)
    (ROOT/'assets/walks.bin').write_bytes(blob)
    print('Walks:',len(blob),'bytes')
