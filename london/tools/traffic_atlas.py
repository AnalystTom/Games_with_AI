"""Livery and small parts atlas for traffic.mjs. Run with Pillow on macOS.
The glazing code (alpha 64) is a material index, not baked transparency.
"""
from pathlib import Path
from math import sin, cos, pi
from PIL import Image, ImageDraw, ImageFont

S = 2
atlas = Image.new('RGBA', (3584*S, 1856*S), '#19191b')
d = ImageDraw.Draw(atlas)
RED, LIP, UNDER, INK, EDGE, SEAL = '#dc1221','#ff5449','#83091b','#11151a','#31363a','#080c10'
GLASS=(24,39,48,64)
CREAM, CHROME, AMBER = '#f3f3e9','#b7bbc0','#ff961c'
fonts = '/System/Library/Fonts/Supplemental/'

def label(px, py, w, h, txt, color=CREAM, font='Arial Bold', angle=0):
    ft = ImageFont.truetype(fonts+font+('.ttc' if font=='GillSans' else '.ttf'),int(h*S*1.6+8))
    a,b,c,e = ft.getbbox(txt)
    mask = Image.new('L', (c-a+2,e-b+2), 0)
    ImageDraw.Draw(mask).text((1-a,1-b),txt,font=ft,fill=255)
    mask = mask.resize((max(1,round(w*S)),max(1,round(h*S))),Image.Resampling.LANCZOS)
    if angle: mask=mask.rotate(angle,expand=True)
    atlas.paste(color,(int(px*S-mask.width/2),int(py*S-mask.height/2)),mask)

def point(x,y): return (round((cx+side*x*200)*S),round((cy-y*200)*S))
def rect(x,y,w,h,c,r=0):
    a,b=point(x-w/2,y+h/2);e,f=point(x+w/2,y-h/2)
    d.rounded_rectangle((min(a,e),b,max(a,e),f),int(r*200*S),fill=c)
def text(x,y,w,h,txt,color=CREAM,font='Arial Bold'):
    a,b=point(x,y);label(a/S,b/S,w*200,h*200,txt,color,font)
def path(pts,c,w=.012): d.line([point(x,y) for x,y in pts],fill=c,width=max(1,round(w*200*S)),joint='curve')
def poly(pts,c): d.polygon([point(x,y) for x,y in pts],fill=c)
def dot(x,y,r,c): rect(x,y,r*2,r*2,c,r)
def curve(p,q,r,t):
    return [tuple((1-u)**3*p[k]+3*u*(1-u)**2*q[k]+3*u*u*(1-u)*r[k]+u**3*t[k] for k in (0,1)) for u in [i/35 for i in range(36)]]
def panel(x,y,w,h):
    rect(x,y-.006,w,h,LIP,.032);rect(x,y,w,h,'#600a15',.032);rect(x,y,w-.016,h-.016,RED,.024)
    for z in (x-w/2+.047,x+w/2-.047):
        dot(z,y+h/2-.047,.014,UNDER);dot(z,y+h/2-.043,.009,CHROME)
def vent(x,y,w,h):
    rect(x,y,w+.045,h+.045,UNDER,.035);rect(x,y,w+.033,h+.033,RED,.03)
    n=int(h/.029)
    for i in range(n):
        v=y-h/2+(i+.5)*h/n;rect(x,v,w,.019,'#380f17',.009);rect(x,v+.009,w,.005,LIP)
def badge(x,y):
    dot(x,y,.185,CREAM);dot(x,y,.136,RED);rect(x,y,.446,.082,CREAM)
    text(x,y,.227,.055,'BUSES',RED)
def operator(x,y):
    text(x,y,.555,.081,'GO-AHEAD',CREAM,'Arial Black');text(x,y-.094,.55,.071,'L O N D O N')
def marker(x,y):
    rect(x,y,.119,.05,SEAL,.02);rect(x,y,.099,.04,AMBER,.016);rect(x,y+.006,.075,.012,'#ffe699',.006)
def hatch(x,y,w,h,c):
    rect(x,y,w+.028,h+.028,SEAL,.063);rect(x,y,w,h,c,.051)
def caution(x,y,txt):
    rect(x,y,.27,.16,'#ffe464',.008);text(x,y+.035,.238,.04,'CAUTION',INK);text(x,y-.03,.237,.028,txt,INK)

def bus_side(s):
    global side,cx,cy
    side,cx,cy=s,1048,896 if s==1 else 1824
    rect(0,2.2,10.4,4.44,RED)
    rect(0,.302,10.36,.26,'#cb1120');rect(0,.402,10.35,.012,UNDER)
    rect(0,.185,10.36,.045,SEAL)
    for x in (-4.84,-2.12,-.55,1.64,4.29):
        path([(x,.16),(x,1.28)],UNDER,.008);path([(x+.008,.19),(x+.008,1.26)],LIP,.004)
    for x,y,w,h in [(-4.38,.815,.72,.67),(-1.36,.755,1.39,.615),(.55,.739,2.05,.575),(3,.836,2.12,.638),(4.77,.71,.82,.531)]: panel(x,y,w,h)
    if s==1:
        vent(-4.39,.898,.583,.397);vent(-1.34,.786,1.15,.38);vent(1.012,.72,.897,.356)
        panel(-.152,.739,.526,.508);dot(-.13,.764,.065,UNDER);dot(-.127,.769,.049,CHROME)
        vent(-4.805,1.84,.58,1.13)
    # Deep black bonded glazing, with a climbing ribbon over each staircase.
    rect(0,3.606,10.38,1.243,INK)
    rect(0,3.595,10.37,1.052,GLASS)
    rect(0,4.196,10.38,.012,EDGE)
    rect(0,4.306,10.38,.03,UNDER);rect(0,4.32,10.38,.008,LIP)
    for i,x in enumerate([-4.12,-2.92,-1.53,-.13,1.28,2.68,4.09]):
        rect(x,3.616,.082,1.183,SEAL);rect(x-.034,3.6,.009,1.154,EDGE)
        if i in (0,3,5):
            rect(x+.136,4.037,.183,.048,'#ae1824');text(x+.136,4.037,.159,.024,'EMERGENCY EXIT')
    if s==1:
        hatch(-1.41,1.878,5.956,1.124,INK);rect(-1.413,1.886,5.734,.968,GLASS,.085)
        for x in (-3.12,-1.82,-.33,.97): rect(x,1.875,.071,1.09,INK)
        # Downstairs driver's window / stairwell: swept black section including the diagonal glass.
        ramp=curve((.59,2.436),(1.66,2.436),(1.625,3.204),(2.182,3.204))
        rim=curve((1.04,1.316),(2.245,1.316),(2.645,2.527),(3.601,2.527))
        poly(ramp+[(4.65,3.204),(4.65,2.527)]+rim[::-1],INK)
        a=curve((.96,2.369),(1.742,2.369),(1.762,3.10),(2.261,3.10))
        b=curve((1.06,1.403),(2.258,1.403),(2.593,2.6),(3.533,2.60))
        poly(a+[(3.895,3.1),(3.895,2.60)]+b[::-1],GLASS)
        rect(2.03,2.641,.081,1.564,INK);rect(3.376,3.125,.079,1.21,INK)
        rect(4.664,1.864,1.32,1.552,INK,.177);rect(4.72,1.857,1.216,1.386,GLASS,.14)
        for x in (4.452,4.501): rect(x,1.889,.026,1.434,SEAL)
        rect(4.313,1.849,.33,.023,EDGE);rect(4.191,1.977,.031,.146,CHROME)
        badge(-.362,.829);operator(4.67,.914)
        panel(3.096,1.52,.726,.279);text(3.096,1.551,.487,.074,'HYBRID');text(3.096,1.456,.503,.033,'ELECTRIC DRIVE')
        text(-3.046,2.695,2.368,.167,'Transport for London',CREAM,'GillSans')
        dot(-4.455,2.705,.133,CREAM);dot(-4.455,2.705,.091,RED);rect(-4.455,2.705,.32,.056,CREAM)
        text(4.676,.256,.36,.05,'LT 148')
    else:
        rect(-.19,1.877,7.994,1.146,INK,.117);rect(-.166,1.884,7.918,.988,GLASS,.081)
        for x in (-3.35,-2.12,-.722,1.083,2.404,3.54): rect(x,1.87,.083,1.09,INK)
        rim=curve((-5.223,3.555),(-3.94,3.539),(-3.61,2.427),(-2.356,2.427))
        poly(rim+[(-2.356,1.532),(-5.236,1.532)],INK)
        poly(curve((-5.23,3.419),(-3.94,3.392),(-3.67,2.361),(-2.356,2.361))+[(-2.356,1.48),(-5.23,1.48)],GLASS)
        rect(-3.374,2.174,.079,1.371,INK)
        rect(4.955,1.881,1.056,1.59,INK)
        for x,w in [(-4.505,1.232),(.144,1.422),(4.471,1.27)]:
            hatch(x,1.337,w,2.44,INK);rect(x,.207,w-.075,.139,'#262327');rect(x,.308,w-.043,.019,AMBER)
            for a in (-1,1):
                xp=x+a*w/4
                rect(xp,1.398,w/2-.131,2.056,GLASS,.063)
                rect(xp,1.282,w/2-.111,.066,INK)
                rect(xp,1.25,w/2-.111,.009,CHROME)
                dot(xp,1.625,.103,'#218052' if x>3 else '#b5212b');dot(xp,1.625,.093,CREAM)
                dot(xp,1.625,.082,'#218052' if x>3 else '#b5212b')
                if x>3: text(xp,1.625,.131,.04,'ENTRY')
                else: rect(xp,1.625,.124,.028,CREAM)
                rect(x+a*.017,1.384,.018,2.332,'#383837')
            dot(x-w/2-.061,1.136,.049,SEAL);dot(x-w/2-.061,1.136,.034,'#ffda49')
            rect(x,2.569,w+.035,.037,UNDER,.016)
        badge(-1.144,.878);operator(1.237,1.087)
        for i in range(2):
            dot(3.314+i*.208,1.6,.092,'#0265a0');dot(3.314+i*.208,1.6,.084,CREAM);dot(3.314+i*.208,1.6,.076,'#0265a0')
        text(3.31,1.6,.117,.052,'PUSH');text(3.52,1.6,.114,.049,'BUGGY')
        text(-1.22,.561,.856,.041,'Operated by London General')
        text(-1.22,.485,.732,.032,'Transport Services Ltd')
        text(-3.726,2.723,.675,.096,'LT 148')
    for x in [-3.095,2.884]:
        dot(x,.5,.675,UNDER);dot(x,.5,.658,'#ef2931');dot(x,.5,.626,'#7c121d');dot(x,.5,.608,SEAL)
        rect(x,.213,1.204,.618,SEAL)
        for a in [-1,1]: rect(x+a*.629,.316,.04,.277,UNDER)
        for i in range(15):
            a=i*pi/14;dot(x+.641*cos(a),.5+.641*sin(a),.009,CHROME)
    for x in [-3.866,-2.307,2.073,3.678]: marker(x,.38)
    marker(-5.012,4.263);marker(5.012,4.263)

def end(front):
    global side,cx,cy
    side,cx,cy=1,2418,896 if front else 1824
    rect(0,2.2,3.12,4.45,RED)
    rect(0,.232,3.124,.081,'#8b0919');rect(0,.185,3.111,.045,SEAL)
    rect(0,3.597,3.13,1.231,INK);rect(0,3.596,3.13,1.052,GLASS)
    rect(0,4.3,3.13,.018,UNDER)
    if front:
        # Curved panoramic screen. Destination blind is a separate, illuminated insert.
        rect(0,2.756,2.423,.671,INK,.215)
        rect(0,1.919,3.13,1.664,INK)
        rect(0,1.856,3.1,1.37,GLASS)
        poly(curve((-1.57,1.129),(-.58,.859),(.584,.861),(1.57,1.129))+[(1.56,1.264),(-1.56,1.264)],INK)
        poly(curve((-1.61,1.19),(-.79,.928),(.834,.931),(1.61,1.19))+[(1.61,1.324),(-1.61,1.324)],GLASS)
        poly(curve((-1.58,3.082),(-.994,2.884),(.961,2.922),(1.58,3.082))+[(1.59,3.322),(-1.59,3.322)],GLASS)
        rect(-.131,1.803,.073,1.533,SEAL)
        rect(.403,2.484,1.026,.136,INK);rect(.403,2.428,1.026,.012,EDGE)
        for s in [-1,1]:
            rect(s*1.198,1.829,.092,1.612,INK);rect(s*1.195,3.59,.101,1.168,INK)
            path([(s*1.061,.993),(s*.801,.534),(s*.444,.302)],UNDER)
            marker(s*1.131,4.27)
        path(curve((-1.55,.481),(-.442,.24),(.514,.24),(1.55,.481)),UNDER)
        rect(0,.707,1.7,.024,LIP);rect(0,.689,1.707,.012,UNDER)
        operator(0,.842);text(-.593,.79,.305,.068,'LT 148')
    else:
        rect(.942,3.117,1.403,.978,INK,.178)
        poly(curve((-.633,3.13),(.222,3.13),(.496,2.235),(1.585,2.235))+[(1.586,3.419),(-.633,3.419)],INK)
        poly(curve((-.635,3.187),(.222,3.2),(.496,2.351),(1.588,2.351))+[(1.583,3.435),(-.635,3.435)],GLASS)
        for a in [-1,1]:
            rect(a*1.136,3.603,.097,1.139,INK);marker(a*1.116,4.273)
            rect(a*1.121,1.524,.213,.932,'#830f1a',.106)
        panel(-.134,1.454,1.553,1.795);vent(-.135,1.763,1.378,.905)
        vent(-.126,.922,1.377,.191);operator(-.47,1.194);caution(.366,1.173,'BLIND SPOT')
        badge(.079,2.621);text(-.814,2.381,.328,.063,'LT 148')
        rect(0,.438,3.12,.022,UNDER);rect(0,.451,3.12,.007,LIP)
        rect(0,4.265,.497,.07,'#93131c',.029);rect(0,4.265,.43,.04,'#ff4842',.021)

for s in (1,-1): bus_side(s)
for f in (True,False): end(f)

def box(x,y,w,h,c,r=0):d.rounded_rectangle(tuple(int(v*S) for v in (x,y,x+w,y+h)),int(r*S),fill=c)
for i,(num,place) in enumerate([('148','Camberwell Green'),('148','White City'),('12','Dulwich Library'),('12','Oxford Circus')]):
    y=16+128*i
    box(2756,y-4,552,120,'#090b0c');box(3316,y-4,168,120,'#090b0c')
    label(2962,y+56,min(363,len(place)*30),54,place,'#fffbe6','GillSans')
    label(3236,y+56,119 if num=='148' else 83,78,num,'#fffbe6','Arial Narrow Bold')
    label(3400,y+56,119 if num=='148' else 87,83,num,'#fffbe6','Arial Narrow Bold')
for i,reg in enumerate(['LTZ 1148','LP19 WEY','LM24 POX','KG72 JLN','LY15 CLV','LD67 HNK','LX21 HYG','LR24 AJY']):
    for j in range(2):
        y=556+132*i+j*58;box(2760,y,260,54,'#ffbd18' if j else '#e6e9ec',4)
        box(2760,y,19,54,'#224775',4);label(2769,y+35,16,9,'UK')
        label(2899,y+27,221,39,reg,'#141619','DIN Alternate Bold')
        for x in (2786,3013):box(x,y+22,5,5,'#929087',2)
box(2760,1632,430,122,'#ffae1c',20);label(2975,1693,360,91,'T A X I','#150d03','Arial Black')
box(2760,1772,430,56,'#efece2',5);label(2975,1800,388,38,'LICENSED TAXI  •  84512',INK,'Arial Narrow Bold')
# Tyre sidewalls, inset brake discs and vented heavy steel wheel. Hub relief and alloy spokes are modelled over these.
for bus,oy in [(False,816),(True,1344)]:
    cx,cy,side=3312,oy,1
    def circ(r,c): dot(0,0,r,c)
    def spoke(a,z,e,b,col,w): path([(z*cos(a),z*sin(a)),(e*cos(a+b),e*sin(a+b))],col,w)
    for r,col in [(1.279,'#151518'),(1.245,'#202126'),(1.21,'#28282a'),(1.174,'#19191d'),(1.155,'#29282c'),(1.086,'#212126'),(1.052,'#1a1b1f'),(1.033,'#25262a'),(.978,'#1d1e22'),(.944,'#2e2d31'),(.932,'#141518')]: circ(r,col)
    for i in range(160):spoke(i*pi/80,1.21,1.29,.019,'#111317',.014)
    for i,word in enumerate(['CONTINENTAL','ECO  •  CONTACT','M+S  RADIAL','275 / 70 R22.5' if bus else '225 / 50 R17']):
        for j,ch in enumerate(word):
            a=pi/2*(1-i)-(j-(len(word)-1)/2)*.067
            if ch!=' ':label(cx+217*cos(a),cy-217*sin(a),11,14,ch,'#4b4c4f','Arial Bold',a*180/pi-90)
    k=.746 if bus else .92
    for r,c in [(1,'#393a40'),(.977,'#d6d8d6'),(.958,'#939493'),(.943,'#43454b'),(.906,'#131418'),(.812,'#64676a'),(.792,'#55575b'),(.548,'#222427')]:circ(r*k,c)
    if bus:
        for r,c in [(.875,'#999b98'),(.822,'#797b79'),(.614,'#adafa9'),(.55,'#cecec9'),(.52,'#969996'),(.338,'#595b60')]:circ(r*k,c)
    for i in range(10 if bus else 40):
        a=i*2*pi/(10 if bus else 40)
        dot(.73*k*cos(a),.73*k*sin(a),.099 if bus else .015,'#222329')
        if bus:dot(.73*k*cos(a),.73*k*sin(a),.082,'#0d1014')
    for i in range(10 if bus else 5):
        a=i*2*pi/(10 if bus else 5);x=.447*k*cos(a);y=.447*k*sin(a)
        dot(x,y,.068,'#323438');dot(x,y,.044,'#cbccc7');dot(x,y,.035,'#66696e')
    circ(.278*k,'#c6c6c2');circ(.232*k,'#494c50');circ(.199*k,'#191c1e')
# Small swatches have opaque alpha, including the zero-UV fallback used by solid geometry.
box(0,0,10,10,'#ffffff');box(0,1846,10,10,'#ffffff')
out=Path(__file__).resolve().parents[1]/'assets'/'trafficFleet.webp'
atlas.resize((3584,1856),Image.Resampling.LANCZOS).save(out,quality=93,method=6,exact=True)
print(out,out.stat().st_size)

# Low-elevation reflection panorama. A moving window samples this in world
# space, not in UV space; the sky proper comes from the scene's environment.
from PIL import ImageFilter
from random import Random
rng=Random(148)
rand=rng.randint
sky=Image.new('RGB',(2048,384))
brush=ImageDraw.Draw(sky)
def tint(col,amount): return tuple(max(0,min(255,int(q*amount))) for q in col)
for y in range(384):
    t=min(1,y/174)
    c=tuple(int(a+(b-a)*t) for a,b in zip((99,152,201),(246,240,226)))
    if y>195:c=(69,84,93) if y<216 else (62,63,67)
    brush.line((0,y,2048,y),fill=c)
for i in range(220):
    x,y=rand(0,2048),rand(0,126)
    w=rand(12,119)
    brush.ellipse((x-w,y,x+w,y+rand(3,19)),fill=tint((183,202,223),rng.uniform(.86,1.125)))
sky=sky.filter(ImageFilter.GaussianBlur(8));brush=ImageDraw.Draw(sky)
for layer in [0,1]:
    x=-12
    while x<2048:
        w=rand(19,86); h=rand(10,52) if not layer else rand(12,32)
        if 950<x<1130 or x<37 or x>1990:h=rand(47,103)
        top=197-h
        c=tint(rng.choice([(111,102,94),(119,112,100),(62,75,84),(72,80,86),(140,134,122)]),1.27 if not layer else .91)
        brush.rectangle((x,top,x+w,205),fill=c)
        brush.rectangle((x,top,x+w,top+1),fill=tint(c,1.48))
        for j in range(3):
            u=x+rand(1,w-8);brush.rectangle((u,top-rand(2,8),u+rand(3,9),top),fill=tint(c,.71))
        for k in range(top+4,193,7):
            for j in range(x+1,x+w-4,6):
                brush.rectangle((j,k,j+3,k+4),fill=tint((67,85,95),rng.choice([.56,.73,.83,1.02,1.79])))
        x+=w+rand(0,11)
for x in range(6,2048,147):
    for i in range(63):
        q=x+rand(-17,17); y=rand(166,193);a=rand(3,12)
        brush.ellipse((q-a,y-a,q+a,y+a),fill=tint((57,66,59),rng.uniform(.64,1.3)))
for x in (32,280,509,547,978,1001,1025,1071,1402,1764,1914):
    w=rand(8,20);y=rand(76,132)
    brush.rectangle((x-w,y,x+w,188),fill=(91,87,78))
    brush.polygon([(x-w,y),(x,y-32),(x+w,y)],fill=(61,75,78))
    for i in range(x-w+2,x+w-1,4):brush.line((i,y,i,183),fill=(157,144,126))
    brush.line((x,y-45,x,y),fill=(60,61,65))
    for i in range(y+3,186,17):brush.line((x-w-2,i,x+w+2,i),fill=(54,58,64),width=2)
for x in range(0,2048,16):
    brush.line((x,198,x+9,198),fill=(136,130,110),width=1)
for i in range(95):
    x=rand(0,2047); y=rand(201,213)
    brush.line((x,y,x+rand(4,28),y),fill=(96,107,116))
sky=sky.filter(ImageFilter.GaussianBlur(1.07))
out=out.with_name('trafficReflections.webp');sky.save(out,quality=90,method=6)
print(out,out.stat().st_size)
