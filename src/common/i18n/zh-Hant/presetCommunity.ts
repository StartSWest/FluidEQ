/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** 預設組分頁裡的精選和社群。見 `en/presetCommunity.ts`。 */
export default {
  'presetCommunity.fromPeople': '來自使用者',
  'presetCommunity.featured': '精選',
  'presetCommunity.community': '社群',
  'presetCommunity.pick': 'FluidEQ 精選',
  'presetCommunity.member': '一位 FluidEQ 成員',

  'presetCommunity.sort.label': '排序',
  'presetCommunity.sort.top': '最受歡迎',
  'presetCommunity.sort.new': '最新',
  'presetCommunity.sort.week': '本週',

  'presetCommunity.likes': '讚：{count}。一個讚就是一次四星或五星評分。',
  'presetCommunity.byline': '{author} 分享 · {date}',
  'presetCommunity.trying': '正在播放。選擇其他預設組時，你的聲音就會回來。',
  'presetCommunity.cantTry':
    '你的等化器在 Equalizer APO 自己的檔案裡改過，試聽這個會把它弄丟。加入這個預設組再聽。',
  'presetCommunity.inYours': '已在「你的」中',
  'presetCommunity.copyLink': '複製連結',
  'presetCommunity.linkCopied': '連結已複製',
  'presetCommunity.report': '檢舉這個預設組',
  'presetCommunity.reported': '已檢舉',
  'presetCommunity.more': '更多',
  'presetCommunity.searching': '正在社群中尋找…',

  'presetCommunity.loading': '正在從 FluidEQ 取得預設組…',
  'presetCommunity.offline':
    'FluidEQ 無法連到它的伺服器。請檢查網路後再試一次。',
  'presetCommunity.retry': '再試一次',
  'presetCommunity.empty':
    '這裡還沒有內容。分享一個你的預設組：在「你的」中打開它的 ⋯ 選單，選擇「在社群中展示」。',
  'presetCommunity.emptyWeek':
    '本週還沒有人分享。其餘的在「最受歡迎」和「最新」裡。',

  'presetCommunity.list': '在社群中展示',
  'presetCommunity.unlist': '從社群撤下',
  'presetCommunity.listed': '已在社群',
  'presetCommunity.listedHint':
    '成員可以在「社群」中看到它和你的名字。隨時可以撤下。',
  'presetCommunity.notListed':
    '只有拿到連結的人看得到。在社群中展示，讓所有成員都能找到它。',
  'presetCommunity.listing': '正在儲存…',
  'presetCommunity.unlisted': '已從社群撤下',
  'presetCommunity.notYours': '它來自另一位成員的連結，分享它是對方的事。',
  'presetCommunity.hidden':
    '在 FluidEQ 處理相關檢舉期間已隱藏。如果保留，它會重新出現。',
} as const;
