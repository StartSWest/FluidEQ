/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** The Store's looks; see `../en/lookStore.ts`. */
const lookStore = {
  'lookStore.place.featured': 'おすすめ',
  'lookStore.place.featured.blurb': 'ストアの新着',
  'lookStore.place.scenes': 'シーン',
  'lookStore.place.graphs': 'グラフスタイル',
  'lookStore.place.graphs.blurb': 'グラフの描き方',
  'lookStore.place.knobs': 'ノブ',
  'lookStore.place.knobs.blurb': 'EQ、アンプ、DSP のノブ',
  'lookStore.place.sliders': 'スライダー',
  'lookStore.place.sliders.blurb': 'すべてのスライダーのつまみ',
  'lookStore.place.waves': '上部の波形',
  'lookStore.place.waves.blurb': 'タイトルバーが描く音楽の形',
  'lookStore.place.meters': 'メーター',
  'lookStore.place.meters.blurb': 'EQ の横の出力メーター',
  'lookStore.waves.lead': 'タイトルバーが再生中の音から描く波形を、独自の色で',
  'lookStore.meters.lead': 'サイドバーの出力メーターを、独自の形と色で',
  'lookStore.part.wave': '上部の波形',
  'lookStore.part.meter': 'メーター',
  'lookStore.page.what.wave': 'タイトルバーが音楽から描く波形を変えます。',
  'lookStore.page.what.meter': 'サイドバーの出力メーターを変えます。',
  'lookStore.place.rack': 'DSP スキン',
  'lookStore.place.rack.blurb': 'DSP の各カードの枠と素材',
  'lookStore.place.theme': 'ウィンドウテーマ',
  'lookStore.place.theme.blurb': 'ウィンドウ全体をまとめて',
  'lookStore.place.yours': 'あなたの',
  'lookStore.place.yours.blurb':
    'あなたのルックとシーン、どのコンピューターでも',
  'lookStore.kind.rack': 'DSP スキン',
  'lookStore.kind.theme': 'ウィンドウテーマ',
  'lookStore.kind.newer': '新しいルック',
  'lookStore.newer.chip': '新しい FluidEQ が必要です',
  'lookStore.newer.note':
    'このルックは新しい FluidEQ で表示されます。アプリを更新すると付けられます。ルックはあなたのものです。',
  'lookStore.brings': '含まれるもの',
  'lookStore.part.colours': 'ウィンドウの色',
  'lookStore.part.surfaces': 'ウィンドウのテクスチャ',
  'lookStore.part.frame': 'ウィンドウの枠',
  'lookStore.part.ornaments': 'ウィンドウの飾り',
  'lookStore.part.pet': 'ペットの小物',
  'lookStore.part.amp': 'コンパクトプレーヤー',
  'lookStore.part.rack': 'DSP スキン',
  'lookStore.part.knob': 'ノブ',
  'lookStore.part.slider': 'スライダー',
  'lookStore.part.pane': 'スライダーの背景テクスチャ',
  'lookStore.part.graph': 'グラフスタイル',
  'lookStore.featured.title': 'おすすめ',
  'lookStore.graphs.lead': '音楽に合わせて動くグラフのスタイル',
  'lookStore.knobs.lead': 'ノブ EQ、アンプ、DSP の各カードのノブ',
  'lookStore.sliders.lead':
    'EQ のスライダーをはじめ、すべてのスライダーのつまみ',
  'lookStore.rack.lead': 'DSP ページのノブカードすべての枠と素材',
  'lookStore.theme.lead': '色、DSP スキン、コントロールをまとめて',
  'lookStore.default.chip': '既定のテーマ',
  'lookStore.default.while':
    'FluidEQ が最初に使うテーマです。既定である間は、アカウントがあれば誰でも使えます。購入すると、ずっと使えます。',
  'lookStore.owned': 'ずっとあなたのもの',
  'lookStore.plus.included': 'Plus に含まれます',
  'lookStore.plus.yours': 'あなたの Plus に含まれています',
  'lookStore.plus.while':
    'Plus が有効な間はあなたのものです。購入すると、ずっとあなたのものになります。',
  'lookStore.plus.joins': '{date}に Plus に追加',
  'lookStore.plus.joinsIn.one': 'あと {count} 日で Plus に追加',
  'lookStore.plus.joinsIn.few': 'あと {count} 日で Plus に追加',
  'lookStore.plus.joinsIn.many': 'あと {count} 日で Plus に追加',
  'lookStore.plus.joinsIn.other': 'あと {count} 日で Plus に追加',
  'lookStore.plus.soonIn.one':
    '今手に入れればずっとあなたのもの。あと {count} 日で Plus にも追加されます。',
  'lookStore.plus.soonIn.few':
    '今手に入れればずっとあなたのもの。あと {count} 日で Plus にも追加されます。',
  'lookStore.plus.soonIn.many':
    '今手に入れればずっとあなたのもの。あと {count} 日で Plus にも追加されます。',
  'lookStore.plus.soonIn.other':
    '今手に入れればずっとあなたのもの。あと {count} 日で Plus にも追加されます。',
  'lookStore.page.plusNote':
    'Plus に含まれています。Plus か無料の 1 週間ならすぐに使えます。クレジットで手に入れればずっとあなたのものです。',
  'lookStore.band.eyebrow': 'ウィンドウテーマ · Plus',
  'lookStore.band.title': 'すべてのテーマを Plus で',
  'lookStore.band.body':
    'ヘッダー、バー、パネル、ノブ、スライダー、上部の波形、メーターまで、ウィンドウ全体を彩ります。Plus ならすべて使えます。',
  'lookStore.band.credits': 'または、クレジットで 1 つをずっと自分のものに',
  'lookStore.plusBand.eyebrow': '{kind} · Plus',
  'lookStore.plusBand.title.knob': 'すべてのノブを Plus で',
  'lookStore.plusBand.title.slider': 'すべてのスライダーを Plus で',
  'lookStore.plusBand.title.wave': 'すべての上部の波形を Plus で',
  'lookStore.plusBand.title.meter': 'すべてのメーターを Plus で',
  'lookStore.plusBand.title.rack': 'すべての DSP スキンを Plus で',
  'lookStore.plusBand.title.graph': 'すべてのグラフスタイルを Plus で',
  'lookStore.plusBand.body':
    'Plus ならどれでも使えます。新しいものも Plus に加わった日から使えます。',
  'lookStore.plusBand.credits':
    'または、カードからクレジットで 1 つをずっと自分のものに',
  'lookStore.parade.body':
    '最新のシーンと、ウィンドウテーマからメーターまで、あらゆる種類のルックの最新作。',
  'lookStore.parade.scenes': 'シーンを見る',
  'lookStore.parade.themes': 'ウィンドウテーマを見る',
  'lookStore.parade.previous': '前へ',
  'lookStore.parade.next': '次へ',
  'lookStore.band.trialNote':
    'カード不要。期間が終われば自動で終わり、料金はかかりません。',
  'lookStore.band.previous': '前のテーマ',
  'lookStore.band.next': '次のテーマ',
  'lookStore.arrival.title': '{name} を使用中',
  'lookStore.arrival.back': 'ストアに戻る',
  'lookStore.soon.title': '近日公開',
  'lookStore.soon.on': '{date}に発売',
  'lookStore.soon.yours': 'あなたのもの · {date}に届きます',
  'lookStore.soon.note':
    '{date}に発売。今手に入れればあなたのものになり、その日に届きます。',
  'lookStore.soon.mine': 'あなたのものです。{date}に届きます。',
  'lookStore.plus.soon':
    '今すぐ購入すればずっとあなたのものです。購入しなくても {date}に Plus に追加されます。',
  'lookStore.shelfParade.title.theme': '最新のウィンドウテーマ',
  'lookStore.shelfParade.title.rack': '最新の DSP スキン',
  'lookStore.shelfParade.title.knob': '最新のノブ',
  'lookStore.shelfParade.title.slider': '最新のスライダー',
  'lookStore.shelfParade.title.graph': '最新のグラフスタイル',
  'lookStore.shelfParade.title.wave': '最新の上部の波形',
  'lookStore.shelfParade.title.meter': '最新のメーター',
  'lookStore.shelfParade.title.scene': '最新のシーン',
  'lookStore.shelfParade.body.scene':
    'FluidEQ とコミュニティの最新シーンを新しい順に。',
  'lookStore.new': '新着',
  'lookStore.notice.title': 'ストアの新着：{name}',
  'lookStore.notice.yours': 'あなたの Plus に含まれています。今すぐ使えます。',
  'lookStore.notice.see': '見る',
  'lookStore.notice.manyTitle': 'ストアの新着（{count}）',
  'lookStore.notice.manyMore': '{names} ほか {count} 件',
  'lookStore.notice.seeAll': '見る',
  'lookStore.open': '{name} を見る',
  'lookStore.kind.scene': 'シーン',
  'lookStore.featured.seeAll': 'すべて見る',
  'lookStore.coming.title': 'ルックは準備中です',
  'lookStore.coming.body':
    'この棚は、ストアが開き次第いっぱいになります。シーンはもう並んでいます。',
  'lookStore.coming.scenes': 'シーンを見る',
  'lookStore.search': '名前で検索',
  'lookStore.search.clear': '検索をクリア',
  'lookStore.failed':
    'ストアに接続できませんでした。接続を確認して、もう一度お試しください。',
  'lookStore.retry': '再試行',
  'lookStore.worn.title': '外観',
  'lookStore.worn.own': 'FluidEQ 標準',
  'lookStore.worn.choose': '選ぶ',
  'lookStore.worn.takeOff': '{name} を外す',
  'lookStore.worn.themeBrightness': '{name} の明るさに戻す',
  'lookStore.worn.themeKeepsDark': '{name} はウィンドウを暗いままにします',
  'lookStore.worn.themeKeepsLight': '{name} はウィンドウを明るいままにします',
  'lookStore.worn.themeTint': '{name} の色合いに戻す',
  'lookStore.page.back': '戻る',
  'lookStore.page.photos':
    'このルックを付けた FluidEQ 自身のウィンドウの画像です。ルックはあなたのものになってからコンピューターに届きます。',
  'lookStore.page.photo': '画像 {number} / {count}',
  'lookStore.page.what.theme':
    'ウィンドウ全体を一度に：色、質感、そしてテーマに含まれるすべて。',
  'lookStore.page.what.rack': 'DSP のすべてのカードを装います：枠と素材。',
  'lookStore.page.what.knob':
    'すべてのノブを変えます：EQ、アンプ、各エフェクトのノブ。',
  'lookStore.page.what.slider':
    'すべてのスライダーのつまみを変えます：EQ と各エフェクトのスライダー。',
  'lookStore.page.what.graph': 'EQ グラフの描き方を変えます：バー、色、光。',
  'lookStore.page.sides': 'あなたのウィンドウで',
  'lookStore.page.pictures': '画像',
  'lookStore.page.side.dark': 'ダークウィンドウ',
  'lookStore.page.side.light': 'ライトウィンドウ',
  'lookStore.page.buy': '購入 · {credits}',
  'lookStore.page.wear': '付ける',
  'lookStore.card.wear': '{name}を着ける',
  'lookStore.card.buy': '購入',
  'lookStore.card.buyName': '{name}を購入 · {credits}',
  'lookStore.page.worn': '付けています',
  'lookStore.page.takeOff': '外す',
  'lookStore.page.downloading': 'このコンピューターに届いています…',
  'lookStore.page.fetchFailed': 'このコンピューターに届きませんでした。',
  'lookStore.page.fetchPaused':
    '本日のダウンロードは一時停止中です。再開しだい届きます。',
  'lookStore.page.offSale': '販売は終了しました。お持ちのものはそのままです。',
  'lookStore.buy.title': '{name} を購入',
  'lookStore.buy.lead':
    'FluidEQ のルック。サインインするどのコンピューターでも、ずっとあなたのものです。',
  'lookStore.buy.keep': 'ずっとあなたのもの、どのコンピューターでも',
  'lookStore.buy.notPlus':
    'これは Plus ではありません。一度購入すれば、あなたのものです。',
  'lookStore.packs.title': '{name} のクレジットを入手',
  'lookStore.packs.lead':
    '{name} は {price}、お持ちのクレジットは {balance} です。クレジットのパックで手に入り、ほかのシーンやルックに使える分もたっぷり残ります。',
  'lookStore.buy.use': '購入 · {credits}',
  'lookStore.buy.buying': '購入しています…',
  'lookStore.buy.priceChanged':
    '価格が変わったところです。購入する前にもう一度ご確認ください。',
  'lookStore.buy.gone': 'このルックは販売終了しました。',
  'lookStore.yours.title': 'あなたの',
  'lookStore.yours.lead':
    'お持ちのルックとシーンすべて。サインインするどのコンピューターでも使えます',
  'lookStore.yours.none': '手に入れたルックとシーンはここに表示されます。',
  'lookStore.yours.kinds': '種類',
  'lookStore.yours.allKinds': 'すべての種類',
  'lookStore.scenes.create': 'シーンを作る',
  'lookStore.scenes.createHint': 'Studio で自分のシーンを作る',
};

export default lookStore;
