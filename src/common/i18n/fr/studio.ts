const studio = {
  'studio.notes.failed':
    'Impossible d’enregistrer la description du projet. Réessayez.',
  'studio.stage.loading': 'Chargement de la scène…',
  'studio.stage.updating': 'Mise à jour…',
  'studio.stage.demoSong': 'Sur la chanson de la démo',
  'studio.stage.music': 'Avec la musique',
  'studio.stage.calm': 'Calme',
  'studio.picture.download': 'Enregistrer l’image',
  'studio.picture.downloaded': 'Image enregistrée',
  'studio.picture.downloadFailed': 'Impossible d’enregistrer l’image.',
  'studio.picture.copy': 'Copier l’image',
  'studio.picture.copying': 'Copie en cours…',
  'studio.picture.copied': 'Copiée',
  'studio.picture.copyFailed': 'Impossible de copier',
  'studio.picture.separate': 'Images séparées ({count})',
  'studio.picture.separateHint':
    'Ce sont les parties d’une seule image. Les enregistrer ne modifie pas la scène.',
  'studio.picture.view': 'Agrandir {name}',
  'studio.picture.previous': 'Image précédente',
  'studio.picture.next': 'Image suivante',
  'studio.picture.position': '{index} sur {count}',
  'studio.picture.all': 'Toutes les images',
  'studio.picture.close': 'Fermer',
  'studio.picture.zoomIn': 'Zoom avant',
  'studio.picture.zoomOut': 'Zoom arrière',
  'studio.picture.fit': 'Ajuster',
  'studio.project.previous': 'Projet précédent',
  'studio.project.next': 'Projet suivant',
  'studio.project.position': '{at} sur {total}',
  'studio.project.positionNone': '– sur {total}',
  'studio.title': 'Studio',
  'studio.description':
    'Créez des scènes avec votre IA et regardez-les en direct',
  'studio.rail.blurb': 'Créez vos propres scènes',

  'studio.maker.title': 'Créez-la avec votre IA',
  'studio.maker.describe': 'Décrivez votre scène',
  'studio.maker.placeholder':
    'Ce qu’elle montre, et ce qui bouge avec le rythme, les basses ou les aigus. Une de vos photos peut aussi prendre vie.',
  'studio.maker.examples': 'Ou partez d’une idée :',
  'studio.maker.openTitle':
    'Ouvrez le dossier du projet dans votre assistant IA',
  'studio.maker.openBody':
    'Tout assistant qui travaille sur des fichiers : Claude, Cursor, Codex, Copilot. Avec un chat, enregistrez dans ce dossier les fichiers qu’il vous donne.',
  'studio.maker.openNoProject':
    'Créez d’abord un projet : son dossier est l’endroit où travaille votre IA.',
  'studio.maker.copyPath': 'Copier le chemin',
  'studio.maker.pathCopied': 'Chemin copié',
  'studio.maker.pathCopyFailed':
    'Le presse-papiers n’est pas disponible. Le chemin est sélectionné ; appuyez sur Ctrl+C.',
  'studio.maker.pasteTitle': 'Collez-y ce prompt',
  'studio.maker.pasteBody':
    'Il explique à votre IA comment sont faites les scènes FluidEQ, avec votre idée à la fin. Chaque fichier qu’elle enregistre s’affiche aussitôt ici.',
  'studio.maker.copied': 'Copié',
  'studio.maker.showPrompt': 'Voir le prompt',
  'studio.maker.hidePrompt': 'Masquer le prompt',

  'studio.action.copyPrompt': 'Copier le prompt IA',
  'studio.action.showFolder': 'Afficher le dossier',
  'studio.action.addToLooks': 'Ajouter à mes styles',
  'studio.action.playOnGraph': 'Lancer sur le graphique',
  'studio.action.export': 'Exporter…',
  'studio.action.import': 'Ouvrir un fichier de scène…',
  'studio.action.publish': 'Publier…',

  'studio.project.label': 'Projet',
  'studio.project.group': 'Vos projets',
  'studio.project.groupOfficial': 'Scènes FluidEQ à explorer',
  'studio.project.groupMember': 'Scènes de membres à explorer',
  'studio.project.groupPinned': 'Épinglés',
  'studio.pin.add': 'Épingler en haut',
  'studio.pin.remove': 'Désépingler',
  'studio.project.inspect': 'Explorer une scène FluidEQ…',
  'studio.project.none': 'Choisir un projet',
  'studio.project.empty': 'Aucun projet pour l’instant',
  'studio.project.add': 'Ouvrir un dossier…',
  'studio.project.rescan': 'Chercher de nouveaux projets',
  'studio.project.rescanning': 'Recherche de nouveaux projets…',
  'studio.project.rescanNone': 'Aucun nouveau projet',
  'studio.project.rescanOne': '1 nouveau projet trouvé',
  'studio.project.rescanMany': 'Nouveaux projets trouvés : {count}',
  'studio.project.rescanHint':
    'Cherche dans votre dossier de projets les scènes qui ne sont pas encore dans cette liste',
  'studio.project.published': 'Publiée',
  'studio.project.publishedHint':
    'Cette version est dans la galerie pour tous, et rien n’a changé depuis',
  'studio.project.inReview': 'En vérification',
  'studio.project.inReviewHint':
    'Cette version attend d’être vérifiée, et rien n’a changé depuis',
  'studio.project.changed': 'Modifiée',
  'studio.project.changedHint':
    'Modifiée depuis la version de la galerie, et pas encore publiée',
  'studio.project.aiWorking': 'IA au travail',
  'studio.project.aiReplied': 'L’IA a répondu',
  'studio.project.aiWorkingElsewhere': 'Une IA travaille sur une autre scène',
  'studio.project.aiRepliedElsewhere': 'L’IA d’une autre scène a répondu',
  'studio.project.aiWaiting': 'Vous attend',
  'studio.project.aiWaitingElsewhere':
    'Une IA attend votre accord sur une autre scène',
  'studio.project.forget': 'Retirer {name} de la liste',
  'studio.project.new': 'Nouveau projet…',
  'studio.project.forgetHint':
    'Le dossier et ses fichiers restent sur votre ordinateur.',
  'studio.project.rename': 'Renommer {name}…',
  'studio.rename.title': 'Renommer le projet',
  'studio.rename.lead':
    'La scène et son dossier prennent le nouveau nom. FluidEQ libère ses fichiers le temps de renommer le dossier, puis rouvre la scène.',
  'studio.rename.where': 'Dossier',
  'studio.rename.save': 'Renommer',
  'studio.rename.saving': 'Renommage…',
  'studio.rename.exists':
    'Un dossier nommé {name} existe déjà à côté. Choisissez un autre nom.',
  'studio.rename.failed':
    'Le dossier n’a pas pu être renommé. Fermez ce qui utilise ses fichiers, puis réessayez.',

  'studio.new.title': 'Nouveau projet',
  'studio.new.lead':
    'Donnez-lui un nom. FluidEQ crée son dossier, avec une scène qui bouge déjà.',
  'studio.new.name': 'Nom',
  'studio.new.placeholder': 'Aurores boréales',
  'studio.new.where': 'Il sera dans',
  'studio.new.change': 'Changer…',
  'studio.new.create': 'Créer le projet',
  'studio.new.creating': 'Création…',
  'studio.new.cancel': 'Annuler',
  'studio.new.exists':
    'Il y a déjà un dossier nommé {name} à cet endroit. Choisissez un autre nom.',
  'studio.new.invalid':
    'Ce nom ne peut pas être un nom de dossier. Essayez des lettres et des chiffres.',
  'studio.new.failed':
    'Le dossier n’a pas pu être créé à cet endroit. Choisissez-en un autre avec Changer.',

  'studio.publish.videoUploading': 'Envoi de l’aperçu…',
  'studio.publish.videoChanged':
    'La scène a changé après l’enregistrement. Ouvrez Publier pour enregistrer la version actuelle.',
  'studio.publish.videoUploadFailed':
    'L’aperçu n’a pas pu être joint. Ouvrez Publier et réessayez.',
  'studio.publish.videoTitle': 'Aperçu vidéo',
  'studio.publish.videoOnSend':
    'Enregistrée à l’envoi de la scène : dix secondes où elle bouge sur la chanson de la démo, au moment de la journée choisi ci-dessus, sans le son.',
  'studio.publish.videoStarting': 'Début de l’enregistrement…',
  'studio.publish.videoDone':
    'Enregistrée. Elle se lit ci-dessus, dans l’onglet Vidéo d’aperçu.',
  'studio.publish.videoNotRecorded':
    'La vidéo d’aperçu n’a pas pu être enregistrée. Envoyez de nouveau la scène pour réessayer.',
  'studio.publish.videoStopped': 'Arrêté. Rien n’a été envoyé.',
  'studio.publish.timeOfDayFor':
    'Le moment de la journée où vos couvertures et la vidéo d’aperçu sont prises, de la nuit au plein jour. La Lumière du jour de l’application ne change pas.',
  'studio.publish.askNote':
    'Il n’y a pas encore de ligne sur les nouveautés. Voulez-vous que l’IA l’écrive ?',
  'studio.publish.askNoteFirst':
    'Cette scène n’a pas encore de description. Voulez-vous que l’IA l’écrive ?',
  'studio.publish.askNoteMine': 'Je l’écris moi-même',
  'studio.publish.videoPreparing':
    'Préparation de la scène pour l’enregistrement…',
  'studio.publish.videoRecording':
    'Enregistrement de l’aperçu · {seconds} / 10 s',
  'studio.publish.videoPaused':
    'En pause pendant le silence · {seconds} / 10 s',
  'studio.publish.videoWaitingView':
    'La vidéo d’aperçu s’enregistre dans la vue normale.',
  'studio.publish.videoHeldView':
    'En pause dans cette vue · {seconds} / 10 s. Elle reprend dans la vue normale.',
  'studio.publish.videoEncoding': 'Finalisation de la vidéo…',
  'studio.publish.videoChecking': 'Vérification de la lecture…',
  'studio.publish.videoCancel': 'Annuler l’enregistrement',
  'studio.publish.clipLocked':
    'Ce clip est en cours de publication. Si la publication échoue, vous pourrez l’enregistrer à nouveau.',
  'studio.publish.videoPlay': 'Lire l’aperçu de la scène',
  'studio.publish.viewChoice': 'Ce que montre le cadre',
  'studio.publish.viewLive': 'Scène en direct',
  'studio.publish.viewRecorded': 'Vidéo d’aperçu',
  'studio.publish.videoWatermark': 'FluidEQ · Aperçu',

  'studio.publish.title': 'Publier {name}',
  'studio.publish.titleUpdate': 'Mettre à jour {name} dans la galerie',
  'studio.publish.version': 'Version {version}',
  'studio.publish.publishedVersion':
    'Dans la galerie en ce moment : version {version}',
  'studio.publish.note': 'Nouveautés de cette version',
  'studio.publish.notePlaceholder':
    'Une ligne que les auditeurs verront, par exemple : les sommets ne sont plus coupés sur les panneaux larges',
  'studio.publish.capture': 'Capturer ce moment',
  'studio.publish.nightToDay': 'De la nuit au jour',
  'studio.publish.nightToDayHint':
    'La vidéo d’aperçu passe de la nuit au plein jour en dix secondes. Désactivée, elle est filmée à l’heure du jour ci-dessus.',
  'studio.publish.timeOfDay': 'Moment de la journée',
  'studio.publish.capturing': 'Capture…',
  'studio.publish.cover': 'Couverture',
  'studio.publish.coverHint':
    'Capturez le moment où la scène est la plus belle. La couverture cochée est celle que montre la galerie.',
  'studio.publish.auto': 'Auto',
  'studio.publish.shot': 'Couverture {number}',
  'studio.publish.missed': 'Ce moment n’a pas pu être capturé. Réessayez.',
  'studio.publish.stageHeavy':
    'La scène est trop lourde pour jouer ici. Les couvertures ci-dessous restent valables.',
  'studio.publish.stageUnavailable':
    'La scène ne peut pas jouer ici pour l’instant. Les couvertures ci-dessous restent valables.',
  'studio.publish.category': 'Catégories',
  'studio.publish.categoryHint': 'Jusqu’à deux. Sa carte affiche la première.',
  'studio.publish.stillNeeded': 'Il manque encore :',
  'studio.publish.missing.name': 'votre nom et votre @identifiant, en haut',
  'studio.publish.missing.category': 'une catégorie',
  'studio.publish.missing.size': 'une scène plus légère',
  'studio.publish.missing.grid': 'une vérification de la grille réussie',
  'studio.publish.missing.note': 'une ligne sur les nouveautés',
  'studio.publish.missing.noteFirst': 'une ligne sur la scène',
  'studio.publish.missing.under': '{what}, sous {section}',
  'studio.publish.writingButton': 'Rédaction de la ligne…',
  'studio.publish.recordingButton': 'Enregistrement de l’aperçu…',
  'studio.publish.gridButton': 'Vérification de la grille…',
  'studio.publish.needNote':
    'Dites d’abord ce qui est nouveau dans cette version',
  'studio.publish.noteFirst': 'À propos de cette scène',
  'studio.publish.notePlaceholderFirst':
    'Une ligne que les auditeurs verront, par exemple : un phare dont le faisceau balaie au rythme des basses',
  'studio.publish.noteWritingFirst':
    'Le chat de votre scène écrit ce qu’est la scène…',
  'studio.publish.needNoteFirst': 'Dites d’abord ce qu’est la scène',
  'studio.publish.noteUnreadable':
    'Le chat de votre scène a laissé une ligne que FluidEQ ne peut pas lire. Saisissez-la ici, ou demandez au chat de la réécrire.',
  'studio.publish.noteYours': 'la vôtre',
  'studio.publish.noteFallback': 'pour toute langue absente',
  'studio.publish.noteFollows': 'suivra votre ligne à l’envoi',
  'studio.publish.noteMore': '{count} autres langues',
  'studio.publish.noteMoreWritten': '{count} autres langues, toutes écrites',
  'studio.publish.noteMoreAsWritten':
    '{count} autres langues, telles qu’écrites',
  'studio.publish.noteRowEmpty': 'Part tel qu’écrit',
  'studio.publish.noteTranslating': 'Traduction en {count} langues…',
  'studio.publish.noteTranslatingHint': 'Le chat de votre scène les écrit.',
  'studio.publish.noteNotTranslated':
    'Non traduit : affiché tel qu’écrit dans toutes les langues.',
  'studio.publish.noteStopWaiting': 'Ne plus attendre',
  'studio.publish.shapeChoice': 'Vue à vérifier',
  'studio.publish.shapeNormal': 'Normale',
  'studio.publish.shapeUltra': 'Ultra-large',
  'studio.publish.shapeAmp': 'Ampli',
  'studio.publish.shapeHint':
    'Vérifiez-la dans chaque vue avant de l’envoyer. Les couvertures et la vidéo d’aperçu sont la vue normale.',
  'studio.publish.coversNormal':
    'Les couvertures se prennent dans la vue normale',
  'studio.publish.noteWriting':
    'Le chat de votre scène écrit ce qui est nouveau…',
  'studio.publish.noteNeeded': 'Obligatoire',
  'studio.publish.noteWriteAi': 'Écrire avec l’IA',
  'studio.publish.point1':
    'Toute personne connectée peut la voir dans la galerie de scènes, la regarder quelques secondes et l’obtenir avec un crédit. Pour vous, elle joue gratuitement.',
  'studio.publish.point3':
    'Vous pouvez la dépublier pour que personne de nouveau ne puisse l’obtenir. Ceux qui l’ont déjà la gardent.',
  'studio.publish.point3Update':
    'Ceux qui l’ont ajoutée verront « Mettre à jour » et gardent l’ancienne version jusqu’à ce qu’ils cliquent.',
  'studio.publish.read': 'Lire les conditions',
  'studio.publish.cancel': 'Annuler',
  'studio.publish.done': '{name} est dans la galerie et sur votre graphique.',
  'studio.publish.updated':
    'La galerie a la nouvelle version de {name}, et votre graphique aussi.',
  'studio.publish.noPicture':
    'L’image n’a pas pu être prise. Laissez la scène tourner, puis réessayez.',
  'studio.publish.offline':
    'La publication demande une connexion. Réessayez en ligne.',
  'studio.publish.rateLimited':
    'Cela fait beaucoup de publications en une heure. Réessayez plus tard.',
  'studio.publish.tooManyThisMonth':
    'Vous avez envoyé autant de scènes qu’un mois le permet. Vous pourrez publier à nouveau le mois prochain.',
  'studio.publish.tooManyScenes':
    'Vous avez {count} scènes dans la galerie ou en examen, le maximum par membre. Dépubliez-en une dans « Vos scènes » pour en publier une nouvelle.',
  'studio.publish.signedOut': 'Connectez-vous pour publier votre scène.',
  'studio.publish.size': 'Taille du paquet',
  'studio.publish.sizeOf': '{size} sur {limit}',
  'studio.publish.sizeArtwork': 'Illustrations',
  'studio.publish.sizeModels': 'Modèles 3D',
  'studio.publish.sizeCode': 'Code et réglages',
  'studio.publish.tooLarge':
    'Cette scène dépasse {limit}, la taille maximale pour publier une scène. Allégez ses illustrations (moins d’images ou des images plus petites), ou demandez à votre IA de l’alléger.',
  'studio.publish.grid': 'Grille et échelle',
  'studio.publish.gridChecking': 'Vérification {done} sur {total}',
  'studio.publish.gridPassed': 'Sur la grille',
  'studio.publish.gridFailed': 'Hors de la grille',
  'studio.publish.gridStopped': 'Arrêtée',
  'studio.publish.gridUnchecked': 'Non vérifiée',
  'studio.publish.gridCheckingLine':
    'Chaque son et chaque niveau est joué à la scène et retrouvé sur le graphique et son échelle en dB : dans chaque vue, sur chaque plage, de plus près et avec l’onde abaissée.',
  'studio.publish.gridPassedLine':
    'Chaque son tombe sur sa ligne et chaque niveau sur l’échelle en dB : dans chaque vue, sur chaque plage, de plus près et avec l’onde abaissée.',
  'studio.publish.gridStoppedLine':
    'Une scène de graphique est publiée une fois vérifiée.',
  'studio.publish.gridUncheckedLine':
    'Cet ordinateur n’a pas pu dessiner la vérification. La scène peut être publiée sans elle.',
  'studio.publish.gridDark':
    'Rien ne s’allume là où un son est joué. Une scène de graphique dessine le son le long du graphique : les graves à gauche, les aigus à droite.',
  'studio.publish.gridShiftedUp':
    'Chaque son tombe {octaves} octave à droite de sa ligne, vers les aigus.',
  'studio.publish.gridShiftedDown':
    'Chaque son tombe {octaves} octave à gauche de sa ligne, vers les graves.',
  'studio.publish.gridStretchedWide':
    'Les sons sont plus écartés que les lignes de la grille : la scène étale le son sur plus que le graphique.',
  'studio.publish.gridStretchedNarrow':
    'Les sons sont plus serrés que les lignes de la grille : la scène resserre le son sur moins que le graphique.',
  'studio.publish.gridUneven': 'Certains sons tombent à côté de leur ligne.',
  'studio.publish.gridCheckingHeights':
    'Vérification des hauteurs {done} sur {total}',
  'studio.publish.gridHeightsFlat':
    'Rien ne monte quand la musique joue. Une scène de graphique dessine chaque niveau le long de l’échelle en dB à côté du graphique : 0 dB sur sa ligne du haut, −40 dB à sa base.',
  'studio.publish.gridHeightsLow':
    'Chaque niveau se tient environ {db} dB sous sa ligne sur l’échelle en dB à côté du graphique.',
  'studio.publish.gridHeightsHigh':
    'Chaque niveau se tient environ {db} dB au-dessus de sa ligne sur l’échelle en dB à côté du graphique.',
  'studio.publish.gridHeightsSquashed':
    'La musique forte et la musique douce sont trop rapprochées : la scène ne monte qu’à {percent} de ce que monte l’échelle en dB à côté du graphique.',
  'studio.publish.gridHeightsStill':
    'La musique forte et la musique douce sont à la même hauteur : la scène ne monte pas avec l’échelle en dB à côté du graphique.',
  'studio.publish.gridHeightsStretched':
    'La musique forte et la musique douce sont trop écartées : la scène monte à {percent} de ce que monte l’échelle en dB à côté du graphique.',
  'studio.publish.gridHeightsUneven':
    'Certains niveaux tombent à côté de leur ligne sur l’échelle en dB.',
  'studio.publish.gridFixHint':
    'Le chat de la scène peut faire cette même vérification et corriger cela. La vérification se refait d’elle-même dès que la scène change.',
  'studio.publish.gridOnGraph': 'Graphique de l’EQ',
  'studio.publish.gridCloser': '{times}× plus près autour de {hz}',
  'studio.publish.gridStop': 'Arrêter',
  'studio.publish.gridCheck': 'Vérifier',
  'studio.publish.gridAgain': 'Vérifier à nouveau',
  'studio.publish.gridAskChat': 'Demander au chat de corriger',
  'studio.publish.gridChatWorking': 'Le chat travaille…',
  'studio.publish.gridRequest':
    'La publication est bloquée : cette scène de graphique est hors de la grille de l’EQ ou de son échelle en dB. {problem} ({where}) Lance check_grid, corrige ce qu’il signale, et relance check_grid jusqu’à ce qu’il passe.',
  'studio.publish.failed': 'La scène n’a pas pu être publiée. Réessayez.',
  'studio.publish.officialCopy':
    'Cette scène est pour l’essentiel une scène de FluidEQ. Inspirez-vous-en, mais faites-en votre propre scène avant de la publier.',
  'studio.publish.outdated':
    'Les conditions ont une version plus récente. Mettez FluidEQ à jour pour la lire et publier.',
  'studio.publish.versionTaken':
    'Cette scène vient d’être publiée à nouveau. Réessayez : elle partira en tant que version suivante.',
  'studio.publish.packDiffers':
    'Rien n’a été publié : la galerie a lu cette scène autrement qu’elle ne s’affiche ici. Mettez FluidEQ à jour et publiez à nouveau ; si cela se reproduit, envoyez un rapport de bug.',
  'studio.publish.takenDown':
    'FluidEQ a retiré cette scène de la galerie : elle n’accepte donc aucune nouvelle version. Elle ne peut revenir que telle quelle, si FluidEQ la rétablit.',
  'studio.publish.deleted':
    'FluidEQ a supprimé définitivement cette scène de la galerie : elle ne peut plus être publiée.',
  'studio.publish.blockedAccount':
    'Vous ne pourrez ni publier ni exporter de scènes avant le {date}.',
  'studio.publish.identityRequired':
    'Choisissez d’abord un nom affiché et un pseudo : la galerie présente vos scènes sous ces noms. Définissez-les dans le panneau « Compte » qui vient de s’ouvrir, puis publiez à nouveau.',
  'studio.publish.blockedScene':
    'Vous ne pourrez ni publier ni exporter cette scène avant le {date}.',

  'studio.picture.files': 'Images',
  'studio.picture.missing':
    'La scène utilise vos images, et le dossier n’en contient pas encore.',
  'studio.picture.hint':
    'Choisissez-les plus bas, dans Images de la scène. N’importe quelle photo convient.',
  'studio.picture.title': 'Images de la scène',
  'studio.picture.lead':
    'La scène demande ces images. Choisissez n’importe quelle photo pour chacune et FluidEQ l’ajuste.',
  'studio.picture.pick': 'Choisir une photo…',
  'studio.picture.replace': 'Changer…',
  'studio.picture.empty': 'Pas encore de photo',
  'studio.picture.size': '{width} × {height}',
  'studio.picture.unnamed': 'Image {number}',
  'studio.picture.saving': 'Enregistrement de l’image…',
  'studio.picture.saved': 'Votre image est dans la scène.',
  'studio.picture.noSlot': 'Cette scène n’utilise pas d’image.',
  'studio.picture.askTitle': 'Demandez-en une dans le chat',
  'studio.picture.askExample':
    '« Une photo du ciel nocturne derrière la scène. » Le chat crée l’image, la place dans la scène, et elle apparaît ici, où vous pouvez la remplacer par la vôtre.',
  'studio.picture.badSlot':
    'pack.json demande une image que FluidEQ ne peut pas créer. Demandez à votre IA un nom de fichier simple et une taille jusqu’à 4096 × 2048.',
  'studio.picture.tooLarge':
    'Ce fichier dépasse 40 Mo. Choisissez une image plus petite.',
  'studio.picture.unreadable':
    'FluidEQ n’a pas pu lire cette image. Essayez un JPG ou un PNG.',
  'studio.picture.failed':
    'L’image n’a pas pu être enregistrée dans le dossier du projet. Réessayez.',

  'studio.notice.copyFailed':
    'Le presse-papiers n’est pas disponible. Le prompt est sélectionné ci-dessous ; appuyez sur Ctrl+C.',
  'studio.notice.added': '{name} est dans vos styles, sous Créés par vous.',
  'studio.notice.updated':
    '{name} est mis à jour dans vos styles, sous Créés par vous.',
  'studio.notice.addFailed':
    'Cette version pourra être ajoutée une fois qu’elle jouera.',
  'studio.unfit.lead': 'Cette scène ne se lance pas encore. {reason}',
  'studio.unfit.show': 'Voir les problèmes',
  'studio.unfit.noDaylight': 'Elle n’a pas de réglage Lumière du jour.',
  'studio.unfit.missingFile': 'Un fichier dont elle a besoin est manquant.',
  'studio.unfit.badJson': 'Son pack.json est illisible.',
  'studio.unfit.world': 'Son monde 3D ne peut pas être construit.',
  'studio.unfit.tooLarge': 'Elle est plus grande qu’une scène ne peut l’être.',
  'studio.unfit.compile': 'Son shader ne compile pas.',
  'studio.unfit.heavy': 'Elle est trop lourde pour cet ordinateur.',
  'studio.unfit.unavailable': 'Cet ordinateur ne peut pas l’afficher.',
  'studio.unfit.file': 'À corriger : {file}.',
  'studio.notice.signedOut':
    'Connectez-vous pour garder cette scène dans vos styles.',
  'studio.notice.saveFailed':
    'Cette version n’a pas pu être enregistrée dans vos styles. Réessayez.',

  'studio.notice.exported':
    '{file} est prêt. La personne à qui vous l’envoyez peut l’ouvrir dans FluidEQ.',

  'studio.share.title': 'Partagez les scènes que vous créez',
  'studio.share.lead':
    'Vos scènes restent à vous. En exporter une permet à d’autres membres de l’ouvrir, et ils la lancent une fois qu’ils la possèdent.',
  'studio.share.point1':
    'Quiconque reçoit le fichier ne la lance qu’une fois la scène à lui, avec un crédit après sa publication. Il ne peut pas la vendre.',
  'studio.share.point3':
    'Les commentaires du shader sont retirés, et votre nom affiché accompagne la scène.',
  'studio.share.read': 'Lire les conditions',
  'studio.share.cancel': 'Pas maintenant',
  'studio.share.agree': 'Accepter et exporter',
  'studio.share.running': 'Exportation…',

  'studio.export.offline':
    'L’exportation demande une connexion. Réessayez une fois en ligne.',
  'studio.export.rateLimited':
    'Cela fait beaucoup d’exportations en une heure. Réessayez plus tard.',
  'studio.export.refused':
    'FluidEQ n’a pas pu accepter cette version. Corrigez ce qui est indiqué et enregistrez.',
  'studio.export.signedOut': 'Connectez-vous pour exporter votre scène.',
  'studio.export.failed': 'La scène n’a pas pu être exportée. Réessayez.',
  'studio.export.officialCopy':
    'Cette scène est pour l’essentiel une scène de FluidEQ. Inspirez-vous-en, mais faites-en votre propre scène avant de l’exporter.',
  'studio.inspect.title': 'Une scène FluidEQ, à explorer',
  'studio.inspect.body':
    'Voyez comment elle est faite et prenez des idées pour vos propres scènes. Essayez ici toutes les modifications que vous voulez ; elle ne peut pas être ajoutée à vos styles, publiée ni exportée.',
  'studio.inspect.locked':
    'C’est une scène FluidEQ, ouverte pour l’explorer. Elle ne peut pas être ajoutée à vos styles, publiée ni exportée.',
  'studio.memberCopy.title': 'Scène de {maker}, à explorer',
  'studio.memberCopy.titleNoName': 'Une scène de membre, à explorer',
  'studio.memberCopy.body':
    'Votre propre copie de la version {version}, pour la lire et essayer des changements. La scène de la galerie n’est jamais modifiée, et cette copie ne peut pas être ajoutée à vos looks, publiée ni exportée.',
  'studio.export.banned': 'Ce compte ne peut plus partager de scènes.',
  'studio.export.outdated':
    'Les conditions ont une version plus récente. Mettez FluidEQ à jour pour la lire et exporter.',

  'studio.import.done': '{name}, par {author}, est dans vos styles.',
  'studio.import.doneAnonymous': '{name} est dans vos styles.',
  'studio.import.own': '{name} est à vous. Elle est de retour dans vos styles.',
  'studio.import.ownRestored':
    '{name} est à vous. Elle est de retour dans vos styles et ouverte ici pour continuer à y travailler.',
  'studio.import.unreadable': 'Ce fichier n’est pas une scène FluidEQ.',
  'studio.import.signedOut': 'Connectez-vous pour ouvrir un fichier de scène.',
  'studio.new.signedOut': 'Connectez-vous pour commencer un projet.',
  'studio.import.changed':
    'Ce fichier a été modifié après son exportation, FluidEQ ne le jouera donc pas.',
  'studio.import.blocked': 'Cette scène n’est plus disponible.',

  'studio.idea.line.label': 'Ligne studio',
  'studio.idea.line.text':
    'Un analyseur de spectre aussi fin qu’un équipement de studio : une seule ligne lumineuse sur les vraies fréquences du graphique, chaque fréquence sur sa propre ligne de la grille, douce et nette d’aussi près que je regarde. Dessous, un remplissage doux respire avec la musique, une deuxième ligne plus faible s’attarde là où la musique vient de passer, et tout se reflète dans un bureau de studio noir et poli. La ligne passe du bleu dans les basses à l’or dans les aigus. Dans le silence, elle repose, basse et calme. Des réglages pour la lueur, la douceur et l’inclinaison.',
  'studio.idea.columns.label': 'Colonnes de verre',
  'studio.idea.columns.text':
    'Une rangée en 3D de colonnes de verre sur un sol miroir, une par tiers d’octave, chacune exactement au-dessus de sa fréquence sur la grille du graphique. Elles bondissent avec la musique et retombent vite, tandis qu’un pic lumineux au-dessus de chacune reste en haut puis redescend lentement. Leurs sommets brillent sur les notes fortes, le sol reflète chaque colonne et une salle d’un bleu profond se perd dans l’obscurité derrière elles. Dans le silence, elles reposent en courts moignons lumineux. Des réglages pour la lueur, le maintien des pics et la couleur.',
  'studio.idea.ridge.label': 'Crête d’aurore',
  'studio.idea.ridge.text':
    'Un paysage de nuit dont la crête de montagnes est mon spectre : chaque sommet de l’horizon se tient au-dessus de sa propre fréquence sur la grille du graphique, les basses à gauche et les aigus à droite, et monte puis se pose avec la musique. Au-dessus, une aurore ondule avec les médiums et les étoiles scintillent avec les aigus. À chaque grand moment, une vague de lumière court le long de la crête. Dans le silence, la crête reste basse sous un ciel immobile. Des réglages pour l’aurore, la hauteur de la crête et les étoiles.',
  'studio.idea.city.label': 'Ville néon',
  'studio.idea.city.text':
    'Une ville néon la nuit, après la pluie. Les toits de la ville sont mon spectre : chaque tour se tient au-dessus de sa propre fréquence sur la grille du graphique, les basses à gauche et les aigus à droite, et monte avec sa part de la musique. Les fenêtres s’allument avec les médiums, les balises des toits clignotent sur le temps et la rue mouillée reflète tout. À chaque grand moment, un train traverse le pont au premier plan. Dans le silence, seule la circulation avance au ralenti. Des réglages pour la pluie, les fenêtres et l’éclat du néon.',
  'studio.idea.sea.label': 'Grands fonds',
  'studio.idea.sea.text':
    'Au fond de l’océan, la nuit. Sur le fond marin, un récif de corail lumineux est mon spectre : chaque branche se tient au-dessus de sa propre fréquence sur la grille du graphique et grandit avec sa part de la musique. Une méduse bat avec les basses au-dessus du récif, le plancton scintille avec les aigus et des rayons de lumière descendent avec les médiums. À chaque grand moment, l’ombre d’une baleine glisse au fond. Dans le silence, le récif luit faiblement et ondule. Des réglages pour la lueur, la profondeur et le plancton.',
  'studio.idea.fire.label': 'Feu de camp',
  'studio.idea.fire.text':
    'Un feu de camp dans une pinède sous les étoiles. Les flammes sont mon spectre : chaque langue de feu se tient au-dessus de sa propre fréquence sur la grille du graphique et bondit avec sa part de la musique. Les braises s’envolent sur les cymbales, les bûches rougeoient plus fort avec les basses, les arbres prennent la lueur du feu avec les médiums et les étoiles scintillent avec les aigus. À chaque grand moment, une spirale d’étincelles monte dans la nuit. Dans le silence, il brûle bas et régulier. Des réglages pour la taille du feu, les braises et la fumée.',

  'studio.prompt.label': 'Le prompt IA',

  'studio.hears.level': 'le volume général',
  'studio.hears.beat': 'une pulsation à chaque temps',
  'studio.hears.bass': 'la ligne de basse et la grosse caisse',
  'studio.hears.mid': 'voix et accords',
  'studio.hears.treble': 'cymbales et air',
  'studio.hears.voice': 'la voix qui chante : son ouverture et la note',
  'studio.hears.spectrum': 'chaque fréquence, rapide ou lissée',
  'studio.hears.accent': 'un grand moment, toutes les quelques secondes',
  'studio.hears.balance': 'de quel côté penche la musique, gauche ou droite',
  'studio.hears.width': 'la largeur de la stéréo',
  'studio.hears.tempo':
    'l’horloge de la musique : les quatre temps de la mesure, celui où elle en est, et le tempo en BPM',
  'studio.hears.sure':
    'à quel point l’horloge est sûre du rythme ; les danses se calment quand elle baisse',
  'studio.hears.kick': 'la grosse caisse, à chaque coup',
  'studio.hears.snare': 'la caisse claire et les claps, à chaque coup',
  'studio.hears.hats': 'charleys et cymbales, à chaque coup',
  'studio.hears.momentum':
    'une roue que la musique fait tourner : la grosse caisse et les passages forts l’accélèrent, puis elle ralentit seule',
  'studio.hears.intensity': 'l’intensité de ce passage du morceau',
  'studio.hears.build': 'le morceau qui monte vers quelque chose',
  'studio.hears.drop':
    'un drop qui tombe ; le nombre les compte, pour que chacun soit différent',

  'studio.status.problem':
    'Votre dernier enregistrement ne joue pas. La scène garde le dernier qui fonctionnait.',
  'studio.status.waiting':
    'Rien ne joue encore. En attente d’un enregistrement qui fonctionne.',
  'studio.line.unpublished':
    'Seulement sur cet ordinateur. Elle n’est pas encore dans la galerie.',
  'studio.line.same':
    'La version {version} est dans la galerie, exactement comme vous la voyez.',
  'studio.line.changed':
    'Vous l’avez modifiée depuis que la version {version} est dans la galerie.',
  'studio.line.elsewhere':
    'La version {version} est dans la galerie. Cet ordinateur ne peut pas savoir si elle a changé depuis.',
  'studio.line.inGallery': 'La version {version} est dans la galerie.',
  'studio.line.review':
    'La version {version} attend d’être vérifiée. D’ici là, la galerie garde la version {live}.',
  'studio.line.firstReview':
    'La version {version} attend d’être vérifiée. Elle entrera dans la galerie une fois approuvée.',
  'studio.line.rejected':
    'La version {version} n’a pas été approuvée. La galerie garde la version {live}.',
  'studio.line.firstRejected':
    'La version {version} n’a pas été approuvée, elle n’est donc pas dans la galerie.',
  'studio.line.unknown': 'Impossible de consulter la galerie pour le moment.',
  'studio.line.inspect': 'Version {version} de cette scène.',
  'studio.line.seeWhy': 'Voir pourquoi',
  'studio.line.inLooks': 'Dans mes styles',
  'studio.line.looksOlder': 'Mes styles ont une copie plus ancienne',

  'studio.version.group': 'Versions',
  'studio.version.looksCurrent': 'Vos styles ont exactement cette scène.',
  'studio.version.looksBehind':
    'Vos styles ont un enregistrement antérieur de la version {version}. « Ajouter à mes styles » les met à jour.',
  'studio.empty': 'Rien à montrer pour l’instant',
  'studio.stage.label': '{name}, en direct',
  'studio.stage.ultraBand': 'Graphique ultra-large',
  'studio.stage.ultraRest': 'Le reste de la fenêtre, derrière l’app',
  'studio.stage.ultraWhole': 'Image entière',
  'studio.stage.ultraWholeHint':
    'Afficher aussi à pleine intensité la partie située derrière l’app',
  'studio.stage.resize': 'Faites glisser pour redimensionner l’aperçu',
  'studio.stage.zoomHint':
    'Ctrl + molette pour zoomer ; maintenez la barre d’espace et faites glisser pour vous déplacer',
  'studio.stage.sceneZoomHint':
    'Ctrl + Maj + molette pour zoomer sur les fréquences de la scène ; Maj + molette pour vous y déplacer',
  'studio.stage.startTitle': 'Votre scène s’affiche ici',
  'studio.stage.startBody':
    'Créez un projet : FluidEQ prépare son dossier avec une scène qui bouge déjà. Votre IA la modifie à partir de là.',

  'studio.meters.title': 'Ce qu’elle entend maintenant',
  'studio.meters.sound': 'Son',
  'studio.meters.rhythm': 'Rythme',
  'studio.meters.song': 'Morceau',
  'studio.meter.level': 'Niveau',
  'studio.meter.beat': 'Temps',
  'studio.meter.bass': 'Basses',
  'studio.meter.mid': 'Médiums',
  'studio.meter.treble': 'Aigus',
  'studio.meter.voice': 'Voix',
  'studio.meter.voiceNotes': 'Do Do♯ Ré Ré♯ Mi Fa Fa♯ Sol Sol♯ La La♯ Si',
  'studio.meter.accent': 'Accent',
  'studio.meter.balance': 'Balance',
  'studio.meter.width': 'Largeur',
  'studio.meter.tempo': 'Tempo',
  'studio.meter.sure': 'Confiance',
  'studio.meter.kick': 'Kick',
  'studio.meter.snare': 'Caisse',
  'studio.meter.hats': 'Charley',
  'studio.meter.momentum': 'Rotation',
  'studio.meter.intensity': 'Intensité',
  'studio.meter.build': 'Montée',
  'studio.meter.drop': 'Drop',

  'studio.test.title': 'Essayer la scène',
  'studio.ship.title': 'Quand elle est prête',
  'studio.work.label': 'Travailler la scène',
  'studio.work.make': 'Créer avec l’IA',
  'studio.work.pictures': 'Images',
  'studio.work.animations': 'Animations',
  'studio.animation.title': 'Animations de la scène',
  'studio.animation.lead':
    'Chacune joue comme dans la scène. Ouvrez-en une pour parcourir ses images, l’essayer sur un sol et la voir en grand.',
  'studio.animation.hint':
    'Une autre ? Le chat de la scène anime une image de votre scène, ou dispose les images que vous apportez.',
  'studio.animation.askChat': 'Demander au chat de la scène',
  'studio.animation.askDraft': 'Fais une animation de ',
  'studio.animation.emptyTitle': 'Pas encore d’animation',
  'studio.animation.emptyText':
    'Demandez-en une au chat de la scène : il anime une image de votre scène, ou dispose les images que vous apportez. Ou apportez une planche de sprites, un GIF ou un fichier Aseprite avec Importer.',
  'studio.animation.menu': 'Plus pour {name}',
  'studio.animation.menuOpen': 'Ouvrir',
  'studio.animation.menuRename': 'Renommer',
  'studio.animation.menuShow': 'Afficher dans le dossier',
  'studio.animation.menuDelete': 'Supprimer',
  'studio.animation.removing': 'Le chat la retire',
  'studio.animation.renameTitle': 'Renommer l’animation',
  'studio.animation.renameLead':
    'Son fichier, sa planche et son historique prennent le nouveau nom. La scène continue de jouer telle quelle.',
  'studio.animation.renameRule':
    'Utilisez des minuscules, des chiffres et des tirets, en commençant par une lettre : 40 au plus.',
  'studio.animation.renameTaken': 'Une autre animation s’appelle déjà {name}.',
  'studio.animation.renameFailed': 'Impossible de la renommer. Réessayez.',
  'studio.animation.deleteTitle': 'Supprimer {name} ?',
  'studio.animation.deleteLead':
    'La scène l’utilise peut-être. Le chat de la scène la retire et corrige chaque endroit où la scène l’utilise, pour que rien ne reste cassé.',
  'studio.animation.unused': 'Pas utilisée dans la scène',
  'studio.animation.deleteLeadUsed':
    'La scène l’utilise. Le chat de la scène la retire et corrige chaque endroit où la scène l’utilise, pour que rien ne reste cassé.',
  'studio.animation.deleted': '{name} supprimée.',
  'studio.animation.undeleteTaken':
    '{name} n’a pas pu revenir : une autre animation porte désormais son nom.',
  'studio.animation.deleteFailed': 'Impossible de modifier {name}. Réessayez.',
  'studio.animation.deleteAsk': 'Demander au chat de la retirer',
  'studio.animation.deleteRequest':
    'Retire l’animation « {name} » ({file} et sa planche) de ce projet, et corrige chaque endroit où la scène l’utilise, pour que rien ne reste cassé.',
  'studio.animation.history': 'Versions',
  'studio.animation.undo': 'Annuler',
  'studio.animation.redo': 'Rétablir',
  'studio.animation.original': 'Revenir à l’original',
  'studio.animation.meta': '{count} images · {fps} i/s · en boucle',
  'studio.animation.metaOnce': '{count} images · {fps} i/s · une fois',
  'studio.animation.open': 'Ouvrir {name}',
  'studio.animation.unreadable': 'Son image n’a pas pu être lue',
  'studio.animation.back': 'Animations',
  'studio.animation.frameOf': 'Image {frame} / {count}',
  'studio.animation.frameLabel': '{name}, image {frame}',
  'studio.animation.background': 'Arrière-plan',
  'studio.animation.ground.none': 'Aucun',
  'studio.animation.ground.ground': 'Sol',
  'studio.animation.ground.sky': 'Ciel',
  'studio.animation.ground.water': 'Eau',
  'studio.animation.slope': 'Pente du sol',
  'studio.animation.slope.flat': 'Plat',
  'studio.animation.slope.up': 'Montée',
  'studio.animation.slope.down': 'Descente',
  'studio.animation.baseline': 'Ligne de sol · les pieds s’y posent',
  'studio.animation.backgroundNote':
    'L’arrière-plan sert seulement à travailler ici : les cartes, la scène et tout ce qui est publié montrent l’animal seul.',
  'studio.animation.previous': 'Image précédente',
  'studio.animation.next': 'Image suivante',
  'studio.animation.play': 'Lire',
  'studio.animation.playLoops':
    'Joue en boucle jusqu’à ce que vous mettiez en pause',
  'studio.animation.repeatsHere':
    'Dans la scène, elle joue une fois. Ici, elle se répète pour que vous puissiez la regarder.',
  'studio.animation.pause': 'Pause',
  'studio.animation.speed': 'Vitesse',
  'studio.animation.fps': '{fps} i/s',
  'studio.animation.asMade': 'La vitesse à laquelle elle a été faite',
  'studio.animation.onion': 'Afficher l’image précédente',
  'studio.animation.strip': 'Toutes les images',
  'studio.animation.frame': 'Image {frame}',
  'studio.animation.expand': 'La voir en grand',
  'studio.animation.close': 'Revenir au Studio',
  'studio.animationImport.formats':
    'Une planche de sprites, un GIF, PNG ou WebP animé, un fichier Aseprite, un fichier par image, ou une planche avec son JSON TexturePacker, Phaser ou Aseprite.',
  'studio.animationImport.button': 'Importer',
  'studio.animationImport.drop': 'Déposez pour importer',
  'studio.animationImport.title': 'Importer une animation',
  'studio.animationImport.lead':
    'Vérifiez comment elle joue, puis ajoutez-la. Elle est enregistrée comme une planche dans le dossier art de la scène, comme les animations que crée le chat de la scène.',
  'studio.animationImport.reading': 'Lecture de {file}…',
  'studio.animationImport.kind.grid':
    'Une planche de sprites, découpée en images :',
  'studio.animationImport.kind.atlas':
    'Une planche découpée selon son JSON, avec la durée qu’il donne à chaque image.',
  'studio.animationImport.kind.animated':
    'Une image animée, avec la durée qu’elle donne à chaque image.',
  'studio.animationImport.kind.aseprite':
    'Un fichier Aseprite : ses calques visibles, ses tags et la durée qu’il donne à chaque image.',
  'studio.animationImport.kind.sequence':
    'Un fichier par image, dans l’ordre de leurs noms.',
  'studio.animationImport.columns': 'En largeur',
  'studio.animationImport.rows': 'En hauteur',
  'studio.animationImport.count': 'Images',
  'studio.animationImport.gridFound':
    'Lu dans les espaces entre les images. Modifiez-le si les lignes ne tombent pas entre elles.',
  'studio.animationImport.gridGuess':
    'Indiquez combien d’images la planche a en largeur et en hauteur, et combien il y en a : les lignes montrent où chacune est découpée.',
  'studio.animationImport.clips': 'Animations de ce fichier',
  'studio.animationImport.include': 'Ajouter celle-ci',
  'studio.animationImport.name': 'Nom',
  'studio.animationImport.nameRule':
    'Utilisez des minuscules, des chiffres et des tirets, en commençant par une lettre.',
  'studio.animationImport.nameTaken':
    'La scène a déjà une animation nommée {name}.',
  'studio.animationImport.loop': 'En boucle',
  'studio.animationImport.saved': 'Enregistrée sous {file}',
  'studio.animationImport.add': 'Ajouter à la scène',
  'studio.animationImport.addCount': 'Ajouter {count} animations',
  'studio.animationImport.cancel': 'Annuler',
  'studio.animationImport.again': 'Choisir d’autres fichiers',
  'studio.animationImport.refused.mixed':
    'Choisissez les fichiers d’une seule animation à la fois : une image, une planche et son JSON, ou un fichier par image.',
  'studio.animationImport.refused.tooLarge':
    '{file} est trop volumineux pour être importé : une image peut faire jusqu’à 40 Mo, et un JSON jusqu’à 4 Mo.',
  'studio.animationImport.refused.tooMany':
    'Cela fait plus de {most} images, le maximum qu’une animation peut avoir.',
  'studio.animationImport.refused.unreadable':
    '{file} n’a pas pu être lu comme un PNG, JPEG, WebP, GIF ou fichier Aseprite d’au plus 16384 pixels de côté.',
  'studio.animationImport.refused.noFrames':
    '{file} n’indique aucune image qui tienne dans l’image choisie avec lui.',
  'studio.animationImport.failed.full':
    'La scène a déjà {most} animations, le maximum qu’elle peut contenir.',
  'studio.animationImport.failed.write':
    '{name} n’a pas pu être écrite dans le dossier de la scène.',
  'studio.animationImport.failed.closed':
    'La scène a été fermée avant que l’animation puisse être ajoutée.',
  'studio.work.tune': 'Réglages',
  'studio.ship.more': 'Autres',
  'studio.signals.title': 'Audio de l’aperçu',
  'studio.signals.hint':
    'La scène réagit toujours à la musique de chaque utilisateur. Les signaux de test animent seulement cet aperçu : ils ne sont ni enregistrés ni publiés et ne modifient jamais votre audio.',
  'studio.signal.live': 'Votre musique',
  'studio.signal.silence': 'Silence',
  'studio.signal.bass': 'Basses',
  'studio.signal.mid': 'Médiums',
  'studio.signal.treble': 'Aigus',
  'studio.signal.beat': 'Temps',
  'studio.signal.accent': 'Accent',
  'studio.signal.showcase': 'Mix simulé',
  'studio.signalHint.live':
    'Ce qui joue sur cet ordinateur, tel que la scène l’entendra sur le graphique.',
  'studio.signalHint.silence':
    'Rien du tout. Une bonne scène se repose ici, avec une lente dérive seulement.',
  'studio.signalHint.bass':
    'Seulement les graves de ce qui joue. Montre ce qui bouge avec le grave.',
  'studio.signalHint.mid':
    'Seulement les médiums de ce qui joue : voix et accords.',
  'studio.signalHint.treble':
    'Seulement les aigus de ce qui joue : cymbales et air.',
  'studio.signalHint.beat': 'Une grosse caisse à chaque temps, à 118 BPM.',
  'studio.signalHint.accent':
    'Un grand moment toutes les 7,5 secondes, comme un refrain qui arrive.',
  'studio.signalHint.showcase':
    'Tous les canaux à la fois, comme quand une couverture est prise.',
  'studio.meters.heard': 'ce qui joue',
  'studio.meters.got': 'ce que la scène reçoit',

  'studio.settings.title': 'Réglages de la scène',
  'studio.settings.controls': 'Ses commandes',
  'studio.settings.controlsLead':
    'Les curseurs de cette scène, nommés comme son code les nomme.',
  'studio.settings.response': 'Sa réponse à la musique',
  'studio.settings.responseLead':
    'Modifiez ce qu’elle entend avant qu’elle l’entende. À 100 % et à zéro, elle entend la musique telle quelle.',
  'studio.settings.ambient': 'Éléments dans la fenêtre',
  'studio.settings.ambientLead':
    'Ce que cette scène ajoute autour de l’app en mode Ambiance.',
  'studio.settings.ambientOff':
    'Passez le style de la fenêtre sur Ambiance pour les voir.',
  'studio.settings.sensitivity': 'Sensibilité',
  'studio.settings.sensitivityHint':
    'Sa force de réaction. Plus pour un morceau doux, moins quand un morceau fort la garde au maximum.',
  'studio.settings.threshold': 'Seuil',
  'studio.settings.thresholdHint':
    'En dessous, elle n’entend rien et peut se reposer pendant les passages calmes.',
  'studio.settings.attack': 'Attaque',
  'studio.settings.attackHint':
    'La vitesse à laquelle elle monte vers ce qu’elle entend. Courte, c’est percutant ; longue, ça enfle.',
  'studio.settings.release': 'Relâchement',
  'studio.settings.releaseHint':
    'La lenteur avec laquelle elle redescend. Long laisse une lueur après chaque coup.',
  'studio.settings.percent': '{percent} %',
  'studio.settings.ms': '{ms} ms',
  'studio.settings.reset': 'Réinitialiser',
  'studio.settings.undo': 'Annuler',
  'studio.settings.undoHint':
    'Annuler remet les réglages que vous aviez avant de réinitialiser.',
  'studio.settings.resetsToScene':
    'Réinitialiser les ramène aux réglages propres à la scène.',
  'studio.settings.resetsToPublished':
    'Réinitialiser les ramène à la version {version}, celle que vous avez publiée.',
  'studio.settings.carries':
    'Enregistré dans la scène quand vous relâchez : vos styles et la galerie le reçoivent aussi.',
  'studio.settings.saving': 'Enregistrement dans la scène…',
  'studio.settings.saved': 'Enregistré dans la scène.',
  'studio.settings.savedLook': 'Enregistré dans la scène et dans votre style.',
  'studio.settings.failed':
    'Les réglages n’ont pas pu être enregistrés. Réessayez.',

  'studio.picture.adjust': 'Cadrer…',
  'studio.framing.title': 'Cadrer « {name} »',
  'studio.framing.hint':
    'Faites glisser pour déplacer la photo. Utilisez la molette ou le curseur pour zoomer.',
  'studio.framing.stage':
    '{name} à sa place. Les flèches déplacent la photo ; plus et moins zooment.',
  'studio.framing.role': 'cadrage de photo',
  'studio.framing.fit': 'Comment la photo s’ajuste',
  'studio.framing.cover': 'Remplir l’espace',
  'studio.framing.contain': 'Photo entière',
  'studio.framing.zoom': 'Zoom',
  'studio.framing.percent': '{percent} %',
  'studio.framing.reset': 'Comme la scène le suggère',
  'studio.framing.another': 'Une autre photo…',
  'studio.framing.cancel': 'Annuler',
  'studio.framing.use': 'Utiliser cette photo',
  'studio.framing.saving': 'Enregistrement…',

  'studio.size.full': 'Plein écran',
  'studio.size.ultraWide': 'Graphique ultra-large',
  'studio.size.ultraWideHint':
    'La scène telle que le graphique de l’égaliseur la montre sur un écran ultra-large de 3440 pixels : cinq fois et demie plus large que haute.',
  'studio.size.player': 'Lecteur compact',
  'studio.size.playerHint':
    'La scène dans le cadre du lecteur compact : toute sa colonne, cadrée sur le panneau du haut où se trouvent le morceau et les commandes, et prolongée sur le reste de la fenêtre.',
  'studio.size.playerParts': 'Lecteur par-dessus',
  'studio.size.playerPartsHint':
    'Pose le morceau, les commandes et les panneaux dépolis du lecteur compact sur la scène, tels que le lecteur les montre. Désactivé : la scène seule dans le cadre du lecteur.',
  'studio.size.workPane': 'Panneau de travail',
  'studio.size.workPaneHint': 'Réglages, Code et le reste, par-dessus la scène',
  'studio.size.workPaneHeight': 'Hauteur du panneau de travail',
  'studio.size.hidePane': 'Masquer le panneau de travail',
  'studio.size.chat': 'Chat',
  'studio.size.chatHint': 'Le chat de votre IA, à côté de la scène',
  'studio.size.exit': 'Quitter le plein écran',
  'studio.wave.title': 'Onde sur le graphique',
  'studio.wave.hint':
    'Enregistré dans la scène et publié avec elle : elle s’ouvre comme vous l’avez laissée. Qui l’utilise peut les changer dans Affichage, sur le graphique, et revenir à la vôtre. Essayez les extrêmes : une onde basse, ou remontée jusqu’au milieu.',
  'studio.tint.label': 'FluidEQ avec cette scène',
  'studio.brightness.hint':
    'La Luminosité de toute l’application, le même curseur que dans Couleurs de la fenêtre. Avec elle, chaque scène passe de la nuit à 0 au plein jour à 100 : essayez la vôtre aux deux extrêmes avant de la publier.',
  'studio.tint.hint':
    'Ici seulement, pendant que vous travaillez : les Couleurs de la fenêtre du graphique restent comme vous les avez réglées. Les deux donnent à la fenêtre les couleurs de cette scène, la seconde avec en plus ses éléments qui volent autour de la fenêtre, pour que vous la voyiez et la sentiez comme chaque auditeur.',
  'studio.tint.short': 'Ici seulement, pendant que vous travaillez.',
  'studio.grid.label': 'Afficher la grille du graphique',
  'studio.grid.hint':
    'Ses lignes de fréquence et de niveau sur la scène, avec la place qu’elles prennent sur le graphique, pour mesurer où tombent l’onde et chaque partie de la scène.',

  'studio.performance.title': 'Performance',
  'studio.performance.hint':
    'Un seul choix pour le graphique et cet aperçu : les mêmes lignes que le menu du graphique.',
  'studio.cost.full': 'Tourne de façon fluide',
  'studio.cost.reading': '{ms} ms · {fps} fps · {size} %',
  'studio.cost.readingRate': '{fps} fps · {size} %',
  'studio.cost.scaled': 'Dessinée à {percent} % de sa taille',
  'studio.cost.heavy': 'Trop lourde pour cet ordinateur',
  'studio.cost.unavailable':
    'Cet ordinateur ne peut pas dessiner de scènes pour le moment',

  'studio.file.pack': 'pack.json',
  'studio.file.source': 'Le shader',
  'studio.file.artwork': 'L’image',
  'studio.file.world': 'Le monde 3D',
  'studio.problem.heading': 'Cette version ne peut pas encore jouer',
  'studio.problem.line': '{file}, ligne {line}',
  'studio.problem.too-large': 'Le shader dépasse 256 Ko.',
  'studio.problem.unterminated-comment':
    'Un commentaire /* n’est jamais fermé.',
  'studio.problem.preprocessor':
    'Les lignes qui commencent par # sont interdites. Utilisez const au lieu de #define.',
  'studio.problem.non-ascii':
    'Hors des commentaires, seuls les caractères ASCII simples sont permis.',
  'studio.problem.while':
    'Les boucles while sont interdites. Utilisez une boucle for au nombre de tours fixe.',
  'studio.problem.do':
    'Les boucles do sont interdites. Utilisez une boucle for au nombre de tours fixe.',
  'studio.problem.main':
    'Une scène ne doit pas définir main(). FluidEQ l’écrit.',
  'studio.problem.loop-shape':
    'Une boucle doit compter d’un nombre fixe à un autre.',
  'studio.problem.loop-bound': 'Une boucle fait plus de 128 tours.',
  'studio.problem.loop-assign':
    'Une boucle modifie son propre compteur, ou le passe à une fonction qui a un paramètre out ou inout. Passez-en une copie.',
  'studio.problem.loop-budget':
    'Les boucles imbriquées et les fonctions qu’elles appellent tournent trop de fois par pixel. Imbriquez moins ou réduisez les tours.',
  'studio.problem.entry-point':
    'Il n’y a pas de fonction vec4 sceneColour(vec2 uv).',
  'studio.problem.not-a-pack': 'Ce n’est pas une scène que FluidEQ sait lire.',
  'studio.problem.bad-id':
    'L’id doit compter de 2 à 48 minuscules, chiffres et tirets.',
  'studio.problem.names-missing': 'Un nom en anglais est obligatoire.',
  'studio.problem.name-too-long': 'Un nom dépasse 40 caractères.',
  'studio.problem.bad-swatch':
    'swatch demande de 2 à 4 couleurs comme #00e5cf.',
  'studio.problem.bad-artwork':
    'L’image n’est pas un WebP de la taille indiquée par pack.json.',
  'studio.problem.bad-param':
    'Un contrôle de params doit avoir un id en a-z, 0-9 et _, un nom anglais et un min inférieur à son max.',
  'studio.problem.too-many-params':
    'Une scène peut avoir au plus 8 contrôles dans params.',
  'studio.problem.bad-palette':
    'Une palette dans params doit avoir un id en a-z, 0-9 et _, un nom anglais et de 2 à 8 arrêts comme #ff3030 ; les positions, si présentes, vont une par arrêt, de 0 à 1, dans l’ordre.',
  'studio.problem.too-many-palettes':
    'Une scène peut avoir au plus 2 palettes dans params.',
  'studio.problem.bad-choice':
    'Un choix dans params doit avoir un id en a-z, 0-9 et _, un nom anglais et de 2 à 8 options, chacune avec un nom anglais de 40 caractères au plus ; min, si présent, vaut 0 et max une de moins que les options.',
  'studio.problem.bad-colour':
    'Une couleur dans params doit avoir un id en a-z, 0-9 et _, un nom anglais et une valeur comme #00b3a4 ; une scène en a au plus 4.',
  'studio.problem.bad-show-when':
    'showWhen dans params nomme un choix par son id avec les numéros d’options qui affichent le réglage, comme "style": [0, 2] ; au plus 2 choix.',
  'studio.problem.no-daylight':
    'Chaque scène a besoin du contrôle Daylight, {control} dans params, et dessine la nuit à 0 et le jour à 100.',
  'studio.problem.bad-ambient':
    'Des éléments ou contrôles ambient de pack.json ont été écartés. Vérifiez leurs formes, mouvements, couleurs, nombres et ce que règle chaque contrôle.',
  'studio.problem.bad-window-colours':
    'windowColours/windowColourStops dans pack.json demande surface, accent et glow, chacun une couleur comme #00e5cf.',
  'studio.windowColours.failed':
    'Les couleurs n’ont pas pu être enregistrées. Réessayez.',
  'studio.windowColours.note':
    'Enregistrées dans la scène : tous ceux qui la lancent voient ces couleurs.',
  'studio.windowColours.none':
    'FluidEQ tire les couleurs de cette scène de son image dès qu’elle joue. Demandez à votre IA de les choisir si vous voulez les vôtres.',
  'studio.windowColours.title': 'Couleurs de la fenêtre',
  'studio.windowColours.sourceAi': 'Choisies par votre IA',
  'studio.windowColours.sourceYou': 'Choisies par vous',
  'studio.windowColours.resetHint':
    'Rétablir les couleurs avec lesquelles la scène a été publiée, pour ce moment de la journée',
  'studio.problem.bad-world':
    'Le monde 3D ne contient rien que cette version puisse dessiner. Vérifiez ses nœuds, matériaux et formules.',
  'studio.problem.bad-model':
    'Un modèle 3D doit être un .glb qui contient tous ses tampons et images, sans lumières, instances ni compression propres.',
  'studio.problem.model-too-heavy':
    'Ensemble, les modèles 3D dépassent 500 000 triangles ou 16 millions de pixels d’image.',
  'studio.problem.pack-too-large':
    'La scène complète dépasse 10 Mo, la taille maximale d’une scène partagée. Utilisez des modèles plus légers ou une image plus petite.',
  'studio.problem.bad-json': 'pack.json n’est pas un JSON valide.',
  'studio.problem.missing-file': 'Il manque un fichier dont la scène a besoin.',
  'studio.problem.unsafe-path':
    'Les noms de fichier doivent être de simples noms de fichiers de ce dossier.',
  'studio.problem.file-too-large':
    'Un fichier dépasse la taille permise pour une scène.',
  'studio.world.heading': 'Le monde 3D n’a pas été dessiné, seulement son ciel',
  'studio.world.partial': 'Une partie du monde 3D a été laissée de côté',
  'studio.worldNote.engine-missing':
    'FluidEQ ne peut pas faire tourner son moteur 3D ici : seul le ciel est affiché.',
  'studio.worldNote.engine-failed':
    'Le moteur 3D s’est arrêté sur une erreur : {detail}',
  'studio.worldNote.engine-unsupported':
    'La carte graphique de cet ordinateur ne peut pas dessiner un monde 3D dans la scène.',
  'studio.worldNote.material':
    'Le GLSL d’un matériau ne s’est pas compilé. Le pilote graphique indique :',
  'studio.worldNote.model-refused':
    'FluidEQ ne sait pas lire le modèle « {model} », il a donc été laissé de côté.',
  'studio.worldNote.model-unreadable':
    'Le modèle « {model} » n’a pas pu être lu : {detail}',
  'studio.compile.heading': 'Le shader ne s’est pas compilé',
  'studio.compile.hint':
    'Corrigez-le et enregistrez, ou collez l’erreur dans votre IA.',
  'studio.compileNote.heading':
    'Cette version est lente à charger sous Windows',
  'studio.compileNote.repeated-subsystem':
    '« {name} » est reconstruit à chacun de ses {sites} appels. Faites passer tout ce qui en a besoin par une seule boucle et appelez-le une fois.',
  'studio.compileNote.nearest-offers':
    'La liste des éléments les plus proches que tient « {name} » est remplie depuis {sites} endroits. Rassemblez tous les candidats dans une boucle avec une seule insertion.',
  'studio.compileNote.loop-invariant':
    'Cette boucle refait un travail identique à chaque tour. Calculez-le une fois, avant la boucle.',
  'studio.compileNote.hint':
    'Elle se lit quand même. Demandez à votre IA de la rendre plus rapide à construire.',
  'studio.heavy.body':
    'Elle n’a pas pu garder un mouvement fluide, même à un huitième de sa taille, alors FluidEQ l’a arrêtée avant qu’elle ne fige l’écran. Essayez moins de tours de boucle, moins de lectures de texture ou moins de couches.',

  'studio.code.title': 'Code',
  'studio.code.label': 'Code de {file}',
  'studio.code.watching': 'Se met à jour à chaque enregistrement',
  'studio.code.save': 'Enregistrer',
  'studio.code.saving': 'Enregistrement…',
  'studio.code.undo': 'Annuler',
  'studio.code.redo': 'Rétablir',
  'studio.code.discard': 'Abandonner',
  'studio.code.checking': 'Vérification…',
  'studio.code.ready': 'Prêt à enregistrer',
  'studio.code.problemOne': '1 problème',
  'studio.code.problems': '{count} problèmes',
  'studio.code.noCompile': 'Ne compile pas',
  'studio.code.saveBlocked': 'Corrigez d’abord ce qui est en rouge',
  'studio.code.atLine': 'Ligne {line}',
  'studio.code.badJson':
    'À partir d’ici, ce n’est pas du JSON valide : une virgule, un guillemet ou un crochet manque ou est en trop.',
  'studio.code.badAnimation':
    'Ce n’est pas une animation que FluidEQ peut lire. Sa planche reste art/<name>.png, count et columns sont des nombres entiers, fps va de 1 à 60 et loop vaut true ou false.',
  'studio.code.compileError': 'Le shader ne compile pas : {detail}',
  'studio.code.checkedBy':
    'Vérifié selon les mêmes règles que les enregistrements de votre IA',
  'studio.code.playsDraft':
    'La scène joue votre brouillon dès qu’il se construit',
  'studio.code.notEditable':
    'Ce fichier ne peut pas être modifié ici. Utilisez votre propre éditeur ou demandez à l’IA.',
  'studio.code.failed': 'L’enregistrement a échoué. Réessayez.',
  'studio.code.changed':
    'Le fichier a changé hors du Studio pendant que vous tapiez ici.',
  'studio.code.load': 'Charger la nouvelle version',
  'studio.code.keep': 'Garder mes modifications',
  'studio.code.missing':
    'Ce projet n’a pas encore de fichier de scène à afficher.',
  'studio.code.showChanges': 'Voir les changements',
  'studio.code.showCode': 'Revenir au code',
  'studio.code.updatedAt': 'Modifié hors du Studio à {time}',
  'studio.code.unchanged': '{count} lignes inchangées',
  'studio.code.delta': '{added} lignes ajoutées, {removed} retirées',
  'studio.code.expandAll': 'Tout déplier',
  'studio.code.collapseAll': 'Tout replier',
  'studio.code.lines': '{count} lignes',
  'studio.code.oneLine': '1 ligne',
  'studio.code.viewOnly': 'Lecture seule',
  'studio.code.viewOnlyHint':
    "Affiché tel qu'il est sur le disque. Pour le modifier, utilisez votre propre éditeur ou demandez à l'IA.",
  'studio.notes.description': 'Description',
  'studio.notes.descriptionHint':
    'Votre scène avec vos propres mots. Votre IA lit ceci en premier.',
  'studio.notes.whatsNew': 'Nouveautés',
  'studio.notes.whatsNewHint':
    'Une ligne sur cette version. Publier la propose comme note.',
  'studio.notes.count': '{count} / {max}',
  'studio.notes.unsaved': 'Non enregistré',
  'studio.notes.showFile': 'Voir le fichier',
  'studio.notes.saveFailed':
    "Les notes n'ont pas pu être enregistrées. Réessayez.",
  'studio.notes.changedOutside':
    'Les notes ont changé sur le disque pendant que vous tapiez. Enregistrer écrit les vôtres par-dessus ; Annuler garde les nouvelles.',
  'studio.code.tooLargeToShow':
    'Ce fichier est trop volumineux pour être affiché ici ({size}).',
  'studio.code.role.scene': 'Scène',
  'studio.code.role.pack': 'Détails',
  'studio.code.role.world': 'Monde 3D',
  'studio.code.role.material': 'Matériau',
  'studio.code.role.animation': 'Animation',
  'studio.code.role.notes': 'Notes',
  'studio.publish.pointReview':
    'FluidEQ examine chaque scène avant qu’elle n’apparaisse dans la galerie. Vous serez prévenu quand elle sera approuvée.',
  'studio.publish.pointReviewUpdate':
    'FluidEQ examine aussi chaque nouvelle version. Ceux qui ont la scène gardent la version actuelle jusqu’à ce que celle-ci soit approuvée.',
  'studio.publish.pointQuality':
    'Une scène doit atteindre le niveau de qualité de la galerie pour être approuvée. Si la vôtre ne l’est pas, elle reste à vous pour la lire sur votre ordinateur, mais elle n’entre pas dans la galerie et ne vous rapporte rien.',
  'studio.publish.goReview': 'Envoyer pour examen',
  'studio.publish.goReviewUpdate': 'Envoyer la mise à jour pour examen',
  'studio.publish.agreeReview': 'Accepter et envoyer pour examen',
  'studio.publish.runningReview': 'Envoi…',
  'studio.publish.submitted':
    '{name} est sur votre graphique et a été envoyée pour examen. Vous serez prévenu quand elle sera approuvée.',
  'studio.publish.submittedUpdate':
    'La nouvelle version de {name} est sur votre graphique et a été envoyée pour examen. Les autres gardent la version actuelle jusqu’à son approbation.',
  // The switch that lets the member's own AI look at the stage over MCP, and
  // its one-time setup. The assistants' names are theirs, in every language.
  'studio.agent.title': 'Laissez votre IA voir la scène',
  'studio.agent.body':
    'Votre assistant IA regarde la scène qu’il écrit, dessinée par FluidEQ exactement comme elle est jouée, et lit les raisons de FluidEQ quand elle ne peut pas être jouée. Il apprend aussi comment évolue la chanson que vous écoutez, jamais le son lui-même ni son titre. Le prompt que vous copiez le connecte tout seul. Uniquement sur cet ordinateur, uniquement avec votre clé, et uniquement vos projets du Studio.',
  'studio.agent.failed':
    'FluidEQ n’a pas pu l’activer. Désactivez-le puis réactivez-le.',
  'studio.agent.setupTitle': 'Connectez votre IA une fois',
  'studio.agent.byHand': 'Connecter une IA à la main',
  'studio.agent.assistant': 'Votre assistant IA',
  'studio.agent.claude': 'Claude Code',
  'studio.agent.codex': 'Codex',
  'studio.agent.other': 'Autre',
  'studio.agent.claudeHint':
    'Exécutez ceci dans un terminal, puis ouvrez une nouvelle session Claude Code.',
  'studio.agent.codexHint':
    'Ajoutez ceci à la fin de .codex/config.toml dans votre dossier utilisateur, puis ouvrez une nouvelle session Codex.',
  'studio.agent.otherHint':
    'La plupart des outils d’IA acceptent ceci dans leurs réglages de serveurs MCP. Ouvrez une nouvelle session après l’avoir ajouté.',
  'studio.agent.copy': 'Copier la configuration',
  'studio.agent.copyFailed':
    'Votre ordinateur a refusé la copie. Elle est affichée en entier et sélectionnée ci-dessous ; appuyez sur Ctrl+C.',
  'studio.agent.newKey': 'Nouvelle clé',
  'studio.agent.keyHint':
    'La clé ne laisse entrer que votre IA. Une nouvelle clé bloque toute IA qui avait l’ancienne.',
  // The Studio hearing the music for the member's AI, on the same card.
  'studio.agent.hearing': 'À l’écoute pour votre IA',
  'studio.agent.hearingIdle':
    'Lancez la chanson pour laquelle vous voulez la scène.',
  'studio.agent.hearingSong': '{time} de cette chanson jusqu’ici',
  'studio.edit.switch': 'Modifier',
  'studio.edit.switchHint':
    "Choisissez des éléments de la scène pour les déplacer à la main ou en parler à l'IA",
  'studio.edit.tool.move': 'Déplacer',
  'studio.edit.tool.turn': 'Tourner',
  'studio.edit.tool.size': 'Redimensionner',
  'studio.edit.snap': 'Aimanter',
  'studio.edit.snapHint': "Déplace par quarts d'unité, tourne par pas de 15°",
  'studio.edit.freeze': 'Figer la musique',
  'studio.edit.freezeHint': 'Garde la scène immobile pendant que vous modifiez',
  'studio.edit.undo': 'Annuler',
  'studio.edit.redo': 'Rétablir',
  'studio.edit.saving': 'Enregistrement…',
  'studio.edit.view.free': 'Regarder autour',
  'studio.edit.view.freeHint':
    'Faites glisser pour regarder autour, Maj + glisser pour vous décaler, la molette pour vous approcher. La caméra de la scène ne change pas.',
  'studio.edit.view.top': 'Dessus',
  'studio.edit.view.front': 'Face',
  'studio.edit.view.side': 'Côté',
  'studio.edit.view.keep': 'Utiliser comme caméra de la scène',
  'studio.edit.view.keepHint': "Les spectateurs verront la scène d'ici",
  'studio.edit.list.title': 'Dans cette scène',
  'studio.edit.list.find': 'Chercher un élément…',
  'studio.edit.list.empty': 'Aucun résultat.',
  'studio.edit.kind.mesh': 'Forme',
  'studio.edit.kind.instances': 'Copies',
  'studio.edit.kind.points': 'Points',
  'studio.edit.kind.ribbon': 'Ruban',
  'studio.edit.kind.terrain': 'Sol',
  'studio.edit.kind.model': 'Modèle 3D',
  'studio.edit.kind.light': 'Lumière',
  'studio.edit.kind.group': 'Groupe',
  'studio.edit.kind.words': 'Lettrage',
  'studio.edit.unnamed': '{kind} {number}',
  'studio.edit.hide': 'Masquer',
  'studio.edit.rename': 'Renommer',
  'studio.edit.copy': 'Faire une copie',
  'studio.edit.group': 'Grouper',
  'studio.edit.delete': 'Supprimer',
  'studio.edit.ask': "Interroger l'IA à ce sujet",
  'studio.edit.add': 'Ajouter',
  'studio.edit.add.box': 'Boîte',
  'studio.edit.add.ball': 'Boule',
  'studio.edit.add.light': 'Lumière',
  'studio.edit.add.group': 'Groupe vide',
  'studio.edit.add.ask': "Demander à l'IA de créer quelque chose",
  'studio.edit.add.askDraft': 'Ajoute à la scène : ',
  'studio.edit.place': 'Position',
  'studio.edit.turn': 'Rotation',
  'studio.edit.size': 'Taille',
  'studio.edit.shadow': 'Projette une ombre',
  'studio.edit.follows': 'Bouge tout seul',
  'studio.edit.stay': 'Le laisser ici',
  'studio.edit.stayHint':
    'Remplace son mouvement par les nombres affichés. Le faire glisser garde le mouvement et le décale.',
  'studio.edit.hint':
    "Cliquez sur un élément pour le choisir. Cliquez encore pour choisir l'une de ses parties.",
  'studio.edit.flat.title': 'Une scène peinte',
  'studio.edit.flat.body':
    "Cette scène est une seule image peinte par du code : elle n'a pas d'éléments séparés à saisir. Marquez la partie voulue et l'IA ne change que celle-là.",
  'studio.edit.flat.pin': 'Épingler un point',
  'studio.edit.flat.box': 'Encadrer une zone',
  'studio.edit.flat.clear': 'Effacer les marques',
  'studio.edit.flat.removeMark': 'Retirer la marque {number}',
  'studio.edit.flat.send': "Envoyer les marques à l'IA",
  'studio.edit.flat.rebuild': "Demander à l'IA de la refaire en 3D",
  'studio.edit.flat.rebuildWhy':
    'Déplacer des éléments à la main demande une scène 3D.',
  'studio.edit.flat.rebuildDraft':
    'Refais cette scène en monde 3D, avec le même aspect, pour que je puisse déplacer ses éléments à la main.',
  'studio.edit.failure.mismatch':
    "Certains éléments du fichier de cette scène ne sont pas dessinés : elle ne peut pas être modifiée à la main. Demandez à l'IA de réparer la scène.",
  'studio.edit.failure.formula':
    "La formule de cette valeur est trop longue pour être décalée davantage. Demandez à l'IA de la changer.",
  'studio.edit.failure.refused': 'La scène ne peut pas recevoir ce changement.',
  'studio.edit.failure.missing':
    "Cet élément a changé depuis que vous l'avez choisi. Choisissez-le à nouveau.",
  'studio.edit.failure.failed': "Le changement n'a pas pu être enregistré.",
  'studio.edit.save': 'Enregistrer',
  'studio.edit.saveHint':
    "Rien n'est écrit dans votre scène tant que vous n'enregistrez pas",
  'studio.edit.discard': 'Abandonner',
  'studio.edit.discardHint':
    'Oublie tous les changements depuis le dernier enregistrement : la scène redevient exactement comme avant',
  'studio.edit.unsaved': '{count} non enregistrés',
  'studio.edit.many': '{count} éléments',
  'studio.edit.show': 'Afficher',
  'studio.edit.lockShort': 'Verrouiller',
  'studio.edit.parent': 'Ensemble',
  'studio.edit.parentHint':
    "Choisir l'élément entier dont celui-ci fait partie",
  'studio.edit.solo': 'Solo',
  'studio.edit.soloHint':
    "Affiche seulement ce qui est choisi et masque le reste pendant que vous travaillez. Rien n'est changé dans la scène.",
  'studio.edit.copyNote':
    "Une copie parmi beaucoup, dessinées par une seule règle. Pour ne changer que celle-ci, demandez à l'IA ; pour les déplacer toutes, choisissez l'ensemble.",
  'studio.edit.expand': 'Ouvrir',
  'studio.edit.collapse': 'Fermer',
  'studio.edit.unlock': 'Déverrouiller',
  'studio.edit.lockedHint':
    'Verrouillé : vous pouvez le choisir et poser une question à son sujet, mais pas le déplacer. Appuyez pour déverrouiller.',
  'studio.edit.unlockedHint':
    'Déverrouillé : il peut être déplacé. Appuyez pour le verrouiller à nouveau.',
  'studio.edit.lockedWhy':
    'Verrouillé. Déverrouillez-le pour le déplacer ou le supprimer.',
  'studio.edit.hideHint':
    "Masquer pendant l'édition. La scène elle-même ne change pas.",
  'studio.edit.soloOn': 'Affiché seul. Appuyez pour tout afficher à nouveau.',
  'studio.edit.soloInside': "Quelque chose à l'intérieur est affiché seul",
  'studio.edit.offInScene': 'Éteint dans la scène',
  'studio.edit.turnOn': 'Allumer',
  'studio.edit.turnOnHint':
    'Éteint dans la scène elle-même. Rallumez-le ; Enregistrer le conserve.',
  'studio.edit.panHint':
    'Maintenez Espace et faites glisser pour déplacer la vue.',
} as const;

export default studio;
