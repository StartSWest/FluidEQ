/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import type en from '../en/appProcesses';

const appProcesses: Record<keyof typeof en, string> = {
  'app.processes.menu': 'Procesos…',
  'app.processes.eyebrow': 'Procesos',
  'app.processes.hint':
    'Windows llama a todos estos igual que a la aplicación, porque son el mismo programa. Esto es lo que hace cada uno en realidad para FluidEQ.',
  'app.processes.hintSplit':
    'La división es deliberada: la interfaz, el dibujado y el sonido funcionan por separado, para que una ventana ocupada no frene la música y un fallo en una parte no se lleve a las demás.',
  'app.processes.process': 'Proceso',
  'app.processes.pid': 'PID',
  'app.processes.memory': 'Memoria',
  'app.processes.cpu': 'CPU',
  'app.processes.thisWindow': 'esta ventana',
  'app.processes.unmeasured': 'Un guion es un dato que aún nadie ha medido.',
  'app.processes.scene':
    '{place}: {name}, {ms} ms por fotograma a {fps} fps, dibujado a {drawn} para {shown}',
  'app.processes.sceneRate':
    '{place}: {name} a {fps} fps, dibujado a {drawn} para {shown}',
  'app.processes.place.graph': 'Escena de la gráfica',
  'app.processes.place.studio': 'Escenario del Estudio',
  'app.processes.name.window': 'Interfaz',
  'app.processes.what.window':
    'La ventana que estás viendo: la curva, la biblioteca, el reproductor, todos los controles. Un proceso por ventana, para que un redibujado pesado no frene el sonido. Las escenas funcionan dentro, en un hilo propio, para que una escena pesada no frene los controles.',
  'app.processes.name.core': 'Núcleo de la app',
  'app.processes.what.core':
    'La parte que no tiene ventana. Guarda tus ajustes, habla con los dispositivos de audio y con el ecualizador del sistema, busca actualizaciones y arranca todo lo demás de esta lista.',
  'app.processes.name.engine': 'Motor de audio (C++)',
  'app.processes.what.engine':
    'El motor propio de FluidEQ. Descodifica lo que reproduces y aplica el ecualizador sobre la marcha. Es un programa aparte, por eso Windows lo coloca lejos del resto.',
  'app.processes.name.graphics': 'Gráficos',
  'app.processes.what.graphics':
    'Dibuja todo lo que hay en pantalla en la tarjeta gráfica: el espectro, la curva, cada animación y las escenas. Trabaja siempre que algo se mueve; aquí no se ejecuta ningún modelo.',
  'app.processes.name.shareCapture': 'Captura de audio',
  'app.processes.what.shareCapture':
    'Captura lo que suena en este PC, antes del ecualizador, para la pestaña Compartir audio, una segunda salida y la Corrección inteligente. Solo funciona mientras alguno de ellos está en uso.',
  'app.processes.name.sharePlayback': 'Reproducción del audio compartido',
  'app.processes.what.sharePlayback':
    'Reproduce el sonido que otro FluidEQ comparte con este PC y arranca las capturas de audio, para que lo que envía este PC nunca devuelva ese sonido. Solo funciona mientras alguno de ellos está en uso.',
  'app.processes.name.volume': 'Volumen del sistema',
  'app.processes.what.volume':
    'Sigue el volumen y el silencio de Windows para los controles de volumen de FluidEQ, y lo cambia cuando mueves uno. Solo funciona mientras hay uno en pantalla.',
  'app.processes.name.games': 'Detección de juegos',
  'app.processes.what.games':
    'Le dice a FluidEQ qué programa está en primer plano, para que un juego tenga su propio sonido en cuanto cambias a él. Solo funciona mientras un juego tiene sonido propio o la página Presets de juego está abierta.',
  'app.processes.name.gameCard': 'Notificación de juego',
  'app.processes.what.gameCard':
    'La notificación del escritorio que dice que el sonido de un juego está activo cuando empieza y que vuelve tu sonido de música cuando lo cierras. Aparece unos segundos y se cierra sola.',
  'app.processes.name.awayCard': 'Pregunta de fuera de la vista',
  'app.processes.what.awayCard':
    'La notificación del escritorio que pregunta, cuando suena un vídeo o una canción de karaoke y FluidEQ no está a la vista, si sigue sonando o se para para liberar su memoria. Está ahí hasta que contestas o vuelves a abrir la ventana.',
  'app.processes.name.ornaments': 'Adornos de la ventana',
  'app.processes.what.ornaments':
    'Las luces y dibujos que tu tema de ventana cuelga por fuera de la ventana.',
  'app.processes.name.trayMenu': 'Menú de la bandeja',
  'app.processes.what.trayMenu':
    'El menú del icono de FluidEQ en la bandeja de la barra de tareas. Está mientras el puntero está sobre el icono o el menú está abierto, y después desaparece.',
  'app.processes.name.outputs': 'Vigilante de salidas',
  'app.processes.what.outputs':
    'Escucha cuando Windows avisa de que una salida se conectó, se desconectó o cambió, para que FluidEQ pase al perfil de esa salida aunque su ventana esté oculta. Funciona mientras FluidEQ esté abierto.',
  'app.processes.name.soundCore': 'Núcleo de sonido',
  'app.processes.what.soundCore':
    'Mantiene el motor de audio aplicando tu sonido mientras FluidEQ está abierto, haga lo que haga su ventana, y quita el sonido de todas las salidas si FluidEQ termina sin hacerlo. Funciona mientras FluidEQ esté abierto.',
  'app.processes.name.mediaWatch': 'Multimedia de otras apps',
  'app.processes.what.mediaWatch':
    'Lee lo que reproduce Spotify, un navegador u otro reproductor, para que la barra del reproductor lo muestre y lo controle. Se cierra cuando FluidEQ ya no lo necesita.',
  'app.processes.name.models': 'Modelos de karaoke',
  'app.processes.what.models':
    'Separa la voz de la música y sigue la afinación del cantante cuando se prepara una canción para karaoke. Arranca la primera vez que hace falta y va aparte, para que un modelo que falle no se lleve la app por delante.',
  'app.processes.name.libraryScan': 'Escaneo de la biblioteca',
  'app.processes.what.libraryScan':
    'Lee tus carpetas de música mientras la biblioteca las escanea: etiquetas, duraciones y carátulas. Arranca para un escaneo y se cierra al terminar.',
  'app.processes.name.sound': 'Sonido del navegador',
  'app.processes.what.sound':
    'El audio propio de Chromium, para la pestaña Multimedia en línea y para los sonidos de una página. Tu música no pasa por aquí.',
  'app.processes.name.network': 'Red',
  'app.processes.what.network':
    'Comprobación de actualizaciones, carátulas y todo lo que carga la pestaña Multimedia en línea. Nada más de esta lista sale a la red.',
  'app.processes.name.devices': 'Lista de dispositivos',
  'app.processes.what.devices':
    'Lo inicia Chromium cuando la app pregunta a Windows qué dispositivos de audio hay; esa misma consulta enumera también los de vídeo. No abre ninguna cámara ni graba nada.',
  'app.processes.name.page': 'Página web',
  'app.processes.what.page':
    'Una página abierta en la pestaña Multimedia en línea. Se ejecuta en su propio proceso, aparte de la interfaz.',
  'app.processes.name.systemEngine': 'Motor FluidEQ (audio de Windows)',
  'app.processes.what.systemEngine':
    'El ecualizador funcionando dentro del propio servicio de audio de Windows, que lo aplica a todo lo que oyes. Windows comparte ese servicio con los efectos de tu tarjeta de sonido, así que su memoria y su CPU se muestran pero no se suman al total.',
  'app.processes.name.meter': 'Medidor de procesos',
  'app.processes.what.meter':
    'Mide las cifras de esta lista igual que el Administrador de tareas, para que cuadren al sumarlas. Solo funciona mientras esta lista está abierta.',
  'app.processes.name.lighting': 'Iluminación dinámica',
  'app.processes.what.lighting':
    'Pasa los colores de la escena a los dispositivos compatibles con Windows Dynamic Lighting. Solo se ejecuta mientras la iluminación está activada o su página está abierta.',
  'app.processes.name.helper': 'Servicio auxiliar',
  'app.processes.what.helper':
    'Un servicio de Chromium que se inicia cuando hace falta. FluidEQ nunca lo pide por su nombre.',
  'app.processes.gpu': 'GPU',
  'app.processes.gpuMemory': 'Memoria de GPU',
  'app.processes.io': 'E/S',
  'app.processes.memoryHelp':
    'Lo que cada proceso ocupa en RAM por sí solo, como en la columna Memoria del Administrador de tareas. La memoria que comparten varios procesos no está en ninguna de las cifras, ni allí ni aquí.',
  'app.processes.cpuHelp':
    'Parte de todos los procesadores del PC en los últimos dos segundos, contada como en la pestaña Detalles del Administrador de tareas.',
  'app.processes.gpuHelp':
    'Parte del motor gráfico más ocupado en los últimos dos segundos, como la columna GPU del Administrador de tareas. Debajo, qué motor. FluidEQ no dibuja nada mientras está tapado o minimizado, así que con el Administrador de tareas encima esa columna baja a 0 %.',
  'app.processes.gpuMemoryHelp':
    'Memoria de la propia tarjeta gráfica. Debajo, la que la tarjeta toma de la RAM del PC.',
  'app.processes.ioHelp':
    'Todo lo que se lee y se escribe cada segundo: archivos, y también los procesos de FluidEQ pasándose trabajo, como la interfaz entregando su dibujo a Gráficos, que cuenta una vez en cada uno. La cifra solo de disco, la de la columna Disco del Administrador de tareas, Windows solo se la da a programas ejecutados como administrador.',
  'app.processes.megabytes': '{value} MB',
  'app.processes.megabytesPerSecond': '{value} MB/s',
  'app.processes.gpuShared': '+{value} MB compartida',
  'app.processes.started':
    'También se cuenta aquí, iniciado por este proceso: {names}',
  'app.processes.totalLabel': 'FluidEQ en total',
  'app.processes.totalWhat':
    'Todas las filas de arriba salvo el servicio de audio de Windows, que comparten otros programas. Un programa que FluidEQ solo abre por ti, como tu navegador, no es FluidEQ y no aparece.',
  'app.processes.resize':
    'Arrastra para cambiar el ancho de {column}. Doble clic para devolverle el suyo.',
  'app.processes.counted': 'Qué cuenta cada cifra',
  'app.processes.ended': 'terminado',
  'app.processes.noScene': 'No hay ninguna escena en marcha.',
  'app.processes.sharedTag': 'fuera del total',
  'app.processes.name.crashReporter': 'Informe de fallos',
  'app.processes.what.crashReporter':
    'El informe de fallos de Chromium. Espera sin gastar casi nada y solo escribe un informe si uno de estos procesos falla.',
  'app.processes.name.chatRelay': 'Relevo del chat del Studio (desarrollo)',
  'app.processes.what.chatRelay':
    'Mantiene los chats del Studio en marcha mientras una versión de desarrollo se reinicia. Las copias instaladas de FluidEQ no lo tienen.',
  'app.processes.name.studioChat': 'Chat del Studio',
  'app.processes.what.studioChat':
    'Tu propio Claude Code trabajando para un chat del Studio, con cada programa que ejecuta para ese chat contado en esta fila.',
};

export default appProcesses;
