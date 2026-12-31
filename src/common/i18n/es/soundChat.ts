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
  'soundChat.missingBody':
    '«Afinar con IA» chatea a través del Claude Code de este ordenador, con tu propio plan de Claude. Claude Code todavía no está instalado.',
  'soundChat.fine':
    'Al asistente le llegan lo que escribes y la imagen que añadas, nombres (canciones, artistas, álbumes, géneros, listas, carpetas, presets, dispositivos), si una canción que no está en tu Biblioteca suena en el Karaoke o en otro programa, y números (niveles, volumen, tus ajustes de sonido). Nunca el audio.',
  'soundChat.draft.playing': 'Borrador sonando',
  'soundChat.draft.before': 'Oyes tu sonido de antes',
  'soundChat.draft.note':
    'Sin guardar. Tu sonido de antes del chat está a una pulsación.',
  'soundChat.draft.keep': 'Conservar',
  'soundChat.draft.keepHint': 'Guarda este borrador como un preset tuyo',
  'soundChat.draft.bringBackHint': 'Pone tu sonido como estaba antes del chat',
  'soundChat.draft.hearBefore': 'Antes',
  'soundChat.draft.hearDraft': 'Borrador',
  'soundChat.draft.hearAgain': 'Escucharlo',
  'soundChat.draft.onNow': 'Suena ahora',
  'soundChat.draft.unsaved': 'Borrador sin guardar',
  'soundChat.draft.unsavedNote':
    'Ahora suena otro sonido. Vuelve a escuchar el borrador o consérvalo.',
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
    'Abre las herramientas de sonido de FluidEQ a un asistente de IA tuyo: lee tu sonido, mide tus canciones, pone borradores y guarda presets, como este chat. Solo en este equipo y con tu clave; nombres y números sobre tu música y tu sonido, y si una canción suena en el Karaoke o en otro programa, pero nunca el audio.',
  'soundChat.own.bodyOn':
    'FluidEQ se ha añadido él solo a las IA de este ordenador:',
  'soundChat.own.connected': '{name} está conectado',
  'soundChat.own.connectedAnyone': 'Tu IA está conectada',
  'soundChat.own.since': 'desde las {time}',
  'soundChat.own.connection': 'Conexión',
  'soundChat.own.providers': 'IA de este ordenador',
  'soundChat.own.state.connected': 'Conectado',
  'soundChat.own.state.working': 'Conectando…',
  'soundChat.own.state.missing': 'No instalado',
  'soundChat.own.state.off': 'Sin conectar',
  'soundChat.own.why.busy': 'No se pudo: su archivo de ajustes estaba ocupado',
  'soundChat.own.why.format':
    'No se pudo: su archivo de ajustes tiene comentarios o una forma que FluidEQ no reescribe',
  'soundChat.own.why.unreadable':
    'No se pudo leer ni escribir su archivo de ajustes',
  'soundChat.own.why.command': 'No se pudo: su propio comando no lo hizo',
  'soundChat.own.retry': 'Reintentar',
  'soundChat.own.other': 'Otra IA',
  'soundChat.own.otherHint': 'Dirección y clave, para añadirla a mano',
  'soundChat.own.copyOther': 'Copiar datos',
  'soundChat.own.oldKey':
    'Una sesión de tu IA abierta antes de la clave nueva sigue con la antigua: abre otra sesión en ella.',
  'soundChat.own.keyHint':
    'La clave solo abre estas herramientas, en este ordenador.',
  'soundChat.own.yourAi': 'Tu IA',
  'soundChat.own.watch': 'Ver',
  'soundChat.own.howTitle': 'Cómo se usa',
  'soundChat.own.step.open':
    'Abre tu IA en una conversación nueva. Una que ya estaba abierta no ve FluidEQ.',
  'soundChat.own.step.openWith':
    'Abre tu IA en una conversación nueva con su botón {open}. Una que ya estaba abierta no ve FluidEQ.',
  'soundChat.own.step.ask': 'Pega esto en ella, o pídeselo con tus palabras:',
  'soundChat.own.step.watch':
    'Mira aquí lo que hace y escucha. Luego pulsa {keep}, o {back} para volver a tu sonido de antes.',
  'soundChat.own.copyExample': 'Copiar',
  'soundChat.own.quoted': '«{text}»',
  'soundChat.own.open': 'Abrir',
  'soundChat.own.openName': 'Abrir {name}',
  'soundChat.own.openHint': 'Abre {name} en una conversación nueva',
  'soundChat.own.openFailed': 'No se pudo abrir {name}. Ábrelo tú.',
  'soundChat.own.connectedCount': 'IA conectadas: {count}',
  'soundChat.own.tuning': '{name} está afinando…',
  'soundChat.own.lastSeen': 'La última en conectarse: {name}, a las {time}',
  'soundChat.own.state.updated': 'Actualizado',
  'soundChat.own.why.edited': 'Cambiado a mano: FluidEQ lo deja como está',
  'soundChat.own.allow.yes': 'Usa las herramientas de FluidEQ sin preguntar',
  'soundChat.own.allow.cli':
    'Su línea de comandos las usa sin preguntar; su editor sigue su propio ajuste',
  'soundChat.own.allow.asks':
    'Pregunta antes de cada paso: es una regla propia de {name}',
  'soundChat.own.allow.not-set':
    'Pregunta antes de cada paso. Puedes permitir FluidEQ en los ajustes de {name}',
  'soundChat.own.update': 'Actualizar',
  'soundChat.own.live':
    'No hay nada que actualizar a mano: FluidEQ mantiene al día cada conexión, y tu IA recibe las herramientas e instrucciones más nuevas de FluidEQ en su próxima conversación nueva.',
  'soundChat.own.prompt.tools':
    'Hazlo con las herramientas de sonido de FluidEQ (fluideq-sound).',
  'soundChat.own.prompt.sound':
    'Usa las herramientas de sonido de FluidEQ (fluideq-sound) para afinar mi sonido: léelo primero y luego pregúntame qué quiero.',
  'soundChat.feed.title': 'Lo que hace tu IA',
  'soundChat.feed.note':
    'Lo que tu IA te escribe se queda en su ventana. Aquí ves lo que pidió a FluidEQ y lo que salió.',
  'soundChat.feed.now': 'ahora',
  'soundChat.feed.someSong': 'una canción',
  'soundChat.feed.someAlbum': 'un álbum',
  'soundChat.feed.somePreset': 'un preset',
  'soundChat.feed.curveBands': 'Bandas de la Curva: {count}',
  'soundChat.feed.curveEmpty': 'Curva vacía',
  'soundChat.feed.rackOff': 'Filtros apagados',
  'soundChat.feed.found': 'Canciones encontradas: {count}',
  'soundChat.feed.presetsListed': 'Presets: {count}',
  'soundChat.feed.curve': 'La Curva del borrador (bandas: {count})',
  'soundChat.feed.why.refused':
    'El control de FluidEQ lo rechazó: sonaba más fuerte o pasaba del pico. Tu IA lo corrige.',
  'soundChat.feed.why.cancelled': 'Lo cancelaste.',
  'soundChat.feed.why.unreadable': 'No se pudo abrir el archivo de la canción.',
  'soundChat.feed.why.other': 'FluidEQ no pudo hacerlo.',
  'soundChat.feed.read_sound.done': 'Leyó el sonido que suena',
  'soundChat.feed.read_sound.doing': 'Leyendo el sonido que suena',
  'soundChat.feed.list_presets.done': 'Leyó la lista de presets',
  'soundChat.feed.list_presets.doing': 'Leyendo la lista de presets',
  'soundChat.feed.read_preset.done': 'Leyó el preset {subject}',
  'soundChat.feed.read_preset.doing': 'Leyendo el preset {subject}',
  'soundChat.feed.read_genre_notes.done': 'Leyó las notas de {subject}',
  'soundChat.feed.read_genre_notes.doing': 'Leyendo las notas de {subject}',
  'soundChat.feed.find_tracks.done': 'Buscó «{subject}» en tu Biblioteca',
  'soundChat.feed.find_tracks.doing': 'Buscando «{subject}» en tu Biblioteca',
  'soundChat.feed.measure_track.done': 'Midió {subject}',
  'soundChat.feed.measure_track.doing': 'Midiendo {subject}',
  'soundChat.feed.measure_album.done': 'Midió el álbum {subject}',
  'soundChat.feed.measure_album.doing': 'Midiendo el álbum {subject}',
  'soundChat.feed.listen_live.done': 'Escuchó lo que suena',
  'soundChat.feed.listen_live.doing': 'Escuchando lo que suena',
  'soundChat.feed.check_draft.done': 'Comprobó el borrador con {subject}',
  'soundChat.feed.check_draft.doing': 'Comprobando el borrador con {subject}',
  'soundChat.feed.try_draft.done': 'Puso un borrador: {subject}',
  'soundChat.feed.try_draft.doing': 'Poniendo un borrador: {subject}',
  'soundChat.feed.keep_as_preset.done': 'Guardó el preset {subject}',
  'soundChat.feed.keep_as_preset.doing': 'Guardando el preset {subject}',
  'soundChat.feed.bring_back.done': 'Volvió a poner tu sonido de antes',
  'soundChat.feed.bring_back.doing': 'Volviendo a poner tu sonido de antes',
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
  'soundChat.tabs.label': 'Afinaciones',
  'soundChat.tabs.general': 'General',
  'soundChat.tabs.close': 'Cerrar {name}',
  'soundChat.tabs.onOutput': 'Tiene la salida',
  'soundChat.tabs.queued': 'Esperando la salida',
  'soundChat.tabs.another': 'Otra afinación',
  'soundChat.output.waitListen':
    'Esperando la salida: «{name}» está escuchando lo que suena.',
  'soundChat.output.waitDraft':
    'Suena el borrador de otra afinación: {what}. Guárdalo allí o descártalo, y esta afinación sigue sola.',
  'soundChat.output.note':
    'Esta afinación sigue sola en cuanto la salida quede libre.',
  'soundChat.output.show': 'Ir a esa afinación',
  'soundChat.output.stop': 'Dejar de esperar',
  'soundChat.output.discard': 'Descartar ese borrador',
  'soundChat.output.discardHint':
    'Vuelve tu sonido de antes y esta afinación sigue. El borrador queda en su afinación, donde Poner esta lo vuelve a poner.',
  'soundChat.output.whatAlbum': 'el álbum «{name}»',
  'soundChat.output.whatSongs': 'las canciones de «{name}»',
  'soundChat.output.whatSong': 'la canción «{name}»',
  'soundChat.output.whatOther': '«{name}»',
  'soundChat.start.songs':
    'Afina un preset para estas canciones. Mídelas como un conjunto, ten en cuenta sus estilos, pon un borrador para que lo escuche y dime qué cambiaste.',
  'soundChat.draft.keepSongs': 'Guardar para estas canciones',
  'soundChat.draft.keepSongsHint':
    'Guarda este borrador como preset y se lo da a cada una de estas canciones: suena cuando suena cualquiera de ellas, y después vuelve tu sonido',
  'soundChat.draft.keptSongs': '{name} suena ahora con estas canciones',
  'soundChat.draft.keptElsewhereSongs':
    'Ahora no suena ninguna de estas canciones, así que oyes tu propio sonido. Este sonará en cuanto suene una de ellas.',
} as const;

export default soundChat;
