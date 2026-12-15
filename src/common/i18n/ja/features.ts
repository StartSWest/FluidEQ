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
  'features.title': '機能',
  'features.preset.everything': 'すべて',
  'features.preset.audio': 'オーディオ処理のみ',
  'features.preset.headphone': 'ヘッドホン EQ のみ',
  'features.preset.own': '自分で選択',
  'features.fixed': 'EQ とオーディオエンジン',
  'features.always': '常にオン',
  'features.stops.dsp': 'オフ：DSP エフェクトは音を処理しません',
  'features.stops.mic': 'オフ：マイクはエフェクトなしで聞こえます',
  'features.stops.games': 'オフ：開いているゲームを監視しません',
  'features.stops.library':
    'オフ：音楽フォルダーのスキャンもプレーヤーもありません',
  'features.stops.karaoke': 'オフ：曲の分離もステージもありません',
  'features.stops.video': 'オフ：内蔵ブラウザーは起動しません',
  'features.stops.share': 'オフ：ネットワーク接続も共有サービスもありません',
  'features.stops.community':
    'オフ：ストアとギャラリーの更新はありません。外観はそのままです',
  'features.offFree': 'オフ：負荷はかかりません',
  'features.welcome.eyebrow': '{product} へようこそ',
  'features.welcome.title': '何に使いますか？',
  'features.welcome.body':
    'オフにしたものは、タブもメモリーもプロセッサー時間も使いません。EQ とオーディオエンジンは常にオンです。メインメニューからいつでも変更できます。',
  'features.welcome.says.everything': 'すべての部分をそのまま',
  'features.welcome.says.audio': 'EQ、DSP、マイク、ゲーミングラボ',
  'features.welcome.says.headphone': 'EQ とヘッドホンの補正',
  'features.welcome.each': '一つずつ選ぶ',
  'features.welcome.start': '始める',
};
