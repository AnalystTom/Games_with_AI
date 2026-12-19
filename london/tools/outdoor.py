"""Outdoor CC0 inputs © Poly Haven contributors. Pack wet micro normals into two channels and a fractal.
Default assets are shipped, so rebuilding the streets doesn't require downloading these.
"""
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
import requests,numpy as np
from pathlib import Path
from scipy.ndimage import gaussian_filter, map_coordinates
root=Path('london/work/surveys');out=Path('london/assets'); root.mkdir(parents=True,exist_ok=True)
def get(name,channel='diff'):
 p=root/(name+('' if channel=='diff' else '_'+channel)+'.jpg');url='HDRIs/extra/Tonemapped%20JPG/'+name+'.jpg' if name.endswith('puresky') else 'Textures/jpg/1k/'+name+'/'+name+'_'+channel+'_1k.jpg'
 if not p.exists():
  r=requests.get('https://dl.polyhaven.org/file/ph-assets/'+url,timeout=30);r.raise_for_status();p.write_bytes(r.content)
 return Image.open(p).convert('RGB')
def pack(arg):
 key,name,sz=arg
 if name.endswith('puresky'):
  im=get(name); im.resize((sz,sz//2),Image.Resampling.LANCZOS).save(out/(key+'.webp'),quality=90,method=5);return
 col=np.array(get(name).resize((sz,sz),Image.Resampling.LANCZOS),np.float32)/255
 normal=np.array(get(name,'nor_gl').resize((sz,sz),Image.Resampling.LANCZOS),np.float32)/255
 r=np.random.default_rng(74020+sz);y,x=np.indices((sz,sz),np.float32)
 def field(nx):
  v=0;k=1
  while nx<sz:
   n=r.standard_normal((nx,nx),dtype=np.float32);v+=map_coordinates(n,[y*nx/sz,x*nx/sz],order=1,mode='grid-wrap')*k
   nx*=2;k*=.68
  return (v-v.mean())/v.std()
 normal[:,:,2]=.5+.183*field(6)
 if key=='tarmac':col=col.mean(2,keepdims=True)*[.838,.857,.915]*(.918+.069*field(6)[:,:,None]);normal[:,:,:2]=(normal[:,:,:2]-.5)*1.35+.5
 if key=='paving':col=col*[1.014,1.025,1.089];normal[:,:,:2]=(normal[:,:,:2]-.5)*1.12+.5
 if key=='grass':col=col.mean(2,keepdims=True)*[.765,1.026,.461]*(.873+.136*field(7)[:,:,None])
 for i,suffix in [(col,''),(normal,'N')]:Image.fromarray(np.uint8(np.clip(i*255,0,255))).save(out/(key+suffix+'.webp'),quality=82 if suffix else 87,method=5)
with ThreadPoolExecutor(5) as ex:list(ex.map(pack,[('dawn','industrial_sunset_puresky',4096),('sky','kloofendal_38d_partly_cloudy_puresky',3072),('grass','grass_ground',768),('paving','concrete_pavement_02',1024),('tarmac','asphalt_01',1024)]))
