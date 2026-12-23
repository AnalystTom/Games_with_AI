import fs from 'node:fs';import {resolve,basename,extname} from 'node:path';import {build} from 'esbuild';import crypto from 'node:crypto';import {spawnSync} from 'node:child_process';import {deflateSync} from 'node:zlib';
const root=resolve('london'),release=process.argv.includes('--release');
// The game-only edition is built from the same modules, but never reads the
// director's notes, archived films or checkpoint scripts into its source pack.
const gameOnly=process.argv.includes('--game')||!fs.existsSync(root+'/PROMPT.md');
const read=(s,enc='utf8')=>fs.readFileSync(resolve(root,s),enc);
const core=['palace','bridge','southbank','square','traffic','people','trees','boats','lost','furniture','horizon','marketLife','court','cloudburst','ferry','rapids','terraces'];
const stops=['oxford','kings','old','hill'];
const palace=['glasshouse','salons','osler','elms','engines','wonders','visitors'];
const lab=process.env.GLASSLAB;
if(lab&&(![...palace,'director','bossman','acrobat','nightUnit','shilling','clockworks','motor','iconsA','iconsB','chase','blueLights','sharecut'].includes(lab)||release))throw Error('Unknown studio or release override');
const boss=fs.existsSync(`${root}/src/bossman.mjs`)&&/export\s+function\s+buildBossman\b/.test(read('src/bossman.mjs'))&&spawnSync(process.execPath,['--check',`${root}/src/bossman.mjs`]).status===0;
if(release&&!boss)throw Error('Missing corner shop');
const unit=fs.existsSync(`${root}/src/nightUnit.mjs`)&&/export\s+function\s+nightUnit\b/.test(read('src/nightUnit.mjs'))&&spawnSync(process.execPath,['--check',`${root}/src/nightUnit.mjs`]).status===0;
if(release&&!unit)throw Error('Missing Night Run checkout');
const readyPalace=palace.filter(name=>{
 if(process.env.SKIP?.split(',').includes(name)||!fs.existsSync(`${root}/src/${name}.mjs`))return false;
 return read(`src/${name}.mjs`).match(new RegExp(`export\\s+(?:function\\s+|const\\s+)${name}\\b`))&&spawnSync(process.execPath,['--check',`${root}/src/${name}.mjs`]).status===0;
});
if(release&&readyPalace.length!==palace.length)throw Error('Missing palace art: '+palace.filter(a=>!readyPalace.includes(a)));
const agents=[...core,...stops];
const available=agents.filter(name=>{
 if(process.env.SKIP?.split(',').includes(name)||process.env.STOP&&stops.includes(name)&&process.env.STOP!==name)return false;
 if(!fs.existsSync(`${root}/src/${name}.mjs`)||!read(`src/${name}.mjs`).match(/export (async )?function build\w+\(/))return false;
 return spawnSync(process.execPath,['--check',`${root}/src/${name}.mjs`]).status===0;
});
if(release&&agents.some(a=>!available.includes(a)))throw Error('Missing: '+agents.filter(a=>!available.includes(a)));
const blocks=available.filter(k=>!stops.includes(k)).map(k=>`mod_${k}`);
const walks=available.filter(k=>stops.includes(k)).map(k=>`${k}:mod_${k}.buildWalk`);
const input=available.map(name=>`import * as mod_${name} from './${name}.mjs';`).join('\n')+`\nimport {start} from './main.mjs';\nstart(Object.assign({walks:{${walks.join(',')}}},${blocks.join(',')})).catch(e=>window.fail(e));`;
const ensemble=(unit?"import {nightUnit} from './nightUnit.mjs';\n":'')+(boss?"import {buildBossman} from './bossman.mjs';\n":'')+readyPalace.map(name=>`import {${name}} from './${name}.mjs';`).join('\n')+'\n'+input.replace('walks:{',`${unit?'nightUnit,':''}${boss?'buildBossman,':''}exhibitors:{${readyPalace.join(',')}},walks:{`);
const bundle=await build({stdin:{resolveDir:`${root}/src`,contents:ensemble,sourcefile:'ensemble.mjs'},write:false,metafile:true,bundle:true,minify:release||!process.env.DEBUG,target:'es2022',format:'iife',legalComments:'none',sourcemap:false});
const resources={},fonts={},credits={};
for(let name of fs.readdirSync(`${root}/assets`).sort()){
 if(name.startsWith('.')||['court','ferry','terraces','marketLife',...stops].some(agent=>name.startsWith(agent)&&!available.includes(agent)))continue;const type=extname(name);let stem=basename(name,type),buf=read('assets/'+name,null);
 if(type==='.woff2')fonts[stem]=buf.toString('base64');else if(type==='.txt')credits[stem]=buf.toString('utf8');
 else if(stem==='people-kit')resources[stem]=['bin',deflateSync(buf,{level:9}).toString('base64'),'deflate'];
 else if(['.bin','.glb','.webp','.jpg','.png'].includes(type))resources[stem]=[type.slice(1),buf.toString('base64')];
}
const clips={};if(release&&!gameOnly)for(let id of ['10m','1h','6h','24h']){
 if(!fs.existsSync(`${root}/checks/${id}/capture.json`))continue;
 const dir=`checks/${id}/`,meta=JSON.parse(read(dir+'build.json')),info=JSON.parse(read(dir+'capture.json')),film=read(dir+'film.mp4',null);
 const filmSHA256=crypto.createHash('sha256').update(film).digest('hex');
 if(info.n<100||info.sha256!==meta.sha256||info.size!==film.length||Date.parse(info.at)<Date.parse(meta.at)||
   (info.filmSHA256&&info.filmSHA256!==filmSHA256))throw Error('Invalid reel '+id);
 // Don't conflate the instant the build was frozen with the later video export.
 clips[id]={caption:'10 MIN  /  Street massing',...meta,renderedAt:info.at,filmSHA256,fps:info.fps,slates:info.slates,
  sound:!!info.audio,seconds:info.n/info.fps,film:film.toString('base64')};
}
const html=read('src/index.html'),css=(read('src/style.css')+'\n'+read('src/action.css')+'\n'+read('src/cityLife.css')+'\n'+read('src/roam.css')).replace(/__FONT_(\w+)__/g,(_,id)=>fonts[id]);
const meta={when:new Date().toISOString(),available:[...available,...readyPalace,...(boss?['bossman']:[]),...(unit?['nightUnit']:[])]};
credits.three=fs.readFileSync(new URL('../LICENSE',import.meta.resolve('three')),'utf8');credits.people=read('tools/people-credits.md');
const readme=gameOnly?read('README.md').replace(/<!-- diary -->[\s\S]*?<!-- end diary -->\n?/g,''):read('README.md');
const pack={resources,credits,meta,clips,gameOnly,hyde:read('tools/palace-notes.md'),prompt:gameOnly?'':read('PROMPT.md'),review:gameOnly?'':read('REVIEW.md'),readme,lost:fs.existsSync(root+'/tools/lost-notes.md')?read('tools/lost-notes.md'):''};
if(release){
 const project={name:'gts7-london',version:'1.6.0',private:true,engines:{node:'>=22'},scripts:{
  build:'node london/tools/build.mjs --release',preview:'node london/tools/build.mjs',
  'test:chapters':'npm run preview && node london/tools/people-test.mjs && node london/tools/test-river.mjs && node london/tools/test-exhibition.mjs desktop phone small landscape && node london/tools/test-feedback.mjs',
  'test:city':'npm run preview && node london/tools/test-roam.mjs && node london/tools/test-arcade.mjs && node london/tools/test-citylife.mjs desktop phone small landscape sandbox && node london/tools/test-drive.mjs && node london/tools/test-double.mjs desktop phone small landscape',
  ...gameOnly?{}:{'film:gameplay':'npm run preview && node london/tools/social.mjs'},
  test:'npm run preview && node london/tools/test-render.mjs && node london/tools/route.mjs && node london/tools/test-walks.mjs && node london/tools/test-travel.mjs desktop',
  'test:release':'npm run build && FILE=london/build/GTS7.html node london/tools/test-roam.mjs && FILE=london/build/GTS7.html node london/tools/test-arcade.mjs lab desktop phone && node london/tools/test-browser.mjs'+(gameOnly?'':' && node london/tools/test-diary.mjs')+' && node london/tools/test-travel.mjs --release'
 },dependencies:{three:'0.169.0',esbuild:'0.28.2','playwright-core':'1.64.1'}};
 const source={'README.md':readme,'london/README.md':readme,'package.json':JSON.stringify(project,null,2)+'\n','THREE-LICENSE.txt':credits.three};
 const paths=['src/index.html','src/style.css','src/action.css','src/cityLife.css','src/roam.css'];
 if(!gameOnly)paths.push('PROMPT.md','REVIEW.md');
 for(let input of Object.keys(bundle.metafile.inputs))if(input.startsWith('london/src/')&&!input.endsWith('/ensemble.mjs'))paths.push(input.slice(7));
 const ignore=new Set(['surveys.py','blockout.py']);
 if(gameOnly)for(const file of ['freeze.mjs','watch.mjs','film.mjs','social.mjs','test-diary.mjs'])ignore.add(file);
 for(let name of fs.readdirSync(root+'/tools').sort())if(/^[A-Za-z][A-Za-z0-9_-]*\.(py|mjs|md)$/.test(name)&&!ignore.has(name)&&!['court','ferry','terraces','marketLife'].some(agent=>name.startsWith(agent)&&!available.includes(agent)))paths.push('tools/'+name);
 for(let name of fs.readdirSync(root+'/assets').sort())if(name.endsWith('.txt'))paths.push('assets/'+name);
 for(const stage of Object.keys(clips))for(let n of ['build.json','capture.json'])paths.push(`checks/${stage}/${n}`);
 for(const p of paths)source['london/'+p]=read(p);
 pack.sources=deflateSync(Buffer.from(JSON.stringify(source)),{level:9}).toString('base64');pack.fonts=fonts;
}
const str=html.replace('/*CSS*/',()=>css).replace('/*DATA*/',()=>`window.PACK=${JSON.stringify(pack).replaceAll('<','\\u003c')};`).replace('/*APP*/',()=>bundle.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'));
const dest=release?`${root}/build/${process.argv.includes('--game')?'game/':''}GTS7.html`:lab?`${root}/work/${lab}/out.html`:stops.includes(process.env.STOP)?`${root}/work/${process.env.STOP}/preview.html`:`${root}/work/live.html`;
fs.mkdirSync(resolve(dest,'..'),{recursive:true});fs.writeFileSync(dest+'.tmp',str);fs.renameSync(dest+'.tmp',dest);
console.log(dest,JSON.stringify(meta), (Buffer.byteLength(str)/1048576).toFixed(2),'MiB',crypto.createHash('sha256').update(str).digest('hex'));
if(release&&Buffer.byteLength(str)>50*1024*1024)throw Error('Artifact above 50 MiB cap');
