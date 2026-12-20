"""Draw the courts' enamel, cabinet-work, woven goods and exhibition letterpress.
Run from workspace root on macOS, Pillow + numpy. No external artwork.
"""
from pathlib import Path
from math import pi, sin, cos
from functools import lru_cache
import numpy as np
from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parents[1] / 'assets' / 'salons.webp'
ATLAS = Image.new('RGB',(2048,2048),'#ccae80')
S = 3
pi2 = pi*2
rng = np.random.default_rng(1851)

# The signs have to stand up to being seen at the far end of a six-foot cabinet
# as well as from across the entire nave. Keep the fine hairlines on the cards.
inscriptions = [
 ('EAST INDIA','Indian pottery','Benares'),('INDIAN SHAWLS','Kincob silks','Dacca muslins'),
 ('BOMBAY','Carved furniture','Black wood'),('INDIAN MODELS','Native vessels','Cochin'),
 ('BENARES','Gold embroidery','The royal bed'),('COVENTRY','Woven ribbons','Figured silk'),
 ('MANCHESTER','Printed calicoes','Cotton goods'),('LOUGHBOROUGH','Church bells','Taylor & Sons'),
 ('MEDIÆVAL COURT','Encaustic tiles','Minton & Co.'),('BIRMINGHAM','Electro-plate','Silver gilt'),
 ('STAFFORDSHIRE','Earthenware','Porcelain'),('GREAT BRITAIN','Models of ships','Naval architecture'),
 ('MUSICAL INSTRUMENTS','Church organ','Diapason pipes'),('MACHINERY','Fly wheels','Models & parts'),
 ('CABINET WORK','Sideboards','Carvings in oak'),('STAINED GLASS','Painted windows','Glass & colours'),
 ('FRANCE','Bronzes','Ornamental art'),('SÈVRES','Vases','Hard porcelain'),
 ('PARIS','Gilt furniture','Mirrors & chairs'),('LYONS','Brocaded silks','Velvet & satin'),
 ('BELGIUM','Lace','Brussels'),('VIENNA','Musical clocks','Enamel'),
 ('AUSTRIA','Bohemian glass','Cut & coloured'),('SAXONY','Vases & dishes','Dresden china'),
 ('TURKEY','Perfumed oils','Constantinople'),('PERSIA','Needlework','Silk & gold'),
 ('TUNIS','Carpets','Cloth of camel’s hair'),('CHINA','Painted vases','Porcelain'),
 ('SWITZERLAND','Time keepers','Watches & clocks'),('SMYRNA','Turkey carpets','Rugs & woollens'),
 ('CRYSTAL GLASS','Table glass','Flint & coloured'),('BRUSSELS','Tapestries','Carpets & linens')]

@lru_cache(maxsize=180)
def font(size,style):
    return ImageFont.truetype('/System/Library/Fonts/Supplemental/Baskerville.ttc',size*S,index=style)

def dims(a): return [int(round(v*S)) for v in a]
def rect(a,c,b=None,l=1): d.rectangle(dims(a),fill=c,outline=b,width=max(1,round(l*S)))
def poly(a,c): d.polygon(dims(a),fill=c)
def line(a,c,w=1): d.line(dims(a),fill=c,width=max(1,round(w*S)),joint='curve')
def circle(x,y,r,c,b=None,l=1): d.ellipse(dims([x-r,y-r,x+r,y+r]),fill=c,outline=b,width=round(l*S))

def tile(w,h,bg):
    global im,d,W,H
    W,H=w,h;im=Image.new('RGB',(W*S,H*S),bg);d=ImageDraw.Draw(im)

def mount(x,y,noise=0,vignette=0):
    q=im.resize((W,H),Image.Resampling.LANCZOS)
    if noise or vignette:
        b=np.asarray(q).astype(float); v,u=np.mgrid[-1:1:complex(H),-1:1:complex(W)]
        b=b*(1-vignette*(u**4+v**4)[:,:,None])+rng.normal(0,noise,(H,W,1))
        q=Image.fromarray(np.clip(b,0,255).astype('uint8'))
    ATLAS.paste(q,(x,y))

def letters(t,y,sz,w,ink,style=1,spacing=0,off=0):
    f=font(sz,style); a=[f.getlength(k)+spacing*S for k in t]; ww=sum(a)-spacing*S
    l=Image.new('L',(int(ww+8*S),sz*S*2));ll=ImageDraw.Draw(l)
    x=4*S
    for i,k in enumerate(t):ll.text((x,sz*S),k,255,font=f,anchor='ls');x+=a[i]
    l=l.crop(l.getbbox());l=l.resize((round(min(l.width,w*S)),l.height),Image.Resampling.LANCZOS)
    im.paste(ink,(int((W*S-l.width)/2+off*S),int(y*S-l.height/2)),l)

def diamond(x,y,r,h,c): poly([x-r,y,x,y-h,x+r,y,x,y+h],c)
def flower(x,y,r,a,b,n=8,rad=0):
    for j in range(n):
        p=j*pi2/n+rad;u,v=r*cos(p),r*sin(p); m=2./n
        poly([x,y,x+.6*u-m*v,y+.6*v+m*u,x+u,y+v,x+.6*u+m*v,y+.6*v-m*u],a)
    circle(x,y,r*.29,b);circle(x,y,r*.115,a)

def frame(t,c,w=1):rect([t,t,W-t,H-t],None,c,w)

gold='#e8b456'; pearl='#fff0bd'; brass='#a5652f'; black='#351f20'
for i,(title,l1,l2) in enumerate(inscriptions):
    bg,fg=[('#732227','#ffe19a'),('#1f4145','#ffe7ac'),('#213955','#ffedae'),('#86402b','#fff0c9')][i//8]
    tile(512,84,bg);frame(5,gold,2);frame(10,'#cc9243',.9)
    for x in (34,478):
        flower(x,42,18,gold,pearl,8);circle(x,42,12,None,gold,.9)
    for x in (12,500):
        for y in (12,72):diamond(x,y,6,6,gold)
    letters(title,44,58,391,'#241723',1,3,2);letters(title,42,58,391,fg,1,3)
    mount(i%4*512,i//4*84,1,.13)
    tile(256,92,'#faedc6'); frame(6,brass,1);frame(9,'#653d29',1)
    letters(f'EXHIBITION.   ·   No. {i+71}.',20,11,194,'#4e3526',1,1)
    letters(l1,44,27,222,'#261d18',1,.15);letters(l2,68,20,211,'#622d26',2,.2)
    mount(i%8*256,672+i//8*92,2,.08)

# Struck medallions and flowering trees: in wool, glazed tiles and on the pots.
def arabesque(x,y,r,a,b,c,n=8):
    for rad,col in [(1,a),(.86,b),(.77,c)]:
        pts=[]
        for j in range(2*n):
            t=j*pi/n; h=r*rad*(1 if not j%2 else .67)
            pts += [x+h*cos(t),y+h*sin(t)]
        poly(pts,col)
    circle(x,y,r*.44,b,a,1.5);flower(x,y,r*.41,a,c,n)
    for j in range(n):
        u,v=cos(j*pi2/n)*r,sin(j*pi2/n)*r;circle(x+u*.56,y+v*.56,r*.043,b)

def spray(x,y,r,p,a,b):
    # A loose compound leaf, deliberately different on either side of the stem.
    def pt(t,h=0): return [x+r*(t*cos(p)-h*sin(p)),y+r*(t*sin(p)+h*cos(p))]
    line(pt(0)+pt(.55,.025)+pt(1),a,1.45)
    for j in range(6):
        u=.13+j*.125; e=(1-2*(j%2))*(1-.6*u)
        poly(pt(u)+pt(u+.14,.23*e)+pt(u+.32,.27*e)+pt(u+.16,.07*e),b)
    flower(*pt(1.04),r*.21,a,b,6)

fabrics=[('#95282c','#174150','#f4c470','#ffdfb2'),('#265771','#6b172d','#eab742','#ffe2a0'),
         ('#397968','#243955','#f4c86e','#feb567'),('#8b3450','#422939','#deb875','#d5d9b1'),
         ('#d5b17c','#973431','#385475','#ffefc2'),('#245674','#15263b','#e89735','#fdf1ce'),
         ('#d2ab64','#362b33','#97643f','#f7dea0'),('#1d3439','#492417',gold,pearl)]
for i,(a,b,c,e) in enumerate(fabrics):
    tile(256,392,a)
    if i==3:
        # A small woven Arcadia: classical folly, distant hills, winding
        # water and the great tree on the bank. Also the painted pier panel.
        for y in range(208):
            t=y/208;rect([0,y,256,y+1],(int(72+164*t),int(130+89*t),int(165+20*t)))
        circle(155,122,30,'#ffdf9c');circle(155,122,23,'#fff3c5')
        for x,y in ((78,103),(193,135),(137,147)):
            for j in range(8):
                xx=x+int(rng.normal()*18); r=3+rng.random()*9; circle(xx,y,r,'#f8e1bc')
            line([x-42,y+3,x+57,y+3],'#ffefce',3)
        for j,hue in enumerate(('#a69b93','#778e88','#407b80')):
            pts=[0,280]
            for x in range(0,264,8):pts.extend([x,175+16*j+14*sin(x*.047+j)+rng.normal()*4])
            poly(pts+[256,280],hue)
        rect([0,214,256,392],'#769893')
        for j in range(68):
            x,y=rng.uniform(53,201),rng.uniform(215,314);line([x-10,y,x+17,y],rng.choice(['#a3ada0','#f8dbaa','#477679']),1.4)
        poly([74,392,256,392,256,190,179,185,109,211,206,219,216,236,118,259,180,277,111,294,25,332],'#6a6836')
        for j in range(5):
            x=127+16*j;rect([x,150,x+9,201],'#b17d49');rect([x,153,x+5,200],pearl);rect([x-2,150,x+10,155],pearl)
        for y in range(3):rect([121-5*y,198+4*y,207+5*y,201+4*y],pearl,brass,1)
        poly([114,149,164,125,213,149],pearl);poly([130,146,164,131,198,146],brass);line([114,149,213,149],brass,3)
        poly([0,39,43,45,47,173,86,212,57,217,95,250,37,276,117,302,186,346,256,363,256,392,0,392],'#2e4542')
        for s in (-1,1):
            x=130+80*s;y=277-59*(s==1)
            line([x,y,x-6*s,143,x+13*s,33],'#372a22',9)
            for j in range(24):
                a=rng.uniform(-1,1);v=rng.uniform(36,166);u=x+a*33
                line([x,167,u,v],'#483225',3)
                circle(u,v,rng.uniform(10,24),rng.choice(['#334e41','#3b6449','#86944c','#58642e']))
        for j in range(80):
            x,y=rng.uniform(0,256),rng.uniform(292,390);circle(x,y,rng.uniform(2,12),rng.choice(['#263632','#675936','#b95931','#a88f49']))
        for k,col,w in [(3,b,30),(6,e,2),(10,c,15),(12,b,9),(25,c,3),(33,e,2)]:frame(k,col,w)
        for x in (28,228):
            for y in (28,364):flower(x,y,19,c,b,8)
    elif i<=4:
        for x in range(24,270,52):
            for y in range(14,406,52):
                if i==2 or i==4:
                    line([x-26,y,x,y+26,x+26,y,x,y-26,x-26,y],c,1.8); flower(x,y,17,c,b,6)
                    circle(x,y+26,4,e)
                else:
                    for s in (-1,1):spray(x,y+21,34,-pi/2+s*.57,c,b)
                    flower(x,y-10,10,e,c,8)
        if i!=4:
            for y in (78,314): arabesque(128,y,32,c,e,b)
            diamond(128,196,98,124,c);diamond(128,196,92,118,b)
            for x in (44,212): diamond(x,196,5,8,e)
            for y in (106,286): flower(128,y,15,c,e)
            arabesque(128,196,77,c,e,a,12 if i==0 else 8)
            arabesque(128,196,29,c,e,b)
        for k,col,w in [(6,b,26),(8,e,2),(27,c,2),(31,e,1)]:frame(k,col,w)
        for h in (0,1):
            for u in range(16,245,22):flower(u,16+360*h,10,c,e,6)
            for v in range(38,370,22):flower(16+224*h,v,10,c,e,6)
    elif i==5:
        # A pair of lancets: red and blue quarries, trefoils, rose-light above.
        for x in range(-4,265,22):
            for y in range(0,422,36):
                diamond(x,y,10,16,'#89a8a7');diamond(x+11,y+18,9,14,'#375da6')
                if (x+y)%3==0:flower(x+11,y+18,7,e,c,4)
        for x in (69,187):
            pts=[x-55,392,x-55,207,x-44,165,x,109,x+44,165,x+55,207,x+55,392]
            for w,k in [(16,b),(8,c),(4,b)]:line(pts,k,w)
            for y in (211,319):
                for u,v in ((0,23),(0,-23),(23,0),(-23,0)):circle(x+u,y+v,24,'#af2736',b,4)
                arabesque(x,y,36,c,e,b,6)
        circle(128,75,72,c,b,6);circle(128,75,65,b);arabesque(128,75,64,c,'#ae312c','#4b87bb',12);frame(5,b,7)
    elif i==6:
        # Rosette marquetry on a drawer-front.
        rect([0,0,256,392],'#693723'); frame(12,black,18);frame(21,e,2);frame(30,a,2)
        for j in (0,1):
            for k in (0,1):
                x,y=41+j*174,43+k*306
                for h in (0,1,2):spray(x,y,60+h*11,(pi if j else 0)+(.27+.44*h)*(1-2*j)*(1-2*k),e,a)
        diamond(128,196,87,119,a);diamond(128,196,83,114,b)
        for j in range(16):spray(128,196,62+(j%2)*10,pi*j/8,a,c)
        arabesque(128,196,41,e,c,b)
    else:
        rect([0,0,256,392],b); frame(10,c,2); frame(18,c,2)
        for x,y in ((128,133),(128,324)):
            if y<200:
                circle(x,y,105,c,black,4);circle(x,y,93,e,b,3);circle(x,y,61,None,c,2)
                for j in range(60):
                    p=j*pi/30;u,v=sin(p),-cos(p)
                    line([x+88*u,y+88*v,x+83*u,y+83*v],b,1 if j%5 else 2)
                    if j%5==0:letters(('XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI')[j//5],y+73*v,18,40,black,1,0,73*u)
                for p,v in [(-1,48),(.85,76)]:line([x,y,x+v*sin(p),y-v*cos(p)],b,4)
                circle(x,y,6,c,b)
            else:
                for s in (-1,1):spray(x+s*26,349,76,-pi/2+s*.57,c,brass)
                line([128,235,128,324],gold,5);circle(x,y,32,c,b,3);flower(x,y,28,e,brass,12)
    mount(256*i,1040,3,.12)

# Banded porcelains and damascened metal, mapped round the belly, not projected.
for i,(a,b,c,e) in enumerate([('#e9debc','#164474','#4885a6','#b08040'),('#216585','#f9dfb0','#d2b859','#f49380'),('#aa502f','#74b8a8','#fcc561','#f3d067'),('#d09855','#603027','#f1ce83','#f5cf73')]):
    tile(320,216,a)
    for x in range(0,362,80):
        if i==0:
            for s in (-1,1):spray(x,161,61,-pi/2+s*.51,b,c)
            flower(x,76,26,b,c,7);flower(x,76,15,a,b,8)
        elif i==1:
            for s in (-1,1):spray(x,133,41,-pi/2+s*.77,c,c)
            circle(x,109,27,c);circle(x,109,24,'#f9e5bf',brass,1.5)
            for s in (-1,1):spray(x,125,23,-pi/2+s*.58,'#ba4850','#528069')
            flower(x,104,13,'#b94349','#f4c671',7)
            for j in range(12):circle(x+32*sin(j*pi/6),109+37*cos(j*pi/6),2.25,b)
            diamond(x+40,109,7,38,c)
        else:
            arabesque(x,109,43,c,b,e);flower(x+40,65,11,e,c);flower(x+40,150,11,e,c)
    for j in (0,1):
        y=32+152*j
        rect([0,y-12,320,y+12],b)
        for x in range(0,344,24):flower(x,y,10,a,c,8)
        for k in (-1,1):line([0,y+k*16,320,y+k*16],e,4)
    mount(i*320,1432,1.4,.04)
for i,(a,b,c,e) in enumerate(fabrics[:3]):
    tile(256,216,a)
    for j in range(6):
        for k in range(5):
            x,y=48*j+(k%2)*24,48*k
            flower(x,y,21,c,b,6);flower(x,y,15,b,c,6);circle(x,y,6,e)
            line([x-24,y,x,y+24,x+24,y,x,y-24,x-24,y],c,1.6)
    mount(1280+i*256,1432,2,.09)

# National colours, including the black and gold Habsburg bicolour.
red,blue,ivory='#b82432','#213960','#fff4d8'
for i in range(8):
    tile(192,112,red)
    if i==0:
        rect([0,0,192,112],blue)
        for p in ([0,5,192,107],[0,107,192,5]):line(p,ivory,20)
        for g in (-1,1):
            for k in (-1,1):line([96,56+g*4*k,96+g*96,56+k*52+g*4*k],red,7)
        for w,a in [(33,ivory),(19,red)]:line([96,0,96,112],a,w);line([0,56,192,56],a,w)
    elif i==1 or i==2:
        rect([0,0,66,112],blue if i==1 else '#252333');rect([66,0,126,112],ivory if i==1 else '#edb92d')
    elif i==3:
        circle(83,56,36,ivory);circle(93,56,29,red)
        pts=[]
        for j in range(10):
            r=16 if j%2==0 else 6.4;pts += [123-r*cos(j*pi/5),56-r*sin(j*pi/5)]
        poly(pts,ivory)
    elif i==4:
        rect([0,0,192,56],'#332a26');rect([0,56,192,112],'#e0a742')
    elif i==5:
        rect([81,17,111,95],ivory);rect([57,42,135,70],ivory)
    else:
        a,b,c,e=fabrics[(i-6)*2];rect([0,0,192,112],b);frame(8,c,3)
        for x in (34,158): flower(x,56,17,c,a,6)
        arabesque(96,56,43,c,a,e,10)
    mount(i*192,1648,1,.06)

tile(512,112,'#f6e3bd'); frame(8,brass,4)
for x in range(0,545,64):
    for s in (-1,1):spray(x,92,62,-pi/2+s*.47,'#9f4325','#37736b')
    flower(x,50,17,'#bf6236',gold,7)
mount(1536,1648,1,.1)

# Timber figure, watered silk and a bright neutral swatch for vertex colours.
for i in range(4):
    tile(512,288,'#ffffff')
    y,x=np.mgrid[0:288,0:512];n=rng.normal(0,1,(288,512))
    if i==0:
        t=y+.004*x+4*sin(.6)*np.sin(x*.025+y*.02)+9*np.sin(x*.006-y*.08)
        f=220+10*np.sin(t*.5)+6*np.sin(t*2.8)+13*np.sin(t*.125)+3*n+8*np.sin(.09*t+x*.02)
    elif i==1:
        t=x*.04+.6*np.cos(y*.051)+y*.018; f=237+4*n+6*np.sin(t*1.5)+5*np.sin(t*4)
    elif i==2:
        t=np.sin(.04*x+.02*y)+np.sin(.033*y+.012*x)+.04*n;f=230+6*n+9*np.cos(t*3)-17*(abs(t)<.06)
    else: f=253+0*n
    q=Image.fromarray(np.clip(f,0,255).astype('uint8')).convert('RGB');ATLAS.paste(q,(i*512,1760))

proof = ATLAS.resize((1536,1536), Image.Resampling.LANCZOS)
for q in (72,66,61,56,52,48,45,40,35,30,25):
    proof.save(OUT,quality=q,method=5)
    if OUT.stat().st_size < 289*1024:break
print(OUT,OUT.stat().st_size,'quality',q)
