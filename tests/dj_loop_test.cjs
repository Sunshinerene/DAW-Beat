/* 1.67: DJ-Pult – Loop (2/4/6/8/16 Schläge aus der BPM), Cue-Punkt, Gain je Deck; linke Spalte neben der Platte */
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const WORK=process.argv[2];
const srv=http.createServer((q,r)=>{const f=path.join(WORK,decodeURIComponent(q.url.split('?')[0]).replace(/^\//,''));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return;}const ct=f.endsWith('.html')?'text/html':f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'application/octet-stream';r.writeHead(200,{'content-type':ct});r.end(d)})});
let ok=0,bad=0;const T=(n,c,x)=>{if(c){ok++;console.log('PASS',n)}else{bad++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x))}};
/* Bassdrum auf jedem Schlag (mit Hi-Hat dazwischen), 8 kHz mono 16 Bit */
function beats(bpm,sec,sr=8000){const n=Math.round(sec*sr),x=new Float32Array(n),beat=60/bpm*sr;for(let t=0;t*beat<n;t++){const s0=Math.round(t*beat);for(let i=0;i<sr*0.15&&s0+i<n;i++)x[s0+i]+=Math.sin(2*Math.PI*(55+60*Math.exp(-i/(sr*0.02)))*i/sr)*Math.exp(-i/(sr*0.04))*0.8;const h=Math.round((t+0.5)*beat);for(let i=0;i<sr*0.03&&h+i<n;i++)x[h+i]+=(((i*7919)%200)/100-1)*0.2*Math.exp(-i/(sr*0.01))}return x}
function wav(x,sr=8000){const n=x.length,b=Buffer.alloc(44+n*2);b.write('RIFF',0);b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);for(let i=0;i<n;i++)b.writeInt16LE(Math.round(Math.max(-1,Math.min(1,x[i]))*30000),44+i*2);return b}
let PORT=0;
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));PORT=srv.address().port;const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
const ctx=await b.newContext({viewport:{width:852,height:393},isMobile:true,hasTouch:true});await ctx.addInitScript(()=>{try{localStorage.setItem('sunshine.home','off');localStorage.setItem('sunshine.news','{"seen":"1.70"}')}catch(e){}});
const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(String(e)));await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());await pg.goto(`http://127.0.0.1:${PORT}/index_ueberarbeitet.html`,{waitUntil:'load'});await pg.waitForTimeout(1500);
await pg.evaluate(()=>Player.open());await pg.waitForTimeout(400);await pg.evaluate(()=>{Labor.set('dj-light',true);Labor.set('dj-pult',true)});await pg.waitForTimeout(700);
await pg.setInputFiles('#pl-file',[{name:'a120.wav',mimeType:'audio/wav',buffer:wav(beats(120,80))},{name:'tone.wav',mimeType:'audio/wav',buffer:wav(Float32Array.from({length:8000*40},(_,i)=>Math.sin(2*Math.PI*220*i/8000)*0.5))}]);await pg.waitForTimeout(2500);
await pg.evaluate(()=>Player.play());await pg.waitForTimeout(600);await pg.evaluate(()=>DjLight.open());await pg.waitForTimeout(400);
const S=()=>pg.evaluate(()=>DjLight.state());
const load=async(d,i,bpm=true)=>{await pg.click(`[data-dj=load][data-d="${d}"]`);await pg.waitForTimeout(250);await pg.evaluate(i=>document.querySelectorAll('.dj-row')[i].click(),i);for(let k=0;k<40;k++){await pg.waitForTimeout(300);const s=await S();if(s.decks[d]&&s.decks[d].peaks&&(!bpm||s.decks[d].bpm))break}};
await load(0,0);await load(1,1,false);
let s=await S();
/* Layout: linke Spalte */
const lay=await pg.evaluate(()=>{const r=e=>{const b=e.getBoundingClientRect();return {l:Math.round(b.left),t:Math.round(b.top),r:Math.round(b.right),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height)}};const d=document.querySelector('.dj-deck[data-d="0"]');return {lc:r(d.querySelector('.dj-lc')),plat:r(d.querySelector('.dj-plat')),gn:r(d.querySelector('.dj-lc .dj-knw')),lpt:r(d.querySelector('.dj-lpt')),lpn:r(d.querySelector('.dj-lpn')),cue:r(d.querySelector('.dj-cuek')),deck:r(d),vt:r(d.querySelector('.dj-vt')),row2:r(d.querySelector('.dj-row2'))}});
T('Linke Spalte neben der Platte: Gain, Loop (mit Länge), Cue – sichtbar, überlappen nicht, nichts ragt aus dem Deck',lay.lc.r<=lay.plat.l+1&&lay.plat.r<=lay.vt.l+1&&lay.gn.b<=lay.lpt.t&&lay.lpn.b<=lay.cue.t&&lay.cue.b<=lay.row2.t&&lay.lc.l>=lay.deck.l&&lay.lpt.h>=22&&lay.cue.h>=28,lay);
T('Bei 852×393 bleibt die Platte rund und ≥ 100 px',lay.plat.w===lay.plat.h&&lay.plat.w>=100,lay.plat);
/* Loop */
T('Loop-Länge startet bei 4 Schlägen, Anzeige „4“',s.decks[0].lb===4&&(await pg.evaluate(()=>document.querySelector('.dj-lpn').textContent))==='4');
const seq=[];for(let i=0;i<5;i++){await pg.click('[data-dj=lpn][data-d="0"]');seq.push((await S()).decks[0].lb)}
T('Länge wechselt 6 → 8 → 16 → 2 → 4 (Reihe 2/4/6/8/16)',seq.join()==='6,8,16,2,4',seq);
await pg.click('[data-dj=pp][data-d="0"]');await pg.waitForTimeout(300);
await pg.evaluate(()=>{const e=document.querySelectorAll('.dj-seek')[0];e.value=100;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))});await pg.waitForTimeout(300);
await pg.click('[data-dj=lpn][data-d="0"]');   // 4 → 6
await pg.click('[data-dj=lpn][data-d="0"]');await pg.click('[data-dj=lpn][data-d="0"]');await pg.click('[data-dj=lpn][data-d="0"]');await pg.click('[data-dj=lpn][data-d="0"]'); // 6→8→16→2→4
s=await S();const t0=s.decks[0].t;
await pg.click('[data-dj=loop][data-d="0"]');await pg.waitForTimeout(200);s=await S();
const len=60/s.decks[0].bpm*4;
T('Loop an (4 Schläge): Länge = 4 × 60/BPM (≈ 2,0 s bei 120 BPM), Taste leuchtet',s.decks[0].loop===true&&Math.abs(s.decks[0].le-s.decks[0].ls-len)<1e-6&&Math.abs(s.decks[0].le-s.decks[0].ls-2)<0.1&&(await pg.evaluate(()=>document.querySelector('.dj-lpt').classList.contains('dj-on'))),[s.decks[0].ls,s.decks[0].le,s.decks[0].bpm]);
let mn=1e9,mx=-1,jumps=0,last=-1;
for(let i=0;i<90;i++){await pg.waitForTimeout(100);const t=(await S()).decks[0].t;mn=Math.min(mn,t);mx=Math.max(mx,t);if(last>=0&&t<last-0.5)jumps++;last=t}
s=await S();
T('Läuft 9 s lang: bleibt in der Schleife (nie weit hinter dem Ende), springt mehrfach zurück',mx<s.decks[0].le+0.25&&mn>=s.decks[0].ls-0.1&&jumps>=3,{mn,mx,jumps,ls:s.decks[0].ls,le:s.decks[0].le});
await pg.click('[data-dj=lpn][data-d="0"]');await pg.waitForTimeout(200);s=await S();
T('Länge im laufenden Loop ändern (4 → 6): neues Ende = Start + 6 Schläge',s.decks[0].lb===6&&Math.abs(s.decks[0].le-s.decks[0].ls-3)<0.1,[s.decks[0].lb,s.decks[0].ls,s.decks[0].le]);
await pg.click('[data-dj=loop][data-d="0"]');await pg.waitForTimeout(3500);s=await S();
T('Loop aus: Deck läuft über das Ende der Schleife hinaus weiter',s.decks[0].loop===false&&s.decks[0].t>s.decks[0].le+0.3,[s.decks[0].t,s.decks[0].le]);
/* Seek aus dem Loop heraus: Loop beendet sich, kein Gefangensein */
await pg.click('[data-dj=loop][data-d="0"]');await pg.waitForTimeout(150);
await pg.evaluate(()=>{const e=document.querySelectorAll('.dj-seek')[0];e.value=600;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))});await pg.waitForTimeout(700);s=await S();
T('Weit aus dem Loop herausspulen: Loop schaltet sich ab (kein Gefangensein)',s.decks[0].loop===false&&s.decks[0].t>s.decks[0].le+1,[s.decks[0].loop,s.decks[0].t,s.decks[0].le]);
/* ohne BPM */
await pg.click('[data-dj=pp][data-d="1"]');await pg.waitForTimeout(300);await pg.click('[data-dj=loop][data-d="1"]');await pg.waitForTimeout(200);s=await S();
T('Dauerton ohne erkannten Takt: Loop bleibt aus (keine erfundene Länge)',s.decks[1].loop===false&&s.decks[1].bpm===0,[s.decks[1].loop,s.decks[1].bpm]);
await pg.click('[data-dj=pp][data-d="1"]');
/* Cue */
await pg.click('[data-dj=pp][data-d="0"]');await pg.waitForTimeout(200);
await pg.evaluate(()=>{const e=document.querySelectorAll('.dj-seek')[0];e.value=300;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))});await pg.waitForTimeout(300);s=await S();const ct=s.decks[0].t;
await pg.click('[data-dj=cuep][data-d="0"]');await pg.waitForTimeout(200);s=await S();
T('Cue: erster Tipp setzt den Cue-Punkt an der aktuellen Stelle, Taste leuchtet',s.decks[0].cue!=null&&Math.abs(s.decks[0].cue-ct)<0.5&&(await pg.evaluate(()=>document.querySelector('.dj-cuek').classList.contains('dj-on'))),[s.decks[0].cue,ct]);
await pg.evaluate(()=>{const e=document.querySelectorAll('.dj-seek')[0];e.value=800;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))});await pg.waitForTimeout(300);
await pg.click('[data-dj=cuep][data-d="0"]');await pg.waitForTimeout(200);s=await S();
T('Cue: zweiter Tipp springt zum Cue-Punkt',Math.abs(s.decks[0].t-s.decks[0].cue)<0.6,[s.decks[0].t,s.decks[0].cue]);
await pg.evaluate(()=>{const b=document.querySelector('[data-dj=cuep][data-d="0"]');b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:5}))});await pg.waitForTimeout(800);
await pg.evaluate(()=>{const b=document.querySelector('[data-dj=cuep][data-d="0"]');b.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:5}));b.click()});await pg.waitForTimeout(200);s=await S();
T('Cue lang drücken: Punkt gelöscht (und kein neuer gesetzt)',s.decks[0].cue===null,s.decks[0].cue);
/* Gain */
const gk=(d,v)=>pg.evaluate(([d,v])=>{const k=document.querySelector(`.dj-kn[data-d="${d}"][data-b="3"]`);k.value=v;k.dispatchEvent(new Event('input',{bubbles:true}))},[d,v]);
s=await S();T('Gain anfangs 0 dB',Math.abs(s.decks[0].trimdb)<0.01,s.decks[0].trimdb);
await gk(0,100);await pg.waitForTimeout(400);s=await S();T('Gain ganz rechts: +12 dB, Deck B unberührt',Math.abs(s.decks[0].trimdb-12)<0.3&&Math.abs(s.decks[1].trimdb)<0.01,[s.decks[0].trimdb,s.decks[1].trimdb]);
await gk(0,-100);await pg.waitForTimeout(400);s=await S();T('Gain ganz links: −12 dB',Math.abs(s.decks[0].trimdb+12)<0.3,s.decks[0].trimdb);
s=await S();if(!s.decks[0].playing){await pg.click('[data-dj=pp][data-d="0"]');await pg.waitForTimeout(400)}
const vuHi=await pg.evaluate(async()=>{let m=0;for(let i=0;i<8;i++){await new Promise(r=>setTimeout(r,70));m=Math.max(m,+/scaleY\(([\d.]+)\)/.exec(document.querySelectorAll('.dj-vb i')[0].style.transform)[1])}return m});
await gk(0,0);await pg.waitForTimeout(400);
const vuFlat=await pg.evaluate(async()=>{let m=0;for(let i=0;i<8;i++){await new Promise(r=>setTimeout(r,70));m=Math.max(m,+/scaleY\(([\d.]+)\)/.exec(document.querySelectorAll('.dj-vb i')[0].style.transform)[1])}return m});
T('Im Signal: −12 dB Gain senkt die Pegelanzeige deutlich gegenüber 0 dB',vuFlat>0.3&&vuHi<vuFlat*0.8,[vuFlat,vuHi]);
await gk(0,100);await pg.waitForTimeout(300);
await pg.setViewportSize({width:448,height:990});await pg.waitForTimeout(600);s=await S();
T('Hochformat: Spalte unsichtbar, Gain flach (0 dB), Einstellung gemerkt',Math.abs(s.decks[0].trimdb)<0.3&&s.decks[0].eq[3]===100&&(await pg.evaluate(()=>getComputedStyle(document.querySelector('.dj-lc')).display==='none')),[s.decks[0].trimdb,s.decks[0].eq]);
await pg.setViewportSize({width:852,height:393});await pg.waitForTimeout(600);s=await S();
T('Zurück quer: Gain wieder +12 dB',Math.abs(s.decks[0].trimdb-12)<0.3,s.decks[0].trimdb);
/* Neuer Titel: Loop und Cue zurückgesetzt */
await pg.click('[data-dj=pp][data-d="0"]');await pg.click('[data-dj=loop][data-d="0"]');await pg.waitForTimeout(150);await pg.click('[data-dj=cuep][data-d="0"]');
await load(0,0);s=await S();
T('Titel neu laden: Loop aus, Cue gelöscht',s.decks[0].loop===false&&s.decks[0].cue===null,[s.decks[0].loop,s.decks[0].cue]);
/* Schließen: Loop-Takt gestoppt, Labor aus */
await pg.evaluate(()=>DjLight.close());await pg.waitForTimeout(200);
T('Keine JS-Fehler',errs.length===0,errs);
console.log(`\n${ok} ok / ${bad} fail`);await b.close();srv.close();process.exit(bad?1:0)})();
