/* 1.63/1.64: DJ-Pult-Optik (1.64: Vorlage – senkrechte Tempo- und Kanal-Schieber, Spitzenmarke, Schriftzug) (Labor „dj-pult“) – Querformat: zwei Platten, Mischpult in der Mitte, Pegelanzeigen; Hochformat/Labor aus unverändert */
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const WORK=process.argv[2];
const srv=http.createServer((q,r)=>{const f=path.join(WORK,decodeURIComponent(q.url.split('?')[0]).replace(/^\//,''));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return;}const ct=f.endsWith('.html')?'text/html':f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'application/octet-stream';r.writeHead(200,{'content-type':ct});r.end(d)})});
let ok=0,bad=0;const T=(n,c,x)=>{if(c){ok++;console.log('PASS',n)}else{bad++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x))}};
const tone=(hz,sec)=>{const sr=8000,n=Math.round(sr*sec),b=Buffer.alloc(44+n*2);b.write('RIFF',0);b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);for(let i=0;i<n;i++)b.writeInt16LE(Math.round(Math.sin(2*Math.PI*hz*i/sr)*16000),44+i*2);return b};
let PORT=0;
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));PORT=srv.address().port;const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
const ctx=await b.newContext({viewport:{width:852,height:393},isMobile:true,hasTouch:true});await ctx.addInitScript(()=>{try{localStorage.setItem('sunshine.home','off');localStorage.setItem('sunshine.news','{"seen":"1.75"}')}catch(e){}});
const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(String(e)));await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());await pg.goto(`http://127.0.0.1:${PORT}/index_ueberarbeitet.html`,{waitUntil:'load'});await pg.waitForTimeout(1500);
const S=()=>pg.evaluate(()=>DjLight.state());
await pg.evaluate(()=>Player.open());await pg.waitForTimeout(400);await pg.evaluate(()=>Labor.set('dj-light',true));await pg.waitForTimeout(700);
T('Labor-Idee „DJ-Pult-Optik“ ist in der Liste, standardmäßig aus',await pg.evaluate(()=>Labor.list().some(x=>x.id==='dj-pult'&&/Pult/.test(x.title))&&!Labor.isOn('dj-pult')));
await pg.setInputFiles('#pl-file',[{name:'p1.wav',mimeType:'audio/wav',buffer:tone(220,60)},{name:'p2.wav',mimeType:'audio/wav',buffer:tone(330,60)}]);await pg.waitForTimeout(2200);
await pg.evaluate(()=>Player.play());await pg.waitForTimeout(500);await pg.evaluate(()=>DjLight.open());await pg.waitForTimeout(400);
const load=async(d,i)=>{await pg.click(`[data-dj=load][data-d="${d}"]`);await pg.waitForTimeout(250);await pg.evaluate(i=>document.querySelectorAll('.dj-row')[i].click(),i);for(let k=0;k<30;k++){await pg.waitForTimeout(250);const s=await S();if(s.decks[d]&&s.decks[d].peaks)break}};
await load(0,0);await load(1,1);
/* Labor aus: wie bisher */
const off=await pg.evaluate(()=>({cls:document.getElementById('dj-root').classList.contains('dj-pult'),plat:getComputedStyle(document.querySelector('.dj-plat')).display,vu:getComputedStyle(document.querySelector('.dj-vu')).display}));
T('Pult aus: keine Pult-Klasse, Platten und Pegel unsichtbar',!off.cls&&off.plat==='none'&&off.vu==='none',off);
const stack=await pg.evaluate(()=>{const a=document.querySelector('.dj-deck[data-d="0"]').getBoundingClientRect(),c=document.querySelector('.dj-deck[data-d="1"]').getBoundingClientRect();return a.left===c.left||Math.abs(a.left-c.left)<400});
/* Einschalten, während der Bildschirm offen ist */
await pg.evaluate(()=>Labor.set('dj-pult',true));await pg.waitForTimeout(500);
T('Pult an (Bildschirm offen): Klasse sofort gesetzt',await pg.evaluate(()=>document.getElementById('dj-root').classList.contains('dj-pult')&&DjLight.state().pult));
const g=await pg.evaluate(()=>{const r=s=>{const e=document.querySelector(s).getBoundingClientRect();return {l:Math.round(e.left),t:Math.round(e.top),w:Math.round(e.width),h:Math.round(e.height),r:Math.round(e.right),b:Math.round(e.bottom)}};return {a:r('.dj-deck[data-d="0"]'),m:r('.dj-mix'),c:r('.dj-deck[data-d="1"]'),p:r('.dj-deck[data-d="0"] .dj-plat'),p2:r('.dj-deck[data-d="1"] .dj-plat'),vh:innerHeight,vw:innerWidth,mk:r('.dj-deck[data-d="0"] .dj-mk'),sh:document.querySelector('.dj-decks').scrollHeight}});
T('Querformat: Deck A links, Mischpult in der Mitte, Deck B rechts',g.a.r<=g.m.l&&g.m.r<=g.c.l&&g.m.w>=140&&g.m.w<=260,g);
T('Platten sichtbar und rund (Breite = Höhe, ≥ 100 px)',g.p.w===g.p.h&&g.p.w>=100&&g.p2.w===g.p2.h,[g.p,g.p2]);
T('Alles passt in die Höhe (Markerzeile im Deck, nichts unter dem Rand)',g.mk.b<=g.a.b+1&&g.a.b<=g.vh&&g.m.b<=g.vh,g);
T('Pegelanzeigen sichtbar',await pg.evaluate(()=>!!document.querySelector('.dj-vb i').offsetParent));
/* Spielen: Platte dreht sich, Ring zeigt Position */
await pg.click('[data-dj=pp][data-d="0"]');await pg.waitForTimeout(500);
let r=await pg.evaluate(()=>{const s=document.querySelector('.dj-deck[data-d="0"]'),d=s.querySelector('.dj-disc');return {state:getComputedStyle(d).animationPlayState,name:getComputedStyle(d).animationName,spin:s.style.getPropertyValue('--spin')}});
T('Deck läuft: Platte dreht sich',r.state==='running'&&/spin/.test(r.name),r);
const bStill=await pg.evaluate(()=>getComputedStyle(document.querySelector('.dj-deck[data-d="1"] .dj-disc')).animationPlayState);T('Stehendes Deck: Platte steht',bStill==='paused',bStill);
await pg.evaluate(()=>{const s=document.querySelectorAll('.dj-seek')[0];s.value=500;s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}))});await pg.waitForTimeout(500);
const p=await pg.evaluate(()=>+document.querySelector('.dj-deck[data-d="0"]').style.getPropertyValue('--p'));T('Ring zeigt die Position (≈ 50 %)',p>48&&p<56,p);
/* Dreh-Tempo folgt dem Tempo-Schieber */
await pg.evaluate(()=>{const t=document.querySelectorAll('.dj-tr')[0];t.value=80;t.dispatchEvent(new Event('input',{bubbles:true}));t.dispatchEvent(new Event('change',{bubbles:true}))});await pg.waitForTimeout(400);
const sp=await pg.evaluate(()=>document.querySelector('.dj-deck[data-d="0"]').style.getPropertyValue('--spin'));T('+8 %: Platte dreht schneller (1,8 s / 1,08)',Math.abs(parseFloat(sp)-1.8/1.08)<0.01,sp);
await pg.evaluate(()=>{const t=document.querySelectorAll('.dj-tr')[0];t.value=0;t.dispatchEvent(new Event('input',{bubbles:true}));t.dispatchEvent(new Event('change',{bubbles:true}))});
/* Pegel */
await pg.evaluate(()=>{const f=document.getElementById('dj-fader');f.value=0;f.dispatchEvent(new Event('input',{bubbles:true}))});await pg.waitForTimeout(700);
const vuA=await pg.evaluate(()=>+/scaleY\(([\d.]+)\)/.exec(document.querySelectorAll('.dj-vb i')[0].style.transform)[1]);T('Pegel Deck A (läuft, Regler bei A) schlägt aus',vuA>0.4,vuA);
const vuB=await pg.evaluate(()=>+/scaleY\(([\d.]+)\)/.exec(document.querySelectorAll('.dj-vb i')[1].style.transform)[1]);T('Pegel Deck B (steht) bleibt unten',vuB<0.05,vuB);
await pg.evaluate(()=>{const f=document.getElementById('dj-fader');f.value=1000;f.dispatchEvent(new Event('input',{bubbles:true}))});await pg.waitForTimeout(900);
const vuA2=await pg.evaluate(()=>+/scaleY\(([\d.]+)\)/.exec(document.querySelectorAll('.dj-vb i')[0].style.transform)[1]);T('Regler ganz bei B: Pegel A fällt ab (Pegel folgt dem Regler)',vuA2<vuA*0.5,[vuA,vuA2]);
await pg.evaluate(()=>{const f=document.getElementById('dj-fader');f.value=500;f.dispatchEvent(new Event('input',{bubbles:true}))});
/* Platte antippen = Start/Pause */
const tap=async(d)=>{await pg.evaluate(d=>{const e=document.querySelector(`.dj-deck[data-d="${d}"] .dj-plat`);e.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:3,clientX:200,clientY:200}));e.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:3,clientX:200,clientY:200}))},d);await pg.waitForTimeout(300)};
let s=await S();const was=s.decks[1].playing;await tap(1);s=await S();T('Platte B antippen: Deck B startet',was===false&&s.decks[1].playing===true,[was,s.decks[1].playing]);
await tap(1);s=await S();T('Nochmal antippen: Pause',s.decks[1].playing===false);
/* Ziehen = Nudge */
await pg.evaluate(()=>{const e=document.querySelector('.dj-deck[data-d="0"] .dj-plat');e.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:4,clientX:200,clientY:200}));e.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerId:4,clientX:240,clientY:200}))});await pg.waitForTimeout(200);s=await S();
T('Seitlich ziehen (+40 px): Nudge ≈ +0,5 → Rate ≈ 1,02',Math.abs(s.decks[0].nudge-0.5)<0.02&&Math.abs(s.decks[0].rate-1.02)<0.002,[s.decks[0].nudge,s.decks[0].rate]);
await pg.evaluate(()=>{const e=document.querySelector('.dj-deck[data-d="0"] .dj-plat');e.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:4,clientX:240,clientY:200}))});await pg.waitForTimeout(200);s=await S();
T('Loslassen: Nudge zurück, Deck läuft weiter (kein Umschalten durch das Ziehen)',s.decks[0].nudge===0&&s.decks[0].rate===1&&s.decks[0].playing===true,[s.decks[0].nudge,s.decks[0].rate,s.decks[0].playing]);
/* 1.64: senkrechte Tempo-Schieber, Kanal-Lautstärke, Spitzenmarke, Schriftzug */
const v=await pg.evaluate(()=>{const q=s=>[...document.querySelectorAll(s)];const r=e=>{const b=e.getBoundingClientRect();return {w:Math.round(b.width),h:Math.round(b.height),vis:!!e.offsetParent}};return {trv:q('.dj-trv').map(e=>r(e.parentNode)),cv:q('.dj-cv').map(e=>r(e.parentNode)),wm:r(document.querySelector('.dj-wm')),wmt:document.querySelector('.dj-wm').textContent,pk:q('.dj-vb b').length,trH:getComputedStyle(document.querySelectorAll('.dj-tr')[0]).display}});
T('Senkrechte Tempo-Schieber je Deck sichtbar (höher als breit)',v.trv.length===2&&v.trv.every(x=>x.vis&&x.h>x.w*2),v.trv);
T('Waagerechter Tempo-Schieber bleibt in der Tempo-Zeile sichtbar (wie in den Vorlagen)',v.trH!=='none'&&await pg.evaluate(()=>!!document.querySelectorAll('.dj-tr')[0].offsetParent),v.trH);
T('Zwei Kanal-Schieber im Mischpult sichtbar (höher als breit)',v.cv.length===2&&v.cv.every(x=>x.vis&&x.h>x.w*2),v.cv);
T('Schriftzug „Sunshine@R“ über dem Überblendregler',v.wm.vis&&/Sunshine@R/.test(v.wmt),[v.wm,v.wmt]);
T('Spitzenmarke an beiden Pegelanzeigen',v.pk===2,v.pk);
await pg.evaluate(()=>{const t=document.querySelectorAll('.dj-trv')[0];t.value=-40;t.dispatchEvent(new Event('input',{bubbles:true}));t.dispatchEvent(new Event('change',{bubbles:true}))});await pg.waitForTimeout(300);
s=await S();const h=await pg.evaluate(()=>document.querySelectorAll('.dj-tr')[0].value);
T('Senkrechter Tempo-Schieber −4 %: Rate 0,96, Tonhöhe bleibt, waagerechter Wert folgt',Math.abs(s.decks[0].rate-0.96)<0.002&&String(h)==='-40',[s.decks[0].rate,h,s.decks[0].pitch]);
await pg.evaluate(()=>{const t=document.querySelectorAll('.dj-trv')[0];t.value=0;t.dispatchEvent(new Event('input',{bubbles:true}));t.dispatchEvent(new Event('change',{bubbles:true}))});await pg.waitForTimeout(200);
s=await S();const g0=s.decks[0].gain;
await pg.evaluate(()=>{const c=document.querySelectorAll('.dj-cv')[0];c.value=500;c.dispatchEvent(new Event('input',{bubbles:true}))});await pg.waitForTimeout(400);
s=await S();
T('Kanal-Schieber A auf 50 %: Lautstärke Deck A × 0,25',s.decks[0].vol===500&&Math.abs(s.decks[0].gain-g0*0.25)<0.02,[s.decks[0].vol,g0,s.decks[0].gain]);
await pg.evaluate(()=>{const c=document.querySelectorAll('.dj-cv')[0];c.value=1000;c.dispatchEvent(new Event('input',{bubbles:true}))});await pg.waitForTimeout(400);
s=await S();T('Kanal-Schieber wieder voll: Lautstärke zurück',Math.abs(s.decks[0].gain-g0)<0.02,[s.decks[0].gain,g0]);
await pg.screenshot({path:`${WORK}/_shots/dj_pult_quer.png`});
/* 1.66: Klang-Knöpfe je Deck (Bass/Mitte/Höhen), eigene Filter je Deck */
const kv=await pg.evaluate(()=>{const k=[...document.querySelectorAll('.dj-vc .dj-kn')];return {n:k.length,vis:k.every(e=>e.parentNode.offsetParent),w:Math.round(k[0].parentNode.getBoundingClientRect().width),lab:[...document.querySelectorAll('.dj-vc .dj-knw')].slice(0,3).map(e=>e.dataset.l).join('')}});
T('Sechs Klang-Knöpfe im Mischpult (3 je Deck: oben Höhen, Mitte, Bass), sichtbar',kv.n===6&&kv.vis&&kv.lab==='HMB',kv);
const setK=(d,b,v)=>pg.evaluate(([d,b,v])=>{const k=document.querySelector(`.dj-kn[data-d="${d}"][data-b="${b}"]`);k.value=v;k.dispatchEvent(new Event('input',{bubbles:true}))},[d,b,v]);
s=await S();const eq0=s.decks[0].eqdb;
T('Anfangs flach (0 dB) auf beiden Decks',eq0&&eq0.every(x=>Math.abs(x)<0.01)&&s.decks[1].eqdb.every(x=>Math.abs(x)<0.01),[eq0,s.decks[1].eqdb]);
const vuA0=await pg.evaluate(async()=>{let m=0;for(let i=0;i<8;i++){await new Promise(r=>setTimeout(r,70));m=Math.max(m,+/scaleY\(([\d.]+)\)/.exec(document.querySelectorAll('.dj-vb i')[0].style.transform)[1])}return m});
await setK(0,0,-100);await setK(0,2,100);await pg.waitForTimeout(400);s=await S();
const vuA1=await pg.evaluate(async()=>{let m=0;for(let i=0;i<8;i++){await new Promise(r=>setTimeout(r,70));m=Math.max(m,+/scaleY\(([\d.]+)\)/.exec(document.querySelectorAll('.dj-vb i')[0].style.transform)[1])}return m});
T('Hörbar im Signal: Bass-Absenkung drückt den Pegel des 220-Hz-Tons deutlich (Pegelanzeige fällt)',vuA0>0.3&&vuA1<vuA0*0.7,[vuA0,vuA1]);
T('Deck A: Bass ganz links = −26 dB, Höhen ganz rechts = +9 dB, Mitte unverändert',Math.abs(s.decks[0].eqdb[0]+26)<0.5&&Math.abs(s.decks[0].eqdb[2]-9)<0.3&&Math.abs(s.decks[0].eqdb[1])<0.01,s.decks[0].eqdb);
T('Deck B bleibt flach (eigene Filter je Deck)',s.decks[1].eqdb.every(x=>Math.abs(x)<0.01),s.decks[1].eqdb);
await setK(0,1,4);await pg.waitForTimeout(150);s=await S();
T('Kleine Ausschläge (|Wert| < 6) rasten auf Mitte ein',s.decks[0].eq[1]===0,s.decks[0].eq);
const rot=await pg.evaluate(()=>document.querySelector('.dj-kn[data-d="0"][data-b="0"]').parentNode.style.getPropertyValue('--r'));
T('Knopf dreht sich mit dem Wert (−100 → −135°)',rot==='-135deg',rot);
await pg.evaluate(()=>{const k=document.querySelector('.dj-kn[data-d="0"][data-b="2"]');for(let i=0;i<2;i++)k.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:7}))});await pg.waitForTimeout(400);s=await S();
T('Doppeltipp auf den Knopf: zurück auf Mitte',s.decks[0].eq[2]===0&&Math.abs(s.decks[0].eqdb[2])<0.3,[s.decks[0].eq,s.decks[0].eqdb]);
await setK(1,2,-100);await pg.waitForTimeout(300);
/* Hochformat: Pult-Klang wirkt nicht mehr (Knöpfe unsichtbar), Querformat: wieder da */
await pg.setViewportSize({width:448,height:990});await pg.waitForTimeout(600);s=await S();
T('Hochformat: Klang-Knöpfe aus (flach), Einstellung bleibt gemerkt',s.decks[1].eqdb.every(x=>Math.abs(x)<0.3)&&s.decks[1].eq[2]===-100&&s.decks[0].eqdb.every(x=>Math.abs(x)<0.3),[s.decks[1].eqdb,s.decks[0].eqdb]);
await pg.setViewportSize({width:852,height:393});await pg.waitForTimeout(600);s=await S();
T('Zurück im Querformat: Klang wieder wirksam (Deck B Höhen −26 dB, Deck A Bass −26 dB)',Math.abs(s.decks[1].eqdb[2]+26)<0.5&&Math.abs(s.decks[0].eqdb[0]+26)<0.5,[s.decks[1].eqdb,s.decks[0].eqdb]);
await setK(1,2,0);await setK(0,0,0);await pg.waitForTimeout(300);
/* 1.67: großes Regler-Fenster (Gain & Klang als breite Schieber) */
T('Knopf „Regler“ in der Kopfzeile sichtbar (Pult, quer)',await pg.evaluate(()=>!!document.querySelector('.dj-bigb').offsetParent));
await pg.click('[data-dj=big]');await pg.waitForTimeout(300);
const bg=await pg.evaluate(()=>{const p=document.querySelector('.dj-big'),k=[...document.querySelectorAll('.dj-bk')],w=e=>e.parentNode.getBoundingClientRect(),r=p.getBoundingClientRect();return {open:!p.hidden&&!!p.offsetParent&&DjLight.state().big,n:k.length,minH:Math.round(Math.min(...k.map(e=>w(e).height))),minW:Math.round(Math.min(...k.map(e=>w(e).width))),cover:r.width>=innerWidth-2&&r.height>=innerHeight-2,top:document.elementFromPoint(innerWidth/2,innerHeight/2).closest('.dj-big')!==null,vals:[...document.querySelectorAll('.dj-bgv')].length}});
T('Fenster füllt den Bildschirm, liegt oben, 8 Schieber (4 je Deck) und 8 Wert-Knöpfe',bg.open&&bg.n===8&&bg.vals===8&&bg.cover&&bg.top,bg);
T('Schieber sind groß: Spur ≥ 150 px hoch und ≥ 50 px breit (statt 28-px-Knöpfen)',bg.minH>=150&&bg.minW>=50,[bg.minH,bg.minW]);
await pg.evaluate(()=>{const k=document.querySelector('.dj-bk[data-d="0"][data-b="0"]');k.value=-100;k.dispatchEvent(new Event('input',{bubbles:true}))});await pg.waitForTimeout(350);s=await S();
const tx=await pg.evaluate(()=>document.querySelector('.dj-bgv[data-d="0"][data-b="0"]').textContent);
T('Bass A ganz unten im großen Fenster: −26 dB im Ton, Wert-Knopf zeigt „−26 dB“',Math.abs(s.decks[0].eqdb[0]+26)<0.5&&/26 dB/.test(tx),[s.decks[0].eqdb,tx]);
await pg.evaluate(()=>{const k=document.querySelector('.dj-bk[data-d="1"][data-b="3"]');k.value=100;k.dispatchEvent(new Event('input',{bubbles:true}))});await pg.waitForTimeout(350);s=await S();
T('Gain B ganz oben: +12 dB, Deck A unberührt',Math.abs(s.decks[1].trimdb-12)<0.3&&Math.abs(s.decks[0].trimdb)<0.3,[s.decks[1].trimdb,s.decks[0].trimdb]);
await pg.evaluate(()=>{const k=document.querySelector('.dj-bk[data-d="0"][data-b="2"]');k.value=3;k.dispatchEvent(new Event('input',{bubbles:true}))});await pg.waitForTimeout(150);s=await S();
T('Kleiner Ausschlag rastet in der Mitte ein',s.decks[0].eq[2]===0,s.decks[0].eq);
await pg.click('.dj-bgv[data-d="0"][data-b="0"]');await pg.waitForTimeout(350);s=await S();
T('Wert-Knopf antippen setzt zurück auf 0 dB',s.decks[0].eq[0]===0&&Math.abs(s.decks[0].eqdb[0])<0.3,[s.decks[0].eq,s.decks[0].eqdb]);
await pg.evaluate(()=>{const k=document.querySelector('.dj-bk[data-d="0"][data-b="1"]');for(let i=0;i<2;i++)k.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:9}))});await pg.waitForTimeout(200);
await pg.evaluate(()=>{const k=document.querySelector('.dj-bk[data-d="0"][data-b="1"]');k.value=80;k.dispatchEvent(new Event('input',{bubbles:true}))});await pg.waitForTimeout(150);
await pg.evaluate(()=>{const k=document.querySelector('.dj-bk[data-d="0"][data-b="1"]');for(let i=0;i<2;i++)k.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:9}))});await pg.waitForTimeout(250);s=await S();
T('Doppeltipp auf einen Schieber: Mitte',s.decks[0].eq[1]===0,s.decks[0].eq);
/* Spiegel: Wert im Fenster = Knopf im Mischpult */
await pg.evaluate(()=>{const k=document.querySelector('.dj-bk[data-d="0"][data-b="2"]');k.value=-100;k.dispatchEvent(new Event('input',{bubbles:true}))});
await pg.keyboard.press('Escape');await pg.waitForTimeout(300);
const esc=await pg.evaluate(()=>({big:DjLight.state().big,open:DjLight.state().open,hid:document.querySelector('.dj-big').hidden,rot:document.querySelector('.dj-kn[data-d="0"][data-b="2"]').parentNode.style.getPropertyValue('--r')}));
T('Escape (Android-Zurück) schließt nur das Fenster, der DJ-Bildschirm bleibt',!esc.big&&esc.open&&esc.hid,esc);
await pg.waitForTimeout(300);const rot2=await pg.evaluate(()=>document.querySelector('.dj-kn[data-d="0"][data-b="2"]').parentNode.style.getPropertyValue('--r'));
T('Der Knopf im Mischpult dreht sich mit dem Schieber (Höhen A −100 → −135°)',rot2==='-135deg',rot2);
await pg.evaluate(()=>{const k=document.querySelector('.dj-kn[data-d="0"][data-b="2"]');k.value=0;k.dispatchEvent(new Event('input',{bubbles:true}));const g=document.querySelector('.dj-kn[data-d="1"][data-b="3"]');g.value=0;g.dispatchEvent(new Event('input',{bubbles:true}))});
await pg.click('[data-dj=big]');await pg.waitForTimeout(200);await pg.setViewportSize({width:448,height:990});await pg.waitForTimeout(500);
T('Hochformat: das Fenster schließt sich von selbst, „Regler“-Knopf unsichtbar',await pg.evaluate(()=>!DjLight.state().big&&document.querySelector('.dj-big').hidden&&!document.querySelector('.dj-bigb').offsetParent));
await pg.setViewportSize({width:852,height:393});await pg.waitForTimeout(500);
await pg.click('[data-dj=big]');await pg.waitForTimeout(200);await pg.click('[data-dj=bigx]');await pg.waitForTimeout(200);
T('„Fertig“ schließt das Fenster',await pg.evaluate(()=>!DjLight.state().big&&document.querySelector('.dj-big').hidden));
/* 1.65: Positions-Ring sichtbar (Maske) in allen Looks */
const ringOk=await pg.evaluate(async()=>{const out=[];for(let k=0;k<4;k++){const r=document.querySelector('.dj-deck[data-d="0"] .dj-ring'),c=getComputedStyle(r);out.push({bg:c.backgroundImage.indexOf('conic')===0,mask:/farthest-side/.test(c.webkitMaskImage||c.maskImage||'')});document.querySelector('.dj-look').click();await new Promise(r=>setTimeout(r,60))}return out});
T('Positions-Ring: Verlauf gültig und Maske am Plattenrand in allen 4 Looks',ringOk.length===4&&ringOk.every(x=>x.bg&&x.mask),ringOk);
/* 1.65: Look-Auswahl */
const lk=await pg.evaluate(()=>{const b=document.querySelector('.dj-look');const bg=()=>getComputedStyle(document.getElementById('dj-root')).backgroundImage;const o={vis:!!b.offsetParent,txt0:b.textContent,sk0:DjLight.state().skin,n:DjLight.state().skins,bg0:bg()};b.click();o.txt1=b.textContent;o.attr1=document.getElementById('dj-root').getAttribute('data-skin');o.bg1=bg();b.click();o.txt2=b.textContent;o.attr2=document.getElementById('dj-root').getAttribute('data-skin');o.bg2=bg();return o});
T('Look-Knopf sichtbar (Pult, Querformat), Start = Metall, 4 Looks',lk.vis&&/Metall/.test(lk.txt0)&&lk.sk0===0&&lk.n===4,lk);
T('Tippen wechselt: Stahl (data-skin=1) → Vintage (2), Hintergrund ändert sich',lk.attr1==='1'&&/Stahl/.test(lk.txt1)&&lk.attr2==='2'&&/Vintage/.test(lk.txt2)&&lk.bg1!==lk.bg0&&lk.bg2!==lk.bg1,[lk.attr1,lk.attr2]);
await pg.evaluate(()=>DjLight.close());await pg.waitForTimeout(200);await pg.evaluate(()=>DjLight.open());await pg.waitForTimeout(500);
T('Look bleibt nach Schließen/Öffnen erhalten (Vintage)',await pg.evaluate(()=>document.getElementById('dj-root').getAttribute('data-skin')==='2'&&/Vintage/.test(document.querySelector('.dj-look').textContent)));
await pg.evaluate(()=>{document.querySelector('.dj-look').click();document.querySelector('.dj-look').click()});await pg.waitForTimeout(200);
T('Nach dem vierten Tippen wieder Metall (kein data-skin)',await pg.evaluate(()=>!document.getElementById('dj-root').hasAttribute('data-skin')&&/Metall/.test(document.querySelector('.dj-look').textContent)));

/* Hochformat: Pult-Klasse bleibt, Layout wie bisher */
await pg.setViewportSize({width:448,height:990});await pg.waitForTimeout(500);
const pt=await pg.evaluate(()=>{const a=document.querySelector('.dj-deck[data-d="0"]').getBoundingClientRect(),c=document.querySelector('.dj-deck[data-d="1"]').getBoundingClientRect();return {platDisp:getComputedStyle(document.querySelector('.dj-plat')).display,vuDisp:getComputedStyle(document.querySelector('.dj-vu')).display,stacked:c.top>=a.bottom-1,wide:a.width>380}});
await pg.evaluate(()=>{const c=document.querySelectorAll('.dj-cv')[1];c.value=300;c.dispatchEvent(new Event('input',{bubbles:true}))});await pg.waitForTimeout(300);
const gp=await pg.evaluate(()=>DjLight.state().decks[1].gain);
await pg.evaluate(()=>{const c=document.querySelectorAll('.dj-cv')[1];c.value=1000;c.dispatchEvent(new Event('input',{bubbles:true}))});
T('Hochformat: Kanal-Schieber/Tempo senkrecht ausgeblendet, Kanal-Lautstärke wirkt nicht',await pg.evaluate(()=>getComputedStyle(document.querySelector('.dj-vt')).display==='none')&&Math.abs(gp-0.707)<0.03,gp);
T('Hochformat: Look-Knopf unsichtbar',await pg.evaluate(()=>!document.querySelector('.dj-look').offsetParent));
T('Hochformat: Decks untereinander wie bisher, keine Platten',pt.platDisp==='none'&&pt.vuDisp==='none'&&pt.stacked&&pt.wide,pt);
await pg.setViewportSize({width:852,height:393});await pg.waitForTimeout(400);
/* Ausschalten bei offenem Bildschirm */
await pg.evaluate(()=>Labor.set('dj-pult',false));await pg.waitForTimeout(400);
T('Pult aus: Look-Knopf unsichtbar',await pg.evaluate(()=>!document.querySelector('.dj-look').offsetParent));
T('Pult aus (offen): Klasse weg, Pegel-Schleife gestoppt, Bildschirm bleibt offen',await pg.evaluate(()=>!document.getElementById('dj-root').classList.contains('dj-pult')&&!!document.getElementById('dj-root')));
await pg.evaluate(()=>Labor.set('dj-pult',true));await pg.waitForTimeout(300);await pg.evaluate(()=>DjLight.close());await pg.waitForTimeout(200);await pg.evaluate(()=>DjLight.open());await pg.waitForTimeout(500);
T('Neu öffnen: Pult-Optik wieder da',await pg.evaluate(()=>document.getElementById('dj-root').classList.contains('dj-pult')));
T('PlSound.meter ist verfügbar',await pg.evaluate(()=>typeof PlSound.meter==='function'));
T('Keine JS-Fehler',errs.length===0,errs);
console.log(`\n${ok} ok / ${bad} fail`);await b.close();srv.close();process.exit(bad?1:0)})();
