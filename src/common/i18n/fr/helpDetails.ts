/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/** Detailed guides for the current sound and playback tools. */
const helpDetails = {
  'help.dynamics.title': 'Dynamique : passages faibles et forts',
  'help.dynamics.intro':
    'Dynamique est un compresseur trois bandes : il relève les passages faibles et retient les plus forts sans ajouter de retard. Il convient à la musique, aux films, à la parole et au son d’un jeu.',
  'help.dynamics.steps':
    'Ouvrez DSP → Dynamique, activez l’étage et choisissez un préréglage. Ceux pour les jeux se trouvent dans Gaming Lab.\nLes bandes couvrent le grave sous 150 Hz, le médium de 150 Hz à 4 kHz et l’aigu au-dessus de 4 kHz. Travaillez la bande du son concerné.\nDans Remonter, Sous définit quand relever les sons faibles, Rapport l’intensité et Jusqu’à le gain maximal. À 1:1, rien ne change.\nDans Retenir, Au-dessus de définit quand réduire les sons forts et Rapport avec quelle fermeté. Abaisser le seuil déclenche plus souvent la réduction.\nRéglez Attaque et Relâchement, puis Mélange pour mêler le son original et Compensation pour ajuster le niveau final. Comparez à volume similaire.\nChaque bande a sa propre courbe : le niveau d’entrée à l’horizontale, le niveau de sortie à la verticale. Faites glisser un point creux pour choisir où une remontée ou une retenue commence, et un point plein pour sa force, ou saisissez une valeur exacte dans le tableau dessous. Pendant la lecture, un point suit chaque courbe et montre ce que fait la bande à cet instant. Un avis de mise à jour du moteur peut ne concerner que cet affichage en direct, alors que le son est déjà traité.',
  'help.dynamics.tip':
    'Une forte remontée révèle aussi le bruit de fond. Diminuez le mélange pour conserver davantage le mouvement original.',
  'help.dynamics.keywords':
    'dynamics, compressor, compression, upward compression, downward compression, lift, hold, attack, release, mix, makeup, quiet passages, loud passages',
  'help.deesser.title': 'Dé-esseur : adoucir les voix sifflantes',
  'help.deesser.intro':
    'Il réduit les S, T et SH agressifs lorsqu’ils surviennent. Ses quatre groupes définissent ce qu’il écoute, ce qu’il réduit, sa vitesse et la zone stéréo traitée.',
  'help.deesser.steps':
    'Ouvrez DSP → Dé-esseur, activez-le et essayez un préréglage sur une voix sifflante.\nDans Trouver, encadrez le son gênant avec les fréquences basse et haute. Montez Sensibilité sans faire réagir chaque note brillante.\nDans Réduire, Spectral suit les seules fréquences gênantes ; Aigus baisse la bande haute. Voix entière baisse tout le son et vise une voix isolée. Réglez la réduction maximale et la largeur disponible.\nDans Temporisation, réglez la capture du début et le retour des aigus. Dans Où, Centre vise la voix centrale ; Épargner les cymbales préserve les frappes brillantes.\nActivez Isoler pour entendre ce qui est retiré, puis désactivez-le pour juger le morceau entier. L’affichage suit le réglage manipulé.\nEnregistrez les réglages dans la barre de l’étage, et la chaîne entière pour garder leur combinaison : un autre préréglage de chaîne peut remplacer plusieurs étages.',
  'help.deesser.tip':
    'Si la voix zozote ou si la musique perd son air, réduisez la sensibilité ou la réduction maximale. Ce traitement agit sur la lecture, pas sur le microphone.',
  'help.deesser.keywords':
    'de-esser, deesser, de essing, sibilance, sharp voice, harsh voice, spectral, centre only, center only, cymbals, isolate',
  'help.knobeq.title': 'EQ à boutons : façonner le son à l’oreille',
  'help.knobeq.intro':
    'L’EQ à boutons est un égaliseur qui se joue comme une console analogique : graves, médiums et aigus sur des boutons, aucune courbe à regarder, et Texture pour la couleur des lampes, de la bande ou des transformateurs. Il joue juste après l’Égaliseur dans le rack et n’ajoute aucun retard.',
  'help.knobeq.steps':
    'Ouvrez DSP → EQ à boutons et activez-le. Partez d’un préréglage comme Vinyle chaleureux ou Grand air ; les flèches à côté les font défiler.\nChaque plage a trois boutons. Gain la monte ou la baisse jusqu’à 12 dB. Fréq. règle où elle agit : de 30 à 300 Hz pour les graves, de 200 Hz à 6 kHz pour les médiums, de 2 à 20 kHz pour les aigus.\nFocus règle la forme. Pour les graves et les aigus, il va d’un plateau, qui déplace tout ce qui est au-delà de Fréq., à une cloche autour d’elle ; pour les médiums, d’une cloche large à une cloche étroite. Quel que soit le Focus, vous entendez exactement le Gain à Fréq.\nMontez Texture pour ajouter de la couleur analogique, et choisissez son genre avec les voyants à côté : Lampe, Bande, Fer, Transistor ou Soie. Pointez un nom pour lire ce qu’il fait ; le voyant allumé brille davantage à mesure que Texture monte.\nLes deux aiguilles montrent le niveau de sortie, gauche et droite, tel que vous l’entendez.\nRéinitialiser met chaque plage à plat et Texture à zéro ; Enregistrer garde les boutons comme un préréglage à vous. Ctrl+clic sur un bouton le remet à sa valeur.\nAvec un FluidEQ Engine plus ancien, la page indique que l’EQ à boutons demande le plus récent et propose la mise à jour quand elle est prête ; le reste du rack continue de jouer en attendant.',
  'help.knobeq.tip':
    'Comparez à un volume semblable : une accentuation sonne souvent mieux seulement parce qu’elle est plus forte. Un peu de Texture suffit ; les préréglages en utilisent entre 15 et 50 %.',
  'help.knobeq.keywords':
    'eq à boutons, knob eq, boutons, réglages de tonalité, graves, médiums, aigus, gain, fréquence, focus, plateau, shelf, cloche, bell, q, analogique, console, vintage, chaleureux, chaleur, texture, couleur, saturation, harmoniques, lampe, tube, bande, fer, transformateur, transistor, soie, aiguilles, vu-mètre, préréglages',
  'help.knobeq.presets':
    'Sept préréglages pour démarrer, les vôtres d’abord. Les flèches les font défiler ; tournez un bouton et il affiche Personnalisé.',
  'help.knobeq.reset':
    'Réinitialiser met chaque plage à plat et Texture à zéro, sans toucher à l’interrupteur. Enregistrer garde les boutons comme un préréglage à vous.',
  'help.knobeq.isolate':
    'Ne joue que ce que l’EQ à boutons change : ce qu’ajoutent une accentuation et Texture, et ce qu’une atténuation retire. Une façon d’écouter, jamais gardée dans un préréglage.',
  'help.knobeq.needles':
    'Le niveau de sortie, gauche et droite, tel que vous l’entendez. La lumière derrière les échelles se réchauffe quand Texture monte.',
  'help.knobeq.bass':
    'Gain monte ou baisse les graves jusqu’à 12 dB, Fréq. règle où, de 30 à 300 Hz, et Focus va d’un plateau à une cloche.',
  'help.knobeq.mid':
    'Les trois mêmes boutons pour les médiums, de 200 Hz à 6 kHz. Ici Focus va d’une cloche large à une cloche étroite.',
  'help.knobeq.treble':
    'Les aigus, de 2 à 20 kHz. Focus va d’un plateau, qui déplace tous les aigus au-dessus de Fréq., à une cloche.',
  'help.knobeq.texture':
    'La quantité de couleur analogique ajoutée, de rien à 100 %. À zéro, le son passe intact.',
  'help.knobeq.voices':
    'Le genre de couleur : Lampe est chaude et ronde, Bande adoucit les crêtes, Fer donne du poids aux graves, Transistor ajoute du mordant et Soie de l’air. Le voyant allumé est celui qui joue.',
  'help.tune.title': 'Régler avec l’IA',
  'help.tune.intro':
    'Régler avec l’IA crée un profil sonore à partir d’une référence que vous nommez, dans un chat à côté de la page DSP ou de la Bibliothèque. Cela fonctionne avec votre propre forfait Claude payant, via Claude Code connecté sur cet ordinateur, comme le chat du Studio ; FluidEQ ne facture rien pour cela. L’assistant reçoit ce que vous écrivez et l’image que vous ajoutez, des noms (morceaux, artistes, albums, genres, playlists, dossiers, préréglages, appareils), si un morceau qui n’est pas dans votre Bibliothèque est joué par le Karaoké ou par un autre programme, et des chiffres sur votre musique et votre son, jamais l’audio.',
  'help.tune.steps':
    'Ouvrez DSP et appuyez sur Régler avec l’IA en haut, ou, dans la Bibliothèque, faites un clic droit sur un morceau, un album ou plusieurs morceaux sélectionnés, ou ouvrez le menu ⋯ d’un dossier, d’une playlist ou d’un genre, et choisissez Régler avec l’IA : la discussion s’ouvre à côté de la page, dans la Bibliothèque à droite d’À suivre, et commence d’elle-même par ce disque. Le panneau du son se replie tant qu’elle est ouverte. Faites glisser son bord pour changer la largeur ; son × la ferme. Dans la Bibliothèque, la touche à côté d’À suivre la rouvre et montre un anneau qui tourne tant que la discussion ou Smart EQ travaille.\nNommez une référence : un morceau de votre Bibliothèque, un artiste, un genre, ce qui joue en ce moment, ou de simples mots comme « metal, mais moins agressif ». Tapez @ dans la zone, ou appuyez sur Épingler au-dessus, pour épingler au message un morceau de la Bibliothèque, ce qui joue, un préréglage, un genre, un artiste ou un son que vous nommez. Un morceau épinglé reste la référence même quand le lecteur passe au suivant, et « La sortie, telle qu’elle sonne maintenant » règle ce qui joue. Épinglez un album et FluidEQ mesure tous ses morceaux, les vingt premiers s’il en a davantage, pour que l’assistant règle un seul préréglage pour tout l’album. À vos mots, il sait s’il doit créer un nouveau préréglage ou modifier celui qui joue. Avant le premier message, le volet liste chaque type de référence : appuyez sur l’un d’eux pour ouvrir sa liste.\nL’assistant mesure les morceaux qu’il choisit sans les lire, écoute quelques secondes ce qui joue quand il en a besoin, et lit les notes de genre et les préréglages de FluidEQ. Ses cartes montrent ce qu’il a mesuré, et chaque brouillon dit sur quoi il repose : mesuré, entendu, les notes de FluidEQ ou la seule connaissance. Si la musique s’arrête, ou si un autre morceau commence, l’écoute se met en pause, vous demande de la relancer, puis reprend.\nUn brouillon change la Courbe et les étages du rack, jamais le Normaliseur, la Salle ni le Fondu enchaîné. Avant d’être mis en place, il peut être vérifié sur l’un de vos morceaux, et il est refusé s’il dépasserait −1 dBTP en crête ou changerait trop la sonie. Si trois de suite sont refusés, l’assistant joue le plus proche et dit ce qu’il ne respecte pas.\nPendant qu’un brouillon joue, Avant et Brouillon sur sa carte permettent de comparer. Garder pour ce morceau ou Garder pour cet album en fait le son de ce disque : il joue chaque fois qu’il passe, votre son revient ensuite, et un petit fichier à côté de la musique l’emporte sur un autre ordinateur. En préréglage le garde parmi les vôtres. Rétablir remet votre son d’avant la discussion, et chaque brouillon précédent garde Écouter celle-ci. Pour un dossier, une playlist, un genre ou plusieurs morceaux, Garder pour ces morceaux enregistre le brouillon comme un préréglage à vous et le donne à chacun d’eux.\nChaque disque que vous réglez a son propre onglet sous l’en-tête du panneau, et ils travaillent côte à côte ; un onglet au repos se ferme, et sa conversation reste dans Discussions précédentes. Un seul joue à la fois sur la sortie : un réglage qui doit attendre dit qui l’occupe et reprend de lui-même dès qu’elle est libre, avec Aller à ce réglage, Écarter ce brouillon et Ne plus attendre. Dans la Bibliothèque, un album en cours de réglage porte une marque sur sa pochette.\nUn brouillon qui modifie un préréglage joue comme ce préréglage, sous le nom « Disco (modifié) », et reste en place quand le morceau suivant demande le même préréglage. S’il modifie l’un des vôtres, Mettre à jour, à côté de Enregistrer, met le son dans le préréglage lui-même ; les préréglages de FluidEQ ne sont jamais modifiés.\nUne discussion suit son disque : réglez de nouveau le même morceau ou album et elle revient. Le menu ⋯ en haut contient la taille du texte, vos comptes Claude et Utiliser votre propre IA, qui laisse une IA que vous utilisez déjà régler votre son avec les mêmes outils : le chapitre Utiliser votre propre IA l’explique.\nAvec Equalizer APO, seule la Courbe s’entend dans tout le système ; le reste du brouillon joue dans le lecteur de la Bibliothèque.',
  'help.tune.tip':
    'Après un brouillon, dites avec vos mots ce qu’il faut changer, « moins de basses » ou « des voix plus claires », ou nommez une autre référence. Un brouillon qui jouait à la fermeture de FluidEQ joue encore au prochain démarrage.',
  'help.tune.keywords':
    'smart eq, ia, ai, assistant, chat, régler avec l’ia, réglage, profil sonore, sonner comme un morceau, référence, artiste, genre, mesurer, analyser, brouillon, comparer, claude, claude code, @, épingler, nouveau préréglage, album, écouter celle-ci, mettre à jour, dossier, playlist, ces morceaux, plusieurs morceaux, onglets, attend la sortie',
  'help.ownai.title': 'Utiliser votre propre IA',
  'help.ownai.intro':
    'Laissez une IA que vous utilisez déjà – Codex, Claude Code, Copilot de VS Code et d’autres – régler votre son avec les mêmes outils que Régler avec l’IA. Cela ne fonctionne que sur cet ordinateur, derrière votre clé, et l’IA reçoit des noms (morceaux, artistes, albums, genres, playlists, dossiers, préréglages, appareils), si un morceau qui n’est pas dans votre Bibliothèque est joué par le Karaoké ou par un autre programme, et des chiffres sur votre musique et votre son, jamais l’audio.',
  'help.ownai.steps':
    'Dans Régler avec l’IA, ouvrez le menu ⋯, choisissez Utiliser votre propre IA et activez son interrupteur. FluidEQ s’ajoute de lui-même à chaque IA de cet ordinateur et indique où il en est dans chacune.\nAppuyez sur Ouvrir à côté d’une IA pour la lancer dans une nouvelle conversation : l’app Codex, Claude Code dans un terminal, le chat de VS Code. Une conversation déjà ouverte ne voit pas FluidEQ.\nSous Comment s’en servir, la demande est écrite pour ce que vous réglez : appuyez sur Régler avec l’IA sur un morceau ou un album, ou dans la barre du DSP, et elle nomme ce disque. Appuyez dessus pour la copier, ou demandez avec vos propres mots. Avec de la musique en cours, « règle l’album en cours » suffit : l’IA sait ce qui joue.\nRegardez-la travailler dans le panneau : tout ce qu’elle lit, mesure et essaie, au fur et à mesure, mais jamais sa discussion. Le titre indique combien d’IA sont connectées et n’en nomme une que pendant qu’elle travaille. Garder ou Rétablir au-dessus du panneau, comme dans Régler avec l’IA.\nFluidEQ tient chaque connexion à jour de lui-même. Une ancienne est réécrite, avec une copie du fichier de réglages à côté, et sa ligne indique Mis à jour ; une que vous avez modifiée à la main est laissée telle quelle, avec Mettre à jour. Les nouveaux outils et instructions arrivent à votre IA dans sa prochaine nouvelle conversation.\nDésactivé, FluidEQ se retire de chaque IA.',
  'help.ownai.tip':
    'Ouvrez une nouvelle conversation dans votre IA après l’avoir activé : une conversation déjà ouverte n’a pas les outils de FluidEQ.',
  'help.ownai.keywords':
    'propre ia, votre ia, codex, claude code, copilot, vs code, cursor, antigravity, agy, windsurf, mcp, assistant, agent, ouvrir, copier pour votre ia, prompt, connecté, mettre à jour, clé, album en cours',
  'help.ownai.switch':
    'Ajoute FluidEQ à chaque IA de cet ordinateur ; désactivé, l’en retire.',
  'help.ownai.list':
    'Où en est FluidEQ dans chaque IA : Connecté, Mis à jour, Non installé, ou ce qui a échoué, avec Réessayer ou Mettre à jour.',
  'help.ownai.open': 'Lance cette IA dans une nouvelle conversation.',
  'help.ownai.other':
    'L’adresse et la clé, pour une IA que FluidEQ ne connaît pas.',
  'help.ownai.examplesName': 'Votre demande',
  'help.ownai.examples':
    'Écrite pour le morceau ou l’album sur lequel vous avez appuyé sur Régler avec l’IA. Appuyez dessus pour la copier, puis collez-la dans votre IA.',
  'help.ownai.key':
    'Une nouvelle clé annule aussitôt chaque copie de l’ancienne.',
  'help.normalizer.title': 'Normaliseur et contrôle de niveau en direct',
  'help.normalizer.intro':
    'Le Normalizer change le niveau de la source avant les étages créatifs. Les fichiers de la Bibliothèque peuvent être mesurés en entier ; les autres sons du système sont appris pendant la lecture. Il est à part des chaînes : en choisir une ne le change jamais.',
  'help.normalizer.steps':
    'Ouvrez DSP → Normaliseur et choisissez Désactivé, True Peak ou Sonie. Pour le son externe, la même carte devient Contrôle du niveau en direct, avec Protection des crêtes et Nivellement en direct.\nEn True Peak, réglez le plafond des crêtes. Ce mode baisse une source si ses crêtes dépassent cette limite ; il n’amplifie pas les sources plus faibles.\nEn Sonie, réglez la sonie cible et le plafond des crêtes. La cible concerne les passages de trois secondes les plus forts ; les clips plus courts utilisent la sonie intégrée.\nDans la Bibliothèque, attendez la fin de l’analyse de la source. Consultez la sonie des passages forts, la sonie intégrée et le gain appliqué. La sonie intégrée mesure le morceau entier.\nEn direct, laissez jouer la source pendant son apprentissage et observez le maintien du gain. Un passage plus fort peut faire baisser le gain ; les passages calmes conservent leur niveau relatif.\nAvant d’augmenter la cible, vérifiez le gain appliqué et toute raison de limitation. La marge des crêtes et la limite d’amplification peuvent empêcher de l’atteindre. Comparez à un volume d’écoute similaire : une même cible pour les passages forts ne donne pas une sonie globale identique à tous les morceaux.',
  'help.normalizer.tip':
    'Il diffère de la normalisation automatique du panneau gauche, qui réserve la marge de l’EQ, et de Master, qui règle la sortie finale. Aucun ne répare une distorsion déjà enregistrée.',
  'help.normalizer.keywords':
    'normalizer, normalisation, normalization, lufs, loudness target, true peak, peak ceiling, applied gain, leveling, live level control, learning source, holding gain',
  'help.crossfade.title': 'Fondu enchaîné et courbes personnalisées',
  'help.crossfade.intro':
    'Il superpose les morceaux successifs de Bibliothèque. Ce réglage de lecture est indépendant des filtres et ne fait pas de fondu entre les autres apps ni dans Karaoke.',
  'help.crossfade.steps':
    'Placez au moins deux morceaux dans la file de Bibliothèque. Dans DSP, choisissez Fondu enchaîné sous les options de lecture et activez-le.\nRéglez la durée et choisissez puissance constante, doux ou linéaire. Laissez le premier morceau arriver à sa fin pour entendre le mélange.\nChoisissez Personnalisée et déplacez les points des courbes sortante et entrante. Le clavier et ses flèches permettent aussi de les ajuster.\nObservez les deux courbes et leur somme : les garder hautes ensemble peut augmenter le volume de transition.\nEnregistrer la courbe conserve une forme nommée dans la liste. Réinitialiser la forme rend sa forme initiale à la courbe modifiable.',
  'help.crossfade.tip':
    'Si les commandes sont indisponibles, démarrez un morceau audio de Bibliothèque. La courbe change la transition, pas l’EQ des morceaux.',
  'help.crossfade.keywords':
    'crossfade, fade, transition, overlap, dj, equal power, custom curve, save curve, outgoing, incoming',
  'help.gamefilter.title': 'Filtre Jeu : pas, environnement et voix',
  'help.gamefilter.intro':
    'Chaque jeu dispose de réglages pour ses indices discrets, son ambiance et ses dialogues. Partez de son profil et modifiez sa propre copie en écoutant.',
  'help.gamefilter.steps':
    'Dans Gaming Lab, sélectionnez un jeu et essayez son son s’il n’est pas chargé. Choisissez Jeu parmi ses éléments.\nRelevez les pas pour entendre les bruits faibles, rechargements et portes. Calm contient les événements forts ; comparez avant de pousser les deux.\nL’option sabots et pas lourds relève le poids grave des bottes, chevaux et véhicules. Désactivez-la si les indices deviennent trop lourds.\nEnvironnement baisse ou relève le fond. Il relâche son action lorsqu’un pas ou un son distinct en ressort, pour ne pas l’abaisser avec l’ambiance.\nDialogue rapproche une voix centrale. Faire de la place baisse un peu le reste pendant la parole.\nL’isolation révèle les changements ; revenez ensuite au jeu complet. Enregistrer comme profil conserve votre travail pour d’autres jeux ; réinitialiser restaure son profil de départ.',
  'help.gamefilter.tip':
    'Un jeu qui possède son propre son 3D peut garder Room désactivé pour éviter un double placement. Room est destiné au casque. Le son de votre musique revient lorsque celui du jeu est déchargé.',
  'help.gamefilter.keywords':
    'game filter, footsteps, lift, calm, environment, ambience, dialogue, voices, make room, hooves, heavy steps, isolate, hrtf, spatial audio',
  'help.songs.title': 'Égalisation auto : le son de chaque chanson',
  'help.songs.intro':
    'L’Égalisation auto, dans la page Égaliseur, décide du son de chaque chanson : le son enregistré pour la chanson, le son de son album depuis la Bibliothèque, ou le vôtre. La Correction intelligente ajoute par-dessus une correction mesurée. Le son d’une chanson la suit sur chaque sortie ; la correction du casque reste celle de la sortie.',
  'help.songs.steps':
    'Ouvrez l’Égalisation auto au bout des outils de Votre égaliseur (le bouton est plein tant qu’une de ses parties est activée) et activez Sons des chansons, Sons des albums et Correction intelligente comme vous le souhaitez ; chacun se désactive séparément.\nPendant qu’une chanson joue, appuyez sur Enregistrer pour cette chanson pour garder le son que vous entendez. Quand elle rejoue, son son revient ; et quand une chanson sans rien d’enregistré suit, votre propre son revient.\nChangez le préréglage, la tonalité ou une bande pendant qu’une chanson enregistrée joue et vous l’entendez aussitôt. Enregistrer les modifications le garde pour la chanson, tout comme le bouton Enregistrer à côté d’Égalisation auto, sans l’ouvrir ; Rétablir, suivi du nom du son enregistré, remet le son enregistré. Une modification que vous n’enregistrez pas n’est pas gardée : la prochaine fois, la chanson joue son son enregistré. Une modification sur une chanson sans rien d’enregistré devient votre son.\nDans la Bibliothèque, faites un clic droit sur une chanson, une sélection ou un album, ou utilisez le Son de l’album d’un album, pour choisir un préréglage ou garder ce qui joue maintenant. Le son propre d’une chanson l’emporte sur celui de son album ; les albums ne changent que dans la Bibliothèque.\nUn préréglage que vous modifiez pendant que le son d’un morceau ou d’un album le joue, si bien qu’il se lit « Disco (modifié) », continue de jouer modifié quand le morceau suivant demande le même préréglage, de cet album ou d’un autre. Un autre préréglage, ou Aucun, change toujours ; quand le prêt se termine, votre propre son revient tel qu’il était, et rien n’est enregistré tout seul.\nGérer liste chaque chanson et chaque album enregistrés, avec Oublier. Réinitialiser tous les réglages désactive l’Égalisation auto et les conserve.\nVos EQ enregistrés sont dans le menu Enregistrer l’EQ, parmi les outils de Votre égaliseur : gardez ce qui joue comme un EQ nommé, mettez à jour celui en place, remettez-en un autre ou ouvrez leur gestion. Un morceau enregistré pendant qu’un EQ enregistré est en place le suit : mettez cet EQ à jour, et le morceau joue la nouvelle version.\nUn morceau qui arrive par « Partager l’audio » peut apporter son son : Auto EQ le joue comme Partagé, avec le nom de cet ordinateur, seulement si vous n’en avez pas à vous, et Enregistrer pour cette chanson le garde.\nUn morceau ou un album peut avoir son propre préréglage, fait avec Smart EQ ou Régler avec l’IA et gardé dans un petit fichier à côté de la musique. Il vient en premier dans Choisir un son de ce disque et n’est dans aucune autre liste. Il joue tant que Sons des chansons ou Sons des albums est activé.',
  'help.songs.tip':
    'Les chansons de Spotify, YouTube ou du navigateur sont reconnues par le titre et l’artiste qu’annonce le lecteur, et gardent leurs sons à part de ceux de la Bibliothèque. Les films et les vidéos ne reçoivent jamais le son d’une chanson. L’Égalisation auto se met en retrait tant que le DSP est désactivé, qu’une chaîne Jeux est active ou qu’un jeu joue son propre son.',
  'help.songs.keywords':
    'auto eq, égalisation auto, par chanson, son de chanson, son d’album, mémoriser chanson, enregistrer pour cette chanson, correction intelligente, smart correction, smart eq, préréglage par chanson, préréglage par album, oublier, gérer, morceau, eq enregistré, enregistrer l’eq',
  'help.mycurves.title': 'Mes courbes : importer, modifier et partager',
  'help.mycurves.intro':
    'Votre collection de courbes côtoie la bibliothèque de mesures. Vérifiez une réponse puis choisissez une couche de correction ou des bandes EQ modifiables.',
  'help.mycurves.steps':
    'Ouvrez la page Corrections de casque ; elle s’ouvre sur Mes courbes. Cherchez ou triez la liste pour trouver une courbe enregistrée.\nUtilisez Ajouter une courbe pour votre égalisation actuelle, un fichier texte, un choix de la bibliothèque de mesures ou des données collées, et indiquez pour quelles oreilles elle est. Importer depuis Squiglink accepte son texte d’égalisation exporté. Vérifiez l’aperçu avant d’enregistrer.\nAppliquer comme courbe ajoute une couche de correction et laisse vos bandes modifiables en place. Appliquer comme EQ remplace, après confirmation, les bandes des oreilles pour lesquelles la courbe a été enregistrée.\nLe menu d’une courbe permet de la renommer, de modifier ses bandes, de la dupliquer, de la copier en texte ou de la supprimer. Modifier une courbe enregistrée ne demande pas de refaire l’import.\nExporter la liste et Importer une liste emportent toute la collection d’un ordinateur à l’autre. Précisez l’auteur de la mesure et le modèle quand vous partagez une correction.',
  'help.mycurves.tip':
    'Une courbe décrit une réponse en fréquence ; un profil de sortie garde aussi le reste du son de ce périphérique. Vérifiez le modèle et la source avant correction.',
  'help.mycurves.keywords':
    'my curves, custom curve, squiglink, import list, export list, apply as curve, apply as eq, left ear, right ear, curve editor, measurements',
  'help.smarteq.title': 'Smart EQ : un préréglage sans IA',
  'help.smarteq.intro':
    'Smart EQ mesure un morceau ou un album à vous et lui crée un préréglage complet, la Courbe et les filtres, selon les règles de FluidEQ. Sans IA, sans compte et sans rien taper.',
  'help.smarteq.steps':
    'Faites un clic droit sur un morceau ou un album de la Bibliothèque et choisissez Smart EQ, ou appuyez sur Régler avec Smart EQ dans l’Égalisation auto pour le morceau en cours ; Son album, à côté, règle le disque entier. Le volet s’ouvre à côté de la Bibliothèque ou de la page DSP. Si le graphique est affiché, des points s’y rassemblent pendant la mesure et se referment en la courbe du préréglage.\nIl part du style indiqué dans les tags. Choisissez-en un autre sous Style, ou Aucun style pour s’en tenir à la mesure.\nLisez la carte du brouillon : chaque changement dit pourquoi. Avant et Brouillon passent de votre son d’avant au nouveau.\nRetouchez-le d’un appui : Plus chaud ou Plus brillant, Moins ou Plus de graves, Plus doux ou Plus fort. Chaque appui refait le préréglage et le vérifie ; un second l’enlève.\nGardez-le pour ce morceau ou cet album et il joue chaque fois qu’il passe ; votre son revient ensuite. La petite touche à côté le garde comme un préréglage à vous.',
  'help.smarteq.tip':
    'Le préréglage d’un album vient de tous ses morceaux, les vingt premiers s’il en a plus ; s’ils sont très différents, le volet dit que c’est un compromis. Pour des mots comme « moins agressif », prenez Régler avec l’IA, l’autre côté du même volet.',
  'help.smarteq.keywords':
    'smart eq, sans ia, préréglage automatique, créer un préréglage, mesurer, préréglage d’album, genre, style, plus chaud, plus brillant, plus de graves, moins de graves, doux, fort',
  'help.smarteq.recordName': 'Le disque',
  'help.smarteq.record':
    'Le morceau ou l’album réglé. La mesure est silencieuse et votre musique continue.',
  'help.smarteq.style':
    'Le préréglage de genre de départ, lu dans les tags. Choisissez-en un autre, ou aucun.',
  'help.smarteq.retouchName': 'Retouches',
  'help.smarteq.retouch':
    'Plus chaud ou plus brillant, moins ou plus de graves, plus doux ou plus fort. Un second appui l’enlève.',
  'help.smarteq.draft': 'Ce que le préréglage change, et pourquoi.',
  'help.smarteq.keep':
    'Comparez avec votre son d’avant, puis gardez-le pour le disque ou comme préréglage à vous.',
  'help.tune.sides':
    'Les deux côtés du volet : Smart EQ règle selon FluidEQ, sans IA ; Régler avec l’IA est la discussion.',
  'help.tune.menu':
    'La taille du texte, vos comptes Claude et Utiliser votre propre IA.',
  'help.tune.draft':
    'Gardez-le pour le morceau ou l’album, ou en préréglage. Rétablir remet votre son d’avant.',
  'help.tune.card':
    'Ce qui change et pourquoi, avec Avant et Brouillon pour comparer. Un ancien brouillon a Écouter celle-ci.',
  'help.tune.pin':
    'Le sujet du message : un morceau, un album, un artiste, un genre, un préréglage ou ce qui joue.',
  'help.tune.box':
    'Dites ce que vous voulez avec vos mots, ou tapez @ pour épingler une référence. L’anneau à côté d’Envoyer dit à quel point le contexte de Claude est plein ; appuyez dessus pour voir ce qui le remplit.',
  'help.normalizer.mode':
    'Désactivé, Crête vraie, qui ne fait que baisser, ou Sonie, qui baisse ou monte.',
  'help.normalizer.ceiling': 'La plus haute crête qu’il laisse passer.',
  'help.normalizer.target': 'Le niveau donné aux passages les plus forts.',
  'help.normalizer.analysis':
    'Ce qu’il a mesuré dans le morceau, et le gain appliqué.',
  'help.normalizer.meter': 'Le niveau avant et après, à gauche et à droite.',
  'help.crossfade.picture':
    'Le morceau qui finit et celui qui commence, qui se croisent.',
  'help.crossfade.duration': 'Combien de temps les deux se chevauchent.',
  'help.crossfade.curve':
    'Puissance égale, Doux ou Linéaire, ou Personnalisée pour dessiner la vôtre.',
  'help.gamefilter.isolate': 'Ne joue que ce que le filtre change.',
  'help.gamefilter.graphName': 'Ce qu’il a fait',
  'help.gamefilter.graph':
    'Les huit dernières secondes : les sons faibles relevés et les explosions retenues.',
  'help.gamefilter.footsteps':
    'Relever monte les pas, les rechargements et les portes ; Apaiser retient les explosions.',
  'help.gamefilter.dialogue':
    'Avance une voix centrale et baisse un peu le reste quand elle parle.',
  'help.gamefilter.environment': 'Baisse ou monte le fond sonore du jeu.',
  'help.songs.nowName': 'Le morceau en cours',
  'help.songs.now':
    'Le morceau, et ce qui décide de son son. Appuyez sur le nom du préréglage pour le voir.',
  'help.songs.songs':
    'Enregistrer pour cette chanson garde ce que vous entendez ; cela revient quand elle rejoue.',
  'help.songs.albums':
    'Le son que la Bibliothèque garde pour l’album. Celui du morceau passe d’abord.',
  'help.songs.smart': 'Une correction mesurée, par-dessus le son qui joue.',
  'help.songs.make':
    'Crée un préréglage complet pour le morceau ou son album, sans IA. Régler avec l’IA ouvre la discussion.',
  'help.songs.manage':
    'Tous les morceaux et albums avec un son enregistré, chacun avec Oublier.',
} as const;

export default helpDetails;
