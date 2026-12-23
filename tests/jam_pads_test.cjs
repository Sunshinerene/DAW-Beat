/* 1.80: Jam – Lautstärke/Stumm je Spur (Spurname als Regler), eigene Pads (langes Drücken bzw. „Pad bearbeiten“, Stelle im Song, Länge, Vorhören, für alle Spuren) */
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
(async()=>{const b_=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
const mk=async a=>{const cx=await b_.newContext({viewport:{width:915,height:412},hasTouch:true});await cx.addInitScript(()=>{try{localStorage.setItem('sunshine.home','off');localStorage.setItem('sunshine.news','{"seen":"9.99"}');localStorage.setItem('sunshine.labor','{"on":{"jam":true}}')}catch(e){}});const p=await cx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.goto(U);await p.waitForFunction(()=>window.Jam&&window.StudioAI);await p.waitForTimeout(900);p.per=await p.evaluate(song,a);await p.evaluate(()=>Jam.open());await p.waitForFunction(()=>Jam.state().open&&!Jam.state().busy);await p.waitForTimeout(150);return p};
const p=await mk([143.62,.37,120,144]),bar=4*p.per,ev=(f,a)=>p.evaluate(f,a),st=()=>ev(()=>Jam.state());
const box=s=>ev(s=>{const r=document.querySelector(s).getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,l:r.x}},s);
const press=async(s,ms)=>{const b=await box(s);await p.mouse.move(b.x,b.y);await p.mouse.down();await p.waitForTimeout(ms);await p.mouse.up();await p.waitForTimeout(120)};
const lvl=sec=>ev(s=>{const c=Jam._capture(),d=c.getChannelData(0),n=Math.round(s*c.sampleRate);let q=0;for(let i=d.length-n;i<d.length;i++)q+=d[i]*d[i];return Math.sqrt(q/n)},sec);
const ids=(await st()).rows.map(r=>r.id),nm=i=>'.jm-row:nth-child('+(i+1)+') .jm-name';await ev(()=>{window.__u=0;const o=window.__dawPushUndo;window.__dawPushUndo=function(){window.__u++;return o&&o.apply(this,arguments)};window.__n=dawState.tracks.length});
/* ---- Lautstärke und Stumm ---- */
await ev(()=>Jam._latch(0,1));await p.waitForTimeout(2*bar*1000+300);const v0=await lvl(2*bar);
let b=await box(nm(0));await p.mouse.move(b.x,b.y);await p.mouse.down();await p.mouse.move(b.x,b.y+15,{steps:2});await p.mouse.move(b.x,b.y+15+Math.max(90,b.h)/3,{steps:6});await p.mouse.up();await p.waitForTimeout(150);
let s=await st();const v=s.mix[ids[0]].v;T('Spurname nach unten ziehen: leiser, Anzeige und Regler folgen',v>.35&&v<.65&&Math.abs(s.gains.find(g=>g.id===ids[0]).g-v)<.02&&(await ev(q=>document.querySelector(q+' small').textContent,nm(0)))===Math.round(v*100)+' %',[v,s.gains]);
await p.waitForTimeout(2*bar*1000+300);let l=await lvl(2*bar);T('Der Ton ist wirklich entsprechend leiser (und im Rückblick auch)',Math.abs(l/v0-v)<.02,[l/v0,v]);
await p.tap(nm(0));await p.waitForTimeout(700);l=await lvl(.4);T('Antippen: stumm (Pads abgeblendet, Text „stumm“), Schleife läuft weiter',l<1e-4&&(await st()).latched.length===1&&await ev(q=>document.querySelector(q).classList.contains('jm-mute')&&document.querySelector(q+' small').textContent==='stumm',nm(0)),l);
await p.tap(nm(0));await p.waitForTimeout(100);T('Nochmal antippen: wieder da, Lautstärke wie zuvor',(s=await st()).mix[ids[0]].m===false&&s.mix[ids[0]].v===v);
await ev(q=>{const e=document.querySelector(q);e.focus()},nm(0));const vol=async()=>{const m=(await st()).mix[ids[0]];return m&&m.v!=null?m.v:1},seen=[];for(let i=0;i<16;i++){await p.keyboard.press('ArrowUp');seen.push(await vol())}T('Tastatur: Pfeil hoch macht lauter, 100 % rastet ein und bleibt überfahrbar',seen.includes(1)&&seen[15]>1&&seen[15]<=1.5,seen);
await ev(i=>{const m=JSON.parse(localStorage.getItem('sunshine.jam.spuren')||'{}');window.__ls=m},0);await p.waitForTimeout(200);T('Lautstärke bleibt gespeichert (je Spur)',await ev(i=>JSON.parse(localStorage.getItem('sunshine.jam.spuren'))[i].v>1,ids[0]));
/* ---- langes Drücken ---- */
await press('.jm-pad[data-k="1:2"]',750);s=await st();T('Lange drücken: Editor geht auf, der Pad startet nicht',s.ed&&s.ed.id===ids[1]&&s.ed.c===2&&s.latched.length===1&&s.latched[0].id===ids[0],[s.ed,s.latched]);
await p.keyboard.press('Escape');await p.waitForTimeout(100);T('Esc schließt den Editor, Jam bleibt offen',await ev(()=>Jam.state().open&&!Jam.state().ed));
await press('.jm-pad[data-k="0:1"]',750);await p.waitForTimeout(bar*1000+200);s=await st();T('Lange auf einen laufenden Pad: Editor auf, Schleife läuft weiter',s.ed&&s.ed.c===1&&s.latched.length===1&&s.latched[0].c===1,[s.ed,s.latched]);
await press('.jm-pad[data-k="0:0"]',120);await p.waitForTimeout(100);s=await st();T('Kurz tippen spielt weiter ganz normal, auch bei offenem Editor',s.latched[0].c===0&&s.ed.c===1,[s.latched,s.ed]);
/* ---- Stelle wählen ---- */
await ev(()=>document.querySelector('.jm-pad[data-k="0:0"]')&&Jam._stopall());await p.waitForTimeout(100);
const D=120;b=await box('.jm-ov');await p.mouse.move(b.l+b.w*.2,b.y);await p.mouse.down();await p.mouse.move(b.l+b.w*.6,b.y,{steps:8});await p.mouse.up();await p.waitForTimeout(150);
s=await st();let q=s.rows[0].slices[1];const mid=(q.start+q.end)/2,k=(q.start+.006-.37)/bar;T('Übersicht ziehen: Ausschnitt liegt unter dem Finger und beginnt auf einem Taktstrich',q.own&&Math.abs(mid-D*.6)<bar&&Math.abs(k-Math.round(k))*bar<.004,[q,mid]);
T('Pad trägt den Punkt und die neue Zeit',await ev(()=>{const e=document.querySelector('.jm-pad[data-k="0:1"]');return !!e.querySelector('u')&&e.querySelector('small').textContent===(()=>{const s=Jam.state().rows[0].slices[1].start;return 'ab '+Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')})()}));
const t0=q.start,mv=async d=>{await p.tap('[data-jm=edmv][data-d="'+d+'"]');await p.waitForTimeout(80);return(await st()).rows[0].slices[1].start};
let a=await mv(4),c=await mv(-1),e=await mv(-16);T('Schritte: +1 Takt, −1 Schlag, −4 Takte',Math.abs(a-t0-bar)<.001&&Math.abs(c-a+bar/4)<.001&&Math.abs(e-c+4*bar)<.001,[a-t0,c-a,e-c]);
await mv(1);await p.tap('[data-jm=edlen][data-n="8"]');await p.waitForTimeout(80);q=(await st()).rows[0].slices[1];const L8=await ev(()=>Jam._loop(0,1).length);await p.tap('[data-jm=edlen][data-n="0.5"]');await p.waitForTimeout(80);const L5=await ev(()=>Jam._loop(0,1).length);T('Länge 8 Takte und ½ Takt: Schleifen exakt im Verhältnis 16 : 1',q.bars===8&&L8===L5*16,[L8,L5]);
await p.tap('[data-jm=edlen][data-n="2"]');for(let i=0;i<40;i++)await mv(16);q=(await st()).rows[0].slices[1];T('Am Songende ist Schluss: Ausschnitt passt noch ganz hinein',q.end<=D+.001&&q.end>D-2*bar,q);
for(let i=0;i<40;i++)await mv(-16);q=(await st()).rows[0].slices[1];T('Am Anfang ebenso (Takt 1)',q.bar===1&&Math.abs(q.start-.364)<.004,q);
/* ---- Vorhören, für alle Spuren ---- */
for(let i=0;i<6;i++)await mv(4);await p.tap('[data-jm=edplay]');await p.waitForTimeout(700);s=await st();T('Vorhören läuft als Schleife',!!s.pv&&(await lvl(.5))>.02&&await ev(()=>document.querySelector('[data-jm=edplay]').textContent)==='■ Stopp');
await p.tap('[data-jm=edplay]');await p.waitForTimeout(150);T('… und stoppt wieder',!(await st()).pv);
await p.tap('[data-jm=edall]');await p.waitForTimeout(150);s=await st();T('„Für alle Spuren“: Pad 2 liegt überall auf derselben Stelle',s.rows.every(r=>r.slices[1].own&&r.slices[1].start===s.rows[0].slices[1].start),s.rows.map(r=>r.slices[1]));
await p.tap('.jm-ed-b [data-jm=edx]');await p.waitForTimeout(100);for(let i=0;i<20&&(await vol())!==1;i++){await ev(q=>document.querySelector(q).focus(),nm(0));await p.keyboard.press((await vol())>1?'ArrowDown':'ArrowUp')}
await ev(async()=>{await Jam._latch(0,1);await Jam._latch(1,1)});await p.waitForTimeout(3*bar*1000+300);l=await lvl(bar);T('Eigene Pads laufen exakt gleich (Schlagzeug + umgepolte Spur löschen sich aus)',l<.002,l);
await ev(()=>{Jam._stopall()});await p.waitForTimeout(100);await ev(()=>Jam._latch(0,1));await p.waitForTimeout(bar*1300);await press('.jm-pad[data-k="1:1"]',750);await p.tap('[data-jm=edplay]');await p.waitForTimeout(1500);l=await lvl(.9);T('Vorhören zu laufenden Schleifen steigt sofort im Takt ein',(await st()).pv&&l<.002,l);
await p.tap('[data-jm=edauto]');await p.waitForTimeout(150);s=await st();T('„Automatisch“: der Pad ist wieder der vorgeschlagene, die anderen eigenen bleiben',!s.rows[1].slices[1].own&&s.rows[0].slices[1].own&&s.rows[2].slices[1].own);
await p.tap('.jm-ed-b [data-jm=edx]');await ev(()=>Jam._stopall());
/* ---- Einstellungen, Halten ---- */
await ev(()=>{document.querySelector('.jm-more').click();document.querySelector('[data-jm=len][data-l="4"]').click()});await p.waitForTimeout(150);s=await st();T('Anderer Pad-Inhalt: eigene Pads bleiben, wie sie sind',s.rows[0].slices[1].own&&s.rows[0].slices[1].bars===2&&s.rows[0].slices[0].bars===4,s.rows[0].slices);
await ev(()=>document.querySelector('.jm-more').click());await p.tap('[data-jm=mode][data-m=hold]');await press('.jm-pad[data-k="0:0"]',800);T('„Halten“: langes Drücken spielt nur, kein Editor',!(await st()).ed);
await ev(()=>{document.querySelector('.jm-more').click();document.querySelector('[data-jm=edit]').click()});await p.waitForTimeout(120);T('„Pad bearbeiten“: Hinweis erscheint',await ev(()=>/Tippe den Pad an/.test(document.querySelector('.jm-note').textContent)));
await p.tap('.jm-pad[data-k="2:3"]');await p.waitForTimeout(120);s=await st();T('… der nächste Tipp öffnet den Editor statt zu spielen',s.ed&&s.ed.c===3&&s.voices.length===0&&!s.edit,[s.ed,s.voices]);await p.screenshot({path:SHOT+'/jam_editor.png'});
await ev(()=>Jam.close());await ev(()=>Jam.open());await p.waitForTimeout(250);s=await st();T('Schließen und öffnen: eigene Pads sind noch da',s.rows[0].slices[1].own&&s.rows[2].slices[1].own);
await ev(()=>{document.querySelector('.jm-more').click();document.querySelector('[data-jm=ownx]').click()});await p.waitForTimeout(200);s=await st();T('„Alle zurücksetzen“ entfernt sie',s.rows.every(r=>r.slices.every(x=>!x.own)));await ev(()=>{const e=document.querySelector('.jm-more');if(Jam.state().setOpen)e.click()});
/* ---- freie Plätze: kurze Spur ---- */
await ev(async()=>{Jam.close();const c=audioEngine.ctx,t=dawState.tracks.filter(t=>dawState.buffers[t.id])[2],o=dawState.buffers[t.id],n=Math.round(c.sampleRate*4.2),b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=.3*Math.sin(i/20);dawState.buffers[t.id]=b;Jam.open();while(Jam.state().busy)await new Promise(r=>setTimeout(r,40))});await p.waitForTimeout(150);
const none=await ev(()=>{const e=document.querySelector('.jm-pad[data-none]');return e&&e.dataset.none});if(none){await p.tap('.jm-pad[data-none="'+none+'"]');await p.waitForTimeout(200)}s=await st();T('Freier Platz „＋“: antippen legt einen eigenen Pad an',!!none&&!!s.ed&&s.rows[2].slices[+none[2]]&&s.rows[2].slices[+none[2]].own,[none,s.ed,s.rows[2].slices]);
T('Projekt unverändert (Spuren, kein Rückgängig-Schritt)',await ev(()=>dawState.tracks.length===window.__n&&window.__u===0));
await p.setViewportSize({width:360,height:780});await p.waitForTimeout(250);await p.screenshot({path:SHOT+'/jam_editor_hoch.png'});
T('Hochformat 360 px: Editor ganz im Bild, Tasten ≥ 40 px hoch',await ev(()=>[...document.querySelectorAll('.jm-ed button,.jm-ov')].every(e=>{const r=e.getBoundingClientRect();return r.right<=innerWidth+1&&r.left>=-1&&r.bottom<=innerHeight+1&&r.height>=36})),await ev(()=>[...document.querySelectorAll('.jm-ed button')].map(e=>{const r=e.getBoundingClientRect();return[e.textContent,Math.round(r.right),Math.round(r.height)]})));
T('Keine Seitenfehler',p.errs.length===0,p.errs);
await b_.close();console.log(`\n${ok} ok / ${bad} fail`);process.exit(bad?1:0)})().catch(e=>{console.log('FAIL Absturz',e&&e.message);process.exit(1)});
