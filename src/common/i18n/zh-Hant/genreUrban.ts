/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const genreUrban = {
  'genre.hiphop.hook': 'Boom bap：硬派大鼓，人聲在上',
  'genre.hiphop.story':
    'Boom bap 以 85 至 95 BPM 搖擺，短促有力的取樣大鼓，人聲在上，是排行榜中聲場最窄的混音。較早的唱片在 50 Hz 以下偏薄，而取樣、黑膠和 808 本身已經飽和。',
  'genre.hiphop.pin.50': '為較早的唱片補足超低音',
  'genre.hiphop.pin.50.why': '提升 boom bap 偏薄的地方。',
  'genre.hiphop.pin.500': '低音與人聲之間的混濁',
  'genre.hiphop.pin.500.why': '清理乾淨，讓饒舌浮在最上層。',
  'genre.hiphop.pin.12500': '帶沙塵感的高頻',
  'genre.hiphop.pin.12500.why': '以取樣唱片製成的節拍，本來就是這種聲音。',
  'genre.hiphop.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.hiphop.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.hiphop.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。',
  'genre.hiphop.off':
    '激勵器、Bass Forge 和 Bass Punch 已備妥但保持關閉：取樣本身已經飽和，而 Bass Forge 會為低音音符增加 16% 的新聲音。',
  'genre.rap.hook': '人聲就是主角',
  'genre.rap.story':
    '速度隨節拍而定，從 85 BPM 的 boom bap 到 140 BPM 的 drill，但人聲就是這張唱片：置中、乾淨、清晰可辨。',
  'genre.rap.pin.50': '留在人聲之下的低音',
  'genre.rap.pin.50.why': '有份量，但不蓋過歌詞。',
  'genre.rap.pin.200': '減輕人聲的胸腔共鳴',
  'genre.rap.pin.200.why': '低音容易讓饒舌變混濁的位置。',
  'genre.rap.pin.2000': '子音',
  'genre.rap.pin.2000.why': '清晰度，稍微往前。',
  'genre.rap.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.rap.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.rap.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。',
  'genre.rap.off':
    'Bass Forge 已備妥但保持關閉：低音的諧波會落在人聲的胸腔共鳴上。',
  'genre.trap.hook': '手機也聽得到的長 808',
  'genre.trap.story':
    '記譜為 140 BPM，感覺則是 70：30 至 60 Hz 的長 808，刻意失真，踩鈸以三連音滾奏。120 Hz 以下全為單聲道。',
  'genre.trap.pin.50': '808 保持不變',
  'genre.trap.pin.50.why':
    '在全頻段系統上絕不提升，它已經是唱片中最大聲的部分。',
  'genre.trap.pin.315': '精簡的中低音',
  'genre.trap.pin.315.why': '符合 trap 的混音方式。',
  'genre.trap.pin.8000': '清脆的踩鈸',
  'genre.trap.pin.8000.why': '滾奏清晰可辨。',
  'genre.trap.stage.bassForge':
    '808 的泛音（40 Hz 的音對應 80、120 和 160 Hz），讓小喇叭也能播放；不加低八度。',
  'genre.trap.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.trap.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.trap.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。',
  'genre.trap.off': '不用激勵器，也不用 Bass Punch：808 本身已經失真。',
  'genre.rnb.hook': '圓潤低頻上的絲滑高音',
  'genre.rnb.story':
    '感覺為 60 至 100 BPM，808 或合成器貝斯搭配柔和圓潤的大鼓，親密的人聲置中，四周是層層和聲與 pad。',
  'genre.rnb.pin.50': '圓潤的低頻',
  'genre.rnb.pin.50.why': '溫暖，不轟鳴。',
  'genre.rnb.pin.1250': '柔順，不帶鼻音',
  'genre.rnb.pin.1250.why': '稍微放鬆，讓人聲保持絲滑。',
  'genre.rnb.pin.12500': '絲滑的高音',
  'genre.rnb.pin.12500.why': '人聲之上的空氣感。',
  'genre.rnb.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.rnb.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.rnb.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。',
  'genre.rnb.off': '激勵器已備妥但保持關閉：在這種人聲上，諧波會落在換氣聲上。',
  'genre.soul.hook': '磁帶、真空管和現場樂團',
  'genre.soul.story':
    '慢板約 60 至 72 BPM，中速約 88 至 110 BPM。富有旋律的電貝斯與柔和的大鼓，由樂團一起錄到磁帶。60 年代的立體聲混音常將聲部大幅分置左右，原始錄音約為 −12 至 −16 LUFS。',
  'genre.soul.pin.32': '不補磁帶上沒有的低頻',
  'genre.soul.pin.32.why': '磁帶時代的唱片在 50 Hz 以下幾乎沒有內容。',
  'genre.soul.pin.80': '旋律性貝斯的溫暖感',
  'genre.soul.pin.80.why': '承載整首歌的旋律線。',
  'genre.soul.pin.5000': '不加空氣感',
  'genre.soul.pin.5000.why': '予以降低：提升空氣感會放大磁帶嘶聲。',
  'genre.soul.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.soul.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.soul.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。較慢的釋放時間可避免跟隨每個鼓點起伏。',
  'genre.soul.off':
    '激勵器已備妥但保持關閉：磁帶和真空管就是它的聲音，激勵器會放大它們的嘶聲。',
  'genre.neoSoul.hook': '微醺感的現場律動',
  'genre.neoSoul.story':
    '感覺為 60 至 85 BPM，略微拖後的律動帶著鬼音，搭配現場貝斯和 Rhodes 電鋼琴。刻意溫暖、偏暗而復古。',
  'genre.neoSoul.pin.125': '溫暖而圓潤',
  'genre.neoSoul.pin.125.why': '現場貝斯和 Rhodes 電鋼琴。',
  'genre.neoSoul.pin.1250': '偏暗而柔順',
  'genre.neoSoul.pin.1250.why': '稍微放鬆，不讓任何聲音突出。',
  'genre.neoSoul.pin.12500': '不加光澤',
  'genre.neoSoul.pin.12500.why': '目標就是溫暖和偏暗。',
  'genre.neoSoul.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.neoSoul.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.neoSoul.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。較慢的釋放時間可避免跟隨每個鼓點起伏。',
  'genre.neoSoul.off': '激勵器已備妥但保持關閉：不用它，才能保持溫暖和偏暗。',
  'genre.funk.hook': '貝斯是主角，第一拍就是一切',
  'genre.funk.story':
    '100 至 125 BPM 的平直十六分音符，以拍弦貝斯與幽靈音符搭配悶厚的底鼓和緊實的小鼓。聲音乾爽、有力，突出中頻；70 年代的母帶響度約為 −12 至 −16 LUFS。',
  'genre.funk.pin.80': '緊實的低頻貝斯',
  'genre.funk.pin.80.why': '有份量，但不讓音符糊掉。',
  'genre.funk.pin.500': '為顆粒感留出空間',
  'genre.funk.pin.500.why': '讓每個拍弦和鬼音都清晰可辨。',
  'genre.funk.pin.2000': '貝斯拍弦與吉他刷弦',
  'genre.funk.pin.2000.why': '讓打擊般的起音更突出。',
  'genre.funk.pin.12500': '磁帶般的高頻，不刻意提亮',
  'genre.funk.pin.12500.why': '柔化高頻，不額外增加亮度。',
  'genre.funk.stage.bassPunch': '緊實的低頻，沒有會糊掉顆粒感的餘韻。',
  'genre.funk.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.funk.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.funk.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。',
  'genre.funk.off':
    '不使用激勵器或 Bass Forge：乾淨俐落、突出的中頻就是這類音樂的特色。',
  'genre.disco.hook': '四拍大鼓，搭配層層弦樂',
  'genre.disco.story':
    '約 122 BPM 的四拍大鼓、開放踩鈸與八度貝斯線，搭配寬廣的弦樂、銅管和和聲人聲。原始母帶約為 −12 至 −16 LUFS。',
  'genre.disco.pin.80': '大鼓的重量感',
  'genre.disco.pin.80.why': '穩定的四拍大鼓。',
  'genre.disco.pin.800': '替弦樂騰出空間',
  'genre.disco.pin.800.why': '稍微減少中頻，讓層疊的聲部更透氣。',
  'genre.disco.pin.8000': '開放踩鈸與光澤',
  'genre.disco.pin.8000.why': '那個年代的閃亮感。',
  'genre.disco.stage.bassPunch': '為大鼓增添一點份量，尾音在下一拍之前收住。',
  'genre.disco.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.disco.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.disco.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。',
  'genre.disco.off': '不用激勵器或 Bass Forge：開啟後踩鈸和弦樂會變得尖脆。',
} satisfies Partial<Dictionary>;

export default genreUrban;
