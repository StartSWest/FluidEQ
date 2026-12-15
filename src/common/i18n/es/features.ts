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
  'features.title': 'Funciones',
  'features.preset.everything': 'Todo',
  'features.preset.audio': 'Solo procesado de audio',
  'features.preset.headphone': 'Solo EQ de auriculares',
  'features.preset.own': 'Tu propia selección',
  'features.fixed': 'EQ y motor de audio',
  'features.always': 'Siempre activos',
  'features.stops.dsp': 'Apagado: los efectos DSP dejan de procesar el sonido',
  'features.stops.mic': 'Apagado: tu micrófono se oye sin sus efectos',
  'features.stops.games': 'Apagado: nada vigila qué juego está abierto',
  'features.stops.library':
    'Apagado: sin escaneos de carpetas de música ni reproductor',
  'features.stops.karaoke': 'Apagado: sin separación de canciones ni escenario',
  'features.stops.video': 'Apagado: su navegador integrado nunca se inicia',
  'features.stops.share':
    'Apagado: sin conexiones de red ni servicio para compartir',
  'features.stops.community':
    'Apagado: sin novedades de la Tienda ni de la galería; tu aspecto se queda',
  'features.offFree': 'Apagado: no gasta nada',
  'features.welcome.eyebrow': 'Te damos la bienvenida a {product}',
  'features.welcome.title': '¿Para qué lo vas a usar?',
  'features.welcome.body':
    'Lo que dejes apagado no ocupa pestaña, ni memoria, ni tiempo de procesador. El EQ y el motor de audio siempre están activos. Puedes cambiarlo cuando quieras desde el menú principal.',
  'features.welcome.says.everything': 'Todas las partes, como viene',
  'features.welcome.says.audio': 'EQ, DSP, Micrófono y Laboratorio gaming',
  'features.welcome.says.headphone': 'El EQ y la corrección de tus auriculares',
  'features.welcome.each': 'Elegir una por una',
  'features.welcome.start': 'Empezar',
};
