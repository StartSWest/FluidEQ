/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** プリセットタブのおすすめとコミュニティ。`en/presetCommunity.ts` を参照。 */
export default {
  'presetCommunity.fromPeople': 'みんなから',
  'presetCommunity.featured': 'おすすめ',
  'presetCommunity.community': 'コミュニティ',
  'presetCommunity.pick': 'FluidEQ のおすすめ',

  'presetCommunity.sort.label': '並び順',
  'presetCommunity.sort.top': '人気',
  'presetCommunity.sort.new': '新着',
  'presetCommunity.sort.week': '今週',

  'presetCommunity.likes':
    'いいね: {count}。いいねはフォーラム投稿への 👍 です。',
  'presetCommunity.byline': '{author} が投稿 · {date}',
  'presetCommunity.trying':
    '再生中です。別のものを選ぶと、あなたのサウンドに戻ります。',
  'presetCommunity.cantTry':
    'イコライザーが Equalizer APO 自身のファイルで変更されているため、試すとその変更が失われます。聴くにはプリセットを追加してください。',
  'presetCommunity.inYours': '自分のにあります',
  'presetCommunity.report': 'GitHub で報告',
  'presetCommunity.more': 'さらに表示',

  'presetCommunity.loading': 'フォーラムからプリセットを取得中…',
  'presetCommunity.offline':
    'FluidEQ がフォーラムに接続できませんでした。接続を確認して、もう一度お試しください。',
  'presetCommunity.retry': '再試行',
  'presetCommunity.empty':
    'まだ何もありません。自分のプリセットを共有しましょう。「自分の」でその ⋯ メニューを開き、「コミュニティに表示」を選びます。',
  'presetCommunity.emptyWeek':
    '今週はまだ共有がありません。ほかは「人気」と「新着」にあります。',

  'presetCommunity.onForum': 'フォーラム',
  'presetCommunity.yourPost': 'フォーラムのあなたの投稿',
  'presetCommunity.comments': 'コメント {count} 件',
  'presetCommunity.comments.one': 'コメント 1 件',
  'presetCommunity.noComments': 'まだコメントはありません。',
  'presetCommunity.countsLater':
    'フォーラムの一覧が更新されると、いいねとコメントがここに表示されます。',
  'presetCommunity.gone': 'この投稿はもうフォーラムにありません。',
  'presetCommunity.like': 'いいね',
  'presetCommunity.liked': 'いいね済み',
  'presetCommunity.likeElsewhere':
    'フォーラムで投稿を開きます。いいねするにはそこで GitHub にサインインします。',
  'presetCommunity.review': 'フォーラムでレビュー',
  'presetCommunity.openPost': '投稿を開く',

  'presetCommunity.list': 'コミュニティに表示',
  'presetCommunity.unlist': 'コミュニティから外す',
  'presetCommunity.update': 'コミュニティで更新',
  'presetCommunity.listed': 'コミュニティに表示中',
  'presetCommunity.listedHint':
    'フォーラムの Presets ボードにある、GitHub の名前でのあなたの投稿です。いつでも外せます。',
  'presetCommunity.notListed':
    'コミュニティに表示すると、GitHub の名前でフォーラムの Presets ボードに投稿され、誰でも試せるようになります。',
  'presetCommunity.changed':
    '投稿後に変更しています。今の音を共有するには投稿を更新してください。',
  'presetCommunity.listing': '処理中…',
  'presetCommunity.unlisted': 'コミュニティから外しました',
  'presetCommunity.updated': 'コミュニティで更新しました',
  'presetCommunity.compose':
    'フォーラムで投稿画面を開きました。そこで GitHub にサインインして「トピックを投稿」を押してください。',
  'presetCommunity.notYours':
    'ほかのメンバーの投稿から来たものなので、共有するのはその人です。',
  'presetCommunity.signedOut':
    '先にフォーラムで GitHub にサインインしてください。',
  'presetCommunity.rateLimited':
    'GitHub から少し待つよう求められています。後でもう一度お試しください。',
  'presetCommunity.nameTaken':
    'コミュニティの別のプリセットがすでにこの名前を使っています。名前を変えてから、もう一度表示してください。',
  'presetCommunity.unconfigured':
    'この FluidEQ のビルドはフォーラムに投稿できません。',
  'presetCommunity.failed':
    'フォーラムから応答がありません。もう一度お試しください。',
} as const;
