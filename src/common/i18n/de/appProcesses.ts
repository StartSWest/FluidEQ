/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import type en from '../en/appProcesses';

const appProcesses: Record<keyof typeof en, string> = {
  'app.processes.menu': 'Prozesse…',
  'app.processes.eyebrow': 'Prozesse',
  'app.processes.hint':
    'Windows benennt jeden davon nach der App, weil es dasselbe Programm ist. Hier steht, was jeder davon tatsächlich für FluidEQ tut.',
  'app.processes.hintSplit':
    'Die Aufteilung ist Absicht: Oberfläche, Darstellung und Ton laufen jeweils für sich, damit ein ausgelastetes Fenster die Musik nicht ausbremst und ein Fehler in einem Teil die übrigen nicht mitreißt.',
  'app.processes.process': 'Prozess',
  'app.processes.pid': 'PID',
  'app.processes.memory': 'Speicher',
  'app.processes.cpu': 'CPU',
  'app.processes.thisWindow': 'dieses Fenster',
  'app.processes.unmeasured': 'Ein Strich ist ein noch nicht gemessener Wert.',
  'app.processes.scene':
    '{place}: {name}, {ms} ms pro Bild bei {fps} fps, gezeichnet in {drawn} für {shown}',
  'app.processes.sceneRate':
    '{place}: {name} bei {fps} fps, gezeichnet in {drawn} für {shown}',
  'app.processes.place.graph': 'Szene im Diagramm',
  'app.processes.place.studio': 'Studio-Bühne',
  'app.processes.name.window': 'Oberfläche',
  'app.processes.what.window':
    'Das Fenster, das Sie gerade sehen: die Kurve, die Bibliothek, der Player, alle Regler. Ein Prozess pro Fenster, damit ein aufwendiges Neuzeichnen den Ton nicht ausbremst. Die Szenen laufen darin in einem eigenen Thread, damit eine aufwendige Szene die Regler nicht aufhält.',
  'app.processes.name.core': 'App-Kern',
  'app.processes.what.core':
    'Der Teil ohne eigenes Fenster. Verwaltet Ihre Einstellungen, spricht mit den Audiogeräten und dem System-Equalizer, sucht nach Updates und startet alles andere in dieser Liste.',
  'app.processes.name.engine': 'Audio-Engine (C++)',
  'app.processes.what.engine':
    'Die eigene Engine von FluidEQ. Dekodiert, was Sie abspielen, und wendet dabei den Equalizer an. Ein eigenständiges Programm, weshalb Windows es getrennt von den übrigen einsortiert.',
  'app.processes.name.graphics': 'Grafik',
  'app.processes.what.graphics':
    'Zeichnet alles auf dem Bildschirm auf der Grafikkarte: Spektrum, Kurve, jede Animation und die Szenen. Beschäftigt, sobald sich etwas bewegt; hier laufen keine Modelle.',
  'app.processes.name.shareCapture': 'Audioaufnahme',
  'app.processes.what.shareCapture':
    'Nimmt auf, was dieser PC abspielt, vor dem Equalizer – für den Tab „Audio teilen“, eine zweite Ausgabe und die Smart-Korrektur. Läuft nur, solange eines davon genutzt wird.',
  'app.processes.name.sharePlayback': 'Wiedergabe des geteilten Audios',
  'app.processes.what.sharePlayback':
    'Spielt den Klang ab, den ein anderes FluidEQ mit diesem PC teilt, und startet die Audioaufnahmen, damit das, was dieser PC sendet, diesen Klang nie zurückträgt. Läuft nur, solange eines davon genutzt wird.',
  'app.processes.name.volume': 'Systemlautstärke',
  'app.processes.what.volume':
    'Folgt der Lautstärke und Stummschaltung von Windows für die Lautstärkeregler von FluidEQ und stellt sie ein, wenn Sie einen bewegen. Läuft nur, solange ein Regler zu sehen ist.',
  'app.processes.name.games': 'Spielerkennung',
  'app.processes.what.games':
    'Sagt FluidEQ, welches Programm im Vordergrund ist, damit ein Spiel seinen eigenen Klang bekommt, sobald Sie zu ihm wechseln. Läuft nur, solange ein Spiel einen eigenen Klang hat oder die Seite Spiel-Presets geöffnet ist.',
  'app.processes.name.gameCard': 'Spielmeldung',
  'app.processes.what.gameCard':
    'Die Meldung auf dem Desktop, die sagt, dass der Klang eines Spiels aktiv ist, sobald es startet, und dass Ihr Musikklang zurück ist, wenn es endet. Sie bleibt ein paar Sekunden und schließt sich von selbst.',
  'app.processes.name.awayCard': 'Frage „Außer Sicht“',
  'app.processes.what.awayCard':
    'Die Meldung auf dem Desktop, die fragt, ob ein Video oder ein Karaoke-Titel weiterspielt oder anhält und seinen Speicher freigibt, wenn FluidEQ außer Sicht ist. Sie bleibt, bis Sie antworten oder das Fenster zurückholen.',
  'app.processes.name.ornaments': 'Fensterschmuck',
  'app.processes.what.ornaments':
    'Die Lichter und Bilder, die Ihr Fenster-Design außen um das Fenster hängt.',
  'app.processes.name.trayMenu': 'Menü im Infobereich',
  'app.processes.what.trayMenu':
    'Das Menü am FluidEQ-Symbol im Infobereich der Taskleiste. Es ist da, solange der Mauszeiger auf dem Symbol steht oder das Menü geöffnet ist, und danach wieder weg.',
  'app.processes.name.outputs': 'Ausgabewächter',
  'app.processes.what.outputs':
    'Hört, wenn Windows meldet, dass eine Ausgabe angeschlossen, getrennt oder geändert wurde, damit FluidEQ auch bei verborgenem Fenster zum Profil dieser Ausgabe wechselt. Läuft, solange FluidEQ läuft.',
  'app.processes.name.soundCore': 'Klangkern',
  'app.processes.what.soundCore':
    'Sorgt dafür, dass die Audio-Engine Ihren Klang anwendet, solange FluidEQ läuft, was auch immer das Fenster gerade tut, und nimmt den Klang von jeder Ausgabe, wenn FluidEQ endet, ohne es selbst zu tun. Läuft, solange FluidEQ läuft.',
  'app.processes.name.mediaWatch': 'Medien anderer Apps',
  'app.processes.what.mediaWatch':
    'Liest, was Spotify, ein Browser oder ein anderer Player abspielt, damit die Playerleiste es anzeigen und steuern kann. Beendet sich, wenn FluidEQ es nicht mehr braucht.',
  'app.processes.name.models': 'Karaoke-Modelle',
  'app.processes.what.models':
    'Trennt die Stimme von der Musik und folgt der Tonhöhe des Gesangs, wenn ein Song für Karaoke vorbereitet wird. Startet beim ersten Bedarf und läuft getrennt, damit ein fehlerhaftes Modell die App nicht mitreißt.',
  'app.processes.name.libraryScan': 'Bibliotheks-Scan',
  'app.processes.what.libraryScan':
    'Liest Ihre Musikordner, während die Bibliothek sie durchsucht: Tags, Längen und Cover. Startet für einen Scan und beendet sich danach.',
  'app.processes.name.sound': 'Browser-Ton',
  'app.processes.what.sound':
    'Chromiums eigenes Audio, für den Tab „Online-Medien“ und für Töne, die eine Seite abspielt. Ihre Musik läuft nicht darüber.',
  'app.processes.name.network': 'Netzwerk',
  'app.processes.what.network':
    'Update-Prüfungen, Cover-Bilder und alles, was der Tab „Online-Medien“ lädt. Sonst geht hier nichts ins Netz.',
  'app.processes.name.devices': 'Geräteliste',
  'app.processes.what.devices':
    'Wird von Chromium gestartet, wenn die App Windows fragt, welche Audiogeräte es gibt; dieselbe Abfrage listet auch Videogeräte auf. Es öffnet keine Kamera und nimmt nichts auf.',
  'app.processes.name.page': 'Webseite',
  'app.processes.what.page':
    'Eine im Tab „Online-Medien“ geöffnete Seite. Sie läuft in einem eigenen Prozess, getrennt von der Oberfläche.',
  'app.processes.name.systemEngine': 'FluidEQ-Engine (Windows-Audio)',
  'app.processes.what.systemEngine':
    'Der Equalizer im Audiodienst von Windows, der ihn auf alles anwendet, was Sie hören. Windows teilt diesen Dienst mit den Effekten Ihrer Soundkarte, daher werden sein Speicher und seine CPU angezeigt, aber nicht zur Summe addiert.',
  'app.processes.name.meter': 'Prozessmesser',
  'app.processes.what.meter':
    'Misst die Werte in dieser Liste so wie der Task-Manager, damit sie sich addieren lassen. Läuft nur, solange diese Liste geöffnet ist.',
  'app.processes.name.lighting': 'Dynamische Beleuchtung',
  'app.processes.what.lighting':
    'Gibt die Farben der Szene an Geräte weiter, die mit Windows Dynamic Lighting funktionieren. Läuft nur, solange die Beleuchtung an oder ihre Seite geöffnet ist.',
  'app.processes.name.helper': 'Hilfsdienst',
  'app.processes.what.helper':
    'Ein Chromium-Dienst, der bei Bedarf startet. FluidEQ fordert diesen nie namentlich an.',
  'app.processes.gpu': 'GPU',
  'app.processes.gpuMemory': 'GPU-Speicher',
  'app.processes.io': 'E/A',
  'app.processes.memoryHelp':
    'Was jeder Prozess allein im RAM belegt, wie in der Spalte „Arbeitsspeicher“ des Task-Managers. Speicher, den sich mehrere Prozesse teilen, steckt in keinem der Werte, weder dort noch hier.',
  'app.processes.cpuHelp':
    'Anteil an allen Prozessoren des PCs in den letzten zwei Sekunden, gezählt wie auf der Registerkarte „Details“ im Task-Manager.',
  'app.processes.gpuHelp':
    'Anteil der am stärksten ausgelasteten Grafik-Engine in den letzten zwei Sekunden, wie die GPU-Spalte im Task-Manager. Darunter, welche Engine. FluidEQ zeichnet nichts, solange es verdeckt oder minimiert ist; liegt der Task-Manager darüber, fällt diese Spalte dort auf 0 %.',
  'app.processes.gpuMemoryHelp':
    'Speicher auf der Grafikkarte selbst. Darunter, was die Karte vom Arbeitsspeicher des PCs nutzt.',
  'app.processes.ioHelp':
    'Alles, was pro Sekunde gelesen und geschrieben wird: Dateien, aber auch FluidEQs Prozesse, die einander Arbeit übergeben, etwa die Oberfläche ihre Zeichnung an die Grafik; das zählt bei beiden je einmal. Nur die Festplatte, wie in der Spalte „Datenträger“ des Task-Managers, ist ein Wert, den Windows nur Programmen gibt, die als Administrator laufen.',
  'app.processes.megabytes': '{value} MB',
  'app.processes.megabytesPerSecond': '{value} MB/s',
  'app.processes.gpuShared': '+{value} MB geteilt',
  'app.processes.started':
    'Hier mitgezählt, von diesem Prozess gestartet: {names}',
  'app.processes.totalLabel': 'FluidEQ insgesamt',
  'app.processes.totalWhat':
    'Alle Zeilen oben außer dem Windows-Audiodienst, den andere Programme mitnutzen. Ein Programm, das FluidEQ nur für Sie öffnet, etwa Ihr Browser, gehört nicht zu FluidEQ und wird nicht aufgeführt.',
  'app.processes.resize':
    'Ziehen, um die Breite von {column} zu ändern. Doppelklick stellt sie wieder her.',
  'app.processes.counted': 'Was jeder Wert zählt',
  'app.processes.ended': 'beendet',
  'app.processes.noScene': 'Es läuft keine Szene.',
  'app.processes.sharedTag': 'nicht in der Summe',
  'app.processes.name.crashReporter': 'Absturzberichte',
  'app.processes.what.crashReporter':
    'Chromiums Absturzmelder. Er wartet, verbraucht fast nichts und schreibt nur dann einen Bericht, wenn einer dieser Prozesse abstürzt.',
  'app.processes.name.chatRelay': 'Studio-Chat-Relais (Entwicklung)',
  'app.processes.what.chatRelay':
    'Hält die Chats im Studio am Laufen, während eine Entwicklungsversion neu startet. Installierte FluidEQ-Kopien haben es nicht.',
  'app.processes.name.studioChat': 'Studio-Chat',
  'app.processes.what.studioChat':
    'Ihr eigenes Claude Code bei der Arbeit für einen Studio-Chat; jedes Programm, das es für diesen Chat ausführt, zählt in dieser Zeile mit.',
};

export default appProcesses;
