/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import type en from '../en/mac';

const mac: Record<keyof typeof en, string> = {
  'app.processes.cpuHelp.mac':
    'Quota di tutti i processori del Mac negli ultimi due secondi.',
  'app.processes.gpuHelp.mac':
    'Quota della grafica del Mac negli ultimi due secondi, come la colonna % GPU di Monitoraggio Attività.',
  'app.processes.hint.mac':
    "macOS chiama ognuno di questi come l'app, perché sono lo stesso programma. Questo è ciò che ciascuno fa davvero per FluidEQ.",
  'app.processes.ioHelp.mac':
    'Quanto ogni processo legge dal disco e vi scrive al secondo, negli ultimi due secondi.',
  'app.processes.ioNote.mac':
    'I/O conta quanto ogni processo legge dal disco e vi scrive, come il pannello Disco di Monitoraggio Attività.',
  'app.processes.memoryHelp.mac':
    'Quanto ogni processo occupa da solo nella RAM, contando una volta sola ciò che è condiviso: la colonna Memoria di Monitoraggio Attività.',
  'app.processes.name.systemEngine.mac': 'Motore FluidEQ (l’audio del Mac)',
  'app.processes.totalWhat.mac':
    'Tutte le righe sopra. Un programma che FluidEQ apre solo per te, come il browser, non è FluidEQ e non compare.',
  'app.processes.what.devices.mac':
    "Avviato da Chromium quando l'app chiede a macOS quali dispositivi audio ci sono; la stessa richiesta elenca anche quelli video. Non apre alcuna fotocamera e non registra nulla.",
  'app.processes.what.engine.mac':
    "Il motore proprio di FluidEQ. Decodifica ciò che ascolti e applica l'equalizzatore strada facendo. È un programma a sé, per questo macOS lo colloca lontano dagli altri.",
  'app.processes.what.meter.mac':
    'Misura i valori di questo elenco come Monitoraggio Attività, così la somma torna. È attivo solo mentre questo elenco è aperto.',
  'app.processes.what.sharePlayback.mac':
    'Riproduce il suono che un altro FluidEQ condivide con questo Mac e avvia le acquisizioni audio, così ciò che questo Mac invia non riporta mai indietro quel suono. È attivo solo mentre uno di questi è in uso.',
  'app.processes.what.systemEngine.mac':
    'L’equalizzatore, applicato a tutto ciò che il tuo Mac riproduce. È un programma di FluidEQ, quindi la sua memoria e la sua CPU contano nel totale.',
  'app.processes.what.volume.mac':
    'Segue il volume e il muto di macOS per i cursori del volume di FluidEQ, e lo imposta quando ne sposti uno. È attivo solo mentre un cursore è sullo schermo.',
  'convolution.notice.fluid.mac':
    'Il catalogo scaricabile è fornito da AutoEq. Ogni download corrisponde alla frequenza a cui macOS fa funzionare la tua uscita, e il motore FluidEQ converte da solo qualsiasi altra frequenza.',
  'dsp.latency.hint.mac':
    'Ritardo aggiunto dall’elaborazione del motore. macOS, dispositivo e rete sono esclusi.',
  'dsp.latency.note.mac':
    'Buffer segnalati dal motore alla frequenza attuale. macOS, dispositivo e rete sono esclusi.',
  'dsp.normalizer.liveGuidance.mac':
    'Il livellamento dal vivo segue il brano indicato da macOS. Un passaggio forte abbassa il guadagno per il resto del brano; il successivo mantiene quel livello, a meno che non sia molto più quieto. I brani già ascoltati sono livellati dal primo secondo. Il guadagno sale al massimo di 6 dB entro il margine sui picchi; l’obiettivo non è garantito. Disattiva e riattiva per una nuova analisi. Non ripara la distorsione esistente.',
  'dsp.surround.onHint.mac':
    "Applica il rack a ogni canale di un'uscita 5.1 o 7.1, seguendo l'impostazione di macOS, con una sola decisione di livello per tutti.",
  'eq.smart.error.noAudioTrack.mac':
    'macOS non ha fornito un flusso audio di sistema.',
  'extraOutput.ambiguous.mac':
    'Due uscite hanno lo stesso nome, quindi FluidEQ non può capire quale intendi. Rinominane una in Configurazione MIDI Audio.',
  'extraOutput.unmatched.mac':
    'macOS elenca questa uscita ma FluidEQ non riesce a raggiungerla, quindi non è possibile duplicare su di essa.',
  'features.presetFor.audio.mac':
    'Per regolare il suono di ogni programma: EQ, DSP e Laboratorio gaming',
  'gaming.addDialog.installed.mac': 'Trovato su questo Mac',
  'graph.sceneTint.appIconHint.mac':
    'L’icona del Dock con i colori della finestra. Disattivato, resta l’icona di FluidEQ.',
  'help.denoise.intro.mac':
    'Riduzione del rumore attenua fruscio, ronzio di rete e click. Con il motore FluidEQ lavora dal vivo su qualsiasi cosa il Mac riproduca; il pulitore vocale neurale e il rumore di fondo analizzato sono per i brani della Libreria. Una riduzione più forte non è automaticamente migliore.',
  'help.dsp.intro.mac':
    'Il rack DSP è una catena di stadi da studio. Con il motore FluidEQ elabora tutto ciò che il Mac riproduce; con Equalizer APO elabora le tracce audio della Libreria. Resta spento mentre FluidEQ è spento.',
  'help.games.add.mac':
    'Aggiunge un gioco da Steam, da Epic o dalla cartella Applicazioni, oppure qualsiasi programma aperto ora. Sono esclusi FluidEQ, il Finder, le app di sistema e i launcher stessi.',
  'help.library.tip.mac':
    'Trascina musica sulla Libreria per riprodurla. La Libreria ha bisogno dei file dove li ha trovati: ricollega il disco o aggiungi di nuovo una cartella spostata. Un brano il cui file non si apre viene saltato, e la barra dice quale.',
  'help.player.output.mac':
    'Dove va il suono: l’uscita da cui riproduce macOS.',
  'help.player.source.mac':
    'Da dove arriva il brano: la Libreria, Media online, Karaoke, un altro computer o un altro programma di questo Mac. Premerlo apre quella pagina nell’app completa.',
  'help.player.theme.mac':
    'La Luminosità del lettore, separata da quella dell’app completa; la Trasparenza su una scena, o la Tinta della finestra su uno stile standard; la Sfocatura e la Luce del giorno di una scena; e Colora l’icona, spenta all’inizio, per l’icona del Dock nei colori della finestra.',
  'help.player.tip.mac':
    'Il volume del lettore è quello del tuo computer, lo stesso della barra dei menu, quindi regola il livello di tutto ciò che il computer riproduce. Se il lettore finisce fuori dallo schermo, fai clic destro su FluidEQ nella barra dei menu e scegli Ripristina la finestra. Quando il suono di un gioco è attivo, il suo pulsante mostra solo il nome per stare nel lettore compatto.',
  'help.player.volume.mac':
    'Il volume del tuo computer, lo stesso di macOS: regola il livello di tutto ciò che il computer riproduce.',
  'help.profiles.onePlayer.mac':
    'Avviare qualcosa in FluidEQ mette in pausa ciò che suona altrove sul Mac, e viceversa.',
  'help.profiles.output.mac':
    'L’uscita con cui stai ascoltando, con il profilo che riproduce e la batteria per le cuffie Bluetooth. DISATT. significa che il tuo EQ non la raggiunge; ATTIVO, che macOS sta riproducendo attraverso di essa.',
  'help.profiles.steps.mac':
    'Verifica l’uscita in cima alla scheda Uscita prima di modificare; per le cuffie Bluetooth, lì accanto c’è la batteria. Nuovo profilo conserva un suono; Aggiorna salva le modifiche e Ripristina recupera le impostazioni salvate.\nIl suono proprio di ogni brano ora è in EQ automatico, nella pagina EQ: un brano mantiene il suo preset, il Tono e l’EQ su ogni uscita, e la Libreria ne imposta uno per un album.\nApri Seconda uscita, attiva un dispositivo e imposta il livello. Scegli il suo profilo subito sotto, oppure premi Modifica suono per cambiarne il suono nella pagina EQ senza cambiare l’uscita principale; Fine o Modifica uscita principale ti riportano indietro.\nOgni seconda uscita tiene il tempo da sola e mostra il suo ritardo in millisecondi; con Condividi audio, il suono di un altro computer mostra il proprio ritardo, rete compresa.\nIl profilo di una seconda uscita si rinomina con la matita accanto, dove lo scegli.',
  'help.queue.actions.mac':
    'Riproduci, Casuale, Aggiungi alla coda, Mostra nel Finder e il menu dell’album: Preferiti, playlist, Modifica tag e altro.',
  'help.room.tip.mac':
    'Su un Mac, film e giochi inviano i canali surround solo a un’uscita configurata con altrettanti diffusori: apri Configurazione MIDI Audio, scegli l’uscita e premi Configura altoparlanti. Cuffie, AirPods e altoparlanti del Mac sono stereo, che la Stanza mette davanti a te o distribuisce intorno a te.',
  'help.share.mix.mac':
    'Il volume di questo Mac e un livello per ogni computer che senti.',
  'help.share.steps.mac':
    'Su un computer apri Condividi audio, premi Aggiungi computer e poi Copia codice. Inizia a volume basso.\nSull’altro computer premi Aggiungi computer, incolla il codice in Codice dell’altro computer e premi Collega. I due computer si riproducono subito a vicenda. Collega altri computer allo stesso modo: ognuno entra in tutto il gruppo, e quelli che arrivano tramite un altro compaiono con Ricevi spento finché non lo accendi.\nIn Tutto il gruppo ogni computer ha due interruttori, Ricevi e Invia; Condividi spegne il suono di questo computer per tutti. Il tuo mix regola il volume di Questo Mac e un livello per computer.\nPausa, Riprendi e Scollega sono nel menu di ogni computer. Un computer assente resta in elenco come Offline, e il gruppo si ritrova da solo dopo un riavvio, la sospensione, un’interruzione di rete o un cambio di motore.\nAttiva Fluid accanto a Condividi per musica su una connessione instabile. Aggiunge un piccolo buffer; disattivalo per ridurre il ritardo.\nSe un computer salvato resta offline, apri ••• e scegli Riconnetti. Riprova il codice salvato senza dimenticare il collegamento; se l’indirizzo è cambiato, incolla il codice attuale.\nUn brano suonato tramite Condividi audio porta il suono che il suo Auto EQ gli dà, quello del brano o quello del suo album. Qui suona solo se non hai un suono tuo per quel brano o il suo album; altrimenti suona il tuo, e Auto EQ lo dice. La riga di ogni computer dice quale suono è partito o arrivato.',
  'help.share.tip.mac':
    'Il codice di connessione autorizza il collegamento: tienilo privato. Con il motore FluidEQ, questo computer mantiene il suo DSP mentre condivide, e il computer che riproduce il suo suono applica il proprio. Riprodurre e inviare insieme richiede Windows o macOS su quel computer; altrove un collegamento funziona in una sola direzione.',
  'help.start.steps.mac':
    'Installa FluidEQ e aprilo. La prima volta che raggiunge il tuo audio, macOS chiede se FluidEQ può registrare ciò che riproduce il tuo Mac: consentilo.\nScegli il dispositivo d’ascolto nella scheda Uscita del pannello del suono. Premi il tasto di accensione in cima alla colonna di sinistra e lascia attivo Normalizza automaticamente.\nMetti un brano, apri EQ → Bande, sposta un po’ il cursore di una banda e confronta con il tasto di accensione spento e acceso.',
  'help.start.tip.mac':
    'Su un Mac il motore FluidEQ è incluso nell’app e funziona finché FluidEQ è aperto: chiudilo e l’audio va direttamente agli altoparlanti. Servono macOS 14.4 o successivo e FluidEQ consentito in Privacy e sicurezza › Registrazione schermo e audio di sistema.',
  'help.trouble.steps.mac':
    'Nessun suono: verifica riproduzione, uscita, volume e collegamento. Un solo lettore potrebbe aver messo in pausa un’altra sorgente.\nL’EQ non cambia nulla: verifica che il tasto di accensione in cima alla colonna di sinistra sia acceso. Se un avviso dice che FluidEQ non sente l’audio del tuo Mac, premi Apri Impostazioni di Sistema e consenti FluidEQ in Registrazione schermo e audio di sistema.\nAncora nessun cambiamento: chiudi FluidEQ e riaprilo. Mentre è chiuso, l’audio va direttamente agli altoparlanti, e il motore riparte con lui.\nDistorsione o bassi eccessivi: lascia attivo Normalizza automaticamente, riduci i rinforzi e spegni un livello alla volta. Se persiste, usa Segnala un problema e rivedi la segnalazione prima di inviarla.',
  'help.tune.steps.mac':
    'Apri DSP e premi Regola con l’IA in alto, oppure nella Libreria fai clic destro su un brano, un album o più brani selezionati, o apri il menu ⋯ di una cartella, una playlist o un genere, e scegli Regola con l’IA: la chat si apre accanto alla pagina, nella Libreria a destra di In coda, e comincia da sola con quel disco. Il pannello del suono si ripiega finché è aperta. Trascina il bordo per cambiarne la larghezza; la × la chiude. Nella Libreria, il tasto accanto a In coda la riapre e mostra un anello che gira mentre la chat o Smart EQ lavorano.\nNomina un riferimento: un brano della tua Libreria, un artista, un genere, quello che suona ora o solo parole, come «metal, ma meno aspro». Scrivi @ nella casella, o premi Fissa sopra di essa, per fissare al messaggio un brano della Libreria, quello che suona, un preset, un genere, un artista o un suono che nomini. Un brano fissato resta il riferimento anche quando il lettore passa al successivo, e «L’uscita, così come suona ora» regola quello che suona. Fissa un album e FluidEQ misura tutti i suoi brani, i primi venti se ne ha di più, così l’assistente regola un solo preset per tutto l’album. Dalle tue parole capisce se creare un nuovo preset o modificare quello che suona. Prima del primo messaggio il riquadro elenca ogni tipo di riferimento: premine uno per aprire la sua lista.\nL’assistente misura i brani che sceglie senza riprodurli, ascolta per qualche secondo quello che suona quando gli serve e legge le note di genere e i preset di FluidEQ. Le sue schede mostrano cosa ha misurato, e ogni bozza dice su cosa si basa: misurato, ascoltato, le note di FluidEQ o la sola conoscenza. Se la musica si ferma, o parte un altro brano, l’ascolto va in pausa, ti chiede di farla ripartire e poi continua.\nUna bozza cambia la Curva e gli stadi del rack, mai il Normalizzatore, la Stanza o la Dissolvenza incrociata. Prima di partire può essere verificata su uno dei tuoi brani, e viene rifiutata se supererebbe −1 dBTP di picco o cambierebbe troppo la loudness. Se tre di fila vengono rifiutate, l’assistente fa suonare la più vicina e dice che cosa non rispetta.\nMentre una bozza suona, Prima e Bozza sulla sua scheda ti fanno confrontare. Tieni per questo brano o Tieni per questo album ne fa il suono di quel disco: suona ogni volta che suona, dopo torna il tuo, e un piccolo file accanto alla musica lo porta su un altro computer. Come preset lo tiene tra i tuoi. Ripristina rimette il suono di prima della chat, e ogni bozza precedente conserva Ascolta questa. Per una cartella, una playlist, un genere o più brani, Tieni per questi brani salva la bozza come un tuo preset e la dà a ciascuno.\nOgni disco che regoli ha una sua scheda sotto la testata del pannello, e lavorano insieme; una scheda a riposo si può chiudere, e la sua conversazione resta in Chat precedenti. Uno solo alla volta suona sull’uscita: una regolazione che deve aspettare dice chi la occupa e riparte da sola appena è libera, con Vai a quella regolazione, Scarta quella bozza e Smetti di aspettare. Nella Libreria, un album in regolazione porta un segno sulla copertina.\nUna bozza che modifica un preset suona come quel preset, con il nome «Disco (modificato)», e resta attiva quando il brano successivo chiede lo stesso preset. Se modifica uno dei tuoi, Aggiorna, accanto a Salva, mette il suono nel preset stesso; i preset di FluidEQ non vengono mai cambiati.\nUna conversazione segue il suo disco: regola di nuovo lo stesso brano o album e torna la sua. Il menu ⋯ in alto contiene la dimensione del testo, i tuoi account Claude e Usa la tua IA, con cui un’IA che usi già regola il tuo suono con gli stessi strumenti: lo spiega il capitolo Usa la tua IA.',
  'help.window.actions.mac':
    'Tre colonne. Comandi e comportamento: il motore, il Tasto acceso/spento (una scorciatoia che spegne e riaccende tutta l’elaborazione di FluidEQ mentre un’altra app è in primo piano; all’inizio nessuna, e una scheda sopra le altre finestre conferma ogni cambio), l’importazione di impostazioni EQ o di una risposta all’impulso, Processi, Ripristina tutte le impostazioni, le animazioni, Apri al login e la lingua. Aspetto: ogni parte che indossa la finestra, con la sua immagine, per sceglierne un’altra in Plus o toglierla; Luminosità, Tinta e il suo secondo colore, Colora l’icona e Zoom. Funzioni: le parti di FluidEQ che girano.',
  'help.window.steps.mac':
    'Apri una pagina dall’intestazione: Plus, Condividi audio, Laboratorio gaming, EQ, DSP, Libreria, Karaoke, Media online.\nPremi il tasto di accensione in cima alla colonna di sinistra per accendere FluidEQ, e lascia attivo Normalizza automaticamente, così nessun rinforzo va in saturazione.\nPremi il misuratore di livello per passare allo stile successivo; con ⌘ torni al precedente.\nNel menu ≡, porta la Luminosità dove vuoi, dal tutto scuro al tutto bianco, e dai alla Tinta un secondo colore per disegnare le bande, il titolo e i controlli accesi in una sfumatura tra i due.\nPer attivare o disattivare da un’altra app, apri ≡ → Tasto acceso/spento e scegli una combinazione. All’inizio non ne è assegnata nessuna; l’avviso sopra le finestre conferma lo stato di FluidEQ.\nFai clic destro su un campo di testo per Taglia, Copia, Incolla e Seleziona tutto. La ricerca ignora maiuscole, accenti, spazi e punteggiatura: kpop trova K-pop.\nPremi il nome del preset sopra il segnale audio per sceglierne un altro; Usati di recente mostra anche il suono messo da un brano o da un album.\nZoom, nella colonna Aspetto del menu ≡, porta tutto al 75%, 100%, 125% o 150%, e Ctrl con +, − o 0 passa per le stesse quattro misure. Su uno schermo più stretto di 2K FluidEQ disegna già i comandi più piccoli, così al 100% ci sta altrettanto.\nNella colonna Funzioni del menu ≡, spegni le parti di FluidEQ che non usi: DSP, Laboratorio gaming, Libreria, Karaoke, Media online o Condividi audio. Spenta, una parte esce dall’intestazione e non gira più, subito e senza riavvio, e le sue impostazioni ti aspettano. Tutto, Suono e lettore, Solo elaborazione audio e Solo EQ delle cuffie ne cambiano diverse insieme; l’EQ, il motore audio e Plus restano sempre accesi.',
  'help.window.systemEq.mac':
    'Il tasto di accensione di FluidEQ: accende o spegne l’elaborazione per tutto ciò che il Mac riproduce. La riga sotto nomina il motore; diventa rossa quando il motore non raggiunge l’uscita che stai ascoltando, e allora una pressione chiede del motore.',
  'help.window.tip.mac':
    'Il menu Aiuto apre questa guida, Novità e Segnala un problema. Il menu ≡ accanto ha tre colonne. A sinistra: la scheda del motore, il Tasto acceso/spento, l’importazione di impostazioni EQ o di una risposta all’impulso, Processi, che mostra cosa sta usando ogni parte di FluidEQ, Ripristina tutte le impostazioni, le animazioni, Apri al login (FluidEQ parte allora nella barra dei menu e modella il tuo suono senza aprire finestre) e la lingua. Poi Aspetto, quello che indossa la finestra, ogni parte con la sua immagine: il tema della finestra con Luminosità e Tinta sotto (i due campioni della Tinta sono il colore della finestra e un secondo colore per una sfumatura), la skin DSP, lo stile del grafico, l’onda in alto, il misuratore, i cursori con la loro dimensione e le manopole. Premi una parte per sceglierne un’altra in Plus, o la sua × per toglierla. Sotto, Colora l’icona (spenta all’inizio; dà all’icona del Dock i colori della finestra) e Zoom. FluidEQ parte con Acciaio azzurrato, un tema che arriva con l’app: la sua × ti lascia la finestra semplice per sempre, e Ripristina tutte le impostazioni lo rimette. Per ultima, Funzioni, le parti di FluidEQ che girano. Gli avvisi si impilano in basso a destra nella finestra. L’interruttore dopo i menu trasforma la finestra nel Lettore compatto. Con lo zoom più grande, le schede che non ci stanno più passano in cima al menu ≡, prima le meno usate.',
  'karaoke.maker.transcriptionBody.mac':
    'FluidEQ scaricherà il modello {model} con licenza MIT da Hugging Face e lo terrà su questo Mac: una sola volta, circa 570 MB con accelerazione grafica e circa 1,1 GB senza. Il tuo audio non lascia mai questo computer. La prima esecuzione richiede qualche minuto e molta memoria.',
  'library.reveal.mac': 'Mostra nel Finder',
  'library.tags.problems.reveal.mac': 'Mostra nel Finder',
  'output.hint.mac':
    'Le modifiche si salvano nel profilo attivo e seguono questa uscita ogni volta che macOS la seleziona.',
  'remoteAudio.group.mute.mac': 'Silenzia questo Mac',
  'remoteAudio.group.thisPC.mac': 'Questo Mac',
  'remoteAudio.group.unmute.mac': 'Riattiva audio di questo Mac',
  'settingsReset.body.mac':
    'Il grafico e le sue scene, Colori della finestra, il lettore, la Libreria, il punto in cui era rimasta ogni pagina, le Animazioni, Apri al login e l’Illuminazione dinamica tornano come in una nuova installazione di FluidEQ.',
  'startup.label.mac': 'Apri al login',
  'tour.film.games.add.mac':
    'Premi Aggiungi un gioco e sceglilo tra i giochi di questo Mac.',
  'tour.level.point3.mac':
    'Normalizza automaticamente, sul preamplificatore dell’EQ, mantiene il suo livello quando macOS riapre un’uscita, invece di ripartire da capo.',
  'tour.tray.imageAlt.mac':
    'La barra dei menu del Mac con l’icona di FluidEQ e, sotto, una scheda che dice che FluidEQ sta modellando il suono.',
  'tour.tray.lead.mac':
    'Con «{startup}» attivo, FluidEQ parte nella barra dei menu quando accedi al Mac e modella il tuo suono dal primo secondo, senza finestre in mezzo.',
  'tour.tray.point2.mac':
    'L’icona nella barra dei menu apre la finestra, e il pulsante di chiusura della finestra la rimette lì.',
  'tour.tray.title.mac': 'FluidEQ parte nella barra dei menu',
  'tour.v27.also.tray.mac':
    'Un clic sull’icona di FluidEQ nella barra dei menu apre un menu tutto suo, nei suoi colori: acceso e spento, Normalizza automaticamente, cosa suona e Plus.',
  'update.mandatory.failedInstall.mac':
    'L’aggiornamento è stato scaricato, ma il programma di installazione non è partito. macOS potrebbe averlo rifiutato, oppure il file scaricato è danneggiato.',
};

export default mac;
