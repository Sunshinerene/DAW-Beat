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
const ctx=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true});await ctx.addInitScript(()=>{try{if(!sessionStorage.__i){sessionStorage.__i=1;localStorage.setItem('sunshine.home','off');localStorage.setItem('sunshine.news','{"seen":"1.51"}')}}catch(e){}});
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
T('Bass-Puls: Größe/Helligkeit werden gesetzt',await ev(()=>{const h=document.getElementById('pl-vizbox');return /^[0-9.]+$/.test(h.style.getPropertyValue('--sunny-s'))&&/^[0-9.]+$/.test(h.style.getPropertyValue('--sunny-b'))}));
await pg.screenshot({path:path.join(WORK,'_shots','sunny_player.png')}).catch(()=>{});
const t0=await ev(()=>document.querySelector('.sunny-vid[data-i="0"]').currentTime);await pg.waitForTimeout(1200);
T('Video läuft wirklich (Zeit rückt vor)',(await ev(()=>document.querySelector('.sunny-vid[data-i="0"]').currentTime))>t0+0.5);
/* Überblendung: kurz vor Ende des ersten Clips springen */
await ev(()=>{const v=document.querySelector('.sunny-vid[data-i="0"]');v.currentTime=Math.max(0,v.duration-0.8)});await pg.waitForTimeout(2200);
s=await ev(()=>SunnyDJ.state());
T('Ende des ersten Clips: zweites Video übernimmt (abwechselnd)',s.cur===1&&s.playing[1]===true&&s.shown[1]===true&&s.shown[0]===false,s);
await ev(()=>Player.pause());await pg.waitForTimeout(2500);
s=await ev(()=>SunnyDJ.state());
T('Musik pausiert: Videos stehen still',s.playing.every(x=>!x),s);
await ev(()=>Player.play());await pg.waitForTimeout(1500);
T('Musik läuft wieder: Video läuft wieder',(await ev(()=>SunnyDJ.state())).playing.some(x=>x));
/* Startseite */
await ev(()=>{Player.close();Home.open()});await pg.waitForTimeout(1800);
s=await ev(()=>SunnyDJ.state());
T('Startseite: Videos sind in die Bühne gewandert, laufen',await ev(()=>{const h=document.getElementById('hm-stage');return !h.hidden&&h.classList.contains('sunny-on')&&h.querySelectorAll('video.sunny-vid').length===2}),s);
await pg.screenshot({path:path.join(WORK,'_shots','sunny_home.png')}).catch(()=>{});
await ev(()=>Labor.set('sunny-dj',false));await pg.waitForTimeout(600);
s=await ev(()=>SunnyDJ.state());
T('Wieder aus: Videos stehen, Equalizer-Leinwand wieder sichtbar',s.on===false&&s.playing.every(x=>!x)&&await ev(()=>!document.querySelector('.sunny-on')&&getComputedStyle(document.getElementById('hm-viz')).opacity!=='0'),s);
/* Rückfall bei fehlenden Videos */
const pg2=await ctx.newPage();const e2=[];pg2.on('pageerror',e=>e2.push(e.message));await pg2.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());await pg2.route(/sunny-[ab]\.mp4/,r=>r.abort());
await pg2.goto(`http://127.0.0.1:${port}/index_ueberarbeitet.html`,{waitUntil:'load'});await pg2.waitForTimeout(1200);
await pg2.evaluate(()=>Player.open());await pg2.waitForTimeout(400);
await pg2.setInputFiles('#pl-file',[{name:'a-eins.wav',mimeType:'audio/wav',buffer:wav(10,110)}]);await pg2.waitForTimeout(900);
await pg2.evaluate(()=>{Labor.set('sunny-dj',true);Player.play()});await pg2.waitForTimeout(2500);
T('Fehlen die Videos: Rückfall auf den Equalizer, keine Fehler',await pg2.evaluate(()=>!document.querySelector('.sunny-on')&&!document.querySelector('.sunny-vid')&&getComputedStyle(document.getElementById('pl-viz')).opacity!=='0'&&SunnyDJ.state().on===false)&&e2.length===0,e2);
T('Keine JS-Fehler',errs.length===0,errs.slice(0,3));
console.log(`\n${ok} ok / ${bad} fail`);await b.close();srv.close();process.exit(bad?1:0)})();
