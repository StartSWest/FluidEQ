/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** In evidenza e Community nella scheda Preset. Vedi `en/presetCommunity.ts`. */
export default {
  'presetCommunity.fromPeople': 'Dalle persone',
  'presetCommunity.featured': 'In evidenza',
  'presetCommunity.community': 'Community',
  'presetCommunity.pick': 'Scelto da FluidEQ',

  'presetCommunity.sort.label': 'Ordine',
  'presetCommunity.sort.top': 'Più apprezzati',
  'presetCommunity.sort.new': 'Nuovi',
  'presetCommunity.sort.week': 'Questa settimana',

  'presetCommunity.likes':
    'Mi piace: {count}. Un mi piace è un 👍 sul suo post del forum.',
  'presetCommunity.byline': 'Pubblicato da {author} · {date}',
  'presetCommunity.trying':
    'In riproduzione ora. Il tuo suono torna quando ne scegli un altro.',
  'presetCommunity.cantTry':
    'Il tuo EQ è stato cambiato nel file di Equalizer APO, e provare questo lo perderebbe. Aggiungi il preset per ascoltarlo.',
  'presetCommunity.inYours': 'Già in I tuoi',
  'presetCommunity.report': 'Segnala su GitHub',
  'presetCommunity.more': 'Altri',

  'presetCommunity.loading': 'Recupero dei preset dal forum…',
  'presetCommunity.offline':
    'FluidEQ non è riuscito a raggiungere il forum. Controlla la connessione e riprova.',
  'presetCommunity.retry': 'Riprova',
  'presetCommunity.empty':
    'Ancora niente qui. Condividi uno dei tuoi: in I tuoi, apri il suo menu ⋯ e scegli Mostra nella Community.',
  'presetCommunity.emptyWeek':
    'Ancora niente condiviso questa settimana. Più apprezzati e Nuovi hanno il resto.',

  'presetCommunity.onForum': 'Sul forum',
  'presetCommunity.yourPost': 'Il tuo post sul forum',
  'presetCommunity.comments': '{count} commenti',
  'presetCommunity.comments.one': '1 commento',
  'presetCommunity.noComments': 'Ancora nessun commento.',
  'presetCommunity.countsLater':
    'I suoi mi piace e commenti compaiono qui appena l’elenco del forum si aggiorna.',
  'presetCommunity.gone': 'Questo post non è più sul forum.',
  'presetCommunity.like': 'Mi piace',
  'presetCommunity.liked': 'Ti piace',
  'presetCommunity.likeElsewhere':
    'Apre il post nel Forum, dove accedi a GitHub per mettere mi piace.',
  'presetCommunity.review': 'Recensisci sul forum',
  'presetCommunity.openPost': 'Apri il post',

  'presetCommunity.list': 'Mostra nella Community',
  'presetCommunity.unlist': 'Togli dalla Community',
  'presetCommunity.update': 'Aggiorna nella Community',
  'presetCommunity.listed': 'Nella Community',
  'presetCommunity.listedHint':
    'È il tuo post nella sezione Presets del forum, con il tuo nome GitHub. Toglilo quando vuoi.',
  'presetCommunity.notListed':
    'Mostralo nella Community per pubblicarlo nella sezione Presets del forum con il tuo nome GitHub, perché chiunque lo provi.',
  'presetCommunity.changed':
    'L’hai modificato dopo averlo pubblicato. Aggiorna il post per condividere come suona ora.',
  'presetCommunity.listing': 'Un momento…',
  'presetCommunity.unlisted': 'Tolto dalla Community',
  'presetCommunity.updated': 'Aggiornato nella Community',
  'presetCommunity.compose':
    'Il Forum è aperto sul tuo post: accedi a GitHub lì e premi Crea argomento.',
  'presetCommunity.notYours':
    'Viene dal post di un altro membro, quindi tocca a lui condividerlo.',
  'presetCommunity.signedOut': 'Prima accedi a GitHub nel Forum.',
  'presetCommunity.rateLimited':
    'GitHub chiede di aspettare un po’. Riprova più tardi.',
  'presetCommunity.nameTaken':
    'Un altro preset nella Community ha già questo nome. Rinomina il tuo, poi mostralo di nuovo.',
  'presetCommunity.unconfigured':
    'Questa build di FluidEQ non può pubblicare sul forum.',
  'presetCommunity.failed': 'Il forum non ha risposto. Riprova.',
} as const;
