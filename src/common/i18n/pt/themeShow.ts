/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const themeShow: Partial<Dictionary> = {
  'themeShow.title': 'Show de temas',
  'themeShow.play': 'Reproduzir o show de temas',
  'themeShow.pause': 'Pausar o show de temas',
  'themeShow.previous': 'Tema anterior',
  'themeShow.next': 'Próximo tema',
  'themeShow.goTo': 'Ir para {name}',
  'themeShow.upNext': 'A seguir: {name}',
  'themeShow.now': 'Em uso agora',
  'themeShow.byHand': 'Você escolheu este',
  'themeShow.byHand.note':
    'O show está pausado para deixar {name}. Aperte Play para continuar.',
  'themeShow.byHand.add': 'Adicionar',
  'themeShow.back': 'Voltar à minha',
  'themeShow.back.note': 'Sua janela está como o show a deixou.',
  'themeShow.every': 'Trocar a cada',
  'themeShow.every.less': 'Menos',
  'themeShow.every.more': 'Mais',
  'themeShow.every.unit': 'Unidade',
  'themeShow.unit.seconds': 's',
  'themeShow.unit.minutes': 'min',
  'themeShow.unit.hours': 'h',
  'themeShow.unit.days': 'dias',
  'themeShow.order': 'Ordem',
  'themeShow.order.list': 'A da lista',
  'themeShow.order.shuffle': 'Aleatória',
  'themeShow.order.shuffle.hint':
    'Cada tema uma vez, em uma nova ordem a cada rodada',
  'themeShow.withPlus': 'Com o Plus',
  'themeShow.remove': 'Tirar {name} do show',
  'themeShow.move': 'Mover {name}',
  'themeShow.move.hint': 'Arraste, ou use as setas para cima e para baixo',
  'themeShow.waiting':
    'Esperando o Plus: {count}. O show continua com os demais.',
  'themeShow.add': 'Adicionar temas',
  'themeShow.none': 'Sem tema',
  'themeShow.empty': 'Seu show está vazio',
  'themeShow.empty.body':
    'Adicione dois temas ou mais e o FluidEQ vai passando de um para o outro.',
  'themeShow.oneMore': 'Falta mais um tema',
  'themeShow.oneMore.body': '{name} já está. Com mais um, o show pode começar.',
  'themeShow.choose': 'Escolher temas',
  'themeShow.card.add': 'Show',
  'themeShow.page.add': 'Adicionar ao seu show',
  'themeShow.addName': '{name} no seu show',
  'themeShow.in': 'No seu show',
  'themeShow.sum': '{count} temas · {time}',
};

export default themeShow;
