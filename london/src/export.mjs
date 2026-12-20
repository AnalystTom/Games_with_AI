// Build an offline project from the very same media bytes the game rendered.
// There is no second media pack, remote repository, or credentials file in the HTML.
const crcTable=Uint32Array.from({length:256},(_,i)=>{for(let j=0;j<8;j++)i=(i&1)?0xedb88320^(i>>>1):i>>>1;return i});
function crc(buf){let n=-1;for(const i of buf)n=crcTable[(n^i)&255]^(n>>>8);return (~n)>>>0}
function block(len,keys){const b=new Uint8Array(len),v=new DataView(b.buffer);for(let [offset,n,size] of keys)size===4?v.setUint32(offset,n,true):v.setUint16(offset,n,true);return b}
export function archive(entries){
 const writer=new TextEncoder(),contents=[],central=[];let head=0,tail=0;
 for(let [path,data] of entries){
   const name=writer.encode('GTS7-London/'+path),bytes=typeof data==='string'?writer.encode(data):data;
   const fields=[[4,20],[6,0x800],[12,33],[14,crc(bytes),4],[18,bytes.length,4],[22,bytes.length,4],[26,name.length]];
   contents.push(block(30,[[0,0x04034b50,4],...fields]),name,bytes);
   central.push(block(46,[[0,0x02014b50,4],[4,20],...fields.map(([k,...v])=>[k+2,...v]),[42,head,4]]),name);
   head+=30+name.length+bytes.length;tail+=46+name.length;
 }
 return new Blob([...contents,...central,block(22,[[0,0x06054b50,4],[8,entries.length],[10,entries.length],[12,tail,4],[16,head,4]])],{type:'application/zip'});
}
export async function sources(pack,raw){
 if(!pack.sources)return;
 const files=await new Response(new Blob([raw(pack.sources)]).stream().pipeThrough(new DecompressionStream('deflate'))).json();
 const entries=Object.entries(files);
 for(const [name,[ext,media,codec]] of Object.entries(pack.resources)){
  const bytes=raw(media);
  const data=codec==='deflate'?new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream(codec))).arrayBuffer()):bytes;
  entries.push(['london/assets/'+name+'.'+ext,data]);
 }
 for(let [k,font] of Object.entries(pack.fonts))entries.push(['london/assets/'+k+'.woff2',raw(font)]);
 for(let [id,clip] of Object.entries(pack.clips))entries.push([`london/checks/${id}/film.mp4`,raw(clip.film)]);
 return archive(entries);
}
