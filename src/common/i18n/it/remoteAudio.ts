/* FluidEQ — GPL-3.0-or-later */
import { Dictionary } from '../en';

const remoteAudio: Partial<Dictionary> = {
  'remoteAudio.lag.in': 'Ritardo in ingresso',
  'remoteAudio.lag.out': 'Ritardo in uscita',
  'remoteAudio.lag.value': '≈{milliseconds} ms',
  'remoteAudio.lag.hint':
    'Ritardo stimato per direzione: metà del tempo di andata e ritorno misurato in rete, più buffer di riproduzione, ritardo di uscita segnalato e ritardo EQ/DSP noto del ricevitore. Acquisizione e ritardi hardware non segnalati non sono misurabili qui. — indica disattivato, non disponibile o in attesa di dati recenti. Nessun buffer audio aggiuntivo.',
  'remoteAudio.group.add': 'Aggiungi computer',
  'remoteAudio.group.title': 'Tutto il gruppo',
  'remoteAudio.group.mix': 'Il tuo mix',
  'remoteAudio.group.thisPC': 'Questo PC',
  'remoteAudio.group.receive': 'Ricevi',
  'remoteAudio.group.send': 'Invia',
  'remoteAudio.group.share': 'Condividi',
  'remoteAudio.group.smooth': 'Fluido',
  'remoteAudio.group.smoothHint':
    'Per la musica: non si interrompe mai, suona circa mezzo secondo dopo',
  'remoteAudio.group.options': 'Opzioni di {name}',
  'remoteAudio.group.count.one': '{count} computer',
  'remoteAudio.group.count.few': '{count} computer',
  'remoteAudio.group.count.many': '{count} di computer',
  'remoteAudio.group.count.other': '{count} computer',
  'remoteAudio.group.sourceOff': 'Condivisione disattivata',
  'remoteAudio.group.offline': 'Offline',
  'remoteAudio.group.unavailable': 'Volume di sistema non disponibile',
  'remoteAudio.group.mute': 'Silenzia questo PC',
  'remoteAudio.group.unmute': 'Riattiva audio di questo PC',
  'remoteAudio.group.output': 'Uscita',
  'remoteAudio.group.hint':
    'Collega un computer per unirti al suo gruppo. Ogni computer invia il proprio audio direttamente agli altri; regola ciò che ascolti nel tuo mix.',
  'tabs.share': 'Condividi audio',
  'remoteAudio.title': 'Condividi l’audio tra i tuoi computer',
  'remoteAudio.security': 'Proprietà della connessione',
  'remoteAudio.badge.local': 'Solo LAN privata',
  'remoteAudio.badge.lossless': 'Trasporto PCM Float32 senza perdite',
  'remoteAudio.badge.encrypted': 'Crittografia AES-256-GCM',
  'remoteAudio.link.thisComputer': 'Questo computer',
  'remoteAudio.link.thisHint':
    'Incolla questo codice sull’altro computer, oppure incolla qui il codice di quel computer. Funziona in entrambi i modi.',
  'remoteAudio.link.or': 'o',
  'remoteAudio.link.otherComputer': 'Codice dell’altro computer',
  'remoteAudio.link.codeLabel': 'Codice di connessione',
  'remoteAudio.link.placeholder': 'Incolla FLUIDEQ-LAN-2…',
  'remoteAudio.link.start': 'Collega',
  'remoteAudio.link.otherHint':
    'I due computer si riproducono a vicenda subito. Più tardi spegni una direzione se te ne serve solo una.',
  'remoteAudio.link.once':
    'Basta una volta. I computer collegati si ritrovano dopo un riavvio, da entrambi i lati.',
  'remoteAudio.link.many':
    'Lo stesso codice collega qualsiasi numero di computer, e scollegarne uno lascia collegati gli altri.',
  'remoteAudio.rule.echoTitle': 'In entrambe le direzioni, senza eco',
  'remoteAudio.rule.echo':
    'Ogni computer invia solo ciò che riproduce lui stesso — mai il suono che riceve —, così niente torna indietro.',
  'remoteAudio.rule.eqTitle': 'Il tuo EQ dove ascolti',
  'remoteAudio.rule.eq':
    'Il suono parte intatto. Il computer su cui lo ascolti applica il suo EQ, la curva delle cuffie e il DSP, una volta sola.',
  'remoteAudio.rule.steadyTitle': 'Stabile, senza deriva',
  'remoteAudio.rule.steady':
    'Circa 30 ms indietro e lì resta: i due orologi vanno a tempo, senza interruzioni né deriva lenta.',
  'remoteAudio.linked.cardLabel': 'Collegamento con {name}',
  'remoteAudio.linked.bothWays': 'In entrambe le direzioni',
  'remoteAudio.linked.incomingOnly': 'Solo in entrata',
  'remoteAudio.linked.outgoingOnly': 'Solo in uscita',
  'remoteAudio.linked.paused': 'In pausa',
  'remoteAudio.linked.lossless': 'Senza perdita',
  'remoteAudio.linked.unlink': 'Scollega',
  'remoteAudio.linked.reconnect': 'Riconnetti',
  'remoteAudio.linked.pause': 'Pausa',
  'remoteAudio.linked.resume': 'Riprendi',
  'remoteAudio.lane.inPaused':
    'In pausa. Qui non suona nulla finché non riprendi.',
  'remoteAudio.lane.outPaused':
    'In pausa. Non viene inviato nulla finché non riprendi.',
  'remoteAudio.lane.volume': 'Volume del suono di {name}',
  'remoteAudio.lane.pausedThere': '{name} ha messo in pausa il collegamento.',
  'remoteAudio.linked.noEcho':
    'Niente eco: il suono di {name} non gli viene mai rimandato.',
  'remoteAudio.linked.untouched':
    'Parte intatto in entrambe le direzioni: ogni computer applica il proprio EQ e DSP.',
  'remoteAudio.lane.from': 'Da {name}',
  'remoteAudio.lane.to': 'A {name}',
  'remoteAudio.lane.playsHere': 'Suona qui',
  'remoteAudio.lane.yourSound': 'Il tuo suono',
  'remoteAudio.lane.playItHere': 'Riproduci qui',
  'remoteAudio.lane.sendMySound': 'Invia il mio suono',
  'remoteAudio.lane.delay': 'ritardo',
  'remoteAudio.lane.sent': 'inviato',
  'remoteAudio.lane.received': 'ricevuto',
  'remoteAudio.lane.milliseconds': '{milliseconds} ms',
  'remoteAudio.lane.megabits': '{megabits} Mb/s',
  'remoteAudio.lane.receiving': 'In ricezione',
  'remoteAudio.lane.paused': 'In pausa',
  'remoteAudio.lane.inQuiet': 'Niente in riproduzione su {name}',
  'remoteAudio.lane.reconnecting': 'Riconnessione…',
  'remoteAudio.lane.unreachable': '{name} non trovato in questa rete',
  'remoteAudio.lane.inOff':
    'Spento: il suono di {name} non suona su questo computer.',
  'remoteAudio.lane.inNotSent': '{name} ha «Invia il mio suono» spento.',
  'remoteAudio.lane.inOld':
    '{name} ha bisogno dell’ultima versione di FluidEQ per inviare qui il suo suono.',
  'remoteAudio.lane.inOneWay':
    'Riprodurre in entrambe le direzioni richiede Windows, o il FluidEQ Engine su Linux.',
  'remoteAudio.lane.outQuiet': 'Niente in riproduzione su questo computer',
  'remoteAudio.lane.outSounding': 'Audio in riproduzione su questo computer',
  'remoteAudio.lane.outOff': 'Invio spento. {name} non sente questo computer.',
  'remoteAudio.lane.outNotPlayed': '{name} ha «Riproduci qui» spento.',
  'remoteAudio.lane.outOld':
    '{name} ha bisogno dell’ultima versione di FluidEQ per riprodurre il suono di questo computer.',
  'remoteAudio.lane.outOneWay':
    'Inviare in entrambe le direzioni richiede Windows, o il FluidEQ Engine su Linux.',
  'remoteAudio.lane.outFailed':
    'Non è stato possibile catturare il suono di questo computer. Spegni e riaccendi «Invia il mio suono» per riprovare.',
  'remoteAudio.singlePlayer.title': 'Un solo lettore',
  'remoteAudio.singlePlayer.body':
    'vale anche per i computer collegati: avviare qualcosa su uno mette in pausa ciò che suonava sull’altro.',
  'remoteAudio.code.copy': 'Copia codice',
  'remoteAudio.code.copied': 'Copiato',
  'remoteAudio.code.label': 'Codice di questo computer',
  'remoteAudio.status.preparing': 'Preparazione…',
  'remoteAudio.status.noNetwork':
    'Collega questo computer a una rete per ottenere il suo codice.',
  'remoteAudio.status.playbackBlocked': 'Premi Riprendi per ascoltare',
  'remoteAudio.resume': 'Riprendi audio',
  'remoteAudio.retry': 'Riprova',
  'remoteAudio.monitor.networkHealthy': 'Rete stabile',
  'remoteAudio.monitor.networkQueued': '{milliseconds} ms in coda',
  'remoteAudio.note.title': 'Inizia a volume basso.',
  'remoteAudio.note.body':
    'Due computer che suonano insieme si sommano. Abbassa il volume prima del primo collegamento.',
  'remoteAudio.error.lan':
    'FluidEQ non ha potuto aprire la connessione locale. Verifica che i due computer siano sulla stessa rete privata e che il firewall consenta FluidEQ.',
  'remoteAudio.error.code':
    'Questo non è un codice FluidEQ, oppure è quello di questo computer. Copia il codice dalla pagina Condividi audio dell’altro computer.',
  'remoteAudio.error.capture':
    'FluidEQ non ha potuto catturare l’audio di sistema di questo computer. Controlla il dispositivo di uscita attuale e riprova.',
  'remoteAudio.error.playback':
    'FluidEQ non ha potuto avviare il motore audio senza perdita. Riavvia FluidEQ e riprova.',
  'remoteAudio.error.connection':
    'La connessione audio cifrata si è interrotta. FluidEQ continua a cercare l’altro computer e si ricollega da solo quando torna.',
  'remoteAudio.sound.inSong': 'Con il suono del brano',
  'remoteAudio.sound.inAlbum': 'Con il suono dell’album',
  'remoteAudio.sound.outSong': 'Inviato con il suono del brano',
  'remoteAudio.sound.outAlbum': 'Inviato con il suono dell’album',
  'remoteAudio.sound.playsHere': 'Suona qui',
  'remoteAudio.sound.ownPlays': 'Suona il tuo',
  'remoteAudio.sound.eqOnly': 'Solo EQ',
  'remoteAudio.sound.inHint':
    'Il suono che il suo EQ automatico usa per questo brano. Qui suona solo se non hai un suono tuo per il brano o il suo album.',
  'remoteAudio.sound.outHint':
    'Il suono che il tuo EQ automatico usa per questo brano viaggia con esso, così anche un computer che non lo ha può usarlo.',
};

export default remoteAudio;
