/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

const smartPreset = {
  'smartPreset.title': 'Smart EQ',
  'smartPreset.label': 'Smart EQ : un préréglage fait par FluidEQ',
  'smartPreset.sides': 'Qui règle',
  'smartPreset.where': 'Règles de FluidEQ · sans IA',
  'smartPreset.noAi': 'Pas d’IA ? Smart EQ fait le préréglage',
  'smartPreset.row.key': 'sans IA',
  'smartPreset.row.hint':
    'FluidEQ le mesure et lui fait un préréglage complet, selon ses propres règles',
  'smartPreset.empty.title':
    'Un préréglage complet pour un disque, fait par FluidEQ.',
  'smartPreset.empty.body':
    'Il mesure le disque, lit son style et règle la courbe et les filtres pour lui. Rien à écrire, pas d’IA.',
  'smartPreset.empty.playing': 'La chanson en cours',
  'smartPreset.empty.playingNone': 'Lisez une chanson de votre Bibliothèque',
  'smartPreset.empty.library':
    'Ou faites un clic droit sur une chanson ou un album de la Bibliothèque et choisissez Smart EQ.',
  'smartPreset.empty.fine':
    'Fait à partir de mesures de vos propres fichiers et des préréglages de genre de FluidEQ. Pour des demandes comme « moins agressif », utilisez Régler avec l’IA.',
  'smartPreset.step.measure': 'Mesurer le disque',
  'smartPreset.step.style': 'Lire son style',
  'smartPreset.step.build': 'Construire la courbe et les filtres',
  'smartPreset.step.check': 'Le vérifier sur ses chansons',
  'smartPreset.progress.starting': 'Début de la mesure',
  'smartPreset.progress.building': 'Construction du préréglage',
  'smartPreset.progress.checking': 'Vérification sur {title}',
  'smartPreset.measured.songs': '{count} chansons sur {total}',
  'smartPreset.style.label': 'Style',
  'smartPreset.style.none': 'Aucun style',
  'smartPreset.style.noneHint': 'Fait à partir de la mesure seule',
  'smartPreset.style.hint': 'Le préréglage de genre dont celui-ci part',
  'smartPreset.style.fromTags': 'Lu dans les étiquettes du disque',
  'smartPreset.style.fromYou': 'Choisi par vous',
  'smartPreset.style.fromNone':
    'Pas de genre dans ses étiquettes : fait à partir de la mesure seule',
  'smartPreset.retouch.tone': 'Timbre',
  'smartPreset.retouch.warmer': 'Plus chaud',
  'smartPreset.retouch.brighter': 'Plus brillant',
  'smartPreset.retouch.bass': 'Graves',
  'smartPreset.retouch.lessBass': 'Moins de graves',
  'smartPreset.retouch.moreBass': 'Plus de graves',
  'smartPreset.retouch.strength': 'Force',
  'smartPreset.retouch.gentler': 'Plus doux',
  'smartPreset.retouch.stronger': 'Plus fort',
  'smartPreset.retouch.note':
    'Chaque retouche refait le préréglage et le vérifie.',
  'smartPreset.why.excess':
    'Ce disque est ici {db} dB au-dessus de l’équilibre.',
  'smartPreset.why.lack':
    'Ce disque est ici {db} dB en dessous de l’équilibre.',
  'smartPreset.why.retouch': 'Votre retouche : {name}.',
  'smartPreset.why.style': 'La Texture propre à ce style.',
  'smartPreset.why.styleHalved':
    'La Texture de ce style, à moitié : le disque est fortement limité.',
  'smartPreset.why.wide':
    'Déjà large : les côtés sont {db} dB sous le centre. Rien de plus n’est élargi.',
  'smartPreset.why.bright':
    'Les aigus sont déjà {db} dB au-dessus de l’équilibre : aucun harmonique ajouté.',
  'smartPreset.why.deep':
    'Le grave est déjà {db} dB au-dessus de l’équilibre : aucune basse générée.',
  'smartPreset.why.sibilant':
    'La zone des sifflantes dépasse de {db} dB la présence en dessous.',
  'smartPreset.why.louder':
    'Il sortait {lu} LU plus fort que votre son : ramené.',
  'smartPreset.why.quieter':
    'Il sortait {lu} LU moins fort que votre son : compensé.',
  'smartPreset.why.peak':
    'La crête atteignait {dbtp} dBTP : le plafond a été abaissé.',
  'smartPreset.note.missed': 'Impossible d’ouvrir : {titles}.',
  'smartPreset.note.unjudged':
    'Trop peu de son pour juger le timbre : la courbe est celle du style.',
  'smartPreset.note.compromise':
    'Ses chansons diffèrent jusqu’à {db} dB : un seul préréglage pour toutes est un compromis.',
  'smartPreset.note.asItIs':
    'Ce disque est à l’équilibre : le préréglage du style lui va tel quel.',
  'smartPreset.failed.notFound': 'Ce disque n’est plus dans la Bibliothèque.',
  'smartPreset.failed.noHost':
    'Le lecteur de FluidEQ n’a pas pu démarrer pour mesurer.',
  'smartPreset.failed.unreadable':
    'Ses fichiers n’ont pas pu être ouverts : ils ont peut-être été déplacés.',
  'smartPreset.failed.cancelled': 'Annulé. Rien n’a été modifié.',
  'smartPreset.failed.failed': 'La mesure ne s’est pas terminée.',
  'smartPreset.again': 'Réessayer',
  'smartPreset.auto.make': 'Régler avec Smart EQ',
  'smartPreset.auto.hint':
    'Mesure le disque et lui construit un préréglage complet : courbe et filtres. Sans IA.',
  'smartPreset.auto.album': 'Son album',
  'smartPreset.graph.measuring': 'mesure {percent} %',
  'smartPreset.graph.checking': 'vérification du préréglage',
  'smartPreset.graph.done': 'brouillon en lecture',
} as const;

export default smartPreset;
