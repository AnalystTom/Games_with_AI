"""Local references for four London walks; geometry © OpenStreetMap contributors, ODbL 1.0.
Run from the project root with the same Geofabrik Greater London PBF as district.py.
Only non-personal physical features and selected display tags are extracted.
"""
from pathlib import Path
from math import sin, cos
import json
import osmium as osm

ROOT = Path(__file__).resolve().parents[1]
# Latitude, longitude, clockwise rotation of the local east axis in the map plane.
PLACES = {
    'kings': (51.53068, -0.12319, 0.0),
    'old': (51.52567, -0.08754, 0.0),
    'hill': (51.53930, -0.16050, 0.0),
    'oxford': (51.51519, -0.14190, -0.176),
}
KEEP = 'name building building:part height min_height building:levels building:material roof:shape highway width lanes surface leisure natural landuse railway bridge tunnel amenity historic tourism public_transport man_made footway'.split()

def project(n, origin):
    lat, lon, theta = origin
    x, z = (n.lon-lon)*69435, (lat-n.lat)*111257
    return [round(x*cos(theta)+z*sin(theta), 2), round(z*cos(theta)-x*sin(theta), 2)]

if __name__=='__main__':
    sets = {name:dict(origin=origin, ways={}, nodes={}) for name,origin in PLACES.items()}
    processor = osm.FileProcessor(str(ROOT/'work/greater.osm.pbf')).with_locations().with_filter(osm.filter.KeyFilter(*KEEP[1:]))
    for e in processor:
        if e.is_relation(): continue
        node = e.is_node()
        if not node and len(e.nodes)<2: continue
        n = e if node else e.nodes[0]
        if not n.location.valid() or not (-.178<n.lon<-.074 and 51.506<n.lat<51.549): continue
        for name, o in PLACES.items():
            if abs(n.lat-o[0])>.007 or abs(n.lon-o[1])>.013: continue
            x,z = project(n, o)
            if abs(x)>(880 if name=='oxford' else 720) or abs(z)>680: continue
            b = sets[name]
            t = {k:e.tags[k] for k in KEEP if k in e.tags}
            if node:
                if any(t.get(k) for k in ['highway','natural','man_made','tourism','railway','public_transport','historic']) or t.get('amenity') in ('bench','waste_basket','post_box','telephone','drinking_water','fountain'):
                    b['nodes'][e.id] = [[x,z], t]
            else:
                b['ways'][e.id]=[[project(p,o) for p in e.nodes if p.location.valid()],t]
    for name, data in sets.items():
        root=ROOT/'work'/name
        root.mkdir(parents=True,exist_ok=True)
        (root/'survey.json').write_text(json.dumps(data, separators=(',',':'),ensure_ascii=False))
        print(name, len(data['ways']), len(data['nodes']))
