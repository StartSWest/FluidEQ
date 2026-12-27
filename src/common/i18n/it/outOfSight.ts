/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import type en from '../en/outOfSight';

const outOfSight: Record<keyof typeof en, string> = {
  'outOfSight.menu': 'Fuori vista',
  'outOfSight.title': 'Quando {product} è fuori vista',
  'outOfSight.system.name': 'Suono di sistema e Libreria',
  'outOfSight.system.why':
    'Tutto l’EQ, ogni curva e il rack DSP, esattamente come con la finestra aperta.',
  'outOfSight.always': 'Suonano sempre',
  'outOfSight.video.why': 'Un video ha bisogno della finestra.',
  'outOfSight.karaoke.why': 'Testo e intonazione hanno bisogno della finestra.',
  'outOfSight.ask': 'Chiedimelo',
  'outOfSight.keep': 'Continua a suonare',
  'outOfSight.free': 'Ferma e libera la memoria',
  'outOfSight.foot':
    'Ridotto a icona o nell’area di notifica, {product} restituisce la memoria della sua finestra e la riprende quando lo apri.',
  'outOfSight.card.what': '{name} · {product} è fuori vista',
  'outOfSight.card.video.title': 'Il video continua a suonare',
  'outOfSight.card.video.detail':
    'Un video ha bisogno della finestra di {product}, quindi la finestra resta in memoria: {mb} MB. Ferma il video per liberarla. Sarà dove l’hai lasciato.',
  'outOfSight.card.karaoke.title': 'La canzone continua a suonare',
  'outOfSight.card.karaoke.detail':
    'Il testo e la tua intonazione hanno bisogno della finestra di {product}, quindi la finestra resta in memoria: {mb} MB. Ferma la canzone per liberarla. Sarà dove l’hai lasciata.',
  'outOfSight.card.free': 'Ferma e libera {mb} MB',
  'outOfSight.card.always': 'Non chiedermelo più',
  'outOfSight.card.foot': 'Si cambia quando vuoi nel menu, in Fuori vista.',
};

export default outOfSight;
