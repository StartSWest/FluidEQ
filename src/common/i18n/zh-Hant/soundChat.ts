/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

const soundChat = {
  'soundChat.title': '用人工智慧調音',
  'soundChat.label': '「用人工智慧調音」聊天',
  'soundChat.key.working': '正在處理',
  'soundChat.key.waiting': '等待你的回答',
  'soundChat.key.ready': '有內容可以試聽',
  'soundChat.key.hint':
    '說出一首歌、一位藝人或一種曲風：會測量你的音樂並為它建立聲音設定檔',
  'soundChat.empty.title': '說出你想要的聲音。Claude 會測量並建立你的設定檔。',
  'soundChat.empty.body':
    '一首歌、一位藝人、一種曲風，或只是幾個詞：「金屬，但別那麼刺耳」。',
  'soundChat.placeholderFirst': '說出一個參考…',
  'soundChat.placeholder': '提出修改，或說出另一個參考',
  'soundChat.missingTitle': '與你的人工智慧聊天來調校聲音',
  'soundChat.fine':
    '助理只會收到關於你音樂的數字：各頻段音量和響度。絕不會收到音訊。',
  'soundChat.draft.playing': '正在播放草稿',
  'soundChat.draft.before': '正在聽你之前的聲音',
  'soundChat.draft.note': '尚未儲存。按一下即可回到聊天之前的聲音。',
  'soundChat.draft.keep': '保留',
  'soundChat.draft.keepHint': '將此草稿儲存為你自己的預設組',
  'soundChat.draft.bringBackHint': '恢復到聊天之前的聲音',
  'soundChat.draft.hearBefore': '之前',
  'soundChat.draft.hearDraft': '草稿',
  'soundChat.draft.compare': '比較',
  'soundChat.draft.kept': '已儲存為 {name}',
  'soundChat.draft.keptWhere': '在你的預設組中',
  'soundChat.draft.from': '以 {name} 為基礎',
  'soundChat.draft.curveOnly':
    '使用 Equalizer APO 時，整個系統只能聽到曲線。濾波器在媒體庫播放器中生效。',
  'soundChat.draft.checked': '已用 {title} 檢查',
  'soundChat.draft.peak': '峰值 {value} dBTP',
  'soundChat.draft.crest': '峰值因數 {value} dB',
  'soundChat.draft.level': '相對之前 {value} LU',
  'soundChat.draft.unchecked': '未用歌曲檢查',
  'soundChat.basis.measured': '已測量 · 你的檔案',
  'soundChat.basis.heard': '現場聆聽',
  'soundChat.basis.notes': '來自 FluidEQ 的筆記',
  'soundChat.basis.knowledge': '來自知識 · 未測量',
  'soundChat.measure.loudness': '響度',
  'soundChat.measure.truePeak': '真峰值',
  'soundChat.measure.crest': '峰值因數',
  'soundChat.measure.range': '範圍',
  'soundChat.measure.through': '經過你的設定檔 {value}',
  'soundChat.measure.spectrum': '{title} 的頻譜',
  'soundChat.measure.legendSong': '歌曲',
  'soundChat.measure.legendThrough': '經過你的設定檔',
  'soundChat.live.title': '正在播放的聲音',
  'soundChat.playingNow': '正在播放的設定檔',
  'soundChat.progress.measuring': '正在測量 {title}',
  'soundChat.progress.listening': '正在聆聽播放的聲音',
  'soundChat.progress.note': '靜音測量。你的音樂照常播放，不會影響結果。',
  'soundChat.progress.cancel': '取消',
  'soundChat.row.on': '開啟',
  'soundChat.row.off': '關閉',
  'soundChat.row.none': '—',
  'soundChat.row.band': '頻段 {index}',
  'soundChat.row.type.peak': '峰值',
  'soundChat.row.type.low_shelf': '低架',
  'soundChat.row.type.high_shelf': '高架',
  'soundChat.step.read_sound': '讀取了正在播放的聲音',
  'soundChat.step.read_soundNow': '正在讀取播放的聲音',
  'soundChat.step.list_presets': '查看了預設組',
  'soundChat.step.list_presetsNow': '正在查看預設組',
  'soundChat.step.read_preset': '讀取了一個預設組',
  'soundChat.step.read_presetNow': '正在讀取預設組',
  'soundChat.step.read_genre_notes': '讀取了曲風筆記',
  'soundChat.step.read_genre_notesNow': '正在讀取曲風筆記',
  'soundChat.step.find_tracks': '搜尋了你的媒體庫',
  'soundChat.step.find_tracksNow': '正在搜尋你的媒體庫',
  'soundChat.step.measure_track': '測量了一首歌',
  'soundChat.step.measure_trackNow': '正在測量一首歌',
  'soundChat.step.listen_live': '聆聽了正在播放的聲音',
  'soundChat.step.listen_liveNow': '正在聆聽播放的聲音',
  'soundChat.step.check_draft': '用一首歌檢查了設定檔',
  'soundChat.step.check_draftNow': '正在用一首歌檢查設定檔',
  'soundChat.step.try_draft': '套用了草稿',
  'soundChat.step.try_draftNow': '正在套用草稿',
  'soundChat.step.try_draftAgain': '草稿需要調整：正在重試',
  'soundChat.step.try_draftAgainHint':
    '每個草稿在你聽到之前，FluidEQ 都會先用你的音樂檢查。峰值過高或音量改變的會退回調整。這不是出錯。',
  'soundChat.step.keep_as_preset': '儲存了草稿',
  'soundChat.step.keep_as_presetNow': '正在儲存草稿',
  'soundChat.step.bring_back': '恢復了你的聲音',
  'soundChat.step.bring_backNow': '正在恢復你的聲音',
  'soundChat.step.other': '調整了聲音',
  'soundChat.step.otherNow': '正在調整聲音',
  'soundChat.ask.web':
    '用於在網路上查閱唱片或藝人的資料。查到的內容會標為未測量。',
  'soundChat.curve.draft':
    '{name}，來自「用人工智慧調音」的草稿。聊天之前的曲線畫在它後面。',
  'soundChat.pin.add': '釘選',
  'soundChat.pin.addHint':
    '為這則訊息釘選一個參考。在輸入框中輸入 @ 會開啟同一個清單',
  'soundChat.pin.remove': '取消釘選 {name}',
  'soundChat.pin.use': '釘選「{name}」',
  'soundChat.pin.none': '你的媒體庫中沒有符合的項目',
  'soundChat.pin.nothingPlaying': '沒有正在播放的聲音',
  'soundChat.pin.library': '媒體庫中的一首歌',
  'soundChat.pin.libraryHint': '可以搜尋；正在播放的在最上面',
  'soundChat.pin.playing': '正在播放的聲音',
  'soundChat.pin.playingHint': '任何程式，依播放的樣子釘選',
  'soundChat.pin.preset': '一個預設組',
  'soundChat.pin.presetHint': 'FluidEQ 的或你自己的',
  'soundChat.pin.genre': '一種曲風',
  'soundChat.pin.genreHint': 'FluidEQ 有筆記的，或你說出的任何曲風',
  'soundChat.pin.artist': '一位藝人',
  'soundChat.pin.artistHint': '任何名字：先查你的媒體庫，再查網路',
  'soundChat.pin.sound': '一種聲音',
  'soundChat.pin.soundHint': '你為想要的聲音取的名字',
  'soundChat.pin.searchLibrary': '搜尋你的媒體庫…',
  'soundChat.pin.searchPreset': '搜尋預設組…',
  'soundChat.pin.searchGenre': '說出一種曲風…',
  'soundChat.pin.searchArtist': '說出一位藝人…',
  'soundChat.pin.searchSound': '為聲音取個名字…',
  'soundChat.mode.new': '新增預設組',
  'soundChat.pin.output': '目前的輸出聲音',
  'soundChat.pin.outputHint': '無論播放什麼，不限於一首歌',
  'soundChat.draft.listed': '在這裡製作，尚未保留',
  'soundChat.pin.album': '媒體庫中的一張專輯',
  'soundChat.pin.albumHint': '為整張專輯做一個預設組',
  'soundChat.pin.searchAlbum': '搜尋你的專輯…',
  'soundChat.pin.albumSongs': '{count} 首歌',
  'soundChat.step.measure_album': '已測量一張專輯',
  'soundChat.step.measure_albumNow': '正在測量專輯',
  'soundChat.draft.playThis': '播放這一版',
  'soundChat.draft.playThisHint':
    '重新套用這一版；「之前」「草稿」「保留」隨後都作用於它',
  'soundChat.progress.waitingSilent':
    '已暫停：沒有聲音在播放。重新播放後會繼續聆聽',
  'soundChat.progress.waitingOther':
    '已暫停：正在播放另一首歌。重新播放「{title}」後會繼續聆聽',
  'soundChat.own.title': '使用你自己的 AI',
  'soundChat.own.body':
    '把 FluidEQ 的聲音工具開放給你自己的 AI 助理：它會像這個聊天一樣讀取你的聲音、測量你的歌曲、套用草稿並保留預設組。僅限這台電腦，並需要你的金鑰；傳遞的只有關於音樂的數值，絕不是音訊。',
  'soundChat.own.bodyOn':
    'FluidEQ 已自動把自己加入這台電腦上的 AI 助理：',
  'soundChat.own.connected':
    '{name} 已連線',
  'soundChat.own.connectedAnyone':
    '你的 AI 已連線',
  'soundChat.own.since':
    '自 {time} 起',
  'soundChat.own.connection':
    '連線',
  'soundChat.own.providers':
    '這台電腦上的 AI 助理',
  'soundChat.own.state.connected':
    '已連線',
  'soundChat.own.state.working':
    '正在連線…',
  'soundChat.own.state.missing':
    '未安裝',
  'soundChat.own.state.off':
    '未連線',
  'soundChat.own.why.busy':
    '未能完成：它的設定檔被占用',
  'soundChat.own.why.format':
    '未能完成：它的設定檔包含註解或 FluidEQ 不會改寫的格式',
  'soundChat.own.why.unreadable':
    '無法讀取或寫入它的設定檔',
  'soundChat.own.why.command':
    '未能完成：它自己的指令沒有完成',
  'soundChat.own.retry':
    '重試',
  'soundChat.own.other':
    '其他 AI',
  'soundChat.own.otherHint':
    '手動加入用的位址和鑰匙',
  'soundChat.own.copyOther':
    '複製資訊',
  'soundChat.own.oldKey':
    '在新鑰匙之前開啟的 AI 工作階段仍在使用舊鑰匙：請在其中開始新的工作階段。',
  'soundChat.own.keyHint':
    '此鑰匙只開啟這些工具，且只在這台電腦上。',
  'soundChat.own.yourAi':
    '你的 AI',
  'soundChat.own.watch':
    '查看',
  'soundChat.own.howTitle': '怎麼用',
  'soundChat.own.step.open': '在新對話中開啟你的 AI。已經開啟的對話看不到 FluidEQ。',
  'soundChat.own.step.openWith':
    '用它那一行的「{open}」按鈕在新對話中開啟你的 AI。已經開啟的對話看不到 FluidEQ。',
  'soundChat.own.step.ask': '用你自己的話告訴它。例如：',
  'soundChat.own.step.watch': '在這裡看它做了什麼，並聽一聽。然後按「{keep}」，或按「{back}」回到之前的聲音。',
  'soundChat.own.example.concert': '用 FluidEQ 讓我的聲音像現場演唱會',
  'soundChat.own.example.harsh': '調整正在播放的歌：高音別那麼刺耳',
  'soundChat.own.example.metal': '做一個金屬樂預設組，但別那麼刺耳',
  'soundChat.own.copyExample': '複製',
  'soundChat.own.quoted': '「{text}」',
  'soundChat.own.open': '開啟',
  'soundChat.own.openName': '開啟 {name}',
  'soundChat.own.openHint': '在新對話中啟動 {name}',
  'soundChat.own.openFailed': '無法啟動 {name}。請你自己開啟它。',
  'soundChat.own.connectedCount': '已連接的 AI：{count}',
  'soundChat.own.tuning': '{name} 正在調音…',
  'soundChat.own.lastSeen': '最近連接：{name}，{time}',
  'soundChat.own.state.updated': '已更新',
  'soundChat.own.why.edited': '已手動修改：FluidEQ 保持原樣',
  'soundChat.own.update': '更新',
  'soundChat.own.live':
    '無需手動更新：FluidEQ 會讓每個連線保持最新，你的 AI 在下一次新對話中就會拿到 FluidEQ 最新的工具和說明。',
  'soundChat.own.copyFor': '為你的 AI 複製',
  'soundChat.own.copiedFor': '已複製：貼到你的 AI 的新對話中',
  'soundChat.own.copyForHint': '複製這則請求，貼到你自己 AI 的新對話中',
  'soundChat.own.prompt.tools': '請用 FluidEQ 的聲音工具（fluideq-sound）來做。',
  'soundChat.own.prompt.sound':
    '用 FluidEQ 的聲音工具（fluideq-sound）調整我的聲音：先讀取目前的聲音，再問我想要什麼。',
  'soundChat.feed.title':
    '你的 AI 在做什麼',
  'soundChat.feed.note':
    '你的 AI 寫給你的內容留在它自己的視窗裡。這裡顯示它向 FluidEQ 要求了什麼，以及得到了什麼。',
  'soundChat.feed.now':
    '現在',
  'soundChat.feed.someSong':
    '一首歌',
  'soundChat.feed.someAlbum':
    '一張專輯',
  'soundChat.feed.somePreset':
    '一個預設組',
  'soundChat.feed.curveBands':
    '曲線頻段：{count}',
  'soundChat.feed.curveEmpty':
    '曲線為空',
  'soundChat.feed.rackOff':
    '濾鏡已關閉',
  'soundChat.feed.found':
    '找到的歌曲：{count}',
  'soundChat.feed.presetsListed':
    '預設組：{count}',
  'soundChat.feed.curve':
    '草稿的曲線（頻段：{count}）',
  'soundChat.feed.why.refused':
    'FluidEQ 自己的檢查拒絕了它：更響或超過峰值。你的 AI 會修正。',
  'soundChat.feed.why.cancelled':
    '你取消了。',
  'soundChat.feed.why.unreadable':
    '無法開啟這首歌的檔案。',
  'soundChat.feed.why.other':
    'FluidEQ 無法完成。',
  'soundChat.feed.read_sound.done':
    '讀取了正在播放的聲音',
  'soundChat.feed.read_sound.doing':
    '正在讀取正在播放的聲音',
  'soundChat.feed.list_presets.done':
    '讀取了預設組清單',
  'soundChat.feed.list_presets.doing':
    '正在讀取預設組清單',
  'soundChat.feed.read_preset.done':
    '讀取了預設組 {subject}',
  'soundChat.feed.read_preset.doing':
    '正在讀取預設組 {subject}',
  'soundChat.feed.read_genre_notes.done':
    '讀取了 {subject} 的說明',
  'soundChat.feed.read_genre_notes.doing':
    '正在讀取 {subject} 的說明',
  'soundChat.feed.find_tracks.done':
    '在你的媒體庫中搜尋了「{subject}」',
  'soundChat.feed.find_tracks.doing':
    '正在你的媒體庫中搜尋「{subject}」',
  'soundChat.feed.measure_track.done':
    '測量了 {subject}',
  'soundChat.feed.measure_track.doing':
    '正在測量 {subject}',
  'soundChat.feed.measure_album.done':
    '測量了專輯 {subject}',
  'soundChat.feed.measure_album.doing':
    '正在測量專輯 {subject}',
  'soundChat.feed.listen_live.done':
    '聽了正在播放的內容',
  'soundChat.feed.listen_live.doing':
    '正在聽正在播放的內容',
  'soundChat.feed.check_draft.done':
    '用 {subject} 檢查了草稿',
  'soundChat.feed.check_draft.doing':
    '正在用 {subject} 檢查草稿',
  'soundChat.feed.try_draft.done':
    '套用了草稿：{subject}',
  'soundChat.feed.try_draft.doing':
    '正在套用草稿：{subject}',
  'soundChat.feed.keep_as_preset.done':
    '儲存了預設組 {subject}',
  'soundChat.feed.keep_as_preset.doing':
    '正在儲存預設組 {subject}',
  'soundChat.feed.bring_back.done':
    '恢復了你之前的聲音',
  'soundChat.feed.bring_back.doing':
    '正在恢復你之前的聲音',
  // The first message, sent by itself when Tune with AI is pressed on a
  // record in the Library.
  'soundChat.start.album':
    '為這張專輯調一個預設。先測量它，考慮它的風格，放上一個草稿讓我聽，並告訴我你改了什麼。',
  'soundChat.start.song':
    '為這首歌調一個預設。先測量它，考慮它的風格，放上一個草稿讓我聽，並告訴我你改了什麼。',
  // Keep, for the song or the album the conversation tunes.
  'soundChat.draft.keepSong': '為這首歌保留',
  'soundChat.draft.keepAlbum': '為這張專輯保留',
  'soundChat.draft.keepSongHint':
    '把這個草稿存為這首歌自己的聲音：這首歌播放時就用它，之後恢復你自己的聲音',
  'soundChat.draft.keepAlbumHint':
    '把這個草稿存為這張專輯自己的聲音：專輯裡每首歌都用它，之後恢復你自己的聲音',
  'soundChat.draft.asPreset': '存為預設',
  'soundChat.draft.keptSong': '{name} 現在隨這首歌播放',
  'soundChat.draft.keptAlbum': '{name} 現在隨這張專輯播放',
  'soundChat.draft.keptElsewhereAlbum':
    '現在播放的是另一張專輯，所以您聽到的是自己的聲音。播放這張專輯的歌曲時，就會用這個聲音。',
  'soundChat.draft.keptElsewhereSong':
    '現在播放的是另一首歌，所以您聽到的是自己的聲音。播放這首歌時，就會用這個聲音。',
  'soundChat.draft.yours':
    '包含你自己的改動。保留會按你聽到的樣子保存；對話的版本可從它的卡片再次播放。',
  'soundChat.start.any':
    '按這個來調我的聲音。測量或讀取你需要的內容，放上一個草稿讓我聽，並告訴我你改了什麼。',
  'soundChat.start.again':
    '把這個再調一次。讀取現在的聲音，測量你需要的內容，放上一個新草稿，並告訴我你改了什麼。',
} as const;

export default soundChat;
