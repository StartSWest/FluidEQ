/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const video = {
  'video.sites': '影片網站',
  'video.railSites': '網站',
  'video.recentEmpty': '你搜尋過的內容會顯示在這裡，點一下即可再次搜尋。',
  'video.matchOn': '開啟',
  'video.loading': '正在載入頁面',
  'video.back': '返回',
  'video.forward': '前進',
  'video.reload': '重新載入',
  'video.stop': '停止',
  'video.searchAria': '搜尋目前的網站',
  'video.searchOn': '搜尋 {site}',
  'video.searchGo': '搜尋',
  'video.searchClear': '清除搜尋',
  'video.searchRecent': '最近的搜尋',
  'video.searchForget': '忘記「{term}」',
  'video.searchForgetAll': '清除最近的搜尋',
  'video.adBlock': '封鎖廣告',
  'video.adBlockHint': '略過 YouTube 上的影片廣告並隱藏廣告版位。',
  'video.matchColours': '配合 FluidEQ 配色',
  'video.matchColoursHint':
    '只在你的螢幕上，將此網站的頁面顏色配合 FluidEQ。影片、圖片、廣告和標誌絕不會改變。',
  'video.matchColoursUnavailable':
    '此網站保留自己的顏色：它的頁面是淺色的，而且演出者會設計自己的頁面。',
  'video.signOut': '登出所有網站',
  'video.signOutBusy': '正在登出…',
  'video.signOutHint': '清除播放器保存的所有 Cookie、登入資訊和快取頁面。',
  'video.signOutDone': '已登出',
  'video.signOutFailed': '無法登出',
  'video.blockedTitle': '該連結通往播放器之外',
  'video.openInBrowser': '在瀏覽器中開啟',
  'video.downloadChoosing': '選擇儲存此檔案的位置',
  'video.downloadSaving': '正在儲存 {file}',
  'video.downloadComplete': '已儲存到你的電腦',
  'video.downloadFailed': '無法儲存下載的檔案',
  'video.downloadProgress': '下載進度',
  'video.downloadCopyPath': '複製路徑',
  'video.downloadCopied': '已複製路徑',
  'video.downloadShowFolder': '在資料夾中顯示',
} satisfies Partial<Dictionary>;

export default video;
