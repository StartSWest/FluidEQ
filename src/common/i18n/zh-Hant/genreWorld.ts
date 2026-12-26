/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const genreWorld = {
  'genre.afrobeat.hook': '大型現場樂團演奏綿延的律動',
  'genre.afrobeat.story':
    'Fela 的 afrobeat，105 至 135 BPM：管樂之下是反覆的貝斯音型、Tony Allen 的切分大鼓、忙碌的踩鈸、shekere 和康加鼓。1970 年代的原版動態範圍為 11 到 16。',
  'genre.afrobeat.pin.80': '大鼓與貝斯音型',
  'genre.afrobeat.pin.80.why': '律動的根基。',
  'genre.afrobeat.pin.315': '為大型樂團留出空間',
  'genre.afrobeat.pin.315.why': '去除混濁。',
  'genre.afrobeat.pin.800': '管樂和風琴',
  'genre.afrobeat.pin.800.why': '保留豐富中頻的核心特色。',
  'genre.afrobeat.pin.3150': '70 年代的柔和高音',
  'genre.afrobeat.pin.3150.why': '柔化這個區域，呈現類比母帶的音色。',
  'genre.afrobeat.stage.exciter': '替類比母帶增添暖度與少許空氣感。',
  'genre.afrobeat.stage.bassPunch': '讓低頻稍微更緊實。',
  'genre.afrobeat.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.afrobeat.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.afrobeat.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。較慢的釋放時間可避免跟隨每個鼓點起伏。',
  'genre.afrobeat.off':
    '不用 Bass Forge，也沒有任何會壓扁樂團的處理：上限只負責接住峰值。',
  'genre.afrobeats.hook': '圓潤的大鼓和正弦波超低音',
  'genre.afrobeats.story':
    '約 110 BPM：圓潤溫暖的大鼓和正弦波超低音，較新的唱片還有 log drum；100 到 150 Hz 以下全為單聲道，沙鈴則向兩側展開。',
  'genre.afrobeats.pin.50': '溫暖的正弦波超低音',
  'genre.afrobeats.pin.50.why': '單聲道，絕不展寬。',
  'genre.afrobeats.pin.800': '中頻的空間',
  'genre.afrobeats.pin.800.why': '為搖擺感留出空間。',
  'genre.afrobeats.pin.12500': '沙鈴與人聲的空氣感',
  'genre.afrobeats.pin.12500.why': '輕輕點綴在最上層。',
  'genre.afrobeats.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.afrobeats.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.afrobeats.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。',
  'genre.afrobeats.off':
    'Bass Forge 已備妥但保持關閉：正弦波超低音很乾淨，底下不需要八度或粗糙感。',
  'genre.amapiano.hook': 'log drum 就是能量',
  'genre.amapiano.story':
    '約 113 BPM：log drum 是有音高、帶打擊感的低音，它的起音就是能量，上面是爵士味的鋼琴、寬廣的 pad 和明亮的沙鈴。',
  'genre.amapiano.pin.125': 'log drum 的主體',
  'genre.amapiano.pin.125.why': '100 至 200 Hz，置中。',
  'genre.amapiano.pin.500': '去除中低音的混濁',
  'genre.amapiano.pin.500.why': '為爵士味的鋼琴留出空間。',
  'genre.amapiano.pin.8000': '明亮的沙鈴',
  'genre.amapiano.pin.8000.why': '稍微提升。',
  'genre.amapiano.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.amapiano.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.amapiano.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。',
  'genre.amapiano.off':
    'Bass Forge 已備妥但保持關閉：log drum 唯一的規則就是不加飽和。',
  'genre.highlife.hook': '甜美的吉他和爵士味的管樂',
  'genre.highlife.story':
    '100 至 130 BPM，以鈴聲節奏型為基礎：清亮甜美的吉他彼此交織，旋律性的貝斯之上是爵士味的管樂。較早的唱片動態範圍為 10 到 13。',
  'genre.highlife.pin.80': '旋律性的貝斯',
  'genre.highlife.pin.80.why': '一點溫暖。',
  'genre.highlife.pin.315': '去除混濁',
  'genre.highlife.pin.315.why': '為吉他留出空間。',
  'genre.highlife.pin.3150': '甜美的吉他',
  'genre.highlife.pin.3150.why': '清晰明亮。',
  'genre.highlife.stage.exciter': '為較早的錄音增添一點溫暖和空氣感。',
  'genre.highlife.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.highlife.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.highlife.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。較慢的釋放時間可避免跟隨每個鼓點起伏。',
  'genre.highlife.off': '不用 Bass Punch 或 Bass Forge：讓乾淨的吉他保持乾淨。',
  'genre.world.hook': '效果鏈所能做的最少處理',
  'genre.world.story':
    '錄音方式五花八門，包括單聲道的田野錄音，也有西方參考標準所不熟悉的音色。研究的建議是：不要強加任何東西。',
  'genre.world.pin.32': '低頻幾乎不動',
  'genre.world.pin.32.why': '維持錄音時的樣子。',
  'genre.world.pin.3150': '為清晰度略微提升',
  'genre.world.pin.3150.why': '不到一分貝。',
  'genre.world.pin.12500': '一點空氣感',
  'genre.world.pin.12500.why': '輕柔。',
  'genre.world.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.world.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。較慢的釋放時間可避免跟隨每個鼓點起伏。',
  'genre.world.off':
    '不用立體聲擴展、激勵器、Bass Punch 或 Bass Forge：聲像維持原樣。',
  'genre.bollywood.hook': '華麗的配樂襯托幕後歌聲',
  'genre.bollywood.story':
    '抒情歌為 70 至 95 BPM，舞曲為 110 至 140：華麗的電影配樂疊上五層殘響和四層延遲，圍繞著置中的幕後歌聲。現代舞曲低音重而響亮。',
  'genre.bollywood.pin.80': '舞曲的低音',
  'genre.bollywood.pin.80.why': '緊實，不轟鳴。',
  'genre.bollywood.pin.315': '去除配樂的混濁',
  'genre.bollywood.pin.315.why': '為人聲留出空間。',
  'genre.bollywood.pin.2000': '幕後歌聲',
  'genre.bollywood.pin.2000.why': '往前且乾淨。',
  'genre.bollywood.stage.bassPunch': '收緊超低音。',
  'genre.bollywood.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.bollywood.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.bollywood.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。',
  'genre.bollywood.off': '人聲不加激勵器，也不用 Bass Forge。',
  'genre.bhangra.hook': 'dhol 鼓就是這種曲風',
  'genre.bhangra.story':
    '90 至 110 BPM，tumbi 和靠前的人聲之下，是 dhol 鼓厚重的低音和清脆的高音。dhol 的起音就是音樂。',
  'genre.bhangra.pin.50': 'dhol 鼓的低音',
  'genre.bhangra.pin.50.why': '緊實，絕不提升。',
  'genre.bhangra.pin.500': '去除混濁',
  'genre.bhangra.pin.500.why': '為清脆的擊打聲留出空間。',
  'genre.bhangra.pin.2000': 'dhol 的脆響和 tumbi',
  'genre.bhangra.pin.2000.why': '明亮有力。',
  'genre.bhangra.stage.bassPunch': '收緊低音的尾音，絕不提升。',
  'genre.bhangra.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.bhangra.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.bhangra.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。',
  'genre.bhangra.off': '不用激勵器或 Bass Forge：不增加高頻。',
  'genre.indianClassical.hook': '持續音之上的無節拍 alap',
  'genre.indianClassical.story':
    'tanpura 的持續音之上是無節拍的 alap，接著塔布拉鼓加入，從緩慢的 vilambit 一路到超過 300 BPM 的 drut。jivari 琴橋為西塔琴和 tanpura 帶來諧波，錄音只有輕微壓縮，約 −14 到 −20 LUFS。',
  'genre.indianClassical.pin.125': 'bayan 鼓維持演奏原貌',
  'genre.indianClassical.pin.125.why': '它的滑音就是音樂。',
  'genre.indianClassical.pin.800': '獨奏者的厚度',
  'genre.indianClassical.pin.800.why': '人聲或西塔琴，稍微往前。',
  'genre.indianClassical.pin.12500': 'tanpura 的光澤',
  'genre.indianClassical.pin.12500.why': '持續音的光暈。',
  'genre.indianClassical.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。較慢的釋放時間可避免跟隨每個鼓點起伏。',
  'genre.indianClassical.off':
    '不用立體聲擴展、激勵器或 Bass Punch：jivari 的諧波來自樂器本身。',
  'genre.arabicPop.hook': 'maqsum 節奏上的裝飾音歌聲',
  'genre.arabicPop.story':
    '抒情歌為 70 至 90 BPM，舞曲為 95 至 130，建立在 maqsum 節奏的 doum 和 tek 上，搭配殘響豐富、裝飾音華麗的歌聲、寬廣的弦樂、qanun 和烏德琴。',
  'genre.arabicPop.pin.80': '緊實的 doum 和貝斯',
  'genre.arabicPop.pin.80.why': '節奏的低頻。',
  'genre.arabicPop.pin.500': '去除混濁',
  'genre.arabicPop.pin.500.why': '為人聲留出空間。',
  'genre.arabicPop.pin.1250': '人聲往前',
  'genre.arabicPop.pin.1250.why': '讓裝飾音清晰。',
  'genre.arabicPop.pin.5000': '不提亮弦樂',
  'genre.arabicPop.pin.5000.why': '本來就很明亮。',
  'genre.arabicPop.stage.exciter':
    '為人聲底部增添溫暖；弦樂和 tek 維持原有的明亮度。',
  'genre.arabicPop.stage.bassPunch': '收緊低頻。',
  'genre.arabicPop.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.arabicPop.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.arabicPop.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。',
  'genre.arabicPop.off': '不用 Bass Forge：不在 doum 之下產生任何聲音。',
  'genre.turkishPop.hook': '帶土耳其色彩的精緻流行樂',
  'genre.turkishPop.story':
    '約 90 至 130 BPM，有時為 9/8 拍：弦樂、bağlama 和單簧管之下是大鼓、貝斯和達布卡鼓的低音擊打。精緻而明亮；現代專輯的動態範圍為 5 到 6。',
  'genre.turkishPop.pin.80': '緊實的低頻',
  'genre.turkishPop.pin.80.why': '大鼓與達布卡鼓。',
  'genre.turkishPop.pin.315': '去除混濁',
  'genre.turkishPop.pin.315.why': '為人聲留出空間。',
  'genre.turkishPop.pin.1250': '讓人聲清晰突出',
  'genre.turkishPop.pin.1250.why': '站在前方。',
  'genre.turkishPop.pin.8000': '不額外增加亮度',
  'genre.turkishPop.pin.8000.why': '原本就已經過細緻處理。',
  'genre.turkishPop.stage.exciter':
    '為人聲底部增添溫暖，達布卡鼓不加任何東西。',
  'genre.turkishPop.stage.bassPunch': '緊實的低頻。',
  'genre.turkishPop.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.turkishPop.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.turkishPop.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。',
  'genre.turkishPop.off': '這麼精緻的唱片不用 Bass Forge。',
  'genre.gospel.hook': '合唱團，以及持續數分鐘層層堆疊的反覆段',
  'genre.gospel.story':
    '抒情歌為 60 至 80 BPM，讚美歌為 110 至 130：主唱和寬廣的合唱團之下，是低到 B 音的忙碌電貝斯、Hammond 風琴和現場鼓組。反覆段會持續堆疊數分鐘。',
  'genre.gospel.pin.80': '活躍的貝斯與大鼓',
  'genre.gospel.pin.80.why': '帶動樂團的節奏核心。',
  'genre.gospel.pin.315': '去除合唱和 Hammond 的混濁',
  'genre.gospel.pin.315.why': '替飽滿的聲音保留空間。',
  'genre.gospel.pin.2000': '主唱人聲',
  'genre.gospel.pin.2000.why': '讓人聲更靠前。',
  'genre.gospel.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.gospel.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.gospel.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。較慢的釋放時間可避免跟隨每個鼓點起伏。',
  'genre.gospel.off': '激勵器已備妥但保持關閉：不為合唱增加諧波。',
  'genre.christian.hook': '從安靜的主歌堆疊到盛大的橋段',
  'genre.christian.story':
    '75 至 115 BPM 的敬拜流行搖滾：安靜的主歌逐漸堆疊到盛大的橋段，歌詞清晰，氛圍吉他本來就很寬廣。',
  'genre.christian.pin.80': '流行搖滾的低頻',
  'genre.christian.pin.80.why': '大鼓和貝斯。',
  'genre.christian.pin.800': '中頻的空間',
  'genre.christian.pin.800.why': '留給寬廣的吉他。',
  'genre.christian.pin.3150': '清晰的歌詞',
  'genre.christian.pin.3150.why': '歌詞所在的位置。',
  'genre.christian.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.christian.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.christian.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。較慢的釋放時間可避免跟隨每個鼓點起伏。',
  'genre.christian.off':
    '不用激勵器、Bass Punch 或 Bass Forge：層層堆疊的過程就是這首歌。',
} satisfies Partial<Dictionary>;

export default genreWorld;
