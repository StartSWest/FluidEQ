/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import type en from '../en/appProcesses';

const appProcesses: Record<keyof typeof en, string> = {
  'app.processes.menu': 'プロセス…',
  'app.processes.eyebrow': 'プロセス',
  'app.processes.hint':
    'これらはすべて同じプログラムなので、Windows はどれもアプリ名で表示します。ここでは各プロセスが FluidEQ のために実際に何をしているかを示します。',
  'app.processes.hintSplit':
    '分かれているのは意図的です。画面、描画、音がそれぞれ独立して動くので、ウィンドウが忙しくても音楽は止まらず、どこか一つの不具合が全体を巻き込むこともありません。',
  'app.processes.process': 'プロセス',
  'app.processes.pid': 'PID',
  'app.processes.memory': 'メモリ',
  'app.processes.cpu': 'CPU',
  'app.processes.thisWindow': 'このウィンドウ',
  'app.processes.unmeasured': 'ダッシュはまだ計測されていない値です。',
  'app.processes.scene':
    '{place}：{name}、1 フレーム {ms} ms・{fps} fps、{drawn} で描いて {shown} に表示',
  'app.processes.sceneRate':
    '{place}：{name}、{fps} fps、{drawn} で描いて {shown} に表示',
  'app.processes.place.graph': 'グラフのシーン',
  'app.processes.place.studio': 'スタジオのステージ',
  'app.processes.name.window': '画面',
  'app.processes.what.window':
    'いま見ているウィンドウです。カーブ、ライブラリ、プレーヤー、すべての操作部。ウィンドウごとに 1 プロセスなので、重い再描画が音を止めることはありません。シーンはこの中の専用スレッドで動くので、重いシーンでも操作部は止まりません。',
  'app.processes.name.core': 'アプリ本体',
  'app.processes.what.core':
    'ウィンドウを持たない部分です。設定を保持し、オーディオデバイスとシステムのイコライザーとやり取りし、更新を確認し、この一覧のほかのプロセスを起動します。',
  'app.processes.name.engine': 'オーディオエンジン (C++)',
  'app.processes.what.engine':
    'FluidEQ 自前のエンジンです。再生するものをデコードし、そのままイコライザーを適用します。別のプログラムなので、Windows はほかとは離れた場所に表示します。',
  'app.processes.name.graphics': 'グラフィックス',
  'app.processes.what.graphics':
    '画面上のすべてをグラフィックスカードで描きます。スペクトラム、カーブ、あらゆるアニメーション、そしてシーン。何かが動いていれば動作します。ここではモデルは動きません。',
  'app.processes.name.shareCapture': '音声のキャプチャ',
  'app.processes.what.shareCapture':
    'この PC で鳴っている音をイコライザーの前でキャプチャし、「音声を共有」タブ、2 つめの出力、スマート補正に渡します。これらのどれかを使っている間だけ動作します。',
  'app.processes.name.sharePlayback': '共有された音声の再生',
  'app.processes.what.sharePlayback':
    '別の FluidEQ がこの PC に共有している音を再生し、音声キャプチャを起動します。これにより、この PC が送る音にその音が戻って混ざることはありません。これらのどれかを使っている間だけ動作します。',
  'app.processes.name.volume': 'システムの音量',
  'app.processes.what.volume':
    'FluidEQ の音量スライダーのために Windows の音量とミュートを追い、スライダーを動かすと音量を設定します。スライダーが画面にある間だけ動作します。',
  'app.processes.name.games': 'ゲームの検出',
  'app.processes.what.games':
    'どのプログラムが前面にあるかを FluidEQ に伝え、ゲームに切り替えたその瞬間にゲーム専用の音にします。ゲームに専用の音が設定されているときか、「ゲームプリセット」ページを開いているときだけ動作します。',
  'app.processes.name.gameCard': 'ゲームの通知',
  'app.processes.what.gameCard':
    'ゲームを起動するとその音が有効になったことを、閉じると音楽用の音に戻ったことを知らせる、デスクトップ上の通知です。数秒表示され、自動で閉じます。',
  'app.processes.name.awayCard': '見えないときの確認',
  'app.processes.what.awayCard':
    '動画やカラオケの曲を再生中に FluidEQ が見えなくなったとき、再生を続けるか、停止してメモリを解放するかを尋ねる、デスクトップ上の通知です。答えるかウィンドウを戻すまで表示されます。',
  'app.processes.name.ornaments': 'ウィンドウの飾り',
  'app.processes.what.ornaments':
    'ウィンドウのテーマがウィンドウの外側に飾るライトや絵です。',
  'app.processes.name.trayMenu': 'トレイのメニュー',
  'app.processes.what.trayMenu':
    'タスクバーの通知領域にある FluidEQ アイコンのメニューです。ポインターがアイコンの上にある間、またはメニューが開いている間だけ存在し、その後は消えます。',
  'app.processes.name.outputs': '出力の監視',
  'app.processes.what.outputs':
    '出力の接続・取り外し・変更を Windows が知らせるのを受け取り、ウィンドウが隠れていても FluidEQ がその出力のプロファイルに切り替わるようにします。FluidEQ が動いている間は動作します。',
  'app.processes.name.soundCore': 'サウンドコア',
  'app.processes.what.soundCore':
    'FluidEQ が動いている間、ウィンドウの状態にかかわらず、オーディオエンジンが設定したサウンドを適用し続けるようにします。FluidEQ がサウンドを外さずに終了した場合は、すべての出力からサウンドを外します。FluidEQ が動いている間は動作します。',
  'app.processes.name.mediaWatch': 'ほかのアプリのメディア',
  'app.processes.what.mediaWatch':
    'Spotify やブラウザー、ほかのプレーヤーが再生しているものを読み取り、プレーヤー バーで表示・操作できるようにします。FluidEQ が必要としなくなると終了します。',
  'app.processes.name.models': 'カラオケモデル',
  'app.processes.what.models':
    '曲をカラオケ用に準備するとき、声を音楽から分離し、歌の音程を追います。初めて必要になったときに起動し、別に動くので、モデルが失敗してもアプリは巻き込まれません。',
  'app.processes.name.libraryScan': 'ライブラリのスキャン',
  'app.processes.what.libraryScan':
    'ライブラリが音楽フォルダーをスキャンする間、タグ、長さ、カバーアートを読み取ります。スキャンのたびに起動し、終わると閉じます。',
  'app.processes.name.sound': 'ブラウザーの音',
  'app.processes.what.sound':
    'Chromium 自身の音声で、「オンラインメディア」タブやページが鳴らす音に使われます。あなたの音楽はここを通りません。',
  'app.processes.name.network': 'ネットワーク',
  'app.processes.what.network':
    '更新の確認、ジャケット画像、「オンラインメディア」タブが読み込むすべて。この一覧のほかのプロセスはネットワークに触れません。',
  'app.processes.name.devices': 'デバイス一覧',
  'app.processes.what.devices':
    'アプリが Windows にオーディオデバイスの一覧を求めると Chromium が起動します。同じ問い合わせがビデオデバイスも列挙するためです。カメラを開くことも、何かを録画することもありません。',
  'app.processes.name.page': 'ウェブページ',
  'app.processes.what.page':
    '「オンラインメディア」タブで開いているページです。画面とは別の、独自のプロセスで動きます。',
  'app.processes.name.systemEngine': 'FluidEQ エンジン (Windows オーディオ)',
  'app.processes.what.systemEngine':
    'Windows 自身のオーディオサービスの中で動くイコライザーで、聞こえるすべての音に適用されます。このサービスはサウンドカードのエフェクトと共有されているため、メモリと CPU は表示しますが合計には加えません。',
  'app.processes.name.meter': 'プロセスメーター',
  'app.processes.what.meter':
    'この一覧の数値をタスク マネージャーと同じ方法で計測するので、合計が正しくなります。この一覧を開いている間だけ動作します。',
  'app.processes.name.lighting': 'ダイナミック ライティング',
  'app.processes.what.lighting':
    'シーンの色を Windows Dynamic Lighting 対応デバイスに渡します。ライティングがオンのときか、そのページを開いているときだけ動作します。',
  'app.processes.name.helper': '補助サービス',
  'app.processes.what.helper':
    '必要に応じて起動する Chromium のサービスです。FluidEQ が名前を指定して求めることはありません。',
  'app.processes.gpu': 'GPU',
  'app.processes.gpuMemory': 'GPU メモリ',
  'app.processes.io': 'I/O',
  'app.processes.memoryHelp':
    '各プロセスが単独で使う RAM。タスク マネージャーの「メモリ」列と同じです。複数のプロセスが共有するメモリは、どちらの値にも含まれません。',
  'app.processes.cpuHelp':
    '直近 2 秒間に PC のすべてのプロセッサのうち使った割合。タスク マネージャーの「詳細」タブと同じ数え方です。',
  'app.processes.gpuHelp':
    '直近 2 秒間で最も忙しいグラフィックス エンジンの使用率。タスク マネージャーの GPU 列と同じです。下はそのエンジンの種類。FluidEQ は隠れている間や最小化中は何も描かないため、タスク マネージャーを上に重ねるとその列は 0% になります。',
  'app.processes.gpuMemoryHelp':
    'グラフィックス カード自身のメモリ。下はカードが PC の RAM から借りている分。',
  'app.processes.ioHelp':
    '1 秒ごとのすべての読み書き。ファイルだけでなく、画面が描画をグラフィックスに渡すような FluidEQ のプロセス同士の受け渡しも含み、その分は両方で 1 回ずつ数えます。タスク マネージャーの「ディスク」列にあるディスクだけの値は、Windows が管理者として実行されたプログラムにしか渡しません。',
  'app.processes.megabytes': '{value} MB',
  'app.processes.megabytesPerSecond': '{value} MB/s',
  'app.processes.gpuShared': '共有 +{value} MB',
  'app.processes.started':
    'このプロセスが起動した次のプロセスもここに含みます: {names}',
  'app.processes.totalLabel': 'FluidEQ の合計',
  'app.processes.totalWhat':
    '上の行すべて。ただし他のプログラムと共有する Windows のオーディオ サービスは除きます。ブラウザーなど、FluidEQ が開くだけのプログラムは FluidEQ ではないため表示されません。',
  'app.processes.resize':
    'ドラッグして{column}の幅を変更。ダブルクリックで元の幅に戻ります。',
  'app.processes.counted': 'それぞれの値が数えるもの',
  'app.processes.ended': '終了',
  'app.processes.noScene': '再生中のシーンはありません。',
  'app.processes.sharedTag': '合計に含めない',
  'app.processes.name.crashReporter': 'クラッシュ レポーター',
  'app.processes.what.crashReporter':
    'Chromium のクラッシュ レポーター。ほとんど何も使わずに待機し、これらのプロセスのどれかがクラッシュしたときだけレポートを書きます。',
  'app.processes.name.chatRelay': 'Studio チャットの中継 (開発用)',
  'app.processes.what.chatRelay':
    '開発版が再起動する間も Studio のチャットを動かし続けます。インストールされた FluidEQ にはありません。',
  'app.processes.name.studioChat': 'Studio チャット',
  'app.processes.what.studioChat':
    'Studio のチャットのために動くあなた自身の Claude Code。そのチャットのために実行するプログラムもすべてこの行に含みます。',
};

export default appProcesses;
