"""Original plates for the two machines. Run from workspace root with Pillow & numpy.
All sizes are in the engraved atlas, not screen pixels. No downloaded inputs.
"""
from math import pi, sin, cos
from pathlib import Path
import random
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps

random.seed(1851)
rng = np.random.default_rng(1851)
S = 2
atlas = Image.new('RGB', (1536, 1536), '#fffffe')
fonts = Path('/System/Library/Fonts/Supplemental')


def begin(w, h, bg):
    global im, d
    im = Image.new('RGB', (w*S, h*S), bg)
    d = ImageDraw.Draw(im)


def paste(x, y, grain=0):
    pic = im.resize((im.width//S, im.height//S), Image.Resampling.LANCZOS)
    if grain:
        p = np.asarray(pic)+rng.normal(0, grain, (pic.height, pic.width, 1))
        pic = Image.fromarray(p.clip(0, 255).astype('uint8'))
    atlas.paste(pic, (x, y))


def box(l, t, r, b, colour, width=0):
    d.rectangle(tuple(round(z*S) for z in (l, t, r, b)), fill=None if width else colour,
                outline=colour, width=round(S*width))


def line(coords, colour, w=1):
    d.line([(round(x*S), round(y*S)) for x, y in coords], colour, round(S*w), joint='curve')


def oval(x, y, r, b, colour, border=0):
    d.ellipse(((x-r)*S, (y-b)*S, (x+r)*S, (y+b)*S), fill=None if border else colour,
              outline=colour, width=round(S*border))


def ink(x, y, text, w, h, c, style=1, face='Baskerville'):
    f = ImageFont.truetype(str(fonts/(face+'.ttc')), h*S*2, index=style)
    a, b, r, k = f.getbbox(text)
    let = Image.new('L', (r-a+4, k-b+4))
    ImageDraw.Draw(let).text((2-a, 2-b), text, 255, font=f)
    im.paste(c, (int((x-w/2)*S), int((y-h/2)*S), int((x-w/2)*S)+w*S, int((y-h/2)*S)+h*S),
             let.resize((w*S, h*S), Image.Resampling.LANCZOS))


def flower(x, y, r, n, c, accent):
    for j in range(n):
        a = 2*pi*j/n
        def tip(t, frac):
            return (x+r*frac*cos(a+2*pi*t/n), y+r*frac*sin(a+2*pi*t/n))
        p = [(x, y)] + [tip((t-.5)*.77, sin(t*pi)**.62) for t in (k/14 for k in range(15))]
        d.polygon([(a*S,b*S) for a,b in p], c)
        line([tip(0,.23),tip(0,.77)],accent,max(1,r*.035))
    oval(x,y,r*.28,r*.28,accent)
    oval(x,y,r*.16,r*.16,c)


# Block cut: frontal Hyde Park transept with stepped wings, flags, park trees and crowd.
paper, black, red = '#ffefcb', '#35252a', '#963719'
begin(768, 880, paper)
for gap, w in ((17,3),(25,1),(32,5),(39,1),(54,2)):
    box(gap,gap,767-gap,879-gap,black,w)
for side in (-1,1):
    for x in range(54,715,14):
        oval(x,440+side*394,4,4,black,1.5)
    for y in range(54,825,14):
        oval(384+side*338,y,4,4,black,1.5)
    for side2 in (-1,1):
        x,y=384+side*322,440+side2*378
        oval(x,y,26,26,paper);flower(x,y,24,10,black,paper)
ink(384, 100, 'T H E   G R E A T', 300, 33, red, 0)
ink(384, 175, 'EXHIBITION', 618, 87, black, 2, 'Bodoni 72')
ink(384, 255, 'of the Works of Industry of All Nations.', 565, 38, black, 3)
for y in (302, 615):
    for j in (0,6): box(78,y+j,690,y+j+2,black)
    flower(384,y+3,17,10,red,paper)
for _ in range(250):
    x=random.randrange(76,655);y=random.randrange(350,526)
    line([(x,y),(min(691,x+random.randrange(4,85)),y)],'#967a60',.6)
for _ in range(70):
    x=random.randrange(76,655);y=random.randrange(563,603)
    line([(x,y),(min(691,x+random.randrange(5,97)),y)],black,.6)
for l,r,y,rows in [(82,686,491,2),(159,609,454,3),(225,543,419,4),(304,464,423,4)]:
    box(l,y,r,557,paper)
    for row in range(rows):
        u=y+(557-y)*row/rows; v=y+(557-y)*(row+1)/rows
        for j in range(l,r-3,4): line([(j,u+3),(j,v-4)],black,1 if j%3 else 2)
        for j in range(l,r-9,16):
            line([(j,u+1),(j,v-3),(j+3,v-3),(j+3,u+2),(j+11,v-2)],black,1)
        box(l,u,r,u+3,black);box(l,v-3,r,v-1,black)
    for j in range(l,r+1,16):box(j,y-6,j+2,y,black)
    for x in (l+1,r-2):
        line([(x,y),(x,y-40)],black,2)
        line([(x,y-39),(x+11,y-36),(x+20,y-39),(x+33,y-35)],black,6)
box(297,411,471,435,paper)
for a in range(0,181,2):
    x=cos(pi*a/180);y=sin(pi*a/180)
    line([(384+17*x,429-17*y),(384+83*x,429-83*y)],black,1)
for radius in (17,32,49,66,78,81,85,89):
    d.arc(((384-radius)*S,(429-radius)*S,(384+radius)*S,(429+radius)*S),180,360,black,3 if radius<73 else 6)
box(295,428,473,433,black)
for j in range(5):
    x=309+31*j;box(x,524,x+24,556,black);oval(x+12,524,12,12,black)
for s in (-1,1):
    for j in range(6):
        x0=384+s*285; y0=468+random.randrange(-70,35); x1=x0+random.randrange(-36,37)
        line([(x0,559),(x0-5*s,510),(x1,y0)],black,3)
        for _ in range(82):
            x=x1+random.randrange(-35,35);y=y0+random.randrange(-29,24)
            if 80 < x < 688: oval(x,y,random.randrange(1,10),random.randrange(2,6),black if random.random()<.75 else paper)
for j in range(33):
    x=random.randint(82,678);y=random.randint(566,600);h=(y-531)*.42
    oval(x,y-h,2.4,3,black);line([(x,y-h+3),(x-2,y)],black,3)
    line([(x,y-h+5),(x+3,y-2)],black,2)
    if j%3==0: line([(x,y-h*.52),(x,y-3)],black,10)
    else: box(x-2,y-h-5,x+2,y-h-1,black);line([(x-4,y-h-2),(x+4,y-h-2)],black,1.5)
ink(384,671,'THE  CRYSTAL  PALACE.',575,45,black,5,'SuperClarendon')
ink(384,740,'HYDE PARK, LONDON.',410,32,red)
ink(384,794,'M D C C C L I',206,23,black)
paste(0,0,4)

# A double mirrored point-paper repeat. Garnet pomegranates, gold palmettes,
# turquoise acanthus in a lozenge; contrasting selvedge. Inclined satin picks.
navy, turquoise, gold, lemon, wine, rose = '#13355a','#459497','#de9b42','#ffe19a','#a52e32','#ff7350'
begin(768,768,navy)

def path(points,col,w=3,fill=None):
    out=[]
    for i in range(0,len(points)-1,3):
        a,b,c,d0=np.array(points[i:i+4])
        for t in np.linspace(0,1,26):
            u=1-t;out.append(a*u**3+3*b*t*u*u+3*c*u*t*t+d0*t**3)
    if fill: d.polygon([(x*S,y*S) for x,y in out], fill)
    line(out,col,w)

for off in (0,384):
    for cx in ([384] if off==0 else [0,768]):
        for cy in ([384] if off==0 else [0,768]):
            for s in (-1,1):
                def fol(points,*args):path([(cx+x*s,cy+y) for x,y in points],*args)
                for a in (-1,1):
                    data=[(0,381),(56,210),(307,193),(380,0)]
                    for j,c,w in [(0,gold,18),(0,navy,10),(0,lemon,3)]:fol([(x,y*a) for x,y in data],c,w)
                    for x,y,size in [(67,291,17),(128,252,14),(197,208,33),(260,151,18),(310,108,13)]:
                        flower(cx+s*x,cy+a*y,size,8,lemon if x==197 else gold,wine)
                fol([(0,271),(41,172),(310,139),(263,-4),(216,-124),(122,4),(220,27)],gold,8)
                fol([(7,253),(73,133),(192,139),(233,46),(188,70),(133,55),(83,155),(87,102),(63,148),(7,253)],lemon,4,turquoise)
                fol([(13,249),(73,164),(125,134),(199,85)],navy,6)
                fol([(30,222),(54,68),(166,64),(144,-48),(123,-143),(183,-159),(197,-127),(182,-198),(89,-177),(77,-54)],gold,5)
                for x,y,r in [(215,19,30),(145,-86,22),(91,134,14),(201,-115,17),(255,84,18)]:flower(cx+x*s,cy+y,r,9,gold,navy)
                fol([(0,116),(91,50),(127,-25),(29,-117),(40,-169),(22,-164),(0,-219)],lemon,5,wine)
                fol([(0,86),(54,39),(108,0),(0,-106)],gold,7)
                fol([(0,-91),(54,-104),(55,-205),(118,-190),(71,-225),(48,-174),(0,-121)],gold,4,turquoise)
            flower(cx,cy-6,58,10,lemon,wine); flower(cx,cy-258,32,7,gold,wine)
            for y in (139,161,180):oval(cx,cy+y,6,6,lemon)
for x in (0,676):
    box(x,0,x+92,768,wine)
    for j,w,c in [(1,7,gold),(11,2,lemon),(17,7,navy),(26,1,lemon),(65,1,lemon),(68,7,navy),(80,2,gold),(86,6,lemon)]:box(x+j,0,x+j+w,768,c)
    for y in range(0,768,64):
        flower(x+46,y+32,17,7,lemon,wine)
        line([(x+46,y),(x+26,y+32),(x+46,y+64),(x+66,y+32),(x+46,y)],gold,3)
for i in range(-768,768,4):line([(i,0),(i+1290,768)],'#a37247',.5)
paste(768,16,2)
# Inset and wrap the tile so trilinear filtering can't pull in the off-white
# atlas margin when a repeat passes through the middle of the cloth.
atlas.paste(atlas.crop((768,768,1536,784)),(768,0))
atlas.paste(atlas.crop((768,16,1536,32)),(768,784))

# Pierced pasteboard chain. Distinct rows and linen lacings.
begin(512,640,'#4f2c1b')
for i in range(8):
    y=i*80
    box(0,y+1,512,y+77,random.choice(['#d79f61','#edbd7e','#f2c789']))
    box(1,y+2,510,y+4,'#ffe9ae');box(1,y+75,511,y+77,'#ac703b')
    for col in range(38):
        for row in range(6):
            u,v=52+col*11,y+10+row*11
            # Top rank programs the independent harness lifts in engines.mjs.
            if (cos(i*1.3+row*.26)*sin(col*.38+i*.55)>.29) != (row>0 and random.random()<.19):
                oval(u,v+1,4,4,'#ffda9c');oval(u,v-1,3.7,3.7,'#37201c')
    for k in (34,477):oval(k,y+40,7,7,'#432622')
    for k in (12,255,500):
        for j in (10,67):oval(k,y+j,5,5,'#6a4125')
        for j in (0,80):
            line([(k,y+j),(k,y+(10 if j==0 else 67))],'#452718',7)
            line([(k-1,y+j),(k-1,y+(10 if j==0 else 67))],'#fcf5cd',4)
paste(0,896,3)

# Two framed trade labels, engraved typographic hierarchy with drop shadow.
for j,(title,subtitle,bg,txt) in enumerate([
        ('CYLINDER  PRESS','PRINTING  BY  STEAM', '#103637','#ffd993'),
        ('JACQUARD  LOOM','FIGURED  SILKS', '#541f21','#ffe3a4')]):
    begin(1008,212,bg)
    for k,w in ((4,5),(14,2),(20,1)):
        box(k,k,1007-k,211-k,txt,w)
    for x in (65,943):
        for y in (54,158):flower(x,y,21,8,txt,bg)
        oval(x,106,26,26,txt,3); flower(x,106,20,9,txt,bg)
    ink(506,81,title,808,80,'#261a1a',5,'SuperClarendon')
    ink(503,77,title,808,80,txt,5,'SuperClarendon')
    ink(504,157,subtitle,468,35,txt)
    for x in (118,770):
        box(x,154,x+120,157,txt);box(x+13,161,x+107,162,txt)
    paste(528,888+j*218,2)

# Straight-grained mahogany with occasional fiddleback. Tint per timber in the mesh.
y,x=np.mgrid[0:204,0:1008]
v=y+2.7*np.sin(x*.013+y*.041)+3.4*np.cos(x*.0062+y*.07)
f=204+11*np.sin(v*.54)+7*np.cos(v*1.36)+8*np.sin(v*.138)+9*np.sin(v*2.6)+5*np.sin(x*.012+v*.25)+rng.normal(0,6,v.shape)
g=np.stack([f+24,f,f*.9-4],axis=2)
atlas.paste(Image.fromarray(g.clip(0,255).astype('uint8')),(528,1330))
if __name__ == '__main__':
    output=Path('london/assets/engines.webp')
    for scale in (1280, 1152, 1088, 1024, 960):
        quality = 68
        atlas.resize((scale,scale), Image.Resampling.LANCZOS).save(output, method=6, quality=quality)
        if output.stat().st_size<169*1024: break
    print(output, quality, output.stat().st_size)
