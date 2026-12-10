/* 1.62: DJ-light – Nudge (halten), Marker als Sprungpunkte (gleicher Speicher wie die Flaggen im Player), Automix (überblendet selbst, lädt den nächsten Titel), Querformat mit allen Zeilen */
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const WORK=process.argv[2];
const srv=http.createServer((q,r)=>{const f=path.join(WORK,decodeURIComponent(q.url.split('?')[0]).replace(/^\//,''));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return;}const ct=f.endsWith('.html')?'text/html':f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'application/octet-stream';r.writeHead(200,{'content-type':ct});r.end(d)})});
let ok=0,bad=0;const T=(n,c,x)=>{if(c){ok++;console.log('PASS',n)}else{bad++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x))}};
const tone=(hz,sec)=>{const sr=8000,n=Math.round(sr*sec),b=Buffer.alloc(44+n*2);b.write('RIFF',0);b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);for(let i=0;i<n;i++)b.writeInt16LE(Math.round(Math.sin(2*Math.PI*hz*i/sr)*9000),44+i*2);return b};
let PORT=0;
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));PORT=srv.address().port;const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
const ctx=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true});await ctx.addInitScript(()=>{try{localStorage.setItem('sunshine.home','off');localStorage.setItem('sunshine.news','{"seen":"1.74"}')}catch(e){}});
const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(String(e)));await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());await pg.goto(`http://127.0.0.1:${PORT}/index_ueberarbeitet.html`,{waitUntil:'load'});await pg.waitForTimeout(1500);
await pg.evaluate(()=>Player.open());await pg.waitForTimeout(400);await pg.evaluate(()=>Labor.set('dj-light',true));await pg.waitForTimeout(700);
await pg.setInputFiles('#pl-file',[{name:'t1.wav',mimeType:'audio/wav',buffer:tone(220,40)},{name:'t2.wav',mimeType:'audio/wav',buffer:tone(330,40)},{name:'t3.wav',mimeType:'audio/wav',buffer:tone(440,40)}]);await pg.waitForTimeout(2500);
await pg.evaluate(()=>Player.play());await pg.waitForTimeout(600);await pg.evaluate(()=>DjLight.open());await pg.waitForTimeout(400);
const S=()=>pg.evaluate(()=>DjLight.state());
const load=async(d,i)=>{await pg.click(`[data-dj=load][data-d="${d}"]`);await pg.waitForTimeout(250);await pg.evaluate(i=>document.querySelectorAll('.dj-row')[i].click(),i);for(let k=0;k<30;k++){await pg.waitForTimeout(250);const s=await S();if(s.decks[d]&&s.decks[d].peaks)break}};
const seek=async(d,t)=>{await pg.evaluate(([d,t])=>{const s=document.querySelectorAll('.dj-seek')[d],dur=DjLight.state().decks[d].dur;s.value=Math.round(t/dur*1000);s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}))},[d,t]);await pg.waitForTimeout(250)};
await load(0,0);await load(1,1);
/* ---- Nudge ---- */
const ptr=(d,n,type)=>pg.evaluate(([d,n,type])=>{const b=document.querySelector(`.dj-nd[data-d="${d}"][data-n="${n}"]`);b.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:7,isPrimary:true}))},[d,n,type]);
T('Nudge-Tasten „−“ und „+“ je Deck',(await pg.evaluate(()=>document.querySelectorAll('.dj-nd').length))===4);
await ptr(0,1,'pointerdown');await pg.waitForTimeout(150);let s=await S();T('„+“ halten: Deck A etwas schneller (Rate 1,04)',Math.abs(s.decks[0].rate-1.04)<1e-6&&s.decks[0].nudge===1,[s.decks[0].rate,s.decks[0].nudge]);
await ptr(0,1,'pointerup');await pg.waitForTimeout(150);s=await S();T('Loslassen: zurück auf Tempo 1,00',s.decks[0].rate===1&&s.decks[0].nudge===0,[s.decks[0].rate,s.decks[0].nudge]);
await ptr(1,-1,'pointerdown');await pg.waitForTimeout(150);s=await S();T('„−“ halten: Deck B etwas langsamer (0,96)',Math.abs(s.decks[1].rate-0.96)<1e-6,s.decks[1].rate);await ptr(1,-1,'pointerup');
await pg.evaluate(()=>{const r=document.querySelectorAll('.dj-tr')[0];r.value=50;r.dispatchEvent(new Event('input',{bubbles:true}));r.dispatchEvent(new Event('change',{bubbles:true}))});await ptr(0,1,'pointerdown');await pg.waitForTimeout(150);s=await S();
T('Nudge liegt auf dem Tempo-Schieber (+5 % und +4 %)',Math.abs(s.decks[0].rate-1.05*1.04)<1e-6,s.decks[0].rate);await ptr(0,1,'pointerup');await pg.waitForTimeout(100);
await pg.evaluate(()=>{const r=document.querySelectorAll('.dj-tr')[0];r.value=0;r.dispatchEvent(new Event('input',{bubbles:true}));r.dispatchEvent(new Event('change',{bubbles:true}))});
/* ---- Marker ---- */
const key=await pg.evaluate(()=>Player.list()[0].key);
await seek(0,5);await pg.click('[data-dj=mset][data-d="0"]');await pg.waitForTimeout(200);s=await S();
T('Marker setzen bei ≈ 5 s',s.decks[0].marks.length===1&&Math.abs(s.decks[0].marks[0]-5)<0.6,s.decks[0].marks);
T('Gleicher Speicher wie die Flaggen im Player (WaveSeek.marksOf)',JSON.stringify(await pg.evaluate(k=>WaveSeek.marksOf(k),key))===JSON.stringify(s.decks[0].marks));
await seek(0,12);await pg.click('[data-dj=mset][data-d="0"]');await pg.waitForTimeout(200);s=await S();T('Zweiter Marker bei ≈ 12 s (sortiert)',s.decks[0].marks.length===2&&s.decks[0].marks[0]<s.decks[0].marks[1],s.decks[0].marks);
const yel=await pg.evaluate(()=>{const cv=document.querySelector('.dj-deck[data-d="0"] canvas'),g=cv.getContext('2d'),d=g.getImageData(0,0,cv.width,cv.height).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]>240&&d[i+1]>190&&d[i+2]<110&&d[i+3]>200)n++;return n});T('Marker als gelbe Flaggen in der Wellenform sichtbar',yel>20,yel);
await seek(0,8);await pg.click('[data-dj=mnext][data-d="0"]');await pg.waitForTimeout(250);s=await S();T('„Nächste Marke“ von 8 s springt auf die Marke bei ≈ 12 s',Math.abs(s.decks[0].t-s.decks[0].marks[1])<0.6,[s.decks[0].t,s.decks[0].marks]);
await pg.click('[data-dj=mprev][data-d="0"]');await pg.waitForTimeout(250);s=await S();T('„Vorige Marke“ springt auf ≈ 5 s',Math.abs(s.decks[0].t-s.decks[0].marks[0])<0.6,[s.decks[0].t,s.decks[0].marks]);
await pg.click('[data-dj=mprev][data-d="0"]');await pg.waitForTimeout(250);s=await S();T('Davor keine Marke mehr: zum Anfang',s.decks[0].t<0.6,s.decks[0].t);
await seek(0,12);await pg.click('[data-dj=mset][data-d="0"]');await pg.waitForTimeout(200);s=await S();T('Marker erneut an derselben Stelle: wieder entfernt',s.decks[0].marks.length===1,s.decks[0].marks);
await pg.click('[data-dj=mset][data-d="0"]');await seek(0,5);await pg.click('[data-dj=mset][data-d="0"]');await pg.waitForTimeout(200);
await pg.evaluate(k=>{const m=WaveSeek.marksOf(k);m.forEach(t=>WaveSeek.markAt(k,t))},key);s=await S();T('Aufräumen: keine Marker mehr',s.decks[0].marks.length===0,s.decks[0].marks);
/* ---- Automix ---- */
await pg.evaluate(()=>DjLight._ax(3));
T('Automix standardmäßig aus',s.auto===false);
await pg.click('[data-dj=auto]');await pg.waitForTimeout(200);s=await S();T('Automix-Schalter: an, Knopf hervorgehoben',s.auto===true&&(await pg.evaluate(()=>document.querySelector('.dj-chip').getAttribute('aria-pressed')))==='true');
/* Deck B leeren: neu starten mit nur A geladen */
await pg.evaluate(()=>DjLight.close());await pg.waitForTimeout(200);await pg.evaluate(()=>Labor.set('dj-light',false));await pg.waitForTimeout(300);await pg.evaluate(()=>Labor.set('dj-light',true));await pg.waitForTimeout(700);await pg.evaluate(()=>DjLight.open());await pg.waitForTimeout(400);
await load(0,0);s=await S();T('Neu geöffnet: nur Deck A geladen, Automix wieder aus',s.decks[1]&&!s.decks[1].id&&s.auto===false,[s.decks[1]&&s.decks[1].id,s.auto]);
await pg.click('[data-dj=auto]');await seek(0,28);await pg.click('[data-dj=pp][data-d="0"]');await pg.waitForTimeout(1500);
s=await S();T('Automix lädt den nächsten Titel der Liste (t2) auf das freie Deck',s.decks[1]&&/t2/i.test(s.decks[1].title),s.decks[1]&&s.decks[1].title);
await seek(0,36.5);
let mixSeen=false,midGain=null;for(let k=0;k<30;k++){await pg.waitForTimeout(200);s=await S();if(s.mixing){mixSeen=true;if(s.fade>300&&s.fade<700&&!midGain)midGain=s.decks.map(d=>d.gain);}if(mixSeen&&!s.mixing)break}
T('Automix startet selbst: Deck B läuft los und der Regler wandert',mixSeen,s.fade);
T('Mitten im Übergang laufen beide hörbar (Pegel beider > 0,3)',midGain&&midGain[0]>0.3&&midGain[1]>0.3,midGain);
await pg.waitForTimeout(500);s=await S();
T('Danach: Regler bei B, Deck A pausiert und zurückgesetzt, B läuft weiter',s.fade===1000&&!s.decks[0].playing&&s.decks[0].t<0.6&&s.decks[1].playing,[s.fade,s.decks[0].playing,s.decks[0].t,s.decks[1].playing]);
await pg.waitForTimeout(1200);s=await S();T('Deck A hat den übernächsten Titel (t3) geladen',/t3/i.test(s.decks[0].title),s.decks[0].title);
/* Regler anfassen bricht den Übergang ab */
await pg.evaluate(()=>{const f=document.getElementById('dj-fader');f.value=1000;f.dispatchEvent(new Event('input',{bubbles:true}))});
await seek(1,36.5);let m2=false;for(let k=0;k<12;k++){await pg.waitForTimeout(200);s=await S();if(s.mixing){m2=true;break}}
T('Zweiter Übergang (B → A) startet ebenfalls',m2,s);
await pg.evaluate(()=>{const f=document.getElementById('dj-fader');f.value=700;f.dispatchEvent(new Event('input',{bubbles:true}))});await pg.waitForTimeout(300);s=await S();
T('Regler anfassen bricht den Automix-Übergang ab',!s.mixing&&Math.abs(s.fade-700)<5,[s.mixing,s.fade]);
/* Automix aus: kein Übergang */
await pg.click('[data-dj=auto]');await pg.evaluate(()=>{const f=document.getElementById('dj-fader');f.value=1000;f.dispatchEvent(new Event('input',{bubbles:true}))});await seek(1,36.5);await pg.waitForTimeout(1500);s=await S();
T('Automix aus: kein selbständiger Übergang',!s.mixing&&s.auto===false,[s.mixing,s.auto]);
/* ---- Layout ---- */
await pg.screenshot({path:`${WORK}/_shots/dj_mix_hoch.png`});
const pv=await pg.evaluate(()=>{const d=document.querySelector('.dj-decks');return {sh:d.scrollHeight,ch:d.clientHeight}});console.log('  Hochformat 393×852: Decks-Bereich scrollHeight',pv.sh,'clientHeight',pv.ch);
await pg.setViewportSize({width:852,height:393});await pg.waitForTimeout(500);
const ls=await pg.evaluate(()=>{const a=document.querySelector('.dj-deck[data-d="0"]').getBoundingClientRect(),m=document.querySelector('.dj-mix').getBoundingClientRect(),w=document.querySelector('.dj-deck[data-d="0"] .dj-wave').getBoundingClientRect(),mk=document.querySelector('.dj-deck[data-d="0"] .dj-mk').getBoundingClientRect(),d=document.querySelector('.dj-decks');return {deckBottom:Math.round(a.bottom),mixTop:Math.round(m.top),mixBottom:Math.round(m.bottom),mkBottom:Math.round(mk.bottom),waveH:Math.round(w.height),vh:innerHeight,sh:d.scrollHeight,ch:d.clientHeight}});
T('Querformat 852×393: Markerzeile liegt im Deck, Regler sichtbar, nichts ragt heraus, kein Scrollen nötig',ls.mkBottom<=ls.deckBottom+1&&ls.deckBottom<=ls.mixTop&&ls.mixBottom<=ls.vh&&ls.sh<=ls.ch+1&&ls.waveH>=34,ls);
await pg.screenshot({path:`${WORK}/_shots/dj_mix_quer.png`});
await pg.setViewportSize({width:448,height:990});await pg.waitForTimeout(500);
const pp=await pg.evaluate(()=>{const d=document.querySelector('.dj-decks');return {sh:d.scrollHeight,ch:d.clientHeight}});T('Hochformat 448×990 (Pixel 8 Pro): kein Scrollen nötig',pp.sh<=pp.ch+1,pp);
await pg.screenshot({path:`${WORK}/_shots/dj_mix_pixel.png`});
/* Labor aus: Automix und Marker-UI weg, Nudge zurückgesetzt */
await pg.evaluate(()=>Labor.set('dj-light',false));await pg.waitForTimeout(600);
T('Labor aus: Bildschirm zu, Automix aus',(await pg.evaluate(()=>!document.getElementById('dj-root')&&DjLight.state().auto===false&&DjLight.state().mixing===false)));
T('Keine JS-Fehler',errs.length===0,errs);
console.log(`\n${ok} ok / ${bad} fail`);await b.close();srv.close();process.exit(bad?1:0)})();
