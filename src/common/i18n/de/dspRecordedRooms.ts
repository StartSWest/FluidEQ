/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Recorded rooms in the Room's page: the menu's group, its two dialogs, and
 * why a file somebody picked is no room (`dsp.room.recorded.*`).
 */
export default {
  'dsp.room.recorded.title': 'Aufgenommene Räume',
  'dsp.room.recorded.mine': 'Meine Räume',
  'dsp.room.recorded.library': 'Raumbibliothek',
  'dsp.room.recorded.hint':
    'Echte Räume, so wie jemand darin die Lautsprecher gehört hat.',
  'dsp.room.recorded.stereo': 'Stereo',
  'dsp.room.recorded.count': '{count} Lautsprecher',
  'dsp.room.recorded.own': 'Ihre eigene Aufnahme',
  'dsp.room.recorded.where': 'Ort',
  'dsp.room.recorded.speakers': 'Lautsprecher',
  'dsp.room.recorded.reverb': 'Nachhall',
  'dsp.room.recorded.recordedWith': 'Aufgenommen mit',
  'dsp.room.recorded.credit': 'Urheber',
  'dsp.room.recorded.adapted': '{names}. Für FluidEQ angepasst.',
  'dsp.room.recorded.licence': 'Lizenz',
  'dsp.room.recorded.use': 'Diesen Raum verwenden',
  'dsp.room.recorded.pickFiles': 'Dateien auswählen',
  'dsp.room.recorded.pickFolder': 'Ordner auswählen',
  'dsp.room.recorded.pickHint':
    'WAV-Dateien, ein Ordner damit, eine Datei von HeSuVi oder Impulcifer oder eine Konfiguration von Equalizer APO.',
  'dsp.room.recorded.empty': 'Noch keine eigenen Räume',
  'dsp.room.recorded.mirrored': 'aus dem Lautsprecher gegenüber erzeugt',
  'dsp.room.recorded.leftOut':
    'Der Equalizer in dieser Konfiguration gehört nicht zum Raum und wurde weggelassen.',
  'dsp.room.recorded.name': 'Name',
  'dsp.room.recorded.dummyHead': 'Einem Kunstkopf',
  'dsp.room.recorded.ownEars':
    'Meinen eigenen Ohren, Kopfhörer schon korrigiert',
  'dsp.room.recorded.save': 'Speichern und verwenden',
  'dsp.room.recorded.remove': 'Entfernen',
  'dsp.room.recorded.doubled':
    'Dieser Raum korrigiert Ihre Kopfhörer bereits, und die Kopfhörerkorrektur ist ebenfalls eingeschaltet.',
  'dsp.room.recorded.resting':
    'Abstand, Größe, Wände, Kopf und die Plätze der Lautsprecher kommen aus der Aufnahme.',
  'dsp.room.recorded.missing': 'Die Aufnahme dieses Raums fehlt',
  'dsp.room.recorded.engineOld':
    'Aufgenommene Räume brauchen die neueste FluidEQ Engine. Der Raum startet, sobald die Engine aktualisiert ist.',
  'dsp.room.recorded.refused.oneEar':
    'Diese Datei hat nur einen Kanal pro Lautsprecher. Ein Raum braucht zwei: einen für jedes Ohr.',
  'dsp.room.recorded.refused.channels':
    'Die Anzahl der Kanäle in dieser Datei passt zu keiner Art von Raum, die FluidEQ kennt.',
  'dsp.room.recorded.refused.mixed':
    'Diese Dateien gehören nicht zu einem Raum: Abtastraten oder Kanäle stimmen nicht überein.',
  'dsp.room.recorded.refused.noFront':
    'In dieser Aufnahme gibt es kein Lautsprecherpaar vorn.',
  'dsp.room.recorded.refused.noRoom': 'Diese Konfiguration ergibt keinen Raum.',
  'dsp.room.recorded.refused.network':
    'Diese Konfiguration verweist auf eine Datei im Netzwerk, die FluidEQ nicht öffnet.',
  'dsp.room.recorded.refused.missingFile':
    'Eine Datei, die dieser Raum braucht, ist nicht an ihrem Platz.',
  'dsp.room.recorded.refused.noFiles': 'Hier sind keine WAV-Dateien.',
  'dsp.room.recorded.refused.tooLarge': 'Das ist zu groß für einen Raum.',
};
