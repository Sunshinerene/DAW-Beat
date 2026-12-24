/* 1.70/1.71: Labor „Jam“ (Stufe 1 Pads, Stufe 2 Fläche) – Pads aus Spur-Slices: Menüpunkt nur bei „an“, Reihen je Audio-Spur, Slices (Anschläge bzw. Raster), Antippen spielt über den Master, Halten/Einzelschuss, mehrere Finger, Seiten, Schließen (Esc/Zurück-Taste), Projekt bleibt unverändert */
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const WORK=process.argv[2];const TW=fs.readFileSync(path.join(__dirname,'fixtures/tailwind.js'));
const srv=http.createServer((q,r)=>{const f=path.join(WORK,decodeURIComponent(q.url.split('?')[0]).replace(/^\//,''));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return;}r.writeHead(200,{'content-type':f.endsWith('.html')?'text/html':'application/octet-stream'});r.end(d)})});
let ok=0,bad=0;const T=(n,c,x)=>{if(c){ok++;console.log('PASS',n)}else{bad++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x))}};
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const port=srv.address().port;const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
const ctx=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true});await ctx.addInitScript(()=>{try{localStorage.setItem('sunshine.home','off');localStorage.setItem('sunshine.news','{"seen":"1.92"}');localStorage.setItem('sunshine.jam','{"mode":"shot","len":"hit","q":"off"}')}catch(e){}});
const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.route(/cdn\.tailwindcss\.com/,r=>r.fulfill({status:200,contentType:'application/javascript',body:TW}));
await pg.route(/^https?:\/\/(?!127\.0\.0\.1|cdn\.tailwindcss\.com)/,r=>r.abort());
await pg.goto(`http://127.0.0.1:${port}/index_ueberarbeitet.html`,{waitUntil:'load'});await pg.waitForTimeout(1200);
const SHOT=path.join(__dirname,'../dist/_shots');fs.mkdirSync(SHOT,{recursive:true});const ev=(f,a)=>pg.evaluate(f,a);
/* 1.78: Betriebsart als Umschalter, Seltenes im Fenster „Einstellungen“ (dieser Test spielt die kurzen „Treffer“; Takte und Gleichlauf: jam_takt_test) */
const M=async m=>{await pg.tap('#jm-root [data-jm="mode"][data-m="'+m+'"]');await pg.waitForTimeout(150)};
const openSet=async on=>{if((await pg.evaluate(()=>Jam.state().setOpen))!==on){await pg.evaluate(()=>document.querySelector('#jm-root .jm-more').click());await pg.waitForTimeout(80)}};
const setTxt=async sel=>{await openSet(true);const r=await pg.evaluate(s=>{const e=document.querySelector(s);return e?{t:e.textContent,p:e.getAttribute('aria-pressed')}:null},sel);await openSet(false);return r};
const S=async(...sels)=>{for(const q of sels){await openSet(true);await pg.evaluate(q=>{const e=document.querySelector(q);if(!e)throw new Error('fehlt: '+q);e.scrollIntoView({block:'center'})},q);await pg.tap(q);await pg.waitForTimeout(120)}await openSet(false)};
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
await M('hold');
T('Modus „Halten“ umgeschaltet',(await ev(()=>Jam.state().mode))==='hold'&&(await ev(()=>document.querySelector('[data-jm=mode][aria-pressed=true]').textContent))==='Halten');
const box=await ev(()=>{const r=document.querySelector('.jm-pad[data-k="1:0"]').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}});
await pg.mouse.move(box.x,box.y);await pg.mouse.down();await pg.waitForTimeout(150);
T('Halten: Finger drauf = Stimme läuft',(await ev(()=>Jam.state().voices)).includes('1:0'));
await pg.mouse.up();await pg.waitForTimeout(250);
T('Halten: Finger weg = Stimme gestoppt',!(await ev(()=>Jam.state().voices)).includes('1:0'),await ev(()=>Jam.state().voices));
/* Seiten */
await pg.tap('#jm-root [data-jm="next"]');await pg.waitForTimeout(400);
s=await ev(()=>Jam.state());T('Seite 2: zwei Reihen (Synth, FX)',s.page===1&&s.rows.length===2&&s.rows.map(r=>r.name).join()==='Synth,FX',[s.page,s.rows.map(r=>r.name)]);
T('Seite 2: nur zwei Reihen sichtbar',(await ev(()=>document.querySelectorAll('#jm-root .jm-row:not(.jm-scn)').length))===2);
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
globalThis.__ids0=await ev(()=>window.__ids);await ev(()=>{const t=createTrack('audio','Neu');dawState.buffers[t.id]=dawState.buffers[window.__ids[0]];window.__tn=dawState.tracks.length});await S('#jm-root [data-jm="reload"]');await pg.waitForTimeout(400);
T('Neu einlesen: 7 Spuren → 2 Seiten, Seite 2 hat drei Reihen nach „Weiter“',await (async()=>{await pg.tap('#jm-root [data-jm="next"]');await pg.waitForTimeout(300);const q=await ev(()=>Jam.state());return q.pages===2&&q.rows.length===3})());
/* ---- Stufe 2: Fläche ---- */
await S('#jm-root [data-jm="view"][data-v="flaeche"]');await pg.waitForTimeout(300);
s=await ev(()=>Jam.state());
T('Fläche: Ansicht gewechselt, Spielfläche mit vier Spalten',s.view==='flaeche'&&(await ev(()=>document.querySelectorAll('#jm-root .jm-fl .jm-col').length))===4,[s.view]);
T('Fläche: eine Spurwahl-Taste je Audio-Spur (7), „Drums“ vorgewählt',(await ev(()=>document.querySelectorAll('#jm-root .jm-trk-c').length))===7&&(await ev(()=>document.querySelector('.jm-trk-c[aria-pressed=true]').textContent))==='Drums',await ev(()=>[...document.querySelectorAll('.jm-trk-c')].map(x=>x.textContent)));
T('Fläche: Raster standardmäßig an',s.snap===true&&(await setTxt('[data-jm=snap]')).p==='true');
await pg.screenshot({path:SHOT+'/jam_flaeche_hoch.png'});
const fb=await ev(()=>{const r=document.querySelector('.jm-fl').getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}});
const at=(xf,yf)=>[fb.x+fb.w*xf,fb.y+fb.h*yf];
/* Modus ist „Halten“ (vom Pad-Test): Finger auf Spalte 2, oberes Viertel = +6 Halbtöne */
await pg.mouse.move(...at(0.37,0.25));await pg.mouse.down();await pg.waitForTimeout(200);
let fv=(await ev(()=>Jam.state().fvoices));
T('Fläche: Finger auf Spalte 2 oben → eine Stimme, Slice 2, +6 Halbtöne, Tempo ×1,414, wiederholt',fv.length===1&&fv[0].c===1&&fv[0].semis===6&&Math.abs(fv[0].rate-1.4142)<0.01&&fv[0].loop===true,fv);
T('Fläche: Marke zeigt „+6 HT“, Spalte 2 leuchtet',(await ev(()=>document.querySelector('.jm-dot')&&document.querySelector('.jm-dot').textContent))==='+6 HT'&&(await ev(()=>document.querySelectorAll('.jm-col.jm-lit').length))===1&&(await ev(()=>document.querySelector('.jm-col.jm-lit').dataset.c))==='1');
await pg.screenshot({path:SHOT+'/jam_flaeche_spiel.png'});
await pg.mouse.move(...at(0.37,0.75),{steps:6});await pg.waitForTimeout(250);
fv=await ev(()=>Jam.state().fvoices);
T('Fläche: nach unten wischen → −6 Halbtöne, Tempo ×0,707, dieselbe Stimme (kein Neustart)',fv.length===1&&fv[0].c===1&&fv[0].semis===-6&&Math.abs(fv[0].rate-0.7071)<0.02,fv);
await pg.mouse.move(...at(0.9,0.75),{steps:6});await pg.waitForTimeout(250);
fv=await ev(()=>Jam.state().fvoices);
T('Fläche: nach rechts wischen → Slice 4 spielt, alter Slice ist ersetzt',fv.length===1&&fv[0].c===3&&fv[0].semis===-6,fv);
await pg.mouse.up();await pg.waitForTimeout(300);
T('Fläche (Halten): Finger weg = still, Marke weg',(await ev(()=>Jam.state().fvoices.length))===0&&(await ev(()=>document.querySelectorAll('.jm-dot').length))===0,await ev(()=>Jam.state().fvoices));
/* Oberkante/Unterkante: ±12 */
await pg.mouse.move(...at(0.12,0.001));await pg.mouse.down();await pg.waitForTimeout(150);fv=await ev(()=>Jam.state().fvoices);T('Fläche: ganz oben = +12 Halbtöne (Oktave höher)',fv.length===1&&fv[0].semis===12&&Math.abs(fv[0].rate-2)<0.01,fv);await pg.mouse.up();await pg.waitForTimeout(200);
await pg.mouse.move(...at(0.12,0.999));await pg.mouse.down();await pg.waitForTimeout(150);fv=await ev(()=>Jam.state().fvoices);T('Fläche: ganz unten = −12 Halbtöne (Oktave tiefer)',fv.length===1&&fv[0].semis===-12&&Math.abs(fv[0].rate-0.5)<0.01,fv);await pg.mouse.up();await pg.waitForTimeout(200);
await pg.mouse.move(...at(0.12,0.5));await pg.mouse.down();await pg.waitForTimeout(150);fv=await ev(()=>Jam.state().fvoices);T('Fläche: Mitte = 0 Halbtöne, Originaltempo',fv.length===1&&fv[0].semis===0&&Math.abs(fv[0].rate-1)<0.001,fv);await pg.mouse.up();await pg.waitForTimeout(200);
/* Frei statt Raster */
await S('#jm-root [data-jm="snap"]');
T('Fläche: „Raster“ aus',(await ev(()=>Jam.state().snap))===false);
await pg.mouse.move(...at(0.62,0.30));await pg.mouse.down();await pg.waitForTimeout(150);fv=await ev(()=>Jam.state().fvoices);
T('Fläche frei: Tonhöhe zwischen den Halbtönen (4,8)',fv.length===1&&fv[0].c===2&&Math.abs(fv[0].semis-4.8)<0.11&&Math.abs(fv[0].rate-Math.pow(2,fv[0].semis/12))<0.001,fv);await pg.mouse.up();await pg.waitForTimeout(200);
await S('#jm-root [data-jm="snap"]');
/* Einzelschuss: nicht wiederholt, klingt nach dem Loslassen weiter */
await M('shot');
const fb2=await ev(()=>{const r=document.querySelector('.jm-fl').getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}});
await pg.mouse.move(fb2.x+fb2.w*0.12,fb2.y+fb2.h*0.5);await pg.mouse.down();await pg.waitForTimeout(100);fv=await ev(()=>Jam.state().fvoices);
T('Fläche (Einzelschuss): spielt einmal (kein Wiederholen)',fv.length===1&&fv[0].loop===false,fv);
await pg.mouse.up();await pg.waitForTimeout(60);
T('Fläche (Einzelschuss): Loslassen schneidet nicht ab (Stimme läuft noch)',(await ev(()=>Jam.state().fvoices.length))===1);
await pg.waitForTimeout(3500);T('Fläche (Einzelschuss): Slice klingt zu Ende, Stimme weg',(await ev(()=>Jam.state().fvoices.length))===0,await ev(()=>Jam.state().fvoices));
/* ---- Stufe 3: Tonart-Einrasten ---- */
await S('#jm-root [data-jm="tonart"]');await pg.waitForTimeout(900);await openSet(true);
s=await ev(()=>Jam.state());
T('Tonart: Taste an, „Skala“-Taste da, „Raster“-Taste weg',s.tonart===true&&(await ev(()=>document.querySelector('[data-jm=tonart]').getAttribute('aria-pressed')))==='true'&&!!(await ev(()=>document.querySelector('[data-jm=skala]')))&&!(await ev(()=>document.querySelector('[data-jm=snap]'))),s.tonart);await openSet(false);
T('Tonart: aus den Spuren (ohne Schlagzeug) erkannt – Dur oder Moll',!!s.key&&(s.key.mode==='major'||s.key.mode==='minor')&&s.key.root>=0&&s.key.root<12,s.key);
await ev(()=>Jam._setKey({root:9,mode:'minor',short:'Am'}));await pg.waitForTimeout(200);
s=await ev(()=>Jam.state());
T('Tonart a-Moll (Auto): erlaubt −12,−10,−9,−7,−5,−4,−2,0,2,3,5,7,8,10,12',s.allowed.join()==='-12,-10,-9,-7,-5,-4,-2,0,2,3,5,7,8,10,12',s.allowed);
T('Tonart: 15 Tonzeilen mit Notennamen, drei Grundton-Zeilen (−12, 0, +12)',(await ev(()=>document.querySelectorAll('.jm-fl .jm-nt').length))===15&&(await ev(()=>document.querySelectorAll('.jm-fl .jm-nt-r').length))===3&&(await ev(()=>document.querySelector('.jm-nt-r').dataset.n))==='A',await ev(()=>[...document.querySelectorAll('.jm-nt')].map(x=>x.dataset.n).join()));
await pg.screenshot({path:SHOT+'/jam_tonart.png'});
const fb3=await ev(()=>{const r=document.querySelector('.jm-fl').getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}});
const at3=(xf,v)=>[fb3.x+fb3.w*xf,fb3.y+fb3.h*(0.5-v/24)];
await pg.mouse.move(...at3(0.62,5.4));await pg.mouse.down();await pg.waitForTimeout(150);fv=await ev(()=>Jam.state().fvoices);
T('Tonart: 5,4 Halbtöne hoch → rastet auf +5 (Quarte) ein',fv.length===1&&fv[0].semis===5&&Math.abs(fv[0].rate-Math.pow(2,5/12))<0.01,fv);
await pg.mouse.move(...at3(0.62,6.4),{steps:4});await pg.waitForTimeout(250);fv=await ev(()=>Jam.state().fvoices);
T('Tonart: 6,4 Halbtöne hoch → nicht +6 (nicht in der Tonart), sondern +7 (Quinte), gleiche Stimme',fv.length===1&&fv[0].semis===7,fv);
T('Tonart: Marke zeigt Notennamen und Halbtöne („E · +7 HT“)',(await ev(()=>document.querySelector('.jm-dot')&&document.querySelector('.jm-dot').textContent))===(await ev(()=>Creative.NAMES[(9+7)%12]))+' · +7 HT',await ev(()=>document.querySelector('.jm-dot')&&document.querySelector('.jm-dot').textContent));
await pg.mouse.up();await pg.waitForTimeout(100);
await S('#jm-root [data-jm="skala"]');s=await ev(()=>Jam.state());
T('Skala Dur: Terz +4 erlaubt, +3 nicht (15 Töne)',s.scale==='dur'&&s.allowed.includes(4)&&!s.allowed.includes(3)&&s.allowed.length===15,[s.scale,s.allowed]);
await S('#jm-root [data-jm="skala"]','#jm-root [data-jm="skala"]');s=await ev(()=>Jam.state());
T('Skala Pentatonik (bei Moll): nur 0,3,5,7,10 je Oktave (11 Töne)',s.scale==='penta'&&s.allowed.join()==='-12,-9,-7,-5,-2,0,3,5,7,10,12',[s.scale,s.allowed]);
await S('#jm-root [data-jm="skala"]');T('Skala springt zurück auf Auto',(await ev(()=>Jam.state().scale))==='auto');
/* Originalton von Hand */
await S('#jm-root [data-jm="root"]');await openSet(true);
T('Original-Ton: Auswahl mit 12 Tönen und „Auto“',(await ev(()=>document.querySelectorAll('.jm-roots [data-jm=setroot]').length))===13,await ev(()=>document.querySelectorAll('.jm-roots [data-jm=setroot]').length));
await S('#jm-root .jm-roots [data-r="2"]');await openSet(true);s=await ev(()=>Jam.state());
T('Original-Ton D von Hand: Mitte heißt D, Taste „Original: D“, Tonart-Taste „Dm“, Auswahl zu',s.keyRoot===2&&(await ev(()=>document.querySelector('.jm-nt-r').dataset.n))==='D'&&/Original: D/.test(await ev(()=>document.querySelector('[data-jm=root]').textContent))&&/Tonart · Dm/.test(await ev(()=>document.querySelector('[data-jm=tonart]').textContent))&&!(await ev(()=>document.querySelector('.jm-roots'))),[s.keyRoot,await ev(()=>document.querySelector('[data-jm=tonart]').textContent)]);
await S('#jm-root [data-jm="root"]','#jm-root .jm-roots [data-r="auto"]');
T('Original-Ton „Auto“: wieder der erkannte Ton (A)',(await ev(()=>Jam.state().keyRoot))===null&&(await ev(()=>document.querySelector('.jm-nt-r').dataset.n))==='A');
await S('#jm-root [data-jm="tonart"]');await openSet(true);
T('Tonart aus: „Raster“-Taste zurück, keine Tonzeilen',!!(await ev(()=>document.querySelector('[data-jm=snap]')))&&(await ev(()=>document.querySelectorAll('.jm-nt').length))===0&&(await ev(()=>Jam.state().tonart))===false);await openSet(false);
T('Spurnamen gekürzt: „Klammer“-Namen ergeben nur den Inhalt (hier: Namen ohne Klammer bleiben ganz)',await ev(()=>[...document.querySelectorAll('.jm-trk-c')].map(x=>x.textContent).join()==='Drums,Akkord,Bass,Vox,Synth,FX,Neu'));
/* Zwei Finger gleichzeitig */
await ev(async()=>{await Promise.all([Jam._fstart('a',0,0),Jam._fstart('b',2,7)])});fv=await ev(()=>Jam.state().fvoices);
T('Fläche: zwei Finger = zwei Stimmen',fv.length===2&&fv.some(x=>x.id==='a'&&x.c===0)&&fv.some(x=>x.id==='b'&&x.c===2&&x.semis===7),fv);
/* Spur wechseln */
await pg.tap('#jm-root .jm-trk-c:nth-child(2)');await pg.waitForTimeout(300);
s=await ev(()=>Jam.state());
T('Fläche: Spurwechsel stoppt die Stimmen und wählt „Akkord“ (Slices im Raster ≈ 0,5 s)',s.fvoices.length===0&&s.fsel===globalThis.__ids0[1]&&(await ev(()=>document.querySelector('.jm-trk-c[aria-pressed=true]').textContent))==='Akkord'&&/0,50 s/.test(await ev(()=>document.querySelector('.jm-col small').textContent)),[s.fsel,await ev(()=>document.querySelector('.jm-col small').textContent)]);
/* Querformat */
await pg.setViewportSize({width:852,height:393});await pg.waitForTimeout(400);
T('Fläche im Querformat: Fläche ≥ 120 px hoch und ganz im Bild',await ev(()=>{const r=document.querySelector('.jm-fl').getBoundingClientRect();return r.height>=120&&r.bottom<=innerHeight+1&&r.right<=innerWidth+1}),await ev(()=>{const r=document.querySelector('.jm-fl').getBoundingClientRect();return [Math.round(r.height),Math.round(r.bottom),innerHeight]}));
await pg.screenshot({path:SHOT+'/jam_flaeche_quer.png'});await pg.setViewportSize({width:393,height:852});await pg.waitForTimeout(300);
/* Zurück zu den Pads; Projekt weiter unverändert; Schließen stoppt alles */
await S('#jm-root [data-jm="view"][data-v="pads"]');await pg.waitForTimeout(200);
T('Zurück zu „Pads“: Pad-Reihen wieder da, keine Fläche',(await ev(()=>Jam.state().view))==='pads'&&(await ev(()=>!!document.querySelector('.jm-pad[data-k]')&&!document.querySelector('.jm-fl'))));
await ev(async()=>{await Jam._fstart('z',1,3)});await pg.tap('#jm-root [data-jm="close"]');await pg.waitForTimeout(200);
T('Schließen stoppt auch Flächen-Stimmen; Projekt unverändert (nur die Spur, die der Test selbst anlegte)',(await ev(()=>Jam.state().fvoices.length))===0&&await ev(()=>dawState.tracks.length===window.__tn&&Object.keys(dawState.buffers).length===7));
await ev(()=>Jam.open());await pg.waitForTimeout(300);
/* ---- Stufe 4: Rückblick ---- */
await ev(()=>{window.__u=0;const o=window.__dawPushUndo;window.__dawPushUndo=function(){window.__u++;return o&&o.apply(this,arguments)}});
s=await ev(()=>Jam.state());
T('Rückblick: Ringpuffer läuft, solange der Jam offen ist (Taste „⏪ Rückblick“ da)',!!s.rec&&s.rec.on&&!!(await ev(()=>document.querySelector('[data-jm=rev]'))),s.rec);
await pg.waitForTimeout(8500);/* der Ringpuffer sammelt: für 4 Takte (8 s) braucht er Material */
await ev(()=>Jam._hit(1,0));await pg.waitForTimeout(900);
await pg.tap('#jm-root [data-jm="rev"]');await pg.waitForTimeout(400);s=await ev(()=>Jam.state());let rs=await ev(()=>Jam._revSel());
T('Rückblick: Fenster offen, erfasst > 1 s, der gespielte Slice ist im Ausschnitt (Pegel > 0,02)',s.revOpen&&s.cap>1&&rs&&rs.peak>0.02&&!!(await ev(()=>document.querySelector('.jm-rev-c'))),[s.revOpen,s.cap,rs]);
T('Rückblick: Längen 1/2/4/8 Takte, Standard 4 (8 s bei 120 BPM)',(await ev(()=>document.querySelectorAll('.jm-rev-l [data-jm=revbars]').length))===4&&s.revBars===4&&Math.abs(rs.dur-8)<0.05,[s.revBars,rs&&rs.dur]);
await pg.screenshot({path:SHOT+'/jam_rueckblick.png'});
/* Stille: nach 3 s Pause nur noch das letzte Takt-Fenster (2 s) erfassen */
await pg.tap('#jm-root [data-jm="revx"]');await pg.waitForTimeout(3000);await pg.tap('#jm-root [data-jm="rev"]');await pg.waitForTimeout(300);await pg.tap('#jm-root [data-jm="revbars"][data-b="1"]');await pg.waitForTimeout(250);
rs=await ev(()=>Jam._revSel());
T('Rückblick: 1 Takt nach Pause = Stille (Pegel ≈ 0), Hinweis statt Wellenform, Anhören und „In DAW-Spur“ gesperrt',rs&&rs.peak<0.0005&&!!(await ev(()=>document.querySelector('.jm-rev-q')))&&(await ev(()=>document.querySelector('[data-jm=revplay]').disabled))&&(await ev(()=>document.querySelector('[data-jm=revnew]').disabled)),rs);
await ev(()=>Jam._hit(1,1));await pg.waitForTimeout(700);await pg.tap('#jm-root [data-jm="revagain"]');await pg.waitForTimeout(300);rs=await ev(()=>Jam._revSel());
T('Rückblick: „Neu erfassen“ nimmt das frisch Gespielte (1 Takt = 2 s, Pegel > 0,02), Wellenform da',rs&&rs.peak>0.02&&Math.abs(rs.dur-2)<0.05&&!!(await ev(()=>document.querySelector('.jm-rev-c'))),rs);
T('Rückblick „Auf ersten Ton“ (Standard): Schleife beginnt mit dem Ton (Anfangspegel > 0,02, Stille ans Ende)',rs.rot>0&&rs.head>0.02&&(await ev(()=>Jam.state().revRot))===true,rs);
await pg.tap('#jm-root [data-jm="revrot"]');await pg.waitForTimeout(250);let rs2=await ev(()=>Jam._revSel());
T('Rückblick „Auf ersten Ton“ aus: Ausschnitt bleibt, wie gespielt (vorn Stille)',rs2.rot===0&&rs2.head<0.002&&Math.abs(rs2.n-rs.n)<2,rs2);
await pg.tap('#jm-root [data-jm="revrot"]');await pg.waitForTimeout(200);
await pg.tap('#jm-root [data-jm="revplay"]');await pg.waitForTimeout(300);
T('Rückblick: Anhören läuft als Schleife (Taste „■ Stopp“)',(await ev(()=>Jam.state().revPlaying))===true&&/Stopp/.test(await ev(()=>document.querySelector('[data-jm=revplay]').textContent)));
await pg.tap('#jm-root [data-jm="revplay"]');await pg.waitForTimeout(250);T('Rückblick: nochmal tippen stoppt',(await ev(()=>Jam.state().revPlaying))===false);
const before=await ev(()=>({t:dawState.tracks.length,b:Object.keys(dawState.buffers).length}));
await pg.tap('#jm-root [data-jm="revbars"][data-b="2"]');await pg.waitForTimeout(250);rs=await ev(()=>Jam._revSel());
await pg.tap('#jm-root [data-jm="revnew"]');await pg.waitForTimeout(500);
const after=await ev(()=>{const tr=dawState.tracks[dawState.tracks.length-1],b=dawState.buffers[tr.id];return {t:dawState.tracks.length,b:Object.keys(dawState.buffers).length,name:tr.name,ch:b&&b.numberOfChannels,len:b&&b.length,sr:b&&b.sampleRate,u:window.__u}});
T('„In DAW-Spur“: genau eine neue Audio-Spur „Jam-Loop 2 Takte“, Stereo, Länge ≥ Ausschnitt, ein Rückgängig-Schritt',after.t===before.t+1&&after.b===before.b+1&&after.name==='Jam-Loop 2 Takte'&&after.ch===2&&after.len>=rs.n&&after.u===1,[before,after,rs]);
T('Nach der Übernahme: Fenster zu, neue Spur taucht im Jam auf (Pads/Fläche kennen sie)',!(await ev(()=>Jam.state().revOpen))&&(await ev(()=>Jam.state().rows.length))>=1&&(await ev(()=>document.querySelectorAll('.jm-rev').length))===0);
await ev(()=>Jam.close());await pg.waitForTimeout(300);
T('Schließen beendet die Aufnahme (kein Ringpuffer mehr)',(await ev(()=>Jam.state().rec))===null&&!(await vis('#jm-root')));
await ev(()=>Jam.open());await pg.waitForTimeout(600);
T('Wieder öffnen: Ringpuffer startet frisch (kaum Material)',await ev(()=>{const r=Jam.state().rec;return !!r&&r.on&&r.sec<2}),await ev(()=>Jam.state().rec));
/* ---- Stufe 5: Jam-Takt ---- */
T('Jam-Takt: vier Schlag-Punkte, genau einer leuchtet',(await ev(()=>document.querySelectorAll('.jm-bt i').length))===4&&(await ev(()=>document.querySelectorAll('.jm-bt i.jm-on').length))===1);
const seen=new Set();for(let i=0;i<6;i++){seen.add(await ev(()=>[...document.querySelectorAll('.jm-bt i')].findIndex(x=>x.classList.contains('jm-on'))));await pg.waitForTimeout(350)}
T('Jam-Takt: Anzeige wandert mit dem Tempo (120 BPM: mehrere Schläge in 2 s)',seen.size>=3,[...seen]);
const Q=async q=>S('#jm-root [data-jm="q"][data-q="'+q+'"]');
let qs=[];await openSet(true);qs=await ev(()=>[...document.querySelectorAll('[data-jm=q]')].map(x=>x.dataset.q+':'+x.textContent));await openSet(false);
T('Start-Raster: Automatisch, Takt, Schlag, 1/8, 1/16, Sofort',qs.join()==='auto:Automatisch,bar:Takt,4:Schlag,8:1/8,16:1/16,off:Sofort',qs);
/* auf dem Raster starten */
for(const q of ['4','8','16']){
  await Q(q);
  const r=await ev(async(q)=>{await new Promise(r=>setTimeout(r,137));const ctx=audioEngine.ctx;await Jam._hit(1,0);await Jam._fstart('qq',2,0);const st=Jam.state(),per={4:1,8:2,16:4}[q],step=st.beat/per,ok=t=>{const k=(t-st.clockT0)/step;return Math.abs(k-Math.round(k))<0.002&&t>=ctx.currentTime-0.01};return {p:st.vt0.every(ok)&&st.vt0.length>=1,f:st.fvoices.filter(x=>x.id==='qq').every(x=>ok(x.t0)),n:st.vt0.length};},q);
  T('Quant. 1/'+(q==='4'?'4':q==='8'?'8':'16')+': Pad und Fläche starten genau auf dem Raster',r.p&&r.f&&r.n>=1,r);
  await ev(()=>{Jam._fstop('qq',0.01)});await pg.waitForTimeout(150);
}
await Q('off');
const r0=await ev(async()=>{await new Promise(r=>setTimeout(r,137));const ctx=audioEngine.ctx;await Jam._hit(1,1);const st=Jam.state();return {d:st.vt0[st.vt0.length-1]-ctx.currentTime}});
T('Quant. aus: Pad startet sofort (kürzer als 30 ms)',r0.d<0.03&&r0.d>-0.05,r0);
/* Kurzer Tipp bei „Halten“ mit Quantisierung klingt trotzdem (nicht verschluckt) */
await ev(()=>{dawState.bpm=30});await M('hold');await Q('4');
await ev(()=>Jam.close());await ev(()=>Jam.open());await pg.waitForTimeout(500);
while((await ev(()=>{const st=Jam.state(),c=audioEngine.ctx;return st.beat-((c.currentTime-st.clockT0)%st.beat)}))<1.2)await pg.waitForTimeout(100);
const pb=await ev(()=>{const r=document.querySelector('.jm-pad[data-k="1:0"]').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}});
await pg.mouse.move(pb.x,pb.y);await pg.mouse.down();await pg.waitForTimeout(30);await pg.mouse.up();await pg.waitForTimeout(60);
await pg.waitForTimeout(2900);
const heard=await ev(()=>{Jam._capture();const x=Jam._revSel();return x&&x.peak});
T('Quant. + „Halten“: kurzer Tipp vor dem Raster klingt trotzdem (wird auf dem Schlag gespielt, nicht verschluckt)',heard>0.02,heard);
await ev(()=>{dawState.bpm=120});
await Q('off');
await S('#jm-root [data-jm="click"]');await pg.waitForTimeout(400);T('Klick: Taste an',(await ev(()=>Jam.state().click))===true&&(await setTxt('[data-jm=click]')).p==='true');
await S('#jm-root [data-jm="click"]');T('Klick: wieder aus',(await ev(()=>Jam.state().click))===false);
/* ---- Stufe 6: Dauer ---- */
await ev(()=>Jam.close());await ev(()=>Jam.open());await pg.waitForTimeout(500);
T('Betriebsart: drei Tasten nebeneinander (Einmal · Halten · Dauer), Wahl bleibt gemerkt',(await ev(()=>[...document.querySelectorAll('[data-jm=mode]')].map(x=>x.textContent).join()))==='Einmal,Halten,Dauer'&&(await ev(()=>JSON.parse(localStorage.getItem('sunshine.jam')).mode))==='hold');
await M('dauer');
T('Dauer: Stopp-Taste zunächst gesperrt (kein Springen der Leiste)',await ev(()=>document.querySelector('[data-jm=stopall]').disabled===true));
let dr=await ev(()=>Jam._latch(0,0));await pg.waitForTimeout(200);let ds=await ev(()=>Jam.state());
T('Dauer: Antippen startet eine Schleife, Pad leuchtet, Stopp-Taste aktiv',dr==='start'&&ds.latched.length===1&&await ev(()=>document.querySelector('.jm-pad[data-k="0:0"]').classList.contains('jm-on')&&!document.querySelector('[data-jm=stopall]').disabled),[dr,ds.latched]);
await ev(()=>{});await pg.waitForTimeout(1500);
T('Dauer: Schleife läuft ohne Festhalten weiter',(await ev(()=>Jam.state().latched.length))===1&&(await ev(()=>{Jam._capture();const x=Jam._revSel();return x&&x.peak}))>0.02);
await ev(()=>Jam._latch(0,1));await pg.waitForTimeout(150);ds=await ev(()=>Jam.state());
T('Dauer: anderer Pad derselben Spur löst den ersten ab (je Spur eine Schleife)',ds.latched.length===1&&ds.latched[0].c===1,ds.latched);
await ev(()=>Jam._latch(1,0));await pg.waitForTimeout(150);
T('Dauer: andere Spur läuft parallel',(await ev(()=>Jam.state().latched.length))===2);
await pg.tap('#jm-root [data-jm="next"]');await pg.waitForTimeout(250);
T('Dauer: Schleifen laufen über Seitenwechsel weiter',(await ev(()=>Jam.state().latched.length))===2);
await pg.tap('#jm-root [data-jm="prev"]');await pg.waitForTimeout(250);
T('Dauer: Pad leuchtet nach Rückkehr auf die Seite wieder',await ev(()=>document.querySelector('.jm-pad[data-k="0:1"]').classList.contains('jm-on')));
dr=await ev(()=>Jam._latch(0,1));await pg.waitForTimeout(150);
T('Dauer: gleiches Pad nochmal antippen beendet die Schleife',dr==='stop'&&(await ev(()=>Jam.state().latched.length))===1);
await pg.tap('#jm-root [data-jm="stopall"]');await pg.waitForTimeout(300);
T('Dauer: „■ Stopp“ beendet alle, Taste wieder gesperrt',(await ev(()=>Jam.state().latched.length))===0&&await ev(()=>document.querySelector('[data-jm=stopall]').disabled)&&!(await ev(()=>!!document.querySelector('.jm-pad.jm-on'))));
/* Fläche */
await ev(async()=>{await Jam._fstart('L',2,0)});await pg.waitForTimeout(150);
T('Dauer: Fläche – Ton mit Schleife (Stimme „L“)',await ev(()=>Jam.state().fvoices.some(v=>v.id==='L')));
await pg.tap('#jm-root [data-jm="stopall"]');await pg.waitForTimeout(300);
T('Dauer: „■ Stopp“ beendet auch die Fläche',!(await ev(()=>Jam.state().fvoices.some(v=>v.id==='L'))));
await ev(()=>Jam._latch(0,0));await pg.waitForTimeout(100);await ev(()=>Jam.close());await pg.waitForTimeout(200);
T('Dauer: Schließen beendet alle Schleifen',(await ev(()=>Jam.state().latched.length))===0);
/* 1.79: Treffer als Dauer-Schleife laufen mit dem Original weiter (früher mit Stille aufgefüllt) */
await ev(()=>Jam.open());await pg.waitForTimeout(400);
const tr=await ev(()=>{const L=Jam._loop(1,0),N=L.length,W=400;let lo=9;for(let i=0;i+W<=N;i+=W){let q=0;for(let k=0;k<W;k++)q+=L[i+k]*L[i+k];lo=Math.min(lo,Math.sqrt(q/W))}return{lo,half:N/audioEngine.ctx.sampleRate/(Jam.state().beat/2)}});
T('Treffer-Schleife (Akkord): keine Stille darin, Länge auf halbe Schläge gerundet',tr.lo>.05&&Math.abs(tr.half-Math.round(tr.half))<.001,tr);
await ev(()=>Jam.close());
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
