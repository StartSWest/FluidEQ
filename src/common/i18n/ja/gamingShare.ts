/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** Sharing Gaming profiles. See `en/gamingShare.ts`. */
export default {
  'gaming.profile.kind.community': 'コミュニティ',
  'gaming.profiles.picks': 'みんなの · おすすめ',
  'gaming.profiles.community': 'みんなの · コミュニティ',

  'gaming.pick.forGame': 'このゲーム用',
  'gaming.pick.community': 'コミュニティ',
  'gaming.pick.featured': 'おすすめ',

  'gaming.people.by': '{author} 作',
  'gaming.people.roomOn': 'ルーム: {room}',
  'gaming.people.roomCustom': '独自のルーム',
  'gaming.people.roomOff': 'ルームなし',
  'gaming.people.empty':
    'まだ誰もゲーミングプロファイルを共有していません。最初に自分のものを共有しましょう。',
  'gaming.people.emptyWeek': '今週は新しい共有がありません。',
  'gaming.people.noMatch': '検索に一致する共有プロファイルはありません。',
  'gaming.people.offline':
    'コミュニティを読み込めませんでした。接続を確認してもう一度お試しください。',

  'gaming.trying.mark': '試聴中',
  'gaming.trying.chip': '試聴中',
  'gaming.trying.text':
    '{author} の {name} が {game} で再生中です。使うまで何も保存されません。',
  'gaming.trying.stop': '試すのをやめる',
  'gaming.trying.use': '{game} に使う',

  'gaming.details.pick': 'FluidEQ のおすすめ',
  'gaming.details.add': 'マイに追加',
  'gaming.details.inYours': 'マイに追加済み',
  'gaming.details.tryOn': '{game} で試す',
  'gaming.details.tryingOn': '{game} で試聴中',

  'gamingShare.menu.label': '共有',
  'gamingShare.menu.show': 'コミュニティに表示',
  'gamingShare.menu.showDetail':
    'フォーラムの Gaming presets ボードに GitHub の名前で投稿します。',
  'gamingShare.menu.forum': 'フォーラムに投稿…',
  'gamingShare.menu.forumDetail':
    'プロファイルを添付した新しいトピックを開き、先に説明を書けます。',
  'gamingShare.menu.link': 'リンクをコピー',
  'gamingShare.menu.linkDetail':
    'このプロファイルのページへの短縮リンクをクリップボードにコピーします。',
  'gamingShare.link.title': 'このゲーミングプロファイルを追加しますか？',
  'gamingShare.link.fetching': 'FluidEQ からプロファイルを取得しています…',
  'gamingShare.link.gone':
    'このプロファイルはもう共有されていません。代わりにコードを尋ねてください。',
  'gamingShare.menu.export': 'ファイルに書き出す',
  'gamingShare.menu.exportDetail':
    'FluidEQ があれば誰でもインポートできる .fluideq-gaming ファイルです。',
  'gamingShare.menu.exported': '保存しました',
  'gamingShare.menu.update': 'コミュニティで更新',
  'gamingShare.menu.updateDetail':
    '投稿後に変更されています。今の音で投稿を書き換えます。',
  'gamingShare.menu.takeOut': 'コミュニティから外す',
  'gamingShare.menu.takeOutDetail':
    '投稿を閉じます。もう一度表示すれば、いいねとコメントは残ります。',

  'gamingShare.import.button': 'インポート',
  'gamingShare.import.hint':
    'フォーラムの投稿、コード、ファイルからゲーミングプロファイルを追加',
  'gamingShare.import.title': 'ゲーミングプロファイルをインポート',
  'gamingShare.import.dialogHint':
    'フォーラムの投稿かゲーミングプロファイルのコードを貼り付けるか、.fluideq-gaming ファイルを選んでください。読み込むのは中のプロファイルだけです。',
  'gamingShare.import.placeholder': 'ここに貼り付け…',
  'gamingShare.import.noCode':
    'このテキストにはゲーミングプロファイルがありません。投稿全体かコードを貼り付けてください。',
  'gamingShare.import.newer':
    'このプロファイルは新しい FluidEQ で作られています。読むには FluidEQ を更新してください。',
  'gamingShare.import.damaged':
    'プロファイルのコードが途切れているか壊れています。最初から最後までもう一度コピーしてください。',

  'gamingShare.error.newer':
    'このゲーミングプロファイルは新しい FluidEQ で作られています。',
  'gamingShare.error.damaged':
    'このゲーミングプロファイルのコードは壊れています。',

  'gamingShare.forum.attached': '添付したゲーミングプロファイル',
  'gamingShare.forum.remove': 'プロファイルを外す',
  'gamingShare.forum.reading': 'プロファイルを読み込み中…',
  'gamingShare.forum.failed':
    'プロファイルを読み込めませんでした。外してもう一度添付してください。',
  'gamingShare.forum.madeFor': '対象ゲーム',
  'gamingShare.forum.madeForPlaceholder': 'ゲーム名をカンマ区切りで',
  'gamingShare.forum.madeForHint':
    'カードに表示され、ゲームのプロファイル一覧で見つける手がかりになります。',
  'gamingShare.forum.includeRoom': 'ルームを含める',
  'gamingShare.forum.includeRoomHint':
    'ヘッドホンで再生するときのルームです。スピーカー向けなら外してください。',
  'gamingShare.forum.includeCorrection': 'ヘッドホン補正を含める',
  'gamingShare.forum.includeCorrectionHint':
    '既定ではオフ: あなたのヘッドホン用で、相手のものには合いません。',
  'gamingShare.forum.template': '対象ゲーム: \n試聴環境: \n\nどんな効果か: ',

  'gamingShare.card.kind': 'ゲーミングプロファイル',
  'gamingShare.card.madeFor': '{games} 向け',
  'gamingShare.card.footsteps': '足音 {db}',
  'gamingShare.card.correction': 'ヘッドホン補正',
  'gamingShare.card.add': 'マイ ゲーミングプロファイルに追加',
  'gamingShare.card.added': 'マイに追加済み',

  'gamingShare.text.title': '{name} · FluidEQ ゲーミングプロファイル',
  'gamingShare.text.madeFor': '対象ゲーム: {games}',
  'gamingShare.text.pasteHint':
    'FluidEQ があれば Gaming Lab のインポートに貼り付けられます。',

  'files.title.exportGaming': 'ゲーミングプロファイルを書き出す',
  'files.type.gamingProfile': 'FluidEQ ゲーミングプロファイル',
} as const;
