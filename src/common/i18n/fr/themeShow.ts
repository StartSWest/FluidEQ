/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const themeShow: Partial<Dictionary> = {
  'themeShow.title': 'Défilé de thèmes',
  'themeShow.play': 'Lancer le défilé de thèmes',
  'themeShow.pause': 'Mettre le défilé de thèmes en pause',
  'themeShow.previous': 'Thème précédent',
  'themeShow.next': 'Thème suivant',
  'themeShow.goTo': 'Passer à {name}',
  'themeShow.upNext': 'Ensuite : {name}',
  'themeShow.now': 'Porté maintenant',
  'themeShow.byHand': 'Vous avez choisi celui-ci',
  'themeShow.byHand.note':
    'Le défilé est en pause pour vous laisser {name}. Appuyez sur Lecture pour continuer.',
  'themeShow.byHand.add': 'L’ajouter',
  'themeShow.back': 'Remettre la mienne',
  'themeShow.back.note': 'Votre fenêtre est telle que le défilé l’a laissée.',
  'themeShow.every': 'Intervalle',
  'themeShow.every.less': 'Moins',
  'themeShow.every.more': 'Plus',
  'themeShow.every.unit': 'Unité',
  'themeShow.unit.seconds': 's',
  'themeShow.unit.minutes': 'min',
  'themeShow.unit.hours': 'h',
  'themeShow.unit.days': 'jours',
  'themeShow.order': 'Ordre',
  'themeShow.order.list': 'De la liste',
  'themeShow.order.shuffle': 'Aléatoire',
  'themeShow.order.shuffle.hint':
    'Chaque thème une fois, dans un nouvel ordre à chaque tour',
  'themeShow.withPlus': 'Avec Plus',
  'themeShow.remove': 'Retirer {name} du défilé',
  'themeShow.move': 'Déplacer {name}',
  'themeShow.move.hint':
    'Faites-le glisser, ou utilisez les flèches haut et bas',
  'themeShow.waiting':
    'En attente de Plus : {count}. Le défilé continue avec les autres.',
  'themeShow.add': 'Ajouter des thèmes',
  'themeShow.none': 'Sans thème',
  'themeShow.empty': 'Votre défilé est vide',
  'themeShow.empty.body':
    'Ajoutez deux thèmes ou plus, et FluidEQ passera de l’un à l’autre.',
  'themeShow.oneMore': 'Encore un thème',
  'themeShow.oneMore.body':
    '{name} y est. Avec un autre, le défilé peut commencer.',
  'themeShow.choose': 'Choisir des thèmes',
  'themeShow.card.add': 'Défilé',
  'themeShow.page.add': 'Ajouter à votre défilé',
  'themeShow.addName': '{name} dans votre défilé',
  'themeShow.in': 'Dans votre défilé',
  'themeShow.sum': '{count} thèmes · {time}',
};

export default themeShow;
