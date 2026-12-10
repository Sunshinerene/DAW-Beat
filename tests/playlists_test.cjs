/* 1.58: Labor „Playlists speichern & teilen“ – speichern, in Reihenfolge laden, Rest behalten/entfernen, Code (SDP1/SDP2), fehlende Titel, Ungültiges, aus = kein Knopf */
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const WORK=process.argv[2];
const srv=http.createServer((q,r)=>{const f=path.join(WORK,decodeURIComponent(q.url.split('?')[0]).replace(/^\//,''));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return;}const ct=f.endsWith('.html')?'text/html':f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'application/octet-stream';r.writeHead(200,{'content-type':ct});r.end(d)})});
let ok=0,bad=0;const T=(n,c,x)=>{if(c){ok++;console.log('PASS',n)}else{bad++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x))}};
const tone=(hz,sec)=>{const sr=8000,n=Math.round(sr*sec),b=Buffer.alloc(44+n*2);b.write('RIFF',0);b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);for(let i=0;i<n;i++)b.writeInt16LE(Math.round(9000*Math.sin(2*Math.PI*hz*i/sr)),44+i*2);return b};
let PORT=0;
const titles=pg=>pg.evaluate(()=>Player.list().map(t=>t.title));
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));PORT=srv.address().port;const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
const ctx=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true});await ctx.addInitScript(()=>{try{localStorage.setItem('sunshine.home','off');localStorage.setItem('sunshine.news','{"seen":"1.72"}')}catch(e){}});
const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(String(e)));await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());await pg.goto(`http://127.0.0.1:${PORT}/index_ueberarbeitet.html`,{waitUntil:'load'});await pg.waitForTimeout(1200);
await pg.evaluate(()=>Player.open());await pg.waitForTimeout(400);
await pg.setInputFiles('#pl-file',['alpha','bravo','charlie','delta'].map((n,i)=>({name:n+'.wav',mimeType:'audio/wav',buffer:tone(220+i*60,6)})));await pg.waitForTimeout(1500);
const t0=await titles(pg);T('Vier Titel geladen',t0.length===4,t0);
const l=await pg.evaluate(()=>{const x=Labor.list().find(i=>i.id==='playlists');return x?{on:x.on,st:x.status}:null});
T('Labor „playlists“ registriert, standardmäßig aus',!!l&&l.on===false&&l.st==='beta',l);
T('Aus: kein Knopf „Playlists“',(await pg.evaluate(()=>document.querySelectorAll('[data-pl-pls]').length))===0);
await pg.evaluate(()=>Labor.set('playlists',true));await pg.waitForTimeout(900);
T('An: Knopf „Playlists“ im Listenkopf',(await pg.evaluate(()=>document.querySelectorAll('.pl-lhb [data-pl-pls]').length))===1);
await pg.click('[data-pl-pls]');await pg.waitForTimeout(300);
T('Dialog „Playlists“ öffnet',await pg.evaluate(()=>{const r=document.getElementById('pl-rc');return !r.hidden&&/Playlists/.test(r.textContent)}));
await pg.screenshot({path:`${WORK}/_shots/playlists.png`});
/* Reihenfolge ändern: aktuelle Liste = alpha,bravo,charlie,delta → gespeichert; zweite Playlist über applyOrder-Probe */
await pg.fill('#pq-name','Original');await pg.click('[data-pq=save]');await pg.waitForTimeout(300);
let li=await pg.evaluate(()=>PlaylistShare.list());T('Playlist „Original“ gespeichert (4 Titel, Dateinamen ohne Endung)',li.length===1&&li[0].n==='Original'&&JSON.stringify(li[0].k)==='["alpha","bravo","charlie","delta"]',li);
/* eigene Playlist per Code: charlie, alpha, zulu(fehlt) */
const code=await pg.evaluate(()=>PlaylistShare.encode({n:'Sport',k:['charlie','alpha','zulu']}));
T('Code (komprimiert) beginnt mit SDP2.',/^SDP2\.[A-Za-z0-9_-]+$/.test(code),code.slice(0,12));
const raw=await pg.evaluate(()=>PlaylistShare.encode({n:'Sport',k:['charlie','alpha','zulu']},{raw:true}));T('Code (unkomprimiert) beginnt mit SDP1.',/^SDP1\./.test(raw));
const d1=await pg.evaluate(async([a,b])=>[await PlaylistShare.decode('Schau mal:\n'+a+'\nGruß'),await PlaylistShare.decode(b)],[code,raw]);
T('Beide Codes lassen sich aus Nachrichtentext lesen',d1.every(x=>x&&x.n==='Sport'&&JSON.stringify(x.k)==='["charlie","alpha","zulu"]'),d1);
const big=await pg.evaluate(async()=>{const k=Array.from({length:200},(_,i)=>'Titel Nummer '+i+' – Interpret '+(i%7));const c=await PlaylistShare.encode({n:'Groß',k});const r=await PlaylistShare.encode({n:'Groß',k},{raw:true});const d=await PlaylistShare.decode(c);return {c:c.length,r:r.length,n:d&&d.k.length}});
T('200 Titel: Code deutlich kürzer als unkomprimiert, vollständig lesbar',big.n===200&&big.c<big.r*0.8,big);
/* einfügen: Rest entfernen (Standard) */
await pg.fill('#pq-code','Hier: '+code);await pg.click('[data-pq=import]');await pg.waitForTimeout(700);
const t1=await titles(pg);T('Import ordnet Liste: charlie, alpha – übrige entfernt (Standard)',JSON.stringify(t1.map(x=>x.toLowerCase()))==='["charlie","alpha"]',t1);
T('Importierte Playlist ist gespeichert',(await pg.evaluate(()=>PlaylistShare.list().map(p=>p.n))).includes('Sport'));
T('Dialog schließt nach erfolgreichem Laden',await pg.evaluate(()=>document.getElementById('pl-rc').hidden));
/* Liste wieder auf vier bringen, mit Rest behalten laden */
await pg.setInputFiles('#pl-file',['bravo','delta'].map((n,i)=>({name:n+'.wav',mimeType:'audio/wav',buffer:tone(400+i*50,6)})));await pg.waitForTimeout(1200);
const t2=await titles(pg);T('Liste wieder mit vier Titeln',t2.length===4,t2);
await pg.click('[data-pl-pls]');await pg.waitForTimeout(300);await pg.check('#pq-keep');
await pg.evaluate(()=>{[...document.querySelectorAll('[data-pq-use]')].find(b=>/Sport/.test(b.textContent)).click()});await pg.waitForTimeout(700);
const t3=await titles(pg);T('Laden mit „Rest behalten“: Playlist-Titel zuerst, übrige dahinter',t3.length===4&&t3[0].toLowerCase()==='charlie'&&t3[1].toLowerCase()==='alpha',t3);
/* aktueller Titel wird entfernt → erster Titel wird geladen */
await pg.evaluate(()=>{Player.open();Player.play()});await pg.waitForTimeout(700);
await pg.click('[data-pl-pls]');await pg.waitForTimeout(300);await pg.uncheck('#pq-keep');
await pg.evaluate(()=>{[...document.querySelectorAll('[data-pq-use]')].find(b=>/Original/.test(b.textContent)).click()});await pg.waitForTimeout(800);
const t4=await titles(pg),st4=await pg.evaluate(()=>Player.state());
T('Original-Playlist: Reihenfolge alpha, bravo, charlie, delta; Wiedergabe läuft weiter',JSON.stringify(t4.map(x=>x.toLowerCase()))==='["alpha","bravo","charlie","delta"]'&&st4.count===4&&st4.idx>=0,[t4,st4]);
/* nur fremde Titel → nichts passiert */
const before=await titles(pg);
await pg.click('[data-pl-pls]');await pg.waitForTimeout(300);
const foreign=await pg.evaluate(()=>PlaylistShare.encode({n:'Fremd',k:['nope','niemals']}));
await pg.fill('#pq-code',foreign);await pg.click('[data-pq=import]');await pg.waitForTimeout(500);
const after=await titles(pg);T('Playlist ohne passende Titel ändert die Liste nicht',JSON.stringify(before)===JSON.stringify(after),[before,after]);
T('Dialog bleibt dann offen',await pg.evaluate(()=>!document.getElementById('pl-rc').hidden));
/* ungültig */
await pg.fill('#pq-code','SDP2.!!kaputt');await pg.click('[data-pq=import]');await pg.waitForTimeout(300);await pg.fill('#pq-code','nur Text');await pg.click('[data-pq=import]');await pg.waitForTimeout(300);
const bad1=await pg.evaluate(async()=>[await PlaylistShare.decode('SDP1.e30'),await PlaylistShare.decode(''),await PlaylistShare.decode(null),await PlaylistShare.decode('SDP1.'+btoa('{"n":"x","k":[]}'))]);
T('Ungültige/leere Codes werden abgelehnt',bad1.every(x=>x===null),bad1);
T('Liste nach ungültigem Code unverändert',JSON.stringify(await titles(pg))===JSON.stringify(before));
/* speichern ohne Namen, teilen ohne Teilen-Blatt */
const n0=await pg.evaluate(()=>PlaylistShare.list().length);await pg.fill('#pq-name','');await pg.click('[data-pq=save]');await pg.waitForTimeout(200);
T('Speichern ohne Namen: nichts gespeichert',(await pg.evaluate(()=>PlaylistShare.list().length))===n0);
const sh=await pg.evaluate(async()=>{delete navigator.share;let w=null;try{Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{w=t}},configurable:true})}catch(e){}document.querySelector('[data-pq=share]').click();await new Promise(r=>setTimeout(r,700));return {w}});
T('Teilen ohne Teilen-Blatt: Code in der Zwischenablage',sh.w&&/SDP[12]\./.test(sh.w)&&/Sunshine@R/.test(sh.w),sh);
T('Im Browser-Speicher abgelegt',/Original/.test(await pg.evaluate(()=>localStorage.getItem('sunshine.player.playlists')||'')));
await pg.evaluate(()=>document.querySelector('[data-pq-del]').click());await pg.waitForTimeout(300);
T('Löschen entfernt eine Playlist',(await pg.evaluate(()=>PlaylistShare.list().length))===n0-1);
await pg.evaluate(()=>{document.getElementById('pl-rc').hidden=true;Labor.set('playlists',false)});await pg.waitForTimeout(1200);
T('Wieder aus: Knopf weg, Playlists bleiben gespeichert',(await pg.evaluate(()=>document.querySelectorAll('[data-pl-pls]').length))===0&&(await pg.evaluate(()=>PlaylistShare.list().length))>0);
T('Keine JS-Fehler',errs.length===0,errs);
console.log(`\n${ok} ok / ${bad} fail`);await b.close();srv.close();process.exit(bad?1:0)})();
