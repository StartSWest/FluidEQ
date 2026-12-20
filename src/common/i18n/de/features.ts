/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The main menu's Features column and the first launch's choice of parts
 * (`common/features.ts`): which parts of FluidEQ run, and what each one
 * stops when it is switched off.
 */
export default {
  'features.title': 'Funktionen',
  'features.preset.everything': 'Alles',
  'features.preset.audio': 'Nur Klangbearbeitung',
  'features.preset.headphone': 'Nur Kopfhörer-EQ',
  'features.preset.own': 'Eigene Auswahl',
  'features.fixed': 'EQ und Audio-Engine',
  'features.always': 'Immer an',
  'features.stops.dsp': 'Aus: Die DSP-Effekte bearbeiten den Klang nicht mehr',
  'features.stops.mic': 'Aus: Ihr Mikrofon klingt ohne seine Effekte',
  'features.stops.games': 'Aus: Nichts beobachtet, welches Spiel geöffnet ist',
  'features.stops.library':
    'Aus: Keine Scans der Musikordner und kein Musikplayer',
  'features.stops.karaoke': 'Aus: Keine Songtrennung und keine Bühne',
  'features.stops.video': 'Aus: Der eingebaute Browser wird nie gestartet',
  'features.stops.share':
    'Aus: Keine Netzwerkverbindungen und kein Freigabedienst',
  'features.offFree': 'Aus: kostet nichts',
  'features.welcome.eyebrow': 'Willkommen bei {product}',
  'features.welcome.title': 'Wofür werden Sie es nutzen?',
  'features.welcome.body':
    'Was Sie ausgeschaltet lassen, belegt keinen Tab, keinen Speicher und keine Rechenzeit. EQ und Audio-Engine sind immer an. Sie können das jederzeit im Hauptmenü ändern.',
  'features.welcome.each': 'Einzeln auswählen',
  'features.welcome.start': 'Los geht’s',
  'features.preset.player': 'Klang und Player',
  'features.presetFor.everything': 'Für ganz FluidEQ: alle Teile an',
  'features.presetFor.player':
    'Zum Musikhören: der ganze Klang, die Bibliothek und Karaoke',
  'features.presetFor.audio':
    'Für den Klang jedes Programms: EQ, DSP, Mikrofon und Gaming-Labor',
  'features.presetFor.headphone':
    'Nur für einen korrigierten Kopfhörer: der EQ allein',
  'features.dspOff.hint': 'DSP aus: {rack}',
  'features.dspOff.notes':
    'DSP ist ausgeschaltet, deshalb spielt das Rack dieses Presets nicht. Seine Kurve spielt weiter im Haupt-EQ.',
  'features.dspOff.turnOn': 'DSP für den vollen Klang einschalten',
  'features.dspOff.editing':
    'DSP ist aus: Sie bearbeiten nur die Kurve. Das Rack bleibt, wie es ist, für wenn DSP an ist.',
  'features.dspOff.browse': 'Presets durchsuchen',
};
