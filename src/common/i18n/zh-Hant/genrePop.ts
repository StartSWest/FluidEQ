/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const genrePop = {
  'genre.pop.hook': '製作最精緻的唱片',
  'genre.pop.story':
    '現代流行音樂以紮實的低音和明亮開闊的混音襯托清晰的主唱。歌曲先統一至 −18 LUFS，讓響亮的母帶和較輕的錄音以相同電平進入處理。隨後最大化器將結果提升至約 −11 LUFS，把峰值限制在 −1 dBTP，同時保留主歌、副歌和鼓點之間的強弱對比。',
  'genre.pop.pin.50': '流行樂賴以建立的超低音和大鼓',
  'genre.pop.pin.50.why': '感受多於聽見：小喇叭最先失去的份量。',
  'genre.pop.pin.315': '遮蔽人聲的箱音',
  'genre.pop.pin.315.why': '將其去除，讓主唱從混音中清楚浮現。',
  'genre.pop.pin.5000': '臨場感與光澤',
  'genre.pop.pin.5000.why': '人聲的亮澤，保持在刺耳之前。',
  'genre.pop.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.pop.stage.exciter':
    '為人聲增添少量厚度與溫暖。高頻段激勵器保持關閉，保留錄音原有的光澤。',
  'genre.pop.stage.bassPunch':
    '著重收緊而非加重：縮短低音線下大鼓的尾音，起音只略微提升。',
  'genre.pop.stage.dimension':
    '140 Hz 以下的低音為單聲道，與流行樂母帶的做法一致；空氣感則比唱片略寬。',
  'genre.pop.stage.maximizer':
    '輸入響度統一後提升 7 dB，以約 −11 LUFS 為目標，峰值上限為 −1 dBTP。Master 保持關閉，只用一個最終限制器保留衝擊力。',
  'genre.pop.off': 'Bass Forge 以 Pop 為名備妥但保持關閉：母帶中已有超低音。',
  'genre.dancePop.hook': '為舞池而生的流行音樂',
  'genre.dancePop.story':
    '從瑪丹娜、凱莉·米洛到 Lady Gaga、杜娃·黎波和黛咪·洛瓦托，為夜店打造的流行歌曲：115 至 130 BPM 每拍一下的四四拍大鼓，貝斯在它下面讓位，明亮的主唱在上，寬闊的合成器鋪底。以製作人為主導，母帶響度很高，常在 −6 至 −10 LUFS，峰值超過滿刻度。',
  'genre.dancePop.pin.80': '每拍一下的大鼓',
  'genre.dancePop.pin.80.why':
    '把每一拍的衝擊提到超低頻之上，而不是再加超低頻。',
  'genre.dancePop.pin.315': '為大鼓和人聲留出空間',
  'genre.dancePop.pin.315.why':
    '去掉鋪底和貝斯堆積的中低頻，讓大鼓和人聲穿透出來。',
  'genre.dancePop.pin.3150': '明亮、靠前的人聲',
  'genre.dancePop.pin.3150.why':
    '為主唱增加臨場感；正上方的齒音被柔化，而不是提升。',
  'genre.dancePop.pin.12500': '通透、精緻的高頻',
  'genre.dancePop.pin.12500.why': '舞曲母帶特有的光澤，並稍微開得更寬。',
  'genre.dancePop.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.dancePop.stage.bassPunch':
    '縮短每個大鼓下的貝斯尾音，讓側鏈壓縮留出的空隙保持乾淨。大鼓的起音保持母帶原樣。',
  'genre.dancePop.stage.dimension':
    '120 Hz 以下低頻設為單聲道（夜店音響在此把大鼓和貝斯合併），7 kHz 以上的空氣感開得更寬。人聲頻段保持混音原樣。',
  'genre.dancePop.stage.maximizer':
    '固定的餘裕之後只有一個最終限制器，把峰值限制在 −1 dBTP，並在 124 BPM 的十六分音符內釋放，因此不會逆著大鼓抽吸。Master 和 Dynamics 維持關閉。',
  'genre.dancePop.off':
    '不用 Bass Forge，也不用 Exciter：舞曲母帶本身已有超低頻和明亮、經過限制的高頻，生成的諧波會落在人聲的齒音上。空氣頻段的 Exciter 以此曲風的名稱提供。',

  'genre.indiePop.hook': '比排行榜歌曲更輕盈、更溫暖',
  'genre.indiePop.story':
    '清脆的吉他和層層和聲圍繞著置中的人聲，90 至 130 BPM，常刻意錄到磁帶或卡帶上。比排行榜流行樂柔和、安靜約一分貝，超低音也較少：溫暖就是它的風格。',
  'genre.indiePop.pin.50': '不誇大低音',
  'genre.indiePop.pin.50.why': '保持平直：獨立流行從來不靠超低音。',
  'genre.indiePop.pin.315': '去除混音中的紙箱聲',
  'genre.indiePop.pin.315.why': '家庭錄音容易堆積的箱音中低頻。',
  'genre.indiePop.pin.1250': '清脆吉他與和聲',
  'genre.indiePop.pin.1250.why': '吉他鳴響、和聲堆疊的位置。',
  'genre.indiePop.pin.12500': '一點空氣感',
  'genre.indiePop.pin.12500.why': '輕柔地加在本來就柔和的高頻上。',
  'genre.indiePop.stage.exciter': '只在中低音增添溫暖，絕不更明亮。',
  'genre.indiePop.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.indiePop.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.indiePop.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。',
  'genre.indiePop.off':
    '沒有任何階段會讓它變亮或增加低音：lo-fi 的溫暖正是重點。',
  'genre.synthPop.hook': '鼓機、音序貝斯和加了合唱效果的 pad',
  'genre.synthPop.story':
    'Linn 和 808 鼓機、音序編排的低音線和加了合唱效果的寬廣 pad，100 至 135 BPM。早期唱片偏薄偏亮；80 年代的母帶保留了動態（動態範圍 12 到 13），現代的則沒有。',
  'genre.synthPop.pin.125': '早期唱片缺少的厚度',
  'genre.synthPop.pin.125.why': '中低音的溫暖，正是這類混音適合的方向。',
  'genre.synthPop.pin.500': '為 pad 留出空間',
  'genre.synthPop.pin.500.why': '清理 pad 和鼓機堆疊的中頻。',
  'genre.synthPop.pin.12500': '高音略降，不提升',
  'genre.synthPop.pin.12500.why': '早期的合成器流行樂本來就偏亮。',
  'genre.synthPop.stage.exciter': '只在中低音增添溫暖：明亮的高頻不加諧波。',
  'genre.synthPop.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.synthPop.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.synthPop.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。較慢的釋放時間可避免跟隨每個鼓點起伏。',
  'genre.synthPop.off':
    '不用 Bass Punch，也不用 Bass Forge：鼓機的大鼓就該和編排時一模一樣。',
  'genre.newWave.hook': '俐落、短促的吉他和精簡的低頻',
  'genre.newWave.story':
    '110 至 160 BPM，快速而跳動：緊實的大鼓、旋律性的貝斯，以及明亮短促的吉他，低頻精簡。原版母帶留有餘裕（動態範圍 14），再版則幾乎全失去了。',
  'genre.newWave.pin.125': '為單薄的原版添一點溫暖',
  'genre.newWave.pin.125.why': '厚度剛好足以承載低音線。',
  'genre.newWave.pin.315': '去除混濁，讓低音流動',
  'genre.newWave.pin.315.why': '旋律性的貝斯需要乾淨的空間。',
  'genre.newWave.pin.1250': '短促的吉他',
  'genre.newWave.pin.1250.why': '節奏吉他的咬勁所在。',
  'genre.newWave.stage.exciter':
    '僅在中低頻添加少許溫暖感。三個諧波頻段全部關閉，保持疊加人聲清晰。',
  'genre.newWave.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.newWave.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.newWave.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。較慢的釋放時間可避免跟隨每個鼓點起伏。',
  'genre.newWave.off':
    '不用 Bass Punch 或 Bass Forge：精簡的低頻就是它原本的樣子。',
  'genre.kPop.hook': '清晰人聲、緊實低頻與有力的高潮',
  'genre.kPop.story':
    'BTS 的 Dynamite 以迪斯可流行貝斯為特色，BLACKPINK 的 How You Like That 則有厚重的嘻哈段落。兩首歌都需要清晰人聲、份量和強弱對比。處理前將輸入統一到 −18 LUFS。本聆聽預設組依據兩首歌的 Apple 官方試聽片段校準，未使用耳機補償。',
  'genre.kPop.pin.80': '是大鼓的衝擊力，不是超低音',
  'genre.kPop.pin.80.why': '大鼓打點所在；50 Hz 以下不提升。',
  'genre.kPop.pin.315': '為密集的編曲留出空間',
  'genre.kPop.pin.315.why': '輕削中低頻以分開密集層次，同時保留人聲厚度。',
  'genre.kPop.pin.12500': '不額外增加空氣感',
  'genre.kPop.pin.12500.why': '不再額外提升高頻，保留錄音本來的空氣感。',
  'genre.kPop.stage.deEsser':
    '對中央人聲的 5–10 kHz 進行溫和的頻譜去齒音，最多衰減 1.5 dB，保護鈸聲且不削減低頻。',
  'genre.kPop.stage.exciter':
    '僅在中低頻添加少許溫暖感。三個諧波頻段全部關閉，保持疊加人聲清晰。',
  'genre.kPop.stage.dimension':
    '收窄低頻，略微展開錄音既有的高頻側聲道，不擴散中央主唱。',
  'genre.kPop.stage.maximizer':
    '輸入正規化至 −18 LUFS 後提升 7 dB，目標約為 −11 LUFS，峰值限制在 −1 dBTP。Dynamics 和 Master 保持關閉。',
  'genre.kPop.off':
    '不用 Bass Punch 或 Bass Forge：大鼓的衝擊力和超低音早已在唱片裡。',
  'genre.jPop.hook': '任何速度下都密集明亮的音牆',
  'genre.jPop.story':
    '90 BPM 以下的抒情歌，以及 150 至 200 BPM 甚至更快的樂團、偶像和動畫歌曲，忙碌的貝斯和失真吉他構成密集寬廣的音牆。母帶本身就已削波，峰值高達 +2.3 dBTP。',
  'genre.jPop.pin.125': '中低音的一點溫暖',
  'genre.jPop.pin.125.why': '這類混音唯一適合的方向。',
  'genre.jPop.pin.500': '讓音牆透氣',
  'genre.jPop.pin.500.why': '從擁擠的中頻略微降低。',
  'genre.jPop.pin.3150': '中高音保持不變',
  'genre.jPop.pin.3150.why': '本來就明亮靠前，絕不再推。',
  'genre.jPop.stage.exciter':
    '只在中低音增添溫暖：高頻已經這麼亮，不加任何東西。',
  'genre.jPop.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.jPop.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.jPop.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。',
  'genre.jPop.off': '不用 Bass Punch 或 Bass Forge：這道音牆本來就又密又大聲。',
  'genre.cPop.hook': '抒情歌，人聲居中靠前',
  'genre.cPop.story':
    '60 至 90 BPM 的抒情歌和約 95 至 120 的流行樂，鋼琴和弦樂襯托著靠前、溫暖而柔順的人聲。華語尖銳的子音需要的是消除齒音，而不是激勵。',
  'genre.cPop.pin.125': '抒情歌的溫暖厚度',
  'genre.cPop.pin.125.why': '經典華語流行樂的混音台溫暖感。',
  'genre.cPop.pin.1250': '柔順，不帶鼻音',
  'genre.cPop.pin.1250.why': '稍微放鬆，讓人聲保持柔和。',
  'genre.cPop.pin.12500': '輕柔的空氣感',
  'genre.cPop.pin.12500.why': '在子音之上略微提升，而不是提升子音本身。',
  'genre.cPop.stage.exciter': '只加溫暖：齒音不加諧波。',
  'genre.cPop.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.cPop.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.cPop.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。較慢的釋放時間可避免跟隨每個鼓點起伏。',
  'genre.cPop.off':
    '不用 Bass Punch 或 Bass Forge：不在鋼琴抒情歌之下憑空增加超低音。',
  'genre.ballad.hook': '慢歌，人聲凌駕一切',
  'genre.ballad.story':
    '每種音樂都有慢板歌曲，流行、搖滾、靈魂樂和拉丁音樂皆然，速度大多為 60 至 85 BPM：「Someone Like You」是 67.5，「November Rain」是 84。混音時先處理主唱，讓人聲貼近聽者、位於其他聲部之上，配上較長的板式或廳堂殘響；下方的鋼琴、弦樂或樂團則保持克制。母帶通常比同張專輯的單曲保留更多動態。',
  'genre.ballad.pin.125': '人聲和鋼琴的溫暖',
  'genre.ballad.pin.125.why': '略添厚度，正是抒情歌人聲和鋼琴的溫暖所在。',
  'genre.ballad.pin.500': '減輕混濁',
  'genre.ballad.pin.500.why':
    '鋼琴和貼近的人聲會堆積中低音，將其降低，讓歌詞保持清晰。',
  'genre.ballad.pin.3150': '臨場感',
  'genre.ballad.pin.3150.why': '人聲稍微往前，正是歌詞聽得清楚的位置。',
  'genre.ballad.pin.8000': '減輕齒音，不提亮',
  'genre.ballad.pin.8000.why':
    '貼近的人聲，齒音就在這裡，一提升每個都會變得尖銳。',
  'genre.ballad.stage.dimension':
    '保持此曲風在各頻段的立體聲寬度平衡，不對中央人聲加入去相關處理。',
  'genre.ballad.stage.deEsser':
    '以 5 至 10 kHz 範圍內最高 1.5 dB 的窄帶頻譜衰減，控制中央人聲刺耳的 S 和 SH 音，保護鈸片並保持低音不變。',
  'genre.ballad.stage.maximizer':
    '將正規化後的輸入提升至此曲風實測的聆聽音量，峰值限制在 −1 dBTP。限制保持適度，以保留錄音的動態；Master 和 Dynamics 維持關閉。較慢的釋放時間可避免跟隨每個鼓點起伏。',
  'genre.ballad.off':
    '不使用激勵器、Bass Forge 或 Bass Punch：新增的諧波容易落在齒音上，抒情歌曲的極低頻應保留製作人原有的安排，而且通常沒有需要塑形的大鼓。',
} satisfies Partial<Dictionary>;

export default genrePop;
