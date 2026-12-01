const wallpaper = {
  'wallpaper.action': 'Usar como fondo de escritorio',
  'wallpaper.scene.onDesktop': 'En tu escritorio',
  'wallpaper.scene.another': 'Ponerla en otro monitor',
  'wallpaper.title': 'Fondo de escritorio',
  'wallpaper.description':
    'Mantén esta escena detrás de los iconos del escritorio, moviéndose con tu música o con calma por su cuenta.',
  'wallpaper.manage.description':
    'Lo que muestra cada monitor detrás de los iconos del escritorio.',
  'wallpaper.manage.empty':
    'Todos los monitores muestran su fondo normal de Windows.',
  'wallpaper.monitors': 'Monitores',
  'wallpaper.monitors.hint':
    'Elige dónde se reproduce. Cada monitor puede mostrar su propia escena.',
  'wallpaper.monitors.all': 'Todos los monitores',
  'wallpaper.monitor.name': 'Monitor {number}',
  'wallpaper.monitor.primary': 'Principal',
  'wallpaper.monitor.size': '{width} × {height}',
  'wallpaper.monitor.ordinary': 'Fondo de Windows',
  'wallpaper.monitor.disconnected': 'Monitor desconectado',
  'wallpaper.visualizer.unknown': 'Escena',
  'wallpaper.pauseOnBattery': 'Pausar al usar la batería',
  'wallpaper.pauseOnBattery.hint':
    'Ahorra energía cuando el equipo está desconectado.',
  'wallpaper.frameRate': 'Fotogramas por segundo',
  'wallpaper.frameRate.hint':
    'Cada cuánto se dibujan tus escenas del escritorio. 30 es fluido y ligero para tu PC.',
  'wallpaper.frameRate.thirty': '30 fps',
  'wallpaper.frameRate.sixty': '60 fps',
  'wallpaper.frameRate.display': 'Pantalla',
  'wallpaper.frameRate.thirty.hint': 'Fluido y ligero para tu PC',
  'wallpaper.frameRate.sixty.hint': 'Más fluido, por el doble de trabajo',
  'wallpaper.frameRate.display.hint':
    'Cada fotograma que muestra tu monitor; 60 con batería',
  'wallpaper.motion': 'Movimiento',
  'wallpaper.motion.music': 'Con la música',
  'wallpaper.motion.music.hint': 'Se mueve con lo que esté sonando.',
  'wallpaper.motion.calm': 'Tranquilo',
  'wallpaper.motion.calm.hint':
    'Una animación lenta y serena que ignora la música.',
  'wallpaper.follow': 'Seguir la gráfica',
  'wallpaper.follow.hint':
    'Muestra la escena de la gráfica y cambia con ella, la elijas tú o el cambio automático. Mientras la gráfica muestre un estilo, esta pantalla conserva la última escena.',
  'wallpaper.follow.choice':
    'Los monitores elegidos cambian con la escena de la gráfica, la elijas tú o el cambio automático, y conservan la última mientras la gráfica muestre un estilo.',
  'wallpaper.daylight': 'Hora del día',
  'wallpaper.daylight.hint':
    'Para un monitor que no sigue la gráfica: una hora del día que tú eliges, el brillo de la app o el reloj del ordenador.',
  'wallpaper.daylight.following':
    'Este monitor sigue la gráfica, así que toma la hora del día de la gráfica.',
  'wallpaper.interactive': 'Interactivo',
  'wallpaper.interactive.hint':
    'Responde al ratón en el escritorio vacío, como en la gráfica.',
  'wallpaper.cancel': 'Cancelar',
  'wallpaper.done': 'Listo',
  'wallpaper.start': 'Establecer fondo',
  'wallpaper.start.many': 'Establecer en {count} monitores',
  'wallpaper.retry': 'Intentar de nuevo',
  'wallpaper.stop': 'Detener',
  'wallpaper.stopAll': 'Detener todos',
  'wallpaper.pause': 'Pausar',
  'wallpaper.resume': 'Reanudar',
  'wallpaper.pauseAll': 'Pausar todos',
  'wallpaper.resumeAll': 'Reanudar todos',
  'wallpaper.manage': 'Administrar',
  'wallpaper.phase.playing': 'Reproduciendo',
  'wallpaper.phase.starting': 'Iniciando',
  'wallpaper.phase.paused': 'En pausa',
  'wallpaper.phase.stopped': 'Detenido',
  'wallpaper.status.starting': 'Iniciando el fondo de escritorio…',
  'wallpaper.status.running': 'El fondo de escritorio está activo',
  'wallpaper.status.runningMany': 'Reproduciendo en {count} monitores',
  'wallpaper.status.paused': 'El fondo de escritorio está en pausa',
  'wallpaper.status.pausedMany': 'En pausa en {count} monitores',
  'wallpaper.status.failedMany': 'Detenido en {count} monitores',
  'wallpaper.status.stopping': 'Deteniendo el fondo de escritorio…',
  'wallpaper.pause.locked': 'Pausado mientras Windows está bloqueado',
  'wallpaper.pause.suspended': 'Pausado mientras el equipo está suspendido',
  'wallpaper.pause.battery': 'Pausado para ahorrar batería',
  'wallpaper.pause.game': 'En pausa mientras un juego está al frente',
  'wallpaper.pause.covered':
    'Pausado mientras las ventanas cubren este monitor',
  'wallpaper.error.unsupported':
    'Los fondos de escritorio están disponibles en Windows.',
  'wallpaper.error.unavailable':
    'No se pudo acceder al fondo de escritorio. Inténtalo de nuevo.',
  'wallpaper.error.notEntitled':
    'Esta escena todavía no es tuya. Consíguela en la Galería para ponerla en tu escritorio.',
  'wallpaper.error.missingScene':
    'Esta escena ya no está instalada. Añádela de nuevo y vuelve a intentarlo.',
  'wallpaper.error.refused':
    'Esta escena falló con los gráficos de este equipo. Vuelve a ponerla para intentarlo otra vez.',
  'wallpaper.error.missingDisplay':
    'Ese monitor está desconectado. Su fondo vuelve cuando lo conectes de nuevo.',
  'wallpaper.error.host':
    'Windows no pudo colocar la escena en el escritorio. Inténtalo de nuevo.',
  'wallpaper.error.renderer':
    'La escena no pudo dibujarse en el escritorio. Inténtalo de nuevo.',
  'wallpaper.error.audio':
    'La escena de escritorio perdió la señal de música. Inténtalo de nuevo.',
  'wallpaper.error.peerNotPlayable':
    'FluidWallpapers está reproduciendo tu escritorio y no puede reproducir esta escena. Esa pantalla sigue con lo que mostraba.',
  'wallpaper.error.peerFailed':
    'FluidWallpapers está reproduciendo tu escritorio y no pudo poner esta escena en esa pantalla. Inténtalo de nuevo.',
  'wallpaper.peer.notice':
    'FluidWallpapers está reproduciendo tu escritorio. Las escenas que pongas aquí se reproducen allí; cómo se reproducen (hora del día, Tranquilo, la onda, el ratón) se ajusta en FluidWallpapers.',
  'wallpaper.peer.open': 'Abrir en FluidWallpapers',
  'wallpaper.status.inPeer': 'Reproduciendo en FluidWallpapers',
} as const;

export default wallpaper;
