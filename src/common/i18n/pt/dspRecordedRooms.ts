/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Recorded rooms in the Room's page: the menu's group, its two dialogs, and
 * why a file somebody picked is no room (`dsp.room.recorded.*`).
 */
export default {
  'dsp.room.recorded.title': 'Salas gravadas',
  'dsp.room.recorded.mine': 'Minhas salas',
  'dsp.room.recorded.library': 'Biblioteca de salas',
  'dsp.room.recorded.hint':
    'Salas de verdade, como alguém sentado nelas ouvia os alto-falantes.',
  'dsp.room.recorded.stereo': 'Estéreo',
  'dsp.room.recorded.count': '{count} alto-falantes',
  'dsp.room.recorded.own': 'Gravação sua',
  'dsp.room.recorded.where': 'Onde',
  'dsp.room.recorded.speakers': 'Alto-falantes',
  'dsp.room.recorded.reverb': 'Reverberação',
  'dsp.room.recorded.recordedWith': 'Gravada com',
  'dsp.room.recorded.credit': 'Autoria',
  'dsp.room.recorded.adapted': '{names}. Adaptada para o FluidEQ.',
  'dsp.room.recorded.licence': 'Licença',
  'dsp.room.recorded.use': 'Usar esta sala',
  'dsp.room.recorded.pickFiles': 'Escolher arquivos',
  'dsp.room.recorded.pickFolder': 'Escolher uma pasta',
  'dsp.room.recorded.pickHint':
    'Arquivos WAV, uma pasta com eles, um arquivo do HeSuVi ou do Impulcifer, ou uma configuração do Equalizer APO.',
  'dsp.room.recorded.empty': 'Você ainda não tem salas suas',
  'dsp.room.recorded.mirrored': 'feito a partir do alto-falante oposto',
  'dsp.room.recorded.leftOut':
    'O equalizador desta configuração não faz parte da sala e ficou de fora.',
  'dsp.room.recorded.name': 'Nome',
  'dsp.room.recorded.dummyHead': 'Uma cabeça artificial',
  'dsp.room.recorded.ownEars': 'Meus próprios ouvidos, com o fone já corrigido',
  'dsp.room.recorded.save': 'Salvar e usar',
  'dsp.room.recorded.remove': 'Remover',
  'dsp.room.recorded.doubled':
    'Esta sala já corrige o seu fone, e a correção do fone também está ativada.',
  'dsp.room.recorded.resting':
    'Distância, Tamanho, Paredes, Cabeça e o lugar dos alto-falantes vêm com a gravação.',
  'dsp.room.recorded.missing': 'A gravação desta sala não foi encontrada',
  'dsp.room.recorded.engineOld':
    'As salas gravadas precisam do FluidEQ Engine mais recente. A Sala começa assim que o motor for atualizado.',
  'dsp.room.recorded.refused.oneEar':
    'Este arquivo tem só um canal por alto-falante. Uma sala precisa de dois: um para cada ouvido.',
  'dsp.room.recorded.refused.channels':
    'O número de canais deste arquivo não corresponde a nenhum tipo de sala que o FluidEQ conheça.',
  'dsp.room.recorded.refused.mixed':
    'Estes arquivos não são da mesma sala: as taxas de amostragem ou os canais são diferentes.',
  'dsp.room.recorded.refused.noFront':
    'Não há um par de alto-falantes à frente nesta gravação.',
  'dsp.room.recorded.refused.noRoom': 'Esta configuração não forma uma sala.',
  'dsp.room.recorded.refused.network':
    'Esta configuração aponta para um arquivo em uma rede, que o FluidEQ não abre.',
  'dsp.room.recorded.refused.missingFile':
    'Um arquivo de que esta sala precisa não está no lugar.',
  'dsp.room.recorded.refused.noFiles': 'Não há arquivos WAV aqui.',
  'dsp.room.recorded.refused.tooLarge': 'É grande demais para ser uma sala.',
};
