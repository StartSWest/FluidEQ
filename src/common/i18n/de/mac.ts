/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import type en from '../en/mac';

const mac: Record<keyof typeof en, string> = {
  'app.processes.cpuHelp.mac':
    'Anteil an allen Prozessoren des Mac in den letzten zwei Sekunden.',
  'app.processes.gpuHelp.mac':
    'Anteil an der Grafik des Mac in den letzten zwei Sekunden, wie die Spalte „% GPU“ in der Aktivitätsanzeige.',
  'app.processes.hint.mac':
    'macOS benennt jeden davon nach der App, weil es dasselbe Programm ist. Hier steht, was jeder davon tatsächlich für FluidEQ tut.',
  'app.processes.ioHelp.mac':
    'Was jeder Prozess pro Sekunde vom Datenträger liest und darauf schreibt, über die letzten zwei Sekunden.',
  'app.processes.ioNote.mac':
    'E/A zählt, was jeder Prozess vom Datenträger liest und darauf schreibt, wie der Tab „Festplatte“ in der Aktivitätsanzeige.',
  'app.processes.memoryHelp.mac':
    'Was jeder Prozess allein im RAM belegt, Geteiltes nur einmal gezählt: die Spalte „Speicher“ in der Aktivitätsanzeige.',
  'app.processes.name.systemEngine.mac': 'FluidEQ-Engine (der Ton des Mac)',
  'app.processes.totalWhat.mac':
    'Alle Zeilen oben. Ein Programm, das FluidEQ nur für Sie öffnet, etwa Ihr Browser, gehört nicht zu FluidEQ und wird nicht aufgeführt.',
  'app.processes.what.devices.mac':
    'Wird von Chromium gestartet, wenn die App macOS fragt, welche Audiogeräte es gibt; dieselbe Abfrage listet auch Videogeräte auf. Es öffnet keine Kamera und nimmt nichts auf.',
  'app.processes.what.engine.mac':
    'Die eigene Engine von FluidEQ. Dekodiert, was Sie abspielen, und wendet dabei den Equalizer an. Ein eigenständiges Programm, weshalb macOS es getrennt von den übrigen einsortiert.',
  'app.processes.what.meter.mac':
    'Misst die Werte in dieser Liste so wie die Aktivitätsanzeige, damit sie sich addieren lassen. Läuft nur, solange diese Liste geöffnet ist.',
  'app.processes.what.sharePlayback.mac':
    'Spielt den Klang ab, den ein anderes FluidEQ mit diesem Mac teilt, und startet die Audioaufnahmen, damit das, was dieser Mac sendet, diesen Klang nie zurückträgt. Läuft nur, solange eines davon genutzt wird.',
  'app.processes.what.systemEngine.mac':
    'Der Equalizer, angewendet auf alles, was Ihr Mac abspielt. Er ist ein eigenes Programm von FluidEQ, daher zählen sein Speicher und seine CPU zur Summe.',
  'app.processes.what.volume.mac':
    'Folgt der Lautstärke und Stummschaltung von macOS für die Lautstärkeregler von FluidEQ und stellt sie ein, wenn Sie einen bewegen. Läuft nur, solange ein Regler zu sehen ist.',
  'convolution.notice.fluid.mac':
    'Den herunterladbaren Katalog stellt AutoEq bereit. Jeder Download passt zur Abtastrate, mit der macOS Ihren Ausgang betreibt, und die FluidEQ-Engine rechnet jede andere Rate selbst um.',
  'dsp.latency.hint.mac':
    'Von der Engine hinzugefügte Verarbeitungsverzögerung. macOS, Gerät und Netzwerk sind nicht enthalten.',
  'dsp.latency.note.mac':
    'Von der Engine gemeldete Puffer bei der aktuellen Abtastrate. macOS, Gerät und Netzwerk sind nicht enthalten.',
  'dsp.normalizer.liveGuidance.mac':
    'Der Live-Pegelausgleich folgt dem Titel, den macOS meldet. Eine laute Passage senkt die Verstärkung für den Rest des Titels; der nächste Titel behält diesen Pegel, außer er ist deutlich leiser. Bereits gehörte Titel werden ab der ersten Sekunde ausgeglichen. Anhebung höchstens 6 dB innerhalb des Spitzenpegelspielraums; der Zielwert ist nicht garantiert. Zum Neueinmessen aus- und einschalten. Vorhandene Verzerrung wird nicht behoben.',
  'dsp.surround.onHint.mac':
    'Lässt das Rack auf jedem Kanal eines 5.1- oder 7.1-Ausgangs laufen, so wie macOS eingestellt ist, mit einer Pegelentscheidung für alle.',
  'eq.smart.error.noAudioTrack.mac':
    'macOS hat keinen System-Audiostream geliefert.',
  'extraOutput.ambiguous.mac':
    'Zwei Ausgänge tragen denselben Namen, deshalb kann FluidEQ sie nicht unterscheiden. Benennen Sie einen im Audio-MIDI-Setup um.',
  'extraOutput.unmatched.mac':
    'macOS führt diesen Ausgang auf, FluidEQ erreicht ihn aber nicht, deshalb ist Spiegeln darauf nicht möglich.',
  'features.presetFor.audio.mac':
    'Für den Klang jedes Programms: EQ, DSP und Gaming-Labor',
  'gaming.addDialog.installed.mac': 'Auf diesem Mac gefunden',
  'graph.sceneTint.appIconHint.mac':
    'Das Symbol im Dock in den Farben des Fensters. Aus behält das FluidEQ-Symbol.',
  'help.denoise.intro.mac':
    'Rauschentfernung verringert Rauschen, Netzbrummen und Knackser. Unter der FluidEQ-Engine arbeitet sie live an allem, was der Mac abspielt; der neuronale Stimmreiniger und der gemessene Rauschteppich sind für Titel der Bibliothek. Stärkere Reduktion ist nicht automatisch besser.',
  'help.dsp.intro.mac':
    'Das DSP-Rack ist eine Kette aus Studiostufen. Unter der FluidEQ-Engine verarbeitet es alles, was der Mac abspielt; unter Equalizer APO die Audiotitel der Bibliothek. Solange FluidEQ ausgeschaltet ist, ist es aus.',
  'help.games.add.mac':
    'Fügt ein Spiel aus Steam, Epic oder Ihrem Programme-Ordner hinzu oder ein beliebiges Programm, das gerade offen ist. FluidEQ, der Finder, die Apps des Systems und die Launcher selbst werden ausgeschlossen.',
  'help.library.tip.mac':
    'Ziehen Sie Musik auf die Bibliothek, um sie abzuspielen. Die Bibliothek braucht die Dateien dort, wo sie sie gefunden hat: Schließen Sie ein Laufwerk wieder an oder fügen Sie einen verschobenen Ordner neu hinzu. Ein Titel, dessen Datei sich nicht öffnen lässt, wird übersprungen, und die Leiste sagt, welcher.',
  'help.player.output.mac':
    'Wohin der Klang geht: die Ausgabe, über die macOS abspielt.',
  'help.player.source.mac':
    'Woher der Song kommt: Bibliothek, Online-Medien, Karaoke, ein anderer Computer oder ein anderes Programm auf diesem Mac. Ein Klick darauf öffnet diese Seite in der vollständigen App.',
  'help.player.theme.mac':
    'Die eigene Helligkeit des Players, unabhängig von der vollständigen App; Transparenz über einer Szene oder der Farbton des Fensters über einem Standardstil; Unschärfe und Tageslicht einer Szene; und App-Symbol einfärben, anfangs aus, für das Symbol im Dock in den Farben des Fensters.',
  'help.player.tip.mac':
    'Die Lautstärke des Players ist die Ihres Computers, dieselbe wie in der Menüleiste, und regelt daher den Pegel von allem, was der Computer abspielt. Landet der Player außerhalb des Bildschirms, klicken Sie in der Menüleiste mit der rechten Maustaste auf FluidEQ und wählen Sie Fenster wiederherstellen. Während der Spielklang aktiv ist, zeigt die Spieltaste nur den Spielnamen, damit sie in den Kompaktspieler passt.',
  'help.player.volume.mac':
    'Die Lautstärke Ihres Computers, dieselbe wie in macOS; sie regelt den Pegel von allem, was der Computer abspielt.',
  'help.profiles.onePlayer.mac':
    'Starten Sie etwas in FluidEQ, hält das an, was anderswo auf dem Mac läuft – und umgekehrt.',
  'help.profiles.output.mac':
    'Der Ausgang, über den Sie hören, mit dem Profil, das er spielt, und bei Bluetooth-Kopfhörern mit ihrem Akku. AUS bedeutet, dass Ihr EQ ihn nicht erreicht; AKTIV, dass macOS über ihn abspielt.',
  'help.profiles.steps.mac':
    'Prüfen Sie vor dem Bearbeiten den Ausgang oben auf der Karte Ausgabe; bei Bluetooth-Kopfhörern steht daneben ihr Akku. Nutzen Sie Neues Profil für einen Klang, den Sie behalten wollen; Aktualisieren speichert Änderungen in diesem Profil, und Zurücksetzen holt seine gespeicherten Einstellungen zurück.\nDer eigene Klang jedes Songs liegt jetzt in Auto-EQ auf der EQ-Seite: Ein Song behält Preset, Klang-Regler und EQ auf jedem Ausgang, und die Bibliothek legt einen Klang für ein Album fest.\nÖffnen Sie Zweite Ausgabe, aktivieren Sie ein Gerät und stellen Sie seinen Pegel ein. Wählen Sie darunter sein Profil oder drücken Sie Klang bearbeiten, um seinen Klang auf der EQ-Seite zu ändern, ohne die Hauptausgabe zu wechseln; Fertig oder Hauptausgabe bearbeiten bringt Sie zurück.\nJede zweite Ausgabe hält selbst Schritt und zeigt ihre Verzögerung in Millisekunden; mit Audio teilen zeigt der Ton eines anderen Computers seine eigene Verzögerung, das Netzwerk eingerechnet.\nDas Profil einer zweiten Ausgabe benennen Sie mit dem Stift daneben um, dort, wo es gewählt wird.',
  'help.queue.actions.mac':
    'Wiedergeben, Zufallswiedergabe, Zur Warteschlange, Im Finder zeigen und das Menü des Albums: Favoriten, Playlists, Tags bearbeiten und mehr.',
  'help.room.tip.mac':
    'Auf einem Mac schicken Filme und Spiele ihre Surround-Kanäle nur an einen Ausgang, der mit so vielen Lautsprechern eingerichtet ist: Öffnen Sie Audio-MIDI-Setup, wählen Sie den Ausgang und drücken Sie Lautsprecher konfigurieren. Kopfhörer, AirPods und die Lautsprecher des Mac sind Stereo; das spielt der Raum vor Ihnen oder verteilt es um Sie herum.',
  'help.share.mix.mac':
    'Die Lautstärke dieses Macs und ein Pegel für jeden Computer, den Sie hören.',
  'help.share.steps.mac':
    'Öffnen Sie auf einem Computer Audio teilen, drücken Sie Computer hinzufügen und dann Code kopieren. Beginnen Sie leise.\nDrücken Sie auf dem anderen Computer Computer hinzufügen, fügen Sie den Code unter Code des anderen Computers ein und drücken Sie Verbinden. Beide Computer spielen sich sofort gegenseitig. Verbinden Sie weitere Computer genauso: Jeder kommt in die ganze Gruppe, und Computer, die über einen anderen dazukommen, erscheinen mit ausgeschaltetem Empfangen, bis Sie es einschalten.\nIn Die ganze Gruppe hat jeder Computer zwei Schalter, Empfangen und Senden; Teilen schaltet den Ton dieses Computers für alle ab. Ihr Mix regelt die Lautstärke von Dieser Mac und eine pro Computer.\nPausieren, Fortsetzen und Trennen stehen im Menü jedes Computers. Ein abwesender Computer bleibt als Offline aufgelistet, und die Gruppe findet sich nach einem Neustart, dem Ruhezustand, einem Netzwerkausfall oder einem Engine-Wechsel von selbst wieder.\nAktivieren Sie Fluid neben Teilen für Musik über eine stockende Verbindung. Es fügt einen kleinen Puffer hinzu; schalten Sie es für geringere Verzögerung aus.\nBleibt ein gespeicherter Computer offline, wählen Sie in seinem •••-Menü Neu verbinden. Der gespeicherte Code wird ohne Vergessen der Verbindung erneut versucht; bei geänderter Adresse fügen Sie den aktuellen Code ein.\nEin über „Audio teilen“ gespielter Song bringt den Klang mit, den sein Auto-EQ für ihn spielt, den des Songs oder den seines Albums. Hier spielt er nur, wo Sie keinen eigenen Klang für den Song oder sein Album haben; sonst spielt Ihrer, und Auto-EQ sagt es. Die Zeile jedes Computers sagt, welcher Klang hinausging oder ankam.',
  'help.share.tip.mac':
    'Halten Sie den Verbindungscode privat: Er erlaubt das Verbinden. Unter der FluidEQ-Engine bleibt das DSP dieses Computers beim Teilen an, und der Computer, der seinen Ton abspielt, wendet sein eigenes an. Gleichzeitig abspielen und senden erfordert Windows oder macOS auf diesem Computer; anderswo läuft eine Verbindung in eine Richtung.',
  'help.start.steps.mac':
    'Installieren Sie FluidEQ und öffnen Sie es. Wenn es Ihren Ton zum ersten Mal erreicht, fragt macOS, ob FluidEQ aufnehmen darf, was Ihr Mac abspielt: Erlauben Sie es.\nWählen Sie Ihr Wiedergabegerät in der Karte Ausgabe im Klangfenster. Drücken Sie die Ein/Aus-Taste oben in der linken Leiste und lassen Sie Automatisch normalisieren eingeschaltet.\nSpielen Sie ein Lied, öffnen Sie EQ → Bänder, ziehen Sie den Regler eines Bands ein wenig und vergleichen Sie mit der Ein/Aus-Taste aus und an.',
  'help.start.tip.mac':
    'Auf einem Mac gehört die FluidEQ-Engine zur App und arbeitet, solange FluidEQ geöffnet ist: Beenden Sie es, geht Ihr Ton direkt an die Lautsprecher. Sie braucht macOS 14.4 oder neuer und FluidEQ erlaubt unter Datenschutz & Sicherheit › Bildschirm- & Systemaudioaufnahme.',
  'help.trouble.steps.mac':
    'Kein Ton: Prüfen Sie, ob die Wiedergabe läuft, der erwartete Ausgang gewählt ist, die Lautstärke aufgedreht und das Gerät verbunden ist. Prüfen Sie, ob Nur ein Player eine andere Quelle pausiert hat.\nKeine EQ-Wirkung: Prüfen Sie, ob die Ein/Aus-Taste oben in der linken Leiste an ist. Meldet ein Hinweis, dass FluidEQ den Ton Ihres Mac nicht hören kann, drücken Sie Systemeinstellungen öffnen und erlauben Sie FluidEQ unter Bildschirm- & Systemaudioaufnahme.\nImmer noch keine Wirkung: Beenden Sie FluidEQ und öffnen Sie es erneut. Solange es geschlossen ist, geht Ihr Ton direkt an die Lautsprecher, und die Engine startet mit ihm neu.\nVerzerrung oder zu viel Bass: Lassen Sie Automatisch normalisieren eingeschaltet, reduzieren Sie Anhebungen und umgehen Sie Ebenen einzeln. Falls es bleibt, nutzen Sie Problem melden und prüfen Sie den Bericht vor dem Senden.',
  'help.tune.steps.mac':
    'Öffnen Sie DSP und drücken Sie oben Mit KI abstimmen, oder klicken Sie in der Bibliothek mit rechts auf einen Titel, ein Album oder mehrere ausgewählte Titel, oder öffnen Sie das Menü ⋯ eines Ordners, einer Playlist oder eines Genres, und wählen Sie Mit KI abstimmen: Der Chat öffnet sich neben der Seite, in der Bibliothek rechts von Als Nächstes, und beginnt von selbst mit dieser Aufnahme. Das Klangpanel klappt ein, solange er offen ist. Ziehen Sie am Rand, um die Breite zu ändern; das × schließt ihn. In der Bibliothek öffnet ihn die Taste neben Als Nächstes wieder; sie zeigt einen drehenden Ring, solange der Chat oder Smart EQ arbeitet.\nNennen Sie eine Referenz: einen Song aus Ihrer Bibliothek, einen Künstler, ein Genre, was gerade läuft, oder einfach Worte wie „Metal, aber weniger scharf“. Tippen Sie @ in das Feld oder drücken Sie darüber Anheften, um einen Song der Bibliothek, was gerade läuft, ein Preset, ein Genre, einen Künstler oder einen selbst benannten Klang an die Nachricht zu heften. Ein angehefteter Song bleibt die Referenz, auch wenn der Player zum nächsten weitergeht, und „Die Ausgabe, wie sie jetzt klingt“ stimmt ab, was gerade läuft. Heften Sie ein Album an, misst FluidEQ alle seine Songs, bei einem längeren die ersten zwanzig, und der Assistent stimmt ein Preset für das ganze Album ab. An Ihren Worten erkennt er, ob er ein neues Preset bauen oder das laufende ändern soll. Vor der ersten Nachricht listet der Bereich jede Art von Referenz auf: Drücken Sie eine, um ihre Liste zu öffnen.\nDer Assistent misst die Songs, die er wählt, ohne sie abzuspielen, hört bei Bedarf ein paar Sekunden in das, was gerade läuft, und liest die Genrenotizen und Presets von FluidEQ. Seine Karten zeigen, was er gemessen hat, und jeder Entwurf sagt, worauf er beruht: gemessen, gehört, die Notizen von FluidEQ oder nur Wissen. Stoppt die Musik oder läuft ein anderer Song, pausiert das Zuhören, bittet Sie, sie erneut abzuspielen, und macht dann weiter.\nEin Entwurf ändert die Kurve und die Stufen des Racks, nie die Normalisierung, den Raum oder die Überblendung. Bevor er anläuft, kann er an einem Ihrer Songs geprüft werden und wird abgelehnt, wenn er über −1 dBTP ausschlagen oder die Lautheit zu stark ändern würde. Werden drei hintereinander abgelehnt, spielt der Assistent den besten, den er hat, und sagt, was daran nicht passt.\nWährend ein Entwurf läuft, vergleichen Sie mit Vorher und Entwurf auf seiner Karte. Für diesen Titel behalten oder Für dieses Album behalten macht ihn zum eigenen Klang dieser Aufnahme: Er läuft immer mit ihr, danach kehrt Ihr Klang zurück, und eine kleine Datei neben der Musik nimmt ihn auf einen anderen Computer mit. Als Preset behält ihn unter Ihren eigenen. Zurückholen spielt Ihren Klang von vor dem Chat, und jeder frühere Entwurf behält Diese abspielen. Für einen Ordner, eine Playlist, ein Genre oder mehrere Titel speichert Für diese Titel behalten den Entwurf als Ihr eigenes Preset und gibt ihn jedem davon.\nJede Aufnahme, die Sie abstimmen, hat einen eigenen Tab unter dem Kopf des Bereichs, und sie arbeiten nebeneinander; ein ruhender Tab lässt sich schließen, und sein Gespräch bleibt unter Frühere Chats. Nur eine spielt jeweils auf der Ausgabe: Eine Abstimmung, die warten muss, sagt, wer sie hat, und macht von selbst weiter, sobald sie frei ist, mit Zu dieser Abstimmung, Diesen Entwurf verwerfen und Nicht mehr warten. In der Bibliothek trägt ein Album, das gerade abgestimmt wird, ein Zeichen auf seinem Cover.\nEin Entwurf, der ein Preset ändert, läuft als dieses Preset unter dem Namen „Disco (geändert)“ und bleibt bestehen, wenn der nächste Song dasselbe Preset verlangt. Ändert er eines Ihrer eigenen, legt Aktualisieren neben Speichern den Klang in das Preset selbst; die Presets von FluidEQ werden nie geändert.\nEin Gespräch gehört zu seiner Aufnahme: Stimmen Sie denselben Titel oder dasselbe Album erneut ab, kommt es wieder. Das Menü ⋯ oben enthält die Textgröße, Ihre Claude-Konten und Eigene KI verwenden, mit dem eine KI, die Sie schon nutzen, Ihren Klang mit denselben Werkzeugen abstimmt: Das Kapitel Eigene KI verwenden erklärt es.',
  'help.window.actions.mac':
    'Drei Spalten. Befehle und Verhalten: die Engine, die Ein/Aus-Taste (ein Kürzel, das die ganze Verarbeitung von FluidEQ aus- und einschaltet, während eine andere App vorne ist; anfangs keines, und eine Karte über Ihren anderen Fenstern bestätigt jeden Wechsel), der Import von EQ-Einstellungen oder einer Impulsantwort, Prozesse, Alle Einstellungen zurücksetzen, die Animationen, Beim Anmelden öffnen und die Sprache. Aussehen: jeder Teil, den das Fenster trägt, mit seinem Bild, um in Plus einen anderen zu wählen oder ihn abzulegen; Helligkeit, Farbton und seine zweite Farbe, App-Symbol einfärben und Zoom. Funktionen: die Teile von FluidEQ, die laufen.',
  'help.window.steps.mac':
    'Öffnen Sie eine Seite über die Kopfleiste: Plus, Audio teilen, Gaming-Labor, EQ, DSP, Bibliothek, Karaoke, Online-Medien.\nDrücken Sie die Ein/Aus-Taste oben in der linken Leiste, um FluidEQ einzuschalten, und lassen Sie Automatisch normalisieren eingeschaltet, damit keine Anhebung übersteuern kann.\nDrücken Sie auf die Pegelanzeige für ihren nächsten Stil; mit ⌘ geht es einen zurück.\nSchieben Sie im Menü ≡ die Helligkeit beliebig zwischen ganz dunkel und ganz weiß, und geben Sie dem Farbton eine zweite Farbe, um Bänder, Titel und leuchtende Bedienelemente in einem Verlauf zwischen beiden zu zeichnen.\nÖffnen Sie für einen Schalter aus anderen Apps ≡ → Ein/Aus-Taste und wählen Sie eine Tastenkombination. Anfangs ist keine belegt; der Hinweis über anderen Fenstern bestätigt Ein oder Aus.\nEin Rechtsklick in ein Textfeld bietet Ausschneiden, Kopieren, Einfügen und Alles auswählen. Die Suche ignoriert Groß- und Kleinschreibung, Akzente, Leer- und Satzzeichen: kpop findet K-pop.\nDrücken Sie den Namen des Presets über dem Audiosignal, um ein anderes zu wählen; Zuletzt verwendet zeigt auch den Klang, den ein Song oder ein Album mitgebracht hat.\nZoom in der Spalte Aussehen des Menüs ≡ stellt alles auf 75 %, 100 %, 125 % oder 150 %, und Strg mit +, − oder 0 geht dieselben vier Stufen durch. Auf einem Bildschirm schmaler als 2K zeichnet FluidEQ seine Regler ohnehin kleiner, damit bei 100 % ebenso viel hineinpasst.\nIn der Spalte Funktionen des Menüs ≡ schalten Sie die Teile von FluidEQ aus, die Sie nicht nutzen: DSP, Gaming-Labor, Bibliothek, Karaoke, Online-Medien oder Audio teilen. Ausgeschaltet verlässt ein Teil die Kopfleiste und läuft nicht mehr, sofort und ohne Neustart, und seine Einstellungen warten auf Sie. Alles, Klang und Player, Nur Klangbearbeitung und Nur Kopfhörer-EQ schalten mehrere auf einmal; EQ, Audio-Engine und Plus sind immer an.',
  'help.window.systemEq.mac':
    'Die Ein/Aus-Taste von FluidEQ: schaltet die Verarbeitung für alles, was der Mac abspielt, ein oder aus. Die Zeile darunter nennt die Engine; sie wird rot, wenn die Engine den Ausgang, den Sie hören, nicht erreicht, und ein Druck fragt dann nach der Engine.',
  'help.window.tip.mac':
    'Hilfe öffnet dieses Handbuch, Neuerungen und Problem melden. Das Menü ≡ daneben hat drei Spalten. Links: die Karte der Engine, die Ein/Aus-Taste, der Import von EQ-Einstellungen oder einer Impulsantwort, Prozesse, wo Sie sehen, was jeder Teil von FluidEQ gerade nutzt, Alle Einstellungen zurücksetzen, die Animationen, Beim Anmelden öffnen (FluidEQ startet dann in der Menüleiste und formt Ihren Klang, ohne ein Fenster zu öffnen) und die Sprache. Dann Aussehen, was das Fenster trägt, jeder Teil mit seinem Bild: das Fensterthema mit Helligkeit und Farbton darunter (die zwei Farbfelder des Farbtons sind die Farbe des Fensters und eine zweite für einen Verlauf), der DSP-Skin, der Diagrammstil, die obere Welle, die Pegelanzeige, die Schieberegler mit ihrer Größe und die Drehregler. Drücken Sie einen Teil, um in Plus einen anderen zu wählen, oder sein ×, um ihn abzulegen. Darunter App-Symbol einfärben (anfangs aus; färbt das Symbol im Dock in den Farben des Fensters) und Zoom. FluidEQ startet im Thema Gebläuter Stahl, das mitgeliefert wird: Sein × gibt Ihnen für immer das schlichte Fenster, und Alle Einstellungen zurücksetzen legt es wieder an. Zuletzt Funktionen, die Teile von FluidEQ, die laufen. Hinweise stapeln sich unten rechts im Fenster. Mit dem Schalter nach den Menüs wechselt das Fenster in die Ansicht Kompakter Player. Beim größten Zoom wandern Tabs, die nicht mehr passen, oben ins Menü ≡, die am wenigsten genutzten zuerst.',
  'karaoke.maker.transcriptionBody.mac':
    'FluidEQ lädt das MIT-lizenzierte Modell {model} von Hugging Face und legt es auf diesem Mac ab — einmalig, etwa 570 MB mit Grafikbeschleunigung und etwa 1,1 GB ohne sie. Ihr Audio verlässt diesen Computer nie. Der erste Lauf dauert einige Minuten und braucht viel Speicher.',
  'library.reveal.mac': 'Im Finder zeigen',
  'library.tags.problems.reveal.mac': 'Im Finder zeigen',
  'output.hint.mac':
    'Änderungen werden im aktiven Profil gespeichert und folgen dieser Ausgabe, wann immer macOS sie auswählt.',
  'remoteAudio.group.mute.mac': 'Diesen Mac stummschalten',
  'remoteAudio.group.thisPC.mac': 'Dieser Mac',
  'remoteAudio.group.unmute.mac': 'Stummschaltung aufheben',
  'settingsReset.body.mac':
    'Diagramm und seine Szenen, Fensterfarben, Player, Bibliothek, die zuletzt geöffneten Stellen jeder Seite, Animationen, „Beim Anmelden öffnen“ und Dynamische Beleuchtung werden so eingestellt wie bei einer neuen Installation von FluidEQ.',
  'startup.label.mac': 'Beim Anmelden öffnen',
  'tour.film.games.add.mac':
    'Drücken Sie Spiel hinzufügen und wählen Sie es aus den Spielen auf diesem Mac.',
  'tour.level.point3.mac':
    'Automatisch normalisieren am Vorverstärker des EQ behält seinen Pegel, wenn macOS eine Ausgabe neu öffnet, statt von vorn zu beginnen.',
  'tour.tray.imageAlt.mac':
    'Die Menüleiste des Mac mit dem FluidEQ-Symbol und darunter eine Karte, die zeigt, dass FluidEQ den Klang formt.',
  'tour.tray.lead.mac':
    'Wenn „{startup}“ an ist, startet FluidEQ bei der Anmeldung an Ihrem Mac in der Menüleiste und formt Ihren Klang ab der ersten Sekunde, ohne dass ein Fenster im Weg ist.',
  'tour.tray.point2.mac':
    'Das Symbol in der Menüleiste öffnet das Fenster, und die Schließen-Taste des Fensters legt es wieder dorthin zurück.',
  'tour.tray.title.mac': 'FluidEQ startet in der Menüleiste',
  'tour.v27.also.tray.mac':
    'Ein Klick auf das FluidEQ-Symbol in der Menüleiste öffnet ein eigenes Menü in seinen Farben: Ein und Aus, Automatisch normalisieren, was läuft, und Plus.',
  'update.mandatory.failedInstall.mac':
    'Das Update wurde geladen, aber das Installationsprogramm ist nicht gestartet. Möglicherweise hat macOS es abgelehnt, oder die geladene Datei ist beschädigt.',
};

export default mac;
