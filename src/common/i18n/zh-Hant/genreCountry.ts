/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const genreCountry = {
  'genre.country.hook': '歌詞優先',
  'genre.country.story':
    '70 至 130 BPM 的兩步舞、shuffle 和華爾滋，原聲大鼓和電貝斯，人聲置中，歌詞在前。傳統唱片自然而乾淨，母帶處理文獻建議在上面添一點諧波的生氣。',
  'genre.country.pin.125': '不誇大低音',
  'genre.country.pin.125.why': '幾乎不動：鄉村音樂從來不靠低頻。',
  'genre.country.pin.500': '去除人聲的箱音',
  'genre.country.pin.500.why': '讓歌手聽起來很近，而不是悶在箱子裡。',
  'genre.country.pin.3150': '清晰的歌詞',
  'genre.country.pin.3150.why': '子音的臨場感。',
  'genre.country.stage.exciter':
    '子音的臨場感，以及高一個八度的琴弦空氣感，兩者都很輕。',
  'genre.country.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.country.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.country.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。',
  'genre.country.off':
    '不用 Bass Punch 或 Bass Forge：大鼓和貝斯維持演奏時的樣子。',
  'genre.modernCountry.hook': '帶有鋼棒吉他的流行製作',
  'genre.modernCountry.story':
    '75 至 125 BPM，精緻而明亮，808 風格的大鼓填滿超低音，人聲置中，高頻讓兩側更寬。母帶的動態範圍為 5 到 6。',
  'genre.modernCountry.pin.125': '808 風格的大鼓',
  'genre.modernCountry.pin.125.why': '現代低頻所在。',
  'genre.modernCountry.pin.500': '清理中低音',
  'genre.modernCountry.pin.500.why': '為人聲和鋼棒吉他留出空間。',
  'genre.modernCountry.pin.3150': '人聲的臨場感',
  'genre.modernCountry.pin.3150.why': '略微提升，並留意不要刺耳。',
  'genre.modernCountry.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.modernCountry.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.modernCountry.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。',
  'genre.modernCountry.off':
    '不產生任何聲音：808 已填滿超低音，因此不用激勵器、Bass Punch 或 Bass Forge。',
  'genre.americana.hook': '同處一室的樂團，保留動態',
  'genre.americana.story':
    '60 至 130 BPM 的根源音樂，輕敲或用鼓刷的鼓組，低音提琴或電貝斯，樂團一起錄音，常錄到磁帶上。唱片保有 7 到 12 的動態範圍。',
  'genre.americana.pin.125': '溫暖的低音提琴',
  'genre.americana.pin.125.why': '房間裡樂團圓潤的低頻。',
  'genre.americana.pin.800': '去除小房間的箱音',
  'genre.americana.pin.800.why': '讓空間聽起來開闊。',
  'genre.americana.pin.3150': '人聲',
  'genre.americana.pin.3150.why': '稍微往前。',
  'genre.americana.stage.exciter': '溫暖，並在琴弦上添一點空氣感。',
  'genre.americana.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.americana.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.americana.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。較慢的釋放時間可避免跟隨每個鼓點起伏。',
  'genre.americana.off':
    '不用 Bass Punch 或 Bass Forge：不改變鼓刷鼓組或低音提琴的樣貌。',
  'genre.bluegrass.hook': '沒有鼓：撥弦就是節奏',
  'genre.bluegrass.story':
    '斑鳩琴、曼陀林、小提琴、吉他和低音提琴，從接近 50 BPM 的抒情歌到超過 130 的 breakdown。完全沒有鼓：低音提琴撐起整個低頻，撥片的起音就是節拍。',
  'genre.bluegrass.pin.80': '低音提琴就是低頻',
  'genre.bluegrass.pin.80.why': '其下不加任何東西。',
  'genre.bluegrass.pin.5000': '斑鳩琴與曼陀林的光彩',
  'genre.bluegrass.pin.5000.why': '撥弦閃耀的位置。',
  'genre.bluegrass.pin.12500': '琴弦的空氣感',
  'genre.bluegrass.pin.12500.why': '圍繞樂團的空間。',
  'genre.bluegrass.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.bluegrass.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.bluegrass.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。較慢的釋放時間可避免跟隨每個鼓點起伏。',
  'genre.bluegrass.off':
    '不用 Bass Punch 或 Bass Forge：沒有大鼓需要塑形，也不必憑空增加超低音。',
  'genre.folk.hook': '極簡而自然',
  'genre.folk.story':
    '人聲和吉他，60 至 130 BPM，常用彈性速度，錄於自然的空間。民謠母帶處理本身就以半分貝為單位調整，並添加百分之一到二的諧波；這個預設組也是如此。',
  'genre.folk.pin.200': '吉他的厚度',
  'genre.folk.pin.200.why': '音板的溫暖。',
  'genre.folk.pin.3150': '輕柔的臨場感',
  'genre.folk.pin.3150.why': '人聲再靠近一點。',
  'genre.folk.pin.12500': '空氣感',
  'genre.folk.pin.12500.why': '7 kHz 以上，輕輕地。',
  'genre.folk.stage.exciter':
    '2 kHz 附近輕柔的臨場感、7 kHz 以上的空氣感，以及民謠母帶處理慣用的少量諧波。',
  'genre.folk.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.folk.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.folk.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。較慢的釋放時間可避免跟隨每個鼓點起伏。',
  'genre.folk.off':
    '不用 Bass Punch 或 Bass Forge：只有人聲和吉他，不誇大低音。',
  'genre.acoustic.hook': '吉他的琴身與琴弦',
  'genre.acoustic.story':
    '木吉他，60 至 130 BPM，沒有大鼓，以一對立體聲麥克風錄製。它需要的是馴服轟鳴、減輕鋼弦在 4 至 6 kHz 的尖脆感，並在 10 kHz 以上加一層空氣感。',
  'genre.acoustic.pin.32': '減輕轟鳴',
  'genre.acoustic.pin.32.why': '近距離麥克風帶來的低沉隆聲。',
  'genre.acoustic.pin.5000': '馴服鋼弦的尖脆感',
  'genre.acoustic.pin.5000.why': '唯一會讓耳朵疲勞的頻段。',
  'genre.acoustic.pin.12500': '一層空氣感',
  'genre.acoustic.pin.12500.why': '10 kHz 以上，琴弦閃耀的位置。',
  'genre.acoustic.stage.exciter': '音板的厚度和 10 kHz 以上的空氣感。',
  'genre.acoustic.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.acoustic.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.acoustic.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。較慢的釋放時間可避免跟隨每個鼓點起伏。',
  'genre.acoustic.off':
    'Bass Punch 設定檔已備妥但保持關閉：吉他沒有大鼓需要塑形。',
  'genre.singerSongwriter.hook': '一個人聲、一件樂器，親密貼近',
  'genre.singerSongwriter.story':
    '吉他或鋼琴伴奏的人聲，60 至 120 BPM，常用彈性速度，置中且貼近。唱片比大多數安靜，中位數為 −10.6 LUFS：親密感和動態就是一切。',
  'genre.singerSongwriter.pin.80': '不誇大低音',
  'genre.singerSongwriter.pin.80.why': '在人聲和吉他之下保持克制。',
  'genre.singerSongwriter.pin.2000': '貼近而清晰的人聲',
  'genre.singerSongwriter.pin.2000.why': '歌詞所在的位置。',
  'genre.singerSongwriter.pin.12500': '輕柔的空氣感',
  'genre.singerSongwriter.pin.12500.why': '在人聲之上輕輕一點。',
  'genre.singerSongwriter.stage.exciter': '只加厚度，齒音絕不加諧波。',
  'genre.singerSongwriter.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.singerSongwriter.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.singerSongwriter.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。較慢的釋放時間可避免跟隨每個鼓點起伏。',
  'genre.singerSongwriter.off':
    '不用 Bass Punch 或 Bass Forge：不讓任何東西擠壓人聲和那一件樂器。',
} satisfies Partial<Dictionary>;

export default genreCountry;
