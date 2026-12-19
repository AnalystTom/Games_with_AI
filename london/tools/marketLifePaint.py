"""Painted faces, woven wool, lace, tablet braid and willow. No external inputs.
Run in london/ with Python, Pillow and NumPy. Coordinates on the face are mm
above the chin (the same orthographic projection used in marketLife.mjs).
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageColor
import math, random
import numpy as np

root = Path(__file__).resolve().parent.parent
out = root/'assets/marketLifeLivery.webp'
atlas = Image.new('RGB', (1024,1024), '#ffffff')
rng = np.random.default_rng(1630)
random.seed(1630)
S = 4
# skin, brows, iris, brow height, outer tilt, age, smiling corners, feminine
portraits = [
    ('d99c75','47251a','45605d',18,1,0,2,False),
    ('efb692','743e28','4e665e',21,2,0,3,True),
    ('bc7956','3b2419','774b28',15,-1,2,1,False),
    ('cc8760','533425','5d4025',18,1,1,1,True),
    ('df9d70','a75523','7f7445',15,2,0,4,False),
    ('e6ac83','614437','7b4c2a',18,-1,2,0,True),
    ('94583b','251a15','4a2c1f',19,2,0,2,False),
    ('b67654','331b15','482d20',17,1,0,3,True),
]

def face(i, info):
    skin,brow,iris,h,tilt,age,smile,fem = info
    im = Image.new('RGB', (256*S,288*S), '#'+skin)
    def xy(x,y): return (round((128+x)*S),round((264-y)*S))
    def points(a): return [xy(*p) for p in a]
    def paint(color, opacity, blur, draw):
        mask=Image.new('L',im.size); draw(ImageDraw.Draw(mask),int(opacity*255))
        if blur: mask=mask.filter(ImageFilter.GaussianBlur(blur*S))
        im.paste('#'+color,(0,0,*im.size),mask)
    def oval(x,y,a,b,col,p,blur=.4):
        paint(col,p,blur,lambda d,c:d.ellipse([xy(x-a,y+b),xy(x+a,y-b)],fill=c))
    def poly(a,col,p,blur=0):
        paint(col,p,blur,lambda d,c:d.polygon(points(a),fill=c))
    def line(a,w,col,p,blur=0):
        paint(col,p,blur,lambda d,c:d.line(points(a),fill=c,width=max(1,int(w*S)),joint='curve'))
    # Painted soft transitions under the faceted modelling: cool chin, sunburn,
    # sockets, philtrum, temples. Keep the edges at the base colour for ears.
    oval(0,159,61,39,'ffe9c1',.16,16)
    oval(0,187,88,23,'5c3723',.3,11)
    oval(0,24,42,28,'764034' if fem else '574944',.09 if fem else .29,12)
    oval(0,17,20,9,'ffd6a2',.22,6)
    oval(0,32,15,3.5,'652e26',.4,2)
    oval(0,56,5.5,8,'7c3324',.26,2)
    oval(0,68,15,6,'682c20',.51,2)
    oval(0,76,13,8,'be462e',.41,4)
    oval(0,81,5,4,'ffdc9b',.48,2)
    oval(0,103,3.5,18,'ffeabd',.26,2.5)
    for s in (-1,1):
        def mirror(a):return [(x*s,y) for x,y in a]
        oval(51*s,88,24,14,'ba422f',.36,8)
        oval(48*s,95,17,4,'ffe1ad',.21,3)
        oval(68*s,56,11,27,'6b382c',.34,10)
        oval(72*s,138,11,34,'894328',.25,8)
        oval(33*s,121,28,15,'6c3427',.44,6)
        oval(34*s,116,18,7,'50271c',.39,2)
        oval(34*s,106,15,4,'843925',.28,2)
        line(mirror([(9,116),(13,92),(17,79)]),6,'813724',.27,4)
        line(mirror([(7,68),(11,70),(14,69)]),2.5,'42170f',.8,.65)
        line(mirror([(16,76),(18,72),(17,68),(13,66)]),1,'79412e',.65,.8)
        line(mirror([(17,65),(23,59),(28,49),(29,43)]),1+age,'783322',.15+.08*age,1.4)
        line(mirror([(22,66),(27,59),(32,49)]),3,'ffcca0',.18,1.4)
        # Young lids are open; narrow the veteran's gaze a little.
        mid = 116 + (s*.35 if i%3==1 else 0)
        top=mid+5.6-.72*age
        corner=mid+tilt
        upper=[(17,mid-.8),(23,top-2),(29,top),(36,top+.3),(42,top-1.3),(49,corner)]
        lower=[(49,corner),(43,mid-2.3),(36,mid-3.9+.4*age),(28,mid-3.9+.4*age),(22,mid-2.8),(17,mid-.8)]
        line(mirror([(x,y+4.1) for x,y in upper[1:]]),1.5,'5f271d',.65,.65)
        line(mirror([(x,y+1.4) for x,y in upper[1:-1]]),1.9,'ffc098',.6,.7)
        line(mirror([(x,y-2.2) for x,y in lower[1:-1]]),1.9,'ffd0a2',.56,.8)
        line(mirror(lower),1.8,'783224',.9,.45)
        poly(mirror(upper+lower),'dec9ab',.98,.25)
        X=32*s-.65; Y=mid+.4
        oval(X,Y,5.4,5.2,'332017',1,.25)
        oval(X,Y,4.5,4.6,iris,1,.25)
        oval(X,Y,2.9,3.6,'190f0c',1,.16)
        line(mirror(upper),1.8,'31170e',1,.25)
        line(mirror([(36,top),(43,top-1),(51,corner-.3)]),1.3,'331b13',.93,.3)
        oval(X-1.9,Y+2,1.2,1.05,'fff8db',.98,.15)
        oval(X+2.3,Y-2.2,.68,.6,'e8be81',.89,.24)
        line(mirror([(21,106),(31,103),(43,104),(52,109)]),1.25,'813624',.36,.8)
        for j in range(age):
            line(mirror([(48,112+j*3),(58,110+j*4),(63,108+j*5)]),.9,'66301f',.49,.55)
            line(mirror([(19,102-j*2),(32,99-j*2),(43,101-j*2)]),.85,'723421',.47,.5)
        # Brow with broken, tapered hairs, not a graphic bar.
        y=mid+h+1.2*s
        outline=[(12,y-2),(17,y+1),(34,y+4),(44,y+4),(59,y-4),(45,y),(33,y-.2),(17,y-(4 if fem else 6))]
        poly(mirror(outline),brow,.9,.85)
        for j in range(32):
            x=random.uniform(13,51); a=y+3.3*math.sin((x-15)*.087)-random.uniform(.9,4.7 if not fem else 3)
            line(mirror([(x,a-1),(x+random.uniform(2,7),a+2.2-(x-15)*.095)]),.78,brow,.78,.2)
        for j in range(29 if i in (1,4) else 7):
            x=random.uniform(10,64);y=random.uniform(80,98)
            oval(s*x,y,random.uniform(.38,1.12),.62,'883821',random.uniform(.17,.41),.34)
    for j in range(age+1):
        line([(-42+j*5,150+6*j),(-27,152+j*6),(-11,151+j*6),(7,152+j*6),(33,151+j*6)],1,'773427',.16+age*.06,1)
    # Bow of the lips and the shadow of the parting.
    corners=[(-24,44+smile),(-14,44),(-5,45),(0,44),(6,45),(15,44),(24,44+smile+1)]
    poly(corners+[(14,48),(6,51),(0,49),(-5,51),(-16,47)],'912d25' if fem else '783124',.81,.6)
    poly(corners+[(14,40),(9,38),(-8,38),(-15,40)],'bf5142' if fem else 'a44838',.81,.6)
    line([(-9,41),(0,40),(7,41)],1.6,'ffb48a',.69,.85)
    line(corners,1.6,'4c1b16',.96,.44)
    for s in (-1,1):oval(s*23,44+smile,2,1.6,'693020',.73,1)
    im=im.resize((256,288),Image.Resampling.LANCZOS)
    a=np.asarray(im).astype(float);a+=rng.normal(0,2.4,(288,256,1))
    atlas.paste(Image.fromarray(a.clip(0,255).astype('uint8')), ((i%4)*256,(i//4)*288))

for j,desc in enumerate(portraits):face(j,desc)
# Repeating swatches. The masks are tinted by dyed vertex colours in the mesh.
d=ImageDraw.Draw(atlas)
for j in range(32):
    x=j*32
    for y in [580,635]:d.line((x,y,x+32,y),fill='#8d7556',width=3)
    d.polygon([(x,607),(x+16,584),(x+32,607),(x+16,631)],fill='#7f6443')
    d.polygon([(x+4,607),(x+16,590),(x+28,607),(x+16,625)],fill='#ecd495')
    d.ellipse((x+10,600,x+22,614),fill='#866246')
    d.ellipse((x+13,603,x+19,610),fill='#ffe5a2')
    for k in (0,16):
        x0=x+k
        d.ellipse((x0+1,651,x0+14,694),fill='#a8977e',outline='#efe9cf',width=3)
        d.line([(x0,650),(x0+8,682),(x0+16,650)],fill='#fffdf2',width=2)
        d.line([(x0,695),(x0+8,684),(x0+16,695)],fill='#eee7cf',width=2)
a=np.asarray(atlas).astype(float)
y,x=np.mgrid[:320,:1024]
noise=rng.normal(0,9,(320,1024))
for k in (16,40,128):
    noise+=np.asarray(Image.fromarray(rng.normal(0,6,(k,k*3)).astype('float32')).resize((1024,320),Image.Resampling.BICUBIC))
wool=226+noise+7*np.sin(2.23*x)+9*np.cos(2.23*y)+4*np.cos(1.38*(x+y))
a[704:]=wool[:,:,None]
a[576:704]+=noise[:128,:,None]*.69
# Banded willow for the basket, handle and bindings.
y=y[:128];x=x[:128];v=(y%10)/10
reed=165+np.sin(math.pi*v)*58+21*np.sin(x*math.pi/12+math.pi*(y//10))+noise[:128]*.84
reed[:,::12]*=.81
a[704:832]=reed[:,:,None]*np.array([1,.965,.91])
Image.fromarray(a.clip(0,255).astype('uint8')).save(out,quality=91,method=6)
print(out, out.stat().st_size)
