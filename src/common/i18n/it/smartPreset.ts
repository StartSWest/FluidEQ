/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

const smartPreset = {
  'smartPreset.title': 'Smart EQ',
  'smartPreset.label': 'Smart EQ: un preset fatto da FluidEQ',
  'smartPreset.sides': 'Chi regola',
  'smartPreset.where': 'Regole di FluidEQ · senza IA',
  'smartPreset.noAi': 'Niente IA? Smart EQ crea il preset',
  'smartPreset.row.key': 'senza IA',
  'smartPreset.row.hint':
    'FluidEQ lo misura e gli crea un preset completo, con le proprie regole',
  'smartPreset.empty.title':
    'Un preset completo per un disco, fatto da FluidEQ.',
  'smartPreset.empty.body':
    'Misura il disco, ne legge lo stile e imposta curva e filtri. Niente da scrivere, niente IA.',
  'smartPreset.empty.playing': 'Il brano in riproduzione',
  'smartPreset.empty.playingNone': 'Riproduci un brano dalla tua Libreria',
  'smartPreset.empty.library':
    'Oppure fai clic destro su un brano o un album nella Libreria e scegli Smart EQ.',
  'smartPreset.empty.fine':
    'Fatto con misure dei tuoi file e con i preset di genere di FluidEQ. Per richieste come «meno aspro», usa Regola con l’IA.',
  'smartPreset.step.measure': 'Misurare il disco',
  'smartPreset.step.style': 'Leggere lo stile',
  'smartPreset.step.build': 'Costruire curva e filtri',
  'smartPreset.step.check': 'Verificarlo sui suoi brani',
  'smartPreset.progress.starting': 'Avvio della misura',
  'smartPreset.progress.building': 'Creazione del preset',
  'smartPreset.progress.checking': 'Verifica su {title}',
  'smartPreset.measured.songs': '{count} brani su {total}',
  'smartPreset.style.label': 'Stile',
  'smartPreset.style.none': 'Nessuno stile',
  'smartPreset.style.noneHint': 'Fatto solo dalla misura',
  'smartPreset.style.hint': 'Il preset di genere da cui parte questo',
  'smartPreset.style.fromTags': 'Letto dai tag del disco',
  'smartPreset.style.fromYou': 'Scelto da te',
  'smartPreset.style.fromNone':
    'Nessun genere nei tag: fatto solo dalla misura',
  'smartPreset.retouch.tone': 'Tono',
  'smartPreset.retouch.warmer': 'Più caldo',
  'smartPreset.retouch.brighter': 'Più brillante',
  'smartPreset.retouch.bass': 'Bassi',
  'smartPreset.retouch.lessBass': 'Meno bassi',
  'smartPreset.retouch.moreBass': 'Più bassi',
  'smartPreset.retouch.strength': 'Forza',
  'smartPreset.retouch.gentler': 'Più delicato',
  'smartPreset.retouch.stronger': 'Più deciso',
  'smartPreset.retouch.note': 'Ogni ritocco rifà il preset e lo verifica.',
  'smartPreset.why.excess': 'Qui questo disco è {db} dB sopra l’equilibrio.',
  'smartPreset.why.lack': 'Qui questo disco è {db} dB sotto l’equilibrio.',
  'smartPreset.why.retouch': 'Il tuo ritocco: {name}.',
  'smartPreset.why.style': 'La Trama propria di questo stile.',
  'smartPreset.why.styleHalved':
    'La Trama di questo stile, a metà: il disco è molto limitato.',
  'smartPreset.why.wide':
    'Già ampio: i lati sono {db} dB sotto il centro. Non si allarga altro.',
  'smartPreset.why.bright':
    'Gli acuti sono già {db} dB sopra l’equilibrio: nessuna armonica aggiunta.',
  'smartPreset.why.deep':
    'I bassi sono già {db} dB sopra l’equilibrio: nessun basso generato.',
  'smartPreset.why.sibilant':
    'La zona delle S è {db} dB sopra la presenza sottostante.',
  'smartPreset.why.louder':
    'Usciva {lu} LU più forte del tuo suono: riportato giù.',
  'smartPreset.why.quieter':
    'Usciva {lu} LU più piano del tuo suono: compensato.',
  'smartPreset.why.peak':
    'Il picco arrivava a {dbtp} dBTP: il tetto è stato abbassato.',
  'smartPreset.note.missed': 'Impossibile aprire: {titles}.',
  'smartPreset.note.unjudged':
    'Troppo poco suono per giudicare il tono: la curva è quella dello stile.',
  'smartPreset.note.compromise':
    'I brani differiscono fino a {db} dB: un solo preset per tutti è un compromesso.',
  'smartPreset.note.asItIs':
    'Questo disco è in equilibrio: il preset dello stile va bene così com’è.',
  'smartPreset.failed.notFound': 'Quel disco non è più nella Libreria.',
  'smartPreset.failed.noHost':
    'Impossibile avviare il lettore di FluidEQ per misurare.',
  'smartPreset.failed.unreadable':
    'Impossibile aprire i file: forse sono stati spostati.',
  'smartPreset.failed.cancelled': 'Annullato. Non è cambiato nulla.',
  'smartPreset.failed.failed': 'La misura non è terminata.',
  'smartPreset.again': 'Riprova',
  'smartPreset.auto.make': 'Regola con Smart EQ',
  'smartPreset.auto.hint':
    'Misura il disco e gli costruisce un preset completo: curva e filtri. Senza IA.',
  'smartPreset.auto.album': 'Il suo album',
  'smartPreset.graph.measuring': 'misura {percent}%',
  'smartPreset.graph.checking': 'controllo del preset',
  'smartPreset.graph.done': 'bozza in riproduzione',
} as const;

export default smartPreset;
