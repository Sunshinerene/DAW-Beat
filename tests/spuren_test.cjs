/* 1.85: Spurnamen, Audio/MIDI-Paare, Songaufbau, Mixer – mit einem Suno-ähnlichen Song (4 Instrumente, je WAV und MIDI, 76 Takte, bekannter Aufbau) */
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const WORK=process.argv[2];
const srv=http.createServer((q,r)=>{const f=path.join(WORK,decodeURIComponent(q.url.split('?')[0]).replace(/^\//,''));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return;}r.writeHead(200,{'content-type':f.endsWith('.html')?'text/html':'application/octet-stream'});r.end(d)})});
let ok=0,bad=0;const T=(n,c,x)=>{if(c){ok++;console.log('PASS',n)}else{bad++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x))}};
const sr=11025,PARTS=[['Intro',8,{K:.4}],['Strophe 1',16,{D:.6,V:.6,K:.4}],['Refrain 1',8,{D:.8,V:.8,B:.7,K:.6}],['Strophe 2',16,{D:.6,V:.6,K:.4}],['Refrain 2',8,{D:.8,V:.8,B:.7,K:.6}],['Break',8,{K:.4}],['Refrain 3',8,{D:.8,V:.8,B:.7,K:.6}],['Outro',4,{K:.25}]],SOLL=PARTS.map(p=>p[0]+' '+p[1]).join(' | ');
const stem=(k,bpm)=>{let s=7;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647*2-1};const bs=240/bpm,L=Math.round(76*bs*sr),d=new Float32Array(L);let b=0;for(const p of PARTS){const g=p[2][k]||0;if(g)for(let i=Math.round(b*bs*sr);i<Math.min(L,Math.round((b+p[1])*bs*sr));i++){const t=i/sr,bt=(t/(bs/4))%1;d[i]=g*.6*(k==='D'?rnd()*Math.exp(-bt*8):k==='V'?Math.sin(i*.25+2*Math.sin(t*5))*(.6+.4*Math.sin(t*6)):k==='B'?Math.sin(i*.4)*.8:Math.sin(i*.12)*.8)}b+=p[1]}
 const o=Buffer.alloc(44+L*2);o.write('RIFF',0);o.writeUInt32LE(36+L*2,4);o.write('WAVEfmt ',8);o.writeUInt32LE(16,16);o.writeUInt16LE(1,20);o.writeUInt16LE(1,22);o.writeUInt32LE(sr,24);o.writeUInt32LE(sr*2,28);o.writeUInt16LE(2,32);o.writeUInt16LE(16,34);o.write('data',36);o.writeUInt32LE(L*2,40);for(let i=0;i<L;i++)o.writeInt16LE(Math.round(Math.max(-1,Math.min(1,d[i]))*30000),44+i*2);return o};
const midi=(bpm,notes)=>{const us=Math.round(6e7/bpm),ev=[0,0xff,0x51,3,us>>16&255,us>>8&255,us&255],vl=n=>{const a=[n&127];while(n>>=7)a.unshift(n&127|128);return a};let ab=0;const L=[];notes.forEach(([st,len,p])=>{L.push([st*120,0x90,p,100],[(st+len)*120,0x80,p,0])});L.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);L.forEach(([t,c,p,v])=>{ev.push(...vl(t-ab),c,p,v);ab=t});ev.push(0,0xff,0x2f,0);return Buffer.from([0x4d,0x54,0x68,0x64,0,0,0,6,0,0,0,1,1,0xe0,0x4d,0x54,0x72,0x6b,ev.length>>24&255,ev.length>>16&255,ev.length>>8&255,ev.length&255,...ev])};
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const port=srv.address().port;const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});const ctx=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true});
await ctx.addInitScript(()=>{localStorage.setItem('sunshine.home','off');localStorage.setItem('sunshine.news','{"seen":"9.99"}')});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());
await pg.goto(`http://127.0.0.1:${port}/index_ueberarbeitet.html`,{waitUntil:'load'});await pg.waitForTimeout(1200);const ev=(f,a)=>pg.evaluate(f,a),W=ms=>pg.waitForTimeout(ms);
/* ---- Namen (reine Logik) */
T('Namen: Suno, Trennstrich, Nummern, Einzeldatei',await ev(()=>{const N=SunNames.fromFiles,j=a=>JSON.stringify(a);return j(N(['Mein Lied… (Backing Vocals).wav','Mein Lied… (Drums).mid']))===j(['Backing Vocals','Drums'])&&j(N(['Song - Drums.wav','Song - Bass.wav']))===j(['Drums','Bass'])&&j(N(['0 Lead Vocals.wav','1 Drums.wav']))===j(['Lead Vocals','Drums'])&&SunNames.one('Nacht (Vocals) 2.wav')==='Vocals 2'}));
T('Namen: Was kein Instrument ist, bleibt unverändert',await ev(()=>SunNames.one('Remix 2024 (Radio Edit).mp3')==='Remix 2024 (Radio Edit)'&&JSON.stringify(SunNames.fromFiles(['Take 1.wav','Audio 2.wav']))===JSON.stringify(['Take 1','Audio 2'])));
/* ---- Import */
const files=[];[['Backing Vocals','V'],['Drums','D'],['Bass','B'],['Keyboard','K']].forEach(([n,k])=>{files.push({name:`Das alte Pult… (${n}).mid`,mimeType:'audio/midi',buffer:midi(140,[[0,4,60],[4,4,64],[40,4,67],[300,8,72]])});files.push({name:`Das alte Pult… (${n}).wav`,mimeType:'audio/wav',buffer:stem(k,140)})});
await pg.setInputFiles('#universal-file-input',files);await W(600);await ev(()=>document.querySelector('#imp-ok').click());await pg.waitForSelector('#ia-ok',{timeout:30000});await W(300);
const tr=()=>ev(()=>dawState.tracks.map(t=>t.num+' '+t.name+' '+t.type+(t.pairOff?' aus':'')));
let l=await tr();T('Import: acht Dateien werden zu vier Spuren mit Instrumentnamen, Audio vor MIDI, gemeinsame Nummer',l.join()===['Backing Vocals','Drums','Bass','Keyboard'].map((n,i)=>`0${i+1} ${n} audio,0${i+1} ${n} midi aus`).join(),l);
T('Anzeige: 4 Spuren, vier Zeilen, Kopfzeile zählt mit',await ev(()=>document.getElementById('track-count-pill').textContent==='4 Spuren'&&document.querySelectorAll('#multitrack-lanes canvas.track-lane-canvas').length===4&&/^4 Spur/.test(document.getElementById('status-subtitle').textContent)));
/* ---- Assistent: Takt 1 und Aufbau */
T('Assistent: Intro ohne Schlagzeug wird nicht abgeschnitten (Takt 1 am Songanfang)',await ev(()=>/Takt 1 ausrichten:<\/b> 0\.0\d s/.test(document.getElementById('ia-root').innerHTML)),await ev(()=>(document.getElementById('ia-bar').parentElement.textContent||'').slice(0,60)));
T('Assistent: „Songaufbau erkennen“ ist angehakt',await ev(()=>document.getElementById('ia-sa').checked));
await ev(()=>document.getElementById('ia-ok').click());await pg.waitForFunction(()=>document.getElementById('ia-root').hidden,null,{timeout:30000});await W(400);
const sec=()=>ev(()=>dawState.sections.map(s=>s.name+' '+s.bars).join(' | '));
let s=await sec();T('Aufbau erkannt: alle acht Teile mit richtiger Länge und passendem Namen',s===SOLL,s);
T('Aufbau deckt den Song genau ab (76 Takte, kein Rest im Outro)',await ev(()=>audioEngine.getTotalArrangementBars()===76&&audioEngine.getSectionBarsSum()===76));
const al=await ev(()=>{const c=[...document.querySelectorAll('#arrangement-header-bar>.sa-cell')].map(e=>e.getBoundingClientRect()),l=[...document.querySelector('#multitrack-lanes .track-lane-canvas').nextElementSibling.children].map(e=>e.getBoundingClientRect());return {n:[c.length,l.length],d:Math.max(...c.map((r,i)=>Math.max(Math.abs(r.left-l[i].left),Math.abs(r.right-l[i].right)))),h:document.getElementById('arrangement-header-bar').scrollWidth-document.getElementById('arrangement-header-bar').clientWidth}});
T('Aufbau-Leiste liegt genau über den Spuren (±2 px), ohne Querscrollen',al.n[0]===8&&al.n[1]===8&&al.d<=2&&al.h<=1,al);
T('Keine gestapelten Schilder: Schalter in der Spur überlappen sich nicht',await ev(()=>{const p=[...document.querySelector('#multitrack-lanes .track-lane-canvas').nextElementSibling.querySelectorAll('.sa-pill')].map(e=>e.getBoundingClientRect());return p.length>=4&&p.every((r,i)=>!i||r.left>=p[i-1].right-0.5)}));
/* ---- Paare */
const gain=()=>ev(()=>dawState.tracks.slice(2,4).map(t=>+audioEngine.channelNodes[t.id].fader.gain.value.toFixed(2)));
let g=await gain();T('Nur das Audio ist hörbar, MIDI steht auf 0',g[0]>0.3&&g[1]===0,g);
const tap=(m)=>ev(m=>document.querySelector(`[data-pair="${(dawState.tracks[2].pairOff?dawState.tracks[3]:dawState.tracks[2]).id}"][data-pmode="${m}"]`).click(),m);
await tap('midi');await W(300);g=await gain();T('Umschalten auf MIDI: MIDI hörbar, Audio still, weiter eine Zeile',g[0]===0&&g[1]>0.3&&await ev(()=>document.querySelectorAll('#multitrack-lanes canvas.track-lane-canvas').length===4),g);
await tap('both');await W(300);g=await gain();T('„Beide“: beide hörbar, zwei Zeilen mit gleicher Nummer',g[0]>0.3&&g[1]>0.3&&await ev(()=>document.querySelectorAll('#multitrack-lanes canvas.track-lane-canvas').length===5&&dawState.tracks[2].num===dawState.tracks[3].num),g);
await tap('audio');await ev(()=>{document.querySelector(`[data-mute="${dawState.tracks[2].id}"]`).click()});await tap('midi');await W(250);g=await gain();T('Stumm wandert beim Umschalten mit',g[0]===0&&g[1]===0&&await ev(()=>dawState.tracks[3].mute===true),g);
await ev(()=>{window.__dawUndo();window.__dawUndo&&dawState.tracks.forEach(t=>{t.mute=false});SunPairs.setMode(dawState.tracks[2],'audio');SunPairs.refresh()});await W(200);
await ev(()=>{dawState.tracks[2].solo=true;audioEngine.syncAudioParams()});await W(250);T('Solo auf dem Paar: MIDI bleibt still',(await gain())[1]===0);await ev(()=>{dawState.tracks[2].solo=false;audioEngine.syncAudioParams()});
const rms=o=>ev(async o=>{const b=await window.__exportMix(Object.assign({returnBuffer:true,startSec:14,endSec:17},o)),d=b.getChannelData(0);let s=0;for(let i=0;i<d.length;i++)s+=d[i]*d[i];return Math.sqrt(s/d.length)},o);
await ev(()=>{dawState.vocalRackActive=false});const r1=await rms({});const r2=await ev(async()=>{const keep=dawState.tracks;dawState.tracks=keep.filter(t=>t.type!=='midi');const b=await window.__exportMix({returnBuffer:true,startSec:14,endSec:17}),d=b.getChannelData(0);let s=0;for(let i=0;i<d.length;i++)s+=d[i]*d[i];dawState.tracks=keep;return Math.sqrt(s/d.length)});await ev(()=>{dawState.vocalRackActive=true});
T('Export: ausgeblendetes MIDI ist nicht im Mix (identisch zum Mix ohne MIDI)',r1>0.01&&Math.abs(r1-r2)/r2<0.002,[r1,r2]);
await ev(()=>deleteTrack(dawState.tracks[2].id));l=await tr();T('Paar löschen entfernt Audio und MIDI zusammen',l.length===6&&!l.some(x=>/Drums/.test(x)),l);
await ev(()=>window.__dawUndo());await W(200);l=await tr();T('Zurück holt beide wieder, Aufbau bleibt',l.length===8&&(await sec())===SOLL,l);
/* ---- Umbenennen */
await pg.tap('#multitrack-lanes [data-rename]');await W(150);await pg.keyboard.press('Control+A');await pg.keyboard.type('Chor <b>A</b>');await pg.keyboard.press('Enter');await W(250);
T('Name antippen → umbenennen (auch MIDI-Hälfte, Zeichen werden nicht als HTML gelesen)',await ev(()=>dawState.tracks[0].name==='Chor <b>A</b>'&&dawState.tracks[1].name==='Chor <b>A</b>'&&document.querySelector('#multitrack-lanes [data-rename]').textContent==='Chor <b>A</b>'));
/* ---- Tempo */
await ev(()=>{const i=document.getElementById('input-bpm');i.value=70;i.dispatchEvent(new Event('change',{bubbles:true}))});await W(200);
T('Tempo halbiert: Takte halbieren sich, Grenzen bleiben im Song',await ev(()=>audioEngine.getTotalArrangementBars()===38&&dawState.sections.map(s=>s.bars).join()==='4,8,4,8,4,4,4,2'),await sec());
await ev(()=>{const i=document.getElementById('input-bpm');i.value=140;i.dispatchEvent(new Event('change',{bubbles:true}))});await W(200);T('Tempo zurück: Aufbau wie vorher',(await sec())===SOLL,await sec());
/* ---- Fenster Songaufbau */
await ev(()=>SunParts.open(1));await W(300);
T('Fenster: acht Teile, Antippen von „Spuren“ zeigt vier Schalter',await ev(()=>document.querySelectorAll('#sa-list .sa-row').length===8&&document.querySelectorAll('.sa-tr').length===4&&document.querySelector('#sa-root').getBoundingClientRect().width<=innerWidth));
await ev(()=>document.querySelector('.sa-tabs [data-t=grenzen]').click());await W(150);   /* seit 1.90: eigener Reiter */
const btn=(i,k)=>ev(([i,k])=>document.querySelector(`.sa-row[data-i="${i}"] [data-sa="${k}"]`).click(),[i,k]);
await btn(1,'4');T('Länge +4: nur die Grenze zum nächsten Teil wandert, Songlänge bleibt',await ev(()=>dawState.sections[1].bars===20&&dawState.sections[2].bars===4&&audioEngine.getTotalArrangementBars()===76));
await btn(1,'-4');await btn(1,'split');T('Teilen: 16 → 8 + 8',await ev(()=>dawState.sections.length===9&&dawState.sections[1].bars===8&&dawState.sections[2].bars===8));
await btn(1,'more');await btn(2,'more');await btn(2,'del');T('Zusammenlegen: wieder 16 Takte',await ev(()=>dawState.sections.length===8&&dawState.sections[1].bars===16),await sec());
await ev(()=>{const r=document.querySelector('.sa-row[data-i="2"] [data-sa=more]');if(r.getAttribute('aria-expanded')!=='true')r.click()});await ev(()=>document.querySelectorAll('.sa-row[data-i="2"] .sa-tr')[1].click());await W(200);
T('Spur je Teil abschalten: gilt für Audio und MIDI, Spur zeigt es',await ev(()=>{const id=dawState.sections[2].id;return dawState.tracks[2].sectionClips[id]===false&&dawState.tracks[3].sectionClips[id]===false&&document.querySelectorAll('.sa-row[data-i="2"] .sa-tr')[1].getAttribute('aria-pressed')==='false'}));
const q=await rms({startSec:43,endSec:46,onlyIds:[await ev(()=>dawState.tracks[2].id)]}),q2=await rms({startSec:20,endSec:23,onlyIds:[await ev(()=>dawState.tracks[2].id)]});T('… und ist dort wirklich still (Refrain 1), sonst nicht',q<0.0005&&q2>0.005,[q,q2]);
await ev(()=>{const i=document.querySelector('.sa-row[data-i="0"] [data-sa-name]');i.value='Einstieg';i.dispatchEvent(new Event('change',{bubbles:true}))});T('Teil umbenennen',await ev(()=>dawState.sections[0].name==='Einstieg'));
T('Android-Zurück schließt das Fenster',await ev(()=>{const r=window.__androidBack();return r===true&&document.getElementById('sa-root').hidden}));
/* ---- Speichern/Öffnen, alte Projekte */
T('Projekt speichern und öffnen: Paare, Aufbau und Tempo-Bezug bleiben',await ev(async()=>{const p=window.__projectIO.makePayload({noBuffers:true}),a=JSON.stringify([p.state.sections,p.state.tracks.map(t=>[t.name,t.pair,t.pairOff])]),buf=dawState.buffers;await window.__projectIO.restorePayload({state:JSON.parse(JSON.stringify(p.state)),buffers:{}});const b=JSON.stringify([dawState.sections,dawState.tracks.map(t=>[t.name,t.pair,t.pairOff])]);dawState.buffers=buf;return a===b&&dawState.sections[0].bpm===140}));
await ev(async()=>{const p=window.__projectIO.makePayload({noBuffers:true}).state,B=dawState.buffers,cut=['Das alte Pult… (Backing V','Das alte Pult… (Drums)','Das alte Pult… (Bass)','Das alte Pult… (Keyb'];p.tracks.forEach((t,i)=>{delete t.pair;delete t.pairOff;delete t.named;t.name=cut[i>>1]});p.sections=[['intro',4],['verse',4],['drop',8],['break',4],['outro',4]].map(x=>({id:x[0],name:x[0],bars:x[1],color:'#64748b'}));await window.__projectIO.restorePayload({state:p,buffers:{}});dawState.buffers=B;renderMultiTrackLanes();SunParts.hint()});await W(300);
l=await tr();T('Altes Projekt: abgeschnittene Namen werden beim Öffnen ergänzt, sonst ändert sich nichts',l[0]==='01 Backing Vocals audio'&&l[7]==='08 Keyboard midi'&&l.length===8,l);
T('Altes Projekt: Hinweis auf vier doppelte Instrumente',await ev(()=>/^4 Instrumente liegen doppelt/.test(document.querySelector('#sp-hint span').textContent)));
await pg.tap('[data-sp=pair]');await W(400);T('Zusammenfassen: vier Paare, danach Hinweis auf den Songaufbau',await ev(()=>dawState.tracks.filter(t=>t.pairOff).length===4&&/76 Takte, der Songaufbau nur 24/.test(document.querySelector('#sp-hint').textContent)));
await ev(()=>{dawState.startOffsetMs=0});await pg.tap('[data-sp=fit]');await pg.waitForFunction(()=>SunParts.fitted(),null,{timeout:20000});await W(200);T('Aufbau erkennen aus dem Hinweis, Leiste verschwindet',(await sec())===SOLL&&await ev(()=>document.getElementById('sp-hint').hidden),await sec());
/* ---- MIDI-Editor */
await ev(()=>{selectMidiTrackForEditor(dawState.tracks[1].id);BigWin.open('midi')});await W(1300);
T('MIDI-Editor weist darauf hin, dass gerade das Audio spielt',await ev(()=>{const e=document.getElementById('pr-pair');return !!e&&!e.hidden&&/Backing Vocals/.test(e.textContent)}));
await ev(()=>document.querySelector('#pr-pair button').click());await W(900);T('„MIDI anhören“ schaltet um, Hinweis verschwindet',await ev(()=>SunPairs.mode(dawState.tracks[1])==='midi'&&document.getElementById('pr-pair').hidden));
await ev(()=>{SunPairs.setMode(dawState.tracks[1],'audio');SunPairs.refresh();BigWin.close()});await W(300);
/* ---- Mixer */
await ev(()=>BigWin.open('mixer'));await W(700);
const mx=await ev(()=>{const f=document.querySelector('.vmix-fader'),r=f.getBoundingClientRect(),s=document.querySelectorAll('.vmix-strip');return {n:s.length,ap:getComputedStyle(f).appearance,w:Math.round(r.width),h:Math.round(r.height),x:r.left+r.width/2,top:r.top,bot:r.bottom,name:document.querySelector('.vmix-name').textContent}});
T('Mixer: vier Kanäle mit Instrumentnamen, Fader senkrecht im App-Design',mx.n===4&&mx.ap==='none'&&mx.h>mx.w*2&&mx.name==='Backing Vocals',mx);
await pg.mouse.click(mx.x,mx.top+20);const hi=await ev(()=>dawState.tracks[0].vol);await pg.mouse.click(mx.x,mx.bot-20);const lo=await ev(()=>dawState.tracks[0].vol);T('Fader: oben laut, unten leise',hi>1.05&&lo<0.2,[hi,lo]);
T('Fader führt den Regler an der Spur mit',await ev(()=>Math.abs(+document.querySelector(`[data-vol="${dawState.tracks[0].id}"]`).value-dawState.tracks[0].vol)<0.011));
await W(400);await pg.mouse.dblclick(mx.x,mx.top+50);await W(100);T('Doppelt tippen: 0 dB',await ev(()=>dawState.tracks[0].vol===1),await ev(()=>dawState.tracks[0].vol));
await ev(()=>{const p=document.querySelector('.vmix-pan');p.value=-0.5;p.dispatchEvent(new Event('input',{bubbles:true}))});await W(200);T('Pan im Mixer: wirkt und zeigt L50',await ev(()=>dawState.tracks[0].pan===-0.5&&document.querySelector('.vmix-p span').textContent==='L50'&&Math.abs(audioEngine.channelNodes[dawState.tracks[0].id].panner.pan.value+0.5)<0.05));
await ev(()=>BigWin.close());await W(200);
T('Kein seitliches Scrollen der Seite',await ev(()=>document.documentElement.scrollWidth<=innerWidth+1));
await pg.setViewportSize({width:852,height:393});await W(600);T('Querformat: breite Felder zeigen den vollen Namen',await ev(()=>[...document.querySelectorAll('.sa-cell .sa-n')].some(e=>e.textContent==='Refrain 1')));
T('Keine JS-Fehler',errs.length===0,errs.slice(0,4));
console.log(`\n${ok} ok / ${bad} fail`);await b.close();srv.close();process.exit(bad?1:0)})();
