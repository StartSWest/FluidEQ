const studioChat = {
  'studioChat.label': 'Hacer con IA',
  'studioChat.title': 'Hacer con IA',
  'studioChat.where': 'Claude Code en este ordenador',
  'studioChat.wherePlan': 'Claude Code · plan {plan}',
  'studioChat.new': 'Chat nuevo',
  'studioChat.otherAi': 'Usar otra IA',
  'studioChat.menu': 'Opciones del chat',
  'studioChat.backToChat': 'Volver al chat',
  'studioChat.fold': 'Plegar el chat',
  'studioChat.unfold': 'Hacer con IA',
  'studioChat.inspect':
    'Esta es una de las escenas de FluidEQ, abierta para mirar por dentro. Empieza un proyecto propio para crear una con Claude.',
  'studioChat.noProject':
    'Empieza un proyecto y Claude creará su escena contigo aquí.',
  'studioChat.checking': 'Buscando Claude Code en este ordenador…',
  'studioChat.missingTitle': 'Crea escenas chateando con tu IA',
  'studioChat.missingBody':
    'El Studio chatea a través del Claude Code de este ordenador, con tu propio plan de Claude. Todavía no está instalado.',
  'studioChat.signInTitle': 'Inicia sesión en Claude',
  'studioChat.signInBody':
    'Claude Code está instalado pero sin sesión iniciada. Inicias sesión en la propia página de Anthropic, en tu navegador; FluidEQ nunca la ve.',
  'studioChat.install': 'Instalar Claude Code',
  'studioChat.signIn': 'Iniciar sesión',
  'studioChat.signingIn': 'Esperando el inicio de sesión…',
  'studioChat.checkAgain': 'Comprobar de nuevo',
  'studioChat.plans':
    'Claude Code necesita un plan de Claude Pro, Max, Team o Enterprise.',
  'studioChat.otherAiNote':
    'Usar otra IA copia en su lugar un prompt para ChatGPT, Codex o cualquier otro asistente.',
  'studioChat.welcomeTitle': '¿Qué debería ser esta escena?',
  'studioChat.welcomeBody':
    'Descríbela en una frase. Claude la escribe, la mira, escucha tu música con ella y reproduce cada versión en el escenario.',
  'studioChat.you': 'Tú',
  'studioChat.claude': 'Claude',
  'studioChat.attachedNote': 'Con una imagen del escenario',
  'studioChat.seenLarger': 'Ver esta imagen más grande',
  'studioChat.thinking': 'Pensando…',
  'studioChat.step.theScene': 'la escena',
  'studioChat.step.look': 'Miró la escena',
  'studioChat.step.lookNow': 'Mirando la escena…',
  'studioChat.step.animation': 'Miró la animación {file}',
  'studioChat.step.animationNow': 'Mirando la animación {file}…',
  'studioChat.step.sheet': 'Hizo los fotogramas de {file}',
  'studioChat.step.sheetNow': 'Haciendo los fotogramas de {file}…',
  'studioChat.step.hear': 'Escuchó la música',
  'studioChat.step.hearNow': 'Escuchando la música…',
  'studioChat.step.read': 'Leyó {file}',
  'studioChat.step.readNow': 'Leyendo {file}…',
  'studioChat.step.write': 'Cambió {file}',
  'studioChat.step.writeNow': 'Cambiando {file}…',
  'studioChat.step.search': 'Revisó el proyecto',
  'studioChat.step.searchNow': 'Revisando el proyecto…',
  'studioChat.step.other': 'Trabajó en la escena',
  'studioChat.step.otherNow': 'Trabajando en la escena…',
  'studioChat.version': 'Versión {version}',
  'studioChat.playing': 'Sonando en el escenario',
  'studioChat.bringBack': 'Recuperar',
  'studioChat.broughtBack': 'De nuevo en el escenario',
  'studioChat.bringBackFailed': 'No se pudo recuperar esta versión.',
  'studioChat.stopped': 'Detenido.',
  'studioChat.failed.missing': 'Claude Code ya no está en este ordenador.',
  'studioChat.failed.signedOut':
    'Claude Code cerró la sesión, o la sesión caducó. Vuelve a iniciar sesión en Claude para seguir.',
  'studioChat.failed.limit':
    'Se alcanzó el límite de uso de tu plan de Claude. Se restablece al cabo de un rato; vuelve a enviar tu mensaje entonces.',
  'studioChat.failed.crashed':
    'Claude Code se detuvo antes de terminar. Vuelve a enviar tu mensaje para seguir.',
  'studioChat.failed.limitFiveHour':
    'Alcanzaste el límite de sesión de 5 horas de tu plan de Claude.',
  'studioChat.failed.limitWeek':
    'Alcanzaste el límite semanal de tu plan de Claude.',
  'studioChat.failed.limitOpus':
    'Alcanzaste el límite semanal de Opus de tu plan de Claude.',
  'studioChat.failed.subscription':
    'Claude Code no puede usar tu suscripción de Claude ahora mismo. Suele ser un pago atrasado, o que tu organización la desactivó. Revisa tu plan en claude.ai y vuelve a intentarlo.',
  'studioChat.failed.network':
    'No se pudo conectar con Claude. Revisa tu conexión a internet y vuelve a intentarlo.',
  'studioChat.failed.server':
    'Claude está saturado o tuvo un problema por su lado. Suele pasar en un momento.',
  'studioChat.failed.tooLong':
    'Este chat se hizo demasiado largo para que Claude lo lea. Compáctalo, o empieza un chat nuevo.',
  'studioChat.failed.said': 'Claude Code dijo: «{words}»',
  'studioChat.failed.model':
    'Claude Code rechazó este modelo: tu plan o tu cuenta de Claude no lo incluye. Elige otro modelo y vuelve a intentarlo.',
  'studioChat.modelOthers': 'Otras versiones',
  'studioChat.placeholderFirst': 'Describe tu escena…',
  'studioChat.placeholder':
    'Pide un cambio, como «que las luces destellen con la caja»',
  'studioChat.attach': 'Adjuntar el escenario',
  'studioChat.attached': 'Imagen adjunta',
  'studioChat.attachHint':
    'Envía con tu mensaje una imagen de la escena tal como se ve ahora',
  'studioChat.attachPicture': 'Adjuntar una imagen',
  'studioChat.attachPictureHint':
    'Adjunta una imagen de tu equipo. También puedes pegarla con Ctrl+V o soltarla aquí.',
  'studioChat.send': 'Enviar',
  'studioChat.stop': 'Detener',
  'studioChat.fine':
    'Usa tu propio Claude Code con tu plan de Claude. Puede cambiar los archivos de este proyecto y ver y oír la escena. FluidEQ nunca ve tu inicio de sesión.',
  'studioChat.status.working': 'Claude está trabajando en la escena',
  'studioChat.model': 'Modelo',
  'studioChat.effort': 'Esfuerzo',
  'studioChat.modelDefault': 'Por defecto',
  'studioChat.effortDefault': 'Por defecto',
  'studioChat.effortLow': 'Bajo',
  'studioChat.effortMedium': 'Medio',
  'studioChat.effortHigh': 'Alto',
  'studioChat.effortXhigh': 'Muy alto',
  'studioChat.effortMax': 'Máximo',
  'studioChat.carryOn': 'Continuar',
  'studioChat.carryOnMessage': 'Por favor, continúa donde lo dejaste.',
  'studioChat.resize': 'Arrastra para cambiar el ancho del chat',
  'studioChat.effortHint':
    'Cuánto piensa Claude. Medio sirve para la mayoría de cambios.',
  'studioChat.modelHintDefault': 'Lo que tenga Claude Code',
  'studioChat.modelHintDefaultNamed':
    'Lo que tiene configurado Claude Code: {model}',
  'studioChat.modelUnavailable': 'No incluido en tu plan de Claude',
  'studioChat.modelUnavailableChosen':
    'No incluido en tu plan de Claude, así que el chat usa el predeterminado',
  'studioChat.modelHintFable': 'El más capaz, para las escenas más difíciles',
  'studioChat.modelHintOpus': 'Profundo y cuidadoso, para cambios grandes',
  'studioChat.modelHintSonnet': 'Rápido y capaz, para la mayoría de cambios',
  'studioChat.modelHintHaiku': 'El más rápido, para retoques pequeños',
  'studioChat.effortWarning':
    'Más esfuerzo hace que Claude piense más: las respuestas tardan más y gastan antes los límites de tu plan de Claude.',
  'studioChat.step.picture': 'Imagen {file} creada',
  'studioChat.step.pack': 'Imágenes añadidas a la escena',
  'studioChat.step.packNow': 'Añadiendo las imágenes a la escena…',
  'studioChat.step.pictureNow': 'Haciendo la imagen {file}…',
  'studioChat.step.make': 'Hecho con Higgsfield',
  'studioChat.step.makeNow': 'Haciéndolo con Higgsfield…',
  'studioChat.step.makeAsked': 'Se lo pedí a Higgsfield',
  'studioChat.made.working': 'Higgsfield está haciendo la imagen…',
  'studioChat.made.fetching': 'Trayendo la imagen…',
  'studioChat.made.refused': 'Higgsfield no pudo hacer esta imagen.',
  'studioChat.made.unreadable':
    'Higgsfield hizo la imagen, pero no se pudo traer al chat.',
  'studioChat.made.unfinished':
    'Higgsfield no había terminado esta imagen cuando acabó la respuesta.',
  'studioChat.ask.toolTitle': '¿Permitir que Claude use {tool}?',
  'studioChat.ask.toolBody':
    'Una de tus propias herramientas o plugins de Claude Code. Se ejecuta en este equipo, con tus cuentas, solo si lo permites.',
  'studioChat.ask.allow': 'Permitir',
  'studioChat.ask.allowAlways': 'Permitir siempre',
  'studioChat.ask.allowAlwaysHint':
    'No volver a preguntar por {tool}: se guarda en tu propia configuración de Claude Code',
  'studioChat.ask.deny': 'No permitir',
  'studioChat.ask.foreign':
    'Esta escena viene de fuera de FluidEQ, así que su IA pregunta antes de cada comando.',
  'studioChat.outside.title': 'Esta escena viene de fuera de FluidEQ',
  'studioChat.outside.body':
    'FluidEQ no creó esta carpeta, y un texto en sus archivos podría pedirle a la IA que ejecute comandos, así que te pregunta antes de cada uno. Si la escena es tuya o sabes quién la hizo, confía en ella: pasará a ser una de las tuyas.',
  'studioChat.outside.trust': 'Confío en esta escena',
  'studioChat.memberCopy.title':
    'Escena de un miembro: la IA pregunta antes de cada comando',
  'studioChat.memberCopy.body':
    'El texto de sus archivos podría pedirle a la IA que ejecute algo, así que te pregunta antes de cada comando. Una escena de un miembro no se puede marcar como de confianza.',
  'studioChat.elsewhere.title':
    'FluidWallpapers está respondiendo en este chat.',
  'studioChat.elsewhere.body': 'Lo que envíes espera hasta que termine.',
  'studioChat.past.title': 'Chats anteriores',
  'studioChat.past.empty':
    'Aún no hay chats anteriores. Al empezar un chat nuevo, este se guarda aquí.',
  'studioChat.past.loading': 'Buscando chats anteriores…',
  'studioChat.past.fromClaude': 'Guardado por Claude Code',
  'studioChat.past.fromClaudeHint':
    'Encontrado en la copia de Claude Code: vuelven los mensajes, pero no las versiones para recuperar.',
  'studioChat.past.delete': 'Borrar este chat',
  'studioChat.past.busy':
    'Espera a que Claude termine antes de abrir otro chat.',
  'studioChat.zoom.label': 'Tamaño del texto del chat',
  'studioChat.zoom.in': 'Texto más grande',
  'studioChat.zoom.out': 'Texto más pequeño',
  'studioChat.zoom.reset': 'Volver al tamaño normal',
  'studioChat.copy': 'Copiar',
  'studioChat.latest': 'Ir a lo más reciente',
  'studioChat.latestWriting': 'Claude sigue escribiendo: ir a lo más reciente',
  'studioChat.copied': 'Copiado',
  'studioChat.sketch.title': 'Dibujar sobre la imagen',
  'studioChat.sketch.lead':
    'Rodea cosas, señálalas con flechas, escribe al lado o recorta lo que importa. Claude ve tus marcas junto con la imagen. Mantén pulsada la barra espaciadora y arrastra para mover una imagen ampliada.',
  'studioChat.sketch.done': 'Usar esta imagen',
  'studioChat.sketch.attach': 'Adjuntar al chat',
  'studioChat.viewer.draw': 'Dibujar',
  'studioChat.viewer.drawHint':
    'Dibuja sobre esta imagen donde la tienes ampliada y luego adjúntala a tu próximo mensaje.',
  'studioChat.sketch.cancel': 'Cancelar',
  'studioChat.sketch.undo': 'Deshacer',
  'studioChat.sketch.clear': 'Borrar todo',
  'studioChat.sketch.ink': 'Color',
  'studioChat.sketch.red': 'Rojo',
  'studioChat.sketch.yellow': 'Amarillo',
  'studioChat.sketch.cyan': 'Cian',
  'studioChat.sketch.white': 'Blanco',
  'studioChat.sketch.width': 'Lápiz',
  'studioChat.sketch.thin': 'Lápiz fino',
  'studioChat.sketch.thick': 'Lápiz grueso',
  'studioChat.sketch.canvas': 'La imagen del escenario, para dibujar',
  'studioChat.sketch.open': 'Dibujar sobre la imagen',
  'studioChat.sketch.remove': 'Quitar la imagen',
  'studioChat.sketch.tool': 'Herramienta',
  'studioChat.sketch.pen': 'Lápiz',
  'studioChat.sketch.arrow': 'Flecha',
  'studioChat.sketch.text': 'Texto',
  'studioChat.sketch.textHint': 'Escribe y pulsa Intro',
  'studioChat.sketch.crop': 'Recortar',
  'studioChat.sketch.cropApply': 'Recortar',
  'studioChat.sketch.cropHint':
    'Conservar solo lo que está dentro del recuadro (Intro)',
  'studioChat.accounts.title': 'Cuentas',
  'studioChat.accounts.open': 'Ver qué cuentas usa el chat',
  'studioChat.accounts.claude': 'Claude',
  'studioChat.accounts.unknown': 'Sesión iniciada',
  'studioChat.accounts.switch': 'Usar otra cuenta',
  'studioChat.accounts.claudeMissing':
    'Claude Code no está instalado en este ordenador.',
  'studioChat.accounts.claudeOut': 'Claude Code no ha iniciado sesión.',
  'studioChat.accounts.fine':
    'FluidEQ muestra qué cuentas son y nunca ve sus inicios de sesión.',
  'studioChat.welcomeSceneTitle': '¿Qué quieres cambiar en {name}?',
  'studioChat.welcomeSceneBody':
    'Dile a Claude qué cambiar: cómo se ve, cómo se mueve con la música, sus colores o su luz. Claude edita esta escena y reproduce cada versión en el escenario.',
  'studioChat.queue.title':
    'En cola · Claude los lee juntos en su siguiente paso',
  'studioChat.queue.send': 'Poner en cola: Claude lo lee en su siguiente paso',
  'studioChat.queue.remove': 'Retirar',
  'studioChat.queue.sent':
    'Entregado a Claude: lo lee cuando termine el paso en curso',
  'studioChat.queue.picture': 'Con una imagen del escenario',
  'studioChat.step.compact': 'Conversación compactada',
  'studioChat.step.compactNow': 'Compactando la conversación…',
  'studioChat.step.compactTokens': '{before} → {after} tokens',
  'studioChat.compact.label': 'Compactar',
  'studioChat.context.share': '{percent} % del contexto',
  'studioChat.context.detail':
    '{used} de {window} tokens en la ventana de contexto de Claude. Compactar libera espacio.',
  'studioChat.context.tokens': '{used} tokens de contexto',
  'studioChat.failed.fableLimit': 'Se alcanzó el límite semanal de Fable.',
  'studioChat.fable.back': 'Fable vuelve {time}.',
  'studioChat.fable.checking': 'Comprobando si Opus tiene margen…',
  'studioChat.fable.opusRoom':
    'Opus todavía tiene margen en tu plan. ¿Cambiar este chat a Opus y volver a enviar tu mensaje?',
  'studioChat.fable.switch': 'Cambiar a Opus',
  'studioChat.fable.notNow': 'Ahora no',
  'studioChat.fable.opusFull': 'Opus también está en su límite:',
  'studioChat.limits.fable': 'Fable · esta semana',
  'studioChat.limits.opus': 'Opus · esta semana',
  'studioChat.limits.fiveHour': 'Sesión actual (5 horas)',
  'studioChat.limits.week': 'Esta semana',
  'studioChat.limits.used': '{percent} % usado',
  'studioChat.limits.resets': 'Se reinicia {time}',
  'studioChat.limits.asOf':
    'A las {time} · se actualiza cada vez que Claude responde',
  'studioChat.limits.none':
    'Claude Code no dio los límites de 5 horas y semanal de esta cuenta. Se vuelven a pedir la próxima vez que abras esto.',
  'studioChat.context.tokensOf': '{used} de {window} tokens',
  'studioChat.context.explain':
    'Cada mensaje lleva toda la conversación. Compactar la resume hasta aquí, así los siguientes mensajes cargan menos.',
  'studioChat.queue.sendNow': 'Enviar ahora',
  'studioChat.queue.sendNowHint':
    'Detiene el paso en que está Claude y los lee ahora, como un solo mensaje',
  'studioChat.step.times': '×{count}',
  'studioChat.picked.lead':
    'Elegido en la escena (cambia solo esto salvo que diga otra cosa):',
  'studioChat.picked.label': 'Elegido en la escena',
  'studioChat.picked.remove': 'Quitar {name}',
  'studioChat.accounts.higgsfield': 'Higgsfield',
  'studioChat.accounts.higgsfieldReady': 'Conectado a través de tu Claude Code',
  'studioChat.accounts.higgsfieldNote':
    'Hace imágenes, vídeos que se convierten en animaciones y modelos 3D, con tus propios créditos de Higgsfield.',
  'studioChat.accounts.higgsfieldMissing':
    'Aún sin configurar. FluidEQ puede añadir las herramientas de Higgsfield a tu Claude Code y abrir su inicio de sesión en tu navegador. Higgsfield requiere un plan de pago, y todo lo que crea gasta sus créditos.',
  'studioChat.accounts.higgsfieldOut':
    'Higgsfield está en tu Claude Code, pero sin iniciar sesión.',
  'studioChat.accounts.higgsfieldConnector':
    'Higgsfield está conectado a tu Claude Code a través de claude.ai, y este chat no puede usar una conexión de claude.ai. Configúralo aquí una vez e inicia sesión, y el chat podrá usarlo.',
  'studioChat.accounts.higgsfieldUnreachable':
    'Claude Code no pudo conectar con Higgsfield en este momento.',
  'studioChat.accounts.higgsfieldConnecting':
    'Termina de iniciar sesión en la página de Higgsfield en tu navegador. Esta tarjeta se actualiza al acabar.',
  'studioChat.accounts.higgsfieldSetUp': 'Configurar Higgsfield',
  'studioChat.accounts.higgsfieldSignIn': 'Iniciar sesión con Higgsfield',
  'studioChat.accounts.higgsfieldAbout': '¿Qué es Higgsfield?',
  'studioChat.accounts.checkAgain': 'Comprobar de nuevo',
  'studioChat.accounts.higgsfieldChecking':
    'Buscando Higgsfield en tu Claude Code…',
  'studioChat.accounts.checking': 'Comprobando…',
} as const;

export default studioChat;
