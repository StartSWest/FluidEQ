/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const tour = {
  'tour.contribute': '歡迎支持',
  'tour.eyebrow': '此版本的新功能',
  'tour.title': 'FluidEQ 的新內容',
  'tour.close': '關閉',
  'tour.rail': '新功能',
  'tour.stepOf': '{current} / {total}',
  'tour.back': '返回',
  'tour.next': '下一步',
  'tour.done': '知道了',
  'tour.dontShowAgain': '此版本不再顯示',
  'tour.releaseNotes': '完整發行說明',
  'tour.rail.newIn': '{version} 中的新功能',
  'tour.rail.always': 'FLUIDEQ 的其他功能',
  'tour.newBadge': '新增',
  'tour.howTitle': '如何開始',
  'tour.beta': '測試版',
  'tour.player.kicker': '輕巧播放器',
  'tour.player.title': '整個應用程式收進一個直欄',
  'tour.player.subtitle': '同一個播放器，在每種視窗顏色下都一樣',
  'tour.player.lead':
    '標題列中的一個開關就能將 FluidEQ 收成一個直欄：最上方是場景，上面顯示歌曲，接著是播放控制、你的聲音設定和接下來播放的內容。在每種視窗顏色下都是同一個播放器；選擇「{backdrop}」時，你挑選的場景會在這一切後方播放。',
  'tour.player.point1':
    '「{sound}」中有低音、中音和高音旋鈕，或你 EQ 自己的頻段，旁邊是預設組、Auto EQ 和等化器模式。',
  'tour.player.point2':
    '{upNext}和{playlists}位於底部。收合任一部分即可放大畫面，將音樂拖放到播放器的任何位置就會加入待播清單。',
  'tour.player.point3':
    '寬度固定，高度可從上緣或下緣自由調整。可以收合成一行，或保持在最上層。',
  'tour.player.how':
    '按標題列中「幫助」旁的「輕巧播放器」開關。在播放器上按同一個開關即可返回完整的應用程式。',
  'tour.player.open': '試用輕巧播放器',
  'tour.player.imageAlt':
    '標題列一角圈出了「{player}」開關，並有兩個輕巧播放器：一個在「{backdrop}」的場景上，展開 EQ 頻段；另一個在歌曲後方使用標準樣式，展開音色旋鈕。',
  'tour.player.scene': '搭配場景，使用「{backdrop}」',
  'tour.player.standard': '使用標準樣式',
  'tour.look.kicker': '全新外觀',
  'tour.look.title': '全新視窗，全新配色',
  'tour.look.subtitle': '一個主題滑桿，以及在一切後方的場景',
  'tour.look.lead':
    '各個面板以新圖示的色彩立在同一片開闊的底面上，只要一個「{brightness}」滑桿，就能讓整個視窗從近乎全黑變為明亮的海洋藍。圖表上有場景時，視窗可以套用它的顏色，或讓它在一切內容後方播放。',
  'tour.look.point1':
    '「{brightness}」位於脈衝圖示的選單中，也在「{windowColours}」下的「{transparency}」旁邊。',
  'tour.look.point2':
    '「{windowColours}」提供{original}、{colours}、{ambient}和{backdrop}，每一項都有一行說明它對視窗的影響。',
  'tour.look.point3':
    '對話方塊和選單採用同一種材質，頻段和亮起的控制項則使用圖示的顏色，或場景自己的顏色。',
  'tour.look.how':
    '在右上角脈衝圖示的選單中調整「{brightness}」。圖表上有場景時，從圖表列開啟「{windowColours}」並選擇「{backdrop}」。',
  'tour.look.open': '開啟 EQ',
  'tour.look.imageAlt':
    'EQ 頁面上使用自家配色的 FluidEQ，分析儀在曲線下繪製歌曲，一角開啟了脈衝圖示的選單，亮度設在一半。',
  'tour.gpu.kicker': '新的場景引擎',
  'tour.gpu.title': '每個場景都由顯示卡繪製',
  'tour.gpu.subtitle': '每種外觀都跟上螢幕的更新率，還有 3D 世界',
  'tour.gpu.lead':
    '圖表的 {looks} 種外觀現在都由場景所用的引擎繪製：在你的顯示卡上、以螢幕本身的更新率執行，長條、粒子和峰值從過去的跳動變成流暢滑動。場景現在還可以是真正的 3D 世界。',
  'tour.gpu.point1':
    '{scenes} 中新增多種外觀，包括 {halo}、{horizon}、{towers} 和 {ledwall}；沒有自己顏色的外觀會使用視窗的顏色。',
  'tour.gpu.point2':
    '3D 世界會隨大鼓踏步、隨小鼓搖擺、在高潮時躍起，並隨「{brightness}」由黑夜轉為白天；拖曳即可從另一側觀看。',
  'tour.gpu.point3':
    '切換外觀時會淡入淡出，視窗被遮住時，3D 世界會釋放所佔用的顯示卡記憶體。',
  'tour.gpu.how': '按一下圖表上的外觀名稱，然後在「{scenes}」下選擇一個。',
  'tour.gpu.open': '開啟 EQ',
  'tour.gpu.imageAlt':
    '一個呈現夜晚 3D 城市的場景，以及在圖表上實拍的四種新外觀：{halo}、{horizon}、{towers} 和 {ledwall}，第一張中的外觀選擇器被圈出。',
  'tour.gpu.world': '3D世界',
  'tour.sparks.kicker': '指標火花',
  'tour.sparks.title': '響應滑鼠的場景',
  'tour.sparks.subtitle': '從指標灑出火花、花瓣或雪花',
  'tour.sparks.lead':
    '滑鼠掃過場景時，指標後方會拖出構成場景的元素：火花、花瓣、雪花、餘燼，按一下就會迸發。在「{ambient}」和「{backdrop}」中，它的鳥兒、花瓣和光點也會飄過整個視窗。',
  'tour.sparks.point1':
    '每個場景灑出的都不同：冬日場景是雪花，營火是餘燼，花園是花瓣。',
  'tour.sparks.point2':
    '工作室的舞台一律會顯示它們，讓場景製作者調整要灑出什麼。',
  'tour.sparks.point3':
    '一個開關控制所有場景：「{windowColours}」中的「{sparks}」。',
  'tour.sparks.how':
    '圖表上有場景時，將滑鼠移到上面並按一下。「{sparks}」位於「{windowColours}」中。',
  'tour.sparks.open': '開啟 EQ',
  'tour.sparks.imageAlt':
    '極光場景中，指標後方拖著發光的火花，按下的地方迸發開來；旁邊是「{windowColours}」，圈出了「{sparks}」開關。',
  'tour.sound.kicker': 'FLUIDEQ 引擎',
  'tour.sound.title': '聲音與你畫的曲線完全一致',
  'tour.sound.subtitle': '高音如實呈現、切換無聲、電平一步到位',
  'tour.sound.lead':
    '在 FluidEQ 引擎上，你的曲線現在一路到 20 kHz 都與畫出的完全一致，每次變更都以交叉淡化銜接而不會有爆音，「{autoNormalize}」也會一步到達新曲線的電平。高音的建構方式由你選擇：「{precise}」或「{classic}」。',
  'tour.sound.point1':
    '「{precise}」會照所畫的樣子建構每個頻段；過去在 48 kHz 輸出上，高音到 20 kHz 時會短少 3.8 dB。「{classic}」則採用 Equalizer APO 的方式，也是 AutoEQ 調校校正曲線的方式。',
  'tour.sound.point2':
    '切換預設組時會交叉淡化：過去 636 次切換中有 534 次會發出爆裂聲，現在沒有任何一次超過 −80 dBFS。',
  'tour.sound.point3':
    '每次編輯都會立即聽到，接著「{autoNormalize}」會依最近十秒的音樂計算，一步移到對應的電平。',
  'tour.sound.how':
    '開啟 EQ 並按「{eqMode}」。在「{treble}」下，分別為你的 EQ 和校正選擇「{precise}」或「{classic}」。',
  'tour.sound.open': '開啟 EQ',
  'tour.sound.imageAlt':
    '「{eqMode}」選單在按鈕下方開啟，「{treble}」設為「{precise}」。高音曲線在「{precise}」下與所畫的一致；「{classic}」在 48 kHz 輸出、20 kHz 處則少了 3.8 dB。旁邊顯示切換預設組時 5 kHz 以上的聲音：2.0 之前有 −26 dBFS 的爆音，現在沒有任何高於 −80 dBFS 的訊號。',
  'tour.sound.trebleChart': '高音，1 至 20 kHz',
  'tour.sound.switchChart': '5 kHz 以上，切換預設組時',
  'tour.sound.before': '2.0 之前',
  'tour.sound.now': '2.0',
  'tour.graph.kicker': '錄音室級檢視',
  'tour.graph.title': '像錄音室一樣解讀聲音的圖表',
  'tour.graph.subtitle': '十二種檢視，80 dB 分析儀',
  'tour.graph.lead':
    '圖表會像錄音室分析儀一樣測量正在播放的內容：十二種檢視，從頻譜圖、瀑布圖到立體聲、響度和相位，音樂在動，刻度保持不動。',
  'tour.graph.point1':
    '{analyzer}、{spectrogram}、{rta}、{waterfall}、{scope}等十二種檢視，位於外觀選擇器的「{analysis}」下。',
  'tour.graph.point2':
    '即時聲音以 80 dB 的深度繪製，低至 10 Hz，每個點為十二分之一個八度，因此單音會顯示真實的電平。',
  'tour.graph.point3':
    '你的 EQ 維持 ±20 dB，邊緣留有空間給超出的曲線；頻率以 10、20、50、100 標示，與分析儀的標法相同。',
  'tour.graph.how':
    '按一下圖表上的外觀名稱，在「{analysis}」下選擇一種檢視。按兩下圖表可填滿螢幕；Ctrl+G 可顯示或隱藏網格。',
  'tour.graph.open': '開啟 EQ',
  'tour.graph.imageAlt':
    '播放歌曲時圖表的「分析儀」：深度 80 dB 的即時頻譜，上方是峰值，最上層是 EQ 曲線，角落則是「分析」下的檢視清單。',
  'tour.games.kicker': '遊戲實驗室',
  'tour.games.title': '每款遊戲，專屬音效',
  'tour.games.subtitle': '遊戲切到前景時自動切換',
  'tour.games.lead':
    '每個遊戲都有一份遊戲設定檔的專屬副本，在遊戲實驗室裡調整。遊戲切到前景時會啟用它的聲音，無論按多少次 Alt+Tab 都保持；關閉遊戲，你的音樂聲音就會恢復。',
  'tour.games.point1':
    'Steam、Epic Games、EA、GOG、Ubisoft、Battle.net 和 Xbox 遊戲，或任何已開啟的程式。',
  'tour.games.point2':
    '從 33 個特定遊戲設定檔和 9 類遊戲中選擇，在同一頁面調整遊戲濾鏡、EQ、曲線和 DSP 各級處理。',
  'tour.games.point3': '實驗室和 EQ 頁面會顯示正在播放的遊戲及其預設組。',
  'tour.games.how':
    '在標題列開啟遊戲實驗室，按「新增遊戲」。選擇它的遊戲設定檔，按「立即試聽」，然後調整聲音。',
  'tour.games.open': '開啟遊戲實驗室',
  'tour.games.imageAlt':
    '顯示 Counter-Strike 2 的遊戲實驗室：先播放你的音樂，然後啟用遊戲專屬的聲音，頂部顯示它的預設組名稱，遊戲模式開啟，「立即試聽」變為「卸載」。',
  'tour.presets.kicker': '新預設組',
  'tour.presets.title': '貼合音樂的預設組',
  'tour.presets.subtitle': '完整的效果鏈，響度一致',
  'tour.presets.lead':
    '每個預設組都重新測量並調平，因此切換時改變的是特色，而不是音量；現在每個預設組在 FluidEQ 引擎上都和在 Equalizer APO 上一樣清晰。',
  'tour.presets.point1':
    '{chains} 個效果鏈，其中 {styles} 個是音樂風格，另有音樂、電影和遊戲的「聆聽室」版本。',
  'tour.presets.point2':
    '預設組的曲線會在圖表上以獨立的一層顯示，並可調低強度。',
  'tour.presets.point3':
    '每種風格都有說明：將游標移到其中一個，說明就會在清單旁開啟。',
  'tour.presets.how': '開啟 EQ 並按「預設組」，或在 DSP 頂部選擇一個效果鏈。',
  'tour.presets.open': '開啟 EQ',
  'tour.presets.imageAlt':
    '預設組選擇器中選了 Rock，清單旁是它的說明：帶編號點的曲線、每個點的作用，以及播放的響度。',
  'tour.tone.kicker': '音色控制',
  'tour.tone.title': '低音、中音和高音，就像擴大機一樣',
  'tour.tone.subtitle': '三個旋鈕，一條獨立的曲線',
  'tour.tone.lead':
    '未選取頻段時，低音、中音和高音會以獨立的曲線塑造聲音，兩端各有低切和高切：這是讓歌曲變溫暖或變明亮最快的方法，而每個頻段都維持你原本的設定。',
  'tour.tone.point1': '等化器開啟時會顯示所有頻段，沒有選取任何一個。',
  'tour.tone.point2': '新增二十頻段的配置，而且每種配置都採用標準頻率。',
  'tour.tone.point3':
    '頻段的寬度與間距相符：中間沒有空隙，也不會有兩個頻段處理同一個音。',
  'tour.tone.how':
    '開啟 EQ，不要選取頻段，然後轉動低音、中音或高音。按住 Ctrl 並按一下旋鈕，即可將該部分恢復平直。',
  'tour.tone.open': '開啟 EQ',
  'tour.tone.imageAlt':
    '等化器曲線分成低音、中音和高音三段，加上控制它們的三個旋鈕，以及六到三十一個頻段的快速配置。',
  'tour.studio.kicker': 'FLUIDEQ PLUS',
  'tour.studio.title': '製作自己的場景',
  'tour.studio.subtitle': '所有帳戶皆可免費使用',
  'tour.studio.lead':
    '工作室能將想法變成隨音樂而動的場景。所有帳戶皆可免費使用：想製作、匯出和發布多少場景都可以。',
  'tour.studio.point1':
    '每個場景進入畫廊前都會經過審核，核准後你就能在任何地方免費播放它。',
  'tour.studio.point2':
    '場景也可以是真正的 3D 世界，隨大鼓踏步，在高潮時躍起。',
  'tour.studio.point3':
    '複製 AI 提示詞後，你的 AI 助理就能看到你的場景，並聽出歌曲的起伏。',
  'tour.studio.how': '開啟 Plus，選擇「場景」，然後按下「建立場景」。',
  'tour.studio.open': '開啟 Plus',
  'tour.studio.imageAlt':
    '工作室的舞台上正在播放 Alpine：雪峰與極光下的湖泊，下方是用 AI 製作場景的三個步驟，以及兩則說明：所有帳戶皆可免費使用，已發布的場景可供製作者免費播放。',
  'tour.studio.earned': '已發布：你可免費播放',
  'tour.help.kicker': '幫助',
  'tour.help.title': '用自己的話查詢指南',
  'tour.help.subtitle': '容許錯字與詞形變化，用你熟悉的語言搜尋',
  'tour.help.lead':
    '像問朋友一樣，用你熟悉的語言搜尋指南，例如「沒有聲音」、「限制器」或「桌布」。最相關的章節會排在最前面，指南也會帶你找到圖中圈選的控制項。',
  'tour.help.point1': '容許拼字錯誤和複數形式，也懂得人們慣用的說法。',
  'tour.help.point2': '圖片上的每個控制項都有編號，就像紙本說明書一樣。',
  'tour.help.point3':
    '在任何地方按 F1 都能開啟，按 Enter 可跳到下一個搜尋結果。',
  'tour.help.how':
    '按 F1，或在標題列中按書本圖示並選擇「使用者指南」，然後輸入要尋找的內容。',
  'tour.help.open': '開啟幫助',
  'tour.help.imageAlt':
    '在使用者指南中搜尋「沒有聲音」：章節依相關性排序並標出字詞，圖片上的控制項都有編號。',
  'tour.help.query': '沒有聲音',
  'tour.engine.kicker': '我們自己的音訊引擎',
  'tour.engine.title': '認識 FluidEQ 引擎',
  'tour.engine.subtitle': '為你聽到的一切套用 EQ 和 DSP',
  'tour.engine.lead':
    'FluidEQ 現在有了自己的音訊引擎。它在 Windows 音訊服務中執行，位於音效卡的效果之後，將你的 EQ 和整個 DSP 效果架套用到電腦播放的一切：遊戲、瀏覽器、串流應用程式，而不只是媒體庫。',
  'tour.engine.point1':
    'DSP 效果架作用於所有系統音訊，FluidEQ 本身不必播放任何內容。',
  'tour.engine.point2': '能認出歌曲的即時音量平衡，以及邊播放邊清理的去噪。',
  'tour.engine.point3':
    '結束 FluidEQ 後，聲音會立即恢復正常，即使是當機也一樣。',
  'tour.engine.how':
    '安裝時選擇 FluidEQ 引擎，或開啟右上角脈衝圖示的選單，按最上方的引擎卡片，選擇 FluidEQ 引擎並按「套用」。接著開啟 DSP，在任何應用程式播放時開啟一個階段。',
  'tour.engine.open': '開啟 DSP',
  'tour.engine.flow.label':
    '電腦播放的所有內容，在到達耳機和喇叭之前都會通過 FluidEQ 引擎：先是你的 EQ，再來是 DSP 效果架。',
  'tour.engine.flow.games': '遊戲',
  'tour.engine.flow.browser': '瀏覽器',
  'tour.engine.flow.music': '音樂應用程式',
  'tour.engine.flow.video': '影片',
  'tour.engine.flow.inside': 'Windows 音訊內部',
  'tour.engine.flow.eq': '你的 EQ',
  'tour.engine.flow.rack': 'DSP 效果架',
  'tour.engine.flow.headphones': '耳機',
  'tour.engine.flow.speakers': '喇叭',
  'tour.room.kicker': '耳機環繞聲',
  'tour.room.title': '坐進聆聽室',
  'tour.room.subtitle': '二十四個房間，全部免費',
  'tour.room.lead':
    '聆聽室讓你的耳機變成一間聽音的房間，每個聲道都是一支環繞你的喇叭。十三個新房間加入原有的十一個經典房間，每一個都以測量區分，而且全部免費。',
  'tour.room.point1':
    '立體聲會變成你面前的兩支喇叭，也可以依你的要求充滿整個房間；5.1 電影是五支喇叭加重低音；7.1 遊戲則是完整的一圈。',
  'tour.room.point2':
    '在「精選」、「經典房間」或你自己的房間中選一個；組成房間的一切都在同一頁上。',
  'tour.room.point3':
    '聆聽測試用五組比較，憑耳朵挑出讓聲音出現在你面前的頭部。',
  'tour.room.how':
    '開啟 DSP，在側欄選擇「聆聽室」並開啟它。選一個房間，然後拖曳喇叭或轉動旋鈕；在「頭部模型」中按「開始聆聽測試」。',
  'tour.room.open': '開啟聆聽室',
  'tour.room.imageAlt':
    '從上方看的房間：七支喇叭和一支重低音圍繞中間的頭部，每支都畫出通往耳朵的路徑。',
  'tour.plus.kicker': '場景',
  'tour.plus.title': '永遠屬於你的場景',
  'tour.plus.subtitle': '場景、工作室、燈光和更多',
  'tour.plus.lead':
    '一整個分頁的附加功能，支持 FluidEQ 持續成長：由顯示卡繪製的場景、讓你自己創作的工作室、桌面背景和動態照明。每個場景只要一個點數，永遠屬於你；等化器、效果架和播放器則一如既往地免費。',
  'tour.plus.point1': '在 Plus 登入：確認的帳戶可免費獲得起步點數。',
  'tour.plus.point2':
    '點數包一次付清，付款前會以淺白的文字說明條款。不會自動續訂，應用程式也絕不會看到你的卡片資料。',
  'tour.plus.point3':
    '每個場景都可以先觀看，取得後則能在你登入的每台電腦上播放。',
  'tour.plus.how':
    '開啟 Plus：「場景」、外觀和「動態照明」位於其左側，「場景」裡的「建立場景」會開啟工作室。',
  'tour.plus.open': '開啟 Plus',
  'tour.plus.imageAlt':
    '「場景」分頁：側邊有畫廊、工作室和動態照明，畫廊中有 Chrome、Bloom、Aurora、Alpine 和 Neon City。',
  'tour.scene.alpine': '阿爾卑斯山',
  'tour.scene.aurora': '極光',
  'tour.scene.bloom': '綻放',
  'tour.scene.chrome': '鍍鉻',
  'tour.scene.neonCity': '霓虹城',
  'tour.visualizers.kicker': '場景',
  'tour.visualizers.title': '隨音樂而動的場景',
  'tour.visualizers.subtitle': '由顯示卡繪製',
  'tour.visualizers.lead':
    '場景是活生生的畫面：星空下的群山、極光的帷幕、霓虹城市，由顯示卡繪製在你的 EQ 曲線下方。低音、節拍和高音各自帶動不同的元素，周圍的視窗也能染上它們的色彩。',
  'tour.visualizers.point1':
    '一個選擇器包辦一切：{styles} 種可自訂形狀和顏色的免費樣式，以及依類別整理的場景。',
  'tour.visualizers.point2':
    '瀏覽畫廊，試用 FluidEQ 的範例十秒鐘，再加入你喜歡的場景。',
  'tour.visualizers.point3':
    '自動切換外觀、全螢幕顯示，並在「檢視」中設定場景的起音和釋放時間。',
  'tour.visualizers.how':
    '按一下圖表上的外觀名稱，然後在「場景」下方選擇外觀，或在 Plus →「場景」中瀏覽所有外觀。',
  'tour.visualizers.open': '開啟 EQ',
  'tour.visualizers.imageAlt':
    'Alpine：夜晚湖畔群山的場景，在圖表的 EQ 曲線下方播放，下面還有另外四個場景。',
  'tour.lighting.kicker': '動態照明',
  'tour.lighting.title': '讓你的桌面隨場景發光',
  'tour.lighting.subtitle': '測試版 · 你的 RGB 裝置會跟隨場景',
  'tour.lighting.lead':
    '透過 Windows Dynamic Lighting 和 Razer Chroma，你的鍵盤、滑鼠、滑鼠墊、耳機和支架會跟隨圖表上場景的色彩和節奏。',
  'tour.lighting.point1': '每個場景有四種樣式：場景、彩色波、頻譜和節拍漣漪。',
  'tour.lighting.point2': '每個裝置都能單獨調整，並可選擇音樂停止時的行為。',
  'tour.lighting.point3':
    '即時預覽會畫出你自己的桌面發光的樣子。此功能仍是測試版：請告訴我們你的裝置表現如何。',
  'tour.lighting.how':
    '開啟 Plus →「動態照明」並將其開啟，然後在圖表上放一個場景。',
  'tour.lighting.open': '開啟 Plus',
  'tour.lighting.imageAlt':
    '鍵盤、滑鼠和滑鼠墊以 Neon City 的粉紅、紫和青色發光。',
  'tour.share.kicker': '每台電腦，雙向傳送',
  'tour.share.title': '在你的電腦之間分享音訊',
  'tour.share.subtitle': '無論坐在哪一台前面，都能聽到群組中的每台電腦',
  'tour.share.lead':
    '你的遊戲電腦、筆記型電腦和網路上的其他電腦會組成一個群組：無論坐在哪一台前面，都能聽到其他電腦的聲音，無損、加密，並經過那台電腦自己的 EQ。',
  'tour.share.pairLabel': '雙向',
  'tour.share.pairName': '每台電腦都會播放其他電腦的聲音',
  'tour.share.wireLabel': '無損 · 加密 · 區域網路內部傳輸',
  'tour.share.stepsTitle': '三個步驟完成設定',
  'tour.share.step1Title': '在一台電腦上複製它的代碼',
  'tour.share.step1':
    '開啟「分享音訊」分頁，按「新增電腦」，再按「複製代碼」。代碼每次都相同。',
  'tour.share.step2Title': '在另一台電腦上貼上並連結',
  'tour.share.step2':
    '在那台電腦上按「新增電腦」，將代碼貼到「另一台電腦的代碼」下，然後按「連結」。之後連結的電腦會加入整個群組。',
  'tour.share.step3Title': '選擇聲音的去向',
  'tour.share.step3':
    '每台電腦都有「接收」和「傳送」，「分享」則可一次關閉傳給所有電腦的聲音。「你的混音」設定各自的電平。暫停和取消連結在每台電腦的選單中，播放列的按鈕也能控制遠端電腦。',
  'tour.share.fact1Title': '無損',
  'tour.share.fact1':
    '從頭到尾都是 Float32 PCM。沒有媒體編解碼器，也沒有轉檔損失。',
  'tour.share.fact2Title': '加密',
  'tour.share.fact2':
    '每個封包都以 AES-256-GCM 加密。代碼就是金鑰，沒有它，任何人都無法竊聽。',
  'tour.share.fact3Title': '保持連結',
  'tour.share.fact3':
    '重新啟動、睡眠、網路中斷或切換引擎後，群組會自動重新連上。不在線上的電腦仍會留在清單中。',
  'tour.share.tip':
    '請從小聲開始：多台電腦同時播放時，聲音會疊加。第一次連結前請先調低音量。',
  'tour.share.open': '開啟分享音訊',
  'tour.library.kicker': '你的音樂，你的播放器',
  'tour.library.title': '為你擁有的音樂打造的媒體庫',
  'tour.library.subtitle': '放入資料夾，變成專輯',
  'tour.library.lead':
    '指定一個資料夾，FluidEQ 就會讀取裡面的每首歌曲和影片，包括標籤和封面，整理成可依專輯、演出者、曲風、歌曲或資料夾瀏覽的收藏。由 FluidEQ 自己的播放器播放，因此 EQ 和 DSP 效果架始終生效。',
  'tour.library.point1':
    '以三種方式瀏覽同一個書架：清單、網格和 Cover Flow，大型收藏還能依首字母跳轉。',
  'tour.library.point2':
    '「接下來播放」清單搭配「繼續播放」：清單播完後，會繼續播放更多相同曲風的歌曲。',
  'tour.library.point3':
    '播放清單和固定的收藏夾。以滑鼠右鍵按一下任何歌曲，即可加入其中之一或待播清單。',
  'tour.library.point4':
    'Auto EQ：在媒體庫中為一首歌、一組選取的歌曲或整張專輯設定專屬預設組，每次播放這些音樂時都會使用它。',
  'tour.library.how':
    '開啟「媒體庫」分頁，按「新增資料夾」或將資料夾拖放到頁面上，等待掃描完成。選擇專輯、演出者、曲風、歌曲、資料夾或樹狀檢視，然後按「播放」。',
  'tour.library.open': '開啟媒體庫',
  'tour.dsp.kicker': '母帶處理效果架',
  'tour.dsp.title': 'DSP 效果架',
  'tour.dsp.subtitle': '十個階段，各有專屬頁面',
  'tour.dsp.lead':
    '一整架錄音室級的處理：正規化器、去噪、激勵器、Bass Forge、等化器、Bass Punch、立體聲擴展、聆聽室、響度最大化器和母帶處理，還有媒體庫曲目之間的交叉淡入淡出。使用 FluidEQ 引擎時，它作用於電腦播放的所有聲音；使用 Equalizer APO 時，作用於媒體庫播放。每一級都有自己的頁面和即時檢視，大多數附有預設組，其中五級有「隔離」開關，只聽它們所做的改變。',
  'tour.dsp.point1':
    '去噪會在播放時修復嘶聲、嗡聲和爆音，神經網路人聲清理器則用於媒體庫曲目。',
  'tour.dsp.point2':
    'Bass Forge 會在低音之下加入真正的低八度；Bass Punch 則塑造低音的起音、延音和餘韻，混合比例最高可達 200%。',
  'tour.dsp.point3':
    '6 到 31 個頻段的參數等化器，起始為十五個，支援最小或線性相位、中/側、過取樣，並有一百多個具名預設組。',
  'tour.dsp.point4':
    '母帶處理具有 LUFS 響度目標與真實峰值保護，提供從串流媒體到黑膠的用途預設組，並以增益匹配比較聲音，而不是音量。',
  'tour.dsp.how':
    '開啟 DSP 分頁，在「預設組」下選擇一個效果鏈，然後按側邊分頁中的階段並將其開啟。使用 Equalizer APO 時，請先播放媒體庫中的曲目。',
  'tour.dsp.open': '開啟 DSP',
  'tour.output.kicker': '同時在兩個地方播放',
  'tour.output.title': '第二輸出設定檔',
  'tour.output.subtitle': '耳機和喇叭同時播放，各有自己的設定檔',
  'tour.output.lead':
    '讓耳機和喇叭以各自的 EQ 一起播放。第二輸出會接收主輸出 EQ 之前的聲音，再套用自己儲存的設定檔。不需要音訊路由驅動程式。',
  'tour.output.point1': '在「第二輸出」中開啟另一個裝置，並設定它自己的音量。',
  'tour.output.point2':
    '在裝置下方選擇已儲存的設定檔，或按旁邊的「{editSound}」，無須切換主輸出就能更改它的聲音。主輸出的調校維持不變。',
  'tour.output.point3':
    '一次只有一個播放器：在 FluidEQ 中開始播放時，電腦上的其他播放會暫停，反之亦然。',
  'tour.output.point4':
    '每個輸出都會維持自己的播放時序：起初約延遲 30 ms，只有發生斷音後才會略為增加，並以毫秒顯示延遲。透過「分享音訊」在此播放另一台電腦的聲音時，也會一併計入。',
  'tour.output.how':
    '開啟 EQ 分頁並展開右側的「第二輸出」。開啟裝置，在其名稱下方選擇 EQ 設定檔，然後設定音量；延遲會顯示在下方。',
  'tour.output.open': '開啟 EQ',
  'tour.output.imageAlt':
    '「第二輸出」面板：已開啟 BlackShark V2 Pro 耳機，並顯示 EQ 設定檔選擇器、音量滑桿和延遲。',
  'tour.outputs.kicker': '每個輸出都會記住',
  'tour.outputs.title': '每個輸出都保有自己的聲音',
  'tour.outputs.subtitle': '耳機和喇叭，各自調校',
  'tour.outputs.lead':
    '從耳機切換到喇叭，每個輸出都會帶回自己的聲音：EQ、預設組、音色、低切與高切、DSP 效果架、聆聽室和音量調平，都會隨每個輸出保存。',
  'tour.outputs.point1':
    '選擇一個輸出，你為它設定的一切就會立即恢復。耳機和喇叭不再共用同一個預設組或同一條曲線。',
  'tour.outputs.point2':
    '第二輸出直接由 FluidEQ 引擎播放，擁有自己的聲音，主輸出也不必等它。按旁邊的「{editSound}」即可更改它的聲音，無須切換主輸出。',
  'tour.outputs.point3':
    '藍牙耳機會在輸出旁顯示電量，第二輸出則會以毫秒顯示播放延遲。',
  'tour.outputs.how':
    '開啟 EQ，在右側的「{output}」下選擇一個輸出：之後你設定的一切都會隨它保存。若要第二個，請在「{secondOutput}」下開啟它，然後按「{editSound}」。',
  'tour.outputs.open': '開啟 EQ',
  'tour.outputs.imageAlt':
    '「輸出」卡片中有耳機和喇叭，各有自己的預設組、曲線和 DSP 階段，輪流播放；旁邊的第二輸出以自己的聲音播放，並顯示電量和「編輯音效」。',
  'tour.bands.kicker': 'EQ 的數值',
  'tour.bands.title': '每個頻段的數值，直接顯示在圖表上',
  'tour.bands.subtitle': '標籤在曲線上，等化器模式在旁邊',
  'tour.bands.lead':
    '每個頻段都能在自己的點上方顯示頻率、Q 和增益，標籤之間會互相避開。等化器模式現在位於圖表旁邊而不是蓋在上面，因此更改播放方式時，曲線始終看得到。',
  'tour.bands.point1':
    '標籤位於點的正上方或正下方，絕不互相重疊；拖曳頻段時標籤會保持不動，等有空間時再回到原位。',
  'tour.bands.point2':
    '「{eqMode}」是側邊面板的第一張卡片，「{yourEq}」和「{corrections}」各有一個分頁。按圖表上方的按鈕，即可將這張卡片捲動到畫面中。',
  'tour.bands.point3':
    '所有控點、滑桿和旋鈕都能用鍵盤操作，移動滑桿時，曲線會在同一影格重新繪製。',
  'tour.bands.how':
    '開啟 EQ，在圖表上方選擇「{view}」→「{everything}」（或按 {shortcut}），然後移動一個頻段：數值會跟著它走。「{eqMode}」位於右側面板的最上方。',
  'tour.bands.open': '開啟 EQ',
  'tour.bands.imageAlt':
    'EQ 圖表：每個頻段的頻率、Q 和增益疊放在點的上方，其中一個頻段隨方向鍵移動；曲線下方是等化器模式卡片，內有「你的 EQ」和「校正」。',
  'tour.bands.shortcut': 'Ctrl+W',
  'tour.ears.kicker': '一個頻段，兩隻耳朵',
  'tour.ears.title': '左右耳分別調校',
  'tour.ears.subtitle': '頻段選單中的「左+右」',
  'tour.ears.lead':
    '以滑鼠右鍵按一下頻段並選擇「{split}」：它會在相同頻率變成左右耳各一個頻段，你可以分別移動。左耳的曲線以實線繪製，右耳則為虛線。',
  'tour.ears.point1':
    '「{both}」會在頻率和增益的中間點將兩者重新合併。「{reset}」和「{clear}」也會將它們合併。',
  'tour.ears.point2':
    '「{delete}」在主要 EQ 和 DSP 效果架的同一個選單中，需要再按一次才會刪除。',
  'tour.ears.point3':
    'Squiglink 曲線可以只匯入一隻耳朵：在「{importInto}」選擇左或右，另一隻耳朵會維持原樣。',
  'tour.ears.how':
    '開啟 EQ，以滑鼠右鍵按一下圖表上的頻段，然後選擇「{split}」。DSP 效果架的 EQ 套用於「立體聲」時，也有相同的選單。',
  'tour.ears.open': '開啟 EQ',
  'tour.ears.imageAlt':
    'EQ 圖表：一個頻段分成左耳和右耳兩個頻段，分開後又在中間重新合併；左耳曲線為實線，右耳為虛線，旁邊的頻段選單有「雙耳」和「左+右」。',
  'tour.film.eachEar.intro': 'FluidEQ 的每個頻段，現在都能為左右耳分別調整。',
  'tour.film.eachEar.menu': '在頻段上按滑鼠右鍵，即可開啟選單。',
  'tour.film.eachEar.split':
    '選擇「左 + 右」。頻段會一分為二，分別處理左右耳。',
  'tour.film.eachEar.lines': '兩邊可以各自拖曳。實線代表左耳，虛線代表右耳。',
  'tour.film.eachEar.sliders': '每隻耳朵也都有專用滑桿，以 L 或 R 標示。',
  'tour.film.eachEar.join':
    '如要重新合併，請選擇「雙耳」。兩邊會在中間位置合而為一。',
  'tour.film.sound.intro': '在 FluidEQ 中變更設定，都能立即聽到平順的變化。',
  'tour.film.sound.glide':
    '在音樂播放時移動頻段。每次變化都會平順銜接，不會產生喀聲。',
  'tour.film.sound.precise':
    'EQ 模式選單中的高音設定為「精確」。每個頻段都會依照圖形處理，一直到二十千赫茲。',
  'tour.film.sound.classic':
    '選擇「經典」，即可使用 Equalizer APO 的方式建立頻段。',
  'tour.film.games.intro':
    '遊戲實驗室讓每款遊戲都有自己的聲音，全部在同一處調整。',
  'tour.film.games.add': '按下「新增遊戲」，從這台電腦上的遊戲中選擇。',
  'tour.film.games.profile':
    '它從一個遊戲設定檔開始：依遊戲類型的設定檔，或專為該遊戲打造的設定檔。',
  'tour.film.games.try':
    '按下「立即試聽」，就會播放它自己的聲音，並開啟遊戲模式以降低延遲。',
  'tour.film.games.tune': '每個部分都能在這裡調整：遊戲濾鏡、EQ 和它的曲線。',
  'tour.film.games.presets': '每個 DSP 階段都提供為遊戲調校的預設組。',
  'tour.film.games.save': '把調整存成您自己的設定檔，或從原本的設定重新開始。',
  'tour.film.games.front': '遊戲切換至前景時，它的聲音會自動開啟。',
  'tour.film.games.eqPage': 'EQ 頁面會顯示正在播放的遊戲及其預設組。',
  'tour.film.games.closed': '關閉遊戲後，您的音樂聲音就會恢復。',
  'tour.film.compact.intro':
    '只需要播放控制時，FluidEQ 可以收合為小巧的播放器。',
  'tour.film.compact.go': '按下頂端的播放器按鈕，視窗就會變成輕巧播放器。',
  'tour.film.compact.eq': 'EQ 也會一同保留。轉動旋鈕，就能立即聽到變化。',
  'tour.film.compact.back': '按一下即可返回完整視窗。',
  'tour.film.deleteImport.intro': '兩項小改進，讓您更安心地編輯 EQ。',
  'tour.film.deleteImport.asks':
    '刪除頻段現在會先確認。再按一次，才會真正刪除頻段。',
  'tour.film.deleteImport.oneEar':
    '匯入時也可以只取代單耳。選擇「匯入至」，再選「左耳」。',
  'tour.film.deleteImport.otherEar': '只會取代左耳，右耳完全維持原狀。',
  'tour.film.outputs.intro': '電腦上的每個輸出，都會保留自己的音效設定。',
  'tour.film.outputs.each': '從喇叭切換至耳機時，EQ 會改用耳機專屬的設定。',
  'tour.film.outputs.back': '切換回來後，喇叭會恢復您上次使用的音效。',
  'tour.film.outputs.second':
    '也可以同時透過第二個輸出播放，並使用它自己的音效設定。',
  'tour.film.outputs.edit':
    '按下「編輯音效」，即可在這裡調整，主輸出仍會繼續播放。',
  'tour.film.dsp.intro': 'DSP 效果器機架會在 EQ 之後，調整您聽到的所有聲音。',
  'tour.film.dsp.preset': '選擇一個預設，就能一次設定整個效果器機架。',
  'tour.film.dsp.stages': '每個處理階段都有專用頁面，所有控制項都清楚呈現。',
  'tour.film.dsp.meters': '儀表會隨音樂變化，讓您看見它正在做什麼。',
  'tour.film.deesser.intro':
    'DSP 效果器機架現在提供齒音消除器，用來柔化人聲中刺耳的 S 音。',
  'tour.film.deesser.cuts':
    '選擇「播客與語音」等預設。每個刺耳的 S 音都會降低，並以琥珀色顯示；鈸聲則保持原樣。',
  'tour.film.deesser.isolate': '按下「隔離」，即可只聽它移除的聲音。',
  'tour.film.headphones.intro':
    'FluidEQ 可以使用其他人提供的測量資料，校正您的耳機。',
  'tour.film.headphones.search': '開啟 EQ 預設，在 OPRA 媒體庫中搜尋您的耳機。',
  'tour.film.headphones.measure': '選擇一份測量資料，每份都會標明作者。',
  'tour.film.headphones.applied':
    '按下「套用耳機 EQ」。校正會套用至獨立圖層，您原本的頻段維持不變。',
  'tour.film.headphones.paste': '您也可以貼上 Squiglink 的匯出內容。',
  'tour.film.headphones.ears': '將它套用為 EQ，可用於雙耳或單耳。',
  'tour.film.headphones.curve': '也可以將它套用為獨立曲線。',
  'tour.film.karaoke.intro': '卡拉 OK 讓 FluidEQ 成為您演唱自己歌曲的舞臺。',
  'tour.film.karaoke.open': '按下「開啟歌曲」，一同選擇歌曲與歌詞檔案。',
  'tour.film.karaoke.words': '按下播放，歌詞中的每個字詞都會隨演唱亮起。',
  'tour.film.karaoke.pitch':
    '下方的音高導引會顯示要唱的每個音符。開啟麥克風，就能在上面看見自己的音高。',
  'tour.film.maker.intro': '卡拉 OK 製作工具可以將歌曲轉換為卡拉 OK 檔案。',
  'tour.film.maker.timeline':
    '載入歌曲並按下「製作」。歌曲的每個字詞與音符都會出現在時間軸上。',
  'tour.film.maker.play':
    '播放時，播放頭會依序經過每個字詞與音符。拖曳其中任一項，即可修正時間或音高。',
  'tour.film.maker.use':
    '製作工具也能根據歌手的人聲，自動準備歌曲。確認效果後，按下「在播放器中使用」。',
  'tour.film.looks.intro': 'EQ 下方的頻譜，可以依您的喜好繪製。',
  'tour.film.looks.open': '在圖形工具列中按下「新增樣式」。',
  'tour.film.looks.forms':
    '使用箭頭瀏覽 LED 條、霓虹條、天際線、玻璃高塔等造型。',
  'tour.film.looks.shape':
    '接著調整造型。「區塊數」決定長條數量，顏色、間距與動態也都由您決定。',
  'tour.film.looks.save':
    '按下儲存，即可保留為自己的樣式，也可以透過檔案分享。',
  'tour.walkthrough.kicker': '引導導覽',
  'tour.walkthrough.title': '一部影片看懂 FluidEQ 如何運作',
  'tour.walkthrough.subtitle': '從頭到尾看一遍',
  'tour.walkthrough.lead':
    '從你拖曳的第一個頻段開始，帶你了解 FluidEQ 如何運作，並有語音講解每個部分。',
  'tour.film.walkthrough.intro': '一部影片看懂 FluidEQ 如何運作',
  'tour.film.engine.intro':
    'FluidEQ 擁有自己的音訊引擎，讓電腦播放的所有聲音都能使用 EQ 與 DSP 效果器機架。',
  'tour.film.engine.choose':
    '開啟右上角的操作選單，按下引擎卡片，選擇 FluidEQ Engine。',
  'tour.film.engine.rack':
    '接著開啟 DSP 並選擇預設。遊戲、瀏覽器與音樂應用程式的聲音，都會經過它處理。',
  'tour.film.library.intro': '媒體庫讓您透過 EQ，播放自己擁有的音樂。',
  'tour.film.library.albums': '專輯會以封面呈現，使用箭頭即可翻閱。',
  'tour.film.library.album': '點選專輯，即可開啟並查看其中所有歌曲。',
  'tour.film.library.play':
    '按下播放，便會經過與其他聲音相同的 EQ 和 DSP 效果器機架。',
  'tour.film.soundOn': '開啟聲音',
  'tour.film.soundOff': '關閉聲音',
  'tour.film.watch': '觀看影片',
  'tour.film.close': '關閉影片',
  'tour.film.unavailable': '這部影片暫時無法播放，請稍後再試。',
  'tour.deesser.kicker': '更柔和的齒音',
  'tour.deesser.title': 'DSP 效果架中的齒音消除器',
  'tour.deesser.subtitle': '降低尖銳的齒音，鈸聲保持不變',
  'tour.deesser.lead':
    '「{deEsser}」只在人聲出現尖銳的 S、T 和 SH 時將其降低，鈸、踩鈸和其餘高音都維持原樣。',
  'tour.deesser.point1':
    '它會以歌曲本身的電平為基準尋找每個 S，因此安靜和響亮的曲目都一視同仁；你可以看到它抓到的每一個，以及降低了多少。',
  'tour.deesser.point2':
    '它可以只降低構成 S 的頻率、其上的所有頻率，或整個人聲；「{isolate}」則只播放被移除的部分。',
  'tour.deesser.point3':
    '「{speech}」、「{podcast}」和「{audiobook}」會將它開啟。現在效果架的每個濾鏡都可以儲存你自己的設定檔。',
  'tour.deesser.how':
    '開啟 DSP，在左側清單中選擇「{deEsser}」，或選擇「{podcast}」。從一個設定檔開始，再提高「{sensitivity}」，直到每個 S 都被抓到。',
  'tour.deesser.open': '開啟 DSP',
  'tour.deesser.imageAlt':
    '齒音消除器的條帶捲動經過：人聲的每個 S 都高出此級開始作用的線，衰減量以琥珀色懸在下方，踩鈸則為灰色，保持不變；上方是選了「頻譜」的這一級，下方是語音、Podcast 和有聲書。',
  'tour.chat.kicker': '開口就能製作場景',
  'tour.chat.title': '提出修改要求，立即在舞台上查看',
  'tour.chat.subtitle': '工作室舞台旁的對話視窗',
  'tour.chat.lead':
    '{studio}的舞台旁現在有聊天視窗。說出要改變什麼：場景的樣子、隨音樂而動的方式、顏色或光線，你自己的 AI 就會編輯場景，並一路在舞台上播放每個版本。',
  'tour.chat.point1':
    '每次回覆都會保留當時產生的版本，{bringBack} 可以還原較早的版本。每個場景也會保留過去的聊天紀錄。',
  'tour.chat.point2':
    '「{attach}」會將場景的畫面隨訊息一起傳送，你也可以在上面畫圖來說明想法。它工作期間你傳送的訊息會先排隊，再一起送出。',
  'tour.chat.point3':
    '它使用安裝在這台電腦上的 Claude Code 和你自己的方案，並顯示剩餘的額度。',
  'tour.chat.how':
    '開啟「{plus}」，在側欄選擇「{studio}」，挑選或新建一個場景，然後在舞台旁的輸入框中輸入。',
  'tour.chat.open': '開啟 Plus',
  'tour.chat.imageAlt':
    '工作室的舞台與聊天視窗：要求讓舞台燈光隨小鼓閃爍，回覆的步驟逐一出現，版本 2 旁有「還原」，播放版本 2 時舞台燈光開始閃爍。',
  'tour.chat.ask': '讓舞台燈光隨小鼓閃爍。',
  'tour.chat.reply': '完成：每次小鼓響起，兩盞聚光燈都會閃白光，再淡回粉紅色。',
  'tour.myCurves.kicker': '你自己的曲線',
  'tour.myCurves.title': '在 OPRA 旁邊，專屬於你的曲線清單',
  'tour.myCurves.subtitle': '保存、命名並重複使用你自己的曲線',
  'tour.myCurves.lead':
    '「{eqPresets}」現在於 OPRA 資料庫旁提供「{myCurves}」：將想再次使用的曲線集中保存，為它們命名，並查看曲線圖形。你可以從 Squiglink 匯出內容、.txt 檔案、目前的 EQ 或 OPRA 項目新增曲線。',
  'tour.myCurves.point1':
    '「{applyCurve}」會將曲線當作耳機校正播放，並有自己的強度和開關；「{applyEq}」則改為將它的頻段放入你的 EQ。',
  'tour.myCurves.point2':
    '「{myCurves}」中的「{squiglink}」捷徑會開啟匯入預覽；「{save}」可保留曲線供日後使用。',
  'tour.myCurves.point3':
    '「{exportList}」會將整份清單寫入一個檔案，方便備份或帶到另一台電腦；「{importList}」會將它讀回，並說明略過了哪些項目。',
  'tour.myCurves.how':
    '開啟 EQ 下的「{eqPresets}」，選擇「{myCurves}」並按「{add}」。',
  'tour.myCurves.open': '開啟耳機校正',
  'tour.myCurves.imageAlt':
    '「耳機校正」的「我的曲線」頁面：列出四條耳機曲線，每條皆有名稱、來源、新增日期與曲線圖形。剛從 Squiglink 儲存的曲線出現在最上方，並套用為耳機校正。',
  'tour.songs.kicker': '每首歌，都有自己的聲音',
  'tour.songs.title': '記得你喜好的歌曲',
  'tour.songs.subtitle': '調校一次，每次聽都一樣',
  'tour.songs.lead':
    '開啟「{songSound}」後，歌曲結束時所用的預設組、音色和 EQ，會在下次於同一個輸出播放時自動恢復。',
  'tour.songs.point1':
    '歌曲播放時變更預設組、音色或某個頻段，就會被記住。從未調整過的歌曲不會保存任何設定。',
  'tour.songs.point2':
    '恢復時會出現通知，列出歌曲名稱和所套用的設定，並提供「{undo}」和「{forget}」。',
  'tour.songs.point3':
    '歌曲結束後，會恢復先前的聲音。每個輸出各自記憶：同一首歌在耳機和喇叭上可以有不同的聲音。',
  'tour.songs.how':
    '開啟 EQ，在右側的「{output}」中開啟「{songSound}」。播放一首歌，選擇預設組或轉動音色，然後讓它播完或跳到下一首。',
  'tour.songs.open': '開啟 EQ',
  'tour.songs.imageAlt':
    '依序播放四首歌曲的待播清單：其中三首帶有最後使用的預設組和曲線，一首從未調整過；上方是已記住的歌曲所顯示的通知，附有「復原」和「忘記這首歌」。',
  'tour.looks.kicker': '你自己的場景',
  'tour.looks.title': '自訂圖表外觀',
  'tour.looks.subtitle': '你的形狀、你的顏色、你的動態',
  'tour.looks.lead':
    'EQ 下方的頻譜可以隨你喜好繪製。從 {forms} 種形狀中挑選一種，從 LED 和霓虹長條到梯田、天際線和玻璃塔，再用它自己的自動配色，或依頻率、電平或熱度上色，設定起音的快慢和峰值停留的時間，並以火花、彗星或漣漪標記峰值。儲存成你自己的外觀，還能以檔案分享。',
  'tour.looks.point1':
    '{forms} 種形狀，各有自己的控制項：分段、間距、填充、粗細，以及要填滿還是描邊。',
  'tour.looks.point2':
    '每種形狀可用自己的自動配色，以你自選的漸層依頻率、電平或熱度上色，或使用單一純色。',
  'tour.looks.point3':
    '起音和釋放時間決定動態；發光的峰值、填滿的峰值和十二種峰值標記決定重擊的樣子。',
  'tour.looks.point4':
    '發光效果適用於每種模式，外觀可以匯出成檔案，也可以從檔案匯入。',
  'tour.looks.how':
    '在 EQ 分頁的圖表工具列中按「編輯外觀」。用選擇器挑選形狀，或按空白鍵逐一切換，在音樂播放時調整顏色和動態，然後按「儲存」。',
  'tour.looks.open': '開啟 EQ',
  'tour.karaoke.kicker': '家裡就是舞台',
  'tour.karaoke.title': '附音高指引的卡拉 OK',
  'tour.karaoke.subtitle': '你的歌曲、你的歌詞、你的麥克風',
  'tour.karaoke.lead':
    '放入歌曲，不論有沒有歌詞檔，FluidEQ 都會將它們配對成播放清單，在封面或影片上顯示同步歌詞，聆聽你的麥克風，並對照旋律畫出你的音高。所有內容都留在這台電腦上；麥克風絕不會被錄音或播放出來。',
  'tour.karaoke.point1':
    'FluidEQ 在製作工具中分離歌曲的人聲後，就能使用「導唱人聲」滑桿：從只有伴奏一路調到完整原曲，不需要伴奏檔案。',
  'tour.karaoke.point2':
    '音高軌道：歌曲的音符顯示為方塊，你的聲音則是其上的即時線條，並提示偏高、準確或偏低。',
  'tour.karaoke.point3':
    '唱完後會有演唱回顧，列出需要練習的段落，並可倒數預備後再唱一次。',
  'tour.karaoke.point4':
    '可讀取 LRC、帶逐字時間的增強型 LRC，以及帶音節和音高的 UltraStar，搭配 MP3、FLAC、WAV、OGG、M4A 等音訊。還會顯示翻譯歌詞和推測的吉他和弦。',
  'tour.karaoke.how':
    '開啟「卡拉 OK」分頁，按「開啟歌曲」或「新增資料夾」，在播放清單中選擇曲目，開啟麥克風，顯示音高指引，然後按「播放」。',
  'tour.karaoke.open': '開啟卡拉 OK',
  'tour.maker.kicker': '自己動手做',
  'tour.maker.title': '卡拉 OK 製作工具',
  'tour.maker.subtitle': '任何歌曲都可以成為卡拉 OK 檔案',
  'tour.maker.lead':
    '「卡拉 OK」分頁內建完整的製作工作室。它可以包辦所有工作：將人聲與音樂分離、用本機語音模型辨識歌詞及其時間，並偵測旋律音符。你也可以在可縮放的時間軸上，親手點拍、錄製和繪製每個時間點。一切都在這台電腦上執行。',
  'tour.maker.point1':
    '「自動設定這首歌」：先分離人聲，再辨識歌詞和時間，並可選擇在背景繼續。',
  'tour.maker.point2':
    '保留分離後的音軌：人聲和伴奏音軌，兩者都能儲存，包括存成 MP3。',
  'tour.maker.point3':
    '精修用的手動工具：逐字點拍、錄製每行的進入點、顯示開始時間和長度的單字檢視，以及將單字拆成音節。',
  'tour.maker.point4':
    '在音高網格上繪製旋律、標記黃金音符，然後匯出為 FluidEQ 專案、UltraStar TXT、LRC、增強型 LRC 或伴奏音軌。',
  'tour.maker.how':
    '在卡拉 OK 中載入歌曲並按「製作」。在精靈中接受「自動設定」，在時間軸上修正歌詞，然後按「在播放器中使用」和「匯出」。',
  'tour.maker.open': '開啟卡拉 OK',
  'tour.media.kicker': '網路影音，經過你的 EQ',
  'tour.media.title': '線上媒體',
  'tour.media.subtitle': 'YouTube、YouTube Music、Bandcamp、Twitch 和 Suno',
  'tour.media.lead':
    '內建串流網站的播放器，你在線上觀看和聆聽的內容會經過你的 EQ，而不是另開瀏覽器。內建五個網站，各有自己的搜尋；通往站外的連結會先攔下，並提供「在瀏覽器中開啟」的選項。',
  'tour.media.point1': '一個搜尋欄，搜尋目前開啟的網站，並可清除最近的搜尋。',
  'tour.media.point2':
    '只需登入一次：播放器會保留你的登入狀態，直到你登出為止。',
  'tour.media.point3':
    '繼續觀看：播放器會記住最後的頁面和你看到的位置，並帶你回到那裡。',
  'tour.media.point4':
    '下載時會顯示進度，完成後可「在資料夾中顯示」；工具列末端的門形按鈕是登出鍵，按一下即可清除所有 Cookie 和登入資訊。',
  'tour.media.how':
    '開啟「線上媒體」分頁，從最上面一列選擇網站，在搜尋欄輸入內容並按「搜尋」。返回、前進和重新載入的用法與瀏覽器相同。',
  'tour.media.open': '開啟線上媒體',
  'tour.studio.free': '所有帳戶皆可免費使用',
  'tour.film.englishAudio': '英語語音 · 翻譯字幕',
  'tour.karaokeBackground.title': '以場景襯托歌詞',
  'tour.karaokeBackground.subtitle': '將選擇的樣式呈現在卡拉 OK 舞台',
  'tour.karaokeBackground.lead': '選擇場景或標準樣式，作為卡拉 OK 的背景。',
  'tour.karaokeBackground.how':
    '在 EQ 的 {looks} 中選擇樣式，再到卡拉 OK 按下 {showGraph}。',
  'tour.karaokeBackground.open': '開啟卡拉 OK',
  'tour.karaokeBackground.imageAlt':
    '卡拉 OK 的背景控制項，以及歌詞後方的場景。',
  'tour.karaokeBackground.lyric': '讓我們的歌聲點亮這個夜晚',
  'tour.tray.kicker': '登入起就安靜運作',
  'tour.tray.title': 'FluidEQ 在系統匣中啟動',
  'tour.tray.subtitle': '從登入起就有你的聲音，無需視窗',
  'tour.tray.lead':
    '開啟「{startup}」後，FluidEQ 會在你登入 Windows 時於通知區域啟動，從第一秒起處理你的聲音，不會彈出任何視窗。',
  'tour.tray.point1':
    '你的 EQ、預設組和每個輸出各自的聲音從第一首歌就開始生效，無需開啟任何東西。',
  'tour.tray.point2':
    '系統匣圖示可以開啟視窗，視窗的關閉按鈕會把它放回系統匣。',
  'tour.tray.point3': '你自己開啟 FluidEQ 時，視窗仍會照常開啟。',
  'tour.tray.how': '在這裡開啟，或在選單（三條橫線）底部開啟：',
  'tour.tray.imageAlt':
    'Windows 工作列通知區域中的 FluidEQ 圖示，上方是一張顯示 FluidEQ 正在處理聲音的卡片。',
  'tour.tray.card': '正在處理每個應用程式的聲音',
  'tour.languages.kicker': '十二種語言',
  'tour.languages.title': '現在支援韓文和繁體中文',
  'tour.languages.subtitle': '한국어 和繁體中文加入了另外十種語言',
  'tour.languages.lead':
    'FluidEQ 支援十二種語言。台灣、香港和澳門會選擇繁體中文，你自己選擇的語言會一直保留。',
  'tour.languages.point1':
    '整個視窗、說明、新功能介紹和安裝程式都支援這兩種語言。',
  'tour.languages.point2':
    '清單中的每種語言都用它自己的文字顯示，你總能找到自己的語言。',
  'tour.languages.point3': '中國大陸和新加坡仍使用簡體中文。',
  'tour.languages.how': '在選單（三條橫線）底部選擇：',
  'tour.languages.imageAlt':
    'FluidEQ 支援的十二種語言，每種都用自己的文字書寫，韓文和繁體中文標為新增。',
  'tour.v23.also': '2.3 的其他更新',
  'tour.v23.engineKey':
    '在選單中選擇開關快捷鍵，即使其他應用程式在前景，也能切換 FluidEQ 的全部處理。卡片會確認每次切換。',
  'tour.v23.profiles':
    '遊戲清單可調整大小或收合，切換通知會顯示音效名稱。可按遊戲、曲線或處理鏈尋找設定，自己儲存的設定也會顯示曲線和遊戲濾波器的音量。',
  'tour.v23.dsp':
    '標準音樂和曲風預設組已重新調校，帶來更凝聚、更有力度的聲音和音量更一致的聆聽體驗，並更新了 83 種曲風的測量。動態在三個頻段提升輕聲；更乾淨的響度最大化器保留低音，真實峰值則為每首歌使用一個增益。',
  'tour.v23.help':
    '本機搜尋會忽略大小寫、重音符號、空格與標點。說明提供2.2導覽和完整版本資訊；關於頁面有章節連結，以及可用時顯示的支持QR碼。',
  'tour.v23.forum':
    '論壇各看板顯示未讀動態數量，「Issues」計算仍未關閉的問題，未寫完的主題與回覆也會儲存。',
  'tour.v23.layout':
    '場景現在位於頂列最前，線上媒體位於最後。輕巧播放器的遊戲名稱保持簡短，音量讀數穩定，新增遊戲的按鈕一直可見，捲軸緊貼頁面邊緣。',
} satisfies Partial<Dictionary>;

export default tour;
