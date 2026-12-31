/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/** Detailed guides for the current sound and playback tools. */
const helpDetails = {
  'help.dynamics.title': 'Dinámica: pasajes suaves y fuertes',
  'help.dynamics.intro':
    'Dinámica es un compresor de tres bandas: eleva los pasajes suaves y contiene los fuertes sin añadir retardo. Sirve para música, películas, voz y el sonido de cada juego.',
  'help.dynamics.steps':
    'Abre DSP → Dinámica, activa la etapa y elige un preset. Los de uso diario están aquí; los de juegos, en Gaming Lab.\nLas bandas cubren graves por debajo de 150 Hz, medios de 150 Hz a 4 kHz y agudos por encima de 4 kHz. Ajusta la que contiene el sonido que quieres cambiar.\nEn Subir, Por debajo de fija cuándo subir el sonido suave, Proporción cuánto y Hasta limita la ganancia. Una relación 1:1 no lo cambia.\nEn Contener, Por encima de fija cuándo reducir el sonido fuerte y Proporción con qué intensidad. Bajar el umbral hace que actúe más a menudo.\nAjusta Ataque y Liberación para la respuesta, Mezcla para mezclar con el original y Compensación para el nivel final. Compara a un volumen parecido.\nCada banda tiene su propia curva: el nivel de entrada en horizontal y el de salida en vertical. Arrastra un punto hueco para fijar dónde empieza una subida o una contención y uno relleno para fijar su fuerza, o escribe un valor exacto en la tabla de debajo. Mientras suena algo, un punto recorre cada curva y muestra lo que hace la banda en ese momento. Un aviso de actualización del motor puede afectar solo a la visualización en directo; el procesamiento ya puede estar funcionando.',
  'help.dynamics.tip':
    'Elevar mucho también acerca el ruido de fondo. Reduce la mezcla si quieres conservar más movimiento del original.',
  'help.dynamics.keywords':
    'dynamics, compressor, compression, upward compression, downward compression, lift, hold, attack, release, mix, makeup, quiet passages, loud passages',
  'help.deesser.title': 'De-esser: suavizar las voces estridentes',
  'help.deesser.intro':
    'Reduce las S, T y SH fuertes solo cuando aparecen. Sus cuatro grupos controlan qué escucha, qué reduce, la rapidez y dónde actúa en el estéreo.',
  'help.deesser.steps':
    'Abre DSP → De-esser, activa la etapa y prueba un preset mientras suena una voz con sibilancia.\nEn Encontrar, coloca las frecuencias inferior y superior alrededor del sonido molesto. Sube Sensibilidad hasta detectarlo sin reaccionar a cada nota brillante.\nEn Reducir, Espectral sigue las frecuencias problemáticas y Agudos baja la banda alta. Voz entera reduce todo el sonido y está pensado para una voz aislada. Ajusta la reducción máxima y el ancho donde esté disponible.\nEn Tiempos, ajusta cómo captura el inicio y recupera los agudos. En Dónde, Centro se centra en la voz del centro y Respetar platillos protege los golpes brillantes.\nActiva Aislar para oír solo lo que se retira y desactívalo para juzgar la grabación completa. El gráfico sigue el control que estás ajustando.\nGuarda un ajuste útil en la barra de presets de la etapa. Si quieres conservar la combinación completa, guarda también la cadena: elegir otra puede sustituir varias etapas.',
  'help.deesser.tip':
    'Si la voz cecea o la música pierde aire, baja la sensibilidad o la reducción máxima. Procesa la reproducción, no el micrófono.',
  'help.deesser.keywords':
    'de-esser, deesser, de essing, sibilance, sharp voice, harsh voice, spectral, centre only, center only, cymbals, isolate',
  'help.knobeq.title': 'EQ de perillas: da forma al sonido de oído',
  'help.knobeq.intro':
    'El EQ de perillas es un ecualizador que se toca como una consola analógica: graves, medios y agudos en perillas, ninguna curva que mirar, y Textura para el color de las válvulas, la cinta o los transformadores. Suena justo después del Ecualizador en el rack y no añade retardo.',
  'help.knobeq.steps':
    'Abre DSP → EQ de perillas y enciéndelo. Empieza por un preset como Vinilo cálido o Aire abierto; las flechas de al lado los recorren.\nCada rango tiene tres perillas. Ganancia lo sube o lo baja hasta 12 dB. Frec. fija dónde actúa: de 30 a 300 Hz los graves, de 200 Hz a 6 kHz los medios, de 2 a 20 kHz los agudos.\nFoco fija la forma. En graves y agudos va de un shelf, que mueve todo lo que queda más allá de Frec., a una campana alrededor de ella; en medios, de una campana ancha a una estrecha. Sea cual sea el Foco, en Frec. oyes exactamente la Ganancia.\nSube Textura para añadir color analógico y elige su tipo con las lámparas de al lado: Válvula, Cinta, Hierro, Transistor o Seda. Señala un nombre para leer qué hace; la lámpara encendida brilla más cuanto más alta está Textura.\nLas dos agujas muestran el nivel de salida, izquierda y derecha, tal como lo oyes.\nRestablecer pone cada rango plano y Textura a cero; Guardar conserva las perillas como un preset tuyo. Ctrl+clic en una perilla la devuelve a su valor.\nCon un FluidEQ Engine más antiguo, la página dice que el EQ de perillas necesita el más reciente y ofrece la actualización cuando está lista; mientras tanto, el resto del rack sigue sonando.',
  'help.knobeq.tip':
    'Compara a un volumen parecido: un realce a menudo suena mejor solo porque suena más fuerte. Un poco de Textura llega lejos; los presets usan entre el 15 y el 50 %.',
  'help.knobeq.keywords':
    'eq de perillas, knob eq, perillas, controles de tono, graves, medios, agudos, ganancia, frecuencia, foco, shelf, estante, campana, q, analógico, consola, vintage, cálido, calidez, textura, color, saturación, armónicos, válvula, tubo, cinta, hierro, transformador, transistor, seda, agujas, vúmetro, presets',
  'help.knobeq.presets':
    'Siete presets para empezar, con los que guardaste primero. Las flechas los recorren; gira cualquier perilla y pondrá Personalizado.',
  'help.knobeq.reset':
    'Restablecer pone cada rango plano y Textura a cero, y deja el interruptor como está. Guardar conserva las perillas como un preset tuyo.',
  'help.knobeq.isolate':
    'Reproduce solo lo que cambia el EQ de perillas: lo que añaden un realce y Textura, y lo que quita un recorte. Es una forma de escuchar que nunca se guarda en un preset.',
  'help.knobeq.needles':
    'El nivel de salida, izquierda y derecha, tal como lo oyes. La luz tras las escalas se calienta al subir Textura.',
  'help.knobeq.bass':
    'Ganancia sube o baja los graves hasta 12 dB, Frec. fija dónde, de 30 a 300 Hz, y Foco va de un shelf a una campana.',
  'help.knobeq.mid':
    'Las mismas tres perillas para los medios, de 200 Hz a 6 kHz. Aquí Foco va de una campana ancha a una estrecha.',
  'help.knobeq.treble':
    'Los agudos, de 2 a 20 kHz. Foco va de un shelf, que mueve todos los agudos por encima de Frec., a una campana.',
  'help.knobeq.texture':
    'Cuánto color analógico se añade, de nada al 100 %. A cero, el sonido pasa intacto.',
  'help.knobeq.voices':
    'El tipo de color: Válvula es cálida y redonda, Cinta suaviza los picos, Hierro da peso a los graves, Transistor añade mordiente y Seda añade aire. La lámpara encendida es la que suena.',
  'help.tune.title': 'Afinar con IA',
  'help.tune.intro':
    'Afinar con IA crea un perfil de sonido a partir de una referencia que nombras, en un chat junto a la página DSP o la Biblioteca. Funciona con tu propio plan de pago de Claude, mediante Claude Code con la sesión iniciada en este ordenador, como el chat del Estudio; FluidEQ no cobra nada por ello. Al asistente le llegan lo que escribes y la imagen que añadas, nombres (canciones, artistas, álbumes, géneros, listas, carpetas, presets, dispositivos), si una canción que no está en tu Biblioteca suena en el Karaoke o en otro programa, y números sobre tu música y tu sonido, nunca el audio.',
  'help.tune.steps':
    'Abre DSP y pulsa Afinar con IA arriba, o en la Biblioteca haz clic derecho en una canción, un álbum o varias canciones seleccionadas, o abre el menú ⋯ de una carpeta, una lista o un género, y elige Afinar con IA: el chat se abre junto a la página, en la Biblioteca a la derecha de A continuación, y empieza solo con ese disco. El panel de sonido se pliega mientras está abierto. Arrastra su borde para cambiar el ancho; su × lo cierra. En la Biblioteca, el botón junto a A continuación lo abre de nuevo y muestra un aro girando mientras el chat o Smart EQ trabajan.\nNombra una referencia: una canción de tu Biblioteca, un artista, un género, lo que suena ahora o solo palabras, como «metal, pero menos áspero». Escribe @ en el cuadro, o pulsa Anclar encima, para anclar al mensaje una canción de la Biblioteca, lo que suena, un preset, un género, un artista o un sonido que nombres. Una canción anclada sigue siendo la referencia aunque el reproductor pase a la siguiente, y «La salida, tal como suena ahora» afina lo que esté sonando. Ancla un álbum y FluidEQ mide todas sus canciones, las veinte primeras si tiene más, para que el asistente afine un solo preset para todo el álbum. Por tus palabras sabe si crear un preset nuevo o cambiar el que suena. Antes del primer mensaje el panel lista todos los tipos de referencia: pulsa uno para abrir su lista.\nEl asistente mide las canciones que elige sin reproducirlas, escucha unos segundos lo que suena cuando lo necesita y lee las notas de género y los presets de FluidEQ. Sus tarjetas muestran lo que midió, y cada borrador dice en qué se basa: medido, escuchado, las notas de FluidEQ o solo conocimiento. Si la música se detiene, o empieza otra canción, la escucha queda en pausa, te pide que la vuelvas a poner y continúa.\nUn borrador cambia la Curva y las etapas del rack, nunca el Normalizador, la Sala ni el Fundido cruzado. Antes de ponerse puede probarse con una de tus canciones, y se rechaza si pasaría de −1 dBTP de pico o cambiaría demasiado el volumen. Si se rechazan tres seguidos, el asistente pone el que más se acerca y dice qué no cumple.\nMientras suena un borrador, Antes y Borrador en su tarjeta te dejan comparar. Guardar para esta canción o Guardar para este álbum lo convierte en el sonido de ese disco: suena siempre que suene, después vuelve el tuyo, y un archivo pequeño junto a la música lo lleva a otro ordenador. Como preset lo guarda entre los tuyos. Recuperar pone tu sonido de antes del chat, y cada borrador anterior conserva Poner esta. Para una carpeta, una lista, un género o varias canciones, Guardar para estas canciones guarda el borrador como un preset tuyo y se lo da a cada una.\nCada disco que afinas tiene su propia pestaña bajo la cabecera del panel, y trabajan a la vez; una pestaña en reposo se puede cerrar, y su conversación queda en Chats anteriores. Solo uno suena a la vez en la salida: una afinación que tiene que esperar dice quién la tiene y sigue sola en cuanto queda libre, con Ir a esa afinación, Descartar ese borrador y Dejar de esperar. En la Biblioteca, un álbum que se está afinando lleva una marca en su portada.\nUn borrador que cambia un preset suena como ese preset, con el nombre «Disco (modificado)», y sigue puesto cuando la canción siguiente pide el mismo preset. Cuando cambia uno tuyo, Actualizar, junto a Guardar, pone el sonido en el propio preset; los presets de FluidEQ nunca se cambian.\nCada conversación sigue a su disco: afina otra vez la misma canción o álbum y vuelve la suya. El menú ⋯ de arriba tiene el tamaño del texto, tus cuentas de Claude y Usa tu propia IA, con la que una IA que ya usas afina tu sonido con las mismas herramientas: lo explica el capítulo Usa tu propia IA.\nCon Equalizer APO solo la Curva se oye en todo el sistema; el resto del borrador suena en el reproductor de la Biblioteca.',
  'help.tune.tip':
    'Tras un borrador, di qué cambiar con tus palabras, «menos graves» o «voces más brillantes», o nombra otra referencia. Un borrador que sonaba al cerrar FluidEQ sigue sonando al abrirlo.',
  'help.tune.keywords':
    'smart eq, ia, ai, asistente, chat, afinar con ia, afinar, perfil de sonido, sonar como una canción, referencia, artista, género, medir, analizar, borrador, comparar, claude, claude code, @, anclar, preset nuevo, álbum, poner esta, actualizar, carpeta, lista, estas canciones, varias canciones, pestañas, esperando la salida',
  'help.ownai.title': 'Usa tu propia IA',
  'help.ownai.intro':
    'Deja que una IA que ya usas – Codex, Claude Code, Copilot de VS Code y otras – afine tu sonido con las mismas herramientas que Afinar con IA. Funciona solo en este equipo, con tu clave, y la IA recibe nombres (canciones, artistas, álbumes, géneros, listas, carpetas, presets, dispositivos), si una canción que no está en tu Biblioteca suena en el Karaoke o en otro programa, y números sobre tu música y tu sonido, nunca el audio.',
  'help.ownai.steps':
    'En Afinar con IA, abre el menú ⋯, elige Usa tu propia IA y enciende su interruptor. FluidEQ se añade él solo a cada IA de este equipo y muestra cómo está en cada una.\nPulsa Abrir junto a una IA para abrirla en una conversación nueva: la app de Codex, Claude Code en una terminal, el chat de VS Code. Una conversación que ya estaba abierta no ve FluidEQ.\nEn Cómo se usa, la petición está escrita para lo que afinas: pulsa Afinar con IA en una canción o un álbum, o en la barra del DSP, y nombra ese disco. Púlsala para copiarla, o pídeselo con tus palabras. Con música sonando basta con «afina el álbum actual»: la IA sabe qué suena.\nMira cómo trabaja en el panel: todo lo que lee, mide y prueba, mientras lo hace, pero nunca su chat. El título dice cuántas IA hay conectadas y nombra una solo mientras trabaja. Conservar o Recuperar, sobre el panel, como en Afinar con IA.\nFluidEQ mantiene al día cada conexión él solo. Una antigua se reescribe, con una copia del archivo de ajustes al lado, y su línea dice Actualizado; una que cambiaste a mano se deja como está, con Actualizar. Las herramientas e instrucciones nuevas llegan a tu IA en su próxima conversación nueva.\nAl apagarlo, FluidEQ se quita de cada IA.',
  'help.ownai.tip':
    'Abre una conversación nueva en tu IA después de encenderlo: una que ya estaba abierta no tiene las herramientas de FluidEQ.',
  'help.ownai.keywords':
    'propia ia, tu ia, codex, claude code, copilot, vs code, cursor, antigravity, agy, windsurf, mcp, asistente, agente, abrir, copiar para tu ia, prompt, conectado, actualizar, clave, álbum actual',
  'help.ownai.switch':
    'Añade FluidEQ a cada IA de este equipo; apagado, lo vuelve a quitar.',
  'help.ownai.list':
    'Cómo está FluidEQ en cada IA: Conectado, Actualizado, No instalado, o qué falló, con Reintentar o Actualizar.',
  'help.ownai.open': 'Abre esa IA en una conversación nueva.',
  'help.ownai.other':
    'La dirección y la clave, para una IA que FluidEQ no conoce.',
  'help.ownai.examplesName': 'Tu petición',
  'help.ownai.examples':
    'Escrita para la canción o el álbum en que pulsaste Afinar con IA. Púlsala para copiarla y pégala en tu IA.',
  'help.ownai.key':
    'Una clave nueva anula al momento cada copia de la anterior.',
  'help.normalizer.title': 'Normalizador y control de nivel en directo',
  'help.normalizer.intro':
    'El Normalizer cambia el nivel de la fuente antes de las etapas creativas. Los archivos de la Biblioteca pueden medirse enteros; el resto del audio del sistema se aprende mientras suena. Va aparte de las cadenas: elegir una nunca lo cambia.',
  'help.normalizer.steps':
    'Abre DSP → Normalizador y elige Desactivado, True Peak o Sonoridad. Para audio externo, la misma tarjeta se llama Control de nivel en directo y ofrece Protección de picos y Nivelación en directo.\nEn True Peak, ajusta el techo de picos. Este modo baja una fuente si sus picos superan ese límite; no amplifica las fuentes más silenciosas.\nEn Sonoridad, ajusta el objetivo de sonoridad y el techo de picos. El objetivo se aplica a los pasajes de tres segundos más fuertes; los clips de menos de tres segundos usan sonoridad integrada.\nEn la Biblioteca, espera a que termine el análisis de la fuente. Consulta la sonoridad de los pasajes fuertes, la sonoridad integrada y la ganancia aplicada. La integrada mide la pista completa.\nEn directo, deja sonar la fuente mientras se aprende y observa cuándo se mantiene la ganancia. Un pasaje más fuerte puede reducirla; los pasajes suaves conservan su nivel relativo.\nAntes de subir el objetivo, revisa la ganancia aplicada y cualquier motivo de limitación. El margen de picos y el límite de amplificación pueden impedir alcanzarlo. Compara a un volumen de escucha similar; un mismo objetivo para los pasajes fuertes no iguala la sonoridad global de todas las canciones.',
  'help.normalizer.tip':
    'No es la normalización automática del panel izquierdo, que protege el margen del EQ, ni Master, que ajusta la salida final. Ninguno repara distorsión ya grabada.',
  'help.normalizer.keywords':
    'normalizer, normalisation, normalization, lufs, loudness target, true peak, peak ceiling, applied gain, leveling, live level control, learning source, holding gain',
  'help.crossfade.title': 'Fundido cruzado y curvas de transición propias',
  'help.crossfade.intro':
    'Solapa canciones consecutivas de Biblioteca. Es una opción de reproducción independiente de los filtros; no hace transiciones entre otras apps ni en Karaoke.',
  'help.crossfade.steps':
    'Pon al menos dos canciones en la cola de Biblioteca. En DSP, elige Fundido cruzado bajo las opciones de reproducción y actívalo.\nAjusta la duración y elige potencia constante, suave o lineal. Deja que termine la primera canción para escuchar el solapamiento.\nElige Personalizada y arrastra los puntos de las curvas de salida y entrada. También puedes enfocarlos y usar las flechas del teclado.\nObserva ambas curvas y su suma: mantener las dos altas puede subir el volumen de la transición.\nGuardar curva conserva la forma con un nombre; selecciónala después en la lista guardada. Restablecer forma devuelve la forma editable a su estado inicial.',
  'help.crossfade.tip':
    'Si los controles no están disponibles, inicia una pista de audio de Biblioteca. La curva cambia la transición, no el EQ de las canciones.',
  'help.crossfade.keywords':
    'crossfade, fade, transition, overlap, dj, equal power, custom curve, save curve, outgoing, incoming',
  'help.gamefilter.title': 'Filtro Juego: pasos, entorno y voces',
  'help.gamefilter.intro':
    'Cada juego tiene controles propios para las señales suaves, el ambiente y el diálogo. Empieza con su perfil y ajusta su copia mientras escuchas.',
  'help.gamefilter.steps':
    'Abre Gaming Lab, selecciona un juego y prueba su sonido si aún no está cargado. Elige Juego entre sus partes.\nSube los pasos para acercar pisadas, recargas y puertas suaves. Calm contiene los eventos fuertes que distraen; compara antes de exagerar ambos controles.\nLa opción de cascos y pasos pesados añade el peso grave de botas, caballos y vehículos. Déjala apagada si engorda demasiado las señales.\nEntorno baja o sube el fondo del juego. Deja de actuar cuando sobresale un paso u otro sonido definido para no bajarlo junto con el ambiente.\nDiálogo acerca una voz centrada. La opción de hacer espacio baja un poco el resto mientras alguien habla.\nUsa el aislamiento para oír qué cambia y vuelve a la mezcla completa. Guardar como perfil conserva el ajuste para otros juegos; restablecer recupera el perfil de partida.',
  'help.gamefilter.tip':
    'Un juego con audio 3D propio puede usar un perfil que mantenga Room apagado para no posicionar dos veces. Room es para auriculares. Al descargar el sonido del juego vuelve el de tu música.',
  'help.gamefilter.keywords':
    'game filter, footsteps, lift, calm, environment, ambience, dialogue, voices, make room, hooves, heavy steps, isolate, hrtf, spatial audio',
  'help.songs.title': 'EQ automático: el sonido de cada canción',
  'help.songs.intro':
    'EQ automático, en la página EQ, decide el sonido de cada canción: el sonido guardado para la canción, el sonido de su álbum desde la Biblioteca o el tuyo. La Corrección inteligente añade encima una corrección medida. El sonido de una canción la sigue a todas las salidas; la corrección de auriculares sigue siendo la de la salida.',
  'help.songs.steps':
    'Abre EQ automático al final de las herramientas de Tu EQ (se rellena mientras alguna de sus partes está activada) y activa Sonidos de canciones, Sonidos de álbumes y Corrección inteligente como prefieras; cada uno se apaga por separado.\nMientras suena una canción, pulsa Guardar para esta canción para conservar el sonido que oyes. Cuando vuelva a sonar, su sonido regresa; y cuando le siga una canción sin nada guardado, regresa tu propio sonido.\nCambia el preset, el tono o una banda mientras suena una canción guardada y lo oyes al momento. Guardar cambios lo conserva para la canción, y también el botón Guardar junto a EQ automático, sin abrirlo; Restaurar, seguido del nombre del sonido guardado, vuelve a poner el sonido guardado. Un cambio que no guardas no se conserva: la próxima vez la canción suena con su sonido guardado. Un cambio en una canción sin nada guardado pasa a ser tu sonido.\nEn la Biblioteca, haz clic derecho en una canción, una selección o un álbum, o usa el Sonido del álbum de un álbum, para elegir un preset o conservar lo que suena ahora. El sonido propio de una canción manda sobre el de su álbum; los álbumes solo cambian en la Biblioteca.\nUn preset que editas mientras el sonido de una canción o de un álbum lo pone, de modo que se lee «Disco (modificado)», sigue sonando editado cuando la siguiente canción pide el mismo preset, de ese álbum o de cualquier otro. Otro preset, o Ninguno, sigue cambiándolo; cuando termina el préstamo vuelve tu propio sonido tal como estaba, y nada se guarda solo.\nAdministrar muestra todas las canciones y álbumes guardados, con Olvidar. Restablecer todos los ajustes apaga EQ automático y los conserva.\nTus EQ guardados están en el menú Guardar EQ, entre las herramientas de Tu EQ: guarda lo que suena como un EQ con nombre, actualiza el que está puesto, pon otro o abre la gestión de EQ guardados. Una canción guardada mientras hay un EQ guardado puesto lo sigue: actualiza ese EQ y la canción sonará con la nueva versión.\nUna canción que llega por Compartir audio puede traer su sonido: Auto EQ lo pone como Compartido, con el nombre de ese equipo, solo si no tienes uno propio, y Guardar para esta canción lo conserva.\nUna canción o un álbum puede tener un preset propio, hecho con Smart EQ o Afinar con IA y guardado en un archivo pequeño junto a la música. Sale el primero en Elegir un sonido de ese disco y no está en ninguna otra lista. Suena mientras Sonidos de canciones o Sonidos de álbumes esté encendido.',
  'help.songs.tip':
    'Las canciones de Spotify, YouTube o el navegador se reconocen por el título y el artista que indica el reproductor, y guardan sus sonidos aparte de los de la Biblioteca. Las películas y los vídeos nunca reciben el sonido de una canción. EQ automático se aparta mientras el DSP está apagado, hay una cadena de Juegos activa o un juego usa su propio sonido.',
  'help.songs.keywords':
    'auto eq, eq automático, por canción, sonido de canción, sonido de álbum, recordar canción, guardar para esta canción, corrección inteligente, smart correction, smart eq, preset por canción, preset por álbum, olvidar, administrar, eq guardado, guardar eq',
  'help.mycurves.title': 'Mis curvas: importar, editar y compartir',
  'help.mycurves.intro':
    'Tu colección de curvas está junto a la biblioteca de mediciones. Guarda una curva, revisa su respuesta y elige si se aplica como corrección o como bandas editables.',
  'help.mycurves.steps':
    'Abre la página Correcciones de auriculares; se abre en Mis curvas. Busca u ordena la lista para encontrar una curva guardada.\nUsa Añadir curva para tu EQ actual, un archivo de texto, una elección de la biblioteca de mediciones o datos pegados, e indica para qué oídos es. Importar desde Squiglink acepta su texto de EQ exportado. Revisa la vista previa antes de guardar.\nAplicar como curva añade una capa de corrección y deja tus bandas editables como están. Aplicar como EQ sustituye, tras confirmar, las bandas de los oídos para los que se guardó la curva.\nEl menú de una curva puede renombrarla, editar sus bandas, duplicarla, copiarla como texto o eliminarla. Editar una curva guardada no obliga a repetir la importación.\nExportar lista e Importar lista llevan la colección entera entre ordenadores. Deja claros el autor de la medición y el modelo cuando compartas una corrección.',
  'help.mycurves.tip':
    'Una curva describe una respuesta en frecuencia; un perfil de salida también conserva el resto del sonido de ese dispositivo. Comprueba el modelo y la fuente antes de corregirlo.',
  'help.mycurves.keywords':
    'my curves, custom curve, squiglink, import list, export list, apply as curve, apply as eq, left ear, right ear, curve editor, measurements',
  'help.smarteq.title': 'Smart EQ: un preset sin IA',
  'help.smarteq.intro':
    'Smart EQ mide una canción o un álbum tuyo y le crea un preset completo, la Curva y los filtros, con las reglas de FluidEQ. Sin IA, sin cuenta y sin escribir nada.',
  'help.smarteq.steps':
    'Haz clic derecho en una canción o un álbum de la Biblioteca y elige Smart EQ, o pulsa Afinar con Smart EQ en EQ automático para la canción que suena; Su álbum, al lado, afina el disco entero. El panel se abre junto a la Biblioteca o la página DSP. Con la gráfica a la vista, unos puntos se reúnen sobre ella mientras se mide la música y se cierran en la curva del preset.\nParte del estilo que dicen las etiquetas del disco. Elige otro en Estilo, o Sin estilo para guiarse solo por la medición.\nLee la tarjeta del borrador: cada cambio dice por qué. Antes y Borrador alternan entre el sonido que tenías y el nuevo.\nRetócalo con un toque: Más cálido o Más brillante, Menos graves o Más graves, Más suave o Más fuerte. Cada uno rehace el preset y lo comprueba; púlsalo otra vez para quitarlo.\nGuárdalo para esta canción o este álbum y sonará siempre que suene; después vuelve tu sonido. El botón pequeño de al lado lo guarda como un preset tuyo.',
  'help.smarteq.tip':
    'El preset de un álbum sale de todas sus canciones, las veinte primeras si tiene más; si son muy distintas entre sí, el panel avisa de que es un término medio. Para palabras como «menos áspero», usa Afinar con IA, el otro lado del mismo panel.',
  'help.smarteq.keywords':
    'smart eq, sin ia, preset automático, crear preset, medir, preset de álbum, preset de canción, género, estilo, más cálido, más brillante, más graves, menos graves, suave, fuerte',
  'help.smarteq.recordName': 'El disco',
  'help.smarteq.record':
    'La canción o el álbum que se afina. Se mide en silencio y tu música sigue sonando.',
  'help.smarteq.style':
    'El preset de género del que parte, leído de las etiquetas. Elige otro, o ninguno.',
  'help.smarteq.retouchName': 'Retoques',
  'help.smarteq.retouch':
    'Más cálido o más brillante, menos o más graves, más suave o más fuerte. Pulsa otra vez para quitarlo.',
  'help.smarteq.draft': 'Qué cambia el preset y por qué.',
  'help.smarteq.keep':
    'Compara con tu sonido de antes y guárdalo para el disco o como un preset tuyo.',
  'help.tune.sides':
    'Los dos lados del panel: Smart EQ afina con las reglas de FluidEQ, sin IA; Afinar con IA es el chat.',
  'help.tune.menu':
    'El tamaño del texto, tus cuentas de Claude y Usa tu propia IA.',
  'help.tune.draft':
    'Guárdalo para la canción o el álbum, o como preset. Recuperar pone tu sonido de antes del chat.',
  'help.tune.card':
    'Qué cambió y por qué, con Antes y Borrador para comparar. La tarjeta de un borrador anterior tiene Poner esta.',
  'help.tune.pin':
    'De qué trata el mensaje: una canción, un álbum, un artista, un género, un preset o lo que suena.',
  'help.tune.box':
    'Di lo que quieres con tus palabras, o escribe @ para anclar una referencia. El aro junto a Enviar dice cuánto contexto de Claude está ocupado; púlsalo para ver qué lo llena.',
  'help.normalizer.mode':
    'Apagado, Pico real, que solo baja, o Sonoridad, que baja o sube.',
  'help.normalizer.ceiling': 'El pico más alto que deja pasar.',
  'help.normalizer.target': 'Qué tan fuertes quedan los pasajes más intensos.',
  'help.normalizer.analysis':
    'Lo que midió en la canción y la ganancia que aplica.',
  'help.normalizer.meter': 'El nivel antes y después, izquierda y derecha.',
  'help.crossfade.picture':
    'La canción que termina y la que empieza, al cruzarse.',
  'help.crossfade.duration': 'Cuánto se solapan las dos canciones.',
  'help.crossfade.curve':
    'Potencia igual, Suave o Lineal, o Personalizada para dibujar la tuya.',
  'help.gamefilter.isolate': 'Suena solo lo que cambia el filtro.',
  'help.gamefilter.graphName': 'Lo que hizo',
  'help.gamefilter.graph':
    'Los últimos ocho segundos: los sonidos bajos que realzó y las explosiones que contuvo.',
  'help.gamefilter.footsteps':
    'Subir realza pasos, recargas y puertas; Calmar contiene las explosiones.',
  'help.gamefilter.dialogue':
    'Adelanta una voz centrada; al hablar, baja un poco el resto.',
  'help.gamefilter.environment': 'Baja o sube el fondo del juego.',
  'help.songs.nowName': 'La canción que suena',
  'help.songs.now':
    'La canción y qué decide su sonido. Pulsa el nombre del preset para verlo.',
  'help.songs.songs':
    'Guardar para esta canción conserva el sonido que oyes; vuelve cuando la canción suene otra vez.',
  'help.songs.albums':
    'El sonido que la Biblioteca guarda para el álbum. El de la propia canción va primero.',
  'help.songs.smart':
    'Una corrección medida, encima del sonido que esté puesto.',
  'help.songs.make':
    'Crea un preset completo para la canción o su álbum, sin IA. Afinar con IA abre el chat.',
  'help.songs.manage':
    'Todas las canciones y álbumes con sonido guardado, cada uno con Olvidar.',
} as const;

export default helpDetails;
