/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The main menu's Features column and the first launch's choice of parts
 * (`common/features.ts`): which parts of FluidEQ run, and what each one
 * stops when it is switched off.
 */
export default {
  'features.title': 'Recursos',
  'features.preset.everything': 'Tudo',
  'features.preset.audio': 'Só processamento de áudio',
  'features.preset.headphone': 'Só EQ dos fones',
  'features.preset.own': 'Sua própria escolha',
  'features.fixed': 'EQ e motor de áudio',
  'features.always': 'Sempre ligados',
  'features.stops.dsp': 'Desligado: os efeitos DSP deixam de processar o som',
  'features.stops.mic': 'Desligado: seu microfone é ouvido sem os efeitos',
  'features.stops.games': 'Desligado: nada observa qual jogo está aberto',
  'features.stops.library':
    'Desligado: sem varredura das pastas de música e sem player',
  'features.stops.karaoke': 'Desligado: sem separação de músicas e sem palco',
  'features.stops.video': 'Desligado: o navegador integrado nunca é iniciado',
  'features.stops.share':
    'Desligado: sem conexões de rede e sem serviço de compartilhamento',
  'features.stops.community':
    'Desligado: sem novidades da Loja ou da galeria; sua aparência continua',
  'features.offFree': 'Desligado: não gasta nada',
  'features.welcome.eyebrow': 'Boas-vindas ao {product}',
  'features.welcome.title': 'Para que você vai usar?',
  'features.welcome.body':
    'O que você deixar desligado não ocupa aba, memória nem tempo de processador. O EQ e o motor de áudio estão sempre ligados. Você pode mudar isso quando quiser no menu principal.',
  'features.welcome.says.everything': 'Todas as partes, como vem',
  'features.welcome.says.audio': 'EQ, DSP, Microfone e Laboratório gamer',
  'features.welcome.says.headphone': 'O EQ e a correção dos seus fones',
  'features.welcome.each': 'Escolher uma por uma',
  'features.welcome.start': 'Começar',
};
