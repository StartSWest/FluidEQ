/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** Sharing Gaming profiles. See `en/gamingShare.ts`. */
export default {
  'gaming.profile.kind.community': 'Comunidad',
  'gaming.profiles.picks': 'De la gente · Destacados',
  'gaming.profiles.community': 'De la gente · Comunidad',

  'gaming.pick.forGame': 'Para este juego',
  'gaming.pick.community': 'Comunidad',
  'gaming.pick.featured': 'Destacados',

  'gaming.people.by': 'de {author}',
  'gaming.people.roomOn': 'Sala: {room}',
  'gaming.people.roomCustom': 'su propia sala',
  'gaming.people.roomOff': 'Sin Sala',
  'gaming.people.empty':
    'Nadie ha compartido aún un perfil gaming. Comparte uno tuyo y sé el primero.',
  'gaming.people.emptyWeek': 'Esta semana no se compartió nada nuevo.',
  'gaming.people.noMatch': 'Ningún perfil compartido coincide con la búsqueda.',
  'gaming.people.offline':
    'No se pudo cargar Comunidad. Revisa la conexión e inténtalo de nuevo.',

  'gaming.trying.mark': 'Probando',
  'gaming.trying.chip': 'Probando',
  'gaming.trying.text':
    '{name} de {author} suena en {game}. No se guarda nada hasta que lo uses.',
  'gaming.trying.stop': 'Dejar de probar',
  'gaming.trying.use': 'Usar para {game}',

  'gaming.details.label': 'Sobre {name}',
  'gaming.details.close': 'Cerrar',
  'gaming.details.pick': 'Elegido por FluidEQ',
  'gaming.details.ready': 'FluidEQ · listo para usar',
  'gaming.details.madeFor': 'Hecho para',
  'gaming.details.switches': 'Lo que activa',
  'gaming.details.add': 'Añadir a Tuyos',
  'gaming.details.inYours': 'En Tuyos',
  'gaming.details.tryOn': 'Probar en {game}',
  'gaming.details.tryingOn': 'Probando en {game}',

  'gamingShare.menu.label': 'Compartir',
  'gamingShare.menu.show': 'Mostrar en Comunidad',
  'gamingShare.menu.showDetail':
    'Lo publica en el tablero Gaming presets del foro con tu nombre de GitHub.',
  'gamingShare.menu.forum': 'Publicar en el foro…',
  'gamingShare.menu.forumDetail':
    'Abre un tema nuevo con el perfil adjunto, para escribir sobre él primero.',
  'gamingShare.menu.link': 'Copiar enlace',
  'gamingShare.menu.linkSoon':
    'Los enlaces cortos de perfiles gaming llegarán pronto.',
  'gamingShare.menu.export': 'Exportar a un archivo',
  'gamingShare.menu.exportDetail':
    'Un archivo .fluideq-gaming que cualquiera con FluidEQ puede importar.',
  'gamingShare.menu.exported': 'Guardado',
  'gamingShare.menu.update': 'Actualizar en Comunidad',
  'gamingShare.menu.updateDetail':
    'Lo cambiaste desde que lo publicaste. Escribe cómo suena ahora.',
  'gamingShare.menu.takeOut': 'Quitar de Comunidad',
  'gamingShare.menu.takeOutDetail':
    'Cierra tu publicación. Sus me gusta y comentarios se quedan si lo vuelves a mostrar.',

  'gamingShare.import.button': 'Importar',
  'gamingShare.import.hint':
    'Añade un perfil gaming desde una publicación del foro, un código o un archivo',
  'gamingShare.import.title': 'Importar un perfil gaming',
  'gamingShare.import.dialogHint':
    'Pega una publicación del foro o un código de perfil gaming, o elige un archivo .fluideq-gaming. Solo se lee el perfil que contiene.',
  'gamingShare.import.placeholder': 'Pega aquí…',
  'gamingShare.import.noCode':
    'Este texto no contiene ningún perfil gaming. Pega la publicación entera o el código.',
  'gamingShare.import.newer':
    'Este perfil se hizo con un FluidEQ más nuevo. Actualiza FluidEQ para leerlo.',
  'gamingShare.import.damaged':
    'El código del perfil está cortado o dañado. Cópialo de nuevo de principio a fin.',

  'gamingShare.error.newer':
    'Este perfil gaming se hizo con un FluidEQ más nuevo.',
  'gamingShare.error.damaged': 'El código de este perfil gaming está dañado.',

  'gamingShare.forum.attached': 'Perfil gaming adjunto',
  'gamingShare.forum.remove': 'Quitar el perfil',
  'gamingShare.forum.reading': 'Leyendo el perfil…',
  'gamingShare.forum.failed':
    'No se pudo leer el perfil. Quítalo y vuelve a adjuntarlo.',
  'gamingShare.forum.madeFor': 'Hecho para',
  'gamingShare.forum.madeForPlaceholder': 'Juegos, separados por comas',
  'gamingShare.forum.madeForHint':
    'Aparece en la tarjeta, y es como un juego lo encuentra en su lista de perfiles.',
  'gamingShare.forum.includeRoom': 'Incluir la Sala',
  'gamingShare.forum.includeRoomHint':
    'La sala en la que suena con auriculares. Déjala fuera para altavoces.',
  'gamingShare.forum.includeCorrection': 'Incluir mi corrección de auriculares',
  'gamingShare.forum.includeCorrectionHint':
    'Desactivado por defecto: se ajusta a tus auriculares, no a los suyos.',
  'gamingShare.forum.template': 'Hecho para: \nEscuchado en: \n\nQué hace: ',

  'gamingShare.card.kind': 'Perfil gaming',
  'gamingShare.card.madeFor': 'para {games}',
  'gamingShare.card.footsteps': 'Pasos {db}',
  'gamingShare.card.correction': 'Corrección de auriculares',
  'gamingShare.card.add': 'Añadir a mis perfiles gaming',
  'gamingShare.card.added': 'En Tuyos',

  'gamingShare.text.title': '{name} · Perfil gaming de FluidEQ',
  'gamingShare.text.madeFor': 'Hecho para: {games}',
  'gamingShare.text.pasteHint':
    'Cualquiera con FluidEQ puede pegarlo en Importar del Gaming Lab.',

  'files.title.exportGaming': 'Exportar perfil gaming',
  'files.type.gamingProfile': 'Perfil gaming de FluidEQ',
} as const;
