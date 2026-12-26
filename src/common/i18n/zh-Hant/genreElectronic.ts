/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const genreElectronic = {
  'genre.electronic.hook': '整個電子樂家族的中位數',
  'genre.electronic.story':
    '電子音樂的速度從 70 到 175 BPM：house 約 125，techno 133，trance 138，drum & bass 174。超低音佔了三分之一到一半的能量，低頻為配合夜店音響系統而採單聲道，母帶約在 −9.3 LUFS，峰值常超過滿刻度。',
  'genre.electronic.pin.50': '超低音',
  'genre.electronic.pin.50.why': '三分之一以上的音樂都在這裡。',
  'genre.electronic.pin.315': '為大鼓清除混濁',
  'genre.electronic.pin.315.why': '為大鼓的衝擊力留出空間。',
  'genre.electronic.pin.8000': '踩鈸與空氣感',
  'genre.electronic.pin.8000.why': '明亮混音的高頻。',
  'genre.electronic.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.electronic.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.electronic.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。',
  'genre.electronic.off':
    '激勵器、Bass Forge 和 Bass Punch 已備妥但保持關閉：激勵器會讓這裡的高頻很快變得刺耳，而超低音之下不需要再產生任何聲音。',
  'genre.edm.hook': 'Big room：大鼓就是貝斯',
  'genre.edm.story':
    '126 至 132 BPM 的 big room。在 drop 中大鼓就是貝斯，supersaw 本來就已展開，母帶經過削波，動態範圍為 3 到 6。',
  'genre.edm.pin.80': '大鼓就是貝斯',
  'genre.edm.pin.80.why': 'drop 的份量。',
  'genre.edm.pin.315': '去除混濁',
  'genre.edm.pin.315.why': '為大鼓留出空間。',
  'genre.edm.pin.5000': 'supersaw 的咬勁',
  'genre.edm.pin.5000.why': '主奏音色的輪廓。',
  'genre.edm.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.edm.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.edm.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。',
  'genre.edm.off':
    '激勵器已備妥但保持關閉：drop 已經什麼都有了，不需要加強超低音、展寬或增加諧波。',
  'genre.house.hook': 'pumping 就是律動',
  'genre.house.story':
    '約 125 BPM 的四四拍大鼓，深沉的 909 或 808 大鼓與低音此起彼落。House 是夜店曲風中聲場最寬的，但在 200 Hz 以下仍然很窄。',
  'genre.house.pin.80': '大鼓和起伏的低音',
  'genre.house.pin.80.why': '律動所在。',
  'genre.house.pin.500': '去除混濁',
  'genre.house.pin.500.why': '讓大鼓和低音保持分離。',
  'genre.house.pin.12500': '溫暖，不明亮',
  'genre.house.pin.12500.why': '高音放鬆。',
  'genre.house.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.house.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.house.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。',
  'genre.house.off':
    '不用 Bass Punch，因為不能改變大鼓的時序；也不用激勵器或 Bass Forge。',
  'genre.techno.hook': '持續低鳴之上的壓縮大鼓',
  'genre.techno.story':
    '約 133 BPM 的壓縮 909 大鼓，之下是持續的低鳴，偏暗且由低頻主導：是所有測量曲風中聲場最窄的。',
  'genre.techno.pin.80': '909 大鼓',
  'genre.techno.pin.80.why': '脈動。',
  'genre.techno.pin.800': '本該如此的偏暗',
  'genre.techno.pin.800.why': '略微降低低鳴之上的中頻。',
  'genre.techno.pin.5000': '不提亮',
  'genre.techno.pin.5000.why': '高頻幾乎不動。',
  'genre.techno.stage.bassPunch': '頂多收緊大鼓，以免被低鳴糊掉。',
  'genre.techno.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.techno.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。',
  'genre.techno.off':
    '不用激勵器，也不用 Bass Forge：不加強超低音，也不增加諧波。',
  'genre.trance.hook': 'supersaw 與靠對比堆疊的 drop',
  'genre.trance.story':
    '125 至 150 BPM，多在 138 左右：極寬的 supersaw 之下，是有力的大鼓和反拍的滾動低音。drop 的力量來自與 breakdown 之間八到十 LU 的對比。',
  'genre.trance.pin.50': '大鼓和滾動的低音',
  'genre.trance.pin.50.why': 'supersaw 之下的推進力。',
  'genre.trance.pin.315': 'trance 最怕的混濁',
  'genre.trance.pin.315.why': '200 至 350 Hz，混音容易變模糊的地方。',
  'genre.trance.pin.3150': '放鬆刺耳的頻段',
  'genre.trance.pin.3150.why': '約 3 kHz，supersaw 變得尖銳的地方。',
  'genre.trance.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.trance.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。',
  'genre.trance.off': '不用激勵器或 Bass Forge：supersaw 已產生足夠的高頻。',
  'genre.drumBass.hook': '174 BPM 的碎拍與單聲道超低音',
  'genre.drumBass.story':
    '170 至 180 BPM 的碎拍，之下是單聲道的正弦波超低音，以及 reese 或 neuro 中低音。小鼓和碎拍就是這種曲風的特徵。',
  'genre.drumBass.pin.50': '正弦波超低音',
  'genre.drumBass.pin.50.why': '單聲道，不超出原本的程度。',
  'genre.drumBass.pin.500': '為 reese 低音留出空間',
  'genre.drumBass.pin.500.why': '讓中低音有自己的位置。',
  'genre.drumBass.pin.5000': '小鼓和碎拍的脆響',
  'genre.drumBass.pin.5000.why': '這種曲風的特徵。',
  'genre.drumBass.stage.bassPunch': '收緊大鼓，但絕不提升。',
  'genre.drumBass.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.drumBass.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。',
  'genre.drumBass.off': '不用激勵器或 Bass Forge：不為 neuro 低音增加諧波。',
  'genre.dubstep.hook': '咆哮低音之下的正弦波超低音',
  'genre.dubstep.story':
    '約 140 BPM，感覺則是 70：30 至 60 Hz 的純正弦波單聲道超低音，加上刻意失真的咆哮中低音。小鼓的爆裂聲是一定要保住的。',
  'genre.dubstep.pin.32': '超低音保持不變',
  'genre.dubstep.pin.32.why': '它已經是唱片中最大聲的部分。',
  'genre.dubstep.pin.80': '小喇叭也能播放的份量',
  'genre.dubstep.pin.80.why': '超低音之上的厚度。',
  'genre.dubstep.pin.500': '為小鼓和咆哮低音留出空間',
  'genre.dubstep.pin.500.why': '清理中頻。',
  'genre.dubstep.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.dubstep.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。',
  'genre.dubstep.off':
    '不用激勵器、Bass Punch 或 Bass Forge：咆哮低音本身已經夠毛躁了。',
  'genre.downtempo.hook': '低沉貝斯上的慢速碎拍',
  'genre.downtempo.story':
    '放慢到約 90 至 105 BPM 的碎拍，搭配受 dub 影響的低沉貝斯和寬廣的氛圍，高頻保持偏暗，並保留黑膠的顆粒感。',
  'genre.downtempo.pin.50': '低沉的貝斯',
  'genre.downtempo.pin.50.why': '其中的 dub 元素。',
  'genre.downtempo.pin.2000': '中高音保持偏暗',
  'genre.downtempo.pin.2000.why': '如錄音時那樣放鬆。',
  'genre.downtempo.pin.12500': '保留沙沙的顆粒感',
  'genre.downtempo.pin.12500.why': '不提亮。',
  'genre.downtempo.stage.dimension': '氛圍更寬，低音更窄。',
  'genre.downtempo.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.downtempo.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。較慢的釋放時間可避免跟隨每個鼓點起伏。',
  'genre.downtempo.off': 'Bass Forge 已備妥但保持關閉：低音已經夠低沉。',
  'genre.chillout.hook': '柔順而開闊',
  'genre.chillout.story':
    '低於 120 BPM，通常為 70 到 100：柔和的大鼓、圓潤的低音和寬廣柔順的空間，母帶留有餘裕，動態範圍為 7 到 13。',
  'genre.chillout.pin.80': '圓潤的低音',
  'genre.chillout.pin.80.why': '溫暖，絕不沉重。',
  'genre.chillout.pin.2000': '柔順的中音',
  'genre.chillout.pin.2000.why': '沒有任何刺耳之處。',
  'genre.chillout.pin.12500': '輕盈的空氣感',
  'genre.chillout.pin.12500.why': '最上層的光澤。',
  'genre.chillout.stage.dimension': '高頻更寬：在這裡，寬度很受歡迎。',
  'genre.chillout.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.chillout.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。較慢的釋放時間可避免跟隨每個鼓點起伏。',
  'genre.chillout.off': '不用 Bass Punch 或 Bass Forge：不做任何沉重的處理。',
  'genre.lofi.hook': '刻意偏暗、帶點沙塵感',
  'genre.lofi.story':
    '70 至 90 BPM 的搖擺節拍，柔和帶沙塵感的大鼓和經過濾波的低音，在 12 至 16 kHz 做低通，爆豆聲也是唱片的一部分。母帶約為 −12 LUFS，比家族中的其他曲風安靜。',
  'genre.lofi.pin.32': '不誇大超低音',
  'genre.lofi.pin.32.why': '柔和的大鼓保持柔和。',
  'genre.lofi.pin.200': '中低音的溫暖感',
  'genre.lofi.pin.200.why': '唯一適合它的調整方向。',
  'genre.lofi.pin.3150': '刻意偏暗',
  'genre.lofi.pin.3150.why': '不比唱片本身更明亮。',
  'genre.lofi.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.lofi.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.lofi.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。較慢的釋放時間可避免跟隨每個鼓點起伏。',
  'genre.lofi.off': '激勵器已備妥但保持關閉：唱片本身已有磁帶飽和。',
  'genre.ambient.hook': '為小音量而生的持續音與漸強音',
  'genre.ambient.story':
    '通常沒有節拍：持續音、超低音 pad 和漸強音，為安靜聆聽而作，母帶為 −14 至 −18 LUFS，壓縮最多只有輕微程度。',
  'genre.ambient.pin.50': '超低音 pad 和持續音',
  'genre.ambient.pin.50.why': '聲音的根基。',
  'genre.ambient.pin.800': '中頻的空間',
  'genre.ambient.pin.800.why': '為漸強音留出空間。',
  'genre.ambient.pin.12500': '空氣感與光澤',
  'genre.ambient.pin.12500.why': 'pad 的高頻。',
  'genre.ambient.stage.dimension':
    '寬廣，是所有曲風中最寬的，在單聲道下仍然安全。',
  'genre.ambient.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。較慢的釋放時間可避免跟隨每個鼓點起伏。',
  'genre.ambient.off': '激勵器已備妥但保持關閉：安靜的部分不壓縮也不拉平。',
  'genre.newAge.hook': '鋼琴、長笛與長殘響',
  'genre.newAge.story':
    '緩慢或自由節拍，鋼琴、長笛和 pad 沉浸在長殘響中，柔和溫暖，沒有突然變大聲的和弦。母帶為 −14 至 −20 LUFS。',
  'genre.newAge.pin.200': '柔和的溫暖感',
  'genre.newAge.pin.200.why': 'pad 的厚度。',
  'genre.newAge.pin.2000': '沒有任何刺耳之處',
  'genre.newAge.pin.2000.why': '略微降低。',
  'genre.newAge.pin.12500': '一點空氣感',
  'genre.newAge.pin.12500.why': '在殘響之上。',
  'genre.newAge.stage.dimension': '寬廣的氛圍。',
  'genre.newAge.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.newAge.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。較慢的釋放時間可避免跟隨每個鼓點起伏。',
  'genre.newAge.off': '激勵器已備妥但保持關閉：目標是通透自然。',
} satisfies Partial<Dictionary>;

export default genreElectronic;
