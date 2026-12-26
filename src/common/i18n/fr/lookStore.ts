/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** The Store's looks; see `../en/lookStore.ts`. */
const lookStore = {
  'lookStore.place.featured': 'À la une',
  'lookStore.place.featured.blurb': 'Nouveau dans la Boutique',
  'lookStore.place.scenes': 'Scènes',
  'lookStore.place.graphs': 'Styles de graphique',
  'lookStore.place.graphs.blurb':
    'Les styles dans lesquels le graphique est dessiné',
  'lookStore.place.knobs': 'Boutons rotatifs',
  'lookStore.place.knobs.blurb': 'Des boutons pour l’EQ, l’ampli et le DSP',
  'lookStore.place.sliders': 'Curseurs',
  'lookStore.place.sliders.blurb': 'Des poignées pour chaque curseur',
  'lookStore.place.waves': 'Ondes du haut',
  'lookStore.place.waves.blurb':
    'Ce que la barre de titre dessine de la musique',
  'lookStore.place.meters': 'Vumètres',
  'lookStore.place.meters.blurb': 'Le vumètre de sortie à côté de l’EQ',
  'lookStore.waves.lead':
    'L’onde que la barre de titre dessine de ce qui joue, dans ses propres couleurs',
  'lookStore.meters.lead':
    'Le vumètre de sortie de la barre latérale, dans sa propre forme et ses couleurs',
  'lookStore.part.wave': 'Onde du haut',
  'lookStore.part.meter': 'Vumètre',
  'lookStore.page.what.wave':
    'Change l’onde que la barre de titre dessine de la musique.',
  'lookStore.page.what.meter':
    'Change le vumètre de sortie de la barre latérale.',
  'lookStore.place.rack': 'Habillages DSP',
  'lookStore.place.rack.blurb': 'Le cadre et la matière de chaque carte DSP',
  'lookStore.place.theme': 'Thèmes de fenêtre',
  'lookStore.place.theme.blurb': 'Toute la fenêtre d’un coup',
  'lookStore.place.yours': 'Les vôtres',
  'lookStore.place.yours.blurb': 'Vos looks et scènes, sur chaque ordinateur',
  'lookStore.kind.rack': 'Habillage DSP',
  'lookStore.kind.theme': 'Thème de fenêtre',
  'lookStore.kind.newer': 'Look plus récent',
  'lookStore.newer.chip': 'Demande un FluidEQ plus récent',
  'lookStore.newer.note':
    'Un FluidEQ plus récent dessine ce look. Mettez l’app à jour pour le porter ; il reste à vous.',
  'lookStore.brings': 'Ce qu’il apporte',
  'lookStore.part.colours': 'Couleurs de la fenêtre',
  'lookStore.part.surfaces': 'Textures de la fenêtre',
  'lookStore.part.frame': 'Cadre de la fenêtre',
  'lookStore.part.hand': 'Ses propres chiffres, titres et icônes',
  'lookStore.part.ornaments': 'Décorations de la fenêtre',
  'lookStore.part.pet': 'Un accessoire pour la mascotte',
  'lookStore.part.amp': 'Lecteur compact',
  'lookStore.part.rack': 'Habillage DSP',
  'lookStore.part.knob': 'Bouton rotatif',
  'lookStore.part.slider': 'Curseur',
  'lookStore.part.pane': 'Texture derrière les curseurs',
  'lookStore.part.graph': 'Style de graphique',
  'lookStore.featured.title': 'À la une',
  'lookStore.graphs.lead':
    'Des styles pour le graphique, qui bougent avec la musique',
  'lookStore.knobs.lead':
    'Des boutons pour l’EQ à boutons, l’ampli et chaque carte DSP',
  'lookStore.sliders.lead':
    'Des poignées pour les curseurs de l’EQ et tous les autres',
  'lookStore.rack.lead':
    'Le cadre et la matière de chaque carte de boutons de la page DSP',
  'lookStore.theme.lead':
    'Couleurs, habillage DSP et commandes, portés ensemble',
  'lookStore.default.chip': 'Thème par défaut',
  'lookStore.default.while':
    'Le thème avec lequel FluidEQ s’ouvre : avec un compte, vous pouvez le porter tant qu’il l’est. Achetez-le pour le garder pour toujours.',
  'lookStore.owned': 'À vous pour de bon',
  'lookStore.plus.included': 'Inclus dans Plus',
  'lookStore.plus.yours': 'Dans votre Plus',
  'lookStore.plus.while':
    'À vous tant que votre Plus dure. Achetez-le pour le garder pour toujours.',
  'lookStore.plus.joins': 'Rejoint Plus le {date}',
  'lookStore.plus.joinsIn.one': 'Rejoint Plus dans {count} jour',
  'lookStore.plus.joinsIn.few': 'Rejoint Plus dans {count} jours',
  'lookStore.plus.joinsIn.many': 'Rejoint Plus dans {count} jours',
  'lookStore.plus.joinsIn.other': 'Rejoint Plus dans {count} jours',
  'lookStore.plus.soonIn.one':
    'Obtenez-le maintenant pour le garder pour toujours, ou il rejoint Plus dans {count} jour.',
  'lookStore.plus.soonIn.few':
    'Obtenez-le maintenant pour le garder pour toujours, ou il rejoint Plus dans {count} jours.',
  'lookStore.plus.soonIn.many':
    'Obtenez-le maintenant pour le garder pour toujours, ou il rejoint Plus dans {count} jours.',
  'lookStore.plus.soonIn.other':
    'Obtenez-le maintenant pour le garder pour toujours, ou il rejoint Plus dans {count} jours.',
  'lookStore.page.plusNote':
    'Il est dans Plus : avec Plus, ou sa semaine gratuite, vous le portez tout de suite. Avec des crédits, il est à vous pour toujours.',
  'lookStore.band.eyebrow': 'Thèmes de fenêtre · Plus',
  'lookStore.band.title': 'Tous les thèmes, avec Plus',
  'lookStore.band.body':
    'Ils habillent toute la fenêtre : en-tête, barre, panneaux, boutons, curseurs, l’onde du haut et le vumètre. Avec Plus, vous les portez tous.',
  'lookStore.band.credits': 'Ou gardez-en un pour toujours, avec des crédits',
  'lookStore.plusBand.eyebrow': '{kind} · Plus',
  'lookStore.plusBand.title.knob': 'Tous les boutons rotatifs, avec Plus',
  'lookStore.plusBand.title.slider': 'Tous les curseurs, avec Plus',
  'lookStore.plusBand.title.wave': 'Toutes les ondes du haut, avec Plus',
  'lookStore.plusBand.title.meter': 'Tous les vumètres, avec Plus',
  'lookStore.plusBand.title.rack': 'Tous les habillages DSP, avec Plus',
  'lookStore.plusBand.title.graph': 'Tous les styles de graphique, avec Plus',
  'lookStore.plusBand.body':
    'Avec Plus, tout est à vous, et chaque nouveauté dès le jour où elle rejoint Plus.',
  'lookStore.plusBand.credits':
    'Ou achetez pour toujours avec des crédits, depuis chaque carte.',
  'lookStore.parade.body':
    'La scène la plus récente et la dernière nouveauté de chaque type de look, des thèmes de fenêtre aux vumètres.',
  'lookStore.parade.scenes': 'Voir les scènes',
  'lookStore.parade.themes': 'Voir les thèmes de fenêtre',
  'lookStore.parade.previous': 'Précédent',
  'lookStore.parade.next': 'Suivant',
  'lookStore.band.trialNote':
    'Sans carte. Elle se termine d’elle-même et rien n’est facturé.',
  'lookStore.band.previous': 'Thème précédent',
  'lookStore.band.next': 'Thème suivant',
  'lookStore.arrival.title': 'Vous portez {name}',
  'lookStore.arrival.back': 'Retour à la Boutique',
  'lookStore.soon.title': 'Bientôt',
  'lookStore.soon.on': 'Sort le {date}',
  'lookStore.soon.yours': 'À vous · arrive le {date}',
  'lookStore.soon.note':
    'Sort le {date}. Obtenez-le maintenant : il est à vous et arrive ce jour-là.',
  'lookStore.soon.mine': 'Il est à vous. Il arrive le {date}.',
  'lookStore.plus.soon':
    'Achetez-le maintenant pour le garder pour toujours, ou il rejoint Plus le {date}.',
  'lookStore.shelfParade.title.theme': 'Les thèmes de fenêtre les plus récents',
  'lookStore.shelfParade.title.rack': 'Les habillages DSP les plus récents',
  'lookStore.shelfParade.title.knob': 'Les boutons rotatifs les plus récents',
  'lookStore.shelfParade.title.slider': 'Les curseurs les plus récents',
  'lookStore.shelfParade.title.graph':
    'Les styles de graphique les plus récents',
  'lookStore.shelfParade.title.wave': 'Les ondes du haut les plus récentes',
  'lookStore.shelfParade.title.meter': 'Les vumètres les plus récents',
  'lookStore.shelfParade.title.scene': 'Les scènes les plus récentes',
  'lookStore.shelfParade.body.scene':
    'Les dernières scènes de FluidEQ et de la communauté, les plus récentes d’abord.',
  'lookStore.new': 'Nouveau',
  'lookStore.notice.title': 'Nouveau dans la Boutique : {name}',
  'lookStore.notice.yours':
    'Il est dans votre Plus : portez-le dès maintenant.',
  'lookStore.notice.see': 'Le voir',
  'lookStore.notice.manyTitle': 'Nouveau dans la Boutique ({count})',
  'lookStore.notice.manyMore': '{names} et {count} de plus',
  'lookStore.notice.seeAll': 'Les voir',
  'lookStore.open': 'Voir {name}',
  'lookStore.kind.scene': 'Scène',
  'lookStore.featured.seeAll': 'Tout voir',
  'lookStore.coming.title': 'Les looks arrivent',
  'lookStore.coming.body':
    'Ce rayon se remplit dès que la Boutique l’ouvre. Les scènes sont déjà là.',
  'lookStore.coming.scenes': 'Voir les scènes',
  'lookStore.search': 'Rechercher par nom',
  'lookStore.search.clear': 'Effacer la recherche',
  'lookStore.failed':
    'Impossible de joindre la Boutique. Vérifiez la connexion et réessayez.',
  'lookStore.retry': 'Réessayer',
  'lookStore.worn.title': 'Apparence',
  'lookStore.worn.own': 'Celui de FluidEQ',
  'lookStore.worn.choose': 'Choisir',
  'lookStore.worn.takeOff': 'Retirer {name}',
  'lookStore.worn.themePart': 'Revenir à celui de {name}',
  'lookStore.worn.themeBrightness': 'Revenir à la luminosité de {name}',
  'lookStore.worn.themeKeepsDark': '{name} garde la fenêtre sombre',
  'lookStore.worn.themeKeepsLight': '{name} garde la fenêtre claire',
  'lookStore.worn.themeTint': 'Revenir à la teinte de {name}',
  'lookStore.page.back': 'Retour',
  'lookStore.page.photos':
    'Des images de la fenêtre de FluidEQ qui le porte. Le look arrive sur votre ordinateur une fois qu’il est à vous.',
  'lookStore.page.photo': 'Image {number} sur {count}',
  'lookStore.page.what.theme': 'Un clic, et toute la fenêtre est ailleurs.',
  'lookStore.page.what.rackWhole':
    'Dessine chaque filtre comme un appareil à part : ceux du DSP, du micro et de vos jeux.',
  'lookStore.page.what.rack':
    'Habille chaque carte du DSP : son cadre et sa matière.',
  'lookStore.page.what.knob':
    'Change tous les boutons rotatifs : ceux de l’EQ, de l’ampli et de chaque effet.',
  'lookStore.page.what.slider':
    'Change la poignée de chaque curseur : ceux de l’EQ et de chaque effet.',
  'lookStore.page.what.graph':
    'Change la façon dont le graphique de l’EQ est dessiné : ses barres, sa couleur et sa lueur.',
  'lookStore.page.sides': 'Sur votre fenêtre',
  'lookStore.page.pictures': 'Images',
  'lookStore.page.side.dark': 'Fenêtre sombre',
  'lookStore.page.side.light': 'Fenêtre claire',
  'lookStore.page.buy': 'Acheter · {credits}',
  'lookStore.page.wear': 'Le porter',
  'lookStore.card.wear': 'Porter {name}',
  'lookStore.card.buy': 'Acheter',
  'lookStore.card.buyName': 'Acheter {name} · {credits}',
  'lookStore.page.worn': 'Porté maintenant',
  'lookStore.page.takeOff': 'L’enlever',
  'lookStore.page.downloading': 'Arrive sur cet ordinateur…',
  'lookStore.page.fetchFailed': 'Il n’a pas pu arriver sur cet ordinateur.',
  'lookStore.page.fetchPaused':
    'Les téléchargements sont en pause pour aujourd’hui. Il arrivera dès qu’ils reprendront.',
  'lookStore.page.offSale': 'N’est plus vendu. Le vôtre reste à vous.',
  'lookStore.buy.title': 'Acheter {name}',
  'lookStore.buy.lead':
    'Un look pour FluidEQ, à vous pour de bon sur chaque ordinateur où vous vous connectez.',
  'lookStore.buy.keep': 'À vous pour de bon, sur chaque ordinateur',
  'lookStore.buy.notPlus':
    'Ce n’est pas Plus : vous l’achetez une fois, et il est à vous.',
  'lookStore.packs.title': 'Des crédits pour {name}',
  'lookStore.packs.lead':
    '{name} coûte {price} et vous avez {balance}. Un pack de crédits vous l’offre, et il vous en reste beaucoup pour d’autres scènes et looks.',
  'lookStore.buy.use': 'Acheter · {credits}',
  'lookStore.buy.buying': 'Achat…',
  'lookStore.buy.priceChanged':
    'Son prix vient de changer. Regardez-le à nouveau avant d’acheter.',
  'lookStore.buy.gone': 'Ce look n’est plus vendu.',
  'lookStore.yours.title': 'Les vôtres',
  'lookStore.yours.lead':
    'Chaque look et chaque scène que vous avez, prêts sur chaque ordinateur où vous vous connectez',
  'lookStore.yours.none':
    'Les looks et scènes que vous obtenez s’affichent ici.',
  'lookStore.yours.kinds': 'Types',
  'lookStore.yours.allKinds': 'Tous les types',
  'lookStore.sort.liked': 'Les plus aimés',
  'lookStore.sort.new': 'Les plus récents',
  'lookStore.liked.lead': 'Ce qui plaît le plus et ce qui vient d’arriver',
  'lookStore.liked.eyebrow': 'Les plus aimés',
  'lookStore.liked.title': 'Ce qui plaît le plus',
  'lookStore.liked.body':
    'Les plus aimés des 30 derniers jours, un de chaque type.',
  'lookStore.arrivals.title': 'Vient d’arriver',
  'lookStore.like.offline':
    'Votre J’aime n’a pas été enregistré. Vérifiez votre connexion et réessayez.',
  'lookStore.scenes.create': 'Créer une scène',
  'lookStore.scenes.createHint': 'Créer votre propre scène dans le Studio',
};

export default lookStore;
