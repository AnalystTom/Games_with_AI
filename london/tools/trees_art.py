"""Original Platanus x hispanica assets. Run locally with Python, numpy, scipy, Pillow.
All geometry, pigments, leaf outlines and textures are generated, no photos/inputs.
"""
from pathlib import Path
import math as m
import random as R
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance
from scipy.ndimage import map_coordinates, gaussian_filter

BASE = Path(__file__).resolve().parents[1]
ASSETS = BASE / 'assets'
WORK = BASE / 'work' / 'trees'
WORK.mkdir(parents=True, exist_ok=True)
rand = np.random.default_rng(87)
R.seed(1273)
U = R.uniform

def save(im, name, q):
    path = ASSETS / ('trees'+name+'.webp')
    im.save(path,quality=q,method=5)
    print(path.name, path.stat().st_size)

def plane_bark():
    H,W=1536,1024
    y,x=np.mgrid[0:H,0:W].astype('f')
    def n(s,t=None,a=x,b=y):
        data=rand.standard_normal((round(H/(t or s)),round(W/s))).astype('f')
        return map_coordinates(data,[b*(data.shape[0]/H),a*(data.shape[1]/W)],mode='grid-wrap',order=1 if s<4 else 3)
    # Domain-warped pigment layers; undercoat -> fresh plates -> old bark.
    def warp(): return sum(n(s,s*1.3)*s**.84*.41 for s in (112,50,23,10,5,2.5))
    a,b=x+warp(),y+warp()
    def patch(s):return n(s,s*1.35,a,b)+n(s*.33,s*.45,a,b)*.28+n(8,10,a,b)*.11+n(2)*.045
    def smooth(f,e):return np.clip(.5+f/e,0,1)
    def mix(p,q,v): return p+(q-p)*v[:,:,None]
    def blur(v,r): return gaussian_filter(v,r,mode='wrap')
    new,old,scales=patch(71),patch(102),patch(21)
    cream=np.array([212,196,151],dtype='f')
    c=mix(cream,np.array([173,167,132],'f'),smooth(new+.52,.18))
    c=mix(c,[152,144,120],smooth(new-.26,.07))
    c=mix(c,[120,120,93],smooth(old-.03,.16))
    c=mix(c,[116,103,86],smooth(old-.74,.19))
    c=mix(c,[167,160,138],smooth(scales-1.23,.16)*.65)
    # Vertical fissures break through the darker plates, and a thin bevel
    # at each free edge catches light. All noise is toroidal at the seams.
    fx=x+warp()*.2
    dark=smooth(.52*old+.36*new+.2,.75)
    crack=np.abs(n(12,58,fx,b)+.26*n(6,12,fx,b)+.08*n(3))
    scars=smooth(.095-crack,.13)*smooth(n(14,50)-.12,.6)
    h=.23*smooth(new+.52,.09)+.28*smooth(new-.26,.05)+.62*smooth(old-.03,.055)+.13*smooth(scales-1.23,.08)
    h+=dark*(.13*n(3,12,fx,b)+.18*n(12,56,fx,b)-.52*scars)
    pits=smooth(n(2,5,fx,b)-1.65,.45)
    h+=.05*n(1,2)-.22*pits
    edge=blur(h,1.3)
    relief=(edge-np.roll(edge,2,0))*.72+(edge-np.roll(edge,2,1))*.61
    tone=1+.06*n(136)+.037*n(25)+.028*n(6,8)+.07*n(1.3)+(.055*n(5,14,fx,b)-.4*scars)*dark-.23*pits
    tone+=relief+(h-blur(h,4))*.29
    c*=np.clip(tone,.26,1.42)[:,:,None]
    save(Image.fromarray(np.uint8(np.clip(c,0,255))),'Plane',85)
    # Tangent space microrelief for grazing light.
    h=blur(h,.73)
    normal=np.stack([(np.roll(h,1,1)-np.roll(h,-1,1))*1.3,(np.roll(h,-1,0)-np.roll(h,1,0))*1.3,np.ones_like(h)],2)
    normal/=np.linalg.norm(normal,axis=2)[:,:,None]
    save(Image.fromarray(np.uint8(127.5+127.5*normal)),'Rind',83)

# Symmetric five-lobed outline with slight independent damage to each margin.
SIDE=[(0,0),(.13,-.02),(.2,.03),(.31,.02),(.3,.07),(.43,.1),(.35,.185),(.33,.26),(.41,.28),(.42,.34),(.57,.5),(.46,.485),(.43,.56),(.32,.5),(.23,.51),(.185,.45),(.19,.65),(.14,.63),(.12,.79),(.085,.77),(0,1)]

def point(p,a,l):return (p[0]+m.sin(a)*l,p[1]-m.cos(a)*l)
def rgb(col):return tuple(round(max(0,min(255,a))) for a in col)

def spray(k):
    size=768
    S=2*size
    leaves=[];sticks=[];fruit=[]
    dense=k>=2
    scale=[1.13,.92,.65,.48][k]
    def leaf(p,a,l):
        stalk=l*U(.18,.42)
        q=point(p,a,stalk)
        sticks.append((p,q,l*.013,True))
        leaves.append((p[1]*-.68+U(-.33,.33)*S,q,a,l))
    def shoot(p,angle,length,width,depth):
        steps=7 if depth else 5
        a=angle
        turn=U(-.055,.055)
        phase=R.choice([-1,1])
        for j in range(steps):
            q=point(p,a,length/steps)
            sticks.append((p,q,width*(1-.78*j/steps),False))
            phase*=-1
            t=j/steps
            sign=1 if q[0]<S*.5 else -1
            if depth>0 and (j>=1 or depth==1):
                # Sinuous tertiary shoots, with a shorter pair at the tips.
                r=U(.38,.62)*(1.19-.72*t)
                if depth==2:r=U(.43,.6)*(1.14-.63*t)
                shoot(q,a+phase*U(.63,1.33),length*r,width*.48,depth-1)
            elif not depth:
                leaf(q,a+phase*U(.65,1.93),U(.075,.135)*S*scale)
                if U(0,1)<.49:leaf(q,a-phase*U(.41,1.7),U(.07,.11)*S*scale)
                if U(0,1)<.032:
                    ball=point(q,m.pi+U(-.25,.25),S*.113*scale)
                    sticks.append((q,ball,1.6*scale,True));fruit.append((ball,U(.009,.016)*S*scale))
            a+=turn+U(-.145,.145)+.035*sign
            p=q
        leaf(p,a,U(.09,.126)*S*scale)
    if dense:
        shoot((S*.51,S*.987),U(-.09,.13),S*.776,23,2)
        if k==3:shoot((S*.51,S*.987),-.55,S*.67,15,2)
    else:
        for a in [-.6,.11,.55][:3 if k else 2]:shoot((S*.5,S*.99),a+U(-.12,.12),S*(.73 if abs(a)>.4 else .825),15,1)
    # Fit the branch in the tile leaving enough transparent gutter for mips.
    ext=[(p[0]+dx*l*1.12,p[1]+dy*l*1.12)for _,p,a,l in leaves for dx,dy in [(-1,-1),(1,1)]]+[b for a,b,w,p in sticks]
    lo,hi=np.min(ext,0),np.max(ext,0)
    sc=min(.969*S/max(hi[0]-S*.5,S*.5-lo[0])/2,.964*S/(hi[1]-lo[1]))
    def proj(p):return ((p[0]-S*.5)*sc+S*.5,(p[1]-hi[1])*sc+S*.984)
    im=Image.new('RGBA',(S,S),(91,109,46,0));d=ImageDraw.Draw(im)
    for p,q,w,petiole in sticks:
        p,q=proj(p),proj(q)
        d.line((p,q),fill=(121,114,57) if petiole else (92,73,47),width=max(1,round(w*sc)))
        if w>4:d.line((p,q),fill=(145,133,84),width=max(1,round(w*sc*.35)))
    for p,r in fruit:
        x,y=proj(p);r*=sc
        d.ellipse((x-r,y-r,x+r,y+r),fill=(139,108,54))
        for j in range(52):
            a=U(0,6.28); rad=r*m.sqrt(U(.01,1));dx,dy=m.cos(a)*rad,m.sin(a)*rad
            d.ellipse((x+dx-1,y+dy-1,x+dx+1,y+dy+1),fill=rgb(np.array([146,110,60])*U(.6,1.25)*(1-.43*dy/r)))
    for i,(_,p,a,l) in enumerate(sorted(leaves)):
        if i in {len(leaves)//3,len(leaves)*2//3}:
            # Retain real gaps and darken underlying leaves as the shoot grows.
            alpha=im.getchannel('A');im=Image.blend(im,Image.new('RGBA',im.size,(22,38,22,255)),.18);im.putalpha(alpha);d=ImageDraw.Draw(im)
        p=proj(p);l*=sc; w=U(.44,1.11)*l
        bend=U(-.24,.24)
        def xy(x,y):
            return point(point(p,a,l*y),a+m.pi/2,x*w+bend*y*y*l)
        f=U(0,1)
        colour=np.array([76+59*f,115+31*f,61-13*f])
        if U(0,1)<.029:colour=np.array([173.,142.,53.])
        colour*=U(.60,1.30)
        for s in (-1,1):
            outline=[xy(x*s*U(.91,1.09),y*U(.942,1.057)) if x else xy(x,y) for x,y in SIDE]
            half=colour*U(.79,1.19)
            d.polygon(outline+[xy(0,.5)],fill=rgb(half))
            for idx in (6,12,16,19):
                d.polygon((p,outline[idx],outline[idx-1]),fill=rgb(half*U(.85,1.13)))
            d.line(outline[8:],fill=rgb(half*1.17),width=1)
            for x,y in ((.368,.112),(.51,.475),(.112,.735)):
                d.line([p,xy(s*x*.53,y*.63),xy(s*x,y)],fill=rgb(half*1.22+[11,9,5]),width=max(1,int(l*.009)))
        d.line([p,xy(0,.41),xy(0,.75),xy(0,.95)],fill=rgb(colour*1.23+[14,14,6]),width=max(1,int(.012*l)))
    im=im.resize((size,size),Image.Resampling.LANCZOS)
    data=np.array(im);alpha=data[:,:,3]
    data[:,:,:3][alpha<10]=[88,108,43]
    print(k,len(leaves),'cover',round(np.mean(alpha/255),2))
    return Image.fromarray(data)

def cluster(sprays):
    # A whole twig fan replaces many individual shoots in the distance.
    # Keep a dark core of overlapping lobes even after aggressive minification.
    im=Image.new('RGBA',(768,768),(68,89,40,0))
    for x,y,w,angle,f,i in [
        (347,388,666,37,.63,2),(420,417,686,-41,.74,0),
        (416,448,650,-64,.73,2),(299,427,629,72,.66,1),
        (478,314,519,-20,.94,0),(281,345,506,28,.84,2),
        (426,386,677,6,.89,2),(358,538,448,105,.72,1),
        (493,458,440,-93,.77,0),(285,467,440,52,.82,1),
        (385,269,429,5,1.13,0),(323,362,397,16,.89,2),
        (563,363,338,-47,1.0,1),(196,334,332,57,1.01,1)]:
        sp=ImageEnhance.Brightness(sprays[i]).enhance(f)
        sp=sp.resize((w,w),Image.Resampling.LANCZOS).rotate(angle,Image.Resampling.BICUBIC,expand=True)
        im.alpha_composite(sp,(x-sp.width//2,y-sp.height//2))
    # Fit everything inside a gutter, including diagonal leaves.
    im=im.resize((744,744),Image.Resampling.LANCZOS)
    out=Image.new('RGBA',(768,768),(73,94,41,0));out.paste(im,(12,12))
    return out

if __name__=='__main__':
    import sys
    if 'sprays' not in sys.argv:plane_bark()
    if 'bark' not in sys.argv:
        atlas=Image.new('RGBA',(1536,1536))
        sprays=[spray(i) for i in range(3)]
        for k,im in enumerate(sprays+[cluster(sprays)]):atlas.paste(im,(k%2*768,k//2*768))
        save(atlas,'Sprays',89)
