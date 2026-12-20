"""Repaint the fictional shop's print sheet. Run on macOS with Pillow and NumPy.
All logos, illustrations, editorial covers, labels and lettering treatments are local.
The corresponding UV cells are named at the top of bossman.mjs.
"""
from math import pi, cos, sin, sqrt
from random import Random
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np

root = Path(__file__).resolve().parents[1]
rand = Random(395)
cream, ink, red, gold, white = '#ffebbc','#053739','#c42723','#ffac22','#fffbed'
black, blue = '#131c29','#24569c'
fat, bold, tight, book, script = 'Arial Black','Arial Bold','Impact','Georgia Bold Italic','Brush Script'
page = Image.new('RGB',(2048,1664),ink)

def card(w,h,bg):
    global art,d
    art = Image.new('RGB',(w,h),bg)
    d = ImageDraw.Draw(art)

def stamp(x,y):
    page.paste(art,(x,y))

def word(s,x,y,w,h,col=white,font=fat,lean=0,outline=None,sw=2):
    f = ImageFont.truetype('/System/Library/Fonts/Supplemental/'+font+'.ttf', 130)
    mask = Image.new('L',(int(f.getlength(s))+100,245))
    ImageDraw.Draw(mask).text((40,36),s,font=f,fill=255)
    mask = mask.crop(mask.getbbox()).resize((w,h),Image.Resampling.LANCZOS)
    if lean:
        mask = mask.transform((w+lean,h),Image.Transform.AFFINE,(1,lean/h,-lean,0,1,0),Image.Resampling.BICUBIC)
    if outline:
        margin = Image.new('L',(mask.width+sw*2,h+sw*2));margin.paste(mask,(sw,sw))
        m = margin.filter(ImageFilter.MaxFilter(sw*2+1))
        art.paste(outline,(x-sw,y-sw,x+mask.width+sw,y+h+sw),m)
    art.paste(col,(x,y,x+mask.width,y+h),mask)

def star(x,y,r,k=8,col=gold,inner=.58):
    pts=[]
    for i in range(k*2):
        a = pi*i/k;rad = r*(inner if i%2 else 1)
        pts.append((x+rad*cos(a),y+rad*sin(a)))
    d.polygon(pts,col)

def lines(x,y,w,n,col=black,step=6):
    for j in range(n):
        d.rectangle((x,y+j*step,x+rand.randint(w*2//3,w),y+j*step+1),col)

def barcode(x,y,w=40,h=12):
    d.rectangle((x-2,y-2,x+w+2,y+h+2),white)
    while w>1:
        d.line((x+w,y,x+w,y+h),black,rand.randint(1,2));w-=rand.randint(2,4)

def stripes(y,h,w=2048):
    for i,c in enumerate([red,'#fa6c22',gold]):
        d.rectangle((0,y+i*h,w,y+(i+1)*h),c)

# Signwriter's board with screen-printed keyline, speed stripes and offset ink.
card(2048,256,cream)
for i,c in enumerate([ink,red,'#f66a23',gold]):
    for side in (0,1):
        x=(2048 if side else 0);s=-1 if side else 1
        end= (380-i*29) if i else 395
        if i==0: d.polygon([(x,0),(x+s*end,0),(x+s*(end-96),256),(x,256)],c)
        else:d.polygon([(x+s*end,0),(x+s*(end+30),0),(x+s*(end-66),256),(x+s*(end-96),256)],c)
word('BOSSMAN’S',419,49,1192,178,red,fat,34)
word('BOSSMAN’S',411,38,1192,178,ink,fat,34,cream,4)
word('24',50,34,165,121,cream,tight,18)
word('H O U R S',24,173,166,35,gold)
word('Food',1815,40,192,86,cream,script);word('& NEWS',1842,151,184,46,gold,tight)
star(254,73,29,4,white,.26);star(1782,98,22,4,white,.26)
d.rectangle((0,2,2048,6),ink);d.rectangle((0,249,2048,254),ink)
stamp(0,0)
for i,(title,sub,bg) in enumerate([('BOSSMAN’S','F A M I L Y   G R O C E R S    •    E S T   1 9 8 7',ink),('COLD DRINKS','W A T E R    •    J U I C E    •    F I Z Z','#094657'),('Hot pies','B A K E D     H E R E     D A I L Y','#932417'),('NIGHT OWL','F R E S H     C O F F E E     T O     G O','#361f1b')]):
    card(512,128,bg);stripes(118,3,512)
    word(title,48,14,404,64,cream,script if i==2 else fat,12);word(sub,59,89,394,17,gold,bold)
    star(25,49,15,4,gold);star(487,49,15,4,gold);stamp(i*512,256)
for i,title in enumerate(['CRISPS','SWEETS','GROCERIES','NEWS','DAIRY','FRUIT & VEG','BISCUITS','THANK YOU']):
    card(256,128,ink if i%2==0 else '#972720');stripes(109,5,256)
    word('B O S S M A N ’ S',62,15,132,17,gold,bold);word(title,18,49,220,44,cream,tight)
    stamp(i*256,384)

def fruit(x,y,r,c):
    for j,a in enumerate([.57,.8,1.0,1.18]):
        rr=r*(1-j*.117);dx=j*r*.052
        d.ellipse((x-rr-dx,y-rr-dx,x+rr-dx,y+rr-dx),tuple(min(255,int(v*a)) for v in c))
    d.ellipse((x-r*.49,y-r*.56,x-r*.28,y-r*.41),cream)
    d.polygon([(x,y-r*.78),(x+r*.41,y-r*1.33),(x+r*.91,y-r*1.4),(x+r*.56,y-r*.95)],'#538626')

def city(w,top,ground,base=black):
    for i in range(0,w,25):
        h=rand.randint(top,ground-21)
        d.rectangle((i,h,i+23,ground),base);d.line((i+9,h-13,i+9,h),base,2)
        for a in range(i+4,i+21,6):
            for b in range(h+9,ground-7,10):
                if rand.random()<.53:d.rectangle((a,b,a+2,b+4),rand.choice([gold,cream,'#9c6039']))

# Window offers, local zines, a red-top, food and football magazines.
for i in range(8):
    card(256,384,[gold,'#c93521','#ddd5bd','#e85032','#f9f2d7','#164c38','#f3ddac','#332326'][i])
    if i==0:
        word('FRESH',15,15,215,52,ink,fat,12);word('TODAY',33,74,181,35,red,fat,10)
        for x,y,r,c in [(180,210,76,(243,57,25)),(82,203,79,(248,115,17)),(139,243,48,(126,182,38))]:fruit(x,y,r,c)
        d.rectangle((0,285,256,383),ink);word('3 for £1',17,296,216,68,cream,tight,8)
    if i==1:
        for j in range(19):
            a=j*pi*2/19;d.polygon([(128,184),(128+330*cos(a),184+330*sin(a)),(128+330*cos(a+.18),184+330*sin(a+.18))],'#ab221d')
        word('MEAL',18,17,202,66,white,fat,12);word('DEAL',22,88,197,66,white,fat,12)
        star(128,240,119,15,gold,.82);word('£3',53,183,136,108,ink,tight,17)
        word('SANDWICH + CRISPS + DRINK',12,347,231,21,cream,tight)
    if i==2:
        d.rectangle((4,5,251,73),red);word('DAILY BUZZ',12,13,230,49,white,tight,6)
        word('LONDON',9,86,233,56,black,tight);word('LIGHTS UP',9,151,233,49,black,tight)
        d.rectangle((8,209,173,343),'#5b5968');d.ellipse((80,214,130,264),cream);city(174,238,344);lines(183,212,64,22);lines(8,351,156,4)
    if i==3:
        d.ellipse((24,97,229,302),gold);city(256,142,384);word('EC ONE',10,23,236,79,black,tight)
        word('After dark',14,259,218,51,white,book);word('EAST END SOUNDS',14,325,159,16,gold)
    if i==4:
        d.rectangle((0,0,256,180),'#315879');word('supper',9,12,237,68,cream,book)
        d.ellipse((17,107,303,388),'#caaf8d',white,12)
        for j in range(22):
            a=j*1.67;r=rand.randint(0,96);fruit(150+r*cos(a),242+r*sin(a),rand.randint(17,32),rand.choice([(205,60,25),(244,144,27),(112,143,48)]))
        word('A taste of Italy',14,283,215,42,white,book,0,red,3)
    if i==5:
        for j in range(10):d.line((j*45,0,j*45-150,384),'#25764c',21)
        word('GOAL!',9,13,222,86,gold,tight,14);d.ellipse((46,112,262,328),white)
        for j in range(5):
            a=j*2*pi/5;star(154+101*cos(a),220+101*sin(a),39,5,black,.8)
        star(154,219,47,5,black,.79);word('MATCH WEEK',10,312,222,40,red,tight,7,white,3)
    if i==6:
        word('The Local',10,16,236,49,ink,book);word('WEEKEND EDITION',24,79,209,17,red);lines(12,107,228,3)
        d.rectangle((8,131,248,254),'#70959a');city(250,145,249,'#523832');word('THE NEW EAST',10,261,235,33,black,tight)
        for x in range(10,241,81):lines(x,309,74,11)
    if i==7:
        word('NIGHT',12,23,227,57,cream,tight);word('OWL',64,88,129,44,gold,tight)
        d.ellipse((158,175,246,265),'#281518',cream,16);d.rounded_rectangle((38,177,196,298),42,cream);d.ellipse((38,146,196,210),white);d.ellipse((48,159,188,203),'#70361a');d.ellipse((58,166,173,193),'#271810')
        word('COFFEE   £1.50',13,326,226,35,gold,tight)
    if i in range(2,7):barcode(188,356,51,16)
    stamp(i*256,512)

# Each label has its own illustration, flavour, wrap, print hierarchy and nutritional mark.
names=['CRACKLE','HOBS','FLIP!','Rings','Kettleton','NIPS','ZANG','Puffs','MONDAY','Rye Day','GOLDENS','Mallow','SUGAR','Rich Ones','MINTS','JELLOS',
       'SODA 7','LIMMO','WAVE','FIZZ','SPRING','MOO','JUICY','JUICY','TEAPOT','EARL’S','OATS','Baked','Beans','PLUM','BASMATI','Finest']
flavours=['SEA SALT','VINEGAR','CHEESE','ONION','CHILLI','PAPRIKA','PRAWN','BBQ','CORN FLAKES','WHOLE WHEAT','OAT BISCUITS','VANILLA','CANE','COCOA','ICE','FRUIT',
          'CHERRY','LEMON','COLA','TONIC','STILL','WHOLE MILK','ORANGE','APPLE','BREAKFAST','GREY','SCOTTISH','BEANS','KIDNEY','TOMATOES','LONG GRAIN','FLOUR']
colours=['9b1918','285695','f69313','37734a','351f29','c93114','d34d74','552a6c','d52416','173e5b','ce6316','622b3e','258480','74351a','229f94','a11129',
         'b51c26','86a227','153666','137e74','3d9bae','2678b2','ee6517','4d8628','106051','284985','ae4b1d','107570','581831','b83214','16857e','335991']
for i,(s,t,c) in enumerate(zip(names,flavours,colours)):
    bg='#'+c;h=256 if i<16 else 192;card(128,h,bg)
    top=[gold,white,cream,'#ffd65e'][i%4]
    if i in (5,9,11,12,14,19,20,21,26,29,30,31):
        d.polygon([(0,16),(128,24),(128,h-46),(0,h-28)],cream)
    if i<8:
        for j in range(15):
            a=pi*j*2/15;d.polygon([(64,134),(64+155*cos(a),134+155*sin(a)),(64+155*cos(a+.128),134+155*sin(a+.128))],tuple(int(x*.84) for x in bytes.fromhex(c)))
        for j in range(5):
            x=rand.randint(21,63);y=rand.randint(123,161);d.ellipse((x,y,x+45,y+35),'#e49833','#ffea84',4)
            if i in (3,6):d.ellipse((x+14,y+10,x+30,y+25),bg)
            else:d.arc((x+10,y+10,x+43,y+35),150,285,'#ffdd77',5)
    elif i in (16,17,22,23,29):
        for x,y in [(40,112),(83,119)]:fruit(x,y,26,[(220,27,17),(206,217,35),(242,143,21),(137,171,31)][i%4])
    elif i in (13,25,24,20,19,18):
        city(128,h//2,h-24);d.line((0,h-37,128,h-43),gold,4)
    else:
        d.ellipse((15,h*.46,114,h*.85),cream,white,4)
        for j in range(22):
            a=j*2.4;r=rand.randint(4,36);x=65+r*cos(a);y=h*.65+r*sin(a)
            d.ellipse((x-8,y-6,x+6,y+6),rand.choice([bg,'#a83d1a','#f7b237']) if i not in (21,30,31) else white)
    if i%3==0:d.ellipse((4,19,125,99),ink,top,3)
    elif i%3==1:d.polygon([(0,42),(128,20),(128,80),(0,99)],red)
    else:d.rectangle((1,23,127,86),bg);d.line((4,24,124,24),gold,3)
    word(s,8,36,106,43 if i<8 else 37,top,[tight,book,fat][i%3],6,black,2)
    word('E S T   1 9 8 7',29,10,71,8,white,bold)
    d.rectangle((6,h-58,122,h-34),ink);word(t,12,h-53,102,14,white,tight)
    lines(9,h-30,61,3,cream,4);barcode(85,h-28,32,9)
    d.line((0,4,128,4),gold,3);d.line((0,h-7,128,h-7),gold,2)
    stamp((i%16)*128,896 if i<16 else 1152)

for i in range(8):
    card(256,192,[black,cream,ink,ink,cream,cream,ink,'#162034'][i])
    if i==0:
        d.rounded_rectangle((11,12,245,180),41,outline='#36f4e3',width=5)
        word('OPEN',32,52,178,86,black,'Arial Narrow Bold',12,'#ff4438',5)
        glow=art.filter(ImageFilter.GaussianBlur(8));art=Image.fromarray(np.clip(np.array(art)*1.4+np.asarray(glow)*.8-21,0,255).astype('uint8'))
    if i==1:
        for j in range(60):
            a=j*pi/30;r=72 if j%5==0 else 81;d.line((128+r*cos(a),96+r*sin(a),128+87*cos(a),96+87*sin(a)),ink,5 if j%5==0 else 2)
        for j,xy in enumerate([(68,96),(166,44),(143,167)]):d.line((128,96,*xy),[ink,ink,red][j],[11,6,2][j])
        d.ellipse((119,87,137,105),red)
    if i==2:
        word('B',65,29,108,138,gold,fat,21);star(211,43,22,4,cream);star(43,139,16,4,cream)
        d.ellipse((36,4,220,188),outline=cream,width=5)
    if i==3:
        word('7',66,36,108,121,'#ff8421',fat,18);d.ellipse((37,5,219,187),outline=gold,width=5)
    if i==4:
        word('STAFF',26,30,202,58,ink,tight);word('ONLY',38,105,180,57,red,tight)
    if i==5:
        word('SHOP LOCAL',10,19,235,47,red,tight);word('Thank you!',9,82,232,63,ink,script);stripes(169,7,256)
    if i==6:
        word('B O S S M A N ’ S',13,21,228,26,cream,bold);word('£ 0.00',26,68,204,50,'#a3ed9d','Courier New Bold');word('TAP  OR  INSERT',17,151,225,21,cream,bold)
    if i==7:
        word('CARDS',20,17,215,48,cream,tight);word('WELCOME',17,79,218,35,gold,tight)
        for j,c in enumerate([blue,red,'#5ba1ab']):d.rounded_rectangle((14+80*j,134,82+80*j,178),7,c);d.rectangle((14+80*j,145,82+80*j,153),cream)
    stamp(i*256,1344)
for i,s in enumerate(['FRESH  FRUIT  &  VEG', 'NEWS  •  FOOD  •  DRINKS','OPEN  24  HOURS', 'YOUR  LOCAL  SINCE  1987']):
    card(512,64,ink);word(s,27,11,458,41,cream,tight);stamp(512*i,1536)
for i,s in enumerate(['79p','£1.29','£2','£1.50','99p','£1.89','£1','£2.49','65p','£1.75','£3','45p','95p','£2.50','£1.15','£2.25']):
    card(128,64,gold if i%3==0 else cream);lines(6,8,49,5,ink,5);barcode(8,42,42,12);word(s,57,14,64,39,black,tight);stamp(i*128,1600)

path=root/'assets/bossmanPrint.webp'
# Preserve hard edges on print at shop scale, not the resolution of the drawing board.
page = page.resize((1216,988),Image.Resampling.LANCZOS)
for q in range(66,37,-2):
    page.save(path,quality=q,method=6)
    if path.stat().st_size<=185*1024:break
assert path.stat().st_size<=185*1024
print(path.name, q, path.stat().st_size,'bytes')
