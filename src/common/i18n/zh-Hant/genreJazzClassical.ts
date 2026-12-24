/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const genreJazzClassical = {
  'genre.jazz.hook': '演奏的精華在中頻',
  'genre.jazz.story':
    '慢歌為 50 至 80 BPM，中速搖擺為 90 至 140，咆勃則超過 200：低音提琴、輕踩的大鼓和疊音鈸的空氣感，在經典 Blue Note 唱片上聲像分得很開。爵士是最安靜、動態最大的音樂之一，中位數為 −12.8 LUFS。',
  'genre.jazz.pin.125': '低音提琴的溫暖感',
  'genre.jazz.pin.125.why': '為單薄的舊轉錄增加厚度。',
  'genre.jazz.pin.1250': '減輕鼻音感',
  'genre.jazz.pin.1250.why': '給管樂和鋼琴空間，而不是強調它們。',
  'genre.jazz.pin.12500': '疊音鈸的空氣感',
  'genre.jazz.pin.12500.why': '鼓組的高頻，開闊。',
  'genre.jazz.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.jazz.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.jazz.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。較慢的釋放時間可避免跟隨每個鼓點起伏。',
  'genre.jazz.off':
    '激勵器已備妥但保持關閉：增加諧波會明顯改變管樂和鋼琴的音色。沒有任何壓縮、展寬或產生低音的處理。',
  'genre.smoothJazz.hook': '光澤感，刻意柔和',
  'genre.smoothJazz.story':
    '90 至 105 BPM 的平直 R&B 十六分音符，光澤感的寬廣立體聲，薩克斯風或吉他在前，高頻柔和。',
  'genre.smoothJazz.pin.80': '溫暖的低頻',
  'genre.smoothJazz.pin.80.why': '圓潤的電貝斯。',
  'genre.smoothJazz.pin.2000': '不提升薩克斯風的臨場感',
  'genre.smoothJazz.pin.2000.why': '稍微放鬆，讓主奏保持柔和。',
  'genre.smoothJazz.pin.12500': '光澤感的高頻',
  'genre.smoothJazz.pin.12500.why': '保留錄音室的光澤。',
  'genre.smoothJazz.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.smoothJazz.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.smoothJazz.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。較慢的釋放時間可避免跟隨每個鼓點起伏。',
  'genre.smoothJazz.off':
    '激勵器已備妥但保持關閉，也不用 Bass Punch：這種曲風刻意保持柔和。',
  'genre.fusion.hook': '電聲、明亮、技巧高超',
  'genre.fusion.story':
    '90 至 180 BPM 的奇數拍搖滾與放克律動，電貝斯、無琴衍貝斯和合成器，過門和齊奏樂句正是重點。70 年代的唱片為 −13 至 −17 LUFS。',
  'genre.fusion.pin.80': '貝斯和大鼓',
  'genre.fusion.pin.80.why': '律動的根基。',
  'genre.fusion.pin.315': '去除混濁',
  'genre.fusion.pin.315.why': '為快速樂句留出空間。',
  'genre.fusion.pin.12500': '維持錄音時的明亮',
  'genre.fusion.pin.12500.why': '這些唱片原有的高頻。',
  'genre.fusion.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.fusion.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。較慢的釋放時間可避免跟隨每個鼓點起伏。',
  'genre.fusion.off':
    '不用激勵器、Bass Punch 或 Bass Forge：樂器本身就會產生諧波，不再添加任何東西。',
  'genre.blues.hook': '粗獷、中頻突出',
  'genre.blues.story':
    '60 至 75 BPM 的慢速 12/8 拍和 90 至 140 的 shuffle，行走低音，以及成就這種聲音的過載。經典唱片為單聲道，母帶在 −12 至 −16 LUFS。',
  'genre.blues.pin.50': '不加假的超低音',
  'genre.blues.pin.50.why': '舊唱片的低頻保持偏低。',
  'genre.blues.pin.200': '為單薄的轉錄增加厚度',
  'genre.blues.pin.200.why': '舊錄音失去的溫暖感。',
  'genre.blues.pin.5000': '粗獷，不明亮',
  'genre.blues.pin.5000.why': '高音放鬆。',
  'genre.blues.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.blues.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.blues.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。較慢的釋放時間可避免跟隨每個鼓點起伏。',
  'genre.blues.off':
    '激勵器已備妥但保持關閉：過載就是它的聲音，不再添加任何東西。',
  'genre.classical.hook': '音樂廳的空間就是錄音',
  'genre.classical.story':
    '在音樂廳以 Decca Tree 或一對間隔麥克風錄製，母帶壓縮最多半分貝。古典錄音為 −16 至 −20 LUFS，響度範圍 15 至 20 LU，是所有曲風中動態最寬的。',
  'genre.classical.pin.80': '在低頻添一點廳堂感',
  'genre.classical.pin.80.why': '由中頻的凹陷來平衡。',
  'genre.classical.pin.800': '中頻略降',
  'genre.classical.pin.800.why': '這樣兩端的提升就不會增加響度。',
  'genre.classical.pin.12500': '音樂廳的空氣感',
  'genre.classical.pin.12500.why': '錄音時所在的空間。',
  'genre.classical.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。較慢的釋放時間可避免跟隨每個鼓點起伏。',
  'genre.classical.off':
    '完全不用立體聲擴展：音樂廳的空間就是錄音。激勵器和 Bass Punch 已備妥但保持關閉。',
  'genre.orchestra.hook': '完整保留管弦樂團的動態',
  'genre.orchestra.story':
    '完整的管弦樂團在寬廣深邃的音樂廳中錄製，−18 至 −23 LUFS，響度範圍 15 至 25 LU。罕見的全奏峰值，也就是定音鼓和大鼓，決定了整份錄音的電平。',
  'genre.orchestra.pin.125': '不提升低音提琴和定音鼓',
  'genre.orchestra.pin.125.why': '提升定音鼓的滾奏，只會去撞擊上限。',
  'genre.orchestra.pin.800': '減輕擁擠感',
  'genre.orchestra.pin.800.why': '整個聲部堆疊的位置。',
  'genre.orchestra.pin.12500': '音樂廳的空氣感',
  'genre.orchestra.pin.12500.why': '圍繞管弦樂團的空間。',
  'genre.orchestra.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。較慢的釋放時間可避免跟隨每個鼓點起伏。',
  'genre.orchestra.off':
    '不用立體聲擴展、激勵器、Bass Punch 或 Bass Forge：提升低音會讓定音鼓過載。',
  'genre.opera.hook': '本就能穿透管弦樂團的歌聲',
  'genre.opera.story':
    '歌手約在 2.4 至 3.1 kHz 的共振峰，讓歌聲不用麥克風也能穿透管弦樂團。歌劇錄音為 −18 至 −23 LUFS，最高音非常響亮。',
  'genre.opera.pin.315': '管弦樂團的混濁',
  'genre.opera.pin.315.why': '清理乾淨，不擋住人聲。',
  'genre.opera.pin.800': '人聲的厚度',
  'genre.opera.pin.800.why': '稍微往前。',
  'genre.opera.pin.3150': '共振峰保持不變',
  'genre.opera.pin.3150.why': '它本來就能傳得很遠；再提升會讓歌聲變得尖銳。',
  'genre.opera.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.opera.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。較慢的釋放時間可避免跟隨每個鼓點起伏。',
  'genre.opera.off':
    '不用立體聲擴展、激勵器或 Bass Punch：不展寬、不激勵、也不改變歌聲。',
  'genre.piano.hook': '最容易暴露缺點的音源之一',
  'genre.piano.story':
    '從 27.5 Hz 的 A0 到 C8，一件樂器就涵蓋整個音域，錄音為 −16 至 −20 LUFS，峰值很高。限制器會壓扁琴槌的敲擊並抬高尾音，增加諧波則會讓和弦變粗糙。',
  'genre.piano.pin.125': '左手的份量',
  'genre.piano.pin.125.why': '低音弦的厚度。',
  'genre.piano.pin.315': '去除近距離收音的箱音',
  'genre.piano.pin.315.why': '要的是音板，而不是琴蓋。',
  'genre.piano.pin.5000': '琴槌的起音',
  'genre.piano.pin.5000.why': '每個音的開端。',
  'genre.piano.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。較慢的釋放時間可避免跟隨每個鼓點起伏。',
  'genre.piano.off':
    '不用立體聲擴展、激勵器或 Bass Punch：不讓鋼琴飽和，也不改變它的樣貌。',
  'genre.strings.hook': '諧波本來就很豐富',
  'genre.strings.story':
    '從低音提琴到小提琴的弓弦樂器，保持自然的合奏聲像，柔順而有空氣感，為 −16 至 −22 LUFS。它們的諧波本來就很豐富，再加臨場感就會刺耳。',
  'genre.strings.pin.200': '大提琴與低音提琴的厚度',
  'genre.strings.pin.200.why': '低音聲部的溫暖。',
  'genre.strings.pin.2000': '不加臨場感',
  'genre.strings.pin.2000.why': '予以降低：弓弦在這裡會變得刺耳。',
  'genre.strings.pin.12500': '圍繞弦樂聲部的空氣感',
  'genre.strings.pin.12500.why': '弓弦之上的廳堂空間。',
  'genre.strings.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。較慢的釋放時間可避免跟隨每個鼓點起伏。',
  'genre.strings.off': '不用立體聲擴展，也不用激勵器：激勵器會讓弓弦變得刺耳。',
} satisfies Partial<Dictionary>;

export default genreJazzClassical;
