/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const themeShow: Partial<Dictionary> = {
  'themeShow.title': 'Show di temi',
  'themeShow.play': 'Avvia lo show di temi',
  'themeShow.pause': 'Metti in pausa lo show di temi',
  'themeShow.previous': 'Tema precedente',
  'themeShow.next': 'Tema successivo',
  'themeShow.goTo': 'Vai a {name}',
  'themeShow.upNext': 'Poi: {name}',
  'themeShow.now': 'In uso ora',
  'themeShow.byHand': 'L’hai messo tu',
  'themeShow.byHand.note':
    'Lo show è in pausa per lasciarti {name}. Premi Play per continuare.',
  'themeShow.byHand.add': 'Aggiungilo',
  'themeShow.back': 'Rimetti la mia',
  'themeShow.back.note': 'La tua finestra è come l’ha lasciata lo show.',
  'themeShow.every': 'Cambia ogni',
  'themeShow.every.less': 'Meno',
  'themeShow.every.more': 'Più',
  'themeShow.every.unit': 'Unità',
  'themeShow.unit.seconds': 's',
  'themeShow.unit.minutes': 'min',
  'themeShow.unit.hours': 'h',
  'themeShow.unit.days': 'giorni',
  'themeShow.order': 'Ordine',
  'themeShow.order.list': 'Della lista',
  'themeShow.order.shuffle': 'Casuale',
  'themeShow.order.shuffle.hint':
    'Ogni tema una volta, in un ordine nuovo a ogni giro',
  'themeShow.withPlus': 'Con Plus',
  'themeShow.remove': 'Togli {name} dallo show',
  'themeShow.move': 'Sposta {name}',
  'themeShow.move.hint': 'Trascinalo, o usa le frecce su e giù',
  'themeShow.waiting':
    'In attesa di Plus: {count}. Lo show continua con gli altri.',
  'themeShow.add': 'Aggiungi temi',
  'themeShow.none': 'Senza tema',
  'themeShow.empty': 'Il tuo show è vuoto',
  'themeShow.empty.body':
    'Aggiungi due o più temi e FluidEQ passerà dall’uno all’altro.',
  'themeShow.oneMore': 'Manca un tema',
  'themeShow.oneMore.body': '{name} c’è. Con un altro, lo show può iniziare.',
  'themeShow.choose': 'Scegli i temi',
  'themeShow.card.add': 'Show',
  'themeShow.page.add': 'Aggiungi al tuo show',
  'themeShow.addName': '{name} nel tuo show',
  'themeShow.in': 'Nel tuo show',
  'themeShow.sum': '{count} temi · {time}',
};

export default themeShow;
