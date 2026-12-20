"""Original portrait study, dress goods, hair, and engraved pocket guide, 1851.
Run from project root: python3 london/tools/visitorsPaint.py. No source images.
"""
from pathlib import Path
import numpy as np
from math import pi
from PIL import Image, ImageDraw

rng = np.random.default_rng(18510501)
N = 512
page = Image.new('RGB', (N*3,N*3), 'white')
v,u = np.mgrid[0:N,0:N] / (N-1)
sin,cos = np.sin,np.cos
def clamp(t): return np.clip(t,0,1)
def fade(t): return clamp(t)**2*(3-2*clamp(t))
def g(x,y,w,h): return np.exp(-((x/w)**2+(y/h)**2))
def noise(size):
    return np.asarray(Image.fromarray(rng.standard_normal((size,size)).astype('f')).resize((N,N),Image.Resampling.BICUBIC))
def tint(im,c,amount):
    f=clamp(amount)[...,None]
    im[:]=im*(1-f)+np.asarray(c)*f

def place(i,im):
    if not isinstance(im,Image.Image):
        im=Image.fromarray(np.uint8(np.clip(im,0,255))).convert('RGB')
    page.paste(im,(i%3*N,i//3*N))

def portrait(i):
    # Millimetres from lowest point of the chin, X is arc length. Orbital
    # folds, philtrum, nostrils, smile etc. line up with relief in visitors.mjs.
    x=(u-.5)*270; y=(1-v)*240; a=abs(x); female=i==1
    col=np.zeros((N,N,3))+[239,178,141]
    shade=.99-.17*fade((a-42)/85)-.21*fade((41-y)/38)-.28*fade((y-144)/53)
    shade+=.038*sin(x*.087+.4)*sin(.07*y)+.022*noise(27)+.018*noise(87)+.028*noise(456)
    col*=shade[...,None]
    tint(col,[127,67,57], .43*g(a-40,y-88,37,20)+.32*g(a-83,y-90,22,67))
    tint(col,[197,83,73], .30*g(a-48,y-74,26,16)+.44*g(a-127,y-83,16,40))
    tint(col,[255,218,178], .33*g(a-40,y-84,22,6)+.48*g(a-31,y-139,22,15)+.26*g(x,y-23,15,9))
    tint(col,[255,208,175], .24*g(a-12,y-82,24,53))
    tint(col,[147,76,62], .43*g(a-12,y-92,6,17)+.4*g(a-9,y-72,12,7)+.24*g(a-3,y-57,2,6))
    tint(col,[244,133,102],.36*g(x,y-76,14,10))
    tint(col,[255,222,186],.59*g(x+1,y-93,4,16)+.57*g(x+2,y-77,5,3)+.36*g(a-11,y-73,3,2))
    tint(col,[129,65,47],.64*g(x,y-67-1.5*abs(x)/8,13,3)+.4*g(a-15,y-72,1.7,4))
    tint(col,[62,28,20],.99*g(a-9.1,y-68-.35*(a-9),3.5,1.85))
    tint(col,[114,65,43], .31*g(a-16-.53*(70-y),y-60,2.1,11)+.28*g(x,y-33,15,3))
    tint(col,[255,219,191], .20*g(a-20-.53*(70-y),y-60,2.8,14))
    if not female:
        tint(col,[82,69,66],(.225+.049*noise(246)+.101*noise(512))*clamp(.87*fade((56-y)/23)+.7*fade((a-42)/14)*fade((95-y)/35)+.68*g(x,y-56,27,7)))
    # Upper and lower lip planes, bowed smile with a central glint.
    seam=46+4.0*(a/24)**2+1.16*g(x,y-46,4,8)+.42*sin(.18*x)
    d=y-seam; k=clamp(1-(a/25)**1.9)
    tint(col,[151,52,41],.86*fade((6.8*k-2.2*g(x,d,4,10)-d)/1.9)*fade((d+2)/2)*fade(k*8))
    tint(col,[206,90,78],.82*fade((7*k+d)/1.8)*fade((2-d)/3)*fade(k*10))
    tint(col,[255,189,156],.71*g(x+2,d+3.6,10,1.5))
    tint(col,[68,26,22],.94*g(a-1,d,24,1.44)+.76*g(a-23,d,2.4,2.25))
    # Painted irises, light reflected in the lower lid, a shaded upper lid,
    # separated lashes and individual brow hairs. Slight bilateral asymmetry.
    X=a-(32 if female else 33); Y=y-111-.057*X-.53*sin(x*.033)
    w=15.7 if female else 15.2; top=5.8*(1-(X/w)**2); bot=-4.45*(1-(X/w)**2)
    tint(col,[112,61,53],.61*g(X,Y,22,11.5)+.31*g(X,Y-8,25,10))
    tint(col,[255,199,160],.69*g(X,Y-8,20,3.7)+.36*g(X,Y+8.5,15,4))
    tint(col,[104,47,40],.73*g(X,Y-top-4.3,16,1.35)+.34*g(X,Y-bot+4.8,14,1.27))
    tint(col,[94,48,40],.37*g(X-17,Y+3+.36*(X-17),7,1.05)+.28*g(X-17,Y+5+.66*(X-17),5,.82))
    tint(col,[255,213,174],.63*g(X,Y-bot+1.4,14,.85))
    eye=fade((top-Y+.47)/.91)*fade((Y-bot+.56)/1.25)
    tint(col,[237,218,200],eye)
    tint(col,[168,91,85],eye*fade((abs(X)-9)/7))
    dx=X+1.17; dy=Y-1.26; r=np.hypot(dx,dy); angle=np.arctan2(dy,dx)
    tint(col,[43,36,30],eye*fade((6.42-r)/.76))
    tint(col,([111,96,55],[130,83,52],[62,102,115])[i],eye*fade((5.54-r)/.73)*(.8+.2*sin(29*angle+.66*r)))
    tint(col,[12,13,16],eye*fade((3.3-r)/.84))
    tint(col,[57,35,31],eye*.69*fade((Y-top+4.6)/4))
    tint(col,[250,247,236],eye*(g(dx+2.6*np.sign(x),dy-1,1.44,1.46)+.7*g(dx-2*np.sign(x),dy+3,1,.7)))
    tint(col,[48,25,19],.98*g(X,Y-top-.43,16,1.32 if not female else 1.65)+.68*g(X-13,Y-2,4,1.44)+.52*g(X,Y-bot,14,.86))
    brow=17+female*4+1.2*sin((X+6)/8)-.008*X**2+1.15*sin(.042*x)
    tint(col,[74,38,19],g(X+1,Y-brow,22,5.7 if not female else 4))
    tint(col,[39,23,16],(.75+.22*sin(X*4.1-2*Y+.33*noise(180)))*fade((24-abs(X))/6)*fade(((5 if not female else 3.8)-abs(Y-brow)-.07*X)/3.1))
    tint(col,[82,50,39],.38*g(a-35,y-94,18,1.24)+.21*g(x,y-148+cos(x*.07)*2,35,1.19))
    tint(col,[121,59,39],clamp(noise(238)-1.44)*.35*g(a-30,y-85,25,20))
    if i==0:
        # Chestnut whiskers taper away from a part in the middle.
        f=59.4-.014*a*a; sp=4.2+1.46*np.sin(a/11)+.4*noise(246)
        tint(col,[66,34,20],.89*fade((sp+1.8-abs(y-f))/3.8)*fade((33-a)/6)*fade((a+2)/5))
        tint(col,[147,85,48],(.32+.26*sin((y+.021*a*a)*3.7+.36*noise(146)))*g(a-15,y-f,11,5.3))
    if i!=1:
        cut=81-13*fade((143-y)/30)+5*sin(.077*y)
        tint(col,[55,30,20],fade((a-cut+noise(180))/7)*fade((y-54+noise(180))/7))
    place(i,col)

for i in range(3): portrait(i)
# Greys on these tiles are modulated by each visitor's own dye.
warp=7*sin(v*12+sin(u*14)) + 9*sin(v*6.3+u*19)+3*noise(8)
hair=180+15*noise(38)+17*noise(312)+27*sin(u*227+warp)+18*sin(u*579+warp*2)+23*sin(u*1093+warp*4)+21*cos(v*22)
place(3,hair)
fold=2*pi*(u*6+v*.16+.18*sin(u*7+v*6))
weave=6*noise(512)+4*sin(1272*u+207*v)+4*sin(1100*v)
wool=224+weave+4*noise(64)+7*sin(fold)+5*sin(2*fold+.2)-25*abs(v-.52)-15*g(u-.5,v-.02,.8,.06)
# subtle herringbone
wool+=5*cos(511*v+4*abs(2*((14*u)%1)-1))
place(4,wool)
def figured(i,n,ground):
    x=(n*u+.5*np.floor(2*n*v))%1-.5; y=2*n*v%1-.5
    r=np.hypot(x, .69*y); a=np.arctan2(y*.69,x)
    if i==5:
        f=ground-51*fade((.29+.08*cos(4*a)-r)*35)+42*fade((.186+.055*cos(4*a)-r)*56)-59*g(x,y,.083,.11)
        f-=31*fade((.041-abs(x+.046*sin(y*6)))*35)
        f-=19*cos(4*pi*n*u)
    else:
        f=ground-37*fade((.19+.06*cos(5*a)-r)*43)-34*g(x,y,.068,.1)-30*g(x-.23,y-.27,.05,.07)
        f-=39*fade((.026-abs(x-.14*cos(y*pi*2)))*48)*fade((r-.15)*20)
    place(i,f)
figured(5,8,219+weave)
figured(6,17,wool+12)
stripe=238+weave-52*fade((.146-abs(21*u%1-.5))*22)-37*fade((.048-abs(21*u%1-.24))*50)-8*abs(cos(12*v))
place(7,stripe)
# An original tiny woodcut of the transept for the open guide. White field
# above reserved for unpatterned materials, a band of eyelet lace between.
block=Image.new('RGB',(N,N),'white'); d=ImageDraw.Draw(block)
for x in range(-24,540,24):
    d.ellipse((x,140,x+24,208),fill='#c5b293',outline='#8c7763',width=2)
    for j in range(6):
        a=pi*j/3; X=x+12+6*sin(a);Y=179+15*cos(a)
        d.ellipse((X-3,Y-5,X+3,Y+5),fill='#fffbec')
for y in (137,142,147,204,211): d.line((0,y,N,y),fill='#a38a6c',width=2)
d.rectangle((0,238,511,511),fill='#f3e3ba')
for k in (11,16,23): d.rectangle((k,246+k,511-k,504-k),outline='#624130',width=2 if k!=16 else 4)
ink='#39291f'
for x,h in ((41,36),(96,49),(151,61),(306,61),(361,49),(416,36)):
    d.rectangle((x,431-h,x+55,433),outline=ink,width=3)
    for c in range(x+6,x+55,10): d.line((c,431-h,c,431),fill=ink,width=2)
for j in (0,8,15):
    d.arc((201+j,331+j,311-j,444-j),180,360,fill=ink,width=4)
    d.line((201+j,383,201+j,431),fill=ink,width=3);d.line((311-j,383,311-j,431),fill=ink,width=3)
for k in range(225,288,9): d.line((k,387,k,431),fill=ink,width=2)
for y in (388,406,431,440,449,472): d.line((41,y,471,y),fill=ink,width=2)
for x in range(48,462,9): d.rectangle((x,455,x+5,465),fill=ink)
# roman display numerals, 1851
for x in (182,305):
    d.rectangle((x+5,282,x+13,316),fill=ink);d.rectangle((x,312,x+19,316),fill=ink);d.polygon([(x,289),(x+13,282),(x+9,289)],fill=ink)
for y in (282,298): d.ellipse((216,y,242,y+18),outline=ink,width=5)
d.arc((263,293,287,316),-119,151,fill=ink,width=5);d.line((264,296,265,285,287,285),fill=ink,width=6)
place(8,block)
out=Path('london/assets/visitorsSilk.webp');page.resize((1152,1152),Image.Resampling.LANCZOS).save(out, quality=80,method=6)
print(out,out.stat().st_size)
