/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import type en from '../en/outOfSight';

const outOfSight: Record<keyof typeof en, string> = {
  'outOfSight.menu': 'Hors de vue',
  'outOfSight.title': 'Quand {product} est hors de vue',
  'outOfSight.system.name': 'Son du système et Bibliothèque',
  'outOfSight.system.why':
    'Tout l’EQ, chaque courbe et le rack DSP, exactement comme avec la fenêtre ouverte.',
  'outOfSight.always': 'Jouent toujours',
  'outOfSight.video.why': 'Une vidéo a besoin de la fenêtre.',
  'outOfSight.karaoke.why':
    'Les paroles et la hauteur ont besoin de la fenêtre.',
  'outOfSight.ask': 'Me demander',
  'outOfSight.keep': 'Continuer la lecture',
  'outOfSight.free': 'Arrêter et libérer la mémoire',
  'outOfSight.foot':
    'Réduit ou dans la zone de notification, {product} rend la mémoire de sa fenêtre et la reprend quand vous l’ouvrez.',
  'outOfSight.card.what': '{name} · {product} est hors de vue',
  'outOfSight.card.video.title': 'La vidéo continue',
  'outOfSight.card.video.detail':
    'Une vidéo a besoin de la fenêtre de {product}, donc la fenêtre reste en mémoire : {mb} Mo. Arrêtez la vidéo pour la libérer. Elle sera là où vous l’avez laissée.',
  'outOfSight.card.karaoke.title': 'La chanson continue',
  'outOfSight.card.karaoke.detail':
    'Les paroles et votre hauteur ont besoin de la fenêtre de {product}, donc la fenêtre reste en mémoire : {mb} Mo. Arrêtez la chanson pour la libérer. Elle sera là où vous l’avez laissée.',
  'outOfSight.card.free': 'Arrêter et libérer {mb} Mo',
  'outOfSight.card.always': 'Ne plus me demander',
  'outOfSight.card.foot':
    'À changer quand vous voulez dans le menu, sous Hors de vue.',
};

export default outOfSight;
