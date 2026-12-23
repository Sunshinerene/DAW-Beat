/* Signatur-Rotation (scripts/rotate-signing.sh + Workflow) – Ablauf mit einem Attrappen-apksigner und echtem keytool; außerdem: kein Schlüsselmaterial im Repo.
   Der ECHTE apksigner läuft nur im GitHub-Build (Schritt „Selbsttest“); hier wird die Steuerlogik und der Schutz gegen Fehlsignaturen geprüft. */
const fs=require('fs'),path=require('path'),os=require('os'),cp=require('child_process');
let ok=0,bad=0;const T=(n,c,x)=>{if(c){ok++;console.log('PASS',n)}else{bad++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x))}};
const ROOT=path.join(__dirname,'..');
const sh=fs.readFileSync(path.join(ROOT,'scripts/rotate-signing.sh'),'utf8'),wf=fs.readFileSync(path.join(ROOT,'.github/workflows/build-apk.yml'),'utf8');
T('Skript bricht bei jedem Fehler ab (set -euo pipefail), kennt selftest und real',/set -euo pipefail/.test(sh)&&/selftest\)/.test(sh)&&/real\)/.test(sh));
T('Skript hat gültige Bash-Syntax',cp.spawnSync('bash',['-n',path.join(ROOT,'scripts/rotate-signing.sh')]).status===0);
const iB=wf.indexOf('gradlew assembleDebug'),iS=wf.indexOf('rotate-signing.sh selftest'),iR=wf.indexOf('rotate-signing.sh real'),iN=wf.indexOf('APK benennen');
T('Workflow: nach dem Bau erst Selbsttest, dann echte Rotation, dann APK benennen/Release',iB>0&&iB<iS&&iS<iR&&iR<iN,[iB,iS,iR,iN]);
T('Workflow nutzt die Secrets ANDROID_KEYSTORE2_B64 / _PASS / ANDROID_KEY2_ALIAS und reicht den alten Schlüssel durch',/secrets\.ANDROID_KEYSTORE2_B64/.test(wf)&&/secrets\.ANDROID_KEYSTORE2_PASS/.test(wf)&&/secrets\.ANDROID_KEY2_ALIAS/.test(wf)&&/KS_PASS: \$\{\{ secrets\.ANDROID_KEYSTORE_PASS/.test(wf));
/* kein Schlüsselmaterial im Repo */
const files=cp.execSync('git ls-files',{cwd:ROOT}).toString().split('\n').filter(Boolean);
const ALT=/\.beta"/.test(fs.readFileSync(path.join(ROOT,'capacitor.config.json'),'utf8'))?'':'signing/sunshine.p12';   // nur in der Haupt-App liegt der alte, ausgemusterte Schlüssel noch im Repo
const KEYS=files.filter(f=>/\.(p12|jks|keystore|pfx|pem)$/i.test(f)&&f!==ALT);T('Keine Schlüsseldatei im Repo (Haupt-App: nur der ausgemusterte alte)',KEYS.length===0,KEYS);
const leak=files.filter(f=>!/\.(png|jpg|jpeg|gif|mp4|webp|ico|sf2|sf3|wav|mp3|zip|woff2?)$/i.test(f)&&!/^tests\/signing_test\.cjs$/.test(f)&&!/^www\/assets\//.test(f)).filter(f=>{try{const t=fs.readFileSync(path.join(ROOT,f),'utf8');return /-----BEGIN (RSA |EC |ENCRYPTED )?PRIVATE KEY-----/.test(t)||/MIIK[A-Za-z0-9+\/]{200,}/.test(t)}catch(e){return false}});
T('Kein privater Schlüssel und kein Base64-Keystore in Textdateien',leak.length===0,leak);
/* Ablauf mit Attrappen-apksigner */
const W=fs.mkdtempSync(path.join(os.tmpdir(),'sg-')),SDK=path.join(W,'sdk/build-tools/34.0.0');fs.mkdirSync(SDK,{recursive:true});
const fake=`#!/usr/bin/env node
const fs=require('fs'),cp=require('child_process');const a=process.argv.slice(2),cmd=a[0];
const g=(k,from=0)=>{const i=a.indexOf(k,from);return i<0?null:a[i+1]};
const pw=v=>v.startsWith('env:')?process.env[v.slice(4)]:v.replace(/^pass:/,'');
const fp=(ks,pass,al)=>{const o=cp.spawnSync('keytool',['-list','-v','-keystore',ks,'-storetype','PKCS12','-storepass',pass,'-alias',al]).stdout.toString();return (o.match(/SHA256: *([0-9A-F:]+)/)||[])[1].replace(/:/g,'').toLowerCase()};
if(cmd==='rotate'){const o=a.indexOf('--old-signer'),n=a.indexOf('--new-signer');const old=fp(g('--ks',o),pw(g('--ks-pass',o)),g('--ks-key-alias',o)),nw=fp(g('--ks',n),pw(g('--ks-pass',n)),g('--ks-key-alias',n));fs.writeFileSync(g('--out'),JSON.stringify({old,nw}));}
else if(cmd==='sign'){const lf=g('--lineage'),l=lf?JSON.parse(fs.readFileSync(lf)):{old:''};const ni=a.indexOf('--next-signer');if(ni>=0&&process.env.FAKE_BAD==='nonext')process.exit(1);if(ni<0&&a.includes('--v1-signing-enabled')&&a[a.indexOf('--v1-signing-enabled')+1]==='true'&&lf)process.exit(1);const me=fp(g('--ks',Math.max(ni,0)),pw(g('--ks-pass',Math.max(ni,0))),g('--ks-key-alias',Math.max(ni,0)));fs.writeFileSync(g('--out'),fs.readFileSync(a[a.length-1]).toString().replace(/[|]SIGNED:.*$/,'')+'|SIGNED:'+me+'|LIN:'+l.old);}
else if(cmd==='lineage'){const l=JSON.parse(fs.readFileSync(g('--in')));const x=process.env.FAKE_BAD==='reverse'?[l.nw,l.old]:[l.old,l.nw];console.log('Signer #1 certificate SHA-256 digest: '+x[0]);console.log('Signer #2 certificate SHA-256 digest: '+x[1]);}
else if(cmd==='verify'){const t=fs.readFileSync(a[a.length-1],'utf8');const m=t.match(/SIGNED:([0-9a-f]+)/);if(process.env.FAKE_BAD!=='nov3')console.log('Verified using v3 scheme (APK Signature Scheme v3): true');const o=t.match(/LIN:([0-9a-f]+)/);console.log('Signer #1 certificate SHA-256 digest: '+(process.env.FAKE_BAD==='spaet'&&a.includes('--min-sdk-version')&&o?o[1]:(m?m[1]:'?')));}
else process.exit(9);`;
fs.writeFileSync(path.join(SDK,'apksigner'),fake,{mode:0o755});
const mk=(n,al)=>{const f=path.join(W,n+'.p12');cp.spawnSync('keytool',['-genkeypair','-keystore',f,'-storetype','PKCS12','-alias',al,'-keyalg','RSA','-keysize','2048','-validity','30','-dname','CN='+n,'-storepass','pw'+n+'123','-keypass','pw'+n+'123']);return f};
const old=mk('alt','kalt'),nw=mk('neu','kneu');
fs.mkdirSync(path.join(W,'repo/signing'),{recursive:true});fs.copyFileSync(old,path.join(W,'repo/signing/sunshine.p12'));
const apk=path.join(W,'repo/app.apk');
const run=(args,env={})=>{fs.writeFileSync(apk,'APK');const r=cp.spawnSync('bash',[path.join(ROOT,'scripts/rotate-signing.sh'),...args],{cwd:path.join(W,'repo'),env:{...process.env,ANDROID_HOME:path.join(W,'sdk'),...env}});return {st:r.status,out:r.stdout.toString()+r.stderr.toString(),apk:fs.readFileSync(apk,'utf8')}};
let r=run(['selftest',apk]);T('Selbsttest-Modus läuft durch (Wegwerf-Schlüssel, Attrappe)',r.st===0&&/Selbsttest der Signatur-Rotation bestanden/.test(r.out)&&r.apk==='APK',r.out.slice(-300));
r=run(['real',apk],{KS2_B64:''});T('Real ohne neuen Schlüssel: nichts ändern, Erfolg (die Signatur bleibt wie bisher)',r.st===0&&r.apk==='APK'&&/Kein neuer Schl/.test(r.out),r.out.slice(-200));
const b64=fs.readFileSync(nw).toString('base64');
r=run(['real',apk],{KS2_B64:b64,KS2_PASS:'pwneu123',KS2_ALIAS:'kneu',KS_PASS:'pwalt123',KS_ALIAS:'kalt'});
const fpNew=cp.spawnSync('keytool',['-list','-v','-keystore',nw,'-storetype','PKCS12','-storepass','pwneu123','-alias','kneu']).stdout.toString().match(/SHA256: *([0-9A-F:]+)/)[1].replace(/:/g,'').toLowerCase();
T('Real mit neuem Schlüssel: APK wird mit dem NEUEN Schlüssel neu signiert, Herkunftsnachweis zum alten',r.st===0&&r.apk.includes('SIGNED:'+fpNew)&&/Rotation ok/.test(r.out),r.out.slice(-250));
r=run(['real',apk],{KS2_B64:b64,KS2_PASS:'falsch',KS2_ALIAS:'kneu',KS_PASS:'pwalt123',KS_ALIAS:'kalt'});T('Falsches Passwort: Abbruch, APK bleibt unverändert',r.st!==0&&r.apk==='APK',r.out.slice(-200));
r=run(['real',apk],{KS2_B64:b64,KS2_PASS:'pwneu123',KS2_ALIAS:'kneu',KS_PASS:'pwalt123',KS_ALIAS:'kalt',FAKE_BAD:'reverse'});T('Herkunftsnachweis in falscher Reihenfolge: Abbruch, APK unverändert',r.st!==0&&r.apk==='APK'&&/Reihenfolge/.test(r.out),r.out.slice(-200));
r=run(['real',apk],{KS2_B64:b64,KS2_PASS:'pwneu123',KS2_ALIAS:'kneu',KS_PASS:'pwalt123',KS_ALIAS:'kalt',FAKE_BAD:'nov3'});T('APK ohne v3-Signatur: Abbruch, APK unverändert',r.st!==0&&r.apk==='APK',r.out.slice(-200));
r=run(['real',apk],{KS2_B64:b64,KS2_PASS:'pwneu123',KS2_ALIAS:'kneu',KS_PASS:'pwalt123',KS_ALIAS:'kalt',FAKE_BAD:'nonext'});T('Weg A scheitert: Ersatzweg B (nur neuer Schlüssel, ohne v1) signiert trotzdem korrekt',r.st===0&&r.apk.includes('SIGNED:'+fpNew)&&/Ersatzweg B/.test(r.out),r.out.slice(-250));
T('Weg A: alter Schlüssel zuerst, neuer als --next-signer, v1 an (wie vom echten apksigner verlangt)',/--next-signer/.test(sh)&&/--v1-signing-enabled true/.test(sh));
const E={KS2_B64:b64,KS2_PASS:'pwneu123',KS2_ALIAS:'kneu',KS_PASS:'pwalt123',KS_ALIAS:'kalt'};
r=run(['real',apk],{...E,KS2_FP:fpNew.toUpperCase().match(/../g).join(':')});T('Erwarteter Fingerabdruck stimmt (mit Doppelpunkten, groß): Rotation läuft',r.st===0&&/Fingerabdruck des neuen Schlüssels stimmt/.test(r.out)&&r.apk.includes('SIGNED:'+fpNew),r.out.slice(-250));
r=run(['real',apk],{...E,KS2_B64:'',KS2_FP:fpNew});T('Secret fehlt, Fingerabdruck ist vorgegeben: Abbruch statt APK mit altem Schlüssel',r.st!==0&&r.apk==='APK'&&/ANDROID_KEYSTORE2_B64 fehlt/.test(r.out),r.out.slice(-250));
r=run(['real',apk],{...E,KS2_B64:' '+b64.slice(0,900)+'\n '+b64.slice(900)+' ',KS2_PASS:' pwneu123\n',KS2_ALIAS:'kneu ',KS2_FP:fpNew});T('Mitkopierte Leerzeichen/Umbrüche in den Secrets stören nicht',r.st===0&&r.apk.includes('SIGNED:'+fpNew),r.out.slice(-250));
r=run(['real',apk],{...E,KS2_B64:'"'+b64.slice(0,500)+'…',KS2_FP:fpNew});T('Kaputter Base64-Wert: klare Meldung mit Zeichenzahl, APK unverändert, Wert steht nicht im Log',r.st!==0&&r.apk==='APK'&&/kein gültiger Base64-Text \(\d+ Zeichen/.test(r.out)&&!r.out.includes(b64.slice(0,60)),r.out.slice(-250));
r=run(['real',apk],{...E,KS2_FP:'AA:BB:CC'});T('Falscher Fingerabdruck: Abbruch, APK unverändert',r.st!==0&&r.apk==='APK'&&/anderen Fingerabdruck/.test(r.out),r.out.slice(-250));
r=run(['real',apk],{...E,KS2_PASS:'falsch',KS2_FP:fpNew});T('Falsches Passwort mit Fingerabdruck-Prüfung: klare Meldung, APK unverändert',r.st!==0&&r.apk==='APK'&&/nicht lesbar/.test(r.out),r.out.slice(-250));
r=run(['real',apk],{...E,FAKE_BAD:'spaet'});T('Neuer Schlüssel gilt erst für spätere Android-Versionen: Abbruch, APK unverändert',r.st!==0&&r.apk==='APK'&&/gilt der neue Schlüssel nicht/.test(r.out),r.out.slice(-250));
T('Neuer Schlüssel gilt ab Android 9 (SDK 28), Fingerabdruck steht im Workflow',/ROT_MIN_SDK:-28/.test(sh)&&(sh.match(/--rotation-min-sdk-version/g)||[]).length>=2&&/KS2_FP: "([0-9A-F]{2}:){31}[0-9A-F]{2}"/.test(wf));
fs.copyFileSync(nw,path.join(W,'repo/signing/sunshine.p12'));
r=run(['real',apk],{KS2_B64:b64,KS2_PASS:'pwneu123',KS2_ALIAS:'kneu',KS_PASS:'pwneu123',KS_ALIAS:'kneu'});T('Alter = neuer Schlüssel: Abbruch (keine Scheinrotation)',r.st!==0&&r.apk==='APK'&&/identisch/.test(r.out),r.out.slice(-200));
fs.rmSync(W,{recursive:true,force:true});
console.log(`\n${ok} ok / ${bad} fail`);process.exit(bad?1:0);
