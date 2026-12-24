/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const genreRock = {
  'genre.rock.hook': '大鼓和小鼓保持完整，吉他維持原本的聲像位置',
  'genre.rock.story':
    '以反拍為主的吉他樂團，110 至 140 BPM，吉他疊錄後分置最左和最右，人聲在中間。失真已為吉他產生諧波，因此播放時唱片需要的是完整的大鼓和小鼓，以及不會互相抵消的低頻。',
  'genre.rock.pin.80': '大鼓和電貝斯',
  'genre.rock.pin.80.why': '反拍的份量。',
  'genre.rock.pin.315': '吉他變混濁的位置',
  'genre.rock.pin.315.why': '失真吉他的音牆會堆積在這裡，因此將它降低。',
  'genre.rock.pin.3150': '吉他的咬勁',
  'genre.rock.pin.3150.why': '撥片的起音和輪廓，稍微往前。',
  'genre.rock.pin.12500': '鈸聲保持不變',
  'genre.rock.pin.12500.why': '失真已經填滿了高頻。',
  'genre.rock.stage.bassPunch':
    '大鼓保有原本的打擊感，並縮短壓在電貝斯下的尾音。',
  'genre.rock.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.rock.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.rock.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。',
  'genre.rock.off':
    '激勵器和 Bass Forge 已備妥但保持關閉：失真吉他會自行產生諧波，電貝斯也有真正的低頻。',
  'genre.popRock.hook': '人聲在前的搖滾樂團',
  'genre.popRock.story':
    '自披頭四以來為電台而寫的搖滾：現場鼓組和電貝斯在下，鋼琴、木吉他和清音電吉他在上，主唱和記憶點在最前面。Fleetwood Mac 將它變成專輯藝術；Coldplay、The Killers、Maroon 5 和 Imagine Dragons 則將它帶進大型場館。現在的 CD 和流行樂一樣精緻，動態範圍為 4 到 7，而且本來就很明亮。',
  'genre.popRock.pin.32': '是電貝斯，不是 808',
  'genre.popRock.pin.32.why': '不在真實樂器之下憑空增加超低音。',
  'genre.popRock.pin.80': '大鼓和電貝斯',
  'genre.popRock.pin.80.why': '支撐整個樂團的音。',
  'genre.popRock.pin.315': '清理得比 Rock 輕',
  'genre.popRock.pin.315.why': '鋼琴和清音吉他不會像失真音牆那樣變混濁。',
  'genre.popRock.pin.3150': '人聲和記憶點',
  'genre.popRock.pin.3150.why': '歌曲的靈魂所在，往前帶。',
  'genre.popRock.stage.bassPunch':
    '保留大鼓的打擊感，並縮短它在流動的低音線下的尾音。',
  'genre.popRock.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.popRock.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.popRock.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。',
  'genre.popRock.off':
    '人聲本來就明亮，因此不用激勵器；下面是真正的電貝斯，因此不用 Bass Forge。',
  'genre.classicRock.hook': '不跟節拍器演奏，留有呼吸空間',
  'genre.classicRock.story':
    '樂團在同一個空間錄音，速度約 110 至 140 BPM，不跟節拍器，直接錄到磁帶。60 年代的混音常將聲部大幅分置左右，70 年代則較自然。原始 CD 約為 −18 至 −13 LUFS，動態範圍有 11 至 14；許多重製版已失去這些動態。',
  'genre.classicRock.pin.32': '不加入磁帶上沒有的超低音',
  'genre.classicRock.pin.32.why': '保持偏低：這些唱片本來就沒有這個頻段。',
  'genre.classicRock.pin.125': '磁帶般溫暖的低音',
  'genre.classicRock.pin.125.why': '原版唱片圓潤的低頻。',
  'genre.classicRock.pin.3150': '柔和的高音',
  'genre.classicRock.pin.3150.why': '稍微放鬆，貼近原版的聲音。',
  'genre.classicRock.stage.exciter':
    '只加一點中低音的溫暖感，也就是磁帶的聲音，高頻則不加任何東西。',
  'genre.classicRock.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.classicRock.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.classicRock.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。較慢的釋放時間可避免跟隨每個鼓點起伏。',
  'genre.classicRock.off':
    '不用 Bass Punch 或 Bass Forge：有空間感的大鼓和磁帶般溫暖的低音，維持錄音時的樣子。',
  'genre.alternativeRock.hook': '同一首歌裡的大聲與小聲',
  'genre.alternativeRock.story':
    '主歌與副歌的對比就是它的形式，90 至 150 BPM，配上過載的貝斯，以及分置最左最右的破音吉他。90 年代末的母帶是有史以來削波最嚴重的一批，動態範圍只有 4。',
  'genre.alternativeRock.pin.125': '過載貝斯的份量',
  'genre.alternativeRock.pin.125.why': '破音底下的厚實感。',
  'genre.alternativeRock.pin.500': '去除破音的混濁',
  'genre.alternativeRock.pin.500.why': '清理乾淨，讓兩把吉他保持分離。',
  'genre.alternativeRock.pin.3150': '吉他的邊緣',
  'genre.alternativeRock.pin.3150.why': '破音穿透而出的位置。',
  'genre.alternativeRock.pin.8000': '高音略降',
  'genre.alternativeRock.pin.8000.why': '柔化 90 年代削波母帶的刺耳感。',
  'genre.alternativeRock.stage.bassPunch': '保留大鼓的打擊感，縮短尾音。',
  'genre.alternativeRock.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.alternativeRock.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.alternativeRock.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。',
  'genre.alternativeRock.off':
    '不用激勵器，也不用 Bass Forge：破音會自行產生諧波。',
  'genre.indieRock.hook': '房間裡的現場鼓組，溫暖而偏暗',
  'genre.indieRock.story':
    '樂團在房間裡現場錄音，100 至 140 BPM，常經過磁帶，溫暖且刻意偏暗。那個房間就是這張唱片。',
  'genre.indieRock.pin.50': '不誇大低音',
  'genre.indieRock.pin.50.why': '加以克制：房間裡的鼓組已有足夠的份量。',
  'genre.indieRock.pin.1250': '房間裡的吉他和人聲',
  'genre.indieRock.pin.1250.why': '樂團聽起來像樂團的地方。',
  'genre.indieRock.pin.8000': '維持錄音時的溫暖與偏暗',
  'genre.indieRock.pin.8000.why': '高頻保持柔和。',
  'genre.indieRock.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.indieRock.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.indieRock.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。',
  'genre.indieRock.off':
    '不用激勵器、Bass Punch 或 Bass Forge：不改變鼓聲，也不為房間的聲音染色。',
  'genre.progressiveRock.hook': '從近乎寂靜中逐漸堆疊的長篇樂曲',
  'genre.progressiveRock.story':
    '奇數拍和多變的速度、富旋律性的貝斯與 Moog 低音，聲像細膩，以全頻段錄製。唱片的動態範圍為 10 到 14。',
  'genre.progressiveRock.pin.125': 'Moog 與貝斯的低音',
  'genre.progressiveRock.pin.125.why': '漫長鋪陳的根基。',
  'genre.progressiveRock.pin.800': '為細節留出中頻空間',
  'genre.progressiveRock.pin.800.why': '稍微降低，讓各層保持分離。',
  'genre.progressiveRock.pin.12500': '全頻段 Hi-Fi 的高音',
  'genre.progressiveRock.pin.12500.why': '這些唱片原有的空氣感。',
  'genre.progressiveRock.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.progressiveRock.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.progressiveRock.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。較慢的釋放時間可避免跟隨每個鼓點起伏。',
  'genre.progressiveRock.off':
    '不用激勵器、Bass Punch 或 Bass Forge：沒有任何快速處理會把安靜的段落拉平。',
  'genre.hardRock.hook': '現場感空間裡的大鼓',
  'genre.hardRock.story':
    '90 至 145 BPM 的 boogie 和 shuffle，寬敞空間裡強勁的大鼓和反拍，左右分置的吉他帶著真空管的顆粒感。經典唱片的動態範圍為 13，現代的則大聲得多。',
  'genre.hardRock.pin.80': '厚實的大鼓',
  'genre.hardRock.pin.80.why': '保留它的份量。',
  'genre.hardRock.pin.315': '收緊中低音',
  'genre.hardRock.pin.315.why': '符合這種曲風的混音方式。',
  'genre.hardRock.pin.3150': '真空管的顆粒感',
  'genre.hardRock.pin.3150.why': '吉他咬勁所在。',
  'genre.hardRock.pin.12500': '減輕毛躁感',
  'genre.hardRock.pin.12500.why': '過載的高頻，不予提升。',
  'genre.hardRock.stage.bassPunch': '保留大鼓的打擊感，尾音略微縮短。',
  'genre.hardRock.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.hardRock.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.hardRock.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。',
  'genre.hardRock.off':
    '不用激勵器或 Bass Forge：真空管的失真已提供足夠的諧波。',
  'genre.metal.hook': '雙踏大鼓，每一下都清楚分明',
  'genre.metal.story':
    '雙踏大鼓快到 220 BPM，每一下都要清楚分明，低頻則由降調吉他承擔。這是最大聲的曲風，中位數為 −8.4 LUFS。讓打點清晰的敲擊聲在 4 到 8 kHz，份量則在 60 到 110 Hz。',
  'genre.metal.pin.32': '75 Hz 以下不提升',
  'genre.metal.pin.32.why': '低頻屬於吉他；再多就會讓大鼓糊掉。',
  'genre.metal.pin.80': '大鼓的份量維持平直',
  'genre.metal.pin.80.why': '能提升它的頻段，也會把 75 Hz 以下的一切一起提升。',
  'genre.metal.pin.315': '去除降調吉他的混濁',
  'genre.metal.pin.315.why':
    '適度削減中低頻，讓密集的吉他樂句保持清晰，同時保留吉他的厚度。',
  'genre.metal.pin.3150': '讓打點清晰的敲擊聲',
  'genre.metal.pin.3150.why': '雙踏大鼓聽起來一下一下分開的原因。',
  'genre.metal.stage.bassPunch': '縮短尾音，而不是加強起音，讓連擊保持分明。',
  'genre.metal.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.metal.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.metal.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。',
  'genre.metal.off':
    '激勵器已備妥但保持關閉：增加的諧波會落在毛躁的頻段。降調吉他之下不用 Bass Forge。',
  'genre.punk.hook': '乾、中頻厚實、速度快',
  'genre.punk.story':
    '粗獷的電鋸吉他之下，是彈奏根音的貝斯和厚重乾澀的鼓，150 至 200 BPM（Ramones 約在 170）。70 年代的原版動態範圍為 12 到 13。',
  'genre.punk.pin.32': '不加超低音',
  'genre.punk.pin.32.why': '龐克本來就不靠這個頻段。',
  'genre.punk.pin.1250': '電鋸吉他的中頻',
  'genre.punk.pin.1250.why': '吉他的核心所在。',
  'genre.punk.pin.5000': '不加空氣感，保持乾澀',
  'genre.punk.pin.5000.why': '予以降低：不比樂團演奏的更明亮。',
  'genre.punk.stage.bassPunch': '只收緊大鼓。',
  'genre.punk.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.punk.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.punk.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。',
  'genre.punk.off': '不用激勵器，也不用 Bass Forge：粗獷就是它的聲音。',
  'genre.popPunk.hook': '緊實清脆的大鼓和光澤感的吉他',
  'genre.popPunk.story':
    '速度快，150 至 185 BPM，撥片彈奏的貝斯和分置最左最右的吉他，明亮而具攻擊性。母帶被壓到動態範圍只剩 4 到 6，響度為 −7 至 −5 LUFS。',
  'genre.popPunk.pin.125': '撥片貝斯的衝擊力',
  'genre.popPunk.pin.125.why': '強力和弦底下的音。',
  'genre.popPunk.pin.500': '收緊中低音',
  'genre.popPunk.pin.500.why': '讓吉他音牆保持清晰。',
  'genre.popPunk.pin.3150': '輪廓只加一點',
  'genre.popPunk.pin.3150.why': '這些母帶本來就明亮又壓得很緊。',
  'genre.popPunk.stage.bassPunch': '讓大鼓更緊實，而不是更低沉。',
  'genre.popPunk.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.popPunk.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.popPunk.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。',
  'genre.popPunk.off':
    '母帶已經這麼明亮、這麼大聲，因此不用激勵器或 Bass Forge。',
  'genre.grunge.hook': '濃重混濁、由弱轉強、刻意偏暗',
  'genre.grunge.story':
    '降調的失真吉他和空間感十足的大鼓，75 至 140 BPM，安靜的主歌接上響亮的副歌。厚重的中頻和收斂的高頻就是它的聲音；原版的動態範圍為 12，重製版為 7。',
  'genre.grunge.pin.125': '濃重的低音',
  'genre.grunge.pin.125.why': '保留降調的份量。',
  'genre.grunge.pin.2000': '邊緣柔和的吉他',
  'genre.grunge.pin.2000.why': '稍微放鬆，讓失真保持厚實而不刺耳。',
  'genre.grunge.pin.12500': '收斂的高音',
  'genre.grunge.pin.12500.why': '再往下降：偏暗正是這種唱片的特色。',
  'genre.grunge.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.grunge.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.grunge.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。較慢的釋放時間可避免跟隨每個鼓點起伏。',
  'genre.grunge.off':
    '不用激勵器、Bass Punch 或 Bass Forge：沒有任何處理會讓它變亮。',
} satisfies Partial<Dictionary>;

export default genreRock;
