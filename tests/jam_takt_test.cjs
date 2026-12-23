/* 1.78: Jam auf ganzen Takten – Tempo/Eins aus den Spuren (Projekt-Tempo ist gerundet), erster Pad sofort, weitere auf der Eins und in Phase, Gleichlauf am echten Ton (Auslöschung), Rückblick ab der Eins, Pad-Anzeige, Einstellungen */
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');
const D=path.resolve(process.argv[2]||'dist'),U='file://'+D+'/index_ueberarbeitet.html',SHOT=D+'/_shots';fs.mkdirSync(SHOT,{recursive:true});let ok=0,bad=0;
const T=(n,c,x)=>{c?ok++:bad++;console.log((c?'PASS ':'FAIL ')+n+(c?'':'  '+JSON.stringify(x)))};
/* Testsong mit bekanntem Tempo und bekannter erster Eins; „Spiegel“ ist das umgepolte Schlagzeug: laufen beide im Gleichschritt, ist nichts zu hören */
const song=async([BPM,OFF,DUR,PROJ])=>{await audioEngine.ensureCtx();const c=audioEngine.ctx,sr=c.sampleRate,n=Math.round(DUR*sr),per=60/BPM;let s=7;const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296-.5};
 const B=f=>{const b=c.createBuffer(1,n,sr);f(b.getChannelData(0));return b},add=(d,t,len,f)=>{const a=Math.round(t*sr),m=Math.round(len*sr);for(let i=0;i<m&&a+i<n;i++)if(a+i>=0)d[a+i]+=f(i/sr)},nb=Math.floor((DUR-OFF)/per);
 const dr=B(d=>{for(let k=0;k<nb;k++){const t=OFF+k*per,q=k%4;if(q===0||q===2)add(d,t,.16,x=>(q===0?.8:.55)*Math.sin(2*Math.PI*(50*x+4*(1-Math.exp(-x*40))))*Math.exp(-x*18));if(q===1||q===3)add(d,t,.12,x=>.5*rnd()*Math.exp(-x*30));add(d,t+per/2,.04,x=>.15*rnd()*Math.exp(-x*80))}});
 const mir=B(d=>{const a=dr.getChannelData(0);for(let i=0;i<n;i++)d[i]=-a[i]});
 const vox=B(d=>{for(let b=8;b<nb/4;b++){if(b%8>5)continue;for(let k=0;k<3;k++)add(d,OFF+(b*4+k)*per,per*.8,x=>.35*Math.sin(2*Math.PI*(330+40*k)*x)*Math.sin(Math.PI*Math.min(1,x/(per*.8))))}});
 dawState.tracks.slice().forEach(t=>{delete dawState.buffers[t.id]});
 [['Drums',dr],['Spiegel',mir],['Vocals',vox]].forEach(([nm,b])=>{const t=createTrack('audio',nm);dawState.buffers[t.id]=b;audioEngine.ensureTrackNode(t)});
 const e=document.getElementById('input-bpm');e.value=PROJ;e.dispatchEvent(new Event('change',{bubbles:true}));return per};
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
const mk=async a=>{const cx=await b.newContext({viewport:{width:915,height:412},hasTouch:true});await cx.addInitScript(()=>{try{localStorage.setItem('sunshine.home','off');localStorage.setItem('sunshine.news','{"seen":"9.99"}');localStorage.setItem('sunshine.labor','{"on":{"jam":true}}')}catch(e){}});const p=await cx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.goto(U);await p.waitForFunction(()=>window.Jam&&window.StudioAI);await p.waitForTimeout(900);p.per=await p.evaluate(song,a);await p.evaluate(()=>Jam.open());await p.waitForFunction(()=>Jam.state().open&&!Jam.state().busy);await p.waitForTimeout(150);return p};
/* ---- Raster aus den Spuren ---- */
for(const a of [[143.62,.37,120,144],[92.41,0,100,92]]){const p=await mk(a),s=await p.evaluate(()=>Jam.state()),bar=4*p.per;
 T(a[0]+' BPM (Projekt '+a[3]+'): Tempo auf 0,02 BPM genau gemessen',!!s.tempo&&s.tempo.steady&&Math.abs(60/s.tempo.per-a[0])<.02,s.tempo);
 const err=s.rows.flatMap(r=>r.slices.map(x=>{const k=(x.start-a[1])/bar;return (k-Math.round(k))*bar*1000}));
 T(a[0]+' BPM: alle Pads beginnen auf der Eins, auch hinten im Song (−12 … +3 ms), je Pad genau 2 Takte',s.rows.length===3&&s.rows.every(r=>r.slices.length===4&&r.slices.every(x=>x.bars===2))&&err.every(e=>e>-12&&e<3),err.map(e=>+e.toFixed(1)));
 T(a[0]+' BPM: Pads an Phrasen (Takt 1, 5, 9 …), über den Song verteilt; Gesang überspringt die stille Einleitung',s.rows.every(r=>r.slices.every((x,i)=>x.bar%4===1&&(!i||x.bar>r.slices[i-1].bar)))&&s.rows[2].slices[0].bar>=9&&(a[1]>0||s.rows[0].slices.every(x=>x.start>=0)),s.rows.map(r=>r.slices.map(x=>x.bar)));
 await p.context().close()}
/* ---- Spielen ---- */
const p=await mk([143.62,.37,120,144]),bar=4*p.per,ev=(f,a)=>p.evaluate(f,a);
T('Standard: Dauer, 2 Takte, Start automatisch',await ev(()=>{const s=Jam.state();return s.mode==='dauer'&&s.len===2&&s.q==='auto'}));
await p.waitForTimeout(530);
let r=await ev(async()=>{const c=audioEngine.ctx,t=c.currentTime;await Jam._latch(0,1);const s=Jam.state();return{d:s.latched[0].t0-t,off:s.latched[0].off,same:s.clockT0===s.latched[0].t0,len:s.latched[0].len}});
T('Erster Pad startet sofort (< 40 ms) und setzt die Eins',r.d<.04&&r.off===0&&r.same,r);
await p.waitForTimeout(bar*400);
r=await ev(async()=>{const c=audioEngine.ctx,t=c.currentTime;await Jam._latch(1,1);const s=Jam.state(),l=s.latched.find(x=>x.id!==s.latched[0].id)||s.latched[1];await new Promise(r=>setTimeout(r,60));return{wait:l.t0-t,k:(l.t0-s.clockT0)/(4*s.beat),off:l.off,len:l.len,len0:s.latched[0].len,cls:document.querySelector('.jm-pad[data-k="1:1"]').className}});
T('Zweiter Pad wartet auf die nächste Eins (Pad zeigt „wartet“)',r.wait>.05&&Math.abs(r.k-1)<.0005&&/jm-wait/.test(r.cls),r);
T('Er steigt mitten in der Schleife an der richtigen Stelle ein (Takt 2), Länge exakt gleich',Math.abs(r.off-bar)<.001&&r.len===r.len0&&Math.abs(r.len-2*bar)<.0005,r);
await p.waitForTimeout(bar*1000*1.1);T('Danach leuchtet er und zeigt den Fortschritt',await ev(async()=>{const e=document.querySelector('.jm-pad[data-k="1:1"]'),g=()=>+/scaleX\(([\d.]+)/.exec(e.querySelector('.jm-pr').style.transform)[1],a=g();await new Promise(r=>setTimeout(r,250));const z=g();return e.classList.contains('jm-on')&&!e.classList.contains('jm-wait')&&a!==z}));
await p.screenshot({path:SHOT+'/jam_takt.png'});
/* Gleichlauf am echten Ton: Schlagzeug + umgepoltes Schlagzeug müssen sich auslöschen, auch nach vielen Runden */
await p.waitForTimeout(bar*4000);
r=await ev(()=>{Jam._capture();const x=Jam._revSel(true),d=x.data;let m=0;for(let i=Math.round(d.length*.5);i<d.length;i++)m=Math.max(m,Math.abs(d[i]));return{rest:m,n:d.length}});
T('Gleichlauf: beide Schleifen liegen auf die Probe genau übereinander (Rest < 0,002)',r.rest<.002,r);
/* Beenden, Zurücknehmen, Ablösen */
r=await ev(async()=>{const c=audioEngine.ctx;const a=await Jam._latch(1,1),s=Jam.state();await new Promise(r=>setTimeout(r,50));const cl=document.querySelector('.jm-pad[data-k="1:1"]').className;return{a,n:s.latched.length,t:s.tails.length,cl}});
T('Nochmal antippen: endet auf der nächsten Eins (Pad zeigt „endet“)',r.a==='stop'&&r.n===1&&r.t===1&&/jm-end/.test(r.cl),r);
await p.waitForTimeout(bar*1000+150);T('… und ist danach aus',await ev(()=>!/jm-on|jm-end|jm-wait/.test(document.querySelector('.jm-pad[data-k="1:1"]').className)&&Jam.state().tails.length===0));
r=await ev(async()=>{let g=0;while(g++<200){const s=Jam.state(),b=4*s.beat;if(((audioEngine.ctx.currentTime-s.clockT0)%b)<b*.6)break;await new Promise(r=>setTimeout(r,20))}await Jam._latch(2,0);await new Promise(r=>setTimeout(r,60));const a=await Jam._latch(2,0);return{a,n:Jam.state().latched.length}});
T('Wartenden Pad nochmal antippen: sofort zurückgenommen',r.a==='stop'&&r.n===1,r);
r=await ev(async()=>{await Jam._latch(0,2);const s=Jam.state();return{n:s.latched.length,c:s.latched[0].c,t:s.tails.length,k:(s.latched[0].t0-s.clockT0)/(4*s.beat)}});
T('Anderer Pad derselben Spur löst auf der Eins ab',r.n===1&&r.c===2&&r.t===1&&Math.abs(r.k-Math.round(r.k))<.0005,r);
/* Rückblick beginnt auf der Eins */
await p.waitForTimeout(bar*4600);await ev(()=>document.querySelector('[data-jm=rev]').click());await ev(()=>document.querySelector('[data-jm=revbars][data-b="2"]').click());await p.waitForTimeout(200);
r=await ev(()=>{const x=Jam._revSel(true),d=x.data,sr=audioEngine.ctx.sampleRate;let i=0;while(i<d.length&&Math.abs(d[i])<.05)i++;return{eins:x.eins,ms:i/sr*1000,dur:x.dur,lbl:document.querySelector('[data-jm=revrot]').textContent}});
T('Rückblick: genau 2 Takte, beginnt auf der Eins (Schlag in den ersten 20 ms)',r.eins===true&&Math.abs(r.dur-2*bar)<.002&&r.ms<20&&r.lbl==='Auf der Eins',r);
/* Fenster und Tasten */
await p.keyboard.press('Escape');await p.waitForTimeout(150);T('Esc schließt zuerst das Fenster, der Jam läuft weiter',await ev(()=>Jam.state().open&&!Jam.state().revOpen&&Jam.state().latched.length===1));
await p.tap('#jm-root .jm-more');await p.waitForTimeout(150);
T('Einstellungen: nennt gemessenes und Projekt-Tempo',/143,6 BPM \(Projekt: 144\)/.test(await ev(()=>document.querySelector('.jm-set').textContent)));
T('Kopfzeile: nur noch Betriebsart, Stopp, Rückblick, Einstellungen (und Zurück)',await ev(()=>[...document.querySelectorAll('.jm-h button')].map(x=>x.dataset.jm).join())==='close,mode,mode,mode,stopall,rev,set');
await p.screenshot({path:SHOT+'/jam_einstellungen.png'});
await p.tap('#jm-root [data-jm=len][data-l="4"]');await p.waitForTimeout(200);r=await ev(()=>{const s=Jam.state();return{b:s.rows[0].slices.map(x=>x.bars),run:s.latched.length}});
T('Pad-Inhalt 4 Takte: neue Ausschnitte, laufende Schleife bleibt an',r.b.every(x=>x===4)&&r.run===1,r);
r=await ev(async()=>{await Jam._latch(1,0);const s=Jam.state();return s.latched.map(x=>x.len)});T('4-Takt- und 2-Takt-Schleife passen zusammen (genau doppelt)',Math.abs(Math.max(...r)/Math.min(...r)-2)<1e-4,r);
const s0=await ev(()=>Jam.state().rows[0].slices[1].start);await ev(()=>document.querySelector('[data-jm=shift][data-n="1"]').click());await p.waitForTimeout(200);r=await ev(()=>({s:Jam.state().rows[0].slices[1].start,n:Jam.state().latched.length}));
T('Eins verschieben: Pads beginnen einen Schlag später, Schleifen sind aus',Math.abs(((r.s-s0)%bar+bar)%bar-p.per)<.001&&r.n===0,[r,s0]);
await ev(()=>document.querySelector('[data-jm=shift][data-n="0"]').click());await ev(()=>document.querySelector('[data-jm=view][data-v="flaeche"]').click());await p.waitForTimeout(200);
T('Fläche nutzt dieselben Takt-Ausschnitte',await ev(()=>/ab \d:\d\d/.test(document.querySelector('.jm-col small').textContent)&&document.querySelectorAll('.jm-col').length===4));
r=await ev(async()=>{const c=audioEngine.ctx,t=c.currentTime;await Jam._fstart('x',0,0);const v=Jam.state().fvoices[0];Jam._fstop('x',.01);return v.t0-t});T('Fläche startet ohne Warten',r<.04,r);
await ev(()=>Jam.close());await ev(()=>Jam.open());await p.waitForTimeout(150);T('Einstellungen bleiben gemerkt (Fläche, 4 Takte), Wiederöffnen ohne neues Messen',await ev(()=>{const s=Jam.state();return s.view==='flaeche'&&s.len===4&&!s.busy&&!!s.tempo}));
/* Hochformat */
await ev(()=>{document.querySelector('.jm-more').click();document.querySelector('[data-jm=view][data-v="pads"]').click()});await p.setViewportSize({width:360,height:780});await p.waitForTimeout(250);
T('Hochformat 360 px: alles im Bild, Tasten ≥ 38 px, Pads ≥ 44 px',await ev(()=>{const W=innerWidth+1,q=s=>[...document.querySelectorAll(s)].map(e=>e.getBoundingClientRect());return q('.jm-h button').every(r=>r.right<=W&&r.height>=38)&&q('.jm-pad').every(r=>r.right<=W&&r.width>=44&&r.height>=44)}),await ev(()=>[...document.querySelectorAll('.jm-h button')].map(e=>{const r=e.getBoundingClientRect();return[e.dataset.jm,Math.round(r.right),Math.round(r.height)]})));
await p.screenshot({path:SHOT+'/jam_takt_hoch.png'});T('Keine Seitenfehler',p.errs.length===0,p.errs);
/* ---- kein klarer Schlag → Projekt-Tempo ---- */
await ev(async()=>{Jam.close();const c=audioEngine.ctx,n=c.sampleRate*30,bf=c.createBuffer(1,n,c.sampleRate),d=bf.getChannelData(0);for(let i=0;i<n;i++)d[i]=.2*Math.sin(2*Math.PI*220*i/c.sampleRate);dawState.tracks.forEach(t=>{if(dawState.buffers[t.id])dawState.buffers[t.id]=bf});Jam.open()});await p.waitForFunction(()=>!Jam.state().busy);
r=await ev(()=>{const s=Jam.state();return{t:s.tempo,beat:s.beat,n:s.rows[0].slices.length,l:s.rows[0].slices[0].end-s.rows[0].slices[0].start}});
T('Dauerton ohne Schlag: Projekt-Tempo gilt, Pads sind trotzdem ganze Takte',Math.abs(r.beat-60/144)<.006&&r.n===4&&Math.abs(r.l-16*r.beat)<.01,r);
await b.close();console.log(`\n${ok} ok / ${bad} fail`);process.exit(bad?1:0)})().catch(e=>{console.log('FAIL Absturz',e&&e.message);process.exit(1)});
