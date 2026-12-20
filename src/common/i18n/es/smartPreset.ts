/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

const smartPreset = {
  'smartPreset.title': 'Smart EQ',
  'smartPreset.label': 'Smart EQ: un preset hecho por FluidEQ',
  'smartPreset.sides': 'Quién afina',
  'smartPreset.where': 'Reglas propias de FluidEQ · sin IA',
  'smartPreset.noAi': '¿Sin IA? Smart EQ hace el preset',
  'smartPreset.row.key': 'sin IA',
  'smartPreset.row.hint':
    'FluidEQ lo mide y le hace un preset completo, con sus propias reglas',
  'smartPreset.empty.title':
    'Un preset completo para un disco, hecho por FluidEQ.',
  'smartPreset.empty.body':
    'Mide el disco, lee su estilo y le ajusta la curva y los filtros. Nada que escribir, sin IA.',
  'smartPreset.empty.playing': 'La canción que suena',
  'smartPreset.empty.playingNone': 'Reproduce una canción de tu Biblioteca',
  'smartPreset.empty.library':
    'O haz clic derecho en una canción o un álbum de la Biblioteca y elige Smart EQ.',
  'smartPreset.empty.fine':
    'Hecho con mediciones de tus propios archivos y los presets de género de FluidEQ. Para pedir cosas como «menos áspero», usa Afinar con IA.',
  'smartPreset.step.measure': 'Medir el disco',
  'smartPreset.step.style': 'Leer su estilo',
  'smartPreset.step.build': 'Armar la curva y los filtros',
  'smartPreset.step.check': 'Comprobarlo en sus canciones',
  'smartPreset.progress.starting': 'Empezando a medir',
  'smartPreset.progress.building': 'Armando el preset',
  'smartPreset.progress.checking': 'Comprobando en {title}',
  'smartPreset.measured.songs': '{count} de {total} canciones',
  'smartPreset.style.label': 'Estilo',
  'smartPreset.style.none': 'Sin estilo',
  'smartPreset.style.noneHint': 'Hecho solo con la medición',
  'smartPreset.style.hint': 'El preset de género del que parte este',
  'smartPreset.style.fromTags': 'Leído de las etiquetas del disco',
  'smartPreset.style.fromYou': 'Elegido por ti',
  'smartPreset.style.fromNone':
    'Sin género en sus etiquetas: hecho solo con la medición',
  'smartPreset.retouch.tone': 'Tono',
  'smartPreset.retouch.warmer': 'Más cálido',
  'smartPreset.retouch.brighter': 'Más brillante',
  'smartPreset.retouch.bass': 'Graves',
  'smartPreset.retouch.lessBass': 'Menos graves',
  'smartPreset.retouch.moreBass': 'Más graves',
  'smartPreset.retouch.strength': 'Fuerza',
  'smartPreset.retouch.gentler': 'Más suave',
  'smartPreset.retouch.stronger': 'Más fuerte',
  'smartPreset.retouch.note': 'Cada retoque rehace el preset y lo comprueba.',
  'smartPreset.why.excess':
    'Este disco tiene aquí {db} dB por encima del equilibrio.',
  'smartPreset.why.lack':
    'Este disco tiene aquí {db} dB por debajo del equilibrio.',
  'smartPreset.why.retouch': 'Tu retoque: {name}.',
  'smartPreset.why.style': 'La Textura propia de este estilo.',
  'smartPreset.why.styleHalved':
    'La Textura de este estilo, a la mitad: el disco viene muy limitado.',
  'smartPreset.why.wide':
    'Ya es ancho: los lados están {db} dB bajo el centro. No se ensancha más.',
  'smartPreset.why.bright':
    'Los agudos ya están {db} dB sobre el equilibrio: no se añaden armónicos.',
  'smartPreset.why.deep':
    'Los graves ya están {db} dB sobre el equilibrio: no se generan graves.',
  'smartPreset.why.sibilant':
    'La zona de las eses está {db} dB sobre la presencia que tiene debajo.',
  'smartPreset.why.louder': 'Salía {lu} LU más fuerte que tu sonido: se bajó.',
  'smartPreset.why.quieter': 'Salía {lu} LU más bajo que tu sonido: se subió.',
  'smartPreset.why.peak': 'Llegaba a {dbtp} dBTP de pico: se bajó el techo.',
  'smartPreset.note.missed': 'No se pudieron abrir: {titles}.',
  'smartPreset.note.unjudged':
    'Muy poco sonido para juzgar el tono: la curva es la del estilo.',
  'smartPreset.note.compromise':
    'Sus canciones difieren hasta {db} dB: un solo preset para todas es un compromiso.',
  'smartPreset.note.asItIs':
    'Este disco está en equilibrio: el preset del estilo le va tal cual.',
  'smartPreset.failed.notFound': 'Ese disco ya no está en la Biblioteca.',
  'smartPreset.failed.noHost':
    'No se pudo iniciar el reproductor de FluidEQ para medir.',
  'smartPreset.failed.unreadable':
    'No se pudieron abrir sus archivos: puede que se hayan movido.',
  'smartPreset.failed.cancelled': 'Cancelado. No se cambió nada.',
  'smartPreset.failed.failed': 'La medición no terminó.',
  'smartPreset.again': 'Reintentar',
  'smartPreset.auto.make': 'Afinar con Smart EQ',
  'smartPreset.auto.hint':
    'Mide el disco y le arma un preset completo: curva y filtros. Sin IA.',
  'smartPreset.auto.album': 'Su álbum',
  'smartPreset.graph.measuring': 'midiendo {percent} %',
  'smartPreset.graph.checking': 'comprobando el preset',
  'smartPreset.graph.done': 'suena el borrador',
} as const;

export default smartPreset;
