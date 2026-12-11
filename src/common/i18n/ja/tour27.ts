// 2.7 の新機能（`renderer/components/featureTour/release27.tsx`）。
const tour27 = {
  'tour.v27.tune.name': 'AI で調整',
  'tour.v27.tune.subtitle': '音を伝えると、そのプロファイルが鳴る',
  'tour.v27.tune.kicker': 'DSP · AI で調整',
  'tour.v27.tune.title': '音を伝えるだけで、そのためのプロファイルが聞ける',
  'tour.v27.tune.lead':
    'DSP ページで、曲、アーティスト、ジャンル、あるいはどう鳴らしたいかを伝えます。曲は再生せずに測定され、下書きがかかるので、以前の音と聞き比べられます。無料で、ご自身の Claude Code で動きます。ピン留めした曲はプレーヤーが先に進んでも参考のままで、「今の出力の音」は再生中のものを調整します。',
  'tour.v27.tune.point1':
    '再生中の下書きと以前の音。「残す」で自分のプリセットとして保存し、「元に戻す」で自分の音に戻します。',
  'tour.v27.tune.point2':
    '下書きが変えた内容を帯域ごとに。その曲自体でのチェック結果（ピークと、以前と比べたラウドネス）も表示します。',
  'tour.v27.tune.point3':
    'チャット内の下書きはどれもカードからもう一度再生でき、聴き比べて選べます。',
  'tour.v27.tune.open': 'DSP を開く',
  'tour.v27.tune.ask': '{song} みたいな音にして。でも高域はもっと柔らかく。',
  'tour.v27.tune.reply':
    '下書きをかけ、その曲自体でチェックしました。150 Hz 以下を温かく、3 kHz の刺さりを控えめにしています。',
  'tour.v27.tune.why1': 'この曲は低域が温かい',
  'tour.v27.tune.why2': '曲が柔らかい帯域の刺さりを抑える',

  'tour.v27.record.name': '曲ごとのプリセット',
  'tour.v27.record.subtitle': '曲やアルバムと一緒に保存',
  'tour.v27.record.kicker': 'ライブラリ · 専用プリセット',
  'tour.v27.record.title': '1 曲のためのプリセットは、その曲と一緒に',
  'tour.v27.record.lead':
    '「AI で調整」や Smart EQ がプリセットを作ったら、その曲用、またはアルバム全体用に保存できます。その音楽を再生するたびに使われ、終わればいつもの音に戻り、プリセットの一覧は長くなりません。',
  'tour.v27.record.point1':
    'この曲用、このアルバム用、またはどの音楽にも使える自分のプリセットとして保存。',
  'tour.v27.record.point2':
    'その曲やアルバムの「サウンドを選ぶ」では、専用プリセットがいちばん上に出ます。',
  'tour.v27.record.point3':
    '音楽の隣の小さなファイルに保存されるので、別のパソコンでも再インストール後でも一緒です。',
  'tour.v27.record.open': 'ライブラリを開く',

  'tour.v27.smart.name': 'Smart EQ',
  'tour.v27.smart.subtitle': 'AI なしでプリセットを丸ごと',
  'tour.v27.smart.kicker': 'DSP · SMART EQ',
  'tour.v27.smart.title': 'あなたの音楽のプリセットを丸ごと、AI なしで',
  'tour.v27.smart.lead':
    'ライブラリで曲やアルバムを右クリックして Smart EQ を選ぶか、オート EQ の「Smart EQ で調整」を押します。FluidEQ が音楽を測り、そのスタイルを出発点に、独自のルールでカーブとフィルターを決めます。アルバムのプリセットは全曲から作られます。',
  'tour.v27.smart.point1':
    'できていく様子が見えます。測定中は点がグラフに集まり、プリセットのカーブになります。',
  'tour.v27.smart.point2':
    'スタイルを変えたり、トーン、低音、強さをワンタッチで調整できます。',
  'tour.v27.smart.point3':
    '変更にはすべて理由が付きます。前の音と聴き比べて、曲用、アルバム用、プリセットとして保存できます。',
  'tour.v27.smart.open': 'DSP を開く',

  'tour.v27.pages.name': 'どのページでもあなたの EQ',
  'tour.v27.pages.subtitle': 'グラフ、あなたの EQ、プリセット、トーン',
  'tour.v27.pages.kicker': '全ページ · グラフ',
  'tour.v27.pages.title': 'あなたの EQ を、どのページでも',
  'tour.v27.pages.lead':
    'ページの下のグラフが、タブ付きのカードになりました。DSP やライブラリなど、どのページからも離れずにバンドを動かし、プリセットを選び、トーンを変えられます。タブはページごとに記憶されます。',
  'tour.v27.pages.point1':
    'カードの上に、グラフ、あなたの EQ、プリセット、トーン。',
  'tour.v27.pages.point2':
    'プリセットへはどこからでも DSP ページのこのタブが開き、一覧とフィルターが 1 画面に並びます。',
  'tour.v27.pages.point3':
    'DSP のスイッチはプリセット全体、カーブもフィルターもまとめてオフにし、まとめて戻します。',
  'tour.v27.pages.open': 'DSP を開く',

  'tour.v27.gaming.name': 'ゲーミングプロファイルを共有',
  'tour.v27.gaming.subtitle': 'おすすめ、コミュニティ、共有メニュー',
  'tour.v27.gaming.kicker': 'ゲーミングラボ · 共有',
  'tour.v27.gaming.title': 'プリセットのように共有できるゲーミングプロファイル',
  'tour.v27.gaming.lead':
    'ゲーミングラボには、FluidEQ が選んだプロファイルとメンバーが共有したプロファイルが集まります。残す前に自分のゲームで試し、自分のプロファイルはリンク、フォーラムの投稿、ファイルで共有できます。',
  'tour.v27.gaming.point1':
    'プレイ中のゲームでプロファイルを試しているところ。「使う」で残し、「試すのをやめる」でゲームを元に戻します。',
  'tour.v27.gaming.point2':
    'おすすめ：FluidEQ が選んだプロファイル。それぞれのカーブ、ゲームフィルター、対象のゲームが分かります。',
  'tour.v27.gaming.point3':
    '自分のプロファイルごとに共有：コミュニティに表示、フォーラムに投稿、リンクをコピー、ファイルに書き出す。',
  'tour.v27.gaming.open': 'ゲーミングラボを開く',

  'tour.v27.output.name': '出力独自のエフェクト',
  'tour.v27.output.subtitle': 'ヘッドセットメーカーのエフェクトをオフに',
  'tour.v27.output.kicker': '出力 · 独自のエフェクト',
  'tour.v27.output.title': 'ヘッドセットには FluidEQ だけ、お好みで',
  'tour.v27.output.lead':
    '多くのヘッドセットやサウンドカードは、FluidEQ と並んでメーカー独自のエフェクトを動かしています。「出力」カードはそれらを名前で示し、スイッチひとつでオフにし、Windows の立体音響の名前も示します。',
  'tour.v27.output.point1':
    'スイッチひとつでメーカーのエフェクトをオフ。Windows の許可は一度だけで、元どおりに戻せます。',
  'tour.v27.output.point2':
    'デバイスの中やメーカーのアプリで鳴っているものも伝えます。Windows のどのスイッチもそこには届かないからです。',
  'tour.v27.output.point3':
    'この出力の Windows の立体音響を名前で表示。Windows の「サウンド」ページへもすぐ行けます。',
  'tour.v27.output.open': 'EQ を開く',

  'tour.v27.mic.name': 'マイク：Windows 側',
  'tour.v27.mic.subtitle': 'Windows がマイクにしていること',
  'tour.v27.mic.kicker': 'マイク · WINDOWS 側',
  'tour.v27.mic.title': 'Windows がマイクにしていることを確認',
  'tour.v27.mic.lead':
    '「マイク」タブは、ドライバーのブーストから録音中のアプリまで、Windows 自身がマイクのまわりでしていることを読み取り、確認すべき点を伝えます。',
  'tour.v27.mic.point1':
    'Windows 側の何かが声を損なっていると、レールの最後の行が光ります。',
  'tour.v27.mic.point2':
    'Windows がしていることを 1 行ずつ：通話の既定のマイク、ブースト、録音中のアプリ、通話中にほかの音を下げる設定。',
  'tour.v27.mic.point3':
    '読み取るだけで変更はしません。Windows のサウンド設定へはワンクリック、「もう一度確認」で読み直します。',
  'tour.v27.mic.open': 'マイクを開く',

  'tour.v27.library.name': 'ライブラリのメニュー',
  'tour.v27.library.subtitle': '右クリックメニューと幅を変えられる列',
  'tour.v27.library.kicker': 'ライブラリ',
  'tour.v27.library.title': 'プレイリストを右クリック、列をドラッグ',
  'tour.v27.library.lead':
    '「次に再生」とすべてのプレイリストに右クリックメニューが付きました。フルウィンドウでもコンパクトプレーヤーでも使え、リストの各列は広くも狭くもできます。',
  'tour.v27.library.point1':
    'プレイリストのメニュー：再生、「次に再生」に追加、名前の変更、削除。',
  'tour.v27.library.point2':
    '見出しの端をドラッグすると、その列だけが広がります。必要なら表は横にスクロールします。',
  'tour.v27.library.point3':
    '「次に再生」の曲にもメニュー：再生、スター、エクスプローラーで表示、外す。',
  'tour.v27.library.open': 'ライブラリを開く',

  'tour.v27.more.name': 'ほかにもたくさん',
  'tour.v27.more.subtitle': '2.7 のその他すべて',
  'tour.v27.more.title': 'そのほかの新機能',

  'tour.v27.also': '2.7 のその他の新機能',
  'tour.v27.also.presetVolume':
    'プリセットの切り替えはその音量に一度で届きます。自動ノーマライズがオンなら、音量は一度だけ、あるべき位置へ動きます。',
  'tour.v27.also.ownAi':
    '「AI で調整」の「自分の AI を使う」で、MCP に対応したお手持ちのアシスタントが同じツールを使えます。',
  'tour.v27.also.screen':
    'ノートパソコンや小さな画面でも、より多くが収まり、文字の大きさはそのままです。',
  'tour.v27.also.songEnd':
    '曲が終わると必ず次へ進み、クロスフェードがアルバムを 1 曲おきに飛ばすこともなくなりました。',
  'tour.v27.also.surprise':
    '「おまかせ再生」の横の矢印で、さっきのリストの同じ曲、同じ秒に戻れます。',
  'tour.v27.also.camera':
    'ウィンドウ上部のカメラで FluidEQ を撮影し、フォーラムにそのまま貼れます。',
  'tour.v27.also.curve':
    'ひとつにまとまった「カーブ」フィルター：プリセットやゲームの音色に、DSP ページとゲーミングラボで専用のカードができ、すぐに形を変えられます。',
  'tour.v27.also.denoise':
    'ノイズ除去は各プロファイルがうたうヒスノイズを取り除き、クリック修復がクリックを増やすこともなくなりました。',
  'tour.v27.also.normalizer':
    '曲が自分のラックを貸しているあいだも、ノーマライザー、クロスフェード、マスターはオンのままです。',
  'tour.v27.also.library':
    'ライブラリは離れたときの場所に戻り、再生中の曲にもすぐ新しいタグを書き込め、シークバーが止まったままになることもなくなりました。',
  'tour.v27.also.shareSound':
    '「音声を共有」で再生された曲はそのサウンドを連れてきます。自分のサウンドがあればそれが鳴り、Auto EQ がどちらが鳴っているかを伝えます。',
  'tour.v27.also.presetKept':
    '曲のサウンドが貸しているプリセットを編集すると、次の曲が同じプリセットを求めても編集したまま鳴り続けます。',

  'tour.v27.grid.name': 'グリッドに乗るグラフのシーン',
  'tour.v27.grid.subtitle': 'どの周波数も自分の線の上に',
  'tour.v27.grid.kicker': 'シーン · グリッド',
  'tour.v27.grid.title':
    'あなたの音楽のためのビジュアライザーを、EQ のグリッドに',
  'tour.v27.grid.lead':
    'シーンは音楽のためのビジュアライザーに重きを置くようになりました。波形、スペクトル、バー、ラインが、各周波数をグリッドの線上に、各レベルを dB の目盛りの上に描きます。公開の前に、それが確認されます。',
  'tour.v27.grid.point1':
    'グラフ上のシーン。どの周波数も、グラフが用意したその線の上にあります。',
  'tour.v27.grid.point2':
    'グリッドと目盛り：8 つの音と 3 つのレベルを、シーンが描いた位置に印を付けて表示。',
  'tour.v27.grid.point3':
    '確認で見つかったことを、公開できる前にあなたの言語で伝えます。',
  'tour.v27.grid.open': 'シーンを開く',

  'tour.v27.ideas.name': '目で見るアイデア',
  'tour.v27.ideas.subtitle': '4 つのアナライザーがチャットで動く',
  'tour.v27.ideas.kicker': 'スタジオ · アイデア',
  'tour.v27.ideas.title': '動くところを見てから選べます',
  'tour.v27.ideas.lead':
    'スタジオのチャットにアイデアを頼むと、素材も色も違うアナライザーを 4 つ見せてくれます。指すと音楽に合わせて動きます。作る、似たものを頼む、2 つを混ぜる、どれもできます。',
  'tour.v27.ideas.point1':
    'チャットに描かれる 4 つのアイデア。手持ちのシーンとは似ていません。',
  'tour.v27.ideas.point2':
    'ざっくり頼むと、どちらへ進むかを押すだけの答え付きで尋ねます。',
  'tour.v27.ideas.point3':
    '入力欄の + から、画像、アイデア、またはそのメッセージ用のスキル（LEDメーター、ガラス、ビートごとなど）。',
  'tour.v27.ideas.open': 'シーンを開く',
  'tour.v27.ideas.question': 'どんな見た目にしますか？',

  'tour.v27.favourites.name': 'お気に入り',
  'tour.v27.favourites.subtitle': 'すべてのスタイルとシーンにスター',
  'tour.v27.favourites.kicker': 'シーン · ルック',
  'tour.v27.favourites.title': 'お気に入りのルックを「お気に入り」に',
  'tour.v27.favourites.lead':
    'ルック選択のすべてのスタイルとシーンに、自作のものも含めてスターがあります。スターを付けると「お気に入り」で待っていて、このパソコンに保存されます。',
  'tour.v27.favourites.point1':
    '「すべて」の下の「お気に入り」に、スターを付けたルックが集まります。',
  'tour.v27.favourites.point2':
    'ルックのスター。付けているあいだは光ったままです。',
  'tour.v27.favourites.point3':
    '「新着と更新」はきらめきのアイコンになり、スターの意味はひとつだけになりました。',
  'tour.v27.favourites.open': 'グラフを開く',

  'tour.v27.studio.name': 'もっとシンプルなスタジオ',
  'tour.v27.studio.subtitle': 'グラフのシーンのために',
  'tour.v27.studio.kicker': 'スタジオ',
  'tour.v27.studio.title': 'グラフのための、もっとシンプルなスタジオ',
  'tour.v27.studio.lead':
    '編集モードはなくなりました。AI、「コード」タブ、「調整」が作業を担います。スタジオの AI は音楽のためのビジュアライザーが専門で、頼めばどんなものも作ります。',
  'tour.v27.studio.point1': 'プロジェクトと、その中の今の位置：「3 / 23」。',
  'tour.v27.studio.point2':
    'ステージのプレート。ここから目盛りが開きます。Ctrl+G でステージのグリッドを表示・非表示。',
  'tour.v27.studio.point3':
    'グラフの周波数範囲と傾き。グラフの「表示」メニューと同じ設定です。',
  'tour.v27.studio.open': 'シーンを開く',

  'tour.v27.alsoScenes': '2.7 のその他の新機能',
  'tour.v27.alsoScenes.city':
    'Neon City が端から端まで続く街に戻り、どのビルも自分の帯域に合わせて dB 目盛りの上を動きます。',
  'tour.v27.alsoScenes.colours':
    'スタジオで作る波やバーのシーンは、色の流れを選べます。低音から高音、下から上、または静かから大音量。',
  'tour.v27.alsoScenes.projects':
    '最近使ったプロジェクトが画像付きでスタジオの一覧の先頭に並び、新規は白紙からも始められます。',
  'tour.v27.alsoScenes.slope':
    'シーンは、グラフが描くスペクトル全体を 10 Hz から出力の上限まで聞き、その傾きも聞きます。「表示」メニューの「アナライザーの傾き」が、各シーンの聞くスペクトルを傾けます。',
  'tour.v27.alsoScenes.edges':
    'グラフのシーンが 20 Hz と 20 kHz の先、グラフの端まで届き、傾きをオンにしても線の上に保たれます。空のスタジオチャットは、始めるためのオーディオ表示を提案します。',
  'tour.v27.alsoScenes.editor':
    'スタイルエディターはスタイルが使う設定だけを表示し、スペクトログラムはテクスチャーと画像に対応しました。',
  'tour.v27.alsoScenes.undo':
    '「調整」で「リセット」した直後は、「元に戻す」で AI の作業も含めて元の状態に戻せます。',
  'tour.v27.alsoScenes.wallpapers':
    'デスクトップの壁紙、3D 壁紙、文字の入ったシーンは、新しいアプリ FluidWallpapers に移りました。「シーンをデスクトップに表示しますか？」でそのシーンを向こうで開きます。',
  'tour.v27.alsoScenes.plus':
    'ひとつの Plus 登録とひとつのクレジット残高が、FluidEQ でも FluidWallpapers でも使えます。',
} as const;

export default tour27;
