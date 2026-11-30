/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** 共有プリセットの評価・レビュー・報告。`en/presetRating.ts` を参照。 */
export default {
  'presetRating.title': '評価',
  'presetRating.count': '{count} 件の評価',
  'presetRating.count.one': '1 件の評価',
  'presetRating.new': '新着',
  'presetRating.outOfFive': '5 つ星中 {value}',
  'presetRating.spreadRow': '星 {stars}：{count}',
  'presetRating.notRated': 'まだ評価していません',
  'presetRating.none': 'まだ評価はありません',
  'presetRating.noneHint': '聴いてから評価してください。',
  'presetRating.ownHint':
    'あなたが共有したプリセットです。リンクから追加した人がここで評価します。',
  'presetRating.yours': 'あなたの評価',
  'presetRating.rate': '評価する',
  'presetRating.change': '変更',
  'presetRating.hidden': '確認が終わるまで、あなたのレビューは非表示です。',
  'presetRating.you': 'あなた',
  'presetRating.member': 'FluidEQ メンバー',
  'presetRating.report': '報告',
  'presetRating.reported': '報告済み',
  'presetRating.reportPreset': 'プリセットを報告',
  'presetRating.reportedPreset': 'このプリセットを報告しました',
  'presetRating.allReviews': 'レビューをすべて表示（{count}）',
  'presetRating.fewerReviews': 'レビューを減らす',
  'presetRating.gone':
    'このプリセットはもう共有されていないため、評価できません。',
  'presetRating.offline': '評価を読み込めませんでした。',
  'presetRating.retry': '再試行',

  'presetRating.rateTitle': '{name} を評価',
  'presetRating.rateLead':
    'あなたの星とコメントは、こことプリセットのページでアカウント名と一緒に表示されます。',
  'presetRating.star.1': 'いまいち',
  'presetRating.star.2': 'まあまあ',
  'presetRating.star.3': '良い',
  'presetRating.star.4': 'とても良い',
  'presetRating.star.5': '最高',
  'presetRating.pickStars': '星を選んでください',
  'presetRating.words': 'ひとこと（任意）',
  'presetRating.wordsPlaceholder': '何が良くて、何で聴きましたか？',
  'presetRating.noLinks': 'リンク不可',
  'presetRating.wordsCount': '{count} / {max}',
  'presetRating.post': '評価を投稿',
  'presetRating.update': '評価を更新',
  'presetRating.remove': '自分の評価を削除',
  'presetRating.cancel': 'キャンセル',
  'presetRating.changeLater': 'あとで同じ場所から変更できます。',

  'presetRating.error.suspended':
    'このアカウントは現在、評価も報告もできません。',
  'presetRating.error.own': 'これはあなた自身のプリセットです。',
  'presetRating.error.takenDown':
    'このプリセットへのあなたの評価は削除されました。',
  'presetRating.error.rateLimited':
    'この 1 時間で多すぎます。あとでもう一度お試しください。',
  'presetRating.error.hasLink':
    'リンクを外してください。レビューにアドレスは書けません。',
  'presetRating.error.tooLong': '280 文字以内にしてください。',
  'presetRating.error.missing': 'このプリセットはもう共有されていません。',
  'presetRating.error.offline': 'FluidEQ のサーバーから応答がありません。',

  'presetRating.reportTitle': '{name} を報告',
  'presetRating.reportReviewTitle': 'このレビューを報告',
  'presetRating.reportLead':
    '何が問題か教えてください。誰が送ったかは作者に見えません。',
  'presetRating.reason.loud': '音が大きすぎる・耳が痛い',
  'presetRating.reason.loudHint': '聴くと痛い、またはひどく音割れする',
  'presetRating.reason.offensive': '不快な名前や言葉',
  'presetRating.reason.offensiveHint': '憎悪、嫌がらせ、成人向けの内容',
  'presetRating.reason.copied': '他人のコピー',
  'presetRating.reason.copiedHint': '他人のプリセットを自分のものとして公開',
  'presetRating.reason.spam': 'スパム・宣伝',
  'presetRating.reason.spamHint': '何かを売り込む名前やレビュー',
  'presetRating.reportNote': '3 件の報告で、確認されるまで非表示になります。',
  'presetRating.send': '報告を送信',
  'presetRating.sending': '送信中…',
} as const;
