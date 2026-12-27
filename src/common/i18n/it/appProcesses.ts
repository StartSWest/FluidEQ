/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import type en from '../en/appProcesses';

const appProcesses: Record<keyof typeof en, string> = {
  'app.processes.menu': 'Processi…',
  'app.processes.eyebrow': 'Processi',
  'app.processes.hint':
    "Windows chiama ognuno di questi come l'app, perché sono lo stesso programma. Questo è ciò che ciascuno fa davvero per FluidEQ.",
  'app.processes.hintSplit':
    'La divisione è voluta: interfaccia, disegno e suono girano ognuno per conto proprio, così una finestra impegnata non rallenta la musica e un guasto in una parte non si porta via le altre.',
  'app.processes.process': 'Processo',
  'app.processes.pid': 'PID',
  'app.processes.memory': 'Memoria',
  'app.processes.cpu': 'CPU',
  'app.processes.thisWindow': 'questa finestra',
  'app.processes.unmeasured':
    'Un trattino indica un valore che nessuno ha ancora misurato.',
  'app.processes.scene':
    '{place}: {name}, {ms} ms per fotogramma a {fps} fps, disegnato a {drawn} per {shown}',
  'app.processes.sceneRate':
    '{place}: {name} a {fps} fps, disegnato a {drawn} per {shown}',
  'app.processes.place.graph': 'Scena del grafico',
  'app.processes.place.studio': 'Palco dello Studio',
  'app.processes.name.window': 'Interfaccia',
  'app.processes.what.window':
    'La finestra che stai guardando: la curva, la libreria, il lettore, tutti i controlli. Un processo per finestra, così un ridisegno pesante non rallenta il suono. Le scene girano qui dentro su un thread tutto loro, così una scena pesante non blocca i controlli.',
  'app.processes.name.core': "Nucleo dell'app",
  'app.processes.what.core':
    "La parte senza finestra. Conserva le tue impostazioni, parla con i dispositivi audio e con l'equalizzatore di sistema, cerca gli aggiornamenti e avvia tutto il resto di questo elenco.",
  'app.processes.name.engine': 'Motore audio (C++)',
  'app.processes.what.engine':
    "Il motore proprio di FluidEQ. Decodifica ciò che ascolti e applica l'equalizzatore strada facendo. È un programma a sé, per questo Windows lo colloca lontano dagli altri.",
  'app.processes.name.graphics': 'Grafica',
  'app.processes.what.graphics':
    'Disegna tutto ciò che è sullo schermo sulla scheda grafica: lo spettro, la curva, ogni animazione e le scene. Lavora ogni volta che qualcosa si muove; qui non gira alcun modello.',
  'app.processes.name.shareCapture': 'Acquisizione audio',
  'app.processes.what.shareCapture':
    "Acquisisce ciò che suona su questo PC, prima dell'equalizzatore, per la scheda Condividi audio, una seconda uscita e la Correzione intelligente. È attivo solo mentre uno di questi è in uso.",
  'app.processes.name.sharePlayback': 'Riproduzione dell’audio condiviso',
  'app.processes.what.sharePlayback':
    'Riproduce il suono che un altro FluidEQ condivide con questo PC e avvia le acquisizioni audio, così ciò che questo PC invia non riporta mai indietro quel suono. È attivo solo mentre uno di questi è in uso.',
  'app.processes.name.volume': 'Volume di sistema',
  'app.processes.what.volume':
    'Segue il volume e il muto di Windows per i cursori del volume di FluidEQ, e lo imposta quando ne sposti uno. È attivo solo mentre un cursore è sullo schermo.',
  'app.processes.name.games': 'Rilevamento dei giochi',
  'app.processes.what.games':
    'Dice a FluidEQ quale programma è in primo piano, così un gioco ha il suo suono appena passi a lui. È attivo solo mentre un gioco ha un suono suo o la pagina Preset di gioco è aperta.',
  'app.processes.name.gameCard': 'Notifica di gioco',
  'app.processes.what.gameCard':
    'La notifica sul desktop che dice che il suono di un gioco è attivo quando parte, e che il tuo suono per la musica è tornato quando lo chiudi. Resta qualche secondo e si chiude da sola.',
  'app.processes.name.awayCard': 'Domanda «Fuori vista»',
  'app.processes.what.awayCard':
    'La notifica sul desktop che chiede, quando un video o un brano di karaoke suona e FluidEQ è fuori vista, se continua a suonare o si ferma per liberare la sua memoria. Resta finché rispondi o riporti la finestra in vista.',
  'app.processes.name.ornaments': 'Decorazioni della finestra',
  'app.processes.what.ornaments':
    'Le luci e le immagini che il tema appende fuori dalla finestra.',
  'app.processes.name.trayMenu': 'Menu dell’area di notifica',
  'app.processes.what.trayMenu':
    'Il menu dell’icona di FluidEQ nell’area di notifica della barra delle applicazioni. C’è finché il puntatore è sull’icona o il menu è aperto, poi sparisce.',
  'app.processes.name.outputs': 'Sorveglianza delle uscite',
  'app.processes.what.outputs':
    'Sente Windows segnalare che un’uscita è stata collegata, scollegata o modificata, così FluidEQ passa al profilo di quell’uscita anche con la finestra nascosta. È attivo finché lo è FluidEQ.',
  'app.processes.name.soundCore': 'Nucleo del suono',
  'app.processes.what.soundCore':
    'Fa sì che il motore audio continui ad applicare il tuo suono finché FluidEQ è attivo, qualunque cosa faccia la finestra, e toglie il suono da ogni uscita se FluidEQ termina senza farlo. È attivo finché lo è FluidEQ.',
  'app.processes.name.mediaWatch': 'Media di altre app',
  'app.processes.what.mediaWatch':
    'Legge cosa riproduce Spotify, un browser o un altro lettore, così la barra del lettore può mostrarlo e controllarlo. Si chiude quando FluidEQ non ne ha più bisogno.',
  'app.processes.name.models': 'Modelli karaoke',
  'app.processes.what.models':
    "Separa la voce dalla musica e segue l'intonazione di chi canta quando un brano viene preparato per il karaoke. Parte la prima volta che serve e gira a parte, così un modello che si guasta non trascina con sé l'app.",
  'app.processes.name.libraryScan': 'Scansione della libreria',
  'app.processes.what.libraryScan':
    'Legge le tue cartelle musicali mentre la libreria le scansiona: tag, durate e copertine. Parte per una scansione e si chiude quando finisce.',
  'app.processes.name.sound': 'Audio del browser',
  'app.processes.what.sound':
    'Il suono proprio di Chromium, per la scheda Media online e per i suoni di una pagina. La tua musica non passa di qui.',
  'app.processes.name.network': 'Rete',
  'app.processes.what.network':
    "Controllo aggiornamenti, copertine e tutto ciò che carica la scheda Media online. Nient'altro qui tocca la rete.",
  'app.processes.name.devices': 'Elenco dispositivi',
  'app.processes.what.devices':
    "Avviato da Chromium quando l'app chiede a Windows quali dispositivi audio ci sono; la stessa richiesta elenca anche quelli video. Non apre alcuna fotocamera e non registra nulla.",
  'app.processes.name.page': 'Pagina web',
  'app.processes.what.page':
    'Una pagina aperta nella scheda Media online. Gira in un processo tutto suo, separato dall’interfaccia.',
  'app.processes.name.systemEngine': 'Motore FluidEQ (audio di Windows)',
  'app.processes.what.systemEngine':
    "L'equalizzatore che gira dentro il servizio audio di Windows, che lo applica a tutto ciò che ascolti. Windows condivide quel servizio con gli effetti della tua scheda audio, quindi la sua memoria e la sua CPU sono mostrate ma non sommate al totale.",
  'app.processes.name.meter': 'Misuratore dei processi',
  'app.processes.what.meter':
    'Misura i valori di questo elenco come Gestione attività, così la somma torna. È attivo solo mentre questo elenco è aperto.',
  'app.processes.name.lighting': 'Illuminazione dinamica',
  'app.processes.what.lighting':
    'Passa i colori della scena ai dispositivi compatibili con Windows Dynamic Lighting. È attivo solo mentre l’illuminazione è accesa o la sua pagina è aperta.',
  'app.processes.name.helper': 'Servizio ausiliario',
  'app.processes.what.helper':
    'Un servizio di Chromium avviato su richiesta. FluidEQ non lo chiede mai per nome.',
  'app.processes.gpu': 'GPU',
  'app.processes.gpuMemory': 'Memoria GPU',
  'app.processes.io': 'I/O',
  'app.processes.memoryHelp':
    'Quanto ogni processo occupa da solo nella RAM, come nella colonna Memoria di Gestione attività. La memoria che più processi condividono non è in nessuno dei valori, né lì né qui.',
  'app.processes.cpuHelp':
    'Quota di tutti i processori del PC negli ultimi due secondi, contata come nella scheda Dettagli di Gestione attività.',
  'app.processes.gpuHelp':
    'Quota del motore grafico più impegnato negli ultimi due secondi, come la colonna GPU di Gestione attività. Sotto, quale motore. FluidEQ non disegna nulla mentre è coperto o ridotto a icona, quindi con Gestione attività sopra quella colonna scende a 0%.',
  'app.processes.gpuMemoryHelp':
    'La memoria della scheda grafica stessa. Sotto, quella che la scheda prende dalla RAM del PC.',
  'app.processes.ioHelp':
    'Tutto ciò che viene letto e scritto ogni secondo: file, ma anche i processi di FluidEQ che si passano lavoro, come l’interfaccia che consegna il suo disegno alla Grafica, contato una volta in ciascuno. Il dato del solo disco, quello della colonna Disco di Gestione attività, Windows lo dà solo ai programmi eseguiti come amministratore.',
  'app.processes.megabytes': '{value} MB',
  'app.processes.megabytesPerSecond': '{value} MB/s',
  'app.processes.gpuShared': '+{value} MB condivisa',
  'app.processes.started':
    'Contato anche qui, avviato da questo processo: {names}',
  'app.processes.totalLabel': 'FluidEQ in totale',
  'app.processes.totalWhat':
    'Tutte le righe sopra tranne il servizio audio di Windows, condiviso con altri programmi. Un programma che FluidEQ apre solo per te, come il browser, non è FluidEQ e non compare.',
  'app.processes.resize':
    'Trascina per ridimensionare {column}. Doppio clic per ripristinarne la larghezza.',
  'app.processes.counted': 'Che cosa conta ogni valore',
  'app.processes.ended': 'terminato',
  'app.processes.noScene': 'Nessuna scena in corso.',
  'app.processes.sharedTag': 'escluso dal totale',
  'app.processes.name.crashReporter': 'Segnalazione arresti',
  'app.processes.what.crashReporter':
    'Il segnalatore di arresti anomali di Chromium. Aspetta consumando quasi nulla e scrive un rapporto solo se uno di questi processi si arresta.',
  'app.processes.name.chatRelay': 'Relè della chat dello Studio (sviluppo)',
  'app.processes.what.chatRelay':
    'Tiene attive le chat dello Studio mentre una versione di sviluppo si riavvia. Le copie installate di FluidEQ non lo hanno.',
  'app.processes.name.studioChat': 'Chat dello Studio',
  'app.processes.what.studioChat':
    'Il tuo Claude Code al lavoro per una chat dello Studio, con ogni programma che avvia per quella chat contato in questa riga.',
};

export default appProcesses;
