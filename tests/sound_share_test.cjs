/* 1.57: Labor „Klangprofile speichern & teilen“ – speichern, aufrufen, löschen, Code erzeugen/einfügen, Ungültiges abweisen, aus = kein Knopf */
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const WORK=process.argv[2];
const srv=http.createServer((q,r)=>{const f=path.join(WORK,decodeURIComponent(q.url.split('?')[0]).replace(/^\//,''));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return;}const ct=f.endsWith('.html')?'text/html':f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'application/octet-stream';r.writeHead(200,{'content-type':ct});r.end(d)})});
let ok=0,bad=0;const T=(n,c,x)=>{if(c){ok++;console.log('PASS',n)}else{bad++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x))}};
const tone=(sec)=>{const sr=8000,n=Math.round(sr*sec),b=Buffer.alloc(44+n*2);b.write('RIFF',0);b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);for(let i=0;i<n;i++)b.writeInt16LE(Math.round(9000*Math.sin(2*Math.PI*300*i/sr)),44+i*2);return b};
let PORT=0;
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));PORT=srv.address().port;const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
const ctx=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true});await ctx.addInitScript(()=>{try{localStorage.setItem('sunshine.home','off');localStorage.setItem('sunshine.news','{"seen":"1.74"}')}catch(e){}});
const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(String(e)));await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());await pg.goto(`http://127.0.0.1:${PORT}/index_ueberarbeitet.html`,{waitUntil:'load'});await pg.waitForTimeout(1200);
await pg.evaluate(()=>Player.open());await pg.waitForTimeout(400);await pg.setInputFiles('#pl-file',[{name:'t.wav',mimeType:'audio/wav',buffer:tone(30)}]);await pg.waitForTimeout(1000);
await pg.evaluate(()=>{Player.play();Player.preset('custom')});await pg.waitForTimeout(800);
const l=await pg.evaluate(()=>{const x=Labor.list().find(i=>i.id==='sound-share');return x?{on:x.on,st:x.status}:null});
T('Labor „sound-share“ registriert, standardmäßig aus',!!l&&l.on===false&&l.st==='beta',l);
T('Aus: kein Knopf „Profile & Teilen“',(await pg.evaluate(()=>document.querySelectorAll('[data-pl-prof]').length))===0);
await pg.evaluate(()=>Labor.set('sound-share',true));await pg.waitForTimeout(900);
T('An: Knopf unter den Reglern',(await pg.evaluate(()=>document.querySelectorAll('#pl-bands [data-pl-prof]').length))===1);
const setG=g=>pg.evaluate(g=>{document.querySelectorAll('[data-pl-band]').forEach((r,i)=>{r.value=g[i];r.dispatchEvent(new Event('input',{bubbles:true}))})},g);
await setG([5,-3,2,0,-6]);await pg.waitForTimeout(300);
await pg.click('[data-pl-prof]');await pg.waitForTimeout(300);
T('Dialog „Klangprofile“ öffnet',await pg.evaluate(()=>{const r=document.getElementById('pl-rc');return !r.hidden&&/Klangprofile/.test(r.textContent)}));
await pg.screenshot({path:`${WORK}/_shots/sound_share.png`});
/* speichern ohne Namen → Hinweis, nichts gespeichert */
await pg.click('[data-pf=save]');await pg.waitForTimeout(200);T('Speichern ohne Namen: nichts gespeichert',(await pg.evaluate(()=>SoundShare.list().length))===0);
await pg.fill('#pf-name','Kopfhörer warm');await pg.click('[data-pf=save]');await pg.waitForTimeout(300);
let li=await pg.evaluate(()=>SoundShare.list());T('Profil gespeichert (Name + Pegel)',li.length===1&&li[0].n==='Kopfhörer warm'&&JSON.stringify(li[0].g)==='[5,-3,2,0,-6]',li);
T('Im Dialog als Zeile sichtbar',await pg.evaluate(()=>/Kopfhörer warm/.test(document.getElementById('pl-rc').textContent)&&/\+5 · -3 · \+2 · 0 · -6 dB/.test(document.getElementById('pl-rc').textContent)));
T('Im Browser-Speicher abgelegt',/Kopfh/.test(await pg.evaluate(()=>localStorage.getItem('sunshine.player.profiles')||'')));
/* anderen Wert einstellen, Profil aufrufen */
await pg.click('[data-rcclose]');await setG([0,0,0,0,0]);await pg.waitForTimeout(300);
await pg.click('[data-pl-prof]');await pg.waitForTimeout(200);await pg.click('[data-pf-use]');await pg.waitForTimeout(500);
const g1=await pg.evaluate(()=>PlSound.gains());T('Aufrufen stellt die Pegel wieder her',JSON.stringify(g1)==='[5,-3,2,0,-6]',g1);
T('Dialog schließt nach dem Übernehmen',await pg.evaluate(()=>document.getElementById('pl-rc').hidden));
/* Code */
const code=await pg.evaluate(()=>SoundShare.encode({n:'Test',g:[1,2,3,-4,5],f:null}));T('Code beginnt mit SDK1. und ist kurz',/^SDK1\.[A-Za-z0-9_-]+$/.test(code)&&code.length<120,code);
const rt=await pg.evaluate(c=>SoundShare.decode('Hallo, hier mein Profil:\n'+c+'\nViel Spaß'),code);T('Code lässt sich aus einem Nachrichtentext wieder lesen',rt&&rt.n==='Test'&&JSON.stringify(rt.g)==='[1,2,3,-4,5]'&&rt.f===null,rt);
const rf=await pg.evaluate(()=>SoundShare.decode(SoundShare.encode({n:'Ümlaut „x“',g:[0,0,0,0,0],f:[80,300,1200,4500,13000]})));T('Sonderzeichen und Frequenzen bleiben erhalten',rf&&rf.n==='Ümlaut „x“'&&JSON.stringify(rf.f)==='[80,300,1200,4500,13000]',rf);
/* einfügen */
await pg.click('[data-pl-prof]');await pg.waitForTimeout(200);await pg.fill('#pf-code','Mein Klang: '+code);await pg.click('[data-pf=import]');await pg.waitForTimeout(500);
const g2=await pg.evaluate(()=>PlSound.gains());T('Einfügen übernimmt die Pegel (1/2/3/−4/5)',JSON.stringify(g2)==='[1,2,3,-4,5]',g2);
T('Importiertes Profil ist gespeichert',(await pg.evaluate(()=>SoundShare.list().map(p=>p.n))).includes('Test'));
/* ungültig */
await pg.click('[data-pl-prof]');await pg.waitForTimeout(200);await pg.fill('#pf-code','SDK1.!!!kaputt');await pg.click('[data-pf=import]');await pg.waitForTimeout(300);
await pg.fill('#pf-code','irgendein Text ohne Code');await pg.click('[data-pf=import]');await pg.waitForTimeout(300);
const g3=await pg.evaluate(()=>PlSound.gains());T('Ungültiger Code ändert nichts',JSON.stringify(g3)==='[1,2,3,-4,5]',g3);
T('Dialog bleibt bei ungültigem Code offen',await pg.evaluate(()=>!document.getElementById('pl-rc').hidden));
const bad1=await pg.evaluate(()=>[SoundShare.decode('SDK1.eyJnIjpbMSwyXX0'),SoundShare.decode(''),SoundShare.decode(null)]);T('Unvollständige Daten werden abgelehnt',bad1.every(x=>x===null),bad1);
/* Teilen ohne Share-API: Zwischenablage oder Textfeld */
const sh=await pg.evaluate(async()=>{delete navigator.share;let w=null;try{Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{w=t}},configurable:true})}catch(e){}document.querySelector('[data-pf=share]').click();await new Promise(r=>setTimeout(r,500));return {w}});
T('Teilen ohne Teilen-Blatt: Code landet in der Zwischenablage',sh.w&&/SDK1\./.test(sh.w)&&/Sunshine@R/.test(sh.w),sh);
/* löschen */
await pg.evaluate(()=>document.querySelector('[data-pf-del]').click());await pg.waitForTimeout(300);
T('Löschen entfernt ein Profil',(await pg.evaluate(()=>SoundShare.list().length))===1);
/* aus */
await pg.evaluate(()=>{document.getElementById('pl-rc').hidden=true;Labor.set('sound-share',false)});await pg.waitForTimeout(1200);
T('Wieder aus: Knopf weg, Profile bleiben gespeichert',(await pg.evaluate(()=>document.querySelectorAll('[data-pl-prof]').length))===0&&(await pg.evaluate(()=>SoundShare.list().length))===1);
T('Keine JS-Fehler',errs.length===0,errs);
console.log(`\n${ok} ok / ${bad} fail`);await b.close();srv.close();process.exit(bad?1:0)})();
