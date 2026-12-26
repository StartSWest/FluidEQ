/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { Dictionary } from '../en';

/** `./en.ts` in Traditional Chinese, in the shared dictionary's own terms. */
const zhHant: Partial<Dictionary> = {
  'app.menu.restartAudio': '重新啟動音訊',
  'restart.title': '重新啟動音訊',
  'restart.failed': '無法重新啟動音訊。',
  'notice.restartConfirm':
    'FluidEQ 引擎重新啟動期間，音訊會停止幾秒鐘。要繼續嗎？',
  'notice.restartDone':
    '音訊已重新啟動。如有應用程式仍然沒有聲音，請重新開啟它。',
  'troubleshoot.restart.title': '重新啟動音訊',
  'troubleshoot.restart.cost':
    'FluidEQ 引擎重新啟動時，會有幾秒鐘沒有聲音。不需要密碼。',
  'engine.title': 'FluidEQ 如何處理你的聲音',
  'engine.subtitle':
    'FluidEQ 開啟期間，FluidEQ 引擎會在你的音訊伺服器（PipeWire 或 PulseAudio）旁執行。',
  'engine.fluid.l1': '在任何發行版上都能搭配 PipeWire 與 PulseAudio 使用',
  'engine.fluid.l2': 'EQ 與 DSP 效果架適用於你聽到的所有聲音，無須重新啟動',
  'engine.fluid.l3': '設定中的 Plugin: 行和 VST 外掛不會執行',
  'output.hint':
    '編輯內容會儲存到使用中的設定檔，每當此輸出正在播放時都會跟著套用。',
  'extraOutput.ambiguous':
    '兩個輸出的名稱相同，因此 FluidEQ 無法判斷你指的是哪一個。請在你的聲音設定中為其中一個重新命名。',
  'extraOutput.unmatched':
    '你的聲音設定列出了此輸出，但 FluidEQ 無法連上它，因此無法將聲音鏡像到這裡。',
  'convolution.eyebrow': '脈衝響應',
  'convolution.notice.fluid':
    '可下載的目錄由 AutoEq 提供。每次下載都會配合你的輸出所用的取樣率，其他取樣率則由 FluidEQ 引擎自行轉換。',
  'settingsReset.body':
    '圖表與場景、視窗顏色、播放器、媒體庫、各頁面離開時的位置、動畫和登入時啟動，都會恢復為剛安裝 FluidEQ 時的狀態。',
  'app.processes.hint':
    '你的系統會用應用程式的名稱來稱呼這裡的每一個，因為它們都是同一個程式。以下是每個處理程序實際為 FluidEQ 做的事。',
  'app.processes.what.engine':
    'FluidEQ 自己的引擎。一邊解碼你播放的內容，一邊套用等化器。它是獨立於其他部分的程式，因此視窗再忙碌也不會讓音樂停頓。',
  'app.processes.what.devices':
    '應用程式詢問有哪些音訊裝置時，由 Chromium 啟動；同一個請求也會列出視訊裝置。它不會開啟攝影機，也不會錄下任何內容。',
  'app.processes.name.systemEngine': 'FluidEQ 引擎（系統音訊）',
  'app.processes.what.systemEngine':
    '位於你的應用程式與音訊伺服器之間的等化器，會套用到你聽到的所有聲音。FluidEQ 會隨自身一起啟動和停止它；會顯示其記憶體和 CPU，但不計入總數。',
  'dsp.normalizer.liveGuidance':
    '即時音量平衡會依據正在播放的歌曲運作。遇到較大聲的段落時，會降低該曲剩餘部分的增益；下一首歌會沿用此音量，除非它小聲很多。曾經播放過的歌曲會從第一秒就套用音量平衡。在峰值餘裕允許的範圍內，增益最多提高 6 dB，因此不一定能達到目標響度。關閉後再開啟可重新學習；此功能無法修復既有的失真。',
  'dsp.latency.hint':
    '引擎增加的處理延遲。不包括音訊伺服器、裝置與網路的延遲。',
  'dsp.latency.note':
    '引擎在目前取樣率下回報的處理緩衝。不包括音訊伺服器、裝置與網路的延遲。',
  'dsp.surround.onHint':
    '依照你的輸出設定，在 5.1 或 7.1 輸出的所有聲道上執行效果架，並以相同的音量調整處理全部聲道。',
  'update.mandatory.failedInstall':
    '更新已下載，但安裝程式未啟動。下載的檔案可能已損壞。',
  'startup.label': '登入時啟動',
  'startup.blocked': '您的桌面已在啟動應用程式中關閉此項',
  'startup.failed': '系統無法變更此設定',
  'disclaimer.liability':
    'FluidEQ 會改變電腦處理音訊的方式：它的引擎位於你的應用程式與音訊伺服器之間，處理你聽到的所有聲音。在法律允許的最大範圍內，{author} 不對因使用本軟體而造成的任何損害負責，包括對你的聽力、喇叭、耳機或其他設備、資料或其他軟體，或任何其他事物的損害，也包括你無法預見的損失。',
  'provenance.body':
    'FluidEQ 的官方套件只透過 fluideq.com 提供。原始碼版本應來自官方儲存庫。GPL 允許第三方複製、修改、重新建置和販售 FluidEQ，但他們的版本並不會獲得 FluidEQ 的審核、支援或認可。如果某個下載自稱是官方版本，卻不是來自 fluideq.com 或官方儲存庫，請將它關閉並回報。',
  'engineHealth.offBody':
    '此輸出的聲音目前沒有經過你的 EQ。重新啟動音訊通常就能讓引擎恢復，期間 FluidEQ 的其他功能仍可繼續使用。',
  'engineHealth.rackNeedsEngine':
    'DSP 效果在引擎內部執行。重新啟動音訊會再次啟動引擎；如果沒有幫助，重新安裝 FluidEQ 就能讓它自己的引擎回到原位。',
  'tour.engine.lead':
    'FluidEQ 現在有了自己的音訊引擎。它在你的音訊伺服器（PipeWire 或 PulseAudio）旁執行，將你的 EQ 和整個 DSP 效果架套用到電腦播放的一切：遊戲、瀏覽器、串流應用程式，而不只是媒體庫。',
  'tour.engine.flow.inside': '在音訊伺服器旁',
  'tour.dsp.lead':
    '一整架錄音室級的處理：正規化器、去噪、激勵器、Bass Forge、等化器、Bass Punch、立體聲擴展、聆聽室、響度最大化器和母帶處理，還有媒體庫曲目之間的交叉淡入淡出。它作用於電腦播放的所有聲音。每一級都有自己的頁面和即時檢視，大多數附有預設組，其中五級有「隔離」開關，只聽它們所做的改變。',
  'tour.dsp.how':
    '開啟 DSP 分頁，在「預設組」下選擇一個效果鏈，然後按側邊分頁中的階段並將其開啟。',
  'help.start.steps':
    '用 .deb 或 AppImage 安裝 FluidEQ 並開啟它：FluidEQ 引擎會隨之啟動，不需密碼，也不需重新啟動。\n在聲音面板的「輸出」卡片中選擇你的收聽裝置。按左側欄頂端的電源鍵，並保持「自動正規化」開啟。\n播放一首歌，開啟 EQ → 頻段，稍微拖動某個頻段的滑桿，然後關、開電源鍵比較一下。',
  'help.start.tip':
    '在 Linux 上，全系統 EQ 需要 PipeWire 或 PulseAudio，目前的桌面環境都使用其中之一。FluidEQ 開啟期間，你播放的所有聲音都會經過它；結束 FluidEQ 後，聲音會原封不動地還給你。',
  'help.window.tip':
    '「幫助」可開啟本指南、新內容、音訊疑難排解和報告問題。旁邊的 ≡ 選單分為三欄。左欄是引擎卡、修復音訊問題、重新啟動音訊、開關快速鍵、匯入 EQ 設定或脈衝響應、處理程序（顯示 FluidEQ 的每個部分正在使用的內容）、重設所有設定、動畫、登入時啟動（FluidEQ 會在系統匣中啟動，不開啟視窗即可處理你的聲音）和語言。接著是「外觀」，列出視窗穿戴的東西，每一項都附圖片：視窗主題，下面是亮度和色調（色調的兩個色塊是視窗的顏色和用於漸層的第二種顏色）、DSP 外觀、圖表樣式、頂部波形、音量表、附尺寸的滑桿和旋鈕。按某一項可在 Plus 裡換一個，按它的 × 可以取下。下面是給應用程式圖示著色（預設關閉；讓系統匣和系統匣選單中的圖示使用視窗的顏色）和縮放。FluidEQ 開始時穿著自帶的主題「烤藍鋼」：按它的 × 會一直保持樸素的視窗，「重設所有設定」會讓它重新穿上。最後是「功能」，即執行中的 FluidEQ 部分。通知會疊放在視窗右下角。選單之後的開關會將視窗變成輕巧播放器。在最大縮放時，放不下的分頁會依使用頻率由低到高移到 ≡ 選單頂端。12 月 1 日至 1 月 6 日，「烤藍鋼」會在圖表上掛彩燈，吉祥物也會戴上帽子；在 ≡ 選單的「季節裝飾」中可以取下。',
  'help.window.actions':
    '分為三欄。命令與行為：引擎、修復音訊問題、重新啟動音訊、開關快速鍵（在其他應用程式位於前景時開關 FluidEQ 的全部處理；起初未指派，每次切換都會在其他視窗上方顯示一張卡片確認）、匯入 EQ 設定或脈衝響應、處理程序、重設所有設定、動畫、登入時啟動和語言。外觀：視窗穿戴的每一項，都附圖片，可在 Plus 裡換一個或取下；還有亮度、色調及其第二種顏色、給應用程式圖示著色和縮放。功能：執行中的 FluidEQ 部分。',
  'help.player.tip':
    '播放器的音量就是你電腦本身的音量，因此會決定電腦播放的所有聲音的大小。如果播放器跑到螢幕外，請在頂端列的 FluidEQ 圖示上按右鍵，選擇「恢復視窗」。',
  'help.player.volume': '你電腦的音量：它決定電腦播放的所有聲音的大小。',
  'help.requirements.intro':
    '近幾年的任何 64 位元 Linux 桌面系統都能執行 FluidEQ，包括 Ubuntu、Debian、Fedora、Mint、Arch 和其他發行版。有兩個部分的要求較高：Plus 視覺化效果由顯示卡繪製，卡拉 OK AI 則會在首次使用時下載模型。',
  'help.requirements.steps':
    '確認你的系統：64 位元 Linux，具備 PipeWire 或 PulseAudio（目前的桌面環境都有其中之一），4 GB 記憶體和約 600 MB 磁碟空間。.deb 適用於 Ubuntu、Debian 及其衍生版本；AppImage 則可在其他發行版上執行。\n播放場景：2013 年以後的任何顯示卡或內建顯示晶片皆可。1080p 用內建顯示晶片就足夠，4K 則建議使用獨立顯示卡。顯示卡忙碌時，FluidEQ 會把場景畫小一些，並釋放你看不到的場景。\n試用卡拉 OK AI：首次分離人聲會下載 713 MB 的模型，音高模型另需約 180 MB，去噪需 11 MB。它在處理器上執行，四分鐘的歌曲約需四分鐘才能分離。執行時請保留 2 GB 可用記憶體。\n建議配備：8 GB 記憶體、2018 年以後的顯示卡；若使用 AI 功能，請保留 3 GB 磁碟空間。',
  'help.requirements.keywords':
    '系統需求, 需求, 規格, 硬體, 筆電, gpu, 顯示卡, cpu, 處理器, ram, 記憶體, 磁碟空間, 儲存空間, linux, ubuntu, debian, fedora, mint, arch, pipewire, pulseaudio, deb, appimage, 最低, 建議, 效能, 很慢, 延遲, 相容性',
  'help.engine.intro':
    'FluidEQ 使用自己的引擎處理你的聲音。FluidEQ 引擎在你的音訊伺服器（PipeWire 或 PulseAudio）旁執行：它會成為系統的輸出，將你的 EQ 和 DSP 效果架套用到電腦播放的所有聲音，再把結果送到你真正的輸出，並在 FluidEQ 關閉時立即退出。',
  'help.engine.steps':
    '開啟動作選單，也就是右上角的脈衝按鈕。選單頂端的引擎卡片會顯示引擎是否正在執行。\n在「輸出」面板中選擇你用來收聽的輸出。FluidEQ 會播放到該輸出，你在聲音設定中選擇其他輸出時，它也會跟著切換。\n如果通知說引擎沒有在執行，請按「重新啟動音訊」。',
  'help.engine.tip':
    '請讓 FluidEQ 保持為系統的輸出：在你的聲音設定中選擇喇叭或耳機沒有問題，FluidEQ 會跟著切換。結束 FluidEQ 後，每個應用程式都會回到你選擇的輸出。',
  'help.engine.keywords':
    '音訊引擎, 驅動程式, 全系統, 所有應用程式, 每個應用程式, spotify, 瀏覽器, discord, pipewire, pulseaudio, 音訊伺服器, 輸出, 預設輸出, 重新啟動音訊',
  'help.engine.apo':
    'Linux 上沒有：Equalizer APO 是 Windows 程式，在這裡由 FluidEQ 引擎負責它的工作。',
  'help.engine.apply':
    'Linux 上不需要：FluidEQ 引擎是唯一的引擎，而且已經在使用中。',
  'help.convolution.tip':
    'FluidEQ 引擎會自行轉換脈衝響應的取樣率。下載目錄需要網路連線；本指南則不需要。',
  'help.profiles.output':
    '你正在收聽的輸出，以及它播放的設定檔，藍牙耳機還會顯示電量。「已關閉」表示你的 EQ 作用不到它；「使用中」表示它就是現在正在播放的輸出。',
  'help.config.tip':
    '自動產生的圖層檔案會在設定變更時重寫；想長期保留的內容，請寫在各輸出的自訂檔案中。FluidEQ 引擎會讀取其中的 Filter、Preamp、GraphicEQ 和 Convolution 行；Plugin: 行和 VST 外掛在 Linux 上不會執行。',
  'help.dsp.intro':
    'DSP 效果架是由錄音室級處理單元串成的鏈。使用 FluidEQ 引擎時，它會處理電腦播放的所有聲音。FluidEQ 關閉時，它也會關閉。',
  'help.room.tip':
    '遊戲和電影只會把環繞聲道送往設定為有那麼多喇叭的輸出。如果你的裝置有這些喇叭，請在聲音設定中為它選擇 5.1 或 7.1。',
  'help.online.tip':
    '使用 FluidEQ 引擎時，線上媒體會像其他應用程式一樣經過你的 EQ 和 DSP 效果架。',
  'help.library.tip':
    '把音樂拖放到媒體庫上即可播放。媒體庫需要檔案留在原本找到它們的位置：請重新連接磁碟機，或重新新增移動過的資料夾。檔案打不開的歌曲會被略過，播放列會說明是哪一首。5.1 或 7.1 聲道的歌曲會播放全部聲道，並合併到你正在聽的兩個聲道中。它聽起來和同一首音樂的立體聲版本一樣大聲，輸出下方的音量表會顯示它的每個聲道。',
  'help.share.tip':
    '請妥善保管連線代碼：它就是連線的授權。這台電腦在分享期間仍保持 DSP 開啟，而播放其聲音的電腦會套用自己的 DSP。若要同時播放和傳送，該電腦必須是 Windows，或是使用 FluidEQ 引擎的 Linux；其他系統只能單向連線。',
  'help.trouble.steps':
    '沒有聲音：確認正在播放、選取了預期的輸出、音量已調高且裝置已連接。檢查「一次使用一個播放器」是否暫停了其他來源。\nEQ 沒有效果：確認左側欄頂端的電源鍵已開啟，且輸出沒有顯示「關閉」標記。如果引擎通知說它沒有執行，請按「重新啟動音訊」。\n一切看起來都正確，EQ 卻仍然沒有作用：請在音效設定中確認 FluidEQ 仍是輸出；重新啟動音訊會讓它回來。\n失真或低音過多：保持「自動正規化」開啟，減少提升，並逐一旁路各層。如果仍然存在，請使用「報告問題」，並在送出前檢查報告。',
  'troubleshoot.description':
    '在 Linux 上，一個步驟就能解決幾乎所有問題：重新啟動 FluidEQ 引擎，只需幾秒鐘。',
  'troubleshoot.footer':
    '試過之後還是不行？請使用同一選單中的 **{report}**：它會收集記錄，移除任何可識別你身分的內容，並在傳送之前讓你看到全部內容。',
  'help.window.plus': '場景及其工作室、FluidEQ 本身的外觀和 Plus 訂閱。',
  'help.plus.intro':
    '帳戶是可選的：所有免費的內容都可以在這台電腦上執行，無需帳戶。登入後，標題列上的 Plus 包含「精選」、場景畫廊（按「建立場景」即可開啟工作室），以及為 FluidEQ 本身的每一類外觀準備的貨架。Plus 訂閱能在你身為會員期間播放畫廊中的每個場景，在 FluidEQ 和 FluidWallpapers 中都可以，每個外觀也從加入 Plus 的那天起歸你使用。點數可以永久保留一個場景，有沒有 Plus 都行；已確認的帳戶可免費獲得 1 個點數，點數包則是一次付清。',
};

export default zhHant;
