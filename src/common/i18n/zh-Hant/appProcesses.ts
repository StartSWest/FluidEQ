/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import type en from '../en/appProcesses';

const appProcesses: Record<keyof typeof en, string> = {
  'app.processes.menu': '處理程序…',
  'app.processes.eyebrow': '處理程序',
  'app.processes.hint':
    'Windows 以應用程式命名每一個，因為它們都是同一個程式。這就是每個人對 FluidEQ 實際所做的事情。',
  'app.processes.hintSplit':
    '這種劃分是經過深思熟慮的：介面、繪圖和聲音各自執行，因此繁忙的視窗無法阻止音樂的播放，一個部分的故障也不會影響其餘部分。',
  'app.processes.process': '處理程序',
  'app.processes.pid': 'PID',
  'app.processes.memory': '記憶體',
  'app.processes.cpu': 'CPU',
  'app.processes.thisWindow': '這個視窗',
  'app.processes.unmeasured': '破折號表示尚未取得測量值。',
  'app.processes.scene':
    '{place}：{name}、{ms} ms 以 {fps} fps 的幀，在 {drawn} 處為 {shown} 繪製',
  'app.processes.sceneRate':
    '{place}：{name} 在 {fps} fps 處，在 {drawn} 處為 {shown} 繪製',
  'app.processes.place.graph': '圖形場景',
  'app.processes.place.studio': '工作室舞臺',
  'app.processes.name.window': '介面',
  'app.processes.what.window':
    '您正在檢視的視窗：曲線、庫、播放器、每個控制項。每個視窗一個程式，因此大量重繪不會使聲音停止。場景在其內部的執行緒上執行，因此沉重的場景不會佔用控制項。',
  'app.processes.name.core': '應用核心',
  'app.processes.what.core':
    '沒有視窗的部分。保留您的設定，與音訊裝置和系統等化器對話，檢查更新，並啟動此清單中的其他所有內容。',
  'app.processes.name.engine': '音訊引擎（C++）',
  'app.processes.what.engine':
    'FluidEQ自己的引擎。解碼您播放的內容並在播放時套用等化器。這是一個與其他程式不同的程式，這就是 Windows 將其歸檔的原因。',
  'app.processes.name.graphics': '圖形',
  'app.processes.what.graphics':
    '在顯示卡畫面上繪製所有內容：光譜、曲線、每個動畫和場景。有事一動就忙；它不執行任何模型。',
  'app.processes.name.shareCapture': '音訊捕捉',
  'app.processes.what.shareCapture':
    '擷取該電腦在等化器之前播放的內容，用於「共享音訊」標籤、第二個輸出和智慧校正。僅當其中之一正在使用時執行。',
  'app.processes.name.sharePlayback': '共享音訊播放',
  'app.processes.what.sharePlayback':
    '播放另一個 FluidEQ 與該 PC 共享的聲音，並開始音訊捕獲，因此該 PC 傳送的內容永遠不會帶回該聲音。僅當其中之一正在使用時執行。',
  'app.processes.name.volume': '系統音量',
  'app.processes.what.volume':
    'FluidEQ 的音量滑桿遵循 Windows 的音量和靜音，並在移動滑桿時進行設定。僅當滑桿位於螢幕上時執行。',
  'app.processes.name.games': '遊戲檢測',
  'app.processes.what.games':
    '告訴 FluidEQ 哪個程式在前面，因此當您切換到遊戲時，遊戲就會發出自己的聲音。僅當遊戲有自己的聲音或遊戲預設頁面開啟時執行。',
  'app.processes.name.gameCard': '遊戲通知',
  'app.processes.what.gameCard':
    '桌面上的通知：遊戲啟動時告訴您它的聲音已啟用，關閉遊戲時告訴您音樂的聲音已恢復。顯示幾秒後自動關閉。',
  'app.processes.name.ornaments': '視窗裝飾',
  'app.processes.what.ornaments': '視窗主題掛在視窗外面的彩燈和圖片。',
  'app.processes.name.trayMenu': '系統匣選單',
  'app.processes.what.trayMenu':
    '工作列系統匣中 FluidEQ 圖示的選單。指標停在圖示上或選單開啟時才會存在，之後就會消失。',
  'app.processes.name.outputs': '輸出裝置監控',
  'app.processes.what.outputs':
    '聽到 Windows 說輸出已插入、拔出或更改，因此 FluidEQ 會移動到該輸出的設定檔，即使其視窗處於隱藏狀態。執行時間與 FluidEQ 一樣長。',
  'app.processes.name.mediaWatch': '其他應用程式的媒體',
  'app.processes.what.mediaWatch':
    '讀取 Spotify、瀏覽器或其他播放器正在播放的內容，以便播放器列可以顯示和控制它。當 FluidEQ 不再需要它時，它會停止。',
  'app.processes.name.models': '卡拉 OK 模型',
  'app.processes.what.models':
    '當準備卡拉 OK 歌曲時，將聲音與音樂分開並遵循歌手的音調。第一次需要時啟動並分開執行，因此失敗的模型無法使應用程式隨之崩潰。',
  'app.processes.name.libraryScan': '媒體庫掃描',
  'app.processes.what.libraryScan':
    '在庫掃描您的音樂資料夾時讀取它們：標籤、長度和封面藝術。開始掃描並在結束時關閉。',
  'app.processes.name.sound': '瀏覽器聲音',
  'app.processes.what.sound':
    'Chromium 自己的音訊，用於線上媒體分頁和頁面播放的聲音。你的音樂不會經歷它。',
  'app.processes.name.network': '網路',
  'app.processes.what.network':
    '更新檢查、封面藝術以及線上媒體標籤載入的所有內容。這裡沒有其他內容到達網路。',
  'app.processes.name.devices': '裝置清單',
  'app.processes.what.devices':
    '當應用程式詢問 Windows 有哪些音訊裝置時由 Chromium 啟動；同一請求還列出了視訊裝置。它不開啟攝像頭，也不記錄任何內容。',
  'app.processes.name.page': '網頁',
  'app.processes.what.page':
    '在「線上媒體」標籤中開啟的頁面。除了介面之外，它在自己的程式中執行。',
  'app.processes.name.systemEngine': 'FluidEQ 引擎（Windows 音訊）',
  'app.processes.what.systemEngine':
    '等化器在 Windows 自己的音訊服務中執行，將其應用於您聽到的所有內容。 Windows 與音效卡的效果共用此服務，因此會顯示其記憶體和 CPU，但不會加到總數中。',
  'app.processes.name.meter': '處理程序監測',
  'app.processes.what.meter':
    '按照任務管理器的方式測量此清單中的數字，以便將它們相加。它僅在此清單開啟時執行。',
  'app.processes.name.lighting': '動態照明',
  'app.processes.what.lighting':
    '將場景的顏色傳遞給使用 Windows 動態照明的裝置。僅在燈光開啟或頁面開啟時執行。',
  'app.processes.name.helper': '輔助程式',
  'app.processes.what.helper':
    'Chromium 服務按需啟動。 FluidEQ 從不要求提供該名稱。',
  'app.processes.gpu': 'GPU',
  'app.processes.gpuMemory': 'GPU 記憶體',
  'app.processes.io': 'I/O',
  'app.processes.memoryHelp':
    '每個處理程序單獨占用的記憶體，共用部分只算一次：即工作管理員的「記憶體」欄。',
  'app.processes.cpuHelp':
    '最近兩秒內占全部處理器的比例，算法與工作管理員相同。',
  'app.processes.gpuHelp':
    '最近兩秒內最忙碌的圖形引擎使用率，與工作管理員的 GPU 欄相同。下方是哪個引擎。',
  'app.processes.gpuMemoryHelp':
    '顯示卡本身的記憶體。下方是顯示卡借用的電腦記憶體。',
  'app.processes.ioHelp':
    '最近兩秒內每秒讀寫的全部資料：檔案，以及 FluidEQ 各處理程序之間互相傳遞的工作。',
  'app.processes.megabytes': '{value} MB',
  'app.processes.megabytesPerSecond': '{value} MB/s',
  'app.processes.gpuShared': '共用 +{value} MB',
  'app.processes.started': '也計入此列，由此處理程序啟動：{names}',
  'app.processes.totalLabel': 'FluidEQ 合計',
  'app.processes.totalWhat':
    '上方所有列，但不含與其他程式共用的 Windows 音訊服務。FluidEQ 只是為您開啟的程式（例如瀏覽器）不屬於 FluidEQ，不會列出。',
  'app.processes.ioNote':
    'I/O 計算每一次讀寫：不只是檔案，也包括 FluidEQ 各處理程序之間傳遞工作，例如介面把繪圖交給圖形處理程序。工作管理員「磁碟」欄中僅限磁碟的數值，Windows 只提供給以系統管理員身分執行的程式。',
  'app.processes.sharedTag': '不計入合計',
  'app.processes.name.crashReporter': '當機回報',
  'app.processes.what.crashReporter':
    'Chromium 的當機回報程式。它幾乎不占資源地等待，只有在這些處理程序之一當機時才寫報告。',
  'app.processes.name.chatRelay': 'Studio 聊天中繼（開發）',
  'app.processes.what.chatRelay':
    '在開發版重新啟動時讓 Studio 的聊天繼續運作。安裝版 FluidEQ 沒有它。',
  'app.processes.name.studioChat': 'Studio 聊天',
  'app.processes.what.studioChat':
    '為 Studio 聊天工作的你自己的 Claude Code，它為該聊天執行的每個程式都計入此列。',
};

export default appProcesses;
