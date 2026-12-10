# DAW-Beat – Testkanal für Sunshine@R DAW Studio

Hier wird zuerst ausprobiert, was später in den Haupt-Repo (`DAW-Studio-by-Sunshine-R`) wandert. Start-Stand: Version 1.49.

- **Eigene App:** App-ID `de.sunshiner.stemdaw.beta`, Name „DAW Beta“ – läuft neben der normalen App, mit getrennten Daten.
- **Eigener Schlüssel:** Die Signatur liegt nicht im Repo, sondern nur als GitHub-Secrets (`ANDROID_KEYSTORE_B64`, `ANDROID_KEYSTORE_PASS`, `ANDROID_KEY_ALIAS`). Ohne diese Secrets bricht der Build ab. Für die Schlüsselrotation (ab 1.69) optional zusätzlich `ANDROID_KEYSTORE2_B64`, `ANDROID_KEYSTORE2_PASS`, `ANDROID_KEY2_ALIAS` (neuer Schlüssel); der alte bleibt dann als Herkunftsnachweis im Build.
- **Eigene Updates:** Live-Update, Update-Hinweise und Vorschau lesen automatisch aus diesem Repo (der Repo muss dafür öffentlich sein).
- **Übernehmen:** Was getestet und für gut befunden ist, wird in den Haupt-Repo kopiert.

---

# Sunshine@R DAW Studio – Quellen

Dieser Ordner ist die **Quelle** der App. Das Ergebnis des Baus ist eine einzige Datei:
`dist/index_ueberarbeitet.html` – sie wird als `www/index.html` ins Android-Repo gelegt (Live-Update und APK-Bau
bleiben unverändert, siehe `ANLEITUNG.md` im Android-Zusatzpaket).

Stand: Version 1.73 (Jam: Rückblick, Originalton). Davor 1.72 (Jam: Tonart-Einrasten), 1.71 (Jam, Stufe 2: Spielfläche), 1.70 (Jam, Stufe 1: Pads), 1.69 (Signatur-Rotation, Vorbereitung), 1.68 (DJ-Pult: großes Regler-Fenster), 1.67 (Gain, Loop, Cue), 1.66 (Klang-Knöpfe je Deck), 1.65 (DJ-Pult: Looks), 1.64 (DJ-Pult-Optik nach Vorlage), 1.63 (DJ-Pult-Optik), 1.62 (DJ-light: Nudge, Marker, Automix), 1.61 (DJ-light: Tempo, BPM, Sync), 1.60 (DJ-light: große Dateien, Optik, Ränder), 1.59 (DJ-light, Stufe 1), 1.58 (Playlists), 1.57 (Klangprofile), 1.56 (Freier Equalizer), 1.55 (Wellenform-Leiste und Marker), 1.54 (Titel überblenden), 1.53 (DJ Sunny ruckelfrei, folgt dem Tempo; Doku aufgeräumt), 1.52 (kleines Cover, Vollbild), 1.51 (Labor: DJ Sunny), 1.50 (Eigen-Regler einklappbar, Beta-Kanal), 1.49 (Dockbar-Reihenfolge). Der Bau aus Stufe 1 war Byte für Byte gleich 1.30; ab 1.31 sind die gemeinsamen Bausteine (unten) eingebaut, ab 1.32 laufen Takt und Beobachter zentral und die App ruht im Leerlauf.

## Bauen und testen

```
python3 build.py              # erzeugt dist/index_ueberarbeitet.html und dist/assets
tests/runall.sh               # alle Regressionstests gegen dist/ (Ergebnis: tests/ergebnis.txt)
node tests/kompat_test.cjs dist <ordner-mit-alter-index_ueberarbeitet.html>   # Daten der alten Version in der neuen lesen (einmalig pro Umbau)
```

Voraussetzungen: Python 3, Node, Playwright mit Chromium (global installiert, `npm root -g`). Der Bau braucht Node + Playwright,
weil das Tailwind-CSS beim Bauen vorberechnet wird. Die Export-Tests brauchen `ffmpeg`/`ffprobe`, der Backup-Test `jszip`
unter `/opt/npm-tools/node_modules`. Alle Tests laufen in einem Headless-Browser ohne Netz; auf einem echten Handy und in einem
echten GitHub-Actions-Lauf sind sie nicht gelaufen.

## Die Themenbereiche (`src/`)

| Ordner | Inhalt |
|---|---|
| `kern/` | Gemeinsame Bausteine (`bausteine.js`), Zustand und Spuren (`dawState`), kleine Helfer, Start/Initialisierung, Zusammenbau des Grundgerüsts (`grundgeruest.py`) |
| `layout/` | Aufbau und Bedienung: Grundgerüst (HTML-Teile), Spuren-Ansicht, Piano-Roll, Drum-Sequencer, Mixer-Ansicht, Animations-Takt, Toast; `dock/` (untere Leiste, großes Fenster), `ui2/` (Transport, Bereichsfenster), `startseite/` (Startseite, Home-Dock), `optionen/` (Optionen-Navigation) |
| `design/` | Themen, Akzente, Effekte, Icons, Intro; Basis-CSS und Theme-CSS, Tailwind-Vorberechnung (`tailwind/`), Optionen-Dialog (Design-Teil) |
| `audio/` | Audio-Engine, Synthesizer, MIDI-Datei und Web-MIDI, Muster-Generator, WAV-Export; `player/` (Player, Klang-Voreinstellungen, Tags), `mixer/` (Automation, Lautheit), `export/`, `clips/`, `kreativ/` (Tonart, Beat-Slicer, Import-Assistent), `cover_tags/`, `jam/` (Labor „Jam“: Pads aus Spur-Slices) |
| `plugins/` | Instrumente und FX-Rack, SoundFont (sf2), `spessa/` (Soundfont-Kern, Runner, Worklet – Datenblöcke der Seite) |
| `ki/` | Audio→MIDI (DSP), Basic Pitch, Assistent und Rechenkern |
| `projekt/` | Projektbibliothek, Import/Undo/Reset, Demo-Stems und Dateiimport, Autosave, Speicher-Sparer |
| `hilfe/` | Hilfe, „Was ist neu“, Live-Update und Updater, Selbstcheck (health), Feedback |
| `android/` | `patch-android.cjs` und `sw.js` als Referenzkopie. **Maßgeblich ist die Kopie im Android-Repo (`scripts/patch-android.cjs`)**; bei Änderung beides angleichen |
| `patches/` | Bau-Skripte (siehe unten) |

Außerhalb von `src/`: `assets/` (Logo, Icon, Intro, `vendor/jszip`), `tests/` (84 Testdateien + `fixtures/`), `tools/` (Prüfskripte, Spessa-Bau-Kit),
`CHANGELOG.md` (oberster Abschnitt = „Was ist neu“ in der App, die Version der App wird daraus gelesen), `VORSCHAU.md`, `feedback_to.txt`.

## Gemeinsame Bausteine (`src/kern/bausteine.js`, lädt vor allen anderen Modulen)

- **`SunUtil`**: `esc` (HTML-Text), `escQ` (zusätzlich `'`), `clamp`, `say` (Toast, nie ein Fehler), `safe` (Funktion ausführen, Fehler ins Log). Module holen sich, was sie brauchen:
  `const { esc, clamp, say } = window.SunUtil;`. Absichtlich noch eigene Kopien: die reinen Rechenkerne (`*_core.js`, `sound.js`), damit sie ohne Seite testbar bleiben, der `esc` im Optionsmenü, der `say` des Assistenten (mit Log-Rückfall) und das `safe` der Startseite (mit Log-Marke).
- **`SunStore`**: Einstellungen im Browser-Speicher. `SunStore.merge(objekt, schlüssel)` lädt gespeicherte Werte in ein Standard-Objekt, `SunStore.save(schlüssel, objekt)` speichert; dazu `get/set/del/json`. Alles abgesichert (gesperrter Speicher wirft nie).
- **`SunIDB`**: alle IndexedDB-Datenbanken der App (`DEFS` = Name + Stores). `SunIDB.open('projects')`, `SunIDB.tx(schlüssel, stores, modus, fn)`, `SunIDB.req`, `SunIDB.done`. Neue Datenbanken nur hier eintragen. Ausnahme: Sicherung/Wiederherstellung in `hilfe/updater.js` öffnet Datenbanken bewusst generisch.

- **`SunTick`**: EIN gemeinsamer Taktgeber (Raster 250 ms) statt vieler `setInterval`. `SunTick.every(ms, fn, {hidden})` (läuft im Vielfachen von 250 ms; ohne `hidden` pausiert die Aufgabe im Hintergrund und holt beim Zurückkehren nach), `SunTick.rate(handle, ms)` (Takt ändern, z. B. im Leerlauf langsamer), `SunTick.stop(handle)`. Ohne Aufgaben steht der Takt still. Neue wiederkehrende Aufgaben **nicht** mit `setInterval` bauen.
- **`SunLazy`**: Bibliotheken erst bei Bedarf laden. `await SunLazy.zip()` liefert JSZip (lokale Kopie `assets/vendor/…`, sonst CDN, sonst Fehler; nach Fehlschlag ist ein neuer Versuch möglich). JSZip steht **nicht mehr** beim Start als `window.JSZip` bereit – Code muss `const JSZip = await SunLazy.zip();` aufrufen (im Leerlauf kurz nach dem Start wird sie ohnehin vorgeladen). Neue schwere Bibliotheken ebenso über `SunLazy.once(...)`. Messung: `tools/pruefskripte/audit_start.cjs <absoluter-dist-pfad> [drossel] [läufe]` (Startzeit je Skriptblock, CPU gedrosselt).
- **`SunDOM`**: EIN Beobachter für „Element erscheint“. `SunDOM.mount(id, fn)` (je Element einmal, z. B. Optionsmenü-Abschnitte) und `SunDOM.on(selektor, fn)`.
- **Leerlauf der Zeichenschleife** (`layout/animation_loop.js`): Die Oberfläche zeichnet nur bei Wiedergabe, Aufnahme oder offenem Mixer sowie nach Berührung/Taste; sonst ruht `requestAnimationFrame`. Wer künftig etwas Dauerhaftes animiert, muss dafür sorgen, dass es sich selbst beendet (Beispiel: Pulse im Cover-Effekt verfallen nach 0,7 s). `tests/takt_test.cjs` prüft Ruhe, Wiederanlauf und die Zahl der Timer/Beobachter; `tools/pruefskripte/audit_wakeups.cjs <absoluter-dist-pfad> [hidden|home]` misst Aufwachen pro Sekunde.

**Namen bleiben stabil.** Schlüssel und Datenbanknamen wurden NICHT umbenannt: Eine Umbenennung brächte nur Optik, aber das Risiko, dass Nutzer ihre Daten „verlieren“. `tests/kompat_test.cjs` prüft das mit echten Daten der alten Version.

| Datenbank | Stores | Zweck |
|---|---|---|
| `SunshineRStemStudioProjects` | `projects` | Projektbibliothek |
| `SunshineHome` | `idx` | Index der Startseite |
| `SunshineAutosave` | `meta`, `buf` | Autosave |
| `sunshine-soundfonts` | `meta`, `data` | importierte SoundFonts |
| `sunshine-player` | `kv` | Player-Sitzung, Ordner-Verlauf |
| `SunshineStemCache` | `stems` | Zwischenablage beim Import |

Schlüssel im Browser-Speicher (alle mit Präfix `sunshine.`): `ui`, `theme`, `tpdock`, `layout`, `fx`, `intro`, `home`, `news`, `help`, `live`, `update`, `feedback`, `preview`, `player`, `player.pos`, `assistant`, `autosave`, `saver`, `cover`, `cover.last`, `dock`, `midigroup`, `optnav`, `perf`, `alive`, `errlog`, `bp.cached`, `spessa.enabled`.

## Player: Laden auf Android

- **Direkter Weg (neue APK):** `SunshineMediaPlugin.cacheFile` (in `android/patch-android.cjs`) kopiert die Datei aus dem Ordner-Dialog nativ nach `cache/player/` (höchstens 2 Titel, beim Start geleert); die Seite spielt per `Capacitor.convertFileSrc` direkt davon (Bereichsabfragen = Spulen). Fehlt die Methode (alte Hülle) oder schlägt sie fehl, nutzt `load()` den alten Weg; spielt die URL nicht, gibt es genau einen Rückfall je Titel (`t.noStream`).
- **Alter Weg:** `natBlob` liest in 2-MB-Stücken über die Brücke, fragt das nächste Stück vor dem Umwandeln an (`b64buf` ohne Zeichen-Schleife), meldet Fortschritt und bricht ab, wenn ein anderer Titel gewählt wird.
- **Hintergrund-Scan** (`scan()`) wartet mit `waitQuiet()`, solange `busyLoad` > 0.
- Tests: `tests/player6_test.cjs` (Mock-Plugin mit echtem Bereichs-Server). Der Java-Teil wurde mit Stub-Klassen übersetzt und die Kopierlogik mit echten Dateien geprüft, aber nicht auf einem Gerät.

## Ebenen (z-index) und `!important`

- **Ebenen:** Alle Fenster/Leisten/Meldungen benutzen `var(--z-…)` aus der Liste ganz oben in `src/design/basis.css` (von `--z-header` 40 bis `--z-max`). **Keine neuen Zahlen ab 40 im Code**, neue Ebene = neuer Eintrag in der Liste (aufsteigend halten). Gleiche Zahl = gleiche Ebene (bei Gleichstand zählt die Reihenfolge im Dokument). Kleine Werte 0–10 innerhalb einer Komponente bleiben lokal. In Tailwind-Klassen: `z-[var(--z-dialog)]`. `tests/ebenen_test.cjs` prüft die echten Werte aller Fenster gegen `tests/fixtures/ebenen.json` (nach bewusster Änderung: `node tests/ebenen_test.cjs dist --schreiben`).
- **`!important`:** 227 Angaben in 83 Regeln (Stand 1.34), fast alle gewollt: Designs überschreiben Tailwind-Klassen (`html[data-theme=…] …`), `[hidden]`/`display:none`-Wächter, Handy-Anpassungen der Leiste, „Bewegung reduzieren“. Ein Messlauf (`tools/pruefskripte/audit_important.cjs`, 14 Zustände × 5 Designs) fand 31 Regeln, die in den getesteten Zuständen auch ohne `!important` gleich aussehen, 15 nötige und 37 in keinem Zustand sichtbare. Entfernt wurde nichts: Die „überflüssigen“ sind zum Teil Wächter, die nur in nicht getesteten Zuständen greifen. Neue `!important` nur mit Grund (Kommentar).
- **Bildvergleich:** `tools/pruefskripte/shots_vergleich.cjs <dist-alt> <dist-neu>` rendert 14 Ansichten in allen fünf Designs und vergleicht Pixel für Pixel (Rauschen bis 120 Pixel zählt als gleich). Vor jeder Änderung am Stil-Code gegen den letzten Stand laufen lassen.

## Wie der Bau funktioniert

1. `src/kern/grundgeruest.py` setzt das Grundgerüst (Basis-Seite) aus den Dateien unter `src/layout/grundgeruest/` (HTML-Teile) und den
   Skript-/Style-Blöcken zusammen. Der große Kern ist in Abschnitte geteilt (Zustand, Engine, Synthesizer, Export, Ansichten …); die
   Abschnitte werden in der Reihenfolge der Liste mit Zeilenumbruch verbunden, **die Reihenfolge nicht ändern**: alle Abschnitte teilen sich einen Gültigkeitsbereich.
2. `src/patches/build_ai.py` führt die übrigen Bau-Skripte aus (`build_clips/autosave/mix/creative/home.py`). Seit dem Aufräumen nach 1.40 stehen **alle Textersetzungen fest in den Quelldateien**
   (72 `once(...)`-Ersetzungen, die Namensersetzung „Stem DAW Studio" → „DAW Studio" und die Clips-Löschung beim Import). Die Skripte setzen nur noch **erzeugte Blöcke** ein, die vor `</head>` bzw.
   an einer Marke landen (UI2-CSS, Clips-Kern, Startseiten-Frühskript, Polish-CSS/JS, Build-Marke, Icon-Skript). Dort ist die Reihenfolge Absicht und die Einfügung per `once(h, alt, neu, name)` abgesichert (schlägt der Bau fehl, ist die Marke weg).
3. `build_polish.py` baut das Polish-Bündel (CSS + Module), liest `CHANGELOG.md`/`VORSCHAU.md` und trägt Version, Neuigkeiten und Vorschau ein.
4. `build_tw.py` berechnet Tailwind vor (Node + Playwright) und ersetzt das Laufzeit-Skript durch ein fertiges `<style>`.

## Regeln für die Weiterarbeit

- Texte direkt in der Quelldatei ändern (kein neues Patch-Skript für Textersetzungen anlegen). Nur an den Dateien in `src/` ändern, nie an `dist/`. Danach `python3 build.py` und `tests/runall.sh`.
- Pro Lieferung: Eintrag oben in `CHANGELOG.md` (`## 1.39 · 2026-11-21 · Titel`, dann `- Neu:` / `- Besser:` / `- Hinweis:`). Versionsangaben in versionsabhängigen Tests (`v114_test.cjs` u. a.) mitziehen.
- Änderungen nur an `index.html`, `CHANGELOG.md`, `VORSCHAU.md` → Live-Update genügt. Änderungen an `patch-android.cjs` oder `assets/` → neue APK nötig.
- Neue Funktion gehört in genau einen Bereich. Querbezüge zwischen Bereichen laufen über die vorhandenen Schnittstellen (`window.Home`, `TpDock`, `Player`, `Saver`, `Autosave` …).

## Noch nicht erledigt (bewusst)

- Doppelte CSS-Regeln gibt es nicht (Selektor + Inhalt identisch: 0); 53 Selektoren kommen mehrfach vor, meist bewusst (Grundstil + Design-Variante). Zusammenlegen brächte kaum Platz und Reihenfolge-Risiko.
- Nicht im Paket: der Signier-Schlüssel (`sunshine.p12`), ältere Zwischenstände (`index_before_*.html`), Screenshots und Versuchsordner. Sie werden für den Bau nicht gebraucht.

### Rundung (ab 1.37)
Alle Rundungen in Stilen laufen über Faktoren aus `src/layout/ui2/ui2.css`: `--rk` (Eckig 0,45 · Normal 1 · Extra rund 1,45), `--r-pill` und `--r-circle`. Neue Stile schreiben `border-radius:calc(16px * var(--rk,1))`, Pillen `var(--r-pill,999px)`, runde Tasten `var(--r-circle,50%)`. Punkte, Schalter und Pegel bleiben absichtlich fest. `tools/pruefskripte/audit_rundung.cjs <dist> sharp` und `audit_emoji.cjs <dist>` listen Abweichungen; `tests/rundung_test.cjs` prüft sie.

### Effekte (ab 1.38)
- Zeichner: `FxView` in `src/audio/cover_tags/cover.js` malt Rechtecke (Cover quadratisch, Dockbars breit). Gemeinsame Einstellungen (`cleanCfg`): Effekt, Stärke, Bewegung (`music`/`anim`/`static`), Farbe, Größe, Helligkeit, Transparenz, Tempo, Linienstärke. `drive()` entscheidet pro Bild, ob gezeichnet wird; „Starr“ und „Zur Musik“ ohne Musik halten die Schleife an.
- `Cover.rim(host, opts)` legt eine Zeichenfläche über eine Leiste. `src/layout/dock/dockfx.js` nutzt sie für `#bottom-nav`, `#pl-dock`, `#hm-dock` (Speicher `sunshine.dockfx`, Standard aus). `Cover.ui` ist der gemeinsame Baukasten für die Regler in den Optionen.
- Rand-Effekte (`src/design/effekte/fx.js/.css`): CSS-Animationen mit `steps()` (≈24 Bilder/s), Modi über `data-fx-mode`, Tempo über `--fx-s`, Pegel (nur „Zur Musik“) über `--fx-lvl`, Ansicht über `data-fx-view`; `.fx-h` (Startseite) und `.fx-p` (Player) markieren die Flächen.

### Layout und Leistung (ab 1.39)
- `--sx` (ui2.css, Standard 6 px) ist der gemeinsame Seitenabstand: Kopfzeile, Spurfenster, Werkzeuge, Player-Leiste und alle Dockbars nutzen ihn, damit alles gleich breit ist. Dockbars sind `bottom:0`; `html.pl-open`/`html.hm-open` sperren das Scrollen der Seite dahinter.
- `SunPerf` (`bausteine.js`): Leistungs-Wächter. Module melden Aufwendiges mit `SunPerf.heavy(fn)` und lesen `SunPerf.level()` (0 voll, 1 sparsam, 2 minimal); Auswahl in Optionen → Effekte → „Leistung“, Speicher `sunshine.perf`, Zustand als `html[data-perf]`.
- Player-Liste: `paintList()` baut nur neu, wenn sich die Titelfolge ändert, sonst werden die vorhandenen Zeilen angepasst; das Einlesen pausiert kurz nach Berührungen.

### Zentrale und Startansicht (ab 1.40; Seitenreihenfolge seit 1.49)
- `src/layout/dock/zentrale.js/.css`: `Zentrale.pane(ansicht)` baut die Seite mit sechs Tasten (Startseite, DAW, Player, Feedback, Optionen, Anleitung), `Zentrale.go('home'|'daw'|'player')` wechselt die Ansicht (schließt die alte, öffnet die neue), `Zentrale.strip(host, …)` ist die wischbare Seiten-Leiste (Player-Dock nutzt eigene Markup-Variante `.pl-dk-*`, die Startseite `.zt-scroll`). `html.zt-on` blendet die alten Knöpfe aus (Player/Startseite), `html.tp-dock` die Menüpunkte im ☰-Menü – die Elemente bleiben im Dokument.
- Dockbars (Reihenfolge seit 1.49, links→rechts Zentrale · Playleiste · Zusatzleiste): DAW-Leiste (`tpdock.js`) `PANES=['zt','tp','tabs']` (Start auf `tp`); Player-Dock `pl-dkp-zt · ctl · snd` (öffnet auf `ctl`); Startseiten-Dock (`homedock.js`) `zt · play · snd · pl`/`daw` (die andere Seite; ohne laufende Musik nur `zt · snd`); `HmDock.state()` liefert `visible` (Playbar da), `dock`, `pane`, `panes`; `HmDock.goPane(id)`. Frühere Fassungen (1.40: vier Seiten `tp·tabs·pl·zt`) sind überholt.
- Startansicht: `localStorage 'sunshine.start'` = `home` | `daw` | `player`; der alte Schlüssel `sunshine.home` (`on`/`off`) wird mitgeschrieben und gilt, solange `sunshine.start` fehlt. API `Home.startView()` / `Home.setStartView(v)`. Beim Start mit „Player“ verdeckt `html.pl-pending` die DAW, bis der Player offen ist.

### Dockbars einheitlich, Rand-Seiten, Player-Kopfzeile (ab 1.41)
- Alle drei Dockbars rasten über `Zentrale.settle(scrollEl, fertig)` (`zentrale.js`) auf ganzen Seiten ein: nach 120 ms Ruhe (und nie mitten in einer Berührung) wird auf die nächste Seite gescrollt; erst dann bekommen die Seiten `inert`. Während des Wischens werden nur Punkte/Markierung nachgezogen (`paint(false)` / `mark(false)`).
- DAW-Leiste (`tpdock.js/.css`): Punkte `.td-dots2` (antippbar, `data-td-go`) statt der Pfeile (`.td-sw` per CSS ausgeblendet, im Dokument vorhanden); Transport-Seite = Positionsleiste (`HmDock.mountPane(…,'daw')`, nur die Leiste sichtbar) + echte Tasten in der Reihenfolge Loop · `#btn-td-start` · Play · Stopp · Klick.
- Rand-Effekte nach Seiten: `FX.set({sides:'b'})` (Zeichen `t r b l`, Standard `b`) setzt `html[data-fx-sides="b"]`; fehlt das Attribut, gilt das alte Aussehen. Gilt (ab 1.42) für alle `.fx-edge` – auch Leisten (`.fx-bar`) – und Dialoge (`.fx-win`); Leisten (`.fx-bar`: Kopfleiste, `#bottom-nav`, Player-Kopfzeile) behalten den vollen Rand.
- Tests: `layout3_test.cjs`. `runall.sh` zählt ab jetzt auch Abstürze (Abbruchcode ≠ 0) als Fehler.
- 1.42: `EDGE_SEL` in `fx.js` umfasst zusätzlich `.bw-lcard`, `#bw-root`, `.hm-resume`, `#hm-dock`, `.pl-lh`, `.pl-dock`. `tagWin()` markiert das erste Kind jedes Overlays mit `fixed inset-0` (und `.hm-sheet-bg`) als `.fx-win` – neue Dialoge brauchen keinen Eintrag in `WIN_IDS`. Der Dockbar-Effekt (`dockfx.js`, Canvas-Ring) bleibt eine eigene Einstellung ohne Seiten-Auswahl.
- 1.43: `window.addAudioBlobAsTrack(blob, dateiname, titel)` (`import_undo_reset.js`) legt eine einzelne Audio-Datei als neue Spur an (dekodieren → Undo-Schritt → `createTrack` → `refreshAll`). `Player.toDaw(i)` ruft es für einen Titel auf und prüft vorher mit `Health.memory()` den Speicher (Rückfrage ab Warnstufe, Ablehnung ab Hochstufe). Test: `tospur_test.cjs`.
- 1.44: MP3-Export. `src/vendor/lame.min.js` (lamejs 1.2.x, LGPL, unverändert) wird von `build_polish.py` als `<script type="text/plain" id="lame-src">` ans Seitenende gesetzt (Live-Update genügt, keine Datei in `assets/`). `SunLazy.lame()` führt den Text beim ersten Gebrauch aus. `ExportUI.encodeMp3` wandelt blockweise nach 16 Bit, schreibt ID3v2.3 über `Cover.id3`. Formate `mp3_128/192/320`. Test: `mp3_test.cjs` (ffprobe/ffmpeg).
- 1.45: Schnellwahl. In `zentrale.js` hört ein Dokument-Handler auf Wischen nach oben über `#bottom-nav`, `#pl-dock`, `#hm-dock` und dem Strich `#zt-grip`; `#zt-sheet` zeigt `Zentrale.pane(view())` direkt über der Leiste (Ebene 158, in `back.js`/`home.js`-Inert-Ausnahme eingetragen). DAW-Leiste (`tpdock.js`) hat nur noch tp/tabs/zt, Player-Dock ctl/snd/zt; die Startseite behält ihre Leisten je nach Modus. Tests: `schnellwahl_test.cjs`, angepasst: layout3/zentrale/dock6.
- 1.46: Labor (Beta). `src/layout/optionen/labor.js` (nach `icons.js` geladen) führt die Registry `Labor.register({id,title,desc,status:'beta'|'geplant',needs:'apk'})`, `Labor.isOn(id)`, `Labor.use(id,fn)`, `Labor.set`, `Labor.active`; Zustand in `sunshine.labor`. Eigene Optionen-Kategorie `lab` (optnav, Bereich `#lab-sec`), Feedback-Knopf pro Idee (Bereich „Labor“) und Zeile „Labor eingeschaltet: …“ im Feedback. Neue Ideen immer über das Labor einbauen: bei „aus“ muss alles laufen wie ohne. Test: `labor_test.cjs`.
- 1.47: Anleitung auf Stand. `help.js`: neue Rundgang-Schritte `cover`, `schnell`, `player`; neue Kapitel `zentrale`, `labor`; Mini-Rundgänge `zentrale`, `player`, `cover`, `labor`. Wer ein Feature baut, ergänzt Kapitel und Schritt gleich mit; `anleitung_aktuell_test.cjs` prüft Pflichtbegriffe, veraltete Aussagen und die „Optionen → …“-Pfade.
- 1.48: Schlaf-Timer im Player (`player.js`: `sleepSet`, Mond-Knopf `data-pl=sleep`, Ausblenden über neuen Regler `PlSound.fade` vor der Anzeige, „Nach diesem Titel“ fängt `ended` ab); Kopfzeilen-Knopf `#btn-export-wav` heißt „Export" und öffnet `ExportUI.open('master')` (direkter WAV-Weg bleibt über `__exportMix`). Neuer Test `schlaf_test.cjs`. Kopfleiste: neue Icons `fileDown` (📂 Laden), `folders` (🗂️ Projekte), `upload` (📤 Export); Export-Knopf schmal (`themes.css`).
- 1.49: Dockbar-Seitenreihenfolge links→rechts: Zentrale · Playleiste · Zusatzleiste. `tpdock.js`: `PANES=['zt','tp','tabs']`; `player.js`: `dkIds` Zentrale·Steuerung·Klang, `open()` springt auf die Steuerung; `homedock.js`: `setPanes` mit Zentrale zuerst. Tests (tpdock, layout3, zentrale) auf die neue Reihenfolge angepasst.
- 1.50: Eigen-Regler einklappbar (`player.js`: `S.bandsOpen`, Knopf `data-pl=bandtgl`, in `paintSound`). Test: `eigen_regler_test.cjs`.
- 1.51/1.52: Labor-Idee `sunny-dj` (`src/audio/player/sunny.js/.css`, Videos `assets/sunny-a.mp4`/`sunny-b.mp4`, ohne Ton, zusammen etwa 3 MB – brauchen eine neue APK). `PlSound.onFrame(fn)` meldet jedes Bild der Anzeige (`{c, live, hot, bass, lvl}`); Sunny legt zwei `<video>` in das Eltern-Element der Anzeige-Leinwand (Player-Kopf `#pl-vizbox`, Startseiten-Bühne `#hm-stage`) und blendet die Leinwand aus. Player: `root.pl-sunny` (Kopf 16:9, Cover klein oben rechts, `sunnyMode()` in `fitCover`); Ereignis `sunshine-sunny`. Vollbild `#sunny-fs` (in `back.js` als Überlagerung eingetragen, Ebene `--z-over-player`). Tests: `sunny_test.cjs`.
- 1.70: Labor-Idee `jam` (`src/audio/jam/jam.js/.css`, Menüpunkt `#btn-jam` im `#file-menu`, Vollbild `#jm-root` – in `back.js` als Überlagerung eingetragen, Ebene `--z-over-player`). Pads: je Audio-Spur eine Reihe (4 Spuren je Seite), je 4 Slices aus den ersten vier Takten (`Creative.makeSlices`, erst `transient`, bei weniger als 4 Treffern `grid` in Viertelnoten). Wiedergabe: `AudioBufferSource` → eigenes `GainNode` (4 ms ein, 12 ms aus) → `audioEngine.masterGain`; ein Pad = eine Stimme (erneutes Tippen ersetzt sie), Modus `shot`/`hold`. Der Jam schreibt nichts in `dawState`. API `window.Jam` (`open`, `close`, `state`, `_hit`). Stufen 2–6 siehe Konzept (Einrasten, Fläche, Rückblick, Befehlsbus). Test `jam_test.cjs`.
- 1.71: Jam Stufe 2 – Ansicht „Fläche“ (`jam.js`, Abschnitt „Fläche“: `frow`, `fStart`, `fBend`, `fStop`; Zustand `st.view/fsel/snap/fv/fp`). Eine Spur, vier Spalten = Slices, Höhe = Tonhöhe ±12 Halbtöne über `playbackRate` (setTargetAtTime 20 ms); „Halten“ = `loop` auf dem Slice, „Einzelschuss“ = einmal mit Ausblendung am Ende; höchstens drei Finger, Zeiger über Pointer-Capture. Kopfzeile `.jm-h` bricht um (Hochformat). Test `jam_test.cjs` (50 Prüfungen).
- 1.72: Jam – Option „Tonart“ auf der Fläche (`jam.js`: `SCALES`, `allowed()`, `semisAt()` mit `st.tonart/scale/key`, `detectKeyNow()` über `Creative.detectKey` aus den Spuren ohne Schlagzeug-Namen; Tonzeilen `.jm-nt` mit Notennamen aus `Creative.NAMES`). Skalen Auto/Dur/Moll/Penta; 0 = Grundton. `nameMap()` kürzt „Titel (X)“-Namen auf „X“. Test `jam_test.cjs` (62 Prüfungen).
- 1.73: Jam – Rückblick: alle Jam-Töne laufen über einen Bus (`jamBus()`) zum Master und zu einem `ScriptProcessor`-Ringpuffer (`recStart/recStop`, 40 s, Stereo, nur solange `#jm-root` offen). `capture()` kopiert den Puffer, `revSel()` schneidet die letzten N Takte (1/2/4/8, `barSec()`), `revPlay()` Schleife direkt zum Master (nicht über den Bus), `revToTrack()` legt per `createTrack('audio')` die Spur „Jam-Loop“ an (mit `__dawPushUndo`, Vorlauf `startOffsetMs` wie im Kreativ-Bereich). Original-Ton von Hand: `st.keyRoot`, `rootOf()`. Test `jam_test.cjs` (76 Prüfungen).
- 1.69: Signatur-Rotation (APK-Signaturschema v3, Lineage): `scripts/rotate-signing.sh` (`selftest` mit Wegwerf-Schlüsseln bei jedem Build, `real` nur wenn das Secret `ANDROID_KEYSTORE2_B64` (+ `_PASS`, `ANDROID_KEY2_ALIAS`) gesetzt ist: alter Schlüssel = `signing/sunshine.p12` bzw. Secret `ANDROID_KEYSTORE_B64`, neuer = Secrets; `apksigner rotate` → Lineage, `apksigner sign --lineage`, Prüfung: v3 verifiziert, neuer Fingerabdruck in der APK, Reihenfolge alt→neu im Nachweis, alter ≠ neuer; jeder Fehler bricht den Build ab). Hülle geändert (`patch-android.cjs`-Zeile) → App meldet „neue App-Version“. Test `signing_test` (14, Attrappen-apksigner + echtes keytool; prüft auch, dass kein Schlüsselmaterial im Repo liegt).
- 1.68: `.dj-big` (Kind von `#dj-root`, `hidden`, `z-index:5` lokal): Fenster „Gain & Klang“ mit je Deck vier gedrehten Ranges (`.dj-bk`, `data-b` 3=Gain, 2=Höhen, 1=Mitte, 0=Bass – dieselben `d.eq`-Werte wie die Knöpfe `.dj-kn`, Abgleich in `paint()` solange `st.big`), Wert-Knopf `.dj-bgv` (dB, Tipp = 0). Öffnen nur wenn `pultActive()`, schließt bei Escape/Zurück (`onKey`), „Fertig“ und beim Verlassen des Pult-Layouts (`onRs`). Test `dj_pult_test` (61).
- 1.67: Linke Spalte `.dj-lc` je Deck (Grid-Spalte 42 px neben der Platte): Gain = `d.eq[3]` (±12 dB, `PlSound.trim/trimOf`, GainNode `tr` hinter den Deck-Filtern), Loop (`d.loop/lb/ls/le`, `LB=[2,4,6,8,16]`, Länge = lb·60/`d.bpm` in Medienzeit, `loopTick` per `setInterval` 15 ms nur solange ein Loop an ist; > 0,35 s hinter dem Ende = Loop aus), Cue (`d.cue`, Tipp setzt/springt, 600 ms lang = löschen). Neues Deck laden setzt Loop/Cue zurück. Test `dj_loop_test` (21).
- 1.66: Klang je Deck: `PlSound.attach2` baut je Deck `src→g→lowshelf 200 Hz→peaking 1 kHz→highshelf 4 kHz→E.f[0]` (Analyser dahinter), neue API `eq(el,[dB×3])`/`eqOf(el)`. In `dj.js`: `d.eq=[Bass,Mitte,Höhen]` (−100…+100 % → −26…+9 dB, `eqDb`), `applyEq()` aus `applyFader()` – nur wenn `pultActive()`, sonst flach. Knöpfe = unsichtbare Range-Inputs (`.dj-kn`) über `.dj-knw` (Drehung per `--r`), Doppeltipp = Mitte, Einrasten bei |Wert|<6. Test `dj_pult_test` (49).
- 1.65: Looks der Pult-Ansicht: `SKINS` in `dj.js` (Metall/Stahl/Vintage/Glanz, Wahl in `sunshine.djlook`), `#dj-root[data-skin=N]` setzt nur CSS-Variablen (`--bgx --mixbg --grain --deckend --tint --edge --chrome --vin1-3 --wmc`); neuer Look = ein Eintrag in `SKINS` + ein Variablenblock in `dj.css`. Knopf `.dj-look` nur in der Pult-Ansicht sichtbar. Test `dj_pult_test` (39 → 49 in 1.66); Ring-Maske mit `farthest-side` (mit `circle` war der Positions-Ring seit 1.63 unsichtbar).
- 1.64: `dj-pult` nach Vorlage (Bild vom Nutzer): gebürsteter Metall-Hintergrund (repeating-linear-gradient), Rillen/Glanz auf `.dj-plat::after`, Chrom-Griffe (`--chrome`). Senkrechte Schieber = gedrehte waagerechte Ranges (`container-type:size`, `rotate(-90deg)`): `.dj-trv` (Tempo, im Gleichlauf mit `.dj-tr`, das im Pult ausgeblendet ist) und `.dj-cv` (Kanal-Lautstärke `d.vol` 0–1000, Gain = Überblend-Gain × (vol/1000)², nur wenn `pultActive()` = Klasse + Media-Query). Pegel mit Spitzenmarke (`d.pk`, `<b>`), Schriftzug `.dj-wm`. Test `dj_pult_test` (32).
- 1.63: Labor `dj-pult` (in `dj.js`/`dj.css`, benötigt `dj-light`): `#dj-root.dj-pult` + Media-Query (Querformat, ≥640×330) → Grid `1fr | 150–210 px | 1fr`, `.dj-decks{display:contents}`, je Deck Grid-Zeilen top/wave/Platte (`.dj-plat` mit `.dj-ring` (conic-gradient, `--p`) und `.dj-disc` (CSS-Animation, `--spin`=1,8 s/Rate))/Tasten/Tempo/Marker; Zeit/BPM liegen als Overlay in der Platte. Platte: Tipp = `toggle`, Ziehen = stufenloses `nudge` (±1 bei ±80 px). Pegel: `PlSound.meter(el)` (Analyser je Deck hinter dem Deck-Gain, in `attach2`), `vuStart` (60 ms, −42…0 dB). Test `dj_pult_test`.
- 1.62: DJ-light Nudge/Marker/Automix: Nudge = `pointerdown` auf `.dj-nd` (`setPointerCapture`) setzt `d.nudge` ±1 → `applyTempo` (Rate × (1±`ND`=0,04)), Loslassen/`pointercancel`/`lostpointercapture` zurück; Marker über `WaveSeek.marksOf(key)`/`markAt(key,t)` (gleicher Speicher `sunshine.wave.marks` wie die Flaggen im Player, auch bei ausgeschaltetem `wave-seek`), gelbe Flaggen in `drawWave`; Automix `axCheck` (alle 250 ms im `step`): nahe Ende (`AXS`=8 s, Rate berücksichtigt) → ggf. `nextId` laden, `sync(.., true)`, `axStart` → `axTick` (60 ms, Regler linear 0↔1000, gleichleistige Pegel), am Ende altes Deck pausieren, zurück auf 0, übernächsten Titel laden; Regler anfassen = `axStop`. Test `dj_mix_test` (Hook `DjLight._ax(s)`).
- 1.61: DJ-light Tempo/BPM/Sync: `WaveSeek.detectBpm(x, sr)` (Tiefpass 150 Hz, Energie über ~46 ms gleitend, Energiezuwachs, Autokorrelation mit Kamm 1/½/¼, Bereich 70–180, leichte Vorliebe 90–150, Schwelle `r0>1e-3` gegen Dauertöne) und `peaksOf(b,{bpmOut,dur})` (≤48 MB: aus dem schon dekodierten Puffer, sonst Ausschnitt ab 40 % – WAV direkt, MP3 per `decodeAudioData`). `dj.js`: `tempo` in Promille je Deck → `playbackRate` + `preservesPitch`, Einrasten ±0,3 %, `sync(i)` (Vielfache ×1/×2/×½, Ablehnung >±8 %). Test `dj_tempo_test`.
- 1.60: DJ-light Feinschliff: `WaveSeek.peaksOf(blob,{big,force,onPart})` – ab `MAXMB` (48 MB) nur mit `big` (DJ): `sparsePeaks` liest 360 Stichproben (WAV PCM16 direkt aus dem Datenblock, sonst je 64 KB per `decodeAudioData`, Lücken interpoliert, null bei <50 % Treffern); Zwischenstände über `onPart`. `#dj-root`/`#sunny-fs` nutzen `--sal/--sar` statt rohem `env(safe-area-inset-*)` (der Pixel meldet rechts ~47 px, die auch in Hochkant nicht gelten sollen). Neues Deck-Design (`--c` je Deck, `.dj-eq`, `.dj-times`, Fader-Gestaltung). Test `dj_big_test`.
- 1.59: Labor „dj-light“ Stufe 1 (`src/audio/player/dj.js/.css`): Knopf „DJ“ in `.pl-sh`, Vollbild `#dj-root` (`--z-over-player`, in `back.js` `OVERLAYS`) mit zwei Decks (je eigenes `Audio`, über `PlSound.attach2` im Klang-Graph, Pegel per `PlSound.ramp/level`), gleichleistiger Überblendregler (cos/sin), Wellenform per `WaveSeek.peaksOf`, Titel per `Player.trackBlob(id)`; Player und Decks pausieren einander; Schließen pausiert. Test: `tests/dj_test.cjs`. Geplant: 1.60 Tempo/BPM/Sync, 1.61 Nudge/Sprungmarken/Automix.
- 1.58: Labor „playlists“ (`src/audio/player/playlists.js`): Knopf „Playlists“ in `.pl-lhb`, Dialog in `#pl-rc` (teilt Stile mit `profiles.css`); Playlist `{id,n,k[]}` mit normalisierten Dateinamen (ohne Pfad/Endung, klein) in `localStorage` `sunshine.player.playlists` (max. 20 × 300); Abgleich über Dateiname, Rückfall Titel; Player-API `applyOrder(ids, keepRest)`; Code `SDP2.` (deflate-raw, Base64URL) bzw. `SDP1.` (unkomprimiert). Test: `tests/playlists_test.cjs`.
- 1.57: Labor „sound-share“ (`src/audio/player/profiles.js/.css`): Knopf „Profile & Teilen“ in `#pl-bands`, Dialog in `#pl-rc`; Profile `{id,n,g[5],f[5]|null}` in `localStorage` `sunshine.player.profiles` (max. 20); Code `SDK1.`+Base64URL(JSON), `navigator.share` → Zwischenablage → Textfeld; Player-API `soundProfile()/applyProfile()`. Test: `tests/sound_share_test.cjs`.
- 1.56: Labor „free-eq“ (Freier Equalizer): `PlSound.FR_RANGE/setFreqs/freqs` (je Band Bereich + Mindestabstand 1,2×, `E.freqs` statt fester `FREQS` für Filter, Kurve und Punkte), `S.freqs` im Player-Speicher, Frequenz-Schieber `.pl-freq` unter jedem Eigen-Regler (nur mit Klasse `pl-freeq`). Wirkt nur bei Klang „Eigen“. Test: `tests/free_eq_test.cjs`.
- 1.55: Labor „wave-seek“ (`src/audio/player/wave.js/.css`): `#pl-seek` wird in `.wv-wrap` gesetzt (Canvas darunter, Eingabe unsichtbar aber bedienbar, Flaggen-Ebene darüber, Flaggen-Knopf neben der Dauer). Wellenform per `OfflineAudioContext.decodeAudioData` (11,025 kHz, 360 Bins, nur ≤48 MB/25 min; `Player.trackBlob()`), Marker je Titel in `localStorage` `sunshine.wave.marks`. Test: `tests/wave_test.cjs`.
- 1.54: Labor „crossfade“ (Titel überblenden): zweites Audio-Element (`au1`/`au2`, Ereignisse nur vom aktuellen), im Klang-Graph je Element ein Pegel-Knoten (`PlSound.attach2/level/xfade/setCurrent`); `xfCheck()` startet in den letzten 6 s beim automatischen Weiterspielen, `xfFinish()` räumt auf (auch bei Eingriff). Test: `tests/crossfade_test.cjs`.
- 1.53: Sunny ohne Ruckeln (zweites Video wird vor dem Wechsel zurückgespult und bereitgestellt, altes erst später unsichtbar zurückgesetzt; keine Filter), Tempo (BPM) aus dem Bass erkannt (Schwellenwert-Schalter auf normiertem Bass → Abstände → Median, auf 75–170 gefaltet) steuert `playbackRate` (BPM/120, 0,8–1,3). Test: `sunny_bpm_test.cjs`. Dazu Aufräumen der Doku (Dockbar-Beschreibung, gekürzte Testliste).

_Build-Test mit eingetragenen Secrets (30.11.)._
