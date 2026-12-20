/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** Sharing Gaming profiles. See `en/gamingShare.ts`. */
export default {
  'gaming.profile.kind.community': 'Comunidade',
  'gaming.profiles.picks': 'Da galera · Destaques',
  'gaming.profiles.community': 'Da galera · Comunidade',

  'gaming.pick.forGame': 'Para este jogo',
  'gaming.pick.community': 'Comunidade',
  'gaming.pick.featured': 'Destaques',

  'gaming.people.by': 'de {author}',
  'gaming.people.roomOn': 'Sala: {room}',
  'gaming.people.roomCustom': 'sala própria',
  'gaming.people.roomOff': 'Sem Sala',
  'gaming.people.empty':
    'Ninguém compartilhou um perfil gamer ainda. Compartilhe um dos seus e seja o primeiro.',
  'gaming.people.emptyWeek': 'Nada novo foi compartilhado esta semana.',
  'gaming.people.noMatch': 'Nenhum perfil compartilhado corresponde à busca.',
  'gaming.people.offline':
    'Não foi possível carregar a Comunidade. Verifique a conexão e tente de novo.',

  'gaming.trying.mark': 'Experimentando',
  'gaming.trying.chip': 'Experimentando',
  'gaming.trying.text':
    '{name} de {author} está tocando em {game}. Nada é guardado até você usar.',
  'gaming.trying.stop': 'Parar de experimentar',
  'gaming.trying.use': 'Usar para {game}',

  'gaming.details.pick': 'Escolha do FluidEQ',
  'gaming.details.add': 'Adicionar aos Seus',
  'gaming.details.inYours': 'Nos Seus',
  'gaming.details.tryOn': 'Experimentar em {game}',
  'gaming.details.tryingOn': 'Experimentando em {game}',

  'gamingShare.menu.label': 'Compartilhar',
  'gamingShare.menu.show': 'Mostrar na Comunidade',
  'gamingShare.menu.showDetail':
    'Publica no quadro Gaming presets do fórum com seu nome do GitHub.',
  'gamingShare.menu.forum': 'Publicar no fórum…',
  'gamingShare.menu.forumDetail':
    'Abre um novo tópico com o perfil anexado, para escrever sobre ele antes.',
  'gamingShare.menu.link': 'Copiar link',
  'gamingShare.menu.linkDetail':
    'Um link curto para a página deste perfil, na área de transferência.',
  'gamingShare.link.title': 'Adicionar este perfil gamer?',
  'gamingShare.link.fetching': 'Buscando o perfil no FluidEQ…',
  'gamingShare.link.gone':
    'Este perfil não é mais compartilhado. Peça o código dele.',
  'gamingShare.menu.export': 'Exportar para um arquivo',
  'gamingShare.menu.exportDetail':
    'Um arquivo .fluideq-gaming que qualquer pessoa com FluidEQ pode importar.',
  'gamingShare.menu.exported': 'Salvo',
  'gamingShare.menu.update': 'Atualizar na Comunidade',
  'gamingShare.menu.updateDetail':
    'Você mudou desde que publicou. Grava como ele soa agora.',
  'gamingShare.menu.takeOut': 'Tirar da Comunidade',
  'gamingShare.menu.takeOutDetail':
    'Fecha sua publicação. Curtidas e comentários ficam se você mostrar de novo.',

  'gamingShare.import.button': 'Importar',
  'gamingShare.import.hint':
    'Adicione um perfil gamer de uma publicação do fórum, um código ou um arquivo',
  'gamingShare.import.title': 'Importar um perfil gamer',
  'gamingShare.import.dialogHint':
    'Cole uma publicação do fórum ou um código de perfil gamer, ou escolha um arquivo .fluideq-gaming. Só o perfil dentro dele é lido.',
  'gamingShare.import.placeholder': 'Cole aqui…',
  'gamingShare.import.noCode':
    'Este texto não tem nenhum perfil gamer. Cole a publicação inteira ou o código.',
  'gamingShare.import.newer':
    'Este perfil foi feito com um FluidEQ mais novo. Atualize o FluidEQ para lê-lo.',
  'gamingShare.import.damaged':
    'O código do perfil está cortado ou danificado. Copie de novo do início ao fim.',

  'gamingShare.error.newer':
    'Este perfil gamer foi feito com um FluidEQ mais novo.',
  'gamingShare.error.damaged': 'O código deste perfil gamer está danificado.',

  'gamingShare.forum.attached': 'Perfil gamer anexado',
  'gamingShare.forum.remove': 'Remover o perfil',
  'gamingShare.forum.reading': 'Lendo o perfil…',
  'gamingShare.forum.failed':
    'Não foi possível ler o perfil. Remova e anexe de novo.',
  'gamingShare.forum.madeFor': 'Feito para',
  'gamingShare.forum.madeForPlaceholder': 'Jogos, separados por vírgulas',
  'gamingShare.forum.madeForHint':
    'Aparece no cartão, e é assim que um jogo o encontra na lista de perfis.',
  'gamingShare.forum.includeRoom': 'Incluir a Sala',
  'gamingShare.forum.includeRoomHint':
    'A sala em que ele toca nos fones. Deixe de fora para caixas de som.',
  'gamingShare.forum.includeCorrection': 'Incluir minha correção de fone',
  'gamingShare.forum.includeCorrectionHint':
    'Desligado por padrão: serve para o seu fone, não para o deles.',
  'gamingShare.forum.template': 'Feito para: \nOuvido em: \n\nO que faz: ',

  'gamingShare.card.kind': 'Perfil gamer',
  'gamingShare.card.madeFor': 'para {games}',
  'gamingShare.card.footsteps': 'Passos {db}',
  'gamingShare.card.correction': 'Correção de fone',
  'gamingShare.card.add': 'Adicionar aos meus perfis gamer',
  'gamingShare.card.added': 'Nos Seus',

  'gamingShare.text.title': '{name} · Perfil gamer do FluidEQ',
  'gamingShare.text.madeFor': 'Feito para: {games}',
  'gamingShare.text.pasteHint':
    'Qualquer pessoa com FluidEQ pode colar isto em Importar no Gaming Lab.',

  'files.title.exportGaming': 'Exportar perfil gamer',
  'files.type.gamingProfile': 'Perfil gamer do FluidEQ',
} as const;
