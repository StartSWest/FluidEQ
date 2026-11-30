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
  'presetCommunity.member': 'FluidEQ のメンバー',

  'presetCommunity.sort.label': '並び順',
  'presetCommunity.sort.top': '人気',
  'presetCommunity.sort.new': '新着',
  'presetCommunity.sort.week': '今週',

  'presetCommunity.likes':
    'いいね: {count}。いいねは星 4 つか 5 つの評価です。',
  'presetCommunity.byline': '{author} が共有 · {date}',
  'presetCommunity.trying':
    '再生中です。別のものを選ぶと、あなたのサウンドに戻ります。',
  'presetCommunity.cantTry':
    'イコライザーが Equalizer APO 自身のファイルで変更されているため、試すとその変更が失われます。聴くにはプリセットを追加してください。',
  'presetCommunity.inYours': '自分のにあります',
  'presetCommunity.copyLink': 'リンクをコピー',
  'presetCommunity.linkCopied': 'リンクをコピーしました',
  'presetCommunity.report': 'このプリセットを報告',
  'presetCommunity.reported': '報告済み',
  'presetCommunity.more': 'さらに表示',
  'presetCommunity.searching': 'コミュニティを検索しています…',

  'presetCommunity.loading': 'FluidEQ からプリセットを取得しています…',
  'presetCommunity.offline':
    'FluidEQ がサーバーに接続できませんでした。接続を確認して、もう一度お試しください。',
  'presetCommunity.retry': '再試行',
  'presetCommunity.empty':
    'まだ何もありません。自分のプリセットを共有しましょう。「自分の」でその ⋯ メニューを開き、「コミュニティに表示」を選びます。',
  'presetCommunity.emptyWeek':
    '今週はまだ共有がありません。ほかは「人気」と「新着」にあります。',

  'presetCommunity.list': 'コミュニティに表示',
  'presetCommunity.unlist': 'コミュニティから外す',
  'presetCommunity.listed': 'コミュニティに表示中',
  'presetCommunity.listedHint':
    'メンバーは「コミュニティ」で、あなたの名前と一緒に見つけられます。いつでも外せます。',
  'presetCommunity.notListed':
    'リンクを知っている人だけが見られます。コミュニティに表示すると、すべてのメンバーが見つけられます。',
  'presetCommunity.listing': '保存しています…',
  'presetCommunity.unlisted': 'コミュニティから外しました',
  'presetCommunity.notYours':
    '別のメンバーのリンクから来たものなので、共有するのはその人です。',
  'presetCommunity.hidden':
    'FluidEQ が報告を確認している間は非表示です。残すと判断されれば戻ります。',
} as const;
