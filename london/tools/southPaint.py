"""Paint the South Bank material library. Run with Python, Pillow + numpy.
No photos or network required. Atlas addresses in southbank.mjs are in pixels.
"""
from pathlib import Path
import random, math
import numpy as np
from PIL import Image, ImageFont, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parents[1] / 'assets'
rng = np.random.default_rng(114)
random.seed(98)
R = random.randrange
S = 1024

def noise(w,h=None,n=S):
    h=h or w
    a=rng.standard_normal((h,w)).astype('f')
    # tile before filtering so even the long rain stains join at seams
    img=Image.fromarray(np.tile(a,(3,3))).resize((n*3,n*3),Image.Resampling.BICUBIC)
    return np.array(img.crop((n,n,n*2,n*2)))

def save(im,name,q):
    im.save(OUT/('south'+name+'.webp'),quality=q,method=6)

# Portland ashlar — half metre courses; iron deposits, washed corners, arris relief
v=noise(7)*3+noise(24)*2+noise(80)*2.3+noise(230)*2.9+noise(610)*3.8+noise(S)*5+noise(180,8)*1.9
face=v[:,:,None]+np.array([207,193,171])+noise(20)[:,:,None]*[2,.1,-2.1]
for y in range(0,S,64):
    x=(y//64%2)*64
    while x<S+64:
        w=random.choice([128,128,64,192]);w=min(w,S+64-x if y//64%2 else S-x)
        if not w:break
        sl=np.arange(x,x+w)%S
        face[y:y+64,sl]+=rng.normal(0,5)
        face[y:y+64,x%S]*=.79;face[y:y+64,(x+1)%S]*=1.05
        x+=w
    face[y:y+1]*=.67;face[y+1:y+2]*=.88;face[y+2:y+3]*=1.07
    face[y+63]*=.97
save(Image.fromarray(face.clip(0,255).astype('uint8')),'Stone',88)

# Double-lapped, almost black roof. Patches of fired colour show through soot.
v=noise(16)*5+noise(60)*3+noise(260)*4+noise(S)*7+noise(160,6)*3
roof=v[:,:,None]+[70,63,60]+np.clip(noise(5)[:,:,None],0,2)*[5,-1,-3]
for y in range(0,S,32):
    for x in range((y//32%2)*16,S,32):
        sl=np.arange(x,x+32)%S
        roof[y:y+32,sl]+=rng.normal(0,8)+np.array([1,.23,-.03])*random.choice([0,0,0,0,0,18,37])
        roof[y:y+32,x]*=.42;roof[y:y+32,(x+2)%S]*=1.3
        roof[y:y+32,(x+31)%S]*=.78
    roof[y:y+2]*=.44;roof[y+2:y+5]*=.73;roof[y+30:y+32]*=1.25
save(Image.fromarray(roof.clip(0,255).astype('uint8')),'Roof',89)

atlas=Image.new('RGB',(2048,2048),'#222932')
light=Image.new('RGB',atlas.size)
fonts='/System/Library/Fonts/Supplemental/'
def text(rect,words,colour='white',family='Arial Bold.ttf',stroke=0,shadow='#071423'):
    x,y,u,v=rect;f=ImageFont.truetype(fonts+family,126)
    box=f.getbbox(words,stroke_width=stroke);t=Image.new('RGBA',(box[2]-box[0]+2,box[3]-box[1]+2))
    ImageDraw.Draw(t).text((1-box[0],1-box[1]),words,font=f,fill=colour,stroke_width=stroke,stroke_fill=shadow)
    t=t.resize((u-x,v-y),Image.Resampling.LANCZOS);im.paste(t,(x,y),t)

def tab(w=256,h=512,c='#282725'):
    global im,d,b,bd
    im=Image.new('RGB',(w,h),c);d=ImageDraw.Draw(im);b=Image.new('RGB',(w,h));bd=ImageDraw.Draw(b)

def put(x,y,emit=0):
    # edge dilation via a small sampling inset on the mesh
    atlas.paste(im,(x,y));light.paste(im.point(lambda t:t*emit) if emit else b,(x,y))

def relief(rect,c='#dad6c5',lo='#645f55',hi='#fff7e8',w=2):
    x,y,u,v=rect;d.rectangle(rect,c);d.line((x,v,u,v,u,y),lo,w);d.line((x,v,x,y,u,y),hi,w)
    bd.rectangle(rect,'#05111e')

for k in range(12):
    tab();rows=[5,5,6,5,4,5,5,3,6,4,4,5][k];cols=3 if k in (2,3,8) else 4
    lit=k in (2,4,6,9);shade=R(1,4);glass=rng.normal(0,2,(512,256,1))
    Y,X=np.mgrid[0:512,0:256];fade=(Y/510)**.63
    glass=glass+(1-fade[:,:,None])*[41,58,66]+[24,34,41]
    skyline=200+np.repeat(rng.uniform(-20,80,16),16)+np.linspace(10,-70,256)
    glass[Y>skyline]*=.6
    glass+=np.maximum(np.sin(X/53+Y/22)*.6+.3,0)[:,:,None]*[10,9,10]
    edge=np.minimum(X,255-X);curtain=(edge<((k*7)%33+17+np.sin(Y/138)*12))
    glass[curtain]+=np.cos(X[curtain]/3.4)[:,None]*12+40
    if k%4==0:
        mask=Y<135+k*8;glass[mask]+=45+np.cos(Y[mask]/1.6)[:,None]*9
    if lit:
        val=np.exp(-((X-136)**2/15600+(Y-235)**2/90000))*.65+.27
        val[curtain]*=.52
        val*=1-.25*(Y>345)
        b=Image.fromarray((val[:,:,None]*[255,204-k*4,125-k*5]).astype('uint8'));bd=ImageDraw.Draw(b)
        glass+=np.array([28,16,6])
    im=Image.fromarray(glass.clip(0,255).astype('uint8'));d=ImageDraw.Draw(im)
    for j in range(cols):
        for i in range(rows):
            x=j*228//cols+14;y=i*484//rows+14
            d.rectangle([x,y,x+228//cols,y+484//rows],outline='#181c20',width=3)
            d.line((x+5,y+4,x+228//cols-2,y+4),'#797e81',2)
    c='#cac5b6' if k not in (8,9,10,11) else ['#91a69b','#9caa9c','#383d40','#2c3736'][k-8]
    for j in range(1,cols):
        x=j*228//cols+14;relief((x-3,9,x+3,503),c,w=1)
    for i in range(1,rows):
        y=i*484//rows+14;h=7 if i==(rows+1)//2 else 3;relief((8,y-h,248,y+h),c,w=2)
    for a in [(3,3,16,509),(239,3,253,509),(3,3,253,17),(3,495,253,509)]:relief(a,c)
    for i in range(16):d.rectangle((i,i,255-i,511-i),outline=tuple(int(v*(.38+.039*i)) for v in im.getpixel((i,i))))
    if k in (10,11):
        for x in range(12,256,24):relief((x,0,x+4,511),'#121a1e','#080809','#5b5f60',1)
        for y in (86,399):d.line((0,y,255,y),'#171a1e',10)
    put(k%8*256,k//8*512)

# Inlaid doors, black wrought iron, and a mercury-glass clock/oculus.
for j,c in enumerate(['#18332e','#2d2424','#132632']):
    tab(c=c)
    for x in (10,132):
        relief((x,5,x+112,507),c,'#090d0d','#53584a',4)
        for y,h in [(20,210),(263,120),(397,90)]:
            d.rectangle((x+12,y,x+100,y+h),'#121418',outline='#89785e',width=3)
            if y==20:
                d.rectangle((x+17,y+6,x+95,y+h-7),'#34434a');bd.rectangle((x+17,y+6,x+95,y+h-7),'#9a692e')
                for z in range(y+40,y+h,40):d.line((x+12,z,x+99,z),'#15211e',5);bd.line((x+12,z,x+99,z),'black',5)
                for a in (x+43,x+71):d.line((a,y,a,y+h),'#15211e',4);bd.line((a,y,a,y+h),'black',4)
            else:relief((x+20,y+9,x+92,y+h-9),c,'#101419','#40463c',3)
    for x in (104,149):
        d.rounded_rectangle((x,222,x+7,302),3,'#cea86f','#f9d89c',2);d.ellipse((x-3,235,x+10,248),'#dcab61')
    put(1024+j*256,512)
tab(c='#19222a')
for x in range(4,257,16):
    d.line((x,0,x,511),'#070b0d',6);d.line((x-2,0,x-2,511),'#647075',2)
    for y in (104,134,402):d.ellipse((x,y,x+15,y+30),outline='#82817b',width=2)
for y in (100,166,398,438):d.line((0,y,255,y),'#424849',7);d.line((0,y,255,y),'#84847d',2)
put(1792,512)

# Fascias and small street signs; all lettering drawn here rather than HTML.
def plaque(i,line,sub='',bg='#112c32',fg='#f6ebd7',style='Georgia.ttf'):
    tab(512,128,bg);d.rectangle((4,4,507,123),outline='#947c58',width=2)
    if i==0:
        for j in range(42):
            x,y,r=R(480),R(120),R(3,17);d.ellipse((x,y,x+r,y+r),outline='#087eb1',width=2)
        for j in range(3):
            pts=[(x,108+int(math.sin(x/48+j*.5)*9)+4*j) for x in range(512)];d.line(pts,'#30c8de',3)
        text((26,14,245,93),'SEA','#fbd22b','Arial Black.ttf',6,'#083764');text((254,14,484,93),'LIFE','#fbd22b','Arial Black.ttf',6,'#083764')
    else:text((26,19 if sub else 31,486,73 if sub else 95),line,fg,style)
    if sub:text((127,84,385,107),sub,'#fff9df','Arial Bold.ttf')
    put(512*(i%4),1024+i//4*128,.94)
plaque(0,'','LONDON  AQUARIUM','#014992')
plaque(1,'C O U N T Y   H A L L','W E S T M I N S T E R   B R I D G E   R O A D')
plaque(2,'M A R R I O T T','LONDON  COUNTY  HALL','#27201f','#d5b37c')
plaque(3,'LONDON EYE','T I C K E T   O F F I C E','#55254d','#ffefe9','Arial Bold.ttf')
plaque(4,'SOUTH  BANK','QUEEN’S  WALK     •     SE1','#191f28','#f8f5e4','Arial Bold.ttf')
plaque(5,'London Eye Pier','R I V E R   S E R V I C E S','#102951','white','Arial Bold.ttf')
plaque(6,'THE LONDON DUNGEON','E N T R A N C E','#1f1817','#e8a569','Georgia Bold.ttf')
plaque(7,'G I L L R A Y ’ S','S T E A K H O U S E   &   B A R','#262829','#fbd692')
plaque(8,'T H E   P A D D I N G T O N','E X P E R I E N C E','#26366a','#f5b756','Georgia Bold.ttf')
plaque(9,'WESTMINSTER  BRIDGE  RD','LAMBETH     S E 1','#e5ded1','#1d1914','Arial Narrow Bold.ttf')
plaque(10,'QUEEN’S WALK','S O U T H   B A N K     S E 1','#e5ded1','#1d1914','Arial Bold.ttf')
plaque(11,'Shrek’s Adventure!','L O N D O N','#2b3e18','#cdd647','Georgia Bold.ttf')
plaque(12,'L O N D O N   E Y E','B O A R D I N G   •   E N T R A N C E','#25193d','#fdf9fc','Arial Bold.ttf')
plaque(13,'T I C K E T S','P R E - B O O K E D   E N T R Y','#0d3674','#fffbe0','Arial Bold.ttf')
plaque(14,'C O U N T Y   H A L L','','#393434','#deb16f')
plaque(15,'S O U T H   B A N K','L O N D O N     S E 1','#ac3844','#fcf6f0','Arial Bold.ttf')

# Painted banners and aquarium glass
for i in range(5):
    tab();col=[(4,62,113),(15,46,104),(118,21,62),(39,26,59),(17,76,118)][i]
    for y in range(512):d.line((0,y,255,y),tuple(int(v*(1-y/895)) for v in col))
    for _ in range(100):
        x,y,r=R(256),R(512),R(2,8);d.ellipse((x,y,x+r,y+r),outline='#489db6' if i in (0,1,4) else '#c5577e')
    if i in (0,1,4):
        for _ in range(26):
            x,y,z=R(240),R(158,446),R(6,26);c=random.choice(['#04426b','#308eb5','#136999','#0875a3'])
            d.ellipse((x-z,y-z*.36,x+z,y+z*.36),c);d.polygon([(x+z*.8,y),(x+z*1.45,y+z*.48),(x+z*1.45,y-z*.48)],c)
        d.polygon([(5,307),(45,281),(98,266),(124,214),(147,260),(201,275),(254,229),(228,295),(254,335),(202,308),(111,328),(67,319),(22,316)],'#81b6c4')
        d.polygon([(22,314),(103,306),(172,299),(111,328),(77,327)],'#e3efeb');d.ellipse((51,291,57,297),'black');d.polygon([(89,297),(125,375),(150,299)],'#277490')
        if i!=4:
            text((10,25,246,84),'SEA LIFE','#ffc927','Arial Black.ttf',6,'#14376b');text((14,94,242,121),'LONDON  AQUARIUM');text((19,440,237,486),'DIVE IN!' if not i else 'TICKETS')
    else:
        for r in (95,103,106):d.ellipse((128-r,275-r,128+r,275+r),outline='#fabba9',width=2)
        for j in range(32):
            x=128+111*math.cos(j*math.pi/16);y=275+111*math.sin(j*math.pi/16);d.ellipse((x-6,y-6,x+6,y+6),'#ffd7c3');d.line((128,275,x,y),'#ab4d75')
        text((20,26,236,91),'SOUTH' if i==2 else 'LONDON');text((20,99,231,152),'BANK' if i==2 else 'EYE');text((34,447,222,469),'L O N D O N' if i==2 else 'B O A R D I N G')
    put(256*i,1536,.83)
# Carved stone tablet, circle and swag
for j in (5,6,7):
    tab(256,512,'#bcae99')
    for y in (128,384):
        if j!=7:
            for r,c in [(118,'#907d67'),(112,'#f3e4c6'),(106,'#aa9481'),(97,'#756758'),(88,'#d7c5a7'),(77,'#9d8c72'),(69,'#cdbc9c')]:d.ellipse((128-r,y-r,128+r,y+r),c)
            for k in range(28):
                x=128+92*math.cos(math.pi*k/14);v=y+92*math.sin(math.pi*k/14);d.ellipse((x-5,v-5,x+6,v+6),'#a69073');d.ellipse((x-5,v-7,x+5,v+3),'#f1dfc0')
            if j==5:
                for k in range(3):
                    h=y-31+k*28;d.line([(x,h+int(6*math.sin(x/10))) for x in range(80,176)],'#897964',13);d.line([(x,h-3+int(6*math.sin(x/10))) for x in range(80,176)],'#ecd8be',6)
            else:
                d.ellipse((60,y-68,196,y+68),'#29373a');d.line((128,y-68,128,y+68),'#e2c9a2',8);d.line((60,y,196,y),'#dec7a2',8)
        else:
            for r in range(4):
                x=32+64*r;d.rectangle((x-30,y-128,x+30,y+128),'#706452');d.rectangle((x-26,y-122,x+26,y+35),'#d5c6aa');d.line((x-26,y-120,x-26,y+29),'#fceccc',5)
    put(j*256,1536)
save(atlas,'Craft',93);save(light,'Lights',87)
