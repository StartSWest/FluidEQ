/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** Sharing Gaming profiles. See `en/gamingShare.ts`. */
export default {
  'gaming.profile.kind.community': '社群',
  'gaming.profiles.picks': '來自大家 · 精選',
  'gaming.profiles.community': '來自大家 · 社群',

  'gaming.pick.forGame': '專為此遊戲',
  'gaming.pick.community': '社群',
  'gaming.pick.featured': '精選',

  'gaming.people.by': '作者 {author}',
  'gaming.people.roomOn': '聆聽室：{room}',
  'gaming.people.roomCustom': '自訂聆聽室',
  'gaming.people.roomOff': '無聆聽室',
  'gaming.people.empty':
    '還沒有人分享遊戲設定檔。分享一個您自己的，成為第一人。',
  'gaming.people.emptyWeek': '本週沒有新的分享。',
  'gaming.people.noMatch': '沒有符合搜尋的分享設定檔。',
  'gaming.people.offline': '無法載入社群。請檢查網路後再試一次。',

  'gaming.trying.mark': '試聽中',
  'gaming.trying.chip': '試聽中',
  'gaming.trying.text':
    '{author} 的 {name} 正在 {game} 上播放。在您使用之前不會儲存任何內容。',
  'gaming.trying.stop': '停止試聽',
  'gaming.trying.use': '用於 {game}',

  'gaming.details.label': '關於 {name}',
  'gaming.details.close': '關閉',
  'gaming.details.pick': 'FluidEQ 精選',
  'gaming.details.ready': 'FluidEQ · 現成',
  'gaming.details.madeFor': '適用遊戲',
  'gaming.details.switches': '它會開啟什麼',
  'gaming.details.add': '加入您的',
  'gaming.details.inYours': '已在您的',
  'gaming.details.tryOn': '在 {game} 上試聽',
  'gaming.details.tryingOn': '正在 {game} 上試聽',

  'gamingShare.menu.label': '分享',
  'gamingShare.menu.show': '在社群中展示',
  'gamingShare.menu.showDetail':
    '以您的 GitHub 名稱發佈到論壇的 Gaming presets 看板。',
  'gamingShare.menu.forum': '發佈到論壇…',
  'gamingShare.menu.forumDetail':
    '開啟一個附上此設定檔的新主題，可先寫幾句介紹。',
  'gamingShare.menu.link': '複製連結',
  'gamingShare.menu.linkSoon': '遊戲設定檔的短連結即將推出。',
  'gamingShare.menu.export': '匯出為檔案',
  'gamingShare.menu.exportDetail':
    '一個 .fluideq-gaming 檔案，任何有 FluidEQ 的人都能匯入。',
  'gamingShare.menu.exported': '已儲存',
  'gamingShare.menu.update': '在社群中更新',
  'gamingShare.menu.updateDetail': '發佈後您修改過它。依現在的聲音更新貼文。',
  'gamingShare.menu.takeOut': '從社群撤下',
  'gamingShare.menu.takeOutDetail':
    '關閉您的貼文。再次展示時，按讚和留言都會保留。',

  'gamingShare.import.button': '匯入',
  'gamingShare.import.hint': '從論壇貼文、代碼或檔案加入遊戲設定檔',
  'gamingShare.import.title': '匯入遊戲設定檔',
  'gamingShare.import.dialogHint':
    '貼上論壇貼文或遊戲設定檔代碼，或選擇一個 .fluideq-gaming 檔案。只會讀取其中的設定檔。',
  'gamingShare.import.placeholder': '貼到這裡…',
  'gamingShare.import.noCode':
    '這段文字中沒有遊戲設定檔。請貼上整篇貼文或代碼。',
  'gamingShare.import.newer':
    '此設定檔由較新版本的 FluidEQ 製作。請更新 FluidEQ 後再讀取。',
  'gamingShare.import.damaged':
    '設定檔代碼不完整或已損壞。請從頭到尾重新複製。',

  'gamingShare.error.newer': '此遊戲設定檔由較新版本的 FluidEQ 製作。',
  'gamingShare.error.damaged': '此遊戲設定檔的代碼已損壞。',

  'gamingShare.forum.attached': '已附上的遊戲設定檔',
  'gamingShare.forum.remove': '移除設定檔',
  'gamingShare.forum.reading': '正在讀取設定檔…',
  'gamingShare.forum.failed': '無法讀取設定檔。請移除後重新附上。',
  'gamingShare.forum.madeFor': '適用遊戲',
  'gamingShare.forum.madeForPlaceholder': '遊戲名稱，以逗號分隔',
  'gamingShare.forum.madeForHint':
    '顯示在卡片上，遊戲也靠它在設定檔清單中找到它。',
  'gamingShare.forum.includeRoom': '包含聆聽室',
  'gamingShare.forum.includeRoomHint':
    '用耳機播放時所在的聆聽室。用喇叭的話請不要包含。',
  'gamingShare.forum.includeCorrection': '包含我的耳機校正',
  'gamingShare.forum.includeCorrectionHint':
    '預設關閉：它適合您的耳機，不適合別人的。',
  'gamingShare.forum.template': '適用遊戲：\n試聽裝置：\n\n它的作用：',

  'gamingShare.card.kind': '遊戲設定檔',
  'gamingShare.card.madeFor': '適用於 {games}',
  'gamingShare.card.footsteps': '腳步聲 {db}',
  'gamingShare.card.correction': '耳機校正',
  'gamingShare.card.add': '加入我的遊戲設定檔',
  'gamingShare.card.added': '已在您的',

  'gamingShare.text.title': '{name} · FluidEQ 遊戲設定檔',
  'gamingShare.text.madeFor': '適用遊戲：{games}',
  'gamingShare.text.pasteHint':
    '任何有 FluidEQ 的人都能把它貼到 Gaming Lab 的匯入中。',

  'files.title.exportGaming': '匯出遊戲設定檔',
  'files.type.gamingProfile': 'FluidEQ 遊戲設定檔',
} as const;
