/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import type en from '../en/help';

const help: Record<keyof typeof en, string> = {
  'help.menu': 'Hilfe',
  'help.title': 'Benutzerhandbuch',
  'help.subtitle': 'Finden Sie Ihren Klang. Fühlen Sie sich zu Hause.',
  'help.intro':
    'Ein praktischer Leitfaden zu FluidEQ, mit Abbildungen aus den eigenen Bedienelementen der App. Beginnen Sie mit Ihrer ersten Hörsitzung und erkunden Sie alles in Ihrem Tempo.',
  'help.offline': 'Offline verfügbar',
  'help.search': 'Handbuch durchsuchen',
  'help.searchHint': 'Zum Beispiel Engine, Bass, Szene…',
  'help.contents': 'In diesem Handbuch',
  'help.results': '{count} Kapitel',
  'help.resultsOne': '{count} Kapitel',
  'help.empty':
    'Keine Kapitel gefunden. Versuchen Sie einen kürzeren Ausdruck oder löschen Sie die Suche.',
  'help.clear': 'Suche löschen',
  'help.close': 'Handbuch schließen',
  'help.enlarge': 'Bildschirmaufnahme vergrößern: {title}',
  'help.closeImage': 'Bildschirmaufnahme schließen',
  'help.controlsOf': 'Was jedes Bedienelement tut: {title}',
  'help.captureNote':
    'Live-Abbildungen übernehmen Ihre Sprache und Fensterfarben. Beispielwerte erklären die Bedienung; sie sind keine empfohlenen Presets.',
  'help.steps': 'Ausprobieren',
  'help.tip': 'Gut zu wissen',
  'help.back': 'Nach oben',

  'help.group.start': 'Erste Schritte',
  'help.group.sound': 'Ihren Klang formen',
  'help.group.visuals': 'Ihre Musik sehen',
  'help.group.plus': 'Szenen und Ihr Konto',
  'help.group.listen': 'Hören, singen und teilen',
  'help.group.help': 'Wenn Sie Hilfe brauchen',

  'help.start.title': 'Ihre ersten fünf Minuten',
  'help.start.intro':
    'Beginnen Sie mit einem vertrauten Lied bei angenehmer Lautstärke. Die linke Leiste enthält die Ein/Aus-Taste von FluidEQ und die Vorverstärkung; in der Mitte ist Ihr Arbeitsbereich, der Graph über Ihren Bändern; das Klangfenster rechts folgt Ihrem Ausgang und seinen Profilen. Die Leiste am unteren Fensterrand steuert, was gerade spielt. Die Tour unten wird erst gestreamt, wenn Sie auf Abspielen drücken. Zur Gaming-Seite siehe Gaming-Labor.',
  'help.start.steps':
    'Installieren Sie FluidEQ und lassen Sie die FluidEQ-Engine ausgewählt, wenn das Setup fragt, wie Ihr Klang verarbeitet werden soll. Windows fragt einmal nach der Erlaubnis, ohne Neustart.\nWählen Sie Ihr Wiedergabegerät in der Karte Ausgabe im Klangfenster. Drücken Sie die Ein/Aus-Taste oben in der linken Leiste und lassen Sie Automatisch normalisieren eingeschaltet.\nSpielen Sie ein Lied, öffnen Sie EQ → Bänder, ziehen Sie den Regler eines Bands ein wenig und vergleichen Sie mit der Ein/Aus-Taste aus und an.',
  'help.start.tip':
    'Systemweiter EQ braucht Windows und eine Audio-Engine: die FluidEQ-Engine oder Equalizer APO. Unter macOS und Linux zeigt die App Demonstrationsausgänge, ein bewegtes Diagramm ist dort also kein Beweis, dass etwas verarbeitet wird.',
  'help.start.keywords':
    'erste schritte, einstieg, einsteiger, einführung, schnellstart, kurzanleitung, anleitung, bedienungsanleitung, tutorial, anfänger, grundlagen, setup, installer, einrichten, ersteinrichtung, loslegen, benutzen, installieren, installation, ein/aus-taste, graph, reiter, bänder',
  'help.start.pagesName': 'Die Seiten des EQ',
  'help.start.pages':
    'Bänder, Kopfhörer-Korrekturen, Faltung und Config: was den Klang formt, je eine Seite.',
  'help.start.engineName': 'Die Engine',
  'help.start.engine':
    'Welche Engine Ihren EQ spielt: die FluidEQ-Engine oder Equalizer APO. Ein roter Punkt heißt, dass sie den Ausgang, den Sie hören, nicht erreicht.',
  'help.start.delay':
    'Wie spät die Engine den Klang auf diesem Ausgang spielt. Drücken Sie darauf für jeden eingeschalteten Filter mit der Verzögerung, die er hinzufügt; ein ausgeschalteter Filter fügt keine hinzu.',
  'help.start.graphName': 'Der Graph',
  'help.start.graph':
    'Die Kurve Ihres EQ und ein Punkt auf jedem Band, dahinter bewegt sich, was Sie hören. Ziehen Sie einen Punkt, um den Klang zu formen; der Rest steht im Kapitel zum Graphen.',
  'help.start.tabsName': 'Ihr EQ, Preset, Klang',
  'help.start.tabs':
    'Drei Reiter unter dem Graphen: Ihre eigenen Bänder, ein fertiges Preset darunter, und die Sperren und Regler des Klangs. Die Werkzeuge jedes Reiters stehen am Ende der Zeile.',
  'help.start.bandsName': 'Ihre Bänder',
  'help.start.bands':
    'Ein Regler je Band, die Frequenz oben, die Verstärkung unten. Das Kapitel zum EQ zeigt jedes Teil.',
  'help.video.play': 'Video abspielen: {title}',
  'help.video.loading': 'Wird von fluideq.com geladen…',
  'help.video.failed':
    'Das Video konnte nicht geladen werden. Es wird von fluideq.com abgespielt und braucht deshalb eine Internetverbindung.',
  'help.video.retry': 'Erneut versuchen',

  'help.window.title': 'Rund ums Fenster',
  'help.window.intro':
    'Über die Kopfzeile wechseln Sie zwischen den Seiten von FluidEQ, und sie zeigt den Klang in Echtzeit. Die linke Leiste enthält die Ein/Aus-Taste von FluidEQ, die Vorverstärkung und die Pegelanzeige; das Klangfenster rechts folgt Ihrem Ausgang und seinen Profilen.',
  'help.window.steps':
    'Öffnen Sie eine Seite über die Kopfleiste: Plus, Audio teilen, Mikrofon, Gaming-Labor, EQ, DSP, Bibliothek, Karaoke, Online-Medien.\nDrücken Sie die Ein/Aus-Taste oben in der linken Leiste, um FluidEQ einzuschalten, und lassen Sie Automatisch normalisieren eingeschaltet, damit keine Anhebung übersteuern kann.\nDrücken Sie auf die Pegelanzeige für ihren nächsten Stil; mit Strg geht es einen zurück.\nSchieben Sie im Menü ≡ die Helligkeit beliebig zwischen ganz dunkel und ganz weiß, und geben Sie dem Farbton eine zweite Farbe, um Bänder, Titel und leuchtende Bedienelemente in einem Verlauf zwischen beiden zu zeichnen.\nÖffnen Sie für einen Schalter aus anderen Apps ≡ → Ein/Aus-Taste und wählen Sie eine Tastenkombination. Anfangs ist keine belegt; der Hinweis über anderen Fenstern bestätigt Ein oder Aus.\nEin Rechtsklick in ein Textfeld bietet Ausschneiden, Kopieren, Einfügen und Alles auswählen. Die Suche ignoriert Groß- und Kleinschreibung, Akzente, Leer- und Satzzeichen: kpop findet K-pop.\nDrücken Sie den Namen des Presets über dem Audiosignal, um ein anderes zu wählen; Zuletzt verwendet zeigt auch den Klang, den ein Song oder ein Album mitgebracht hat.\nZoom in der Spalte Aussehen des Menüs ≡ stellt alles auf 75 %, 100 %, 125 % oder 150 %, und Strg mit +, − oder 0 geht dieselben vier Stufen durch. Auf einem Bildschirm schmaler als 2K zeichnet FluidEQ seine Regler ohnehin kleiner, damit bei 100 % ebenso viel hineinpasst.\nIn der Spalte Funktionen des Menüs ≡ schalten Sie die Teile von FluidEQ aus, die Sie nicht nutzen: DSP, Mikrofon, Gaming-Labor, Bibliothek, Karaoke, Online-Medien oder Audio teilen. Ausgeschaltet verlässt ein Teil die Kopfleiste und läuft nicht mehr, sofort und ohne Neustart, und seine Einstellungen warten auf Sie. Alles, Klang und Player, Nur Klangbearbeitung und Nur Kopfhörer-EQ schalten mehrere auf einmal; EQ, Audio-Engine und Plus sind immer an.\nLegen Sie FluidEQ weg, und der Klang läuft weiter: Minimiert oder im Infobereich gibt sein Fenster den Speicher zurück, während Systemklang und Bibliothek spielen. Bei einem Video oder einem Karaoke-Titel fragt es auf dem Desktop, ob er weiterlaufen soll; unter ≡-Menü → Außer Sicht bleibt Ihre Antwort, oder es fragt jedes Mal.',
  'help.window.tip':
    'Hilfe öffnet dieses Handbuch, Neuerungen, die Audioreparatur und Problem melden. Das Menü ≡ daneben hat drei Spalten. Links: die Karte der Engine, Audioprobleme beheben, Windows-Audio neu starten, die Ein/Aus-Taste, der Import von EQ-Einstellungen oder einer Impulsantwort, Prozesse, wo Sie sehen, was jeder Teil von FluidEQ gerade nutzt, Alle Einstellungen zurücksetzen, die Animationen, Mit Windows starten (FluidEQ startet dann im Infobereich und formt Ihren Klang, ohne ein Fenster zu öffnen) und die Sprache. Dann Aussehen, was das Fenster trägt, jeder Teil mit seinem Bild: das Fensterthema mit Helligkeit und Farbton darunter (die zwei Farbfelder des Farbtons sind die Farbe des Fensters und eine zweite für einen Verlauf), der DSP-Skin, der Diagrammstil, die obere Welle, die Pegelanzeige, die Schieberegler mit ihrer Größe und die Drehregler. Drücken Sie einen Teil, um in Plus einen anderen zu wählen, oder sein ×, um ihn abzulegen. Darunter App-Symbol einfärben (anfangs aus; färbt die Symbole in Taskleiste, Infobereich und dessen Menü in den Farben des Fensters) und Zoom. FluidEQ startet im Thema Gebläuter Stahl, das mitgeliefert wird: Sein × gibt Ihnen für immer das schlichte Fenster, und Alle Einstellungen zurücksetzen legt es wieder an. Zuletzt Funktionen, die Teile von FluidEQ, die laufen. Hinweise stapeln sich unten rechts im Fenster. Mit dem Schalter nach den Menüs wechselt das Fenster in die Ansicht Kompakter Player. Beim größten Zoom wandern Tabs, die nicht mehr passen, oben ins Menü ≡, die am wenigsten genutzten zuerst. Vom 1. Dezember bis zum 6. Januar hängt „Gebläuter Stahl“ Lichter an das Diagramm, und das Tier trägt eine Mütze; Saisonschmuck im Menü ≡ nimmt beides ab.',
  'help.window.keywords':
    'oberfläche, benutzeroberfläche, übersicht, menüleiste, titelleiste, obere leiste, symbolleiste, seitenleiste, tabs, reiter, registerkarten, navigation, layout, untere leiste, pegelmesser, VU-meter, farbton, farbe, zweite farbe, farbverlauf, verlauf, tint, colour, color, second colour, gradient, preamp, headroom, einschalten, ausschalten, design, theme, dunkles design, helles design, dunkelmodus, dunkler modus, dark mode, nachtmodus, heller modus, light mode, sprache, sprache ändern, mit windows starten, autostart, automatisch starten, beim hochfahren, suche, suchen, großschreibung, kleinschreibung, akzente, leerzeichen, satzzeichen, search, accents, spaces, punctuation, case insensitive, ein/aus-taste, power, helligkeit, weißes fenster, rechtsklick, kontextmenü, ausschneiden, kopieren, einfügen, hinweise, mikrofon, zoom, größe, größer, kleiner, skalierung, funktionen, ausschalten, abschalten, deaktivieren, tabs ausblenden, aussehen, ablegen, fensterthema, standardthema, gebläuter stahl, schlichtes fenster, außer sicht, minimieren, infobereich, speicher, arbeitsspeicher, ram, hintergrund, weiterspielen, fenster schließen',
  'help.window.headerLeftCaption': 'Die Kopfzeile bis zum Signal',
  'help.window.headerRightCaption': 'Die Kopfzeile nach dem Signal',
  'help.window.railCaption': 'Die linke Leiste',
  'help.window.featuresCaption': 'Funktionen, im Menü ≡',
  'help.window.featuresPresetsName': 'Vorgaben',
  'help.window.featuresPresets':
    'Alles, Klang und Player, Nur Klangbearbeitung oder Nur Kopfhörer-EQ stellt alle Schalter auf einmal. Eigene Auswahl leuchtet, wenn die Schalter zu keiner davon passen.',
  'help.window.featuresPartName': 'Ein Teil',
  'help.window.featuresPart':
    'Schaltet einen Teil ein oder aus, sofort und ohne Neustart. Ausgeschaltet verlässt sein Tab die Kopfleiste, nichts davon läuft, und seine Einstellungen warten auf ihn. Zeigen Sie darauf, um zu lesen, was stoppt.',
  'help.window.featuresFixed':
    'EQ und Audio-Engine gehen nie aus, und Plus auch nicht.',
  'help.window.media':
    'YouTube, YouTube Music, Bandcamp, Twitch und Suno, in FluidEQ abgespielt und von Ihrem EQ geformt.',
  'help.window.share':
    'Sendet den Klang dieses Computers an einen anderen oder spielt den eines anderen hier ab.',
  'help.window.mic':
    'Ihre Mikrofone, jedes mit einem eigenen Stimmklang, den jede App hört.',
  'help.window.gaming':
    'Ihre Spiele, jedes mit einem eigenen Klang, für dieses Spiel abgestimmt.',
  'help.window.eq':
    'Ihre Bänder, Presets, Kopfhörerkorrektur und die Config der Engine.',
  'help.window.waveName': 'Audiosignal',
  'help.window.wave':
    'Was gerade läuft, in Echtzeit, mit dem Spitzenpegel; ausblenden lässt sie sich im Menü „Ansicht“ des Graphen.',
  'help.window.dsp':
    'Das Effekt-Rack: Presets, der Raum und jede Stufe der Kette.',
  'help.window.library': 'Ihre Musikdateien, Alben und die Warteschlange.',
  'help.window.karaoke':
    'Singen Sie mit und machen Sie aus Ihren eigenen Liedern Karaoke.',
  'help.window.plus':
    'Szenen und ihr Studio, Looks für FluidEQ selbst, das Plus-Abo und die dynamische Beleuchtung.',
  'help.window.support':
    'Fluid, das Maskottchen von FluidEQ. Ein Klick öffnet die Notiz des Entwicklers mit den Möglichkeiten, die Arbeit zu unterstützen. Jede Möglichkeit hat einen QR-Code, den ein Handy lesen kann, und FluidEQ teilen erstellt eine Karte mit einem Code zur Unterstützerseite.',
  'help.window.help':
    'Dieser Leitfaden, Neuigkeiten, Vollständige Versionshinweise, Forum, die Audio-Fehlerbehebung, Problem melden, Projekt unterstützen und Über FluidEQ. Die vollständigen Hinweise öffnen sich direkt. Über FluidEQ bietet Sprunglinks zu seinen Abschnitten und, wenn der Unterstützungslink verfügbar ist, eine Buy-Me-a-Coffee-Karte mit QR-Code.',
  'help.window.actions':
    'Drei Spalten. Befehle und Verhalten: die Engine, Audioprobleme beheben, Windows-Audio neu starten, die Ein/Aus-Taste (ein Kürzel, das die ganze Verarbeitung von FluidEQ aus- und einschaltet, während eine andere App vorne ist; anfangs keines, und eine Karte über Ihren anderen Fenstern bestätigt jeden Wechsel), der Import von EQ-Einstellungen oder einer Impulsantwort, Prozesse, Alle Einstellungen zurücksetzen, die Animationen, Mit Windows starten und die Sprache. Aussehen: jeder Teil, den das Fenster trägt, mit seinem Bild, um in Plus einen anderen zu wählen oder ihn abzulegen; Helligkeit, Farbton und seine zweite Farbe, App-Symbol einfärben und Zoom. Funktionen: die Teile von FluidEQ, die laufen.',
  'help.window.systemEq':
    'Die Ein/Aus-Taste von FluidEQ: schaltet die Verarbeitung für alles, was der PC abspielt, ein oder aus. Die Zeile darunter nennt die Engine; sie wird rot, wenn die Engine den Ausgang, den Sie hören, nicht erreicht, und ein Druck fragt dann nach der Engine.',
  'help.window.preamp':
    'Senkt den Pegel vor dem EQ, damit Anhebungen Spielraum haben. Solange Automatisch normalisieren sie hält, steht dort AUTO; ist es aus, drehen Sie den Regler oder drücken auf die Zahl, um einen Pegel einzutippen. Strg+Klick setzt sie auf 0 dB zurück.',
  'help.window.autoNormalize':
    'Hält die Vorverstärkung gerade so niedrig, dass nichts, was Sie anheben, übersteuern kann.',
  'help.window.responseGraph':
    'Blendet den Frequenzgang auf der geöffneten Seite ein oder aus. Unter jeder Seite außer EQ öffnen die Reiter am oberen Rand der Grafik Ihr EQ, Preset und Klang an ihrer Stelle.',
  'help.window.meterName': 'Pegelanzeige',
  'help.window.meter':
    'Der Ausgangspegel, links und rechts, in echten Dezibel, darunter zwei Zahlen: die Spitze und der RMS, so laut wie man es hört; der helle Teil des Balkens reicht vom einen zum anderen. Drücken Sie darauf für den nächsten Stil; mit Strg geht es einen zurück.',
  'help.player.title': 'Kompakter Player',
  'help.player.intro':
    'Mit einem Schalter wechselt das Fenster von FluidEQ in die Ansicht Kompakter Player: eine schmale Spalte, oben eine Szene oder ein Stil mit dem Song darauf und der Wiedergabesteuerung darunter, dann Sound, Ihr Equalizer, dann „Als Nächstes“ und Ihre Playlists. Was gerade läuft, läuft weiter, und derselbe Schalter bringt die vollständige App auf der Seite zurück, die Sie verlassen haben.',
  'help.player.steps':
    'Drücken Sie in der Titelleiste neben Hilfe den Schalter Kompakter Player. Im Player holt derselbe Schalter die vollständige App zurück.\nKlappen Sie Sound oder „Als Nächstes“ und Playlists bis auf die Kopfzeile ein, und das Bild bekommt den Platz; ein Klick auf die Kopfzeile öffnet den Bereich wieder. Ziehen Sie den oberen oder unteren Rand des Players, um ihn höher oder niedriger zu machen.\nEin Klick auf den Namen des Looks neben Zufallswiedergabe und Wiederholen zeigt alle Stile und Szenen zur Auswahl.\nWählen Sie im Menü des FluidEQ-Logos Auf eine Zeile einklappen, um den Player auf eine Zeile zu verkleinern; das Logo klappt ihn wieder aus.\nStellen Sie im selben Menü die eigene Helligkeit des Players ein, die Transparenz über einer Szene oder den Farbton des Fensters über einem Standardstil, und das Tageslicht einer Szene. Immer im Vordergrund, dort oder in der Kopfzeile, hält ihn über anderen Fenstern.\nLegen Sie Musikdateien irgendwo auf dem Player ab: Die Dateien kommen in die Bibliothek und ans Ende von „Als Nächstes“ – oder, über der Liste abgelegt, genau an diese Stelle.\nUnter Klang schaltet die Ein/Aus-Taste Ihren EQ ein oder aus, und daneben stehen Ihr EQ, das Preset und Klang in einer Zeile, wie auf der EQ-Seite: Ihr EQ und Klang öffnen die Bänder oder die Regler für Bässe, Mitten, Höhen und Neigung. Die Zeile darunter hat die Werkzeuge der EQ-Seite als Symbole, dann die Kurven, den EQ-Modus und ganz rechts Auto-EQ; ihre Menüs öffnen sich über dem Player, und sie bearbeiten dieselbe Ausgabe wie das große Fenster. Was zu einer Seite führt, etwa das Preset, das Auto-EQ nennt, öffnet das große Fenster auf dieser Seite. Szenen erkunden öffnet die Galerie im großen Fenster, und Auto in der Leiste der Darstellungsauswahl wechselt die Szenen auch im Kompaktplayer von selbst.\nEin Rechtsklick auf einen Song in Als Nächstes öffnet sein Menü, auf eine Playlist ihres: abspielen, zu Als Nächstes hinzufügen, umbenennen oder löschen.\nÜber einer Szene zeigt die Raster-Taste oder Strg+G das Raster des Diagramms auf dem Bild, und Unschärfe im Menü des Zeichens macht weicher, was hinter den Tasten liegt.',
  'help.player.tip':
    'Die Lautstärke des Players ist die Ihres Computers, dieselbe wie in Windows, und regelt daher den Pegel von allem, was der Computer abspielt. Landet der Player außerhalb des Bildschirms, klicken Sie im Infobereich der Taskleiste mit der rechten Maustaste auf FluidEQ und wählen Sie Fenster wiederherstellen. Während der Spielklang aktiv ist, zeigt die Spieltaste nur den Spielnamen, damit sie in den Kompaktspieler passt.',
  'help.player.keywords':
    'mini player, miniplayer, mini-player, kleiner player, kompakt, kompaktmodus, kompakte ansicht, winamp, amp, player-modus, immer im vordergrund, immer oben, always on top, anheften, pin, einklappen, zusammenklappen, eine zeile, warteschlange, als nächstes, dateien ablegen, drag and drop, design, theme, helles design, dunkles design, dark mode, dunkelmodus, light mode, kleines fenster, schwebender player, lautstärke',
  'help.player.topCaption': 'Der obere Teil: der Song und wie er läuft',
  'help.player.eqCaption': 'Sound, Ihr Equalizer',
  'help.player.queueCaption': 'Als Nächstes',
  'help.player.menuCaption': 'Das Player-Menü',
  'help.player.foldedCaption': 'Auf eine Zeile eingeklappt',
  'help.player.menu':
    'Zurück zur vollständigen App oder zu einer ihrer Seiten; die eigene Helligkeit des Players, Transparenz oder Farbton, über einer Szene ihre Unschärfe und ihr Tageslicht, und App-Symbol einfärben; Immer im Vordergrund, Auf eine Zeile einklappen und Tier zeigen.',
  'help.player.pin': 'Hält den Player über allen anderen Fenstern.',
  'help.player.switch':
    'Zurück zur vollständigen App, auf der Seite, die Sie verlassen haben.',
  'help.player.clock':
    'Gespielte Zeit. Klicken Sie darauf, um die verbleibende Zeit zu sehen.',
  'help.player.level':
    'Der Pegel des Klangs, der FluidEQ verlässt, in Dezibel.',
  'help.player.volume':
    'Die Lautstärke Ihres Computers, dieselbe wie in Windows; sie regelt den Pegel von allem, was der Computer abspielt.',
  'help.player.seek':
    'Wo der Song gerade steht, über seiner eigenen Welle, wenn die Bibliothek ihn spielt. Ziehen Sie, um zu springen.',
  'help.player.playingName': 'Wiedergabesteuerung',
  'help.player.playing':
    'Vorheriger Titel, fünf Sekunden zurück, Wiedergabe oder Pause, fünf Sekunden vor, Nächster Titel und Stopp.',
  'help.player.orderName': 'Zufallswiedergabe und Wiederholen',
  'help.player.order':
    'Mischt „Als Nächstes“ und wiederholt nichts, alles oder diesen Song.',
  'help.player.lookName': 'Look',
  'help.player.look':
    'Der Stil oder die Szene im Player. Klicken Sie darauf, um aus allen zu wählen.',
  'help.player.bands':
    'Ziehen Sie ein Band nach oben oder unten, um es anzuheben oder abzusenken. Seine Frequenz steht darunter.',
  'help.player.tone':
    'Ihr EQ zeigt jedes Band, Klang die Regler Bass, Mitten, Höhen und Neigung. Jeder Reiter zeigt, was er gerade enthält.',
  'help.player.upNext':
    '„Als Nächstes“ und Playlists, jeweils mit ihrer Anzahl, und die Zeit, die in der Warteschlange noch bleibt.',
  'help.player.songsName': 'Die Songs',
  'help.player.songs':
    'Was als Nächstes läuft. Klicken Sie auf einen Song, um ihn abzuspielen, ziehen Sie ihn, um ihn zu verschieben, oder legen Sie Musikdateien hier ab, um sie an dieser Stelle einzufügen.',
  'help.player.openIn': 'Öffnet die vollständige App auf einer ihrer Seiten.',
  'help.player.theme':
    'Die eigene Helligkeit des Players, unabhängig von der vollständigen App; Transparenz über einer Szene oder der Farbton des Fensters über einem Standardstil; Unschärfe und Tageslicht einer Szene; und App-Symbol einfärben, anfangs aus, für das Symbol in der Taskleiste, im Infobereich und in dessen Menü in den Farben des Fensters.',
  'help.player.fold': 'Klappt den Player auf eine Zeile ein.',
  'help.player.unfold':
    'Klappt den Player wieder aus. Der Pfeil am anderen Ende tut das auch.',
  'help.player.foldedPlaying': 'Wiedergabe oder Pause.',
  'help.player.sourceName': 'Quelle',
  'help.player.source':
    'Woher der Song kommt: Bibliothek, Online-Medien, Karaoke, ein anderer Computer oder ein anderes Programm auf diesem PC. Ein Klick darauf öffnet diese Seite in der vollständigen App.',
  'help.player.heart':
    'Fügt einen Song aus der Bibliothek zu Ihren Favoriten hinzu oder entfernt ihn wieder.',
  'help.player.soundFold':
    'Klappt die Klangregler bis auf diese Zeile ein, in der Ihr EQ, Klang, Preset und der Schalter griffbereit bleiben, und öffnet sie wieder.',
  'help.player.mode':
    'Öffnet den EQ-Modus: wie stark Ihr EQ und die Kurven wirken, ihr Band-Q, ihre Phase und ihre Höhen.',
  'help.player.save': 'Speichert „Als Nächstes“ als eigene Playlist.',
  'help.player.queueFold':
    'Klappt „Als Nächstes“ und Playlists bis auf ihre Reiter ein, und das Bild bekommt den Platz.',
  'help.player.remove':
    'Nimmt einen Song, der noch nicht gelaufen ist, aus „Als Nächstes“ heraus.',
  'help.player.output':
    'Wohin der Klang geht: die Ausgabe, über die Windows abspielt.',
  'help.player.engineName': 'Engine',
  'help.player.engine':
    'Welche Engine den Klang formt; sie leuchtet, solange FluidEQ eingeschaltet ist.',

  'help.requirements.title': 'Was Ihr PC braucht',
  'help.requirements.intro':
    'FluidEQ läuft auf jedem Windows-PC der letzten zehn Jahre. Zwei Teile verlangen mehr als der Rest: die Szenen zeichnen auf der Grafikkarte, und die Karaoke-KI lädt ihre Modelle beim ersten Mal herunter.',
  'help.requirements.steps':
    'Prüfen Sie Ihr Windows: Windows 10 Version 1803 oder neuer oder Windows 11, 64 Bit, 4 GB Arbeitsspeicher und rund 600 MB Festplatte. Damit alles verarbeitet wird, was der PC abspielt, braucht es die FluidEQ-Engine oder Equalizer APO; Windows fragt einmal nach der Erlaubnis, während sie installiert wird.\nSzenen abspielen: jede Grafikkarte oder integrierte Grafik ab 2013. Bei 1080p genügt die integrierte Grafik; für 4K ist eine eigene Karte besser. Auf einem PC mit zwei Grafikkarten zeichnen Szenen auf der schnellen. Ist die Karte ausgelastet, zeichnet FluidEQ die Szene kleiner und gibt die Szenen frei, die Sie nicht sehen.\nProbieren Sie das Karaoke mit KI: Das Trennen der Stimme lädt beim ersten Mal ein Modell von 713 MB, das Tonhöhenmodell kommt mit etwa 360 MB dazu und die Rauschentfernung mit 11 MB. Mit einer Grafikkarte mit DirectX 12 ist ein vierminütiges Lied in etwa einer halben Minute getrennt; allein mit dem Prozessor dauert es rund vier Minuten. Halten Sie währenddessen 2 GB Arbeitsspeicher frei.\nStreben Sie das an, wenn es geht: Windows 11, 8 GB Arbeitsspeicher, Grafik ab 2018 und 3 GB freier Speicher, wenn Sie die KI-Funktionen nutzen.',
  'help.requirements.tip':
    'Alles außer den KI-Modellen steckt im Installationsprogramm, und die Modelle laden erst beim ersten Einsatz der Funktion. Prozesse im Aktionsmenü zeigt, was jeder Teil von FluidEQ auf Ihrem Rechner gerade benutzt. Ziehen Sie die Linie am Ende einer Spaltenüberschrift, um die Breite zu ändern; ein Doppelklick stellt sie wieder her.',
  'help.requirements.keywords':
    'systemanforderungen, systemvoraussetzungen, mindestanforderungen, anforderungen, voraussetzungen, empfohlen, hardware, specs, GPU, onboard-grafik, CPU, RAM, speicherplatz, laptop, notebook, leistung, performance, langsam, ruckelt, lag, kompatibilität, kompatibel, macOS, Linux',

  'help.engine.title': 'Die FluidEQ-Engine',
  'help.engine.intro':
    'FluidEQ verarbeitet Ihren Ton mit seiner eigenen Engine oder mit Equalizer APO. Die FluidEQ-Engine läuft im Audiodienst von Windows nach den Effekten Ihrer Soundkarte, wendet Ihren EQ und das DSP-Rack auf alles an, was der PC abspielt, und zieht sich zurück, sobald FluidEQ geschlossen wird.',
  'help.engine.steps':
    'Öffnen Sie das Aktionsmenü (≡) und wählen Sie oben die Engine-Karte.\nWählen Sie FluidEQ-Engine und drücken Sie Übernehmen. Windows fragt um Erlaubnis, und der Ton setzt ein paar Sekunden aus, während Windows-Audio neu startet.\nZeigt ein Ausgang AUS, drücken Sie in seinem Hinweis Aktivieren. Meldet ein Hinweis, dass die Engine nicht läuft, drücken Sie Windows-Audio neu starten.',
  'help.engine.tip':
    'Equalizer APO bleibt für eigene APO-Befehle, Peace und VST-Plugins verfügbar. Bringt ein Update eine neuere Engine mit, bietet ein Hinweis Audio-Engine aktualisieren an. Beenden Sie FluidEQ über den Infobereich, schaltet das den EQ auf jedem Ausgang aus.',
  'help.engine.keywords':
    'audio-engine, engine wechseln, audiotreiber, treiber, systemweit, alle programme, Spotify, Discord, browser, einschalten, administrator, adminrechte, UAC, berechtigung, engine installieren',
  'help.engine.fluid':
    'Empfohlen. Die Effekte Ihrer Soundkarte laufen weiter, und EQ und DSP-Rack erreichen jede App.',
  'help.engine.apo':
    'Führt eigene APO-Befehle, Peace und VST-Plugins aus. Das DSP-Rack bleibt bei der Wiedergabe aus der Bibliothek.',
  'help.engine.apply':
    'Wechselt die Engine. Windows fragt einmal nach, und Audio startet neu, was ein paar Sekunden dauert.',
  'help.engine.nowName': 'Die aktuelle Engine',
  'help.engine.now':
    'Welche Engine Ihren Klang gerade spielt; Übernehmen bleibt aus, bis Sie die andere wählen.',

  'help.eq.title': 'Formen Sie Ihren Klang mit EQ',
  'help.eq.intro':
    'Ihr EQ sind die Bänder, die Sie selbst formen. Die Frequenz wählt, wo ein Band wirkt, die Verstärkung hebt an oder senkt ab, und Q bestimmt die Breite: Je höher Q, desto schmaler. Unter dem Graphen teilen sich drei Reiter die Seite: Ihr EQ, Preset und Klang, jeder eine eigene Ebene. Beginnen Sie mit kleinen, breiten Änderungen und vergleichen Sie oft. Ein kleines Licht neben dem Namen eines Tabs zeigt, dass diese Ebene Ihren Klang gerade verändert.',
  'help.eq.steps':
    'Öffnen Sie EQ → Bänder. Ihr EQ enthält Ihre Bänder; Preset legt einen fertigen Klang darunter, und Neues Preset macht ein eigenes; Klang hat Tiefensperre, Höhensperre, Bass, Mitten, Höhen und Neigung, als eigene Linie gezeichnet.\nZiehen Sie den Regler eines Bands oder seinen Punkt im Graphen, um anzuheben oder abzusenken; die Kurve folgt beim Ziehen. Klicken Sie auf die Frequenz eines Bands oder seinen Punkt, um es auszuwählen. Strg+Mausrad über einem Band ändert sein Q. Zwei Griffe neben dem gewählten Punkt stellen ein, wie breit sein Band ist, also sein Q, und ein Doppelklick stellt es zurück: Es gibt sie ohne Thema, in Gebläuter Stahl und in den Themen, die sie zeichnen.\nHalten Sie bei ausgewähltem Band die Umschalttaste, und daneben erscheint sein Popover: Filter, die Regler für Frequenz, Verstärkung und Q, Aktiv und der Papierkorb. Umschalt+Tab und Umschalt+← → gehen zum vorigen oder nächsten Band; Esc oder × schließt es.\nAlles geht auch per Tastatur: Mit Tab gelangen Sie zu einem Regler, einem Drehregler oder einem Punkt im Graphen, die Pfeiltasten verstellen ihn; Bild auf und Bild ab machen größere Schritte.\nMit Rechtsklick auf ein Band setzen Sie es zurück, schalten es aus, löschen es (mit einem zweiten Druck), fügen daneben ein Band hinzu oder wählen Links + rechts: ein Band je Ohr auf derselben Frequenz, die Kurve des linken Ohrs durchgezogen, die des rechten gestrichelt. Beide Ohren fügt sie wieder zusammen.\nWählen Sie mehrere Bänder mit Strg oder Umschalt oder ziehen Sie einen Rahmen darum, um sie gemeinsam zu bewegen; Strg+A im Graphen wählt alle Bänder.\nEQ speichern bewahrt, was spielt, als gespeicherten EQ, den Sie wieder anwenden, aktualisieren oder verwalten können. Zurücksetzen stellt jede Verstärkung auf 0 dB und behält Ihre Bänder; es fragt vorher.\nEin eigenes Preset (Preset → Neues Preset) beginnt seine Kurve bei einem Preset oder flach; Sie formen seine Kurve und sein Rack auf der DSP-Seite, wo es auf der Kurve unter einer violetten Leiste mit „Preset speichern“ und „Verwerfen“ öffnet; ist DSP ausgeschaltet, öffnet die Kurve direkt im Reiter Preset unter derselben Leiste. Wählen Sie ein anderes Preset oder öffnen Sie eine andere Seite, bleibt die ungespeicherte Kurve erhalten, auf einer Leiste mit „Zurück dazu“, „Preset speichern“ und „Verwerfen“, und sie ist auch nach dem Schließen von FluidEQ noch da. Das Teilen-Menü seiner Karte teilt es mit „Mit der Community teilen…“, macht mit „Teilen-Link kopieren“ einen kurzen Link, der es auf fluideq.com und in FluidEQ öffnet, und schreibt es mit „Exportieren…“ als Datei oder Equalizer-APO-Kurve; Importieren im Reiter Preset liest einen eingefügten Beitrag, einen Link oder eine Datei. Ein geteiltes Preset zeigt seine Bewertungen in seinen Notizen im Reiter Preset: „Bewerten“ gibt ihm ein bis fünf Sterne und ein paar Worte, und „Melden“ schickt eines, das gegen die Regeln verstößt, an den Macher von FluidEQ.',
  'help.eq.tip':
    'Kurven listet, was diesen Ausgang außer Ihren Bändern formt, jedes mit eigener Stärke und ×. Der Spielmodus neben dem Namen der Engine über dem Graphen verringert die Verzögerung, die FluidEQ hinzufügt, für Spiele und Anrufe; Gaming-Presets schalten ihn ein. Ist der EQ über seinen Chip ausgeschaltet, sind seine Bänder abgeblendet und lassen sich nicht versehentlich ändern; der Reiter Klang funktioniert weiter.',
  'help.eq.keywords':
    'equalizer, Q-faktor, parametrischer EQ, grafischer EQ, EQ-einstellungen, klangeinstellungen, klangregelung, klang einstellen, klang anpassen, klang verbessern, sound, bassboost, anheben, absenken, verstärken, bandbreite, hochpass, tiefpass, lowcut, kuhschwanz, notch, schieberegler, frequenzen, voreinstellungen, latenz, beschriftungen, bandbeschriftungen, EQ-beschriftungen, labels, werte anzeigen, tastatur, pfeiltasten, tastenbedienung, barrierefreiheit, bildschirmleser, screenreader, linkes Ohr, rechtes Ohr, jedes Ohr, pro Ohr, links und rechts, Stereo-EQ, Band löschen, Band entfernen, popover, umschalt, eq speichern, gespeicherte eqs, ihr eq, reiter preset, klang, neues preset, eigenes preset, exportieren, importieren, neigung, tilt, warm, wärmer, hell, heller, klangbalance',
  'help.eq.rowCaption': 'Die Reiter unter dem Graphen, auf Ihr EQ',
  'help.eq.tabBands': 'Ihre eigenen Bänder, und wie viele es sind.',
  'help.eq.tabPreset':
    'Das Preset unter Ihren Bändern, und die Presets zur Auswahl: nach Genre, nach Verwendung und Ihre eigenen.',
  'help.eq.tabTone':
    'Tiefensperre, Höhensperre, Bass, Mitten, Höhen und Neigung: schneller Klang, der Ihre Bänder lässt, wie sie sind.',
  'help.eq.bandsCaption': 'Ihre Bänder',
  'help.eq.bandCaption':
    'Das Popover eines Bands, solange Umschalt gehalten wird',
  'help.eq.gameMode':
    'Verkürzt für Spiele und Anrufe die Verzögerung durch FluidEQ. Gaming-Presets schalten ihn ein.',
  'help.eq.layers':
    'Was diesen Ausgang sonst noch formt — ein Preset, eine Kopfhörer-Korrektur, die Smart-Korrektur, eine Faltung —, jedes mit Stärke, Schalter und ×.',
  'help.eq.bandName': 'Ein Band',
  'help.eq.band':
    'Ziehen Sie den Regler, um anzuheben oder abzusenken, oder verstellen Sie ihn mit den Pfeiltasten. Strg+Mausrad darüber ändert sein Q.',
  'help.eq.caption':
    'Klicken Sie darauf, um das Band auszuwählen. Strg+Klick oder Doppelklick setzt es auf die Frequenz der Anordnung zurück.',
  'help.eq.gainCaption': 'Die Verstärkung des Bands, in dB.',
  'help.eq.scaleName': 'dB-Skala',
  'help.eq.scale':
    'Von +20 bis −20 dB neben den Reglern, 0 dB markiert, wie ein Mischpult sie neben seine Fader druckt.',
  'help.eq.stepName': 'Voriges und nächstes Band',
  'help.eq.step':
    '‹ und › bringen das Popover zum Band darunter oder darüber, wie Umschalt+Tab und Tab darin.',
  'help.eq.close':
    'Schließt das Popover und lässt das Band ausgewählt. Loslassen von Umschalt bewirkt dasselbe.',
  'help.eq.filter': 'Seine Form: Glocke, Kuhschwanz, Kerbe oder Pass-Filter.',
  'help.eq.voicing':
    'Eine fertige Kette für den Klang, etwa Musik oder ein Genre. Keine lässt nur Ihre Bänder übrig.',
  'help.eq.smart':
    'Auto-EQ: der gespeicherte Klang jedes Songs, der Klang seines Albums aus der Bibliothek und darüber die Smart-Korrektur.',
  'help.eq.clear':
    'Stellt jede Verstärkung auf 0 dB und behält Ihre Bänder. Fragt vorher.',
  'help.eq.loadEq':
    'Der aufgelegte gespeicherte EQ, mit Namen. Öffnet Ihre gespeicherten EQs, um einen zu laden, setzt den aufgelegten auf die gespeicherte Fassung zurück oder öffnet alle zum Verwalten.',
  'help.eq.saveEq':
    'Speichert Ihre Änderungen im aufgelegten gespeicherten EQ, mit Rückgängig bis zur nächsten Änderung, oder speichert das Laufende als neuen EQ.',
  'help.eq.mode':
    'Wie stark Ihr EQ und die Kurven wirken, Band-Q, Phase, Höhen und Glättung; dort steht Normal, bis Sie etwas ändern. Ist die Karte EQ-Modus angeheftet, holt es die Karte in den Blick.',
  'help.eq.add':
    'Fügt neben dem ausgewählten ein Band hinzu, mit dem Q der vorhandenen Bänder.',
  'help.eq.layouts':
    'Wie viele Bänder: Anzahlen, die jedes Band mit einem Q beginnen, Ihre gespeicherten Banddesigns und das Zurücksetzen der Anordnung.',
  'help.eq.frequency': 'Wo das Band wirkt, von 1 Hz bis 20 kHz.',
  'help.eq.gain':
    'Wie stark es anhebt oder absenkt. Strg+Klick setzt es auf 0 dB zurück.',
  'help.eq.q':
    'Wie breit es ist: höher ist schmaler. Strg+Klick setzt es auf das Q der Anordnung zurück.',
  'help.eq.delete':
    'Einmal drücken macht ihn scharf, ein zweites Mal löscht das Band; das × daneben nimmt es zurück.',
  'help.eq.menuDelete':
    'Wird rot und verlangt einen zweiten Druck, bevor es das Band löscht.',
  'help.eq.ears':
    'Ein Band je Ohr auf derselben Frequenz, getrennt verstellbar; Beide Ohren fügt sie wieder zusammen.',
  'help.eq.menuCaption': 'Das Rechtsklickmenü eines Bands',
  'help.eq.reset': 'Verstärkung zurück auf 0 dB und Q zurück auf 2.',
  'help.eq.disable':
    'Nimmt das Band aus dem Klang und behält seine Einstellungen.',
  'help.eq.addLeft':
    'Fügt ein Band auf halbem Weg zum tieferen Nachbarn hinzu.',
  'help.eq.addRight':
    'Fügt ein Band auf halbem Weg zum höheren Nachbarn hinzu.',
  'help.eq.presetCaption': 'Der Preset-Tab, bei Genre',
  'help.eq.presetGroups':
    'Eigene, wo Neues Preset steht, Ihre Favoriten, die klassischen Presets und jedes Genre, jeweils mit der Anzahl.',
  'help.eq.presetPeople':
    'Presets, die Mitglieder im Forum teilen: Empfohlen, die der Macher von FluidEQ auswählt, und Community, alle, nach Beliebt, Neu oder Diese Woche. Probieren Sie eines aus, bevor Sie es behalten.',
  'help.eq.presetTileName': 'Ein Preset',
  'help.eq.presetTile':
    'Drücken Sie es, um es abzuspielen; das laufende ist hervorgehoben. Unten verläuft seine Kurve, sein Stern legt es unter Favoriten ab, und sein Menü hat Kopie bearbeiten.',
  'help.eq.presetNotesName': 'Was es tut',
  'help.eq.presetNotes':
    'Das Preset unter dem Zeiger oder das laufende: seine Kurve, was sein Rack Stufe für Stufe tut, und bei einem Genre dessen Notizen und Aufnahmen, in denen man es hört.',
  'help.eq.presetSearch':
    'Findet ein Preset nach seinem Namen in allen Gruppen zugleich, Empfohlen und Community eingeschlossen.',
  'help.eq.presetNew':
    'Erstellt ein eigenes Preset, ausgehend von einem dieser oder von einer flachen Kurve.',
  'help.eq.toneCaption': 'Der Klang-Tab',
  'help.eq.toneDialsName': 'Bass, Mitten und Höhen',
  'help.eq.toneDials':
    'Unten, Mitte und oben, wie die Regler eines HiFi-Verstärkers: Kuhschwanzfilter bei 100 Hz und 10 kHz und eine breite Glocke bei 1 kHz, bis zu 16 dB in jede Richtung. Strg+Klick setzt einen Regler auf 0 zurück.',
  'help.eq.toneLineName': 'Die Klang-Linie',
  'help.eq.toneCurves':
    'Hier wird die Klang-Linie aus- und eingeschaltet, ohne die Regler zu verändern.',
  'help.eq.toneReset':
    'Setzt alle Regler und beide Sperren auf 0 zurück. Zurücksetzen bei Ihr EQ lässt den Klang, wie er ist.',

  'help.eqmode.title': 'EQ-Modus und Band-Designs',
  'help.eqmode.intro':
    'Der EQ-Modus ändert, wie Ihr Klang geformt wird, ohne etwas zu bearbeiten. Er ist ein Knopf in den Werkzeugen von Ihr EQ unter dem Graphen, und angeheftet ist er die erste Karte im Klangfenster, neben den Kurven, die er ändert. Er hat zwei Reiter: Ihr EQ umfasst Ihre Bänder, den Klang, Presets, den Treibertyp und die Smart-Korrektur; Korrekturen umfasst Kopfhörer-Korrekturen und importierte oder eigene Kurven. Banddesigns bewahren die Frequenzen und das Q einer Anordnung, die Ihnen gefällt, für jeden Ausgang.',
  'help.eqmode.steps':
    'Drücken Sie EQ-Modus in den Werkzeugen von Ihr EQ unter dem Graphen. Angeheftet erscheint die Karte im Klangfenster; sonst öffnet er sich als Menü über dem Graphen.\nWählen Sie den Reiter Ihr EQ oder Korrekturen und probieren Sie bei laufender Musik eine Stärke oder ein Band-Q. Mit der FluidEQ-Engine wählen Sie für jeden Reiter präzise oder klassische Höhen, und minimale oder lineare Phase, wo ein Reiter sie anbietet.\nAuf Korrekturen kann die Kurvenglättung abgetastete Kurven auf 1/12 oder 1/3 Oktave glätten; sie ist aus, bis Sie wählen. Zurücksetzen stellt alles auf Normal und die Glättung auf Aus.\nLieber ein Menü? Drücken Sie die Nadel auf der Karte: Der EQ-Modus öffnet sich dann als Menü über dem Graphen, und die Nadel in diesem Menü holt die Karte zurück.\nÖffnen Sie den Knopf für die Bandanzahl in den Werkzeugen von Ihr EQ. Wählen Sie 6, 10, 15, 20 oder 31 Bänder, oder drücken Sie Design speichern…, um die aktuelle Anordnung zu benennen.',
  'help.eqmode.tip':
    'Ein neues Layout beginnt jedes Band mit einem gemeinsamen Q, und ein hinzugefügtes Band übernimmt das Q der anderen. Ein Design speichert nur Frequenzen und Q: Wird eines geladen, beginnt jedes Band bei 0 dB. Lineare Phase fügt Verzögerung hinzu und kann vor harten Schlägen vorschwingen. Ein eingebautes Layout beginnt neu, wenn Sie es wählen: mit seinen eigenen Frequenzen und Q, jedes Band auf 0 dB und auf beiden Ohren.',
  'help.eqmode.keywords':
    'bandanzahl, bandlayout, 10-band-EQ, 31-band-EQ, grafischer EQ, intensität, linearphasig, minimalphasig, konstantes Q, proportionales Q, pre-ringing, Höhen, präzise, klassisch, stärke, glättung, kurvenglättung, band-design, anheften, stecknadel, pin, lösen, karte, seitenleiste, menü, tabs, ihr EQ, korrekturen, 1/12 oktave',
  'help.eqmode.modeCaption': 'Die Karte EQ-Modus',
  'help.eqmode.tabsName': 'Ihr EQ und Korrekturen',
  'help.eqmode.tabs': 'Zwei Tabs, jeder mit eigenen Einstellungen.',
  'help.eqmode.pin':
    'Legt diese Einstellungen wieder in ein Menü über dem Diagramm. Die Stecknadel des Menüs holt die Karte zurück.',
  'help.eqmode.strength':
    'Normal, Studio ×1.5 oder ×2. Jeder Tab behält seine eigene.',
  'help.eqmode.q':
    'Konstant behält jedes Q; Proportional und Asymmetrisch machen Bänder schmaler, je stärker sie werden. Unter Ihr EQ formt es nur Ihre eigenen Bänder, nie ein Preset oder eine Korrektur.',
  'help.eqmode.treble':
    'Präzise klingt wie gezeichnet, Klassisch wie in Equalizer APO. Nur mit der FluidEQ-Engine.',
  'help.eqmode.reset':
    'Alles zurück auf Normal und die Kurvenglättung zurück auf Aus.',
  'help.eqmode.designsCaption': 'Band-Designs',
  'help.eqmode.builtIn': 'Standard-Layouts mit 6, 10, 15, 20 oder 31 Bändern.',
  'help.eqmode.resetBands':
    'Setzt jedes Band auf Frequenz und Q seiner Anordnung zurück; die Verstärkungen bleiben.',
  'help.eqmode.saved':
    'Ein gespeichertes Design: Drücken lädt seine Frequenzen und Q, jedes Band bei 0 dB. Der Papierkorb daneben löscht es nach Rückfrage.',
  'help.eqmode.sampleDesign': 'Studiomonitore',
  'help.eqmode.save':
    'Benennt die aktuellen Frequenzen und das Q als Design, aufgeführt unter Meine Designs.',

  'help.games.title': 'Gaming-Labor',
  'help.games.intro':
    'Geben Sie jedem Spiel einen eigenen Klang. Ein Spiel geht von einem Gaming-Profil aus, das dafür gemacht ist, und bekommt eine eigene Kopie: Sie stimmen die Kopie im Gaming-Labor ab, das Profil ändert sich nie. Kommt das Spiel in den Vordergrund, schaltet FluidEQ seinen Klang ein und behält ihn, bis Sie das Spiel schließen, egal wohin Sie zwischendurch mit Alt+Tab wechseln. Dann kommt Ihr Musikklang zurück.',
  'help.games.steps':
    'Öffnen Sie das Gaming-Labor in der Titelleiste und klicken Sie auf „Spiel hinzufügen“. Wählen Sie eines aus Ihren Launchern, ein gerade offenes Programm oder suchen Sie nach seinem Programm. Es geht von dem Gaming-Profil aus, das dafür vorgeschlagen wird; ein anderes wählen Sie jederzeit in seiner Liste der Gaming-Profile. Die Liste bietet 32 Profile für bestimmte Titel, darunter Counter-Strike 2, Valorant und Fortnite, sowie 9 Spielarten.\nMit „Jetzt ausprobieren“ schalten Sie den Klang des Spiels ein. Wählen Sie links einen Teil – Filter Spiel, die Kurve oder eine andere Stufe, gruppiert wie auf der DSP-Seite – und stimmen Sie ihn gleich dort ab. Jede Änderung bleibt in der Kopie dieses Spiels. Solange der Klang des Spiels aus ist, ist kein Teil markiert, und ein Klick auf einen schaltet den Klang ein und öffnet ihn.\n„Als Profil speichern“ behält die Kopie als eines Ihrer eigenen Gaming-Profile für andere Spiele oder aktualisiert Ihres. „Bearbeiten“ öffnet eines Ihrer Profile oder eine Kopie eines fertigen Profils unter derselben violetten Leiste wie eine Preset-Kopie, mit „Profil speichern“ und „Verwerfen“. „Umbenennen“ benennt bei einem Ihrer Profile das Profil selbst um, „Teilen“ teilt es, und das Menü setzt die Kopie außerdem auf ihr Profil zurück oder löscht sie.\nÖffnen Sie Gaming-Profile für die von FluidEQ, Empfohlen (die FluidEQ auswählt) und Community (was Mitglieder teilen). „Auf … ausprobieren“ legt ein geteiltes Profil auf das laufende Spiel, mit einer Leiste über dem Labor: „Nutzen“ behält es als eines Ihrer Profile, „Ausprobieren beenden“ stellt das Spiel wieder her, wie es war. „Teilen“ zeigt jedes Ihrer Profile in der Community, postet es im Forum, kopiert einen Link oder exportiert eine Datei; „Importieren“ nimmt einen eingefügten Code oder eine Datei, und ein Link öffnet sich im Gaming-Labor.\nStarten Sie das Spiel. Eine Karte auf dem Desktop sagt, dass sein Klang an ist, und eine andere, dass Ihr Musikklang zurück ist, wenn Sie es schließen. Die Meldung nennt das geladene Profil und beim Zurückwechseln das wiederhergestellte Musikprofil.',
  'help.games.tip':
    'Solange der Klang eines Spiels an ist, zeigt die DSP-Seite Ihr Musik-Rack pausiert, mit einer Schaltfläche, um das Spiel abzustimmen, und die Profilliste ruht: Nichts, was Sie dort tun, kann Ihr Musikprofil mit dem Klang des Spiels überschreiben. Der Filter Spiel hebt leise Schritte und Nachladegeräusche an, während sie passieren, und rückt Stimmen nach vorn.',
  'help.games.list':
    'Ihre Spiele stehen links und scrollen für sich. Ziehen Sie den Rand der Leiste, um ihre Breite zu ändern. Die Nadel klappt sie auf die Spielsymbole ein, die sie über der Seite öffnen, solange der Zeiger darauf steht; ein weiterer Klick auf die Nadel hält sie offen. Breite und eingeklappter Zustand werden gespeichert.',
  'help.games.keywords':
    'games, zocken, spielprofil, pro app, automatisch umschalten, ego-shooter, FPS, schritte hören, footsteps, gamemode, game filter, dialogue, voices, ambience, environment, hooves, gaming-labor, gaming lab, gaming-profil, kopie, share, sharing, community, featured, copy link, import, export, try, gaming presets',
  'help.games.switch':
    'Lässt ein Spiel im Vordergrund seinen eigenen Klang einschalten. Aus: Ihre Spiele behalten Ihren Musikklang.',
  'help.games.add':
    'Fügt ein Spiel aus Steam, Epic, EA, GOG, Ubisoft, Battle.net oder Xbox hinzu oder ein beliebiges Programm, das gerade offen ist. FluidEQ, Windows-Explorer, bekannte System- und Launcher-Prozesse sowie Installationsprogramme für gemeinsame Laufzeitkomponenten werden ausgeschlossen.',
  'help.games.gameName': 'Ein Spiel',
  'help.games.game':
    'Ein Spiel. Das geöffnete ist markiert, und ein Punkt am Ende heißt, es ist gerade im Vordergrund. Der Tooltip nennt das Profil, von dem sein Klang ausging, und ob Sie es angepasst haben.',
  'help.games.profile':
    'Das Gaming-Profil, von dem die Kopie dieses Spiels ausgeht. Ein anderes gibt dem Spiel eine frische Kopie davon.',
  'help.games.save':
    'Speichert die Kopie als neues Profil oder aktualisiert eines Ihrer Profile; bearbeitet eines Ihrer Profile oder eine Kopie eines fertigen unter der violetten Leiste; benennt um, teilt, setzt zurück oder löscht. Ein fertiges Profil ändert sich nie.',
  'help.games.try':
    'Schaltet den Klang des Spiels jetzt ein, damit Sie hören, was Sie abstimmen. Solange er an ist, steht hier „Entladen“ und bringt Ihren Musikklang zurück.',
  'help.games.statusName': 'Was angepasst wurde',
  'help.games.status':
    'Welche Teile dieser Kopie sich von ihrem Profil unterscheiden.',
  'help.games.railName': 'Seine Teile',
  'help.games.rail':
    'Jeder Teil des Klangs des Spiels, jeder in seinem eigenen Editor neben der Liste abgestimmt. „angepasst“ markiert, was sich vom Profil entfernt hat.',

  'help.headphones.title': 'Kopfhörerkorrektur und Import',
  'help.headphones.intro':
    'Eine Korrektur gleicht ein gemessenes Modell aus und ergänzt eigene Bänder und Presets. Prüfen Sie genaue Modellbezeichnung und Urheber der Messung.',
  'help.headphones.steps':
    'Öffnen Sie EQ → Kopfhörer-Korrekturen. Die Seite öffnet sich auf Meine Kurven, Ihrer eigenen Liste; der Reiter OPRA-Bibliothek daneben hält gemessene Korrekturen für Tausende Kopfhörermodelle bereit. Suchen Sie Ihr genaues Modell und wählen Sie den passenden Eintrag.\nFür EQ-Text aus einem anderen Programm verwenden Sie EQ-Einstellungen importieren im Aktionsmenü. Prüfen Sie die erkannten Bänder und die Kurve vor dem Anwenden.\nFür Squiglink drücken Sie auf Meine Kurven Aus Squiglink importieren, fügen den Export ein und prüfen die Live-Vorschau der Kurve; dann nutzen Sie ihn als Kurve oder als bearbeitbaren EQ.\nKurve hinzufügen nimmt einen Squiglink-Export, eine .txt-Datei, Ihren aktuellen EQ oder eine OPRA-Auswahl und fragt, für welche Ohren sie gilt: beide, links oder rechts. Jede Kurve hat Als Kurve anwenden und Als EQ anwenden; Als EQ anwenden ersetzt nur die Bänder dieser Ohren, nach Rückfrage.\nDas Menü einer Kurve (≡) benennt sie um, bearbeitet ihre Bänder, dupliziert sie, kopiert sie als Text oder löscht sie. Liste exportieren und Liste importieren bringen die ganze Liste auf einen anderen Computer.',
  'help.headphones.tip':
    'Eine als Nicht angewendet markierte Vorschau verändert keinen Ton. Vermeiden Sie versehentlich zwei vollständige Korrekturen für denselben Kopfhörer.',
  'help.headphones.keywords':
    'AutoEq, kopfhörer-EQ, kopfhörerprofil, Harman, zielkurve, in-ear, IEM, ohrhörer, earbuds, headset, frequenzgang, Crinacle, oratory1990, kalibrieren, linkes Ohr, rechtes Ohr, ein Ohr, meine kurven, gespeicherte kurven, kurvenliste, liste exportieren, liste importieren',
  'help.headphones.tabsName': 'Meine Kurven und OPRA',
  'help.headphones.tabs':
    'Ihre eigenen Kurven, mit ihrer Anzahl, und OPRAs Bibliothek gemessener Kopfhörer-Korrekturen.',
  'help.headphones.libraryName': 'OPRA-Aktualisierungen',
  'help.headphones.library':
    'Ob OPRAs Bibliothek aktuell ist und wie viele Modelle sie hat; gibt es eine neuere, holt Datenbank aktualisieren sie.',
  'help.headphones.add':
    'Ein Squiglink-Export, eine .txt-Datei, Ihr aktueller EQ oder eine OPRA-Auswahl, für beide Ohren oder eines. Aus Squiglink importieren daneben fügt direkt aus Squiglink ein; Liste importieren und Liste exportieren tragen die ganze Liste.',
  'help.headphones.searchName': 'Suche und Reihenfolge',
  'help.headphones.search':
    'Findet eine Kurve nach ihrem Namen; Neueste und A–Z daneben sortieren die Liste.',
  'help.headphones.applyEq':
    'Als Kurve anwenden spielt sie als Korrekturebene und behält Ihre Bänder; Als EQ anwenden setzt sie stattdessen in Ihre Bänder (nur für die Ohren, für die sie gespeichert wurde), nach Rückfrage.',
  'help.headphones.moreName': 'Menü einer Kurve',
  'help.headphones.more':
    'Umbenennen, Bänder bearbeiten, duplizieren, als Text kopieren oder löschen.',

  'help.convolution.title': 'Eine Impulsantwort verwenden',
  'help.convolution.intro':
    'Faltung wendet einen WAV-Impuls als eigene Ebene an. Durchsuchen Sie AutoEq oder importieren Sie eine WAV; parametrische Bänder bleiben unabhängig.',
  'help.convolution.steps':
    'Öffnen Sie EQ → Faltung und suchen Sie nach Modell oder Messautor.\nPrüfen Sie die Quelle und nutzen Sie dann Laden & anwenden; der Download passt zur Abtastrate Ihres Ausgangs. Nutzen Sie WAV importieren für eine Datei, die Sie schon haben.\nVergleichen Sie unter Kurven die Faltungsebene ein- und ausgeschaltet.',
  'help.convolution.tip':
    'Die FluidEQ-Engine rechnet jede Impulsrate selbst um. Equalizer APO braucht eine importierte WAV mit der Abtastrate des Ausgangs. Katalogdownloads brauchen eine Verbindung, das Handbuch nicht.',
  'help.convolution.keywords':
    'convolution, convolver, FIR-filter, raumkorrektur, raumeinmessung, REW, Room EQ Wizard, korrekturdatei, samplerate',
  'help.convolution.import':
    'Wendet eine WAV an, die Sie schon haben, mit der FluidEQ-Engine in jeder Abtastrate.',
  'help.convolution.applied':
    'Die Impulsantwort, die dieser Ausgang gerade spielt. Entfernen nimmt sie heraus.',
  'help.convolution.search':
    'Durchsucht AutoEqs Katalog nach Modell oder Messautor.',
  'help.convolution.resultName': 'Ein Treffer',
  'help.convolution.result':
    'Das Modell, wer es gemessen hat, sowie Phase und Rate der Impulsantwort. Quelle öffnet, wo sie veröffentlicht wurde.',
  'help.convolution.apply':
    'Lädt die Impulsantwort in der Rate Ihres Ausgangs und wendet sie an. Angewendet markiert die laufende.',

  'help.profiles.title': 'Geräte, Profile und zweite Ausgabe',
  'help.profiles.intro':
    'Jeder Ausgang behält seinen eigenen Klang: EQ, Preset, Klang-Regler, Tiefen- und Höhensperre, DSP-Rack, Raum und Lautheitsausgleich werden mit ihm gespeichert und sind sofort wieder da, wenn Sie zu ihm wechseln. Profile bewahren weitere Klänge für denselben Ausgang. Zweite Ausgabe spielt gleichzeitig auf einem anderen Gerät, mit eigenem Klang und eigenem Pegel.',
  'help.profiles.steps':
    'Prüfen Sie vor dem Bearbeiten den Ausgang oben auf der Karte Ausgabe; bei Bluetooth-Kopfhörern steht daneben ihr Akku. Nutzen Sie Neues Profil für einen Klang, den Sie behalten wollen; Aktualisieren speichert Änderungen in diesem Profil, und Zurücksetzen holt seine gespeicherten Einstellungen zurück.\nDer eigene Klang jedes Songs liegt jetzt in Auto-EQ auf der EQ-Seite: Ein Song behält Preset, Klang-Regler und EQ auf jedem Ausgang, und die Bibliothek legt einen Klang für ein Album fest.\nÖffnen Sie Zweite Ausgabe, aktivieren Sie ein Gerät und stellen Sie seinen Pegel ein. Wählen Sie darunter sein Profil oder drücken Sie Klang bearbeiten, um seinen Klang auf der EQ-Seite zu ändern, ohne die Hauptausgabe zu wechseln; Fertig oder Hauptausgabe bearbeiten bringt Sie zurück.\nJede zweite Ausgabe hält selbst Schritt und zeigt ihre Verzögerung in Millisekunden; mit Audio teilen zeigt der Ton eines anderen Computers seine eigene Verzögerung, das Netzwerk eingerechnet.\nUnter der FluidEQ Engine listet „Eigene Effekte dieser Ausgabe“, was der Hersteller des Headsets oder der Soundkarte neben FluidEQ darauf laufen lässt. Schalten Sie sie aus, um nur FluidEQ zu hören, und wieder ein, um alles genau so wiederherzustellen; Windows fragt in beide Richtungen nach der Erlaubnis. Was im Gerät selbst oder in der App seines Herstellers läuft, erreicht kein Schalter in Windows: Schalten Sie es in dieser App aus. Der Raumklang von Windows wird, wenn er an ist, darunter mit Namen genannt, und nur die Sound-Seite von Windows schaltet ihn aus.\nDas Profil einer zweiten Ausgabe benennen Sie mit dem Stift daneben um, dort, wo es gewählt wird.',
  'help.profiles.tip':
    'Unter der FluidEQ-Engine spielt eine zweite Ausgabe direkt aus der Engine, und der Hauptausgang wartet nie auf sie. Auto-EQ ist anfangs ausgeschaltet. Auf der EQ-Seite hält die Nadel im Menü EQ-Modus dessen Karte oben in dieser Seitenleiste, neben dem Diagramm. Eine zweite Ausgabe spielt, sobald FluidEQ startet, ob sein Fenster offen ist oder nicht.',
  'help.profiles.keywords':
    'lautsprecher, boxen, audiogerät, wiedergabegerät, standardgerät, gerätewechsel, gerät umschalten, Bluetooth, gleichzeitig, mehrere ausgänge, einstellungen speichern, synchronisieren, verzögerung, klangprofil, ausgang, ausgabe, zweite ausgabe, zwei ausgänge, je ausgang, pro gerät, eigener klang, akku, batterie, akkustand, klang bearbeiten, hauptausgabe bearbeiten, own effects, maker effects, thx, nahimic, audio enhancements, spatial sound, windows sonic, dolby atmos, dts headphone:x',
  'help.profiles.list':
    'Klänge, die Sie gespeichert haben. AKT markiert den, den dieser Ausgang nutzt; drücken Sie einen anderen, um zu wechseln. Der Stift eines Profils benennt es um, der Papierkorb löscht es nach Rückfrage.',
  'help.profiles.update':
    'Speichert Ihre Änderungen im aktuellen Profil. Daneben holt Zurücksetzen das Profil so zurück, wie Sie es zuletzt gespeichert haben.',
  'help.profiles.new': 'Legt aus Ihrem aktuellen EQ ein neues Profil an.',
  'help.profiles.output':
    'Der Ausgang, über den Sie hören, mit dem Profil, das er spielt, und bei Bluetooth-Kopfhörern mit ihrem Akku. AUS bedeutet, dass Ihr EQ ihn nicht erreicht; AKTIV, dass Windows über ihn abspielt.',
  'help.profiles.onePlayer':
    'Starten Sie etwas in FluidEQ, hält das an, was anderswo auf dem PC läuft – und umgekehrt. Anfangs ist es ausgeschaltet.',
  'help.profiles.outputs':
    'Ihre anderen Ausgänge. Schalten Sie einen ein, damit die Wiedergabe auch dort läuft, mit eigenem Klang, Pegel und einer Verzögerung in Millisekunden. Klang bearbeiten ändert seinen Klang auf der EQ-Seite, ohne die Hauptausgabe zu wechseln.',
  'help.profiles.driver':
    'Ein dezenter Ausgangspunkt für das, worüber Sie hören – Kopfhörer, Ohrhörer, eine Treibergröße oder ein Material. Lassen Sie es bei Keine Korrektur, wenn der Klang schon stimmt.',
  'help.profiles.own':
    'Was der Hersteller der Ausgabe und Windows neben der FluidEQ Engine darauf laufen lassen, jeweils mit Namen. Der Schalter schaltet alles aus oder stellt es genau so wieder her, mit der Erlaubnis von Windows in beide Richtungen.',
  'help.profiles.spatial':
    'Der Raumklang von Windows auf dieser Ausgabe, mit Namen. Er läuft neben FluidEQ, und nur die Sound-Seite von Windows schaltet ihn aus.',
  'help.profiles.sampleHeadset': 'Kopfhörer (USB-Audio)',
  'help.profiles.sampleSpeakers': 'Lautsprecher (Realtek Audio)',
  'help.profiles.sampleMusic': 'Musik',
  'help.profiles.sampleMovies': 'Filme',
  'help.profiles.sampleNight': 'Spät nachts',

  'help.config.title': 'Eine Kette prüfen und sichern',
  'help.config.intro':
    'EQ → Config zeigt, was die Audio-Engine tatsächlich auf der Platte hat. Ausgangskarten und Include-Baum zeigen Ihnen, welches Gerät und welche Ebenen beteiligt sind. Exportieren Sie eine Kette vor einem größeren Experiment oder wenn Sie ein Setup umziehen.',
  'help.config.steps':
    'Öffnen Sie EQ → Config, wählen Sie den Ausgang und prüfen Sie Status und Ebenen.\nSpeichern Sie mit Kette exportieren eine .fluideq-Datei.\nWählen Sie zum Wiederherstellen zuerst den richtigen Ausgang, importieren Sie die Kette und prüfen Sie das Ergebnis.',
  'help.config.tip':
    'Generierte Ebenendateien werden neu geschrieben, wenn sich ihre Einstellungen ändern; dauerhafte eigene Zeilen gehören in die benutzerdefinierte Datei des jeweiligen Ausgangs. Die FluidEQ-Engine liest daraus die Zeilen Filter, Preamp, GraphicEQ und Convolution; andere APO-Befehle und Plugins brauchen Equalizer APO.',
  'help.config.keywords':
    'backup, sicherung, sicherungskopie, wiederherstellung, konfiguration, konfigurationsdatei, config.txt, textdatei, erweiterte einstellungen',
  'help.config.statusName': 'Ob sie angewendet wird',
  'help.config.status':
    'Ob die Engine diese Konfiguration überhaupt liest, vor allem anderen gesagt.',
  'help.config.outputsName': 'Ausgänge',
  'help.config.outputs':
    'Jeder Ausgang in der Konfiguration, mit Profil und Anzahl der Filter; Läuft gerade markiert den, den Sie hören. Drücken Sie einen, um seine Kette zu sehen.',
  'help.config.transferName': 'Export und Import',
  'help.config.transfer':
    'Kette exportieren speichert die Kette dieses Ausgangs als .fluideq-Datei; Kette importieren bringt eine auf den Ausgang zurück, den Sie hören.',
  'help.config.treeName': 'Die Dateien der Kette',
  'help.config.tree':
    'Die Datei des Ausgangs und darunter die Datei jeder Ebene, in der Reihenfolge, in der die Engine sie liest, mit ihrem Inhalt.',
  'help.config.customName': 'Ihre eigene Datei',
  'help.config.custom':
    'Die eine Datei, die FluidEQ nie neu schreibt: Dauerhafte eigene Zeilen gehören mit Bearbeiten hierher.',
  'help.config.reload': 'Liest die Konfiguration erneut von der Festplatte.',

  'help.dsp.title': 'Das DSP-Rack erkunden',
  'help.dsp.intro':
    'Das DSP-Rack ist eine Kette aus Studiostufen. Unter der FluidEQ-Engine verarbeitet es alles, was der PC abspielt; unter Equalizer APO die Audiotitel der Bibliothek. Solange FluidEQ ausgeschaltet ist, ist es aus.',
  'help.dsp.steps':
    'Öffnen Sie DSP und wählen Sie oben unter Ganze Kette eine Kette: Sie stellt alle Stufen auf einmal ein. Info öffnet die Notizen einer Genrekette mit Hörbeispielen auf YouTube.\nKlicken Sie eine Stufe in der Leiste an, um sie zu öffnen, und schalten Sie sie mit ihrem eigenen Schalter ein; ausgeschaltet ist sie aus der Kette und fügt keine Verzögerung hinzu, und das Umschalten blendet über, ohne zu springen. Ihre Preset-Auswahl stellt nur diese Stufe ein, und Speichern daneben behält nur diese Stufe. Ihre Zeile sagt, wie viel Verzögerung sie hinzufügt, falls überhaupt.\nDer Normalizer steht außerhalb der Ketten: Eine Kette zu wählen, ändert ihn nie.\nVergleichen Sie bei ähnlicher Lautstärke mit ausgeschalteter Stufe. Isolieren spielt, wo eine Stufe es hat, nur das, was diese Stufe ändert. Strg-Klick auf einen Regler setzt ihn zurück.\nSpeichern behält das Rack und die Kurve als eigene Kette, ohne Normalisierung, Master und Überblendung; Exportieren und Importieren bringen es auf einen anderen Computer, und Zurücksetzen stellt die Kette wieder her.\nAlle Kanäle lässt das Rack auf jedem Kanal eines Surround-Ausgangs laufen; der Schalter daneben schaltet das ganze Rack ein oder aus, samt der Kurve des Presets.\nDynamics, De-Esser, Denoise, der Drehregler-EQ, der Raum und Crossfade haben eigene Kapitel. Der Spielfilter ist im Gaming Lab; solange der eigene Sound eines Spiels läuft, ruht diese Seite, damit nichts hier ihn überschreibt.\nDie Kurve, der erste Filter, ist der Klang des Presets: Ziehen Sie ihre Punkte, nutzen Sie „Band hinzufügen“, „Starten mit“ einer anderen Kurve oder stellen Sie ihre Stärke ein. Ein Punkt in der Leiste markiert jede Stufe, die seit der Wahl der Kette geändert wurde. Normalisierung, Überblendung und Master bleiben, wie Sie sie eingestellt haben, auch während ein Song oder ein Album sein eigenes Rack leiht.',
  'help.dsp.tip':
    'Lauter klingt oft nur deshalb besser, weil es lauter ist; vergleichen Sie also bei angeglichenem Pegel. Strg+Klick auf einen Drehregler setzt ihn auf seinen Standardwert zurück.',
  'help.dsp.keywords':
    'audioeffekte, effektkette, voreinstellungen, limiter, peak-limiter, begrenzer, loudness, normalisieren, lautstärke angleichen, lautstärkeausgleich, lautstärkeschwankungen, enhancer, stereobreite, stereoverbreiterung, subbass, tiefbass, transienten, mastering, clipping, crossfade, überblenden, gapless, lückenlos, De-Esser, Zischlaute, scharfes S, Sibilanten, Stimme, Sprache, Podcast, Profile, Profil speichern, schritte, schritte hören, footsteps, gaming, spielsound, nachladen, lautstärkeausgleich, game, game filter, dialogue, voice clarity, voices forward, ambience, environment, rain, wind, hooves, horses, headset, delay, latency, lag, verzögerung, latenz, verarbeitungsverzögerung',
  'help.dsp.normalizer':
    'Gleicht den Pegel der Quelle vor allen Effekten an: Lautheit, True Peak oder aus. Eine Kette zu wählen, ändert ihn nie.',
  'help.dsp.denoise':
    'Repariert Rauschen, Brummen und Knackser. Der neuronale Stimmreiniger arbeitet an Titeln der Bibliothek.',
  'help.dsp.exciter': 'Fügt Obertöne für Fülle und Luft hinzu.',
  'help.dsp.bassForge':
    'Fügt eine echte Oktave unter dem Bass hinzu oder, für kleine Lautsprecher, ihre Obertöne.',
  'help.dsp.equaliser':
    'Fünfzehn parametrische Bänder, minimal- oder linearphasig.',
  'help.dsp.knobEq':
    'Bass, Mitten und Höhen auf Drehreglern, dazu Textur für analoge Färbung.',
  'help.dsp.bassPunch': 'Formt Attack, Sustain und Blüte des Basses.',
  'help.dsp.dimension':
    'Verbreitert das Stereobild, ohne die Monosumme zu verändern.',
  'help.dsp.room':
    'Surround auf Kopfhörern: Jeder Kanal wird zu einem Lautsprecher in einem Raum um Sie herum.',
  'help.dsp.maximizer':
    'Hebt den Pegel an, ohne Spitzen über die Obergrenze zu lassen.',
  'help.dsp.master': 'Endpegel, Lautheitsziel und Spitzenschutz.',
  'help.dsp.curve':
    'Der Klang eines Presets oder eines Spiels, über Ihrem EQ gespielt. Ziehen Sie einen Punkt, um ihn zu ändern.',
  'help.dsp.crossfade':
    'Blendet einen Titel der Bibliothek in den nächsten über.',
  'help.dsp.presets':
    'Fertige Ketten für Musik, Genres, Geräte und Reparaturen. Eine zu wählen, stellt alle Stufen auf einmal ein.',
  'help.dsp.chainActionsName': 'Ketten-Aktionen',
  'help.dsp.chainActions':
    'Zurücksetzen stellt die Kette wieder her; Speichern behält das Rack als eigene Kette; Exportieren und Importieren bringen es auf einen anderen Computer. Aktualisieren erscheint, solange eines Ihrer eigenen Presets geändert läuft, und legt den laufenden Klang hinein; die Presets von FluidEQ werden nie geändert.',
  'help.dsp.switchesName': 'Rack-Schalter',
  'help.dsp.switches':
    'Alle Kanäle lässt das Rack auf jedem Kanal eines Surround-Ausgangs laufen oder nur auf dem vorderen Paar; Ein schaltet das ganze Rack.',
  'help.dsp.stagePresetName': 'Stufen-Preset',
  'help.dsp.stagePreset':
    'Die eigenen Presets der geöffneten Stufe, mit ihren Pfeilen, Zurücksetzen und Speichern, die nur diese Stufe betreffen.',
  'help.dsp.tune':
    'Ein Chat, der eine von Ihnen genannte Referenz misst und einen Entwurf des Racks zum Anhören anlegt. Er hat ein eigenes Kapitel.',

  'help.room.title': 'Der Raum: Surround auf Kopfhörern',
  'help.room.intro':
    'Der Raum macht aus Kopfhörern einen Hörraum. Jeder Kanal des Klangs wird zu einem Lautsprecher um Ihren Kopf, gerendert durch einen vermessenen Kopf und die Reflexionen eines Raums, den Sie selbst formen — so sitzt ein Film vor Ihnen und ein Spiel umgibt Sie. Er braucht die FluidEQ-Engine und Kopfhörer; auf Lautsprechern bringt er nichts.',
  'help.room.steps':
    'Öffnen Sie DSP, wählen Sie Raum in der Leiste und schalten Sie ihn ein. Stereo wird zu zwei Lautsprechern vor Ihnen, ein 5.1-Film zu fünf und dem Sub, ein 7.1-Spiel zum ganzen Ring. Die Zeile unter den Presets sagt, welches.\nWählen Sie unter Raum-Preset einen Raum – zuerst die aufgenommenen, dann die empfohlenen, die klassischen und Ihre eigenen – oder drehen Sie selbst an Raumanteil, Nachklang und Abstand und ziehen Sie einen Lautsprecher um den Ring. Lautsprecher, die der laufende Stream nicht erreicht, werden schlafend gezeichnet.\nEin aufgenommener Raum ist ein echter, gemessen mit einem Mikrofon in jedem Ohr: Größe, Wände und die Plätze der Lautsprecher kommen aus der Aufnahme, und mit Raumanteil, Nachklang, Nachklang-Länge und Nachklang-Ton formen Sie ihn weiter. Am Ende der Liste zeigt die Raumbibliothek, wo jeder steht und wer ihn aufgenommen hat, und Meine Räume öffnet Ihre: WAV-Dateien, einen Ordner damit, eine Datei von HeSuVi oder Impulcifer oder eine Konfiguration von Equalizer APO.\nKlicken Sie einen Lautsprecher an: Das Feld neben dem Bild gehört dann ihm, mit Winkel, Abstand, Pegel sowie Stumm oder Solo.\nKlicken Sie unter Ihr Kopf auf Hörtest starten und beantworten Sie fünf kurze Hörpaare: Der Raum nimmt den Kopf, der Klänge vor Ihnen erscheinen lässt. Klein, Mittel und Groß lassen sich auch von Hand wählen.\nSpeichern Sie einen Raum, der Ihnen gefällt, unter einem Namen; ein gespeicherter Raum kommt mit einem Klick zurück und ändert Ihren Kopf nie.',
  'help.room.tip':
    'Spiele und Filme schicken ihre Surround-Kanäle nur an einen Ausgang, der laut Windows so viele Lautsprecher hat: wenn der Treiber es annimmt, bietet das Ausgabefeld einen Druck auf 7.1 an.',
  'help.room.keywords':
    'raumklang, virtueller surround, räumlicher sound, spatial audio, 3D-audio, 3D-sound, binaural, HRTF, raumsimulation, mehrkanal, heimkino, hall, nachhall, reverb, klangbühne, soundstage, kopfgröße, crossfeed, surround aktivieren, surround einschalten, aufgenommene Räume, echter Raum, Impulsantwort, BRIR, HeSuVi, Impulcifer',
  'help.room.picker':
    'Die Räume zum Anfangen, gruppiert wie die Presets jeder anderen Stufe; Eigen, sobald Sie einen formen.',
  'help.room.picture':
    'Der Raum von oben: Wände, die beim Absorbieren verblassen, die Lautsprecher auf ihrem Ring, der Kopf in der Mitte. Alles ist in einem einzigen Maßstab gezeichnet, ein Lautsprecher weiter draußen als der Raum breit ist steht also außerhalb seiner Wände. Ziehen Sie einen, und sein Partner geht mit; halten Sie Umschalt, um ihn allein zu bewegen.',
  'help.room.speaker':
    'Tippen Sie einen Lautsprecher im Raum an, und dieses Feld gehört ihm: sein Winkel als Zahl, sein eigener Abstand, sein Pegel, und Stumm oder Solo, um ihn allein zu hören.',
  'help.room.speakerName': 'Der gewählte Lautsprecher',
  'help.room.dials':
    'Wie viel Sie von den Wänden hören, der weiche Ausklang danach, und wie weit die Lautsprecher stehen. Größe, Wände sowie Nachklang-Länge und Nachklang-Ton stehen darunter unter Raumcharakter.',
  'help.room.head':
    'Der gemessene Kopf, durch den der Raum rendert – klein, mittel oder groß –, und der Hörtest, der ihn für Ihre Ohren wählt.',
  'help.room.bass':
    'Schickt den Bass der Lautsprecher zum Sub oder lässt ihn im vollen Bereich, bei einer Trennfrequenz Ihrer Wahl, und stellt die Pegel von Center und Sub ein.',
  'help.room.stereo':
    'Nur für eine Stereoquelle: als Bühne vorn lassen oder den Raum um Sie herum so stark füllen, wie Sie wählen.',
  'help.room.saved':
    'Geben Sie dem Raum, wie er ist, einen Namen; er kommt mit einem Druck zurück.',
  'help.room.liveName': 'Was der Raum gerade tut',
  'help.room.live':
    'Von der Engine gelesen: welche Lautsprecher der laufende Stream erreicht, oder warum der Raum ruht.',

  'help.denoise.title': 'Rauschentfernung und Quellenanalyse',
  'help.denoise.intro':
    'Rauschentfernung verringert Rauschen, Netzbrummen und Knackser. Unter der FluidEQ-Engine arbeitet sie live an allem, was der PC abspielt; der neuronale Stimmreiniger und der gemessene Rauschteppich sind für Titel der Bibliothek. Stärkere Reduktion ist nicht automatisch besser.',
  'help.denoise.steps':
    'Spielen Sie etwas mit dem Störgeräusch ab, das Sie verringern wollen, und wählen Sie in DSP Rauschentfernung.\nSchalten Sie Rauschen, Brummen oder Knackser mit einer leichten Einstellung ein und hören Sie auf leise Stellen und auf musikalische Details.\nErhöhen Sie die Reduktion schrittweise und umgehen Sie dann die Stufe, um zu prüfen, ob die Verbesserung einen Detailverlust wert ist.\nWarten Sie bei Bibliotheksdateien auf die Quellanalyse, bevor Sie den gemessenen Rauschboden oder die neuronale Sprachreinigung vergleichen. Systemaudio unterstützt Rauschen, Brummen und Klicks; die neuronale Reinigung bleibt der Bibliothek vorbehalten.',
  'help.denoise.tip':
    'Achten Sie auf abgeschwächte Details und wässrige oder pumpende Klänge. Das ist keine Mikrofonbereinigung. Hören Sie keinen Unterschied, prüfen Sie, ob Rack und Stufe beide eingeschaltet sind.',
  'help.denoise.keywords':
    'rauschunterdrückung, entrauschen, rauschen entfernen, rauschen reduzieren, denoiser, nebengeräusche, hintergrundrauschen, zischen, summen, knistern, knacken, klickgeräusche, restaurierung, vinyl',
  'help.denoise.preset':
    'Ausgangspunkte für eine sanfte oder starke Bereinigung, Rauschen, Brummen, Knackser, Vinyl, Tape oder einen Podcast. Speichern behält Ihre eigenen.',
  'help.denoise.isolate':
    'Spielt nur, was Denoise entfernt, damit Sie prüfen können, dass nichts Gewolltes verschwindet.',
  'help.denoise.graphName': 'Rauschbild',
  'help.denoise.graph':
    'Der Klang vor seinem Rauschteppich, mit Rauschminderung, Brummen und Knackser-Reparaturen, gezeichnet, während sie geschehen.',
  'help.denoise.analysis':
    'Bei einem Bibliothekstitel: Rauschteppich, Brummen und Knackser pro Minute, aus der Datei selbst gemessen. Neu messen misst erneut.',
  'help.denoise.hiss':
    'Senkt das gleichmäßige Rauschen unter der Musik. Die Reduktionsgrenze lässt ein wenig davon stehen, damit der Rest nicht blubbert.',
  'help.denoise.hum':
    'Filtert Netzbrummen und seine Obertöne heraus. Auto nimmt 50 oder 60 Hz aus dem, was die Messung fand.',
  'help.denoise.clicks':
    'Findet und überbrückt kurze Knackser und Knistern; alles Längere bleibt, damit Schlagzeug erhalten bleibt.',
  'help.denoise.voice':
    'Der neuronale Stimmreiniger, für die Wiedergabe aus der Bibliothek. Sein Modell wird bei der ersten Nutzung heruntergeladen.',
  'help.denoise.liveName': 'Was es gerade tut',
  'help.denoise.live':
    'Wie stark es gerade reduziert, die reparierten Knackser und jeder Moment, in dem der Stimmreiniger zurückfiel.',

  'help.graph.title': 'Das Diagramm und seine Bedienelemente',
  'help.graph.intro':
    'Der Frequenzgang-Graph zeichnet Ihre EQ-Kurven über den laufenden Klang. Seine Optionen ruhen außer Sicht und kommen unter dem Mauszeiger zurück: die Legende in einer Ecke und am unteren Rand die Galerie der Looks, der aktuelle in der Mitte mit seinen Schaltern, Ansicht und Vollbild, der vorige und der nächste an den Enden. Was die Galerie anbietet, hängt vom Look ab: ein Standardstil oder eine Szene.',
  'help.graph.steps':
    'Klicken Sie auf den Namen der Darstellung, um einen Stil oder eine Szene zu wählen. Die Pfeile daneben, die Leertaste und Strg+Leertaste blättern durch sie.\nÖffnen Sie Ansicht für das, was das Diagramm zeichnet – jede Zeichnung hat ihren Schalter, jede Kurve ihren eigenen –, den Frequenzbereich, Höhe und Position der Welle und Wie es gezeichnet wird: die Bildrate (jedes Bild, das Ihr Bildschirm bietet, oder 60, 30 oder 15, im Akkubetrieb bei 60 gehalten) und die Qualität: Automatisch, Ausgewogen oder Voll. Standardstile behalten ihre eigenen Einstellungen, getrennt von den Szenen.\nDie Regler einer Szene – was ihr Autor für Sie einstellbar gelassen hat –, ihre Farben und die des Fensters finden Sie unter „Darstellung bearbeiten“ neben ihrem Namen; Eigene Welle der Szene unter Ansicht setzt die Welle auf die Höhe und Position zurück, die dieser Autor gewählt hat.\nDoppelklicken Sie auf das Diagramm, um damit den Bildschirm zu füllen, und noch einmal, um zurückzukehren. Im Vollbild holt der obere Fensterrand die Kopfzeile und der untere die Wiedergabesteuerung; ein Klick blendet sie aus.\nTasten: Strg+F Vollbild, Esc zurück, Strg+G das Raster, Strg+W und Strg+S wechseln zwischen Nur Welle, Welle mit Kurven und Nur Kurven, Strg+I die Richtung der Welle, Strg+A alle Bänder. Auf dem Punkt eines Bands: ziehen zum Verschieben, Pfeiltasten zum schrittweisen Ändern, Rechtsklick für sein Menü; Strg+Mausrad ändert das Q eines ausgewählten Punkts.\nKlicken Sie in der Legende des Diagramms auf den Namen einer Kurve, um ihre Zeichnung aus- oder einzublenden. Der Klang bleibt gleich. Entfernen oder ändern Sie die Ebene unter Kurven, wenn Sie ändern möchten, was Sie hören.\nUnter jeder Seite außer EQ teilt sich die Grafik eine Karte mit der Seite, mit Reitern an ihrem oberen Rand: Grafik, dann Ihr EQ, Preset und Klang, die der EQ-Seite selbst. Jeder öffnet sich an der Stelle der Grafik, sodass Ihre Bänder, ein Preset oder der Klang zur Hand sind, ohne die Seite zu verlassen, und jede Seite merkt sich ihren Reiter.',
  'help.graph.tip':
    'Alles hier ändert nur, was gezeichnet wird, nie Ihren Klang.',
  'help.graph.keywords':
    'graph, spektrumanalysator, analyzer, frequenzanalyse, fullscreen, FPS, framerate, bildwiederholfrequenz, wellenform, gitternetz, ausblenden, einblenden, tastenkürzel, shortcuts, doppelklick, erweitert, beschriftungen, bandbeschriftungen, EQ-beschriftungen, labels, tastatur, pfeiltasten, grafik, grafikeinstellungen, auflösung, glättung, bildrate, galerie, legende, frequenzbereich, analyzer-neigung, neigung, reiter, ihr eq, preset, klang, eq auf jeder seite',
  'help.graph.stripCaption': 'Mit einem Standardstil',
  'help.graph.legend':
    'Der Name jeder gezeichneten Kurve, und Live-Ausgabe für die Welle. Drücken Sie einen, um seine Zeichnung aus- oder einzublenden; der Klang bleibt gleich.',
  'help.graph.previous': 'Springt zur vorherigen Darstellung zurück.',
  'help.graph.picker': 'Öffnet alle Stile und Szenen.',
  'help.graph.placeName': 'Platz in der Reihe',
  'help.graph.place':
    'Wo dieser Look unter denen steht, durch die die Pfeile gehen.',
  'help.graph.next': 'Springt zur nächsten Darstellung weiter.',
  'help.graph.auto': 'Wechselt die Darstellung alle 10 Sekunden bis 2 Minuten.',
  'help.graph.colouring':
    'Färbt den Stil: Auto, Einheitlich, Frequenz, Pegel oder Hitze.',
  'help.graph.newLook':
    'Ändert Farben, Bewegung und Spitzen dieses Stils. Speichern ändert den Stil, Als Kopie speichern macht einen eigenen, und Original holt FluidEQs zurück.',
  'help.graph.gridName': 'Raster',
  'help.graph.grid': 'Blendet Raster und Skalen ein oder aus.',
  'help.graph.hintName': 'So bearbeiten Sie im Graphen',
  'help.graph.hint':
    'Zeigen Sie darauf für die Griffe: einen Punkt ziehen, Strg oder Umschalt zum Auswählen, Strg+Mausrad für Q, Strg+Ziehen bewegt eine Gruppe als Glocke.',
  'help.graph.viewName': 'Ansicht',
  'help.graph.view':
    'Was der Graph zeichnet und wie: jede Kurve, die Beschriftungen, die Legende, die Welle, das Raster, den Frequenzbereich und die Pegelanzeige.',
  'help.graph.plusCaption': 'Mit einer Szene',
  'help.graph.creditName': 'Die Szene und ihr Urheber',
  'help.graph.credit':
    'Welche Szene läuft und wer sie gemacht hat. Drücken Sie darauf, um einen anderen Stil oder eine andere Szene zu wählen.',
  'help.graph.likeName': '„Gefällt mir“',
  'help.graph.like':
    'Vergibt ein „Gefällt mir“ für die laufende Szene und bringt ihrem Autor Punkte. Bei einer eigenen Szene zeigt es, wie viele „Gefällt mir“ sie hat.',
  'help.graph.editLook':
    'Was Sie an dieser Szene ändern können: ihre Regler, ihre Farben, wie sie auf die Musik antwortet und die Fensterfarben.',
  'help.graph.lighting': 'Beleuchtet Ihre RGB-Geräte mit dieser Szene.',
  'help.graph.viewCaption': 'Das Menü Ansicht',
  'help.graph.fullscreen': 'Das Diagramm füllt den Bildschirm.',
  'help.graph.curves':
    'Ein Schalter für jede Kurve, die der Graph zeichnet, in der Reihenfolge ihrer Anwendung. Strg+W wechselt zwischen nur Welle, Welle mit Kurven und nur Kurven; Strg+S geht zurück.',
  'help.graph.labels':
    'Frequenz, Q und Verstärkung jedes Bands über seinem Punkt.',
  'help.graph.wave':
    'Die Live-Welle dessen, was Sie hören, im gewählten Look gezeichnet.',
  'help.graph.range':
    'Wie viel vom Spektrum der Graph zeigt: anfangs 10 Hz–20 kHz, 20 Hz–20 kHz, 10 Hz–30 kHz oder 20 Hz–16 kHz, wo Aufnahmen Klang haben. Ohne Raster zeigt er 20 Hz–16 kHz.',
  'help.graph.slope':
    'Neigt den Analyzer und das Spektrum, das jede Szene hört, um bis zu 6 dB pro Oktave, damit Musik, die zu den Höhen hin abfällt, flacher wirkt. Standardmäßig aus; Standardstile, die den Analyzer nicht zeichnen, ignorieren sie.',
  'help.graph.drawing':
    'Bildrate und Qualität, getrennt für Standardstile und Szenen.',
  'help.graph.sampleScene': 'Aurora',
  'help.graph.sampleScenePrevious': 'Bloom',
  'help.graph.sampleSceneNext': 'Neon City',
  'help.graph.sampleMaker': 'Lumen Works',
  'help.looks.title': 'Stile und Szenen',
  'help.looks.intro':
    'Standardstile sind kostenlose Zeichnungen des Live-Klangs, die Sie selbst einfärben und gestalten können: Spektrumwelle für eine klare Spur, LED-Balken und Neonbalken für Wucht, Skyline, Glastürme und Echo für ganze Szenen. Szenen sind lebendige Bilder, auf der Grafikkarte gezeichnet, wie Alpin, Aurora, Blüte und Neonstadt, in denen Bass, Beat und Höhen jeweils etwas anderes bewegen. Die Diagrammstile aus Plus und seinen Fensterthemen haben eine eigene Zeichnung aus etwas Echtem, etwa Pokerchips, Buntglas oder einer Lichterkette; sie stehen unter Illustriert.',
  'help.looks.steps':
    'Klicken Sie im Diagramm auf den Namen der Darstellung. Wählen Sie links eine Rubrik, oder durchsuchen Sie alles auf einmal.\nMit „Von“ sehen Sie nur die Darstellungen von FluidEQ, die Szenen von Mitgliedern oder Ihre eigenen. Gehört Ihnen eine Szene noch nicht, ist sie gesperrt, und wenn Sie sie wählen, erfahren Sie, wie Sie sie bekommen.\nDrücken Sie bei einem Standardstil Darstellung bearbeiten, um Farben, Bewegung und Spitzen zu ändern. Speichern ändert den Stil selbst, Als Kopie speichern macht daraus eine eigene Darstellung unter „Von: Ihre“, und Original holt FluidEQs zurück. Die Farben sind ein Verlauf: Wählen Sie einen fertigen, oder drücken Sie auf den Balken, um einen Punkt hinzuzufügen, ziehen Sie ihn und klicken Sie ihn für seine Farbe an. Textur legt ein Muster oder ein Bild darüber, in der Kachelgröße Ihrer Wahl, und Bewegt sich mit der Musik lässt es sich bewegen. Körper schneidet die Figur in Segmente, Pixel, Lampen oder Schichten in der Zellengröße Ihrer Wahl, Licht macht sie zu Glas, Satin oder bewegtem Glanz, Beat-Puls lässt sie auf jeden Beat aufleuchten, und Partikel sprüht Funken, Staub oder Flocken.\nZeigen Sie auf eine Darstellung und drücken Sie ihren Stern, um sie in Favoriten unter Alles zu behalten; Favoriten werden auf diesem Computer gespeichert, und Neu und aktualisiert trägt ein Funkeln. Der Editor eines Stils zeigt nur die Einstellungen, die dieser Stil nutzt, und auch das Spektrogramm nimmt eine Textur oder ein Bild an.',
  'help.looks.tip':
    'Eine Szene bringt ihre eigenen Farben mit: Ihre Regler, Farben, Attack und Release finden Sie unter „Darstellung bearbeiten“ neben ihrem Namen. Standardstile haben unter Ansicht eigene Grafikeinstellungen, getrennt von Szenen, beide anfangs auf der Qualität Automatisch, und Szenen zeichnen auf der schnellen Grafikkarte. Kann eine Szene auf diesem Computer nicht laufen, zeichnet das Diagramm statt einer leeren Fläche einen kostenlosen Stil. Beim Analyzer zeichnet „Feine Details“ unter „Darstellung bearbeiten“ jeden Ton und jede Harmonische einzeln und schreibt die Frequenz der lautesten dazu.',
  'help.looks.keywords':
    'szene, szenen, visualizer, visualisierung, aussehen, erscheinungsbild, skins, theme, look, farbschema, personalisieren, animationen, grafik, grafikeinstellungen, auflösung, qualität, grafikqualität, favourites, favorites, star, starred, körper, segmente, pixel, lampen, led, schichten, licht, glas, satin, glanz, beat-puls, partikel, funken, staub, flocken',
  'help.looks.searchName': 'Suche',
  'help.looks.search':
    'Findet Stile und Szenen nach Name, Ersteller oder Kategorie.',
  'help.looks.placesName': 'Rubriken',
  'help.looks.places':
    'Alles, Favoriten (jede Darstellung mit Stern), Neu und aktualisiert, die Arten von Stilen und jede Szenenkategorie, jeweils mit ihrer Anzahl.',
  'help.looks.from': 'Wer es gemacht hat: FluidEQ, Mitglieder oder Sie.',
  'help.looks.viewName': 'Ansicht und Reihenfolge',
  'help.looks.view':
    'Bilder oder eine Detailliste, sortiert nach neuesten, zuletzt aktualisierten, Name oder meistgenutzten.',
  'help.looks.plus':
    'Jede Darstellung als Bild. „Neu“ oder „Aktualisiert“ zeigt, was sich geändert hat, „Läuft“ die Darstellung im Diagramm.',

  'help.plus.title': 'Ihr Konto, Plus und Credits',
  'help.plus.intro':
    'Ein Konto ist optional: Alles, was kostenlos war, läuft auf diesem Computer auch ohne. Angemeldet bündelt Plus in der Titelleiste Empfohlen, die Galerie der Szenen, in der „Szene erstellen“ das Studio öffnet, ein Regal für jede Art von Look für FluidEQ selbst und die dynamische Beleuchtung. Das Plus-Abo spielt jede Szene der Galerie, solange Sie Mitglied sind, in FluidEQ wie in FluidWallpapers, und gibt Ihnen jeden Look ab dem Tag, an dem er in Plus kommt. Ein Credit behält eine Szene für immer, mit oder ohne Plus; ein bestätigtes Konto erhält 1 Credit gratis, und Credit-Pakete werden einmalig bezahlt.',
  'help.plus.steps':
    'Öffnen Sie Plus und drücken Sie Anmelden oder Kostenloses Konto erstellen, und geben Sie den sechsstelligen Code ein, der an Ihre E-Mail-Adresse geschickt wurde. Danach ist Ihr Konto die Karte unten in der linken Leiste des Tabs.\nWählen Sie Szenen. Öffnen Sie eine Szene, sehen Sie sie an, und drücken Sie Holen, um sie mit einem Credit für immer zu behalten, oder nehmen Sie Plus für jede Szene.\nFür Plus drücken Sie oben in der Galerie Plus holen und wählen monatlich oder jährlich; bezahlt wird über Stripe in Ihrem Browser. Mit Plus verwalten in Ihrem Konto ändern oder kündigen Sie es, und Plus verlängern nimmt ein gekündigtes wieder auf.\nFür weitere Credits öffnen Sie Ihr Konto über diese Karte und wählen ein Paket. Es wird einmalig über Stripe in Ihrem Browser bezahlt.\nNoch nie Plus gehabt? Plus gratis testen, auf derselben Seite, gibt Ihnen eine ganze Woche ohne Karte, mit bis zu 40 Szenen und 40 Looks. Sie endet von selbst. Ohne Plus zeigt „Kleiden Sie Ihr FluidEQ“ oben im Sound-Panel die Themen, Graphen, Szenen und Drehregler groß, und Ihre Gratiswoche beginnt mit dem, was Sie wählen.\nFensterthemen, DSP-Skins, Diagrammstile, Drehregler, Schieberegler, obere Wellen und Pegelanzeigen sind Looks für FluidEQ selbst, jede Art in einem eigenen Regal; Empfohlen öffnet mit einer Parade der neuesten. Legen Sie einen, den Sie haben, über seine Karte, seine Seite oder Ihre an; Kaufen behält einen mit Credits für immer, und einer, der noch unterwegs ist, unter Demnächst, lässt sich vor seinem Tag kaufen und kommt an diesem Tag an. Ein Look ändert nie den Klang.\nEin Fensterthema kleidet das ganze Fenster ein, samt Tasten, Schaltern, Schiebereglern, Menüs und Dialogen, und legt den Diagrammstil, die Drehregler, Schieberegler, obere Welle und Pegelanzeige an, die es mitbringt. Die Spalte Aussehen des Menüs ≡ listet, was Sie tragen: Drücken Sie einen Teil, um einen anderen zu wählen, oder sein ×, um ihn abzulegen. Die Filter der DSP-Seite, der Mikrofon-Seite und des Gaming-Labors werden zu Geräten des Themas, die Sie wie immer bedienen, und auch der Kompakte Player trägt es.\nDie Themen-Show wechselt Ihr Fenster von selbst. Drücken Sie Show auf den Karten der Themen, die Ihnen gefallen, und dann Play in der Titelleiste, in der Spalte für das Aussehen im Menü ≡ oder im Menü des kompakten Players. Im Bereich der Show legen Sie Abstand und Reihenfolge fest; drücken Sie dort auf ein Thema, um direkt zu ihm zu wechseln. Ein Thema, das Sie selbst wählen, geht immer vor, und Meins zurückholen bringt das Fenster zurück, das Sie davor hatten. Ist die Titelleiste dann voll, finden Sie Ein Bild von FluidEQ teilen im Menü ≡.',
  'help.plus.tip':
    'Die App sieht Ihre Karte nie. Credit-Pakete werden einmalig bezahlt; Plus verlängert sich, bis Sie kündigen, und nach der Kündigung läuft jede Szene bis zum angezeigten Datum weiter. Endet Plus, hören die Szenen und Looks, die es gegeben hat, auf und verlassen diesen Computer; was Sie mit Credits behalten haben, bleibt Ihres. Ein Konto bleibt auf bis zu fünf Computern angemeldet.',
  'help.plus.keywords':
    'Konto, anmelden, Anmeldung, Login, registrieren, Credits, Credit, Paket, kaufen, Preis, Preise, Kosten, Zahlung, bezahlen, Premium, kostenpflichtig, Szene, Abo, Abonnement, kündigen, Mitgliedschaft, Mitglied, E-Mail-Code, plus, plus holen, plus verwalten, plus verlängern, abo, monatlich, jährlich, fluidwallpapers, Themen-Show, Diashow, Thema automatisch wechseln',
  'help.plus.visualizers':
    'Szenen von FluidEQ und Mitgliedern, bereit für Ihre Musik.',
  'help.plus.lighting': 'Ihre RGB-Geräte folgen der Szene.',
  'help.plus.looks':
    'Looks für FluidEQ selbst, mit Credits, oder mit Plus ab dem Tag, an dem jeder hineinkommt. Das Herz zeigt, dass Ihnen einer gefällt, und „Empfohlen“ beginnt mit denen, die am besten gefallen.',
  'help.plus.fold':
    'Klappt die Leiste auf ihre Bilder zusammen; beim Überfahren mit der Maus öffnet sie sich wieder.',
  'help.plus.offerCaption': 'Plus, oben in der Galerie',
  'help.plus.offer':
    'Jede Szene der Galerie, auch die neuen, solange Sie Mitglied sind, hier und in FluidWallpapers.',
  'help.plus.get':
    'Öffnet die Tarife, monatlich oder jährlich; bezahlt wird auf der Seite von Stripe in Ihrem Browser.',
  'help.plus.creditName': 'Ein Credit',
  'help.plus.credit': 'Behält eine Szene für immer, mit oder ohne Plus.',

  'help.gallery.title': 'Die Szenen-Galerie',
  'help.gallery.intro':
    'In der Galerie finden Sie die Szenen von FluidEQ und die von Mitgliedern veröffentlichten Szenen. Mit einem Konto können Sie die Galerie durchstöbern. Hat eine Szene eine veröffentlichte Vorschau, läuft der stumme Zehn-Sekunden-Clip in einer Schleife, bis Sie weitergehen. Szenen ohne Clip zeigen ihr Titelbild. Eine mit einem Credit geholte Szene läuft zu Ihrer Musik und bleibt in Ihren Darstellungen. Mit Plus spielt jede Szene darin; ohne Plus öffnet die Galerie mit Plus.',
  'help.gallery.steps':
    'Öffnen Sie Plus → Szenen. Suchen Sie, sortieren Sie nach Beliebteste, Diese Woche oder Neueste, oder drücken Sie die Taste der Kategorien für ein Feld mit allen Kategorien und wählen Sie eine.\nÖffnen Sie eine Szene und drücken Sie Holen, um sie mit einem Credit zu behalten, dann Im Diagramm abspielen. Die Pfeile oder ← und → wechseln zwischen den Szenen.\nGeben Sie Ihren Szenen mit dem Herz ein Like, und melden Sie eine, die nicht dorthin gehört.',
  'help.gallery.tip':
    'Szenen in Ihren Darstellungen aktualisieren sich selbst, und die Seite einer Szene zeigt ihre aktuelle Version und was darin neu ist; es läuft nur die neueste Version. Eine Szene, die Sie veröffentlichen, erscheint, sobald der Macher von FluidEQ sie freigegeben hat. Im Studio öffnen zeigt, wie die eigenen Szenen von FluidEQ gemacht sind. Eine 3D-Szene zeigt das auf ihrer Karte und ihrer Seite an, mit den Tasten, die ihre Kamera bewegen. Während eine Szene läuft, wählt „Darstellung bearbeiten“ → Fensterfarben, was das Fenster trägt: Original, Farben oder Ambiente.',
  'help.gallery.keywords':
    'community-szenen, szenen herunterladen, szenen-galerie, visualizer herunterladen, download, durchsuchen, entdecken, likes',
  'help.gallery.search': 'Findet Szenen und Ersteller.',
  'help.gallery.sortName': 'Sortieren',
  'help.gallery.sort':
    'Beliebteste, meiste „Gefällt mir“ dieser Woche oder neueste.',
  'help.gallery.categoriesName': 'Kategorien',
  'help.gallery.categories':
    'Öffnet ein Feld mit allen Kategorien, ihrem Zeichen und wie viele Szenen jede hat; wählen Sie eine, um nur diese Art zu zeigen.',
  'help.gallery.app':
    'Zeigt die Szenen für FluidEQ, die für FluidWallpapers oder beide.',
  'help.gallery.mine':
    'Die Szenen, die Sie veröffentlicht haben, mit ihren „Gefällt mir“.',
  'help.gallery.cardName': 'Eine Szene',
  'help.gallery.card':
    'Das Bild öffnet die Szene. Holen bietet Plus an oder behält nur diese Szene für einen Credit, und mit dem Herz zeigen Sie, dass sie Ihnen gefällt.',
  'help.gallery.sceneCaption': 'Die Seite einer Szene',
  'help.gallery.back':
    'Zurück zur Galerie, dorthin, wo Sie sie verlassen haben.',
  'help.gallery.play':
    'Spielt die Szene im Diagramm ab. Eine Szene, die Sie noch nicht haben, bietet zuerst Plus an und daneben, nur diese mit einem Credit zu behalten.',
  'help.gallery.inspect':
    'Öffnet die Szene von FluidEQ im Studio, damit Sie sehen, wie sie gemacht ist.',

  'help.studio.title': 'Szenen im Studio bauen',
  'help.studio.intro':
    'Das Studio macht aus einer Beschreibung eine Szene. Ihr eigener KI-Assistent schreibt die Szene in einen Projektordner, und FluidEQ spielt jede Version zu Ihrer Musik ab, sobald sie gespeichert ist. Das Studio ist für jedes Konto kostenlos.',
  'help.studio.steps':
    'Öffnen Sie Plus → Szenen, drücken Sie Szene erstellen und dann Neues Projekt…. Geben Sie ihm einen Namen; FluidEQ legt seinen Ordner mit einer Szene an, die sich schon bewegt.\nBeschreiben Sie Ihre Idee, öffnen Sie den Ordner in Ihrem KI-Assistenten und fügen Sie den Prompt aus KI-Prompt kopieren ein.\nOder schreiben Sie in den Chat neben der Bühne, was sich ändern soll: Claude Code auf diesem Computer, mit Ihrem eigenen Abo angemeldet, bearbeitet die Szene und spielt jede Version. Jede Antwort behält ihre Version, mit Zurückholen. Ein leerer Chat bietet Ideen zum Start, vor allem Audioanzeigen, und bei einer geöffneten Szene Änderungen zum Ausprobieren. Das + im Nachrichtenfeld fügt ein Bild hinzu, zeigt vier Ideen, die sich mit Ihrer Musik bewegen, zum Auswählen oder Mischen, oder wählt für diese Nachricht eine Fähigkeit wie LED-Anzeigen oder Glas. Bei einem offenen Wunsch fragt der Chat zuerst nach der Richtung.\nBeobachten Sie die Bühne, während Dateien gespeichert werden, und probieren Sie die Testsignale aus. Dann Zu meinen Darstellungen, Veröffentlichen… oder Exportieren….\nSchreiben Sie unter Veröffentlichen… eine Zeile über die Szene oder klicken Sie auf Mit KI schreiben, dann auf Zur Prüfung senden: FluidEQ nimmt beim Senden die stumme Zehn-Sekunden-Vorschau für die Galerie mit dem Demo-Song auf.\nDie Pfeile neben dem Projektnamen blättern durch Ihre Projekte und zeigen, wo Sie stehen, etwa 3 von 23. Die Platte der Bühne öffnet Frequenzbereich und Neigung des Diagramms, dieselbe Einstellung wie im Menü Ansicht des Diagramms, und Strg+G zeigt oder verbirgt das Raster der Bühne.\nBeim Öffnen von „Veröffentlichen…“ wird eine Diagrammszene auf Raster und Skala geprüft: jede Frequenz auf ihrer Rasterlinie und jeder Pegel auf der dB-Skala, an zehn Stellen und auf drei Pegeln, eine davon mit eingeschalteter Neigung, und bis an die Ränder des Diagramms jenseits von 20 Hz und 20 kHz. Stimmt etwas nicht, sagt Veröffentlichen in Ihrer Sprache, was, und „Den Chat um eine Korrektur bitten“ übergibt es dem Chat der Szene.\nIn Abstimmen wird direkt nach einem Zurücksetzen dieselbe Schaltfläche zu „Rückgängig“ und holt zurück, was da war, auch die Arbeit der KI.',
  'help.studio.tip':
    'Doppelklicken Sie auf die Bühne für Vollbild. In eine FluidEQ-Szene hineinschauen… öffnet eine der eigenen Szenen von FluidEQ zum Lernen; sie kann nicht veröffentlicht werden. Szenen, die stark flackern oder zu aufwendig sind, werden zurückgehalten. Eine Szene, die Sie veröffentlichen, liest zuerst der Macher von FluidEQ, und sobald sie freigegeben ist, läuft sie für Sie überall kostenlos. Eine Szene kann mit bis zu 10 MB veröffentlicht werden, und ein Chat öffnet sich dort wieder, wo Sie ihn verlassen haben. Die KI des Studios ist auf Visualisierungen für Ihre Musik auf dem Raster des EQ spezialisiert und baut trotzdem, was Sie sich wünschen. Der Chat eines Projekts ist derselbe Chat im Studio von FluidWallpapers; solange FluidWallpapers darin antwortet, wartet, was Sie senden, bis es an der Reihe ist.',
  'help.studio.keywords':
    'szene erstellen, visualizer erstellen, szeneneditor, shader, GLSL, programmieren, ChatGPT, Claude, creator, hochladen, Chat, Studio-Chat, Änderung erbitten, Claude Code, Zurückholen, Versionen, grid and scale, frequency range, slope, ctrl+g, undo, reset, fluidwallpapers chat',
  'help.studio.project': 'Ihre Projekte und FluidEQ-Szenen zum Hineinschauen.',
  'help.studio.stageName': 'Bühne',
  'help.studio.stage':
    'Die Szene, live zu Ihrer Musik. Doppelklick für Vollbild. Ihre Platte öffnet Frequenzbereich und Neigung des Diagramms, und Strg+G zeigt oder verbirgt ihr Raster.',
  'help.studio.hears':
    'Was die Szene empfängt: Pegel, Schlag, Bass, Mitten, Höhen. Das Spektrum reicht von 10 Hz bis zur Grenze der Ausgabe, schraffiert, wo nichts gemessen wurde.',
  'help.studio.tabs':
    'Abstimmen testet die Welle und die eigenen Einstellungen der Szene, Code zeigt ihren Code, sobald Ihre KI ihn speichert, Leistung, wie sie hier läuft, und darunter ist „Was sie gerade hört“ geöffnet.',
  'help.studio.chat':
    'Bitten Sie Claude mit eigenen Worten um eine Änderung. Jede Antwort, die die Szene geändert hat, kann diese Version zurückholen.',
  'help.studio.signals': 'Testsignale, die nur diese Vorschau antreiben.',
  'help.studio.size': 'Testet die Szene im Vollbild.',

  'help.desktop.title': 'Desktop-Hintergründe',
  'help.desktop.intro':
    'FluidEQ zeichnet Szenen in sein Diagramm, seine Player und das Studio. Desktop-Hintergründe, 3D-Hintergründe und Szenen mit Schrift leben in FluidWallpapers, seiner Begleit-App, auf einem Monitor oder auf allen.',
  'help.desktop.steps':
    'Holen Sie sich FluidWallpapers auf fluidwallpapers.com. Während eine Szene im Diagramm läuft, öffnet „Eine Szene auf dem Desktop?“ im Menü Ansicht des Diagramms diese Szene dort; auch unten in der Leiste von Plus geht es dorthin.\nMelden Sie sich bei FluidWallpapers mit demselben Konto an: Plus spielt dort ebenfalls jede Szene.\nIst FluidWallpapers installiert, öffnen dieselben Schaltflächen es.',
  'help.desktop.tip':
    'Ein Plus-Abo und ein Guthaben an Credits für FluidEQ und FluidWallpapers: Mit demselben Konto zählen sie in beiden Apps.',
  'help.desktop.keywords':
    'hintergrundbild, wallpaper, live-wallpaper, animiertes hintergrundbild, bildschirmhintergrund, zweiter monitor, mehrere bildschirme, fluidwallpapers',

  'help.lighting.title': 'Dynamische Beleuchtung (Beta)',
  'help.lighting.intro':
    'Dynamische Beleuchtung lässt Tastatur, Maus, Mauspad, Headset und Ständer mit der Szene im Diagramm leuchten, über Windows Dynamic Lighting und Razer Chroma. Die Funktion ist in der Betaphase, also sagen Sie uns, wie sich Ihre Geräte verhalten.',
  'help.lighting.steps':
    'Öffnen Sie Plus → Dynamische Beleuchtung und schalten Sie sie ein, oder drücken Sie im Diagramm den Beleuchtungsknopf neben einer Szene.\nWählen Sie den Lichtstil dieser Szene – Szene, Farbwelle, Spektrum oder Beat-Welle – und stellen Sie ihre Helligkeit ein und worauf sie reagiert.\nKlicken Sie im Bereich Ihre Geräte auf ein Gerät, um es einzeln abzustimmen; mit Alle Geräte stimmen Sie wieder alle ab.',
  'help.lighting.tip':
    'Hält Windows ein Gerät für eine andere App zurück, nennt die Seite die Einstellung, die Sie ändern müssen, und öffnet sie für Sie. Razer-Geräte brauchen ein laufendes Razer Synapse, in dem Chroma Apps erlaubt sind.',
  'help.lighting.keywords':
    'RGB, RGB-beleuchtung, LED-beleuchtung, tastaturbeleuchtung, lichteffekte, lichtshow, ambientebeleuchtung, keyboard, RGB aktivieren, beleuchtung einschalten',
  'help.lighting.switch':
    'Lässt Ihre Geräte leuchten, während eine Szene läuft.',
  'help.lighting.browse': 'Öffnet die Galerie, um eine Szene zu wählen.',
  'help.lighting.previewName': 'Live-Vorschau des Schreibtischs',
  'help.lighting.preview':
    'Ihr eigener Schreibtisch, beleuchtet mit den Farben, die an ihn gesendet werden.',
  'help.lighting.devices':
    'Alle gefundenen Geräte. Klicken Sie auf eines, um es einzeln abzustimmen; „Alle Geräte“ über der Liste stimmt wieder alle auf einmal ab.',
  'help.lighting.style':
    'Szene, Farbwelle, Spektrum oder Beat-Welle, gespeichert für jede Szene.',

  'help.online.title': 'Mit Online-Medien hören',
  'help.online.intro':
    'Online-Medien spielt YouTube, YouTube Music, Bandcamp, Twitch und Suno in FluidEQ ab, aufgebaut wie die Bibliothek: die Seiten und Ihre letzten Suchanfragen in der Leiste, die Bedienleiste über der Seite. Was spielt, läuft wie jede andere App durch Ihren EQ; Wiedergabe und Anmeldung regelt jede Seite selbst.',
  'help.online.steps':
    'Wählen Sie in der Leiste eine Seite. Durchsuchen Sie sie über die Bedienleiste oder starten Sie etwas direkt auf der Seite.\nDrücken Sie eine letzte Suche, um sie auf der geöffneten Seite erneut auszuführen.\nWechseln Sie ruhig den Tab: Die Seite spielt weiter, und die Leiste am unteren Fensterrand folgt ihr.\nAktivieren Sie Nur ein Player, wenn FluidEQ und andere Player sich gegenseitig anhalten sollen, statt sich zu überlagern.',
  'help.online.tip':
    'Unter der FluidEQ-Engine läuft der Tab Online-Medien wie jede andere App durch Ihren EQ und das DSP-Rack. Unter Equalizer APO bleibt das Rack bei den Titeln der Bibliothek.',
  'help.online.keywords':
    'youtube, youtube music, bandcamp, twitch, suno, streaming, stream, web, webseite, browser, online, suchverlauf, letzte suchanfragen, abmelden, ausloggen, farben, dunkle seite',
  'help.online.sites':
    'Die Seiten. Ein Punkt daneben zeigt, dass sie gerade spielt. Die Nadel über der Leiste klappt sie auf die Symbole zusammen.',
  'help.online.recent':
    'Ihre früheren Suchen. Drücken Sie eine, um die geöffnete Seite erneut zu durchsuchen; ihr × vergisst sie.',
  'help.online.colours':
    'Färbt die Seite passend zu FluidEQ ein, nur auf Ihrem Bildschirm. Videos, Bilder und Logos bleiben unverändert, und Seiten mit hellem Design behalten ihre Farben.',
  'help.online.signOut':
    'Löscht alle Anmeldungen, Cookies und zwischengespeicherten Seiten des Players.',
  'help.online.navName': 'Zurück, vor und neu laden',
  'help.online.nav':
    'Durch die geöffneten Seiten blättern oder die Seite neu laden.',
  'help.online.search':
    'Durchsucht die geöffnete Seite und merkt sich die Suche unter Letzte Suchanfragen.',

  'help.library.title': 'Ihre Bibliothek durchstöbern und ordnen',
  'help.library.intro':
    'Die Bibliothek bringt Musik und Videos Ihrer Laufwerke auf eine Seite: die Regale in der Leiste, eine Bedienleiste zum Finden und Anordnen und darunter, wo Sie gerade sind. Cover und Details stammen aus den Tags der Dateien, die der Tag-Editor in Ordnung bringt.',
  'help.library.steps':
    'Drücken Sie unten in der Leiste Ordner hinzufügen und wählen Sie den Ordner mit Ihrer Musik. Die Statuszeile unter der Seite zeigt, wann die Bibliothek aktuell ist.\nWählen Sie ein Regal: Alben, Interpreten, Genres, Songs, Ordner (Ihre Ordner öffnen sich darunter als Baum), Videos oder eine Playlist. Ein Video spielt in der Seite, mit einem Tab Untertitel für seine Untertitel.\nSuchen Sie über die Bedienleiste, zeigen Sie das Regal als Details, Raster oder Cover Flow und ordnen Sie es mit Sortieren. Die Pfeile gehen durch die besuchten Orte zurück und vor.\nÖffnen Sie ein Album, einen Interpreten oder einen Ordner für seine Songs. Der Name eines Interpreten öffnet überall seine Seite: seine Alben und jeden Song, auf dem er zu hören ist.\nUm Tags zu korrigieren, klicken Sie mit der rechten Maustaste auf einen Song, mehrere Songs oder ein Album und wählen Tags bearbeiten (Strg+I) oder Tags automatisch korrigieren (Strg+Umschalt+I). Ein einzelner Song öffnet sich neben der Seite; ein Album, ein Ordner oder eine Auswahl öffnet sich als Seite.\nPrüfen Sie die Änderungen und drücken Sie Speichern. Die Dateien werden im Hintergrund geschrieben, und die Karte in der Ecke bietet Rückgängig an, das die alten Tags zurückbringt.\nZiehen Sie den Rand einer Spaltenüberschrift, um nur diese Spalte zu verbreitern; die Liste scrollt seitlich, sobald sie breiter als die Seite ist, und ein Doppelklick auf einen Rand holt die Tabelle zurück, die passt. Klicken Sie mit der rechten Maustaste auf eine Playlist, in der Leiste oder unter den Playlists, um sie abzuspielen, zu Als Nächstes hinzuzufügen, umzubenennen oder zu löschen.\nDer laufende Song bekommt neue Tags sofort: Er pausiert kurz und spielt weiter. Ein eingegebener Album-Interpret füllt die Songs ohne Interpret, und das Menü des Covers gibt jedes Cover, das das Album zeigt, allen Songs.',
  'help.library.tip':
    'Zeigen Sie auf die FluidEQ-Schaltfläche in der Windows-Taskleiste, um Zurück, Wiedergabe und Weiter zu nutzen, auch wenn das Fenster minimiert ist. Ziehen Sie Musik auf die Bibliothek, um sie abzuspielen. Die Bibliothek braucht die Dateien dort, wo sie sie gefunden hat: Schließen Sie ein Laufwerk wieder an oder fügen Sie einen verschobenen Ordner neu hinzu. Ein Titel, dessen Datei sich nicht öffnen lässt, wird übersprungen, und die Leiste sagt, welcher. Ein Song in 5.1 oder 7.1 spielt mit allen Kanälen, zusammengeführt auf die beiden, über die Sie hören. Er klingt so laut wie dieselbe Musik in Stereo, und die Anzeige unter Ihren Ausgängen zeigt jeden seiner Kanäle.',
  'help.library.keywords':
    'musikplayer, mediathek, musiksammlung, eigene musik, musik hinzufügen, abspielen, künstler, interpreten, wiedergabeliste, MP3, FLAC, WAV, AAC, dateiformate, scannen, ordnerbaum, cover flow, raster, sortieren, untertitel, metadaten, ID3-tags, tags bearbeiten, tag-editor, dateien umbenennen, albumcover, musicbrainz, rückgängig, Playlists, Neue Playlist, columns, column width, resize columns, right-click, playlist menu, rename playlist, delete playlist',
  'help.library.shelvesName': 'Regale',
  'help.library.shelves':
    'Was die Bibliothek enthält, mit der Anzahl auf jedem Regal. Ordner öffnet darunter einen Baum Ihrer Ordner.',
  'help.library.playlists':
    'Alle Ihre Playlists, wo auch neue entstehen; darunter Favoriten und Ihre eigenen.',
  'help.library.addFolder':
    'Fügt einen Ordner mit Musik oder Videos hinzu. Ihre Ordner darunter listet sie auf und entfernt einen.',
  'help.library.history': 'Geht durch die geöffneten Orte zurück und vor.',
  'help.library.search':
    'Findet Songs, Interpreten und Alben in der ganzen Bibliothek.',
  'help.library.views': 'Details, Raster oder Cover Flow, für jedes Regal.',
  'help.library.sort':
    'Ordnet das Regal nach Titel, Interpret, Jahr, zuletzt hinzugefügt, meistgespielt und mehr. Der Pfeil kehrt die Reihenfolge um.',
  'help.library.upNext':
    'Öffnet und schließt den rechten Bereich: den laufenden Song, Als Nächstes, Details und Songtext.',
  'help.library.album':
    'Öffnet das Album. Mit der rechten Maustaste spielen, einreihen, ablegen oder taggen Sie es ganz.',
  'help.library.rescan':
    'Zeigt, ob die Bibliothek aktuell ist. Erneut einlesen prüft Ihre Ordner auf Änderungen; Neu einlesen erzwingen daneben liest jede Datei von vorn.',
  'help.library.tagsCaption':
    'Ein Album im Tag-Editor, nach dem automatischen Korrigieren',
  'help.library.fixAuto':
    'Ergänzt Fehlendes aus den Dateinamen, dem Ordnernamen, einer .cue-Datei und dem, worin die meisten Songs übereinstimmen, mit dem Bild des Ordners als Cover. Nichts wird online nachgeschlagen.',
  'help.library.searchWeb':
    'Öffnet das Album auf MusicBrainz in Ihrem Browser. FluidEQ lädt nichts herunter.',
  'help.library.cover':
    'Ein Cover für alle Songs. Drücken Sie darauf, um ein Bild auszuwählen, einzufügen oder zu suchen, oder ziehen Sie ein Bild darauf.',
  'help.library.albumFields':
    'Werte, die einmal für alle Songs eingetragen werden. Geändertes ist farbig, ein ersetzter Wert steht durchgestrichen darunter; der Pfeil setzt den alten zurück.',
  'help.library.findReplace':
    'Findet Wörter in allen Titeln und ersetzt sie auf einmal.',
  'help.library.fileNames':
    'Benennt die Dateien nach einem Muster aus ihren Tags um. Jeder neue Name steht unter seinem Song, der alte durchgestrichen.',
  'help.library.sheet':
    'Nummer, Titel und Interpret jedes Songs, bearbeitet wie in einer Tabelle. Ziehen Sie eine Zeile am Griff und drücken Sie dann Nach Reihenfolge nummerieren.',
  'help.library.save':
    'Schreibt die Änderungen; vorher ändert sich nichts auf dem Datenträger. Verwerfen verwirft alle.',
  'help.library.changesCaption': 'Änderungen: was Speichern schreiben wird',
  'help.library.changes':
    'Alles, was Speichern schreiben wird, gezählt. Solange der Editor offen ist, steht es an der Stelle von Als Nächstes.',
  'help.library.changesAlbum':
    'Was sich bei allen Songs ändert. Ein Wert, wo vorher keiner war, ist grün; ein ersetzter zeigt den alten durchgestrichen.',
  'help.library.changesSongs':
    'Die eigenen Änderungen jedes Songs, danach die Dateien, die einen neuen Namen bekommen.',

  'help.queue.title': 'Alben, Als Nächstes und Songtexte',
  'help.queue.intro':
    'Ein Album öffnet sich unter seinem Cover, ohne das Laufende anzuhalten. Daneben zeigt der rechte Bereich den laufenden Song über drei Tabs: Als Nächstes, die Details des Songs und seinen Songtext.',
  'help.queue.steps':
    'Öffnen Sie ein Album und drücken Sie Wiedergeben, oder drücken Sie einen Song, um dort zu beginnen. Ein zweiter Druck auf einen Song startet ihn von vorn.\nDie Linie, die zeigt, wo der Song steht, liegt über seiner eigenen Welle: Kräftig ist, wie laut er klingt, blass, wie weit seine Spitzen reichen. Zeigen Sie darauf, um die Zeit dort zu lesen, und klicken Sie, um dorthin zu springen.\nKlicken Sie mit der rechten Maustaste auf einen Song für Zur Warteschlange, Zu Favoriten hinzufügen oder Zu Playlist hinzufügen; mehrere wählen Sie mit Strg oder Umschalt.\nDrücken Sie in Als Nächstes einen Song, um ihn sofort zu spielen, ziehen Sie ihn, um die Reihenfolge zu ändern, oder zeigen Sie darauf und drücken Sie ×, um ihn herauszunehmen.\nAktivieren Sie Weiterspielen, um nach dem Ende der Liste mit mehr aus demselben Genre fortzufahren. Überraschen lassen, unten in Als Nächstes und in der Wiedergabeleiste, startet einen zufälligen Song Ihrer Bibliothek und spielt in seinem Stil weiter.\nSongtext zeigt die Worte aus den Tags des Songs oder aus einer gleichnamigen .lrc- oder .txt-Datei daneben. Zeitgesteuerte Zeilen folgen dem Song Wort für Wort.\nKein Songtext oder der falsche? Anderen Songtext finden sucht den Song online in Ihrem Browser. Importieren Sie die heruntergeladene Datei, fügen Sie den Text ein oder ziehen Sie die Datei auf den Tab; FluidEQ bewahrt ihn beim Song auf.\nKlicken Sie mit der rechten Maustaste auf einen Song in Als Nächstes, um ihn abzuspielen, mit Stern zu markieren, im Explorer zu zeigen oder herauszunehmen.\nDas Menü eines Songs oder Albums wählt auch seinen Klang: ein Preset, einen gespeicherten EQ, Smart EQ oder Mit KI abstimmen.',
  'help.queue.tip':
    'In Karaoke öffnen macht aus dem Songtext ein Karaoke im Karaoke-Editor, wo sich das Timing korrigieren lässt. Unter Windows ziehen Sie Musikdateien oder Ordner auf den Kompakten Player, um sie der Bibliothek hinzuzufügen und einzureihen. Ein Song mit Texten in anderen Sprachen bietet sie auch im Reiter Liedtext an, als eine Wahl, die beim Song bleibt.',
  'help.queue.keywords':
    'warteschlange, als nächstes, nächster song, zufallswiedergabe, wiederholen, favoriten, playlist, weiterspielen, autoplay, überraschen, zufall, läuft gerade, songtext, liedtext, lrc, synchronisiert, lrclib, genius, musixmatch, karaoke, reihenfolge',
  'help.queue.recordCaption': 'Ein geöffnetes Album',
  'help.queue.place':
    'Wo Sie sind: das Regal, dann das Album. Drücken Sie das Regal, um dorthin zurückzukehren.',
  'help.queue.artist':
    'Öffnet die Seite des Interpreten: seine Alben und jeden Song, auf dem er zu hören ist.',
  'help.queue.fix':
    'Öffnet das Album im Tag-Editor, mit den Vorschlägen der Korrektur bereits eingetragen.',
  'help.queue.actionsName': 'Die Schaltflächen des Albums',
  'help.queue.actions':
    'Wiedergeben, Zufallswiedergabe, Zur Warteschlange, Im Explorer anzeigen und das Menü des Albums: Favoriten, Playlists, Tags bearbeiten und mehr.',
  'help.queue.albumSound':
    'Ein Klang für dieses Album, ein gespeicherter EQ oder ein Preset, der bei jedem seiner Songs spielt.',
  'help.queue.filter':
    'Grenzt beim Tippen die Songs dieses Albums ein. Die Suche in der Bedienleiste durchsucht die ganze Bibliothek.',
  'help.queue.songsName': 'Die Songs',
  'help.queue.songs':
    'Drücken Sie einen Song, um ihn zu spielen. Die Balken markieren den laufenden, der Stern Ihre Favoriten; die rechte Maustaste öffnet sein Menü.',
  'help.queue.paneCaption': 'Der rechte Bereich, auf Als Nächstes',
  'help.queue.now':
    'Der laufende Song. Der Name des Interpreten öffnet seine Seite.',
  'help.queue.tabs':
    'Als Nächstes, die Details des Songs (Datei, Format und Lautheit) und sein Songtext. Bei einem Video heißt der letzte Tab Untertitel.',
  'help.queue.keep':
    'Wenn die Liste endet, geht es mit mehr aus demselben Genre weiter, danach mit einer Überraschung.',
  'help.queue.rowsName': 'Was als Nächstes spielt',
  'help.queue.rows':
    'Der Rest dessen, was Sie gerade hören, mit seinem Album als Überschrift. Drücken Sie einen Song, um ihn sofort zu spielen, ziehen Sie ihn zum Umordnen, zeigen Sie darauf für sein ×.',
  'help.queue.picks':
    'Songs, die Sie hinzugefügt haben, nach dem Rest des Albums, in der Reihenfolge des Hinzufügens.',
  'help.queue.surprise':
    'Sofort ein zufälliger Song aus Ihrer Bibliothek, danach mehr in seinem Stil. Der Pfeil daneben führt zurück zu dem, was lief.',
  'help.queue.lyricsCaption': 'Songtext und Anderen Songtext finden',
  'help.queue.lyricsLine':
    'Die gesungene Zeile, Wort für Wort hervorgehoben. Drücken Sie eine Zeile, um ab dort zu spielen.',
  'help.queue.sourceName': 'Herkunft',
  'help.queue.source':
    'Die Tags des Songs oder die Songtext-Datei daneben, mit Namen. Der Papierkorb löscht eine beim Song aufbewahrte Songtext-Datei; Text in der Songdatei selbst wird nie verändert.',
  'help.queue.karaoke':
    'Startet aus diesem Songtext ein Karaoke im Karaoke-Editor, wo sich das Timing korrigieren lässt.',
  'help.queue.findOther':
    'Öffnet die Suche (rechts zu sehen), um einen anderen Songtext hereinzuholen.',
  'help.queue.sites':
    'Sucht den Song auf LRCLIB (freie, zeitgesteuerte Songtexte), Genius oder Musixmatch, in Ihrem Browser. FluidEQ lädt selbst keine Songtexte.',
  'help.queue.import':
    'Bewahrt den Text beim Song auf: eine heruntergeladene Datei, eingefügter Text oder eine auf den Tab gezogene Datei (.lrc, .srt, .vtt, .ttml, .json, .yaml oder .txt).',

  'help.karaoke.title': 'Mit Karaoke singen',
  'help.karaoke.intro':
    'Karaoke stellt Ihre eigenen Lieder auf eine Bühne: der Text, während er gesungen wird, die Akkorde und ein Tonhöhenstreifen, der Ihre Stimme an den Noten des Lieds zeigt und jede Zeile bewertet. Ihre Titel stehen wie in der Bibliothek in einer Liste daneben, und ein Lied spielt über den Player der Bibliothek, mit Ihren Klangeinstellungen.',
  'help.karaoke.steps':
    'Öffnen Sie Karaoke und drücken Sie + neben Titel, um Dateien oder einen ganzen Ordner hinzuzufügen: jedes Lied mit seiner Textdatei. Ein Doppelklick auf ein Lied startet das Singen.\nNutzen Sie die Zeile oben auf der Bühne: Tonhöhe und Akkorde blenden den Tonhöhenstreifen und die Akkordchips ein und aus, jeweils für sich; Szene, Cover, Video oder Keiner wählt, was hinter dem Text steht. Mit Szene erscheint daneben die Szenenauswahl.\nSchalten Sie das Mikrofon in der Ecke des Tonhöhenstreifens ein und singen Sie. Jede Note ist ein Kasten, Ihre Stimme eine Linie hindurch: grün getroffen, gelb knapp daneben, rot daneben. Jede Note erhält ihr Urteil, sobald sie endet.\nUnter dem Streifen ist jede Zeile des Lieds eine Reihe von Zellen mit ihrer Wertung. Drücken Sie eine Zeile, um sie ab kurz davor noch einmal zu singen. Am Ende zeigt die Zusammenfassung Ihre Punkte von 10.000, die schwierigste Stelle, einen Tipp und jede Zeile im Vergleich zu Ihrem Bestwert; Ergebnisse ansehen öffnet sie wieder.\nÖffnen Sie Mix-Einstellungen in der Playerleiste für die Lautstärke, den Melodieton, das Playback und, sobald der Editor das Lied getrennt hat, die Führungsstimme: die Stimme des Sängers unter der Musik, so laut Sie möchten.\nIm Vollbild gehört das Fenster der Bühne. Die Zeile und die Playerleiste treten nach einigen ruhigen Sekunden zurück: Führen Sie den Zeiger an den oberen Rand für die Kopfzeile oder an den unteren für die Leiste, oder heften Sie beide mit den Tasten neben Vollbild an.',
  'help.karaoke.tip':
    'Eine Textdatei nur mit Worten enthält keine Noten, daher steht auf dem Streifen nichts zum Mitsingen oder Bewerten; UltraStar-Dateien bringen sie mit, und der Karaoke-Editor kann sie ergänzen. Akkorde kommen aus den eigenen Dateien des Lieds, wenn es welche hat, einem Akkordblatt neben dem Lied oder Akkorden in seiner Textdatei, sonst werden sie aus der Musik ermittelt. Das Mikrofon wird auf diesem Computer nach Pegel und Tonhöhe analysiert; FluidEQ zeichnet es nie auf und gibt es nie über Ihre Lautsprecher wieder. Karaoke rechnet die Verzögerung Ihres Mikrofons heraus, sodass jede Note dort gewertet wird, wo Sie sie gesungen haben. Ein Song mit Texten in anderen Sprachen bietet sie unter „Sprache des Textes“ in der Leiste der Bühne an: Die gewählte Sprache wird zum Text, das Original steht klein darunter.',
  'help.karaoke.keywords':
    'mitsingen, songtext anzeigen, lyrics, mic, pitch, mikrofon einrichten, punkte, bewertung, akkorde, führungsstimme, vollbild, lieder hinzufügen, LRC, UltraStar',
  'help.karaoke.stageCaption':
    'Die Bühne: Text, Akkorde, Ihre Tonhöhe und Ihre Punkte',
  'help.karaoke.guides':
    'Tonhöhe zeigt den Notenstreifen, Akkorde die Akkordchips. Beide schalten Sie einzeln ein und aus; sind beide aus, zeigt die Bühne nur den Text.',
  'help.karaoke.background':
    'Was hinter dem Text steht: die Szene, das Cover des Lieds, sein Video oder nichts. Cover und Video gibt es, wenn das Lied sie mitbringt.',
  'help.karaoke.maker':
    'Öffnet das Lied im Karaoke-Editor, um Timing, Text oder Noten zu korrigieren.',
  'help.karaoke.textSize':
    'Macht den Text größer oder kleiner, passend zum Abstand, aus dem Sie singen.',
  'help.karaoke.micSettings':
    'Welches Mikrofon Sie verwenden, wie laut es Sie hört und seine Lautstärke. Es leuchtet, solange das Mikrofon an ist.',
  'help.karaoke.fullScreen':
    'Gibt das ganze Fenster der Bühne; ein Doppelklick auf die Bühne tut dasselbe. Im Vollbild halten zwei weitere Tasten hier die Kopfzeile oder die Playerleiste auf dem Bildschirm.',
  'help.karaoke.chords':
    'Der eben gespielte Akkord, der gerade klingende, hervorgehoben, und die nächsten zwei.',
  'help.karaoke.pitch':
    'Die zu singenden Noten als Kästen und Ihre Stimme als Linie hindurch: grün getroffen, gelb knapp daneben, rot daneben. Ziehen Sie ihn, um durch das Lied zu gehen, und ziehen Sie den Griff darüber, um ihn höher zu machen.',
  'help.karaoke.micToggle':
    'Schaltet das Mikrofon ein oder aus. Solange es zuhört, steht daneben die Note, die Sie singen.',
  'help.karaoke.score':
    'Jede Zeile als Reihe von Zellen, eine je Note, in der Farbe ihres Urteils, dazu Ihr laufender Punktestand und Ihre Serie. Drücken Sie eine Zeile, um sie noch einmal zu singen.',
  'help.karaoke.playlistCaption': 'Ihre Titel, neben der Bühne',
  'help.karaoke.search':
    'Findet ein Lied in der Liste nach Titel oder Dateiname.',
  'help.karaoke.add':
    'Dateien oder einen Ordner hinzufügen, die Liste nach Ordnern gruppieren oder sie leeren.',
  'help.karaoke.fold':
    'Klappt die Liste weg und gibt der Bühne den Platz. Die Taste Playlist am Anfang der Bühnenzeile holt sie zurück.',
  'help.karaoke.singingName': 'Das Lied auf der Bühne',
  'help.karaoke.singing':
    'Es trägt bewegte Balken, solange es gesungen wird. Ein Klick wählt ein Lied, ein Doppelklick startet es; zeigen Sie auf eine Zeile, um sie nach oben oder unten zu schieben oder aus der Liste zu nehmen.',
  'help.karaoke.folderName': 'Ein Ordner',
  'help.karaoke.folder':
    'Ist die Liste nach Ordnern gruppiert, klappt ein Druck auf einen Ordner seine Lieder ein oder wieder auf. Die Zahl ist die Anzahl seiner Lieder.',
  'help.karaoke.mixCaption':
    'Mix-Einstellungen, in der Playerleiste am unteren Fensterrand',
  'help.karaoke.volume':
    'Die Lautstärke Ihres Computers, derselbe Regler wie in der Leiste jedes Tabs. Sein Symbol schaltet stumm.',
  'help.karaoke.melody':
    'Ein Ton, der die Noten des Lieds spielt, zum Mitsingen. Seine Taste schaltet ihn ein oder aus.',
  'help.karaoke.backing':
    'Die Musik: das Lied selbst oder sein Playback, sobald der Karaoke-Editor die Stimme davon getrennt hat.',
  'help.karaoke.vocal':
    'Die Stimme des Sängers selbst, unter das Playback gelegt, wenn das Lied getrennt wurde. Auf null für die Musik allein.',
  'help.karaoke.scene':
    'Mit der Szene hinter dem Text: wie stark sie durchscheint und wie unscharf sie ist. Karaoke behält eigene Werte, getrennt vom Diagramm.',
  'help.karaoke.micCaption': 'Mikrofoneinstellungen',
  'help.karaoke.micInput': 'Das Mikrofon, in das Sie singen.',
  'help.karaoke.micOn':
    'Startet oder beendet das Zuhören. Ob es an ist, steht oben rechts im Feld.',
  'help.karaoke.micLevel':
    'Wie laut das Mikrofon Sie gerade hört. Singen Sie und sehen Sie zu, wie es sich bewegt.',
  'help.karaoke.micVolume':
    'Hebt ein Mikrofon an, das zu leise ist, um Ihre Tonhöhe zu erkennen, oder senkt eines, das zu laut ist.',
  'help.karaoke.scoreCaption': 'Die Zusammenfassung am Ende eines Lieds',
  'help.karaoke.total':
    'Ihre Punkte von 10.000, ihre Bewertung und wie sie gegenüber Ihrem Bestwert für dieses Lied dastehen.',
  'help.karaoke.statsName': 'Treffsicherheit · Im Takt · Noten',
  'help.karaoke.stats':
    'Wie viel der Zeit Sie innerhalb der Noten gesungen haben, bei wie vielen Noten Sie rechtzeitig eingesetzt haben und wie viele Sie getroffen haben, darunter jedes Urteil gezählt.',
  'help.karaoke.hardest':
    'Die Zeile, die Ihnen am meisten Mühe gemacht hat, und warum, darunter ein Tipp für das nächste Mal.',
  'help.karaoke.practise':
    'Springt kurz vor diese Zeile zurück, damit Sie sie noch einmal singen.',
  'help.karaoke.again': 'Das ganze Lied noch einmal, von vorn.',
  'help.karaoke.map':
    'Jede Zeile mit ihrer Bewertung und wie viele Punkte sie sich seit Ihrem Bestwert verändert hat. Drücken Sie eine Zeile, um sie zu üben.',
  'help.karaoke.attempts':
    'Ihre letzten Versuche mit diesem Lied, darunter dieser und Ihr bester.',

  'help.maker.title': 'Im Karaoke-Editor erstellen',
  'help.maker.intro':
    'Der Karaoke-Editor macht aus einem Lied ein Karaoke zum Mitsingen: den Text, wann jedes Wort gesungen wird, und die Noten der Melodie. Er öffnet das Lied auf der Bühne in einem einzigen Editor: oben die Werkzeuge, darunter der Klang des Lieds mit Text und Noten und eine Live-Vorschau, wie die Bühne sie zeigen wird.',
  'help.maker.steps':
    'Drücken Sie auf der Karaoke-Bühne Im Editor öffnen. Drücken Sie Liedtext und fügen Sie den Text ein oder laden Sie eine Textdatei, eine Zeile pro Reihe, jede Wiederholung ausgeschrieben.\nDrücken Sie Timing und Melodie erkennen, damit FluidEQ heraushört, wann jedes Wort gesungen wird und welche Noten es tragen, oder Übernehmen und Zeiten aufnehmen, um jede Zeile selbst beim Abspielen einzutippen. Beim ersten Mal werden die nötigen KI-Modelle heruntergeladen.\nPrüfen Sie das Ergebnis im Raster: Die Wörter liegen in Bahnen über den Noten, und die Noten sind so gezeichnet wie auf der Bühne. Ziehen Sie ein Wort oder eine Note, um sie zu verschieben, oder ihre Kante, um die Länge zu ändern. Noten auswählen zieht einen Rahmen um mehrere; Noten zeichnen zeichnet neue.\nBewegen Sie sich mit der Übersicht unter dem Raster durch das Lied, oder ziehen Sie mit der mittleren Maustaste irgendwo im Raster, um Zeit und Tonhöhe zugleich zu verschieben. Der Tonhöhenbereich am linken Rand des Rasters zoomt und verschiebt die Noten. Text folgen hält die Abspielposition im Blick und blättert um, wenn sie den Rand erreicht.\nDrücken Sie Im Player verwenden, um es auf der Bühne zu singen. Exportieren speichert es als FluidEQ-Projekt, UltraStar-TXT, LRC oder erweitertes LRC; ein Lied aus Ihrer Bibliothek lässt sich mit In Bibliothek speichern auch dorthin zurückschreiben.',
  'help.maker.editorCaption':
    'Der Editor: der Klang des Lieds, sein Text und seine Noten',
  'help.maker.gridName': 'Das Raster',
  'help.maker.grid':
    'Oben der Klang des Lieds, darunter sein Text in drei Bahnen und seine Noten als Kästen im Tonhöhenraster, so wie die Bühne sie zeichnet. Ziehen Sie mit der mittleren Maustaste, um sich in Zeit und Tonhöhe zu bewegen.',
  'help.maker.pitchRange':
    'Wo das Raster in der Tonhöhe steht, gemessen am ganzen Bereich. Ziehen Sie die Enden zum Zoomen, die Mitte zum Verschieben; ein Doppelklick passt es an die Noten an.',
  'help.maker.overview':
    'Das ganze Lied, der im Raster gezeigte Teil eingerahmt. Ziehen Sie den Rahmen zum Verschieben, seine Kanten zum Zoomen.',
  'help.maker.follow':
    'Hält die Abspielposition beim Abspielen im Blick und blättert um, wenn sie den Rand erreicht.',
  'help.maker.preview':
    'Der Text so, wie die Bühne ihn zeigen wird, während das Lied spielt. Der A-Regler ändert die Schriftgröße; blenden Sie die Vorschau für mehr Platz aus.',
  'help.maker.checked':
    'Wie viele Wörter Sie von Hand angepasst haben und wie viele noch so sind, wie sie erkannt oder importiert wurden, daneben die Noten, Wörter und Prüfungen des Lieds.',

  'help.maker.lyricsCaption': 'Der Text, und wann jedes Wort gesungen wird',
  'help.maker.reference':
    'Das ganze Lied als Text, eine Zeile pro Reihe. Einfügen oder eine Datei laden; FluidEQ entnimmt daraus das Timing.',
  'help.maker.timing':
    'Alle Wörter der Reihe nach, mit der Zahl der bereits getimten. Ein Druck öffnet eines zum Bearbeiten.',
  'help.maker.word':
    'Wo das gewählte Wort beginnt und wie lange es dauert. Seine Kante zu verschieben gibt oder nimmt dem Nachbarwort Zeit; die Zeile behält ihre Länge.',
  'help.maker.toolsCaption':
    'Reparaturwerkzeuge und die KI-Modelle, die sie brauchen',
  'help.maker.separate':
    'Trennt die Aufnahme in Stimme und Musik. Das Karaoke kann dann ohne den Sänger spielen, der Regler Führungsstimme holt die Stimme darunter zurück, und die Erkennung hört den Text deutlicher.',
  'help.maker.loadVocals':
    'Nutzen Sie eine Nur-Gesang-Datei, die Sie schon haben, statt hier eine zu trennen.',
  'help.maker.redetectTiming':
    'Hört die getrennte Stimme erneut an und setzt die Zeiten der vorhandenen Wörter neu. Es wartet, bis die Stimme getrennt ist.',
  'help.maker.redetectNotes':
    'Hört die getrennte Stimme erneut nach der Melodie ab und schreibt die Noten unter dem Text neu. Es wartet, bis die Stimme getrennt ist.',
  'help.maker.models':
    'Was jedes Modell braucht und ob es auf diesem Rechner liegt. Sie werden beim ersten Gebrauch geladen.',
  'help.maker.idle':
    'Ob ein Modell zwischen zwei Läufen im Speicher bleibt, und wie lange. Freigeben schafft Speicher; Behalten lässt den nächsten Lauf sofort beginnen.',

  'help.makerBar.caption': 'Die Werkzeuge oben im Editor',
  'help.makerBar.import':
    'Öffnet eine Karaoke-Datei oder ein gespeichertes Projekt und behält das bereits geladene Audio.',
  'help.makerBar.lyrics': 'Die Wörter und ihr Timing, in einem Fenster.',
  'help.makerBar.timing':
    'Verschiebt Wörter und Noten gemeinsam, für ein Lied, das von der ersten Sekunde an zu früh oder zu spät läuft.',
  'help.makerBar.language':
    'In welcher Sprache die Wörter stehen, und eine zweite daneben, damit beide gesungen werden können.',
  'help.makerBar.record':
    'Lassen Sie das Lied laufen und drücken Sie am Anfang und Ende jeder Zeile eine Taste. Das Timing kommt aus Ihren Anschlägen.',
  'help.makerBar.select':
    'Ziehen Sie einen Rahmen um Noten, um sie gemeinsam zu verschieben oder zu löschen.',
  'help.makerBar.paint': 'Zeichnen Sie die Melodie direkt auf das Tonraster.',
  'help.makerBar.repair':
    'Trennt die Stimme von der Musik und hört erneut nach Text oder Melodie, mit den KI-Modellen, die dafür nötig sind.',
  'help.makerBar.export':
    'Schreibt das fertige Karaoke als FluidEQ-Projekt, UltraStar TXT, LRC oder erweitertes LRC.',
  'help.makerBar.apply':
    'Übergibt das fertige Karaoke an die Bühne und schließt den Editor.',
  'help.maker.tip':
    'Die Erkennung ist ein Anfang: Spielen Sie kurze Abschnitte ab und korrigieren Sie Wörter und Noten an der Aufnahme. Wenn Sie zuerst die Stimme von der Musik trennen, hört die Erkennung den Text deutlicher, und der Player bekommt seinen Regler für die Führungsstimme. Modelle brauchen beim ersten Mal eine Verbindung und Speicherplatz; verwenden Sie Audio und Texte, die Sie bearbeiten dürfen. Um einen Song in einer anderen Sprache zu singen, wählen Sie „Sprache hinzufügen“ und fügen seinen Text ein, eine Zeile pro Zeile des Songs; jede Zeile zeigt, ob ihre Silben zu den Noten passen. „Nummeriert kopieren“ kopiert die Zeilen des Songs mit ihren Nummern, um sie anderswo zu übersetzen, und „Für KI kopieren“ fügt eine Bitte um eine singbare Übersetzung für eine Chat-KI hinzu; fügen Sie die Antwort wieder ein, und ihre nummerierten Zeilen ordnen sich von selbst zu.',
  'help.maker.keywords':
    'gesang entfernen, vocals, vocal remover, instrumental, acapella, stems, spuren trennen, gesang isolieren, lyrics synchronisieren, timing, melodie, noten, tonhöhe, transkribieren, modelle herunterladen, karaoke erstellen, editor',

  'help.share.title': 'Audio zwischen Computern teilen',
  'help.share.intro':
    'Audio teilen verbindet Computer im selben privaten Netzwerk zu einer Gruppe, und jeder spielt den Ton der anderen: Egal an welchem Sie sitzen, Sie hören die übrigen. Jeder Computer sendet seinen eigenen Ton unverändert direkt an die anderen und sendet nie zurück, was er empfängt, daher gibt es kein Echo; der Computer, an dem Sie hören, wendet seinen eigenen EQ, seine Kurven und sein DSP an. Das ist etwas anderes als das Spiegeln auf ein zweites Gerät an einem Computer.',
  'help.share.steps':
    'Öffnen Sie auf einem Computer Audio teilen, drücken Sie Computer hinzufügen und dann Code kopieren. Beginnen Sie leise.\nDrücken Sie auf dem anderen Computer Computer hinzufügen, fügen Sie den Code unter Code des anderen Computers ein und drücken Sie Verbinden. Beide Computer spielen sich sofort gegenseitig. Verbinden Sie weitere Computer genauso: Jeder kommt in die ganze Gruppe, und Computer, die über einen anderen dazukommen, erscheinen mit ausgeschaltetem Empfangen, bis Sie es einschalten.\nIn Die ganze Gruppe hat jeder Computer zwei Schalter, Empfangen und Senden; Teilen schaltet den Ton dieses Computers für alle ab. Ihr Mix regelt die Lautstärke von Dieser PC und eine pro Computer.\nPausieren, Fortsetzen und Trennen stehen im Menü jedes Computers. Ein abwesender Computer bleibt als Offline aufgelistet, und die Gruppe findet sich nach einem Neustart, dem Ruhezustand, einem Netzwerkausfall oder einem Engine-Wechsel von selbst wieder.\nAktivieren Sie Fluid neben Teilen für Musik über eine stockende Verbindung. Es fügt einen kleinen Puffer hinzu; schalten Sie es für geringere Verzögerung aus.\nBleibt ein gespeicherter Computer offline, wählen Sie in seinem •••-Menü Neu verbinden. Der gespeicherte Code wird ohne Vergessen der Verbindung erneut versucht; bei geänderter Adresse fügen Sie den aktuellen Code ein.\nEin über „Audio teilen“ gespielter Song bringt den Klang mit, den sein Auto-EQ für ihn spielt, den des Songs oder den seines Albums. Hier spielt er nur, wo Sie keinen eigenen Klang für den Song oder sein Album haben; sonst spielt Ihrer, und Auto-EQ sagt es. Die Zeile jedes Computers sagt, welcher Klang hinausging oder ankam.',
  'help.share.tip':
    'Halten Sie den Verbindungscode privat: Er erlaubt das Verbinden. Unter der FluidEQ-Engine bleibt das DSP dieses Computers beim Teilen an, und der Computer, der seinen Ton abspielt, wendet sein eigenes an. Gleichzeitig abspielen und senden erfordert Windows auf diesem Computer; anderswo läuft eine Verbindung in eine Richtung.',
  'help.share.keywords':
    'LAN, WLAN, heimnetzwerk, lokales netzwerk, anderer PC, anderer rechner, audio streamen, audio übertragen, remote, koppeln, beide richtungen, zwei richtungen, verbinden, trennen, duplex, pausieren, pause, fortsetzen, lautstärke, gruppe, computer hinzufügen, empfangen, senden, teilen, mix, offline, mehrere computer',
  'help.share.mix':
    'Die Lautstärke dieses PCs und ein Pegel für jeden Computer, den Sie hören.',
  'help.share.outputName': 'Ausgabe',
  'help.share.output': 'Wo dieser Computer die Gruppe abspielt.',
  'help.share.add':
    'Den Code dieses Computers kopieren oder den eines anderen einfügen und auf Verbinden klicken.',
  'help.share.shareSwitch':
    'Teilen schickt den Klang dieses Computers an die ganze Gruppe; Fluid daneben fügt einen kleinen Puffer für eine stockende Verbindung hinzu.',
  'help.share.switchesName': 'Empfangen und Senden',
  'help.share.switches':
    'Empfangen spielt jenen Computer hier; Senden spielt diesen dort. Sein •••-Menü pausiert, setzt fort, verbindet neu oder trennt ihn.',
  'help.share.laneName': 'Was er spielt',
  'help.share.lane':
    'Der Titel jenes Computers und sein Klang, wie er ankommt, mit der Verzögerung in beide Richtungen.',

  'help.trouble.title': 'Wenn etwas falsch klingt',
  'help.trouble.intro':
    'Beginnen Sie bei Quelle und Ausgang und isolieren Sie dann die Ebene. Ein Diagramm, ein gespeichertes Preset oder ein eingeschalteter Schalter allein beweist nicht, dass der Ton das gewünschte Gerät erreicht hat. Das Menü Hilfe führt außerdem zur Audioreparatur, zu Problemberichten und zum Forum.',
  'help.trouble.steps':
    'Kein Ton: Prüfen Sie, dass die Wiedergabe läuft, der erwartete Ausgang gewählt, die Lautstärke aufgedreht und das Gerät verbunden ist. Prüfen Sie, ob Nur ein Player eine andere Quelle angehalten hat.\nKeine EQ-Änderung: Prüfen Sie, dass die Ein/Aus-Taste oben in der linken Leiste an ist und der Ausgang kein AUS-Abzeichen zeigt; drücken Sie sonst Aktivieren. Sagt der Hinweis der Engine, dass sie nicht läuft, drücken Sie Windows-Audio neu starten.\nAlles sieht richtig aus und der EQ tut trotzdem nichts: Windows spielt die Musik womöglich an der Engine vorbei. Der Hinweis sagt das und bietet mit einem Druck an, die Engine dorthin zu verlegen, wo Windows sie nutzt; das kostet eine Berechtigungsabfrage und eine Sekunde Stille.\nVerzerrung oder zu viel Bass: Lassen Sie Automatisch normalisieren an, verringern Sie Anhebungen und umgehen Sie Ebenen nacheinander. Bleibt es, nutzen Sie Problem melden und prüfen Sie den Bericht vor dem Senden.',
  'help.trouble.tip':
    'F1 öffnet dieses Handbuch, Strg + K die Liste aller Tasten. Esc schließt zuerst eine vergrößerte Aufnahme, dann das Handbuch. Ist die Oberfläche zu groß, setzt Strg + 0 den Zoom zurück. Prozesse im Aktionsmenü zeigt, was jeder Teil von FluidEQ gerade tut.',
  'help.trouble.keywords':
    'funktioniert nicht, geht nicht, kein sound, höre nichts, stumm, fehlerbehebung, problembehandlung, fehlerbericht, bug, beheben, reparieren, aussetzer, knacken, knackt, stottern, verzerrt, übersteuert, clipping, zu leise, support, tastenkürzel, tastaturkürzel, tastenkombinationen, shortcuts, zoom zurücksetzen',
  'help.trouble.noticeName': 'Der Hinweis der Engine',
  'help.trouble.notice':
    'Sagt oben im Fenster über der abgedunkelten Seite, welchen Ausgang die Engine nicht erreicht und warum, sobald dort Klang zu hören ist. Das Fenster wartet auf Ihre Antwort; Esc verschiebt den Hinweis.',
  'help.trouble.useApo':
    'Wechselt stattdessen über den Engine-Dialog zu Equalizer APO.',
  'help.trouble.restart':
    'Startet Windows-Audio neu, was die Engine meist zurückbringt. Windows fragt nach der Erlaubnis.',

  'help.forum.title': 'Im Forum fragen',
  'help.forum.intro':
    'Das Forum holt die GitHub Discussions von FluidEQ in die App: Ankündigungen, Ideen, Fragen und Klangeinstellungen, auf die Leute stolz sind. Lesen kann jeder; zum Schreiben nutzen Sie Ihr GitHub-Konto, kein FluidEQ-Konto.',
  'help.forum.steps':
    'Öffnen Sie Hilfe → Forum und wählen Sie eine Kategorie: Ankündigungen, Allgemein, Ideen, Umfragen, Q&A, Schaufenster, Tipps & Tricks oder FluidEQ unterstützen. Neu für Sie sammelt, was seit Ihrem letzten Besuch kam, und Issues listet die auf GitHub gemeldeten Probleme.\nDurchsuchen Sie das Forum oder öffnen Sie ein Thema, um die Antworten zu lesen.\nDrücken Sie Mit GitHub anmelden, schließen Sie die Anmeldung im Browser ab und schreiben Sie dann ein Neues Thema oder eine Antwort.\nPresets und Gaming presets sammeln, was Mitglieder teilen: Ein Beitrag dort zeigt sein Preset oder Gaming-Profil als Karte.',
  'help.forum.tip':
    'Alles, was Sie schreiben, ist auf GitHub unter Ihrem GitHub-Namen öffentlich. Markieren Sie in Q&A die Antwort, die geholfen hat, damit die nächste Person sie findet. Die gelbe Zahl eines Bereichs zeigt Themen mit Aktivität, die Sie noch nicht gesehen haben; Probleme zählt offene Probleme. Angefangene Themen und Antworten bleiben beim Verlassen erhalten. Drücken Sie auf ein Beitragsbild, um es in FluidEQ zu vergrößern.',
  'help.forum.keywords':
    'community, diskussionen, feedback, rückmeldung, funktionswunsch, feature-request, verbesserungsvorschlag, vorschlagen, frage stellen, kontakt, entwickler kontaktieren, support',
  'help.forum.boardsName': 'Foren',
  'help.forum.boards':
    'Jedes Forum mit seiner Anzahl. Neu für Sie sammelt, was seit Ihrem letzten Besuch dazukam, und Issues listet die auf GitHub gemeldeten Probleme.',
  'help.forum.textSize':
    'Macht den Text des Forums und dieses Handbuchs größer oder kleiner.',
  'help.forum.meName': 'Ihr GitHub-Konto',
  'help.forum.me':
    'Als wer Sie schreiben. Abmelden lässt das Forum lesbar und beendet das Schreiben.',
  'help.forum.newTopic':
    'Neues Thema beginnt eine Diskussion; Alles als gelesen markieren leert die Zähler, und der Pfeil holt Neues.',
  'help.forum.search': 'Durchsucht die Themen und Antworten aller Foren.',
  'help.forum.topicsName': 'Themen',
  'help.forum.topics':
    'Neueste Aktivität zuerst, jedes mit Forum, Status, Antworten und Stimmen. Öffnen Sie eines, um es zu lesen und zu antworten.',
  'help.games.profiles':
    'Öffnen Sie Gaming-Profile und suchen Sie nach Profil, Spiel, Kurve oder Kette. Die von FluidEQ, Empfohlen und Community haben jeweils ihren Platz, und jede Spielart hat ihre Farbe. Ihre gespeicherten Profile zeigen ihre Kurve, die Pegel des Spiel-Filters, ihre Kette und „Teilen“. „Für ein Spiel verwenden“ erstellt eine neue Kopie.',
  'help.mic.title': 'Der Klang Ihres Mikrofons',
  'help.mic.intro':
    'Der Mikrofon-Tab gibt jedem Mikrofon ein eigenes Stimm-Rack. Die FluidEQ Engine führt es auf dem Mikrofon selbst aus, sodass Discord, OBS, ein Spiel oder ein Anruf Ihre Stimme so hört, wie Sie sie geformt haben. Dafür ist die FluidEQ Engine nötig.',
  'help.mic.steps':
    'Öffnen Sie Mikrofon in der Kopfzeile und wählen Sie oben Ihr Mikrofon: Es wird das Mikrofon, das die Apps und Anrufe von Windows aufnehmen, und ein Hinweis sagt, wenn sie ein anderes aufnehmen, mit einem Klick, um Ihres zurückzusetzen. Läuft FluidEQ darauf noch nicht, klicken Sie auf Auf diesem Mikrofon einrichten; Windows fragt einmal nach der Erlaubnis.\nWählen Sie ein Mikrofonprofil nach Einsatz – Streaming, Podcast, Spiel-Chat, Meetings –, nach Mikrofon, für Gesang oder einen Stimmeffekt. Es stellt jede Stufe für eine Stimme ein; eine geänderte Stufe markiert das Profil als angepasst, und Zurücksetzen holt es zurück.\nKlicken Sie eine Stufe in der Leiste an, um sie zu öffnen. Jede hat ihren eigenen Schalter, eine Anzeige, die sich mit Ihrer Stimme bewegt, und die Verzögerung, die sie hinzufügt; eine ausgeschaltete Stufe ist ganz aus dem Klang verschwunden.\nSprechen Sie und beobachten Sie das Bild: blass ist, was das Mikrofon aufnimmt, hell, was andere hören, und sichtbares Grau, was die Filter entfernt haben. Endergebnis anhören spielt es Ihnen vor; tragen Sie Kopfhörer, sonst pfeift es.\nEigene Effekte des Mikrofons zeigt, was der Hersteller des Mikrofons vor FluidEQ auf Ihre Stimme legt. Sie auszuschalten verhindert, dass die Stimme doppelt bereinigt wird; Windows fragt nach der Erlaubnis, und wieder eingeschaltet kommen sie genau so zurück, wie sie waren.\nDarunter zeigt „In Windows, rund um dieses Mikrofon“, was Windows selbst mit dem Mikrofon macht: ob es das Standardmikrofon und das für Anrufe ist, den Bluetooth-Anrufmodus, eine Verstärkung oder die automatische Verstärkung des Treibers, „Dieses Gerät als Wiedergabequelle verwenden“, die Apps, die es gerade aufnehmen, eine App, die es für sich allein nehmen darf, und Anrufe, die andere Töne leiser stellen. FluidEQ liest das nur: Was Ihre Stimme verdirbt, lässt die letzte Zeile der Leiste aufleuchten, „Erneut nachsehen“ liest alles neu, und geändert wird es in den Soundeinstellungen von Windows.',
  'help.mic.tip':
    'Eine ausgeschaltete Stufe lässt die Stimme unberührt und fügt keine Verzögerung hinzu; zeigt Verzögerung einen hohen Wert, schalten Sie aus, was Sie nicht brauchen. Unter Equalizer APO hat der Mikrofon-Tab nichts, worauf er laufen kann.',
  'help.mic.keywords':
    'Mikrofon, Mic, Stimme, Streaming, OBS, Discord, Podcast, Anrufe, Meetings, Geräuschunterdrückung, Rauschunterdrückung, Noise Gate, Gate, De-Esser, Kompressor, Limiter, Hall, Stimmeffekte, Gesang, USB-Mikrofon, Headset-Mikrofon, eigene Effekte, Standardmikrofon, Anrufe, Bluetooth-Freisprechen, Anrufmodus, Mikrofonverstärkung, automatische Verstärkung, dieses Gerät als Wiedergabequelle verwenden, exklusiver Modus, Ducking',
  'help.mic.own':
    'Was der Hersteller des Mikrofons vor FluidEQ auf Ihre Stimme legt, und was Windows rund um das Mikrofon tut. Sein Schalter fragt Windows in beide Richtungen nach der Erlaubnis.',
  'help.mic.master':
    'Schaltet das ganze Stimm-Rack für dieses Mikrofon ein oder aus.',
  'help.mic.stagesName': 'Die Stufen',
  'help.mic.stages':
    'In der Reihenfolge, in der Ihre Stimme sie durchläuft, jede mit ihrem Schalter, einer Anzeige, die sich mit Ihrer Stimme bewegt, und der Verzögerung, die sie hinzufügt. Klicken Sie eine an, um sie zu öffnen.',
  'help.mic.pick':
    'Das Mikrofon, das Sie gerade formen, und das, das die Apps und Anrufe von Windows aufnehmen; jedes behält seinen eigenen Klang. Die Zeile darunter sagt, ob die Engine gerade darauf arbeitet.',
  'help.mic.pictureName': 'Ihre Stimme',
  'help.mic.picture':
    'Blass ist, was das Mikrofon aufnimmt, hell, was andere hören, und sichtbares Grau, was die Filter entfernt haben.',
  'help.mic.profile':
    'Fertige Stimmklänge nach Einsatz, nach Mikrofon, für Gesang und als Stimmeffekte. Eine Änderung markiert das Profil als angepasst; Zurücksetzen holt es zurück.',
  'help.mic.delay':
    'Wie stark das ganze Rack Ihre Stimme verzögert, so wie die Engine es misst.',
  'help.window.camera':
    'Macht ein Bild von FluidEQs Fenster und legt es in die Zwischenablage, bereit fürs Forum.',
};

export default help;
