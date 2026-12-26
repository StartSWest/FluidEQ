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
  'dsp.room.recorded.title': 'Salas grabadas',
  'dsp.room.recorded.mine': 'Mis salas',
  'dsp.room.recorded.library': 'Biblioteca de salas',
  'dsp.room.recorded.hint':
    'Salas de verdad, tal como oía sus altavoces alguien sentado en ellas.',
  'dsp.room.recorded.stereo': 'Estéreo',
  'dsp.room.recorded.count': '{count} altavoces',
  'dsp.room.recorded.own': 'Grabación tuya',
  'dsp.room.recorded.where': 'Dónde',
  'dsp.room.recorded.speakers': 'Altavoces',
  'dsp.room.recorded.reverb': 'Reverberación',
  'dsp.room.recorded.recordedWith': 'Grabada con',
  'dsp.room.recorded.credit': 'Autoría',
  'dsp.room.recorded.adapted': '{names}. Adaptada para FluidEQ.',
  'dsp.room.recorded.licence': 'Licencia',
  'dsp.room.recorded.use': 'Usar esta sala',
  'dsp.room.recorded.pickFiles': 'Elegir archivos',
  'dsp.room.recorded.pickFolder': 'Elegir una carpeta',
  'dsp.room.recorded.pickHint':
    'Archivos WAV, una carpeta con ellos, un archivo de HeSuVi o Impulcifer, o una configuración de Equalizer APO.',
  'dsp.room.recorded.empty': 'Aún no tienes salas tuyas',
  'dsp.room.recorded.mirrored': 'hecho a partir del altavoz opuesto',
  'dsp.room.recorded.leftOut':
    'El ecualizador de esta configuración no es parte de la sala y se ha dejado fuera.',
  'dsp.room.recorded.name': 'Nombre',
  'dsp.room.recorded.dummyHead': 'Una cabeza artificial',
  'dsp.room.recorded.ownEars':
    'Mis propios oídos, con los auriculares ya corregidos',
  'dsp.room.recorded.save': 'Guardar y usar',
  'dsp.room.recorded.remove': 'Quitar',
  'dsp.room.recorded.doubled':
    'Esta sala ya corrige tus auriculares, y la corrección de auriculares también está activada.',
  'dsp.room.recorded.resting':
    'Distancia, Tamaño, Paredes, Cabeza y el sitio de los altavoces vienen con la grabación.',
  'dsp.room.recorded.missing': 'Falta la grabación de esta sala',
  'dsp.room.recorded.engineOld':
    'Las salas grabadas necesitan el FluidEQ Engine más reciente. La Sala empieza en cuanto se actualice el motor.',
  'dsp.room.recorded.refused.oneEar':
    'Este archivo tiene un solo canal por altavoz. Una sala necesita dos: uno para cada oído.',
  'dsp.room.recorded.refused.channels':
    'El número de canales de este archivo no corresponde a ningún tipo de sala que FluidEQ conozca.',
  'dsp.room.recorded.refused.mixed':
    'Estos archivos no son de una misma sala: su frecuencia de muestreo o sus canales no coinciden.',
  'dsp.room.recorded.refused.noFront':
    'En esta grabación no hay una pareja de altavoces delante.',
  'dsp.room.recorded.refused.noRoom': 'Esta configuración no forma una sala.',
  'dsp.room.recorded.refused.network':
    'Esta configuración apunta a un archivo en una red, y FluidEQ no lo abre.',
  'dsp.room.recorded.refused.missingFile':
    'Un archivo que esta sala necesita no está en su sitio.',
  'dsp.room.recorded.refused.noFiles': 'Aquí no hay archivos WAV.',
  'dsp.room.recorded.refused.tooLarge':
    'Es demasiado grande para ser una sala.',
};
