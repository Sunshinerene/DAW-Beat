/* 1.56: Labor „Freier Equalizer“ – Frequenz jedes Eigen-Bandes verschiebbar, wirkt auf die Filter, aus = feste Frequenzen */
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const WORK=process.argv[2];
const srv=http.createServer((q,r)=>{const f=path.join(WORK,decodeURIComponent(q.url.split('?')[0]).replace(/^\//,''));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return;}const ct=f.endsWith('.html')?'text/html':f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'application/octet-stream';r.writeHead(200,{'content-type':ct});r.end(d)})});
let ok=0,bad=0;const T=(n,c,x)=>{if(c){ok++;console.log('PASS',n)}else{bad++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x))}};
const tone=(sec)=>{const sr=8000,n=Math.round(sr*sec),b=Buffer.alloc(44+n*2);b.write('RIFF',0);b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);for(let i=0;i<n;i++)b.writeInt16LE(Math.round(9000*Math.sin(2*Math.PI*300*i/sr)),44+i*2);return b};
let PORT=0;
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));PORT=srv.address().port;const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
const ctx=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true});await ctx.addInitScript(()=>{try{localStorage.setItem('sunshine.home','off');localStorage.setItem('sunshine.news','{"seen":"1.68"}')}catch(e){}});
const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(String(e)));await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());await pg.goto(`http://127.0.0.1:${PORT}/index_ueberarbeitet.html`,{waitUntil:'load'});await pg.waitForTimeout(1200);
await pg.evaluate(()=>Player.open());await pg.waitForTimeout(400);await pg.setInputFiles('#pl-file',[{name:'t.wav',mimeType:'audio/wav',buffer:tone(30)}]);await pg.waitForTimeout(1000);
await pg.evaluate(()=>{Player.play()});await pg.waitForTimeout(800);
const l=await pg.evaluate(()=>{const x=Labor.list().find(i=>i.id==='free-eq');return x?{on:x.on,st:x.status}:null});
T('Labor „free-eq“ registriert, standardmäßig aus',!!l&&l.on===false&&l.st==='beta',l);
await pg.evaluate(()=>Player.preset('custom'));await pg.waitForTimeout(400);
const vis=()=>pg.evaluate(()=>{const f=document.querySelector('.pl-freq');return {disp:getComputedStyle(f).display,cls:document.getElementById('pl-root').classList.contains('pl-freeq')}});
let v=await vis();T('Aus: Frequenz-Regler nicht sichtbar',v.disp==='none'&&!v.cls,v);
const hz0=await pg.evaluate(()=>PlSound._filters().map(f=>Math.round(f.frequency.value)));T('Aus: Standard-Frequenzen 60/250/1000/4000/12000',JSON.stringify(hz0)==='[60,250,1000,4000,12000]',hz0);
await pg.evaluate(()=>Labor.set('free-eq',true));await pg.waitForTimeout(500);
v=await vis();T('An (Eigen): fünf Frequenz-Regler sichtbar',v.disp==='block'&&v.cls&&(await pg.evaluate(()=>document.querySelectorAll('.pl-freq').length))===5,v);
const txt=await pg.evaluate(()=>[...document.querySelectorAll('.pl-fo')].map(e=>e.textContent));T('Anzeige zeigt die Standard-Frequenzen',JSON.stringify(txt)==='["60 Hz","250 Hz","1 kHz","4 kHz","12 kHz"]',txt);
await pg.screenshot({path:`${WORK}/_shots/free_eq.png`});
/* Bass-Band (Index 1) nach links schieben */
await pg.evaluate(()=>{const r=document.querySelector('[data-pl-freq="1"]');r.value=300;r.dispatchEvent(new Event('input',{bubbles:true}))});await pg.waitForTimeout(600);
const hz1=await pg.evaluate(()=>PlSound._filters().map(f=>Math.round(f.frequency.value)));
T('Band 2 verschoben: Filterfrequenz geändert, übrige unverändert',hz1[1]>110&&hz1[1]<250&&hz1[0]===60&&hz1[2]===1000,hz1);
const t2=await pg.evaluate(()=>document.querySelector('[data-pl-fo="1"]').textContent);T('Anzeige folgt dem Regler',/Hz/.test(t2)&&parseInt(t2)===hz1[1]||Math.abs(parseInt(t2)-hz1[1])<=3,[t2,hz1[1]]);
/* Mindestabstand: Band 1 ganz nach rechts (600) → Band 2 wird mitgeschoben, Reihenfolge bleibt */
await pg.evaluate(()=>{const r=document.querySelector('[data-pl-freq="1"]');r.value=1000;r.dispatchEvent(new Event('input',{bubbles:true}));const q=document.querySelector('[data-pl-freq="2"]');q.value=0;q.dispatchEvent(new Event('input',{bubbles:true}))});await pg.waitForTimeout(600);
const hz2=await pg.evaluate(()=>PlSound.freqs());T('Reihenfolge bleibt steigend mit Mindestabstand',hz2.every((x,i)=>i===0||x>=hz2[i-1]*1.19),hz2);
/* gespeichert */
const sv=await pg.evaluate(()=>{try{return JSON.parse(localStorage.getItem('sunshine.player')||localStorage.getItem(Object.keys(localStorage).find(k=>/player/i.test(k)&&/preset/.test(localStorage.getItem(k)||''))||'x')||'{}').freqs||null}catch(e){return 'err'}});
T('Frequenzen werden gespeichert',Array.isArray(sv)&&sv.length===5,sv);
/* anderer Klang → Standard-Frequenzen */
await pg.evaluate(()=>Player.preset('rock'));await pg.waitForTimeout(500);
const hz3=await pg.evaluate(()=>PlSound._filters().map(f=>Math.round(f.frequency.value)));T('Anderer Klang: feste Standard-Frequenzen',JSON.stringify(hz3)==='[60,250,1000,4000,12000]',hz3);
await pg.evaluate(()=>Player.preset('custom'));await pg.waitForTimeout(500);
const hz4=await pg.evaluate(()=>PlSound.freqs());T('Zurück zu Eigen: eigene Frequenzen sind wieder da',JSON.stringify(hz4)===JSON.stringify(hz2),[hz4,hz2]);
/* Zurücksetzen */
await pg.evaluate(()=>document.querySelector('[data-pl=bandreset]').click());await pg.waitForTimeout(500);
const hz5=await pg.evaluate(()=>PlSound.freqs());T('Zurücksetzen stellt Frequenzen zurück',JSON.stringify(hz5)==='[60,250,1000,4000,12000]',hz5);
/* Labor aus → feste Frequenzen auch bei Eigen */
await pg.evaluate(()=>{const r=document.querySelector('[data-pl-freq="3"]');r.value=100;r.dispatchEvent(new Event('input',{bubbles:true}))});await pg.waitForTimeout(400);
await pg.evaluate(()=>Labor.set('free-eq',false));await pg.waitForTimeout(500);
const hz6=await pg.evaluate(()=>PlSound._filters().map(f=>Math.round(f.frequency.value)));v=await vis();
T('Labor aus: feste Frequenzen, Regler wieder versteckt',JSON.stringify(hz6)==='[60,250,1000,4000,12000]'&&v.disp==='none',[hz6,v]);
T('Keine JS-Fehler',errs.length===0,errs);
console.log(`\n${ok} ok / ${bad} fail`);await b.close();srv.close();process.exit(bad?1:0)})();
