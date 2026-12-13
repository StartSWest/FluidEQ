/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

const soundChat = {
  'soundChat.title': 'AI で調整',
  'soundChat.label': '「AI で調整」チャット',
  'soundChat.key.working': '作業中',
  'soundChat.key.waiting': 'あなたの返事を待っています',
  'soundChat.key.ready': '聴けるものがあります',
  'soundChat.key.hint':
    '曲、アーティスト、ジャンルを伝えると、音楽を測定してサウンドプロファイルを作ります',
  'soundChat.empty.title':
    '目指す音を伝えてください。Claude が測定してプロファイルを作ります。',
  'soundChat.empty.body':
    '曲、アーティスト、ジャンル、あるいは言葉だけでも。「メタル、でも刺さらない音」など。',
  'soundChat.placeholderFirst': '参考にしたい音を伝える…',
  'soundChat.placeholder': '変更を頼むか、別の参考を伝える',
  'soundChat.missingTitle': 'AI とチャットして音を調整',
  'soundChat.fine':
    'アシスタントに届くのは音楽の数値だけです（帯域ごとのレベルとラウドネス）。音声そのものは送られません。',
  'soundChat.draft.playing': '下書きを再生中',
  'soundChat.draft.before': '以前の音を聴いています',
  'soundChat.draft.note':
    '未保存です。チャット前の音にはワンクリックで戻せます。',
  'soundChat.draft.keep': '残す',
  'soundChat.draft.keepHint': 'この下書きを自分のプリセットとして保存',
  'soundChat.draft.bringBackHint': 'チャット前の音に戻します',
  'soundChat.draft.hearBefore': '以前',
  'soundChat.draft.hearDraft': '下書き',
  'soundChat.draft.compare': '比較',
  'soundChat.draft.kept': '{name} として保存しました',
  'soundChat.draft.keptWhere': 'プリセットに追加',
  'soundChat.draft.from': '{name} から',
  'soundChat.draft.curveOnly':
    'Equalizer APO ではシステム全体で聞こえるのはカーブだけです。フィルターはライブラリのプレーヤーで働きます。',
  'soundChat.draft.checked': '{title} で確認',
  'soundChat.draft.peak': 'ピーク {value} dBTP',
  'soundChat.draft.crest': 'クレスト {value} dB',
  'soundChat.draft.level': '以前との差 {value} LU',
  'soundChat.draft.unchecked': '曲では未確認',
  'soundChat.basis.measured': '測定済み · あなたのファイル',
  'soundChat.basis.heard': 'ライブで聴取',
  'soundChat.basis.notes': 'FluidEQ のノートから',
  'soundChat.basis.knowledge': '知識から · 未測定',
  'soundChat.measure.loudness': 'ラウドネス',
  'soundChat.measure.truePeak': 'トゥルーピーク',
  'soundChat.measure.crest': 'クレスト',
  'soundChat.measure.range': 'レンジ',
  'soundChat.measure.through': 'プロファイル通過後 {value}',
  'soundChat.measure.spectrum': '{title} のスペクトル',
  'soundChat.measure.legendSong': '曲',
  'soundChat.measure.legendThrough': 'プロファイル通過後',
  'soundChat.live.title': '再生中の音',
  'soundChat.playingNow': '再生中のプロファイル',
  'soundChat.progress.measuring': '{title} を測定中',
  'soundChat.progress.listening': '再生中の音を聴いています',
  'soundChat.progress.note':
    '無音で測定中です。音楽はそのまま再生でき、結果には影響しません。',
  'soundChat.progress.cancel': 'キャンセル',
  'soundChat.row.on': 'オン',
  'soundChat.row.off': 'オフ',
  'soundChat.row.none': '—',
  'soundChat.row.band': 'バンド {index}',
  'soundChat.row.type.peak': 'ピーク',
  'soundChat.row.type.low_shelf': 'ローシェルフ',
  'soundChat.row.type.high_shelf': 'ハイシェルフ',
  'soundChat.step.read_sound': '再生中の音を読み取りました',
  'soundChat.step.read_soundNow': '再生中の音を読み取り中',
  'soundChat.step.list_presets': 'プリセットを確認しました',
  'soundChat.step.list_presetsNow': 'プリセットを確認中',
  'soundChat.step.read_preset': 'プリセットを読みました',
  'soundChat.step.read_presetNow': 'プリセットを読み込み中',
  'soundChat.step.read_genre_notes': 'ジャンルのノートを読みました',
  'soundChat.step.read_genre_notesNow': 'ジャンルのノートを読み込み中',
  'soundChat.step.find_tracks': 'ライブラリを検索しました',
  'soundChat.step.find_tracksNow': 'ライブラリを検索中',
  'soundChat.step.measure_track': '曲を測定しました',
  'soundChat.step.measure_trackNow': '曲を測定中',
  'soundChat.step.listen_live': '再生中の音を聴きました',
  'soundChat.step.listen_liveNow': '再生中の音を聴いています',
  'soundChat.step.check_draft': '曲でプロファイルを確認しました',
  'soundChat.step.check_draftNow': '曲でプロファイルを確認中',
  'soundChat.step.try_draft': '下書きを適用しました',
  'soundChat.step.try_draftNow': '下書きを適用中',
  'soundChat.step.try_draftAgain': '下書きの調整が必要：もう一度試しています',
  'soundChat.step.try_draftAgainHint':
    'FluidEQ は下書きを聴く前に、あなたの音楽で毎回確認します。ピークが高すぎたり音量が変わったりするものは調整に戻ります。失敗ではありません。',
  'soundChat.step.keep_as_preset': '下書きを保存しました',
  'soundChat.step.keep_as_presetNow': '下書きを保存中',
  'soundChat.step.bring_back': '元の音に戻しました',
  'soundChat.step.bring_backNow': '元の音に戻しています',
  'soundChat.step.other': '音を調整しました',
  'soundChat.step.otherNow': '音を調整中',
  'soundChat.ask.web':
    '作品やアーティストについてウェブで調べるためです。見つかった内容は「未測定」と表示されます。',
  'soundChat.curve.draft':
    '{name}（「AI で調整」の下書き）。チャット前のカーブを後ろに表示しています。',
  'soundChat.pin.add': 'ピン留め',
  'soundChat.pin.addHint':
    'このメッセージに参考をピン留めします。入力欄で @ を打っても同じ一覧が開きます',
  'soundChat.pin.remove': '{name} を外す',
  'soundChat.pin.use': '「{name}」をピン留め',
  'soundChat.pin.none': 'ライブラリに一致するものがありません',
  'soundChat.pin.nothingPlaying': '再生中の音がありません',
  'soundChat.pin.library': 'ライブラリの曲',
  'soundChat.pin.libraryHint': '検索できます。再生中の曲は一番上に表示',
  'soundChat.pin.playing': '今再生中の音',
  'soundChat.pin.playingHint': 'どのプログラムでも、再生中のままピン留め',
  'soundChat.pin.preset': 'プリセット',
  'soundChat.pin.presetHint': 'FluidEQ のもの、または自分のもの',
  'soundChat.pin.genre': 'ジャンル',
  'soundChat.pin.genreHint': 'FluidEQ にノートがあるもの、または任意の名前',
  'soundChat.pin.artist': 'アーティスト',
  'soundChat.pin.artistHint': '任意の名前：まずライブラリ、次にウェブ',
  'soundChat.pin.sound': 'サウンド',
  'soundChat.pin.soundHint': '目指す音に付ける自分の名前',
  'soundChat.pin.searchLibrary': 'ライブラリを検索…',
  'soundChat.pin.searchPreset': 'プリセットを検索…',
  'soundChat.pin.searchGenre': 'ジャンル名を入力…',
  'soundChat.pin.searchArtist': 'アーティスト名を入力…',
  'soundChat.pin.searchSound': 'サウンドに名前を付ける…',
  'soundChat.mode.new': '新しいプリセット',
  'soundChat.pin.output': '今の出力の音',
  'soundChat.pin.outputHint': '再生中の音すべて。1 曲に限りません',
  'soundChat.draft.listed': 'ここで作成、まだ保存されていません',
  'soundChat.pin.album': 'ライブラリのアルバム',
  'soundChat.pin.albumHint': 'アルバム全体に 1 つのプリセット',
  'soundChat.pin.searchAlbum': 'アルバムを検索…',
  'soundChat.pin.albumSongs': '{count} 曲',
  'soundChat.step.measure_album': 'アルバムを測定しました',
  'soundChat.step.measure_albumNow': 'アルバムを測定中',
  'soundChat.draft.playThis': 'これを再生',
  'soundChat.draft.playThisHint':
    'このバージョンをもう一度かけます。「前」「下書き」「保存」はこれに対して働きます',
  'soundChat.progress.waitingSilent':
    '一時停止：何も再生されていません。もう一度再生すると聴き取りを続けます',
  'soundChat.progress.waitingOther':
    '一時停止：別の曲が再生されています。「{title}」をもう一度再生すると聴き取りを続けます',
  'soundChat.own.title': '自分の AI を使う',
  'soundChat.own.body':
    'FluidEQ のサウンドツールを自分の AI アシスタントに開きます。このチャットと同じように、音を読み取り、曲を測定し、下書きをかけ、プリセットを保存します。このコンピューター上だけで、あなたのキーが必要です。届くのは音楽に関する数値だけで、音声は届きません。',
  'soundChat.own.paste':
    'これを自分の AI とのチャットに貼り付けてください。ツールの用途と接続方法が書かれています。接続が済んだら新しいセッションを始めてください。',
  // The first message, sent by itself when Tune with AI is pressed on a
  // record in the Library.
  'soundChat.start.album':
    'このアルバム用のプリセットを調整してください。測定し、スタイルを考慮して、試聴できる下書きを適用し、何を変えたか教えてください。',
  'soundChat.start.song':
    'この曲用のプリセットを調整してください。測定し、スタイルを考慮して、試聴できる下書きを適用し、何を変えたか教えてください。',
  // Keep, for the song or the album the conversation tunes.
  'soundChat.draft.keepSong': 'この曲用に保存',
  'soundChat.draft.keepAlbum': 'このアルバム用に保存',
  'soundChat.draft.keepSongHint':
    'この下書きをこの曲専用のサウンドとして保存します。この曲の再生中だけ適用され、その後は元のサウンドに戻ります',
  'soundChat.draft.keepAlbumHint':
    'この下書きをこのアルバム専用のサウンドとして保存します。アルバムの全曲で適用され、その後は元のサウンドに戻ります',
  'soundChat.draft.asPreset': 'プリセットとして',
  'soundChat.draft.keptSong': '{name} はこの曲で再生されます',
  'soundChat.draft.keptAlbum': '{name} はこのアルバムで再生されます',
  'soundChat.draft.keptElsewhereAlbum':
    '今は別のアルバムが流れているので、あなた自身のサウンドで再生しています。このアルバムの曲が流れると、このサウンドになります。',
  'soundChat.draft.keptElsewhereSong':
    '今は別の曲が流れているので、あなた自身のサウンドで再生しています。この曲が流れると、このサウンドになります。',
  'soundChat.draft.yours':
    'ご自身の変更が加わっています。保存すると今聞こえているとおりに保存され、チャットの版はそのカードからもう一度再生できます。',
  'soundChat.start.any':
    'これに合わせてサウンドを調整してください。必要なものを測定または読み取り、試聴できる下書きを適用して、何を変えたか教えてください。',
  'soundChat.start.again':
    'もう一度調整してください。今のサウンドを読み取り、必要なものを測定して、新しい下書きを適用し、何を変えたか教えてください。',
} as const;

export default soundChat;
