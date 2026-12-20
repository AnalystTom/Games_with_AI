"""Draw the enamels, marquetry and original binocular views for wonders.mjs.
Rebuild from the workspace root on macOS with Pillow and numpy; no image inputs.
"""
from functools import lru_cache
from math import cos, sin, pi, tau
from pathlib import Path
import random
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps

OUT = Path(__file__).resolve().parents[1] / 'assets' / 'wonders.webp'
S = 3
rng = random.Random(1851)
atlas = Image.new('RGB', (2048, 1024), '#603524')
navy, dark, light, gold, old, red = '#132b42', '#170f13', '#fff1ca', '#eab357', '#895227', '#922c21'


@lru_cache(None)
def typeface(size, style=1, name='Baskerville'):
    return ImageFont.truetype('/System/Library/Fonts/Supplemental/' + name + '.ttc', round(size * S), index=style)


def start(w, h, fill):
    global sheet, d
    sheet = Image.new('RGB', (w*S, h*S), fill)
    d = ImageDraw.Draw(sheet)


def finish(x, y):
    atlas.paste(sheet.resize((sheet.width//S, sheet.height//S), Image.Resampling.LANCZOS), (x, y))


def coords(seq):
    return tuple(round(x*S) for x in seq)


def line(points, col, width=1):
    d.line([coords(p) for p in points], fill=col, width=max(1, round(S*width)), joint='curve')


def poly(points, col):
    d.polygon([coords(p) for p in points], fill=col)


def oval(x, y, a, b, fill=None, edge=None, width=1):
    d.ellipse(coords((x-a, y-b, x+a, y+b)), fill, edge, max(1, round(S*width)))


def box(x, y, w, h, fill=None, edge=None, width=1, r=0):
    d.rounded_rectangle(coords((x, y, x+w, y+h)), round(S*r), fill, edge, max(1, round(S*width)))


def text(x, y, txt, size, col, style=1, name='Baskerville', angle=0, scale=1):
    f = typeface(size, style, name)
    l, t, r, b = f.getbbox(txt)
    stamp = Image.new('L', (r-l+4, b-t+4))
    ImageDraw.Draw(stamp).text((2-l, 2-t), txt, fill=255, font=f)
    if scale != 1:
        stamp = stamp.resize((int(stamp.width*scale), stamp.height), Image.Resampling.LANCZOS)
    if angle:
        stamp = stamp.rotate(angle, expand=True, resample=Image.Resampling.BICUBIC)
    sheet.paste(col, (round(S*x-stamp.width/2), round(S*y-stamp.height/2), round(S*x-stamp.width/2)+stamp.width, round(S*y-stamp.height/2)+stamp.height), stamp)


def star(x, y, r, col, n=4, a=0):
    poly([(x+sin(a+i*pi/n)*r*(.27 if i%2 else 1), y-cos(a+i*pi/n)*r*(.27 if i%2 else 1)) for i in range(n*2)], col)


def flower(x, y, r, col):
    for i in range(8):
        a = i*pi/4
        poly([(x+sin(a+u)*k*r, y+cos(a+u)*k*r) for u, k in [(0,.16),(.33,.64),(0,1),(-.33,.64)]],col)
    oval(x,y,r*.19,r*.19,gold)


def dial():
    start(1024, 1024, old)
    def ring(r, fill=None, edge=None, width=1):
        oval(512,512,r,r,fill,edge,width)
    def pos(a,r):
        return 512+r*sin(a),512-r*cos(a)
    for r, col in [(510,dark),(501,gold),(493,old),(489,light),(478,navy),(469,light),(449,old),(447,light),(342,gold),(339,old),(335,navy),(287,gold),(282,old),(278,light),(274,navy),(268,'#0f304e')]:
        ring(r,col)
    for r, c in [(465,old),(458,old),(442,old),(350,old),(346,red),(331,gold),(325,gold),(298,gold),(291,gold),(237,'#597689'),(172,'#597689'),(99,'#597689')]:
        ring(r,None,c,1.3)
    for j in range(300):
        a=tau*j/300
        if j%5 == 0:
            line([pos(a,450),pos(a,472)],dark,4 if j%25 else 7)
            oval(*pos(a,482),3,3,light)
        else:
            line([pos(a,458),pos(a,466)],old,1.1)
        if j%2==0:
            line([pos(a,292),pos(a,297)],gold,.9)
    for j in range(60):
        a=tau*j/60
        oval(*pos(a,399),4,4,old)
        oval(*pos(a,400),2.4,2.4,gold)
        if j%5==0:
            label=['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI'][j//5]
            text(*pos(a,395),label,103,dark,2,'Bodoni 72',-j*6,.6 if len(label)>2 else .72)
            text(*pos(a+.262,312),['JAN','FEB','MAR','APR','MAI','JUN','JUL','AUG','SEP','OCT','NOV','DEC'][j//5],24,light,1,'Baskerville',-j*6-15)
            flower(*pos(a,312),12,gold)
            star(*pos(a+.262,397),12,red)
    # Engraved turning sky. Great circles and a slightly eccentric ecliptic.
    for j in range(24):
        a=tau*j/24
        line([pos(a,20), pos(a,269)],'#45617c',.7)
        oval(*pos(a,256),2,2,gold)
    for j in range(14):
        oval(482+j*.45,516,209+j,208+j,None,'#567487' if j not in (0,13) else '#deb16d',.65)
    for i in range(290):
        x,y=pos(rng.random()*tau, 254*rng.random()**.48)
        r = rng.uniform(.6,2)
        if i%14==0:
            star(x,y,r*4.8,light)
        else:
            oval(x,y,r,r,light if i%2 else '#bfaca1')
    for i in range(9):
        pts=[pos((i*.111+rng.uniform(-.04,.04))*tau,rng.uniform(96,237)) for j in range(5)]
        line(pts,'#b3a972',.8)
        for x,y in pts:
            star(x,y,6,gold,4)
            oval(x,y,2.5,2.5,light)
    for i in range(32):
        a=tau*i/32
        poly([pos(a-.07,58),pos(a,123 if i%2 else 87),pos(a+.07,58)],gold if i%2 else light)
    ring(62,old);ring(58,gold);ring(53,'#ffd884')
    finish(0,0)


def label(x, y, w, h, colour):
    start(w, h, colour)
    for inset, edge, weight in [(6,gold,2),(11,old,1),(16,gold,1.6)]:
        box(inset,inset,w-2*inset,h-2*inset,None,edge,weight,12)
    for side in (-1,1):
        for sign in (-1,1):
            xx=w/2+side*(w/2-22);yy=h/2+sign*(h/2-22)
            flower(xx, yy, 12, gold)
            for j in range(3):
                line([(xx-side*(18+12*j+t*2),yy-sign*(7+4*j+6*sin(t*.4))) for t in range(14)],gold,.8)


def lettering():
    label(1024,0,1024,152,'#103940')
    for n,c in [(3,dark),(0,light)]:
        text(512,72+n,'LE  STÉRÉOSCOPE',107,c,2,'Bodoni 72',scale=.915)
    for x in (80,944):
        flower(x,76,31,gold)
    finish(1024,0)
    label(1024,404,512,244,'#681f1e')
    text(256,55,'VISION  BINOCULAIRE',28,light)
    for side in (-1,1):
        a,b = 256+side*40,256+side*115
        oval(a,178,23,13,None,gold,2);oval(a,177,9,9,light);oval(a,177,5,5,dark)
        for sign in (-1,1):
            line([(a+sign*13,165),(a-sign*17,144),(b+sign*30,94)],gold,1.4)
            line([(a-sign*17,144),(256+sign*22,86)],light,1.1)
        oval(a,144,26,4,'#c2ddd7');box(b-36,85,72,9,light)
        flower(256+side*194,124,19,gold)
    star(256,92,17,light,8)
    text(256,211,'PAR LE PROF. BREWSTER',16,gold)
    finish(1024,404)
    label(1536,404,512,244,navy)
    text(256,64,'A S T R O N O M I S C H E',28,gold)
    text(256,129,'U H R',95,light,2,'Bodoni 72')
    text(256,194,'mit  Musikwerk',36,gold,2)
    for x in (94,418):
        flower(x,124,31,gold)
    finish(1536,404)
    label(1664,904,384,120,navy)
    text(192,46,'DUBOSCQ–SOLEIL',31,light)
    text(192,85,'P A R I S',23,gold)
    finish(1664,904)


def vistas(city):
    # Print a pair from common pen strokes, changing the disparity with depth.
    start(512,252,'#deb475' if city else '#d3af77')
    for i in [0,1]:
        shift = 1-i*2
        rand = random.Random(37)
        x=133+i*246
        ink, cream, mist = '#402e29', '#f7e4bb', '#bfa687'
        for k,c in [(0,ink),(4,cream),(7,ink),(10,'#b8c0b4' if city else '#a7b9c1')]:
            box(x-110+k,10+k,220-2*k,223-2*k,c,None,r=31-k)
        # Mask the paired image to rounded gilt mounts.
        local = sheet.copy()
        for j in range(23):
            xx=x+rand.uniform(-100,90);yy=rand.uniform(25,87)
            oval(xx,yy,rand.uniform(5,29),rand.uniform(.8,3),cream)
        for j in [0,1]:
            pts=[(x-104+u*8+shift*j,105-rand.uniform(0,21)-(.3 if city else 1)*(1+cos(u*.62))*27+22*j) for u in range(27)]
            poly(pts+[(x+108,147),(x-110,147)], '#9d9383' if j else '#859294')
            line(pts,cream,1)
        box(x-110,136,220,85,'#a19e87' if city else '#819197')
        for j in range(74):
            xx=x+rand.uniform(-105,99); yy=rand.uniform(140,215)
            line([(xx,yy),(xx+rand.uniform(7,30),yy+1)],ink if j%4==0 else cream,.65)
        for j in range(15):
            xx=x-110+15*j+shift*2; yy=rand.randint(98,122)
            box(xx,yy,17,137-yy,cream,ink,.9)
            poly([(xx-1,yy),(xx+6,yy-8),(xx+17,yy)],ink)
            for k in range(3):
                box(xx+3+4*k,yy+5,2,5,ink)
        if city:
            u=x+shift*3
            oval(u,82,27,29,ink)
            oval(u-5,82,21,28,'#9a9b8e')
            for k in range(5):
                line([(u-2+k*.65,54),(u-19+k*8,81)],cream,.8)
            box(u-3,47,6,8,cream,ink);line([(u,40),(u,50)],ink,1.6)
            for k,v in enumerate((27,31,36)):
                box(u-v,80+12*k,v*2,15,cream,ink,1)
                for j in range(8):box(u-v+3+j*(2*v-4)/8,83+k*12,3.5,10,ink)
            box(u-46,112,92,24,cream,ink)
            poly([(u-51,112),(u,98),(u+51,112)],ink)
            for k in range(-5,6):box(u+k*8-2,115,4,20,ink)
        else:
            u=x+42+shift*3
            box(u,87,15,50,cream,ink);poly([(u-2,89),(u+7,51),(u+17,89)],ink)
            for j in range(2):box(u+3+j*6,92,3,9,ink)
            for k in [0,1]:
                u=x-33+k*65+shift*6;v=178+k*17
                poly([(u-19,v),(u+21,v),(u+13,v+6),(u-12,v+6)],ink)
                line([(u,v-29),(u,v+2)],ink,1.3);poly([(u+1,v-28),(u+1,v-2),(u+15,v-4)],cream)
        if city:
            for n in range(-2,3):
                u=x+51*n+shift*5
                box(u-26,141,52,7,ink)
                for k in range(6):
                    oval(u-25,150+k*3,9-k*.7,7,ink)
                    line([(u-24,149+k*3),(u-19,149+k*3)],cream,.8)
                line([(u+21*cos(j*pi/24),166-18*sin(j*pi/24)) for j in range(25)],ink,3)
        for k in (-1,1):
            u=x+k*85+shift*9
            poly([(u-5,201),(u+6,204),(u,98)],ink)
            for j in range(53):
                xx=u+rand.uniform(-25,25);yy=rand.uniform(65,127)+abs(xx-u)*.9
                line([(u,159),(xx,yy)],ink,1.3)
                oval(xx,yy,rand.uniform(2,11),rand.uniform(2,8),ink if j%5 else old)
            for j in range(22):
                oval(u+rand.uniform(-35,35),rand.uniform(190,214),rand.uniform(5,19),rand.uniform(4,10),ink)
        mask=Image.new('L',sheet.size)
        ImageDraw.Draw(mask).rounded_rectangle(coords((x-99,21,x+99,221)),23*S,255)
        sheet.paste(local,(0,0),ImageOps.invert(mask))
        for k in (-1,1):
            for v in (24,218):flower(x+99*k,v,9,old)
    finish(1024 if city else 1536,152)


def surfaces():
    rand=np.random.default_rng(1851)
    def noise(x,y):
        return np.array(Image.fromarray(rand.normal(size=(y,x)).astype('f')).resize((384,376),Image.Resampling.BICUBIC))
    y,x=np.mgrid[0:376,0:384]
    t=x*.21+noise(5,6)*.69+noise(4,2)*3.4+noise(16,18)*.13
    grain=1+noise(28,5)*.085+np.sin(t)*.075+np.sin(t*4)*.033+noise(140,6)*.04+noise(384,376)*.019
    wood=np.stack([grain*195,grain**1.6*112,grain**2*66],axis=-1).clip(0,255).astype('uint8')
    atlas.paste(Image.fromarray(wood),(1024,648))
    start(256,376,navy)
    for i in range(-1,7):
        for j in range(-1,5):
            x,y=j*85+(i%2)*42.5, i*62
            line([(x,y-61),(x+42,y),(x,y+61),(x-42,y),(x,y-61)],'#54605c',2)
            flower(x,y,23,'#606b66')
            for v in (-1,1):star(x,y+v*35,6,gold)
    finish(1408,648)
    start(256,256,'#13141c')
    for i in range(125,0,-1):
        v=i/126
        oval(128,128,i,i,(int(13+27*v),int(26+55*v),int(43+78*v)))
    oval(138,145,95,91,'#142538');oval(144,140,71,67,'#0b1621')
    for i in range(3):
        poly([(26+i*31,95-i*22),(48+i*31,62-i*16),(80+i*27,90-i*19),(65+i*27,109-i*19)],'#b4dfe6' if i<2 else '#89b2c4')
    oval(74,54,12,10,'#ffffec');oval(191,185,17,10,'#528aaf');oval(201,175,6,5,light)
    oval(128,128,116,116,None,'#8aa9a4',3)
    finish(1664,648)
    start(128,128,'white');finish(1920,648)
    start(128,128,navy)
    oval(64,64,60,60,old,gold,3);oval(64,64,54,54,navy,light,2)
    flower(64,64,51,gold);flower(64,64,23,light);oval(64,64,8,8,red)
    finish(1920,776)


if __name__ == '__main__':
    dial(); lettering(); vistas(True); vistas(False); surfaces()
    # Leave the optical plates crisp. Both axes shrink in the same proportion.
    image = atlas.resize((1536,768), Image.Resampling.LANCZOS)
    for quality in range(76, 29, -3):
        image.save(OUT, 'WEBP', quality=quality, method=6)
        if OUT.stat().st_size < 169*1024:
            break
    assert OUT.stat().st_size < 170*1024
    print(OUT.name, OUT.stat().st_size, 'bytes; quality', quality)
