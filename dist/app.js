'use strict';
const $=id=>document.getElementById(id),between=(n,m)=>((n%m)+m)%m, DAY=86400000;
if (performance.getEntriesByType('navigation')[0]?.type === 'reload') $('howToPlay').open = true;
const TZ='America/Los_Angeles', epoch=Date.UTC(2026,10,25);
const pf=new Intl.DateTimeFormat('en-US',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit'});
const display=new Intl.DateTimeFormat('en-US',{timeZone:TZ,weekday:'long',month:'long',day:'numeric',year:'numeric'});
const pieces=new Intl.Segmenter('ta',{granularity:'grapheme'});
const split=t=>[...pieces.segment(t.normalize('NFC').trim())].map(x=>x.segment);
const vowels=['அ','ஆ','இ','ஈ','உ','ஊ','எ','ஏ','ஐ','ஒ','ஓ','ஔ'];
const bases=['க','ங','ச','ஞ','ட','ண','த','ந','ப','ம','ய','ர','ல','வ','ழ','ள','ற','ன'];
const grantha=['ஸ','ஜ','ஷ','ஹ','க்ஷ','ஸ்ரீ'];
const marks=['','ா','ி','ீ','ு','ூ','ெ','ே','ை','ொ','ோ','ௌ','்'];
let pictureOpen=false;
let bank, day='', H,W,E,G,C, blank=true, current=0, pos='', data={}, wrong=new Set(), hinted=new Set(), submitted=new Set(), locked=new Set(), series='', solved=false, confettiTimer;
function pacific(now=new Date()){
 const p=Object.fromEntries(pf.formatToParts(now).map(x=>[x.type,x.value]));
 return [p.year+'-'+p.month+'-'+p.day,Math.floor((Date.UTC(+p.year,+p.month-1,+p.day)-epoch)/DAY),display.format(now)];
}
function say(s){$('status').textContent=s;}
function button(label,fn,c){const x=document.createElement('button');x.type='button';if(c)x.className=c;x.textContent=label;x.addEventListener('click',fn);return x;}
function build(now=new Date()){
 const [d,i,label]=pacific(now);if(d===day)return;
 day=d;$('game').inert=true;$('reset').disabled=true;$('date').textContent=label;
 const raw=bank[between(i,bank.length)];[H,W]=raw;E=[];G=new Map();C=[];
 let n=0,prev='';
 raw[2].forEach(([r,c,o,a,clue],ix)=>{
  const first=r+','+c;if(first!==prev){n++;prev=first;}
  const cells=a.map((t,j)=>{
   const point=(r+(o?j:0))+','+(c+(o?0:j));if(!G.has(point))G.set(point,{t,es:[],number:null});G.get(point).es.push(ix);return point;
  });
  G.get(first).number=n;E.push({o,n,cells,clue,picture:pictureHints[a.join('')]});
 });
 data={};wrong.clear();hinted.clear();submitted.clear();locked.clear();solved=false;series='';blank=false;clearConfetti();closePicture();
 syncSolved();
 $('board').style.setProperty('--cols',W);$('board').replaceChildren();
 for(let r=0;r<H;r++)for(let c=0;c<W;c++){
  const p=r+','+c,g=G.get(p);
  if(!g){const el=document.createElement('span');el.className='block';el.setAttribute('aria-hidden','true');$('board').append(el);continue;}
  const e=button('',()=>{const prev=pos;const selected=g.es.includes(current)?current:g.es[0];const next=prev===p&&g.es.length===2?g.es.find(i=>i!==current):selected;choose(next,p);},'cell');
  e.dataset.pos=p;
  if(g.number){const label=document.createElement('small');label.textContent=g.number;label.setAttribute('aria-hidden','true');e.append(label);}
  const t=document.createElement('span');t.className='letter';t.lang='ta';e.append(t);g.el=e;g.span=t;$('board').append(e);
 }
 $('lists').replaceChildren();
 for(const [o,title] of [[0,'Across'],[1,'Down']]){
  const group=document.createElement('section'),hd=document.createElement('h3');hd.textContent=title;group.append(hd);
  E.forEach((e,idx)=>{if(e.o!==o)return;const b=button('',()=>{choose(idx,e.cells.find(p=>!data[p])||e.cells[0]);if(matchMedia('(max-width: 650px)').matches)$('active').scrollIntoView({block:'nearest',behavior:'smooth'});},'clue');const a=document.createElement('b');a.textContent=e.n+'.';const text=document.createElement('span');text.textContent=e.clue+' ';const l=document.createElement('span');l.className='len';l.textContent='('+e.cells.length+')';text.append(l);b.append(a,text);C[idx]=b;group.append(b);});
  $('lists').append(group);
 }
 const restore=E.findIndex((_,i)=>!submitted.has(i));choose(restore<0?0:restore);
 drawKeys();say('One Tamil letter per square, including its vowel sign.');
 $('game').inert=false;
 $('syncStatus').textContent='Progress resets if you refresh or close the page.';
 draw();
}
function syncSolved(){
 locked=new Set([...submitted].flatMap(i=>E[i].cells));
 solved=submitted.size===E.length;
}
function choose(i,p){
 if(i!==current)closePicture();
 current=i;pos=p||E[i].cells.find(q=>!locked.has(q)&&!data[q])||E[i].cells.find(q=>!locked.has(q))||E[i].cells[0];
 if(series){series='';drawKeys();}
 draw();
}
function draw(){
 if(blank)return;
 const e=E[current],done=submitted.has(current),filled=e.cells.every(p=>!!data[p]);
 $('activeTitle').textContent=e.n+' '+(e.o?'Down':'Across')+' · '+e.cells.length+' letters'+(done?' · ✓ Correct':'');
 $('activeText').textContent=e.clue;
 C.forEach((b,i)=>{
  const correct=submitted.has(i);
  b.setAttribute('aria-pressed',String(i===current));
  b.classList.toggle('correct',correct);
  b.setAttribute('aria-label',E[i].n+' '+(E[i].o?'Down':'Across')+'. '+E[i].clue+' '+E[i].cells.length+' letters'+(correct?', solved':''));
 });
 for(const [p,g] of G){
  g.el.classList.toggle('selected',p===pos);g.el.classList.toggle('path',e.cells.includes(p));
  g.el.classList.toggle('wrong',wrong.has(p));g.el.classList.toggle('hinted',hinted.has(p));g.el.classList.toggle('correct',locked.has(p));
  g.span.textContent=data[p]||'';
  const [r,c]=p.split(',').map(Number);
  g.el.setAttribute('aria-label','Row '+(r+1)+', column '+(c+1)+(g.number?', clue '+g.number:'')+', '+(data[p]||'empty')+(locked.has(p)?', confirmed':wrong.has(p)?', incorrect':'')+(p===pos?', selected':''));
 }
 $('submit').textContent=solved?'Solved!':done?'Next clue':'Submit';
 $('submit').disabled=solved||(!done&&!filled);
 $('hint').disabled=done;
 $('picture').disabled=done||!e.picture;
 $('erase').disabled=done;
 $('reset').disabled=!Object.keys(data).length;
 $('count').textContent=submitted.size+' / '+E.length+' solved';
 const exact=submitted.size*100/E.length,percent=Number.isInteger(exact)?exact:Number(exact.toFixed(1));
 $('percent').textContent=percent+'% complete';
 const meter=document.querySelector('.meter');meter.setAttribute('aria-valuenow',percent);meter.firstElementChild.style.width=exact+'%';
}
function put(t){
 if(blank||submitted.has(current))return;
 const e=E[current],i=e.cells.indexOf(pos);
 if(locked.has(pos)){say('That letter is already correct. Choose an unconfirmed square.');return;}
 data[pos]=t;wrong.delete(pos);hinted.delete(pos);
 pos=e.cells.slice(i+1).find(p=>!locked.has(p))||pos;
 draw();say(e.cells.every(p=>data[p])?'Ready to submit!':'');
}
function erase(){
 if(blank||submitted.has(current))return;
 const e=E[current],i=e.cells.indexOf(pos);
 const target=data[pos]&&!locked.has(pos)?pos:e.cells.slice(0,i).reverse().find(p=>!locked.has(p)&&data[p]);
 if(!target)return;
 pos=target;delete data[pos];wrong.delete(pos);hinted.delete(pos);draw();say('');
}
function drawKeys(focus=false){
 const root=$('keys');
 root.replaceChildren();
 $('keyboardBack').hidden=!series;
 $('keyHelp').textContent=series?'Choose a form to fill the square.':'Tap a consonant or Grantha letter to see its vowel and pulli forms.';
 const section=(label,chars,action)=>{
  const title=document.createElement('h3');title.className='key-title';title.textContent=label;root.append(title);
  const keys=document.createElement('div');keys.className='keys';
  chars.forEach(t=>{const b=button(t,()=>action(t),'key ta');b.lang='ta';keys.append(b);});
  root.append(keys);return keys;
 };
 const chooseBase=b=>{series=b;drawKeys(true);};
 if(series){
  const base=series;
  const keys=section('Forms of '+base,marks.map(m=>(base+m).normalize('NFC')),t=>{
   put(t);series='';drawKeys(true);[...root.querySelectorAll('.key')].find(x=>x.textContent===base)?.focus({preventScroll:true});
  });
  if(focus)keys.firstElementChild?.focus({preventScroll:true});
 }else{
  const vowelKeys=section('Vowels · ஃ is ஆய்த எழுத்து (Aytham)',[...vowels,'ஃ'],put);
  vowelKeys.lastElementChild.setAttribute('aria-label','ஃ, ஆய்த எழுத்து (Aytham)');
  vowelKeys.lastElementChild.classList.add('aytham-key');
  section('Consonants',bases,chooseBase);
  const plain=section('Grantha letters · கிரந்த எழுத்துகள்',grantha,t=>t==='ஸ்ரீ'?put(t):chooseBase(t));
  plain.classList.add('grantha-keys');
  if(focus)root.querySelector('.key')?.focus({preventScroll:true});
 }
}
function clearConfetti(){clearTimeout(confettiTimer);$('confetti').replaceChildren();}
function celebrate(cells){
 clearConfetti();
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const root=$('confetti'),r=root.getBoundingClientRect(),angles=cells.map(p=>G.get(p).el.getBoundingClientRect());
 const x=angles.reduce((s,a)=>s+a.left+a.width/2,0)/angles.length-r.left;
 const y=angles.reduce((s,a)=>s+a.top+a.height/2,0)/angles.length-r.top;
 const colors=['#007e56','#f19b22','#e64a74','#4c82d6','#784ab7'];
 for(let i=0;i<(solved?35:22);i++){
  const spark=document.createElement('i'),angle=i*2.4,dist=32+Math.random()*120;
  for(const [name,value] of Object.entries({left:x+'px',top:y+'px',background:colors[i%colors.length],'--dx':Math.cos(angle)*dist+'px','--dy':(Math.sin(angle)*dist-24)+'px','--spin':(160+i*47)+'deg','--delay':(i%5)*20+'ms'}))spark.style.setProperty(name,value);
  root.append(spark);
 }
 confettiTimer=setTimeout(clearConfetti,1000);
}
$('keyboardBack').onclick=()=>{series='';drawKeys(true);};
$('erase').onclick=erase;
$('submit').onclick=()=>{
 if(blank||solved)return;
 if(submitted.has(current)){
  for(let k=1;k<E.length;k++){const i=between(current+k,E.length);if(!submitted.has(i)){choose(i);say('');return;}}
 }
 const e=E[current];
 if(!e.cells.every(p=>data[p]))return;
 const errors=e.cells.filter(p=>data[p]!==G.get(p).t);
 if(errors.length){
  e.cells.forEach(p=>wrong.delete(p));errors.forEach(p=>wrong.add(p));
  pos=errors[0];draw();say('Not quite. Take another look at the marked '+(errors.length===1?'square.':'squares.'));return;
 }
 submitted.add(current);e.cells.forEach(p=>wrong.delete(p));
 syncSolved();closePicture();draw();celebrate(e.cells);
 say(solved?'Puzzle solved! Come back tomorrow for a new one.':'Correct! Pick another clue or tap Next clue.');
};
function closePicture(){
 pictureOpen=false;
 $('picturePanel').hidden=true;
 $('picture').setAttribute('aria-expanded','false');
 $('picture').textContent='Picture hint';
 $('hintImage').removeAttribute('src');
 $('hintImage').alt='';
}
$('picture').onclick=()=>{
 if(blank||submitted.has(current)||!E[current].picture)return;
 if(pictureOpen){closePicture();return;}
 const [id,description]=E[current].picture;
 const img=$('hintImage');
 img.alt=description;
 img.src='pictures/'+id+'.svg';
 pictureOpen=true;
 $('picturePanel').hidden=false;
 $('picture').setAttribute('aria-expanded','true');
 $('picture').textContent='Hide picture';
 $('picturePanel').scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
};
$('hint').onclick=()=>{
 if(blank||submitted.has(current))return;
 const e=E[current],target=!locked.has(pos)&&data[pos]!==G.get(pos).t?pos:e.cells.find(p=>!locked.has(p)&&data[p]!==G.get(p).t);
 if(!target){say('This word is ready. Tap Submit.');return;}
 pos=target;data[pos]=G.get(pos).t;hinted.add(pos);wrong.delete(pos);draw();
 say(e.cells.every(p=>data[p])?'One letter revealed. Tap Submit when ready.':'One letter revealed in green.');
};
$('reset').onclick=()=>{
 if(blank||!Object.keys(data).length||!confirm('Clear your progress on today’s puzzle?'))return;
 data={};wrong.clear();hinted.clear();submitted.clear();syncSolved();clearConfetti();closePicture();choose(0);say('Ready for a fresh start.');
};
$('board').addEventListener('keydown',e=>{if(blank)return;const p=e.target.dataset?.pos;if(!p)return;if(e.key==='Enter'&&p===pos&&!$('submit').disabled){e.preventDefault();$('submit').click();return;}if(e.key==='Backspace'){e.preventDefault();erase();return;}const dir={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[-1,0],ArrowDown:[1,0]}[e.key];if(!dir)return;e.preventDefault();const [r,c]=p.split(',').map(Number);const q=(r+dir[0])+','+(c+dir[1]);if(G.has(q)){const i=G.get(q).es.find(i=>E[i].o===(dir[0]?1:0))??G.get(q).es[0];choose(i,q);G.get(q).el.focus();}});
fetch('/puzzles.json',{credentials:'omit'}).then(r=>{
 if(!r.ok)throw Error('Puzzle unavailable');
 return r.json();
}).then(puzzles=>{
 if(!Array.isArray(puzzles)||!puzzles.length)throw Error('Puzzle unavailable');
 bank=puzzles;build();
 setInterval(build,15000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)build();});
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
}).catch(()=>{
 $('activeText').textContent='Puzzle couldn’t load. Please refresh to try again.';
 $('syncStatus').textContent='Couldn’t load today’s puzzle.';
});
