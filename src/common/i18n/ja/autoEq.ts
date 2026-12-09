/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** Auto EQ on the EQ page: its button, its panel, Manage, and the note that
 * took the Output panel’s old switch’s place. */
export default {
  'autoEq.title': 'オート EQ',
  'autoEq.aria': 'オート EQ：曲ごとのサウンドを決める機能',
  'autoEq.chip.title': '再生中：{sound}。オート EQ を開く',
  'autoEq.chip.song': '曲 · {preset}',
  'autoEq.restore': '{preset} に戻す',
  'autoEq.now.albumSound': 'アルバムのサウンド：{preset}',
  'autoEq.now.songSound': 'この曲のサウンド：{preset}',
  'autoEq.now.playingNow': '再生中：{preset}',
  'autoEq.chip.changedAlbum':
    '手動で変更しました。アルバムのサウンドは {preset}',
  'autoEq.chip.changedSong': '手動で変更しました。この曲のサウンドは {preset}',
  'autoEq.chip.open': 'オート EQ を開く',
  'autoEq.tagline': '曲ごとのサウンドを自動で選びます',
  'autoEq.state.measuring': '測定中',
  'autoEq.state.song': '曲',
  'autoEq.state.album': 'アルバム',
  'autoEq.state.yours': 'あなたの音',
  'autoEq.aside':
    'ゲームが独自のサウンドを再生しているため、曲とアルバムのサウンドは待機します。終わると戻ります。',
  'autoEq.now.nothing': '再生していません',
  'autoEq.now.yours': 'あなたのサウンド',
  'autoEq.now.yoursWhy':
    'この曲には何も保存されていません。あなたのサウンドを、残したままの状態で再生します。',
  'autoEq.now.song': 'この曲のサウンド',
  'autoEq.now.songWhy': 'この曲を再生するたびに戻ってきます。',
  'autoEq.now.album': '{album} のサウンド',
  'autoEq.now.albumUnnamed': 'アルバムのサウンド',
  'autoEq.now.albumWhy': 'ライブラリでアルバム全体に設定されています。',
  'autoEq.now.showPreset': '{preset} をプリセットタブで表示',
  'autoEq.songs.title': '曲のサウンド',
  'autoEq.songs.hint':
    'サウンドを保存した曲はそれで再生されます。変更は保存するまでその曲だけに残ります。ほかの曲はあなたのサウンドで再生されます。',
  'autoEq.songs.nothing': '曲を再生すると、そのサウンドを保存できます',
  'autoEq.songs.saved': 'この曲用に保存済み',
  'autoEq.songs.none': 'この曲には何も保存されていません',
  'autoEq.songs.save': 'この曲用に保存',
  'autoEq.songs.forget': '消去',
  'autoEq.button.save': '保存',
  'autoEq.state.changed': '変更あり',
  'autoEq.songs.changed': '変更あり・未保存',
  'autoEq.songs.saveChanges': '変更を保存',
  'autoEq.button.saveFor': '再生中のサウンドを「{title}」に保存',
  'autoEq.button.saved': '保存済み',
  'autoEq.holds.preset': 'プリセット',
  'autoEq.holds.eq': 'あなたのEQ',
  'autoEq.holds.curves': 'カーブ',
  'autoEq.holds.bands': '{count}バンド',
  'autoEq.holds.bandsOne': '1バンド',
  'autoEq.holds.flat': 'フラット',
  'autoEq.holds.none': 'なし',
  'autoEq.holds.curve': '{preset}のカーブ',
  'autoEq.holds.correction': 'ヘッドホン補正は出力に残ります',
  'autoEq.albums.title': 'アルバムのサウンド',
  'autoEq.albums.hint':
    'ライブラリのみ。アルバムのすべての曲がこのサウンドで再生されます。独自のプリセットがある曲は除きます。',
  'autoEq.albums.nothing':
    'アルバムのサウンドは、ライブラリのアルバムのページで設定します',
  'autoEq.albums.libraryOnly':
    'ライブラリのみ：ほかのプレーヤーには適用されません',
  'autoEq.albums.set': '{album}：{preset}',
  'autoEq.albums.none': 'このアルバムにはサウンドが設定されていません',
  'autoEq.smart.title': 'スマート補正',
  'autoEq.smart.hint':
    '曲ごとにソースから測定し、その補正を曲ごとに保存します。どのプリセットにも上乗せされます。',
  'autoEq.smart.waiting': '曲を待っています',
  'autoEq.smart.onceHint': '再生中の音を 1 回測定して、すぐに適用',
  'autoEq.smart.once': '1 回測定',
  'autoEq.smart.phase.listening': '聴取中',
  'autoEq.smart.phase.settling': '安定待ち',
  'autoEq.smart.phase.held': 'この曲で確定',
  'autoEq.smart.phase.paused': '一時停止中',
  'autoEq.smart.heard': '{seconds} 秒',
  'autoEq.smart.note.listening':
    'この曲の補正が確定するまで、今の音のまま再生されます。',
  'autoEq.smart.note.waitingOn':
    '{ranges}を待っています。この曲の補正が確定するまで、今の音のまま再生されます。',
  'autoEq.smart.note.listeningLive': '聴きながら補正が少しずつ加わります。',
  'autoEq.smart.note.waitingOnLive':
    '{ranges}を待っています。聴きながら補正が少しずつ加わります。',
  'autoEq.smart.note.settling':
    '書き込む前に、カーブが動かなくなったか確認しています。',
  'autoEq.smart.note.held': '測定は終了しました。次の曲で再び聴取します。',
  'autoEq.smart.note.heldMissing':
    'この録音にないため、そのままにしました：{ranges}。測定は終了しました。',
  'autoEq.smart.note.heldShort':
    '補正するには録音が少なすぎるため、音はそのままです。',
  'autoEq.smart.again': 'もう一度測定',
  'autoEq.smart.againHint': 'この曲をもう一度聴いて補正を置き換えます',
  'autoEq.savedCount': '保存済み：{songs} · {albums}',
  'autoEq.manage': '管理',
  'autoEq.manage.title': '保存したサウンド',
  'autoEq.manage.back': 'オート EQ に戻る',
  'autoEq.manage.songs': '曲',
  'autoEq.manage.albums': 'アルバム',
  'autoEq.manage.search': '保存したサウンドを検索',
  'autoEq.manage.wholeSound': '{preset}（トーンと EQ を含む）',
  'autoEq.manage.forget': '消去',
  'autoEq.manage.others': 'ほかのプレーヤーの曲：{count}',
  'autoEq.manage.othersHint':
    'Spotify、YouTube、ブラウザー。曲名は保存されません。',
  'autoEq.manage.empty': 'まだ何も保存されていません',
  'autoEq.manage.noMatch': '一致するものがありません',
  'autoEq.manage.resetKeeps':
    '「すべての設定をリセット」してもこれらは残ります。削除できるのは「消去」だけです。',
  'autoEq.manage.forgetAll': 'すべて消去',
  'autoEq.manage.forgetAllConfirm': 'すべて完全に消去',
  'autoEq.moved.title': '曲ごとのサウンドはオート EQ に移りました',
  'autoEq.moved.body':
    '「曲ごとのサウンドを記憶」は EQ ページのオート EQ に移りました。保存した {count} 曲もそのまま引き継がれています。',
  'autoEq.moved.bodyOne':
    '「曲ごとのサウンドを記憶」は EQ ページのオート EQ に移りました。保存した曲もそのまま引き継がれています。',
  'autoEq.moved.open': 'オート EQ を開く',
  'autoEq.moved.dismiss': 'OK',
  'autoEq.eqs.title': '保存したEQ',
  'autoEq.eqs.saveThis': 'このEQを保存',
  'autoEq.eqs.empty': 'まだ何も保存されていません',
  'autoEq.eqs.name': '名前',
  'autoEq.eqs.defaultName': 'マイEQ {count}',
  'autoEq.eqs.keepPreset': 'プリセットも一緒に保存',
  'autoEq.eqs.anyPreset': 'どのプリセットの上でも鳴ります',
  'autoEq.eqs.stays': 'ヘッドホン補正とスマート補正はそのまま残ります。',
  'autoEq.eqs.cancel': 'キャンセル',
  'autoEq.eqs.save': '保存',
  'autoEq.eqs.saveFailed': '保存できませんでした。もう一度お試しください。',
  'autoEq.eqs.update': '更新',
  'autoEq.eqs.updateWithLive': '再生中の音で更新',
  'autoEq.eqs.playing': '再生中',
  'autoEq.eqs.more': '{name} のその他の操作',
  'autoEq.eqs.renameLabel': '{name} の新しい名前',
  'autoEq.eqs.deleteAsk': '{name} を削除しますか？',
  'autoEq.eqs.deleteKeeps':
    '{what} が使っています。それぞれがそのサウンドを自分のものとして残します。',
  'autoEq.eqs.usedBy': '{what} で使用',
  'autoEq.eqs.use': '保存したEQを使う',
  'autoEq.eqs.saveNew': '新しいEQとして保存…',
  'autoEq.eqs.manageAll': '保存したEQを管理…',
  'autoEq.eqs.search': '保存したEQを検索',
  'autoEq.eqs.load': '読み込む',
  'autoEq.eqs.reload': '読み込み直す',
  'autoEq.eqs.loadNamed': '{name} を読み込む',
  'autoEq.eqs.reloadNamed': '{name} を保存時の状態で読み込み直す',
  'autoEq.eqs.saveChangesNamed': '「{name}」に変更を保存',
  'autoEq.eqs.usedByWhat': '{what} が使用中',
  'autoEq.eqs.savedNamed': '「{name}」は保存済み',
  'autoEq.eqs.undo': '元に戻す',
  'autoEq.eqs.undoNamed': '「{name}」の保存を元に戻す',
  'autoEq.eqs.replaceAsk': '「{name}」を再生中の音で置き換えますか？',
  'autoEq.eqs.replaceReach':
    '{what} が使用中です。新しいサウンドで再生されます。',
  'autoEq.eqs.replace': '置き換える',
  'autoEq.songs.follows': '{name} に従う',
  'autoEq.state.linked': '共有',
  'autoEq.chip.linked': '共有 · {preset}',
  'autoEq.chip.changedLinked':
    '手動で変更されました。この曲は {preset} と一緒に届きました',
  'autoEq.now.linked': '{name} のサウンド',
  'autoEq.now.linkedSound': '{name} のサウンド：{preset}',
  'autoEq.now.linkedWhy':
    '{name} から曲と一緒に届き、その曲の再生中だけ使われます。',
  'autoEq.now.linkedOther':
    '{name} からこの曲の別のサウンドが届きました。あなたのサウンドが使われています。',
  'autoEq.songs.linked':
    '{name} のサウンドが使われています。保存すると残せます。',
};
