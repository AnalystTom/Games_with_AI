"""Original albedos and relief for bridge.mjs. Run with Python 3, Pillow, NumPy, SciPy.
Visual references (not sampled): Commons / Details of Westminster Bridge, especially
Westminster Bridge 2022, Shadow on Westminster Bridge, London - Lanterns on
Westminster Bridge and Richard Croft's Coats of Arms. No photos in the output.
"""
from pathlib import Path
from math import pi, sin, cos
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy.ndimage import gaussian_filter

OUT = Path(__file__).resolve().parents[1] / 'assets'
rng = np.random.default_rng(18620524)

def img(a):
    return Image.fromarray(np.clip(a, 0, 255).astype('uint8'))

def grid(w,h):
    v,u = np.mgrid[:h,:w].astype('f')
    return (u+.5)/w, (v+.5)/h

def noise(u, radius=0, height=None):
    a = rng.standard_normal(u.shape, dtype='f')
    if radius:
        a = gaussian_filter(a, (height or radius,radius), mode='wrap')
        a /= max(a.std(),.0001)
    return a

def save(im,name,q=88):
    path=OUT/('bridge'+name+'.webp')
    im.save(path,quality=q,method=5)
    print(path.name, path.stat().st_size)

def mix(a,b,k):
    return a+(np.array(b,dtype='f')-a)*np.clip(k[...,None],0,1)

def bell(x): return np.exp(-x*x)

def rgba(rgb,alpha):
    im=img(rgb); im.putalpha(img(alpha*255)); return im

def ironwork():
    # Cross-section matches the extruded inner returns in bridge.mjs.
    u,v=grid(512,512); x=u-.5; y=.51-.92*v
    d=np.minimum.reduce([np.hypot(x-.209*cos(t),y-.209*sin(t)) for t in (pi/2,7*pi/6,11*pi/6)])
    # Fill the tiny orphan island where the three circles meet.
    d=np.minimum(d,np.hypot(x,y)+.051)
    detail=noise(x,1.6); grain=noise(x); stains=noise(x,22); drips=noise(x,2,34)
    edge=d-.192; ridge=.292-d
    light=1+.027*stains+.046*grain+.022*detail+.012*drips
    light+=.17*bell((edge-.005)/.004)-.12*bell((edge-.010)/.003)
    light+=.12*bell((ridge-.006)/.005)-.11*bell((ridge-.012)/.004)
    light-=np.where(ridge<0, .23+.34*bell(ridge/.033),0)
    light-=.28*bell((1-v)/.084)+.23*bell(v/.074)
    # Little daylight piercings between rings. Bottom pockets stay blind.
    hole=np.maximum(.5-abs(x)-(.022+(y-.268)*.28),np.maximum(.267-y,y-.398))
    light+=.15*bell(hole/.006)-.24*bell(hole/.023)
    col=light[...,None]*[113,155,135]
    oxid=(stains+.5*detail+.34*grain+drips*.32-2.25)*1.3
    col=mix(col,[87,58,37],oxid*(.5+bell((1-v)/.04)))
    save(rgba(col, (edge>=0)&(hole>=0)), 'Foil',91)
    u,v=grid(1024,512)
    n=noise(u); grains=noise(u,.85);scale=noise(u,4.5); cloud=noise(u,23); streaks=noise(u,2,40)
    m=222+12*n+6*grains+6*scale+5*cloud+4*streaks
    m-=13*np.maximum(0,streaks+cloud*.5-1.45)
    col=m[...,None]*[1,.993,.981]
    col=mix(col,[123,76,39],(streaks*.5+scale+grains*.55+n*.6+cloud*.55-3.35)*.88)
    save(img(col),'Patina',82)

def lane():
    u,v=grid(2048,512)
    n=noise(u); gravel=noise(u,.9); stain=noise(u,22); wear=noise(u,32,2); blotch=noise(u,7)
    m=1+.126*n+.076*gravel+.049*stain+.029*wear+.028*blotch
    m-=.09*bell((v-.45)/.13)+.33*bell(v/.04)+.49*bell((v-1)/.082)
    m-=.13*bell((v-.939)/.03)+.11*bell((v-.052)/.016)
    col=m[...,None]*[51,113,143]
    chip=(n+.44*gravel+.64*stain+.62*wear+.43*blotch+1.15*bell((v-.51)/.14)+1.83*bell((v-.948)/.1)-2.05)
    col=mix(col,m[...,None]*[80,84,85],chip)
    col=mix(col,[160,155,137],(.5*blotch+.6*gravel+.8*n+stain*.44-2.09)*bell((v-.976)/.06))
    save(img(col),'Cycle',82)

# Hand-drawn quartered royal (Victoria) and Saxon (Albert) shields.
G='#e7b953'; L='#ffe39a'; B='#623e20'; K='#242625'; R='#b52220'; U='#266598'

def shield(saxon=False):
    im=Image.new('RGBA',(352,448),K); d=ImageDraw.Draw(im)
    for j in (0,1):
        for i in (0,1):
            x,y=i*176,j*208
            def pts(p):return [(x+a,y+b) for a,b in p]
            def line(p,c,w): d.line(pts(p),c,w,joint='curve')
            def disc(a,b,r,c):d.ellipse((x+a-r,y+b-r,x+a+r,y+b+r),c)
            def poly(p,c):d.polygon(pts(p),c)
            d.rectangle((x,y,x+175,y+241),R if i==j else (G if i else U))
            if saxon and i!=j:
                d.rectangle((x,y,x+175,y+219),G)
                for a in range(0,237,40):d.rectangle((x,y+a,x+176,y+a+18),K)
                for k in range(8):
                    a,b=13+17*k,30+22*k
                    poly([(a,b),(a+10,b-26),(a+15,b-11),(a+31,b-15),(a+18,b+6)],'#317b4b')
                line([(0,15),(70,90),(130,168),(166,221)],'#184234',19)
                line([(0,15),(70,90),(130,168),(166,221)],'#509364',9)
            elif (i==j):
                for b in (49,103,155):
                    # passant lions, paws, raised curling tails
                    for col,w in ((B,13),(G,9)):
                        line([(49,b-8),(65,b+1),(106,b-2),(99,b+13),(130,b+13)],col,w)
                        line([(66,b),(62,b+13),(34,b+13)],col,w)
                        line([(106,b-2),(129,b-4),(138,b-16),(130,b-21),(85,b-15),(75,b-22),(87,b-25)],col,w-4)
                        line([(85,b-1),(80,b+14),(90,b+17)],col,w-3)
                        line([(52,b-3),(35,b+1),(25,b-10)],col,w-3)
                    for k in range(8):disc(48+11*cos(k*pi/4),b-8+10*sin(k*pi/4),5,G)
                    disc(48,b-8,9,L);disc(45,b-10,2,B);disc(52,b-10,2,B)
                if saxon:line([(12,25),(165,25)],'#e8dacc',13)
            elif i:
                for delta in (17,26):d.rectangle((x+delta,y+delta,x+176-delta,y+207-delta),outline=R,width=5)
                for p in [[(81,85),(102,122),(80,141),(65,166)],[(92,123),(116,149),(109,170)],[(92,109),(53,96),(48,72)],[(75,85),(53,65),(52,48)]]:line(p,R,13)
                line([(100,117),(122,104),(123,77),(107,55),(117,40),(130,55)],R,8)
                disc(80,73,19,R);disc(72,70,3,G)
            else:
                for k in range(9):line([(63+9*k,52),(73+6*k,108+8*k)],L,3)
                p=[(39,39),(54,108),(81,137),(115,165),(139,45),(85,57),(39,39)]
                line(p,B,19);line(p,G,13);line(p,L,4)
                for a,b in p:disc(a,b,8,G)
    d.line((176,0,176,448),G,6);d.line((0,208,351,208),G,6)
    # A Gothic ogee edge; outline is also the decal silhouette.
    p=[(176,9),(206,23),(246,32),(286,30),(312,21),(342,50),(321,107),(313,155),(313,229),(322,278),(339,313),(314,340),(282,350),(246,391),(205,422),(176,435)]
    p=p+[(352-x,y) for x,y in reversed(p[1:-1])]+[p[0]]
    for w,c in [(24,B),(19,G),(10,L),(5,'#ad762f')]:d.line(p,c,w,joint='curve')
    a=Image.new('L',im.size);dr=ImageDraw.Draw(a);dr.polygon(p,255);dr.line(p,255,18,joint='curve');im.putalpha(a)
    return im

def font(sz,style='Georgia Bold'):
    return ImageFont.truetype('/System/Library/Fonts/Supplemental/'+style+'.ttf',sz)

def plaque(shields):
    im=Image.new('RGB',(1024,448),'#242726');d=ImageDraw.Draw(im)
    for k in range(0,31,6):d.rectangle((k,k,1023-k,447-k),outline=[B,G,K,'#ad884d',K,L][k//6],width=5)
    # Foliage and knotted ribbon. Mirror the carving, not the inscriptions.
    for side in (0,1):
        def pt(a,b):return (1023-a,b) if side else (a,b)
        def path(p,col,w):d.line([pt(*v) for v in p],col,w,joint='curve')
        for j in range(8):
            for i in range(9):
                x=47+i*56;y=49+j*49
                for t in range(5):
                    h=t*2*pi/5+.1*(j+2*i)
                    p=[(x+q*cos(h+r),y+q*sin(h+r)) for q,r in [(0,0),(18,-.55),(26,0),(19,.55),(0,0)]]
                    path(p,'#85603a',7);path(p,'#c7a466' if (i+j)%2 else '#918054',3)
        for y in (184,285):
            p=[(85,y+45),(72,y+18),(104,y-20),(189,y-47),(229,y-88),(212,y-107)]
            for w,c in [(69,K),(60,B),(52,G),(45,'#dfbe80')]:path(p,c,w)
        p=[(151,328),(138,364),(185,382),(245,369),(362,360),(431,388),(512,372)]
        for w,c in [(63,K),(58,B),(52,G),(46,'#dfbe80')]:path(p,c,w)
        for text,pos,angle in [('Albert' if side else 'Victoria',(150,151),-26 if side else 26),('Prince' if side else 'Regina',(148,254),-26 if side else 26),('1862' if side else '24 MAY',(225,378),-5 if side else 5)]:
            word=Image.new('RGBA',(212,64)); dw=ImageDraw.Draw(word);dw.text((106,32),text,K,font(27),anchor='mm',stroke_width=1,stroke_fill='#896635');word=word.rotate(angle,Image.Resampling.BICUBIC)
            a,b=pt(*pos);im.paste(word,(a-106,b-32),word)
    d.text((512,384),'WESTMINSTER',K,font(22),anchor='mm')
    for k,sh in enumerate(shields):
        badge=sh.resize((275,335)).rotate((k*2-1)*10,Image.Resampling.BICUBIC,expand=True)
        pos=(370+k*284-badge.width//2,197-badge.height//2)
        im.paste(K,(pos[0]+5,pos[1]+7,pos[0]+5+badge.width,pos[1]+7+badge.height),badge)
        im.paste(badge,pos,badge)
    return im

def cast():
    atlas=Image.new('RGBA',(2048,1024),'#676c63')
    shields=[shield(),shield(True)]; atlas.paste(plaque(shields),(0,0))
    for k,sh in enumerate(shields):atlas.paste(sh,(1024+352*k,0))
    # Gaslight pane. Deep shadow under the cornice; etched lobed upper edge.
    u,v=grid(320,448);x=abs(u-.5)*2; arch=(v-.045-x**2*.095)
    light=.84+.15*bell((u-.41)/.34)+.035*noise(u)+.023*noise(u,3)+.045*noise(u,7,38)
    light+=.15*bell((x-.84)/.022)-.26*bell((x-1)/.08)-.2*bell((1-v)/.04)
    light-=.39*bell(arch/.22)+.57*(arch<0)
    atlas.paste(img(light[...,None]*[181,215,195]),(1728,0))
    # Split granite, with a weather line, mineral runs and algae at the water.
    u,v=grid(1024,576); row=(v*8)%1; column=(u*5+np.floor(v*8)*.5)%1
    n=noise(u);c=noise(u,12);runs=noise(u,4,48); coarse=noise(u,1.3)
    tide=np.clip((v-.59+.025*c)*12,0,1)
    joint=np.minimum(np.minimum(row,1-row),2*np.minimum(column,1-column))
    light=1+.076*n+.044*coarse+.054*c+.05*runs-.26*bell(joint/.019)-.15*bell(v/.123)
    light-=np.maximum(c+runs+coarse*.43-1,0)*.14*bell((v-.42)/.32)
    light+=.08*bell((joint-.028)/.013)
    stone=mix([178,166,149],[69,66,49],tide)
    stone=mix(stone,[65,74,36],(coarse*.3+runs*.25+c*.68+.42)*bell((v-.6)/.13))
    atlas.paste(img(stone*light[...,None]),(0,448))
    # Fluted staff with raised lozenges.
    u,v=grid(256,576); a=abs(u-.5)*2; b=(v*4)%1
    edge=abs(a-abs(2*b-1));f=1-.31*bell((a-.87)/.043)+.27*bell((a-.94)/.04)+.066*noise(u)+.054*noise(u,2)
    f+=.26*bell((edge-.04)/.036)-.35*bell((edge-.1)/.038)+.18*np.cos(u*8*pi)*np.sin(v*48*pi)
    atlas.paste(img(f[...,None]*[89,126,102]),(1024,448))
    # Ribbed black bollard face and alternate fluted lower panel.
    t=(v*25)%1;f=.94-.44*bell((t-.9)/.18)+.68*bell((t-.16)/.17)+.08*noise(u)+.23*bell((a-.94)/.045)
    f=np.where((v<.78)| (a>.71),f,.8+.16*np.cos(u*52)+.07*noise(u))
    atlas.paste(img(f[...,None]*[48,49,49]),(1280,448))
    # A cast joint plate: three rivets and a raised trefoil.
    tile=Image.new('RGB',(512,576),'#749985');d=ImageDraw.Draw(tile)
    for i in range(3):
        t=2*pi*i/3-pi/2;x=256+105*cos(t);y=280+105*sin(t)
        for r,c,h in [(92,'#486659',14),(88,'#98b6a1',0),(79,'#658674',4),(66,'#86ab95',0),(36,'#33443e',6),(29,'#95aa93',-4),(23,'#597764',1)]:d.ellipse((x-r,y-r+h,x+r,y+r+h),c)
    atlas.paste(tile,(1536,448))
    raw=np.array(atlas).astype('f');u,v=grid(2048,1024);dirt=noise(u)*.051+noise(u,3)*.022+noise(u,13)*.025
    # Simulated shallow relief on the enamel.
    base=gaussian_filter(raw[:448,:1728,:3].mean(axis=2),1.2)
    dirt[:448,:1728]+=np.clip(np.gradient(base,axis=0)*.012,-.52,.44)
    raw[:,:,:3]*=1+dirt[...,None]
    save(img(raw),'Cast',91)

def paint():
    atlas=Image.new('RGBA',(1024,1024),(235,229,206,0))
    # UK cycle stencil, with the handlebar towards the top of the image.
    tile=Image.new('L',(384,768));d=ImageDraw.Draw(tile)
    for y in (141,627):d.ellipse((57,y-128,327,y+128),outline=255,width=27)
    for p in [[(192,627),(92,447),(192,248),(192,627),(292,433),(192,248),(192,141)],[(49,449),(135,449)],[(192,249),(277,207),(315,160),(263,153)]]:d.line(p,255,31,joint='curve')
    d.ellipse((165,410,221,466),255);atlas.paste((242,238,218,255),(0,0,384,768),tile)
    for j,text in enumerate(('LANE','BUS')):
        tile=Image.new('L',(820,235));d=ImageDraw.Draw(tile);d.text((410,120),text,255,font(225,'Arial Bold'),anchor='mm')
        tile=tile.crop(tile.getbbox()).resize((448,332));atlas.paste((238,232,219,255),(408,20+j*378,856,352+j*378),tile)
    d=ImageDraw.Draw(atlas);d.polygon([(938,16),(1016,239),(962,203),(962,724),(912,724),(912,203),(865,239)],fill='#e8e6d9')
    # Abraded paint chips and hairline losses.
    raw=np.array(atlas,dtype='f');u,v=grid(1024,1024)
    n=noise(u);stain=noise(u,16);grit=noise(u,1.1);b=noise(u,2,18)
    raw[:,:,:3]*=(.94+.065*n+.035*stain+.04*grit)[...,None]
    raw[:,:,3]*=np.clip(2.85-.86*n-.52*stain-.72*grit-.44*b,0,1)
    atlas=img(raw)
    # Cast iron drain & chequer plate.
    for checker in (0,1):
        tile=Image.new('RGB',(256,240),'#878683' if checker else '#292a28');d=ImageDraw.Draw(tile)
        if checker:
            for j in range(15):
                for i in range(16):
                    x=i*16+8;y=j*16+8;t=(-1)**(i+j)*5
                    d.line((x-4,y+t+1,x+6,y-t+1),'#434648',6);d.line((x-5,y+t,x+5,y-t),'#d0ccc4',4)
        else:
            for i in range(9):
                x=25+i*26;d.line((x,19,x,221),'#545149',14);d.line((x-3,19,x-3,221),'#85827b',4)
            d.line((15,123,240,123),'#625f59',11)
        for k,col in enumerate(['#3b3b37','#74726d','#97968e','#53534e']):
            x=k*4;d.rectangle((x,x,255-x,239-x),outline=col,width=4)
        atlas.paste(tile,(checker*256,784))
    # Gilt frieze. Alternating portcullis, Tudor rose, cross & acanthus.
    tile=Image.new('RGB',(512,224),'#2d493f');d=ImageDraw.Draw(tile)
    for i in range(4):
        x=64+128*i;y=112
        if i==0:
            for a in range(-36,38,18):
                d.line((x+a,y-40,x+a,y+43),G,8);d.line((x-40,y+a,x+40,y+a),L,6)
        elif i==2:
            d.rectangle((x-39,y-42,x+39,y+43),G,outline=L,width=6)
            d.line((x,y-40,x,y+41),R,19);d.line((x-39,y,x+39,y),R,17)
        else:
            for r,c in ((39,G),(25,B),(20,L),(12,G)):
                for j in range(5):
                    t=2*j*pi/5;cx=x+.6*r*cos(t);cy=y+.6*r*sin(t)
                    d.ellipse((cx-.56*r,cy-.56*r,cx+.56*r,cy+.56*r),c)
    atlas.paste(tile,(512,784));save(atlas,'Paint',90)

if __name__=='__main__':
    ironwork();lane();cast();paint()
