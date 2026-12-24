/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const genreReggae = {
  'genre.reggae.hook': '低音線就是主奏樂器',
  'genre.reggae.story':
    '約 76 BPM 的 one drop：厚重、削去高頻的電貝斯領奏，搭配柔和低沉的大鼓和明亮的斷奏 skank。現場錄到磁帶，許多是單聲道；Marley 的原版 CD 動態範圍為 14 到 15。',
  'genre.reggae.pin.80': '貝斯領奏',
  'genre.reggae.pin.80.why': '份量保持在中央。',
  'genre.reggae.pin.500': '去除混濁',
  'genre.reggae.pin.500.why': '讓低音線的走向清晰。',
  'genre.reggae.pin.12500': '柔和的高頻',
  'genre.reggae.pin.12500.why': '復古磁帶：不提升嘶聲。',
  'genre.reggae.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.reggae.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.reggae.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。較慢的釋放時間可避免跟隨每個鼓點起伏。',
  'genre.reggae.off':
    'Bass Forge 已備妥但保持關閉：貝斯本身就有諧波。磁帶時代的高頻不用激勵器。',
  'genre.dub.hook': '鼓、貝斯與抽離',
  'genre.dub.story':
    '鼓和超低音在前，65 至 75 BPM，其餘聲部透過磁帶回聲和彈簧殘響時進時出。抽離聲部就是它的作曲方式；唱片保有 9 到 15 的動態範圍。',
  'genre.dub.pin.50': '單聲道超低音的份量',
  'genre.dub.pin.50.why': 'riddim 的根基。',
  'genre.dub.pin.500': '為回聲留出空間',
  'genre.dub.pin.500.why': '延遲效果綻放的位置。',
  'genre.dub.pin.8000': '回聲與彈簧殘響的光澤',
  'genre.dub.pin.8000.why': '保留效果的閃亮感。',
  'genre.dub.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.dub.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.dub.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。較慢的釋放時間可避免跟隨每個鼓點起伏。',
  'genre.dub.off':
    'Bass Forge 已備妥但保持關閉，不用激勵器，也沒有任何處理會把抽離的段落拉平。',
  'genre.dancehall.hook': '808 風格超低音上的數位 riddim',
  'genre.dancehall.story':
    '1985 年以來約 100 BPM 的數位 riddim：單聲道的 808 或正弦波超低音、清脆的打擊樂，人聲靠前。',
  'genre.dancehall.pin.80': '數位超低音',
  'genre.dancehall.pin.80.why': '單聲道，穩穩支撐。',
  'genre.dancehall.pin.315': '去除混濁',
  'genre.dancehall.pin.315.why': '為人聲留出空間。',
  'genre.dancehall.pin.1250': '人聲往前',
  'genre.dancehall.pin.1250.why': 'deejay 的聲音在最上層。',
  'genre.dancehall.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.dancehall.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.dancehall.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。',
  'genre.dancehall.off':
    'Bass Forge 已備妥但保持關閉；清脆的打擊樂不用激勵器。',
  'genre.ska.hook': '行走低音與反拍的管樂',
  'genre.ska.story':
    '從第一波的 120 至 150 BPM 到更快的第三波：管樂和明亮的反拍 skank 之下，是行走低音和輕巧的大鼓。1960 年代的唱片為單聲道，並帶磁帶飽和。',
  'genre.ska.pin.32': '不加假的超低音',
  'genre.ska.pin.32.why': '不在復古唱片之下憑空增加聲音。',
  'genre.ska.pin.80': '行走低音',
  'genre.ska.pin.80.why': '搖擺的旋律線。',
  'genre.ska.pin.315': '去除混濁',
  'genre.ska.pin.315.why': '為管樂留出空間。',
  'genre.ska.pin.2000': '管樂與 skank',
  'genre.ska.pin.2000.why': '明亮的反拍。',
  'genre.ska.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.ska.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.ska.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。',
  'genre.ska.off':
    '不用激勵器、Bass Punch 或 Bass Forge：不在復古錄音之下憑空增加低音。',
} satisfies Partial<Dictionary>;

export default genreReggae;
