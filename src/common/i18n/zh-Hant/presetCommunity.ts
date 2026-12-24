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

  'presetCommunity.sort.label': '排序',
  'presetCommunity.sort.top': '最受歡迎',
  'presetCommunity.sort.new': '最新',
  'presetCommunity.sort.week': '本週',

  'presetCommunity.likes': '按讚：{count}。按讚就是在它的論壇貼文上按 👍。',
  'presetCommunity.byline': '{author} 發布 · {date}',
  'presetCommunity.trying': '正在播放。選擇其他預設組時，你的聲音就會回來。',
  'presetCommunity.cantTry':
    '你的等化器在 Equalizer APO 自己的檔案裡改過，試聽這個會把它弄丟。加入這個預設組再聽。',
  'presetCommunity.inYours': '已在「你的」中',
  'presetCommunity.report': '在 GitHub 上檢舉',
  'presetCommunity.more': '更多',

  'presetCommunity.loading': '正在從論壇取得預設組…',
  'presetCommunity.offline': 'FluidEQ 無法連上論壇。請檢查連線後再試一次。',
  'presetCommunity.retry': '再試一次',
  'presetCommunity.empty':
    '這裡還沒有內容。分享一個你的預設組：在「你的」中打開它的 ⋯ 選單，選擇「在社群中展示」。',
  'presetCommunity.emptyWeek':
    '本週還沒有人分享。其餘的在「最受歡迎」和「最新」裡。',

  'presetCommunity.onForum': '論壇上',
  'presetCommunity.yourPost': '你在論壇上的貼文',
  'presetCommunity.comments': '{count} 則留言',
  'presetCommunity.comments.one': '1 則留言',
  'presetCommunity.noComments': '還沒有留言。',
  'presetCommunity.countsLater': '論壇清單更新後，按讚和留言會顯示在這裡。',
  'presetCommunity.gone': '這則貼文已不在論壇上。',
  'presetCommunity.like': '按讚',
  'presetCommunity.liked': '已按讚',
  'presetCommunity.likeElsewhere':
    '在論壇中開啟貼文，在那裡登入 GitHub 即可按讚。',
  'presetCommunity.review': '在論壇評論',
  'presetCommunity.openPost': '開啟貼文',

  'presetCommunity.list': '在社群中展示',
  'presetCommunity.unlist': '從社群撤下',
  'presetCommunity.update': '在社群中更新',
  'presetCommunity.listed': '已在社群',
  'presetCommunity.listedHint':
    '這是你以 GitHub 名稱發在論壇 Presets 看板的貼文。隨時可以撤下。',
  'presetCommunity.notListed':
    '在社群中展示，就會以你的 GitHub 名稱發到論壇的 Presets 看板，任何人都能試聽。',
  'presetCommunity.changed': '發布後你修改過它。更新貼文，分享它現在的聲音。',
  'presetCommunity.listing': '請稍候…',
  'presetCommunity.unlisted': '已從社群撤下',
  'presetCommunity.updated': '已在社群中更新',
  'presetCommunity.compose':
    '論壇已開啟你的貼文：在那裡登入 GitHub 並按下「發布主題」。',
  'presetCommunity.notYours': '它來自其他成員的貼文，分享權屬於對方。',
  'presetCommunity.signedOut': '請先在論壇中登入 GitHub。',
  'presetCommunity.rateLimited': 'GitHub 要求稍等一下。請稍後再試。',
  'presetCommunity.nameTaken':
    '社群中另一個預設組已使用此名稱。請重新命名你的預設組，然後再次展示。',
  'presetCommunity.unconfigured': '此版本的 FluidEQ 無法在論壇發文。',
  'presetCommunity.failed': '論壇沒有回應。請再試一次。',
} as const;
