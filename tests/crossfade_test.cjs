/* 1.54: Labor „Titel überblenden“ – nächster Titel startet in den letzten Sekunden und wird gleichleistig eingeblendet */
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const WORK=process.argv[2];
const srv=http.createServer((q,r)=>{const f=path.join(WORK,decodeURIComponent(q.url.split('?')[0]).replace(/^\//,''));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return;}const ct=f.endsWith('.html')?'text/html':f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'application/octet-stream';r.writeHead(200,{'content-type':ct});r.end(d)})});
let ok=0,bad=0;const T=(n,c,x)=>{if(c){ok++;console.log('PASS',n)}else{bad++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x))}};
/* Dauer-Sinuston (hz) – A und B klingen verschieden, damit man sie im Pegel unterscheiden kann */
const tone=(hz,sec)=>{const sr=8000,n=Math.round(sr*sec),b=Buffer.alloc(44+n*2);b.write('RIFF',0);b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);for(let i=0;i<n;i++)b.writeInt16LE(Math.round(9000*Math.sin(2*Math.PI*hz*i/sr)),44+i*2);return b};
let PORT=0;
const open=async(browser,on)=>{const ctx=await browser.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true});await ctx.addInitScript(()=>{try{if(!sessionStorage.__i){sessionStorage.__i=1;localStorage.setItem('sunshine.home','off');localStorage.setItem('sunshine.news','{"seen":"1.64"}')}}catch(e){}});
 const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(String(e)));await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());await pg.goto(`http://127.0.0.1:${PORT}/index_ueberarbeitet.html`,{waitUntil:'load'});await pg.waitForTimeout(1200);
 await pg.evaluate(()=>Player.open());await pg.waitForTimeout(400);
 await pg.setInputFiles('#pl-file',[{name:'a.wav',mimeType:'audio/wav',buffer:tone(300,24)},{name:'b.wav',mimeType:'audio/wav',buffer:tone(600,30)}]);await pg.waitForTimeout(1200);
 if(on)await pg.evaluate(()=>Labor.set('crossfade',true));
 return {ctx,pg,errs}};
/* springt kurz vors Ende von Titel A und beobachtet die Pegel/Elemente */
const probe=async(pg,ms)=>{await pg.evaluate(()=>{window.__s=[];Player.play()});await pg.waitForTimeout(1500);
 await pg.evaluate(()=>{const a=document.querySelectorAll('audio');Player.seek(15)});
 const out=await pg.evaluate(async(ms)=>{const r=[];const t0=performance.now();while(performance.now()-t0<ms){const s=Player.state(),c=Player.crossfade();r.push({t:Math.round(performance.now()-t0),idx:s.idx,time:s.time,pl:s.playing,xf:c.active,busy:c.busy,two:c.two,go:c.gOut,gi:c.gIn});await new Promise(x=>setTimeout(x,200))}return r},ms);return out};
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));PORT=srv.address().port;const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
/* 1) Labor ist registriert, standardmäßig aus */
{const {ctx,pg,errs}=await open(b,false);
 const l=await pg.evaluate(()=>{const x=Labor.list().find(i=>i.id==='crossfade');return x?{on:x.on,st:x.status}:null});
 T('Labor „crossfade“ ist registriert und standardmäßig aus',!!l&&l.on===false&&l.st==='beta',l);
 /* 2) aus = wie bisher: am Ende wird Titel B geladen, es gibt kein zweites Audio-Element */
 const r=await probe(pg,13000);
 const two=r.some(x=>x.two),xfAny=r.some(x=>x.xf||x.busy);
 T('Aus: kein zweites Element, kein Überblenden',!two&&!xfAny,{two,xfAny});
 T('Aus: Titel B läuft nach dem Ende von A wie bisher',r[r.length-1].idx===1&&r[r.length-1].pl,r[r.length-1]);
 T('Aus: keine JS-Fehler',errs.length===0,errs);await ctx.close();}
/* 3) an: Überblenden vor dem Ende */
{const {ctx,pg,errs}=await open(b,true);
 const r=await probe(pg,13000);
 const first=r.find(x=>x.xf||x.busy),last=r[r.length-1];
 T('An: Überblenden startet (zweites Element wird angelegt)',!!first&&r.some(x=>x.two),{first});
 T('An: Titel B beginnt schon VOR dem Ende von A (Index wechselt bei A, vor ihrem Ende, nicht erst am Ende)',!!first&&first.idx===1,first);
 T('An: Start spätestens 6,5 s vor dem Ende von A (A endet nach ca. 9 s)',first.t<=3800,first.t);
 const mid=r.filter(x=>x.xf&&x.go!==null);const gs=mid.map(x=>[x.go,x.gi]);
 T('An: Pegel laufen gegenläufig (alt fällt, neu steigt, Mitte ≈ gleichleistig)',mid.length>=8&&mid[0].go>mid[mid.length-1].go&&mid[0].gi<mid[mid.length-1].gi&&mid.some(x=>x.go>0.45&&x.go<0.9&&x.gi>0.45&&x.gi<0.9),gs.filter((_,i)=>i%4===0));
 const g=await pg.evaluate(()=>{const f=PlSound.view();return {act:PlSound.active(),st:PlSound.state()}});
 T('An: Klang-Graph aktiv',g.act===true,g);
 T('An: nach dem Überblenden läuft nur B weiter, Zustand aufgeräumt',last.idx===1&&last.pl&&!last.xf&&!last.busy,last);
 const n=await pg.evaluate(()=>[...document.querySelectorAll('audio')].length);
 /* Pegel: während des Überblendens zeigt Titel B eine fortschreitende Zeit (läuft wirklich) */
 const tb=r.filter(x=>x.idx===1).map(x=>x.time);T('An: Titel B läuft (Zeit steigt)',tb.length>3&&tb[tb.length-1]>tb[0]+0.5,tb.slice(0,3).concat(tb.slice(-2)));
 T('An: keine JS-Fehler',errs.length===0,errs);
 /* 4) Aus schalten räumt auf und stellt den Einzelbetrieb wieder her */
 await pg.evaluate(()=>Labor.set('crossfade',false));await pg.waitForTimeout(300);
 const st=await pg.evaluate(()=>Player.crossfade());T('Wieder aus: Zustand sauber',st.on===false&&!st.active&&!st.busy,st);
 await ctx.close();}
/* 5) An, aber „Wiederholen: ein Titel“ und „Weiter von Hand“ bleiben unverändert */
{const {ctx,pg,errs}=await open(b,true);
 await pg.evaluate(()=>{Player.play()});await pg.waitForTimeout(1200);
 await pg.evaluate(()=>Player.next());await pg.waitForTimeout(1000);
 const s=await pg.evaluate(()=>({st:Player.state(),c:Player.crossfade()}));
 T('An: „Weiter“ von Hand wechselt sofort ohne Überblenden',s.st.idx===1&&!s.c.active,s);
 T('An: keine JS-Fehler (Handbetrieb)',errs.length===0,errs);await ctx.close();}
console.log(`\n${ok} ok / ${bad} fail`);await b.close();srv.close();process.exit(bad?1:0)})();
