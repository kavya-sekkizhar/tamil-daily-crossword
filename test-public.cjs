const fs=require('node:fs');
const assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const read=name=>fs.readFileSync('dist/'+name,'utf8');
const puzzles=JSON.parse(read('puzzles.json'));
const dayMs=86400000;
const byDate=(iso)=>puzzles[((Math.floor((Date.parse(iso+'T00:00:00Z')-Date.UTC(2026,10,25))/dayMs)%365)+365)%365];
async function launch(instant){
 const dom=new JSDOM(read('index.html'),{url:'https://tamil-daily-crossword.pages.dev/',runScripts:'outside-only'});
 const w=dom.window,d=w.document;let now=Date.parse(instant);
 let timer;
 w.Date=class extends Date {constructor(...a){super(...(a.length?a:[now]));}static now(){return now;}};
 w.matchMedia=()=>({matches:false});w.HTMLElement.prototype.scrollIntoView=()=>{};
 w.fetch=async (path,opts)=>{assert.equal(path,'/puzzles.json');assert.equal(opts.credentials,'omit');return {ok:true,json:async()=>puzzles};};
 w.performance.getEntriesByType=()=>[];
 w.confirm=()=>true;
 w.setInterval=f=>{timer=f;return 1;};
 w.eval(read('pictures.js')+'\n'+read('app.js'));
 await new Promise(resolve=>setImmediate(resolve));
 return {w,d,move(t){now=Date.parse(t);timer();}};
}
async function main(){
 assert.equal(puzzles.length,365);
 const x=await launch('2026-11-28T07:59:59Z');
 const d=x.d, get=id=>d.getElementById(id);
 assert.match(get('date').textContent,/November 27, 2026/);
 assert.equal(d.querySelectorAll('.clue').length,8);
 assert.equal(get('activeText').textContent,byDate('2026-11-27')[2][0][4]);
 assert.equal(get('howToPlay').open,true);get('howToPlay').querySelector('summary').click();assert.equal(get('howToPlay').open,false);
 const key=[...d.querySelectorAll('#keys button')].find(b=>b.textContent==='அ');
 assert.ok(key); key.click();
 assert.equal(d.querySelector('.cell .letter:not(:empty)').textContent,'அ');
 get('erase').click();assert.equal(d.querySelectorAll('.cell .letter:not(:empty)').length,0);
 const heads=[...d.querySelectorAll('#keys .key-title')].map(e=>e.textContent);
 assert.deepEqual(heads,['Vowels · ஃ is ஆய்த எழுத்து (Aytham)','Consonants','Grantha letters · கிரந்த எழுத்துகள்']);
 const aytham=d.querySelector('.aytham-key');assert.equal(aytham.textContent,'ஃ');assert.equal(aytham.parentElement.lastElementChild,aytham);
 const keyNamed=t=>[...d.querySelectorAll('#keys button')].find(b=>b.textContent===t);
 const bases=['ஸ','ஜ','ஷ','ஹ','க்ஷ'];
 assert.deepEqual([...d.querySelectorAll('#keys .grantha-keys button')].map(b=>b.textContent),[...bases,'ஸ்ரீ']);
 for(const base of bases){
  keyNamed(base).click();
  assert.equal(d.querySelector('.cell .letter:not(:empty)'),null);
  assert.deepEqual([...d.querySelectorAll('#keys button')].map(b=>b.textContent),['','ா','ி','ீ','ு','ூ','ெ','ே','ை','ொ','ோ','ௌ','்'].map(m=>(base+m).normalize('NFC')));
  assert.equal(get('keyboardBack').hidden,false);
  keyNamed(base+'்').click();
  assert.equal(d.querySelector('.cell .letter:not(:empty)').textContent,base+'்');
  assert.equal(get('keyboardBack').hidden,true);get('erase').click();
 }
 keyNamed('ஜ').click();keyNamed('ஜீ').click();assert.equal(d.querySelector('.cell .letter:not(:empty)').textContent,'ஜீ');get('erase').click();
 for(const keyText of ['ஃ','ஸ்ரீ']){
  keyNamed(keyText).click();assert.equal(d.querySelector('.cell .letter:not(:empty)').textContent,keyText);get('erase').click();
 }
 const picture=get('picture');
 if(!picture.disabled){picture.click();assert.equal(get('picturePanel').hidden,false);assert.ok(fs.existsSync('dist/'+get('hintImage').getAttribute('src')));picture.click();assert.equal(get('picturePanel').hidden,true);}
 for(let clue=0;clue<8;clue++){
  const length=Number(get('activeTitle').textContent.match(/(\d+) letters/)[1]);
  for(let i=0;i<length;i++)get('hint').click();
  assert.equal(get('submit').disabled,false);get('submit').click();
  if(clue<7)get('submit').click();
 }
 assert.equal(get('percent').textContent,'100% complete');
 assert.equal(d.querySelectorAll('.clue.correct').length,8);
 get('reset').click();assert.equal(get('percent').textContent,'0% complete');
 x.move('2026-11-28T08:00:00Z');
 assert.match(get('date').textContent,/November 28, 2026/);
 assert.equal(get('activeText').textContent,byDate('2026-11-28')[2][0][4]);
 assert.equal(d.cookie,'');assert.equal(x.w.localStorage.length,0);
 const y=await launch('2027-06-06T06:59:59Z');
 assert.match(y.d.getElementById('date').textContent,/June 5, 2027/);
 y.move('2027-06-06T07:00:00Z');
 assert.match(y.d.getElementById('date').textContent,/June 6, 2027/);
 assert.equal(y.d.getElementById('howToPlay').open,true);
 assert.doesNotMatch(read('app.js'),/localStorage|sessionStorage|document\.cookie|\/api\//);
 assert.equal(d.querySelectorAll('input,form,iframe').length,0);
 x.w.close();y.w.close();
 console.log('Passed: guest play through 100%, erase, hints, reset, fresh load and midnight Pacific rollover in PST and PDT.');
}
main().catch(e=>{console.error(e);process.exit(1);});
