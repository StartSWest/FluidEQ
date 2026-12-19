/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Curve filter's card, on the DSP page and in the Gaming Lab alike
 * (Ivan, 2026-12-02, "One Curve filter"), and the rail's mark on a filter
 * changed since its preset was picked. In a file of its own, as the other
 * stages' are: `dsp.ts` is past the size this project allows.
 */
export default {
  'dsp.curve.title': 'Curva',
  'dsp.curve.startFrom': 'Começar de',
  'dsp.curve.startFromHint':
    'Carregue a curva de um preset de gênero, de um perfil gamer ou de uma das Minhas curvas',
  'dsp.curve.group.presets': 'Presets de gênero',
  'dsp.curve.group.saved': 'Seus presets',
  'dsp.curve.group.gaming': 'Perfis gamer',
  'dsp.curve.group.mine': 'Minhas curvas',
  'dsp.curve.changedFrom': 'Alterada a partir de {name}',
  'dsp.curve.putBack': 'Devolver a curva de {name} ao que era',
  'dsp.curve.strength': 'Intensidade',
  'dsp.curve.addBand': 'Adicionar banda',
  'dsp.curve.removeBand': 'Remover banda',
  'dsp.curve.bands': 'Bandas da curva',
  'dsp.curve.empty':
    'Nenhuma curva tocando. Comece de um preset de gênero, de um perfil gamer ou de uma das Minhas curvas.',
  'dsp.curve.descPlaying':
    'O timbre de {name}, tocando sobre Seu EQ. Arraste um ponto para mudá-lo.',
  'dsp.curve.descChanged':
    'O timbre de {name}, alterado. A linha tracejada é {name} como veio.',
  'dsp.curve.descDraft':
    'A curva da sua cópia. Nada é guardado até você pressionar Salvar preset.',
  'dsp.curve.descGame':
    '{name}, a cópia deste jogo. O que você mudar aqui fica com {game}.',
  'dsp.curve.descNone':
    'O timbre de um preset ou de um jogo, tocando sobre Seu EQ.',
  'dsp.rail.changed': 'Alterado desde que o preset foi escolhido',
};
