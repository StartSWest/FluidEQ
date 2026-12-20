/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** The Gaming Lab. See `en/gaming.ts`. */
export default {
  'gaming.tab': 'Laboratorio gaming',
  'gaming.view.games': 'Juegos',
  'gaming.view.profiles': 'Perfiles gaming',
  'gaming.switch': 'Cambiar cuando un juego está al frente',
  'gaming.switch.hint':
    'Apagado, tus juegos conservan tu sonido de música y nada cambia por sí solo.',
  'gaming.add': 'Añadir un juego',
  'gaming.list.count': 'Tus juegos · {count}',
  'gaming.list.from': 'De {profile}',
  'gaming.list.tuned': 'ajustado',
  'gaming.list.playing': 'Jugando',
  'gaming.empty.title': 'Aún no hay juegos',
  'gaming.empty.more':
    'Añade un juego y tendrá un sonido propio, copiado de un perfil gaming hecho para él. Aquí ajustas la copia; el perfil se queda como estaba.',
  'gaming.game.where': '{source} · en {output}',
  'gaming.profile.label': 'Perfil gaming',
  'gaming.profile.kind.title': 'Para este juego',
  'gaming.profile.kind.kind': 'Por tipo',
  'gaming.profile.kind.yours': 'Tuyos',
  'gaming.profile.kind.chain': 'Preset DSP',
  'gaming.profile.gone': 'Un perfil que ya no existe',
  'gaming.profile.pickHint':
    'Elegir otro perfil le da a este juego una copia nueva de él.',
  'gaming.save': 'Guardar como perfil',
  'gaming.save.new': 'Guardar como perfil nuevo…',
  'gaming.save.newHint':
    'Va a Tuyos, para que otros juegos puedan partir de él. {game} pasa a partir de él.',
  'gaming.save.update': 'Actualizar {profile}',
  'gaming.save.updateHint':
    'Tu perfil toma estos cambios. Los juegos que partieron de él conservan sus propias copias.',
  'gaming.save.reset': 'Volver a {profile}',
  'gaming.save.resetHint':
    'Descarta el ajuste de este juego y empieza de nuevo desde el perfil.',
  'gaming.save.rename': 'Renombrar esta copia…',
  'gaming.save.renameProfile': 'Renombrar {profile}…',
  'gaming.save.renameProfileHint':
    'Todos los juegos que parten de él muestran el nuevo nombre.',
  'gaming.save.share': 'Compartir {profile}',
  'gaming.save.shareHint': 'Un enlace, un archivo, la Comunidad o el foro.',
  'gaming.save.shareTuned':
    'Comparte {profile} tal como está guardado. El ajuste de este juego entra cuando actualices el perfil.',
  'gaming.save.back': 'Volver',
  'gaming.save.delete': 'Borrar esta copia',
  'gaming.save.deleteHint':
    'Quita este juego y su ajuste. El perfil se queda como está.',
  'gaming.edit.copy': 'Editar una copia de {profile}',
  'gaming.edit.copyHint':
    'Dale forma aquí y guárdala como un perfil tuyo. Descartar deja este juego como estaba.',
  'gaming.edit.own': 'Editar {profile}',
  'gaming.edit.ownHint':
    'Cambia el perfil en sí, no solo la copia de este juego. Descartar deja ambos como estaban.',
  'gaming.edit.save': 'Guardar perfil',
  'gaming.edit.descCopy':
    'La curva de la copia de tu perfil. Guardar perfil la guarda como un perfil tuyo, y este juego parte de él.',
  'gaming.edit.descOwn':
    'La curva de tu perfil. Guardar perfil la guarda en el perfil; los juegos que partieron de él conservan sus propias copias.',
  'gaming.action.unload': 'Descargar',
  'gaming.action.unloadHint': 'Tu sonido de música vuelve ahora.',
  'gaming.action.try': 'Probar ahora',
  'gaming.action.tryHint':
    'Pone ahora el sonido propio de {game}, para que lo oigas y lo ajustes.',
  'gaming.status.tuned':
    'La copia de {profile} de este juego. Ajustado: {parts}. El perfil en sí no se toca.',
  'gaming.status.tunedNamed':
    '{copy}: la copia de {profile} de este juego. Ajustado: {parts}. El perfil en sí no se toca.',
  'gaming.status.gone':
    'Se borró el perfil del que partió este juego. Su sonido se queda con este juego; Guardar como perfil nuevo lo vuelve a guardar como perfil.',
  'gaming.status.sameNamed':
    '{copy}: igual que el perfil. Lo que cambies aquí se queda con este juego; el perfil en sí nunca cambia.',
  'gaming.status.same':
    'Igual que el perfil. Lo que cambies aquí se queda con este juego; el perfil en sí nunca cambia.',
  'gaming.rail.game': 'Juego',
  'gaming.rail.dsp': 'DSP',
  'gaming.rail.tuned': 'ajustado',
  'gaming.stage.footsteps': 'Filtro Juego',
  'gaming.stage.headset': 'Corrección de auriculares',
  'gaming.headset.playing':
    'Esta corrección de auriculares suena bajo la curva de este juego. Apágala, elige otra abajo o quítala con ×.',
  'gaming.headset.none':
    'No suena ninguna corrección de auriculares bajo la curva de este juego. Elige una abajo, de Mis curvas o de las correcciones de auriculares.',
  'dsp.headset.playing':
    'Esta corrección de auriculares suena bajo tu curva. Apágala, elige otra abajo o quítala con ×.',
  'dsp.headset.none':
    'No suena ninguna corrección de auriculares bajo tu curva. Elige una abajo, de Mis curvas o de las correcciones de auriculares.',
  'gaming.stage.mainEq': 'EQ',
  'gaming.stage.curve': 'Curva',
  'gaming.curve.any': 'Cualquier juego',
  'gaming.curve.own': 'Tu propia curva',
  'gaming.editor.notLoaded': 'El sonido propio de {game} no está sonando',
  'gaming.sheet.lead':
    'Está sonando tu sonido de música. Abajo está lo que suena en {game}: Probar ahora, o Ajustar en cualquier parte, para oírlo y ajustarlo aquí mismo.',
  'gaming.sheet.tune': 'Ajustar',
  'gaming.sheet.tuneHint': 'Pone el sonido propio de {game} y abre {part}.',
  'gaming.sheet.tuneRackHint':
    'Pone el sonido propio de {game} y abre sus etapas DSP.',
  'gaming.sheet.off': 'Apagado',
  'gaming.sheet.asMixed': 'Como viene',
  'gaming.sheet.filterOff':
    'El Filtro Juego está apagado en el sonido de este juego.',
  'gaming.sheet.footstepsOn': 'Un paso suave sube mientras llega',
  'gaming.sheet.footstepsOff': 'Los pasos quedan como los mezcló el juego',
  'gaming.sheet.dialogueOn': 'Una voz se adelanta mientras alguien habla',
  'gaming.sheet.dialogueOff': 'Las voces quedan donde las puso el juego',
  'gaming.sheet.environmentDown': 'Lluvia, viento y zumbido más bajos',
  'gaming.sheet.environmentUp': 'Lluvia, viento y zumbido más altos',
  'gaming.sheet.environmentAsMixed':
    'Lluvia, viento y zumbido como los hizo el juego',
  'gaming.sheet.calm': 'Calmar hasta {db}',
  'gaming.sheet.alsoOn': 'También activado: {parts}',
  'gaming.sheet.correction': 'Suena con una corrección de auriculares.',
  'gaming.sheet.rackOff': 'Todas las etapas del rack están apagadas.',
  'gaming.sheet.gameMode': 'Modo juego activado',
  'gaming.sheet.restOff': 'Apagadas: {stages}',
  'gaming.sheet.dbUnit': 'dB',
  'gaming.saveDialog.title': 'Guardar como perfil gaming',
  'gaming.saveDialog.hint':
    'Otros juegos pueden partir de él, en la lista de perfiles gaming.',
  'gaming.saveDialog.placeholder': 'Nombre del perfil',
  'gaming.renameDialog.title': 'Renombrar esta copia',
  'gaming.renameDialog.hint': 'Solo la copia de este juego toma el nombre.',
  'gaming.renameDialog.placeholder': 'Nombre de la copia',
  'gaming.addDialog.title': 'Añadir un juego',
  'gaming.addDialog.intro':
    'Elige el juego. Parte de un perfil gaming y recibe su propia copia: ajustas la copia para este juego, el perfil en sí nunca cambia.',
  'gaming.addDialog.running': 'Abierto ahora',
  'gaming.addDialog.installed': 'Encontrado en este PC',
  'gaming.addDialog.startsFrom': 'Parte de',
  'gaming.addDialog.browse': '¿No está? Busca el programa del juego…',
  'gaming.addDialog.later':
    'Puedes elegirle otro perfil gaming cuando quieras.',
  'gaming.addDialog.add': 'Añadir {game}',
  'gaming.addDialog.cancel': 'Cancelar',
  'gaming.addDialog.loading': 'Buscando tus juegos…',
  'gaming.addDialog.none':
    'Ninguno de tus launchers tiene un juego que no esté ya aquí. Busca el programa del juego en su lugar.',
  'gaming.addDialog.close': 'Cerrar',
  'gaming.profiles.intro':
    'Un juego recibe su propia copia de un perfil. Tú ajustas la copia; el perfil nunca cambia.',
  'gaming.profiles.search': 'Buscar perfiles y juegos',
  'gaming.profiles.searchClear': 'Borrar la búsqueda',
  'gaming.profiles.noMatch': 'Ningún perfil gaming coincide con «{query}».',
  'gaming.profiles.filterLabel': 'Mostrar',
  'gaming.profiles.noCurve': 'Sin curva: tal como se mezcló el juego',
  'gaming.profiles.filter.all': 'Todos',
  'gaming.profiles.filter.yours': 'Tuyos',
  'gaming.profiles.yours': 'Tuyos · guardados de la copia de un juego',
  'gaming.profiles.yoursEmpty':
    'Ninguno aún. Ajusta un juego y usa Guardar como perfil para conservar su sonido aquí.',
  'gaming.profiles.readyGroup': 'Listos · {group}',
  'gaming.profiles.savedFrom': 'Guardado de la copia de {game}',
  'gaming.profiles.usedBy': '{games} partió de él',
  'gaming.profiles.use': 'Usar para un juego',
  'gaming.profiles.rename': 'Renombrar',
  'gaming.profiles.delete': 'Borrar',
  'gaming.profiles.confirmDelete':
    '¿Borrarlo? Los juegos conservan sus propias copias.',
  'gaming.profiles.keep': 'Conservar',
  'gaming.profiles.renameTitle': 'Renombrar perfil gaming',
  'gaming.profiles.renameHint':
    'Los juegos que partieron de él conservan sus copias; solo cambia el nombre.',
  'gaming.toast.loaded': 'Perfil de juego cargado',
  'gaming.toast.restored': 'Perfil de música restaurado',
  'gaming.paused.notice': 'En pausa: suena el sonido propio de {game}',
  'gaming.paused.tune': 'Ajustar {game}',
  'gaming.paused.title': 'Tu rack de música está esperando',
  'gaming.paused.body':
    'Mientras {game} está abierto, su propio sonido está puesto y este rack queda en pausa. Vuelve tal como estaba cuando el juego se cierra, o ahora con Descargar.',
  'gaming.paused.stages': '{preset} · lo que vuelve',
  'gaming.paused.none': 'Todas sus etapas están apagadas.',
  'gaming.profileSelect.game': '{game} · sonido del juego',
  'gaming.preset.tuned': '{game} (personalizado)',
  'gaming.preset.openHint':
    'El sonido propio de {game} está cargado. Su preset se cambia en el Laboratorio gaming.',
  'gaming.now.hint': 'Suena el sonido propio de {game}. Mostrar el juego.',
} as const;
