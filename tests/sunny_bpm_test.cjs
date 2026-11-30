/* 1.53: DJ Sunny folgt dem Tempo (BPM) des laufenden Titels – aus dem Bass erkannt, Video wird entsprechend schneller/langsamer */
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const WORK=process.argv[2];
const srv=http.createServer((q,r)=>{const f=path.join(WORK,decodeURIComponent(q.url.split('?')[0]).replace(/^\//,''));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return;}const ct=f.endsWith('.html')?'text/html':f.endsWith('.js')?'application/javascript':f.endsWith('.mp4')?'video/mp4':'application/octet-stream';
  /* wie die Android-Hülle: Teilabrufe (Range) für Videos, damit Springen möglich ist */
  const m=/bytes=(\d*)-(\d*)/.exec(q.headers.range||'');if(m&&f.endsWith('.mp4')){const a=m[1]?+m[1]:0,z=m[2]?Math.min(+m[2],d.length-1):d.length-1;r.writeHead(206,{'content-type':ct,'accept-ranges':'bytes','content-range':`bytes ${a}-${z}/${d.length}`,'content-length':z-a+1});r.end(d.subarray(a,z+1));return}
  r.writeHead(200,{'content-type':ct,'accept-ranges':'bytes'});r.end(d)})});
let ok=0,bad=0;const T=(n,c,x)=>{if(c){ok++;console.log('PASS',n)}else{bad++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x))}};
/* Bass-Schläge im gewünschten Tempo: kurze, abklingende 60-Hz-Töne */
const kicks=(bpm,sec)=>{const sr=8000,n=Math.round(sr*sec),b=Buffer.alloc(44+n*2);b.write('RIFF',0);b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);const per=sr*60/bpm;for(let i=0;i<n;i++){const ph=i%per,env=Math.exp(-ph/(sr*0.07));b.writeInt16LE(Math.round(26000*env*Math.sin(2*Math.PI*60*ph/sr)),44+i*2)}return b};
const run=async(browser,bpm)=>{const ctx=await browser.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true});await ctx.addInitScript(()=>{try{if(!sessionStorage.__i){sessionStorage.__i=1;localStorage.setItem('sunshine.home','off');localStorage.setItem('sunshine.news','{"seen":"1.56"}')}}catch(e){}});
 const pg=await ctx.newPage();await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());await pg.goto(`http://127.0.0.1:${PORT}/index_ueberarbeitet.html`,{waitUntil:'load'});await pg.waitForTimeout(1200);
 await pg.evaluate(()=>Player.open());await pg.waitForTimeout(400);await pg.setInputFiles('#pl-file',[{name:'k.wav',mimeType:'audio/wav',buffer:kicks(bpm,40)}]);await pg.waitForTimeout(900);
 await pg.evaluate(()=>{Labor.set('sunny-dj',true);Player.play()});await pg.waitForTimeout(15000);
 const s=await pg.evaluate(()=>SunnyDJ.state());await ctx.close();return s};
let PORT=0;
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));PORT=srv.address().port;const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
const s120=await run(b,120);T('120 BPM erkannt (±8) und Video läuft etwa normal schnell',s120.bpm>=112&&s120.bpm<=128&&s120.rate>=0.94&&s120.rate<=1.06,s120);
const s150=await run(b,150);T('150 BPM erkannt (±10) und Video läuft schneller',s150.bpm>=140&&s150.bpm<=160&&s150.rate>=1.12&&s150.rate<=1.3,s150);
const s90=await run(b,96);T('96 BPM erkannt (±8) und Video läuft langsamer',s90.bpm>=88&&s90.bpm<=104&&s90.rate>=0.78&&s90.rate<=0.9,s90);
console.log(`\n${ok} ok / ${bad} fail`);await b.close();srv.close();process.exit(bad?1:0)})();
