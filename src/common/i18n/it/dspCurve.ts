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
  'dsp.curve.title': 'Curva',
  'dsp.curve.startFrom': 'Parti da',
  'dsp.curve.startFromHint':
    'Carica la curva di un preset di genere, di un profilo gaming o da Le mie curve',
  'dsp.curve.group.presets': 'Preset di genere',
  'dsp.curve.group.saved': 'I tuoi preset',
  'dsp.curve.group.gaming': 'Profili gaming',
  'dsp.curve.group.mine': 'Le mie curve',
  'dsp.curve.changedFrom': 'Modificata da {name}',
  'dsp.curve.putBack': 'Riporta la curva di {name} com’era',
  'dsp.curve.strength': 'Intensità',
  'dsp.curve.addBand': 'Aggiungi banda',
  'dsp.curve.removeBand': 'Rimuovi banda',
  'dsp.curve.bands': 'Bande della curva',
  'dsp.curve.empty':
    'Nessuna curva in riproduzione. Parti da un preset di genere, da un profilo gaming o da Le mie curve.',
  'dsp.curve.descPlaying':
    'Il timbro di {name}, suonato sopra il tuo EQ. Trascina un punto per cambiarlo.',
  'dsp.curve.descChanged':
    'Il timbro di {name}, modificato. La linea tratteggiata è {name} com’era.',
  'dsp.curve.descDraft':
    'La curva della tua copia. Non si tiene nulla finché non premi Salva preset.',
  'dsp.curve.descGame':
    '{name}, la copia di questo gioco. Ciò che cambi qui resta con {game}.',
  'dsp.curve.descNone':
    'Il timbro di un preset o di un gioco, suonato sopra il tuo EQ.',
  'dsp.rail.changed': 'Modificato da quando è stato scelto il preset',
};
