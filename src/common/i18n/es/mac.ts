/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import type en from '../en/mac';

const mac: Record<keyof typeof en, string> = {
  'app.processes.cpuHelp.mac':
    'Parte de todos los procesadores del Mac en los últimos dos segundos.',
  'app.processes.gpuHelp.mac':
    'Parte de los gráficos del Mac en los últimos dos segundos, como la columna % GPU del Monitor de Actividad.',
  'app.processes.hint.mac':
    'macOS llama a todos estos igual que a la aplicación, porque son el mismo programa. Esto es lo que hace cada uno en realidad para FluidEQ.',
  'app.processes.ioHelp.mac':
    'Lo que cada proceso lee del disco y escribe en él por segundo, en los últimos dos segundos.',
  'app.processes.ioNote.mac':
    'E/S cuenta lo que cada proceso lee del disco y escribe en él, como la pestaña Disco del Monitor de Actividad.',
  'app.processes.memoryHelp.mac':
    'Lo que cada proceso ocupa en RAM por sí solo, sin contar dos veces lo compartido: la columna Memoria del Monitor de Actividad.',
  'app.processes.name.systemEngine.mac': 'Motor FluidEQ (el sonido del Mac)',
  'app.processes.totalWhat.mac':
    'Todas las filas de arriba. Un programa que FluidEQ solo abre por ti, como tu navegador, no es FluidEQ y no aparece.',
  'app.processes.what.devices.mac':
    'Lo inicia Chromium cuando la app pregunta a macOS qué dispositivos de audio hay; esa misma consulta enumera también los de vídeo. No abre ninguna cámara ni graba nada.',
  'app.processes.what.engine.mac':
    'El motor propio de FluidEQ. Descodifica lo que reproduces y aplica el ecualizador sobre la marcha. Es un programa aparte, por eso macOS lo coloca lejos del resto.',
  'app.processes.what.meter.mac':
    'Mide las cifras de esta lista igual que el Monitor de Actividad, para que cuadren al sumarlas. Solo funciona mientras esta lista está abierta.',
  'app.processes.what.sharePlayback.mac':
    'Reproduce el sonido que otro FluidEQ comparte con este Mac y arranca las capturas de audio, para que lo que envía este Mac nunca devuelva ese sonido. Solo funciona mientras alguno de ellos está en uso.',
  'app.processes.what.systemEngine.mac':
    'El ecualizador, aplicado a todo lo que suena en tu Mac. Es un programa propio de FluidEQ, así que su memoria y su CPU cuentan en el total.',
  'app.processes.what.volume.mac':
    'Sigue el volumen y el silencio de macOS para los controles de volumen de FluidEQ, y lo cambia cuando mueves uno. Solo funciona mientras hay uno en pantalla.',
  'convolution.notice.fluid.mac':
    'El catálogo descargable lo proporciona AutoEq. Cada descarga coincide con la frecuencia a la que macOS hace funcionar tu salida, y el Motor FluidEQ convierte él mismo cualquier otra frecuencia.',
  'dsp.latency.hint.mac':
    'Retardo añadido por el procesamiento del motor. No incluye macOS, el dispositivo ni la red.',
  'dsp.latency.note.mac':
    'Búferes informados por el motor a la frecuencia de muestreo actual. No incluye macOS, el dispositivo ni la red.',
  'dsp.normalizer.liveGuidance.mac':
    'La nivelación en directo sigue la canción que indica macOS. Un pasaje fuerte baja la ganancia para el resto de la canción; la siguiente mantiene ese nivel salvo que sea mucho más suave. Las canciones ya escuchadas se nivelan desde el primer segundo. La ganancia sube como máximo 6 dB dentro del margen de picos; el objetivo no está garantizado. Desactívala y actívala para analizar de nuevo. No repara la distorsión existente.',
  'dsp.surround.onHint.mac':
    'Pasa el rack por todos los canales de una salida 5.1 o 7.1, según lo que tenga configurado macOS, con una sola decisión de nivel para todos.',
  'eq.smart.error.noAudioTrack.mac':
    'macOS no entregó una señal de audio del sistema.',
  'extraOutput.ambiguous.mac':
    'Dos salidas comparten este nombre, así que FluidEQ no puede saber a cuál te refieres. Cambia el nombre de una en Configuración de Audio MIDI.',
  'extraOutput.unmatched.mac':
    'macOS muestra esta salida pero FluidEQ no puede alcanzarla, así que no se puede duplicar en ella.',
  'features.presetFor.audio.mac':
    'Para ajustar el sonido de cada programa: EQ, DSP y Laboratorio gaming',
  'gaming.addDialog.installed.mac': 'Encontrado en este Mac',
  'graph.sceneTint.appIconHint.mac':
    'El icono del Dock con los colores de la ventana. Desactivado, queda el icono de FluidEQ.',
  'help.denoise.intro.mac':
    'Reducción de ruido atenúa el siseo, el zumbido de la red eléctrica y los chasquidos. Con el Motor FluidEQ funciona en directo sobre todo lo que suena en el Mac; el limpiador de voz neuronal y el suelo de ruido analizado son para pistas de la Biblioteca. Reducir más no siempre es mejor.',
  'help.dsp.intro.mac':
    'El rack DSP es una cadena de etapas de estudio. Con el Motor FluidEQ procesa todo lo que suena en el Mac; con Equalizer APO, las pistas de audio de la Biblioteca. Mientras FluidEQ está apagado, el rack también lo está.',
  'help.games.add.mac':
    'Añade un juego de Steam, de Epic o de tu carpeta Aplicaciones, o cualquier programa que esté abierto ahora. Se excluyen FluidEQ, el Finder, las apps del sistema y los propios lanzadores.',
  'help.library.tip.mac':
    'Suelta música sobre la Biblioteca para reproducirla. La Biblioteca necesita los archivos donde los encontró: vuelve a conectar la unidad o añade de nuevo una carpeta movida. Una canción cuyo archivo no se puede abrir se salta, y la barra dice cuál.',
  'help.player.output.mac':
    'Adónde va el sonido: la salida por la que reproduce macOS.',
  'help.player.source.mac':
    'De dónde viene la canción: la Biblioteca, Multimedia en línea, Karaoke, otro ordenador u otro programa de este Mac. Al pulsarlo se abre esa página en la app completa.',
  'help.player.theme.mac':
    'El Brillo propio del reproductor, independiente del de la app completa; la Transparencia sobre una escena, o el Tono de la ventana sobre un estilo estándar; el Desenfoque y la Luz del día de una escena; y Teñir el icono, desactivado al principio, para el icono del Dock en los colores de la ventana.',
  'help.player.tip.mac':
    'El volumen del reproductor es el de tu ordenador, el mismo que en la barra de menús, así que ajusta el nivel de todo lo que suena en el ordenador. Si el reproductor acaba fuera de la pantalla, haz clic derecho en el icono de FluidEQ en la barra de menús y elige Recuperar la ventana. Mientras suena un juego, su botón muestra solo el nombre del juego para caber en el reproductor compacto.',
  'help.player.volume.mac':
    'El volumen de tu ordenador, el mismo que en macOS: ajusta el nivel de todo lo que suena en el ordenador.',
  'help.profiles.onePlayer.mac':
    'Iniciar algo en FluidEQ pausa lo que suena en otra parte del Mac, y al revés.',
  'help.profiles.output.mac':
    'La salida por la que estás escuchando, con el perfil que reproduce y la batería si son auriculares Bluetooth. DESACT. significa que tu EQ no llega a ella; ACTIVO, que macOS está reproduciendo por ella.',
  'help.profiles.steps.mac':
    'Comprueba la salida en la parte superior de la tarjeta Salida antes de editar; los auriculares Bluetooth muestran su batería al lado. Nuevo perfil conserva un sonido; Actualizar guarda sus cambios y Restaurar recupera los ajustes guardados.\nEl sonido propio de cada canción está ahora en EQ automático, en la página EQ: una canción conserva su preset, su Tono y su EQ en todas las salidas, y la Biblioteca fija uno para un álbum.\nAbre Segunda salida, activa un dispositivo y ajusta su nivel. Elige su perfil justo debajo, o pulsa Editar sonido para cambiar su sonido en la página EQ sin cambiar la salida principal; Listo o Editar principal te devuelve.\nCada segunda salida sigue el ritmo sola y muestra su retardo en milisegundos; con Compartir audio, el sonido de otro ordenador muestra su propio retardo, red incluida.\nEl perfil de una segunda salida se renombra con el lápiz que tiene al lado, donde se elige.',
  'help.queue.actions.mac':
    'Reproducir, Aleatorio, Añadir a la cola, Mostrar en el Finder y el menú del álbum: Favoritos, listas, Editar etiquetas y más.',
  'help.room.tip.mac':
    'En un Mac, las películas y los juegos solo envían sus canales surround a una salida configurada con esos altavoces: abre Configuración de Audio MIDI, elige la salida y pulsa Configurar altavoces. Los auriculares, los AirPods y los altavoces del Mac son estéreo, y la Sala lo pone delante de ti o lo reparte a tu alrededor.',
  'help.share.mix.mac':
    'El volumen de este Mac y un nivel para cada ordenador que oyes.',
  'help.share.steps.mac':
    'En un ordenador, abre Compartir audio, pulsa Añadir ordenador y luego Copiar código. Empieza con poco volumen.\nEn el otro ordenador, pulsa Añadir ordenador, pega el código en Código del otro ordenador y pulsa Enlazar. Los dos ordenadores se reproducen al instante. Enlaza más ordenadores igual: cada uno se une a todo el grupo, y los que llegan a través de otro aparecen con Recibir apagado hasta que lo enciendas.\nEn Todo el grupo, cada ordenador tiene dos interruptores, Recibir y Enviar; Compartir apaga el sonido de este ordenador para todos. Tu mezcla ajusta el volumen de Este Mac y uno por ordenador.\nPausar, Reanudar y Desenlazar están en el menú de cada ordenador. Un ordenador ausente sigue en la lista como Sin conexión, y el grupo se vuelve a encontrar tras un reinicio, la suspensión, un corte de red o un cambio de motor.\nActiva Fluid junto a Compartir para música en una conexión con cortes. Añade un pequeño colchón de reproducción; desactívalo si necesitas menos retardo.\nSi un equipo guardado sigue sin conexión, abre su menú ••• y elige Reconectar. Reintenta el código guardado sin olvidar el enlace; si cambió su dirección, copia y pega su código actual.\nUna canción que suena por Compartir audio trae el sonido que su Auto EQ pone para ella, el de la canción o el de su álbum. Aquí solo suena si no tienes un sonido propio para esa canción o su álbum; si lo tienes, suena el tuyo y Auto EQ lo dice. La fila de cada equipo dice qué sonido salió o llegó.',
  'help.share.tip.mac':
    'El código de conexión autoriza el enlace: mantenlo privado. Con el Motor FluidEQ, este ordenador mantiene su DSP mientras comparte, y el ordenador que reproduce su sonido aplica el suyo. Reproducir y enviar a la vez requiere Windows o macOS en ese ordenador; en otros, un enlace funciona en una sola dirección.',
  'help.start.steps.mac':
    'Instala FluidEQ y ábrelo. La primera vez que llegue a tu sonido, macOS te preguntará si FluidEQ puede grabar lo que reproduce tu Mac: permítelo.\nElige tu dispositivo de escucha en la tarjeta Salida del panel de sonido. Pulsa el botón de encendido arriba del panel izquierdo y deja Normalizar automáticamente activado.\nPon una canción, abre EQ → Bandas, mueve un poco el deslizador de una banda y compara con el botón de encendido apagado y encendido.',
  'help.start.tip.mac':
    'En un Mac, el Motor FluidEQ viene con la app y funciona mientras FluidEQ está abierto: si lo cierras, el sonido va directo a los altavoces. Necesita macOS 14.4 o posterior y que FluidEQ esté permitido en Privacidad y seguridad › Grabación de pantalla y audio del sistema.',
  'help.trouble.steps.mac':
    'Sin sonido: comprueba reproducción, salida, volumen y conexión. La opción Un solo reproductor puede haber pausado otra fuente.\nSin cambio de EQ: confirma que el botón de encendido arriba del panel izquierdo está activado. Si un aviso dice que FluidEQ no puede oír el sonido de tu Mac, pulsa Abrir Ajustes del Sistema y permite FluidEQ en Grabación de pantalla y audio del sistema.\nSigue sin cambiar: cierra FluidEQ y vuelve a abrirlo. Mientras está cerrado, el sonido va directo a los altavoces, y el motor arranca de nuevo con él.\nDistorsión o graves excesivos: deja activado Normalizar automáticamente, reduce las ganancias y desactiva las capas de una en una. Si persiste, usa Informar de un problema y revisa el informe antes de enviarlo.',
  'help.tune.steps.mac':
    'Abre DSP y pulsa Afinar con IA arriba, o en la Biblioteca haz clic derecho en una canción, un álbum o varias canciones seleccionadas, o abre el menú ⋯ de una carpeta, una lista o un género, y elige Afinar con IA: el chat se abre junto a la página, en la Biblioteca a la derecha de A continuación, y empieza solo con ese disco. El panel de sonido se pliega mientras está abierto. Arrastra su borde para cambiar el ancho; su × lo cierra. En la Biblioteca, el botón junto a A continuación lo abre de nuevo y muestra un aro girando mientras el chat o Smart EQ trabajan.\nNombra una referencia: una canción de tu Biblioteca, un artista, un género, lo que suena ahora o solo palabras, como «metal, pero menos áspero». Escribe @ en el cuadro, o pulsa Anclar encima, para anclar al mensaje una canción de la Biblioteca, lo que suena, un preset, un género, un artista o un sonido que nombres. Una canción anclada sigue siendo la referencia aunque el reproductor pase a la siguiente, y «La salida, tal como suena ahora» afina lo que esté sonando. Ancla un álbum y FluidEQ mide todas sus canciones, las veinte primeras si tiene más, para que el asistente afine un solo preset para todo el álbum. Por tus palabras sabe si crear un preset nuevo o cambiar el que suena. Antes del primer mensaje el panel lista todos los tipos de referencia: pulsa uno para abrir su lista.\nEl asistente mide las canciones que elige sin reproducirlas, escucha unos segundos lo que suena cuando lo necesita y lee las notas de género y los presets de FluidEQ. Sus tarjetas muestran lo que midió, y cada borrador dice en qué se basa: medido, escuchado, las notas de FluidEQ o solo conocimiento. Si la música se detiene, o empieza otra canción, la escucha queda en pausa, te pide que la vuelvas a poner y continúa.\nUn borrador cambia la Curva y las etapas del rack, nunca el Normalizador, la Sala ni el Fundido cruzado. Antes de ponerse puede probarse con una de tus canciones, y se rechaza si pasaría de −1 dBTP de pico o cambiaría demasiado el volumen. Si se rechazan tres seguidos, el asistente pone el que más se acerca y dice qué no cumple.\nMientras suena un borrador, Antes y Borrador en su tarjeta te dejan comparar. Guardar para esta canción o Guardar para este álbum lo convierte en el sonido de ese disco: suena siempre que suene, después vuelve el tuyo, y un archivo pequeño junto a la música lo lleva a otro ordenador. Como preset lo guarda entre los tuyos. Recuperar pone tu sonido de antes del chat, y cada borrador anterior conserva Poner esta. Para una carpeta, una lista, un género o varias canciones, Guardar para estas canciones guarda el borrador como un preset tuyo y se lo da a cada una.\nCada disco que afinas tiene su propia pestaña bajo la cabecera del panel, y trabajan a la vez; una pestaña en reposo se puede cerrar, y su conversación queda en Chats anteriores. Solo uno suena a la vez en la salida: una afinación que tiene que esperar dice quién la tiene y sigue sola en cuanto queda libre, con Ir a esa afinación, Descartar ese borrador y Dejar de esperar. En la Biblioteca, un álbum que se está afinando lleva una marca en su portada.\nUn borrador que cambia un preset suena como ese preset, con el nombre «Disco (modificado)», y sigue puesto cuando la canción siguiente pide el mismo preset. Cuando cambia uno tuyo, Actualizar, junto a Guardar, pone el sonido en el propio preset; los presets de FluidEQ nunca se cambian.\nCada conversación sigue a su disco: afina otra vez la misma canción o álbum y vuelve la suya. El menú ⋯ de arriba tiene el tamaño del texto, tus cuentas de Claude y Usa tu propia IA, con la que una IA que ya usas afina tu sonido con las mismas herramientas: lo explica el capítulo Usa tu propia IA.',
  'help.window.actions.mac':
    'Tres columnas. Órdenes y comportamiento: el motor, la Tecla de encendido/apagado (un atajo que apaga y enciende todo el procesamiento de FluidEQ mientras otra app está delante; al principio no hay ninguno, y una tarjeta sobre tus otras ventanas confirma cada cambio), la importación de ajustes de EQ o de una respuesta al impulso, Procesos, Restablecer todos los ajustes, las animaciones, Abrir al iniciar sesión y el idioma. Aspecto: cada parte que lleva la ventana, con su imagen, para elegir otra en Plus o quitártela; Brillo, Tono y su segundo color, Teñir el icono y Zoom. Funciones: las partes de FluidEQ que funcionan.',
  'help.window.steps.mac':
    'Abre una página desde la cabecera: Plus, Compartir audio, Laboratorio gaming, EQ, DSP, Biblioteca, Karaoke, Multimedia en línea.\nPulsa el botón de encendido arriba del panel izquierdo para activar FluidEQ, y deja Normalizar automáticamente activado, para que ningún realce sature.\nPulsa el medidor de nivel para pasar a su siguiente estilo; con ⌘ vuelves al anterior.\nEn el menú ≡, lleva Brillo a donde quieras, de oscuro del todo a blanco del todo, y dale a Tono un segundo color para dibujar las bandas, el título y los controles encendidos en un degradado entre los dos.\nPara conmutar el procesamiento desde otra app, abre ≡ → Tecla de encendido/apagado y elige una combinación. No hay ninguna asignada al principio; un aviso sobre las ventanas confirma si FluidEQ está encendido o apagado.\nHaz clic derecho en cualquier campo de texto para Cortar, Copiar, Pegar y Seleccionar todo. Las búsquedas ignoran mayúsculas, tildes, espacios y puntuación: escribir kpop encuentra K-pop.\nPulsa el nombre del preset sobre la señal de audio para elegir otro; Últimos usados también muestra el sonido que puso una canción o un álbum.\nZoom, en la columna Aspecto del menú ≡, pone todo al 75 %, 100 %, 125 % o 150 %, y Ctrl con +, − o 0 recorre esos mismos cuatro tamaños. En una pantalla más estrecha que 2K FluidEQ ya dibuja sus controles más pequeños, para que al 100 % quepa lo mismo.\nEn la columna Funciones del menú ≡, apaga las partes de FluidEQ que no usas: DSP, Laboratorio gaming, Biblioteca, Karaoke, Multimedia en línea o Compartir audio. Apagada, una parte sale de la cabecera y deja de funcionar, al instante y sin reiniciar, y sus ajustes te esperan. Todo, Sonido y reproductor, Solo procesado de audio y Solo EQ de auriculares cambian varias a la vez; el EQ, el motor de audio y Plus están siempre encendidos.',
  'help.window.systemEq.mac':
    'El botón de encendido de FluidEQ: activa o desactiva su procesamiento para todo lo que suena en el Mac. La línea de debajo nombra el motor; se pone en rojo cuando el motor no llega a la salida que estás escuchando, y entonces una pulsación pregunta por el motor.',
  'help.window.tip.mac':
    'El menú Ayuda abre esta guía, Novedades e Informar de un problema. El menú ≡ que hay a su lado tiene tres columnas. A la izquierda: la tarjeta del motor, la Tecla de encendido/apagado, la importación de ajustes de EQ o de una respuesta al impulso, Procesos, que muestra qué está usando cada parte de FluidEQ, Restablecer todos los ajustes, las animaciones, Abrir al iniciar sesión (FluidEQ arranca entonces en la barra de menús y da forma a tu sonido sin abrir ninguna ventana) y el idioma. Después Aspecto, lo que lleva la ventana, cada parte con su imagen: el tema de ventana con Brillo y Tono debajo (las dos muestras de Tono son el color de la ventana y un segundo color para un degradado), la piel del DSP, el estilo de gráfica, la onda de arriba, el medidor, los deslizadores con su tamaño y las perillas. Pulsa una parte para elegir otra en Plus, o su × para quitártela. Debajo, Teñir el icono (desactivado al principio; pone el icono del Dock con los colores de la ventana) y Zoom. FluidEQ empieza con Acero pavonado, un tema que viene con él: su × te deja la ventana sencilla para siempre, y Restablecer todos los ajustes lo vuelve a poner. Por último, Funciones, las partes de FluidEQ que funcionan. Los avisos se apilan abajo a la derecha de la ventana. El interruptor que sigue a los menús convierte la ventana en el Reproductor compacto. Con el zoom más grande, las pestañas que ya no caben pasan a lo alto del menú ≡, las menos usadas primero.',
  'karaoke.maker.transcriptionBody.mac':
    'FluidEQ descargará el modelo {model} con licencia MIT desde Hugging Face y lo guardará en este Mac: una sola vez, unos 570 MB con aceleración gráfica y unos 1,1 GB sin ella. Tu audio nunca sale de este ordenador. La primera vez tarda unos minutos y usa bastante memoria.',
  'library.reveal.mac': 'Mostrar en el Finder',
  'library.tags.problems.reveal.mac': 'Mostrar en el Finder',
  'output.hint.mac':
    'Los cambios se guardan en el perfil activo y acompañan a esta salida siempre que macOS la seleccione.',
  'remoteAudio.group.mute.mac': 'Silenciar este Mac',
  'remoteAudio.group.thisPC.mac': 'Este Mac',
  'remoteAudio.group.unmute.mac': 'Activar sonido de este Mac',
  'settingsReset.body.mac':
    'La gráfica y sus escenas, Colores de la ventana, el reproductor, la Biblioteca, dónde quedó cada página, Animaciones, Abrir al iniciar sesión e Iluminación dinámica vuelven a como empieza FluidEQ recién instalado.',
  'startup.label.mac': 'Abrir al iniciar sesión',
  'tour.film.games.add.mac':
    'Pulsa Añadir un juego y elígelo entre los juegos de este Mac.',
  'tour.level.point3.mac':
    'Normalizar automáticamente, en el preamplificador del EQ, mantiene su nivel cuando macOS vuelve a abrir una salida, en lugar de empezar de cero.',
  'tour.tray.imageAlt.mac':
    'La barra de menús del Mac con el icono de FluidEQ y, debajo, una tarjeta que dice que FluidEQ está dando forma al sonido.',
  'tour.tray.lead.mac':
    'Con «{startup}» activado, FluidEQ arranca en la barra de menús al iniciar sesión en tu Mac y da forma a tu sonido desde el primer segundo, sin ninguna ventana en medio.',
  'tour.tray.point2.mac':
    'El icono de la barra de menús abre la ventana, y el botón de cerrar de la ventana la devuelve a la barra de menús.',
  'tour.tray.title.mac': 'FluidEQ arranca en la barra de menús',
  'tour.v27.also.tray.mac':
    'Clic en el icono de FluidEQ en la barra de menús: un menú propio, en sus colores, con el encendido, Normalizar automáticamente, lo que suena y Plus.',
  'update.mandatory.failedInstall.mac':
    'La actualización se ha descargado, pero el instalador no ha arrancado. Puede que macOS lo haya rechazado o que el archivo descargado esté dañado.',
};

export default mac;
