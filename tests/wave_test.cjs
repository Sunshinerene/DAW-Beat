/* 1.55: Labor „Wellenform-Leiste & Marker“ – Wellenform des Titels in der Positionsleiste, Marker setzen/springen/löschen, aus = wie vorher */
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const WORK=process.argv[2];
const srv=http.createServer((q,r)=>{const f=path.join(WORK,decodeURIComponent(q.url.split('?')[0]).replace(/^\//,''));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return;}const ct=f.endsWith('.html')?'text/html':f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'application/octet-stream';r.writeHead(200,{'content-type':ct});r.end(d)})});
let ok=0,bad=0;const T=(n,c,x)=>{if(c){ok++;console.log('PASS',n)}else{bad++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x))}};
/* erste Hälfte leise, zweite laut – so erkennt man die Wellenform */
const quietLoud=(sec)=>{const sr=8000,n=Math.round(sr*sec),b=Buffer.alloc(44+n*2);b.write('RIFF',0);b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);for(let i=0;i<n;i++){const a=i<n/2?2500:26000;b.writeInt16LE(Math.round(a*Math.sin(2*Math.PI*330*i/sr)),44+i*2)}return b};
let PORT=0;
const open=async(browser,ctx0)=>{const ctx=ctx0||await browser.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true});await ctx.addInitScript(()=>{try{localStorage.setItem('sunshine.home','off');localStorage.setItem('sunshine.news','{"seen":"1.57"}')}catch(e){}});
 const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(String(e)));await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());await pg.goto(`http://127.0.0.1:${PORT}/index_ueberarbeitet.html`,{waitUntil:'load'});await pg.waitForTimeout(1200);
 await pg.evaluate(()=>Player.open());await pg.waitForTimeout(400);
 await pg.setInputFiles('#pl-file',[{name:'w.wav',mimeType:'audio/wav',buffer:quietLoud(40)}]);await pg.waitForTimeout(1200);
 return {ctx,pg,errs}};
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));PORT=srv.address().port;const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
{const {ctx,pg,errs}=await open(b);
 const l=await pg.evaluate(()=>{const x=Labor.list().find(i=>i.id==='wave-seek');return x?{on:x.on,st:x.status}:null});
 T('Labor „wave-seek“ registriert, standardmäßig aus',!!l&&l.on===false&&l.st==='beta',l);
 const off=await pg.evaluate(()=>({wrap:!!document.getElementById('wv-wrap'),flag:!!document.querySelector('.wv-flag'),cls:document.getElementById('pl-root').classList.contains('wv-on'),par:document.getElementById('pl-seek').parentNode.className}));
 T('Aus: einfache Leiste, kein Umbau',!off.wrap&&!off.flag&&!off.cls&&/pl-dk-seek/.test(off.par),off);
 await pg.evaluate(()=>Labor.set('wave-seek',true));await pg.waitForTimeout(1800);
 const on=await pg.evaluate(()=>({st:WaveSeek.state(),wrap:!!document.getElementById('wv-wrap'),flag:!!document.querySelector('.wv-flag'),cls:document.getElementById('pl-root').classList.contains('wv-on'),inWrap:!!document.getElementById('pl-seek').closest('#wv-wrap'),h:document.getElementById('wv-wrap').clientHeight,w:document.getElementById('wv-wrap').clientWidth}));
 T('An: Wellenform-Leiste mit Flaggen-Knopf aufgebaut',on.wrap&&on.flag&&on.cls&&on.inWrap&&on.h>=30&&on.w>100,on);
 T('An: Wellenform berechnet',on.st.peaks===true,on.st);
 const pk=await pg.evaluate(()=>WaveSeek._peaks());const m=(a,z)=>pk.slice(a,z).reduce((s,x)=>s+x,0)/(z-a);
 T('Wellenform stimmt: zweite Hälfte deutlich lauter als die erste',pk&&pk.length===360&&m(200,340)>m(20,160)*2,pk&&[m(20,160),m(200,340)]);
 /* Marker */
 await pg.evaluate(()=>{Player.play()});await pg.waitForTimeout(800);
 await pg.evaluate(()=>Player.seek(10));await pg.waitForTimeout(500);await pg.click('.wv-flag');await pg.waitForTimeout(300);
 await pg.evaluate(()=>Player.seek(25));await pg.waitForTimeout(500);await pg.click('.wv-flag');await pg.waitForTimeout(700);
 let s=await pg.evaluate(()=>({m:WaveSeek.state().marks,n:document.querySelectorAll('.wv-m').length}));
 T('Zwei Marker gesetzt (≈10 s und ≈25 s), zwei Flaggen sichtbar',s.m.length===2&&Math.abs(s.m[0]-10)<1.5&&Math.abs(s.m[1]-25)<1.5&&s.n===2,s);
 await pg.screenshot({path:`${WORK}/_shots/wave.png`});
 await pg.evaluate(()=>Player.seek(2));await pg.waitForTimeout(400);
 await pg.evaluate(()=>document.querySelectorAll('.wv-m')[1].click());await pg.waitForTimeout(600);
 const t1=await pg.evaluate(()=>Player.state().time);T('Tipp auf die zweite Flagge springt zu ≈25 s',Math.abs(t1-25)<2,t1);
 /* nahe am Marker nochmal tippen = entfernen */
 await pg.evaluate(()=>Player.pause());await pg.evaluate(()=>Player.seek(25));await pg.waitForTimeout(400);await pg.click('.wv-flag');await pg.waitForTimeout(400);
 s=await pg.evaluate(()=>WaveSeek.state().marks);T('Flagge nahe am Marker tippen entfernt ihn',s.length===1,s);
 /* langes Drücken löscht */
 await pg.evaluate(()=>{const e=document.querySelector('.wv-m');e.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))});await pg.waitForTimeout(800);
 s=await pg.evaluate(()=>WaveSeek.state().marks);T('Langes Drücken auf eine Flagge löscht sie',s.length===0,s);
 await pg.evaluate(()=>{Player.seek(12)});await pg.waitForTimeout(400);await pg.click('.wv-flag');await pg.waitForTimeout(300);
 T('Wieder ein Marker (für Speichertest)',(await pg.evaluate(()=>WaveSeek.state().marks)).length===1);
 const saved=await pg.evaluate(()=>localStorage.getItem('sunshine.wave.marks'));T('Marker im Browser-Speicher je Titel',/w\.wav/.test(saved||''),saved);
 /* Ziehen auf der Leiste springt */
 await pg.evaluate(()=>{const sk=document.getElementById('pl-seek');sk.value=750;sk.dispatchEvent(new Event('input',{bubbles:true}));sk.dispatchEvent(new Event('change',{bubbles:true}))});await pg.waitForTimeout(500);
 const t2=await pg.evaluate(()=>Player.state().time);T('Leiste lässt sich weiter wie gewohnt bedienen (75 % ≈ 30 s)',Math.abs(t2-30)<2,t2);
 /* aus: sauber zurück */
 await pg.evaluate(()=>Labor.set('wave-seek',false));await pg.waitForTimeout(500);
 const back=await pg.evaluate(()=>({wrap:!!document.getElementById('wv-wrap'),flagVis:(()=>{const f=document.querySelector('.wv-flag');return !!f&&getComputedStyle(f).display!=='none'})(),cls:document.getElementById('pl-root').classList.contains('wv-on'),par:document.getElementById('pl-seek').parentNode.className,op:getComputedStyle(document.getElementById('pl-seek')).opacity}));
 T('Wieder aus: Leiste an alter Stelle, sichtbar, ohne Flagge',!back.wrap&&!back.flagVis&&!back.cls&&/pl-dk-seek/.test(back.par)&&back.op==='1',back);
 T('Keine JS-Fehler',errs.length===0,errs);await ctx.close();}
console.log(`\n${ok} ok / ${bad} fail`);await b.close();srv.close();process.exit(bad?1:0)})();
