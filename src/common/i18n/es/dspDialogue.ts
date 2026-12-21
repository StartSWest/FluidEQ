/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Dialogue's page (`dsp.dialogue.*`), its profiles' names and its line in
 * Help's DSP list, in a file of their own as the knob EQ's are. The voice
 * model's download says the words the Denoise card already has
 * (`dsp.denoise.voiceDownload` and the two beside it).
 */
export default {
  'dsp.dialogue.title': 'Diálogos',
  'dsp.dialogue.description':
    'Mantiene las voces de una película por encima de las explosiones, la música y los efectos, medido contra las propias voces, para que no tengas que andar con el volumen.',
  'dsp.dialogue.engineOld':
    'Diálogos necesita el FluidEQ Engine más reciente. El resto del rack sigue sonando; este filtro empieza en cuanto se actualice el motor.',
  'dsp.dialogue.picture': 'Lo que hacen los diales a un minuto de película',
  'dsp.dialogue.voices': 'Voces',
  'dsp.dialogue.ceiling': 'Lo más fuerte +{db} dB',
  'dsp.dialogue.asMixed': 'Como se mezcló',
  'dsp.dialogue.asHeard': 'Como lo oyes',
  'dsp.dialogue.clarity': 'Claridad',
  'dsp.dialogue.clarityTitle': 'Mientras alguien habla',
  'dsp.dialogue.clarityHint': 'Todo lo demás se aparta',
  'dsp.dialogue.clarityFigure': '−{db} dB',
  'dsp.dialogue.guard': 'Contención',
  'dsp.dialogue.guardTitle': 'Momentos fuertes',
  'dsp.dialogue.guardHint': 'Nunca más que esto por encima de las voces',
  'dsp.dialogue.guardFigure': '+{db} dB',
  'dsp.dialogue.ai': 'Voces con IA',
  'dsp.dialogue.aiHint':
    'Encuentra las voces con el modelo de voz, así la música y las explosiones se apartan el doble sin llevarse las voces. Usa más procesador y retrasa el sonido unos 90 ms.',
  'dsp.dialogue.aiMissing':
    'Necesita el modelo de voz, la descarga de 10 MB que usa el módulo Voz de Reducción de ruido. Funciona en este PC; no se envía nada a ningún sitio.',
  'dsp.dialogue.isolate': 'Solo voces',
  'dsp.dialogue.isolateHint':
    'Escucha solo las voces, tal como las encuentra este filtro',
  'dsp.dialoguePreset.movie': 'Cine',
  'dsp.dialoguePreset.dubbed': 'Película doblada',
  'dsp.dialoguePreset.night': 'Noche',
  'dsp.dialoguePreset.gentle': 'Series',
  'help.dsp.dialogue':
    'Mantiene las voces de una película por encima de las explosiones y la música.',
  'help.dialogue.title': 'Diálogos: oír las voces de una película',
  'help.dialogue.intro':
    'Diálogos mantiene las voces de una película por encima de las explosiones, la música y los efectos. Mide los momentos fuertes contra las propias voces, para que no tengas que andar con el volumen.',
  'help.dialogue.steps':
    'Abre DSP → Diálogos, actívalo y elige un perfil: Cine, Película doblada, Noche o Series. Los presets Cine y Cine · Sala lo activan por ti.\nSube Claridad hasta seguir bien cada palabra: decide cuánto se aparta todo lo demás mientras alguien habla.\nSube Contención si las explosiones siguen saltando: decide cuánto puede pasar de las voces un momento fuerte.\nActiva Solo voces para oír lo que el filtro toma por voces y luego desactívalo.\nPara separarlas mejor, descarga el modelo de voz y activa Voces con IA. Usa más procesador y retrasa el sonido unos 90 ms.',
  'help.dialogue.tip':
    'Si el fondo parece respirar, baja Claridad. Diálogos está hecho para películas y series; déjalo apagado con música.',
  'help.dialogue.keywords':
    'diálogos, voces, habla, película, cine, doblada, doblaje, explosiones, efectos, volumen, noche, series, claridad, contención, voces con ia',
};
