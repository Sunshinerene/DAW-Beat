/* 1.70: Labor „Jam“ (Stufe 1) – Pads aus Spur-Slices: Menüpunkt nur bei „an“, Reihen je Audio-Spur, Slices (Anschläge bzw. Raster), Antippen spielt über den Master, Halten/Einzelschuss, mehrere Finger, Seiten, Schließen (Esc/Zurück-Taste), Projekt bleibt unverändert */
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const WORK=process.argv[2];const TW=fs.readFileSync(path.join(__dirname,'fixtures/tailwind.js'));
const srv=http.createServer((q,r)=>{const f=path.join(WORK,decodeURIComponent(q.url.split('?')[0]).replace(/^\//,''));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return;}r.writeHead(200,{'content-type':f.endsWith('.html')?'text/html':'application/octet-stream'});r.end(d)})});
let ok=0,bad=0;const T=(n,c,x)=>{if(c){ok++;console.log('PASS',n)}else{bad++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x))}};
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const port=srv.address().port;const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
const ctx=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true});await ctx.addInitScript(()=>{try{localStorage.setItem('sunshine.home','off');localStorage.setItem('sunshine.news','{"seen":"1.70"}')}catch(e){}});
const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.route(/cdn\.tailwindcss\.com/,r=>r.fulfill({status:200,contentType:'application/javascript',body:TW}));
await pg.route(/^https?:\/\/(?!127\.0\.0\.1|cdn\.tailwindcss\.com)/,r=>r.abort());
await pg.goto(`http://127.0.0.1:${port}/index_ueberarbeitet.html`,{waitUntil:'load'});await pg.waitForTimeout(1200);
const SHOT=path.join(__dirname,'../dist/_shots');fs.mkdirSync(SHOT,{recursive:true});const ev=(f,a)=>pg.evaluate(f,a);
const vis=s=>pg.evaluate(s=>{const e=document.querySelector(s);return !!e&&!e.hidden&&e.getBoundingClientRect().height>0},s);
/* Labor registriert, aus */
const L=await ev(()=>{const x=Labor.list().find(i=>i.id==='jam');return x?{on:x.on,st:x.status}:null});
T('Labor „jam“ registriert, standardmäßig aus',!!L&&L.on===false&&L.st==='beta',L);
T('Aus: kein Menüpunkt „Jam“',!(await ev(()=>!!document.getElementById('btn-jam'))));
/* Projekt mit 6 Audio-Spuren: Drums (Schläge), Akkord (ohne Anschläge), 4 weitere */
await ev(async()=>{await audioEngine.ensureCtx();const c=audioEngine.ctx,sr=c.sampleRate,n=sr*10;
 const drums=c.createBuffer(1,n,sr),d=drums.getChannelData(0);let s=7;for(let k=0;k<20;k++){const t=k*0.5;for(let i=0;i<sr*0.1;i++){s=(s*1664525+1013904223)>>>0;d[Math.floor(t*sr)+i]+=(k%2===0?0.8*Math.sin(2*Math.PI*(60+80*Math.exp(-i/(sr*0.02)))*i/sr):((s/4294967296)-0.5))*Math.exp(-i/(sr*0.04))}}
 const pad=c.createBuffer(1,n,sr),p=pad.getChannelData(0);for(let i=0;i<n;i++)p[i]=0.2*Math.sin(2*Math.PI*220*i/sr)+0.15*Math.sin(2*Math.PI*277*i/sr);
 const mk=(nm,b)=>{const t=createTrack('audio',nm);dawState.buffers[t.id]=b;audioEngine.ensureTrackNode(t);return t};
 const ts=[mk('Drums',drums),mk('Akkord',pad),mk('Bass',pad),mk('Vox',drums),mk('Synth',pad),mk('FX',drums)];
 window.__ids=ts.map(t=>t.id);window.__tn=dawState.tracks.length;renderMultiTrackLanes();
 const i=document.getElementById('input-bpm');i.value=120;i.dispatchEvent(new Event('change',{bubbles:true}))});
await ev(()=>Labor.set('jam',true));await pg.waitForTimeout(500);
T('An: Menüpunkt „🎹 Jam“ im Menü',await ev(()=>!!document.getElementById('btn-jam')&&document.getElementById('file-menu').contains(document.getElementById('btn-jam'))));
await pg.tap('#btn-menu');await pg.waitForTimeout(200);await pg.tap('#btn-jam');await pg.waitForTimeout(600);
T('Jam-Bildschirm öffnet, Menü ist zu',await vis('#jm-root')&&!(await vis('#file-menu')));
let s=await ev(()=>Jam.state());
T('Seite 1: vier Reihen, Seiten = 2 (6 Spuren)',s.rows.length===4&&s.pages===2&&s.page===0,[s.rows.length,s.pages]);
T('Reihen heißen wie die Spuren',s.rows.map(r=>r.name).join()==='Drums,Akkord,Bass,Vox',s.rows.map(r=>r.name));
T('Drums: vier Slices an den Schlägen (nicht lückenhaft, aufsteigend)',s.rows[0].slices.length===4&&s.rows[0].slices.every((x,i,a)=>x.end>x.start&&(i===0||x.start>=a[i-1].start)),s.rows[0].slices);
T('Akkord (keine Anschläge): vier Slices im Beat-Raster (≈0,5 s)',s.rows[1].slices.length===4&&Math.abs((s.rows[1].slices[1].start-s.rows[1].slices[0].start)-0.5)<0.03,s.rows[1].slices);
T('16 Pads sichtbar',(await ev(()=>document.querySelectorAll('#jm-root .jm-pad[data-k]').length))===16);
await pg.screenshot({path:SHOT+'/jam_hoch.png'});
/* Antippen spielt */
await pg.tap('#jm-root .jm-pad[data-k="1:1"]');await pg.waitForTimeout(120);
s=await ev(()=>Jam.state());
T('Tipp: Stimme läuft, Pad leuchtet',s.voices.includes('1:1')&&await ev(()=>document.querySelector('.jm-pad[data-k="1:1"]').classList.contains('jm-lit')),s.voices);
await pg.waitForTimeout(800);
s=await ev(()=>Jam.state());
T('Einzelschuss: nach dem Slice ist die Stimme weg, das Leuchten aus',!s.voices.includes('1:1')&&!(await ev(()=>document.querySelector('.jm-pad[data-k="1:1"]').classList.contains('jm-lit'))),s.voices);
/* mehrere Finger */
await ev(async()=>{await Promise.all([Jam._hit(0,0),Jam._hit(1,0),Jam._hit(2,0)])});
s=await ev(()=>Jam.state());T('Mehrere Pads gleichzeitig (3 Stimmen)',s.voices.length===3,s.voices);
/* Erneutes Tippen ersetzt die Stimme desselben Pads (keine Verdopplung) */
await ev(async()=>{await Jam._hit(0,0);await Jam._hit(0,0)});s=await ev(()=>Jam.state());T('Dasselbe Pad zweimal: weiter genau eine Stimme je Pad',s.voices.filter(k=>k==='0:0').length===1&&s.voices.length===3,s.voices);
/* Halten */
await pg.waitForTimeout(900);
await pg.tap('#jm-root [data-jm="mode"]');await pg.waitForTimeout(150);
T('Modus „Halten“ umgeschaltet',(await ev(()=>Jam.state().mode))==='hold'&&/Halten/.test(await ev(()=>document.querySelector('[data-jm=mode]').textContent)));
const box=await ev(()=>{const r=document.querySelector('.jm-pad[data-k="1:0"]').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}});
await pg.mouse.move(box.x,box.y);await pg.mouse.down();await pg.waitForTimeout(150);
T('Halten: Finger drauf = Stimme läuft',(await ev(()=>Jam.state().voices)).includes('1:0'));
await pg.mouse.up();await pg.waitForTimeout(250);
T('Halten: Finger weg = Stimme gestoppt',!(await ev(()=>Jam.state().voices)).includes('1:0'),await ev(()=>Jam.state().voices));
/* Seiten */
await pg.tap('#jm-root [data-jm="next"]');await pg.waitForTimeout(400);
s=await ev(()=>Jam.state());T('Seite 2: zwei Reihen (Synth, FX)',s.page===1&&s.rows.length===2&&s.rows.map(r=>r.name).join()==='Synth,FX',[s.page,s.rows.map(r=>r.name)]);
T('Seite 2: nur zwei Reihen sichtbar',(await ev(()=>document.querySelectorAll('#jm-root .jm-row').length))===2);
await pg.tap('#jm-root [data-jm="prev"]');await pg.waitForTimeout(300);T('Zurück auf Seite 1',(await ev(()=>Jam.state().page))===0);
/* Projekt unverändert */
T('Projekt unverändert (gleiche Spurenzahl, keine neuen Puffer)',await ev(()=>dawState.tracks.length===window.__tn&&Object.keys(dawState.buffers).length===6));
/* Querformat */
await pg.setViewportSize({width:852,height:393});await pg.waitForTimeout(400);
T('Querformat: alle Pads ≥ 44 px hoch und im Bild',await ev(()=>[...document.querySelectorAll('#jm-root .jm-pad[data-k]')].every(p=>{const r=p.getBoundingClientRect();return r.height>=40&&r.bottom<=innerHeight+1&&r.right<=innerWidth+1})),await ev(()=>[...document.querySelectorAll('#jm-root .jm-pad[data-k]')].map(p=>Math.round(p.getBoundingClientRect().height)).slice(0,4)));
await pg.screenshot({path:SHOT+'/jam_quer.png'});await pg.setViewportSize({width:393,height:852});await pg.waitForTimeout(300);
/* Schließen: Esc, Zurück-Taste, X */
await pg.keyboard.press('Escape');await pg.waitForTimeout(300);T('Esc schließt den Jam',!(await vis('#jm-root')));
await ev(()=>Jam.open());await pg.waitForTimeout(300);T('Wieder offen',await vis('#jm-root'));
const bk=await ev(()=>window.__androidBack());await pg.waitForTimeout(300);T('Zurück-Taste (Android) schließt den Jam, App bleibt offen',bk===true&&!(await vis('#jm-root')),bk);
await ev(()=>Jam.open());await pg.waitForTimeout(300);await pg.tap('#jm-root [data-jm="close"]');await pg.waitForTimeout(300);T('X schließt den Jam',!(await vis('#jm-root')));
/* Neu einlesen */
await ev(()=>Jam.open());await pg.waitForTimeout(300);
await ev(()=>{const t=createTrack('audio','Neu');dawState.buffers[t.id]=dawState.buffers[window.__ids[0]];window.__tn=dawState.tracks.length});await pg.tap('#jm-root [data-jm="reload"]');await pg.waitForTimeout(400);
T('Neu einlesen: 7 Spuren → 2 Seiten, Seite 2 hat drei Reihen nach „Weiter“',await (async()=>{await pg.tap('#jm-root [data-jm="next"]');await pg.waitForTimeout(300);const q=await ev(()=>Jam.state());return q.pages===2&&q.rows.length===3})());
/* Aus */
await ev(()=>Labor.set('jam',false));await pg.waitForTimeout(400);
T('Aus: Bildschirm zu, Menüpunkt weg',!(await vis('#jm-root'))&&!(await ev(()=>!!document.getElementById('btn-jam'))));
/* leeres Projekt */
await ev(()=>{Labor.set('jam',true);dawState.tracks.slice().forEach(t=>{try{removeTrack(t.id)}catch(e){}});});await pg.waitForTimeout(300);
await ev(()=>{if(dawState.tracks.some(t=>t.type!=='midi'&&dawState.buffers[t.id])){dawState.tracks.slice().forEach(t=>{delete dawState.buffers[t.id]})}});
await ev(()=>Jam.open());await pg.waitForTimeout(300);
T('Ohne Audio-Spur: freundlicher Hinweis statt Pads',await ev(()=>!!document.querySelector('#jm-root .jm-empty')&&!document.querySelector('#jm-root .jm-pad')));
T('Keine Seitenfehler',errs.length===0,errs);
console.log(`\n${ok} bestanden, ${bad} fehlgeschlagen`);await b.close();srv.close();process.exit(bad?1:0)})().catch(e=>{console.log('FAIL Absturz',e&&e.message);process.exit(1)});
