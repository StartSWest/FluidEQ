// 2.7 新功能（`renderer/components/featureTour/release27.tsx`）。
const tour27 = {
  'tour.v27.tune.name': '用人工智慧調音',
  'tour.v27.tune.subtitle': '說出聲音，聽為它做的設定檔',
  'tour.v27.tune.kicker': 'DSP · 用人工智慧調音',
  'tour.v27.tune.title': '說出想要的聲音，聽一個為它做的設定檔',
  'tour.v27.tune.lead':
    '在 DSP 頁面上說出一首歌、一位藝人、一種曲風，或只說想要怎樣的聲音。你的歌曲不必播放就能測量，接著套上一份草稿，你可以和之前的聲音對照著聽。免費，使用你自己的 Claude Code。釘選的歌曲在播放器往下播時仍是參考，「目前的輸出聲音」會調整正在播放的任何內容。',
  'tour.v27.tune.point1':
    '正在播放的草稿與之前的聲音：「保留」把它存為你自己的預設組，「帶回來」重新播放你的聲音。',
  'tour.v27.tune.point2':
    '草稿改了什麼，逐個頻段列出，以及在這首歌上的檢查：峰值和相對之前的響度。',
  'tour.v27.tune.point3':
    '聊天裡的每個草稿都能從它的卡片重新播放，方便你在它們之間選擇。',
  'tour.v27.tune.open': '開啟 DSP',
  'tour.v27.tune.ask': '讓它聽起來像 {song}，但高音別那麼刺耳。',
  'tour.v27.tune.reply':
    '草稿已套上，並在這首歌上檢查過：150 Hz 以下更溫暖，3 kHz 處沒那麼尖。',
  'tour.v27.tune.why1': '這首歌這裡更溫暖',
  'tour.v27.tune.why2': '歌曲柔和處少些尖銳',

  'tour.v27.record.name': '每首歌自己的預設組',
  'tour.v27.record.subtitle': '跟著歌曲或專輯保存',
  'tour.v27.record.kicker': '媒體庫 · 專屬預設組',
  'tour.v27.record.title': '為一首歌做的預設組，就留在這首歌上',
  'tour.v27.record.lead':
    '「用人工智慧調音」或 Smart EQ 做好預設組後，可以為這首歌或整張專輯保留。播放這些音樂時它就會生效，播完恢復你自己的聲音，預設組清單也不會變長。',
  'tour.v27.record.point1':
    '為這首歌、這張專輯保留，或存成可用於任何音樂的預設組。',
  'tour.v27.record.point2':
    '在這首歌或這張專輯的「選擇聲音」裡，它自己的預設組排在最前。',
  'tour.v27.record.point3':
    '它存成音樂旁邊的一個小檔案，音樂到哪裡它就到哪裡：換電腦或重新安裝都在。',
  'tour.v27.record.open': '開啟媒體庫',

  'tour.v27.smart.name': 'Smart EQ',
  'tour.v27.smart.subtitle': '一整套預設組，不用人工智慧',
  'tour.v27.smart.kicker': 'DSP · SMART EQ',
  'tour.v27.smart.title': '為你的音樂做一整套預設組，不用人工智慧',
  'tour.v27.smart.lead':
    '在媒體庫裡對一首歌或一張專輯按右鍵，選擇 Smart EQ，或在 Auto EQ 裡按「用 Smart EQ 調音」。FluidEQ 會測量音樂，從它的風格出發，按自己的規則設好曲線和濾波器。專輯的預設組由它的所有歌曲得出。',
  'tour.v27.smart.point1':
    '看著它成形：測量時，光點聚到圖表上，最後合成預設組的曲線。',
  'tour.v27.smart.point2': '換風格，或一鍵微調音色、低音和力度。',
  'tour.v27.smart.point3':
    '每處改動都說明原因。和之前的聲音對比，再為歌曲、專輯保留，或存成預設組。',
  'tour.v27.smart.open': '開啟 DSP',

  'tour.v27.pages.name': '每個頁面都有你的 EQ',
  'tour.v27.pages.subtitle': '圖表、你的 EQ、預設組和音色',
  'tour.v27.pages.kicker': '每個頁面 · 圖表',
  'tour.v27.pages.title': '你的 EQ，在每個頁面',
  'tour.v27.pages.lead':
    '頁面下方的圖表現在是一張帶分頁的卡片。移動頻段、挑選預設組或調音色，都不用離開 DSP、媒體庫或其他頁面，每個頁面都記得自己的分頁。',
  'tour.v27.pages.point1': '圖表、你的 EQ、預設組和音色，就在卡片頂部。',
  'tour.v27.pages.point2':
    '所有通往預設組的入口都會在 DSP 頁開啟這個分頁：預設組清單和濾波器同在一個畫面。',
  'tour.v27.pages.point3':
    'DSP 開關會關掉整套預設組，曲線和濾波器一起，再按一下全部恢復。',
  'tour.v27.pages.open': '開啟 DSP',

  'tour.v27.gaming.name': '分享遊戲設定檔',
  'tour.v27.gaming.subtitle': '精選、社群和「分享」選單',
  'tour.v27.gaming.kicker': '遊戲實驗室 · 分享',
  'tour.v27.gaming.title': '像預設一樣分享遊戲設定檔',
  'tour.v27.gaming.lead':
    '遊戲實驗室匯集了 FluidEQ 精選的設定檔和其他成員分享的設定檔。先在你的遊戲裡試聽，再決定是否保留；你自己的設定檔可以用連結、論壇貼文或檔案分享出去。',
  'tour.v27.gaming.point1':
    '正在你玩的遊戲裡試聽一個設定檔：「用於」會保留它，「停止試聽」讓遊戲恢復原樣。',
  'tour.v27.gaming.point2':
    '精選：FluidEQ 挑選的設定檔，每個都有自己的曲線、遊戲濾鏡和適用的遊戲。',
  'tour.v27.gaming.point3':
    '你的每個設定檔都有「分享」：在社群中展示、發佈到論壇、複製連結或匯出為檔案。',
  'tour.v27.gaming.open': '開啟遊戲實驗室',

  'tour.v27.output.name': '輸出內建的效果',
  'tour.v27.output.subtitle': '關閉耳機廠商的效果',
  'tour.v27.output.kicker': '輸出 · 內建效果',
  'tour.v27.output.title': '你的耳機上只留 FluidEQ，隨你選',
  'tour.v27.output.lead':
    '很多耳機和音效卡會在 FluidEQ 旁邊執行廠商自己的效果。「輸出」卡片會列出它們的名稱，一個開關就能全部關閉，還會顯示 Windows 空間音效的名稱。',
  'tour.v27.output.point1':
    '一個開關關閉廠商的效果，只需一次 Windows 授權，並能原樣復原。',
  'tour.v27.output.point2':
    '裝置內部或廠商應用程式裡執行的處理也會說明，因為 Windows 的任何開關都管不到那裡。',
  'tour.v27.output.point3':
    '此輸出上的 Windows 空間音效及其名稱，並可直接前往 Windows 的「音效」頁面。',
  'tour.v27.output.open': '開啟等化器',

  'tour.v27.mic.name': '麥克風：在 Windows 中',
  'tour.v27.mic.subtitle': 'Windows 如何處理你的麥克風',
  'tour.v27.mic.kicker': '麥克風 · 在 WINDOWS 中',
  'tour.v27.mic.title': '看看 Windows 對你的麥克風做了什麼',
  'tour.v27.mic.lead':
    '「麥克風」分頁現在會讀取 Windows 自己對麥克風做的事，從驅動程式裡的增益到正在錄音的應用程式，並告訴你需要留意什麼。',
  'tour.v27.mic.point1':
    '當 Windows 裡有東西影響你的聲音時，側欄最後一列會亮起。',
  'tour.v27.mic.point2':
    'Windows 做的每件事各占一列：通話預設麥克風、增益、正在錄音的應用程式、通話時壓低其他聲音。',
  'tour.v27.mic.point3':
    '只讀取，從不變更：Windows 的音效設定一鍵可達，「重新查看」會重新讀取。',
  'tour.v27.mic.open': '開啟麥克風',

  'tour.v27.library.name': '媒體庫選單',
  'tour.v27.library.subtitle': '右鍵選單和可調寬度的欄',
  'tour.v27.library.kicker': '媒體庫',
  'tour.v27.library.title': '右鍵點播放清單，拖曳欄寬',
  'tour.v27.library.lead':
    '「接下來播放」和每個播放清單都有右鍵選單，完整視窗和輕巧播放器裡都有；清單的每一欄都可以調寬或調窄。',
  'tour.v27.library.point1':
    '播放清單的選單：播放、加入「接下來播放」、重新命名或刪除。',
  'tour.v27.library.point2':
    '拖曳欄標題的邊緣，只有這一欄會變寬；需要時表格可以橫向捲動。',
  'tour.v27.library.point3':
    '「接下來播放」裡的歌曲也有選單：播放、加星號、在檔案總管中顯示或移出。',
  'tour.v27.library.open': '開啟媒體庫',

  'tour.v27.more.name': '還有更多',
  'tour.v27.more.subtitle': '2.7 的其他一切',
  'tour.v27.more.title': '其他所有新功能',

  'tour.v27.also': '2.7 的其他新功能',
  'tour.v27.also.presetVolume':
    '切換預設組會直接落在它自己的音量上：開啟自動正規化時，音量只動一次，就到該在的位置。',
  'tour.v27.also.ownAi':
    '「用人工智慧調音」裡的「使用你自己的 AI」，讓任何支援 MCP 的助理都能用上它的工具。',
  'tour.v27.also.screen':
    '在筆電或較小的螢幕上，FluidEQ 能顯示更多內容，文字依然一樣大。',
  'tour.v27.also.songEnd':
    '一首歌結束後總會接著播下一首，交叉淡入淡出也不再跳過專輯裡的每第二首。',
  'tour.v27.also.surprise':
    '「給我驚喜」旁的箭頭會帶你回到剛才的清單，同一首歌、同一秒。',
  'tour.v27.also.camera': '視窗頂部的相機會為 FluidEQ 拍張照，可直接貼到論壇。',
  'tour.v27.also.curve':
    '統一的「曲線」濾鏡：預設或遊戲的音色在 DSP 頁面和遊戲實驗室裡都有自己的卡片，隨時可以重新塑形。',
  'tour.v27.also.denoise':
    '去噪會去掉每個設定檔承諾去掉的嘶聲，喀噠聲修復也不再自己製造喀噠聲。',
  'tour.v27.also.normalizer':
    '當歌曲借用自己的效果鏈時，正規化器、交叉淡入淡出和母帶處理保持開啟。',
  'tour.v27.also.library':
    '媒體庫會回到你離開時的位置，正在播放的歌曲能立即寫入新標籤，進度列也不再卡住。',
  'tour.v27.also.shareSound':
    '透過「分享音訊」播放的歌曲會帶上它的聲音；如果你有自己的，就播放你的，Auto EQ 會說明播放的是誰的。',
  'tour.v27.also.presetKept':
    '在歌曲的聲音借用某個預設組時編輯它，下一首歌要求同一預設組時會繼續播放你編輯後的版本。',

  'tour.v27.grid.name': '貼合網格的圖表場景',
  'tour.v27.grid.subtitle': '每個頻率都在它的線上',
  'tour.v27.grid.kicker': '場景 · 網格',
  'tour.v27.grid.title': '為你的音樂而做的視覺化，立在等化器網格上',
  'tour.v27.grid.lead':
    '場景現在偏重為你的音樂做視覺化：波形、頻譜、長條和線條，每個頻率都在它的網格線上，每個電平都在 dB 刻度上。發布前會先檢查這一點。',
  'tour.v27.grid.point1': '圖表上的場景，每個頻率都落在圖表為它畫的那條線上。',
  'tour.v27.grid.point2':
    '網格與刻度：八個音和三個電平，各自標在場景畫出它的位置。',
  'tour.v27.grid.point3': '檢查發現的問題，用你的語言說明，之後場景才能發布。',
  'tour.v27.grid.open': '開啟場景',

  'tour.v27.ideas.name': '看得見的點子',
  'tour.v27.ideas.subtitle': '四種頻譜，在聊天裡動起來',
  'tour.v27.ideas.kicker': '工作室 · 點子',
  'tour.v27.ideas.title': '先看它動起來，再決定',
  'tour.v27.ideas.lead':
    '向工作室的聊天要點子，它會給出四種頻譜，各有各的材質和顏色。指向其中一個，它就隨你的音樂動起來。做出來、再來幾個類似的，或把兩個混在一起。',
  'tour.v27.ideas.point1': '聊天裡畫出四個點子，沒有一個和你已有的場景雷同。',
  'tour.v27.ideas.point2':
    '問得籠統時，它會先問你想往哪個方向走，答案按一下就好。',
  'tour.v27.ideas.point3':
    '輸入框的 + 裡：圖片、點子，或給這則訊息用的技能，例如 LED 電平表、玻璃或每個節拍。',
  'tour.v27.ideas.open': '開啟場景',
  'tour.v27.ideas.question': '它應該是什麼樣子？',

  'tour.v27.favourites.name': '收藏夾',
  'tour.v27.favourites.subtitle': '每個樣式和場景都有星號',
  'tour.v27.favourites.kicker': '場景 · 外觀',
  'tour.v27.favourites.title': '把喜愛的外觀放進「收藏夾」',
  'tour.v27.favourites.lead':
    '外觀選擇器裡的每個樣式和場景，包括你自己的，都有一顆星。加星後，它就在「收藏夾」裡等你，只儲存在這台電腦上。',
  'tour.v27.favourites.point1':
    '「全部」下方的「收藏夾」匯集所有加了星的外觀。',
  'tour.v27.favourites.point2': '外觀的星號，加星後一直亮著。',
  'tour.v27.favourites.point3':
    '「新增與更新」現在用閃光圖示，星號只代表一種意思。',
  'tour.v27.favourites.open': '開啟圖表',

  'tour.v27.studio.name': '更簡單的工作室',
  'tour.v27.studio.subtitle': '為圖表場景而生',
  'tour.v27.studio.kicker': '工作室',
  'tour.v27.studio.title': '更簡單的工作室，為圖表而生',
  'tour.v27.studio.lead':
    '編輯模式已移除：AI、「程式碼」分頁和「調音」負責一切。工作室的 AI 專做為你的音樂服務的視覺化，你要什麼它仍然都會做。',
  'tour.v27.studio.point1': '你的專案，以及目前在其中的位置：「3 / 23」。',
  'tour.v27.studio.point2':
    '舞台的操作列，刻度從這裡開啟；Ctrl+G 顯示或隱藏舞台的網格。',
  'tour.v27.studio.point3':
    '圖表的頻率範圍和坡度，與圖表「檢視」選單是同一個設定。',
  'tour.v27.studio.open': '開啟場景',

  'tour.v27.alsoScenes': '2.7 的其他新功能',
  'tour.v27.alsoScenes.city':
    'Neon City 又是一座完整的城市，從一邊到另一邊，每棟樓都隨自己的頻段在 dB 刻度上起落。',
  'tour.v27.alsoScenes.colours':
    '在工作室做的波形或長條場景，可以選擇顏色的走向：從低音到高音、從下到上，或從輕到響。',
  'tour.v27.alsoScenes.projects':
    '最近編輯的專案排在工作室清單最前，各帶圖片；新專案也可以從空白開始。',
  'tour.v27.alsoScenes.slope':
    '場景能聽到圖表繪製的完整頻譜，從 10 Hz 直到輸出的上限，還有它的坡度：「檢視」選單中的「分析器坡度」會傾斜每個場景聽到的頻譜。',
  'tour.v27.alsoScenes.edges':
    '圖表場景會延伸到 20 Hz 和 20 kHz 之外的圖表邊緣，開啟坡度時也保持在線上；空白的工作室聊天會推薦音訊視覺化作為起點。',
  'tour.v27.alsoScenes.editor':
    '樣式編輯器只顯示樣式用到的設定，頻譜圖也能使用紋理和圖片。',
  'tour.v27.alsoScenes.undo':
    '在「調音」裡剛按過「重設」時，「復原」能放回原來的內容，包括 AI 做的修改。',
  'tour.v27.alsoScenes.wallpapers':
    '桌面背景、3D 桌布和帶文字的場景現在都在 FluidWallpapers 這個新應用程式裡：「想把場景放到桌面上？」會在那裡開啟這個場景。',
  'tour.v27.alsoScenes.plus':
    '同一個 Plus 訂閱和同一份點數餘額在 FluidEQ 和 FluidWallpapers 中都可使用。',
} as const;

export default tour27;
