/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

const soundChat = {
  'soundChat.title': 'Régler avec l’IA',
  'soundChat.label': 'Chat Régler avec l’IA',
  'soundChat.key.working': 'Au travail',
  'soundChat.key.waiting': 'Attend votre réponse',
  'soundChat.key.ready': 'Quelque chose à écouter',
  'soundChat.key.hint':
    'Nommez un morceau, un artiste ou un genre : votre musique est mesurée et un profil sonore est créé pour elle',
  'soundChat.empty.title':
    'Nommez un son. Claude le mesure et crée votre profil.',
  'soundChat.empty.body':
    'Un morceau, un artiste, un genre ou de simples mots : « metal, mais moins agressif ».',
  'soundChat.placeholderFirst': 'Nommez une référence…',
  'soundChat.placeholder':
    'Demandez un changement ou nommez une autre référence',
  'soundChat.missingTitle': 'Réglez votre son en discutant avec votre IA',
  'soundChat.fine':
    'Seuls des chiffres sur votre musique parviennent à l’assistant : niveaux par bande et sonie. Jamais l’audio.',
  'soundChat.draft.playing': 'Brouillon en lecture',
  'soundChat.draft.before': 'Vous entendez votre son d’avant',
  'soundChat.draft.note':
    'Non enregistré. Votre son d’avant le chat est à un clic.',
  'soundChat.draft.keep': 'Garder',
  'soundChat.draft.keepHint':
    'Enregistrer ce brouillon comme l’un de vos préréglages',
  'soundChat.draft.bringBackHint':
    'Rejoue votre son tel qu’il était avant le chat',
  'soundChat.draft.hearBefore': 'Avant',
  'soundChat.draft.hearDraft': 'Brouillon',
  'soundChat.draft.compare': 'Comparer',
  'soundChat.draft.kept': 'Enregistré sous {name}',
  'soundChat.draft.keptWhere': 'Dans vos préréglages',
  'soundChat.draft.from': 'à partir de {name}',
  'soundChat.draft.curveOnly':
    'Avec Equalizer APO, seule la courbe s’entend dans tout le système. Les filtres jouent dans le lecteur de la Bibliothèque.',
  'soundChat.draft.checked': 'Vérifié sur {title}',
  'soundChat.draft.peak': 'crête {value} dBTP',
  'soundChat.draft.crest': 'facteur de crête {value} dB',
  'soundChat.draft.level': '{value} LU par rapport à avant',
  'soundChat.draft.unchecked': 'Non vérifié sur un morceau',
  'soundChat.basis.measured': 'Mesuré · votre fichier',
  'soundChat.basis.heard': 'Entendu en direct',
  'soundChat.basis.notes': 'D’après les notes de FluidEQ',
  'soundChat.basis.knowledge': 'De mémoire · non mesuré',
  'soundChat.measure.loudness': 'Sonie',
  'soundChat.measure.truePeak': 'Crête réelle',
  'soundChat.measure.crest': 'Facteur de crête',
  'soundChat.measure.range': 'Plage',
  'soundChat.measure.through': 'à travers votre profil {value}',
  'soundChat.measure.spectrum': 'Spectre de {title}',
  'soundChat.measure.legendSong': 'Le morceau',
  'soundChat.measure.legendThrough': 'À travers votre profil',
  'soundChat.live.title': 'Ce qui joue',
  'soundChat.playingNow': 'le profil en lecture',
  'soundChat.progress.measuring': 'Mesure de {title}',
  'soundChat.progress.listening': 'Écoute de ce qui joue',
  'soundChat.progress.note':
    'Mesuré en silence. Votre musique continue et ne change rien.',
  'soundChat.progress.cancel': 'Annuler',
  'soundChat.row.on': 'Activé',
  'soundChat.row.off': 'Désactivé',
  'soundChat.row.none': '—',
  'soundChat.row.band': 'Bande {index}',
  'soundChat.row.type.peak': 'Cloche',
  'soundChat.row.type.low_shelf': 'Plateau grave',
  'soundChat.row.type.high_shelf': 'Plateau aigu',
  'soundChat.step.read_sound': 'A lu le son en lecture',
  'soundChat.step.read_soundNow': 'Lit le son en lecture',
  'soundChat.step.list_presets': 'A parcouru les préréglages',
  'soundChat.step.list_presetsNow': 'Parcourt les préréglages',
  'soundChat.step.read_preset': 'A lu un préréglage',
  'soundChat.step.read_presetNow': 'Lit un préréglage',
  'soundChat.step.read_genre_notes': 'A lu les notes d’un genre',
  'soundChat.step.read_genre_notesNow': 'Lit les notes d’un genre',
  'soundChat.step.find_tracks': 'A cherché dans votre Bibliothèque',
  'soundChat.step.find_tracksNow': 'Cherche dans votre Bibliothèque',
  'soundChat.step.measure_track': 'A mesuré un morceau',
  'soundChat.step.measure_trackNow': 'Mesure un morceau',
  'soundChat.step.listen_live': 'A écouté ce qui joue',
  'soundChat.step.listen_liveNow': 'Écoute ce qui joue',
  'soundChat.step.check_draft': 'A vérifié le profil sur un morceau',
  'soundChat.step.check_draftNow': 'Vérifie le profil sur un morceau',
  'soundChat.step.try_draft': 'A mis un brouillon',
  'soundChat.step.try_draftNow': 'Met un brouillon',
  'soundChat.step.try_draftAgain': 'Un brouillon à ajuster : nouvel essai',
  'soundChat.step.try_draftAgainHint':
    'FluidEQ vérifie chaque brouillon sur votre musique avant que vous l’entendiez. Celui qui monte trop haut ou change le volume repart pour être ajusté. Rien n’a échoué.',
  'soundChat.step.keep_as_preset': 'A enregistré le brouillon',
  'soundChat.step.keep_as_presetNow': 'Enregistre le brouillon',
  'soundChat.step.bring_back': 'A rétabli votre son',
  'soundChat.step.bring_backNow': 'Rétablit votre son',
  'soundChat.step.other': 'A travaillé sur le son',
  'soundChat.step.otherNow': 'Travaille sur le son',
  'soundChat.ask.web':
    'Pour lire sur le web à propos d’un disque ou d’un artiste. Ce qui est trouvé est signalé comme non mesuré.',
  'soundChat.curve.draft':
    '{name}, un brouillon de Régler avec l’IA. Votre courbe d’avant le chat est dessinée derrière.',
  'soundChat.pin.add': 'Épingler',
  'soundChat.pin.addHint':
    'Épingler une référence à ce message. Taper @ dans la zone ouvre la même liste',
  'soundChat.pin.remove': 'Détacher {name}',
  'soundChat.pin.use': 'Épingler « {name} »',
  'soundChat.pin.none': 'Rien ne correspond dans votre Bibliothèque',
  'soundChat.pin.nothingPlaying': 'Rien ne joue',
  'soundChat.pin.library': 'Un morceau de votre Bibliothèque',
  'soundChat.pin.libraryHint': 'Cherchez-le ; ce qui joue est en tête',
  'soundChat.pin.playing': 'Ce qui joue maintenant',
  'soundChat.pin.playingHint':
    'N’importe quel programme, épinglé tel qu’il joue',
  'soundChat.pin.preset': 'Un préréglage',
  'soundChat.pin.presetHint': 'L’un de ceux de FluidEQ ou des vôtres',
  'soundChat.pin.genre': 'Un genre',
  'soundChat.pin.genreHint':
    'L’un de ceux que FluidEQ documente, ou celui que vous nommez',
  'soundChat.pin.artist': 'Un artiste',
  'soundChat.pin.artistHint':
    'N’importe quel nom : votre Bibliothèque d’abord, puis le web',
  'soundChat.pin.sound': 'Un son',
  'soundChat.pin.soundHint': 'Un nom à vous pour ce que vous cherchez',
  'soundChat.pin.searchLibrary': 'Chercher dans votre Bibliothèque…',
  'soundChat.pin.searchPreset': 'Chercher dans les préréglages…',
  'soundChat.pin.searchGenre': 'Nommez un genre…',
  'soundChat.pin.searchArtist': 'Nommez un artiste…',
  'soundChat.pin.searchSound': 'Nommez le son…',
  'soundChat.mode.new': 'Nouveau préréglage',
  'soundChat.pin.output': 'La sortie, telle qu’elle sonne maintenant',
  'soundChat.pin.outputHint': 'Ce qui joue, pas un seul morceau',
  'soundChat.draft.listed': 'Créé ici, pas encore conservé',
  'soundChat.pin.album': 'Un album de votre Bibliothèque',
  'soundChat.pin.albumHint': 'Un préréglage pour tout l’album',
  'soundChat.pin.searchAlbum': 'Chercher dans vos albums…',
  'soundChat.pin.albumSongs': '{count} morceaux',
  'soundChat.step.measure_album': 'Album mesuré',
  'soundChat.step.measure_albumNow': 'Mesure d’un album',
  'soundChat.draft.playThis': 'Écouter celle-ci',
  'soundChat.draft.playThisHint':
    'Remet cette version ; Avant, Brouillon et Conserver agissent alors sur elle',
  'soundChat.progress.waitingSilent':
    'En pause : rien ne joue. Relancez la lecture et l’écoute reprend',
  'soundChat.progress.waitingOther':
    'En pause : un autre morceau joue. Relancez « {title} » et l’écoute reprend',
  'soundChat.own.title': 'Utiliser votre propre IA',
  'soundChat.own.body':
    'Ouvre les outils de son de FluidEQ à un assistant IA à vous : il lit votre son, mesure vos morceaux, met des brouillons et conserve des préréglages, comme cette discussion. Sur cet ordinateur seulement, derrière votre clé ; des chiffres sur votre musique, jamais l’audio.',
  'soundChat.own.paste':
    'Collez ceci dans une conversation avec votre IA. Il lui dit à quoi servent les outils et comment se connecter ; ouvrez une nouvelle session une fois que c’est fait.',
  // The first message, sent by itself when Tune with AI is pressed on a
  // record in the Library.
  'soundChat.start.album':
    'Règle un préréglage pour cet album. Mesure-le, tiens compte de son style, mets un brouillon pour que je l’écoute et dis-moi ce que tu as changé.',
  'soundChat.start.song':
    'Règle un préréglage pour ce morceau. Mesure-le, tiens compte de son style, mets un brouillon pour que je l’écoute et dis-moi ce que tu as changé.',
  // Keep, for the song or the album the conversation tunes.
  'soundChat.draft.keepSong': 'Garder pour ce morceau',
  'soundChat.draft.keepAlbum': 'Garder pour cet album',
  'soundChat.draft.keepSongHint':
    'Enregistre ce brouillon comme le son propre de ce morceau : il joue chaque fois que le morceau joue, puis votre son revient',
  'soundChat.draft.keepAlbumHint':
    'Enregistre ce brouillon comme le son propre de cet album : chaque morceau de l’album le joue, puis votre son revient',
  'soundChat.draft.asPreset': 'En préréglage',
  'soundChat.draft.keptSong': '{name} joue maintenant avec ce morceau',
  'soundChat.draft.keptAlbum': '{name} joue maintenant avec cet album',
  'soundChat.draft.keptElsewhereAlbum':
    'Un autre album joue en ce moment, vous entendez donc votre propre son. Celui-ci jouera dès qu’un titre de cet album jouera.',
  'soundChat.draft.keptElsewhereSong':
    'Un autre titre joue en ce moment, vous entendez donc votre propre son. Celui-ci jouera dès que ce titre jouera.',
  'soundChat.draft.yours':
    'Avec vos propres modifications. Garder l’enregistre tel que vous l’entendez ; la version du chat rejoue depuis sa carte.',
  'soundChat.start.any':
    'Règle mon son pour ceci. Mesure ou lis ce qu’il te faut, mets un brouillon pour que je l’écoute et dis-moi ce que tu as changé.',
  'soundChat.start.again':
    'Règle ceci de nouveau. Lis le son tel qu’il est maintenant, mesure ce qu’il te faut, mets un nouveau brouillon et dis-moi ce que tu as changé.',
} as const;

export default soundChat;
