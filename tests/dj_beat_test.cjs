/* 1.75: DJ-light – Beat-Sync: Lage der Schläge (Takt-Anfang) aus der Tempo-Erkennung, Sync legt das Deck auf den Schlag des anderen, ×1/×2/÷2-Umschalter */
const http=require('http'),fs=require('fs'),path=require('path'),os=require('os');const {chromium}=require('playwright');
const WORK=process.argv[2];
const srv=http.createServer((q,r)=>{const f=path.join(WORK,decodeURIComponent(q.url.split('?')[0]).replace(/^\//,''));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return;}const ct=f.endsWith('.html')?'text/html':f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'application/octet-stream';r.writeHead(200,{'content-type':ct});r.end(d)})});
let ok=0,bad=0;const T=(n,c,x)=>{if(c){ok++;console.log('PASS',n)}else{bad++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x))}};
/* Bassdrum auf jedem Schlag, erster Schlag bei off Sekunden (Hi-Hat dazwischen), 8 kHz mono 16 Bit */
function beats(bpm,sec,sr=8000,off=0){const n=Math.round(sec*sr),x=new Float32Array(n),beat=60/bpm*sr;for(let t=0;off*sr+t*beat<n;t++){const s0=Math.round(off*sr+t*beat);for(let i=0;i<sr*0.15&&s0+i<n;i++)x[s0+i]+=Math.sin(2*Math.PI*(55+60*Math.exp(-i/(sr*0.02)))*i/sr)*Math.exp(-i/(sr*0.04))*0.8;const h=Math.round(off*sr+(t+0.5)*beat);for(let i=0;i<sr*0.03&&h+i<n;i++)x[h+i]+=(((i*7919)%200)/100-1)*0.2*Math.exp(-i/(sr*0.01))}return x}
function wav(x,sr=8000){const n=x.length,b=Buffer.alloc(44+n*2);b.write('RIFF',0);b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);for(let i=0;i<n;i++)b.writeInt16LE(Math.round(Math.max(-1,Math.min(1,x[i]))*30000),44+i*2);return b}
const mod=(a,m)=>((a%m)+m)%m, wrapErr=(g,off,per)=>{let e=mod(g-off,per);if(e>per/2)e-=per;return e};
let PORT=0;
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));PORT=srv.address().port;const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
const ctx=await b.newContext({viewport:{width:852,height:393},isMobile:true,hasTouch:true});await ctx.addInitScript(()=>{try{localStorage.setItem('sunshine.home','off');localStorage.setItem('sunshine.news','{"seen":"1.75"}')}catch(e){}});
const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(String(e)));await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());await pg.goto(`http://127.0.0.1:${PORT}/index_ueberarbeitet.html`,{waitUntil:'load'});await pg.waitForTimeout(1500);
/* ---- 1) Erkennung: Periode und Lage ---- */
const det=async(bytes,opt)=>pg.evaluate(async([arr,opt])=>{const bl=new Blob([new Uint8Array(arr)],{type:'audio/wav'}),o={};await WaveSeek.peaksOf(bl,Object.assign({bpmOut:o},opt));return o.r},[Array.from(bytes),opt||{}]);
for(const [bpm,off] of [[128,0.2],[128,0],[100,0.31],[150,0.05],[75,0.4]]){
  const r=await det(wav(beats(bpm,60,8000,off)),{dur:60});const per=60/bpm;
  T(`Raster ${bpm} BPM, erster Schlag bei ${off} s: Periode auf 0,05 % genau`,r&&r.per&&Math.abs(r.per/per-1)<0.0005,r&&[r.per,per]);
  T(`Raster ${bpm} BPM, erster Schlag bei ${off} s: Lage auf ±20 ms`,r&&r.g!=null&&Math.abs(wrapErr(r.g,off,per))<0.02,r&&[r.g,wrapErr(r.g,off,per)]);
}
const rbig=await det(wav(beats(124,60,8000,0.13)),{dur:60,force:true});
T('Raster auch im Stichproben-Weg (force): Lage ±20 ms oder bewusst „unbekannt“',rbig&&(rbig.g==null||Math.abs(wrapErr(rbig.g,0.13,60/124))<0.02),rbig);
/* ---- 2) DJ-Bildschirm ---- */
await pg.evaluate(()=>Player.open());await pg.waitForTimeout(400);await pg.evaluate(()=>Labor.set('dj-light',true));await pg.waitForTimeout(700);
const OFFB=0.2;
await pg.setInputFiles('#pl-file',[{name:'a128.wav',mimeType:'audio/wav',buffer:wav(beats(128,120,8000,0))},{name:'b128.wav',mimeType:'audio/wav',buffer:wav(beats(128,120,8000,OFFB))},{name:'c64.wav',mimeType:'audio/wav',buffer:wav(beats(64,120,8000,0.1))},{name:'d130.wav',mimeType:'audio/wav',buffer:wav(beats(130,120,8000,0.05))}]);await pg.waitForTimeout(2500);
await pg.evaluate(()=>Player.play());await pg.waitForTimeout(700);await pg.evaluate(()=>DjLight.open());await pg.waitForTimeout(400);
const load=async(d,i)=>{await pg.click(`[data-dj=load][data-d="${d}"]`);await pg.waitForTimeout(250);await pg.evaluate(i=>document.querySelectorAll('.dj-row')[i].click(),i);for(let k=0;k<40;k++){await pg.waitForTimeout(300);const s=await pg.evaluate(()=>DjLight.state());if(s.decks[d]&&s.decks[d].peaks&&s.decks[d].bpm)break}};
const st=()=>pg.evaluate(()=>DjLight.state());
const seek=async(d,sec)=>{await pg.evaluate(([d,sec])=>{const s=DjLight.state().decks[d],r=document.querySelectorAll('.dj-seek')[d];r.value=Math.round(sec/s.dur*1000);r.dispatchEvent(new Event('input',{bubbles:true}));r.dispatchEvent(new Event('change',{bubbles:true}))},[d,sec]);await pg.waitForTimeout(150)};
await load(0,0);await load(1,1);let s=await st();
T('Deck A/B: Raster (Periode, Bezugsschlag) vorhanden',s.decks[0].per>0&&s.decks[0].g!=null&&s.decks[1].per>0&&s.decks[1].g!=null,[s.decks[0].per,s.decks[0].g,s.decks[1].per,s.decks[1].g]);
const per=60/128;
/* Beat-Abstand der beiden Decks: Schlag von A relativ zu Schlag von B (aus Zeit und Raster) */
const dist=s=>{const a=mod(s.decks[0].t-s.decks[0].g,per)/s.decks[0].rate,bb=mod(s.decks[1].t-s.decks[1].g,per)/s.decks[1].rate;let e=a-bb;if(e>per/2)e-=per;if(e<-per/2)e+=per;return e};
/* a) A läuft, B pausiert: Sync merkt sich, beim Start setzt B auf den Schlag ein */
await pg.click('[data-dj=pp][data-d="0"]');await pg.waitForTimeout(400);await seek(0,10.3);await seek(1,25.0);await pg.waitForTimeout(300);
await pg.click('[data-dj=sync][data-d="1"]');await pg.waitForTimeout(200);s=await st();T('Sync bei pausiertem Deck B: gemerkt (lock)',s.decks[1].lock===true,s.decks[1].lock);
await pg.click('[data-dj=pp][data-d="1"]');await pg.waitForTimeout(900);s=await st();
T('Beim Start liegen die Schläge von A und B übereinander (±45 ms)',Math.abs(dist(s))<0.045,dist(s));
await pg.waitForTimeout(3000);s=await st();T('… und bleiben nach 3 s zusammen (±45 ms)',Math.abs(dist(s))<0.04,dist(s));
/* b) beide laufen, B wird verstellt, dann Sync: höchstens ein halber Schlag Verschiebung */
await seek(1,40.17);await pg.waitForTimeout(250);s=await st();const before=Math.abs(dist(s));
const t1=s.decks[1].t;await pg.click('[data-dj=sync][data-d="1"]');await pg.waitForTimeout(900);s=await st();
T('Sync bei laufenden Decks: wieder auf dem Schlag (±45 ms)',Math.abs(dist(s))<0.045,[before,dist(s)]);
T('Verschiebung höchstens ein halber Schlag (+ Laufzeit)',Math.abs(s.decks[1].t-t1)<per/2+1.3,[t1,s.decks[1].t]);
/* c) Tempo ändern: A auf +4 %, Sync → B folgt in Tempo und Lage */
await pg.evaluate(()=>{const r=document.querySelectorAll('.dj-tr')[0];r.value=40;r.dispatchEvent(new Event('input',{bubbles:true}));r.dispatchEvent(new Event('change',{bubbles:true}))});await pg.waitForTimeout(300);
await pg.click('[data-dj=sync][data-d="1"]');await pg.waitForTimeout(900);s=await st();
T('A +4 %: Sync gleicht Tempo (Rate B ≈ 1,04) und Lage an (±45 ms)',Math.abs(s.decks[1].rate-1.04)<0.005&&Math.abs(dist(s))<0.045,[s.decks[1].rate,dist(s)]);
await pg.waitForTimeout(3000);s=await st();T('… und läuft 3 s lang im Gleichschritt (±45 ms)',Math.abs(dist(s))<0.045,dist(s));
/* Texte */
const msg=await pg.evaluate(()=>document.body.innerText);T('Hinweis nennt nicht mehr „nicht den Takt-Anfang“',!/nicht den Takt-Anfang/.test(msg));
await pg.click('[data-dj=pp][data-d="1"]');await pg.click('[data-dj=pp][data-d="0"]');
await pg.evaluate(()=>{const r=document.querySelectorAll('.dj-tr')[0];r.value=0;r.dispatchEvent(new Event('input',{bubbles:true}));r.dispatchEvent(new Event('change',{bubbles:true}))});
/* d) ×1/×2/÷2: Deck B lädt 64 BPM; Umschalter ×2 → 128 */
await load(1,2);s=await st();const b0=s.decks[1].bpm;T('Deck B (64 BPM): Umschalter zeigt ×1',(await pg.evaluate(()=>document.querySelectorAll('.dj-oc')[1].textContent))==='×1'&&s.decks[1].oct===1,[b0,s.decks[1].oct]);
await pg.click('[data-dj=oct][data-d="1"]');await pg.waitForTimeout(150);s=await st();
T('Umschalter ×2: BPM doppelt, Anzeige „×2“',Math.abs(s.decks[1].bpm-2*b0)<0.01&&s.decks[1].oct===2&&(await pg.evaluate(()=>document.querySelectorAll('.dj-oc')[1].textContent))==='×2',[s.decks[1].bpm,s.decks[1].oct]);
await pg.click('[data-dj=oct][data-d="1"]');await pg.waitForTimeout(150);s=await st();T('Zweiter Tipp: ÷2 (BPM halb)',Math.abs(s.decks[1].bpm-b0/2)<0.01&&s.decks[1].oct===0.5,[s.decks[1].bpm,s.decks[1].oct]);
await pg.click('[data-dj=oct][data-d="1"]');await pg.waitForTimeout(150);s=await st();T('Dritter Tipp: zurück auf ×1',Math.abs(s.decks[1].bpm-b0)<0.01&&s.decks[1].oct===1,[s.decks[1].bpm,s.decks[1].oct]);
/* ×2 und Sync: 64-BPM-Titel B zu A (128, +0 %) → Rate 1,0, Lage auf dem Schlag */
await pg.click('[data-dj=oct][data-d="1"]');await pg.click('[data-dj=pp][data-d="0"]');await pg.waitForTimeout(300);await seek(0,12.2);await seek(1,30.4);await pg.click('[data-dj=pp][data-d="1"]');await pg.waitForTimeout(300);
await pg.click('[data-dj=sync][data-d="1"]');await pg.waitForTimeout(300);s=await st();
const ph2=(mod(s.decks[0].t-s.decks[0].g,per)/s.decks[0].rate)-(mod(s.decks[1].t-s.decks[1].g,per/2)/s.decks[1].rate);let e2=mod(ph2,per/2);if(e2>per/4)e2-=per/2;
T('64-BPM-Titel mit ×2 auf 128-BPM-Titel: Rate ≈ 1 und die Schläge von B fallen auf Schläge von A (±45 ms)',Math.abs(s.decks[1].rate-1)<0.01&&Math.abs(e2)<0.045,[s.decks[1].rate,e2]);
/* e) Wechsel des Titels setzt Raster und Umschalter zurück */
await load(1,3);s=await st();T('Neuer Titel: Umschalter und Sperre zurückgesetzt, neues Raster da',s.decks[1].oct===1&&s.decks[1].lock===false&&s.decks[1].per>0&&Math.abs(s.decks[1].per-60/130)<0.001,[s.decks[1].oct,s.decks[1].lock,s.decks[1].per]);
/* f) kein Raster (Dauerton/ohne Takt): Sync meldet es, setzt nichts durcheinander – Tempo-Teil läuft bei erkanntem BPM weiter */
await pg.click('[data-dj=pp][data-d="0"]');await pg.click('[data-dj=pp][data-d="1"]');
/* g) Große WAV: Lage exakt */
const sr=8000,secs=3300,x=beats(124,secs,sr,0.13),big=Buffer.alloc(44+x.length*2);big.write('RIFF',0);big.writeUInt32LE(36+x.length*2,4);big.write('WAVEfmt ',8);big.writeUInt32LE(16,16);big.writeUInt16LE(1,20);big.writeUInt16LE(1,22);big.writeUInt32LE(sr,24);big.writeUInt32LE(sr*2,28);big.writeUInt16LE(2,32);big.writeUInt16LE(16,34);big.write('data',36);big.writeUInt32LE(x.length*2,40);for(let i=0;i<x.length;i++)big.writeInt16LE(Math.round(x[i]*30000),44+i*2);
const tmp=path.join(os.tmpdir(),'dj_beat_'+process.pid+'.wav');fs.writeFileSync(tmp,big);
await pg.setInputFiles('#pl-file',tmp);await pg.waitForTimeout(3000);const rows=await pg.evaluate(()=>Player.list().length);
await pg.click('[data-dj=load][data-d="0"]');await pg.waitForTimeout(250);await pg.evaluate(n=>document.querySelectorAll('.dj-row')[n-1].click(),rows);
for(let k=0;k<60;k++){await pg.waitForTimeout(500);s=await st();if(s.decks[0].bpm&&s.decks[0].dur>3000)break}
T('Große WAV (>48 MB): Raster aus dem Ausschnitt – Periode und Lage ±20 ms',s.decks[0].g!=null&&Math.abs(s.decks[0].per-60/124)<60/124*0.0005&&Math.abs(wrapErr(s.decks[0].g,0.13,60/124))<0.02,[s.decks[0].per,s.decks[0].g]);
try{fs.unlinkSync(tmp)}catch(e){}
T('Keine JS-Fehler',errs.length===0,errs);
console.log(`\n${ok} ok / ${bad} fail`);await b.close();srv.close();process.exit(bad?1:0)})();
