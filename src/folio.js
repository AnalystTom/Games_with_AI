// A line drawing of each silhouette doubles as the page selector.
const shorelineDrawings=[
 '<path d="M2 26 24 7l22 19M5 28 24 11l19 17M19 3l5 4 5-4M8 26v15h32V26m-34 0h36M4 41h40M20 41V30h8v11m-18-11h6v6h-6zm22 0h6v6h-6zM12 23l2-2 2 2m16 0 2-2 2 2"/><circle cx="24" cy="20" r="3.2"/><path d="M24 17v6m-3-3h6"/>',
 '<path d="M24 2v4m-2 0h4m-10 9c-1-5 6-5 8-9 2 4 9 4 8 9m-19 1h22l-2 3H15zm3 3v11m16-11v11m-13 0v-5q0-3 5-5 5 2 5 5v5M7 16v3c-3 2-4 3-3 5h8c1-2 0-3-5-5m-4 6h10M5 25v6m6-6v6m29-15v3c-4 2-5 3-4 5h8c1-2 0-3-4-5m-5 6h10m-8 0v6m6-6v6M3 31h42M4 34h7v3h5v4h16v-4h5v-3h7M19 34h10m-9 3h8M3 41h9m24 0h9M6 44h36"/>',
 '<path d="m3 17 21-12 21 12Zm6-3h30M5 20h38M5 39h38M3 42h42M7 23h34M9 23v13m4 0V23m5 0v13m4 0V23m5 0v13m4 0V23m5 0v13m4 0V23M7 36h8m1 0h7m2 0h8m1 0h8M24 2v3M6 16v-3m36 3v-3"/><circle cx="24" cy="11" r="1.6"/>',
 '<path d="M24 2v5m-1-3h2M13 18c0-6 5-7 11-12 6 5 11 6 11 12M10 18h28v22H10zM14 40v-9c0-4 4-7 10-10 6 3 10 6 10 10v9m-16 0v-8q0-4 6-7 6 3 6 7v8M3 40h42M10 25H3v15m35-15h7v15M18 43h12M24 29v4m-1 0h2v2h-2zM18 18c0-5 4-8 6-12 2 4 6 7 6 12"/>',
 '<path d="M3 7 6 2l3 5 1 27H2zm0 0h6M6 11v16M26 5v29M15 10h23M16 10c4 6 4 12 1 17 7 2 16 2 22-1-3-6-3-11-1-16M8 31q1 9 8 9h20q7 0 9-10M9 33q16 6 35-1M4 44q5-2 10-1t10 0 10 0 10 0"/><circle cx="27" cy="19" r="3.2"/>'
];
const featureLabels=['Launch the wreaths','Light the lamps','Release the doves','Raise the fountains','Sail the barque'];
const romanNumerals=['I','II','III','IV','V'];
const bookIndex=(book,i)=>i+(book===SHORES?0:5);
const bookItems=[];
function findGarden(){
 for(let book of [SHORES,ORIGINAL]){
  const id=book.findIndex(p=>p.name===location.hash.slice(1));
  if(id!==-1)return {id,book};
 }
 return null;
}
function paintTabs(){
 const current=PLANS===SHORES,icons=current?shorelineDrawings:drawings;
 tabButtons.forEach((b,i)=>{
   let title=PLANS[i].title;b.setAttribute('aria-label',`${i+1} · ${title}`);
   b.innerHTML=`<span class="ink"><svg class="scene-icon" viewBox="0 0 48 48" aria-hidden="true">${icons[i]}</svg></span><span class="tip">${title}</span>`;
   b.setAttribute('aria-current',String(i===mode));
 });
 bookItems.forEach((b,i)=>b.setAttribute('aria-current',String(i===bookIndex(PLANS,mode))));
}
function openBook(){dismissHint();$('library').showModal()}
function setupBook(){
 const dialog=$('library');
 for(let [book,place] of [[SHORES,'shores'],[ORIGINAL,'classic']]){
   for(let [i,plan] of book.entries()){
     const b=document.createElement('button'),image=covers[bookIndex(book,i)],cover=document.createElement('span');
     cover.className='mini';if(image)cover.style.backgroundImage=`url(${image})`;
     const label=document.createElement('span');label.className='entry-title';label.textContent=plan.title;
     const small=document.createElement('small');small.textContent=plan.shore||seasons[plan.season];label.appendChild(small);
     b.append(cover,label);b.setAttribute('aria-label',plan.title+' · '+(plan.shore||'Original gardens'));b.id='entry-'+plan.name;
     b.onclick=()=>{dialog.close();chapter(i,book)};bookItems.push(b);$(place).appendChild(b);
   }
 }
 $('book').onclick=openBook;
 $('all-gardens').onclick=()=>{help.close();openBook()};
 $('perform').onclick=()=>{help.close();if(!activeChange&&hasGL)runFeature()};
}
