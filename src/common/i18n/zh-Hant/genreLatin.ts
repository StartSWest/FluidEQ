/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const genreLatin = {
  'genre.latin.hook': 'Clave 節奏、打擊樂和銅管',
  'genre.latin.story':
    '從 60 至 80 BPM 的波麗露到 220 BPM 的騷莎，都建立在 clave 和 tresillo 節奏上，低音有兩種走法：手鼓之下搶拍的貝斯，通常沒有大鼓；或是 808 之上每拍一下的大鼓。大部分能量集中在聲像的中央。',
  'genre.latin.pin.80': '低音的溫暖感',
  'genre.latin.pin.80.why': '在鼓聲之下。',
  'genre.latin.pin.315': '去除混濁',
  'genre.latin.pin.315.why': '為打擊樂留出空間。',
  'genre.latin.pin.3150': '打擊樂和人聲',
  'genre.latin.pin.3150.why': '臨場感，稍微往前。',
  'genre.latin.pin.12500': '不推高銅管的高頻',
  'genre.latin.pin.12500.why': '諧波本來就很豐富。',
  'genre.latin.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.latin.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.latin.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。',
  'genre.latin.off': '激勵器已備妥但保持關閉：開啟後銅管和 güira 會變得刺耳。',
  'genre.latinPop.hook': '精緻人聲下的 dembow',
  'genre.latinPop.story':
    '85 至 105 BPM 的 dembow 和 tresillo，程式編排的大鼓與單聲道超低音緊緊相扣，明亮而精緻，母帶約為 −8 LUFS，峰值超過滿刻度。',
  'genre.latinPop.pin.50': '緊實的單聲道超低音',
  'genre.latinPop.pin.50.why': '程式編排的低頻。',
  'genre.latinPop.pin.200': '清理中低音',
  'genre.latinPop.pin.200.why': '在超低音與人聲之間留出空間。',
  'genre.latinPop.pin.3150': '人聲的咬字',
  'genre.latinPop.pin.3150.why': '歌詞所在的位置。',
  'genre.latinPop.stage.exciter':
    '為人聲底部增添溫暖和厚度，高頻則不加任何東西。',
  'genre.latinPop.stage.bassPunch': '稍微收緊超低音。',
  'genre.latinPop.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.latinPop.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.latinPop.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。',
  'genre.latinPop.off': '不用 Bass Forge：超低音已和大鼓緊緊相扣。',
  'genre.reggaeton.hook': '定音的 808 之上，每拍一下大鼓',
  'genre.reggaeton.story':
    '約 95 BPM 的 dembow：每拍一下大鼓和 tresillo 小鼓，底下是綿長、定音、飽和的單聲道 808，母帶為 −8 LUFS，動態範圍為 5。',
  'genre.reggaeton.pin.50': '低沉的單聲道 808',
  'genre.reggaeton.pin.50.why': '加深並置中。',
  'genre.reggaeton.pin.315': '去除混濁',
  'genre.reggaeton.pin.315.why': '為 dembow 留出空間。',
  'genre.reggaeton.pin.5000': '小鼓的爆裂聲',
  'genre.reggaeton.pin.5000.why': '清脆俐落。',
  'genre.reggaeton.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.reggaeton.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.reggaeton.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。',
  'genre.reggaeton.off':
    'Bass Forge 已備妥但保持關閉：808 本身已失真，在它之下加入的八度和諧波曾達到該音的 13%。',
  'genre.salsa.hook': '快速的 clave，康加鼓在一側',
  'genre.salsa.story':
    '160 至 220 BPM 的 son clave，跳過強拍的 tumbao，沒有大鼓；康加鼓在一側，timbales 在中間，銅管向兩側展開。70 年代的唱片動態範圍為 12 到 13。',
  'genre.salsa.pin.80': '溫暖的 tumbao',
  'genre.salsa.pin.80.why': '輕柔地襯在樂團之下。',
  'genre.salsa.pin.315': '去除混濁',
  'genre.salsa.pin.315.why': '為康加鼓留出空間。',
  'genre.salsa.pin.1250': '鋼琴 montuno 和合唱',
  'genre.salsa.pin.1250.why': '讓中頻更清晰。',
  'genre.salsa.pin.12500': '不提亮銅管和牛鈴',
  'genre.salsa.pin.12500.why': '一提升就會刺耳。',
  'genre.salsa.stage.exciter': '只在 tumbao 之下輕輕加點溫暖，銅管則完全不加。',
  'genre.salsa.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.salsa.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.salsa.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。較慢的釋放時間可避免跟隨每個鼓點起伏。',
  'genre.salsa.off':
    '不用 Bass Punch 或 Bass Forge，高頻也不加任何東西：銅管和牛鈴的諧波已經很豐富。',
  'genre.bachata.hook': '如泣如訴的 requinto 和金屬感的 güira',
  'genre.bachata.story':
    '120 至 140 BPM，切分的貝斯之上，是如泣如訴的主奏吉他和金屬感的 güira。提升 3 到 8 kHz 會讓耳朵疲勞，而 güira 正是舞者的節拍器。',
  'genre.bachata.pin.50': '溫暖的切分貝斯',
  'genre.bachata.pin.50.why': '唯一增添溫暖的地方。',
  'genre.bachata.pin.1250': '清晰的 requinto',
  'genre.bachata.pin.1250.why': '主奏吉他的聲音。',
  'genre.bachata.pin.8000': '3 到 8 kHz 絕不提升',
  'genre.bachata.pin.8000.why': 'güira 和 requinto 很快就會讓耳朵疲勞。',
  'genre.bachata.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.bachata.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.bachata.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。',
  'genre.bachata.off':
    '激勵器已備妥但保持關閉：開啟後 requinto 和 güira 會變得刺耳。',
  'genre.merengue.hook': 'Tambora 鼓與十六分音符的 güira',
  'genre.merengue.story':
    '120 至 160 BPM 的兩拍子梅倫格，薩克斯風和銅管之下是 tambora 鼓和十六分音符的 güira，密集到限制器會把它糊掉。',
  'genre.merengue.pin.80': 'Tambora 鼓和貝斯',
  'genre.merengue.pin.80.why': '兩拍子的衝擊力。',
  'genre.merengue.pin.315': '去除混濁',
  'genre.merengue.pin.315.why': '在密集的樂團中留出空間。',
  'genre.merengue.pin.5000': '高音放鬆',
  'genre.merengue.pin.5000.why': 'güira 和薩克斯風本來就很明亮。',
  'genre.merengue.stage.bassPunch': '讓 tambora 鼓的衝擊力保持緊實。',
  'genre.merengue.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.merengue.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.merengue.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。',
  'genre.merengue.off':
    '不用激勵器或 Bass Forge：不為薩克斯風和 güira 增加高頻。',
  'genre.cumbia.hook': '穩定的刮奏聲和兩拍的貝斯',
  'genre.cumbia.story':
    '舞曲家族中最慢的，85 至 110 BPM：穩定的 guacharaca 刮奏和簡單的兩拍貝斯，溫暖且中頻突出，搭配手風琴或鍵盤。',
  'genre.cumbia.pin.125': '溫暖的兩拍貝斯',
  'genre.cumbia.pin.125.why': '舞步落腳的地方。',
  'genre.cumbia.pin.315': '去除混濁',
  'genre.cumbia.pin.315.why': '為手風琴和人聲留出空間。',
  'genre.cumbia.pin.12500': '不讓刮奏聲變尖銳',
  'genre.cumbia.pin.12500.why': '它的脈動保持不變。',
  'genre.cumbia.stage.exciter': '為貝斯增添溫暖，高頻則不加任何東西。',
  'genre.cumbia.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.cumbia.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.cumbia.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。較慢的釋放時間可避免跟隨每個鼓點起伏。',
  'genre.cumbia.off':
    '不用 Bass Punch 或 Bass Forge：刮奏聲和貝斯維持演奏時的樣子。',
  'genre.bossaNova.hook': '尼龍弦吉他和內斂的歌聲',
  'genre.bossaNova.story':
    '記譜為 120 至 150 BPM，感覺則是 60 至 75：內斂的歌聲下是尼龍弦吉他、拇指撥奏的貝斯和鼓刷。它是這個家族中動態最大的唱片之一，動態範圍為 11 到 16。',
  'genre.bossaNova.pin.125': '尼龍弦吉他的溫暖感',
  'genre.bossaNova.pin.125.why': '吉他的共鳴。',
  'genre.bossaNova.pin.800': '柔和，不帶箱音',
  'genre.bossaNova.pin.800.why': '略微降低。',
  'genre.bossaNova.pin.5000': '為人聲添一點空氣感',
  'genre.bossaNova.pin.5000.why': '輕柔的臨場感。',
  'genre.bossaNova.stage.exciter': '為吉他增添溫暖，為人聲添一點空氣感。',
  'genre.bossaNova.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.bossaNova.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.bossaNova.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。較慢的釋放時間可避免跟隨每個鼓點起伏。',
  'genre.bossaNova.off':
    '不用 Bass Punch 或 Bass Forge：不壓縮，也不加入超低音。',
  'genre.samba.hook': '一呼一應的 surdo 鼓',
  'genre.samba.story':
    '2/4 拍，carioca 為 100 至 120 BPM，enredo 更快：tamborim、pandeiro 和 caixa 之下，surdo 鼓強調第二拍。原版的動態範圍為 12。',
  'genre.samba.pin.80': '緊實的 surdo 鼓',
  'genre.samba.pin.80.why': '收緊，而不是轟鳴。',
  'genre.samba.pin.315': '去除混濁',
  'genre.samba.pin.315.why': '在 bateria 鼓隊中留出空間。',
  'genre.samba.pin.5000': 'Tamborim 和 pandeiro',
  'genre.samba.pin.5000.why': '清脆而有金屬感。',
  'genre.samba.stage.bassPunch': '收緊 surdo 鼓，而不是讓它轟鳴。',
  'genre.samba.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.samba.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.samba.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。',
  'genre.samba.off': '高頻已經很明亮，因此不用激勵器或 Bass Forge。',
  'genre.flamenco.hook': 'Rasgueado 掃弦、擊掌和踏步',
  'genre.flamenco.story':
    '從自由節拍的 soleá 到 195 至 240 BPM 的 bulerías，吉他、擊掌和踏步本身就是節奏，錄音的動態不輸任何曲風：Paco de Lucía 的唱片動態範圍為 13 到 17。',
  'genre.flamenco.pin.50': '最低限度的低音',
  'genre.flamenco.pin.50.why': '只有吉他、木箱鼓和腳步聲。',
  'genre.flamenco.pin.2000': '吉他的起音',
  'genre.flamenco.pin.2000.why': '如打擊樂般的擊弦。',
  'genre.flamenco.pin.12500': '高音放鬆',
  'genre.flamenco.pin.12500.why': '本來就明亮，不加任何東西。',
  'genre.flamenco.stage.exciter': '只加厚度，絕不加高頻。',
  'genre.flamenco.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.flamenco.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.flamenco.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。較慢的釋放時間可避免跟隨每個鼓點起伏。',
  'genre.flamenco.off': '不用 Bass Punch 或 Bass Forge：不壓縮節奏。',
  'genre.regionalMexican.hook': '大號、手風琴和小號',
  'genre.regionalMexican.story':
    'Banda 的大號和 tambora 鼓、norteño 的手風琴和 bajo sexto、mariachi 的 guitarrón 和小號，演奏 polka、ranchera 和 son。明亮、響亮、向前；經典唱片的動態範圍為 9 到 14。',
  'genre.regionalMexican.pin.80': '大號和 guitarrón',
  'genre.regionalMexican.pin.80.why': '份量和溫暖。',
  'genre.regionalMexican.pin.1250': '人聲往前',
  'genre.regionalMexican.pin.1250.why': '有力，站在前方。',
  'genre.regionalMexican.pin.3150': '馴服小號和手風琴',
  'genre.regionalMexican.pin.3150.why': '只降低，絕不提升。',
  'genre.regionalMexican.pin.12500': '銅管的高頻放鬆',
  'genre.regionalMexican.pin.12500.why': '本來就夠大聲了。',
  'genre.regionalMexican.stage.bassPunch': '讓 tambora 鼓的衝擊力保持緊實。',
  'genre.regionalMexican.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.regionalMexican.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.regionalMexican.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。',
  'genre.regionalMexican.off':
    '激勵器已備妥但保持關閉：銅管、手風琴和小提琴本來就很明亮。',
  'genre.corridos.hook': '大號之上的鋼弦 requinto',
  'genre.corridos.story':
    '以 3/4 或 6/8 拍進行，感覺約為 105 BPM：大號之上是鋼弦 requinto，在 tumbados 中還有 808 與大號重疊。',
  'genre.corridos.pin.80': '大號的溫暖，808 為單聲道',
  'genre.corridos.pin.80.why': '低頻置中。',
  'genre.corridos.pin.315': '去除混濁',
  'genre.corridos.pin.315.why': '為 requinto 留出空間。',
  'genre.corridos.pin.12500': '不提亮鋼弦 requinto',
  'genre.corridos.pin.12500.why': '本來就很清晰。',
  'genre.corridos.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.corridos.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.corridos.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。',
  'genre.corridos.off': 'Bass Forge 已備妥但保持關閉：808 本身就帶有超低音。',
} satisfies Partial<Dictionary>;

export default genreLatin;
