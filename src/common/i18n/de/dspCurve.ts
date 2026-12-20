/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Curve filter's card, on the DSP page and in the Gaming Lab alike
 * (Ivan, 2026-12-02, "One Curve filter"), and the rail's mark on a filter
 * changed since its preset was picked. In a file of its own, as the other
 * stages' are: `dsp.ts` is past the size this project allows.
 */
export default {
  'dsp.curve.title': 'Kurve',
  'dsp.curve.startFrom': 'Starten mit',
  'dsp.curve.startFromHint':
    'Die Kurve eines Genre-Presets, eines Gaming-Profils oder einer Ihrer Kurven laden',
  'dsp.curve.group.presets': 'Genre-Presets',
  'dsp.curve.group.saved': 'Ihre Presets',
  'dsp.curve.group.gaming': 'Gaming-Profile',
  'dsp.curve.group.mine': 'Meine Kurven',
  'dsp.curve.changedFrom': 'Geändert gegenüber {name}',
  'dsp.curve.putBack': 'Die Kurve von {name} wiederherstellen',
  'dsp.curve.strength': 'Stärke',
  'dsp.curve.addBand': 'Band hinzufügen',
  'dsp.curve.removeBand': 'Band entfernen',
  'dsp.curve.bands': 'Bänder der Kurve',
  'dsp.curve.empty':
    'Keine Kurve aktiv. Starten Sie mit einem Genre-Preset, einem Gaming-Profil oder einer Ihrer Kurven.',
  'dsp.curve.descPlaying':
    'Der Klang von {name}, über Ihrem EQ gespielt. Ziehen Sie einen Punkt, um ihn zu ändern.',
  'dsp.curve.descChanged':
    'Der Klang von {name}, geändert. Die gestrichelte Linie zeigt {name} im Original.',
  'dsp.curve.descDraft':
    'Die Kurve Ihrer Kopie. Nichts wird behalten, bis Sie „Preset speichern“ drücken.',
  'dsp.curve.descGame':
    '{name}, die Kopie dieses Spiels. Was Sie hier ändern, bleibt bei {game}.',
  'dsp.curve.descNone':
    'Der Klang eines Presets oder eines Spiels, über Ihrem EQ gespielt.',
  'dsp.rail.changed': 'Geändert, seit das Preset gewählt wurde',
};
