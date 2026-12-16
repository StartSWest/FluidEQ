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
  'features.offFree': 'Desligado: não gasta nada',
  'features.welcome.eyebrow': 'Boas-vindas ao {product}',
  'features.welcome.title': 'Para que você vai usar?',
  'features.welcome.body':
    'O que você deixar desligado não ocupa aba, memória nem tempo de processador. O EQ e o motor de áudio estão sempre ligados. Você pode mudar isso quando quiser no menu principal.',
  'features.welcome.each': 'Escolher uma por uma',
  'features.welcome.start': 'Começar',
  'features.preset.player': 'Som e player',
  'features.presetFor.everything':
    'Para todo o FluidEQ: todas as partes ligadas',
  'features.presetFor.player':
    'Para ouvir suas músicas: todo o som, a Biblioteca e o Karaokê',
  'features.presetFor.audio':
    'Para ajustar o som de cada programa: EQ, DSP, Microfone e Laboratório gamer',
  'features.presetFor.headphone': 'Só para fones corrigidos: apenas o EQ',
  'features.dspOff.hint': 'DSP desligado: {rack}',
  'features.dspOff.notes':
    'O DSP está desligado, então o rack deste preset não está tocando. A curva dele continua tocando no EQ principal.',
  'features.dspOff.turnOn': 'Ligar o DSP para o som completo',
  'features.dspOff.editing':
    'O DSP está desligado: você está editando só a curva. O rack fica como está, para quando o DSP estiver ligado.',
  'features.dspOff.browse': 'Ver presets',
};
