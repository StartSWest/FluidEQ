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
  'soundChat.missingBody':
    '« Régler avec l’IA » discute par le Claude Code de cet ordinateur, avec votre propre forfait Claude. Claude Code n’est pas encore installé.',
  'soundChat.fine':
    'L’assistant reçoit ce que vous écrivez et l’image que vous ajoutez, des noms (morceaux, artistes, albums, genres, playlists, dossiers, préréglages, appareils), si un morceau qui n’est pas dans votre Bibliothèque est joué par le Karaoké ou par un autre programme, et des chiffres (niveaux, sonie, vos réglages de son). Jamais l’audio.',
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
  'soundChat.draft.hearAgain': 'L’écouter',
  'soundChat.draft.onNow': 'En lecture',
  'soundChat.draft.unsaved': 'Brouillon non enregistré',
  'soundChat.draft.unsavedNote':
    'Un autre son joue maintenant. Réécoutez le brouillon, ou gardez-le.',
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
    'Ouvre les outils de son de FluidEQ à un assistant IA à vous : il lit votre son, mesure vos morceaux, met des brouillons et conserve des préréglages, comme cette discussion. Sur cet ordinateur seulement, derrière votre clé ; des noms et des chiffres sur votre musique et votre son, et si un morceau est joué par le Karaoké ou par un autre programme, mais jamais l’audio.',
  'soundChat.own.bodyOn':
    'FluidEQ s’est ajouté lui-même aux assistants IA de cet ordinateur :',
  'soundChat.own.connected': '{name} est connecté',
  'soundChat.own.connectedAnyone': 'Votre IA est connectée',
  'soundChat.own.since': 'depuis {time}',
  'soundChat.own.connection': 'Connexion',
  'soundChat.own.providers': 'Assistants IA de cet ordinateur',
  'soundChat.own.state.connected': 'Connecté',
  'soundChat.own.state.working': 'Connexion…',
  'soundChat.own.state.missing': 'Non installé',
  'soundChat.own.state.off': 'Non connecté',
  'soundChat.own.why.busy': 'Impossible : son fichier de réglages était occupé',
  'soundChat.own.why.format':
    'Impossible : son fichier de réglages contient des commentaires ou une forme que FluidEQ ne réécrit pas',
  'soundChat.own.why.unreadable':
    'Son fichier de réglages n’a pas pu être lu ni écrit',
  'soundChat.own.why.command':
    'Impossible : sa propre commande ne l’a pas fait',
  'soundChat.own.retry': 'Réessayer',
  'soundChat.own.other': 'Autre IA',
  'soundChat.own.otherHint': 'Adresse et clé, pour l’ajouter à la main',
  'soundChat.own.copyOther': 'Copier les données',
  'soundChat.own.oldKey':
    'Une session de votre IA ouverte avant la nouvelle clé a encore l’ancienne : ouvrez-y une nouvelle session.',
  'soundChat.own.keyHint': 'La clé n’ouvre que ces outils, sur cet ordinateur.',
  'soundChat.own.yourAi': 'Votre IA',
  'soundChat.own.watch': 'Voir',
  'soundChat.own.howTitle': 'Comment s’en servir',
  'soundChat.own.step.open':
    'Ouvrez votre IA dans une nouvelle conversation. Une conversation déjà ouverte ne voit pas FluidEQ.',
  'soundChat.own.step.openWith':
    'Ouvrez votre IA dans une nouvelle conversation avec son bouton {open}. Une conversation déjà ouverte ne voit pas FluidEQ.',
  'soundChat.own.step.ask':
    'Collez ceci dans votre IA, ou demandez-lui avec vos propres mots :',
  'soundChat.own.step.watch':
    'Regardez ici ce qu’elle fait et écoutez. Puis appuyez sur {keep}, ou sur {back} pour retrouver votre son d’avant.',
  'soundChat.own.copyExample': 'Copier',
  'soundChat.own.quoted': '« {text} »',
  'soundChat.own.open': 'Ouvrir',
  'soundChat.own.openName': 'Ouvrir {name}',
  'soundChat.own.openHint': 'Lance {name} dans une nouvelle conversation',
  'soundChat.own.openFailed':
    '{name} n’a pas pu être lancé. Ouvrez-le vous-même.',
  'soundChat.own.connectedCount': 'IA connectées : {count}',
  'soundChat.own.tuning': '{name} règle le son…',
  'soundChat.own.lastSeen': 'Dernière connectée : {name}, à {time}',
  'soundChat.own.state.updated': 'Mis à jour',
  'soundChat.own.why.edited': 'Modifié à la main : FluidEQ le laisse tel quel',
  'soundChat.own.allow.yes': 'Utilise les outils de FluidEQ sans demander',
  'soundChat.own.allow.cli':
    'Sa ligne de commande les utilise sans demander ; son éditeur suit son propre réglage',
  'soundChat.own.allow.asks':
    'Demande avant chaque étape : c’est la règle de {name}',
  'soundChat.own.allow.not-set':
    'Demande avant chaque étape. Vous pouvez autoriser FluidEQ dans les réglages de {name}',
  'soundChat.own.update': 'Mettre à jour',
  'soundChat.own.live':
    'Rien à mettre à jour à la main : FluidEQ tient chaque connexion à jour, et votre IA reçoit les outils et instructions les plus récents de FluidEQ dans sa prochaine nouvelle conversation.',
  'soundChat.own.prompt.tools':
    'Utilisez pour cela les outils de son de FluidEQ (fluideq-sound).',
  'soundChat.own.prompt.sound':
    'Utilisez les outils de son de FluidEQ (fluideq-sound) pour régler mon son : lisez-le d’abord, puis demandez-moi ce que je veux.',
  'soundChat.feed.title': 'Ce que fait votre IA',
  'soundChat.feed.note':
    'Ce que votre IA vous écrit reste dans sa propre fenêtre. Ici, vous voyez ce qu’elle a demandé à FluidEQ et ce qui en est sorti.',
  'soundChat.feed.now': 'maintenant',
  'soundChat.feed.someSong': 'un morceau',
  'soundChat.feed.someAlbum': 'un album',
  'soundChat.feed.somePreset': 'un préréglage',
  'soundChat.feed.curveBands': 'Bandes de la Courbe : {count}',
  'soundChat.feed.curveEmpty': 'Courbe vide',
  'soundChat.feed.rackOff': 'Filtres coupés',
  'soundChat.feed.found': 'Morceaux trouvés : {count}',
  'soundChat.feed.presetsListed': 'Préréglages : {count}',
  'soundChat.feed.curve': 'La Courbe du brouillon (bandes : {count})',
  'soundChat.feed.why.refused':
    'Le contrôle de FluidEQ l’a refusé : plus fort, ou au-dessus du pic. Votre IA le corrige.',
  'soundChat.feed.why.cancelled': 'Vous l’avez annulé.',
  'soundChat.feed.why.unreadable':
    'Le fichier du morceau n’a pas pu être ouvert.',
  'soundChat.feed.why.other': 'FluidEQ n’a pas pu le faire.',
  'soundChat.feed.read_sound.done': 'A lu le son en cours',
  'soundChat.feed.read_sound.doing': 'Lit le son en cours',
  'soundChat.feed.list_presets.done': 'A lu la liste des préréglages',
  'soundChat.feed.list_presets.doing': 'Lit la liste des préréglages',
  'soundChat.feed.read_preset.done': 'A lu le préréglage {subject}',
  'soundChat.feed.read_preset.doing': 'Lit le préréglage {subject}',
  'soundChat.feed.read_genre_notes.done': 'A lu les notes de {subject}',
  'soundChat.feed.read_genre_notes.doing': 'Lit les notes de {subject}',
  'soundChat.feed.find_tracks.done':
    'A cherché « {subject} » dans votre Bibliothèque',
  'soundChat.feed.find_tracks.doing':
    'Cherche « {subject} » dans votre Bibliothèque',
  'soundChat.feed.measure_track.done': 'A mesuré {subject}',
  'soundChat.feed.measure_track.doing': 'Mesure {subject}',
  'soundChat.feed.measure_album.done': 'A mesuré l’album {subject}',
  'soundChat.feed.measure_album.doing': 'Mesure l’album {subject}',
  'soundChat.feed.listen_live.done': 'A écouté ce qui joue',
  'soundChat.feed.listen_live.doing': 'Écoute ce qui joue',
  'soundChat.feed.check_draft.done': 'A vérifié le brouillon sur {subject}',
  'soundChat.feed.check_draft.doing': 'Vérifie le brouillon sur {subject}',
  'soundChat.feed.try_draft.done': 'A mis un brouillon : {subject}',
  'soundChat.feed.try_draft.doing': 'Met un brouillon : {subject}',
  'soundChat.feed.keep_as_preset.done': 'A enregistré le préréglage {subject}',
  'soundChat.feed.keep_as_preset.doing': 'Enregistre le préréglage {subject}',
  'soundChat.feed.bring_back.done': 'A remis votre son d’avant',
  'soundChat.feed.bring_back.doing': 'Remet votre son d’avant',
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
  'soundChat.tabs.label': 'Réglages',
  'soundChat.tabs.general': 'Général',
  'soundChat.tabs.close': 'Fermer {name}',
  'soundChat.tabs.onOutput': 'Utilise la sortie',
  'soundChat.tabs.queued': 'Attend la sortie',
  'soundChat.tabs.another': 'Un autre réglage',
  'soundChat.output.waitListen':
    'En attente de la sortie : « {name} » écoute ce qui joue.',
  'soundChat.output.waitDraft':
    'Le brouillon d’un autre réglage joue : {what}. Gardez-le là-bas ou écartez-le, et ce réglage continue de lui-même.',
  'soundChat.output.note':
    'Ce réglage reprend tout seul dès que la sortie est libre.',
  'soundChat.output.show': 'Aller à ce réglage',
  'soundChat.output.stop': 'Ne plus attendre',
  'soundChat.output.discard': 'Écarter ce brouillon',
  'soundChat.output.discardHint':
    'Remet votre son d’avant, et ce réglage continue. Le brouillon reste dans son réglage, où Écouter celle-ci le remet.',
  'soundChat.output.whatAlbum': 'l’album « {name} »',
  'soundChat.output.whatSongs': 'les morceaux de « {name} »',
  'soundChat.output.whatSong': 'le morceau « {name} »',
  'soundChat.output.whatOther': '« {name} »',
  'soundChat.start.songs':
    'Règle un préréglage pour ces morceaux. Mesure-les comme un ensemble, tiens compte de leurs styles, mets un brouillon pour que je l’écoute et dis-moi ce que tu as changé.',
  'soundChat.draft.keepSongs': 'Garder pour ces morceaux',
  'soundChat.draft.keepSongsHint':
    'Enregistre ce brouillon comme préréglage et le donne à chacun de ces morceaux : il joue dès que l’un d’eux joue, puis votre son revient',
  'soundChat.draft.keptSongs': '{name} joue maintenant avec ces morceaux',
  'soundChat.draft.keptElsewhereSongs':
    'Aucun de ces morceaux ne joue en ce moment, vous entendez donc votre propre son. Celui-ci jouera dès que l’un d’eux jouera.',
} as const;

export default soundChat;
