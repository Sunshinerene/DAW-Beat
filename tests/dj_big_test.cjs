/* 1.60: DJ-light – Wellenform auch für sehr große Dateien (Stichproben statt Volldekodierung), Spur wächst beim Laden, Player-Leiste unverändert, Ränder folgen --sal/--sar */
const http=require('http'),fs=require('fs'),path=require('path'),os=require('os'),cp=require('child_process');const {chromium}=require('playwright');
const WORK=process.argv[2];
const srv=http.createServer((q,r)=>{const f=path.join(WORK,decodeURIComponent(q.url.split('?')[0]).replace(/^\//,''));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return;}const ct=f.endsWith('.html')?'text/html':f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'application/octet-stream';r.writeHead(200,{'content-type':ct});r.end(d)})});
let ok=0,bad=0;const T=(n,c,x)=>{if(c){ok++;console.log('PASS',n)}else{bad++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x))}};
/* WAV 8 kHz mono 16 Bit: erstes Drittel leise, zweites laut, letztes mittel */
function bigWav(secs){const sr=8000,n=secs*sr,b=Buffer.alloc(44+n*2);b.write('RIFF',0);b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);
  for(let i=0;i<n;i++){const t=i/n,a=t<1/3?0.1:t<2/3?0.9:0.3;b.writeInt16LE(Math.round(Math.sin(2*Math.PI*220*i/sr)*20000*a),44+i*2)}return b}
let PORT=0;
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));PORT=srv.address().port;const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
const ctx=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true});await ctx.addInitScript(()=>{try{localStorage.setItem('sunshine.home','off');localStorage.setItem('sunshine.news','{"seen":"1.67"}')}catch(e){}});
const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(String(e)));await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());await pg.goto(`http://127.0.0.1:${PORT}/index_ueberarbeitet.html`,{waitUntil:'load'});await pg.waitForTimeout(1500);
await pg.evaluate(()=>Player.open());await pg.waitForTimeout(400);
await pg.evaluate(()=>Labor.set('dj-light',true));await pg.waitForTimeout(700);
const third=p=>{const n=p.length,m=(a,z)=>{let s=0;for(let i=a;i<z;i++)s+=p[i];return s/(z-a)};return [m(0,n/3|0),m((n/3)|0,(2*n/3)|0),m((2*n/3)|0,n)]};
/* 1) Große WAV (≈ 52 MB, über der 48-MB-Grenze) */
const wav=bigWav(3300);T('Test-WAV ist größer als 48 MB',wav.length>48*1048576,wav.length);
const tmp=path.join(os.tmpdir(),'dj_big_'+process.pid+'.wav');fs.writeFileSync(tmp,wav);
await pg.setInputFiles('#pl-file',tmp);await pg.waitForTimeout(2500);
const base=await pg.evaluate(async()=>{const bl=await Player.trackBlob();if(!bl)return null;const a=await WaveSeek.peaksOf(bl);let calls=0;const t0=performance.now();const c=await WaveSeek.peaksOf(bl,{big:true,onPart:()=>{calls++}});return {size:bl.size,plain:a===null,big:c?Array.from(c):null,calls,ms:Math.round(performance.now()-t0)}});
T('Ohne „big“ bleibt es bei null (Player-Leiste unverändert)',base&&base.plain,base&&base.plain);
T('Mit „big“: 360 Spitzenwerte aus Stichproben (WAV)',base&&base.big&&base.big.length===360,base&&base.big&&base.big.length);
if(base&&base.big){const t=third(base.big);T('WAV-Spur: leise – laut – mittel',t[0]<t[1]*0.5&&t[2]>t[0]*1.5&&t[2]<t[1],t.map(x=>+x.toFixed(2)));T('Zwischenstände wurden gemeldet',base.calls>=10,base.calls);console.log('  WAV-Stichproben:',base.ms,'ms')}
/* 2) Im DJ-Deck */
await pg.evaluate(()=>DjLight.open());await pg.waitForTimeout(400);
await pg.click('[data-dj=load][data-d="0"]');await pg.waitForTimeout(300);await pg.evaluate(()=>document.querySelectorAll('.dj-row')[0].click());
let s=null;for(let i=0;i<30;i++){await pg.waitForTimeout(500);s=await pg.evaluate(()=>DjLight.state());if(s.decks[0]&&s.decks[0].peaks)break}
T('Deck A: große Datei geladen, Spur vorhanden',s.decks[0]&&s.decks[0].id!=null&&s.decks[0].peaks&&s.decks[0].dur>3000,s.decks[0]);
await pg.waitForTimeout(500);await pg.screenshot({path:`${WORK}/_shots/dj_gross.png`});
const px=await pg.evaluate(()=>{const cv=document.querySelector('.dj-deck[data-d="0"] canvas'),g=cv.getContext('2d'),w=cv.width,h=cv.height;let hs=[];for(const f of [0.12,0.5,0.88]){const x=Math.floor(w*f);let top=h,bot=0;const d=g.getImageData(x-3,0,6,h).data;for(let y=0;y<h;y++){let any=false;for(let k=0;k<6;k++)if(d[(y*6+k)*4+3]>40)any=true;if(any){top=Math.min(top,y);bot=Math.max(bot,y)}}hs.push(bot-top)}return hs});
T('Gezeichnete Spur: Mitte höher als Anfang (laut/leise sichtbar)',px[1]>px[0]*1.5,px);
/* 3) MP3 stückweise */
let mp3=null;try{const f=path.join(os.tmpdir(),'dj_big_'+process.pid+'.mp3');cp.execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','lavfi','-i','sine=frequency=330:duration=200','-af',"volume='if(lt(t,66),0.1,if(lt(t,133),0.9,0.3))':eval=frame",'-b:a','128k',f]);mp3=fs.readFileSync(f);fs.unlinkSync(f)}catch(e){console.log('  (kein ffmpeg – MP3-Teil übersprungen)')}
if(mp3){const r=await pg.evaluate(async arr=>{const bl=new Blob([new Uint8Array(arr)],{type:'audio/mpeg'});const p=await WaveSeek.peaksOf(bl,{force:true});return p?Array.from(p):null},Array.from(mp3));
  T('MP3 (erzwungene Stichproben): 360 Werte',r&&r.length===360,r&&r.length);if(r){const t=third(r);T('MP3-Spur: leise – laut – mittel',t[0]<t[1]*0.5&&t[2]>t[0]*1.5&&t[2]<t[1],t.map(x=>+x.toFixed(2)))}}
/* 4) Unlesbares: keine Spur, kein Absturz */
const bad1=await pg.evaluate(async()=>{const a=new Uint8Array(3e6);for(let i=0;i<a.length;i++)a[i]=(i*2654435761)>>>24;return await WaveSeek.peaksOf(new Blob([a],{type:'audio/mp4'}),{force:true})});
T('Unlesbare Daten: null statt Fehler',bad1===null,bad1);
/* 5) Rand folgt --sal/--sar wie der Player (kein doppelter Sicherheitsrand) */
await pg.evaluate(()=>{document.documentElement.style.setProperty('--sar','0px');document.documentElement.style.setProperty('--sal','0px')});
const pad=await pg.evaluate(()=>{const c=getComputedStyle(document.getElementById('dj-root'));return [c.paddingLeft,c.paddingRight]});T('Hochkant: Rand links/rechts je 14 px',pad[0]==='14px'&&pad[1]==='14px',pad);
await pg.evaluate(()=>{document.documentElement.style.setProperty('--sar','30px')});
const pad2=await pg.evaluate(()=>getComputedStyle(document.getElementById('dj-root')).paddingRight);T('--sar wird berücksichtigt (30 + 14 px)',pad2==='44px',pad2);
T('Keine JS-Fehler',errs.length===0,errs);
try{fs.unlinkSync(tmp)}catch(e){}
console.log(`\n${ok} ok / ${bad} fail`);await b.close();srv.close();process.exit(bad?1:0)})();
