/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import type en from '../en/mac';

const mac: Record<keyof typeof en, string> = {
  'app.processes.cpuHelp.mac':
    'Part de tous les processeurs du Mac sur les deux dernières secondes.',
  'app.processes.gpuHelp.mac':
    'Part des graphismes du Mac sur les deux dernières secondes, comme la colonne % GPU du Moniteur d’activité.',
  'app.processes.hint.mac':
    "macOS nomme chacun d'eux comme l'application, car c'est le même programme. Voici ce que chacun fait réellement pour FluidEQ.",
  'app.processes.ioHelp.mac':
    'Ce que chaque processus lit et écrit sur le disque chaque seconde, sur les deux dernières secondes.',
  'app.processes.ioNote.mac':
    'E/S compte ce que chaque processus lit et écrit sur le disque, comme l’onglet Disque du Moniteur d’activité.',
  'app.processes.memoryHelp.mac':
    'Ce que chaque processus occupe seul en RAM, le partagé compté une fois : la colonne Mémoire du Moniteur d’activité.',
  'app.processes.name.systemEngine.mac': 'Moteur FluidEQ (le son du Mac)',
  'app.processes.totalWhat.mac':
    "Toutes les lignes ci-dessus. Un programme que FluidEQ ouvre seulement pour vous, comme votre navigateur, n'est pas FluidEQ et n'apparaît pas.",
  'app.processes.what.devices.mac':
    "Démarré par Chromium quand l'application demande à macOS quels périphériques audio sont présents ; la même requête énumère aussi les périphériques vidéo. Il n'ouvre aucune caméra et n'enregistre rien.",
  'app.processes.what.engine.mac':
    "Le moteur propre à FluidEQ. Décode ce que vous écoutez et applique l'égaliseur au passage. C'est un programme distinct, d'où son classement à part par macOS.",
  'app.processes.what.meter.mac':
    'Mesure les chiffres de cette liste comme le Moniteur d’activité, pour que leur somme soit juste. Ne tourne que tant que cette liste est ouverte.',
  'app.processes.what.sharePlayback.mac':
    'Joue le son qu’un autre FluidEQ partage avec ce Mac, et lance les captures audio, pour que ce qu’envoie ce Mac ne renvoie jamais ce son. Ne tourne que pendant que l’un d’eux est utilisé.',
  'app.processes.what.systemEngine.mac':
    'L’égaliseur, appliqué à tout ce que joue votre Mac. C’est un programme propre à FluidEQ : sa mémoire et son processeur comptent dans le total.',
  'app.processes.what.volume.mac':
    'Suit le volume et la sourdine de macOS pour les curseurs de volume de FluidEQ, et le règle quand vous en déplacez un. Ne tourne que lorsqu’un curseur est à l’écran.',
  'convolution.notice.fluid.mac':
    'Le catalogue téléchargeable est fourni par AutoEq. Chaque téléchargement correspond à la fréquence à laquelle macOS fait fonctionner votre sortie, et le moteur FluidEQ convertit lui-même toute autre fréquence.',
  'dsp.latency.hint.mac':
    'Délai ajouté par le traitement du moteur. macOS, le périphérique et le réseau sont exclus.',
  'dsp.latency.note.mac':
    'Tampons signalés par le moteur à la fréquence actuelle. macOS, le périphérique et le réseau sont exclus.',
  'dsp.normalizer.liveGuidance.mac':
    'Le nivellement en direct suit le morceau indiqué par macOS. Un passage fort baisse le gain pour le reste du morceau ; le suivant garde ce niveau sauf s’il est nettement plus calme. Les morceaux déjà entendus sont nivelés dès la première seconde. Le gain monte d’au plus 6 dB dans la marge des crêtes ; la cible n’est pas garantie. Désactivez puis réactivez pour relancer l’analyse. Il ne répare pas la distorsion existante.',
  'dsp.surround.onHint.mac':
    'Fait passer le rack sur chaque canal d’une sortie 5.1 ou 7.1, selon le réglage de macOS, avec une seule décision de niveau pour tous.',
  'eq.smart.error.noAudioTrack.mac':
    'macOS n’a fourni aucun flux audio système.',
  'extraOutput.ambiguous.mac':
    'Deux sorties portent ce nom, FluidEQ ne peut donc pas savoir laquelle vous visez. Renommez-en une dans Configuration audio et MIDI.',
  'extraOutput.unmatched.mac':
    'macOS liste cette sortie mais FluidEQ ne peut pas l’atteindre, la duplication vers elle est donc impossible.',
  'features.presetFor.audio.mac':
    'Pour régler le son de chaque programme : Égaliseur, DSP et Labo gaming',
  'gaming.addDialog.installed.mac': 'Trouvé sur ce Mac',
  'graph.sceneTint.appIconHint.mac':
    'L’icône du Dock aux couleurs de la fenêtre. Désactivé, l’icône de FluidEQ reste.',
  'help.denoise.intro.mac':
    'Débruitage réduit le souffle, le ronflement secteur et les craquements. Avec le moteur FluidEQ, il agit en direct sur tout ce que joue le Mac ; le nettoyeur de voix neuronal et le plancher de bruit analysé sont réservés aux pistes de la Bibliothèque. Une réduction plus forte n’est pas forcément meilleure.',
  'help.dsp.intro.mac':
    'Le rack DSP est une chaîne d’étages de studio. Avec le moteur FluidEQ, il traite tout ce que joue le Mac ; avec Equalizer APO, il traite les pistes audio de la Bibliothèque. Il est coupé tant que FluidEQ est désactivé.',
  'help.games.add.mac':
    'Ajoute un jeu de Steam, d’Epic ou de votre dossier Applications, ou n’importe quel programme ouvert en ce moment. FluidEQ, le Finder, les apps du système et les lanceurs eux-mêmes sont exclus.',
  'help.library.tip.mac':
    'Déposez de la musique sur la Bibliothèque pour la lire. La Bibliothèque a besoin des fichiers là où elle les a trouvés : rebranchez le disque, ou ajoutez à nouveau un dossier déplacé. Un morceau dont le fichier ne s’ouvre pas est sauté, et la barre dit lequel.',
  'help.player.output.mac':
    'Où va le son : la sortie que macOS utilise pour jouer.',
  'help.player.source.mac':
    'D’où vient le morceau : la Bibliothèque, Médias en ligne, Karaoké, un autre ordinateur ou un autre programme de ce Mac. Un clic ouvre cette page dans l’application complète.',
  'help.player.theme.mac':
    'La Luminosité propre au lecteur, indépendante de celle de l’application complète ; la Transparence sur une scène, ou la Teinte de la fenêtre sur un style standard ; le Flou et la Lumière du jour d’une scène ; et Teinter l’icône, désactivé au départ, pour l’icône du Dock aux couleurs de la fenêtre.',
  'help.player.tip.mac':
    'Le volume du lecteur est celui de votre ordinateur, le même que dans la barre des menus : il règle donc le niveau de tout ce que joue l’ordinateur. Si le lecteur se retrouve hors de l’écran, faites un clic droit sur FluidEQ dans la barre des menus et choisissez Récupérer la fenêtre. Quand le son d’un jeu est actif, son bouton n’affiche que son nom pour tenir dans le lecteur compact.',
  'help.player.volume.mac':
    'Le volume de votre ordinateur, le même que dans macOS : il règle le niveau de tout ce que joue l’ordinateur.',
  'help.profiles.onePlayer.mac':
    'Lancer quelque chose dans FluidEQ met en pause ce qui joue ailleurs sur le Mac, et inversement.',
  'help.profiles.output.mac':
    'La sortie sur laquelle vous écoutez, avec le profil qu’elle joue et sa batterie pour un casque Bluetooth. DÉSACT. signifie que votre EQ ne l’atteint pas ; ACTIF, que macOS joue le son à travers elle.',
  'help.profiles.steps.mac':
    'Vérifiez la sortie en haut de la carte Sortie avant toute modification ; un casque Bluetooth affiche sa batterie à côté. Utilisez Nouveau profil pour un son à garder ; Mettre à jour enregistre les changements dans ce profil, et Restaurer rétablit ses réglages enregistrés.\nLe son propre de chaque chanson est maintenant dans l’Égalisation auto de la page Égaliseur : une chanson garde son préréglage, sa Tonalité et son EQ sur chaque sortie, et la Bibliothèque en définit un pour un album.\nOuvrez Deuxième sortie, activez un appareil et réglez son niveau. Choisissez son profil juste en dessous, ou appuyez sur Modifier le son pour changer son son dans la page Égaliseur sans changer de sortie principale ; Terminé ou Modifier la sortie principale vous ramène.\nChaque deuxième sortie suit le rythme toute seule et affiche son retard en millisecondes ; avec Partager l’audio, le son d’un autre ordinateur affiche le sien, réseau compris.\nLe profil d’une deuxième sortie se renomme avec le crayon à côté de lui, là où on le choisit.',
  'help.queue.actions.mac':
    'Lire, Aléatoire, Ajouter à la file, Afficher dans le Finder, et le menu de l’album : Favoris, playlists, Modifier les tags et plus.',
  'help.room.tip.mac':
    'Sur un Mac, les films et les jeux n’envoient leurs canaux surround qu’à une sortie réglée avec autant d’enceintes : ouvrez Configuration audio et MIDI, choisissez la sortie et cliquez sur Configurer des haut-parleurs. Les casques, les AirPods et les haut-parleurs du Mac sont en stéréo, que la Salle place devant vous ou répartit autour de vous.',
  'help.share.mix.mac':
    'Le volume de ce Mac, et un niveau pour chaque ordinateur que vous entendez.',
  'help.share.steps.mac':
    'Sur un ordinateur, ouvrez Partager l’audio, appuyez sur Ajouter un ordinateur puis sur Copier le code. Commencez à faible volume.\nSur l’autre ordinateur, appuyez sur Ajouter un ordinateur, collez le code sous Code de l’autre ordinateur et appuyez sur Relier. Les deux ordinateurs se jouent aussitôt l’un l’autre. Reliez d’autres ordinateurs de la même façon : chacun rejoint tout le groupe, et ceux qui arrivent par un autre apparaissent avec Recevoir coupé jusqu’à ce que vous l’activiez.\nDans Tout le groupe, chaque ordinateur a deux interrupteurs, Recevoir et Envoyer ; Partager coupe le son de cet ordinateur pour tous. Votre mixage règle le volume de Ce Mac et un niveau par ordinateur.\nPause, Reprendre et Délier se trouvent dans le menu de chaque ordinateur. Un ordinateur absent reste dans la liste comme Hors ligne, et le groupe se retrouve tout seul après un redémarrage, une mise en veille, une coupure réseau ou un changement de moteur.\nActivez Fluid près de Partager pour une connexion musicale irrégulière. Il ajoute un petit tampon ; désactivez-le si le faible retard est prioritaire.\nPour un ordinateur enregistré qui reste hors ligne, ouvrez ••• puis Reconnecter. Le code sauvegardé est réessayé sans oublier le lien ; si l’adresse a changé, collez son code actuel.\nUn morceau joué par « Partager l’audio » apporte le son que son Auto EQ lui donne, celui du morceau ou celui de son album. Ici, il ne joue que si vous n’avez pas de son à vous pour ce morceau ou son album ; sinon le vôtre joue, et Auto EQ le dit. La ligne de chaque ordinateur dit quel son est parti ou arrivé.',
  'help.share.tip.mac':
    'Le code de connexion autorise la liaison : gardez-le privé. Avec le moteur FluidEQ, cet ordinateur garde son DSP pendant qu’il partage, et l’ordinateur qui joue son son applique le sien. Jouer et envoyer à la fois demande Windows ou macOS sur cet ordinateur ; ailleurs, une liaison fonctionne dans un seul sens.',
  'help.start.steps.mac':
    'Installez FluidEQ et ouvrez-le. La première fois qu’il atteint votre son, macOS demande si FluidEQ peut enregistrer ce que joue votre Mac : autorisez-le.\nChoisissez votre appareil d’écoute dans la carte Sortie du panneau du son. Appuyez sur le bouton marche/arrêt en haut de la colonne de gauche et laissez la Normalisation auto activée.\nLancez un morceau, ouvrez Égaliseur → Bandes, déplacez un peu le curseur d’une bande et comparez, bouton marche/arrêt éteint puis allumé.',
  'help.start.tip.mac':
    'Sur un Mac, le moteur FluidEQ est inclus dans l’app et fonctionne tant que FluidEQ est ouvert : quittez-le et votre son va directement aux haut-parleurs. Il faut macOS 14.4 ou ultérieur, et FluidEQ autorisé dans Confidentialité et sécurité › Enregistrement de l’écran et de l’audio du système.',
  'help.trouble.steps.mac':
    'Aucun son : vérifiez que la lecture est en cours, que la bonne sortie est sélectionnée, que le volume est monté et que l’appareil est connecté. Vérifiez si Un seul lecteur a mis une autre source en pause.\nAucun effet de l’EQ : vérifiez que le bouton marche/arrêt en haut de la colonne de gauche est allumé. Si un avis indique que FluidEQ n’entend pas le son de votre Mac, appuyez sur Ouvrir Réglages Système et autorisez FluidEQ dans Enregistrement de l’écran et de l’audio du système.\nToujours aucun effet : quittez FluidEQ et rouvrez-le. Tant qu’il est fermé, votre son va directement aux haut-parleurs, et le moteur redémarre avec lui.\nDistorsion ou basses excessives : laissez la Normalisation auto activée, réduisez les amplifications et contournez les couches une à une. Si cela persiste, utilisez Signaler un problème et relisez le rapport avant de l’envoyer.',
  'help.tune.steps.mac':
    'Ouvrez DSP et appuyez sur Régler avec l’IA en haut, ou, dans la Bibliothèque, faites un clic droit sur un morceau, un album ou plusieurs morceaux sélectionnés, ou ouvrez le menu ⋯ d’un dossier, d’une playlist ou d’un genre, et choisissez Régler avec l’IA : la discussion s’ouvre à côté de la page, dans la Bibliothèque à droite d’À suivre, et commence d’elle-même par ce disque. Le panneau du son se replie tant qu’elle est ouverte. Faites glisser son bord pour changer la largeur ; son × la ferme. Dans la Bibliothèque, la touche à côté d’À suivre la rouvre et montre un anneau qui tourne tant que la discussion ou Smart EQ travaille.\nNommez une référence : un morceau de votre Bibliothèque, un artiste, un genre, ce qui joue en ce moment, ou de simples mots comme « metal, mais moins agressif ». Tapez @ dans la zone, ou appuyez sur Épingler au-dessus, pour épingler au message un morceau de la Bibliothèque, ce qui joue, un préréglage, un genre, un artiste ou un son que vous nommez. Un morceau épinglé reste la référence même quand le lecteur passe au suivant, et « La sortie, telle qu’elle sonne maintenant » règle ce qui joue. Épinglez un album et FluidEQ mesure tous ses morceaux, les vingt premiers s’il en a davantage, pour que l’assistant règle un seul préréglage pour tout l’album. À vos mots, il sait s’il doit créer un nouveau préréglage ou modifier celui qui joue. Avant le premier message, le volet liste chaque type de référence : appuyez sur l’un d’eux pour ouvrir sa liste.\nL’assistant mesure les morceaux qu’il choisit sans les lire, écoute quelques secondes ce qui joue quand il en a besoin, et lit les notes de genre et les préréglages de FluidEQ. Ses cartes montrent ce qu’il a mesuré, et chaque brouillon dit sur quoi il repose : mesuré, entendu, les notes de FluidEQ ou la seule connaissance. Si la musique s’arrête, ou si un autre morceau commence, l’écoute se met en pause, vous demande de la relancer, puis reprend.\nUn brouillon change la Courbe et les étages du rack, jamais le Normaliseur, la Salle ni le Fondu enchaîné. Avant d’être mis en place, il peut être vérifié sur l’un de vos morceaux, et il est refusé s’il dépasserait −1 dBTP en crête ou changerait trop la sonie. Si trois de suite sont refusés, l’assistant joue le plus proche et dit ce qu’il ne respecte pas.\nPendant qu’un brouillon joue, Avant et Brouillon sur sa carte permettent de comparer. Garder pour ce morceau ou Garder pour cet album en fait le son de ce disque : il joue chaque fois qu’il passe, votre son revient ensuite, et un petit fichier à côté de la musique l’emporte sur un autre ordinateur. En préréglage le garde parmi les vôtres. Rétablir remet votre son d’avant la discussion, et chaque brouillon précédent garde Écouter celle-ci. Pour un dossier, une playlist, un genre ou plusieurs morceaux, Garder pour ces morceaux enregistre le brouillon comme un préréglage à vous et le donne à chacun d’eux.\nChaque disque que vous réglez a son propre onglet sous l’en-tête du panneau, et ils travaillent côte à côte ; un onglet au repos se ferme, et sa conversation reste dans Discussions précédentes. Un seul joue à la fois sur la sortie : un réglage qui doit attendre dit qui l’occupe et reprend de lui-même dès qu’elle est libre, avec Aller à ce réglage, Écarter ce brouillon et Ne plus attendre. Dans la Bibliothèque, un album en cours de réglage porte une marque sur sa pochette.\nUn brouillon qui modifie un préréglage joue comme ce préréglage, sous le nom « Disco (modifié) », et reste en place quand le morceau suivant demande le même préréglage. S’il modifie l’un des vôtres, Mettre à jour, à côté de Enregistrer, met le son dans le préréglage lui-même ; les préréglages de FluidEQ ne sont jamais modifiés.\nUne discussion suit son disque : réglez de nouveau le même morceau ou album et elle revient. Le menu ⋯ en haut contient la taille du texte, vos comptes Claude et Utiliser votre propre IA, qui laisse une IA que vous utilisez déjà régler votre son avec les mêmes outils : le chapitre Utiliser votre propre IA l’explique.',
  'help.window.actions.mac':
    'Trois colonnes. Commandes et comportement : le moteur, la Touche marche/arrêt (un raccourci qui coupe et rallume tout le traitement de FluidEQ pendant qu’une autre app est au premier plan ; aucun au départ, et une carte au-dessus de vos autres fenêtres confirme chaque bascule), l’importation de réglages d’égalisation ou d’une réponse impulsionnelle, Processus, Réinitialiser tous les réglages, les animations, Ouvrir à l’ouverture de session et la langue. Apparence : chaque partie que porte la fenêtre, avec son image, pour en choisir une autre dans Plus ou l’enlever ; Luminosité, Teinte et sa deuxième couleur, Teinter l’icône et Zoom. Fonctions : les parties de FluidEQ qui tournent.',
  'help.window.steps.mac':
    'Ouvrez une page depuis l’en-tête : Plus, Partager l’audio, Labo gaming, Égaliseur, DSP, Bibliothèque, Karaoké, Médias en ligne.\nAppuyez sur le bouton marche/arrêt en haut de la colonne de gauche pour allumer FluidEQ, et laissez la Normalisation auto activée, pour qu’aucune amplification ne sature.\nAppuyez sur l’indicateur de niveau pour passer à son style suivant ; avec ⌘, vous revenez au précédent.\nDans le menu ≡, réglez la Luminosité où vous voulez, du tout sombre au tout blanc, et donnez à la Teinte une deuxième couleur pour dessiner les bandes, le titre et les commandes allumées en dégradé entre les deux.\nPour commuter depuis une autre app, ouvrez ≡ → Touche marche/arrêt et choisissez une combinaison. Aucune n’est attribuée au départ ; la notification au-dessus des fenêtres confirme l’état de FluidEQ.\nUn clic droit dans un champ de texte propose Couper, Copier, Coller et Tout sélectionner. La recherche ignore la casse, les accents, les espaces et la ponctuation : kpop trouve K-pop.\nAppuyez sur le nom du préréglage au-dessus du signal audio pour en choisir un autre ; Derniers utilisés montre aussi le son apporté par un morceau ou un album.\nZoom, dans la colonne Apparence du menu ≡, met tout à 75 %, 100 %, 125 % ou 150 %, et Ctrl avec +, − ou 0 passe par ces quatre mêmes tailles. Sur un écran plus étroit que 2K, FluidEQ dessine déjà ses commandes plus petites, pour que tout tienne à 100 %.\nDans la colonne Fonctions du menu ≡, éteignez les parties de FluidEQ dont vous ne vous servez pas : DSP, Labo gaming, Bibliothèque, Karaoké, Médias en ligne ou Partager l’audio. Éteinte, une partie quitte l’en-tête et ne tourne plus, tout de suite et sans redémarrer, et ses réglages vous attendent. Tout, Son et lecteur, Traitement audio seulement et Égaliseur du casque seulement en règlent plusieurs à la fois ; l’égaliseur, le moteur audio et Plus restent toujours allumés.',
  'help.window.systemEq.mac':
    'Le bouton marche/arrêt de FluidEQ : active ou coupe son traitement pour tout ce que le Mac joue. La ligne en dessous nomme le moteur ; elle passe au rouge quand le moteur n’atteint pas la sortie que vous écoutez, et un appui pose alors la question du moteur.',
  'help.window.tip.mac':
    'Le menu Aide mène à ce guide, à Nouveautés et à Signaler un problème. Le menu ≡, juste à côté, a trois colonnes. À gauche : la carte du moteur, la Touche marche/arrêt, l’importation de réglages d’égalisation ou d’une réponse impulsionnelle, Processus, qui montre ce que chaque partie de FluidEQ utilise, Réinitialiser tous les réglages, les animations, Ouvrir à l’ouverture de session (FluidEQ démarre alors dans la barre des menus et façonne votre son sans ouvrir de fenêtre) et la langue. Puis Apparence, ce que porte la fenêtre, chaque partie avec son image : le thème de fenêtre avec Luminosité et Teinte en dessous (les deux pastilles de Teinte sont la couleur de la fenêtre et une deuxième couleur pour un dégradé), l’habillage DSP, le style de graphique, l’onde du haut, le vumètre, les curseurs avec leur taille et les boutons rotatifs. Appuyez sur une partie pour en choisir une autre dans Plus, ou sur son × pour l’enlever. En dessous, Teinter l’icône (désactivé au départ ; met l’icône du Dock aux couleurs de la fenêtre) et Zoom. FluidEQ démarre en Acier bleui, un thème fourni avec lui : son × vous rend la fenêtre sobre pour de bon, et Réinitialiser tous les réglages le remet. Enfin Fonctions, les parties de FluidEQ qui tournent. Les notifications s’empilent en bas à droite de la fenêtre. Juste après les menus, un interrupteur transforme la fenêtre en Lecteur compact. Au plus grand zoom, les onglets qui ne tiennent plus passent en haut du menu ≡, les moins utilisés d’abord.',
  'karaoke.maker.transcriptionBody.mac':
    'FluidEQ téléchargera le modèle {model} sous licence MIT depuis Hugging Face et le gardera sur ce Mac — une seule fois, environ 570 Mo avec accélération graphique et environ 1,1 Go sans elle. Votre audio ne quitte jamais cet ordinateur. Le premier passage prend quelques minutes et consomme beaucoup de mémoire.',
  'library.reveal.mac': 'Afficher dans le Finder',
  'library.tags.problems.reveal.mac': 'Afficher dans le Finder',
  'output.hint.mac':
    'Les modifications s’enregistrent dans le profil actif et suivent cette sortie chaque fois que macOS la sélectionne.',
  'remoteAudio.group.mute.mac': 'Couper le son de ce Mac',
  'remoteAudio.group.thisPC.mac': 'Ce Mac',
  'remoteAudio.group.unmute.mac': 'Rétablir le son de ce Mac',
  'settingsReset.body.mac':
    'Le graphique et ses scènes, Couleurs de la fenêtre, le lecteur, la Bibliothèque, l’endroit où chaque page était restée, les Animations, Ouvrir à l’ouverture de session et l’Éclairage dynamique reviennent à l’état d’une nouvelle installation de FluidEQ.',
  'startup.label.mac': 'Ouvrir à l’ouverture de session',
  'tour.film.games.add.mac':
    'Appuyez sur Ajouter un jeu et choisissez-le parmi les jeux de ce Mac.',
  'tour.level.point3.mac':
    'La Normalisation auto du préampli de l’égaliseur garde son niveau quand macOS rouvre une sortie, au lieu de repartir de zéro.',
  'tour.tray.imageAlt.mac':
    'La barre des menus du Mac avec l’icône de FluidEQ et, en dessous, une carte indiquant que FluidEQ façonne le son.',
  'tour.tray.lead.mac':
    'Avec « {startup} » activé, FluidEQ démarre dans la barre des menus quand vous ouvrez votre session et façonne votre son dès la première seconde, sans fenêtre qui gêne.',
  'tour.tray.point2.mac':
    'L’icône de la barre des menus ouvre la fenêtre, et le bouton de fermeture de la fenêtre l’y range à nouveau.',
  'tour.tray.title.mac': 'FluidEQ démarre dans la barre des menus',
  'tour.v27.also.tray.mac':
    'Un clic sur l’icône de FluidEQ dans la barre des menus ouvre un menu à lui, à ses couleurs : marche et arrêt, Normalisation auto, ce qui joue et Plus.',
  'update.mandatory.failedInstall.mac':
    'La mise à jour a été téléchargée, mais le programme d’installation n’a pas démarré. macOS l’a peut-être refusé, ou le fichier téléchargé est endommagé.',
};

export default mac;
