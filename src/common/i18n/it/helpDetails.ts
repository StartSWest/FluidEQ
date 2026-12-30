/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/** Detailed guides for the current sound and playback tools. */
const helpDetails = {
  'help.dynamics.title': 'Dinamica: passaggi deboli e forti',
  'help.dynamics.intro':
    'Dinamica è un compressore a tre bande: solleva i passaggi deboli e contiene quelli forti senza aggiungere ritardo. Funziona con musica, film, voce e suono dei giochi.',
  'help.dynamics.steps':
    'Apri DSP → Dinamica, attiva lo stadio e scegli un preset. Quelli per i giochi sono in Gaming Lab.\nLe bande coprono bassi sotto 150 Hz, medi da 150 Hz a 4 kHz e alti oltre 4 kHz. Lavora sulla banda del suono interessato.\nIn Alzare, Sotto stabilisce quando alzare i suoni deboli, Rapporto quanto e Fino a il guadagno massimo. Il rapporto 1:1 non modifica il suono.\nIn Trattenere, Sopra stabilisce quando ridurre i suoni forti e Rapporto con quale intensità. Abbassare la soglia fa intervenire più spesso.\nRegola Attacco e Rilascio, Mix per unire il segnale originale e Compensazione per il livello finale. Confronta a volume simile.\nOgni banda ha la sua curva: livello in ingresso in orizzontale, in uscita in verticale. Trascina un punto vuoto per scegliere dove inizia un’alzata o una trattenuta e uno pieno per la sua forza, oppure scrivi un valore esatto nella tabella sotto. Mentre suona, un punto percorre ogni curva e mostra cosa fa la banda in quel momento. Un avviso di aggiornamento del motore può riguardare solo il grafico dal vivo, mentre il suono è già elaborato.',
  'help.dynamics.tip':
    'Un sollevamento forte mette in evidenza anche il rumore. Riduci il mix per conservare più movimento originale.',
  'help.dynamics.keywords':
    'dynamics, compressor, compression, upward compression, downward compression, lift, hold, attack, release, mix, makeup, quiet passages, loud passages',
  'help.deesser.title': 'De-esser: addolcire le voci aspre',
  'help.deesser.intro':
    'Riduce S, T e SH aggressive quando compaiono. Quattro gruppi definiscono cosa ascolta, cosa riduce, la velocità e la zona stereo trattata.',
  'help.deesser.steps':
    'Apri DSP → De-esser, attivalo e prova un preset su una voce sibilante.\nIn Trova, racchiudi il suono fastidioso tra le frequenze inferiore e superiore. Aumenta Sensibilità senza far reagire ogni nota brillante.\nIn Riduci, Spettrale segue solo le frequenze coinvolte; Acuti abbassa la banda alta. Voce intera abbassa tutto ed è pensato per una voce isolata. Regola riduzione massima e larghezza disponibile.\nIn Tempi, regola la cattura dell’inizio e il ritorno degli alti. In Dove, Centro concentra il lavoro sulla voce centrale e Risparmia i piatti protegge i colpi brillanti.\nAttiva Isola per sentire solo ciò che viene tolto, poi disattivalo per giudicare la registrazione intera. Il grafico segue il controllo che stai regolando.\nSalva l’impostazione nella barra dello stadio e anche l’intera catena per mantenere la combinazione: un’altra catena può sostituire più stadi.',
  'help.deesser.tip':
    'Se la voce perde naturalezza o la musica perde aria, riduci sensibilità o attenuazione massima. È elaborazione della riproduzione, non del microfono.',
  'help.deesser.keywords':
    'de-esser, deesser, de essing, sibilance, sharp voice, harsh voice, spectral, centre only, center only, cymbals, isolate',
  'help.knobeq.title': 'EQ a manopole: modella il suono a orecchio',
  'help.knobeq.intro':
    'L’EQ a manopole è un equalizzatore che si suona come una console analogica: bassi, medi e alti su manopole, nessuna curva da guardare, e Trama per il colore delle valvole, del nastro o dei trasformatori. Suona subito dopo l’Equalizzatore nel rack e non aggiunge ritardo.',
  'help.knobeq.steps':
    'Apri DSP → EQ a manopole e accendilo. Parti da un preset come Vinile caldo o Aria aperta; le frecce accanto li scorrono.\nOgni gamma ha tre manopole. Guadagno la alza o la abbassa fino a 12 dB. Freq. fissa dove agisce: da 30 a 300 Hz per i bassi, da 200 Hz a 6 kHz per i medi, da 2 a 20 kHz per gli alti.\nFuoco fissa la forma. Per bassi e alti va da uno shelving, che sposta tutto oltre Freq., a una campana intorno a essa; per i medi, da una campana larga a una stretta. Qualunque sia il Fuoco, a Freq. senti esattamente il Guadagno.\nAlza Trama per aggiungere colore analogico e scegline il tipo con le spie accanto: Valvola, Nastro, Ferro, Transistor o Seta. Punta un nome per leggere cosa fa; la spia accesa brilla di più quanto più alta è Trama.\nLe due lancette mostrano il livello di uscita, sinistra e destra, come lo senti.\nRipristina mette ogni gamma piatta e Trama a zero; Salva tiene le manopole come un preset tuo. Ctrl+clic su una manopola la riporta al suo valore.\nCon un FluidEQ Engine più vecchio, la pagina dice che l’EQ a manopole richiede il più recente e propone l’aggiornamento quando è pronto; intanto il resto del rack continua a suonare.',
  'help.knobeq.tip':
    'Confronta a un volume simile: un’enfasi spesso suona meglio solo perché è più forte. Un po’ di Trama basta; i preset ne usano tra il 15 e il 50 %.',
  'help.knobeq.keywords':
    'eq a manopole, knob eq, manopole, controlli di tono, bassi, medi, alti, guadagno, frequenza, fuoco, shelving, shelf, campana, bell, q, analogico, console, vintage, caldo, calore, trama, texture, colore, saturazione, armoniche, valvola, nastro, ferro, trasformatore, transistor, seta, lancette, vu meter, preset',
  'help.knobeq.presets':
    'Sette preset da cui partire, con i tuoi salvati per primi. Le frecce li scorrono; gira una manopola e compare Personalizzato.',
  'help.knobeq.reset':
    'Ripristina mette ogni gamma piatta e Trama a zero, lasciando l’interruttore com’è. Salva tiene le manopole come un preset tuo.',
  'help.knobeq.isolate':
    'Suona solo ciò che l’EQ a manopole cambia: ciò che aggiungono un’enfasi e Trama, e ciò che un taglio toglie. Un modo di ascoltare, mai salvato in un preset.',
  'help.knobeq.needles':
    'Il livello di uscita, sinistra e destra, come lo senti. La luce dietro le scale si scalda quando Trama sale.',
  'help.knobeq.bass':
    'Guadagno alza o abbassa i bassi fino a 12 dB, Freq. fissa dove, da 30 a 300 Hz, e Fuoco va da uno shelving a una campana.',
  'help.knobeq.mid':
    'Le stesse tre manopole per i medi, da 200 Hz a 6 kHz. Qui Fuoco va da una campana larga a una stretta.',
  'help.knobeq.treble':
    'Gli alti, da 2 a 20 kHz. Fuoco va da uno shelving, che sposta tutti gli alti sopra Freq., a una campana.',
  'help.knobeq.texture':
    'Quanto colore analogico si aggiunge, da niente al 100 %. A zero il suono passa intatto.',
  'help.knobeq.voices':
    'Il tipo di colore: Valvola è calda e rotonda, Nastro ammorbidisce i picchi, Ferro dà peso ai bassi, Transistor aggiunge mordente e Seta aria. La spia accesa è quella che suona.',
  'help.tune.title': 'Regola con l’IA',
  'help.tune.intro':
    'Regola con l’IA crea un profilo sonoro da un riferimento che nomini, in una chat accanto alla pagina DSP o alla Libreria. Funziona con il tuo piano Claude a pagamento, tramite Claude Code con l’accesso fatto su questo computer, come la chat dello Studio; FluidEQ non addebita nulla per questo. All’assistente arrivano ciò che scrivi e l’immagine che aggiungi, nomi (brani, artisti, album, generi, playlist, cartelle, preset, dispositivi), se un brano che non è nella tua Libreria è riprodotto dal Karaoke o da un altro programma, e numeri sulla tua musica e sul tuo suono, mai l’audio.',
  'help.tune.steps':
    'Apri DSP e premi Regola con l’IA in alto, oppure nella Libreria fai clic destro su un brano, un album o più brani selezionati, o apri il menu ⋯ di una cartella, una playlist o un genere, e scegli Regola con l’IA: la chat si apre accanto alla pagina, nella Libreria a destra di In coda, e comincia da sola con quel disco. Il pannello del suono si ripiega finché è aperta. Trascina il bordo per cambiarne la larghezza; la × la chiude. Nella Libreria, il tasto accanto a In coda la riapre e mostra un anello che gira mentre la chat o Smart EQ lavorano.\nNomina un riferimento: un brano della tua Libreria, un artista, un genere, quello che suona ora o solo parole, come «metal, ma meno aspro». Scrivi @ nella casella, o premi Fissa sopra di essa, per fissare al messaggio un brano della Libreria, quello che suona, un preset, un genere, un artista o un suono che nomini. Un brano fissato resta il riferimento anche quando il lettore passa al successivo, e «L’uscita, così come suona ora» regola quello che suona. Fissa un album e FluidEQ misura tutti i suoi brani, i primi venti se ne ha di più, così l’assistente regola un solo preset per tutto l’album. Dalle tue parole capisce se creare un nuovo preset o modificare quello che suona. Prima del primo messaggio il riquadro elenca ogni tipo di riferimento: premine uno per aprire la sua lista.\nL’assistente misura i brani che sceglie senza riprodurli, ascolta per qualche secondo quello che suona quando gli serve e legge le note di genere e i preset di FluidEQ. Le sue schede mostrano cosa ha misurato, e ogni bozza dice su cosa si basa: misurato, ascoltato, le note di FluidEQ o la sola conoscenza. Se la musica si ferma, o parte un altro brano, l’ascolto va in pausa, ti chiede di farla ripartire e poi continua.\nUna bozza cambia la Curva e gli stadi del rack, mai il Normalizzatore, la Stanza o la Dissolvenza incrociata. Prima di partire può essere verificata su uno dei tuoi brani, e viene rifiutata se supererebbe −1 dBTP di picco o cambierebbe troppo la loudness. Se tre di fila vengono rifiutate, l’assistente fa suonare la più vicina e dice che cosa non rispetta.\nMentre una bozza suona, Prima e Bozza sulla sua scheda ti fanno confrontare. Tieni per questo brano o Tieni per questo album ne fa il suono di quel disco: suona ogni volta che suona, dopo torna il tuo, e un piccolo file accanto alla musica lo porta su un altro computer. Come preset lo tiene tra i tuoi. Ripristina rimette il suono di prima della chat, e ogni bozza precedente conserva Ascolta questa. Per una cartella, una playlist, un genere o più brani, Tieni per questi brani salva la bozza come un tuo preset e la dà a ciascuno.\nOgni disco che regoli ha una sua scheda sotto la testata del pannello, e lavorano insieme; una scheda a riposo si può chiudere, e la sua conversazione resta in Chat precedenti. Uno solo alla volta suona sull’uscita: una regolazione che deve aspettare dice chi la occupa e riparte da sola appena è libera, con Vai a quella regolazione, Scarta quella bozza e Smetti di aspettare. Nella Libreria, un album in regolazione porta un segno sulla copertina.\nUna bozza che modifica un preset suona come quel preset, con il nome «Disco (modificato)», e resta attiva quando il brano successivo chiede lo stesso preset. Se modifica uno dei tuoi, Aggiorna, accanto a Salva, mette il suono nel preset stesso; i preset di FluidEQ non vengono mai cambiati.\nUna conversazione segue il suo disco: regola di nuovo lo stesso brano o album e torna la sua. Il menu ⋯ in alto contiene la dimensione del testo, i tuoi account Claude e Usa la tua IA, con cui un’IA che usi già regola il tuo suono con gli stessi strumenti: lo spiega il capitolo Usa la tua IA.\nCon Equalizer APO in tutto il sistema si sente solo la Curva; il resto della bozza suona nel lettore della Libreria.',
  'help.tune.tip':
    'Dopo una bozza, di’ con parole tue cosa cambiare, «meno bassi» o «voci più brillanti», o nomina un altro riferimento. Una bozza che suonava alla chiusura di FluidEQ suona ancora al prossimo avvio.',
  'help.tune.keywords':
    'smart eq, ia, ai, assistente, chat, regola con l’ia, regolare, profilo sonoro, suonare come un brano, riferimento, artista, genere, misurare, analizzare, bozza, confrontare, claude, claude code, @, fissa, nuovo preset, album, ascolta questa, aggiorna, cartella, playlist, questi brani, più brani, schede, in attesa dell’uscita',
  'help.ownai.title': 'Usa la tua IA',
  'help.ownai.intro':
    'Lascia che un’IA che usi già – Codex, Claude Code, Copilot di VS Code e altre – regoli il tuo suono con gli stessi strumenti di Regola con l’IA. Funziona solo su questo computer, con la tua chiave, e l’IA riceve nomi (brani, artisti, album, generi, playlist, cartelle, preset, dispositivi), se un brano che non è nella tua Libreria è riprodotto dal Karaoke o da un altro programma, e numeri sulla tua musica e sul tuo suono, mai l’audio.',
  'help.ownai.steps':
    'In Regola con l’IA, apri il menu ⋯, scegli Usa la tua IA e accendi il suo interruttore. FluidEQ si aggiunge da solo a ogni IA di questo computer e mostra com’è in ciascuna.\nPremi Apri accanto a un’IA per avviarla in una nuova conversazione: l’app Codex, Claude Code in un terminale, la chat di VS Code. Una conversazione già aperta non vede FluidEQ.\nIn Come si usa la richiesta è scritta per ciò che stai regolando: premi Regola con l’IA su un brano o un album, o nella barra del DSP, e nomina quel disco. Premila per copiarla, o chiediglielo con parole tue. Con la musica in riproduzione basta «regola l’album in riproduzione»: l’IA sa cosa suona.\nGuardala lavorare nel pannello: tutto ciò che legge, misura e prova, mentre lo fa, ma mai la sua chat. Il titolo dice quante IA sono collegate e ne nomina una solo mentre lavora. Tieni o Ripristina sopra il pannello, come in Regola con l’IA.\nFluidEQ tiene aggiornato da solo ogni collegamento. Uno vecchio viene riscritto, con una copia del file delle impostazioni accanto, e la sua riga dice Aggiornato; uno che hai cambiato a mano resta com’è, con Aggiorna. Strumenti e istruzioni nuovi arrivano alla tua IA nella sua prossima nuova conversazione.\nSpento, FluidEQ si toglie da ogni IA.',
  'help.ownai.tip':
    'Apri una nuova conversazione nella tua IA dopo averlo acceso: una già aperta non ha gli strumenti di FluidEQ.',
  'help.ownai.keywords':
    'tua ia, propria ia, codex, claude code, copilot, vs code, cursor, antigravity, agy, windsurf, mcp, assistente, agente, apri, copia per la tua ia, prompt, collegato, aggiorna, chiave, album in riproduzione',
  'help.ownai.switch':
    'Aggiunge FluidEQ a ogni IA di questo computer; spento, lo toglie.',
  'help.ownai.list':
    'Com’è FluidEQ in ogni IA: Collegato, Aggiornato, Non installato, o cosa non è andato, con Riprova o Aggiorna.',
  'help.ownai.open': 'Avvia quell’IA in una nuova conversazione.',
  'help.ownai.other':
    'L’indirizzo e la chiave, per un’IA che FluidEQ non conosce.',
  'help.ownai.examplesName': 'La tua richiesta',
  'help.ownai.examples':
    'Scritta per il brano o l’album su cui hai premuto Regola con l’IA. Premila per copiarla, poi incollala nella tua IA.',
  'help.ownai.key': 'Una chiave nuova annulla subito ogni copia della vecchia.',
  'help.normalizer.title': 'Normalizzatore e controllo del livello dal vivo',
  'help.normalizer.intro':
    'Il Normalizer cambia il livello della sorgente prima degli stadi creativi. I file della Libreria si possono misurare per intero; l’altro audio di sistema viene imparato mentre suona. Sta fuori dalle catene: sceglierne una non lo cambia mai.',
  'help.normalizer.steps':
    'Apri DSP → Normalizzatore e scegli Disattivato, True Peak o Loudness. Per l’audio esterno, la stessa scheda diventa Controllo livello live, con Protezione picchi e Livellamento live.\nIn True Peak, imposta il limite dei picchi. Questa modalità abbassa una sorgente se i picchi superano il limite; non amplifica le sorgenti più deboli.\nIn Loudness, imposta il livello obiettivo e il limite dei picchi. L’obiettivo riguarda i passaggi di tre secondi più forti; i clip più brevi usano il loudness integrato.\nNella Libreria, attendi la fine dell’analisi della sorgente. Leggi il loudness dei passaggi forti, quello integrato e il guadagno applicato. Il loudness integrato misura l’intera traccia.\nIn live, lascia suonare la sorgente durante l’apprendimento e osserva quando il guadagno viene mantenuto. Un passaggio più forte può ridurlo; i passaggi deboli conservano il livello relativo.\nPrima di alzare l’obiettivo, controlla il guadagno applicato e l’eventuale motivo del limite. Il margine dei picchi e il massimo incremento possono impedirne il raggiungimento. Confronta a un volume d’ascolto simile: lo stesso obiettivo per i passaggi forti non rende identico il loudness complessivo di ogni brano.',
  'help.normalizer.tip':
    'È diverso dalla normalizzazione automatica a sinistra, che crea margine per l’EQ, e da Master, che regola l’uscita finale. Nessuno ripara distorsioni già presenti.',
  'help.normalizer.keywords':
    'normalizer, normalisation, normalization, lufs, loudness target, true peak, peak ceiling, applied gain, leveling, live level control, learning source, holding gain',
  'help.crossfade.title':
    'Dissolvenza incrociata e curve di transizione personali',
  'help.crossfade.intro':
    'Sovrappone brani consecutivi della Libreria. È un’opzione di riproduzione separata dai filtri e non sfuma altre app o Karaoke.',
  'help.crossfade.steps':
    'Metti almeno due brani nella coda della Libreria. In DSP scegli Dissolvenza incrociata tra le opzioni di riproduzione e attivalo.\nImposta la durata e scegli potenza costante, morbida o lineare. Lascia arrivare il primo brano alla fine per ascoltare la transizione.\nScegli Personalizzata e trascina i punti delle curve in uscita e in entrata. Puoi anche selezionare un punto e usare le frecce della tastiera.\nOsserva le curve e la loro somma: tenerle entrambe alte può aumentare il volume della transizione.\nSalva curva conserva la forma con un nome nell’elenco; Reimposta forma riporta la forma modificabile all’inizio.',
  'help.crossfade.tip':
    'Se i controlli non sono disponibili, avvia un brano audio della Libreria. La curva cambia la transizione, non l’EQ dei brani.',
  'help.crossfade.keywords':
    'crossfade, fade, transition, overlap, dj, equal power, custom curve, save curve, outgoing, incoming',
  'help.gamefilter.title': 'Filtro Gioco: passi, ambiente e voci',
  'help.gamefilter.intro':
    'Ogni gioco ha controlli propri per indizi deboli, ambiente e dialoghi. Parti dal suo profilo e modifica la sua copia mentre ascolti.',
  'help.gamefilter.steps':
    'Apri Gaming Lab, seleziona un gioco e prova il suo suono se non è già caricato. Scegli Gioco tra le sue parti.\nAlza i passi per sentire passi deboli, ricariche e porte. Calm contiene gli eventi forti che distraggono; confronta prima di esagerare con entrambi.\nL’opzione per zoccoli e passi pesanti aumenta il peso grave di stivali, cavalli e veicoli. Spegnila se appesantisce troppo gli indizi.\nAmbiente abbassa o alza il fondo. Quando emerge un passo o un suono distinto lascia andare, per non abbassarlo insieme allo sfondo.\nDialogo avvicina una voce centrale. Fare spazio abbassa leggermente il resto mentre qualcuno parla.\nL’isolamento fa sentire le modifiche; poi torna al gioco completo. Salva come profilo mantiene la regolazione per altri giochi; ripristina torna al profilo di partenza.',
  'help.gamefilter.tip':
    'Un gioco con audio 3D proprio può mantenere Room spento per non posizionare due volte. Room è per cuffie. Quando scarichi il suono del gioco ritorna quello della musica.',
  'help.gamefilter.keywords':
    'game filter, footsteps, lift, calm, environment, ambience, dialogue, voices, make room, hooves, heavy steps, isolate, hrtf, spatial audio',
  'help.songs.title': 'EQ automatico: il suono di ogni brano',
  'help.songs.intro':
    'EQ automatico, nella pagina EQ, decide il suono di ogni brano: il suono salvato per il brano, il suono del suo album dalla Libreria o il tuo. La Correzione intelligente aggiunge sopra una correzione misurata. Il suono di un brano lo segue su ogni uscita; la correzione delle cuffie resta quella dell’uscita.',
  'help.songs.steps':
    'Apri EQ automatico in fondo agli strumenti di Il tuo EQ (il pulsante è pieno finché una delle sue parti è attiva) e attiva Suoni dei brani, Suoni degli album e Correzione intelligente come preferisci; ognuno si spegne da solo.\nMentre suona un brano, premi Salva per questo brano per conservare il suono che senti. Quando suona di nuovo, il suo suono torna; e quando segue un brano senza niente di salvato, torna il tuo suono.\nCambia il preset, il tono o una banda mentre suona un brano salvato e lo senti subito. Salva modifiche lo tiene per il brano, e così il pulsante Salva accanto a EQ automatico, senza aprirlo; Ripristina, seguito dal nome del suono salvato, rimette il suono salvato. Una modifica che non salvi non viene tenuta: la prossima volta il brano suona con il suo suono salvato. Una modifica su un brano senza niente di salvato diventa il tuo suono.\nNella Libreria, fai clic destro su un brano, una selezione o un album, oppure usa il Suono dell’album di un album, per scegliere un preset o tenere ciò che suona ora. Il suono proprio di un brano vince su quello del suo album; gli album cambiano solo nella Libreria.\nUn preset che modifichi mentre il suono di un brano o di un album lo suona, così che si legge «Disco (modificato)», continua a suonare modificato quando il brano successivo chiede lo stesso preset, da quell’album o da un altro. Un altro preset, o Nessuno, cambia comunque; quando il prestito finisce il tuo suono torna com’era, e niente viene salvato da solo.\nGestisci elenca ogni brano e album salvato, con Dimentica. Ripristina tutte le impostazioni spegne EQ automatico e li conserva.\nI tuoi EQ salvati sono nel menu Salva EQ, tra gli strumenti di Il tuo EQ: conserva ciò che suona come un EQ con nome, aggiorna quello attivo, mettine un altro o apri la gestione degli EQ salvati. Un brano salvato mentre è attivo un EQ salvato lo segue: aggiorna quell’EQ e il brano suona la nuova versione.\nUn brano che arriva tramite Condividi audio può portare il suo suono: Auto EQ lo suona come Condiviso, con il nome di quel computer, solo se non ne hai uno tuo, e Salva per questo brano lo tiene.\nUn brano o un album può avere un preset tutto suo, fatto con Smart EQ o Regola con l’IA e tenuto in un piccolo file accanto alla musica. È il primo in Scegli un suono di quel disco e non sta in nessun altro elenco. Suona finché Suoni dei brani o Suoni degli album è acceso.',
  'help.songs.tip':
    'I brani da Spotify, YouTube o dal browser si riconoscono dal titolo e dall’artista che il lettore comunica, e tengono i loro suoni separati da quelli della Libreria. Film e video non ricevono mai il suono di un brano. EQ automatico si fa da parte mentre il DSP è spento, è attiva una catena Gaming o un gioco riproduce il proprio suono.',
  'help.songs.keywords':
    'auto eq, eq automatico, per brano, suono del brano, suono dell’album, ricorda brano, salva per questo brano, correzione intelligente, smart correction, smart eq, preset per brano, preset per album, dimentica, gestisci, canzone, eq salvato, salva eq',
  'help.mycurves.title': 'Le mie curve: importare, modificare e condividere',
  'help.mycurves.intro':
    'La tua raccolta di curve affianca la libreria delle misurazioni. Controlla la risposta e scegli tra livello di correzione e bande EQ modificabili.',
  'help.mycurves.steps':
    'Apri la pagina Correzioni cuffie; si apre su Le mie curve. Cerca o ordina l’elenco per trovare una curva salvata.\nUsa Aggiungi curva per il tuo EQ attuale, un file di testo, una scelta dalla libreria di misure o dati incollati, e indica per quali orecchie è. Importa da Squiglink accetta il suo testo EQ esportato. Controlla l’anteprima prima di salvare.\nApplica come curva aggiunge uno strato di correzione e lascia le bande modificabili come sono. Applica come EQ sostituisce, dopo conferma, le bande delle orecchie per cui la curva è stata salvata.\nIl menu di una curva può rinominarla, modificarne le bande, duplicarla, copiarla come testo o eliminarla. Modificare una curva salvata non richiede di ripetere l’importazione.\nEsporta elenco e Importa elenco portano l’intera raccolta da un computer all’altro. Indica chiaramente autore della misura e modello quando condividi una correzione.',
  'help.mycurves.tip':
    'Una curva descrive una risposta in frequenza; un profilo di uscita conserva anche il resto del suono del dispositivo. Verifica modello e fonte prima di applicare la correzione.',
  'help.mycurves.keywords':
    'my curves, custom curve, squiglink, import list, export list, apply as curve, apply as eq, left ear, right ear, curve editor, measurements',
  'help.smarteq.title': 'Smart EQ: un preset senza IA',
  'help.smarteq.intro':
    'Smart EQ misura un brano o un album tuo e gli crea un preset completo, la Curva e i filtri, con le regole di FluidEQ. Senza IA, senza account e senza scrivere nulla.',
  'help.smarteq.steps':
    'Fai clic destro su un brano o un album della Libreria e scegli Smart EQ, oppure premi Regola con Smart EQ nell’EQ automatico per il brano in ascolto; Il suo album, accanto, regola tutto il disco. Il riquadro si apre accanto alla Libreria o alla pagina DSP. Con il grafico in vista, durante la misura vi si raccolgono dei punti che si chiudono nella curva del preset.\nParte dallo stile scritto nei tag. Scegline un altro in Stile, o Nessuno stile per basarsi solo sulla misura.\nLeggi la scheda della bozza: ogni modifica dice perché. Prima e Bozza passano dal suono che avevi a quello nuovo.\nRitoccalo con un tocco: Più caldo o Più brillante, Meno o Più bassi, Più delicato o Più deciso. Ogni tocco rifà il preset e lo controlla; un altro lo toglie.\nTienilo per questo brano o questo album e suonerà ogni volta che suona; dopo torna il tuo suono. Il tasto piccolo accanto lo tiene come preset tuo.',
  'help.smarteq.tip':
    'Il preset di un album nasce da tutti i suoi brani, i primi venti se sono di più; se sono molto diversi, il riquadro dice che è un compromesso. Per parole come «meno aspro» usa Regola con l’IA, l’altro lato dello stesso riquadro.',
  'help.smarteq.keywords':
    'smart eq, senza ia, preset automatico, creare preset, misurare, preset album, preset brano, genere, stile, più caldo, più brillante, più bassi, meno bassi, delicato, forte',
  'help.smarteq.recordName': 'Il disco',
  'help.smarteq.record':
    'Il brano o l’album da regolare. La misura è silenziosa e la tua musica continua.',
  'help.smarteq.style':
    'Il preset di genere da cui parte, letto dai tag. Scegline un altro, o nessuno.',
  'help.smarteq.retouchName': 'Ritocchi',
  'help.smarteq.retouch':
    'Più caldo o più brillante, meno o più bassi, più delicato o più deciso. Premi di nuovo per toglierlo.',
  'help.smarteq.draft': 'Che cosa cambia il preset, e perché.',
  'help.smarteq.keep':
    'Confronta con il suono di prima, poi tienilo per il disco o come preset tuo.',
  'help.tune.sides':
    'I due lati del riquadro: Smart EQ regola con le regole di FluidEQ, senza IA; Regola con l’IA è la chat.',
  'help.tune.menu':
    'La dimensione del testo, i tuoi account Claude e Usa la tua IA.',
  'help.tune.draft':
    'Tienila per il brano o l’album, o come preset. Ripristina rimette il suono di prima della chat.',
  'help.tune.card':
    'Che cosa è cambiato e perché, con Prima e Bozza per confrontare. Una bozza precedente ha Ascolta questa.',
  'help.tune.pin':
    'Di che cosa parla il messaggio: un brano, un album, un artista, un genere, un preset o ciò che suona.',
  'help.tune.box':
    'Di’ che cosa vuoi con parole tue, o scrivi @ per fissare un riferimento. L’anello accanto a Invia dice quanto è pieno il contesto di Claude; premilo per vedere che cosa lo riempie.',
  'help.normalizer.mode':
    'Spento, Picco reale, che abbassa soltanto, o Sonorità, che abbassa o alza.',
  'help.normalizer.ceiling': 'Il picco più alto che lascia passare.',
  'help.normalizer.target': 'Quanto forti diventano i passaggi più intensi.',
  'help.normalizer.analysis':
    'Che cosa ha misurato nel brano e il guadagno che applica.',
  'help.normalizer.meter': 'Il livello prima e dopo, a sinistra e a destra.',
  'help.crossfade.picture':
    'Il brano che finisce e quello che inizia, mentre si incrociano.',
  'help.crossfade.duration': 'Per quanto i due si sovrappongono.',
  'help.crossfade.curve':
    'Potenza costante, Morbida o Lineare, oppure Personalizzata per disegnare la tua.',
  'help.gamefilter.isolate': 'Fa sentire solo ciò che il filtro cambia.',
  'help.gamefilter.graphName': 'Che cosa ha fatto',
  'help.gamefilter.graph':
    'Gli ultimi otto secondi: i suoni deboli alzati e le esplosioni trattenute.',
  'help.gamefilter.footsteps':
    'Alza passi, ricariche e porte; Calma trattiene le esplosioni.',
  'help.gamefilter.dialogue':
    'Porta avanti una voce al centro e abbassa un po’ il resto mentre parla.',
  'help.gamefilter.environment': 'Abbassa o alza lo sfondo del gioco.',
  'help.songs.nowName': 'Il brano in ascolto',
  'help.songs.now':
    'Il brano e che cosa decide il suo suono. Premi il nome del preset per vederlo.',
  'help.songs.songs':
    'Salva per questo brano conserva ciò che senti; torna quando il brano suona di nuovo.',
  'help.songs.albums':
    'Il suono che la Libreria tiene per l’album. Quello del brano viene prima.',
  'help.songs.smart': 'Una correzione misurata, sopra il suono in uso.',
  'help.songs.make':
    'Crea un preset completo per il brano o il suo album, senza IA. Regola con l’IA apre la chat.',
  'help.songs.manage':
    'Tutti i brani e gli album con un suono salvato, ciascuno con Dimentica.',
} as const;

export default helpDetails;
