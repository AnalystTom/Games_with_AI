"""Local Whitehall survey. © OpenStreetMap contributors (ODbL); same projection as district.py."""
from pathlib import Path
from math import sin,cos
import osmium as osm, json
base=Path(__file__).resolve().parents[1]/'work'
C,S=cos(.0548),sin(.0548)
def proj(n):
    E=(n.lon+.12455)*69435; south=(51.5009622-n.lat)*111257
    return (round(C*E+S*south,2),round(-S*E+C*south,2))
rows={}; rels={}
for e in osm.FileProcessor(str(base/'greater.osm.pbf')).with_locations().with_filter(osm.filter.EntityFilter(osm.osm.WAY|osm.osm.RELATION)):
    if e.is_relation():
        if e.tags.get('type') not in ('building','multipolygon','site'):continue
        if any(v.type=='w' and v.ref in rows for v in e.members):
            rels[e.id]=[[(v.ref,v.role) for v in e.members if v.type=='w'],dict(e.tags)]
        continue
    if len(e.nodes)<2:continue
    a=e.nodes[0]
    if not a.location.valid() or not (-.1272<a.lon<-.1225 and 51.5015<a.lat<51.5071):continue
    x,z=proj(a)
    if -190<x<110 and -705<z<-66:rows[e.id]=[[proj(n) for n in e.nodes if n.location.valid()],dict(e.tags)]
(base/'court').mkdir(exist_ok=True)
(base/'court'/'survey.json').write_text(json.dumps([rows,rels])); print(len(rows),len(rels))
for key,(ways,t) in rels.items():
    if 'building' in t or 'building:part' in t or 'name' in t:print(key,t.get('name'),t.get('building'),t.get('building:levels'),t.get('height'),ways[:11])
