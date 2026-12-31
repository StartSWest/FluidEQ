/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import type en from '../en/outOfSight';

const outOfSight: Record<keyof typeof en, string> = {
  'outOfSight.menu': 'Fora de vista',
  'outOfSight.title': 'Quando o {product} está fora de vista',
  'outOfSight.system.name': 'Som do sistema e Biblioteca',
  'outOfSight.system.why':
    'Todo o EQ, cada curva e o rack DSP, exatamente como com a janela aberta.',
  'outOfSight.always': 'Tocam sempre',
  'outOfSight.video.why': 'Um vídeo precisa da janela.',
  'outOfSight.karaoke.why': 'A letra e o tom precisam da janela.',
  'outOfSight.ask': 'Perguntar',
  'outOfSight.keep': 'Continuar tocando',
  'outOfSight.free': 'Parar e liberar memória',
  'outOfSight.foot':
    'Minimizado ou na bandeja, o {product} devolve a memória da janela e a recupera quando você o abre.',
  'outOfSight.card.what': '{name} · o {product} está fora de vista',
  'outOfSight.card.video.title': 'O vídeo continua tocando',
  'outOfSight.card.video.detail':
    'Um vídeo precisa da janela do {product}, então a janela continua na memória: {mb} MB. Pare o vídeo para liberá-la. Ele estará onde você o deixou.',
  'outOfSight.card.karaoke.title': 'A música continua tocando',
  'outOfSight.card.karaoke.detail':
    'A letra e o seu tom precisam da janela do {product}, então a janela continua na memória: {mb} MB. Pare a música para liberá-la. Ela estará onde você a deixou.',
  'outOfSight.card.free': 'Parar e liberar {mb} MB',
  'outOfSight.card.always': 'Não perguntar de novo',
  'outOfSight.card.foot': 'Mude quando quiser no menu, em Fora de vista.',
};

export default outOfSight;
