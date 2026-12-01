/* 1.59: Labor „DJ-light“ (Stufe 1) – zwei Decks laden/starten/spulen, Überblendregler gleichleistig, Player und Decks machen einander Platz, Schließen pausiert, aus = kein Knopf */
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const WORK=process.argv[2];
const srv=http.createServer((q,r)=>{const f=path.join(WORK,decodeURIComponent(q.url.split('?')[0]).replace(/^\//,''));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return;}const ct=f.endsWith('.html')?'text/html':f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'application/octet-stream';r.writeHead(200,{'content-type':ct});r.end(d)})});
let ok=0,bad=0;const T=(n,c,x)=>{if(c){ok++;console.log('PASS',n)}else{bad++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x))}};
const tone=(hz,sec)=>{const sr=8000,n=Math.round(sr*sec),b=Buffer.alloc(44+n*2);b.write('RIFF',0);b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);for(let i=0;i<n;i++){const a=i<n/2?3000:22000;b.writeInt16LE(Math.round(a*Math.sin(2*Math.PI*hz*i/sr)),44+i*2)}return b};
let PORT=0;
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));PORT=srv.address().port;const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
const ctx=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true});await ctx.addInitScript(()=>{try{localStorage.setItem('sunshine.home','off');localStorage.setItem('sunshine.news','{"seen":"1.64"}')}catch(e){}});
const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(String(e)));await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());await pg.goto(`http://127.0.0.1:${PORT}/index_ueberarbeitet.html`,{waitUntil:'load'});await pg.waitForTimeout(1200);
await pg.evaluate(()=>Player.open());await pg.waitForTimeout(400);
const L=await pg.evaluate(()=>{const x=Labor.list().find(i=>i.id==='dj-light');return x?{on:x.on,st:x.status}:null});
T('Labor „dj-light“ registriert, standardmäßig aus',!!L&&L.on===false&&L.st==='beta',L);
await pg.setInputFiles('#pl-file',[{name:'alpha.wav',mimeType:'audio/wav',buffer:tone(220,24)},{name:'bravo.wav',mimeType:'audio/wav',buffer:tone(330,30)},{name:'charlie.wav',mimeType:'audio/wav',buffer:tone(440,20)}]);await pg.waitForTimeout(1500);
T('Aus: kein „DJ“-Knopf',(await pg.evaluate(()=>document.querySelectorAll('[data-pl-dj]').length))===0);
await pg.evaluate(()=>Labor.set('dj-light',true));await pg.waitForTimeout(900);
T('An: Knopf „DJ“ neben „Anzeige“',(await pg.evaluate(()=>document.querySelectorAll('#pl-root .pl-sh [data-pl-dj]').length))===1);
await pg.evaluate(()=>{Player.play()});await pg.waitForTimeout(900);   // Player läuft zuerst (Graph entsteht)
await pg.click('[data-pl-dj]');await pg.waitForTimeout(500);
const o=await pg.evaluate(()=>({root:!!document.getElementById('dj-root'),decks:document.querySelectorAll('.dj-deck').length,fader:!!document.getElementById('dj-fader'),z:getComputedStyle(document.getElementById('dj-root')).zIndex}));
T('DJ-Bildschirm: zwei Decks und Überblendregler',o.root&&o.decks===2&&o.fader&&+o.z>=157,o);
await pg.screenshot({path:`${WORK}/_shots/dj_leer.png`});
/* Titel wählen */
await pg.click('[data-dj=load][data-d="0"]');await pg.waitForTimeout(300);
const rows=await pg.evaluate(()=>[...document.querySelectorAll('.dj-row')].map(r=>r.querySelector('b').textContent));T('Titelwahl zeigt die Player-Liste (3 Titel)',rows.length===3,rows);
await pg.evaluate(()=>document.querySelectorAll('.dj-row')[0].click());await pg.waitForTimeout(1500);
await pg.click('[data-dj=load][data-d="1"]');await pg.waitForTimeout(300);await pg.evaluate(()=>document.querySelectorAll('.dj-row')[1].click());await pg.waitForTimeout(1500);
let s=await pg.evaluate(()=>DjLight.state());
T('Deck A = alpha (≈24 s), Deck B = bravo (≈30 s)',s.decks[0]&&s.decks[1]&&/alpha/i.test(s.decks[0].title)&&/bravo/i.test(s.decks[1].title)&&Math.abs(s.decks[0].dur-24)<1&&Math.abs(s.decks[1].dur-30)<1,s.decks);
T('Wellenformen berechnet',s.decks[0].peaks&&s.decks[1].peaks,s.decks.map(d=>d.peaks));
T('Regler startet links: Deck A voll, Deck B stumm',s.fade===0&&s.decks[0].gain>0.95&&s.decks[1].gain<0.05,[s.fade,s.decks.map(d=>d.gain)]);
/* Player läuft noch → Deck A starten pausiert den Player */
await pg.click('[data-dj=pp][data-d="0"]');await pg.waitForTimeout(700);
s=await pg.evaluate(()=>({dj:DjLight.state(),pl:Player.state()}));
T('Deck A läuft, der Player wurde pausiert',s.dj.decks[0].playing&&!s.pl.playing&&s.dj.decks[0].t>0.3,[s.dj.decks[0].playing,s.pl.playing,s.dj.decks[0].t]);
await pg.click('[data-dj=pp][data-d="1"]');await pg.waitForTimeout(700);
s=await pg.evaluate(()=>DjLight.state());T('Beide Decks laufen gleichzeitig, Zeiten steigen',s.decks[0].playing&&s.decks[1].playing&&s.decks[1].t>0.3,s.decks.map(d=>[d.playing,d.t]));
/* Überblendregler */
const fade=async v=>{await pg.evaluate(v=>{const f=document.getElementById('dj-fader');f.value=v;f.dispatchEvent(new Event('input',{bubbles:true}))},v);await pg.waitForTimeout(450);return pg.evaluate(()=>DjLight.state().decks.map(d=>d.gain))};
const gm=await fade(500);T('Mitte: beide ≈ 0,71 (gleichleistig, −3 dB)',Math.abs(gm[0]-0.707)<0.05&&Math.abs(gm[1]-0.707)<0.05,gm);
const gr=await fade(1000);T('Ganz rechts: Deck B voll, Deck A stumm',gr[1]>0.95&&gr[0]<0.05,gr);
const gq=await fade(250);T('Ein Viertel: A≈0,92 und B≈0,38',Math.abs(gq[0]-0.924)<0.05&&Math.abs(gq[1]-0.383)<0.05,gq);
const gl=await fade(0);T('Ganz links wieder A voll',gl[0]>0.95&&gl[1]<0.05,gl);
/* Spulen in der Wellenform */
await pg.evaluate(()=>{const sk=document.querySelector('.dj-deck[data-d="0"] .dj-seek');sk.value=750;sk.dispatchEvent(new Event('input',{bubbles:true}));sk.dispatchEvent(new Event('change',{bubbles:true}))});await pg.waitForTimeout(600);
s=await pg.evaluate(()=>DjLight.state());T('Spulen: 75 % von Deck A ≈ 18 s',Math.abs(s.decks[0].t-18)<2,s.decks[0].t);
await pg.screenshot({path:`${WORK}/_shots/dj_mix.png`});
/* Cue */
await pg.click('[data-dj=cue][data-d="0"]');await pg.waitForTimeout(500);
s=await pg.evaluate(()=>DjLight.state());T('Cue springt zum Anfang',s.decks[0].t<2,s.decks[0].t);
/* Player startet → Decks pausieren */
await pg.evaluate(()=>Player.play());await pg.waitForTimeout(900);
s=await pg.evaluate(()=>({dj:DjLight.state(),pl:Player.state()}));T('Player startet: beide Decks pausiert',s.pl.playing&&!s.dj.decks[0].playing&&!s.dj.decks[1].playing,[s.pl.playing,s.dj.decks.map(d=>d.playing)]);
/* Deck starten, dann Escape */
await pg.click('[data-dj=pp][data-d="1"]');await pg.waitForTimeout(500);
await pg.keyboard.press('Escape');await pg.waitForTimeout(400);
s=await pg.evaluate(()=>({dj:DjLight.state(),root:!!document.getElementById('dj-root'),plRoot:!document.getElementById('pl-root').hidden}));
T('Escape schließt den DJ-Bildschirm (Player bleibt offen), Decks pausiert',!s.root&&s.plRoot&&!s.dj.decks[1].playing,s);
/* Wieder öffnen: Titel sind noch da */
await pg.click('[data-pl-dj]');await pg.waitForTimeout(500);s=await pg.evaluate(()=>DjLight.state());T('Wieder geöffnet: geladene Titel bleiben',s.open&&/alpha/i.test(s.decks[0].title)&&/bravo/i.test(s.decks[1].title),s.decks.map(d=>d.title));
/* Android-Zurück */
const bk=await pg.evaluate(()=>{const r=window.__androidBack();return {r,root:!!document.getElementById('dj-root')}});T('Android-Zurück schließt den DJ-Bildschirm',bk.r===true&&!bk.root,bk);
/* Querformat */
await pg.click('[data-pl-dj]');await pg.waitForTimeout(400);await pg.setViewportSize({width:852,height:393});await pg.waitForTimeout(500);
const ls=await pg.evaluate(()=>{const a=document.querySelector('.dj-deck[data-d="0"]').getBoundingClientRect(),c=document.querySelector('.dj-deck[data-d="1"]').getBoundingClientRect(),m=document.querySelector('.dj-mix').getBoundingClientRect();return {sideBySide:Math.abs(a.top-c.top)<4&&c.left>a.right-4,mixInside:m.bottom<=window.innerHeight+1,deckBottom:Math.round(a.bottom),mixTop:Math.round(m.top)}});
T('Querformat: Decks nebeneinander, Regler sichtbar',ls.sideBySide&&ls.mixInside&&ls.deckBottom<=ls.mixTop,ls);
await pg.screenshot({path:`${WORK}/_shots/dj_quer.png`});await pg.setViewportSize({width:393,height:852});await pg.waitForTimeout(300);
/* Titelwahl ohne Musik in der Liste */
/* Labor aus, solange offen: schließt, räumt auf */
await pg.evaluate(()=>Labor.set('dj-light',false));await pg.waitForTimeout(700);
T('Labor aus: Bildschirm zu, Knopf weg, Decks freigegeben',(await pg.evaluate(()=>!document.getElementById('dj-root')&&document.querySelectorAll('[data-pl-dj]').length===0&&DjLight.state().decks.every(d=>d===null))));
T('Keine JS-Fehler',errs.length===0,errs);
console.log(`\n${ok} ok / ${bad} fail`);await b.close();srv.close();process.exit(bad?1:0)})();
