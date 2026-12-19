"""The Parliament Square pattern book. All new artwork, no source imagery.
Python 3 / Pillow / numpy; Mac system type for the individually lettered signs.
A is not transparency: 255 masonry, 128 glass, 64 luminous enamel, 0 openwork.
Run from the repo root: python3 -B london/tools/terracesPaint.py
"""
from pathlib import Path
import random
from math import sin,cos,pi
import numpy as np
from PIL import Image, ImageDraw, ImageFont
base=Path(__file__).resolve().parents[1]
work=base/'work/terraces'; work.mkdir(exist_ok=True)
r=random.Random(1832); rnd=np.random.default_rng(1799)
S=3
book=Image.new('RGBA',(2048,1920))
cream='#e2d9c7'; milk='#f5eddc'; ash='#b4aa97'; shade='#857968'; graphite='#524c46'; blue='#273036'; black='#141c21'; gold='#dcb36b'; brass='#916033'; oak='#55372c'; burgundy='#501524'; teal='#103c3d'; moss='#19332c'

def new(color=ash,w=240,h=304):
    global im,d
    im=Image.new('RGBA',(w*S,h*S),color); d=ImageDraw.Draw(im)
def scale(xy):return tuple(round(v*S) for v in xy)
def box(a,b,c,e,col):d.rectangle(scale((a,b,c,e)),col)
def disc(x,y,rx,ry,col):d.ellipse(scale((x-rx,y-ry,x+rx,y+ry)),col)
def line(pts,col,w=1):d.line([scale(pt) for pt in pts],fill=col,width=max(1,round(w*S)),joint='curve')
def poly(pts,col):d.polygon([scale(pt) for pt in pts],fill=col)
def arc(x,y,a,b,t=pi,u=2*pi,n=32):return [(x+a*cos(t+(u-t)*i/n),y+b*sin(t+(u-t)*i/n)) for i in range(n+1)]
def star(x,y,rad,N,col,frac=.48):poly([(x+rad*sin(i*pi/N)*(frac if i%2 else 1),y-rad*cos(i*pi/N)*(frac if i%2 else 1)) for i in range(2*N)],col)
def letter(x,y,w,h,text,col,font='Times New Roman Bold.ttf'):
    f=ImageFont.truetype('/System/Library/Fonts/Supplemental/'+font,115)
    a,b,c,e=f.getbbox(text); lab=Image.new('L',(c-a,e-b));ImageDraw.Draw(lab).text((-a,-b),text,font=f,fill=255)
    px,py=scale((x-w/2,y-h/2));im.paste(col,(px,py,px+round(w*S),py+round(h*S)),lab.resize(scale((w,h)),Image.Resampling.LANCZOS))

def save(k,rough=1,w=240,h=304,px=None,py=None):
    a=np.array(im.resize((w,h),Image.Resampling.LANCZOS)).astype('float32')
    def field(nx,ny):return np.array(Image.fromarray(rnd.normal(size=(ny,nx)).astype('float32')).resize((w,h),Image.Resampling.BICUBIC))
    y=np.arange(h)[:,None]/h
    patina=(field(5,5)*5+field(13,15)*3.1+field(28,39)*2.9+field(128,11)*2+field(w,h)*3.8+field(52,2)*4.5)*rough
    patina-=rough*(28*np.exp(-y*18)+12*np.exp((y-1)*18)+13*np.maximum(0,field(67,4)-.86)) if k not in [0,1,2,3,25,26,28,40,45,46] else 0
    a[:,:,:3]+=patina[:,:,None]*np.clip(a[:,:,0:1]/120,.36,1)
    # A small discrete palette holds up to WebP/mip filtering and compresses well.
    a[:,:,3]=np.select([a[:,:,3]<35,a[:,:,3]<90,a[:,:,3]<171,a[:,:,3]<212],[0,64,128,192],255)
    a=np.pad(a.clip(0,255).astype('uint8'),((8,8),(8,8),(0,0)),mode='edge')
    book.paste(Image.fromarray(a),((k%8)*256 if px is None else px,(k//8)*320 if py is None else py))

def frame(x,y,w,h,c=cream,lo=shade,hi=milk,b=3):
    box(x,y,x+w,y+h,lo);poly([(x,y),(x+w,y),(x+w-b,y+b),(x+b,y+h-b),(x,y+h)],hi);box(x+b,y+b,x+w-b,y+h-b,c)
def board(x,y,w,h,pal):
    for t,m,col in pal:box(x-m,y+t,x+w+m,y+t+h,col)
def stone(rows=9,n=3,clay=False,deep=False):
    dy=304/rows;dx=240/n
    for i in range(rows):
        for j in range(-1,n+1):
            x=dx*(j+(i%2)*.5);y=i*dy; q=r.randint(-14,9) if not clay else r.randint(-26,17)
            c=(215+q,206+q,189+q) if not clay else (147+q,80+q,59+q)
            if clay:
                box(x,y,x+dx,y+dy,'#bd9a7d');box(x+.6,y+.56,x+dx-.3,y+dy-.5,c);line([(x+.6,y+.9),(x+dx-.6,y+.9)],'#814638',.6)
            else:
                box(x,y,x+dx,y+dy,'#897e70');t=2.3 if deep else .55;frame(x+t*.63,y+t*.67,dx-t*.92,dy-t*1.18,c,'#baae9d','#eee4d4',t)
                if deep:line([(x+.25,y+.3),(x+dx,y+.3)],'#635c52',1.25)

def pane(x,y,w,h,n,m,light=False,lead=False):
    box(x,y,x+w,y+h,black);p=ash if light else '#4c504d'; b=2 if not lead else 1
    for j in range(m):
        for i in range(n):
            u=x+i*w/n;v=y+j*h/m;z=r.randrange(-10,11)
            box(u+b,v+b,u+w/n-.65,v+h/m-.7,(43+z,58+z,71+z,128));line([(u+1,v+1),(u+1,v+h/m),(u+w/n,v+h/m)],p,b*.83)
            if lead:
                for t in [i*h/m/3 for i in range(4)]:line([(u,v+t),(u+w/n,v+t)],blue,.7)
    if m>1:frame(x,y+h*.51-2,w,4.5,p,black,cream if light else shade,1)
    if n%2==0:frame(x+w/2-2,y,4,h,p,black,cream if light else shade,1)

def sill(x,y,w):
    board(x,y,w,5,[(12,1,shade),(8,2,graphite),(5,3,ash),(2,6,cream),(0,6,milk)])
def hood(x,y,w,h):
    for j,col in [(9,shade),(6,graphite),(2,ash),(0,milk)]:line([(x-w/2,y+j),(x,y-h+j),(x+w/2,y+j)],col,4.5)
    line([(x-w/2,y+7),(x+w/2,y+7)],cream,6)
def venetian(x,y,w,h,door=False,light=False):
    rad=w/2; yy=y+rad; m=14
    for a,col in [(16,shade),(14,milk),(10,ash),(8,cream),(4,graphite),(1,black),(0,(46,58,61,128))]:
        poly(arc(x,yy,rad+a,rad+a)+[(x+rad+a,y+h),(x-rad-a,y+h)],col)
    for j in range(m+1):
        a=pi+j*pi/m;ray=lambda R:(x+R*cos(a),yy+R*sin(a))
        line([ray(rad+3),ray(rad+16)],shade,1.1)
        if not j%2:line([(x,yy),ray(rad)],ash if light else blue,2.3)
    line(arc(x,yy,rad*.48,rad*.48),ash,1.8)
    poly([(x-12,y-21),(x+12,y-21),(x+7,y+5),(x-8,y+5)],milk);box(x-7,y-17,x+7,y+2,cream)
    if not door:pane(x-rad,yy,w,h-rad,4,3,light)
    else:
        box(x-rad,yy,x+rad,y+h,oak);frame(x-rad,yy,w,8,oak,black,brass,2)
        for j in range(2):
            u=x-rad+j*rad+4
            for v,ht in [(yy+12,58),(yy+74,19),(yy+97,y+h-yy-103)]:
                if ht<4:continue
                frame(u,v,rad-8,ht,'#362622',black,'#946249',2);frame(u+4,v+4,rad-16,ht-8,oak,black,'#794d38',2)
            a=x+(2*j-1)*10;disc(a,yy+82,3.6,4,brass);disc(a,yy+81,2,2,gold)
    frame(x-rad-3,yy-3,w+6,6,cream if light else graphite,black,milk,1.3)
    sill(x-rad-9,y+h,w+18)

def rose(x,y,rad,n=8):
    disc(x,y+1.5,rad,rad,shade);disc(x,y,rad,rad,cream);disc(x,y,rad*.83,rad*.83,graphite)
    for j in range(n):
        a=2*pi*j/n;u=x+rad*.51*cos(a);v=y+rad*.51*sin(a);disc(u,v,rad*.24,rad*.24,cream);disc(u,v+1,rad*.14,rad*.14,ash)
    disc(x,y,rad*.25,rad*.25,milk)

def lancet(x,y,w,h,rows=3):
    p=[(x-w/2,y+h),(x-w/2,y+w*.8),(x-w*.4,y+w*.43),(x,y),(x+w*.4,y+w*.43),(x+w/2,y+w*.8),(x+w/2,y+h)]
    poly(p,(42,55,65,128));line(p,shade,4);line(p,black,2);pane(x-w/2+1,y+w*.79,w-2,h-w*.79,2,rows,False,True)
    line([(x-w*.45,y+w),(x-w*.24,y+w*.72),(x,y+w*.78),(x+w*.24,y+w*.72),(x+w*.45,y+w)],cream,2.2)

new();stone();save(0,1.27)
new();stone(8,2,deep=True);save(1,1.26)
new();stone(34,9,True);save(2,1.15)
new(black)
for i in range(18):
    for j in range(-1,10):
        u=(j+.5*(i%2))*24;v=304*i/18;q=r.randrange(-12,12);box(u,v,u+23.8,v+16,(68+q,75+q,84+q));line([(u,v),(u+23.6,v)],'#737681',1)
save(3,.86)
for k in [4,5,7,13,44]:
    new();clay=k in (13,44);stone(39 if clay else 10,11 if clay else 3,clay)
    y={4:45,5:70,7:68,13:43,44:50}[k];w=138 if k in (5,44) else 124;h=(224 if k==7 else 253)-y;x=120-w/2
    if k!=13:
        frame(x-13,y-14,w+26,h+22,cream,shade,milk,3);frame(x-9,y-10,w+18,h+18,ash,milk,'#9e9589',3)
    else:
        for j in range(13):
            a=(j/13-.5);b=((j+1)/13-.5);poly([(120+a*(w+34),18),(120+b*(w+34)-.8,18),(120+b*w-1,y),(120+a*w,y)],'#b26a4a')
    box(x-5,y-6,x+w+5,y+h,graphite);pane(x,y,w,h,4 if k==44 else 3,4 if k!=7 else 2,k in (13,44))
    sill(x-9,y+h,w+18)
    if k==5:hood(120,y-22,w+52,38);rose(120,39,13)
    if k in (4,44):
        sill(x-12,y-28,w+24);box(110,y-25,130,y-2,cream);rose(120,y-15,9)
    save(k)
for k in [6,10,11,12,23]:
    new();stone(30 if k==12 else 10,9 if k==12 else 3,k==12,k in (6,10))
    venetian(120,33,154 if k in (11,23) else 137,257 if k in (10,23) else 222,k in (10,23),k in (12,42))
    if k in [11,12,23]:
        for x in [23,217]:
            frame(x-7,94,14,167,cream);frame(x-12,93,24,19,cream);sill(x-9,87,18);rose(x,101,9);sill(x-9,255,18)
        for x in [38,202]:rose(x,39,22)
    save(k)
new();stone(7)
for j in range(6):
    x=20+40*j;box(x-19,30,x+19,277,'#645e59');box(x-18,36,x+18,264,'#37393b')
    for y,rad,h in [(237,14,30),(219,11,18),(181,13,41),(149,15,43),(126,12,25),(111,8,19),(92,10,22),(59,7,35),(37,12,28)]:
        if y in (181,149,126):disc(x,y+h*.5,rad,h*.65,ash);disc(x-2,y+h*.47,rad*.65,h*.65,cream)
        else:frame(x-rad,y,2*rad,h,cream)
save(8)
new();stone(5,2)
for j in range(6):
    x=j*40;frame(x+1,8,38,108,cream,shade,milk,6);rose(x+20,180,19);frame(x+6,227,26,66,cream)
for y in [0,120,208,301]:sill(0,y,240)
save(9)
for k in [14,15]:
    new();stone(14,4); frame(15,9,210,276,cream);frame(21,14,198,265,shade,milk,graphite);frame(25,18,190,253,ash,cream,shade)
    for i in range(4):lancet(51+i*46,68 if k!=14 else 27,39,191 if k!=14 else 232)
    if k!=14:
        for i in range(5):rose(49+i*35,43,17,4)
    for x in [28,74,120,166,212]:frame(x-3,68 if k!=14 else 27,6,195 if k!=14 else 236,cream,shade,milk,1.6)
    frame(25,172,190,8,cream,shade,milk,2)
    sill(12,274,216);save(k)
new();stone()
for x in range(30,240,60):
    for y in [43,150,257]:frame(x-28,y-41,56,82,ash);rose(x,y,26,4)
save(16)
# A shallow carved procession for Middlesex Guildhall. Shadow, robe, collar, scroll, hands.
new();stone(6);box(0,16,240,286,shade)
for x in range(24,240,48):
    v=r.randint(52,80);q=r.randint(-5,6);poly([(x-24,261),(x-14,v+22),(x+12,v+15),(x+22,258)],graphite)
    poly([(x-21,258),(x-15,v+28),(x+9,v+22),(x+15,254)],ash);disc(x+q,v,14,29,cream);disc(x+q,v+6,10,21,ash)
    for u in [-7,6]:disc(x+q+u*.6,v+4,2,2,shade)
    line([(x+q,v+1),(x+q-2,v+11),(x+q+1,v+12)],milk,2)
    for j in range(4):line([(x-14+j*7,250),(x+j*4-9,v+53)],cream if j%2 else shade,3)
    for t in [-1,1]:line([(x+t*14,v+24),(x+t*17,v+67),(x+t*4,v+56)],cream,6)
    frame(x-10,v+44,18,38,cream);rose(x,273,15)
sill(0,9,240);sill(0,286,240);save(17)
new();stone(12);venetian(120,66,140,221,True);line([(29,264),(29,120),(42,74),(120,16),(198,74),(211,120),(211,264)],milk,6);rose(120,44,18,4);save(18)
for k in [19,31]:
    new('#82817c');frame(1,5,238,290,ash,shade,cream,9);pane(6,28 if k==19 else 6,228,213 if k==19 else 284,3 if k==31 else 2,2,k==31)
    if k==19:box(2,244,238,280,'#465664');frame(0,281,240,16,'#aba797')
    save(k,.35)
for k in [20,21,22,30]:
    wall=[moss,oak,teal,burgundy][[20,21,22,30].index(k)];new(wall);frame(4,2,232,294,wall,black,brass,4);frame(12,11,216,226,wall,gold,black,2)
    for j in range(2):
        x=17+j*105;box(x,18,x+100,225,(33,40,39,128));box(x,20,x+100,56,(87,64,33,128))
        for i in range(6):
            u=x+i*17;line([(u,56),(u+16,21)],brass,1.4);line([(u,21),(u+16,56)],brass,1.3)
        frame(x,57,101,7,wall,black,brass,1)
        if k==21:
            frame(x+4,153,93,76,oak,black,brass);frame(x+9,160,83,61,oak,brass,black);disc(x+(89 if j==0 else 11),162,4,6,gold)
            frame(x+8,66,84,82,black,brass,oak,2);pane(x+12,70,76,74,2,2);frame(x+6,210,87,11,brass,oak,gold,1)
            letter(x+50,119,56,10,'P U S H',gold)
        else:
            for y in [158,189,218]:
                for u in range(x+5,x+93,10):
                    c=r.choice(['#345056','#55392d','#3d4129','#623933','#7b6141','#38452e']);v=r.randint(10,20)
                    if k==22:
                        frame(u,y-v,9,v,c,black,shade,1);line([(u+2,y-v+4),(u+7,y-v+4)],gold,1)
                    else:
                        box(u,y-v,u+6,y,c);box(u+2,y-v-6,u+4,y-v,c);box(u+1,y-9,u+5,y-5,r.choice([cream,brass,burgundy]));line([(u+2,y-v),(u+2,y-11)],ash,.7)
                frame(x+1,y,98,4,oak,black,brass,1)
            u=x+53;line([(u,62),(u,94)],brass,2);disc(u,103,13,12,(255,215,143,64));poly([(u-18,106),(u-9,91),(u+9,91),(u+18,106)],'#956339');line([(u-18,106),(u+18,106)],gold,2)
            for i in range(3):line([(x+6,113+i*3),(x+94,113+i*3)],gold,1)
            if k==22 and j==0:
                frame(x+8,147,39,65,burgundy,brass,gold);star(x+27,169,14,7,gold);letter(x+27,192,28,7,'BOOKS',cream)
            if k in (20,30):
                for a in range(6):
                    b=x+11+a*15;line([(b-4,65),(b-2,77),(b,80),(b+3,78),(b+4,65)],'#ac9873',.86)
                    line([(b,80),(b,85)],gold,.7);line([(b-3,86),(b+3,86)],cream,.83)
                for v in [138,171,201]:
                    for u in [x+3,x+35,x+75]:
                        line([(u,v),(u+7,v)],brass,.8)
                line([(x+8,199),(x+88,177)],'#5a5d51',1.5)
        frame(x,245,100,37,wall,black,brass);frame(x+6,250,88,27,wall,brass,black,1.4)
    save(k,.72)
# Heraldic stone cutting; a decorative motif, not a reproduction of an official seal.
new(ash);stone(7)
for t in (-1,1):
    for i in range(5):
        x=120+t*(50+i*8);y=90+i*27;disc(x,y,27,29,shade);rose(x,y,22,7)
    line([(120+t*105,244),(120+t*57,258),(120,233)],shade,17);line([(120+t*105,242),(120+t*57,252),(120,231)],milk,12)
for dx,col in [(8,graphite),(3,milk),(0,ash)]:poly([(64-dx,93-dx),(176+dx,93-dx),(171+dx,183),(157,206),(120,230+dx),(83,206),(69-dx,183)],col)
line([(120,95),(120,224)],cream,6);line([(69,152),(171,152)],cream,6)
for x in [94,146]:
    for y in [124,178]:star(x,y,21,7,milk)
poly([(77,84),(66,41),(96,57),(120,19),(143,57),(174,41),(163,84)],shade);frame(75,71,89,16,cream)
for x,y in [(68,41),(120,24),(172,41),(96,51),(144,51)]:disc(x,y,7,9,milk)
rose(120,56,17,4);save(24)
new((25,29,29,0))
for x in range(0,241,40):
    frame(x-3,24,6,280,'#293336',black,'#6d7776',1);poly([(x-7,30),(x,2),(x+7,30)],blue);disc(x,42,5,6,brass)
    line(arc(x+20,86,18,24,0,2*pi),blue,3)
for y in [52,117,274]:frame(0,y,240,7,'#313535',black,'#67665f',1.5)
save(25,.16)
new('#172e61')
for w,col in [(43,milk),(15,'#bb2439')]:
    for t in [0,304]:line([(0,t),(240,304-t)],col,w)
box(96,0,144,304,milk);box(0,106,240,198,milk);box(106,0,134,304,'#bb2439');box(0,125,240,179,'#bb2439');save(26,.45)
new(moss);frame(8,7,224,286,moss,gold,brass);frame(14,13,212,274,moss,gold,gold,1);disc(120,127,82,93,brass);disc(120,127,79,89,burgundy);star(120,123,76,13,'#b5823e',.75);disc(120,124,46,49,gold)
for t in [-1,1]:
    disc(120+38*t,80,12,12,gold);disc(120+19*t,116,8,5,oak);disc(120+11*t,152,16,18,'#eed192');line([(120+12*t,156),(120,164)],oak,2)
poly([(109,139),(131,139),(120,150)],oak);letter(120,252,180,23,'PUBLIC HOUSE',gold);save(27,.5)
new('#33504b')
for x in [0,120]:box(x,0,x+58,304,cream);line([(x+60,0),(x+60,304)],brass,2)
save(28)
new(black);frame(2,2,236,300,moss,gold,brass,4);letter(120,43,183,26,'TODAY',cream);rose(120,80,15)
for j,t in enumerate(['PIE  &  MASH','FISH  &  CHIPS','SUNDAY  ROAST','LONDON  ALES']):letter(120,121+j*42,178,17,t,cream,'Baskerville.ttc')
save(29,.4)
# Four high-resolution signs per double-width cell.
labels=[['ST STEPHEN’S TAVERN','HOUSES OF PARLIAMENT SHOP','THE  RED  LION','THE  SUPREME  COURT'],['HM TREASURY','R I C S','FOREIGN OFFICE','QEII  CENTRE'],['BRIDGE STREET','PARLIAMENT STREET','GREAT GEORGE STREET','PARLIAMENT SQUARE'],['GOVERNMENT OFFICES','HM Revenue & Customs','KING CHARLES STREET','ONE GREAT GEORGE STREET']]
for i,row in enumerate(labels):
    for j,t in enumerate(row):
        bg=[moss,teal,burgundy,'#384a55'][j] if i==0 else '#223137';new(bg,496,64)
        if i==2 or (i==3 and j==2):
            box(0,0,496,64,'#f1ede4');frame(1,1,494,62,'#f1ede4',black,black,2);letter(207,24,379,29,t,black,'Arial Narrow Bold.ttf');letter(450,24,65,25,'SW1','#af2542','Arial Narrow Bold.ttf');letter(248,50,178,11,'CITY OF WESTMINSTER','#a21c34','Arial Narrow Bold.ttf')
        else:
            frame(2,1,492,61,bg,brass,gold,2);letter(248,33,423 if len(t)>10 else 216,29 if len(t)>15 else 37,t,gold if i==0 and j!=1 else cream,'Arial.ttf' if i==3 and j==1 else 'Times New Roman Bold.ttf')
        save(32+i*4+j,.27,496,64,i*512,1280+j*80)
new();stone(8,2);box(0,4,240,280,'#555759');pane(6,6,228,272,4,3,True);sill(0,277,240);save(40)
new('#474e51');
for x in range(0,240,48):frame(x,0,4,304,'#505862','#282e32','#788287',.9)
save(45)
new();stone(10,3);box(5,6,235,300,'#454540')
for y in range(8,295,14):frame(7,y,226,8,'#646460',black,shade,1)
save(46)
new();stone();frame(15,28,210,248,ash);rose(120,154,92,10);save(47)
# Brass street number; a flowering window-box insert, cut out in the shader.
new(blue);frame(5,5,230,294,blue,brass,gold,6);frame(14,14,212,276,blue,gold,brass,2)
letter(120,124,145,128,'11',gold,'Baskerville.ttc');letter(120,220,174,21,'BRIDGE',cream);letter(120,252,133,17,'STREET',cream);save(41,.31)
new((7,11,8,0))
for j in range(82):
    a,b=r.randint(9,231),r.randint(113,258);c=12+r.random()*15
    for k in range(9):
        u=a+r.gauss(0,c/2);v=b+r.gauss(0,c/2)
        disc(u,v,r.uniform(4,11),r.uniform(6,17),r.choice(['#455023','#293719','#5e732e','#223714','#53672b']))
for j in range(21):
    a,b=r.randint(17,220),r.randint(65,222)
    line([(a,b),(a+4,245)],'#66803e',2.5)
    for i in range(7):
        u=a+r.gauss(0,7);v=b+r.gauss(0,9);disc(u,v,6,11,r.choice(['#c72b30','#cc3329','#b82c2c','#e5655b','#f5c6a3']));disc(u-2,v-4,2,4,'#ff9a72')
save(43,.46)
# One painted plane-tree crown, only for the distant end of Great George
# Street. Junctions of progressively finer branches carry clustered leaves.
new((42,49,26,0));
for i in range(20):
    t=i*pi/10;u=119+cos(t)*r.uniform(49,88);v=143+sin(t)*r.uniform(56,110)
    line([(119,287),(120+r.gauss(0,9),209),((u+120)/2,166),(u,v)],'#544b34',3.4)
for i in range(208):
    t=r.random()*pi*2;rr=r.random()**.55;u=120+93*rr*cos(t);v=142+113*rr*sin(t)
    k=r.randrange(-23,24)+(140-v)*.25
    for j in range(53):
        x=u+r.gauss(0,8.65);y=v+r.gauss(0,10.53);e=int(k+.74*(v-y)+r.randint(-16,14))
        if not 4<x<236 or not 4<y<300:continue
        disc(x,y,r.uniform(1.1,4.8),r.uniform(1.25,5.34),(max(10,80+e),max(10,103+e),max(13,42+e//2)))
save(42,.74)
book.save(work/'paint.png');dest=base/'assets/terraces.webp'
for quality in [84,81,78,75,72,68]:
    temp=work/'atlas.webp';book.save(temp,quality=quality,method=5)
    if temp.stat().st_size<=545000: break
assert temp.stat().st_size<=550000
temp.replace(dest)
print('Pattern book:',dest.stat().st_size,'bytes at Q',quality)
book.thumbnail((768,720));book.convert('RGB').save(work/'index.jpg',quality=91)
