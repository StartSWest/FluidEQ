/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const studioStarter = {
  'studioStarter.labels': '標籤',
  'studioStarter.labelsHint': '場景的每個部分聆聽什麼',
  'studioStarter.spectrum': '頻譜',
  'studioStarter.label.mids': '天空轉為暖色',
  'studioStarter.label.treble': '火花閃爍',
  'studioStarter.label.bass': '球體膨脹並發光',
  'studioStarter.label.spectrum': '圓環：低音在下，高音在上',
  'studioStarter.label.beat': '漣漪掠過地面',
  'studioStarter.label.drop': '圓環張開，顏色變換',
  'studioStarter.label.bars': '柱條各在自己的頻率上，低音在左',
  'studioStarter.label.barsDrop': '柱條閃亮，顏色轉變',
  'studioStarter.title': '從這裡開始',
  'studioStarter.count': '{total} 項中已完成 {done} 項',
  'studioStarter.close': '關閉指南',
  'studioStarter.step.heard': '播放歌曲',
  'studioStarter.step.heardHint': '用任何播放器都可以，舞台會自動回應。',
  'studioStarter.step.dial': '轉動一個旋鈕',
  'studioStarter.step.dialHint':
    '在「調整」中。旋鈕就是使用者可以在你的場景中調整的部分。',
  'studioStarter.step.asked': '請你的 AI 做一項修改',
  'studioStarter.step.askedHint': '選一個點子，或用你自己的話說。',
  'studioStarter.step.publish': '發布',
  'studioStarter.step.publishHint':
    '完成並在你的圖表上測試過後，其他人就能在畫廊中找到它。',
  'studioStarter.ideas': '可以提出的點子',
  'studioStarter.idea.line': '把柱條變成一條發光曲線',
  'studioStarter.idea.peaks': '給柱條加上會停留並緩緩落下的峰帽',
  'studioStarter.idea.led': '把柱條變成 LED 電平表的格子',
  'studioStarter.idea.mirror': '把柱條鏡像成一道波形',
  'studioStarter.idea.sunset': '把天空換成夕陽的顏色',
  'studioStarter.idea.calm': '讓它在慢歌時更平靜',
} satisfies Partial<Dictionary>;

export default studioStarter;
