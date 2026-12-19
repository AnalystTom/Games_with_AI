"""Crown | draw a little book of architectural details. No photographic textures.
Run with python3 london/tools/courtPaint.py; output sRGB with occupancy in alpha.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageOps
import math, random, numpy as np
root=Path(__file__).resolve().parents[1]
r=random.Random(27697); rng=np.random.default_rng(274); S=256
out=Image.new('RGBA',(8*S,4*S)); sh=Image.new('L',(S,S))
white='#fff3da'; rim='#f5ead4'; wash='#e7ddc9'; ash='#cec3ad'; cut='#a49986'; soot='#71655a'; deep='#443e3c'; lead='#414754'; steel='#626b70'; iron='#31313a'; gold='#b69a67'; red='#9a523f'
def box(x,y,X,Y,c): d.rectangle((x,y,X,Y),fill=c)
def line(a,col,w=1): d.line(a,fill=col,width=w)
def grad(x,y,X,Y,a,b,v=True):
 u=np.linspace(0,1,256)[:,None]; g=Image.fromarray(np.uint8((1-u)*np.array(list(bytes.fromhex(a[1:]))) + u*np.array(list(bytes.fromhex(b[1:])))).reshape(256,1,3))
 if not v:g=g.transpose(Image.Transpose.ROTATE_90)
 tile.paste(g.resize((X-x,Y-y)),(x,y))
def course(y,w=4):
 box(0,y,255,y+w,'#988e7d');box(0,y+w,255,y+w+2,white)
def stone(n=7,col=(224,214,195),b=1.5,grout=2):
 h=S/n; w=h*b
 for i in range(n):
  y=round(i*h);Y=round((i+1)*h)
  for j in range(-1,math.ceil(S/w)+1):
   x=round((j+.5*(i%2))*w);X=round(x+w);v=r.randint(-8,8)
   box(x,y,X,Y,tuple(k+v for k in col));line([(x,y),(x,Y),(X,Y)],tuple(int(.78*k) for k in col),grout);line([(x+grout,y+grout),(X,y+grout)],tuple(int(1.065*k) for k in col),grout)
def base(k):
 if k in (3,16,17):stone(37,(153,76,53),2,1)
 elif k==2:
  for i in range(20):
   for j in range(-1,16):
    x=j*16+(i%2)*8;y=int(i*S/20); t=r.randint(-10,10)
    box(x,y,x+15,y+13,(70+t,75+t,82+t));line([(x,y),(x,y+12),(x+16,y+12)],'#2e3238');line([(x+1,y+2),(x+15,y+2)],'#5d6469')
 elif k in (4,25,31):
  for j in range(4):
   x=j*64;grad(x,0,x+64,S,*[('#5b646e','#858c92'),('#4c786f','#94b19d'),('#2d313c','#565561')][[4,25,31].index(k)],False);box(x,0,x+4,S,'#384345');box(x+4,0,x+7,S,'#a9ae9f')
  for i in [0,128]:line([(0,i),(255,i)],'#404846',2)
 elif k==1:
  stone(6,(209,197,173),7);[course(y,4) for y in range(0,256,43)]
 elif k in (5,23):box(0,0,S,S,iron)
 elif k in (6,7,30):grad(0,0,S,S,'#4b4241','#9a9283')
 else:stone(8 if k not in [12,13] else 12)
def frame(x,y,X,Y,c,w=3):d.rectangle((x,y,X,Y),outline=c,width=w)
def pane(x,y,X,Y,m=2,v=2,col=rim,lite=102):
 grad(x,y,X,Y,'#22222b','#536778');a.rectangle([x,y,X,Y],lite)
 for i in range(m):
  u=x+round((X-x)*i/m);U=x+round((X-x)*(i+1)/m)
  if r.random()<.65:
   hh=int((Y-y)*r.uniform(.09,.49));box(u+1,y+2,U-2,y+hh,r.choice(['#757472','#676766','#625953','#52606a']));a.rectangle([u+1,y+2,U-2,y+hh],157)
  box(u+2,y+1,u+5,Y-3,'#222428')
  if i:box(u-2,y,u+2,Y,col);a.rectangle([u-2,y,u+2,Y],255)
 for i in range(1,v):
  uy=round(y+(Y-y)*i/v);box(x,uy-1,X,uy+1,col);a.rectangle([x,uy-1,X,uy+1],255)
 frame(x,y,X,Y,'#353238',3);frame(x+3,y+3,X-3,Y-3,col,2)
def sill(x,y,X,h=11):
 box(x-2,y,X+2,y+h+6,soot);box(x-4,y,X+3,y+h,ash);box(x-5,y,X+4,y+4,white);box(x-1,y+h-2,X,y+h,cut)
def pillar(x,y,Y,w):
 grad(x-w,y,x+w,Y,'#ffefd6','#aa9984',False);box(x-w-1,y,x-w+2,Y,white);box(x+w-2,y,x+w,Y,soot)
 for j in [-.56,0,.56]:line([(x+j*w,y+12),(x+j*w,Y-11)],cut,max(1,w//7))
 sill(x-w-2,y,x+w+2,6);sill(x-w-2,Y-7,x+w+2,6)
def rosette(x,y,rad):
 for t in range(10):
  b=t*math.pi*.2;u=x+math.sin(b)*rad*.61;v=y+math.cos(b)*rad*.61
  d.ellipse((u-rad*.27,v-rad*.3,u+rad*.3,v+rad*.33),fill=wash,outline=cut,width=max(1,rad//11))
 for m,c in [(.44,soot),(.34,rim),(.23,ash)]:d.ellipse((x-rad*m,y+2-rad*m,x+rad*m,y+2+rad*m),fill=c)
def arch(x,y,w,h):
 for off,c in [(21,cut),(19,white),(15,ash),(10,wash),(7,soot),(0,deep)]:
  d.pieslice((x-w-off,y-h-off,x+w+off,y+h+off),180,360,fill=c)
 a.pieslice((x-w,y-h,x+w,y+h),180,360,fill=128)
 for i in range(1,8):
  b=math.pi*i/8;u=math.cos(b);v=-math.sin(b)
  line([(x+u*(w+7),y+v*(h+7)),(x+u*(w+18),y+v*(h+18))],cut,2)
  line([(x,y),(x+u*w,y+v*h)],wash,3)
 box(x-10,y-h-22,x+10,y-h+6,rim);rosette(x,y-h-10,9)
def window(k):
 w={8:64,9:94,10:70,11:86,12:78,13:73,14:50,16:52,17:68,18:49,19:84,20:49,21:60,29:75}[k]
 x=128-w;X=128+w;y=44;Y=208
 if k in [8,9,10,11,13]:
  box(x-16,Y-13,X+16,254,ash);box(x-11,Y-11,X+11,247,wash)
  for i in (x+15,128,X-15):rosette(i,233,12)
 if k in [11,19]: y=22;Y=230
 if k in [12,13,29]:y=92;Y=243
 if k==10:y=101;Y=219
 if k in [14,20,21]:y=48;Y=188
 if k==18:y=58;Y=195
 if k==16: y=57;Y=221
 if k in (16,17):
  for h in [31,100,169,232]:box(0,h,256,h+8,rim);box(0,h+8,256,h+10,cut)
  for i in (-1,1):
   for j in range(6):
    t=y+j*27;cx=128+i*(w+13);box(cx-12,t,cx+12,t+24,wash if j%2 else ash)
 if k in [16,17,18]:
  d.pieslice((x-16,9,X+16,92),180,360,fill=soot);d.pieslice((x-14,6,X+14,88),180,360,fill=white);d.pieslice((x-11,12,X+11,89),180,360,fill=ash);rosette(128,30,12)
 if k==21:box(24,0,232,255,'#b4aa9c');frame(24,0,231,255,cut,5)
 box(x-13,y-12,X+17,Y+10,cut);box(x-12,y-13,X+10,Y+8,rim);box(x-6,y-6,X+6,Y+6,soot)
 if k in (10,12,13,29):
  arch(128,y,w,y-31)
  for i in [x-17,X+17]:pillar(i,y,Y,12)
 elif k not in (20,21):sill(x-12,y-19,X+12,7)
 if k in (8,9,10,11,12):
  n={8:2,9:4,10:2,11:2,12:3}[k]
  pane(x,y,X,Y,n,1);cy=int(y+(Y-y)*.29)
  box(x,cy-4,X,cy+5,rim);a.rectangle((x,cy-4,X,cy+5),255)
  for j in range(1,n):
   u=round(x+j*(X-x)/n);box(u-4,y,u+3,Y,wash);line([(u-4,y),(u-4,Y)],white,2);a.rectangle([u-4,y,u+3,Y],255)
  if k==9:pillar(128,y-8,Y,8)
 elif k==13:
  box(x,y,X,Y,'#312d30');pane(x+3,y+1,X-3,y+42,6,1);box(x,y+43,X,y+50,soot)
  for i in [x+8,134]:
   for j in [y+57,y+107]:frame(i,j,i+w-21,j+38,'#78604b');frame(i+4,j+4,i+w-25,j+34,'#4b4139',3)
   box(i+w//2-11,y+98,i+w//2-5,y+110,gold)
 else:pane(x,y,X,Y,3 if k in [16,17,18,20,21] else 2,5 if k in (16,17,18) else 3,steel if k in (20,21) else rim)
 sill(x-12,Y,X+12,8)
 if k in [9,8,10]:
  for u in [x-17,X+17]:line([(u,y+1),(u,Y)],cut,3)
  if k!=10:rosette(128,11,12)
for k in range(32):
 tile=Image.new('RGB',(S,S),wash);mask=Image.new('L',(S,S),255);a=ImageDraw.Draw(mask);d=ImageDraw.Draw(tile);base(k)
 if k in (5,23):
  pane(4,5,252,251,2 if k==23 else 4,2,iron,131)
  box(0,0,255,14,steel);box(0,236,255,255,iron);box(0,0,7,255,iron)
 elif k in (6,7,30):
  if k==7:
   for u in range(0,257,64):
    box(u-3,0,u+3,255,iron);box(u-2,0,u,255,steel)
    for j in [32,104,178]:
     d.ellipse((u,j,u+64,j+68),outline=iron,width=6);d.polygon([(u+32,j+14),(u+46,j+35),(u+32,j+55),(u+18,j+35)],fill=iron)
   for j in [4,25,230,246]:box(0,j,255,j+9,iron)
  else:
   for x in range(32,256,64):
    for y,Y,w,v in [(27,63,27,13),(63,77,13,19),(77,134,19,11),(134,165,11,22),(165,188,22,21),(188,204,21,12),(204,229,15,27)]:
     for i,c in [(0,cut),(6,wash),(13,rim)]:d.polygon([(x-w,y),(x+w-i,y),(x+v-i,Y),(x-v,Y)],fill=c)
   sill(0,0,255,28);sill(0,227,255,24)
 elif k in (15,24,27,28):
  if k==15:
   for x in range(16,256,32):box(x-9,31,x+12,170,soot);grad(x-10,30,x+7,150,white,ash)
   for x in range(32,256,64):rosette(x,200,25)
   sill(0,0,255,28);sill(0,231,255,17)
  if k==24:
   box(12,0,244,255,'#4e5050');frame(18,8,238,247,cut,5)
   for v in range(16,244,10):box(22,v,234,v+4,'#91928c')
  if k==27:
   for u in [-1,1]:
    for i in range(14):
     x=128+u*(24+6*i);y=171-1.8*i-i*i*.25
     d.ellipse((x-11,y-12,x+9,y+16),fill=wash,outline=soot,width=2)
   rosette(128,122,62)
  if k==28:
   for rad,col in [(101,soot),(96,rim),(84,cut),(78,ash),(69,rim),(64,deep)]:d.ellipse((128-rad,128-rad,128+rad,128+rad),fill=col)
   for i in range(8):line([(128,128),(128+65*math.sin(i*.7854),128+65*math.cos(i*.7854))],ash,6)
   rosette(128,128,21)
 elif k==26:
  for u in range(0,256,32):grad(u,0,u+32,256,white,soot,False)
 elif k==22:
  grad(0,0,S,S,rim,cut,False);pillar(128,4,246,99)
 elif k not in [0,1,2,3,4,25,31]:window(k)
 # Soot under projecting heads, rain and granular stone. Leave the mip guard uncluttered.
 arr=np.array(tile,dtype=float);Y,X=np.mgrid[0:S,0:S];
 def noise(w,h):return np.array(Image.fromarray(rng.standard_normal((h,w)).astype('f')).resize((S,S),Image.Resampling.BICUBIC))
 gain=1+.039*noise(11,10)+.024*noise(76,5)+.021*noise(50,47)+.024*noise(S,S)
 if 8<=k<=21 and k!=15 or k==29:gain*=1-.26*np.exp(-Y/14)-.065*np.exp(-np.minimum(X,255-X)/15)
 tile=Image.fromarray(np.clip(arr*gain[:,:,None],0,255).astype('uint8'));tile.putalpha(mask)
 tile=Image.fromarray(np.pad(np.asarray(tile.resize((240,240),Image.Resampling.LANCZOS)),((8,8),(8,8),(0,0)),mode='edge'))
 out.paste(tile,((k%8)*S,(k//8)*S))
f=root/'assets/courtBook.webp';out.save(f,quality=84,method=6);print(f.stat().st_size)
out.convert('RGB').resize((1280,640)).save(root/'work/court/proof.jpg',quality=92)
