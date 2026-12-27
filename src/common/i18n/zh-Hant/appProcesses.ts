/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import type en from '../en/appProcesses';

const appProcesses: Record<keyof typeof en, string> = {
  'app.processes.menu': '處理程序…',
  'app.processes.eyebrow': '處理程序',
  'app.processes.hint':
    'Windows 會用應用程式的名稱來稱呼這裡的每一個，因為它們都是同一個程式。以下是每個處理程序實際為 FluidEQ 做的事。',
  'app.processes.hintSplit':
    '這樣拆分是刻意的：介面、繪圖和聲音各自獨立執行，因此視窗再忙也不會讓音樂停頓，某一部分出錯也不會拖垮其他部分。',
  'app.processes.process': '處理程序',
  'app.processes.pid': 'PID',
  'app.processes.memory': '記憶體',
  'app.processes.cpu': 'CPU',
  'app.processes.thisWindow': '這個視窗',
  'app.processes.unmeasured': '破折號表示尚未取得測量值。',
  'app.processes.scene':
    '{place}：{name}，{fps} fps，每影格 {ms} ms，以 {drawn} 繪製、顯示為 {shown}',
  'app.processes.sceneRate':
    '{place}：{name}，{fps} fps，以 {drawn} 繪製、顯示為 {shown}',
  'app.processes.place.graph': '圖表場景',
  'app.processes.place.studio': '工作室舞台',
  'app.processes.name.window': '介面',
  'app.processes.what.window':
    '你正在看的視窗：曲線、媒體庫、播放器和所有控制項。每個視窗一個處理程序，因此大量重繪不會讓聲音停頓。場景在其中的獨立執行緒上執行，所以再重的場景也不會拖慢控制項。',
  'app.processes.name.core': '應用程式核心',
  'app.processes.what.core':
    '沒有視窗的部分。它保存你的設定、與音訊裝置和系統等化器溝通、檢查更新，並啟動此清單中的其他所有項目。',
  'app.processes.name.engine': '音訊引擎（C++）',
  'app.processes.what.engine':
    'FluidEQ 自己的引擎。一邊解碼你播放的內容，一邊套用等化器。它是獨立於其他部分的程式，因此 Windows 會把它分開列出。',
  'app.processes.name.graphics': '圖形',
  'app.processes.what.graphics':
    '用顯示卡繪製畫面上的一切：頻譜、曲線、所有動畫和場景。只要有東西在動就會忙碌；它不執行任何 AI 模型。',
  'app.processes.name.shareCapture': '音訊擷取',
  'app.processes.what.shareCapture':
    '在等化器之前擷取這台電腦播放的聲音，供「分享音訊」、第二輸出和智慧校正使用。只有在使用其中之一時才會執行。',
  'app.processes.name.sharePlayback': '分享音訊播放',
  'app.processes.what.sharePlayback':
    '播放另一個 FluidEQ 分享給這台電腦的聲音，並啟動音訊擷取，讓這台電腦送出的內容絕不會把那些聲音帶回去。只有在使用其中之一時才會執行。',
  'app.processes.name.volume': '系統音量',
  'app.processes.what.volume':
    '讓 FluidEQ 的音量滑桿跟隨 Windows 的音量和靜音狀態，並在你移動滑桿時設定它。只有在滑桿顯示於畫面上時才會執行。',
  'app.processes.name.games': '遊戲偵測',
  'app.processes.what.games':
    '告訴 FluidEQ 哪個程式在最前面，讓你一切換到遊戲就啟用它自己的聲音。只有在某個遊戲有自己的聲音，或遊戲實驗室開啟時才會執行。',
  'app.processes.name.gameCard': '遊戲通知',
  'app.processes.what.gameCard':
    '桌面上的通知：遊戲啟動時告訴你它的聲音已啟用，關閉遊戲時告訴你音樂的聲音已恢復。顯示幾秒後自動關閉。',
  'app.processes.name.awayCard': '不在眼前時的詢問',
  'app.processes.what.awayCard':
    '桌面上的通知：影片或卡拉 OK 歌曲正在播放而 FluidEQ 不在眼前時，詢問是繼續播放，還是停止並釋放記憶體。在你回答或讓視窗回到眼前之前，它會一直顯示。',
  'app.processes.name.ornaments': '視窗裝飾',
  'app.processes.what.ornaments': '視窗主題掛在視窗外面的彩燈和圖片。',
  'app.processes.name.trayMenu': '系統匣選單',
  'app.processes.what.trayMenu':
    '工作列系統匣中 FluidEQ 圖示的選單。指標停在圖示上或選單開啟時才會存在，之後就會消失。',
  'app.processes.name.outputs': '輸出裝置監控',
  'app.processes.what.outputs':
    '接收 Windows 關於輸出接上、拔除或變更的通知，讓 FluidEQ 即使視窗隱藏也能切換到該輸出的設定檔。只要 FluidEQ 在執行，它就會執行。',
  'app.processes.name.soundCore': '聲音核心',
  'app.processes.what.soundCore':
    '只要 FluidEQ 在執行，不論視窗處於什麼狀態，都讓音訊引擎持續套用你的聲音；如果 FluidEQ 沒有取消聲音就結束，它會取消所有輸出上的聲音。只要 FluidEQ 在執行，它就會執行。',
  'app.processes.name.mediaWatch': '其他應用程式的媒體',
  'app.processes.what.mediaWatch':
    '讀取 Spotify、瀏覽器或其他播放器正在播放的內容，讓播放列能顯示並控制它。FluidEQ 不再需要時就會停止。',
  'app.processes.name.models': '卡拉 OK 模型',
  'app.processes.what.models':
    '製作卡拉 OK 時，將人聲與音樂分離並追蹤歌手的音高。首次需要時才會啟動，而且獨立執行，因此模型出錯也不會讓應用程式當掉。',
  'app.processes.name.libraryScan': '媒體庫掃描',
  'app.processes.what.libraryScan':
    '媒體庫掃描時讀取你的音樂資料夾：標籤、長度和封面圖片。開始掃描時啟動，結束時關閉。',
  'app.processes.name.sound': '瀏覽器聲音',
  'app.processes.what.sound':
    'Chromium 自己的音訊，供「線上媒體」分頁和網頁播放的聲音使用。你的音樂不會經過它。',
  'app.processes.name.network': '網路',
  'app.processes.what.network':
    '負責檢查更新、封面圖片，以及「線上媒體」分頁載入的所有內容。這裡的其他處理程序都不會連上網路。',
  'app.processes.name.devices': '裝置清單',
  'app.processes.what.devices':
    '應用程式詢問 Windows 有哪些音訊裝置時，由 Chromium 啟動；同一個請求也會列出視訊裝置。它不會開啟攝影機，也不會錄下任何內容。',
  'app.processes.name.page': '網頁',
  'app.processes.what.page':
    '在「線上媒體」分頁中開啟的網頁。它在自己的處理程序中執行，與介面分開。',
  'app.processes.name.systemEngine': 'FluidEQ 引擎（Windows 音訊）',
  'app.processes.what.systemEngine':
    '在 Windows 自己的音訊服務中執行的等化器，會套用到你聽到的所有聲音。Windows 讓音效卡的效果也共用該服務，因此會顯示其記憶體和 CPU，但不計入總數。',
  'app.processes.name.meter': '處理程序監測',
  'app.processes.what.meter':
    '以工作管理員的方式測量此清單中的數值，因此加總得起來。只有在此清單開啟時才會執行。',
  'app.processes.name.lighting': '動態照明',
  'app.processes.what.lighting':
    '把場景的顏色傳給支援 Windows Dynamic Lighting 的裝置。只有在燈光開啟或其頁面開啟時才會執行。',
  'app.processes.name.helper': '輔助程式',
  'app.processes.what.helper':
    'Chromium 視需要啟動的服務。FluidEQ 從不指名要求它。',
  'app.processes.gpu': 'GPU',
  'app.processes.gpuMemory': 'GPU 記憶體',
  'app.processes.io': 'I/O',
  'app.processes.memoryHelp':
    '每個處理程序單獨占用的記憶體，與工作管理員的「記憶體」欄相同。多個處理程序共用的記憶體不計入任何一個數值，兩邊都是如此。',
  'app.processes.cpuHelp':
    '最近兩秒內占全部處理器的比例，算法與工作管理員的「詳細資料」索引標籤相同。',
  'app.processes.gpuHelp':
    '最近兩秒內最忙碌的圖形引擎使用率，與工作管理員的 GPU 欄相同。下方是哪個引擎。FluidEQ 被遮住或最小化時不繪製任何內容，所以工作管理員蓋在上面時，該欄會降到 0%。',
  'app.processes.gpuMemoryHelp':
    '顯示卡本身的記憶體。下方是顯示卡借用的電腦記憶體。',
  'app.processes.ioHelp':
    '每秒的全部讀寫：不只是檔案，也包括 FluidEQ 各處理程序之間傳遞工作，例如介面把繪圖交給圖形處理程序，這會在雙方各算一次。工作管理員「磁碟」欄中僅限磁碟的數值，Windows 只提供給以系統管理員身分執行的程式。',
  'app.processes.megabytes': '{value} MB',
  'app.processes.megabytesPerSecond': '{value} MB/s',
  'app.processes.gpuShared': '共用 +{value} MB',
  'app.processes.started': '也計入此列，由此處理程序啟動：{names}',
  'app.processes.totalLabel': 'FluidEQ 合計',
  'app.processes.totalWhat':
    '上方所有列，但不含與其他程式共用的 Windows 音訊服務。FluidEQ 只是為你開啟的程式（例如瀏覽器）不屬於 FluidEQ，不會列出。',
  'app.processes.resize':
    '拖曳以調整「{column}」的寬度。按兩下可恢復原本的寬度。',
  'app.processes.counted': '每個數值統計什麼',
  'app.processes.ended': '已結束',
  'app.processes.noScene': '沒有正在播放的場景。',
  'app.processes.sharedTag': '不計入合計',
  'app.processes.name.crashReporter': '當機回報',
  'app.processes.what.crashReporter':
    'Chromium 的當機回報程式。它幾乎不占資源地等待，只有在這些處理程序之一當機時才寫報告。',
  'app.processes.name.chatRelay': '工作室聊天中繼（開發）',
  'app.processes.what.chatRelay':
    '在開發版重新啟動時讓工作室的聊天繼續運作。安裝版 FluidEQ 沒有它。',
  'app.processes.name.studioChat': '工作室聊天',
  'app.processes.what.studioChat':
    '為工作室聊天工作的你自己的 Claude Code，它為該聊天執行的每個程式都計入此列。',
};

export default appProcesses;
