"""Bake the London character kit. Python 3 + NumPy, SciPy, Pillow. See people-credits.md.
Run with --fetch the first time only (sources cached under work/people).
"""
from pathlib import Path
import sys, io, json, zipfile, hashlib, subprocess, os, re, struct, zlib
from functools import lru_cache
import numpy as np
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial.transform import Rotation
from scipy.ndimage import gaussian_filter
from PIL import Image, ImageDraw, ImageFilter

ROOT=Path(__file__).resolve().parents[1]
CACHE=ROOT/'work/people'
OUT=ROOT/'assets'
CACHE.mkdir(parents=True,exist_ok=True)
os.chdir(CACHE)
REV='a8bc2d54ff0ac92e78ff71431b1023eda42bf482'
SYSTEM='https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip'
MH='https://raw.githubusercontent.com/makehumancommunity/makehuman/'+REV+'/makehuman/data/'
targets=[r+'-'+s+'-young' for r in ('caucasian','african','asian') for s in ('male','female')]+['universal-male-young-maxmuscle-averageweight','caucasian-male-old','caucasian-female-old']
if '--fetch' in sys.argv:
    files={'system.zip':SYSTEM,'base.obj':MH+'3dobjs/base.obj','weights.json':MH+'rigs/default_weights.mhw'}
    files.update({t+'.target':MH+'targets/macrodetails/'+t+'.target' for t in targets})
    for dst,src in files.items():
        if not Path(dst).is_file():
            subprocess.run(['curl','-fsSL',src,'-o',dst+'.tmp'],check=True)
            os.replace(dst+'.tmp',dst)
    with open('system.zip','rb') as f: assert hashlib.file_digest(f,'sha256').hexdigest()=='b542127a8e25547c7c29c19f2d1d2adb9a664c80396ecd694095dbc8028a0107'
z=zipfile.ZipFile('system.zip')

def obj(text):
    v=[]; uv=[]; f=[]; groups={}; group=''
    for r in text.splitlines():
        if r.startswith('v '): v.append(r.split()[1:4])
        elif r.startswith('vt '): uv.append(r.split()[1:3])
        elif r.startswith('g '): group=r.split()[1]
        elif r.startswith('f '):
            row=[a.split('/')[:2] for a in r.split()[1:]]
            if group.startswith('joint-'): groups.setdefault(group[6:],[]).extend(int(i[0])-1 for i in row)
            if group in ('','body'):
                for i in range(2,len(row)): f.append((row[0],row[i-1],row[i]))
    return np.array(v,float),np.array(uv,float),np.array(f,int)-1,groups
base,tex,faces,groups=obj(Path('base.obj').read_text())
weights=json.loads(Path('weights.json').read_text())['weights']
# The exported rig has four axial links followed by six per side: thigh, shin,
# shoe, upper sleeve, forearm, hand. +X is anatomical left, forward is +Z.
W=np.zeros((len(base),16))
for k,a in weights.items():
    start=4 if k.endswith('L') else 10
    if k.startswith('upperleg'): b=start
    elif k.startswith('lowerleg'): b=start+1
    elif k.startswith(('foot','toe')): b=start+2
    elif k.startswith('upperarm'): b=start+3
    elif k.startswith('lowerarm'): b=start+4
    elif k.startswith(('finger','wrist','metacarpal')): b=start+5
    elif k.startswith(('pelvis','root','spine05')): b=0
    elif k.startswith(('spine04','spine03')): b=1
    elif k.startswith(('spine','clavicle','shoulder','breast','neck01')): b=2
    else: b=3
    for i,weight in a: W[i,b]+=weight
W[:,0]+=W.sum(1)==0
W/=W.sum(1,keepdims=True)

@lru_cache(None)
def delta(name):
    d=np.zeros_like(base); a=np.loadtxt(name+'.target'); d[a[:,0].astype(int)]=a[:,1:]; return d

def person(sex='male',mix=(.79,.13,.08),age=0,build=0):
    p=base+sum(delta(r+'-'+sex+'-young')*w for w,r in zip(mix,['caucasian','african','asian']))
    if age: p+=age*(delta('caucasian-'+sex+'-old')-delta('caucasian-'+sex+'-young'))
    if build: p+=build*delta('universal-male-young-maxmuscle-averageweight')
    return p

@lru_cache(None)
def proxy(name):
    path=next(p for p in z.namelist() if p.endswith('/'+name+'.mhclo'))
    directory=path.rsplit('/',1)[0]+'/'
    lines=z.read(path).decode().splitlines(); offs=None; scale=[]; data=[]
    for line in lines:
        s=line.split()
        if not s: continue
        if s[0]=='obj_file': source=directory+s[1]
        if s[0].endswith('_scale'): scale.append(('xyz'.index(s[0][0]),int(s[1]),int(s[2]),float(s[3])))
        if s[0]=='verts': offs=True; continue
        if s[0]=='delete_verts': break
        if offs and not s[0].isdigit(): continue
        if offs: data.append(s if len(s)>1 else [s[0],0,0,1,0,0,0,0,0])
    pts,uv,f,_=obj(z.read(source).decode()); d=np.array(data,float)
    assert len(pts)==len(data),(name,len(pts),len(data))
    return d[:,:3].astype(int),d[:,3:6],d[:,6:9],scale,uv,f

def fit(p,name):
    if name=='body': return p.copy(),W.copy(),tex,faces
    idx,coef,offset,scale,uv,f=proxy(name)
    size=np.ones(3)
    for i,a,b,length in scale: size[i]=abs(p[a,i]-p[b,i])/length
    v=(p[idx]*coef[:,:,None]).sum(1)+offset*size
    w=(W[idx]*coef[:,:,None]).sum(1)
    return v,w,uv,f

def parts(v,f):
    a=f[:,:,0]; N=len(v)
    graph=csr_matrix((np.ones(a.size),(a.flatten(),np.roll(a,1,axis=1).flatten())),shape=(N,N))
    count,c=connected_components(graph,directed=False)
    return sorted([np.where(c[a[:,0]]==k)[0] for k in np.unique(c[a[:,0]])],key=len,reverse=True)

if '--inspect' in sys.argv:
    p=person(build=.35)
    for name in sys.argv[sys.argv.index('--inspect')+1:]:
        v,w,uv,f=fit(p,name)
        print(name,len(v),len(f),'uv',uv.min(0),uv.max(0),'unweighted',np.sum(w.sum(1)<.95))
        for c in parts(v,f)[:12]:
            x=v[np.unique(f[c,:,0])]; y=uv[np.unique(f[c,:,1])];print(len(c),x.min(0).round(2),x.max(0).round(2),y.min(0).round(2),y.max(0).round(2))
    sys.exit()
# Texture packing. Two related atlases, both matched to the same UVs. The
# neutral whites are dyed per garment in linear space at character assembly.
from PIL import ImageOps
kit='male_casualsuit01'; coat='male_casualsuit05'; suit='male_elegantsuit01'; shirt='male_casualsuit03'
skins=['young_caucasian_male','young_caucasian_female','young_african_male','young_african_female']
locks=['short02','short01','ponytail01','bob02','afro01','short04','bob01']
rect={kit:(0,0,2048),coat:(2048,0,1024),suit:(3072,0,1024),shirt:(2048,1024,1024),'shoes05':(3072,1024,1024),
      **{k:(i*1024,2048,1024) for i,k in enumerate(skins)},'short02':(0,3072,1024),
      **{k:(1024+i*512,3072,512) for i,k in enumerate(locks[1:])},'shoes04':(1024,3584,512),
      'low-poly':(1536,3584,256),'eyebrow004':(1792,3584,256),'white':(1536,3840,256)}

def source_image(k,suffix='_diffuse.png'):
    if k=='low-poly': path='eyes/materials/brown_eye.png'
    else: path=next(p for p in z.namelist() if '/'+k+'/' in p and p.endswith(suffix if k!='eyebrow004' else '.png'))
    return Image.open(io.BytesIO(z.read(path)))

def make_textures():
    col=Image.new('RGBA',(4096,4096),'white'); normal=Image.new('RGB',(2048,2048),(128,128,255))
    rng=np.random.default_rng(872)
    for k,(x,y,s) in rect.items():
        if k=='white': continue
        img=source_image(k).convert('RGBA').resize((s,s),Image.Resampling.LANCZOS)
        p=np.array(img).astype('f'); a=p[:,:,3]; rgb=p[:,:,:3]; l=rgb@np.array([.28,.60,.12],dtype='f')
        if k in (kit,coat):
            norm=source_image(k,'_normal.png').convert('RGB').resize((s//2,s//2),Image.Resampling.LANCZOS)
            normal.paste(norm,(x//2,y//2))
            ao=np.array(source_image(k,'_ao.png').convert('L').resize((s,s)),dtype='f')/255
            # Weathered midweight drill. Tonal highlights in the weave keep
            # the back yoke, elbow and compression folds visible in shadow.
            yy,xx=np.ogrid[:s,:s]; weave=np.sin((xx+yy*.6)*2.65)*3.2 + rng.normal(0,3,(s,s))
            if k==kit:
                denim=(xx>s*.354)&(xx<s*.715)
                value=np.where(denim,174+(l-77)*1.85,209+(l-66)*3.45)
            else:
                denim=(xx<s*.60)&(yy>s*.56)
                value=np.where(denim,154+(l-95)*1.1,187+(l-63)*2.5)
                value=np.where(rgb[:,:,0]>rgb[:,:,1]*1.3,64+(l-55)*.5,value)
            rgb[:]=((value+weave)*(.42+.58*ao))[:,:,None]; a[:]=255
        elif k==shirt:
            mask=(rgb[:,:,2]>rgb[:,:,0]*1.18)
            gray=np.where(mask,160+(l-90)*1.25,137+np.clip(l-24,-12,72))
            rgb[:]=gray[:,:,None]; a[:]=255
        elif k==suit:
            gray=np.where(l>90,l,np.minimum(194,136+(l-42)*2.75))
            rgb[:]=gray[:,:,None]; a[:]=255
        elif k in locks:
            # Hair cards use coverage cutout, not transparent sorting.
            rgb[:]=np.maximum(l[:,:,None]*(1.06 if k!='bob02' else .67),10)
            a[:]=np.minimum(255,a*1.5)
        elif k=='eyebrow004':
            rgb[:]=np.array([55,34,28]); a[:]=np.minimum(255,a*1.22)
        elif k=='low-poly':
            rgb[:]*=.84; a[:]=255
        elif k.startswith('shoes'):
            rgb[:]*=1.24; a[:]=255
        elif k in skins:
            rgb[:]*=np.array([.99,.96,.94]); a[:]=255
        col.paste(Image.fromarray(np.clip(p,0,255).astype('uint8')),(x,y))
    col.save(OUT/'peopleWardrobe.webp',quality=89,method=5)
    normal.save(OUT/'peopleFolds.webp',quality=92,method=5)

if '--maps' in sys.argv:
    make_textures();sys.exit()

# Remap the source A-pose to a vertical rest pose with common pivot locations.
# This lets the same gait (and ankle targets) work with all outfits and heads.
H=.970; K=.530; A=.090; S=1.445; E=1.161; F=.893

def unit(x): return x/np.maximum(1.e-10,np.linalg.norm(x,axis=-1,keepdims=True))
def joint(p,name): return p[groups[name]].mean(0)
def smooth(a,b,t):
    q=np.clip((t-a)/(b-a),0,1); return q*q*(3-2*q)

def bind(p,v,w,shoe=False):
    hip,knee,ankle,shoulder,elbow,wrist=[joint(p,'l-'+k) for k in ('upper-leg','knee','ankle','shoulder','elbow','hand')]
    root=joint(p,'pelvis'); height=p[:13380,1].max(); scale=(1.795-H)/(height-hip[1])
    sign=np.where(v[:,0]<0,-1,1)
    raw=v.copy(); raw[:,0]*=sign
    def align(a,b,x,y,z,length,arm=False):
        down=unit(b-a)
        outer=unit(np.cross([0,0,1],down)) if not arm else unit(np.array([-down[1],down[0],0]))
        front=unit(np.cross(outer,-down))
        return (raw-a)@np.stack((outer*scale,-down*(length/np.linalg.norm(a-b)),front*scale)).T+[x,y,z]
    thigh=align(hip,knee,.106,H,0,H-K)
    shin=align(knee,ankle,.106,K,0,K-A)
    foot=(raw-ankle)*scale+[.106,A,0]
    if shoe:
        foot[:,1]*=A/max(.04,A-foot[:,1].min()); foot[:,1]-=foot[:,1].min()
        foot[:,2]*=.208/foot[:,2].max()
    arm=align(shoulder,elbow,.198,S,0,S-E,True)
    # Preserve the forearm's plane of flexion; this also keeps thumbs forward.
    outward=unit(np.cross(elbow-shoulder,wrist-elbow))*(-1)
    up=unit(elbow-wrist)
    fore=(raw-elbow)@np.stack((outward*scale,up*((E-F)/np.linalg.norm(elbow-wrist)),np.cross(outward,up)*scale)).T+[.198,E,0]
    hand=fore.copy()
    hand[:,0]=.198+(hand[:,0]-.198)*.9
    # Close and curve distal fingers inwards for a relaxed, non-splayed hand.
    finger=smooth(.062,.176,F-hand[:,1]); hand[:,0]-=.043*finger
    hand[:,1]+=.009*finger
    hand[:,2]*=1-.19*smooth(.02,.15,F-hand[:,1])
    centre=raw*scale; centre[:,1]=H+(raw[:,1]-hip[1])*scale
    centre[:,2]-=(hip[2]+(shoulder[2]-hip[2])*smooth(H,S,centre[:,1]))*scale
    centre[:,0]*=1+(.198/(shoulder[0]*scale)-1)*smooth(H,1.4,centre[:,1])*(1-smooth(1.49,1.6,centre[:,1]))
    centre[:,1]+=(S-H-(shoulder[1]-hip[1])*scale)*smooth(H,1.43,centre[:,1])*(1-smooth(1.46,1.73,centre[:,1]))
    w=np.clip(w,0,1); w=w/w.sum(1,keepdims=True).clip(1e-5)
    q=centre*w[:,:4].sum(1,keepdims=True)
    for i,pos in enumerate((thigh,shin,foot,arm,fore,hand)):
        q+=pos*(w[:,4+i]+w[:,10+i])[:,None]
    q[:,0]*=sign
    return q,w

# Mesh simplification by independent batches of directed quadric collapses.
# Retain the source wedge UVs at every seam, and the source smooth normals.
def reduce_mesh(v,idx,uv,t,goal):
    n=len(v); I=idx.copy(); U=t.copy()
    while len(I)>goal:
        a,b,c=v[I].transpose(1,0,2)
        norm=unit(np.cross(b-a,c-a)); plane=np.column_stack((norm,-(norm*a).sum(1)))
        q=np.zeros((n,16)); pp=(plane[:,:,None]*plane[:,None,:]).reshape(-1,16)
        for j in range(3): np.add.at(q,I[:,j],pp)
        edge=np.column_stack((I.flatten(),np.roll(I,1,axis=1).flatten())); edge.sort(axis=1)
        pair,count=np.unique(edge[:,0]*n+edge[:,1],return_counts=True)
        l,r=pair//n,pair%n
        boundary=np.zeros(n); boundary[l[count==1]]=boundary[r[count==1]]=1
        pair=np.unique(I.flatten()*len(uv)+U.flatten()); wedges=pair//len(uv)
        num=np.bincount(wedges,minlength=n); seam=(num>1)*1.0+boundary
        a=np.r_[l,r]; b=np.r_[r,l]; h=np.column_stack((v[b],np.ones(len(b))))
        cost=np.einsum('ij,ijk,ik->i',h,q[a].reshape(-1,4,4),h)+((v[a]-v[b])**2).sum(1)*.025
        cost*=1+4*seam[a]+40*np.maximum(0,seam[a]-seam[b])
        count=min(max(int((len(I)-goal)/1.85),1),max(2,len(I)//11)); remap=np.arange(n); busy=np.zeros(n,bool)
        for i in np.argsort(cost):
            x,y=a[i],b[i]
            if busy[x] or busy[y]: continue
            busy[x]=busy[y]=True;remap[x]=y;count-=1
            if count<=0: break
        J=remap[I]; valid=(J!=np.roll(J,1,axis=1)).all(1)
        if valid.all(): break
        change=(J!=I)&valid[:,None]; dest=J[change]; src=U[change]
        offs=np.cumsum(num)-num
        best=pair[offs[dest]]%len(uv)
        err=np.square(uv[src]-uv[best]).sum(1)
        for i in range(1,int(num[dest].max(initial=1))):
            row=np.where(num[dest]>i)[0]
            cand=pair[offs[dest[row]]+i]%len(uv); d=np.square(uv[src[row]]-uv[cand]).sum(1)
            take=d<err[row]; best[row[take]]=cand[take];err[row[take]]=d[take]
        U[change]=best; I=J[valid]; U=U[valid]
    return I,U

# Each library part is stored once, regardless of the number of outfits using it.
# Wire format per vertex (22 bytes): 3x i16 xyz, 2x u16 UV, 3x i8 normal,
# u8 dye, u8 light, 4x u8 bones, 3x u8 weights; followed by u16 indices.
store={}
def export(name,q,w,uv,f,key,dye=0,ao=1.,limits=()):
    I,U=f[:,:,0],f[:,:,1]; a,b,c=q[I].transpose(1,0,2)
    normal=np.zeros_like(q); fn=np.cross(b-a,c-a)
    for j in range(3): np.add.at(normal,I[:,j],fn)
    normal=unit(normal)
    x,y,s=rect[key]; st=(np.clip(uv,.002,.998)*s+[x,4096-y-s])/4096
    W=np.clip(w,0,1); order=np.argsort(-W,axis=1)[:,:4]; wt=np.take_along_axis(W,order,axis=1)
    wt/=wt.sum(1,keepdims=True).clip(1e-6); weights=np.diff(np.column_stack((np.zeros(len(q)),np.round(wt.cumsum(1)*255))),axis=1)
    index=np.broadcast_to(dye,len(q)); light=np.broadcast_to(ao,len(q))
    for level,goal in enumerate(limits):
        I,U=reduce_mesh(q,I,uv,U,goal)
        if not len(I): raise ValueError((name,goal))
        pairs,faces=np.unique((I*len(uv)+U).flatten(),return_inverse=True); i=pairs//len(uv); t=pairs%len(uv)
        def bytes_of(a,dtype):return np.ascontiguousarray(np.round(a).astype(dtype)).view('u1').reshape(len(i),-1)
        v=np.hstack([bytes_of(q[i]*16000,'<i2'),bytes_of(st[t]*65535,'<u2'),bytes_of(normal[i]*127,'i1'),bytes_of(index[i],'u1'),bytes_of(np.clip(light[i]*200,0,255),'u1'),bytes_of(order[i],'u1'),bytes_of(weights[i,:3],'u1')])
        assert v.shape==(len(i),22)
        store[name+str(level)]=(len(i),len(I),v.tobytes()+faces.astype('<u2').tobytes())

# Separate garments and skin use the same standard skeleton and contact plane.
def garment(p,name,n,female,hero=False):
    v,w,uv,f=fit(p,n); q,w=bind(p,v,w)
    x,y,z=q.T; r=np.abs(x); arm=w[:,[7,8,9,13,14,15]].sum(1)
    # Select the trousers by their UV chart (the overshirt and jeans have a
    # welded waist); preserve the off-white shirt and tie inside the suit.
    if n==kit:
        u=uv[f[:,:,1],0].mean(1);trousers=(u>.354)&(u<.715)
    else:
        islands=parts(v,f); trousers=np.zeros(len(f),bool);trousers[islands[1]]=True
    dye=np.ones(len(v),int);dye[f[trousers,:,0]]=2
    if n==coat: dye[f[islands[2],:,0]]=5
    if n==suit:
        dye[~np.isin(np.arange(len(q)),f[trousers,:,0])&(r<.05)&(y>1.285)&(z>.075)]=0
    pants=(dye==2); sleeve=arm>.25
    # Relax the elbow, lose some of the wide 2000s bootcut and taper the cuff.
    m=smooth(.87,.28,y)*pants
    q[:,0]-=m*.19*(x-np.sign(x)*.106); q[:,2]-=m*.14*(z+.012)
    # The shell should drape OVER the jeans, rather than cutting into the seat.
    yoke=(dye==1)*(1-arm); q[:,2]+=yoke*(.008*np.sign(z)-.014*smooth(1.21,.93,y))
    q[:,0]+=yoke*.006*np.sign(x)*smooth(.12,.195,r)
    if female:
        q[:,0]*=1-.065*smooth(1.02,1.32,y)*(1-arm)+.042*smooth(.5,.91,y)*(1-smooth(.94,1.19,y))
    # Split the tucked-in seam. Turn the player's garment into a hip-length
    # work jacket with a heavier drop, standing hem and gathered cuffs.
    if hero:
        seam=np.intersect1d(f[trousers,:,0],f[~trousers,:,0]); n0=len(q)
        remap=np.arange(n0);remap[seam]=np.arange(len(seam))+n0
        f=f.copy();f[~trousers,:,0]=remap[f[~trousers,:,0]]
        q=np.vstack((q,q[seam])); w=np.vstack((w,w[seam])); arm=np.r_[arm,arm[seam]]
        dye=np.r_[dye,np.ones(len(seam),int)]
        x,y,z=q.T;r=abs(x);pants=(dye==2)
        hem=smooth(1.28,1.06,y)*(dye==1)*(1-smooth(.06,.48,arm))
        q[:,1]-=.119*hem
        q[n0:,1]=.919+.012*smooth(-.10,.10,z[n0:])+.003*np.cos(17*x[n0:])
        q[:,0]*=1+.106*hem+.018*(dye==1)
        q[:,2]+=hem*(.025*np.tanh((z-.018)*22)-.007)
        q[:,2]-=.013*pants*smooth(.80,1.02,y)*np.sign(z)
        q[:,0]*=1-.04*pants*smooth(.82,.99,y)
        q[:,0]+=(x-np.sign(x)*.198)*arm*.132*smooth(1.52,1.29,y)
        q[:,2]*=1+.112*arm
        # Keep the skirt out of the leg swing while retaining a hint of pull.
        w=w*(1-hem[:,None]);w[:,0]+=hem
        hemfold=(dye==1)*smooth(.6,.1,arm)*smooth(.982,.924,y)
        q[:,2]-=np.sign(z)*.009*hemfold
        q[:,0]*=1-.025*hemfold
        x,y,z=q.T;r=abs(x)
    # Under sleeves, placket, inleg, and the hem touching the shoe.
    yoke=(dye==1)*(1-arm)
    light=1-.21*yoke*smooth(.105,.2,r)-.22*arm*smooth(.21,.13,r)-.2*pants*smooth(.095,.012,r)*smooth(.18,.85,y)-.1*smooth(.22,.08,y)
    if hero: light*=1-.145*hemfold-.072*smooth(.979,1.0,y)*smooth(1.035,.99,y)*(dye==1)
    if n==coat: light[dye==5]*=.78
    export(name,q,w,uv,f,n,dye,light,[20000] if hero else [4350,1640,600])

def face(p,name,skin,hero=False):
    q,w=bind(p,p,W); x,y,z=q.T; r=abs(x)
    keep=((y>1.54)|((y>1.455)&(r<.111))|((y>1.30)&(z>.017)&(r<.081)))
    keep&=r<.158
    # Leave the back of the collar closed, but give the open neck a chest.
    q[:,2]-=smooth(1.55,1.31,y)*.052
    q[:,0]*=1-.17*smooth(1.575,1.48,y)
    # Tuck the hidden shoulder tips below the seam even on the economical LOD.
    back=smooth(1.61,1.532,y)*smooth(.01,-.045,z)
    q[:,2]+=back*.037
    q[:,0]*=1-.23*back
    light=1-.37*smooth(1.628,1.50,y)-.12*smooth(1.703,1.779,y)
    if hero:
        beard=smooth(1.671,1.602,y)*smooth(1.555,1.58,y)*smooth(.046,.105,z)
        beard*=1-.94*smooth(.031,.015,r)*smooth(.016,.005,abs(y-1.614))
        light*=1-.44*beard
        # The dark merino base layer under the open placket.
        light*=1-.94*smooth(1.503,1.487,y)*smooth(.007,.055,z)
    export(name,q,w,tex,faces[keep[faces[:,:,0]].any(1)],skin,3,light,[12000] if hero else [1970,570,162])
    for j,n in enumerate(['low-poly','eyebrow004']):
        v,w,uv,f=fit(p,n); q,w=bind(p,v,w)
        w[:]=0; w[:,3]=1
        if j==1:
            arch=1-smooth(.014,.053,abs(q[:,0]));q[:,1]+=.002+.0045*arch;q[:,2]+=.0012
        export(name+('eye' if j==0 else 'brow'),q,w,uv,f,n,0,1,[190,62])

def hands(p,name,skin,hero=False):
    q,w=bind(p,p,W); x,y,z=q.T
    keep=(w[:,[8,9,14,15]].sum(1)>.7)&(y<.968)
    # Bend from the knuckles; the thumb opposes the fingers and the distal
    # phalanges tuck back towards the palm, instead of a spread bind pose.
    outer=np.sign(x)
    q[:,0]+=outer*.021*smooth(.912,.78,y)
    d=np.maximum(.789-y,0); a=d*20
    q[:,0]-=outer*(.046*(1-np.cos(a))-.63*d)
    q[:,1]+=d-.045*np.sin(a)
    q[:,2]*=1-.28*smooth(.812,.735,y)
    thumb=smooth(.037,.061,z)*smooth(.866,.79,y)
    q[:,2]-=.019*thumb; q[:,0]+=.011*outer*thumb
    light=1-.26*smooth(.83,.93,y)-.12*smooth(.785,.715,y)
    export(name,q,w,tex,faces[keep[faces[:,:,0]].any(1)],skin,3,light,[7500] if hero else [730,230,66])

def hair(p,n,hero=False):
    v,w,uv,f=fit(p,n); w[:]=0;w[:,3]=1;q,w=bind(p,v,w)
    if n=='short02':
        q[:,0]*=1.06; q[:,1]+=.009*smooth(1.67,1.784,q[:,1]);q[:,2]+=(q[:,2]-.05)*.063
    else:
        q[:,0]*=1.05; q[:,1]+=.004; q[:,2]+=(q[:,2]-.05)*.075
    if n=='afro01':
        # Cards are disconnected. Subsample complete locks rather than collapsing
        # individual quads. The short base underneath keeps the crown opaque.
        q[:,0]*=1.13; q[:,1]+=.018*smooth(1.65,1.81,q[:,1]);q[:,2]+=.11*(q[:,2]-.04)
        export(n,q,w,uv,f,n,4,1,[2300]); return
    export(n,q,w,uv,f,n,4,1,[4000 if hero else 1350,480,155])

def shoes(p,n,hero=False):
    v,w,uv,f=fit(p,n); w[:]=0;w[v[:,0]>0,6]=1;w[v[:,0]<0,12]=1
    # The sock follows the shin above the ankle, not the toe rocker.
    mask=smooth(-7.45,-7.05,v[:,1]);w[:,5]=mask*w[:,6];w[:,11]=mask*w[:,12];w[:,[6,12]]*=1-mask[:,None]
    q,w=bind(p,v,w,True); shade=1-.21*smooth(.055,.003,q[:,1])-.35*smooth(.085,.13,q[:,1]);
    # Recess the hidden sock into the boot opening and inside the cuff.
    sock=np.unique(f[np.concatenate(parts(v,f)[2:]),:,0]); k=smooth(.065,.138,q[sock,1]);
    q[sock,0]-=.41*k*(q[sock,0]-.106*np.sign(q[sock,0])); q[sock,2]*=1-.66*k
    q[sock,1]-=.049*k; shade[sock]*=.35
    q[:,1]=np.maximum(0,q[:,1]-.004)
    export(n,q,w,uv,f,n,0,shade,[3300 if hero else 820,370,103])

# Original accessories: loft soft sections with rolled hems and stitch lines.
# Each group is welded into the same skin/draw as the rest of the outfit.
class Tailor:
    def __init__(self):self.q=[];self.a=[];self.faces=[];self.w=[];self.d=[]
    def loft(self,sections,bone,dye=6,steps=16,power=1,axis=1,tilt=0):
        first=len(self.q)
        for i,(height,x,z,rx,rz,tone) in enumerate(sections):
            for k in range(steps):
                ang=2*np.pi*k/steps
                u,v=[np.sign(a)*abs(a)**power for a in [np.cos(ang),np.sin(ang)]]
                pt=[x+rx*u,height+tilt*rx*u,z+rz*v]
                if axis==0:pt=[pt[1],pt[0],pt[2]]
                if axis==2:pt=[pt[0],pt[2],pt[1]]
                self.q.append(pt);self.a.append(tone*(.93+.055*np.cos(3*ang)+.015*np.sin(9*ang)))
                self.d.append(dye);self.w.append(bone)
                if i:
                    lo=first+(i-1)*steps;a=lo+k;b=lo+(k+1)%steps
                    self.faces.extend([[a,a+steps,b],[b,a+steps,b+steps]])
        # Close both ends, also when the item is viewed from beneath.
        last=len(self.q)-steps
        for k in range(1,steps-1):
            self.faces.extend([[first,first+k,first+k+1],[last,last+k+1,last+k]])
    def finish(self,name,limits):
        idx=np.array(self.faces);q=np.array(self.q);w=np.eye(16)[self.w];uv=np.array([[.5,.5]])
        export(name,q,w,uv,np.stack([idx,idx*0],axis=2),'white',np.array(self.d),np.array(self.a),limits)

def accessories():
    a=Tailor()
    # Midnight blue crew-neck worn under the player's jacket.
    a.loft([(1.32,0,.085,.054,.045,.51),(1.404,0,.074,.073,.057,.75),
        (1.475,0,.044,.083,.064,.77),(1.485,0,.043,.082,.062,.47),
        (1.493,0,.042,.082,.062,.93),(1.501,0,.041,.079,.06,.84),
        (1.503,0,.041,.070,.053,.53)],2,6,30)
    a.q=[(x,y+.007,z-.013) for x,y,z in a.q]
    a.finish('knit',[1000])
    a=Tailor()
    a.loft([(1.489,0,.026,.121,.133,.51),(1.502,0,.025,.132,.136,.79),
        (1.514,0,.026,.132,.139,.93),(1.519,0,.026,.121,.137,.72),
        (1.537,0,.020,.121,.125,1.03),(1.55,0,.018,.116,.122,.92),
        (1.552,0,.018,.116,.12,.62),(1.568,0,.022,.113,.106,1),
        (1.577,0,.023,.105,.096,.88),(1.58,0,.024,.085,.085,.57)],2,tilt=.11,steps=24)
    for d in [-1,1]:
        a.loft([(1.21+.05*d,d*.054,.15,.035,.016,.65),(1.228+.05*d,d*.054,.15,.037,.017,.90),
                (1.24+.05*d,d*.054,.15,.038,.017,.69),(1.344,d*.05,.154,.039,.016,.98),
                (1.433,d*.061,.136,.043,.016,.85),(1.528,d*.056,.13,.043,.016,.56)],2,steps=12,power=.62,tilt=.12)
    a.finish('wrap',[850,315,84])
    a=Tailor()
    a.loft([(1.704,0,.036,.094,.12,.63),(1.713,0,.036,.104,.129,1.02),
        (1.752,0,.039,.105,.122,.95),(1.757,0,.04,.102,.12,.64),
        (1.759,0,.04,.093,.115,.69),(1.781,0,.035,.092,.111,.94),
        (1.813,.002,.021,.078,.093,.89),(1.837,.005,0,.059,.062,1.05),
        (1.848,.007,-.009,.031,.031,.85),(1.849,.007,-.012,.008,.008,.69)],3,steps=28,tilt=.026)
    a.loft([(1.715,.02,.161,.012,.002,.75),(1.735,.02,.159,.012,.003,.88)],3,7,8,.28)
    a.q=[(x,y,min(z,z*1.18-.006)) for x,y,z in a.q]
    a.finish('watchcap',[620,194,70])
    a=Tailor()
    a.loft([(1.038,0,-.174,.105,.052,.53),(1.051,0,-.182,.133,.071,.79),
        (1.10,0,-.184,.14,.077,.88),(1.31,0,-.201,.142,.076,.97),
        (1.337,0,-.2,.142,.073,.54),(1.343,0,-.201,.143,.076,.99),
        (1.395,0,-.194,.125,.065,1.05),(1.435,0,-.178,.091,.05,.94),
        (1.44,0,-.174,.064,.042,.81)],2,steps=20,power=.65)
    a.loft([(1.078,0,-.252,.093,.021,.69),(1.104,0,-.265,.112,.03,.82),
        (1.201,0,-.268,.11,.032,.93),(1.207,0,-.27,.11,.032,.53),
        (1.216,0,-.27,.11,.033,1.01),(1.232,0,-.262,.092,.018,.75)],2,steps=12,power=.49)
    a.loft([(1.26,0,-.282,.026,.004,.92),(1.283,0,-.282,.026,.004,1.01)],2,7,8,.45)
    for d in [-1,1]:
        a.loft([(1.103,d*.115,-.155,.022,.013,.68),(1.3,d*.125,-.122,.023,.016,.84),
            (1.486,d*.12,-.091,.025,.019,.97),(1.519,d*.12,-.058,.023,.02,1.01)],2,steps=8,power=.7)
        a.loft([(1.051,d*.117,-.12,.018,.013,.47),(1.10,d*.184,-.025,.016,.032,.61),
            (1.184,d*.172,.061,.019,.022,.72),(1.33,d*.124,.131,.022,.015,.94),
            (1.434,d*.11,.104,.022,.014,.98),(1.492,d*.114,.053,.024,.018,1),
            (1.522,d*.119,-.009,.024,.04,.89),(1.519,d*.119,-.056,.023,.018,.88)],2,steps=8,power=.68)
    a.finish('pack',[1050,364,122])


def save():
    data=bytearray(); index={}
    for key,(n,tri,buf) in store.items(): index[key]=[n,tri,len(data)];data.extend(buf)
    header=json.dumps(index,separators=(',',':')).encode();header+=b' '*(4-len(header)%4)
    output=struct.pack('<I',len(header))+header+data
    print(len(store),'pieces',len(output),'bytes',sum(x[1] for x in index.values()),'tris')
    (OUT/'people-kit.bin').write_bytes(output)

accessories()
main=person(build=.46)
garment(main,'hero',kit,False,True); face(main,'heroFace',skins[0],True);hands(main,'heroHands',skins[0],True);hair(main,'short02',True);shoes(main,'shoes05',True)
if '--hero' not in sys.argv:
    for j,n in enumerate([kit,coat,suit,shirt]):
        for sex in (0,1): garment(person('female' if sex else 'male',build=.16 if not sex else 0),'look'+str(2*j+sex),n,sex)
    for j,(mix,age) in enumerate([((.92,.04,.04),0),((.05,.92,.03),0),((.12,.08,.8),0),((.81,.09,.1),.74)]):
        for sex in (0,1):
            p=person('female' if sex else 'male',mix,age);skin=skins[sex+(2 if j==1 else 0)]
            face(p,'face'+str(2*j+sex),skin)
            if j<2: hands(p,'hands'+str(2*j+sex),skin)
    for j,n in enumerate(locks[1:]):hair(person('female' if n in ['bob01','bob02','ponytail01'] else 'male'),n)
    shoes(main,'shoes04')
save()
