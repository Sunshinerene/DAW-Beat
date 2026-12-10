/* 1.61: DJ-light – Tempo-Schieber ±8 % (Tonhöhe bleibt), BPM-Erkennung je Deck (auch aus Ausschnitt bei sehr großen Dateien), Sync, Querformat mit Tempo-Zeile */
const http=require('http'),fs=require('fs'),path=require('path'),os=require('os'),cp=require('child_process');const {chromium}=require('playwright');
const WORK=process.argv[2];
const srv=http.createServer((q,r)=>{const f=path.join(WORK,decodeURIComponent(q.url.split('?')[0]).replace(/^\//,''));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return;}const ct=f.endsWith('.html')?'text/html':f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'application/octet-stream';r.writeHead(200,{'content-type':ct});r.end(d)})});
let ok=0,bad=0;const T=(n,c,x)=>{if(c){ok++;console.log('PASS',n)}else{bad++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x))}};
/* Bassdrum auf jedem Schlag (mit Hi-Hat dazwischen), 8 kHz mono 16 Bit */
function beats(bpm,sec,sr=8000){const n=Math.round(sec*sr),x=new Float32Array(n),beat=60/bpm*sr;for(let t=0;t*beat<n;t++){const s0=Math.round(t*beat);for(let i=0;i<sr*0.15&&s0+i<n;i++)x[s0+i]+=Math.sin(2*Math.PI*(55+60*Math.exp(-i/(sr*0.02)))*i/sr)*Math.exp(-i/(sr*0.04))*0.8;const h=Math.round((t+0.5)*beat);for(let i=0;i<sr*0.03&&h+i<n;i++)x[h+i]+=(((i*7919)%200)/100-1)*0.2*Math.exp(-i/(sr*0.01))}return x}
function wav(x,sr=8000){const n=x.length,b=Buffer.alloc(44+n*2);b.write('RIFF',0);b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);for(let i=0;i<n;i++)b.writeInt16LE(Math.round(Math.max(-1,Math.min(1,x[i]))*30000),44+i*2);return b}
let PORT=0;
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));PORT=srv.address().port;const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
const ctx=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true});await ctx.addInitScript(()=>{try{localStorage.setItem('sunshine.home','off');localStorage.setItem('sunshine.news','{"seen":"1.75"}')}catch(e){}});
const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(String(e)));await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());await pg.goto(`http://127.0.0.1:${PORT}/index_ueberarbeitet.html`,{waitUntil:'load'});await pg.waitForTimeout(1500);
await pg.evaluate(()=>Player.open());await pg.waitForTimeout(400);await pg.evaluate(()=>Labor.set('dj-light',true));await pg.waitForTimeout(700);
await pg.setInputFiles('#pl-file',[{name:'a128.wav',mimeType:'audio/wav',buffer:wav(beats(128,60))},{name:'b132.wav',mimeType:'audio/wav',buffer:wav(beats(132,60))},{name:'c64.wav',mimeType:'audio/wav',buffer:wav(beats(64,60))},{name:'d150.wav',mimeType:'audio/wav',buffer:wav(beats(150,60))}]);await pg.waitForTimeout(2500);
await pg.evaluate(()=>Player.play());await pg.waitForTimeout(700);await pg.evaluate(()=>DjLight.open());await pg.waitForTimeout(400);
const load=async(d,i)=>{await pg.click(`[data-dj=load][data-d="${d}"]`);await pg.waitForTimeout(250);await pg.evaluate(i=>document.querySelectorAll('.dj-row')[i].click(),i);for(let k=0;k<40;k++){await pg.waitForTimeout(300);const s=await pg.evaluate(()=>DjLight.state());if(s.decks[d]&&s.decks[d].peaks&&s.decks[d].bpm)break}};
await load(0,0);await load(1,1);
let s=await pg.evaluate(()=>DjLight.state());
T('BPM erkannt: Deck A ≈ 128, Deck B ≈ 132 (±1)',Math.abs(s.decks[0].bpm-128)<1&&Math.abs(s.decks[1].bpm-132)<1,s.decks.map(d=>d.bpm));
const ui=await pg.evaluate(()=>[...document.querySelectorAll('.dj-bv')].map(e=>e.textContent));T('BPM-Anzeige steht auf den Decks',+ui[0]>127&&+ui[0]<129&&+ui[1]>131&&+ui[1]<133,ui);
T('Tempo-Zeile je Deck: Schieber, Wert, Sync',(await pg.evaluate(()=>document.querySelectorAll('.dj-tr').length===2&&document.querySelectorAll('.dj-tv').length===2&&document.querySelectorAll('.dj-sy').length===2)));
/* Tempo-Schieber */
const tempo=async(d,v)=>{await pg.evaluate(([d,v])=>{const r=document.querySelectorAll('.dj-tr')[d];r.value=v;r.dispatchEvent(new Event('input',{bubbles:true}));r.dispatchEvent(new Event('change',{bubbles:true}))},[d,v]);await pg.waitForTimeout(200);return pg.evaluate(()=>DjLight.state())};
s=await tempo(0,50);T('Schieber +5,0 %: Abspielrate 1,05, Tonhöhe bleibt erhalten',Math.abs(s.decks[0].rate-1.05)<1e-6&&s.decks[0].pitch===true,[s.decks[0].rate,s.decks[0].pitch]);
const ui2=await pg.evaluate(()=>({bv:document.querySelectorAll('.dj-bv')[0].textContent,tv:document.querySelectorAll('.dj-tv')[0].textContent}));T('Anzeige: 134,4 BPM und „+5,0 %“',Math.abs(+ui2.bv-134.4)<0.5&&/\+5,0 %/.test(ui2.tv),ui2);
s=await tempo(0,2);T('Einrasten: nahe Mitte (±0,3 %) springt auf 0',s.decks[0].tempo===0&&s.decks[0].rate===1,[s.decks[0].tempo,s.decks[0].rate]);
s=await tempo(0,-80);T('Untergrenze −8,0 %',Math.abs(s.decks[0].rate-0.92)<1e-6,s.decks[0].rate);
/* Rate wirkt wirklich: Zeit läuft schneller */
await tempo(0,80);await pg.click('[data-dj=pp][data-d="0"]');await pg.waitForTimeout(300);const t0=(await pg.evaluate(()=>DjLight.state())).decks[0].t;await pg.waitForTimeout(2000);const t1=(await pg.evaluate(()=>DjLight.state())).decks[0].t;
T('+8 %: Deck läuft hörbar schneller (≈ 2,16 s in 2 s)',t1-t0>2.05&&t1-t0<2.3,t1-t0);await pg.click('[data-dj=pp][data-d="0"]');
/* Zurücksetzen */
await pg.click('[data-dj=t0][data-d="0"]');await pg.waitForTimeout(200);s=await pg.evaluate(()=>DjLight.state());T('Wert-Knopf setzt das Tempo auf ±0 zurück',s.decks[0].tempo===0&&s.decks[0].rate===1,s.decks[0].tempo);
/* Sync: B (132) an A (128) – Rate 128/132 */
await pg.click('[data-dj=sync][data-d="1"]');await pg.waitForTimeout(250);s=await pg.evaluate(()=>DjLight.state());
T('Sync auf Deck B: gleicht auf die erkannten BPM von A an (Rate ≈ 0,97)',Math.abs(s.decks[1].bpm*s.decks[1].rate-s.decks[0].bpm)<0.2&&Math.abs(s.decks[1].rate-128/132)<0.01,[s.decks[0].bpm,s.decks[1].bpm,s.decks[1].rate]);
T('Deck A blieb unverändert',s.decks[0].tempo===0);
/* Sync folgt dem Tempo des anderen */
await tempo(0,60);await pg.click('[data-dj=sync][data-d="1"]');await pg.waitForTimeout(250);s=await pg.evaluate(()=>DjLight.state());
T('A auf +6 % → Sync B gleicht auf ≈ 135,7 BPM an',Math.abs(s.decks[1].bpm*s.decks[1].rate-s.decks[0].bpm*s.decks[0].rate)<0.3,[s.decks[0].bpm*s.decks[0].rate,s.decks[1].bpm*s.decks[1].rate]);
/* Oktavfehler: C hat 64 BPM, A 128 → Sync findet 2× */
await tempo(0,0);await load(1,2);s=await pg.evaluate(()=>DjLight.state());
T('Deck B (64 BPM) erkannt',s.decks[1].bpm>60&&s.decks[1].bpm<70||s.decks[1].bpm>126&&s.decks[1].bpm<130,s.decks[1].bpm);
await pg.click('[data-dj=sync][data-d="1"]');await pg.waitForTimeout(250);s=await pg.evaluate(()=>DjLight.state());
const eff=s.decks[1].bpm*s.decks[1].rate;T('Sync mit halbem/doppeltem Tempo: B ≈ 128 oder 64 (Vielfaches von A)',Math.abs(eff-128)<0.5||Math.abs(eff*2-128)<0.5,[s.decks[1].bpm,s.decks[1].rate,eff]);
/* zu weit weg: 150 gegen 128 (17 %) → Sync verweigert, Rate unverändert */
await tempo(1,0);await load(1,3);s=await pg.evaluate(()=>DjLight.state());const before=s.decks[1].rate;
await pg.click('[data-dj=sync][data-d="1"]');await pg.waitForTimeout(250);s=await pg.evaluate(()=>DjLight.state());
T('Sync verweigert bei mehr als ±8 % Unterschied (Tempo bleibt)',s.decks[1].rate===before&&Math.abs(s.decks[1].bpm-150)<1,[s.decks[1].bpm,s.decks[1].rate]);
/* Laden behält die Schieberstellung und wendet sie auf den neuen Titel an */
await tempo(1,-30);await load(1,1);s=await pg.evaluate(()=>DjLight.state());T('Neuer Titel auf Deck B: Schieber −3,0 % gilt weiter',s.decks[1].tempo===-30&&Math.abs(s.decks[1].rate-0.97)<1e-6,[s.decks[1].tempo,s.decks[1].rate]);
/* Querformat: alles passt in die Höhe */
await pg.setViewportSize({width:852,height:393});await pg.waitForTimeout(500);
const ls=await pg.evaluate(()=>{const a=document.querySelector('.dj-deck[data-d="0"]').getBoundingClientRect(),m=document.querySelector('.dj-mix').getBoundingClientRect(),t=document.querySelector('.dj-deck[data-d="0"] .dj-tp').getBoundingClientRect(),w=document.querySelector('.dj-deck[data-d="0"] .dj-wave').getBoundingClientRect();return {deckBottom:Math.round(a.bottom),mixTop:Math.round(m.top),tpBottom:Math.round(t.bottom),waveH:Math.round(w.height),mixBottom:Math.round(m.bottom),vh:innerHeight}});
T('Querformat: Tempo-Zeile liegt im Deck, Deck endet vor dem Regler, nichts ragt unten heraus',ls.tpBottom<=ls.deckBottom&&ls.deckBottom<=ls.mixTop&&ls.mixBottom<=ls.vh&&ls.waveH>=40,ls);
await pg.screenshot({path:`${WORK}/_shots/dj_tempo_quer.png`});await pg.setViewportSize({width:393,height:852});await pg.waitForTimeout(400);await pg.screenshot({path:`${WORK}/_shots/dj_tempo_hoch.png`});
/* Sehr große Datei: BPM aus dem Ausschnitt */
const sr=8000,secs=3300,big=Buffer.alloc(44+sr*secs*2);{const x=beats(124,secs,sr);big.write('RIFF',0);big.writeUInt32LE(36+x.length*2,4);big.write('WAVEfmt ',8);big.writeUInt32LE(16,16);big.writeUInt16LE(1,20);big.writeUInt16LE(1,22);big.writeUInt32LE(sr,24);big.writeUInt32LE(sr*2,28);big.writeUInt16LE(2,32);big.writeUInt16LE(16,34);big.write('data',36);big.writeUInt32LE(x.length*2,40);for(let i=0;i<x.length;i++)big.writeInt16LE(Math.round(x[i]*30000),44+i*2)}
const tmp=path.join(os.tmpdir(),'dj_tempo_'+process.pid+'.wav');fs.writeFileSync(tmp,big);
await pg.setInputFiles('#pl-file',tmp);await pg.waitForTimeout(3000);
const rows=await pg.evaluate(()=>Player.list().length);await pg.click('[data-dj=load][data-d="0"]');await pg.waitForTimeout(250);await pg.evaluate(n=>document.querySelectorAll('.dj-row')[n-1].click(),rows);
for(let k=0;k<60;k++){await pg.waitForTimeout(500);s=await pg.evaluate(()=>DjLight.state());if(s.decks[0].bpm)break}
T('Große WAV (>48 MB): BPM aus dem Ausschnitt ≈ 124',Math.abs(s.decks[0].bpm-124)<1&&s.decks[0].dur>3000,[s.decks[0].bpm,s.decks[0].dur]);
try{fs.unlinkSync(tmp)}catch(e){}
/* MP3: Ausschnitt dekodiert */
let mp3=null;try{const wf=path.join(os.tmpdir(),'dj_tp_'+process.pid+'.wav'),mf=wf.replace('.wav','.mp3');fs.writeFileSync(wf,wav(beats(140,120,22050),22050));cp.execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',wf,'-b:a','128k',mf]);mp3=fs.readFileSync(mf);fs.unlinkSync(wf);fs.unlinkSync(mf)}catch(e){console.log('  (kein ffmpeg – MP3-Teil übersprungen)')}
if(mp3){const r=await pg.evaluate(async arr=>{const bl=new Blob([new Uint8Array(arr)],{type:'audio/mpeg'}),o={};await WaveSeek.peaksOf(bl,{force:true,dur:120,bpmOut:o});return o.r},Array.from(mp3));T('MP3 (stückweise, erzwungen): BPM ≈ 140',r&&Math.abs(r.bpm-140)<1.5,r)}
/* Kein klarer Takt: Dauerton */
const nb=await pg.evaluate(async()=>{const sr=8000,n=sr*60,b=new Uint8Array(44+n*2),dv=new DataView(b.buffer);const w=(o,t)=>{for(let i=0;i<4;i++)dv.setUint8(o+i,t.charCodeAt(i))};w(0,'RIFF');dv.setUint32(4,36+n*2,true);w(8,'WAVE');w(12,'fmt ');dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,1,true);dv.setUint32(24,sr,true);dv.setUint32(28,sr*2,true);dv.setUint16(32,2,true);dv.setUint16(34,16,true);w(36,'data');dv.setUint32(40,n*2,true);for(let i=0;i<n;i++)dv.setInt16(44+i*2,Math.round(Math.sin(i*0.1)*20000),true);const o={};await WaveSeek.peaksOf(new Blob([b],{type:'audio/wav'}),{bpmOut:o,dur:60});return o.r});
T('Dauerton: kein BPM (statt eines erfundenen Wertes)',nb===null||nb===undefined,nb);
T('Keine JS-Fehler',errs.length===0,errs);
console.log(`\n${ok} ok / ${bad} fail`);await b.close();srv.close();process.exit(bad?1:0)})();
