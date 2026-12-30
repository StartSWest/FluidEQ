/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/** Detailed guides for the current sound and playback tools. */
const helpDetails = {
  'help.dynamics.title': 'Dynamik: leise und laute Passagen',
  'help.dynamics.intro':
    'Dynamik ist ein Dreiband-Kompressor, der leise Passagen anhebt und laute zurückhält, ohne zusätzliche Verzögerung. Er eignet sich für Musik, Filme, Sprache und den eigenen Klang eines Spiels.',
  'help.dynamics.steps':
    'Öffnen Sie DSP → Dynamik, schalten Sie die Stufe ein und wählen Sie eine Vorgabe. Spielvorgaben finden Sie im Gaming Lab.\nDie Bänder umfassen Bässe unter 150 Hz, Mitten von 150 Hz bis 4 kHz und Höhen darüber. Bearbeiten Sie das Band des betreffenden Klangs.\nBei Anheben bestimmt Unter, wann leise Töne angehoben werden, Verhältnis die Stärke und Bis zu die maximale Anhebung. 1:1 lässt sie unverändert.\nBei Zurückhalten bestimmt Über den Einsatz der Absenkung und Verhältnis ihre Stärke. Ein niedrigerer Schwellenwert greift häufiger ein.\nStellen Sie Attack und Release ein, mit Mischung den Originalanteil und mit Ausgleich den Ausgangspegel. Vergleichen Sie bei ähnlicher Lautstärke.\nJedes Band hat seine eigene Kurve: Eingangspegel nach rechts, Ausgangspegel nach oben. Ziehen Sie einen hohlen Punkt, um festzulegen, wo ein Anheben oder Zurückhalten beginnt, und einen gefüllten für seine Stärke, oder geben Sie einen genauen Wert in der Tabelle darunter ein. Während Klang spielt, läuft auf jeder Kurve ein Punkt mit und zeigt, was das Band gerade tut. Ein Engine-Update kann nur für die Liveanzeige nötig sein, obwohl der Ton bereits verarbeitet wird.',
  'help.dynamics.tip':
    'Starke Anhebung bringt auch Hintergrundrauschen nach vorn. Weniger Mischung erhält mehr von der ursprünglichen Dynamik.',
  'help.dynamics.keywords':
    'dynamics, compressor, compression, upward compression, downward compression, lift, hold, attack, release, mix, makeup, quiet passages, loud passages',
  'help.deesser.title': 'De-Esser: scharfe Stimmen mildern',
  'help.deesser.intro':
    'Er reduziert scharfe S-, T- und SH-Laute, wenn sie auftreten. Vier Gruppen legen fest, was erkannt, wie reduziert, wie schnell reagiert und welcher Stereobereich bearbeitet wird.',
  'help.deesser.steps':
    'Öffnen Sie DSP → De-Esser, aktivieren Sie die Stufe und probieren Sie eine Vorgabe mit einer zischenden Stimme.\nGrenzen Sie bei Finden die störenden Laute mit unterer und oberer Frequenz ein. Erhöhen Sie Empfindlichkeit, ohne jede helle Note auszulösen.\nBei Absenken folgt Spektral nur den betroffenen Frequenzen; Höhen senkt das obere Band. Ganze Stimme senkt das ganze Signal und ist für eine einzeln aufgenommene Stimme gedacht. Stellen Sie maximale Absenkung und verfügbare Breite ein.\nUnter Timing bestimmen Sie das Erfassen des Anfangs und die Rückkehr der Höhen. Unter Wo konzentriert sich Mitte auf die mittige Stimme, während Becken schonen helle Schläge schützt.\nMit Isolieren hören Sie nur das Entfernte. Schalten Sie es danach aus, um die ganze Aufnahme zu beurteilen. Die Anzeige folgt dem gerade bearbeiteten Regler.\nSpeichern Sie die Stufeneinstellung in ihrer Vorgabenleiste. Speichern Sie auch die ganze Kette, wenn Sie die Kombination behalten möchten: eine andere Kette kann mehrere Stufen ersetzen.',
  'help.deesser.tip':
    'Lispelt die Stimme oder verliert die Musik Luft, reduzieren Sie Empfindlichkeit oder maximale Absenkung. Bearbeitet wird die Wiedergabe, nicht das Mikrofon.',
  'help.deesser.keywords':
    'de-esser, deesser, de essing, sibilance, sharp voice, harsh voice, spectral, centre only, center only, cymbals, isolate',
  'help.knobeq.title': 'Drehregler-EQ: den Klang nach Gehör formen',
  'help.knobeq.intro':
    'Der Drehregler-EQ ist ein Equalizer, den Sie wie ein analoges Mischpult spielen: Bass, Mitten und Höhen an Drehreglern, keine Kurve zum Hinschauen und Textur für die Farbe von Röhren, Band oder Übertragern. Er spielt im Rack direkt nach dem Equalizer und fügt keine Verzögerung hinzu.',
  'help.knobeq.steps':
    'Öffnen Sie DSP → Drehregler-EQ und schalten Sie ihn ein. Beginnen Sie mit einem Preset wie Warmes Vinyl oder Offene Luft; die Pfeile daneben gehen sie durch.\nJeder Bereich hat drei Regler. Pegel hebt oder senkt ihn um bis zu 12 dB. Freq. legt fest, wo er wirkt: 30 bis 300 Hz für den Bass, 200 Hz bis 6 kHz für die Mitten, 2 bis 20 kHz für die Höhen.\nFokus bestimmt die Form. Bei Bass und Höhen reicht er von einem Kuhschwanz, der alles jenseits von Freq. bewegt, bis zu einer Glocke darum; bei den Mitten von einer breiten Glocke zu einer schmalen. Wie auch immer der Fokus steht: Bei Freq. hören Sie genau den eingestellten Pegel.\nDrehen Sie Textur auf, um analoge Farbe hinzuzufügen, und wählen Sie ihre Art mit den Lämpchen daneben: Röhre, Band, Eisen, Transistor oder Seide. Zeigen Sie auf einen Namen, um zu lesen, was er tut; das leuchtende Lämpchen wird heller, je höher Textur steht.\nDie beiden Nadeln zeigen den Ausgangspegel, links und rechts, so wie Sie ihn hören.\nZurücksetzen stellt jeden Bereich flach und Textur auf null; Speichern behält die Regler als eigenes Preset. Strg-Klick auf einen Regler setzt ihn zurück.\nMit einer älteren FluidEQ Engine sagt die Seite, dass der Drehregler-EQ die neueste braucht, und bietet das Update an, sobald es bereitsteht; der Rest des Racks spielt so lange weiter.',
  'help.knobeq.tip':
    'Vergleichen Sie bei ähnlicher Lautstärke: Eine Anhebung klingt oft nur besser, weil sie lauter ist. Ein wenig Textur reicht weit; die Presets nutzen zwischen 15 und 50 %.',
  'help.knobeq.keywords':
    'drehregler-eq, knob eq, drehregler, klangregelung, bass, mitten, höhen, pegel, frequenz, fokus, kuhschwanz, shelf, glocke, bell, güte, q, analog, mischpult, vintage, warm, wärme, textur, farbe, sättigung, obertöne, röhre, band, tape, eisen, übertrager, transistor, seide, nadeln, vu-meter, presets',
  'help.knobeq.presets':
    'Sieben Presets als Ausgangspunkt, Ihre gespeicherten zuerst. Die Pfeile gehen sie durch; drehen Sie an einem Regler, steht dort Eigen.',
  'help.knobeq.reset':
    'Zurücksetzen stellt jeden Bereich flach und Textur auf null und lässt den Schalter, wie er ist. Speichern behält die Regler als eigenes Preset.',
  'help.knobeq.isolate':
    'Spielt nur, was der Drehregler-EQ ändert: was eine Anhebung und Textur hinzufügen und was eine Absenkung wegnimmt. Eine Art zuzuhören, die nie in einem Preset gespeichert wird.',
  'help.knobeq.needles':
    'Der Ausgangspegel, links und rechts, so wie Sie ihn hören. Das Licht hinter den Skalen wird wärmer, je höher Textur steht.',
  'help.knobeq.bass':
    'Pegel hebt oder senkt den Bass um bis zu 12 dB, Freq. legt fest, wo, von 30 bis 300 Hz, und Fokus reicht vom Kuhschwanz bis zur Glocke.',
  'help.knobeq.mid':
    'Dieselben drei Regler für die Mitten, von 200 Hz bis 6 kHz. Hier reicht Fokus von einer breiten Glocke zu einer schmalen.',
  'help.knobeq.treble':
    'Die Höhen, von 2 bis 20 kHz. Fokus reicht vom Kuhschwanz, der alle Höhen über Freq. bewegt, bis zur Glocke.',
  'help.knobeq.texture':
    'Wie viel analoge Farbe hinzukommt, von null bis 100 %. Bei null bleibt der Klang unberührt.',
  'help.knobeq.voices':
    'Die Art der Farbe: Röhre ist warm und rund, Band glättet Spitzen, Eisen gibt dem Bass Gewicht, Transistor bringt Biss und Seide Luft. Das leuchtende Lämpchen ist das, was spielt.',
  'help.tune.title': 'Mit KI abstimmen',
  'help.tune.intro':
    'Mit KI abstimmen erstellt aus einer Referenz, die Sie nennen, ein Klangprofil, in einem Chat neben der DSP-Seite oder der Bibliothek. Es läuft über Ihr eigenes kostenpflichtiges Claude-Abo, mit Claude Code, auf diesem Computer angemeldet, wie der Chat des Studios; FluidEQ berechnet dafür nichts. Der Assistent bekommt, was Sie schreiben, und ein Bild, das Sie hinzufügen, Namen (Songs, Künstler, Alben, Genres, Playlists, Ordner, Presets, Geräte), ob ein Song, der nicht in Ihrer Bibliothek ist, im Karaoke oder in einem anderen Programm läuft, und Zahlen zu Ihrer Musik und Ihrem Klang, niemals das Audio.',
  'help.tune.steps':
    'Öffnen Sie DSP und drücken Sie oben Mit KI abstimmen, oder klicken Sie in der Bibliothek mit rechts auf einen Titel, ein Album oder mehrere ausgewählte Titel, oder öffnen Sie das Menü ⋯ eines Ordners, einer Playlist oder eines Genres, und wählen Sie Mit KI abstimmen: Der Chat öffnet sich neben der Seite, in der Bibliothek rechts von Als Nächstes, und beginnt von selbst mit dieser Aufnahme. Das Klangpanel klappt ein, solange er offen ist. Ziehen Sie am Rand, um die Breite zu ändern; das × schließt ihn. In der Bibliothek öffnet ihn die Taste neben Als Nächstes wieder; sie zeigt einen drehenden Ring, solange der Chat oder Smart EQ arbeitet.\nNennen Sie eine Referenz: einen Song aus Ihrer Bibliothek, einen Künstler, ein Genre, was gerade läuft, oder einfach Worte wie „Metal, aber weniger scharf“. Tippen Sie @ in das Feld oder drücken Sie darüber Anheften, um einen Song der Bibliothek, was gerade läuft, ein Preset, ein Genre, einen Künstler oder einen selbst benannten Klang an die Nachricht zu heften. Ein angehefteter Song bleibt die Referenz, auch wenn der Player zum nächsten weitergeht, und „Die Ausgabe, wie sie jetzt klingt“ stimmt ab, was gerade läuft. Heften Sie ein Album an, misst FluidEQ alle seine Songs, bei einem längeren die ersten zwanzig, und der Assistent stimmt ein Preset für das ganze Album ab. An Ihren Worten erkennt er, ob er ein neues Preset bauen oder das laufende ändern soll. Vor der ersten Nachricht listet der Bereich jede Art von Referenz auf: Drücken Sie eine, um ihre Liste zu öffnen.\nDer Assistent misst die Songs, die er wählt, ohne sie abzuspielen, hört bei Bedarf ein paar Sekunden in das, was gerade läuft, und liest die Genrenotizen und Presets von FluidEQ. Seine Karten zeigen, was er gemessen hat, und jeder Entwurf sagt, worauf er beruht: gemessen, gehört, die Notizen von FluidEQ oder nur Wissen. Stoppt die Musik oder läuft ein anderer Song, pausiert das Zuhören, bittet Sie, sie erneut abzuspielen, und macht dann weiter.\nEin Entwurf ändert die Kurve und die Stufen des Racks, nie die Normalisierung, den Raum oder die Überblendung. Bevor er anläuft, kann er an einem Ihrer Songs geprüft werden und wird abgelehnt, wenn er über −1 dBTP ausschlagen oder die Lautheit zu stark ändern würde. Werden drei hintereinander abgelehnt, spielt der Assistent den besten, den er hat, und sagt, was daran nicht passt.\nWährend ein Entwurf läuft, vergleichen Sie mit Vorher und Entwurf auf seiner Karte. Für diesen Titel behalten oder Für dieses Album behalten macht ihn zum eigenen Klang dieser Aufnahme: Er läuft immer mit ihr, danach kehrt Ihr Klang zurück, und eine kleine Datei neben der Musik nimmt ihn auf einen anderen Computer mit. Als Preset behält ihn unter Ihren eigenen. Zurückholen spielt Ihren Klang von vor dem Chat, und jeder frühere Entwurf behält Diese abspielen. Für einen Ordner, eine Playlist, ein Genre oder mehrere Titel speichert Für diese Titel behalten den Entwurf als Ihr eigenes Preset und gibt ihn jedem davon.\nJede Aufnahme, die Sie abstimmen, hat einen eigenen Tab unter dem Kopf des Bereichs, und sie arbeiten nebeneinander; ein ruhender Tab lässt sich schließen, und sein Gespräch bleibt unter Frühere Chats. Nur eine spielt jeweils auf der Ausgabe: Eine Abstimmung, die warten muss, sagt, wer sie hat, und macht von selbst weiter, sobald sie frei ist, mit Zu dieser Abstimmung, Diesen Entwurf verwerfen und Nicht mehr warten. In der Bibliothek trägt ein Album, das gerade abgestimmt wird, ein Zeichen auf seinem Cover.\nEin Entwurf, der ein Preset ändert, läuft als dieses Preset unter dem Namen „Disco (geändert)“ und bleibt bestehen, wenn der nächste Song dasselbe Preset verlangt. Ändert er eines Ihrer eigenen, legt Aktualisieren neben Speichern den Klang in das Preset selbst; die Presets von FluidEQ werden nie geändert.\nEin Gespräch gehört zu seiner Aufnahme: Stimmen Sie denselben Titel oder dasselbe Album erneut ab, kommt es wieder. Das Menü ⋯ oben enthält die Textgröße, Ihre Claude-Konten und Eigene KI verwenden, mit dem eine KI, die Sie schon nutzen, Ihren Klang mit denselben Werkzeugen abstimmt: Das Kapitel Eigene KI verwenden erklärt es.\nUnter Equalizer APO ist systemweit nur die Kurve zu hören; der Rest des Entwurfs spielt im Player der Bibliothek.',
  'help.tune.tip':
    'Sagen Sie nach einem Entwurf in eigenen Worten, was sich ändern soll, „weniger Bass“ oder „hellere Stimmen“, oder nennen Sie eine andere Referenz. Ein Entwurf, der beim Schließen von FluidEQ lief, läuft beim nächsten Start weiter.',
  'help.tune.keywords':
    'smart eq, ki, ai, assistent, chat, mit ki abstimmen, abstimmen, klangprofil, wie ein song klingen, referenz, künstler, genre, messen, analysieren, entwurf, vergleichen, claude, claude code, @, anheften, neues preset, album, diese abspielen, aktualisieren, ordner, playlist, diese titel, mehrere titel, tabs, wartet auf die ausgabe',
  'help.ownai.title': 'Eigene KI verwenden',
  'help.ownai.intro':
    'Lassen Sie eine KI, die Sie schon nutzen – Codex, Claude Code, Copilot in VS Code und andere –, Ihren Klang mit denselben Werkzeugen wie Mit KI abstimmen anpassen. Es läuft nur auf diesem Computer, hinter Ihrem Schlüssel, und die KI bekommt Namen (Songs, Künstler, Alben, Genres, Playlists, Ordner, Presets, Geräte), ob ein Song, der nicht in Ihrer Bibliothek ist, im Karaoke oder in einem anderen Programm läuft, und Zahlen zu Ihrer Musik und Ihrem Klang, nie das Audio.',
  'help.ownai.steps':
    'Öffnen Sie in Mit KI abstimmen das Menü ⋯, wählen Sie Eigene KI verwenden und schalten Sie den Schalter ein. FluidEQ trägt sich selbst bei jeder KI auf diesem Computer ein und zeigt, wie es bei jeder steht.\nDrücken Sie Öffnen neben einer KI, um sie in einer neuen Unterhaltung zu starten: die Codex-App, Claude Code in einem Terminal, den Chat von VS Code. Eine Unterhaltung, die schon offen war, sieht FluidEQ nicht.\nUnter So geht es steht die Bitte für das, was Sie abstimmen: Drücken Sie Mit KI abstimmen bei einem Titel oder Album oder in der DSP-Leiste, und sie nennt diese Aufnahme. Drücken Sie sie, um sie zu kopieren, oder bitten Sie in Ihren eigenen Worten. Läuft Musik, genügt „stimme das aktuelle Album ab“: Die KI weiß, was läuft.\nSehen Sie ihr im Bereich bei der Arbeit zu: alles, was sie liest, misst und ausprobiert, während sie es tut, aber nie ihren Chat. Der Titel sagt, wie viele KIs verbunden sind, und nennt eine nur, während sie arbeitet. Behalten oder Zurückholen über dem Bereich, wie bei Mit KI abstimmen.\nFluidEQ hält jede Verbindung selbst aktuell. Eine ältere wird neu geschrieben, mit einer Kopie der Einstellungsdatei daneben, und ihre Zeile zeigt Aktualisiert; eine, die Sie von Hand geändert haben, bleibt, wie sie ist, mit Aktualisieren. Neue Werkzeuge und Anweisungen erreichen Ihre KI in ihrer nächsten neuen Unterhaltung.\nAusgeschaltet trägt sich FluidEQ bei jeder KI wieder aus.',
  'help.ownai.tip':
    'Beginnen Sie nach dem Einschalten eine neue Unterhaltung in Ihrer KI: Eine, die schon offen war, hat die Werkzeuge von FluidEQ nicht.',
  'help.ownai.keywords':
    'eigene ki, ihre ki, codex, claude code, copilot, vs code, cursor, antigravity, agy, windsurf, mcp, assistent, agent, öffnen, für ihre ki kopieren, prompt, verbunden, aktualisieren, schlüssel, aktuelles album',
  'help.ownai.switch':
    'Trägt FluidEQ bei jeder KI auf diesem Computer ein; ausgeschaltet wieder aus.',
  'help.ownai.list':
    'Wie FluidEQ bei jeder KI steht: Verbunden, Aktualisiert, Nicht installiert oder was schiefging, mit Erneut versuchen oder Aktualisieren.',
  'help.ownai.open': 'Startet diese KI in einer neuen Unterhaltung.',
  'help.ownai.other':
    'Adresse und Schlüssel, für eine KI, die FluidEQ nicht kennt.',
  'help.ownai.examplesName': 'Ihre Bitte',
  'help.ownai.examples':
    'Geschrieben für den Titel oder das Album, bei dem Sie Mit KI abstimmen gedrückt haben. Drücken Sie sie, um sie zu kopieren, und fügen Sie sie in Ihre KI ein.',
  'help.ownai.key':
    'Ein neuer Schlüssel macht jede Kopie des alten sofort ungültig.',
  'help.normalizer.title': 'Normalisierung und Live-Pegelregelung',
  'help.normalizer.intro':
    'Er regelt den Quellpegel vor den kreativen Stufen. Bibliotheksdateien können vollständig gemessen werden; andere Systemwiedergabe wird während des Abspielens gelernt. Er steht außerhalb der Ketten: Eine Kette zu wählen, ändert ihn nie.',
  'help.normalizer.steps':
    'Öffnen Sie DSP → Normalisierer und wählen Sie Aus, True Peak oder Lautheit. Bei externem Audio heißt dieselbe Karte Live-Pegelregelung und bietet Spitzenschutz und Live-Pegelausgleich.\nStellen Sie für True Peak die Spitzenobergrenze ein. Dieser Modus senkt eine Quelle ab, wenn ihre Spitzen die Grenze überschreiten; leisere Quellen werden nicht verstärkt.\nStellen Sie für Lautheit den Lautheitszielwert und die Spitzenobergrenze ein. Das Ziel gilt für die lautesten Drei-Sekunden-Passagen; bei kürzeren Clips wird die integrierte Lautheit verwendet.\nLassen Sie bei der Bibliothekswiedergabe die Quellenanalyse fertiglaufen. Lesen Sie die Lautheit der stärksten Passagen, die integrierte Lautheit und die angewendete Verstärkung ab. Die integrierte Lautheit beschreibt den gesamten Titel.\nLassen Sie die Live-Quelle spielen, während die Quelle gelernt wird, und achten Sie auf den gehaltenen Pegel. Eine lautere Passage kann die Verstärkung senken; leise Passagen behalten ihren relativen Pegel.\nPrüfen Sie die angewendete Verstärkung und einen möglichen Begrenzungsgrund, bevor Sie das Ziel erhöhen. Spitzenreserve und maximale Anhebung können das Erreichen verhindern. Vergleichen Sie bei ähnlicher Hörlautstärke; dasselbe Passagenziel ergibt nicht bei jedem Titel dieselbe Gesamtlautheit.',
  'help.normalizer.tip':
    'Das unterscheidet sich von der automatischen Vorverstärkung links, die EQ-Spielraum schafft, und von Master für die fertige Ausgabe. Vorhandene Verzerrungen können diese Funktionen nicht reparieren.',
  'help.normalizer.keywords':
    'normalizer, normalisation, normalization, lufs, loudness target, true peak, peak ceiling, applied gain, leveling, live level control, learning source, holding gain',
  'help.crossfade.title': 'Überblendung und eigene Überblendkurven',
  'help.crossfade.intro':
    'Er überlappt aufeinanderfolgende Bibliothekstitel. Die Wiedergabeoption ist von den DSP-Filtern getrennt und überblendet keine anderen Apps oder Karaoke.',
  'help.crossfade.steps':
    'Legen Sie mindestens zwei Titel in die Bibliothekswarteschlange. Wählen und aktivieren Sie in DSP unter den Wiedergabeoptionen Überblendung.\nStellen Sie die Dauer ein und wählen Sie gleiche Leistung, weich oder linear. Lassen Sie den ersten Titel sein Ende erreichen.\nWählen Sie Benutzerdefiniert und ziehen Sie die Punkte der aus- und einblendenden Kurven. Fokussierte Punkte lassen sich auch mit den Pfeiltasten bewegen.\nBeachten Sie beide Kurven und ihre Summe: bleiben beide hoch, kann die Überblendung lauter werden.\nKurve speichern legt die Form unter einem Namen ab. Wählen Sie sie später aus der Liste; Form zurücksetzen setzt die bearbeitbare Form zurück.',
  'help.crossfade.tip':
    'Starten Sie einen Bibliotheks-Audiotitel, wenn die Regler nicht verfügbar sind. Die Kurve ändert den Übergang, nicht den EQ der Titel.',
  'help.crossfade.keywords':
    'crossfade, fade, transition, overlap, dj, equal power, custom curve, save curve, outgoing, incoming',
  'help.gamefilter.title': 'Spiel: Schritte, Umgebung und Stimmen',
  'help.gamefilter.intro':
    'Jedes Spiel erhält eigene Regler für leise Hinweise, Umgebung und Dialog. Beginnen Sie mit seinem Profil und bearbeiten Sie beim Hören dessen eigene Kopie.',
  'help.gamefilter.steps':
    'Wählen Sie im Gaming Lab ein Spiel und laden Sie seinen Klang zum Ausprobieren, falls er noch nicht aktiv ist. Wählen Sie Spiel unter seinen Teilen.\nHeben Sie leise Schritte, Nachladen und Türen an. Calm hält störende laute Ereignisse zurück; vergleichen Sie, bevor Sie beide Regler stark aufdrehen.\nHufe und schwere Schritte verstärkt das tiefe Gewicht von Stiefeln, Pferden und Fahrzeugen. Schalten Sie es aus, wenn Hinweise zu schwer werden.\nUmgebung senkt oder hebt den Hintergrund. Ragt ein Schritt oder ein deutlicher Ton heraus, lässt die Bearbeitung los, damit er nicht mit abgesenkt wird.\nDialog holt eine mittige Stimme nach vorn. Platz schaffen senkt den Rest während des Sprechens etwas ab.\nHören Sie mit Isolation nur die Änderungen und danach wieder das ganze Spiel. Als Profil speichern bewahrt die Abstimmung für andere Spiele; Zurücksetzen stellt das Ausgangsprofil wieder her.',
  'help.gamefilter.tip':
    'Für Spiele mit eigenem 3D-Audio kann ein Profil Room ausgeschaltet lassen, damit die Ortung nicht doppelt erfolgt. Room ist für Kopfhörer gedacht. Nach dem Entladen des Spielklangs kehrt Ihr Musikklang zurück.',
  'help.gamefilter.keywords':
    'game filter, footsteps, lift, calm, environment, ambience, dialogue, voices, make room, hooves, heavy steps, isolate, hrtf, spatial audio',
  'help.songs.title': 'Auto-EQ: der Klang jedes Songs',
  'help.songs.intro':
    'Auto-EQ auf der EQ-Seite bestimmt den Klang jedes Songs: den für den Song gespeicherten Klang, den Klang seines Albums aus der Bibliothek oder Ihren. Die Smart-Korrektur legt eine gemessene Korrektur darüber. Der Klang eines Songs folgt ihm auf jeden Ausgang; die Kopfhörerkorrektur bleibt die des Ausgangs.',
  'help.songs.steps':
    'Öffnen Sie Auto-EQ am Ende der Werkzeuge von Ihr EQ (die Schaltfläche ist gefüllt, solange einer seiner Teile an ist) und schalten Sie Song-Klänge, Album-Klänge und Smart-Korrektur nach Wunsch ein; jedes lässt sich einzeln ausschalten.\nDrücken Sie während eines Songs Für diesen Song speichern, um den Klang zu behalten, den Sie hören. Läuft der Song wieder, kommt sein Klang zurück; folgt ein Song ohne gespeicherten Klang, kommt Ihr eigener Klang zurück.\nÄndern Sie das Preset, den Klang oder ein Band, während ein gespeicherter Song läuft, und Sie hören es sofort. Änderungen speichern behält es für den Song, ebenso Speichern neben Auto-EQ, ohne es zu öffnen; „… wiederherstellen“ mit dem Namen des gespeicherten Klangs legt den gespeicherten Klang wieder auf. Eine Änderung, die Sie nicht speichern, wird nicht behalten: Beim nächsten Mal spielt der Song seinen gespeicherten Klang. Eine Änderung an einem Song ohne gespeicherten Klang wird stattdessen Ihr Klang.\nKlicken Sie in der Bibliothek mit der rechten Maustaste auf einen Song, eine Auswahl oder ein Album, oder nutzen Sie den Album-Klang eines Albums, um ein Preset zu wählen oder das gerade Laufende zu behalten. Der eigene Klang eines Songs geht dem seines Albums vor; Alben ändern sich nur in der Bibliothek.\nEin Preset, das Sie bearbeiten, während der Klang eines Songs oder Albums es spielt, sodass es „Disco (geändert)“ heißt, spielt bearbeitet weiter, wenn der nächste Song dasselbe Preset verlangt, aus diesem Album oder einem anderen. Ein anderes Preset oder Keine wechselt weiterhin; endet die Leihgabe, kommt Ihr eigener Klang so zurück, wie er war, und nichts wird von selbst gespeichert.\nVerwalten listet jeden gespeicherten Song und jedes gespeicherte Album auf, mit Vergessen. Alle Einstellungen zurücksetzen schaltet Auto-EQ aus und behält sie.\nIhre gespeicherten EQs stehen im Menü EQ speichern in den Werkzeugen von Ihr EQ: Bewahren Sie, was spielt, als benannten EQ, aktualisieren Sie den aktiven, wenden Sie einen anderen an oder öffnen Sie die Verwaltung. Ein Lied, das gespeichert wird, während ein gespeicherter EQ aktiv ist, folgt diesem: Aktualisieren Sie den EQ, und das Lied spielt die neue Fassung.\nEin Song, der über „Audio teilen“ ankommt, kann seinen Klang mitbringen: Auto-EQ spielt ihn als Geteilt, mit dem Namen dieses Computers, nur wo Sie keinen eigenen haben, und „Für diesen Song speichern“ behält ihn.\nEin Song oder ein Album kann ein eigenes Preset haben, erstellt mit Smart EQ oder Mit KI abstimmen und in einer kleinen Datei neben der Musik aufbewahrt. Es steht unter Klang wählen dieser Aufnahme an erster Stelle und in keiner anderen Liste. Es läuft, solange Song-Klänge oder Album-Klänge eingeschaltet sind.',
  'help.songs.tip':
    'Songs aus Spotify, YouTube oder dem Browser werden an Titel und Interpret erkannt, die der Player meldet, und halten ihre Klänge von denen der Bibliothek getrennt. Filme und Videos bekommen nie den Klang eines Songs. Auto-EQ hält sich zurück, solange DSP aus ist, eine Gaming-Kette läuft oder ein Spiel seinen eigenen Klang spielt.',
  'help.songs.keywords':
    'auto eq, auto-eq, pro song, song-klang, album-klang, song merken, für diesen song speichern, smart-korrektur, smart correction, smart eq, preset pro song, preset pro album, vergessen, verwalten, lied, titel, gespeicherter eq, eq speichern',
  'help.mycurves.title': 'Meine Kurven: importieren, bearbeiten und teilen',
  'help.mycurves.intro':
    'Ihre eigene Kurvensammlung liegt neben der Messbibliothek. Prüfen Sie die Antwort und entscheiden Sie zwischen Korrekturebene und bearbeitbaren EQ-Bändern.',
  'help.mycurves.steps':
    'Öffnen Sie die Seite Kopfhörer-Korrekturen; sie öffnet sich auf Meine Kurven. Suchen oder sortieren Sie die Liste, um eine gespeicherte Kurve zu finden.\nMit Kurve hinzufügen übernehmen Sie Ihren aktuellen EQ, eine Textdatei, eine Auswahl aus der Messbibliothek oder eingefügte Daten und geben an, für welche Ohren sie gilt. Aus Squiglink importieren nimmt dessen exportierten EQ-Text. Prüfen Sie die Vorschau vor dem Speichern.\nAls Kurve anwenden fügt eine Korrekturebene hinzu und lässt Ihre bearbeitbaren Bänder, wie sie sind. Als EQ anwenden ersetzt nach Bestätigung die Bänder der Ohren, für die die Kurve gespeichert wurde.\nIm Menü einer Kurve können Sie sie umbenennen, ihre Bänder bearbeiten, sie duplizieren, als Text kopieren oder löschen. Eine gespeicherte Kurve bearbeiten Sie, ohne den Import neu zu beginnen.\nListe exportieren und Liste importieren tragen die ganze Sammlung zwischen Computern. Nennen Sie Messautor und Modell klar, wenn Sie eine Korrektur weitergeben.',
  'help.mycurves.tip':
    'Eine Kurve beschreibt einen Frequenzgang; ein Ausgabeprofil bewahrt auch den restlichen Klang des Geräts. Prüfen Sie Modell und Quelle vor der Korrektur.',
  'help.mycurves.keywords':
    'my curves, custom curve, squiglink, import list, export list, apply as curve, apply as eq, left ear, right ear, curve editor, measurements',
  'help.smarteq.title': 'Smart EQ: ein Preset ohne KI',
  'help.smarteq.intro':
    'Smart EQ misst einen Titel oder ein Album von Ihnen und erstellt dafür ein ganzes Preset, die Kurve und die Filter, nach FluidEQs eigenen Regeln. Ohne KI, ohne Konto und ohne etwas einzutippen.',
  'help.smarteq.steps':
    'Klicken Sie in der Bibliothek mit rechts auf einen Titel oder ein Album und wählen Sie Smart EQ, oder drücken Sie im Auto-EQ Mit Smart EQ abstimmen für den laufenden Titel; Ihr Album daneben stimmt die ganze Platte ab. Der Bereich öffnet sich neben der Bibliothek oder der DSP-Seite. Ist das Diagramm zu sehen, sammeln sich während der Messung Punkte darauf und schließen sich zur Kurve des Presets.\nAusgangspunkt ist der Stil aus den Tags. Wählen Sie unter Stil einen anderen, oder Kein Stil, um nur nach der Messung zu gehen.\nLesen Sie die Karte des Entwurfs: Jede Änderung nennt ihren Grund. Vorher und Entwurf wechseln zwischen Ihrem bisherigen und dem neuen Klang.\nPassen Sie ihn mit einem Druck an: Wärmer oder Heller, Weniger oder Mehr Bass, Sanfter oder Stärker. Jeder Druck erstellt das Preset neu und prüft es; ein zweiter nimmt ihn zurück.\nBehalten Sie es für diesen Titel oder dieses Album, dann läuft es immer mit ihm; danach kehrt Ihr eigener Klang zurück. Die kleine Taste daneben behält es als eigenes Preset.',
  'help.smarteq.tip':
    'Das Preset eines Albums entsteht aus allen Titeln, bei längeren aus den ersten zwanzig; liegen sie weit auseinander, sagt der Bereich, dass es ein Kompromiss ist. Für Worte wie „weniger scharf“ nehmen Sie Mit KI abstimmen, die andere Seite desselben Bereichs.',
  'help.smarteq.keywords':
    'smart eq, ohne ki, automatisches preset, preset erstellen, messen, album-preset, song-preset, genre, stil, wärmer, heller, mehr bass, weniger bass, sanfter, stärker',
  'help.smarteq.recordName': 'Die Aufnahme',
  'help.smarteq.record':
    'Der Titel oder das Album. Gemessen wird lautlos, Ihre Musik spielt weiter.',
  'help.smarteq.style':
    'Das Genre-Preset als Ausgangspunkt, aus den Tags gelesen. Wählen Sie ein anderes oder keines.',
  'help.smarteq.retouchName': 'Anpassungen',
  'help.smarteq.retouch':
    'Wärmer oder heller, weniger oder mehr Bass, sanfter oder stärker. Ein zweiter Druck nimmt es zurück.',
  'help.smarteq.draft': 'Was das Preset ändert, und warum.',
  'help.smarteq.keep':
    'Mit dem Klang von vorher vergleichen, dann für die Aufnahme oder als eigenes Preset behalten.',
  'help.tune.sides':
    'Die zwei Seiten: Smart EQ stimmt nach FluidEQs Regeln ab, ohne KI; Mit KI abstimmen ist der Chat.',
  'help.tune.menu':
    'Die Textgröße, Ihre Claude-Konten und Eigene KI verwenden.',
  'help.tune.draft':
    'Für den Titel oder das Album behalten, oder als Preset. Zurückholen spielt Ihren Klang von vor dem Chat.',
  'help.tune.card':
    'Was sich ändert und warum, mit Vorher und Entwurf zum Vergleichen. Frühere Entwürfe haben Diese abspielen.',
  'help.tune.pin':
    'Worum es geht: ein Titel, ein Album, ein Künstler, ein Genre, ein Preset oder was gerade läuft.',
  'help.tune.box':
    'Sagen Sie in eigenen Worten, was Sie möchten, oder tippen Sie @, um eine Referenz anzuheften. Der Ring neben Senden zeigt, wie voll Claudes Kontext ist; drücken Sie ihn, um zu sehen, was ihn füllt.',
  'help.normalizer.mode':
    'Aus, True Peak, das nur absenkt, oder Lautheit, die absenkt oder anhebt.',
  'help.normalizer.ceiling': 'Die höchste Spitze, die durchkommt.',
  'help.normalizer.target': 'Wie laut die stärksten Stellen werden.',
  'help.normalizer.analysis':
    'Was im Titel gemessen wurde, und die angewandte Verstärkung.',
  'help.normalizer.meter': 'Der Pegel vorher und nachher, links und rechts.',
  'help.crossfade.picture':
    'Der endende und der beginnende Titel, wie sie sich kreuzen.',
  'help.crossfade.duration': 'Wie lange sich beide überlappen.',
  'help.crossfade.curve':
    'Gleiche Leistung, Weich oder Linear, oder Benutzerdefiniert zum Selbstzeichnen.',
  'help.gamefilter.isolate': 'Spielt nur, was der Filter ändert.',
  'help.gamefilter.graphName': 'Was er tat',
  'help.gamefilter.graph':
    'Die letzten acht Sekunden: die angehobenen leisen Geräusche und die gehaltenen Knalle.',
  'help.gamefilter.footsteps':
    'Anheben holt leise Schritte, Nachladen und Türen hervor; Dämpfen hält laute Knalle.',
  'help.gamefilter.dialogue':
    'Holt eine mittige Stimme nach vorn und senkt den Rest, während sie spricht.',
  'help.gamefilter.environment':
    'Macht den Hintergrund des Spiels leiser oder lauter.',
  'help.songs.nowName': 'Der laufende Titel',
  'help.songs.now':
    'Der Titel und was seinen Klang bestimmt. Drücken Sie den Namen des Presets, um es zu sehen.',
  'help.songs.songs':
    'Für diesen Song speichern behält, was Sie hören; es kommt wieder, wenn der Song erneut läuft.',
  'help.songs.albums':
    'Der Klang, den die Bibliothek für das Album hat. Der eigene Klang des Songs geht vor.',
  'help.songs.smart':
    'Eine gemessene Korrektur über dem Klang, der gerade läuft.',
  'help.songs.make':
    'Erstellt ein ganzes Preset für den Titel oder sein Album, ohne KI. Mit KI abstimmen öffnet den Chat.',
  'help.songs.manage':
    'Alle Songs und Alben mit gespeichertem Klang, jeweils mit Vergessen.',
} as const;

export default helpDetails;
