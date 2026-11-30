/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** 共有プリセットの評価・レビュー・報告。`en/presetRating.ts` を参照。 */
export default {
  'presetRating.reportPreset': 'プリセットを報告',
  'presetRating.reportedPreset': 'このプリセットを報告しました',

  'presetRating.cancel': 'キャンセル',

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
