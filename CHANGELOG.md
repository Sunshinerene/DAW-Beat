# Änderungsprotokoll · Sunshine@R DAW Studio
<!-- Pflege: Ganz oben einen neuen Abschnitt „## Version · Datum · Titel“ anlegen, darunter die Neuerungen als Stichpunkte.
     Der oberste Abschnitt wird (1) in die App eingebaut („Was ist neu“) und (2) bei GitHub als Release-Text veröffentlicht. -->

## 2.1 · 2026-12-26 · Beatbox zu Drums
- Neu: **Drums → 🎤 Beatbox.** Beatboxe ins Mikrofon oder klopf auf den Tisch, die App macht daraus ein Drum-Muster mit Kick, Snare und Hi-Hat.
- Neu: Vier Klicks zählen vor, danach zeigen vier Lichter das Tempo des Songs. Aufnehmen kannst du 1, 2 oder 4 Takte, mit Kopfhörern auf Wunsch mit laufendem Klick.
- Neu: Der Beat läuft sofort als Schleife. Kästchen antippen ändert ihn, „Früher“ und „Später“ schieben alles um einen Schritt, und „Meine Aufnahme“ spielt dein Original.
- Neu: Du wählst, in welches Muster A–D der Beat kommt. Bass und FX bleiben, und ein Schritt „Zurück“ macht alles rückgängig.
- Neu: **Deine Laute anlernen.** Mach Kick, Snare und Hi-Hat je viermal vor, dann erkennt die App deine eigenen Laute. Das bleibt auf dem Gerät gespeichert.
- Hinweis: Nur Live-Update nötig, keine neue APK.

## 2.0 · 2026-12-25 · Tonhöhe korrigieren
- Neu: **☰ → Tonhöhe.** Rückt schiefe Töne deiner Aufnahme oder einer Gesangsspur auf die Tonart des Songs. Von „Unauffällig“ über „Deutlich“ bis zum hörbaren „Roboter“-Effekt, mit Regler dazwischen.
- Neu: Du siehst deine Stimme als Kurve über den Tönen der Tonart: weiß gesungen, farbig korrigiert. Ziehen verschiebt den Ausschnitt, Antippen springt dorthin.
- Neu: Die Tonart erkennt die App aus dem Song. Du kannst sie ändern, auch auf alle Halbtöne oder einen einzigen Ton.
- Neu: Im Aufnahmen-Fenster führt die Kurven-Taste oben direkt dorthin. Ist die Korrektur an, wird jede neue Aufnahme gleich mit korrigiert.
- Das Original bleibt immer erhalten. „Aus“ schaltet sofort zurück, auch während der Song läuft.
- Besser: Die Zeitleiste im Songtext zeigt bei langen Songs wieder, wo Pausen sind.
- Hinweis: Nur Live-Update nötig, keine neue APK.

## 1.99 · 2026-12-25 · Songtext: Zeiten selbst setzen
- Neu: **Zeit eintippen.** Tippe unter „Einsätze“ auf eine Zeile und gib Minuten und Sekunden ein, auf die Hundertstel genau.
- Neu: **Irgendeine Zeile antippen, während der Song läuft.** Sie beginnt dann genau in diesem Moment. Die Reihenfolge ist egal, der Song spielt weiter.
- Neu: **Zeitleiste** über der Tipp-Taste. Sie zeigt, wo gesungen wird und wo deine Zeilen liegen. Ziehen wählt die Startstelle, −3 s und +3 s springen kurz zurück oder vor.
- Besser: Die große Taste sagt, ab welcher Zeit sie startet. Meldungen liegen nicht mehr über ihr.
- Fix: „Lösen“ fehlte, wenn du Zeilen nur mit „Passt“ bestätigt hattest.
- Hinweis: Nur Live-Update nötig, keine neue APK.

## 1.98 · 2026-12-25 · Songtext auch ohne Gesangsspur
- Neu: **Ausrichten klappt auch mit einem fertigen Song.** Liegt dein Lied nur als eine Datei vor, wählt die App es selbst aus und versucht, die Stimme aus der Mischung herauszuhören. Mit der Vocals-Spur aus Suno bleibt es genauer.
- Neu: **Nur Absatzanfänge tippen.** Du tippst einmal je Strophe und Refrain, die Zeilen dazwischen legt die App nach Silben.
- Neu: Zeilen, die du selbst gesetzt hast, bleiben beim Ausrichten stehen und helfen den übrigen. „Lösen“ gibt sie wieder frei.
- Fix: Beim Mittippen rutschten die folgenden Zeilen im Viertelsekunden-Abstand zusammen. Jetzt lernt die App dein Tempo und legt sie mit singbarem Abstand dahinter. Geschätzte Zeiten beginnen mit „~“.
- Fix: „An der Stimme ausrichten“ war grau, wenn keine Spur nach Gesang benannt war. Auch „Gesang“ und „Stimme“ zählen jetzt als Name.
- Besser: Lange Zeilen, die beim Kopieren mitten im Satz umgebrochen wurden, setzt die App wieder zusammen, auch wenn mehrere Wörter heruntergerutscht sind.
- Hinweis: Nur Live-Update nötig, keine neue APK.

## 1.97 · 2026-12-25 · Songtext folgt der Stimme
- Neu: **An der Stimme ausrichten.** Hat dein Song eine Gesangsspur, hört die App hinein und setzt den Beginn jeder Zeile selbst. Beim Einfügen eines Textes passiert das automatisch.
- Neu: **Reiter „Einsätze“** statt Tippen je Songteil. Du siehst alle Zeilen mit ihrer Zeit, startest an jeder Stelle und tippst nur dort mit, wo es nicht passt. Dein Tipp springt auf den nächsten Einsatz der Stimme.
- Neu: Unsichere Zeilen bekommen ein „?“. Die Taste „Passt“ führt dich von einer zur nächsten. „Früher“ und „Später“ verschieben um einen Viertelschlag, der Pfeil nimmt jeden Schritt zurück.
- Besser: Regieanweisungen für Suno wie [Own voice, sad speech] landen nicht mehr im Text. Kürzel wie [I], [V1] oder [C] zählen als Songteil.
- Besser: Zeilen, die beim Kopieren umgebrochen wurden, setzt die App wieder zusammen. Bisher zählten sie doppelt und schoben alles dahinter weiter.
- Besser: Beim Mitlesen wird jede Zeile so schnell hell, wie sie gesungen wird. Ein Auftakt gehört zum folgenden Teil.
- Hinweis: Nur Live-Update nötig, keine neue APK.

## 1.96 · 2026-12-24 · Songtext im Takt
- Neu: **Songtext** (☰ → „Songtext“). Füge deinen ganzen Text ein. Überschriften wie [Verse 1] oder [Chorus] aus Suno ordnet die App den passenden Songteilen zu.
- Neu: **Mitlesen.** Der Text läuft im Takt mit, die aktuelle Zeile ist groß und wird Wort für Wort hell. Vier Punkte zählen bis zum Einsatz. Tippe auf eine Zeile, um dorthin zu springen.
- Neu: **Text beim Aufnehmen.** Im Aufnahmen-Fenster siehst du den Text des gewählten Teils. Während du aufnimmst, füllt er fast den ganzen Bildschirm.
- Neu: **Einsätze tippen.** Lass den Teil laufen und tippe, wenn eine Zeile beginnt. Ohne Tippen verteilt die App die Zeilen gleichmäßig.
- Der Text bleibt an seiner Stelle im Song, auch beim Umbauen, Teilen, bei anderem Tempo und mit „Zurück“.
- Besser: Der Referenzsong ist beim nächsten Öffnen des Projekts gleich wieder geladen. Vorgeschlagen wird jetzt dein Refrain statt des Intros, denn nur ähnliche Teile lassen sich sinnvoll vergleichen.
- Hinweis: Nur Live-Update nötig, keine neue APK.

## 1.95 · 2026-12-24 · Referenzsong und Projektstände
- Neu: **Referenzsong** (☰ → „Referenzsong“). Lade einen fertigen Song und schalte mit einem Tipp zwischen deinem Mix und ihm um, gleich laut und in Schleife. Die App schlägt die lauteste Stelle vor, meist den Refrain.
- Neu: **Klangvergleich.** Du siehst, wie viel lauter die Referenz ist und wo dein Mix mehr oder weniger Bass, Mitten oder Höhen hat. Der Referenzsong bleibt auf dem Handy und kommt nie in den Export.
- Neu: **Projektstände** (☰ → „Projektstände“). Sichere deinen Song unter einem Namen, probiere frei weiter und hole den alten Stand mit einem Tipp zurück. Vor jedem Laden sichert die App den jetzigen Stand selbst.
- Neu: Beim Öffnen eines Projekts legt die App höchstens zweimal am Tag automatisch einen Stand an, die letzten fünf bleiben. Dein Audio wird dabei nicht doppelt gespeichert.
- Fix: Meldungen am unteren Rand fangen keine Finger mehr ab. Bisher ließ sich ein Knopf nicht drücken, solange eine Meldung darüber lag.
- Hinweis: Nur Live-Update nötig, keine neue APK.

## 1.94 · 2026-12-24 · Mehrere Aufnahmen pro Spur
- Neu: **Aufnahmen-Fenster für Rap und Gesang.** Songteil wählen, auf „Aufnehmen“ tippen, die App zählt vor und spielt genau diesen Teil. Jede Aufnahme bleibt erhalten, keine überschreibt mehr die andere. Zu öffnen über „● Rec“ an der Mikrofon-Spur oder im Vocal-Fenster.
- Neu: **Runden.** Der Teil wiederholt sich, und jede Runde wird eine eigene Aufnahme. So singst du eine Stelle fünfmal, ohne das Handy anzufassen.
- Neu: **Die besten Stellen zusammensetzen.** Alle Aufnahmen stehen untereinander. Antippen oder wischen nimmt den Takt, halben Takt oder Schlag aus dieser Aufnahme. Die App legt den Schnitt an die leiseste Stelle und blendet über. Am Griff lässt er sich verschieben.
- Neu: **Verzögerung ausgleichen.** Die App zieht die Laufzeit von Kopfhörer und Mikrofon ab, „Messen“ bestimmt sie genau. Einzelne Aufnahmen lassen sich in 10-ms-Schritten schieben.
- Fix: Aufnahmen liegen jetzt dort im Song, wo du sie eingesungen hast. Bisher begannen sie immer am Songanfang.
- Besser: Aufnahmen werden mit dem Projekt gespeichert, wandern beim Song-Umbau mit und lassen sich als normale Audio-Spur ablegen. „Zurück“ gilt auch hier.
- Fix: Die Symbole für Loop und Metronom sitzen in der unteren Leiste wieder mittig.
- Hinweis: Nur Live-Update nötig, keine neue APK.

## 1.93 · 2026-12-24 · Drum-Muster A bis D
- Neu: **Vier Drum-Muster A, B, C und D.** Tippe im Drum-Fenster auf einen Songteil, und er spielt das gewählte Muster, z. B. A in der Strophe und B im Refrain. Muster lassen sich kopieren und einfügen, „Vorhören“ spielt das offene Muster in Schleife.
- Neu: **Anschlagstärke.** Jeder Schritt klingt betont, normal, leise oder ganz leise. Stärke oben wählen und Schritte antippen, oder einen Schritt lange halten. Der Füllstand des Schritts zeigt die Stärke.
- Neu: **Swing** von gerade über Triole bis stark, für alle eigenen Drums.
- Neu: **Clap hat eine eigene Reihe** und ist nicht mehr auf Schritt 5 und 13 festgelegt. Deine alten Projekte klingen wie vorher.
- Neu: **Übergänge.** Mit „Muster D als Übergang“ spielt der letzte Takt jedes Teils Muster D. Dazu gibt es vier neue Vorlagen: House, Drum & Bass, Dembow und Übergang (Fill).
- Besser: „Zurück“ gilt jetzt auch für Drum-Schritte, Vorlagen und „Leeren“. Der MIDI-Export übernimmt Stärke und Swing.
- Fix: Im Export war der allererste Schlag des Songs deutlich zu leise.
- Hinweis: Nur Live-Update nötig, keine neue APK.

## 1.92 · 2026-12-24 · Jam-Szenen und mehr Effekte
- Neu: **Szenen im Jam.** Die vier Knöpfe über den Pads starten eine ganze Spalte auf allen Spuren gleichzeitig, auch auf denen der anderen Seiten. Die nächste Szene steigt genau auf der nächsten Eins ein. Nochmal antippen beendet sie.
- Neu: **Songteile als Szenen.** Mit „Songteile“ links oben wird jede Spalte zu einem Teil deines Songs, z. B. Intro, Strophe, Refrain, Break. Alle Spuren spielen dann dieselbe Stelle. Szene **lange drücken** und einen anderen Teil wählen.
- Neu: **Jam als Song aufnehmen.** „●“ drücken und spielen: Szenen, einzelne Pads, Regler und Stummschalten werden mitgeschrieben. „In den Song übernehmen“ baut daraus dein neues Arrangement mit Audio, MIDI und benannten Teilen. „Zurück“ und „Original wiederherstellen“ holen den alten Song wieder.
- Neu: **Vier weitere Effekte im Effekt-Pad: Flanger, Lo-Fi, Bremse und Pumpen.** Lo-Fi macht den Klang alt und rau, Bremse zieht ihn wie eine Schallplatte bis zum Stillstand herunter, Pumpen duckt ihn im Takt weg. Alle lassen sich aufnehmen und neigen.
- Hinweis: Nur Live-Update nötig, keine neue APK.

## 1.91 · 2026-12-24 · Effekt-Pad
- Neu: **Effekt-Pad** mit **Filter, Echo, Stottern und Hall**. Finger auf die Fläche legen und bewegen, loslassen beendet den Effekt. Zu finden bei den Werkzeugen unter den Spuren und im Menü ☰.
- Neu: **Neigen statt Wischen.** Pad gedrückt halten und das Handy kippen: Der Punkt rollt wie eine Murmel. Deine Haltung beim Antippen ist die Mitte.
- Neu: **Bewegungen aufnehmen.** Mit „Aufnehmen“ landet jede Bewegung im Song, läuft beim Abspielen mit und ist im Export enthalten. Einzelne Bewegungen lassen sich löschen oder überspielen. Eine schmale Leiste über den Spuren zeigt, wo sie liegen.
- Neu: Der Effekt wirkt auf den **ganzen Song oder nur auf eine Spur**, zum Beispiel Echo nur auf den Gesang.
- Besser: Echo und Stottern laufen im Tempo des Songs. Beim Song-Umbau wandern die Bewegungen mit.
- Hinweis: Nur Live-Update nötig, keine neue APK.

## 1.90 · 2026-12-24 · Song umbauen
- Neu: **Songteile verschieben, verdoppeln, kürzen und entfernen.** Refrain zweimal, Strophe nach vorn, Outro kürzer: Audio, MIDI, Automation und Marker aller Spuren wandern gemeinsam, deine Dateien bleiben unverändert. Öffnen: ☰ → **Songaufbau** oder einen Teil über den Spuren **lange halten**.
- Neu: **Teil anhören** (▶) und **Übergang anhören**: zwei Takte davor und danach.
- Neu: **Original wiederherstellen** bringt den Song jederzeit zurück, auch nach dem Speichern und erneuten Öffnen.
- Neu: **Genaues Tempo.** Vor dem ersten Umbau misst die App den echten Takt (z. B. 146,1 statt 146 BPM) und schneidet darauf. Klick und eigene Drums laufen damit bis zum Songende mit. Das BPM-Feld nimmt jetzt Nachkommastellen an.
- Besser: Die speichersparende Wiedergabe funktioniert jetzt auch mit geschnittenen Spuren. Sie müssen nicht mehr komplett geladen sein.
- Hinweis: Nur Live-Update nötig, keine neue APK.

## 1.89 · 2026-12-24 · Jam blättert wieder sauber
- Fix: **Seitenwechsel im Jam.** War „Nicht hörbare Spuren automatisch entladen“ eingeschaltet, räumte die App Spuren weg, die Jam noch brauchte. Dann kam „bitte noch einmal versuchen“ und das Blättern hing. Solange Jam, Clip-Editor oder ein Analyse-Fenster offen ist, bleibt jetzt alles geladen.
- Besser: Fehlt im Jam doch einmal eine Spur, lädt er sie nach und macht mit demselben Tipp weiter.
- Fix: Oben steht nach dem Öffnen eines Projekts jetzt die Zahl der Spuren statt „Bereit – ZIP, Audio oder MIDI laden“.
- Fix: Sehr schmale Songteile zeigen kein abgeschnittenes Kürzel mehr, nur noch ihre Farbe.
- Hinweis: Nur Live-Update nötig, keine neue APK.

## 1.88 · 2026-12-24 · Mehr Platz am Handy
- Neu: **Kompakte Spurzeilen im Hochformat.** Eine Spur braucht nur noch halb so viel Höhe, dadurch siehst du etwa doppelt so viele. Pfeil oder Lautstärke-Zahl antippen klappt Regler und alle Knöpfe auf, jetzt mit Beschriftung und mit **Panorama**.
- Neu: **Große Drum-Schritte.** Im Hochformat stehen sie in zwei Reihen zu acht und sind groß genug für den Finger.
- Neu: **Ton eines Bass-Schritts** wählen: Schritt lange halten.
- Neu: Fehlt für Kick, Bass oder FX noch die Spur, steht das jetzt dran, mit **„+ Spur anlegen“**. Vorher blieb der Sequencer dann einfach stumm.
- Besser: **Schmaler Kopf in Editor, Drums, Vocal und Mixer.** Rund 150 px mehr für den Inhalt. Oben wechselst du direkt zwischen den vier Fenstern.
- Fix: Beim Stummschalten springt die Spurliste nicht mehr nach oben. Feste Nummern wie „05 | Own Kick“ sind weg, dort steht jetzt die echte Spur.
- Hinweis: Lieber alle Knöpfe immer sichtbar? Optionen → Design & Aussehen → „Spurzeilen am Handy“. Nur Live-Update nötig, keine neue APK.

## 1.87 · 2026-12-24 · Weniger Speicher, weniger Ruckler
- Neu: **Große Projekte brauchen viel weniger Arbeitsspeicher.** Lange Spuren werden beim Abspielen Stück für Stück aus der Datei gelesen, statt komplett geladen zu sein. Ein Projekt mit 12 Spuren à 4:31 belegt damit rund ein Viertel. Klang und Takt bleiben gleich. Einstellbar unter **Optionen → Speicher-Sparer**.
- Besser: **Der Ton braucht weniger Rechenzeit.** Nicht benutzte Filter, Kompressoren und Automation werden übersprungen, ausgeblendete MIDI-Spuren vom Mischer getrennt.
- Besser: **Flüssigere Spuransicht.** Beim Abspielen bewegt sich nur noch der Positionsstrich, die Spurbilder werden nicht mehr bei jedem Bild neu übertragen.
- Besser: Gelöschte Spuren belegen keinen Speicher mehr, „Zurück“ holt sie trotzdem wieder.
- Fix: Bei jedem Import blieben **überflüssige Kopien der Audiodateien** auf dem Gerät. Sie werden beim Start einmal gelöscht, deine Projekte bleiben unverändert.
- Hinweis: Nur Live-Update nötig, keine neue APK.

## 1.86 · 2026-12-23 · MIDI läuft in voller Songlänge und ohne Hänger
- Fix: **MIDI brachte die App zum Stottern.** Beim Laden wurden alle Noten eines Songs auf zwei Takte zusammengestaucht, dadurch starteten Dutzende Töne gleichzeitig. Jetzt steht jede Note an ihrer Stelle im Song, und die Zahl gleichzeitiger Töne ist begrenzt.
- Neu: **Vorhandene Projekte reparieren.** Die Leiste über den Spuren bietet „In voller Länge laden“ an. Die App holt deine Original-MIDI-Dateien aus ihrem Speicher; fehlen sie, wählst du die ZIP von Suno noch einmal.
- Neu: **Passende Klänge für MIDI-Spuren**, darunter ein Drumkit. Schlagzeug klingt damit nach Schlagzeug.
- Neu: **Blättern im MIDI-Editor.** Mit ◀ ▶ oder dem Regler gehst du durch den ganzen Song, „Folgen“ springt beim Abspielen mit.
- Besser: **Anzeige beim Abspielen deutlich flüssiger**, vor allem bei vielen Spuren. Kommt das Handy kurz nicht mit, fängt sich der Ton sofort wieder.
- Fix: „Zurück“ konnte Noten in die falsche MIDI-Spur legen.
- Hinweis: Nur Live-Update nötig, keine neue APK.

## 1.85 · 2026-12-23 · Spuren, Songaufbau und Mixer aufgeräumt
- Neu: **Spuren heißen nach dem Instrument.** Statt überall „Das alte P…“ steht da jetzt „Backing Vocals“, „Drums“ oder „Bass“ – in den Spuren, im Mixer und im Jam. Alte Projekte werden beim Öffnen ergänzt. Tippst du auf einen Namen, kannst du ihn ändern.
- Neu: **Audio und MIDI sind eine Spur.** Bisher spielte jedes Instrument doppelt, einmal als Audio und einmal als MIDI. Jetzt wählst du an der Spur **Audio · MIDI · Beide** (Standard: Audio). Bei alten Projekten fragt eine Leiste über den Spuren, ob sie zusammenfassen soll.
- Neu: **Der Songaufbau passt zum Song.** Die App erkennt Intro, Strophen, Refrains, Break und Outro aus den Spuren, statt fest 24 Takte anzunehmen. Unter **☰ → Songaufbau** änderst du Namen und Längen, teilst Teile oder legst fest, welche Spur wo spielt.
- Neu: **Mixer im App-Design** mit größeren Fadern, 0-dB-Strich und **Panorama je Kanal**. Doppelt tippen setzt zurück.
- Fix: Der Import-Assistent schneidet ein **Intro ohne Schlagzeug** nicht mehr ab, wenn du „Takt 1 ausrichten“ übernimmst.
- Hinweis: Nur Live-Update nötig, keine neue APK.

## 1.84 · 2026-12-23 · DJ Sunny: kürzere Übergänge
- Besser: **Die beiden Sunny-Videos überschneiden sich nur noch ganz kurz** (0,1 bis 0,2 statt bis zu 0,6 Sekunden). Dadurch sieht man Sunny beim Wechsel kaum noch doppelt.
- Besser: Das zweite Video endet etwas früher, bevor die Bewegung am Schluss langsamer wird.
- Hinweis: Nur Live-Update nötig, keine neue APK.

## 1.83 · 2026-12-23 · DJ Sunny tanzt ohne Hänger durch
- Fix: **Hänger am Ende der Sunny-Videos.** Beide Videos stehen bei Sekunde 9 rund eine Sekunde lang fast still. Diese Stelle wird jetzt übersprungen, und Sunny tanzt direkt weiter.
- Besser: **Weniger Wiederholung.** Das zweite Video beginnt mit denselben zehn Sekunden wie das erste. Die laufen jetzt nur noch einmal pro Schleife.
- Hinweis: Nur Live-Update nötig, keine neue APK.

## 1.82 · 2026-12-23 · DJ Sunny flüssiger, Dockbar-Effekt mit Seiten
- Fix: **Kein graues Abspiel-Symbol mehr.** DJ Sunny steht sofort als Bild da, auch bevor das Video geladen ist oder solange die Musik pausiert.
- Besser: **Weicher Wechsel in der Video-Schleife.** Das nächste Video läuft schon unsichtbar mit, bevor es eingeblendet wird, und liegt ganz im Speicher. Außerdem wird das Bild beim Überblenden nicht mehr kurz dunkler.
- Neu: **DJ Sunny füllt im Hochformat den ganzen Bildschirm.** Die Bedienung liegt darüber, ein Tipp aufs Bild blendet sie aus. Der neue Knopf neben dem X schaltet auf „ganzes Bild“ um, deine Wahl bleibt gemerkt.
- Neu: **Der Dockbar-Effekt beachtet die Seiten.** Er folgt jetzt „Seiten der Fenster“ (Standard: nur unten). Unter **Optionen → Effekte → Dockbar-Effekt → „Seiten der Leisten“** wählst du bei Bedarf etwas anderes. Für das bisherige Aussehen rundum tippst du dort alle vier Seiten an.
- Hinweis: Nur Live-Update nötig, keine neue APK.

## 1.81 · 2026-12-23 · Jam ist jetzt in der Haupt-App
- Neu in der Haupt-App: **Jam** – spiele deinen Song als Pads. Einschalten unter **Optionen → Labor (Beta) → „Jam“**, danach im Menü (☰) auf „🎹 Jam“ tippen, am besten im Querformat.
- So geht es: Jede Audio-Spur wird zu einer Reihe mit vier Pads aus **ganzen Takten**. Antippen startet eine Schleife, weitere Pads steigen auf der nächsten Eins ein und bleiben im Takt.
- Dazu gehören **Lautstärke und Stumm je Spur** (Spurname ziehen oder antippen), **eigene Pads** (lange drücken und die Stelle im Song wählen), die Ansicht „Fläche“ für Tonhöhen und der **Rückblick**, der das Gespielte nachträglich als neue Spur in die DAW legt.
- Hinweis: Nur Live-Update nötig, keine neue APK.

## 1.80 · 2026-12-23 · Jam: Lautstärke je Spur und eigene Pads
- Neu: **Lautstärke und Stumm direkt an der Spur.** Der Spurname links ist jetzt ein Regler: hoch oder runter ziehen ändert die Lautstärke (bis 150 %, bei 100 % rastet er ein), antippen schaltet stumm und wieder an.
- Neu: **Eigene Pads.** Drück lange auf einen Pad (oder Einstellungen → „Pad bearbeiten“) und wähle auf der Übersicht selbst, welche Stelle des Songs darauf liegt. Feinschritte in Takten und Schlägen, Länge von ½ bis 8 Takten, Vorhören im Takt zu laufenden Schleifen.
- Neu: **„Für alle Spuren“** legt einen Pad überall auf dieselbe Stelle im Song, zum Beispiel den Refrain. „Automatisch“ holt den Vorschlag der App zurück.
- Besser: Lautstärken und eigene Pads bleiben je Spur gemerkt. Dein Projekt wird dabei nicht verändert.
- Besser: Der **Rückblick** trifft die Eins jetzt auf die Probe genau, auch wenn das Handy gerade ausgelastet ist.
- Hinweis: Nur Live-Update nötig, keine neue APK. Jam gibt es weiterhin nur in der Test-App „DAW Beta“.

## 1.79 · 2026-12-23 · Jam: Schleifen laufen ohne Pause durch
- Fix: **Kleine Pause beim Neustart einer Schleife.** Am Ende einer Schleife klingt jetzt das Original kurz weiter und blendet weich in den Anfang über. Vor allem Pads vom Songanfang hatten dort ein Loch, weil die Aufnahme mit ein paar Millisekunden Stille beginnt.
- Fix: **Rückblick ohne Stille.** Der Ausschnitt enthält nur noch ganze Takte, in denen wirklich Schleifen liefen – nichts mehr von vor dem ersten Pad oder nach „■ Stopp“. Längen, für die nicht genug gespielt wurde, sind gesperrt.
- Fix: „Treffer“ in der Betriebsart „Dauer“ und Schleifen auf der „Fläche“ laufen ebenfalls lückenlos.
- Hinweis: Nur Live-Update nötig, keine neue APK. Jam gibt es weiterhin nur in der Test-App „DAW Beta“.

## 1.78 · 2026-12-23 · Jam überarbeitet: ganze Takte, die zusammenpassen
- Neu: **Jeder Pad ist jetzt ein Ausschnitt aus ganzen Takten** (1, 2 oder 4, Standard 2) statt unterschiedlich langer Stücke. Die vier Ausschnitte verteilen sich über den Song, beginnen an Phrasen-Anfängen und lassen stille Stellen aus. Zum Trommeln gibt es die kurzen „Treffer“ weiter (Einstellungen → Pad-Inhalt).
- Neu: **Alles bleibt im Takt.** Die App misst Tempo und Eins aus deinen Spuren, denn das Projekt-Tempo ist gerundet und läuft über einen ganzen Song weg. In „Dauer“ startet der erste Pad sofort, jeder weitere steigt auf der nächsten Eins an der richtigen Stelle ein. Liegt die Eins daneben, hilft „Eins verschieben“.
- Neu: **Pads zeigen, was drin ist und was läuft:** Wellenform, Stelle im Song und Fortschritt. Gestrichelt heißt: wartet auf die Eins.
- Besser: **Aufgeräumte Kopfzeile** – Betriebsart (Einmal · Halten · Dauer), Stopp, Rückblick. Alles andere liegt im Fenster „Einstellungen“ (Regler oben rechts). Deine Wahl bleibt gemerkt.
- Besser: Der **Rückblick** beginnt nach Schleifen genau auf der Eins. „■ Stopp“ beendet alles sofort.
- Hinweis: Jam gibt es weiterhin nur in der Test-App „DAW Beta“. Nur Live-Update nötig, keine neue APK.

## 1.77 · 2026-12-23 · Dateien werden in der Android-App wirklich gespeichert
- Fix: **Exporte und Sicherungen landen jetzt als Datei auf dem Handy.** In der Android-App fehlte bisher der Teil, der Dateien schreibt: „Alles sichern“ und der Export (WAV, MP3, Opus, MIDI, Stems) konnten „gespeichert“ melden, obwohl keine Datei entstand. Ab jetzt liegt alles unter **Download/SunshineDAW**, und die Meldung nennt den Ort. Klappt das Speichern nicht (z. B. Speicher voll), sagt die App das. **Dafür ist einmal die neue APK nötig.**
- Fix: **Wöchentliche Sicherung** – sie konnte in der Android-App nie laufen. Jetzt schreibt sie still nach **Download/SunshineDAW/Sicherung** (die letzten 4 bleiben). Weil frühere Sicherungen nur scheinbar existieren, wird nach dem Update beim ersten Start gleich eine angelegt, sofern gerade keine Musik läuft.
- Besser: **Große Sicherungen** werden Stück für Stück geschrieben und gelesen, statt komplett in den Arbeitsspeicher zu passen. Ist die Datenmenge für die stille Sicherung zu groß (über 250 MB), erinnert dich die App stattdessen. Alte Sicherungen lassen sich weiter einlesen; beschädigte werden erkannt.
- Neu in der Haupt-App: **Alles aus der Beta seit 1.50** – DJ-light mit Pult-Optik, DJ Sunny, Titel überblenden, Wellenform & Marker, freier Equalizer, Playlists und Klangprofile. Du findest es unter **Optionen → Labor (Beta)**, einzeln einschaltbar. **Jam** bleibt vorerst in der Test-App „DAW Beta“, weil Funktionen und Bedienung noch überarbeitet werden.

## 1.76 · 2026-12-11 · Jam: Dauer – Schleifen laufen weiter, bis du sie abstellst (Live-Session)
- Neu: Die Betriebsart-Taste hat jetzt drei Stufen: **Einzelschuss → Halten → Dauer**. Bei **„Dauer“** startet ein Tipp auf einen Pad den Slice als **Schleife, die ohne Festhalten weiterläuft**, bis du denselben Pad wieder antippst. Pro Spur läuft ein Slice: Tippst du einen anderen Pad derselben Spur, löst er den ersten ab; verschiedene Spuren laufen parallel.
- Neu: Laufende Pads leuchten und pulsieren. Die Schleifen **laufen über Seitenwechsel und Ansichtswechsel weiter**; die rote Taste **„■ Stopp“** beendet alle auf einmal. Mit „Quant.“ starten und stoppen sie auf dem Raster.
- Neu: Auf der **Fläche** bleibt der Ton bei „Dauer“ nach dem Loslassen stehen; ein neuer Fingerdruck verschiebt ihn (Spur, Tonhöhe), die Marke bleibt sichtbar, „■ Stopp“ beendet ihn.
- Gut zu wissen: Alles läuft über den Jam-Ausgang, daher hält der **Rückblick** deine Live-Session fest und du kannst sie als Spur in die DAW übernehmen. Schließen oder Neu laden des Jam beendet die Schleifen. Der Wechsel zu „Einzelschuss/Halten“ lässt laufende Pad-Schleifen weiterlaufen. Nur Live-Update nötig, keine neue APK.

## 1.75 · 2026-12-10 · DJ-light: Beat-Sync (Takt-Anfang) und BPM ×2/÷2
- Neu: **Sync legt das Deck auf den Schlag.** Bisher glich Sync nur das Tempo an. Jetzt erkennt die App beim Laden auch, **wo die Schläge im Titel liegen** (Raster aus Periode und erstem Schlag). Läuft das andere Deck, drückst du „Sync“, und das Deck rückt um **höchstens einen halben Schlag** so, dass seine Bassdrums auf denen des anderen liegen. Steht es noch, merkt sich Sync das: **beim Start** (solange das andere läuft) setzt es auf dem Schlag ein. Auch Automix legt das nächste Deck jetzt auf den Schlag.
- Neu: **Nachmessen nach dem Sprung.** Ein Sprung im Audio-Element stockt kurz. Die App misst deshalb nach dem Sprung noch einmal nach, lernt die Haltezeit deines Geräts und korrigiert einmal nach, wenn der Rest über 30 ms liegt.
- Neu: Die Tempo-Erkennung ist **genauer** (Periode auf etwa 0,05 % statt auf 0,1 BPM gerundet), das hält das Raster auch weit hinten im Titel stabil.
- Neu: Neben der BPM-Anzeige jedes Decks steht der Knopf **„×1“**. Liegt die erkannte BPM um die **Hälfte oder das Doppelte** daneben, schaltest du mit jedem Tipp weiter: ×1 → ×2 → ÷2 → ×1. Sync, Loop-Länge und Anzeige rechnen mit dem gewählten Wert.
- Hinweis: Das Raster ist eine **Schätzung** aus einem Ausschnitt von etwa 45 Sekunden. Bei Titeln mit **wechselndem Tempo** (live gespielt, mit Tempowechsel) oder ohne Bassdrum kann es abweichen, dann hilft Nudge wie bisher. Bei **sehr großen MP3/OGG-Dateien** (DJ-Sets, die nicht komplett dekodiert werden) ist die Lage der Schläge nicht bekannt, Sync gleicht dann nur das Tempo an und sagt es. Bei „÷2“ ist offen, welcher zweite Schlag gemeint ist; ×2 ist sicherer. Die Abspielposition im Handy schwankt um etwa 20 bis 30 ms, genauer als das wird es nicht. Nur Live-Update nötig, keine neue APK.

## 1.74 · 2026-12-10 · Jam: Jam-Takt, Quantisieren und Rückblick-Loop auf dem ersten Ton
- Neu: **Jam-Takt.** Im Jam läuft eine Uhr mit dem Tempo deines Projekts (ab dem Öffnen). Vier Punkte oben zeigen den Schlag (1-2-3-4), die **„Klick“**-Taste gibt auf jedem Schlag einen Metronom-Klick (der Klick landet nie im Rückblick).
- Neu: **„Quant.“** (Aus → 1/4 → 1/8 → 1/16): Pads und Fläche starten erst auf dem nächsten Schlag, Achtel oder Sechzehntel statt sofort – dein Spiel klingt auf dem Raster. Auch ein sehr kurzer Tipp bei „Halten“ wird nicht verschluckt: Er wartet auf den Schlag und klingt kurz.
- Neu: Im Rückblick-Fenster beginnt die Schleife auf Wunsch **auf dem ersten Ton** („Auf ersten Ton“, Standard an): Die Stille davor wandert ans Ende, mit kurzer Überblendung an der Naht. Zusammen mit „Quant.“ ergibt das Loops, die sauber auf dem Schlag beginnen, wenn du auf dem Raster gespielt hast.
- Hinweis: Die Länge des Loops bleibt, wie gewählt, genau 1/2/4/8 Takte. Ändert sich das Projekt-Tempo, passt sich das Raster an. Nur Live-Update nötig, keine neue APK.

## 1.73 · 2026-12-10 · Jam: Rückblick (Gespieltes nachträglich festhalten) und Originalton von Hand
- Neu: **„⏪ Rückblick“** im Jam. Solange der Jam offen ist, hört die App mit, was du in den Pads und auf der Fläche spielst (nur die Jam-Töne, nicht das Projekt; die letzten 40 Sekunden). Tippst du auf „Rückblick“, hast du das **zuletzt Gespielte nachträglich** – auch das, was du gar nicht aufnehmen wolltest. Wähle **1, 2, 4 oder 8 Takte** (nach dem Projekt-Tempo), sieh die Wellenform mit Taktstrichen und höre den Ausschnitt als **Schleife** an. „Neu erfassen“ holt den aktuellen Stand.
- Neu: **„＋ In DAW-Spur“** legt den Ausschnitt als **neue Audio-Spur „Jam-Loop“** im Projekt an (Stereo, mit einem Rückgängig-Schritt). Das ist der einzige Weg, auf dem der Jam dein Projekt verändert – ohne diese Taste bleibt es unberührt.
- Neu: Bei **„Tonart“** wählst du mit **„Original: A“** von Hand, welcher Ton die Originaltonhöhe (Mitte) ist; „Auto“ nimmt den erkannten. Die Tonzeilen und die Marke zeigen die Notennamen entsprechend.
- Hinweis: Der Loop beginnt dort, wo das gewählte Fenster beginnt, nicht zwingend auf dem Takt. Die Rückblick-Aufnahme braucht etwa 15 MB Arbeitsspeicher, solange der Jam offen ist; beim Schließen ist sie weg. Nur Live-Update nötig, keine neue APK.

## 1.72 · 2026-12-10 · Jam: Tonart-Einrasten auf der Spielfläche
- Neu: Auf der **Fläche** gibt es die Taste **„Tonart“**. Ist sie an, rastet die Tonhöhe nicht mehr auf alle Halbtöne, sondern **nur auf die Töne der Tonart** ein. Die Tonart erkennt die App aus deinen Spuren (ohne Schlagzeug) und zeigt sie auf der Taste, zum Beispiel „Tonart · Am“. **Mitte = Grundton** (Originaltonhöhe), nach oben und unten ±12 Halbtöne. Die erlaubten Töne erscheinen als **Zeilen mit Notennamen** auf der Fläche, die Grundton-Zeilen leuchten in der Spurfarbe; die Marke unter dem Finger zeigt Ton und Halbtöne („E · +7 HT“).
- Neu: **„Skala“** wechselt die Tonleiter: **Auto** (Dur oder Moll wie erkannt), **Dur**, **Moll** oder **Penta** (Pentatonik: klingt fast immer gut). Aus = wie bisher mit „Raster“ (ganze Halbtöne) oder frei.
- Besser: Haben alle Spuren einen Klammer-Zusatz wie „Titel (Drums)“, zeigt der Jam nur „Drums“ – bei Pads und bei der Spurwahl der Fläche (der volle Name steht im Tooltip).
- Hinweis: Die Tonart ist eine Schätzung (bei Mischungen oder wenig Melodie auch mal daneben). Das Einrasten gilt für den **Grundton als Mitte**: Passt das Sample selbst nicht zum Grundton, klingt es trotzdem eingerastet nach der Tonart, aber nicht zwingend harmonisch zur Musik. Nur Live-Update nötig, keine neue APK.

## 1.71 · 2026-12-10 · Labor: Jam, Stufe 2 – die Spielfläche
- Neu: Im Jam gibt es oben die Umschaltung **„Pads | Fläche“**. Die **Fläche** ist eine große Spielfläche für **eine** Spur (Spurwahl oben): **links/rechts** wählt den Slice (vier Spalten), **hoch/runter** die Tonhöhe, **±12 Halbtöne** (ganz oben eine Oktave höher, ganz unten eine Oktave tiefer, Mitte = Original). Wischen ändert die Tonhöhe weich, in eine andere Spalte wischen spielt deren Slice. Eine Marke unter dem Finger zeigt die Tonhöhe (zum Beispiel „+6 HT“), die gespielte Spalte leuchtet; bis zu drei Finger gleichzeitig.
- Neu: **„Raster“** rastet die Tonhöhe auf ganze Halbtöne ein (Standard); ausgeschaltet gleitet sie frei. **„Halten“** wiederholt den Slice, solange der Finger auf der Fläche liegt; **„Einzelschuss“** spielt ihn einmal zu Ende, auch wenn du loslässt.
- Behoben: Im Hochformat war die Kopfzeile des Jam zu breit, der Bildschirm ließ sich seitlich verschieben. Die Kopfzeile bricht jetzt in eine zweite Zeile um.
- Hinweis: Die Tonhöhe ändert wie bei einer Schallplatte auch das Tempo des Slices (höher = schneller); Tonart-Einrasten und die Rückblick-Aufnahme folgen. Der Jam **verändert dein Projekt nicht**. Nur Live-Update nötig, keine neue APK.

## 1.70 · 2026-12-09 · Labor: Jam, Stufe 1 – spielbare Pads aus deinen Spuren
- Neu: Labor-Idee **„Jam: Pads aus deinen Spuren“**. Ist sie an, erscheint im Menü (☰) der Punkt **„🎹 Jam“**: ein Vollbild-Bildschirm, in dem jede Audio-Spur deines Projekts eine Pad-Reihe mit **vier Slices** ist (an den Anschlägen geschnitten, bei Spuren ohne klare Anschläge im Beat-Raster, jeweils aus den ersten vier Takten; Schlagzeug-artige Spuren werden an den Anschlägen geschnitten, gleichmäßige Spuren wie Akkorde im Beat-Raster).
- Neu: **Antippen spielt den Slice** über den Master der DAW, mehrere Finger gleichzeitig sind möglich. „Einzelschuss“ lässt ihn ausklingen, „Halten“ spielt nur, solange du drückst. Mit „Neu einlesen“ werden die Slices nach Änderungen am Projekt neu berechnet; bei mehr als vier Spuren blätterst du seitenweise.
- Hinweis: Der Jam **verändert dein Projekt nicht** (keine neuen Spuren, kein Rückgängig-Schritt). Das ist die erste Stufe: Tonart-Einrasten, die Spielfläche (Fläche/Neigung) und die Rückblick-Aufnahme mit „In DAW-Spur“ folgen. Aus = kein Menüpunkt, alles wie vorher. Nur Live-Update nötig, keine neue APK.

## 1.69 · 2026-12-01 · Signatur: neuer Schlüssel für die Beta-App (Vorbereitung)
- Neu: Der Build kann die App jetzt mit einem **neuen, geheimen Schlüssel** signieren und legt dazu einen **Herkunftsnachweis zum bisherigen Schlüssel** bei (Android-Schlüsselwechsel, Signaturschema v3). Dein Android akzeptiert das Update über die installierte App, **die Daten bleiben erhalten**.
- Neu: Ein **Selbsttest** mit Wegwerf-Schlüsseln läuft bei jedem Build mit und prüft, dass der Schlüsselwechsel technisch funktioniert – ohne dass dafür etwas hinterlegt sein muss.
- Neu: Der Wechsel passiert erst, wenn die drei neuen Geheimnisse im Repo eingetragen sind (ANDROID_KEYSTORE2_B64, ANDROID_KEYSTORE2_PASS, ANDROID_KEY2_ALIAS). Fehlen sie, bleibt alles wie bisher; passt etwas nicht, bricht der Build ab, statt eine APK mit falscher Signatur auszuliefern.
- Hinweis: Das ist die **Generalprobe an der Beta-App** für den späteren Wechsel im Haupt-Repo. Da sich die App-Hülle ändert, meldet die App „neue App-Version nötig“ – die neue APK installierst du einmal über die bisherige. Sichere vorher die Daten (Optionen → Sicherung), für den Fall, dass Android das Update ablehnt.

## 1.68 · 2026-12-01 · DJ-Pult: Regler groß einstellen
- Neu: **Knopf „Regler“** oben in der Pult-Ansicht (neben „Look“): öffnet ein **großes Fenster** mit breiten senkrechten Schiebern für **Gain, Höhen, Mitte und Bass** beider Decks – viel leichter zu greifen als die kleinen Drehknöpfe im Mischpult.
- Neu: Unter jedem Schieber zeigt ein Wert-Knopf den Wert in dB (leuchtet in der Deck-Farbe, solange er verstellt ist); antippen setzt auf 0 dB zurück, ebenso ein Doppeltipp auf den Schieber. Kleine Ausschläge rasten in der Mitte ein.
- Neu: Die Schieber im Fenster und die Knöpfe im Mischpult sind **dieselben Einstellungen** – was du im Fenster verstellst, dreht den Knopf mit. Schließen mit „Fertig“ oder der Zurück-Taste (der DJ-Bildschirm bleibt offen). Im Hochformat schließt sich das Fenster von selbst.
- Hinweis: Die Knöpfe im Mischpult bleiben für schnelle Griffe während des Spielens; das Fenster ist zum genauen Einstellen gedacht (der Ton läuft dabei weiter). Nur Live-Update nötig, keine neue APK.

## 1.67 · 2026-12-01 · DJ-Pult: Gain, Loop und Cue
- Neu: **Gain-Knopf** je Deck (±12 dB), links neben der Platte: gleicht aus, wenn ein Titel leiser aufgenommen ist als der andere. Doppeltipp = 0 dB.
- Neu: **Loop-Taste** je Deck: wiederholt die nächsten Schläge ab dem Punkt, an dem du sie einschaltest. Darunter wählst du die **Länge in Schlägen** – bei jedem Tipp **2 → 4 → 6 → 8 → 16**; auch im laufenden Loop. Die Länge kommt aus der geschätzten BPM; ohne erkannten Takt bleibt der Loop aus. Spulst du weit aus der Schleife heraus, schaltet sie sich ab.
- Neu: **Cue-Taste** je Deck: der erste Tipp setzt einen Cue-Punkt an der aktuellen Stelle, jeder weitere springt dorthin zurück; langes Drücken löscht ihn. Bei einem neuen Titel sind Loop und Cue zurückgesetzt.
- Hinweis: Der Loop springt per Zeitmarke zurück und ist daher **nicht sample-genau** (kleine Hörbarkeit beim Sprung möglich); bei einer falsch erkannten BPM (Hälfte/Doppeltes) passt die Länge nicht zum Takt. Gain wirkt wie Klang und Kanal-Schieber nur in der Pult-Ansicht. Nur Live-Update nötig, keine neue APK.

## 1.66 · 2026-12-01 · DJ-Pult: Klang-Knöpfe je Deck (Höhen, Mitte, Bass)
- Neu: **Klang-Knöpfe** im Mischpult, drei je Deck (oben **Höhen**, in der Mitte **Mitte**, unten **Bass**): nach links absenken (ganz links = Bass/Mitte/Höhen fast weg, −26 dB), nach rechts anheben (bis +9 dB). Ein Doppeltipp stellt den Knopf zurück auf Mitte, kleine Ausschläge rasten in der Mitte ein. Der Knopf dreht sich mit; die Anzeige leuchtet orange (Deck A) oder blau (Deck B), solange er verstellt ist.
- Neu: Jedes Deck hat dafür **eigene Filter** in der Klang-Kette (vor deinem Equalizer und dem Limiter). So kannst du zum Beispiel beim Überblenden den Bass des einen Decks wegnehmen, während der andere kommt.
- Hinweis: Wie die Kanal-Schieber wirken die Klang-Knöpfe nur in der Pult-Ansicht (Querformat, Labor „DJ-Pult-Optik“ an); im Hochformat läuft das Deck flach, die Einstellung bleibt gemerkt. Die Zusatz-Tasten links neben der Platte aus der Glanz-Vorlage fehlen noch. Nur Live-Update nötig, keine neue APK.

## 1.65 · 2026-12-01 · DJ-Pult: vier Looks nach deinen Vorlagen
- Neu: **Look-Auswahl** in der Pult-Ansicht: oben neben „Automix“ wechselt der Knopf **„Look“** zwischen vier Oberflächen nach deinen Vorlagen – **Metall** (wie bisher), **Stahl** (dunkel gebürstet, Glas-Karten, bernsteinfarbene Leuchtbalken, geriffelte Griffe), **Vintage** (bemaltes, zerkratztes Blech in Orange und Blau, helles Mischpult, cremefarbene Griffe) und **Glanz** (leuchtende Plattenränder, Aluminium-Mischpult mit Schriftzug-Leiste). Die Wahl bleibt erhalten; die Bedienung ist bei allen gleich.
- Neu: **Positions-Ring um die Platte**: Der Ring zeigt jetzt tatsächlich, wo im Titel du bist (er war seit 1.63 wegen eines Darstellungsfehlers unsichtbar).
- Neu: Der **waagerechte Tempo-Schieber** ist in der Pult-Ansicht wieder da (wie in den Vorlagen), im Gleichlauf mit dem senkrechten.
- Hinweis: Nicht dabei sind die Klang-Knöpfe (Höhen/Mitte/Bass) und die Zusatz-Tasten links neben der Platte aus der Glanz-Vorlage – das ist der nächste Schritt. Das sind Nachbauten per Farben und Texturen, keine Fotos; Vorlagen sind Anhaltspunkte, kein Pixel-Abbild. Der Knopf erscheint nur in der Pult-Ansicht (Querformat, Labor „DJ-Pult-Optik“ an). Nur Live-Update nötig, keine neue APK.

## 1.64 · 2026-12-01 · DJ-Pult-Optik nach Vorlage: senkrechte Regler und Kanal-Lautstärke
- Neu: **Pult-Optik nach deiner Vorlage** (Labor „DJ-Pult-Optik“): gebürstetes Metall als Hintergrund, Schallplatten mit Rillen und Glanz, Chrom-Griffe an allen Reglern, Deck A orange, Deck B eisblau, über dem Überblendregler der Schriftzug „Sunshine@R“.
- Neu: **Senkrechter Tempo-Schieber** neben jeder Platte (±8 %, oben schneller, unten langsamer, Tonhöhe bleibt) – er bleibt mit dem bisherigen Tempo-Wert im Gleichlauf, Sync und der Wert-Knopf wirken wie bisher.
- Neu: **Kanal-Schieber** im Mischpult: Lautstärke je Deck, zusätzlich zum Überblendregler. Sie wirken nur in der Pult-Ansicht (Querformat, Labor an); im Hochformat oder bei ausgeschalteter Idee ist alles wie bisher.
- Neu: **Pegelanzeigen mit Spitzenmarke**: eine feine Linie hält den letzten Höchstwert kurz und sinkt dann langsam.
- Hinweis: Klang-Regler je Deck (Höhen/Mitte/Bass) sind noch nicht dabei. Nur Live-Update nötig, keine neue APK.

## 1.63 · 2026-12-01 · DJ-Pult-Optik (Labor-Idee) und Pegelanzeigen
- Neu: Labor-Idee **„DJ-Pult-Optik (Querformat)“** – standardmäßig aus; dann bleibt der DJ-Bildschirm genau wie bisher. Eingeschaltet sieht er im Querformat aus wie ein Pult: links und rechts je eine **runde Platte** (dreht sich, solange das Deck spielt, schneller oder langsamer mit dem Tempo-Schieber; der Ring zeigt die Position im Titel, in der Mitte stehen Zeit und BPM), in der Mitte das **Mischpult** mit dem Überblendregler. Im Hochformat bleibt alles wie bisher.
- Neu: **Platte bedienen**: antippen = Start/Pause, seitlich ziehen = Nudge (je weiter gezogen, desto stärker kurz schneller oder langsamer; loslassen = wieder normal).
- Neu: **Pegelanzeigen** je Deck im Mischpult (zwei Leuchtbalken). Sie zeigen den Pegel hinter dem Überblendregler – wandert der Regler zu B, sinkt A.
- Hinweis: Regler für Klang je Deck (Höhen/Mitte/Bass) und Lautstärke je Deck sind noch nicht dabei. Nur Live-Update nötig, keine neue APK.

## 1.62 · 2026-12-01 · DJ-light: Nudge, Marker, Automix
- Neu: **Nudge** je Deck: die Tasten „«“ und „»“ neben dem Tempo-Schieber – halten, und das Deck läuft kurz etwas langsamer oder schneller (4 %), loslassen, und es läuft wieder im eingestellten Tempo. So legst du einen Titel auf den Schlag des anderen, wenn Sync nur das Tempo angleicht.
- Neu: **Marker als Sprungpunkte**: Unter jedem Deck setzt „Marker“ eine Flagge an der aktuellen Stelle (nochmal an derselben Stelle = entfernen), die Pfeile links und rechts springen zur vorigen und nächsten Marke (vor der ersten zum Anfang). Die Flaggen erscheinen gelb in der Wellenform und sind **dieselben wie im Player** (gleicher Speicher, bis 16 je Titel) – was du dort gesetzt hast, findest du im DJ-Bildschirm wieder und umgekehrt.
- Neu: **Automix** (Schalter oben neben dem Schließen-Kreuz, standardmäßig aus): Läuft ein Deck auf sein Ende zu, lädt die App bei Bedarf den nächsten Titel aus der Player-Liste auf das andere Deck, gleicht – wenn möglich – das Tempo an und blendet 8 Sekunden vor dem Ende gleichleistig über. Danach wird das fertige Deck angehalten und bekommt den übernächsten Titel. Fasst du den Überblendregler an, bricht Automix den Übergang ab; steht der Regler beim anderen Deck, mischst du selbst. Der Takt-Anfang wird nicht angeglichen. Automix wirkt nur, solange der DJ-Bildschirm offen ist.
- Außerdem: Auf kleinen Bildschirmen scrollen die Decks, statt dass etwas abgeschnitten wird; im Querformat ist alles enger gesetzt, damit die Zeilen passen. Nur Live-Update nötig, keine neue APK.

## 1.61 · 2026-12-01 · DJ-light: Tempo-Schieber, BPM und Sync
- Neu: **Tempo-Schieber** je Deck (**±8 %**, die Tonhöhe bleibt gleich). Nahe der Mitte rastet er auf ±0 ein, der Wert-Knopf daneben (zum Beispiel „+2,5 %“) setzt ihn mit einem Tipp zurück. Der Schieber bleibt beim Laden eines neuen Titels stehen und gilt für ihn weiter.
- Neu: **BPM-Anzeige** auf jedem Deck: Beim Laden schätzt die App das Tempo aus einem Ausschnitt des Titels (rund 45 Sekunden aus der Mitte, bei sehr großen Dateien nur dieser Ausschnitt). Die Anzeige rechnet den Tempo-Schieber mit ein. Bei Titeln ohne klaren Takt (Dauerton, Ambient) steht „–“. Die Erkennung ist eine Schätzung; bei manchen Titeln liegt sie um die Hälfte oder das Doppelte daneben – Sync berücksichtigt das.
- Neu: **Sync** gleicht das Tempo dieses Decks an das andere an (nur das Tempo, der Takt-Anfang wird nicht verschoben – das Einsetzen auf den Schlag machst du weiter mit Ohr und Cue). Ist der Unterschied größer als ±8 %, sagt die App das, statt etwas Falsches einzustellen.
- Hinweis: Alles gilt nur im DJ-Bildschirm (Labor „DJ-light“). Nur Live-Update nötig, keine neue APK.

## 1.60 · 2026-12-01 · DJ-light: große Dateien, Feinschliff, Ränder
- Neu: **Spur auch für sehr große Dateien** im DJ-Bildschirm (zum Beispiel DJ-Sets von über einer Stunde). Statt die ganze Datei zu dekodieren, liest die App 360 kleine Stichproben quer durch die Datei und baut daraus die Wellenform – sie füllt sich beim Laden von links nach rechts. WAV wird direkt gelesen, MP3 und OGG stückweise dekodiert; bei Formaten, die sich so nicht lesen lassen (zum Beispiel M4A), bleibt es bei ruhigen Balken. Die Wellenform-Leiste im Player bleibt unverändert.
- Neu: **DJ-Bildschirm schöner**: Deck A in Orange, Deck B in Eisblau mit leuchtendem Rand und kleiner Pegelanzeige, wenn es läuft; größere Spur mit abgerundeten Balken, Mittellinie und Abspielmarke; große Zeitanzeige; runde Play-Knöpfe; Überblendregler mit Farbverlauf von A nach B, Mittenmarke, griffigem Schieber und Anzeige, wie laut A und B gerade sind. Lange Titel dürfen zwei Zeilen belegen.
- Behoben: **Streifen rechts** im DJ-Bildschirm. Der Sicherheitsrand rechts wurde doppelt eingerechnet, deshalb endete der Bildschirm auf dem Pixel etwa 60 Pixel vor dem Rand. Er folgt jetzt denselben Rändern wie der Player; dasselbe gilt für das Sunny-Vollbild. Nur Live-Update nötig, keine neue APK.

## 1.59 · 2026-11-30 · Labor: DJ-light, Stufe 1 (zwei Decks)
- Neu: **Labor-Idee „DJ-light: zwei Decks“** (Optionen → Labor). Im Player erscheint neben „Anzeige“ der Knopf **„DJ“** und öffnet einen Vollbild-Bildschirm mit **Deck A** und **Deck B**: je einen Titel aus deiner Player-Liste laden („Titel wählen“), starten, pausieren, **zum Anfang springen** und in der **Wellenform** spulen. Hochkant liegen die Decks untereinander, quer nebeneinander.
- Neu: **Überblendregler** unten – von A nach B ziehen, die Lautstärke wechselt gleichleistig (in der Mitte beide mit −3 dB, ohne Loch und ohne Sprung). Beide Decks laufen über deinen Klang (Equalizer, Schutz-Limiter).
- Wichtig: Player und Decks spielen nie gleichzeitig – startet eines, macht das andere Platz. **Schließen** (X, Zurück-Taste) pausiert beide Decks, die geladenen Titel bleiben. Tempo, BPM und Sync folgen in den nächsten Stufen. Aus = genau wie bisher. Nur Live-Update nötig, keine neue APK.

## 1.58 · 2026-11-30 · Labor: Playlists speichern und teilen
- Neu: **Labor-Idee „Playlists speichern & teilen“** (Optionen → Labor). Im Listenkopf des Players erscheint **„Playlists“**: die aktuelle Titelfolge unter einem Namen speichern (bis 20 Playlists, je bis 300 Titel), per Tipp wieder laden oder löschen. Beim Laden werden die Titel in deiner Liste gesucht und in die gespeicherte Reihenfolge gebracht; fehlende Titel werden gemeldet („3 von 12 gefunden“).
- Neu: **Teilen per Code** – „Aktuelle Liste teilen“ (oder das Pfeil-Symbol an einer Playlist) öffnet das Teilen-Blatt, sonst die Zwischenablage. Der Code ist komprimiert und kurz genug für eine Nachricht (200 Titel passen locker). Wer ihn erhält, fügt ihn bei „Code übernehmen“ ein. Gespeichert und geteilt werden **nur Dateinamen** – die Musik selbst muss beim Empfänger vorhanden sein.
- Wahlweise **„Übrige Titel der Liste dahinter behalten“** (sonst bleiben nur die Titel der Playlist in der Liste). Läuft gerade ein Titel, der nicht in der Playlist ist, startet der erste Titel der Playlist. Aus = genau wie bisher. Nur Live-Update nötig, keine neue APK.

## 1.57 · 2026-11-30 · Labor: Klangprofile speichern und teilen
- Neu: **Labor-Idee „Klangprofile speichern & teilen“** (Optionen → Labor). Beim Klang „Eigen“ erscheint unter den Reglern der Knopf **„Profile & Teilen“**: Die aktuelle Einstellung (fünf Pegel, mit „Freier Equalizer“ auch die Frequenzen) unter einem Namen speichern, per Tipp wieder aufrufen oder löschen – bis zu 20 Profile.
- Neu: **Teilen per Code** – „Aktuelle Einstellung teilen“ öffnet das Teilen-Blatt des Handys (sonst landet der Text in der Zwischenablage). Der kurze Code (beginnt mit SDK1.) steckt mitten in einer Nachricht; wer ihn erhält, fügt ihn bei „Code übernehmen“ ein, und das Profil wird übernommen und gespeichert. Ungültige Codes ändern nichts.
- Aus = genau wie bisher (kein Knopf); gespeicherte Profile bleiben liegen. Nur Live-Update nötig, keine neue APK.

## 1.56 · 2026-11-30 · Labor: Freier Equalizer
- Neu: **Labor-Idee „Freier Equalizer“** (Optionen → Labor). Beim Klang **„Eigen“** bekommt jedes der fünf Bänder unter seinem Regler einen **Frequenz-Schieber**: zum Beispiel den Bass von 250 auf 120 Hz oder die Höhen von 4 auf 6 kHz legen. Die Zahl darunter zeigt die Frequenz (Hz / kHz).
- Die Bänder bleiben geordnet (jedes mindestens eine Quinte über dem vorigen) und bewegen sich nur in ihrem Bereich, damit nichts durcheinandergerät. „Zurücksetzen“ stellt Pegel **und** Frequenzen zurück; die Kurve in der Anzeige folgt den Punkten.
- Die festen Voreinstellungen (Techno, Klassik …) bleiben unverändert. Aus = feste Frequenzen wie bisher; deine eigenen Frequenzen bleiben für später gespeichert. Nur Live-Update nötig, keine neue APK.

## 1.55 · 2026-11-30 · Labor: Wellenform-Leiste und Marker
- Neu: **Labor-Idee „Wellenform-Leiste & Marker“** (Optionen → Labor). Die Positionsleiste im Player zeigt die **Wellenform des Titels**: laute Stellen hoch, leise flach, der gespielte Teil in der Akzentfarbe, dazu eine weiße Abspielposition. Ziehen und Tippen springt wie gewohnt.
- Neu: **Marker** – der Flaggen-Knopf rechts neben der Dauer setzt an der aktuellen Stelle eine Flagge (bis 16 je Titel). Tippen auf die Flagge springt dorthin, langes Drücken löscht sie; nochmal „Flagge“ nahe an einem Marker entfernt ihn. Die Marker werden je Titel gemerkt.
- Technik: Die Wellenform wird nur für Dateien bis 48 MB und 25 Minuten berechnet (sonst ruhige Balken, Marker gehen trotzdem). Aus = genau die einfache Leiste wie bisher. Nur Live-Update nötig, keine neue APK.

## 1.54 · 2026-11-30 · Labor: Titel überblenden
- Neu: **Labor-Idee „Titel überblenden“** (Optionen → Labor). Läuft die Musik von selbst weiter, startet der nächste Titel schon in den letzten Sekunden und wird weich eingeblendet, während der alte ausklingt (gleichleistig, bis zu 6 Sekunden). Aus = genau wie bisher.
- Gilt nur beim automatischen Weiterspielen: „Weiter“ und „Zurück“ von Hand, „Einen Titel wiederholen“ und der Schlaf-Timer „nach diesem Titel“ bleiben unverändert. Greifst du mitten im Überblenden ein (Pause, anderer Titel), wird der alte Titel sofort sauber beendet.
- Technik: Der Player nutzt dafür kurz ein zweites Audio-Element im selben Klang-Graph; das Überblenden läuft im Audio-Takt und damit auch bei gesperrtem Bildschirm. Ohne die Klang-Funktion (Web Audio) bleibt alles beim Alten. Nur Live-Update nötig, keine neue APK.

## 1.53 · 2026-11-30 · DJ Sunny ohne Ruckeln, im Takt der Musik
- Besser: **DJ Sunny ruckelt beim Wechsel der Clips nicht mehr** – der nächste Clip wird vorher bereitgestellt und weich eingeblendet, der alte erst später unsichtbar zurückgesetzt. Der Helligkeits-Puls ist weg (er kostete am Handy zu viel), geblieben ist das leichte Pulsieren in der Größe.
- Neu: **Sunny folgt dem Tempo** – die App erkennt die Schläge (BPM) im Bass des laufenden Titels. Schnellere Lieder lassen das Video schneller laufen, langsamere langsamer (etwa 0,8- bis 1,3-fach, Grundtempo wie bei 120 BPM). Nach einem Titelwechsel dauert es einige Sekunden, bis das Tempo passt.
- Besser: Die Testliste in der Vorschau ist von 30 Punkten auf 9 Gruppen gekürzt, die Entwicklerbeschreibung (README) zeigt die aktuelle Dockbar-Reihenfolge.

## 1.52 · 2026-11-30 · DJ Sunny: kleines Cover, größeres Video, Vollbild
- Neu: Läuft **DJ Sunny**, rückt das **Cover klein nach oben rechts** – im Player und auf der Startseite, hoch und quer. Das Video hat jetzt im Player-Kopf das volle **16:9-Format**; im **Querformat** wird der Kopf höher.
- Neu: **Vollbild** – der Knopf unten rechts am Video öffnet Sunny groß, mit **Titel, Künstler, Cover, Fortschritt und Bedienung** (Zurück, Pause, Weiter). Im Querformat füllt das Video den ganzen Bildschirm, die Bedienung liegt darüber; ein Tipp auf das Bild blendet sie aus und wieder ein. Schließen mit dem **X** oder der Android-Zurück-Taste.
- Besser: Steht die Musik, zeigt der Kopf ein Standbild von Sunny statt einer leeren Fläche.
- Besser: Das Handbuch beschreibt Vollbild und Cover.

## 1.51 · 2026-11-30 · Labor: DJ Sunny statt Equalizer
- Neu im **Labor (Beta)**: **„DJ Sunny statt Equalizer“** – wo sonst der Equalizer läuft (Player-Kopf und Startseite), tanzt DJ Sunny als **stumme Video-Schleife**. Zwei Clips (10 und 20 Sekunden) wechseln sich mit weicher Überblendung ab, und sie **pulsieren leicht mit dem Bass**.
- Die Videos laufen **nur, solange Musik spielt**, und halten bei Pause oder im Hintergrund an. Fehlen sie, zeigt die App wieder den Equalizer.
- Wichtig: Die Videos stecken in der App – dafür braucht es **diese neue App-Version (APK)**, ein Live-Update reicht nicht.
- Besser: Das Handbuch beschreibt die neue Labor-Idee.

## 1.50 · 2026-11-30 · Eigen-Regler zum Einklappen
- Neu: Im Player lassen sich die **fünf Eigen-Regler einklappen** – der Knopf **„Regler ▴/▾“** oben in der Klang-Karte. Eingeklappt bleibt die Karte klein, die eingestellten Werte bleiben erhalten, und die App merkt sich, ob die Regler offen oder zu sind.
- Besser: Das Handbuch beschreibt den neuen Knopf „Regler“.
- Neu: **Beta-Kanal** – diese Version läuft auch als eigene App „DAW Beta“ neben der normalen App.

## 1.49 · 2026-11-21 · Dockbar: Zentrale links, Playleiste in der Mitte
- Neu: **Neue Reihenfolge der Dockbar** – in DAW, Player und auf der Startseite. **Links** die **Zentrale** (Startseite, DAW, Player, Feedback, Optionen, Anleitung), **in der Mitte** die **Playleiste**, **rechts** die Zusatzleiste: in der DAW die **Bereiche** (Spuren, Editor, Drums, Vocal, Mixer), im Player die **Klang-Voreinstellungen** (Techno, Klassik …).
- Neu: Die Dockbar **startet immer auf der Playleiste** – auch wenn du den Player neu öffnest.
- Besser: Handbuch und Rundgang beschreiben die neue Reihenfolge.

## 1.48 · 2026-11-21 · Schlaf-Timer und Export-Knopf
- Neu: **Schlaf-Timer im Player** – der **Mond** oben rechts in der Player-Kopfzeile. Wähle 15, 30, 45, 60 oder 90 Minuten oder **„Nach diesem Titel“**. In den letzten 20 Sekunden wird die Musik sanft leiser, dann hält der Player an. Eine kleine Zahl am Mond zeigt die Restminuten; nochmal antippen zum Ändern oder Ausschalten. Läuft auch bei gesperrtem Bildschirm.
- Neu: Der Knopf oben rechts in der DAW heißt jetzt **„Export“** und öffnet das Export-Fenster – dort wählst du **WAV, MP3 oder Opus** (und Bereich oder Stems). Der Mix ist schon vorgewählt. Dasselbe Fenster gibt es weiter im Menü.
- Besser: **Aufgeräumte Kopfleiste** – die Symbole sind jetzt eindeutig: **Laden** = Datei mit Pfeil, **Projekte** = Ordnerstapel, **Export** = Pfeil nach oben. Der Export-Knopf ist schmaler; auch bei 360 px passt alles in die Leiste.
- Besser: Rundgang und Handbuch beschreiben den neuen Export-Knopf und den Schlaf-Timer.

## 1.47 · 2026-11-21 · Anleitung auf dem neuesten Stand
- Besser: **Rundgang** – drei neue Schritte: **Cover & Tags**, **Schnellwahl** (Dockbar nach oben wischen) und der **Player**. Texte zu Menü, Optionen (jetzt sieben Kategorien) und Export (MP3) sind angepasst. Am großen Bildschirm entfällt die Schnellwahl von selbst, der Player wird dort über ☰ gezeigt.
- Neu im **Handbuch**: Kapitel **„Zentrale & Schnellwahl“** und **„Labor (Beta)“**. Dazu überarbeitet: Startseite (jetzt unter „Startseite & Projekte“), untere Leiste, Player (Dockbar mit drei Seiten, Listenfenster, eigener Ordner-Dialog in der Android-App), Export (MP3 statt „geht nicht“), Design & Effekte (Rand-Effekte mit Seiten, Voreinstellungen, Dockbar-Effekt, Leistung und Leistungs-Wächter), Feedback und Hilfe bei Problemen.
- Fix: Veraltete Aussagen im Handbuch entfernt (z. B. „MP3 kann die App nicht erzeugen“, „Ordner-Dialog folgt mit dem nächsten Update“, „Liste bleibt nur bis zum Schließen“, die alte Player-Seite in der DAW-Leiste). Die Optionen-Pfade im Text („Optionen → …“) stimmen jetzt mit den echten Kategorien überein.
- Neue Mini-Rundgänge zu „Zeig es mir“: Zentrale, Player, Cover und Labor.

## 1.46 · 2026-11-21 · Labor (Beta)
- Neu: **Labor (Beta)** unter Optionen – eine eigene Kategorie für neue Ideen zum Ausprobieren. Jede Idee ist **aus**, bis du sie einschaltest; dann ist die App wie gewohnt. Zu jeder Idee gibt es einen Knopf „Feedback zu dieser Idee“, und im Feedback steht automatisch, welche Labor-Ideen an waren.
- Neu: Im Labor steht schon der Platzhalter „Nativer Player (Android)“ als **geplant** – ein Player, der direkt in Android läuft. Er braucht später eine neue App-Version.
- Hinweis: Gefällt eine Idee, übernehmen wir sie fest oder bauen sie aus; sonst verschwindet sie wieder. Ohne eingeschaltete Idee ändert sich nichts.

## 1.45 · 2026-11-21 · Schnellwahl und aufgeräumte Dockbars
- Neu: **Schnellwahl** – wische die Dockbar (in DAW, Player und Startseite) **nach oben**, dann klappt die Zentrale mit sechs großen Tasten auf: Startseite, DAW, Player, Feedback, Optionen, Anleitung. Ein kleiner Strich über der Leiste zeigt es an (antippen geht auch). Nach unten wischen, neben das Fenster tippen, Esc oder „Zurück“ schließen sie wieder.
- Besser: **Aufgeräumte Dockbars** – die Player-Steuerung (Zufall, Zurück, Play, Weiter, Wiederholen) gibt es nur noch im Player, die DAW-Steuerung nur noch in der DAW. Die DAW-Leiste hat jetzt drei Seiten (Transport, Bereiche, Zentrale), die Player-Dockbar ebenfalls (Steuerung, Klang, Zentrale). Die Startseite zeigt weiter die Leiste dessen, was gerade läuft.
- Neu: **„by Sunshine@R“** steht jetzt auf der Startseite unter dem Logo und in den Optionen beim Namen der App.
- Hinweis: Das ist nur eine Änderung der Anordnung – alle Funktionen sind weiterhin da, nur eben dort, wo sie hingehören.

## 1.44 · 2026-11-21 · MP3-Export
- Neu: **MP3-Export** – Menü → Export → Format: **MP3 128, 192 oder 320 kbit/s**. Geht für den Mix, für Bereiche und für Einzelstems (dann liegen MP3-Dateien in der ZIP). Titel, Künstler, Album, Genre, Jahr, BPM, Tonart und Cover kommen als ID3-Tag in die Datei (Schalter „Tags & Cover einbetten“). Der Encoder steckt in der App, du brauchst kein Netz und keine Zusatzdatei.
- Besser: Das Export-Fenster zeigt beim MP3-Format die ungefähre Größe pro Minute; „Abbrechen“ wirkt jetzt auch mitten im Kodieren.
- Hinweis: MP3 ist verlustbehaftet – zum Weiterbearbeiten besser WAV nehmen. Der Encoder ist lamejs (LGPL), unverändert eingebaut und wird erst beim ersten MP3-Export gestartet.

## 1.43 · 2026-11-21 · Titel aus dem Player als Spur
- Neu: Im **Player** hat jede Zeile ein Symbol (Pfeil neben dem X): **„Als Spur in die DAW laden“**. Der Titel landet als neue Audio-Spur im Projekt, ohne Import-Dialog und ohne den Titel erst abzuspielen. Das Laden lässt sich in der DAW mit „Zurück“ rückgängig machen.
- Besser: **Speicherschutz** – lange Titel brauchen als Spur viel Arbeitsspeicher (ein 5-Minuten-Titel etwa 110 MB). Wird der Speicher knapp, fragt die App vorher nach; ist er voll, lädt sie den Titel nicht und sagt warum, statt abzustürzen.
- Besser: Anleitung → Player erklärt die neue Funktion.

## 1.42 · 2026-11-21 · Rand-Effekte wirklich überall nach Seiten
- Fix: Die gewählten **Seiten der Rand-Effekte** (Optionen → Effekte → Seiten der Fenster) gelten jetzt **überall**: auch an der Kopfleiste, an den unteren Leisten (DAW, Player, Startseite) und an der Player-Kopfzeile. Vorher behielten diese Leisten den Effekt rundherum.
- Besser: Mehr Blöcke tragen den Rand-Effekt und folgen den gewählten Seiten: die **Werkzeuge-Karte** und das große Werkzeug-Fenster in der DAW, „Letzte Sitzung fortsetzen“ auf der Startseite sowie im Player das Klang-Fenster, das Listenfenster mit „+ Dateien“ und die Dockbar.
- Fix: **Alle Dialoge** bekommen den Fenster-Rand (bisher nur einige, zum Beispiel Optionen): Projektbibliothek, Spuren-Ansicht, Import-Dialoge, Muster-Generator, SoundFont-Auswahl und die Sheets der Startseite. Bei „Oben“ leuchten sie nur oben.
- Hinweis: Der **Dockbar-Effekt** (Optionen → Effekte & Anzeige, der Ring ums Cover und um die Leisten) ist eine eigene Einstellung und läuft weiter rundherum. Wenn er an ist, ersetzt er an den Leisten den Rand-Effekt.

## 1.41 · 2026-11-21 · Dockbars einheitlich, Rand-Effekte nach Seiten
- Besser: Die Dockbars (DAW, Player, Startseite) **rasten nach dem Wischen immer auf einer ganzen Seite** ein. Bleibt sie einmal dazwischen stehen, schnappt sie nach einem Moment von selbst auf die nächste Seite.
- Besser: Die **DAW-Leiste ist jetzt gebaut wie die Dockbars im Player und auf der Startseite**: Punkte mittig unten (antippbar) statt Pfeile, gleiche Seitenbreite und gleiche Höhe. Die Transport-Seite hat – wie im Player – oben die Positionsleiste und unten die Tasten in derselben Reihenfolge: Loop · Zum Anfang · Play · Stopp · Klick.
- Neu: Optionen → Effekte → **Seiten der Fenster**: Der Rand-Effekt sitzt bei Fenstern und Karten jetzt nur noch **unten** (Standard); Oben, Rechts, Links lassen sich dazuschalten. Alle vier gewählt = wie bisher. Kopfleiste und untere Leiste behalten den vollen Rand.
- Besser: **Player-Kopfzeile** – „Player“ sitzt mittig und die Leiste folgt dem gewählten Design (Aurora, Neon, Studio, Liquid, Klassisch). „+ Dateien“ ist aus der Kopfzeile in ein eigenes Listenfenster über der Playlist gewandert (mit Titelzahl und den Aktionen Zuletzt · Ordner wählen · Liste leeren).

## 1.40 · 2026-11-21 · Eine Dockbar als Zentrale
- Neu: **Zentrale** – die letzte Seite jeder Dockbar (DAW, Player, Startseite) mit sechs großen Tasten: Startseite · DAW · Player · Feedback · Optionen · Anleitung. Von überall kommst du so überall hin; die Taste der aktuellen Ansicht ist markiert.
- Neu: Die Dockbar der **Startseite** ist jetzt wie die der DAW wischbar: Playbar (nur wenn etwas läuft) · Klang-Voreinstellungen (Techno, Bass …) · Steuerung der anderen Seite (DAW oder Player) · Zentrale. Läuft nichts, bleibt sie mit Klang und Zentrale da (Start auf der Zentrale).
- Neu: Die Dockbar im **Player** hat jetzt vier Seiten: Player-Playbar · Klang · DAW-Playbar · Zentrale. Die DAW-Leiste hat als vierte Seite die Zentrale (Pfeile und Punkte wie bisher).
- Neu: Optionen → Design & Aussehen → **Beim Start öffnen**: Startseite, DAW oder Player. Der alte Schalter „Beim Start anzeigen“ auf der Startseite funktioniert weiter.
- Aufgeräumt: Wo die Zentrale erreichbar ist, entfallen die alten Knöpfe – „Zurück“, Feedback und Optionen oben im Player; „Projekt“, Feedback, Anleitung, Optionen und Player auf der Startseite; Startseite, Player, Feedback und Optionen im ☰-Menü der DAW (am Handy mit Dockbar). Am großen Bildschirm ohne Dockbar bleibt alles wie bisher.
- Besser: Die Player-Punkte unter der Dockbar sind größer und lassen sich antippen. Gewischt wird auf den Tasten oder der freien Fläche; wer auf der Zeitleiste wischt, verschiebt die Position.
- Besser: Der Hilfe-Rundgang zeigt am Handy die Zentrale statt des ☰-Menüs.

## 1.39 · 2026-11-21 · Gleiche Breiten, feste Dockbar, ruhigerer Player
- Besser: Alle Fenster der DAW (Kopfzeile, Spuren, Werkzeuge) haben jetzt dieselbe Breite und denselben Seitenabstand. Auch Player-Leiste und Dockbars von DAW, Player und Startseite schließen mit demselben Rand ab.
- Besser: Die Dockbar sitzt fest am unteren Bildschirmrand, in der DAW, im Player und auf der Startseite, ohne Lücke darunter. Sie wird auch beim Scrollen nicht mehr mitgenommen.
- Besser: Hinter Player und Startseite scrollt die DAW-Seite nicht mehr mit. Gescrollt wird nur dort, wo der Inhalt wirklich über den Bildschirm hinausgeht.
- Besser: Auf schmalen Handys (360 px) werden in der DAW-Kopfzeile „Master WAV“ und „TAP“ nicht mehr abgeschnitten, und in der Player-Kopfzeile ist „Dateien“ wieder vollständig sichtbar.
- Besser (Player-Hänger): Die Titelliste im Player wird beim Einlesen großer Ordner nicht mehr bei jedem Schritt komplett neu gebaut, sondern nur an den geänderten Stellen aktualisiert. Das Einlesen pausiert, solange du den Player bedienst. Ob das die Hänger auf deinem Handy ganz behebt, kann ich nicht prüfen, weil ich nur in einem Server-Browser teste.
- Neu: Leistungs-Wächter. Läuft etwas Aufwendiges (Effekte, Cover-Leuchten) und die Anzeige ruckelt, schaltet die App die Effekte von selbst eine Stufe sparsamer und sagt es dir. Unter Optionen → Effekte & Anzeige → „Leistung“ kannst du zwischen „Automatisch“, „Volle Qualität“ und „Sparsam“ wählen.
- Hinweis: Die gemeinsame wischbare Dockbar mit Navigation, einer „Zentrale“-Seite (Feedback, Optionen, Wechsel zwischen DAW, Player und Startseite) und der Wahl der Startansicht folgt in 1.40; erst dann entfallen die alten Knöpfe.

## 1.38 · 2026-11-20 · Effekte für Dockbars, Ränder und Cover
- Neu: Eigener Effekt für die Dockbars (DAW, Player, Startseite). Es ist derselbe Musik-Effekt wie am Cover, aber um die ganze Leiste, und er wird getrennt vom Cover eingestellt: Optionen → Effekte & Anzeige → „Dockbar-Effekt“. Du kannst unter 14 Effekten wählen und Stärke, Bewegung, Farbe, Größe, Helligkeit, Transparenz, Tempo und Linienstärke einstellen. Mit Häkchen bestimmst du, an welchen Leisten er läuft. Standard: aus.
- Neu: Rand-Effekte haben jetzt Voreinstellungen (Ruhig, Club, Aurora, Neon-Linie, Regenbogen, Im Takt, Lauflicht, Still), vier neue Stile (Doppelstrahl, Regenbogen, Lauflinien, Rahmen) und die Bewegung „Animiert“, „Zur Musik“ oder „Starr“. Dazu kommt ein Tempo-Regler. „Zur Musik“ ruht ohne Musik und folgt dem Bass, wenn Musik läuft.
- Neu: Die Rand-Effekte wirken jetzt auch in Startseite (Karten, Knöpfe, Hinweise) und Player (Kopfzeile, Klang-Bereich), nicht nur in der DAW. Unter „Wo anzeigen“ kannst du DAW, Player und Startseite einzeln abschalten. Hat die DAW-Leiste einen eigenen Dock-Effekt, weicht ihr Rand-Effekt, damit nichts doppelt leuchtet.
- Neu: Die Cover-Effekte haben vier weitere Einstellungen: Tempo, Linienstärke, Farbe (Design, Akzent, Zweitfarbe, Regenbogen) und Bewegung (Zur Musik, Animiert, Starr).
- Besser: Die Rand-Animationen laufen in Stufen von etwa 24 Bildern pro Sekunde statt bei jedem Bild neu zu zeichnen. Das soll Rechenzeit sparen. In meinem Server-Test (ohne echte Grafikkarte) war der Unterschied nicht eindeutig messbar, ob es auf deinem Handy ruhiger läuft, musst du beurteilen. Neu ist: Es wird immer nur die Ansicht animiert, die gerade sichtbar ist (Startseite, Player oder DAW).
- Hinweis: Alle neuen Effekte sind standardmäßig aus. Wer sie nicht einschaltet, sieht dasselbe wie in 1.37. Wie flüssig es auf deinem Handy läuft, kann ich nicht messen: Ich teste nur in einem Server-Browser. Wenn etwas ruckelt, sag mir bitte, welcher Effekt und welcher Modus.

## 1.37 · 2026-11-20 · Design und Icons überall gleich
- Besser: Die Einstellung „Rundung“ (Eckig / Normal / Extra rund) gilt jetzt durchgängig. Bisher hat sie nur die Standard-Elemente der DAW verändert. Player, Startseite, Dockbars, Hilfe, Feedback, „Was ist neu“ und die Cover hatten feste Rundungen im Code. Jetzt folgen sie alle derselben Einstellung. „Eckig“ macht auch die Pillen, Karten, Tasten und runden Play-Knöpfe eckig, „Extra rund“ macht sie weicher.
- Besser: Im Modus „Normal“ sieht alles aus wie bisher. Geprüft mit einem Pixelvergleich von 14 Ansichten in allen 5 Designs gegen 1.36.
- Besser: Die Linien-Icons wirken jetzt auch an den Stellen, die vorher als Emoji stehen blieben: 👀 in „Bald in der App“, die Titel-Symbole der Großfenster (Editor, Drums, Vocal, Mixer), Feedback-Arten und -Knöpfe, „Optionen“-Titel. Pfeile und Häkchen mitten im Fließtext bleiben bewusst Zeichen.
- Hinweis: Fest bleiben absichtlich Schalter, Farbpunkte, Pegel-Balken und die Randlinie der Kopfleiste (hat eine eigene Eckig-Regel). Wo dir noch etwas rund auffällt, sag mir die Ansicht, dann ziehe ich es nach.

## 1.36 · 2026-11-20 · Feedback im Player und ruhigere Effekt-Vorschau
- Besser: Feedback ist jetzt auch im Player sichtbar. Es lag bisher eine Ebene unter dem Player, deshalb ging aus den Optionen im Player scheinbar nichts auf. Es liegt nun über Player und Optionen.
- Neu: Im Player gibt es oben einen Feedback-Knopf. In „Betrifft“ gibt es die neue Kategorie „Player & Klang“; wer Feedback aus dem Player öffnet, bekommt sie automatisch. Der Bericht enthält dann nur technische Angaben: Listenlänge, Format und Größe des aktuellen Titels, wie er geladen wurde (direkt oder ganz), Wiedergabestatus, Klangprofil und der letzte Wiedergabefehler. Keine Titel, keine Dateinamen.
- Besser: Beim Umstellen von Effekten und beim Ziehen der Design-Regler (Transparenz, Unschärfe …) wird das Optionsfenster nicht mehr halb durchsichtig. Dabei liefen Startseite und Optionen übereinander, wie auf deinen Bildern. Jetzt bleibt nur die bediente Zeile sichtbar, der Rest blendet aus und du siehst die echte Oberfläche ungestört.
- Hinweis: Die Effekt-Animationen selbst (Glühen, Aurora …) sind unverändert. Ob das Umschalten auf deinem Handy jetzt rund wirkt, kann ich nicht messen: Ich teste nur in einem Server-Browser, nicht auf einem echten Gerät. Wenn es noch hängt, sag mir genau wann (Rand-Effekt, Flächen-Effekt oder Regler), dann gehe ich gezielt dran.

## 1.35 · 2026-11-20 · Player: lange Titel laden nicht mehr ewig
- Besser: Große Titel (200 MB und mehr) aus dem Ordner-Dialog der App starten jetzt fast sofort. Mit der neuen App-Version kopiert die App die Datei selbst in den Zwischenspeicher und spielt direkt davon ab, es läuft nichts mehr stückweise über die App-Brücke und nichts liegt komplett im Arbeitsspeicher. Spulen geht sofort. Es bleiben höchstens zwei Titel im Zwischenspeicher, beim nächsten Start wird er geleert.
- Besser: Auch ohne die neue App-Version (alter Weg) ist das Laden schneller und die Bedienung bleibt flüssiger: Das Umwandeln blockiert die Oberfläche nicht mehr, das nächste Stück wird schon angefragt, der Player zeigt „Lädt … x %“, und wer einen anderen Titel antippt, bricht das Laden des vorigen ab.
- Besser: Der Hintergrund-Scan für Tags und Längen ruht, solange ein Titel lädt, und läuft beim Abspielen nur gemächlich weiter.
- Hinweis: Für den direkten Weg wird die neue APK gebraucht (Build im GitHub-Lauf, dann installieren). Bis dahin nutzt die App automatisch den verbesserten alten Weg; klappt der direkte Weg einmal nicht, fällt sie von selbst darauf zurück. Dateien, die du über „Dateien hinzufügen“ wählst, wurden schon vorher direkt abgespielt.

## 1.34 · 2026-11-20 · Aufräumen, Teil 4: Ebenen an einer Stelle
- Besser: Alle Fenster, Leisten und Meldungen, die übereinander liegen (Großfenster, Dialoge, Player, Hilfe, Feedback, Intro …), haben ihre Reihenfolge jetzt als benannte Liste an EINER Stelle statt als 23 verstreute Zahlen im Code. Neue Fenster lassen sich damit sicher einordnen.
- Besser: Das Aussehen ist unverändert – geprüft mit einem Pixelvergleich von 14 Ansichten in allen fünf Designs gegen die Vorversion (70 von 70 identisch).
- Hinweis: Die 227 `!important` im Stil-Code habe ich bewusst nicht angefasst. Sie sind fast alle gewollt (Designs überschreiben Tailwind-Klassen, versteckte Fenster, Handy-Leiste); das Entfernen brächte nur Risiko. Es ist im Handbuch für Entwickler (README) beschrieben.

## 1.33 · 2026-11-20 · Aufräumen, Teil 3: schlankerer Start
- Besser: Die ZIP-Bibliothek (für Stem-Import, Export und Datensicherung) wird nicht mehr beim Start geladen, sondern erst bei der ersten Nutzung – und sicherheitshalber einmal im Leerlauf kurz nach dem Start, damit der erste Import nicht warten muss. Der Start ist dadurch spürbar, aber nicht dramatisch schneller (im Test ca. 10 %).
- Besser: Ist die lokale Kopie der Bibliothek einmal nicht erreichbar, versucht die App es über das Netz und meldet sonst verständlich, dass das ZIP-Modul fehlt. Ein späterer Versuch ist jederzeit möglich.
- Hinweis: Sichtbar ändert sich nichts. Import, Export und Sicherung funktionieren wie bisher, Projekte und Einstellungen bleiben unverändert.

## 1.32 · 2026-11-20 · Aufräumen, Teil 2: Ruhe im Leerlauf
- Besser: Die App ist im Leerlauf deutlich ruhiger. Die Oberfläche zeichnet nicht mehr ununterbrochen 60-mal pro Sekunde, sondern nur noch, wenn wirklich etwas passiert (Wiedergabe, Aufnahme, Mixer offen oder eine Berührung). Alle wiederkehrenden Kleinaufgaben (Anzeige-Abgleich, Autosave-Wächter, Startseite, Player, Selbstcheck …) laufen über einen gemeinsamen Takt und schlafen im Hintergrund. Das spart Akku und hält das Gerät kühler.
- Besser: Die Optionsmenü-Abschnitte werden von einem gemeinsamen Beobachter bestückt statt von elf einzelnen – weniger Arbeit beim Öffnen und im Betrieb.
- Besser: Der Cover-Effekt (Leuchten/Ring) lief nach dem Stoppen der Musik weiter im Hintergrund; jetzt klingt er aus und hält an.
- Hinweis: Sichtbar ändert sich nichts außer einem etwas sparsameren Verhalten. Die Anzeige der Wiedergabezeit im Transport wird im Leerlauf in einem 0,5-Sekunden-Raster nachgeführt; beim Abspielen bleibt alles flüssig wie bisher. Projekte, Einstellungen und Autosave bleiben unverändert.

## 1.31 · 2026-11-20 · Aufräumen, Teil 1: gemeinsame Bausteine
- Besser: Aufgeräumt unter der Haube – Hilfsfunktionen, das Speichern der Einstellungen und alle Datenbank-Zugriffe (Projekte, Autosave, SoundFonts, Player, Startseite) laufen jetzt über je einen gemeinsamen Baustein statt über viele einzelne Kopien. Etwas kleiner, weniger Fehlerquellen, leichter zu erweitern.
- Besser: Ein ungenutzter Doppelgänger des Design-Auswahl-Codes ist entfernt; die Seite ist dadurch etwas kleiner.
- Hinweis: Sichtbar ändert sich nichts. Deine Projekte, Einstellungen, Autosave-Stände und SoundFonts bleiben unverändert und werden wie bisher gefunden – Namen und Aufbau der Speicher sind gleich geblieben.

## 1.30 · 2026-11-20 · Neue Startseite, niedrigere Dockbar, Klang in der Player-Dockbar
- Neu: Die Startseite passt jetzt ohne Scrollen auf den Bildschirm – sie verdichtet sich bei Bedarf selbst (Logo, Abstände, Kacheln). Cover und Equalizer sitzen weiter unten direkt über der Dockbar, der Titel steht darunter.
- Neu: Die Startseite zeigt nur die **letzten 3 Projekte**. „Alle …“ öffnet ein großes, schwebendes Fenster mit Abstand zur Startseite: alle Projekte, Suche und Sortierung. Wischen am Griff, ✕ oder Zurück schließt es.
- Neu: Die Startseite folgt dem gewählten Design (Aurora, Studio, Neon, Liquid, Klassik): Karten, Knöpfe und der große „Neues Projekt“-Knopf haben je Design Form, Farbe und Leuchten wie die untere Leiste. Hinweiskarten sind einzeilig und kompakter.
- Neu: Im Player ist die **Klang-Vorauswahl** auf eine zweite Seite der Dockbar gewandert (nach links wischen oder Punkte antippen). Nur im Player – in der DAW und auf der Startseite bleibt die Leiste wie sie ist.
- Besser: Die **Dockbar ist niedriger** (86 statt bis zu rund 120 px) und in Player, Startseite und DAW-Leiste gleich hoch. Der Titel der Startseiten-Dockbar steht unter dem Cover; die Player-Seite der DAW-Leiste zeigt „Player öffnen“, solange nichts geladen ist.
- Besser: Im Player ist der Lautstärke-Regler entfernt (die Lautstärke bleibt wie zuletzt eingestellt; am Handy regelst du sie mit den Lautstärketasten). Die Klang-Karte ist dadurch kürzer.
- Besser: Scrollbalken sind auch auf der Startseite und in der großen Projektansicht ausgeblendet.
- Hinweis: Nur `www/index.html`, `CHANGELOG.md` und `VORSCHAU.md` ändern sich – Live-Update reicht, keine neue APK nötig.

## 1.29 · 2026-11-20 · Eine Leiste für alles: Player in der DAW-Leiste, feste Player-Oberseite, ruhigere Oberfläche
- Neu: Die untere Leiste der DAW hat eine dritte Seite mit der Player-Bedienung (Zufall, Zurück, Play/Pause, Weiter, Wiederholen, Zeitleiste) – wie in der Player-Dockbar. Wischen nach links/rechts wechselt zwischen Transport, Spuren (Editor, Drums, Vocal, Mixer …) und Player. Spielt der Player, springt die Leiste von selbst zur Player-Seite; startet die DAW, zurück zum Transport.
- Neu: Die DAW-Tasten (Loop, Start, Play/Pause, Stopp, Metronom) sehen jetzt genauso aus wie die Player-Tasten – gleiche Symbole, gleiche Größen.
- Neu: Im Player ist der obere Teil mit Cover und Equalizer samt Titel fest und scrollt nicht mehr mit; er ist etwas kleiner und weiter oben. Der Rest darunter (Klang, Liste) scrollt weiter.
- Neu: Im Player gibt es oben einen Optionen-Knopf (Zahnrad). Die Optionen öffnen sich über dem Player.
- Neu: Optionen → Untere Leiste → „Tasten passend zum Leistenstil“ (standardmäßig aus): Bei Glas, Flach, Leuchtend und Dezent bekommen die Tasten in Player, Startseite und DAW-Leiste dazu passende Formen und Farben.
- Neu: Optionen → „Scrollbalken anzeigen“ (standardmäßig aus): Scrollbalken sind nun fast überall ausgeblendet; gescrollt wird wie gewohnt per Wischen oder Mausrad.
- Besser: Leuchtend-Leiste ist jetzt deckend, sodass dahinterliegende Karten nicht mehr durchscheinen. Die Mini-Leiste des Players ist ausgeblendet, solange die DAW-Leiste die Player-Seite zeigt.
- Hinweis: Die DAW-Leiste ist durch die größeren Tasten etwa 30 px höher als vorher. Nur `www/index.html`, `CHANGELOG.md` und `VORSCHAU.md` ändern sich – Live-Update reicht, keine neue APK nötig.

## 1.28 · 2026-11-19 · Android: eigener Ordner-Dialog und Zeit in der Benachrichtigung
- Neu: Android-App: Der Player hat jetzt einen eigenen Ordner-Dialog. Die Freigabe bleibt auch nach einem Neustart erhalten – beim Start sind Ordner, Liste, letzter Titel und Position von selbst wieder da, ohne dass du den Ordner erneut wählen musst. Unterordner werden mitgelesen.
- Neu: Der Verlauf „Zuletzt“ öffnet Ordner in der Android-App direkt, ohne Dialog.
- Neu: Die Musik-Benachrichtigung zeigt die laufende Zeit (vom System gezählt); in der Pause steht dort „1:23 / 3:45“. Zurück/Weiter und die Zeitleiste auf dem Sperrbildschirm gab es schon – sie funktionieren jetzt mit Titeln aus dem Ordner.
- Besser: Tags (Titel, Künstler, Album, Cover) werden bei Ordnern in der App nur aus dem Dateianfang gelesen – schnell, auch bei vielen großen Dateien. Die Länge steht, sobald ein Titel das erste Mal läuft.
- Hinweis: Das braucht **einmalig eine neue APK**: `scripts/patch-android.cjs` hat sich geändert (zusammen mit `www/index.html`, `CHANGELOG.md` und `VORSCHAU.md` hochladen). Mit der alten App läuft die neue Oberfläche ganz normal weiter und nutzt wie bisher den Datei-Dialog. Ein animierter Mini-Equalizer in der Benachrichtigung ist nicht dabei: Android kann Benachrichtigungen nicht flüssig animieren.

## 1.27 · 2026-11-19 · Startbildschirm: Dockbar für Player und DAW, Cover mit Equalizer
- Neu: Auf dem Startbildschirm erscheint unten die gleiche Dockbar wie im Player und in der DAW, sobald etwas läuft. Sie steuert genau das, was gerade spielt: beim Player Zufall, Zurück, Play/Pause, Weiter und Wiederholen – bei der DAW Loop, Anfang, Play/Pause, Stopp und Metronom. Die Zeitleiste lässt sich verschieben, ein Tipp auf den Titel öffnet den Player bzw. führt zurück ins Projekt, mit ✕ blendest du die Leiste aus.
- Neu: Das Cover des gerade laufenden Titels (aus dem Player oder dem DAW-Projekt, sonst ein passend erzeugtes) sitzt jetzt mit Effekt und Equalizer verschmolzen über der Dockbar. Die alte Hintergrund-Animation ist entfernt.
- Besser: Beim Öffnen der Startseite stoppt die DAW nicht mehr – die Musik läuft weiter und lässt sich dort steuern. Startet der Player, pausiert die DAW (und umgekehrt); die Leiste wechselt von selbst.
- Besser: Der Leistenstil aus den Optionen (Glas, Flach, Leuchtend, Dezent) gilt jetzt auch für die Dockbar der Startseite – alle drei Leisten sehen in jedem Design gleich aus.
- Besser: Der Equalizer im Player nimmt sich seine Anzeige jedes Mal beim Öffnen zurück, auch wenn die Startseite ihn zwischenzeitlich genutzt hat.
- Hinweis: Nur `www/index.html`, `CHANGELOG.md` und `VORSCHAU.md` ändern sich gegenüber 1.26 – das Live-Update reicht. Die Android-Benachrichtigung mit Zurück/Weiter und der eigene Ordner-Dialog folgen in 1.28 (neue App nötig).

## 1.26 · 2026-11-19 · Player: Dockbar, Cover mit Equalizer, letzter Stand & Ordner-Verlauf
- Neu: Der Player hat unten eine Dockbar im Stil der unteren Leiste der DAW: Zeitleiste, Zufall, Zurück, Play/Pause, Weiter und Wiederholen. Sie passt sich dem gewählten Design an (Aurora, Studio, Neon, Liquid, Klassik) und ist in Rundung und Farbe identisch mit der Leiste der DAW.
- Neu: Der Equalizer sitzt jetzt oben und verschmilzt mit dem Cover samt Effekt – die Balken wachsen hinter und unter dem Cover heraus. Klang-Auswahl und Titelliste rücken nach oben.
- Neu: Leistenstile unter Optionen → Untere Leiste: „Wie das Design“, „Glas“, „Flach“, „Leuchtend“ und „Dezent“ – wirken auf die DAW-Leiste und die Dockbar des Players.
- Neu: Der Player merkt sich den letzten Stand: Liste, zuletzt gehörter Titel (mit Tags und Cover) und Position. Nach dem Neustart ist alles sofort wieder da; ein Tipp verbindet den Ordner erneut und es geht an derselben Stelle weiter. Im Desktop-Browser merkt sich der Player den Ordner selbst und verbindet ihn ohne erneute Auswahl (der Browser fragt eventuell einmal nach der Freigabe).
- Neu: „Zuletzt“ in der Player-Liste zeigt die letzten 8 Ordner zum erneuten Öffnen.
- Besser: „Bald in der App“ bleibt nicht mehr auf alten Texten stehen. Die Datei im Repo gilt nur, wenn sie eine neuere Version nennt als die installierte App; sonst zeigt die App den beim Bauen eingebauten Text. Die Vorschau ist jetzt gegliedert in „Kommt“, „Zum Testen“ und „Idee“.
- Hinweis: Nur `www/index.html` und `CHANGELOG.md` ändern sich gegenüber 1.25 – das Live-Update reicht. Auf Android bleibt der Ordner nach dem Neustart nicht von selbst verbunden (Grenze des Browser-Dialogs); der native Ordner-Dialog folgt mit einer späteren App-Version.

## 1.25 · 2026-11-19 · Player: Klang-Voreinstellungen, Equalizer, Cover, Tags & Ordner
- Neu: Klang-Voreinstellungen im Player – Original, Mehr Bass, Techno, Klassik, Pop, Rock, Stimme, Hip-Hop, Weich und „Eigen“ mit fünf Reglern (Tiefbass, Bass, Mitten, Höhen, Brillanz). Ein Schutz-Limiter verhindert Übersteuern.
- Neu: Animierter Equalizer im Player. Jede Voreinstellung hat ihre eigene Darstellung (dicke Bass-Balken, LED-Segmente für Techno, weiche Wellen für Klassik, Punkte für Pop, Zacken für Rock, gespiegelt für Stimme, Blöcke für Hip-Hop, Aura für Weich) samt Kurve des Klangreglers. Farben, Rundung und Leuchten folgen dem gewählten Design; ein- und ausblendbar (im Player und unter Optionen → Player & Hintergrund).
- Neu: Cover im Player mit demselben Rahmen und denselben Musik-Effekten wie in der DAW. Das Bild kommt aus der Datei; fehlt es, entsteht ein passendes Cover aus Titel und Künstler.
- Neu: Tags aus den Audiodateien (Titel, Künstler, Album, Genre, Jahr, Titelnummer, Cover) – MP3, M4A, FLAC, OGG/Opus und WAV. Anzeige in Liste, Titelkarte, Mini-Leiste, Sperrbildschirm-Steuerung des Systems und Benachrichtigung.
- Neu: Button „Ordner“ im Player. Dateien werden direkt vom Gerät abgespielt, ohne sie erst in die App zu laden (Desktop-Browser: echter Ordner-Dialog mit Unterordnern; Android: Dateiauswahl, ein eigener Ordner-Dialog folgt mit dem nächsten App-Update).
- Besser: Die Mini-Leiste zeigt beim Abspielen einen kleinen Equalizer und den Künstler.
- Hinweis: Nur `www/index.html` und `CHANGELOG.md` ändern sich gegenüber 1.24 – das Live-Update reicht. Tasten Zurück/Weiter, Zeitanzeige und Mini-Equalizer in der Benachrichtigung selbst folgen in 1.26 (neue App nötig).

## 1.24 · 2026-11-19 · Cover-Effekte, Leiste im Design-Stil & Fensterbreiten
- Neu: Fünf weitere Rand-Effekte fürs Cover: Flackerlinien (Linien blitzen im Takt), Lauflinien (Striche laufen um das Bild), Blur-Rand (weicher Lichtsaum, der mit dem Bass atmet), Lichtkranz (wandernde Lichtflecke) und Aura (weiche Schichten, die nach außen schwingen). Insgesamt 14 Effekte zur Auswahl.
- Neu: Regler für Größe des Effekts, Helligkeit und Transparenz (Optionen → Design & Aussehen → Cover & Tags), mit Live-Vorschau und „Zurücksetzen“.
- Neu: „Neues Projekt“ zeigt Cover & Tags jetzt direkt unter dem Projektnamen, aufgeklappt – Bild wählen oder aus Titel und Künstler erstellen gleich beim Anlegen.
- Besser: Die untere Leiste (Transport · Spuren · Editor · Drums · Vocal · Mixer) passt sich dem gewählten Design an: Rand, Rundung, Glühen, Glas bzw. Metall-Look und Akzentfarbe von Aurora, Studio, Neon, Liquid und Klassik.
- Besser: Die Großfenster Vocal und Mixer füllen jetzt die ganze Breite (vorher blieb rechts eine Lücke); Spuren, Editor und Drums wurden mitgeprüft.
- Hinweis: Nur `www/index.html` und `CHANGELOG.md` ändern sich gegenüber 1.23 – das Live-Update reicht.

## 1.23 · 2026-11-19 · Transport in der unteren Leiste
- Neu: Am Handy liegen Play, Stopp, Loop und Klick jetzt in der unteren Leiste. Mit einem Wisch nach links (oder dem kleinen Pfeil) kommst du zu Spuren · Editor · Drums · Vocal · Mixer, mit einem Wisch zurück wieder zum Transport. Läuft die Musik, leuchtet der Pfeil auf der Bereichs-Seite.
- Besser: Oben fällt die Transport-Zeile weg – Zeitanzeige, Werkzeugleiste und alle Spuren rutschen nach oben, und das Cover bekommt mehr Platz (größere Stufen für klein / mittel / groß).
- Neu: In den Optionen (Design & Aussehen → Untere Leiste) lässt sich das abschalten; dann bleibt der Transport oben wie bisher. In Querformat und auf größeren Bildschirmen ändert sich nichts.
- Besser: Das Cover-Layout rechnete bei manchen Anordnungen im Leerlauf ständig neu (unnötige Last) – behoben.
- Hinweis: Nur `www/index.html` und `CHANGELOG.md` ändern sich gegenüber 1.22 – das Live-Update reicht.

## 1.22 · 2026-11-19 · Cover: Platz, Randeffekte & Design
- Besser: Das Cover sitzt jetzt passend in Hoch- und Querformat (oben rechts, ohne Knöpfe oder Texte zu überdecken). Die Größe passt sich dem Gerät an und lässt sich in den Optionen auf klein / mittel / groß stellen.
- Neu: Neun Randeffekte zur Auswahl (Optionen → Design & Aussehen → Cover & Tags): Pegel-Ring, Punkte, Welle, Puls, Lauflicht, Rahmen, Leuchten, Ring + Leuchten und Aus – mit Live-Vorschau und Stärke (sanft / normal / kräftig). Das Bild bleibt immer frei.
- Neu: Das Cover-Symbol folgt dem gewählten Design: Rahmen, Rundung, Leuchten und Effektfarben passen zu Aurora, Studio, Neon, Liquid und Klassik sowie zur Akzentfarbe; auch erzeugte Cover und der Platzhalter nutzen die Designfarben.
- Hinweis: Nur `www/index.html` und `CHANGELOG.md` ändern sich gegenüber 1.21 – das Live-Update reicht.

## 1.21 · 2026-11-19 · Cover & Tags
- Neu: Cover und Tags pro Projekt. Beim Anlegen (und später in den Projekt-Einstellungen) wählst du ein eigenes Bild oder lässt ein Cover aus Projektname und Künstler/Produzent erstellen – vier Stile, „Neu mischen“ für neue Varianten. Dazu Künstler/Produzent, Genre (mit Vorschlägen), Jahr, Album, Komponist, Copyright und Kommentar.
- Neu: Das Cover steht oben rechts im Kopfbereich der DAW (Antippen = bearbeiten), in der Projektliste und in der Android-Benachrichtigung. Rund um das Bild laufen Balken im Takt der Musik oder es leuchtet mit dem Bass – das Bild selbst bleibt frei. In den Optionen (Design & Aussehen → Cover & Tags) wählbar: Ring, Leuchten, beides, aus, Cover ausblenden.
- Neu: Beim Export werden Tags und Cover eingebettet – WAV (16/24 Bit) und Opus/OGG mit Titel, Künstler, Album, Genre, Jahr, Komponist, Copyright, Kommentar, BPM, Tonart und Bild; Stems-ZIP mit getaggten Dateien plus cover.jpg; MIDI mit Titel, Künstler und Copyright. Der Dateiname wird „Künstler - Projektname“. Abschaltbar im Export-Fenster; ohne Cover/Tags exportiert die App wie bisher.
- Hinweis (damals): MP3 war noch nicht enthalten. Manche Abspielprogramme zeigen Tags/Cover in WAV-Dateien nicht an, bei Opus/OGG meist schon.
- Hinweis: Nur `www/index.html` und `CHANGELOG.md` ändern sich gegenüber 1.20 – das Live-Update reicht.

## 1.20 · 2026-11-19 · Start-Intro
- Neu: Beim Öffnen der App läuft jetzt dein Intro-Video (10 Sekunden, mit Ton). „Überspringen“ oder die Zurück-Taste beendet es sofort, der Lautsprecher-Knopf schaltet den Ton um. Es läuft einmal pro App-Start, nicht bei jedem Zurückkehren in die App.
- Neu: Optionen → Design & Aussehen → „Start-Intro“: beim Start abspielen ein/aus, mit oder ohne Ton und „Intro jetzt ansehen“ – das Video lässt sich also auch bei ausgeschaltetem Start jederzeit anschauen.
- Hinweis: Das Video liegt als eigene Datei in `www/assets/` (intro.mp4 und intro-poster.jpg). Weil sich damit Dateien außerhalb der index.html ändern, braucht dieses Update eine neue APK. Startet der Ton nicht automatisch (Android-Sperre), läuft das Intro stumm und der Lautsprecher-Knopf schaltet ihn zu.

## 1.19 · 2026-11-19 · Player & Musik im Hintergrund
- Neu: Die Musik läuft jetzt auch im Hintergrund und bei gesperrtem Bildschirm weiter – für den neuen Player und für die DAW-Wiedergabe. In der Benachrichtigungsleiste und auf dem Sperrbildschirm erscheint ein Player mit Titel, Cover im Farbton deines Designs und Tasten (Zurück, Play/Pause, Weiter bzw. Stopp). Das gibt es nur in der Android-App; es braucht einmalig eine neue APK.
- Neu: Einfacher Player für reine Audiodateien – WAV, MP3, M4A, OGG, FLAC. Auch ganze ZIP-Dateien (z. B. der Suno-Download) lassen sich öffnen; die Titel darin erscheinen sortiert in der Liste und werden erst beim Abspielen entpackt. Mit Zufall, Wiederholen (aus/alle/ein Titel), Lautstärke und kleiner Leiste, wenn du den Player schließt. Erreichbar über ☰ → Player, die Startseite und die Optionen.
- Neu: Optionen → Klang → „Player & Hintergrund“: Hintergrund-Wiedergabe und Benachrichtigungs-Player lassen sich abschalten.
- Besser: Der Taktgeber der DAW läuft in einem eigenen Arbeitsthread, damit Drums und MIDI auch bei gesperrtem Bildschirm nicht ins Stocken geraten.
- Hinweis: Player und DAW spielen nie gleichzeitig – startest du das eine, hält das andere an. Die Titelliste des Players bleibt nur bis zum Schließen der App erhalten. Hält Android die App trotzdem nach längerer Zeit an, hilft in den Android-Einstellungen für die App „Akku → Nicht einschränken“.
- Hinweis: Ändert die Datei scripts/patch-android.cjs – deshalb ist diesmal eine neue APK nötig (Live-Update allein reicht nicht). Beim ersten Start fragt Android auf neueren Versionen nach der Erlaubnis für Benachrichtigungen.

## 1.18 · 2026-11-19 · Übersichtliche Optionen
- Neu: Die Optionen sind jetzt in sechs Kategorien geordnet – Design & Aussehen, Effekte & Anzeige, Klang, KI & Assistent, Leistung & Speicher, Updates & Datensicherung, Hilfe & Feedback. Beim Öffnen siehst du die Übersicht mit Kurzinfo; ein Tipp öffnet die Einstellungen der Kategorie.
- Neu: Suchfeld in den Optionen – findet Einstellungen nach Stichwort („Farbe“, „Update“, „Speicher“ …).
- Besser: Die Zurück-Leiste „‹ Optionen“ bleibt beim Scrollen oben stehen; Zurück-Taste und Esc führen erst zur Übersicht, dann schließen sie die Optionen. Nach einem Design-Wechsel bleibst du auf der Seite „Design“.
- Hinweis: Alle bisherigen Einstellungen sind unverändert vorhanden – sie liegen nur an einer geordneten Stelle. Das Update kommt über das Live-Update (nur index.html geändert).

## 1.17 · 2026-11-19 · Aufgeräumte Großansicht, Feedback & Vorschau
- Neu: Klavier/Piano Roll, Drum-Sequencer, Mixer und MIDI-Werkzeuge öffnen jetzt in einem eigenen Großansicht-Fenster, wenn du sie brauchst – das Hauptfenster bleibt übersichtlich (Spuren, Transport und Navigation bleiben immer erreichbar). Schließen mit ✕, Zurück-Taste oder Esc; ein zweiter Tipp auf den Knopf schließt ebenfalls.
- Neu: Der MIDI-Editor ist in fünf Werkzeug-Gruppen aufgeteilt (Raster, Tonart, Generator, Audio→MIDI, Klang) – es ist immer nur die Gruppe sichtbar, die du gerade brauchst. Die Auswahl wird gemerkt.
- Neu: Feedback-Funktion für Tester (Menü, Startseite und Optionen): Fehler, Ideen, Anmerkungen, Lob oder Fragen schreiben, Bereich wird automatisch erkannt. Optional werden Geräte-/Versionsangaben und das technische Fehlerprotokoll (keine Audiodaten, keine Projektinhalte) angehängt. Du siehst vorher genau, was mitgeht, und schickst es per E-Mail, Teilen, Datei oder Kopieren selbst ab – es wird nichts automatisch gesendet.
- Neu: Update-Vorschau („Bald neu“) auf der Startseite und in „Was ist neu“: ein kurzer Ausblick auf das nächste Release. Der Text wird beim Start live aus der Datei VORSCHAU.md im Repo nachgeladen (ohne neue App-Version) und lässt sich wegklicken.
- Besser: Optionen → Darstellung der Fenster: „Großansicht“ ist neu der Standard; die bisherigen Modi „Fenster“ (Ziehharmonika) und „Tabs“ bleiben wählbar. Wer bewusst Tabs gewählt hatte, behält sie.
- Besser: Der Hintergrunddienst für Live-Updates startet jetzt in der Android-App (vorher meldete die App „Der Hintergrunddienst konnte nicht starten“). Seine Dateien kommen nun wie die Seite aus der App selbst.
- Hinweis: Dieser Fix ändert die Android-Hülle – deshalb einmal die neue APK installieren. Danach können Oberflächen-Änderungen über das Live-Update kommen.
- Hinweis: Das Feedback läuft ohne Server: „Per E-Mail“ öffnet die Mail-App mit fertigem Text (Betreff „Feedback Sunshine@R DAW Studio“); Teilen, Datei und Kopieren liefern denselben Inhalt.

## 1.16 · 2026-11-19 · Speicher-Sparer, schlankere App
- Neu: Speicher-Sparer (Optionen → Speicher-Sparer, standardmäßig aus): Spuren, die gerade nicht zu hören sind (stumm oder durch Solo ausgeblendet), werden aus dem Arbeitsspeicher entladen – bei einer 4½-Minuten-Stereo-Spur sind das rund 95 MB. Wellenform, Länge und Name bleiben sichtbar; beim Einschalten, Abspielen oder Exportieren lädt die App die Spur automatisch wieder, bit-genau. Einzelne Spuren lassen sich auch von Hand entladen und laden.
- Besser: Das Design (Tailwind) wird nicht mehr beim Start im Handy berechnet, sondern liegt fertig in der App. Das spart ca. 400 KB Programmcode, Rechenzeit beim Start und bei jeder Änderung der Oberfläche. Aussehen unverändert (in 135 Ansichten Punkt für Punkt gegen die alte Version geprüft).
- Besser: Logo und App-Icon sind deutlich kleiner (Logo 2,5 MB → ca. 0,2 MB) – die App wird schneller geladen und das Paket schlanker.
- Hinweis: Wer gleichzeitig viele Spuren hört, braucht diese Spuren auch gleichzeitig im Speicher. Der Sparer entlastet vor allem beim Arrangieren und beim Abhören einzelner Stems.
- Hinweis: Diese Version ändert Dateien der App (Logo, Design). Das Update läuft deshalb über eine neue APK, nicht über das Live-Update.

## 1.15 · 2026-11-19 · Kompaktere Projekte & sparsameres Speichern
- Neu: Importierte Stems (WAV, MP3, …) werden im Projekt als Original-Datei gespeichert statt als entpackte Rohdaten. Projekte, Autosave und Sicherungen werden dadurch kleiner (16-Bit-WAV etwa die Hälfte, MP3 rund ein Zehntel).
- Besser: Beim Speichern werden die Audiodaten nicht mehr zusätzlich kopiert – das senkt die Speicherspitze, die bei vielen Spuren zum Absturz führen konnte.
- Hinweis: Aufnahmen, erzeugte oder bearbeitete Spuren und 32-Bit-Float-Dateien bleiben wie bisher als Rohdaten. Ältere Projekte bleiben lesbar und werden erst dann kompakt, wenn die Stems neu importiert werden.
- Hinweis: Beim Öffnen werden die Original-Dateien neu dekodiert – bei vielen Spuren dauert das einige Sekunden.

## 1.14 · 2026-11-19 · Updates, Sicherung & Stabilität
- Neu: „Was ist neu“ – dieses Änderungsprotokoll steckt jetzt in der App (Optionen → Updates) und erscheint nach einem Update einmal auf der Startseite.
- Neu: Beim Update-Hinweis steht jetzt, was die neue Version bringt (aus dem GitHub-Release-Text).
- Neu: Wöchentliche Sicherung – automatisch in „Dokumente/SunshineDAW/Sicherung“ (die letzten 4 bleiben), bei großen Datenmengen als Erinnerung zum Speichern.
- Neu: Live-Update der Oberfläche – kleine Änderungen kommen ohne neue APK, mit automatischem Rückfall auf die eingebaute Version, falls etwas nicht startet.
- Neu: Optionen → Stabilität & Leistung: Speicher-Anzeige mit Warnung, Fehlerprotokoll zum Kopieren, Sparmodus für schwächere Handys, Anzeige-Test.
- Der Name der App ist jetzt überall „Sunshine@R DAW Studio“.

## 1.13 · Updates & Datensicherung
- Neu: Feste App-Signatur und hochzählende Versionsnummer – neue APKs lassen sich über die installierte App einspielen, Projekte bleiben erhalten.
- Neu: „Nach Updates suchen“ in den Optionen (GitHub-Releases) mit Hinweis auf der Startseite.
- Neu: „Alles sichern“ und „Wiederherstellen“ – alle Projekte, Autosave und Einstellungen als eine ZIP-Datei.
- Neu: Gerätespeicher dauerhaft schützen.

## 1.12 · Anzeige & Effekte
- Effekte sind standardmäßig aus und wirken nur noch auf große Flächen und Ränder (kein Vollbild-Overlay mehr).
- Layout-Wächter gegen seitliche Ränder, Kamera-Abstand optional, „Anzeige prüfen“ in den Optionen.

## 1.11 · Anleitung
- Neu: Interaktiver Rundgang und Handbuch in der App (Optionen oder Startseite → Hilfe).

## 1.10 · Android-Feinschliff
- Zurück-Taste schließt Fenster und führt zur Startseite, Vollbild und Querformat randlos.
- Icons je Design vereinheitlicht, Transportleiste und Werkzeugleiste ans Design angepasst.

## 1.9 · Kreativ-Werkzeuge
- Beat-Slicer, Tonart-Erkennung mit Transponieren, Stem-Import-Assistent, Strukturmarker.

## 1.8 · Mix & Export
- Automation, LUFS-Messung mit Limiter, Spektrum.
- Export als Stems-ZIP, Loop-Bereich, komprimiert oder MIDI.

## 1.7 · Clip-Bearbeitung
- Teilen, zuschneiden, kopieren, einfügen, verschieben; Fades und Überblendungen; Mehrfachauswahl; Lücke schließen.
- Großansicht je Spur, Autosave mit Wiederherstellung.

## 1.6 · Fenster-Modus
- Editor, Drums, Vocal, Mixer und Spuren als einzeln ein- und ausklappbare Fenster.
- Einheitliche Transport-Buttons, klarere Zurück/Vor-Symbole.

## 1.5 · KI & Sprache
- KI-Assistent mit Sprachsteuerung.
- Audio-zu-MIDI per Basic-Pitch-KI.

## 1.4 · Design-Optionen
- Farbe, Transparenz, Unschärfe und Rundung einstellbar; „Vor“-Button (Redo).

## 1.3 · Neues Design
- Theme „Liquid Matt“, schwebende Navigation unten, kompaktere Spurkarten, aufgeräumtes Datei-Menü.

## 1.2 · SoundFonts
- SpessaSynth-Integration: SoundFonts laden und als Instrument nutzen.

## 1.1 · Mixer & Editor
- Mixer, Piano-Roll, Drum-Pattern und Vocal-Ansicht für Suno-Stems.

## 1.0 · Erste Fassung
- Suno-Stems laden, abspielen, mischen und exportieren.
