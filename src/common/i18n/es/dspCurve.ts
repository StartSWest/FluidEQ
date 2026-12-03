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
  'dsp.curve.startFrom': 'Empezar desde',
  'dsp.curve.startFromHint':
    'Carga la curva de un preset de género, de un perfil gaming o de una de Mis curvas',
  'dsp.curve.group.presets': 'Presets de género',
  'dsp.curve.group.saved': 'Tus presets',
  'dsp.curve.group.gaming': 'Perfiles gaming',
  'dsp.curve.group.mine': 'Mis curvas',
  'dsp.curve.changedFrom': 'Cambiada desde {name}',
  'dsp.curve.putBack': 'Devolver la curva de {name} a como venía',
  'dsp.curve.strength': 'Intensidad',
  'dsp.curve.addBand': 'Añadir banda',
  'dsp.curve.removeBand': 'Quitar banda',
  'dsp.curve.bands': 'Bandas de la curva',
  'dsp.curve.empty':
    'No suena ninguna curva. Empieza desde un preset de género, un perfil gaming o una de Mis curvas.',
  'dsp.curve.descPlaying':
    'El tono de {name}, sonando sobre Tu EQ. Arrastra un punto para cambiarlo.',
  'dsp.curve.descChanged':
    'El tono de {name}, cambiado. La línea discontinua es cómo venía {name}.',
  'dsp.curve.descDraft':
    'La curva de tu copia. No se guarda nada hasta que pulses Guardar preset.',
  'dsp.curve.descGame':
    '{name}, la copia de este juego. Lo que cambies aquí se queda con {game}.',
  'dsp.curve.descNone':
    'El tono de un preset o de un juego, sonando sobre Tu EQ.',
  'dsp.rail.changed': 'Cambiado desde que se eligió el preset',
};
