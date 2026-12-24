/* Beta 1.51: DJ Sunny statt Equalizer (Labor „sunny-dj“) – Videos nur bei Musik, Puls, Rückfall, Aus = Equalizer */
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const WORK=process.argv[2];
const srv=http.createServer((q,r)=>{const f=path.join(WORK,decodeURIComponent(q.url.split('?')[0]).replace(/^\//,''));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return;}const ct=f.endsWith('.html')?'text/html':f.endsWith('.js')?'application/javascript':f.endsWith('.mp4')?'video/mp4':'application/octet-stream';
  /* wie die Android-Hülle: Teilabrufe (Range) für Videos, damit Springen möglich ist */
  const m=/bytes=(\d*)-(\d*)/.exec(q.headers.range||'');if(m&&f.endsWith('.mp4')){const a=m[1]?+m[1]:0,z=m[2]?Math.min(+m[2],d.length-1):d.length-1;r.writeHead(206,{'content-type':ct,'accept-ranges':'bytes','content-range':`bytes ${a}-${z}/${d.length}`,'content-length':z-a+1});r.end(d.subarray(a,z+1));return}
  r.writeHead(200,{'content-type':ct,'accept-ranges':'bytes'});r.end(d)})});
let ok=0,bad=0;const T=(n,c,x)=>{if(c){ok++;console.log('PASS',n)}else{bad++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x))}};
const wav=(sec,hz)=>{const sr=8000,n=Math.round(sr*sec),b=Buffer.alloc(44+n*2);b.write('RIFF',0);b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);for(let i=0;i<n;i++)b.writeInt16LE(Math.round(9000*Math.sin(2*Math.PI*hz*i/sr)),44+i*2);return b};
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const port=srv.address().port;const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
const ctx=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true});await ctx.addInitScript(()=>{try{if(!sessionStorage.__i){sessionStorage.__i=1;localStorage.setItem('sunshine.home','off');localStorage.setItem('sunshine.news','{"seen":"1.89"}')}}catch(e){}});
const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());
await pg.goto(`http://127.0.0.1:${port}/index_ueberarbeitet.html`,{waitUntil:'load'});await pg.waitForTimeout(1200);
const ev=(f,a)=>pg.evaluate(f,a);
const sz=await ev(async()=>{const o=[];for(const f of ['assets/sunny-a.mp4','assets/sunny-b.mp4']){const r=await fetch(f);o.push([r.status,(await r.arrayBuffer()).byteLength])}return o});
T('Beide Videos werden ausgeliefert und sind klein (je unter 3 MB)',sz.every(x=>x[0]===200&&x[1]>200000&&x[1]<3e6),sz);
T('Labor-Idee „DJ Sunny statt Equalizer“ ist registriert, Standard aus',await ev(()=>{const d=Labor.list().find(x=>x.id==='sunny-dj');return !!d&&d.status==='beta'&&d.on===false}));
await ev(()=>Player.open());await pg.waitForTimeout(400);
await pg.setInputFiles('#pl-file',[{name:'a-eins.wav',mimeType:'audio/wav',buffer:wav(20,110)},{name:'b-zwei.wav',mimeType:'audio/wav',buffer:wav(20,220)}]);await pg.waitForTimeout(900);
await ev(()=>Player.play());await pg.waitForTimeout(900);
T('Aus: kein Video im Player, Equalizer-Zeichnung sichtbar',await ev(()=>!document.querySelector('.sunny-vid')&&!document.querySelector('.sunny-on')&&getComputedStyle(document.getElementById('pl-viz')).opacity!=='0'));
await ev(()=>Labor.set('sunny-dj',true));await pg.waitForTimeout(1800);
let s=await ev(()=>SunnyDJ.state());
T('Ein: zwei Videos im Anzeigefeld des Players, Equalizer-Leinwand unsichtbar',s.on&&await ev(()=>{const h=document.getElementById('pl-vizbox');return h.classList.contains('sunny-on')&&h.querySelectorAll('video.sunny-vid').length===2&&getComputedStyle(document.getElementById('pl-viz')).opacity==='0'}),s);
T('Während Musik läuft spielt das erste Video, ist sichtbar und stumm',s.playing[0]===true&&s.shown[0]===true&&await ev(()=>[...document.querySelectorAll('.sunny-vid')].every(v=>v.muted)),s);
T('Bass-Puls: Größe wird gesetzt',await ev(()=>{const h=document.getElementById('pl-vizbox');return /^[0-9.]+$/.test(h.style.getPropertyValue('--sunny-s'))}));
await pg.screenshot({path:path.join(WORK,'_shots','sunny_player.png')}).catch(()=>{});
const t0=await ev(()=>document.querySelector('.sunny-vid[data-i="0"]').currentTime);await pg.waitForTimeout(1200);
T('Video läuft wirklich (Zeit rückt vor)',(await ev(()=>document.querySelector('.sunny-vid[data-i="0"]').currentTime))>t0+0.5);
/* Überblendung: kurz vor Ende des ersten Clips springen */
await ev(()=>{const v=document.querySelector('.sunny-vid[data-i="0"]');v.currentTime=SunnyDJ.clips[0].to-1.2});await pg.waitForTimeout(300);
await ev(()=>{window.__sk=0;window.__n=0;window.__iv=setInterval(()=>{window.__n++;document.querySelectorAll('.sunny-vid').forEach(v=>{if(!v.paused&&(v.seeking||v.readyState<3))window.__sk++})},40)});await pg.waitForTimeout(2000);
const sk=await ev(()=>{clearInterval(window.__iv);return [window.__sk,window.__n]});
T('Wechsel ohne Hänger: kein laufendes Video sucht oder wartet auf Daten',sk[0]===0&&sk[1]>30,sk);
s=await ev(()=>SunnyDJ.state());
T('Ende des ersten Clips: zweites Video übernimmt (abwechselnd)',s.cur===1&&s.playing[1]===true&&s.shown[1]===true&&s.shown[0]===false,s);
await ev(()=>Player.pause());await pg.waitForTimeout(2500);
s=await ev(()=>SunnyDJ.state());
T('Musik pausiert: Videos stehen still',s.playing.every(x=>!x),s);
await ev(()=>Player.play());await pg.waitForTimeout(1500);
T('Musik läuft wieder: Video läuft wieder',(await ev(()=>SunnyDJ.state())).playing.some(x=>x));
/* 1.52: Cover klein oben rechts, Vollbild */
await ev(()=>Player.play());await pg.waitForTimeout(600);
const lay=await ev(()=>{const r=document.getElementById('pl-root'),h=document.getElementById('pl-hero').getBoundingClientRect(),c=document.querySelector('#pl-root .pl-cvhost').getBoundingClientRect();return {cls:r.classList.contains('pl-sunny'),hh:Math.round(h.height),hw:Math.round(h.width),cr:Math.round(c.right),ct:Math.round(c.top-h.top),cw:Math.round(c.width),iw:innerWidth}});
T('Sunny: Cover klein (≤ 100 px) oben rechts im Kopf',lay.cls&&lay.cw<=100&&lay.cr>=lay.iw-30&&lay.ct<=24,lay);
T('Sunny: Kopf hat Videoformat 16:9 (Hochformat)',Math.abs(lay.hh-Math.round(lay.hw*9/16))<=6,lay);
T('Vollbild-Knopf neben dem Video (nicht im ausgeblendeten Bereich)',await ev(()=>{const b=document.querySelector('#pl-hero .sunny-fsb');return !!b&&b.parentElement.id==='pl-hero'&&b.getBoundingClientRect().width>=36}));
await pg.screenshot({path:path.join(WORK,'_shots','sunny_player2.png')}).catch(()=>{});
await pg.tap('#pl-hero .sunny-fsb');await pg.waitForTimeout(900);
s=await ev(()=>SunnyDJ.state());
const fs=await ev(()=>{const e=document.getElementById('sunny-fs');if(!e)return null;const top=document.elementFromPoint(innerWidth/2,innerHeight/2);return {t:e.querySelector('.sfs-t').textContent,vids:e.querySelectorAll('video.sunny-vid').length,top:!!top&&e.contains(top),ctl:e.querySelectorAll('[data-sfs]').length}});
T('Vollbild öffnet sich über dem Player mit beiden Videos',!!fs&&fs.vids===2&&fs.top,fs);
T('Vollbild zeigt Titel und Bedienung (Zurück, Pause, Weiter, Bildgröße, Schließen)',!!fs&&/a-eins/.test(fs.t)&&fs.ctl===5,fs);
/* 1.82: Hochformat füllt den Bildschirm, Knopf schaltet auf das ganze Bild und merkt sich die Wahl */
const fit=()=>ev(()=>{const e=document.getElementById('sunny-fs'),v=e.querySelector('.sunny-vid'),g=e.querySelector('.sfs-stage').getBoundingClientRect(),u=e.querySelector('.sfs-ui').getBoundingClientRect(),b=e.querySelector('.sfs-fit');return {of:getComputedStyle(v).objectFit,h:Math.round(g.height),ih:innerHeight,ub:Math.round(u.bottom),lab:b.getAttribute('aria-label'),bw:Math.round(b.getBoundingClientRect().width),ls:localStorage.getItem('sunshine.sunny.fill')}});
let ft=await fit();T('Vollbild hoch: Sunny füllt den ganzen Bildschirm, Bedienung liegt unten darüber',ft.of==='cover'&&ft.h===ft.ih&&Math.abs(ft.ub-ft.ih)<=2&&ft.bw>=40,ft);
await pg.tap('#sunny-fs [data-sfs=fit]');await pg.waitForTimeout(200);ft=await fit();T('Knopf „Ganzes Bild zeigen“: komplettes Video sichtbar, Wahl gemerkt',ft.of==='contain'&&ft.h<ft.ih&&ft.ls==='0'&&/füllen/.test(ft.lab),ft);
await pg.tap('#sunny-fs [data-sfs=fit]');await pg.waitForTimeout(200);ft=await fit();T('… und zurück auf bildfüllend',ft.of==='cover'&&ft.ls==='1',ft);
await pg.tap('#sunny-fs .sfs-stage',{position:{x:190,y:300}});await pg.waitForTimeout(450);const hid=await ev(()=>getComputedStyle(document.querySelector('#sunny-fs .sfs-ui')).opacity);
await pg.tap('#sunny-fs .sfs-stage',{position:{x:190,y:300}});await pg.waitForTimeout(450);T('Tippen aufs Bild blendet die Bedienung aus und wieder ein',hid==='0'&&await ev(()=>getComputedStyle(document.querySelector('#sunny-fs .sfs-ui')).opacity)==='1',hid);
T('Im Vollbild läuft das Video weiter',s.fs&&s.playing.some(x=>x)&&s.shown.some(x=>x),s);
await pg.screenshot({path:path.join(WORK,'_shots','sunny_fs_portrait.png')}).catch(()=>{});
await pg.tap('#sunny-fs [data-sfs=next]');await pg.waitForTimeout(1200);
T('Weiter im Vollbild wechselt den Titel',await ev(()=>/b-zwei/.test(document.querySelector('#sunny-fs .sfs-t').textContent)));
await pg.tap('#sunny-fs [data-sfs=pp]');await pg.waitForTimeout(2200);
T('Pause im Vollbild: Musik und Video stehen',await ev(()=>Player.state().playing===false&&SunnyDJ.state().playing.every(x=>!x)));
await pg.tap('#sunny-fs [data-sfs=pp]');await pg.waitForTimeout(800);
/* Querformat */
await pg.setViewportSize({width:852,height:393});await pg.waitForTimeout(700);
await pg.screenshot({path:path.join(WORK,'_shots','sunny_fs_landscape.png')}).catch(()=>{});
T('Vollbild quer: Video füllt (cover), Bedienung liegt darüber',await ev(()=>{const v=document.querySelector('#sunny-fs .sunny-vid');const u=document.querySelector('#sunny-fs .sfs-ui');return getComputedStyle(v).objectFit==='cover'&&getComputedStyle(u).position==='absolute'}));
await pg.keyboard.press('Escape');await pg.waitForTimeout(500);
T('Escape schließt das Vollbild, Player bleibt offen, Videos zurück im Kopf',await ev(()=>!document.getElementById('sunny-fs')&&!document.getElementById('pl-root').hidden&&document.getElementById('pl-vizbox').querySelectorAll('video.sunny-vid').length===2));
const lay2=await ev(()=>{const h=document.getElementById('pl-hero').getBoundingClientRect(),c=document.querySelector('#pl-root .pl-cvhost').getBoundingClientRect();return {hh:Math.round(h.height),cw:Math.round(c.width),cr:Math.round(c.right),hr:Math.round(h.right),iw:innerWidth,ih:innerHeight}});
T('Querformat: Kopf deutlich höher als vorher (≥ 35 % der Höhe), Cover klein rechts oben',lay2.hh>=lay2.ih*0.35&&lay2.cw<=80&&lay2.cr>=lay2.hr-30,lay2);
await pg.screenshot({path:path.join(WORK,'_shots','sunny_player_landscape.png')}).catch(()=>{});
await pg.setViewportSize({width:393,height:852});await pg.waitForTimeout(500);
await pg.tap('#pl-hero .sunny-fsb');await pg.waitForTimeout(600);
T('Android-Zurück schließt zuerst das Vollbild',await ev(()=>{const r=window.__androidBack();return r===true&&!document.getElementById('sunny-fs')&&!document.getElementById('pl-root').hidden}));
/* Startseite */
await ev(()=>{Player.close();Home.open()});await pg.waitForTimeout(1800);
s=await ev(()=>SunnyDJ.state());
T('Startseite: Videos sind in die Bühne gewandert, laufen',await ev(()=>{const h=document.getElementById('hm-stage');return !h.hidden&&h.classList.contains('sunny-on')&&h.querySelectorAll('video.sunny-vid').length===2}),s);
await pg.screenshot({path:path.join(WORK,'_shots','sunny_home.png')}).catch(()=>{});
T('Startseite: Cover klein oben rechts, Vollbild-Knopf an der Bühne',await ev(()=>{const c=document.querySelector('#hm-stage .hm-cvhost').getBoundingClientRect(),b=document.querySelector('#hm-stage .sunny-fsb');return c.right>=innerWidth-30&&c.width<=100&&!!b}));
await ev(()=>Labor.set('sunny-dj',false));await pg.waitForTimeout(600);
s=await ev(()=>SunnyDJ.state());
T('Aus: Cover wieder mittig, Klasse und Knopf weg',await ev(()=>!document.querySelector('.sunny-fsb')&&!document.getElementById('pl-root').classList.contains('pl-sunny')));
T('Wieder aus: Videos stehen, Equalizer-Leinwand wieder sichtbar',s.on===false&&s.playing.every(x=>!x)&&await ev(()=>!document.querySelector('.sunny-on')&&getComputedStyle(document.getElementById('hm-viz')).opacity!=='0'),s);
/* 1.82: Startbild + fließender Wechsel in beide Richtungen, eigene Seite mit langsamer Dateiauslieferung */
const pg3=await ctx.newPage();const e3=[];let rq=0;pg3.on('pageerror',e=>e3.push(e.message));await pg3.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());await pg3.route(/sunny-[ab]\.mp4/,async r=>{rq++;await new Promise(x=>setTimeout(x,1200));r.continue().catch(()=>{})});
await pg3.goto(`http://127.0.0.1:${port}/index_ueberarbeitet.html`,{waitUntil:'load'});await pg3.waitForTimeout(1200);
await pg3.evaluate(()=>Player.open());await pg3.waitForTimeout(400);
await pg3.setInputFiles('#pl-file',[{name:'a-eins.wav',mimeType:'audio/wav',buffer:wav(60,110)}]);await pg3.waitForTimeout(700);
await pg3.evaluate(()=>Labor.set('sunny-dj',true));await pg3.waitForTimeout(500);
const po=await pg3.evaluate(async()=>{const v=[...document.querySelectorAll('.sunny-vid')];const i=new Image();i.src=v[0].poster;await i.decode();return {n:v.length,po:v.every(x=>x.poster.indexOf('data:image/webp')===0),w:i.naturalWidth,h:i.naturalHeight,on:v[0].classList.contains('on'),op:+getComputedStyle(v[0]).opacity,rs:v[0].readyState}});
T('Startbild: schon bevor das Video geladen ist, steht Sunny da (eigenes Bild statt grauem Abspiel-Symbol)',po.n===2&&po.po&&po.w===640&&po.h===360&&po.on&&po.op>0.3&&po.rs===0,po);
await pg3.waitForTimeout(2200);T('Videos liegen ganz im Speicher (blob:)',await pg3.evaluate(()=>[...document.querySelectorAll('.sunny-vid')].every(v=>v.currentSrc.indexOf('blob:')===0&&v.readyState>=1)));
await pg3.evaluate(()=>Player.play());await pg3.waitForTimeout(1200);const rq0=rq;
await pg3.evaluate(()=>{const vs=[...document.querySelectorAll('.sunny-vid')],was=[true,false];window.__w=[];window.__min=1;vs.forEach(v=>{const f=(n,m)=>{v.__t=m.mediaTime;v.requestVideoFrameCallback(f)};v.requestVideoFrameCallback(f)});
  const tick=()=>{const o=vs.map(v=>+getComputedStyle(v).opacity);window.__min=Math.min(window.__min,1-(1-o[0])*(1-o[1]));vs.forEach((v,i)=>{const on=v.classList.contains('on');if(on&&!was[i])window.__w.push({clip:i,moving:!v.paused&&v.currentTime>0.03,frame:v.__t>0});was[i]=on});requestAnimationFrame(tick)};tick()});
for(const i of [0,1]){await pg3.evaluate(i=>{const v=document.querySelector(`.sunny-vid[data-i="${i}"]`);v.currentTime=SunnyDJ.clips[i].to-3},i);await pg3.waitForTimeout(5200)}
const wx=await pg3.evaluate(()=>({w:window.__w,min:+window.__min.toFixed(3),st:SunnyDJ.state()}));
T('Wechsel 1→2 und 2→1: Der neue Clip bewegt sich schon, wenn er sichtbar wird',wx.w.length===2&&wx.w[0].clip===1&&wx.w[1].clip===0&&wx.w.every(x=>x.moving&&x.frame)&&wx.st.cur===0&&!wx.st.xf,wx);
T('Beim Überblenden scheint nie der Hintergrund durch (Deckung immer 100 %)',wx.min>=0.995,wx.min);
T('Während der Schleife wird nichts nachgeladen',rq===rq0&&rq===2,[rq0,rq]);
await pg3.evaluate(()=>{const v=document.querySelector('.sunny-vid[data-i="0"]');v.currentTime=SunnyDJ.clips[0].to-1.5});await pg3.waitForFunction(()=>SunnyDJ.state().xf,null,{polling:'raf',timeout:8000});await pg3.evaluate(()=>Player.pause());await pg3.waitForTimeout(1500);await pg3.evaluate(()=>Player.play());await pg3.waitForTimeout(2500);
const px3=await pg3.evaluate(()=>({st:SunnyDJ.state(),o:[...document.querySelectorAll('.sunny-vid')].map(v=>+getComputedStyle(v).opacity)}));
T('Pause mitten im Wechsel: danach läuft genau ein Clip sichtbar weiter',px3.st.playing[px3.st.cur]&&px3.o[px3.st.cur]===1&&!px3.st.xf,px3);
/* 1.83: Stillstand am sichtbaren Bild messen – eine ganze Schleife lang (die Videos selbst stehen bei 8,75–10 s fast still, diese Stelle muss übersprungen werden) */
await pg3.evaluate(()=>{const vs=[...document.querySelectorAll('.sunny-vid')],c=document.createElement('canvas');c.width=96;c.height=54;const g=c.getContext('2d',{willReadFrequently:true});let p=null;window.__d=[];window.__iv=setInterval(()=>{const o=vs.map(v=>+getComputedStyle(v).opacity);g.globalAlpha=1;g.fillStyle='#000';g.fillRect(0,0,96,54);vs.forEach((v,i)=>{if(o[i]>0&&v.readyState>=2){g.globalAlpha=o[i];g.drawImage(v,0,0,96,54)}});const d=g.getImageData(0,0,96,54).data;let s=0;if(p){for(let i=0;i<d.length;i+=4)s+=Math.abs(d[i]-p[i])+Math.abs(d[i+1]-p[i+1]);s/=96*54*2;window.__d.push([performance.now(),s,SunnyDJ.state().cur])}p=d},125)});
await pg3.waitForTimeout(23000);
const sl=await pg3.evaluate(()=>{clearInterval(window.__iv);let run=0,best=0;for(const x of window.__d){if(x[1]<0.6){run=run||x[0]-125;best=Math.max(best,x[0]-run)}else run=0}return {ms:Math.round(best),n:window.__d.length,clips:[...new Set(window.__d.map(x=>x[2]))].length}});
T('Kein Hänger: über eine ganze Schleife mit beiden Clips steht das Bild nie länger als 0,35 s still',sl.ms<=350&&sl.n>100&&sl.clips===2,sl);
T('Keine JS-Fehler (Schleife)',e3.length===0,e3);await pg3.close();
/* Rückfall bei fehlenden Videos */
const pg2=await ctx.newPage();const e2=[];pg2.on('pageerror',e=>e2.push(e.message));await pg2.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());await pg2.route(/sunny-[ab]\.mp4/,r=>r.abort());
await pg2.goto(`http://127.0.0.1:${port}/index_ueberarbeitet.html`,{waitUntil:'load'});await pg2.waitForTimeout(1200);
await pg2.evaluate(()=>Player.open());await pg2.waitForTimeout(400);
await pg2.setInputFiles('#pl-file',[{name:'a-eins.wav',mimeType:'audio/wav',buffer:wav(10,110)}]);await pg2.waitForTimeout(900);
await pg2.evaluate(()=>{Labor.set('sunny-dj',true);Player.play()});await pg2.waitForTimeout(2500);
T('Fehlen die Videos: Rückfall auf den Equalizer, keine Fehler',await pg2.evaluate(()=>!document.querySelector('.sunny-on')&&!document.querySelector('.sunny-vid')&&getComputedStyle(document.getElementById('pl-viz')).opacity!=='0'&&SunnyDJ.state().on===false)&&e2.length===0,e2);
T('Keine JS-Fehler',errs.length===0,errs.slice(0,3));
console.log(`\n${ok} ok / ${bad} fail`);await b.close();srv.close();process.exit(bad?1:0)})();
