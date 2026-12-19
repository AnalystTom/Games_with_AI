"""Non-personal geographic features only. © OpenStreetMap contributors, ODbL 1.0.
Input: Geofabrik Greater London extract dated 2026-12-17. Output local metric coordinates.
"""
from pathlib import Path
from math import sin,cos,hypot
import osmium as osm, shapely as sg, json, random, re, zlib, sys
from shapely.ops import unary_union
root=Path('london'); raw=root/'work/greater.osm.pbf'; tmp=root/'work/shapes.json'
C,S=cos(.0548),sin(.0548)
def p(lon,lat):
    E=(lon+.12455)*69435; south=(51.5009622-lat)*111257
    return (round(C*E+S*south,2),round(-S*E+C*south,2))
if not tmp.exists():
    out=[]
    proc=osm.FileProcessor(str(raw)).with_locations().with_filter(osm.filter.KeyFilter('building','highway','natural','leisure','landuse','building:part','amenity','historic'))
    for e in proc:
        if e.is_relation():continue
        if e.is_node():
            if not e.location.valid() or not (-.1339<e.lon<-.114 and 51.495<e.lat<51.506):continue
            kind=e.tags.get('natural') or e.tags.get('highway') or e.tags.get('amenity') or e.tags.get('historic')
            if kind in ('tree','street_lamp','traffic_signals','telephone','post_box','bus_stop','bench','waste_basket','memorial','monument'):
                out.append([e.id,kind,p(e.lon,e.lat),e.tags.get('height')])
            continue
        if len(e.nodes)<2:continue
        a=e.nodes[0]
        if not a.location.valid() or not (-.151<a.lon<-.067 and 51.481<a.lat<51.524):continue
        t=e.tags
        if t.get('building') and t.get('building') not in ('no','roof','ruins','carport','shed','canopy'):kind='b'
        elif t.get('highway') in ('trunk','primary','secondary','tertiary','residential','unclassified','primary_link','tertiary_link','living_street'):kind='r'
        elif t.get('leisure') in ('park','garden','common','recreation_ground') or t.get('landuse') in ('grass','meadow','village_green','recreation_ground','forest','greenfield') or t.get('natural') in ('grassland','wood','heath'):kind='g'
        else:continue
        pts=[p(n.lon,n.lat) for n in e.nodes if n.location.valid()]
        args={k:t.get(k) for k in ('building','name','height','building:levels','roof:shape','highway','lanes','tunnel','bridge','building:material','width') if t.get(k)}
        if len(pts)>1: out.append([e.id,kind,pts,args])
    tmp.write_text(json.dumps(out));print('Raw local features',len(out),flush=True)
else:out=json.loads(tmp.read_text())
def num(a,d):
    try:return float(re.split(r'\s|;|m',str(a))[0])
    except:return d

def polyList(geom):
    if isinstance(geom,sg.Polygon):return [geom] if geom.area>.12 else []
    if isinstance(geom,(sg.MultiPolygon,sg.GeometryCollection)):return sum([polyList(p) for p in geom.geoms],[])
    return []
def pts(points,t=1):return [[round(x,t),round(z,t)] for x,z in points]
def rings(shp):
    return [[pts(q.coords[:-1],2) for q in [f.exterior,*f.interiors]] for f in polyList(shp)]
B=[];G=[];R=[];P=[];A=[];T=[];minor={}; named={}
# Surveyed edge vertices from tidal Thames multipolygon OSM relation 28934; expanded beyond the playable limits.
west=[(-590,1840),(-378,1656),(-182,1423),(-4,1050),(24,926),(45,713),(46,522),(44,338),(64,68),(62,66),(65,46),(59,46),(60,27),(66,27),(68,17),(68,-29),(61,-29),(61,-35),(58,-35),(59,-102),(67,-107),(72,-233),(82,-338),(87,-398),(100,-488),(119,-575),(166,-670),(183,-722),(236,-833),(345,-959),(515,-1094),(852,-1205),(1361,-1226),(2068,-1129),(2713,-1023),(3571,-1030),(4344,-1166)]
east=[(-218,2130),(20,1798),(152,1218),(214,1046),(235,934),(266,707),(285,493),(316,14.1),(323.7,-101.5),(318.7,-103.1),(318.7,-106.3),(324.4,-177.8),(329.5,-177.5),(341.3,-335.6),(346,-372.4),(353,-409),(373,-481),(403,-554),(432,-609),(458,-647),(526,-721),(575,-758),(717,-826),(904,-879),(1081,-898),(1352,-897),(1926,-884),(2628,-810),(3557,-777),(4339,-843)]
river=sg.Polygon(west+east[::-1]);land=sg.box(-1800,-2200,3800,1920).difference(river)
# Preserve the surveyed RICS footprint on the west of Little George Street.
# This side street has no width tag. Its centreline is only ~2.1 m off the
# wall; a symmetric default buffer would replace the pavement with asphalt.
rics=next((sg.Polygon(q).buffer(0) for key,kind,q,t in out if kind=='b' and key==86101218),None)
for key,kind,q,t in out:
    if kind not in ('b','g','r'):
        x,z=q
        if kind=='tree':
            if abs(z)<12.8 or not land.covers(sg.Point(*q)):continue
            T.append([x,z,min(24,max(5.1,num(t,8.7+7*(key%59)/59))),key%9653])
        elif kind in ('telephone','post_box','bus_stop','street_lamp','bench','traffic_signals','waste_basket'):A.append([kind,x,z])
        continue
    x,z=q[0];dist=hypot(x-137,z+33);name=t.get('name','');
    if kind=='r':
        if dist>1400 or t.get('tunnel') in ('yes','building_passage') or t.get('bridge')=='yes' and dist>400:continue
        line=sg.LineString(q).simplify(.46);hw=t['highway'];lanes=num(t.get('lanes'),0);w=num(t.get('width'),lanes*3.12+.57 if lanes else 12 if hw in ('primary','trunk') else 8.35 if hw=='secondary' else 6.1)
        if name in ('Bridge Street','Westminster Bridge','Westminster Bridge Road') and max(abs(z) for x,z in q)<15 and x<497:continue
        if dist<750:R.append([round(max(4.,min(15,w)),1),pts(line.coords)])
        carriageway=line.buffer(max(4,min(w,15))*.5,quad_segs=3)
        if key==419357197 and rics is not None and not t.get('width'):
            # A local, estimated kerb. Neither source way is translated.
            carriageway=carriageway.difference(rics.buffer(1.64,quad_segs=4))
        P.append(carriageway)
        continue
    if q[0]!=q[-1] or len(q)<4:continue
    f=sg.Polygon(q)
    if f.area<7:continue
    if not f.is_valid:f=f.buffer(0)
    if kind=='g':
        if dist<1030 and key!=256427111 and not (-196<x<-116 and 8<z<82):G.append(f)
        continue
    if t.get('building') in ('underground','bunker') or x>3700 or z>1700 or z<-2350:continue
    r=random.Random(key);levels=num(t.get('building:levels'),0);h=num(t.get('height'),0)
    if name and dist<650:named[key]=[name,round(f.area),[round(v) for v in f.bounds]]
    if not h:h=levels*3.27+1.46 if levels else (r.uniform(14.7,26.2) if f.area>225 else r.uniform(9,20)) if f.area>53 else r.uniform(3.2,7)
    if (dist>1650 and h<49) or (dist>1170 and h<25 and f.area<440) or dist>760 and f.area<70 or dist<760 and f.area<17 or h<3:continue
    for shape in polyList(f):
        if not shape.area>8:continue
        flat=shape.simplify(.7 if dist<500 else 1.6 if dist<1050 else 3.55)
        if flat.is_empty:continue
        ring=pts(flat.exterior.coords[:-1]);
        if len(ring)<3:continue
        style=0 if t.get('building:material')=='brick' or r.random()<.213 else 1 if t.get('building') in ('office','hospital','commercial','hotel') or h>46 else 2 if r.random()<.63 else 3
        B.append([key,round(min(h,311),1),style,ring])
# Merge roads once at grade. Cut out the real river and abutments instead of hiding water with a plane.
R.append([17.72,[[-205,0],[499,0]]]);P.append(sg.box(-208,-8.86,510,8.86))
strip=sg.box(34,-13.42,322,13.42);roads=unary_union(P).intersection(land).difference(strip).simplify(.11)
# Both the central island of Parliament Square and the bridge deck come from the landmark artists.
walk=land.difference(roads).difference(strip).simplify(.065)
grass=unary_union(G).intersection(walk).difference(sg.box(-196,8,-115,83)).simplify(.31)
T=sorted(T,key=lambda t:hypot(t[0]-120,t[1]+11))[:440]
dic={'buildings':B,'river':[west,east],'land':rings(walk),'grass':rings(grass),'street':rings(roads),'routes':R,'trees':T,'props':A,'osm':'© OpenStreetMap contributors. ODbL 1.0 • geofabrik.de • 2026-12-17'}
(root/'work/named.json').write_text(json.dumps(named));(root/'work/geo.json').write_text(json.dumps(dic,separators=(',',':')))
bin=zlib.compress((root/'work/geo.json').read_bytes(),9);(root/'assets/borough.bin').write_bytes(bin)
print('Sizes', {k:len(v) for k,v in dic.items()},len(bin));print('Tallest',sorted([(e[1],e[0],e[3][0]) for e in B],reverse=True)[:12]);
