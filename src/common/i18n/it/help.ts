/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import type en from '../en/help';

const help: Record<keyof typeof en, string> = {
  'help.menu': 'Aiuto',
  'help.title': 'Guida utente',
  'help.subtitle': 'Trova il tuo suono. Sentiti a casa.',
  'help.intro':
    'Una guida pratica a FluidEQ, illustrata con i comandi dell’app. Parti dal tuo primo ascolto, poi esplora al tuo ritmo.',
  'help.offline': 'Disponibile offline',
  'help.search': 'Cerca nella guida',
  'help.searchHint': 'Prova motore, bassi, scena…',
  'help.contents': 'In questa guida',
  'help.results': '{count} capitoli',
  'help.resultsOne': '{count} capitolo',
  'help.empty':
    'Nessun capitolo trovato. Prova una frase più breve o cancella la ricerca.',
  'help.clear': 'Cancella ricerca',
  'help.close': 'Chiudi guida',
  'help.enlarge': 'Ingrandisci schermata: {title}',
  'help.closeImage': 'Chiudi schermata',
  'help.controlsOf': 'Cosa fa ogni controllo: {title}',
  'help.captureNote':
    'Le illustrazioni dal vivo seguono la tua lingua e i colori della finestra. Le impostazioni di esempio spiegano i comandi; non sono preset consigliati.',
  'help.steps': 'Prova',
  'help.tip': 'Da sapere',
  'help.back': 'Torna in alto',

  'help.group.start': 'Per iniziare',
  'help.group.sound': 'Modella il tuo suono',
  'help.group.visuals': 'Guarda la tua musica',
  'help.group.plus': 'Scene e il tuo account',
  'help.group.listen': 'Ascolta, canta e condividi',
  'help.group.help': 'Quando ti serve aiuto',

  'help.start.title': 'I tuoi primi cinque minuti',
  'help.start.intro':
    'Inizia con un brano che conosci a un volume comodo. La colonna di sinistra ospita il tasto di accensione di FluidEQ e la preamplificazione; al centro c’è il tuo spazio di lavoro, con il grafico sopra le bande; il pannello del suono a destra segue l’uscita e i suoi profili. La barra in fondo alla finestra controlla ciò che sta suonando. Il tour qui sotto viene trasmesso solo quando premi Riproduci. Per la pagina dei giochi, vedi Laboratorio gaming.',
  'help.start.steps':
    'Installa FluidEQ e lascia selezionato il Motore FluidEQ quando l’installazione chiede come elaborare il suono. Windows chiede il permesso una volta, senza riavvio.\nScegli il dispositivo d’ascolto nella scheda Uscita del pannello del suono. Premi il tasto di accensione in cima alla colonna di sinistra e lascia attivo Normalizza automaticamente.\nMetti un brano, apri EQ → Bande, sposta un po’ il cursore di una banda e confronta con il tasto di accensione spento e acceso.',
  'help.start.tip':
    'L’EQ di sistema richiede Windows e un motore audio: il motore FluidEQ o Equalizer APO. Su macOS e Linux l’app mostra uscite dimostrative, quindi lì un grafico in movimento non prova che venga elaborato qualcosa.',
  'help.start.keywords':
    'installare, installer, setup, primi passi, primo avvio, come iniziare, come usare, guida rapida, guida introduttiva, avvio rapido, introduzione, tutorial, principianti, tasto di accensione, grafico, schede, bande',
  'help.start.pagesName': 'Le pagine dell’EQ',
  'help.start.pages':
    'Bande, Correzioni cuffie, Convoluzione e Config: ciò che modella il suono, una pagina ciascuno.',
  'help.start.engineName': 'Il motore',
  'help.start.engine':
    'Quale motore suona il tuo EQ: il Motore FluidEQ o Equalizer APO. Un punto rosso significa che non raggiunge l’uscita che stai ascoltando.',
  'help.start.delay':
    'Con quanto ritardo il motore suona l’audio su questa uscita. Premilo per vedere ogni filtro acceso e il ritardo che aggiunge; un filtro spento non ne aggiunge.',
  'help.start.graphName': 'Il grafico',
  'help.start.graph':
    'La curva del tuo EQ e un punto su ogni banda, con ciò che ascolti che si muove dietro. Trascina un punto per modellare il suono; il resto è nel capitolo del grafico.',
  'help.start.tabsName': 'Il tuo EQ, Preset, Tono',
  'help.start.tabs':
    'Tre schede sotto il grafico: le tue bande, un preset pronto sotto di esse, e i tagli e le manopole del Tono. Gli strumenti di ogni scheda stanno in fondo alla riga.',
  'help.start.bandsName': 'Le tue bande',
  'help.start.bands':
    'Un cursore per banda, con la frequenza in alto e il guadagno in basso. Il capitolo dell’EQ mostra ogni parte.',
  'help.video.play': 'Riproduci il video: {title}',
  'help.video.loading': 'Caricamento da fluideq.com…',
  'help.video.failed':
    'Non è stato possibile caricare il video. Viene riprodotto da fluideq.com, quindi serve una connessione a internet.',
  'help.video.retry': 'Riprova',

  'help.window.title': 'Orientarsi nella finestra',
  'help.window.intro':
    'L’intestazione ti porta da una pagina all’altra di FluidEQ e mostra il suono in tempo reale. La colonna di sinistra ospita il tasto di accensione di FluidEQ, la preamplificazione e il misuratore di livello; il pannello del suono a destra segue l’uscita e i suoi profili.',
  'help.window.steps':
    'Apri una pagina dall’intestazione: Plus, Condividi audio, Microfono, Laboratorio gaming, EQ, DSP, Libreria, Karaoke, Media online.\nPremi il tasto di accensione in cima alla colonna di sinistra per accendere FluidEQ, e lascia attivo Normalizza automaticamente, così nessun rinforzo va in saturazione.\nPremi il misuratore di livello per passare allo stile successivo; con Ctrl torni al precedente.\nNel menu ≡, porta la Luminosità dove vuoi, dal tutto scuro al tutto bianco, e dai alla Tinta un secondo colore per disegnare le bande, il titolo e i controlli accesi in una sfumatura tra i due.\nPer attivare o disattivare da un’altra app, apri ≡ → Tasto acceso/spento e scegli una combinazione. All’inizio non ne è assegnata nessuna; l’avviso sopra le finestre conferma lo stato di FluidEQ.\nFai clic destro su un campo di testo per Taglia, Copia, Incolla e Seleziona tutto. La ricerca ignora maiuscole, accenti, spazi e punteggiatura: kpop trova K-pop.\nPremi il nome del preset sopra il segnale audio per sceglierne un altro; Usati di recente mostra anche il suono messo da un brano o da un album.\nZoom, nella colonna Aspetto del menu ≡, porta tutto al 75%, 100%, 125% o 150%, e Ctrl con +, − o 0 passa per le stesse quattro misure. Su uno schermo più stretto di 2K FluidEQ disegna già i comandi più piccoli, così al 100% ci sta altrettanto.\nNella colonna Funzioni del menu ≡, spegni le parti di FluidEQ che non usi: DSP, Microfono, Laboratorio gaming, Libreria, Karaoke, Media online o Condividi audio. Spenta, una parte esce dall’intestazione e non gira più, subito e senza riavvio, e le sue impostazioni ti aspettano. Tutto, Suono e lettore, Solo elaborazione audio e Solo EQ delle cuffie ne cambiano diverse insieme; l’EQ, il motore audio e Plus restano sempre accesi.\nMetti via FluidEQ e il suono continua: ridotto a icona o nell’area di notifica, la sua finestra restituisce la memoria mentre suonano il sistema e la Libreria. Per un video o un brano del Karaoke chiede sul desktop se continuare; menu ≡ → Fuori vista tiene la tua risposta, o lo fa chiedere ogni volta.',
  'help.window.tip':
    'Il menu Aiuto apre questa guida, Novità, la risoluzione dei problemi audio e Segnala un problema. Il menu ≡ accanto ha tre colonne. A sinistra: la scheda del motore, Risolvi problemi audio, Riavvia l’audio di Windows, il Tasto acceso/spento, l’importazione di impostazioni EQ o di una risposta all’impulso, Processi, che mostra cosa sta usando ogni parte di FluidEQ, Ripristina tutte le impostazioni, le animazioni, Avvia con Windows (FluidEQ parte allora nell’area di notifica e modella il tuo suono senza aprire finestre) e la lingua. Poi Aspetto, quello che indossa la finestra, ogni parte con la sua immagine: il tema della finestra con Luminosità e Tinta sotto (i due campioni della Tinta sono il colore della finestra e un secondo colore per una sfumatura), la skin DSP, lo stile del grafico, l’onda in alto, il misuratore, i cursori con la loro dimensione e le manopole. Premi una parte per sceglierne un’altra in Plus, o la sua × per toglierla. Sotto, Colora l’icona (spenta all’inizio; dà alle icone della barra delle applicazioni, dell’area di notifica e del suo menu i colori della finestra) e Zoom. FluidEQ parte con Acciaio azzurrato, un tema che arriva con l’app: la sua × ti lascia la finestra semplice per sempre, e Ripristina tutte le impostazioni lo rimette. Per ultima, Funzioni, le parti di FluidEQ che girano. Gli avvisi si impilano in basso a destra nella finestra. L’interruttore dopo i menu trasforma la finestra nel Lettore compatto. Con lo zoom più grande, le schede che non ci stanno più passano in cima al menu ≡, prima le meno usate. Dal 1° dicembre al 6 gennaio Acciaio azzurrato appende luci al grafico e la mascotte porta il berretto; Addobbi di stagione, nel menu ≡, li toglie.',
  'help.window.keywords':
    'interfaccia, navigazione, panoramica, schermata principale, barra superiore, barra di riproduzione, pannello laterale, layout, tab, header, toolbar, vumetro, VU meter, tinta, colore, secondo colore, sfumatura, gradiente, tint, colour, color, second colour, gradient, indicatore di livello, tema, tema scuro, tema chiaro, modalità scura, modalità chiara, dark mode, lingua, cambiare lingua, avvio con windows, avvio automatico, esecuzione automatica, all’avvio, ricerca, cercare, maiuscole, minuscole, accenti, spazi, punteggiatura, search, accents, spaces, punctuation, case insensitive, accensione, tasto di accensione, luminosità, finestra bianca, clic destro, menu contestuale, taglia, copia, incolla, avvisi, microfono, zoom, dimensione, più grande, più piccolo, scala, funzioni, spegnere, disattivare, nascondere schede, aspetto, togliere, tema della finestra, tema predefinito, acciaio azzurrato, finestra semplice, fuori vista, ridurre a icona, area di notifica, memoria, ram, sfondo, continuare, chiudere la finestra',
  'help.window.headerLeftCaption': 'L’intestazione, fino al segnale',
  'help.window.headerRightCaption': 'L’intestazione, dopo il segnale',
  'help.window.railCaption': 'La colonna di sinistra',
  'help.window.featuresCaption': 'Funzioni, nel menu ≡',
  'help.window.featuresPresetsName': 'Modi di partire',
  'help.window.featuresPresets':
    'Tutto, Suono e lettore, Solo elaborazione audio o Solo EQ delle cuffie imposta tutti gli interruttori insieme. La tua scelta si accende quando gli interruttori non corrispondono a nessuno.',
  'help.window.featuresPartName': 'Una parte',
  'help.window.featuresPart':
    'Accende o spegne una parte, subito e senza riavvio. Spenta, la sua scheda esce dall’intestazione, niente di essa gira e le sue impostazioni la aspettano. Passaci sopra per leggere cosa si ferma.',
  'help.window.featuresFixed':
    'L’EQ e il motore audio non si spengono mai, e nemmeno Plus.',
  'help.window.media':
    'YouTube, YouTube Music, Bandcamp, Twitch e Suno, riprodotti dentro FluidEQ con il tuo EQ applicato.',
  'help.window.share':
    'Invia il suono di questo computer a un altro, o riproduce qui quello di un altro.',
  'help.window.mic':
    'I tuoi microfoni, ognuno con un suono di voce tutto suo che ogni app sente.',
  'help.window.gaming':
    'I tuoi giochi, ognuno con un suono tutto suo, regolato per quel gioco.',
  'help.window.eq':
    'Le tue bande, i preset, la correzione delle cuffie e la configurazione del motore.',
  'help.window.waveName': 'Segnale audio',
  'help.window.wave':
    'Ciò che è in riproduzione, in tempo reale, con il suo livello di picco; il menu Vista del grafico può nasconderlo.',
  'help.window.dsp':
    'Il rack degli effetti: i preset, la Stanza e ogni stadio della catena.',
  'help.window.library':
    'I tuoi file musicali, gli album e la coda di riproduzione.',
  'help.window.karaoke':
    'Canta insieme alla musica e trasforma i tuoi brani in karaoke.',
  'help.window.plus':
    'Le scene e il loro Studio, i look per FluidEQ stesso, l’abbonamento Plus e l’Illuminazione dinamica.',
  'help.window.support':
    'Fluid, la mascotte di FluidEQ. Premerla apre il messaggio del suo autore, con i modi per sostenere il lavoro. Ogni modo ha un codice QR che il telefono può leggere, e Condividi FluidEQ crea una scheda con un codice per la pagina di sostegno.',
  'help.window.help':
    'Questa guida, Novità, Note di rilascio complete, Forum, la risoluzione dei problemi audio, Segnala un problema, Sostieni il progetto e Informazioni su FluidEQ. Le note complete si aprono direttamente. Informazioni include collegamenti alle sezioni e, se il link di supporto è disponibile, una scheda Buy Me a Coffee con codice QR.',
  'help.window.actions':
    'Tre colonne. Comandi e comportamento: il motore, Risolvi problemi audio, Riavvia l’audio di Windows, il Tasto acceso/spento (una scorciatoia che spegne e riaccende tutta l’elaborazione di FluidEQ mentre un’altra app è in primo piano; all’inizio nessuna, e una scheda sopra le altre finestre conferma ogni cambio), l’importazione di impostazioni EQ o di una risposta all’impulso, Processi, Ripristina tutte le impostazioni, le animazioni, Avvia con Windows e la lingua. Aspetto: ogni parte che indossa la finestra, con la sua immagine, per sceglierne un’altra in Plus o toglierla; Luminosità, Tinta e il suo secondo colore, Colora l’icona e Zoom. Funzioni: le parti di FluidEQ che girano.',
  'help.window.systemEq':
    'Il tasto di accensione di FluidEQ: accende o spegne l’elaborazione per tutto ciò che il PC riproduce. La riga sotto nomina il motore; diventa rossa quando il motore non raggiunge l’uscita che stai ascoltando, e allora una pressione chiede del motore.',
  'help.window.preamp':
    'Abbassa il livello prima dell’EQ così i rinforzi hanno margine. Finché Normalizza automaticamente lo gestisce, indica AUTO; quando è spento, gira la manopola o premi il numero per digitare un livello. Ctrl+clic lo riporta a 0 dB.',
  'help.window.autoNormalize':
    'Tiene la preamplificazione bassa quanto basta perché nessun rinforzo vada in saturazione.',
  'help.window.responseGraph':
    'Mostra o nasconde il grafico di risposta nella pagina aperta. Sotto ogni pagina tranne EQ, le schede in cima al grafico aprono Il tuo EQ, Preset e Tono al suo posto.',
  'help.window.meterName': 'Misuratore di livello',
  'help.window.meter':
    'Il livello di uscita, sinistro e destro, in decibel reali, con due cifre sotto: il picco e l’RMS, cioè quanto forte lo si sente. La barra è piena fino all’RMS e più chiara fino al picco. Premilo per lo stile successivo; con Ctrl torni al precedente.',
  'help.player.title': 'Il Lettore compatto',
  'help.player.intro':
    'Un interruttore trasforma la finestra di FluidEQ nel Lettore compatto, una sola colonna stretta: in alto una scena o uno stile con il brano sopra e i comandi di riproduzione sotto; poi Suono, il tuo equalizzatore; poi In coda e le tue playlist. Ciò che è in riproduzione continua a suonare, e lo stesso interruttore riporta l’app completa sulla pagina che avevi lasciato.',
  'help.player.steps':
    'Premi l’interruttore Lettore compatto nella barra del titolo, accanto ad Aiuto. Sul lettore, lo stesso interruttore riporta l’app completa.\nComprimi Suono, oppure In coda e Playlist, fino all’intestazione, e l’immagine prende lo spazio; fai clic sull’intestazione per riaprirli. Trascina il bordo superiore o inferiore del lettore per renderlo più alto o più basso.\nPremi il nome dello stile, accanto a riproduzione casuale e ripetizione, per scegliere tra tutti gli stili e le scene.\nPer ridurre il lettore a una riga, scegli Riduci a una riga nel menu del logo di FluidEQ; il logo lo espande di nuovo.\nNello stesso menu regola la Luminosità del lettore, la Trasparenza su una scena o la Tinta della finestra su uno stile standard, e la Luce del giorno di una scena. Sempre in primo piano, lì o nell’intestazione, lo tiene sopra le altre finestre.\nTrascina file musicali in qualunque punto del lettore: entrano nella Libreria e in fondo a In coda o, sopra l’elenco, nel punto in cui li rilasci.\nIn Suono, il tasto di accensione attiva o spegne il tuo EQ, e accanto Il tuo EQ, il preset e Tono stanno su una riga, come nella pagina EQ: Il tuo EQ e Tono aprono le bande o le manopole di bassi, medi, alti e inclinazione. La riga sotto ha gli strumenti della pagina EQ come icone, poi le curve, Modalità EQ e, all’estremità destra, EQ automatico; i loro menu si aprono sopra il lettore e cambiano la stessa uscita dell’app completa. Ciò che porta a una pagina, come il preset indicato da EQ automatico, apre la finestra completa su quella pagina. Esplora scene apre la galleria nella finestra completa, e Auto, nella barra del selettore degli aspetti, cambia scena da solo anche nel lettore compatto.\nFai clic destro su un brano In coda per il suo menu, e su una playlist per riprodurla, aggiungerla a In coda, rinominarla o eliminarla.\nSopra una scena, il tasto della griglia o Ctrl+G mostra la griglia del grafico sull’immagine, e Sfocatura, nel menu del marchio, ammorbidisce ciò che sta dietro i tasti.',
  'help.player.tip':
    'Il volume del lettore è quello del tuo computer, lo stesso di Windows, quindi regola il livello di tutto ciò che il computer riproduce. Se il lettore finisce fuori dallo schermo, fai clic destro su FluidEQ nell’area di notifica della barra delle applicazioni e scegli Ripristina la finestra. Quando il suono di un gioco è attivo, il suo pulsante mostra solo il nome per stare nel lettore compatto.',
  'help.player.keywords':
    'mini player, mini lettore, lettore piccolo, lettore compatto, modalità compatta, winamp, amp, modalità lettore, sempre in primo piano, always on top, in primo piano, ridurre a una riga, una riga, rimpicciolire, coda, prossimi brani, trascinare file, trascina e rilascia, tema, tema chiaro, tema scuro, modalità chiara, modalità scura, dark mode, finestra piccola, lettore fluttuante, volume',
  'help.player.topCaption': 'In alto: il brano e la sua riproduzione',
  'help.player.eqCaption': 'Suono, il tuo equalizzatore',
  'help.player.queueCaption': 'In coda',
  'help.player.menuCaption': 'Il menu del lettore',
  'help.player.foldedCaption': 'Ridotto a una riga',
  'help.player.menu':
    'Il ritorno all’app completa o a una delle sue pagine; la Luminosità del lettore, la Trasparenza o la Tinta, su una scena la sua Sfocatura e la sua Luce del giorno, e Colora l’icona; Sempre in primo piano, Riduci a una riga e Mostra la mascotte.',
  'help.player.pin': 'Tiene il lettore sopra tutte le altre finestre.',
  'help.player.switch':
    'Torna all’app completa, sulla pagina che avevi lasciato.',
  'help.player.clock':
    'Il tempo trascorso. Fai clic per vedere quello rimanente.',
  'help.player.level': 'Il livello del suono in uscita da FluidEQ, in decibel.',
  'help.player.volume':
    'Il volume del tuo computer, lo stesso di Windows: regola il livello di tutto ciò che il computer riproduce.',
  'help.player.seek':
    'A che punto è il brano, sopra la sua onda quando lo riproduce la Libreria. Trascina per spostarti.',
  'help.player.playingName': 'Controlli di riproduzione',
  'help.player.playing':
    'Precedente, indietro di cinque secondi, riproduci o pausa, avanti di cinque secondi, successivo e ferma.',
  'help.player.orderName': 'Casuale e ripetizione',
  'help.player.order':
    'Mescola In coda, e non ripete nulla, ripete tutto o solo questo brano.',
  'help.player.lookName': 'Stile',
  'help.player.look':
    'Lo stile o la scena del lettore. Premilo per scegliere tra tutti.',
  'help.player.bands':
    'Trascina una banda in su o in giù per rinforzarla o tagliarla. La sua frequenza è scritta sotto.',
  'help.player.tone':
    'Il tuo EQ mostra tutte le bande; Tono, le manopole Bassi, Medi, Alti e Inclinazione. Ogni scheda dice cosa contiene ora.',
  'help.player.upNext':
    'In coda e Playlist, ciascuna con il suo numero, e il tempo che resta nella coda.',
  'help.player.songsName': 'I brani',
  'help.player.songs':
    'Cosa suona dopo. Fai clic su un brano per riprodurlo, trascinalo per spostarlo, o trascina qui dei file musicali per aggiungerli nel punto in cui li rilasci.',
  'help.player.openIn': 'Apre l’app completa su una delle sue pagine.',
  'help.player.theme':
    'La Luminosità del lettore, separata da quella dell’app completa; la Trasparenza su una scena, o la Tinta della finestra su uno stile standard; la Sfocatura e la Luce del giorno di una scena; e Colora l’icona, spenta all’inizio, per l’icona della barra delle applicazioni, quella dell’area di notifica e quella del suo menu nei colori della finestra.',
  'help.player.fold': 'Riduce il lettore a una riga.',
  'help.player.unfold':
    'Espande il lettore. Lo fa anche la freccia all’altra estremità.',
  'help.player.foldedPlaying': 'Riproduci o pausa.',
  'help.player.sourceName': 'Sorgente',
  'help.player.source':
    'Da dove arriva il brano: la Libreria, Media online, Karaoke, un altro computer o un altro programma di questo PC. Premerlo apre quella pagina nell’app completa.',
  'help.player.heart':
    'Aggiunge un brano della Libreria ai tuoi Preferiti, o lo toglie.',
  'help.player.soundFold':
    'Comprime i controlli del suono fino a questa riga, che tiene a portata di mano Il tuo EQ, Tono, il preset e l’interruttore, e li riapre.',
  'help.player.mode':
    'Apre la Modalità EQ: quanto forte agiscono il tuo EQ e le curve, il loro Q di banda, la fase e gli alti.',
  'help.player.save': 'Tiene In coda come una playlist a sé.',
  'help.player.queueFold':
    'Comprime In coda e Playlist fino alle loro schede, e l’immagine prende lo spazio.',
  'help.player.remove':
    'Toglie da In coda un brano che non è ancora stato riprodotto.',
  'help.player.output': 'Dove va il suono: l’uscita da cui riproduce Windows.',
  'help.player.engineName': 'Motore',
  'help.player.engine':
    'Quale motore dà forma al suono; resta acceso finché FluidEQ è attivo.',

  'help.requirements.title': 'Che cosa serve al tuo PC',
  'help.requirements.intro':
    'FluidEQ gira su qualsiasi PC Windows degli ultimi dieci anni. Due parti chiedono più delle altre: le scene disegnano sulla scheda grafica e il karaoke con IA scarica i suoi modelli la prima volta che lo usi.',
  'help.requirements.steps':
    'Controlla il tuo Windows: Windows 10 versione 1803 o successiva, oppure Windows 11, a 64 bit, 4 GB di memoria e circa 600 MB di disco. Per elaborare tutto ciò che il PC riproduce serve il motore FluidEQ o Equalizer APO, e Windows chiede il permesso una volta durante l’installazione.\nPer riprodurre le scene: qualsiasi scheda grafica o grafica integrata dal 2013 in poi. A 1080p la grafica integrata basta; per il 4K è meglio una scheda dedicata. Su un PC con due schede grafiche le scene si disegnano su quella veloce. Se la scheda è occupata, FluidEQ disegna la scena più piccola e lascia andare quelle che non stai guardando.\nProva il karaoke con IA: separare la voce scarica un modello da 713 MB la prima volta, quello dell’intonazione aggiunge circa 360 MB e la rimozione del rumore 11 MB. Con una scheda grafica con DirectX 12 un brano di quattro minuti si separa in circa mezzo minuto; con il solo processore servono circa quattro minuti. Tieni liberi 2 GB di memoria mentre lavora.\nPunta a questo se puoi: Windows 11, 8 GB di memoria, grafica dal 2018 in poi e 3 GB di disco liberi se usi le funzioni con IA.',
  'help.requirements.tip':
    'Tutto tranne i modelli di IA è nell’installatore, e quelli si scaricano solo al primo uso della funzione. Processi, nel menu delle azioni, mostra che cosa sta usando ogni parte di FluidEQ sulla tua macchina in questo momento. Trascina la linea alla fine del titolo di una colonna per cambiarne la larghezza; un doppio clic la ripristina.',
  'help.requirements.keywords':
    'requisiti di sistema, requisiti minimi, requisiti consigliati, specifiche tecniche, hardware, sistema operativo, compatibilità, GPU, scheda video, CPU, RAM, spazio su disco, consumo risorse, portatile, notebook, prestazioni, lento, lag, macOS, Linux',

  'help.engine.title': 'Il motore FluidEQ',
  'help.engine.intro':
    'FluidEQ elabora il suono con il proprio motore o con Equalizer APO. Il motore FluidEQ gira dentro il servizio audio di Windows dopo gli effetti della tua scheda audio, applica il tuo EQ e il rack DSP a tutto ciò che il PC riproduce e si fa da parte appena FluidEQ si chiude.',
  'help.engine.steps':
    'Apri il menu delle azioni (≡) e premi la scheda del motore in alto.\nScegli Motore FluidEQ e premi Applica. Windows chiede il permesso e l’audio si interrompe per qualche secondo mentre si riavvia.\nSe un’uscita mostra DISATT., premi Attiva nel suo avviso. Se un avviso dice che il motore non è in funzione, premi Riavvia l’audio di Windows.',
  'help.engine.tip':
    'Equalizer APO resta disponibile per i comandi personalizzati di APO, Peace e i plugin VST. Quando un aggiornamento porta un motore più recente, un avviso propone Aggiorna il motore audio. Uscire da FluidEQ dall’area di notifica spegne l’EQ su tutte le uscite.',
  'help.engine.keywords':
    'engine, equalizzatore di sistema, driver audio, globale, tutti i programmi, Spotify, Discord, browser, abilitare, attivare, amministratore, aggiornare motore',
  'help.engine.fluid':
    'Consigliato. Gli effetti della tua scheda audio continuano a funzionare, e l’EQ e il rack DSP arrivano a ogni app.',
  'help.engine.apo':
    'Esegue i comandi personalizzati di APO, Peace e i plugin VST. Il rack DSP resta legato alla riproduzione della Libreria.',
  'help.engine.apply':
    'Cambia il motore. Windows chiede il permesso una volta e l’audio si riavvia per qualche secondo.',
  'help.engine.nowName': 'Il motore attuale',
  'help.engine.now':
    'Quale motore suona ora il tuo audio; Applica resta spento finché non scegli l’altro.',

  'help.eq.title': 'Modella il suono con EQ',
  'help.eq.intro':
    'Il tuo EQ sono le bande che modelli tu. La frequenza sceglie dove agisce una banda, il guadagno fissa il rinforzo o il taglio, e Q la larghezza: più è alto, più è stretta. Sotto il grafico tre schede si dividono la pagina: Il tuo EQ, Preset e Tono, ognuna uno strato a sé. Inizia con modifiche piccole e ampie e confronta spesso. Una piccola luce accanto al nome di una scheda indica che quello strato sta cambiando il tuo suono ora.',
  'help.eq.steps':
    'Apri EQ → Bande. Il tuo EQ contiene le tue bande; Preset mette un suono pronto sotto di esse, e Nuovo preset ne crea uno tuo; Tono ha Taglio bassi, Taglio alti, Bassi, Medi, Alti e Inclinazione, disegnati come una linea a sé.\nTrascina il cursore di una banda, o il suo punto sul grafico, per rinforzare o tagliare; la curva segue il movimento. Fai clic sulla frequenza di una banda, o sul suo punto, per selezionarla. Ctrl+rotella su una banda ne cambia il Q. Due maniglie accanto al punto selezionato regolano la larghezza della sua banda, il suo Q, e un doppio clic la ripristina: ci sono senza tema, in Acciaio azzurrato e nei temi che le disegnano.\nTieni premuto Maiusc con una banda selezionata e accanto compare il suo popover: il filtro, le manopole Frequenza, Guadagno e Q, Attiva e il cestino. Maiusc+Tab e Maiusc+← → passano alla banda precedente o successiva; Esc o × lo chiudono.\nTutto funziona anche da tastiera: con Tab raggiungi un cursore, una manopola o un punto del grafico, e le frecce lo spostano; Pag su e Pag giù fanno passi più grandi.\nFai clic destro su una banda per ripristinarla, spegnerla, eliminarla (chiede una seconda pressione), aggiungere una banda accanto o scegliere Sinistro + destro: una banda per orecchio sulla stessa frequenza, con la curva dell’orecchio sinistro continua e quella del destro tratteggiata. Entrambe le orecchie le riunisce.\nSeleziona più bande con Ctrl o Maiusc, o trascina un riquadro intorno, per muoverle insieme; Ctrl+A sul grafico le seleziona tutte.\nSalva EQ conserva ciò che suona come un EQ salvato che puoi rimettere, aggiornare o gestire. Azzera porta ogni guadagno a 0 dB e conserva le bande; prima chiede.\nUn preset tuo (Preset → Nuovo preset) parte con la curva da un preset o piatta; ne modelli la curva e il rack nella pagina DSP, dove si apre sulla Curva sotto una barra viola con Salva preset e Scarta; con il DSP spento, la curva si apre direttamente nella scheda Preset, sotto la stessa barra. Scegli un altro preset o apri un’altra pagina e la curva non salvata resta, su una barra con Torna alla curva, Salva preset e Scarta, ed è ancora lì dopo la chiusura di FluidEQ. Il menu Condividi della sua scheda lo pubblica con Condividi con la community…, crea con Copia link di condivisione un link breve che lo apre su fluideq.com e in FluidEQ, e lo scrive come file o curva di Equalizer APO con Esporta…; Importa nella scheda Preset legge un post incollato, un link o un file. Un preset condiviso mostra le sue valutazioni nelle sue note, nella scheda Preset: Valuta gli dà da una a cinque stelle e qualche parola, e Segnala invia al creatore di FluidEQ uno che viola le regole.',
  'help.eq.tip':
    'Curve elenca cosa modella questa uscita oltre alle tue bande, ognuna con la sua intensità e la sua ×. Modalità gioco, accanto al nome del motore sopra il grafico, riduce il ritardo che aggiunge FluidEQ, per giochi e chiamate; i preset gaming la attivano. Mentre l’EQ è spento dal suo chip, le bande sono attenuate e non si possono cambiare per sbaglio; la scheda Tono funziona comunque.',
  'help.eq.keywords':
    'equalizzatore, equalizzazione, equalizzare, equalizer, parametrico, acuti, bass boost, aumentare bassi, alzare bassi, controllo toni, gain, peaking, shelving, low pass, high pass, regolare audio, migliorare audio, azzerare EQ, resettare EQ, latenza, etichette, etichette bande, etichette EQ, valori, tastiera, tasti freccia, frecce, accessibilità, lettore di schermo, screen reader, orecchio sinistro, orecchio destro, ogni orecchio, per orecchio, sinistro e destro, eq stereo, elimina banda, rimuovi banda, popover, maiusc, salva eq, eq salvati, il tuo eq, scheda preset, tono, nuovo preset, esporta, importa, inclinazione, tilt, caldo, più caldo, brillante, più brillante, equilibrio tonale',
  'help.eq.rowCaption': 'Le schede sotto il grafico, su Il tuo EQ',
  'help.eq.tabBands': 'Le tue bande, e quante sono.',
  'help.eq.tabPreset':
    'Il preset sotto le tue bande, e i preset tra cui scegliere: per genere, per uso e i tuoi.',
  'help.eq.tabTone':
    'Taglio bassi, Taglio alti, Bassi, Medi, Alti e Inclinazione: un tono rapido che lascia le bande come sono.',
  'help.eq.bandsCaption': 'Le tue bande',
  'help.eq.bandCaption': 'Il popover di una banda, finché tieni Maiusc',
  'help.eq.gameMode':
    'Riduce il ritardo aggiunto da FluidEQ, per giochi e chiamate. I preset Gaming la attivano.',
  'help.eq.layers':
    'Cos’altro modella questa uscita — un preset, una correzione cuffie, la correzione intelligente, una convoluzione — ognuno con intensità, interruttore e ×.',
  'help.eq.bandName': 'Una banda',
  'help.eq.band':
    'Trascina il cursore per rinforzare o tagliare, o spostalo con le frecce. Ctrl+rotella sopra ne cambia il Q.',
  'help.eq.caption':
    'Fai clic per selezionare la banda. Ctrl+clic o doppio clic la riporta alla frequenza della disposizione.',
  'help.eq.gainCaption': 'Il guadagno della banda, in dB.',
  'help.eq.scaleName': 'Scala in dB',
  'help.eq.scale':
    'Da +20 a −20 dB accanto ai cursori, con 0 dB segnato, come un mixer la stampa accanto ai fader.',
  'help.eq.stepName': 'Banda precedente e successiva',
  'help.eq.step':
    '‹ e › spostano il popover sulla banda sotto o sopra, come Maiusc+Tab e Tab al suo interno.',
  'help.eq.close':
    'Chiude il popover e lascia la banda selezionata. Rilasciare Maiusc fa lo stesso.',
  'help.eq.filter':
    'La sua forma: un picco, uno shelf, un notch o un filtro passa.',
  'help.eq.voicing':
    'Una catena già pronta per il suono, come Musica o un genere. Nessuno lascia solo le tue bande.',
  'help.eq.smart':
    'EQ automatico: il suono salvato di ogni brano, il suono del suo album dalla Libreria e, sopra, la Correzione intelligente.',
  'help.eq.clear':
    'Porta ogni guadagno a 0 dB e conserva le bande. Prima chiede.',
  'help.eq.loadEq':
    'L’EQ salvato attivo, per nome. Apre i tuoi EQ salvati per caricarne uno, riporta quello attivo a com’era salvato o li apre tutti per gestirli.',
  'help.eq.saveEq':
    'Salva le tue modifiche nell’EQ salvato attivo, con Annulla fino alla prossima modifica, o salva ciò che suona come un nuovo EQ.',
  'help.eq.mode':
    'Con quanta forza si applicano il tuo EQ e le curve, il Q delle bande, la fase, gli alti e lo smussamento; indica Normale finché non cambi qualcosa. Con la scheda Modalità EQ fissata, la porta in vista.',
  'help.eq.add':
    'Aggiunge una banda accanto a quella selezionata, con il Q delle bande già presenti.',
  'help.eq.layouts':
    'Quante bande: numeri di bande che partono tutte con un solo Q, i design di bande salvati e il ripristino della disposizione.',
  'help.eq.frequency': 'Dove agisce la banda, da 1 Hz a 20 kHz.',
  'help.eq.gain': 'Di quanto rinforza o taglia. Ctrl+clic la riporta a 0 dB.',
  'help.eq.q':
    'Quanto è larga: più alto è più stretta. Ctrl+clic la riporta al Q della disposizione.',
  'help.eq.delete':
    'Premi una volta per armarlo, di nuovo per eliminare la banda; la × accanto ti fa cambiare idea.',
  'help.eq.menuDelete':
    'Diventa rossa e chiede una seconda pressione prima di eliminare la banda.',
  'help.eq.ears':
    'Una banda per orecchio sulla stessa frequenza, da muovere separatamente; Entrambe le orecchie le riunisce.',
  'help.eq.menuCaption': 'Il menu contestuale di una banda',
  'help.eq.reset': 'Riporta il guadagno a 0 dB e il Q a 2.',
  'help.eq.disable': 'Toglie la banda dal suono e ne conserva le impostazioni.',
  'help.eq.addLeft':
    'Aggiunge una banda a metà strada verso la banda vicina più bassa.',
  'help.eq.addRight':
    'Aggiunge una banda a metà strada verso la banda vicina più alta.',
  'help.eq.presetCaption': 'La scheda Preset, su Genere',
  'help.eq.presetGroups':
    'I tuoi, dove c’è Nuovo preset, i tuoi Preferiti, i preset classici e ogni genere, ciascuno con quanti ne contiene.',
  'help.eq.presetPeople':
    'I preset che i membri condividono sul forum: In evidenza, quelli scelti dall’autore di FluidEQ, e Community, tutti, per Più apprezzati, Nuovi o Questa settimana. Provane uno prima di tenerlo.',
  'help.eq.presetTileName': 'Un preset',
  'help.eq.presetTile':
    'Premilo per ascoltarlo; quello in riproduzione è acceso. La sua curva corre lungo la base, la stella lo mette nei Preferiti e il suo menu ha Modifica una copia.',
  'help.eq.presetNotesName': 'Cosa fa',
  'help.eq.presetNotes':
    'Il preset sotto il puntatore, o quello in riproduzione: la sua curva, cosa fa il suo rack stadio per stadio e, per un genere, le sue note e i dischi in cui sentirlo.',
  'help.eq.presetSearch':
    'Trova un preset per nome in tutti i gruppi insieme, In evidenza e Community compresi.',
  'help.eq.presetNew':
    'Crea un preset tuo, partendo da uno di questi o da piatto.',
  'help.eq.toneCaption': 'La scheda Tono',
  'help.eq.toneDialsName': 'Bassi, Medi e Alti',
  'help.eq.toneDials':
    'Il basso, il centro e l’alto, come le manopole di un amplificatore hi-fi: shelf a 100 Hz e 10 kHz e una campana ampia a 1 kHz, fino a 16 dB in ogni verso. Ctrl+clic riporta una manopola a 0.',
  'help.eq.toneLineName': 'La linea del Tono',
  'help.eq.toneCurves':
    'Dove la linea del Tono si spegne e si riaccende, senza toccare le manopole.',
  'help.eq.toneReset':
    'Riporta a 0 tutte le manopole e i due tagli. Azzera, su Il tuo EQ, lascia il Tono com’è.',

  'help.eqmode.title': 'Modalità EQ e disposizioni delle bande',
  'help.eqmode.intro':
    'La modalità EQ cambia come viene modellato il suono, senza modificare nulla. È un pulsante tra gli strumenti di Il tuo EQ sotto il grafico, e fissata è la prima scheda del pannello del suono, accanto alle curve che cambia. Ha due schede: Il tuo EQ copre le bande, il Tono, i preset, il tipo di driver e la correzione intelligente; Correzioni copre le correzioni cuffie e le curve importate o personali. I design di bande conservano le frequenze e il Q di una disposizione che ti piace, pronti per ogni uscita.',
  'help.eqmode.steps':
    'Premi Modalità EQ tra gli strumenti di Il tuo EQ sotto il grafico. Se è fissata, la scheda appare nel pannello del suono; altrimenti si apre come menu sopra il grafico.\nScegli la scheda Il tuo EQ o Correzioni e prova un’Intensità o un Q di banda mentre suona la musica. Con il Motore FluidEQ scegli alti precisi o classici per ogni scheda, e fase minima o lineare dove una scheda la offre.\nIn Correzioni, lo smussamento delle curve può ammorbidire le curve campionate a 1/12 o 1/3 d’ottava; è spento finché non scegli. Ripristina riporta tutto a Normale e lo smussamento a spento.\nPreferisci un menu? Premi la puntina sulla scheda: la modalità EQ si apre allora come menu sopra il grafico, e la puntina in quel menu riporta la scheda.\nApri il pulsante del numero di bande tra gli strumenti di Il tuo EQ. Scegli 6, 10, 15, 20 o 31 bande, o premi Salva design… per dare un nome alla disposizione attuale.',
  'help.eqmode.tip':
    'Una nuova disposizione fa partire tutte le bande dallo stesso Q, e una banda che aggiungi prende il Q delle altre. Una disposizione salva solo frequenze e Q: caricarne una fa partire ogni banda da 0 dB. La fase lineare aggiunge ritardo e può risuonare prima dei transienti. Scegliere un layout integrato lo fa ripartire da zero: le sue frequenze e il suo Q, ogni banda a 0 dB e su entrambe le orecchie.',
  'help.eqmode.keywords':
    'numero di bande, quante bande, layout bande, equalizzatore grafico, smoothing, linear phase, alti, preciso, classico, intensità, fase lineare, fase minima, levigatura, Q costante, Q proporzionale, puntina, fissa, fissare, sblocca, rimetti nel menu, scheda, pannello laterale, menu, schede, il tuo EQ, correzioni, 1/12 di ottava',
  'help.eqmode.modeCaption': 'La scheda Modalità EQ',
  'help.eqmode.tabsName': 'Il tuo EQ e Correzioni',
  'help.eqmode.tabs': 'Due schede, ognuna con le sue impostazioni.',
  'help.eqmode.pin':
    'Rimette queste impostazioni in un menu sopra il grafico. La puntina del menu riporta la scheda.',
  'help.eqmode.strength': 'Normale, Studio ×1.5 o ×2. Ogni scheda ha la sua.',
  'help.eqmode.q':
    'Costante mantiene ogni Q; Proporzionale e Asimmetrico stringono le bande man mano che crescono. In Il tuo EQ modella solo le tue bande, mai un preset o una correzione.',
  'help.eqmode.treble':
    'Preciso suona come disegnato, Classico come in Equalizer APO. Solo con il motore FluidEQ.',
  'help.eqmode.reset':
    'Riporta tutto a Normale, e Levigatura curve a Disattivata.',
  'help.eqmode.designsCaption': 'Disposizioni delle bande',
  'help.eqmode.builtIn': 'Disposizioni standard da 6, 10, 15, 20 o 31 bande.',
  'help.eqmode.resetBands':
    'Riporta ogni banda alla frequenza e al Q della sua disposizione; i guadagni restano.',
  'help.eqmode.saved':
    'Un design salvato: premilo per caricarne frequenze e Q, ogni banda a 0 dB. Il cestino accanto lo elimina, dopo aver chiesto.',
  'help.eqmode.sampleDesign': 'Monitor da studio',
  'help.eqmode.save':
    'Dà un nome alle frequenze e al Q attuali come design, elencato in I miei design.',

  'help.games.title': 'Laboratorio gaming',
  'help.games.intro':
    'Dai a ogni gioco il suo suono. Un gioco parte da un profilo gaming fatto per lui e riceve una copia tutta sua: regoli la copia nel Laboratorio gaming e il profilo non cambia mai. Quando il gioco passa in primo piano, FluidEQ mette il suo suono e lo tiene finché chiudi il gioco, qualunque cosa apri nel frattempo con Alt+Tab. Poi torna il tuo suono per la musica.',
  'help.games.steps':
    'Apri il Laboratorio gaming nella barra del titolo e premi Aggiungi un gioco. Scegline uno dai tuoi launcher, un programma aperto ora, oppure cerca il suo programma. Parte dal profilo gaming suggerito per lui; scegline un altro nel suo elenco di profili gaming quando vuoi. L’elenco offre 32 profili per titoli specifici, tra cui Counter-Strike 2, Valorant e Fortnite, oltre a 9 tipi di gioco.\nPremi Provalo ora per mettere il suono del gioco. Scegli una parte a sinistra — il Filtro Gioco, la Curva o qualsiasi altro stadio, raggruppati come nella pagina DSP — e regolala proprio lì. Ogni modifica resta nella copia di questo gioco. Finché il suono del gioco è spento nessuna parte è segnata, e premerne una accende il suono e la apre.\nSalva come profilo tiene la copia come uno dei tuoi profili gaming per altri giochi, oppure aggiorna il tuo. Modifica apre uno dei tuoi, o una copia di un profilo pronto, sotto la stessa barra viola della copia di un preset, con Salva profilo e Scarta. Rinomina, su uno dei tuoi, rinomina il profilo stesso, Condividi lo condivide, e il menu inoltre riporta la copia al suo profilo o la elimina.\nApri Profili di gioco per quelli di FluidEQ, In evidenza (quelli scelti da FluidEQ) e Community (ciò che condividono i membri). Prova su mette un profilo condiviso sul gioco in corso, con una barra sopra il Laboratorio: Usa lo tiene come tuo, Smetti di provare rimette il gioco com’era. Condividi, su ciascuno dei tuoi, lo mostra nella Community, lo pubblica nel forum, copia un link o lo esporta in un file; Importa accetta un codice incollato o un file, e un link si apre nel Laboratorio gaming.\nAvvia il gioco. Una scheda sul desktop dice che il suo suono è attivo, e un’altra che il tuo suono per la musica è tornato quando lo chiudi. La notifica mostra il nome del profilo caricato e quello del profilo musicale quando viene ripristinato.',
  'help.games.tip':
    'Finché il suono di un gioco è attivo, la pagina DSP mostra il tuo rack per la musica in pausa con un pulsante per regolare il gioco, e l’elenco dei profili resta fermo, così niente di quello che fai lì può sovrascrivere il tuo profilo musicale con il suono del gioco. Il Filtro Gioco alza passi e ricariche deboli mentre accadono e porta avanti le voci.',
  'help.games.list':
    'I tuoi giochi stanno a sinistra e scorrono in modo indipendente. Trascina il bordo del pannello per cambiarne la larghezza. La puntina lo riduce alle icone dei giochi, che lo aprono sopra la pagina mentre il puntatore è sopra di esse; premi di nuovo la puntina per tenerlo aperto. Larghezza e stato ridotto vengono ricordati.',
  'help.games.keywords':
    'videogiochi, EQ per giochi, giocare, aggiungere gioco, profilo gioco, cambio automatico, sparatutto, FPS, competitivo, passi dei nemici, sentire i passi, game mode, game filter, dialogue, voices, ambience, environment, hooves, laboratorio gaming, gaming lab, profilo gaming, copia, share, sharing, community, featured, copy link, import, export, try, gaming presets',
  'help.games.switch':
    'Lascia che un gioco in primo piano metta il suo suono. Spento, i tuoi giochi tengono il tuo suono per la musica.',
  'help.games.add':
    'Aggiunge un gioco da Steam, Epic, EA, GOG, Ubisoft, Battle.net o Xbox, oppure qualsiasi programma aperto ora. Sono esclusi FluidEQ, Esplora file, i processi di sistema e dei launcher conosciuti e i programmi di installazione dei componenti condivisi.',
  'help.games.gameName': 'Un gioco',
  'help.games.game':
    'Un gioco. Quello aperto è evidenziato, e un punto alla fine significa che è in primo piano ora. Il suo suggerimento indica il profilo da cui è partito il suo suono e se l’hai regolato.',
  'help.games.profile':
    'Il profilo gaming da cui parte la copia di questo gioco. Sceglierne un altro dà al gioco una copia nuova di quello.',
  'help.games.save':
    'Salva la copia come nuovo profilo o aggiorna uno dei tuoi; modifica uno dei tuoi, o una copia di uno pronto, sotto la barra viola; rinomina, condivide, riporta la copia al profilo o la elimina. Un profilo pronto non cambia mai.',
  'help.games.try':
    'Mette adesso il suono del gioco, così senti quello che regoli. Finché è attivo, qui c’è Togli, che riporta il tuo suono per la musica.',
  'help.games.statusName': 'Cosa è stato regolato',
  'help.games.status':
    'Quali parti di questa copia sono diverse dal suo profilo.',
  'help.games.railName': 'Le sue parti',
  'help.games.rail':
    'Ogni parte del suono del gioco, ognuna regolata nel proprio editor accanto all’elenco. Regolato indica cosa si è allontanato dal profilo.',

  'help.headphones.title': 'Correzione delle cuffie e importazione',
  'help.headphones.intro':
    'La correzione compensa un modello misurato e si combina con le tue bande e i tuoi preset. Verifica il modello esatto e l’autore della misura.',
  'help.headphones.steps':
    'Apri EQ → Correzioni cuffie. Si apre su Le mie curve, il tuo elenco; la scheda Libreria OPRA accanto contiene correzioni misurate per migliaia di modelli di cuffie. Cerca il tuo modello esatto e scegli la voce corrispondente.\nPer testo EQ da un altro strumento, usa Importa impostazioni EQ nel menu delle azioni. Controlla le bande e la curva lette prima di applicare.\nPer Squiglink, premi Importa da Squiglink in Le mie curve, incolla la sua esportazione e controlla l’anteprima dal vivo della curva; poi usala come curva o come EQ modificabile.\nAggiungi curva accetta un’esportazione Squiglink, un file .txt, il tuo EQ così com’è o una scelta OPRA, e chiede per quali orecchie è: entrambe, la sinistra o la destra. Ogni curva ha Applica come curva e Applica come EQ; Applica come EQ sostituisce solo le bande di quelle orecchie, dopo aver chiesto.\nIl menu di una curva (≡) la rinomina, ne modifica le bande, la duplica, la copia come testo o la elimina. Esporta elenco e Importa elenco portano l’intero elenco su un altro computer.',
  'help.headphones.tip':
    'Un’anteprima segnata come Non applicata non cambia il suono. Evita di sommare per errore due correzioni complete per le stesse cuffie.',
  'help.headphones.keywords':
    'AutoEq, auricolari, cuffiette, IEM, in-ear, profilo cuffie, equalizzazione cuffie, importare EQ, calibrazione, Harman, curva target, misurazioni, risposta in frequenza, Crinacle, oratory1990, orecchio sinistro, orecchio destro, un orecchio, le mie curve, curve salvate, elenco di curve, esporta elenco, importa elenco',
  'help.headphones.tabsName': 'Le mie curve e OPRA',
  'help.headphones.tabs':
    'Le tue curve, con quante ne tieni, e la libreria OPRA di correzioni cuffie misurate.',
  'help.headphones.libraryName': 'Aggiornamenti OPRA',
  'help.headphones.library':
    'Se la libreria OPRA è aggiornata e quanti modelli contiene; se ne esce una più nuova, Aggiorna il database la scarica.',
  'help.headphones.add':
    'Un’esportazione Squiglink, un file .txt, il tuo EQ così com’è o una scelta OPRA, per entrambe le orecchie o una. Importa da Squiglink, accanto, incolla direttamente da Squiglink; Importa elenco ed Esporta elenco portano l’intero elenco.',
  'help.headphones.searchName': 'Ricerca e ordine',
  'help.headphones.search':
    'Trova una curva per nome; Recenti e A–Z accanto ordinano l’elenco.',
  'help.headphones.applyEq':
    'Applica come curva la suona come strato di correzione e conserva le bande; Applica come EQ la mette invece nelle tue bande (solo per le orecchie per cui è stata salvata), dopo aver chiesto.',
  'help.headphones.moreName': 'Menu di una curva',
  'help.headphones.more':
    'Rinomina, modifica le bande, duplica, copia come testo o elimina.',

  'help.convolution.title': 'Usa una risposta all’impulso',
  'help.convolution.intro':
    'Convoluzione applica un impulso WAV come livello separato. Cerca nel catalogo AutoEq o importa un WAV; le bande parametriche restano indipendenti.',
  'help.convolution.steps':
    'Apri EQ → Convoluzione e cerca per modello o autore della misura.\nControlla la fonte, poi usa Scarica e applica: il download corrisponde alla frequenza della tua uscita. Usa Importa un WAV per un file che hai già.\nAscolta con il livello di convoluzione acceso e spento in Curve.',
  'help.convolution.tip':
    'Il motore FluidEQ converte da solo qualsiasi frequenza dell’impulso. Equalizer APO richiede un WAV importato alla frequenza dell’uscita. Il catalogo richiede una connessione per scaricare; questa guida no.',
  'help.convolution.keywords':
    'IR, risposta impulsiva, caricare IR, convolver, FIR, room correction, correzione acustica, REW, frequenza di campionamento, sample rate',
  'help.convolution.import':
    'Applica un WAV che hai già, a qualsiasi frequenza con il Motore FluidEQ.',
  'help.convolution.applied':
    'L’impulso che questa uscita suona ora. Rimuovi lo toglie.',
  'help.convolution.search':
    'Cerca nel catalogo di AutoEq per modello o autore della misura.',
  'help.convolution.resultName': 'Un risultato',
  'help.convolution.result':
    'Il modello, chi l’ha misurato, e la fase e la frequenza dell’impulso. Origine apre dove è stato pubblicato.',
  'help.convolution.apply':
    'Scarica l’impulso alla frequenza della tua uscita e lo applica. Applicato indica quello in uso.',

  'help.profiles.title': 'Dispositivi, profili e seconda uscita',
  'help.profiles.intro':
    'Ogni uscita ha il suo suono: EQ, preset, Tono, tagli, rack DSP, Stanza e livellamento vengono salvati con lei e tornano appena passi a quell’uscita. Profili conserva altri suoni per la stessa uscita. Seconda uscita suona su un altro dispositivo nello stesso momento, con un suono e un livello tutti suoi.',
  'help.profiles.steps':
    'Verifica l’uscita in cima alla scheda Uscita prima di modificare; per le cuffie Bluetooth, lì accanto c’è la batteria. Nuovo profilo conserva un suono; Aggiorna salva le modifiche e Ripristina recupera le impostazioni salvate.\nIl suono proprio di ogni brano ora è in EQ automatico, nella pagina EQ: un brano mantiene il suo preset, il Tono e l’EQ su ogni uscita, e la Libreria ne imposta uno per un album.\nApri Seconda uscita, attiva un dispositivo e imposta il livello. Scegli il suo profilo subito sotto, oppure premi Modifica suono per cambiarne il suono nella pagina EQ senza cambiare l’uscita principale; Fine o Modifica uscita principale ti riportano indietro.\nOgni seconda uscita tiene il tempo da sola e mostra il suo ritardo in millisecondi; con Condividi audio, il suono di un altro computer mostra il proprio ritardo, rete compresa.\nCon il FluidEQ Engine, Effetti propri di questa uscita elenca ciò che il produttore della cuffia o della scheda audio fa girare su di essa accanto a FluidEQ. Spegnilo per sentire solo FluidEQ e riaccendilo per rimettere tutto esattamente com’era; Windows chiede il permesso in entrambi i sensi. Ciò che suona dentro il dispositivo o nell’app del suo produttore è fuori dalla portata di qualsiasi interruttore di Windows: spegnilo in quell’app. L’audio spaziale di Windows, quando è attivo, compare sotto con il suo nome, e solo la pagina Audio di Windows lo spegne.\nIl profilo di una seconda uscita si rinomina con la matita accanto, dove lo scegli.',
  'help.profiles.tip':
    'Con il motore FluidEQ una seconda uscita suona direttamente dal motore, e l’uscita principale non la aspetta mai. EQ automatico parte spento. Nella pagina EQ, la puntina nel menu Modalità EQ tiene la sua scheda in cima a questo pannello, accanto al grafico. Una seconda uscita suona da quando FluidEQ si avvia, con la sua finestra aperta o no.',
  'help.profiles.keywords':
    'casse, speaker, cambiare dispositivo, creare profilo, due uscite, uscite multiple, Bluetooth, sync, ritardo, sfasato, DAC, salvare impostazioni, uscita, dispositivo, seconda uscita, duplicare, latenza, per dispositivo, per uscita, ogni uscita, suono proprio, batteria, modifica suono, modifica uscita principale, own effects, maker effects, thx, nahimic, audio enhancements, spatial sound, windows sonic, dolby atmos, dts headphone:x',
  'help.profiles.list':
    'I suoni che hai salvato. Il contrassegno indica quello che usa questa uscita; premine un altro per cambiare. La matita di un profilo lo rinomina e il cestino lo elimina, dopo aver chiesto.',
  'help.profiles.update':
    'Salva le tue modifiche nel profilo che stai usando. Ripristina, lì accanto, riporta il profilo com’era quando l’hai salvato l’ultima volta.',
  'help.profiles.new': 'Crea un nuovo profilo dall’EQ che hai adesso.',
  'help.profiles.output':
    'L’uscita con cui stai ascoltando, con il profilo che riproduce e la batteria per le cuffie Bluetooth. DISATT. significa che il tuo EQ non la raggiunge; ATTIVO, che Windows sta riproducendo attraverso di essa.',
  'help.profiles.onePlayer':
    'Avviare qualcosa in FluidEQ mette in pausa ciò che suona altrove sul PC, e viceversa. All’inizio è spento.',
  'help.profiles.outputs':
    'Le tue altre uscite. Attivane una per sentire il suono anche lì, con il suo suono, il suo livello e il suo ritardo in millisecondi. Modifica suono ne cambia il suono nella pagina EQ senza cambiare l’uscita principale.',
  'help.profiles.driver':
    'Un punto di partenza delicato per ciò con cui ascolti — cuffie, auricolari, dimensione o materiale del driver. Lascialo su Nessuna compensazione se il suono è già giusto.',
  'help.profiles.own':
    'Ciò che il produttore dell’uscita e Windows fanno girare su di essa accanto al FluidEQ Engine, ciascuno con il suo nome. L’interruttore li spegne tutti o li rimette esattamente com’erano, con il permesso di Windows in entrambi i sensi.',
  'help.profiles.spatial':
    'L’audio spaziale di Windows su questa uscita, con il suo nome. Suona accanto a FluidEQ, e solo la pagina Audio di Windows lo spegne.',
  'help.profiles.sampleHeadset': 'Cuffie (audio USB)',
  'help.profiles.sampleSpeakers': 'Altoparlanti (Realtek Audio)',
  'help.profiles.sampleMusic': 'Musica',
  'help.profiles.sampleMovies': 'Film',
  'help.profiles.sampleNight': 'A tarda notte',

  'help.config.title': 'Controlla e salva una catena',
  'help.config.intro':
    'EQ → Config mostra ciò che il motore audio ha realmente su disco. Schede uscita e albero delle inclusioni mostrano dispositivi e livelli. Esporta una catena prima di grandi esperimenti o quando sposti una configurazione.',
  'help.config.steps':
    'Apri EQ → Config, scegli l’uscita e controlla stato e livelli.\nUsa Esporta catena per salvare un file .fluideq.\nPer ripristinarlo, scegli prima l’uscita giusta, usa Importa catena e controlla il risultato.',
  'help.config.tip':
    'I file generati vengono riscritti quando cambiano le loro impostazioni; metti le righe manuali permanenti nel file personalizzato dell’uscita. Il motore FluidEQ ne legge le righe Filter, Preamp, GraphicEQ e Convolution; gli altri comandi APO e i plugin richiedono Equalizer APO.',
  'help.config.keywords':
    'backup, copia di sicurezza, esportare, importare, trasferire impostazioni, impostazioni avanzate, config.txt, include',
  'help.config.statusName': 'Se è applicata',
  'help.config.status':
    'Se il motore sta leggendo questa configurazione, detto prima di tutto.',
  'help.config.outputsName': 'Uscite',
  'help.config.outputs':
    'Ogni uscita della configurazione, con il suo profilo e quanti filtri applica; In riproduzione indica quella che ascolti. Premine una per vederne la catena.',
  'help.config.transferName': 'Esporta e importa',
  'help.config.transfer':
    'Esporta catena salva la catena di questa uscita come file .fluideq; Importa catena ne riporta una sull’uscita che stai ascoltando.',
  'help.config.treeName': 'I file della catena',
  'help.config.tree':
    'Il file dell’uscita e sotto il file di ogni strato, nell’ordine in cui il motore li legge, con ciò che contiene ciascuno.',
  'help.config.customName': 'Il tuo file',
  'help.config.custom':
    'L’unico file che FluidEQ non riscrive mai: metti qui con Modifica le tue righe durature.',
  'help.config.reload': 'Rilegge la configurazione dal disco.',

  'help.dsp.title': 'Esplora il rack DSP',
  'help.dsp.intro':
    'Il rack DSP è una catena di stadi da studio. Con il motore FluidEQ elabora tutto ciò che il PC riproduce; con Equalizer APO elabora le tracce audio della Libreria. Resta spento mentre FluidEQ è spento.',
  'help.dsp.steps':
    'Apri DSP e scegli una catena in Catena intera, in alto: imposta tutti gli stadi insieme. Info apre le note di una catena di genere, con esempi da ascoltare su YouTube.\nPremi uno stadio nella barra per aprirlo e accendilo con il suo interruttore; spento, esce dalla catena e non aggiunge ritardo, e il cambio passa in dissolvenza senza salti. Il suo selettore di preset imposta solo quello stadio, e Salva accanto tiene solo quello stadio. La sua riga dice quanto ritardo aggiunge, se ne aggiunge.\nIl Normalizer sta fuori dalle catene: scegliere una catena non lo cambia mai.\nConfronta con lo stadio spento a un volume simile. Isola, dove uno stadio lo ha, suona solo ciò che quello stadio cambia. Ctrl+clic su una manopola la riporta al suo valore.\nSalva tiene il rack e la Curva come una catena tua, senza Normalizzatore, Master né Dissolvenza incrociata; Esporta e Importa lo portano su un altro computer, e Ripristina riporta la catena com’era.\nTutti i canali applica il rack a ogni canale di un’uscita surround; l’interruttore accanto accende o spegne tutto il rack, e con esso la Curva del preset.\nDynamics, De-esser, Denoise, l’EQ a manopole, la Stanza e Crossfade hanno capitoli propri. Il filtro di gioco è nel Gaming Lab; mentre suona il suono proprio di un gioco, questa pagina riposa così niente qui lo sovrascrive.\nLa Curva, il primo filtro, è il suono del preset: trascina i suoi punti, usa Aggiungi banda, Parti da un’altra curva o regola la sua Intensità. Un punto nella barra laterale segna ogni stadio cambiato da quando è stata scelta la catena. Il Normalizzatore, la Dissolvenza incrociata e il Master restano come li hai impostati, anche mentre un brano o un album presta il proprio rack.',
  'help.dsp.tip':
    'Un suono più forte spesso sembra migliore solo perché è più forte, quindi confronta a parità di livello. Ctrl+click su una manopola la riporta al valore predefinito.',
  'help.dsp.keywords':
    'effetti, FX, limiter, limitatore, loudness, normalizzazione volume, normalizzare, livellamento, volume costante, enhancer, allargamento stereo, stereo widener, sub bass, subarmoniche, transienti, mastering, crossfade, gapless, aumentare volume, alzare volume, amplificatore di volume, de-esser, sibilanti, sibilanza, s tagliente, voce, podcast, profili, salva profilo, passi, sentire i passi, footsteps, gaming, audio di gioco, ricariche, equalizzazione del volume, game, game filter, dialogue, voice clarity, voices forward, ambience, environment, rain, wind, hooves, horses, headset, delay, latency, lag, ritardo, latenza, ritardo di elaborazione',
  'help.dsp.normalizer':
    'Uniforma il livello della sorgente prima di ogni effetto: Loudness, True Peak o spento. Scegliere una catena non lo cambia mai.',
  'help.dsp.denoise':
    'Ripara fruscio, ronzio e click. Il pulitore vocale neurale funziona sui brani della Libreria.',
  'help.dsp.exciter': 'Aggiunge armoniche per corpo e aria.',
  'help.dsp.bassForge':
    'Aggiunge un’ottava reale sotto il basso, o le sue armoniche per gli altoparlanti piccoli.',
  'help.dsp.equaliser': 'Quindici bande parametriche, a fase minima o lineare.',
  'help.dsp.knobEq':
    'Bassi, medi e alti su manopole, con Trama per il colore analogico.',
  'help.dsp.bassPunch': 'Modella attacco, sostegno e fioritura dei bassi.',
  'help.dsp.dimension':
    'Allarga l’immagine stereo senza cambiare la somma mono.',
  'help.dsp.room':
    'Surround in cuffia: ogni canale diventa un diffusore in una stanza intorno a te.',
  'help.dsp.maximizer':
    'Alza il livello senza lasciare che i picchi superino il tetto.',
  'help.dsp.master':
    'Livello finale, obiettivo di sonorità e protezione dei picchi.',
  'help.dsp.curve':
    'Il timbro di un preset o di un gioco, suonato sopra il tuo EQ. Trascina un punto per cambiarlo.',
  'help.dsp.crossfade': 'Fonde un brano della Libreria con il successivo.',
  'help.dsp.presets':
    'Catene pronte per musica, generi, dispositivi e riparazioni. Sceglierne una imposta tutti gli stadi insieme.',
  'help.dsp.chainActionsName': 'Azioni della catena',
  'help.dsp.chainActions':
    'Ripristina riporta la catena; Salva tiene il rack come una catena tua; Esporta e Importa lo portano su un altro computer. Aggiorna compare finché uno dei tuoi preset suona modificato, e vi mette il suono che sta suonando; i preset di FluidEQ non vengono mai cambiati.',
  'help.dsp.switchesName': 'Interruttori del rack',
  'help.dsp.switches':
    'Tutti i canali applica il rack a ogni canale di un’uscita surround, o solo alla coppia frontale; Acceso accende tutto il rack.',
  'help.dsp.stagePresetName': 'Preset dello stadio',
  'help.dsp.stagePreset':
    'I preset propri dello stadio aperto, con le sue frecce, Ripristina e Salva, che riguardano solo questo stadio.',
  'help.dsp.tune':
    'Una chat che misura un riferimento che nomini e mette una bozza del rack da ascoltare. Ha un capitolo tutto suo.',

  'help.room.title': 'La Stanza: surround in cuffia',
  'help.room.intro':
    'La Stanza trasforma le cuffie in una sala d’ascolto. Ogni canale del suono diventa un diffusore intorno alla tua testa, reso attraverso una testa misurata e le riflessioni di una stanza che modelli tu stesso, così un film sta davanti a te e un gioco ti circonda. Richiede il motore FluidEQ e le cuffie; sui diffusori non serve a nulla.',
  'help.room.steps':
    'Apri DSP, scegli Stanza nella barra e accendila. Lo stereo diventa due diffusori davanti a te; un film 5.1 cinque e il sub; un gioco 7.1 l’anello intero. La riga sotto i preset dice quale.\nScegli una stanza in Preset della stanza — prima quelle registrate, poi quelle in evidenza, le classiche e le tue — oppure gira tu Spazio, Ambiente e Distanza e trascina un diffusore lungo l’anello. I diffusori che il flusso in riproduzione non raggiunge sono disegnati addormentati.\nUna stanza registrata è una stanza vera, misurata con un microfono in ogni orecchio: dimensione, pareti e posto dei diffusori sono quelli della registrazione, e Spazio, Ambiente, Lunghezza della coda e Tono della coda la modellano ancora. In fondo all’elenco, Libreria di stanze dice dove si trova ciascuna e chi l’ha registrata, e Le mie stanze apre le tue: file WAV, una cartella che li contiene, un file di HeSuVi o Impulcifer, o una configurazione di Equalizer APO.\nPremi un diffusore: il riquadro accanto al disegno diventa suo, con angolo, distanza, livello e Muto o Solo.\nIn La tua testa, premi Avvia la prova d’ascolto e rispondi a cinque brevi coppie: la stanza prende la testa che mette i suoni davanti a te. Piccola, Media e Grande si scelgono anche a mano.\nSalva con un nome una stanza che ti piace; una stanza salvata torna con un clic e non cambia mai la tua testa.',
  'help.room.tip':
    "Giochi e film inviano i loro canali surround solo a un'uscita che Windows crede abbia altrettanti altoparlanti: quando il driver lo accetta, il pannello di uscita offre un tocco per passare a 7.1.",
  'help.room.keywords':
    'surround virtuale, simulazione surround, audio spaziale, immersivo, 3D, binaurale, HRTF, virtualizzatore, riverbero, eco, soundstage, crossfeed, room, stanze registrate, stanza vera, risposta all’impulso, BRIR, HeSuVi, Impulcifer',
  'help.room.picker':
    'Le stanze da cui partire, raggruppate come i preset di ogni altro stadio; Personalizzato appena ne modelli una.',
  'help.room.picture':
    "La stanza vista dall'alto: pareti che sbiadiscono assorbendo, gli altoparlanti sul loro anello, la testa al centro. È tutto disegnato in un'unica scala, quindi un altoparlante più lontano di quanto la stanza sia larga viene disegnato fuori dalle sue pareti. Trascinane uno e il suo gemello lo segue; tieni Maiusc per spostarlo da solo.",
  'help.room.speaker':
    'Tocca un altoparlante nella stanza e questo riquadro diventa il suo: il suo angolo come numero, la sua distanza, il suo livello, e Muto o Solo per ascoltarlo da solo.',
  'help.room.speakerName': "L'altoparlante scelto",
  'help.room.dials':
    'Quanto senti delle pareti, la coda morbida che le segue e quanto sono lontani gli altoparlanti. Dimensione, Pareti e la lunghezza e il tono della coda sono in Carattere della stanza, qui sotto.',
  'help.room.head':
    'La testa misurata con cui la stanza suona — piccola, media o grande — e la prova d’ascolto che la sceglie per le tue orecchie.',
  'help.room.bass':
    'Manda i bassi dei diffusori al sub o li tiene a gamma intera, al crossover che scegli, e regola i livelli del centrale e del sub.',
  'help.room.stereo':
    'Solo per una sorgente stereo: tenerla come palco frontale, o riempire la stanza intorno a te quanto scegli.',
  'help.room.saved':
    'Dai un nome alla stanza così com’è; torna con una pressione.',
  'help.room.liveName': 'Cosa sta facendo la stanza',
  'help.room.live':
    'Letto dal motore: quali diffusori il flusso in riproduzione raggiunge, o perché la stanza è ferma.',

  'help.denoise.title': 'Riduzione del rumore e analisi',
  'help.denoise.intro':
    'Riduzione del rumore attenua fruscio, ronzio di rete e click. Con il motore FluidEQ lavora dal vivo su qualsiasi cosa il PC riproduca; il pulitore vocale neurale e il rumore di fondo analizzato sono per i brani della Libreria. Una riduzione più forte non è automaticamente migliore.',
  'help.denoise.steps':
    'Riproduci qualcosa con il rumore che vuoi ridurre e seleziona Riduzione del rumore in DSP.\nAttiva Fruscio, Ronzio o Click con un’impostazione leggera e ascolta i passaggi quieti e i dettagli musicali.\nAumenta gradualmente la riduzione, poi disattiva lo stadio per verificare che il miglioramento valga l’eventuale perdita di dettaglio.\nPer i file di Libreria, attendi l’analisi prima di confrontare il rumore misurato o la pulizia neurale della voce. L’audio di sistema usa riduzione di fruscio, ronzio e clic; la pulizia neurale è riservata a Libreria.',
  'help.denoise.tip':
    'Ascolta se i dettagli si ammorbidiscono o se compaiono suoni acquosi o effetti di pompaggio. Non serve a pulire il microfono. Se non senti differenze, verifica che rack e stadio siano entrambi attivi.',
  'help.denoise.keywords':
    'rimuovere rumore, rimozione rumore, eliminare rumore, togliere rumore, pulire audio, pulizia audio, denoise, noise reduction, soffio, brusio, interferenze, crepitio, vinile, restauro, vecchie registrazioni',
  'help.denoise.preset':
    'Punti di partenza per una pulizia delicata o intensa, fruscio, ronzio, click, vinile, nastro o un podcast. Salva tiene i tuoi.',
  'help.denoise.isolate':
    'Suona solo ciò che Denoise toglie, per controllare che non porti via niente che vuoi tenere.',
  'help.denoise.graphName': 'Immagine del rumore',
  'help.denoise.graph':
    'Il suono contro il suo rumore di fondo, con la riduzione del fruscio, il ronzio e i click riparati disegnati mentre accadono.',
  'help.denoise.analysis':
    'Su un brano della Libreria: il rumore di fondo, il ronzio e i click al minuto, misurati dal file stesso. Rianalizza misura di nuovo.',
  'help.denoise.hiss':
    'Abbassa il fruscio costante sotto la musica. Il limite di riduzione ne lascia un po’, così quello che resta non gorgoglia.',
  'help.denoise.hum':
    'Toglie il ronzio di rete e le sue armoniche. Auto prende 50 o 60 Hz da ciò che l’analisi ha trovato.',
  'help.denoise.clicks':
    'Trova e ricuce click e crepitii brevi; ciò che è più lungo resta, così la batteria sopravvive.',
  'help.denoise.voice':
    'Il pulitore neurale della voce, per la riproduzione dalla Libreria. Il suo modello si scarica la prima volta che lo usi.',
  'help.denoise.liveName': 'Cosa sta facendo',
  'help.denoise.live':
    'Quanto sta riducendo ora, i click riparati e ogni momento in cui il pulitore della voce è rimasto indietro.',

  'help.graph.title': 'Il grafico e i suoi controlli',
  'help.graph.intro':
    'Il grafico di risposta disegna le curve dell’EQ sul suono dal vivo. Le sue opzioni riposano fuori vista e tornano sotto il puntatore: la legenda in un angolo e, in fondo, la galleria dei look, quello sul grafico al centro con i suoi interruttori, Visualizza e lo schermo intero, il precedente e il successivo ai lati. Ciò che offre la galleria cambia con il look: uno stile standard o una scena.',
  'help.graph.steps':
    'Fai clic sul nome dell’aspetto per scegliere uno stile o una scena. Le frecce accanto, Spazio e Ctrl+Spazio li scorrono.\nApri Vista per ciò che il grafico disegna — ogni disegno ha il suo interruttore, anche ogni curva —, l’intervallo di frequenze, l’altezza e la posizione dell’onda e Come viene disegnato: la frequenza dei fotogrammi (tutti quelli che offre lo schermo, o 60, 30 o 15, fissa a 60 a batteria) e la Qualità: Automatica, Bilanciata o Piena. Gli stili standard tengono le loro scelte, separate dalle scene.\nI controlli di una scena — ciò che il suo autore ti ha lasciato da regolare —, i suoi colori e quelli della finestra sono in Modifica aspetto, accanto al nome; Usa la sua onda originale, in Vista, riporta l’onda all’altezza e alla posizione scelte da quell’autore.\nFai doppio clic sul grafico perché riempia lo schermo, e di nuovo per tornare. A schermo intero il bordo superiore della finestra porta l’intestazione e quello inferiore i controlli di riproduzione; un clic li mette via.\nTasti: Ctrl+F schermo intero, Esc indietro, Ctrl+G la griglia, Ctrl+W e Ctrl+S passano tra Solo onda, Onda con curve e Solo curve, Ctrl+I il verso dell’onda, Ctrl+A tutte le bande. Sul punto di una banda, trascina per spostarla, usa le frecce per regolarla e il clic destro per il suo menu; Ctrl+rotellina cambia il Q di un punto selezionato.\nPremi il nome di una curva nella legenda del grafico per nascondere o mostrare il suo disegno. Il suono non cambia. Togli o cambia il livello in Curve quando vuoi cambiare ciò che senti.\nSotto ogni pagina tranne EQ il grafico condivide un riquadro con la pagina, con delle schede in alto: Grafico, poi Il tuo EQ, Preset e Tono, quelle della pagina EQ. Ognuna si apre al posto del grafico, così le tue bande, un preset o il Tono sono a portata di mano senza lasciare la pagina, e ogni pagina ricorda la sua scheda.',
  'help.graph.tip': 'Tutto qui cambia solo il disegno, mai il suono.',
  'help.graph.keywords':
    'analizzatore di spettro, analyzer, RTA, FPS, frame rate, frequenza di aggiornamento, waveform, fullscreen, scorciatoie, scorciatoie da tastiera, doppio clic, espansa, grafico, spettro, curva, schermo intero, fotogrammi, onda, griglia, vista, etichette, etichette bande, etichette EQ, tastiera, tasti freccia, grafica, risoluzione, bordi lisci, levigatura, anti-aliasing, galleria, legenda, intervallo di frequenze, inclinazione dell’analizzatore, schede, il tuo eq, preset, tono, eq in ogni pagina',
  'help.graph.stripCaption': 'Con uno stile standard',
  'help.graph.legend':
    'Il nome di ogni curva disegnata, e Uscita dal vivo per l’onda. Premine uno per nascondere o mostrare il suo disegno; il suono resta uguale.',
  'help.graph.previous': 'Torna all’aspetto precedente.',
  'help.graph.picker': 'Apre tutti gli stili e le scene.',
  'help.graph.placeName': 'Posto nella sequenza',
  'help.graph.place': 'Dove sta questo look tra quelli che le frecce scorrono.',
  'help.graph.next': 'Passa all’aspetto successivo.',
  'help.graph.auto': 'Cambia aspetto a intervalli da 10 secondi a 2 minuti.',
  'help.graph.colouring':
    'Colora lo stile: Auto, Uniforme, Frequenza, Livello o Calore.',
  'help.graph.newLook':
    'Cambia colori, movimento e picchi di questo stile. Salva cambia lo stile, Salva copia ne fa uno tuo e Ripristina originale rimette quello di FluidEQ.',
  'help.graph.gridName': 'Griglia',
  'help.graph.grid': 'Mostra o nasconde griglia e scale.',
  'help.graph.hintName': 'Come modificare sul grafico',
  'help.graph.hint':
    'Passaci sopra per i gesti: trascina un punto, Ctrl o Maiusc per selezionare, Ctrl+rotella per il Q, Ctrl+trascina sposta un gruppo a campana.',
  'help.graph.viewName': 'Vista',
  'help.graph.view':
    'Cosa disegna il grafico e come: ogni curva, le etichette, la legenda, l’onda, la griglia, l’intervallo di frequenze e il misuratore.',
  'help.graph.plusCaption': 'Con una scena',
  'help.graph.creditName': 'La scena e chi l’ha creata',
  'help.graph.credit':
    'Quale scena è in riproduzione e chi l’ha creata. Premila per scegliere un altro stile o un’altra scena.',
  'help.graph.likeName': 'Mi piace',
  'help.graph.like':
    'Mette mi piace alla scena in riproduzione e dà punti a chi l’ha creata. Su una scena tua mostra quanti mi piace ha.',
  'help.graph.editLook':
    'Quello che questa scena ti lascia cambiare: i controlli, i colori, come risponde alla musica e i colori della finestra.',
  'help.graph.lighting': 'Illumina i tuoi dispositivi RGB con questa scena.',
  'help.graph.viewCaption': 'Il menu Vista',
  'help.graph.fullscreen': 'Il grafico riempie lo schermo.',
  'help.graph.curves':
    'Un interruttore per ogni curva che il grafico disegna, nell’ordine in cui si applicano. Ctrl+W passa per Solo onda, Onda con curve e Solo curve; Ctrl+S torna indietro.',
  'help.graph.labels':
    'Frequenza, Q e guadagno di ogni banda sopra il suo punto.',
  'help.graph.wave':
    'L’onda dal vivo di ciò che ascolti, disegnata nel look che hai scelto.',
  'help.graph.range':
    'Quanto spettro copre il grafico: 10 Hz–20 kHz all’inizio, 20 Hz–20 kHz, 10 Hz–30 kHz, o 20 Hz–16 kHz, dove le registrazioni hanno suono. Senza griglia copre 20 Hz–16 kHz.',
  'help.graph.slope':
    'Inclina l’analizzatore, e lo spettro che sente ogni scena, fino a 6 dB per ottava, così la musica, che cala verso gli alti, appare più piatta. Spento di base; gli stili standard che non disegnano l’analizzatore lo ignorano.',
  'help.graph.drawing':
    'Frequenza dei fotogrammi e Qualità, separate per gli stili standard e le scene.',
  'help.graph.sampleScene': 'Aurora',
  'help.graph.sampleScenePrevious': 'Bloom',
  'help.graph.sampleSceneNext': 'Neon City',
  'help.graph.sampleMaker': 'Lumen Works',
  'help.looks.title': 'Stili e scene',
  'help.looks.intro':
    'Gli stili standard sono disegni gratuiti del suono dal vivo che puoi colorare e personalizzare tu: Onda spettrale per una traccia pulita, Barre LED e Barre al neon per l’impatto, Profilo urbano, Torri di vetro ed Eco per scene intere. Le scene sono immagini vive disegnate dalla scheda grafica, come Alpino, Aurora, Fioritura e Città al neon, in cui bassi, battito e acuti muovono ognuno qualcosa di diverso. Gli stili del grafico inclusi in Plus e nei suoi temi hanno un disegno proprio, fatto di qualcosa di reale, come fiches da poker, vetrate o una catena di luci; si trovano in Illustrati.',
  'help.looks.steps':
    'Fai clic sul nome dell’aspetto sul grafico. Scegli una sezione a sinistra, oppure cerca in tutto insieme.\nCon «Di» vedi solo quelli di FluidEQ, le scene dei membri o i tuoi. Se una scena non è ancora tua è bloccata, e se la scegli scopri come ottenerla.\nSu uno stile standard, premi Modifica aspetto per cambiarne colori, movimento e picchi. Salva cambia lo stile stesso, Salva copia ne fa uno tuo in «Di: Tuoi» e Ripristina originale rimette quello di FluidEQ. I suoi colori sono una sfumatura: scegline una pronta, o premi la barra per aggiungere un punto, trascinalo e fai clic su di esso per il suo colore. Trama ci stende sopra un motivo o un’immagine con la Dimensione riquadro che scegli, e Si muove con la musica la fa muovere. Corpo taglia la figura in Segmenti, Pixel, Lampade o Strati con la Dimensione cella che scegli, Luce la rende Vetro, Raso o un Riflesso che si muove, Pulsazione la accende a ogni battito, e Particelle lancia Scintille, Pulviscolo o Fiocchi.\nPunta un aspetto e premi la sua stella per tenerlo nei Preferiti, sotto Tutto; i Preferiti restano su questo computer, e Novità e aggiornamenti ha uno scintillio. L’editor di uno stile mostra solo le impostazioni che quello stile usa, e anche lo Spettrogramma accetta una texture o un’immagine.',
  'help.looks.tip':
    'Una scena porta i suoi colori: i suoi controlli, i colori, l’attacco e il rilascio sono in Modifica aspetto, accanto al nome. Gli stili standard hanno in Vista impostazioni grafiche proprie, separate dalle scene, tutti e due in qualità Automatica per cominciare, e le scene si disegnano sulla scheda grafica veloce. Se una scena non può girare su questo computer, il grafico disegna uno stile gratuito invece di restare vuoto. Sull’Analizzatore, Dettaglio fine, in Modifica aspetto, disegna ogni nota e ogni armonica per conto suo e scrive la frequenza delle più forti.',
  'help.looks.keywords':
    'scena, scene, visualizer, visualizzatore musicale, skin, temi, look, animazioni, barre animate, stili, aspetto, colori, personalizzare, grafica, impostazioni grafiche, risoluzione, qualità, favourites, favorites, star, starred, corpo, segmenti, pixel, lampade, led, strati, luce, vetro, raso, riflesso, pulsazione, particelle, scintille, pulviscolo, fiocchi',
  'help.looks.searchName': 'Cerca',
  'help.looks.search': 'Trova stili e scene per nome, autore o categoria.',
  'help.looks.placesName': 'Sezioni',
  'help.looks.places':
    'Tutto, Preferiti (ogni aspetto con la stella), Novità e aggiornamenti, i tipi di stile e ogni categoria di scene, ciascuno con quanti ne contiene.',
  'help.looks.from': 'Chi l’ha creato: FluidEQ, i membri o tu.',
  'help.looks.viewName': 'Vista e ordine',
  'help.looks.view':
    'Immagini o un elenco dettagliato, ordinati per più nuovi, aggiornati di recente, nome o più usati.',
  'help.looks.plus':
    'Ogni aspetto come immagine. Nuovo o Aggiornata segna cosa è cambiato, e In uso segna l’aspetto sul grafico.',

  'help.plus.title': 'Il tuo account, Plus e i crediti',
  'help.plus.intro':
    'L’account è facoltativo: tutto ciò che era gratuito funziona su questo computer anche senza. Con l’accesso, Plus, nella barra del titolo, raccoglie In evidenza, la Galleria delle scene, dove Crea scena apre lo Studio, uno scaffale per ogni tipo di look per FluidEQ stesso e l’Illuminazione dinamica. L’abbonamento Plus riproduce ogni scena della Galleria finché sei membro, sia in FluidEQ sia in FluidWallpapers, e ti dà ogni look dal giorno in cui entra in Plus. Un credito tiene una scena per sempre, con o senza Plus; un account confermato riceve 1 credito gratis, e i pacchetti di crediti si pagano una sola volta.',
  'help.plus.steps':
    'Apri Plus e premi Accedi, oppure Crea il tuo account gratuito e inserisci il codice di sei cifre inviato alla tua email. Dopo l’accesso, il tuo account è il riquadro in fondo alla colonna di sinistra.\nScegli Scene. Apri una scena, guardala e premi Ottieni per tenerla per sempre con un credito, oppure passa a Plus per averle tutte.\nPer Plus, premi Passa a Plus in cima alla Galleria e scegli mensile o annuale; si paga su Stripe, nel browser. Gestisci Plus, nel tuo account, lo cambia o lo annulla, e Rinnova Plus riprende un abbonamento annullato.\nPer avere altri crediti, apri il tuo account da quel riquadro e scegli un pacchetto. Si paga una sola volta su Stripe, nel browser.\nMai avuto Plus? Prova Plus gratis, nella stessa pagina, te ne dà una settimana intera senza carta, con un massimo di 40 scene e 40 look. Finisce da sola. Senza Plus, «Vesti il tuo FluidEQ», in cima al pannello audio, mostra in grande i temi, grafici, scene e manopole, e la tua settimana gratis inizia con quello che scegli.\nTemi della finestra, skin DSP, stili del grafico, manopole, cursori, onde in alto e misuratori sono look per FluidEQ stesso, ogni tipo nel suo scaffale; In evidenza si apre su una parata dei più recenti. Indossa uno che hai dalla sua scheda, dalla sua pagina o da Tuoi; Compra ne tiene uno per sempre con i crediti, e uno ancora in arrivo, sotto Presto in arrivo, si può comprare prima del suo giorno e arriva quel giorno. Un look non cambia mai il suono.\nUn tema della finestra veste tutta la finestra, compresi tasti, interruttori, cursori, menu e finestre di dialogo, e mette lo stile del grafico, le manopole, i cursori, l’onda in alto e il misuratore che porta con sé. La colonna Aspetto del menu ≡ elenca quello che indossi: premi una parte per sceglierne un’altra, o la sua × per toglierla. I filtri della pagina DSP, della pagina Microfono e del Laboratorio gaming diventano apparecchi del tema, che si usano come sempre, e lo porta anche il Lettore compatto.\nLo show di temi cambia la finestra da solo. Premi Show sulle schede dei temi che ti piacciono e poi Play nella barra del titolo, nella colonna dell’aspetto del menu ≡ o nel menu del player compatto. Il suo pannello decide ogni quanto cambia e in che ordine; premi un tema del suo elenco per passare subito a quello. Un tema messo da te vince sempre, e Rimetti la mia ti ridà la finestra che avevi. Se così la barra del titolo è piena, Condividi un’immagine di FluidEQ è nel menu ≡.',
  'help.plus.tip':
    'L’app non vede mai la tua carta. I pacchetti di crediti si pagano una sola volta; Plus si rinnova finché non lo annulli, e una volta annullato ogni scena continua a suonare fino alla data indicata. Quando Plus finisce, le scene e i look che dava si fermano e lasciano questo computer, e ciò che hai tenuto con i crediti resta tuo. Un account resta connesso su un massimo di cinque computer.',
  'help.plus.keywords':
    'account, accedi, accesso, login, registrati, registrazione, crediti, credito, pacchetto, comprare, prezzo, prezzi, costo, pagamento, pagare, premium, a pagamento, scena, abbonamento, disdire, membro, codice email, plus, passa a plus, gestisci plus, rinnova plus, abbonamento, mensile, annuale, fluidwallpapers, show di temi, presentazione, cambiare tema automaticamente',
  'help.plus.visualizers':
    'Scene di FluidEQ e dei membri, pronte per la tua musica.',
  'help.plus.lighting': 'I tuoi dispositivi RGB seguono la scena.',
  'help.plus.looks':
    'Look per FluidEQ stesso, con i crediti, o con Plus dal giorno in cui ognuno vi entra. Il cuore mette un mi piace, e In evidenza comincia da quelli che piacciono di più.',
  'help.plus.fold':
    'Riduce la barra laterale alle sole immagini; si riapre passandoci sopra con il mouse.',
  'help.plus.offerCaption': 'Plus, in cima alla galleria',
  'help.plus.offer':
    'Ogni scena della galleria, anche le nuove, finché sei membro, qui e in FluidWallpapers.',
  'help.plus.get':
    'Apre i piani, mensile o annuale; paghi sulla pagina di Stripe, nel browser.',
  'help.plus.creditName': 'Un credito',
  'help.plus.credit': 'Tiene una scena per sempre, con o senza Plus.',

  'help.gallery.title': 'La galleria delle scene',
  'help.gallery.intro':
    'La galleria raccoglie le scene di FluidEQ e quelle pubblicate dai membri. Chiunque abbia un account può sfogliare la galleria. Se una scena ha un’anteprima pubblicata, il video di dieci secondi senza audio si ripete finché non passi a un’altra scena. Le scene senza video mostrano la copertina. Una scena ottenuta con un credito si anima con la tua musica e resta nei tuoi aspetti. Con Plus ogni sua scena suona; senza, la galleria si apre su Plus.',
  'help.gallery.steps':
    'Apri Plus → Scene. Cerca, ordina per Più apprezzate, Questa settimana o Più recenti, oppure premi il tasto delle categorie per un pannello con tutte e scegline una.\nApri una scena e premi Ottieni per tenerla con un credito, poi Riproduci sul grafico. Le frecce, o ← e →, passano da una scena all’altra.\nMetti mi piace con il cuore alle scene che hai, e segnala quella che non dovrebbe esserci.',
  'help.gallery.tip':
    'Le scene nei tuoi aspetti si aggiornano da sole, e la pagina di una scena mostra la versione a cui è arrivata e le sue novità; si riproduce solo l’ultima versione. Una scena che pubblichi compare quando il creatore di FluidEQ l’ha approvata. Apri nello Studio mostra come sono fatte le scene di FluidEQ. Una scena 3D lo dice sulla sua scheda e sulla sua pagina, con i tasti che muovono la sua telecamera. Mentre suona una scena, Modifica aspetto → Colori della finestra sceglie cosa indossa la finestra: Originale, Colori o Ambiente.',
  'help.gallery.keywords':
    'scaricare scene, galleria di scene, scaricare visualizer, download, scene della community, scene degli utenti, like, segnalare, popolari',
  'help.gallery.search': 'Trova scene e autori.',
  'help.gallery.sortName': 'Ordina',
  'help.gallery.sort':
    'Più apprezzate, più apprezzate questa settimana o più recenti.',
  'help.gallery.categoriesName': 'Categorie',
  'help.gallery.categories':
    'Apre un pannello con tutte le categorie, il loro segno e quante scene ha ciascuna; scegline una per mostrare solo quel tipo.',
  'help.gallery.app':
    'Mostra le scene fatte per FluidEQ, quelle fatte per FluidWallpapers o entrambe.',
  'help.gallery.mine': 'Le scene che hai pubblicato, con i loro mi piace.',
  'help.gallery.cardName': 'Una scena',
  'help.gallery.card':
    'La sua immagine apre la scena. Ottieni propone Plus, o tiene solo questa scena con un credito, e il cuore le mette un mi piace.',
  'help.gallery.sceneCaption': 'La pagina di una scena',
  'help.gallery.back': 'Torna alla galleria, dove l’avevi lasciata.',
  'help.gallery.play':
    'Riproduce la scena sul grafico. Una scena che non hai ancora propone prima Plus, e di tenere solo questa con un credito.',
  'help.gallery.inspect':
    'Apre la scena di FluidEQ nello Studio per vedere come è fatta.',

  'help.studio.title': 'Crea scene nello Studio',
  'help.studio.intro':
    'Lo Studio trasforma una descrizione in una scena. Il tuo assistente IA scrive la scena in una cartella di progetto, e FluidEQ riproduce ogni versione con la tua musica non appena viene salvata. Lo Studio è gratuito per ogni account.',
  'help.studio.steps':
    'Apri Plus → Scene, premi Crea scena e poi Nuovo progetto…. Dagli un nome: FluidEQ crea la sua cartella con una scena che si muove già.\nDescrivi la tua idea, apri la cartella nel tuo assistente IA e incolla il prompt di Copia prompt per IA.\nOppure scrivi cosa deve cambiare nella chat accanto al palco: Claude Code su questo computer, con il tuo piano, modifica la scena e suona ogni versione. Ogni risposta tiene la sua versione, con Ripristina. Una chat vuota offre idee da cui partire, soprattutto visualizzazioni audio, e su una scena aperta, modifiche da provare. Il + nella casella del messaggio aggiunge un’immagine, mostra quattro idee che si muovono con la tua musica, da scegliere o mescolare, oppure sceglie un’abilità per quel messaggio, come gli indicatori LED o il vetro. Se la richiesta è aperta, prima chiede che direzione prendere.\nGuarda il palco mentre i file vengono salvati e usa i segnali di prova. Poi Aggiungi ai miei aspetti, Pubblica… o Esporta….\nIn Pubblica…, scrivi una riga sulla scena o premi Scrivi con l’IA, poi Invia per la revisione: FluidEQ registra mentre invia l’anteprima di dieci secondi senza audio per la Galleria, sul brano demo.\nLe frecce accanto al nome del progetto scorrono i tuoi progetti, con il punto in cui sei tra loro, come 3 di 23. La placca del palco apre l’intervallo di frequenze e la pendenza del grafico, la stessa scelta del menu Vista del grafico, e Ctrl+G mostra o nasconde la griglia del palco.\nQuando si apre Pubblica…, una scena del grafico viene controllata in Griglia e scala: ogni frequenza sulla sua linea della griglia e ogni livello sulla scala dei dB, in dieci posti e a tre livelli, uno dei quali con la pendenza attiva, e fino ai bordi del grafico oltre i 20 Hz e i 20 kHz. Se qualcosa non va, Pubblica dice cosa nella tua lingua, e Chiedi alla chat di correggerlo lo passa alla chat della scena.\nIn Regola, subito dopo un Ripristina, lo stesso pulsante diventa Annulla e rimette ciò che c’era, anche il lavoro dell’IA.',
  'help.studio.tip':
    'Fai doppio clic sul palco per lo schermo intero. Guarda dentro una scena di FluidEQ… apre una delle scene di FluidEQ da cui imparare; non si può pubblicare. Le scene che lampeggiano troppo o sono troppo pesanti vengono bloccate. Una scena che pubblichi viene prima letta dal creatore di FluidEQ, e una volta approvata suona gratis per te ovunque. Una scena si può pubblicare fino a 10 MB, e una chat si riapre dove l’hai lasciata. L’IA dello Studio è specializzata in visualizzatori per la tua musica sulla griglia dell’EQ, e crea comunque tutto ciò che chiedi. La chat di un progetto è la stessa chat nello Studio di FluidWallpapers; mentre FluidWallpapers vi risponde, ciò che invii aspetta il suo turno.',
  'help.studio.keywords':
    'creare una scena, creare visualizzatore, shader, GLSL, intelligenza artificiale, ChatGPT, Claude, programmare, editor, chat, chat dello studio, chiedere una modifica, claude code, ripristina, versioni, grid and scale, frequency range, slope, ctrl+g, undo, reset, fluidwallpapers chat',
  'help.studio.project':
    'I tuoi progetti e le scene di FluidEQ da guardare dentro.',
  'help.studio.stageName': 'Palco',
  'help.studio.stage':
    'La scena, dal vivo con la tua musica. Doppio clic per lo schermo intero. La sua placca apre l’intervallo di frequenze e la pendenza del grafico, e Ctrl+G mostra o nasconde la sua griglia.',
  'help.studio.hears':
    'Ciò che riceve la scena: livello, battito, bassi, medi, acuti. Lo spettro va da 10 Hz fino al limite dell’uscita, tratteggiato dove non c’è misura.',
  'help.studio.tabs':
    'Regola prova l’onda e le impostazioni proprie della scena, Codice mostra il suo codice a ogni salvataggio della tua IA, Prestazioni come gira qui, e sotto è aperto Cosa sente adesso.',
  'help.studio.chat':
    'Chiedi a Claude una modifica con parole tue. Ogni risposta che ha cambiato la scena può riportare quella versione.',
  'help.studio.signals': 'Segnali di prova che animano solo questa anteprima.',
  'help.studio.size': 'Prova la scena a schermo intero.',

  'help.desktop.title': 'Sfondi del desktop',
  'help.desktop.intro':
    'FluidEQ disegna scene nel grafico, nei lettori e nello Studio. Gli sfondi del desktop, gli sfondi 3D e le scene con parole vivono in FluidWallpapers, la sua app compagna, su un monitor o su tutti.',
  'help.desktop.steps':
    'Scarica FluidWallpapers da fluidwallpapers.com. Mentre una scena è sul grafico, Vuoi una scena sul desktop? nel menu Vista del grafico apre lì quella scena; anche in fondo alla barra di Plus si arriva lì.\nAccedi a FluidWallpapers con lo stesso account: Plus riproduce lì ogni scena.\nUna volta installato FluidWallpapers, quegli stessi pulsanti lo aprono.',
  'help.desktop.tip':
    'Un solo abbonamento Plus e un solo saldo di crediti per FluidEQ e FluidWallpapers: con lo stesso account valgono in entrambe le app.',
  'help.desktop.keywords':
    'wallpaper, sfondo animato, sfondo live, impostare sfondo, doppio monitor, multi monitor, più schermi, fluidwallpapers',

  'help.lighting.title': 'Illuminazione dinamica (beta)',
  'help.lighting.intro':
    'L’illuminazione dinamica accende tastiera, mouse, tappetino, cuffie e supporto con la scena sul grafico, tramite Windows Dynamic Lighting e Razer Chroma. È in beta, quindi raccontaci come si comportano i tuoi dispositivi.',
  'help.lighting.steps':
    'Apri Plus → Illuminazione dinamica e attivala, oppure premi il pulsante dell’illuminazione accanto a una scena sul grafico.\nScegli lo stile luminoso di questa scena (Scena, Onda di colore, Spettro o Onda ritmica) e regola la luminosità e ciò a cui reagisce.\nFai clic su un dispositivo in I tuoi dispositivi per regolarlo da solo; Tutti i dispositivi torna a regolarli insieme.',
  'help.lighting.tip':
    'Se Windows riserva un dispositivo a un’altra app, la pagina indica l’impostazione da cambiare e la apre per te. I dispositivi Razer richiedono Razer Synapse in esecuzione, con Chroma Apps consentito.',
  'help.lighting.keywords':
    'RGB, luci LED, retroilluminazione, illuminazione ambientale, periferiche, mousepad, luci a ritmo di musica',
  'help.lighting.switch': 'Illumina i tuoi dispositivi mentre suona una scena.',
  'help.lighting.browse': 'Apre la galleria per scegliere una scena.',
  'help.lighting.previewName': 'Anteprima della scrivania',
  'help.lighting.preview':
    'La tua scrivania, illuminata con i colori che le vengono inviati.',
  'help.lighting.devices':
    'Tutti i dispositivi trovati. Fai clic su uno per regolarlo da solo; il pulsante Tutti i dispositivi, sopra l’elenco, torna a regolarli tutti insieme.',
  'help.lighting.style':
    'Scena, Onda di colore, Spettro o Onda ritmica, salvato per ogni scena.',

  'help.online.title': 'Ascolta con Media online',
  'help.online.intro':
    'Media online riproduce YouTube, YouTube Music, Bandcamp, Twitch e Suno dentro FluidEQ, disposto come la Libreria: i siti e le tue ricerche recenti nella barra laterale, la barra degli strumenti sopra la pagina. Ciò che suona passa dal tuo EQ come ogni altra app; riproduzione e accesso dipendono da ciascun sito.',
  'help.online.steps':
    'Scegli un sito nella barra laterale. Cerca dalla barra degli strumenti, oppure trova qualcosa nella sua pagina e avvialo.\nPremi una ricerca recente per ripeterla sul sito aperto.\nPassa a un’altra scheda mentre suona: la pagina continua e la barra in fondo alla finestra la segue.\nAttiva Un solo lettore se FluidEQ e gli altri lettori devono mettersi in pausa a vicenda invece di sovrapporsi.',
  'help.online.tip':
    'Con il motore FluidEQ, Media online passa dal tuo EQ e dal rack DSP come ogni altra app. Con Equalizer APO il rack resta legato ai brani della Libreria.',
  'help.online.keywords':
    'youtube, youtube music, bandcamp, twitch, suno, streaming, web, sito, browser, online, cronologia ricerche, ricerche recenti, disconnetti, esci, colori, pagina scura',
  'help.online.sites':
    'I siti. Un punto accanto indica che sta suonando. La puntina sopra la barra laterale la riduce alle icone.',
  'help.online.recent':
    'Ciò che hai cercato prima. Premine una per ripeterla sul sito aperto; la sua × la dimentica.',
  'help.online.colours':
    'Colora la pagina del sito come FluidEQ, solo sul tuo schermo. Video, immagini e loghi non cambiano mai, e i siti con pagine chiare mantengono i propri colori.',
  'help.online.signOut':
    'Cancella tutti gli accessi, i cookie e le pagine in cache del lettore.',
  'help.online.navName': 'Indietro, avanti e ricarica',
  'help.online.nav':
    'Spostati tra le pagine aperte sul sito o ricarica la pagina.',
  'help.online.search':
    'Cerca nel sito aperto e conserva la ricerca in Ricerche recenti.',

  'help.library.title': 'Sfoglia e riordina la tua Libreria',
  'help.library.intro':
    'La Libreria riunisce musica e video dei tuoi dischi in una pagina: gli scaffali nella barra laterale, una barra per trovarli e disporli, e sotto dove ti trovi. Copertine e dettagli vengono dai tag dei file, che l’editor dei tag sistema.',
  'help.library.steps':
    'Premi Aggiungi cartella in fondo alla barra laterale e scegli la cartella con la tua musica. La riga di stato sotto la pagina dice quando la Libreria è aggiornata.\nScegli uno scaffale: Album, Artisti, Generi, Brani, Cartelle (le tue cartelle si aprono sotto come albero), Video o una playlist. Un video si riproduce nella pagina, con una scheda Sottotitoli per i suoi sottotitoli.\nCerca dalla barra, mostra lo scaffale in Dettagli, Griglia o Cover Flow e ordinalo con Ordina. Le frecce tornano indietro e avanti tra i posti visitati.\nApri un album, un artista o una cartella per vederne i brani. Il nome di un artista, ovunque compaia, apre la sua pagina: i suoi album e ogni brano in cui c’è.\nPer correggere i tag, fai clic destro su un brano, su più brani o su un album e scegli Modifica tag (Ctrl+I) o Correggi i tag automaticamente (Ctrl+Maiusc+I). Un brano si apre accanto alla pagina; un album, una cartella o una selezione si aprono come pagina.\nControlla le modifiche e premi Salva. I file vengono scritti in background, e la scheda nell’angolo offre Annulla, che rimette i tag precedenti.\nTrascina il bordo dell’intestazione di una colonna per allargare solo quella colonna; l’elenco scorre di lato quando è più largo della pagina, e un doppio clic su un bordo riporta la tabella che ci sta. Fai clic destro su una playlist, nella barra laterale o tra le playlist, per riprodurla, aggiungerla a In coda, rinominarla o eliminarla.\nIl brano in riproduzione riceve subito i nuovi tag: si mette in pausa per un attimo e riprende. Un artista dell’album che scrivi riempie i brani senza artista, e il menu della copertina dà a tutti i brani qualsiasi copertina mostri l’album.',
  'help.library.tip':
    'Passa sul pulsante di FluidEQ nella barra delle applicazioni di Windows per Precedente, Riproduci e Successivo, anche a finestra ridotta. Trascina musica sulla Libreria per riprodurla. La Libreria ha bisogno dei file dove li ha trovati: ricollega il disco o aggiungi di nuovo una cartella spostata. Un brano il cui file non si apre viene saltato, e la barra dice quale. Un brano in 5.1 o 7.1 suona con tutti i suoi canali, riuniti nei due che ascolti. Suona forte quanto la stessa musica in stereo, e il misuratore sotto le tue uscite mostra ognuno dei suoi canali.',
  'help.library.keywords':
    'lettore musicale, player, canzoni, aggiungere musica, raccolta, metadati, albero delle cartelle, cover flow, griglia, sottotitoli, tag, editor dei tag, correggere i tag, ID3, rinominare file, copertine, musicbrainz, annulla, MP3, FLAC, AAC, WAV, Playlist, Nuova playlist, columns, column width, resize columns, right-click, playlist menu, rename playlist, delete playlist',
  'help.library.shelvesName': 'Scaffali',
  'help.library.shelves':
    'Cosa contiene la Libreria, con quanto c’è su ciascuno. Cartelle apre sotto un albero delle tue cartelle.',
  'help.library.playlists':
    'Tutte le tue playlist, dove se ne crea una nuova; sotto, Preferiti e le tue.',
  'help.library.addFolder':
    'Aggiunge una cartella di musica o video. Le tue cartelle, sotto, le elenca e ne rimuove una.',
  'help.library.history': 'Torna indietro e avanti tra i posti che hai aperto.',
  'help.library.search': 'Trova brani, artisti e album in tutta la Libreria.',
  'help.library.views': 'Dettagli, Griglia o Cover Flow, su ogni scaffale.',
  'help.library.sort':
    'Ordina lo scaffale per titolo, artista, anno, aggiunti di recente, più ascoltati e altro. La freccia inverte l’ordine.',
  'help.library.upNext':
    'Apre e chiude il pannello destro: il brano in riproduzione, In coda, Dettagli e Testo.',
  'help.library.album':
    'Apre l’album. Con il clic destro lo riproduci, lo metti in coda, lo aggiungi a una playlist o ne modifichi i tag per intero.',
  'help.library.rescan':
    'Dice se la Libreria è aggiornata. Analizza di nuovo rilegge le cartelle per le modifiche; Forza nuova scansione, accanto, rilegge ogni file da capo.',
  'help.library.tagsCaption':
    'Un album nell’editor dei tag, dopo la correzione',
  'help.library.fixAuto':
    'Completa ciò che manca dai nomi dei file, dal nome della cartella, da un file .cue e da ciò su cui concordano la maggior parte dei brani, con l’immagine della cartella come copertina. Niente viene cercato online.',
  'help.library.searchWeb':
    'Apre l’album su MusicBrainz nel tuo browser. FluidEQ non scarica nulla.',
  'help.library.cover':
    'Una copertina per tutti i brani. Premila per scegliere un’immagine, incollarla o cercarla, oppure trascinaci sopra un’immagine.',
  'help.library.albumFields':
    'Valori scritti una volta per tutti i brani. Ciò che è cambiato è a colori, il valore sostituito barrato sotto; la freccia rimette quello vecchio.',
  'help.library.findReplace':
    'Trova parole in tutti i titoli e le sostituisce in un colpo.',
  'help.library.fileNames':
    'Rinomina i file dai loro tag secondo uno schema. Ogni nuovo nome appare sotto il suo brano, quello vecchio barrato.',
  'help.library.sheet':
    'Numero, titolo e artista di ogni brano, modificati come in un foglio di calcolo. Trascina una riga dalla maniglia, poi premi Rinumera per ordine.',
  'help.library.save':
    'Scrive le modifiche; prima sul disco non cambia nulla. Scarta le annulla tutte.',
  'help.library.changesCaption': 'Modifiche: cosa scriverà Salva',
  'help.library.changes':
    'Tutto ciò che Salva scriverà, contato. Prende il posto di In coda finché l’editor è aperto.',
  'help.library.changesAlbum':
    'Cosa cambia su tutti i brani. Un valore aggiunto dove mancava è verde; uno sostituito mostra il vecchio barrato.',
  'help.library.changesSongs':
    'Le modifiche di ciascun brano, poi i file che ricevono un nuovo nome.',

  'help.queue.title': 'Album, In coda e testi',
  'help.queue.intro':
    'Un album si apre sotto la sua copertina senza fermare ciò che suona. Accanto, il pannello destro mostra il brano in riproduzione sopra tre schede: In coda, i Dettagli del brano e il suo Testo.',
  'help.queue.steps':
    'Apri un album e premi Riproduci, oppure premi un brano per cominciare da lì. Una seconda pressione su un brano lo fa ripartire dall’inizio.\nLa linea che mostra a che punto è il brano sta sopra la sua onda: piena è quanto forte si sente, chiara fin dove arrivano i picchi. Puntala per leggere il tempo in quel punto e premi per andarci.\nFai clic destro su un brano per Aggiungi alla coda, Aggiungi ai Preferiti o Aggiungi a una playlist; scegline più d’uno con Ctrl o Maiusc.\nIn In coda, premi un brano per suonarlo subito, trascinalo per cambiare l’ordine, oppure passaci sopra e premi × per toglierlo.\nAttiva Continua a suonare per proseguire con altro dello stesso genere quando la lista finisce. Sorprendimi, in fondo a In coda e sulla barra di riproduzione, avvia un brano a caso della tua Libreria e continua nel suo stile.\nTesto mostra le parole del brano dai suoi tag, o da un file .lrc o .txt con lo stesso nome accanto. Le righe sincronizzate seguono il brano parola per parola.\nNessun testo, o quello sbagliato? Trova un altro testo cerca il brano online nel tuo browser. Importa il file scaricato, incolla le parole o trascina il file sulla scheda; FluidEQ lo conserva con il brano.\nFai clic destro su un brano In coda per riprodurlo, aggiungere una stella, mostrarlo in Esplora file o toglierlo.\nIl menu di un brano o di un album sceglie anche il suo suono: un preset, un EQ salvato, Smart EQ o Regola con l’IA.',
  'help.queue.tip':
    'Apri in Karaoke trasforma il testo di un brano in un karaoke nel Creatore di karaoke, dove se ne corregge il tempo. Su Windows, trascina file o cartelle di musica sul Lettore compatto per aggiungerli alla Libreria e metterli in coda. Un brano con testi in altre lingue le offre anche nella scheda Testo, come un’unica scelta tenuta con il brano.',
  'help.queue.keywords':
    'coda, in coda, brano successivo, casuale, ripeti, preferiti, playlist, continua a suonare, riproduzione automatica, sorprendimi, a caso, in riproduzione, testo, testi, lrc, testo sincronizzato, lrclib, genius, musixmatch, karaoke, ordine',
  'help.queue.recordCaption': 'Un album aperto',
  'help.queue.place':
    'Dove sei: lo scaffale, poi l’album. Premi lo scaffale per tornarci.',
  'help.queue.artist':
    'Apre la pagina dell’artista: i suoi album e ogni brano in cui c’è.',
  'help.queue.fix':
    'Apre l’album nell’editor dei tag con le proposte della correzione già scritte.',
  'help.queue.actionsName': 'I pulsanti dell’album',
  'help.queue.actions':
    'Riproduci, Casuale, Aggiungi alla coda, Mostra in Esplora file e il menu dell’album: Preferiti, playlist, Modifica tag e altro.',
  'help.queue.albumSound':
    'Un suono per questo album, un EQ salvato o un preset, che suona con ognuno dei suoi brani.',
  'help.queue.filter':
    'Filtra i brani di questo album mentre scrivi. La ricerca nella barra guarda in tutta la Libreria.',
  'help.queue.songsName': 'I brani',
  'help.queue.songs':
    'Premi un brano per riprodurlo. Le barre segnano quello in riproduzione, la stella i tuoi Preferiti; il clic destro apre il suo menu.',
  'help.queue.paneCaption': 'Il pannello destro, su In coda',
  'help.queue.now':
    'Il brano in riproduzione. Il nome dell’artista apre la sua pagina.',
  'help.queue.tabs':
    'In coda, i Dettagli del brano (file, formato e loudness) e il suo Testo. Per un video l’ultima scheda è Sottotitoli.',
  'help.queue.keep':
    'Quando la lista finisce, continua con altro dello stesso genere, poi con una sorpresa.',
  'help.queue.rowsName': 'Cosa suona dopo',
  'help.queue.rows':
    'Il resto di ciò che stavi ascoltando, sotto il nome del suo album. Premi un brano per suonarlo subito, trascinalo per riordinare, passaci sopra per la sua ×.',
  'help.queue.picks':
    'I brani che hai aggiunto, dopo il resto dell’album, nell’ordine in cui li hai aggiunti.',
  'help.queue.surprise':
    'Un brano a caso della tua Libreria subito, poi altro nel suo stile. La freccia accanto torna a ciò che suonava.',
  'help.queue.lyricsCaption': 'Testo, e Trova un altro testo',
  'help.queue.lyricsLine':
    'La riga cantata, illuminata parola per parola. Premi una riga qualsiasi per riprodurre da lì.',
  'help.queue.sourceName': 'Da dove vengono',
  'help.queue.source':
    'I tag del brano, o il file del testo accanto, con il suo nome. Il cestino elimina un file del testo conservato con il brano; il testo dentro il file del brano non viene mai cambiato.',
  'help.queue.karaoke':
    'Crea un karaoke da questo testo nel Creatore di karaoke, dove se ne corregge il tempo.',
  'help.queue.findOther':
    'Apre la ricerca, a destra, per portare un altro testo.',
  'help.queue.sites':
    'Cerca il brano su LRCLIB (testi gratuiti e sincronizzati), Genius o Musixmatch, nel tuo browser. FluidEQ non scarica testi da solo.',
  'help.queue.import':
    'Conserva le parole con il brano: un file scaricato, testo incollato o un file trascinato sulla scheda (.lrc, .srt, .vtt, .ttml, .json, .yaml o .txt).',

  'help.karaoke.title': 'Canta con Karaoke',
  'help.karaoke.intro':
    'Karaoke porta i tuoi brani su un palco: il testo mentre viene cantato, gli accordi e una striscia di intonazione che disegna la tua voce sulle note del brano e dà un punteggio a ogni riga. I tuoi brani stanno in un elenco accanto, come nella Libreria, e ognuno suona dal lettore della Libreria, con le tue impostazioni del suono.',
  'help.karaoke.steps':
    "Apri Karaoke e premi + accanto a Brani per aggiungere file o un'intera cartella: ogni brano con il suo file di testo. Fai doppio clic su un brano per cantarlo.\nUsa la riga in cima al palco: Intonazione e Accordi mostrano o nascondono la striscia di intonazione e gli accordi, ognuno per conto suo; Scena, Copertina, Video o Nessuno sceglie cosa sta dietro al testo. Con Scena, accanto compare la scelta della scena.\nAttiva il microfono nell'angolo della striscia di intonazione e canta. Ogni nota è un riquadro e la tua voce una linea che lo attraversa: verde intonata, gialla vicina, rossa fuori. Ogni nota riceve il suo giudizio quando finisce.\nSotto la striscia, ogni riga del brano è una fila di celle con il suo punteggio. Premi una riga per cantarla di nuovo da poco prima. A fine brano, il riepilogo mostra il tuo punteggio su 10.000, la parte più difficile, un consiglio e ogni riga rispetto al tuo record; Vedi risultati lo riapre.\nApri Impostazioni mix sulla barra del lettore per il volume, il tono melodia, la base e, quando il Creatore ha separato il brano, la Voce guida: la voce del cantante sotto la musica, forte quanto vuoi.\nLo schermo intero dà la finestra al palco. La riga e la barra del lettore si fanno da parte dopo qualche secondo di quiete: porta il puntatore al bordo in alto per l'intestazione o in basso per la barra, oppure fissale con i pulsanti accanto allo schermo intero.",
  'help.karaoke.tip':
    "Un file di testo con le sole parole non ha note, quindi sulla striscia non c'è niente da cantare né da valutare; i file UltraStar le contengono e il Creatore di karaoke può aggiungerle. Gli accordi vengono dai file del brano quando ne ha, un foglio di accordi accanto al brano o accordi nel suo file di testo, altrimenti sono ricavati dalla musica. Il microfono viene analizzato su questo computer per livello e intonazione; FluidEQ non lo registra mai e non lo riproduce mai dagli altoparlanti. Il Karaoke toglie il ritardo del tuo microfono, così ogni nota è valutata dove l’hai cantata. Un brano con testi in altre lingue le offre in Lingua del testo, nella barra del palco: la lingua scelta diventa il testo, con l’originale piccolo sotto.",
  'help.karaoke.keywords':
    'cantare, testo, microfono, mic, intonazione, punteggio, accordi, voce guida, schermo intero, lrc, ultrastar, brani, lyrics, sing',
  'help.karaoke.stageCaption':
    'Il palco: il testo, gli accordi, la tua intonazione e il tuo punteggio',
  'help.karaoke.guides':
    'Intonazione mostra la striscia delle note, Accordi gli accordi. Ognuno si accende da solo; con entrambi spenti il palco mostra solo il testo.',
  'help.karaoke.background':
    'Cosa sta dietro al testo: la scena, la copertina del brano, il suo video o niente. Copertina e Video ci sono quando il brano li porta con sé.',
  'help.karaoke.maker':
    'Apre il brano nel Creatore di karaoke, per correggerne tempi, testo o note.',
  'help.karaoke.textSize':
    'Ingrandisce o rimpicciolisce il testo in base alla distanza da cui canti.',
  'help.karaoke.micSettings':
    'Il microfono in cui cantare, quanto forte ti sente e il suo volume. Si illumina finché il microfono è attivo.',
  'help.karaoke.fullScreen':
    "Dà tutta la finestra al palco; un doppio clic sul palco fa lo stesso. A schermo intero, altri due pulsanti qui tengono visibili l'intestazione o la barra del lettore.",
  'help.karaoke.chords':
    "L'accordo appena suonato, quello che suona ora, evidenziato, e i due successivi.",
  'help.karaoke.pitch':
    'Le note da cantare come riquadri e la tua voce come una linea che le attraversa: verde intonata, gialla vicina, rossa fuori. Trascinala per muoverti nel brano e trascina la maniglia sopra per renderla più alta.',
  'help.karaoke.micToggle':
    'Attiva o spegne il microfono. Mentre ascolta, accanto compare la nota che stai cantando.',
  'help.karaoke.score':
    'Ogni riga come una fila di celle, una per nota, del colore del suo giudizio, con il punteggio in corso e la serie. Premi una riga per cantarla di nuovo.',
  'help.karaoke.playlistCaption': 'I tuoi brani, accanto al palco',
  'help.karaoke.search':
    "Trova un brano nell'elenco per titolo o nome del file.",
  'help.karaoke.add':
    "Aggiungi file o una cartella, raggruppa l'elenco per cartella o svuotalo.",
  'help.karaoke.fold':
    "Ripiega l'elenco per lasciare spazio al palco. Il pulsante Scaletta all'inizio della riga del palco lo riporta.",
  'help.karaoke.singingName': 'Il brano sul palco',
  'help.karaoke.singing':
    "Mostra barre in movimento mentre viene cantato. Fai clic su un brano per sceglierlo e doppio clic per cantarlo; passa il puntatore su una riga per spostarla su o giù o toglierla dall'elenco.",
  'help.karaoke.folderName': 'Una cartella',
  'help.karaoke.folder':
    "Con l'elenco raggruppato per cartella, premi una cartella per ripiegarne i brani o riaprirli. Il numero indica quanti brani contiene.",
  'help.karaoke.mixCaption':
    'Impostazioni mix, sulla barra del lettore in fondo alla finestra',
  'help.karaoke.volume':
    "Il volume del computer, lo stesso cursore della barra di ogni scheda. La sua icona toglie l'audio.",
  'help.karaoke.melody':
    'Un tono che suona le note del brano, per cantarci sopra. Il suo pulsante lo attiva o lo spegne.',
  'help.karaoke.backing':
    'La musica: il brano stesso, o la sua base dopo che il Creatore di karaoke ne ha separato la voce.',
  'help.karaoke.vocal':
    'La voce del cantante, posata sotto la base quando il brano è stato separato. A zero per la sola musica.',
  'help.karaoke.scene':
    'Con la scena dietro al testo, quanto traspare e quanto è sfocata. Karaoke tiene i propri valori, separati da quelli del grafico.',
  'help.karaoke.micCaption': 'Impostazioni del microfono',
  'help.karaoke.micInput': 'Il microfono in cui canti.',
  'help.karaoke.micOn':
    "Avvia o ferma l'ascolto. Se è attivo lo vedi in alto a destra nel pannello.",
  'help.karaoke.micLevel':
    'Quanto forte ti sente il microfono in questo momento. Canta e guardalo muoversi.',
  'help.karaoke.micVolume':
    'Alza un microfono troppo basso perché si senta la tua intonazione, o abbassa uno troppo forte.',
  'help.karaoke.scoreCaption': 'Il riepilogo alla fine di un brano',
  'help.karaoke.total':
    'Il tuo punteggio su 10.000, il suo giudizio e come si pone rispetto al tuo record su questo brano.',
  'help.karaoke.statsName': 'Intonazione · A tempo · Note',
  'help.karaoke.stats':
    'Per quanto tempo hai cantato dentro le note, in quante sei entrato a tempo e quante ne hai prese, con ogni giudizio contato sotto.',
  'help.karaoke.hardest':
    'La riga che ti ha messo più in difficoltà e perché, con sotto una cosa da provare la prossima volta.',
  'help.karaoke.practise':
    'Ti riporta poco prima di quella riga per cantarla di nuovo.',
  'help.karaoke.again': "Tutto il brano di nuovo, dall'inizio.",
  'help.karaoke.map':
    'Ogni riga con il suo giudizio e di quanti punti è cambiata dal tuo record. Premi una riga per esercitarti.',
  'help.karaoke.attempts':
    'I tuoi ultimi tentativi su questo brano, tra cui questo e il migliore.',

  'help.maker.title': 'Crea nel Creatore di karaoke',
  'help.maker.intro':
    "Il Creatore di karaoke trasforma un brano in un karaoke da cantare: il testo, quando viene cantata ogni parola e le note della melodia. Si apre sul brano del palco, in un unico editor: gli strumenti in alto, il suono del brano con testo e note sotto e un'anteprima dal vivo di come li mostrerà il palco.",
  'help.maker.steps':
    "Sul palco di Karaoke, premi Apri nel Creatore. Premi Testo e incolla il testo del brano o carica un file di testo, una riga per riga, con ogni ripetizione scritta per intero.\nPremi Rileva tempi e melodia perché FluidEQ ascolti quando viene cantata ogni parola e quali note la portano, oppure Accetta e registra i tempi per segnare tu ogni riga mentre il brano suona. La prima volta vengono scaricati i modelli di IA necessari.\nControlla il risultato nella griglia: le parole stanno in corsie sopra le note, e le note sono disegnate come sul palco. Trascina una parola o una nota per spostarla, o il suo bordo per cambiarne la durata. Seleziona note traccia un riquadro intorno a più note; Disegna note ne disegna di nuove.\nMuoviti nel brano con la panoramica sotto la griglia, oppure trascina con il tasto centrale del mouse in qualsiasi punto della griglia per spostarti nel tempo e nell'altezza insieme. L'Intervallo di altezza, sul bordo sinistro della griglia, ingrandisce e scorre le note. Segui il testo tiene in vista la testina e volta pagina quando arriva al bordo.\nPremi Usa nel lettore per cantarlo sul palco. Esporta lo salva come progetto FluidEQ, UltraStar TXT, LRC o LRC esteso; un brano della tua Libreria può anche esservi risalvato con Salva nella libreria.",
  'help.maker.editorCaption':
    "L'editor: il suono del brano, il testo e le note",
  'help.maker.gridName': 'La griglia',
  'help.maker.grid':
    "In alto il suono del brano, sotto il testo in tre corsie e le note come riquadri sulla griglia delle altezze, come le disegna il palco. Trascina con il tasto centrale del mouse per muoverti nel tempo e nell'altezza.",
  'help.maker.pitchRange':
    "Dove si trova la griglia in altezza, sull'intero intervallo. Trascina le estremità per ingrandire, il centro per scorrere; doppio clic per adattarla alle note.",
  'help.maker.overview':
    'Tutto il brano, con la parte mostrata nella griglia incorniciata. Trascina la cornice per spostarti, i bordi per ingrandire.',
  'help.maker.follow':
    'Tiene in vista la testina mentre il brano suona e volta pagina quando arriva al bordo.',
  'help.maker.preview':
    'Il testo come lo mostrerà il palco mentre il brano suona. Il cursore A ne cambia la dimensione; nascondila per avere più spazio.',
  'help.maker.checked':
    'Quante parole hai sistemato a mano e quante sono ancora come rilevate o importate, con accanto note, parole e controlli del brano.',

  'help.maker.lyricsCaption': 'Il testo, e quando viene cantata ogni parola',
  'help.maker.reference':
    'Tutta la canzone come testo, una riga per ciascuna. Incollalo o carica un file; FluidEQ ne ricava i tempi.',
  'help.maker.timing':
    'Tutte le parole in ordine, con quante hanno già un tempo. Premine una per lavorarci.',
  'help.maker.word':
    'Dove comincia la parola scelta e quanto dura. Spostarne il bordo dà o toglie tempo a quella accanto; la riga mantiene la sua durata.',
  'help.maker.toolsCaption':
    'Strumenti di riparazione e i modelli di IA che servono',
  'help.maker.separate':
    'Divide la registrazione in voce e musica. Il karaoke può così suonare senza il cantante, il cursore Voce guida può riportare la voce sotto e il rilevamento sente meglio il testo.',
  'help.maker.loadVocals':
    'Usa un file di sola voce che hai già, invece di separarne uno qui.',
  'help.maker.redetectTiming':
    'Riascolta la voce separata e ricalcola i tempi delle parole che hai già. Aspetta che la voce sia separata.',
  'help.maker.redetectNotes':
    'Riascolta la melodia nella voce separata e riscrive le note sotto il testo. Aspetta che la voce sia separata.',
  'help.maker.models':
    'Di cosa ha bisogno ogni modello e se è su questo computer. Vengono scaricati al primo utilizzo.',
  'help.maker.idle':
    'Se un modello resta in memoria tra un uso e l’altro, e per quanto. Liberarlo restituisce memoria; tenerlo fa partire subito la volta dopo.',

  'help.makerBar.caption': 'Gli strumenti in cima al Creatore',
  'help.makerBar.import':
    'Apre un file karaoke o un progetto salvato, e mantiene l’audio già caricato.',
  'help.makerBar.lyrics': 'Le parole e i loro tempi, in una sola finestra.',
  'help.makerBar.timing':
    'Sposta parole e note insieme, per una canzone in anticipo o in ritardo fin dal primo secondo.',
  'help.makerBar.language':
    'In che lingua sono le parole, e una seconda accanto per cantarla in entrambe.',
  'help.makerBar.record':
    'Fai partire la canzone e premi un tasto all’inizio e alla fine di ogni riga. I tempi nascono dai tuoi tasti.',
  'help.makerBar.select':
    'Disegna un riquadro attorno alle note per spostarle o cancellarle insieme.',
  'help.makerBar.paint':
    'Disegna la melodia direttamente sulla griglia delle altezze.',
  'help.makerBar.repair':
    'Separa la voce dalla musica e riascolta il testo o la melodia, con i modelli di IA necessari.',
  'help.makerBar.export':
    'Scrive il karaoke finito come progetto FluidEQ, UltraStar TXT, LRC o LRC avanzato.',
  'help.makerBar.apply':
    'Passa il karaoke finito al palco e chiude il Creatore.',
  'help.maker.tip':
    'Il rilevamento è un punto di partenza: ascolta brevi passaggi e correggi parole e note confrontandole con la registrazione. Separare prima la voce dalla musica fa sentire meglio il testo al rilevamento e dà al lettore il cursore della Voce guida. I modelli richiedono una connessione e spazio su disco la prima volta; usa audio e testi su cui hai il permesso di lavorare. Per cantare un brano in un’altra lingua, scegli Aggiungi una lingua e incolla il suo testo, una riga per ogni riga del brano; ogni riga dice se le sue sillabe stanno nelle note. Copia numerate copia le righe del brano con i loro numeri per tradurle altrove, e Copia per l’IA aggiunge una richiesta di traduzione cantabile per un’IA di chat; incolla la risposta e le sue righe numerate si allineano da sole.',
  'help.maker.keywords':
    'rimuovere la voce, voce, vocal remover, strumentale, acapella, tracce, separare la voce, isolare la voce, sincronizzare il testo, tempi, melodia, note, intonazione, ultrastar, lrc, creare karaoke, trascrivere, creatore',

  'help.share.title': 'Condividi audio tra computer',
  'help.share.intro':
    'Condividi audio unisce i computer della stessa rete privata in un gruppo, e ognuno riproduce il suono degli altri: a qualunque tu sia seduto, senti il resto. Ogni computer invia il proprio suono direttamente agli altri, intatto, e non rimanda mai ciò che riceve, quindi niente eco; il computer su cui ascolti applica il proprio EQ, le curve e il DSP. È diverso dal duplicare su un secondo dispositivo dello stesso computer.',
  'help.share.steps':
    'Su un computer apri Condividi audio, premi Aggiungi computer e poi Copia codice. Inizia a volume basso.\nSull’altro computer premi Aggiungi computer, incolla il codice in Codice dell’altro computer e premi Collega. I due computer si riproducono subito a vicenda. Collega altri computer allo stesso modo: ognuno entra in tutto il gruppo, e quelli che arrivano tramite un altro compaiono con Ricevi spento finché non lo accendi.\nIn Tutto il gruppo ogni computer ha due interruttori, Ricevi e Invia; Condividi spegne il suono di questo computer per tutti. Il tuo mix regola il volume di Questo PC e un livello per computer.\nPausa, Riprendi e Scollega sono nel menu di ogni computer. Un computer assente resta in elenco come Offline, e il gruppo si ritrova da solo dopo un riavvio, la sospensione, un’interruzione di rete o un cambio di motore.\nAttiva Fluid accanto a Condividi per musica su una connessione instabile. Aggiunge un piccolo buffer; disattivalo per ridurre il ritardo.\nSe un computer salvato resta offline, apri ••• e scegli Riconnetti. Riprova il codice salvato senza dimenticare il collegamento; se l’indirizzo è cambiato, incolla il codice attuale.\nUn brano suonato tramite Condividi audio porta il suono che il suo Auto EQ gli dà, quello del brano o quello del suo album. Qui suona solo se non hai un suono tuo per quel brano o il suo album; altrimenti suona il tuo, e Auto EQ lo dice. La riga di ogni computer dice quale suono è partito o arrivato.',
  'help.share.tip':
    'Il codice di connessione autorizza il collegamento: tienilo privato. Con il motore FluidEQ, questo computer mantiene il suo DSP mentre condivide, e il computer che riproduce il suo suono applica il proprio. Riprodurre e inviare insieme richiede Windows su quel computer; altrove un collegamento funziona in una sola direzione.',
  'help.share.keywords':
    'rete locale, LAN, wifi, altro PC, collegare computer, condividere audio, inviare audio, ricevere audio, trasmettere audio, streaming audio, due direzioni, bidirezionale, collega, scollega, pausa, riprendi, volume, gruppo, aggiungi computer, ricevi, invia, condividi, mix, offline, più computer',
  'help.share.mix':
    'Il volume di questo PC e un livello per ogni computer che senti.',
  'help.share.outputName': 'Uscita',
  'help.share.output': 'Dove questo computer suona il gruppo.',
  'help.share.add':
    'Copia il codice di questo computer, o incolla quello di un altro e premi Collega.',
  'help.share.shareSwitch':
    'Condividi manda il suono di questo computer a tutto il gruppo; Fluid accanto aggiunge un piccolo margine per una connessione che si inceppa.',
  'help.share.switchesName': 'Ricevi e Invia',
  'help.share.switches':
    'Ricevi suona quel computer qui; Invia suona questo là. Il suo menu ••• lo mette in pausa, lo riprende, lo ricollega o lo scollega.',
  'help.share.laneName': 'Cosa suona',
  'help.share.lane':
    'Il brano di quel computer e il suo suono come arriva, con il ritardo in ogni direzione.',

  'help.trouble.title': 'Quando il suono non va',
  'help.trouble.intro':
    'Inizia da sorgente e uscita, poi isola il livello. Un grafico, un preset salvato o un interruttore attivo da soli non provano che il suono abbia raggiunto il dispositivo giusto. Il menu Aiuto porta anche alla risoluzione dei problemi audio, alle segnalazioni e al Forum.',
  'help.trouble.steps':
    'Nessun suono: verifica che la riproduzione sia avviata, che sia scelta l’uscita giusta, che il volume sia alzato e che il dispositivo sia collegato. Controlla se Un solo lettore ha messo in pausa un’altra sorgente.\nL’EQ non cambia nulla: verifica che il tasto di accensione in cima alla colonna di sinistra sia acceso e che l’uscita non mostri il badge DISATT.; se lo mostra, premi Attiva. Se l’avviso del motore dice che non è in funzione, premi Riavvia l’audio di Windows.\nTutto sembra a posto e l’EQ continua a non fare nulla: Windows potrebbe suonare la musica scavalcando il motore. L’avviso lo dice e offre, con una pressione, di spostare il motore dove Windows lo userà; costa una richiesta di permesso e un secondo di silenzio.\nDistorsione o troppi bassi: lascia attivo Normalizza automaticamente, riduci i rinforzi ed escludi gli strati uno alla volta. Se persiste, usa Segnala un problema e controlla il rapporto prima di inviarlo.',
  'help.trouble.tip':
    'F1 apre questa guida e Ctrl + K l’elenco di tutti i tasti. Esc chiude prima la schermata ingrandita, poi la guida. Se l’interfaccia è troppo grande, Ctrl + 0 azzera lo zoom. Processi, nel menu delle azioni, mostra cosa sta facendo ogni parte di FluidEQ.',
  'help.trouble.keywords':
    'non funziona, non si sente niente, audio distorto, audio a scatti, bug, errore, crash, gracchiare, crepitio, scoppiettii, clipping, saturazione, volume basso, troppo forte, rimbombo, riavviare audio, reset zoom, troppo piccolo, segnalare problema, assistenza, supporto tecnico, scorciatoie da tastiera, tasti rapidi, hotkey',
  'help.trouble.noticeName': 'L’avviso del motore',
  'help.trouble.notice':
    'Dice quale uscita il motore non raggiunge e perché, in alto nella finestra sopra la pagina oscurata, appena vi si sente suono. La finestra aspetta la tua risposta; Esc rimanda l’avviso.',
  'help.trouble.useApo':
    'Passa invece a Equalizer APO, dalla finestra del motore.',
  'help.trouble.restart':
    'Riavvia l’audio di Windows, che di solito riporta il motore. Windows chiede il permesso.',

  'help.forum.title': 'Chiedi nel Forum',
  'help.forum.intro':
    'Il Forum porta nell’app le GitHub Discussions di FluidEQ: annunci, idee, domande e regolazioni di cui le persone vanno fiere. Chiunque può leggere; per scrivere usi il tuo account GitHub, non un account FluidEQ.',
  'help.forum.steps':
    'Apri Aiuto → Forum e scegli una categoria: Annunci, Generale, Idee, Sondaggi, Q&A, Vetrina, Trucchi e consigli o Sostieni FluidEQ. Novità per te raccoglie ciò che è arrivato dall’ultima visita, e Segnalazioni elenca i problemi segnalati su GitHub.\nCerca nel forum, oppure apri un argomento per leggere le risposte.\nPremi Accedi con GitHub, completa nel browser, poi pubblica un Nuovo argomento o una risposta.\nPreset e Gaming presets raccolgono ciò che condividono i membri: un post lì mostra il suo preset o profilo gaming come una scheda.',
  'help.forum.tip':
    'Tutto ciò che pubblichi è pubblico su GitHub con il tuo nome GitHub. In Q&A, segna la risposta che ha funzionato, così chi arriva dopo la trova. Il numero giallo di ogni sezione indica le discussioni con attività che non hai visto; Problemi conta quelli aperti. Le discussioni e le risposte lasciate a metà restano salvate quando esci. Premi l’immagine di un post per ingrandirla dentro FluidEQ.',
  'help.forum.keywords':
    'community, comunità, suggerimenti, proposte, feedback, chiedere aiuto, supporto, contattare, sviluppatore, FAQ',
  'help.forum.boardsName': 'Bacheche',
  'help.forum.boards':
    'Ogni bacheca con il suo conteggio. Novità per te raccoglie ciò che è arrivato dall’ultima visita, e Issues elenca i problemi segnalati su GitHub.',
  'help.forum.textSize':
    'Ingrandisce o rimpicciolisce il testo del Forum e di questa guida.',
  'help.forum.meName': 'Il tuo account GitHub',
  'help.forum.me':
    'Con chi pubblichi. Esci lascia il Forum leggibile e smette di pubblicare.',
  'help.forum.newTopic':
    'Nuovo argomento avvia una discussione; Segna tutto come letto azzera i conteggi, e la freccia scarica le novità.',
  'help.forum.search':
    'Cerca negli argomenti e nelle risposte di tutte le bacheche.',
  'help.forum.topicsName': 'Argomenti',
  'help.forum.topics':
    'Prima l’attività più recente, ognuno con la sua bacheca, il suo stato, le risposte e i voti. Aprine uno per leggerlo e rispondere.',
  'help.games.profiles':
    'Apri Profili di gioco per cercare per profilo, gioco, curva o catena. Quelli di FluidEQ, In evidenza e Community hanno ciascuno il loro posto, e ogni tipo di gioco il suo colore. I tuoi profili salvati mostrano curva, livelli del filtro Gioco, catena e Condividi. Usa per un gioco crea una nuova copia.',
  'help.mic.title': 'Il suono del tuo microfono',
  'help.mic.intro':
    'La scheda Microfono dà a ogni microfono un rack per la voce tutto suo. Il FluidEQ Engine lo esegue sul microfono stesso, così Discord, OBS, un gioco o una chiamata sentono la tua voce come l’hai modellata. Serve il FluidEQ Engine.',
  'help.mic.steps':
    'Apri Microfono nell’intestazione e scegli il tuo microfono in alto: diventa il microfono che registrano le app e le chiamate di Windows, e un avviso ti dice quando ne registrano un altro, con un clic per rimettere il tuo. Se FluidEQ non è ancora su di esso, premi Configura su questo microfono; Windows chiede il permesso una volta.\nScegli un Profilo microfono per uso — Streaming, Podcast, Chat di gioco, Riunioni —, per microfono, per cantare o un effetto voce. Imposta ogni stadio per una voce; uno stadio che cambi segna il profilo come regolato, e Ripristina lo riporta.\nPremi uno stadio nella barra per aprirlo. Ognuno ha il suo interruttore, un indicatore che si muove con la tua voce e il ritardo che aggiunge; uno stadio spento sparisce del tutto dal suono.\nParla e guarda il disegno: tenue è ciò che il microfono capta, brillante ciò che sentono gli altri, e il grigio che si vede è ciò che i filtri hanno tolto. Ascolta il risultato finale te lo fa sentire; usa le cuffie, altrimenti fischia.\nEffetti propri del microfono mostra ciò che il produttore del microfono mette sulla tua voce prima di FluidEQ. Spegnerli evita di pulire la voce due volte; Windows chiede il permesso e, riaccesi, tornano esattamente com’erano.\nSotto, In Windows, attorno a questo microfono mostra cosa fa Windows stesso con il microfono: se è quello predefinito e quello predefinito per le chiamate, la modalità chiamata Bluetooth, un’amplificazione o il guadagno automatico del driver, Ascolta il dispositivo, le app che lo stanno registrando, un’app che può prenderlo solo per sé e le chiamate che abbassano gli altri suoni. FluidEQ li legge soltanto: quelli che rovinano la voce accendono l’ultima riga della barra laterale, Guarda di nuovo li rilegge, e si cambiano nelle impostazioni audio di Windows.',
  'help.mic.tip':
    'Uno stadio spento lascia intatta la voce e non aggiunge ritardo: se Ritardo è alto, spegni ciò che non ti serve. Con Equalizer APO la scheda Microfono non ha dove funzionare.',
  'help.mic.keywords':
    'microfono, mic, voce, streaming, obs, discord, podcast, chiamate, riunioni, cancellazione del rumore, soppressione del rumore, noise gate, gate, de-esser, compressore, limitatore, riverbero, effetti voce, cantare, microfono usb, microfono cuffie, effetti propri, microfono predefinito, chiamate, vivavoce bluetooth, modalità chiamata, amplificazione del microfono, guadagno automatico, ascolta il dispositivo, modalità esclusiva, ducking',
  'help.mic.own':
    'Ciò che il produttore del microfono mette sulla tua voce prima di FluidEQ, e ciò che Windows fa attorno al microfono. Il suo interruttore chiede il permesso a Windows in entrambi i sensi.',
  'help.mic.master':
    'Accende o spegne tutto il rack della voce di questo microfono.',
  'help.mic.stagesName': 'Gli stadi',
  'help.mic.stages':
    'Nell’ordine in cui la tua voce li attraversa, ognuno con il suo interruttore, un indicatore che si muove con la voce e il ritardo che aggiunge. Premine uno per aprirlo.',
  'help.mic.pick':
    'Il microfono che stai modellando, e quello che registrano le app e le chiamate di Windows; ognuno tiene il suo suono. La riga sotto dice se il motore ci sta lavorando ora.',
  'help.mic.pictureName': 'La tua voce',
  'help.mic.picture':
    'Tenue è ciò che il microfono capta, brillante ciò che sentono gli altri, e il grigio che si vede è ciò che i filtri hanno tolto.',
  'help.mic.profile':
    'Suoni di voce pronti per uso, per microfono, per cantare e come effetti voce. Una modifica segna il profilo come regolato; Ripristina lo riporta.',
  'help.mic.delay':
    'Quanto tutto il rack ritarda la tua voce, come lo misura il motore.',
  'help.window.camera':
    'Scatta un’immagine della finestra di FluidEQ e la mette negli appunti, pronta da incollare nel forum.',
};

export default help;
