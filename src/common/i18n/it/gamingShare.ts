/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** Sharing Gaming profiles. See `en/gamingShare.ts`. */
export default {
  'gaming.profile.kind.community': 'Community',
  'gaming.profiles.picks': 'Dalla gente · In evidenza',
  'gaming.profiles.community': 'Dalla gente · Community',

  'gaming.pick.forGame': 'Per questo gioco',
  'gaming.pick.community': 'Community',
  'gaming.pick.featured': 'In evidenza',

  'gaming.people.by': 'di {author}',
  'gaming.people.roomOn': 'Stanza: {room}',
  'gaming.people.roomCustom': 'una stanza tutta sua',
  'gaming.people.roomOff': 'Nessuna Stanza',
  'gaming.people.empty':
    'Nessuno ha ancora condiviso un profilo gaming. Condividi uno dei tuoi per primo.',
  'gaming.people.emptyWeek':
    'Questa settimana non è stato condiviso nulla di nuovo.',
  'gaming.people.noMatch': 'Nessun profilo condiviso corrisponde alla ricerca.',
  'gaming.people.offline':
    'Impossibile caricare la Community. Controlla la connessione e riprova.',

  'gaming.trying.mark': 'In prova',
  'gaming.trying.chip': 'In prova',
  'gaming.trying.text':
    '{name} di {author} suona su {game}. Non si tiene nulla finché non lo usi.',
  'gaming.trying.stop': 'Smetti di provare',
  'gaming.trying.use': 'Usa per {game}',

  'gaming.details.pick': 'Scelto da FluidEQ',
  'gaming.details.add': 'Aggiungi ai tuoi',
  'gaming.details.inYours': 'Nei tuoi',
  'gaming.details.tryOn': 'Prova su {game}',
  'gaming.details.tryingOn': 'In prova su {game}',

  'gamingShare.menu.label': 'Condividi',
  'gamingShare.menu.show': 'Mostra nella Community',
  'gamingShare.menu.showDetail':
    'Lo pubblica nella bacheca Gaming presets del forum con il tuo nome GitHub.',
  'gamingShare.menu.forum': 'Pubblica nel forum…',
  'gamingShare.menu.forumDetail':
    'Apre una nuova discussione con il profilo allegato, per scriverne prima.',
  'gamingShare.menu.link': 'Copia link',
  'gamingShare.menu.linkDetail':
    'Un link breve alla pagina di questo profilo, negli appunti.',
  'gamingShare.link.title': 'Aggiungere questo profilo gaming?',
  'gamingShare.link.fetching': 'Recupero del profilo da FluidEQ…',
  'gamingShare.link.gone':
    'Questo profilo non è più condiviso. Chiedi il suo codice.',
  'gamingShare.menu.export': 'Esporta in un file',
  'gamingShare.menu.exportDetail':
    'Un file .fluideq-gaming che chiunque abbia FluidEQ può importare.',
  'gamingShare.menu.exported': 'Salvato',
  'gamingShare.menu.update': 'Aggiorna nella Community',
  'gamingShare.menu.updateDetail':
    'L’hai cambiato da quando l’hai pubblicato. Scrive come suona ora.',
  'gamingShare.menu.takeOut': 'Togli dalla Community',
  'gamingShare.menu.takeOutDetail':
    'Chiude il tuo post. Mi piace e commenti restano se lo mostri di nuovo.',

  'gamingShare.import.button': 'Importa',
  'gamingShare.import.hint':
    'Aggiungi un profilo gaming da un post del forum, un codice o un file',
  'gamingShare.import.title': 'Importa un profilo gaming',
  'gamingShare.import.dialogHint':
    'Incolla un post del forum o il codice di un profilo gaming, oppure scegli un file .fluideq-gaming. Si legge solo il profilo al suo interno.',
  'gamingShare.import.placeholder': 'Incolla qui…',
  'gamingShare.import.noCode':
    'Questo testo non contiene alcun profilo gaming. Incolla il post intero o il codice.',
  'gamingShare.import.newer':
    'Questo profilo è stato creato con un FluidEQ più recente. Aggiorna FluidEQ per leggerlo.',
  'gamingShare.import.damaged':
    'Il codice del profilo è tagliato o danneggiato. Copialo di nuovo dall’inizio alla fine.',

  'gamingShare.error.newer':
    'Questo profilo gaming è stato creato con un FluidEQ più recente.',
  'gamingShare.error.damaged':
    'Il codice di questo profilo gaming è danneggiato.',

  'gamingShare.forum.attached': 'Profilo gaming allegato',
  'gamingShare.forum.remove': 'Rimuovi il profilo',
  'gamingShare.forum.reading': 'Lettura del profilo…',
  'gamingShare.forum.failed':
    'Impossibile leggere il profilo. Rimuovilo e allegalo di nuovo.',
  'gamingShare.forum.madeFor': 'Fatto per',
  'gamingShare.forum.madeForPlaceholder': 'Giochi, separati da virgole',
  'gamingShare.forum.madeForHint':
    'Compare sulla scheda, ed è così che un gioco lo trova nel suo elenco di profili.',
  'gamingShare.forum.includeRoom': 'Includi la Stanza',
  'gamingShare.forum.includeRoomHint':
    'La stanza in cui suona in cuffia. Lasciala fuori per gli altoparlanti.',
  'gamingShare.forum.includeCorrection': 'Includi la mia correzione cuffie',
  'gamingShare.forum.includeCorrectionHint':
    'Disattivata di norma: è fatta per le tue cuffie, non per le loro.',
  'gamingShare.forum.template': 'Fatto per: \nAscoltato su: \n\nCosa fa: ',

  'gamingShare.card.kind': 'Profilo gaming',
  'gamingShare.card.madeFor': 'per {games}',
  'gamingShare.card.footsteps': 'Passi {db}',
  'gamingShare.card.correction': 'Correzione cuffie',
  'gamingShare.card.add': 'Aggiungi ai miei profili gaming',
  'gamingShare.card.added': 'Nei tuoi',

  'gamingShare.text.title': '{name} · Profilo gaming FluidEQ',
  'gamingShare.text.madeFor': 'Fatto per: {games}',
  'gamingShare.text.pasteHint':
    'Chiunque abbia FluidEQ può incollarlo in Importa nel Gaming Lab.',

  'files.title.exportGaming': 'Esporta profilo gaming',
  'files.type.gamingProfile': 'Profilo gaming FluidEQ',
} as const;
