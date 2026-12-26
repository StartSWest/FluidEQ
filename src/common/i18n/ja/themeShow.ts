/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const themeShow: Partial<Dictionary> = {
  'themeShow.title': 'テーマショー',
  'themeShow.play': 'テーマショーを再生',
  'themeShow.pause': 'テーマショーを一時停止',
  'themeShow.previous': '前のテーマ',
  'themeShow.next': '次のテーマ',
  'themeShow.goTo': '{name}に切り替える',
  'themeShow.upNext': '次: {name}',
  'themeShow.now': '使用中',
  'themeShow.byHand': '自分で選んだテーマ',
  'themeShow.byHand.note':
    '{name}のままにするため、ショーを一時停止しています。再生を押すと続きます。',
  'themeShow.byHand.add': '追加',
  'themeShow.back': '元に戻す',
  'themeShow.back.note': 'ウィンドウはショーが止まったときのままです。',
  'themeShow.every': '切り替え間隔',
  'themeShow.every.less': '減らす',
  'themeShow.every.more': '増やす',
  'themeShow.every.unit': '単位',
  'themeShow.unit.seconds': '秒',
  'themeShow.unit.minutes': '分',
  'themeShow.unit.hours': '時間',
  'themeShow.unit.days': '日',
  'themeShow.order': '順番',
  'themeShow.order.list': 'リスト順',
  'themeShow.order.shuffle': 'シャッフル',
  'themeShow.order.shuffle.hint':
    'すべてのテーマを1回ずつ、周ごとに新しい順番で',
  'themeShow.withPlus': 'Plusで使用可',
  'themeShow.remove': '{name}をショーから外す',
  'themeShow.move': '{name}を移動',
  'themeShow.move.hint': 'ドラッグするか、上下の矢印キーを使います',
  'themeShow.waiting': 'Plus待ち: {count}。ほかのテーマでショーは続きます。',
  'themeShow.add': 'テーマを追加',
  'themeShow.none': 'テーマなし',
  'themeShow.empty': 'ショーは空です',
  'themeShow.empty.body':
    'テーマを2つ以上追加すると、FluidEQが順に切り替えます。',
  'themeShow.oneMore': 'あと1つ',
  'themeShow.oneMore.body':
    '{name}が入っています。もう1つ追加するとショーを始められます。',
  'themeShow.choose': 'テーマを選ぶ',
  'themeShow.card.add': 'ショー',
  'themeShow.page.add': 'ショーに追加',
  'themeShow.addName': 'ショーの{name}',
  'themeShow.in': 'ショーに追加済み',
  'themeShow.sum': 'テーマ{count}個 · {time}',
};

export default themeShow;
