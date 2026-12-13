/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

const soundChat = {
  'soundChat.title': 'Afinar con IA',
  'soundChat.label': 'Chat de Afinar con IA',
  'soundChat.key.working': 'Trabajando',
  'soundChat.key.waiting': 'Espera tu respuesta',
  'soundChat.key.ready': 'Hay algo que escuchar',
  'soundChat.key.hint':
    'Nombra una canción, un artista o un género: se mide tu música y se crea un perfil de sonido para ella',
  'soundChat.empty.title': 'Nombra un sonido. Claude lo mide y crea tu perfil.',
  'soundChat.empty.body':
    'Una canción, un artista, un género o solo palabras: «metal, pero menos áspero».',
  'soundChat.placeholderFirst': 'Nombra una referencia…',
  'soundChat.placeholder': 'Pide un cambio o nombra otra referencia',
  'soundChat.missingTitle': 'Afina tu sonido chateando con tu IA',
  'soundChat.fine':
    'Al asistente solo le llegan números de tu música: niveles por banda y volumen. Nunca el audio.',
  'soundChat.draft.playing': 'Borrador sonando',
  'soundChat.draft.before': 'Oyes tu sonido de antes',
  'soundChat.draft.note':
    'Sin guardar. Tu sonido de antes del chat está a una pulsación.',
  'soundChat.draft.keep': 'Conservar',
  'soundChat.draft.keepHint': 'Guarda este borrador como un preset tuyo',
  'soundChat.draft.bringBackHint': 'Pone tu sonido como estaba antes del chat',
  'soundChat.draft.hearBefore': 'Antes',
  'soundChat.draft.hearDraft': 'Borrador',
  'soundChat.draft.compare': 'Comparar',
  'soundChat.draft.kept': 'Guardado como {name}',
  'soundChat.draft.keptWhere': 'En tus presets',
  'soundChat.draft.from': 'desde {name}',
  'soundChat.draft.curveOnly':
    'Con Equalizer APO solo la curva se oye en todo el sistema. Los filtros suenan en el reproductor de la Biblioteca.',
  'soundChat.draft.checked': 'Comprobado con {title}',
  'soundChat.draft.peak': 'pico {value} dBTP',
  'soundChat.draft.crest': 'cresta {value} dB',
  'soundChat.draft.level': '{value} LU frente a antes',
  'soundChat.draft.unchecked': 'Sin comprobar con una canción',
  'soundChat.basis.measured': 'Medido · tu archivo',
  'soundChat.basis.heard': 'Escuchado en vivo',
  'soundChat.basis.notes': 'De las notas de FluidEQ',
  'soundChat.basis.knowledge': 'De lo que sabe · sin medir',
  'soundChat.measure.loudness': 'Volumen',
  'soundChat.measure.truePeak': 'Pico real',
  'soundChat.measure.crest': 'Cresta',
  'soundChat.measure.range': 'Rango',
  'soundChat.measure.through': 'por tu perfil {value}',
  'soundChat.measure.spectrum': 'Espectro de {title}',
  'soundChat.measure.legendSong': 'La canción',
  'soundChat.measure.legendThrough': 'Por tu perfil',
  'soundChat.live.title': 'Lo que suena',
  'soundChat.playingNow': 'el perfil que suena',
  'soundChat.progress.measuring': 'Midiendo {title}',
  'soundChat.progress.listening': 'Escuchando lo que suena',
  'soundChat.progress.note':
    'Se mide en silencio. Tu música sigue sonando y no cambia nada.',
  'soundChat.progress.cancel': 'Cancelar',
  'soundChat.row.on': 'Activado',
  'soundChat.row.off': 'Apagado',
  'soundChat.row.none': '—',
  'soundChat.row.band': 'Banda {index}',
  'soundChat.row.type.peak': 'Pico',
  'soundChat.row.type.low_shelf': 'Estante de graves',
  'soundChat.row.type.high_shelf': 'Estante de agudos',
  'soundChat.step.read_sound': 'Leyó el sonido que suena',
  'soundChat.step.read_soundNow': 'Leyendo el sonido que suena',
  'soundChat.step.list_presets': 'Revisó los presets',
  'soundChat.step.list_presetsNow': 'Revisando los presets',
  'soundChat.step.read_preset': 'Leyó un preset',
  'soundChat.step.read_presetNow': 'Leyendo un preset',
  'soundChat.step.read_genre_notes': 'Leyó las notas de un género',
  'soundChat.step.read_genre_notesNow': 'Leyendo las notas de un género',
  'soundChat.step.find_tracks': 'Buscó en tu Biblioteca',
  'soundChat.step.find_tracksNow': 'Buscando en tu Biblioteca',
  'soundChat.step.measure_track': 'Midió una canción',
  'soundChat.step.measure_trackNow': 'Midiendo una canción',
  'soundChat.step.listen_live': 'Escuchó lo que suena',
  'soundChat.step.listen_liveNow': 'Escuchando lo que suena',
  'soundChat.step.check_draft': 'Comprobó el perfil con una canción',
  'soundChat.step.check_draftNow': 'Comprobando el perfil con una canción',
  'soundChat.step.try_draft': 'Puso un borrador',
  'soundChat.step.try_draftNow': 'Poniendo un borrador',
  'soundChat.step.try_draftAgain':
    'Un borrador necesitaba ajustes: lo intenta otra vez',
  'soundChat.step.try_draftAgainHint':
    'FluidEQ comprueba cada borrador con tu música antes de que lo oigas. El que tiene picos altos o cambia el volumen vuelve para ajustarse. No ha fallado nada.',
  'soundChat.step.keep_as_preset': 'Guardó el borrador',
  'soundChat.step.keep_as_presetNow': 'Guardando el borrador',
  'soundChat.step.bring_back': 'Recuperó tu sonido',
  'soundChat.step.bring_backNow': 'Recuperando tu sonido',
  'soundChat.step.other': 'Trabajó en el sonido',
  'soundChat.step.otherNow': 'Trabajando en el sonido',
  'soundChat.ask.web':
    'Para leer en la web sobre un disco o un artista. Lo que encuentre se marca como sin medir.',
  'soundChat.curve.draft':
    '{name}, un borrador de Afinar con IA. Tu curva de antes del chat está dibujada detrás.',
  'soundChat.pin.add': 'Anclar',
  'soundChat.pin.addHint':
    'Ancla una referencia a este mensaje. Escribir @ en la caja abre la misma lista',
  'soundChat.pin.remove': 'Quitar {name}',
  'soundChat.pin.use': 'Anclar «{name}»',
  'soundChat.pin.none': 'Nada en tu Biblioteca coincide',
  'soundChat.pin.nothingPlaying': 'No suena nada',
  'soundChat.pin.library': 'Una canción de tu Biblioteca',
  'soundChat.pin.libraryHint': 'Búscala; lo que suena va arriba',
  'soundChat.pin.playing': 'Lo que suena ahora',
  'soundChat.pin.playingHint': 'Cualquier programa, anclado tal como suena',
  'soundChat.pin.preset': 'Un preset',
  'soundChat.pin.presetHint': 'Uno de FluidEQ o tuyo',
  'soundChat.pin.genre': 'Un género',
  'soundChat.pin.genreHint': 'Uno con notas de FluidEQ, o el que nombres',
  'soundChat.pin.artist': 'Un artista',
  'soundChat.pin.artistHint':
    'Cualquier nombre: primero tu Biblioteca, luego la web',
  'soundChat.pin.sound': 'Un sonido',
  'soundChat.pin.soundHint': 'Un nombre tuyo para lo que buscas',
  'soundChat.pin.searchLibrary': 'Busca en tu Biblioteca…',
  'soundChat.pin.searchPreset': 'Busca en los presets…',
  'soundChat.pin.searchGenre': 'Nombra un género…',
  'soundChat.pin.searchArtist': 'Nombra un artista…',
  'soundChat.pin.searchSound': 'Nombra el sonido…',
  'soundChat.mode.new': 'Preset nuevo',
  'soundChat.pin.output': 'La salida, tal como suena ahora',
  'soundChat.pin.outputHint': 'Lo que suene, no una canción',
  'soundChat.draft.listed': 'Hecho aquí, aún sin guardar',
  'soundChat.pin.album': 'Un álbum de tu Biblioteca',
  'soundChat.pin.albumHint': 'Un preset para todo el álbum',
  'soundChat.pin.searchAlbum': 'Busca en tus álbumes…',
  'soundChat.pin.albumSongs': '{count} canciones',
  'soundChat.step.measure_album': 'Midió un álbum',
  'soundChat.step.measure_albumNow': 'Midiendo un álbum',
  'soundChat.draft.playThis': 'Poner esta',
  'soundChat.draft.playThisHint':
    'Vuelve a poner esta versión; Antes, Borrador y Guardar actúan sobre ella',
  'soundChat.progress.waitingSilent':
    'En pausa: no suena nada. Vuelve a ponerlo y la escucha continúa',
  'soundChat.progress.waitingOther':
    'En pausa: suena otra canción. Vuelve a poner «{title}» y la escucha continúa',
  'soundChat.own.title': 'Usa tu propia IA',
  'soundChat.own.body':
    'Abre las herramientas de sonido de FluidEQ a un asistente de IA tuyo: lee tu sonido, mide tus canciones, pone borradores y guarda presets, como este chat. Solo en este equipo y con tu clave; números sobre tu música, nunca el audio.',
  'soundChat.own.paste':
    'Pega esto en un chat con tu IA. Le dice para qué sirven las herramientas y cómo conectarse; abre una sesión nueva cuando lo haya hecho.',
  // The first message, sent by itself when Tune with AI is pressed on a
  // record in the Library.
  'soundChat.start.album':
    'Afina un preset para este álbum. Mídelo, ten en cuenta su estilo, pon un borrador para que lo escuche y dime qué cambiaste.',
  'soundChat.start.song':
    'Afina un preset para esta canción. Mídela, ten en cuenta su estilo, pon un borrador para que lo escuche y dime qué cambiaste.',
  // Keep, for the song or the album the conversation tunes.
  'soundChat.draft.keepSong': 'Guardar para esta canción',
  'soundChat.draft.keepAlbum': 'Guardar para este álbum',
  'soundChat.draft.keepSongHint':
    'Guarda este borrador como el sonido propio de esta canción: suena siempre que suene la canción, y después vuelve tu sonido',
  'soundChat.draft.keepAlbumHint':
    'Guarda este borrador como el sonido propio de este álbum: lo suenan todas sus canciones, y después vuelve tu sonido',
  'soundChat.draft.asPreset': 'Como preset',
  'soundChat.draft.keptSong': '{name} suena ahora con esta canción',
  'soundChat.draft.keptAlbum': '{name} suena ahora con este álbum',
  'soundChat.draft.keptElsewhereAlbum':
    'Ahora suena otro disco, así que oyes tu propio sonido. Este sonará en cuanto suene una canción de este disco.',
  'soundChat.draft.keptElsewhereSong':
    'Ahora suena otra canción, así que oyes tu propio sonido. Este sonará en cuanto suene esa canción.',
  'soundChat.draft.yours':
    'Con tus propios cambios. Keep lo guarda como lo oyes; la versión del chat vuelve a sonar desde su tarjeta.',
  'soundChat.start.any':
    'Afina mi sonido para esto. Mide o lee lo que necesites, pon un borrador para que lo escuche y dime qué cambiaste.',
  'soundChat.start.again':
    'Afina esto otra vez. Lee el sonido como está ahora, mide lo que necesites, pon un borrador nuevo y dime qué cambiaste.',
} as const;

export default soundChat;
