/* FluidEQ — GPL-3.0-or-later */
import { Dictionary } from '../en';

const remoteAudio: Partial<Dictionary> = {
  'remoteAudio.lag.in': '受信遅延',
  'remoteAudio.lag.out': '送信遅延',
  'remoteAudio.lag.value': '≈{milliseconds} ms',
  'remoteAudio.lag.hint':
    '各方向の推定遅延：実測したネットワーク往復時間の半分に、受信側の再生バッファー、報告された出力遅延、既知のEQ/DSP遅延を加算。キャプチャーや未報告の機器遅延はここでは測定できません。— はオフ、測定不可、または最新データ待ちです。音声バッファーは追加しません。',
  'remoteAudio.group.add': 'コンピューターを追加',
  'remoteAudio.group.title': 'グループ全体',
  'remoteAudio.group.mix': '自分のミックス',
  'remoteAudio.group.thisPC': 'このPC',
  'remoteAudio.group.receive': '受信',
  'remoteAudio.group.send': '送信',
  'remoteAudio.group.share': '共有',
  'remoteAudio.group.smooth': 'なめらか',
  'remoteAudio.group.smoothHint': '音楽向け：途切れず、約0.5秒遅れて再生します',
  'remoteAudio.group.options': '{name} のオプション',
  'remoteAudio.group.count.one': '{count} 台のコンピューター',
  'remoteAudio.group.count.few': '{count} 台のコンピューター',
  'remoteAudio.group.count.many': '{count} 台のコンピューター',
  'remoteAudio.group.count.other': '{count} 台のコンピューター',
  'remoteAudio.group.sourceOff': '共有はオフです',
  'remoteAudio.group.offline': 'オフライン',
  'remoteAudio.group.unavailable': 'システム音量を利用できません',
  'remoteAudio.group.mute': 'このPCをミュート',
  'remoteAudio.group.unmute': 'このPCのミュートを解除',
  'remoteAudio.group.output': '出力',
  'remoteAudio.group.hint':
    'コンピューターを接続してグループに参加します。各コンピューターは自分の音声を他のコンピューターに直接送信します。聞く音量は自分のミックスで調整できます。',
  'tabs.share': '音声を共有',
  'remoteAudio.title': 'コンピューター間で音声を共有',
  'remoteAudio.security': '接続の特性',
  'remoteAudio.badge.local': 'プライベート LAN のみ',
  'remoteAudio.badge.lossless': 'ロスレス Float32 PCM 伝送',
  'remoteAudio.badge.encrypted': 'AES-256-GCM 暗号化',
  'remoteAudio.link.thisComputer': 'このコンピューター',
  'remoteAudio.link.thisHint':
    'このコードをもう一方のコンピューターに貼り付けるか、そのコンピューターのコードをここに貼り付けます。どちらでも構いません。',
  'remoteAudio.link.or': 'または',
  'remoteAudio.link.otherComputer': 'もう一方のコンピューターのコード',
  'remoteAudio.link.codeLabel': '接続コード',
  'remoteAudio.link.placeholder': 'FLUIDEQ-LAN-2… を貼り付け',
  'remoteAudio.link.start': 'リンク',
  'remoteAudio.link.otherHint':
    '2 台はすぐに互いの音を再生します。片方向だけにしたい場合は、あとで一方をオフにしてください。',
  'remoteAudio.link.once':
    '一度だけで済みます。リンクしたコンピューターは、どちらが再起動しても自動でまたつながります。',
  'remoteAudio.link.many':
    '同じコードで何台のコンピューターでもリンクでき、1台のリンクを解除しても他はリンクされたままです。',
  'remoteAudio.rule.echoTitle': '双方向、エコーなし',
  'remoteAudio.rule.echo':
    '各コンピューターは自分で再生している音だけを送り、受け取っている音は送らないので、何も戻ってきません。',
  'remoteAudio.rule.eqTitle': '聴く場所で EQ',
  'remoteAudio.rule.eq':
    '音は手を加えずに送られます。聴いているコンピューターが EQ・ヘッドホンカーブ・DSP を 1 回だけかけます。',
  'remoteAudio.rule.steadyTitle': '安定、ずれなし',
  'remoteAudio.rule.steady':
    '遅れは約 30 ms で一定です。2 台のクロックを揃えるので、音切れも、じわじわとしたずれもありません。',
  'remoteAudio.linked.cardLabel': '{name} とのリンク',
  'remoteAudio.linked.bothWays': '双方向',
  'remoteAudio.linked.incomingOnly': '受信のみ',
  'remoteAudio.linked.outgoingOnly': '送信のみ',
  'remoteAudio.linked.paused': '一時停止',
  'remoteAudio.linked.lossless': 'ロスレス',
  'remoteAudio.linked.unlink': 'リンク解除',
  'remoteAudio.linked.reconnect': '再接続',
  'remoteAudio.linked.pause': '一時停止',
  'remoteAudio.linked.resume': '再開',
  'remoteAudio.lane.inPaused':
    '一時停止中。再開するまでここでは何も再生されません。',
  'remoteAudio.lane.outPaused': '一時停止中。再開するまで何も送信されません。',
  'remoteAudio.lane.volume': '{name} の音の音量',
  'remoteAudio.lane.pausedThere': '{name} がリンクを一時停止しました。',
  'remoteAudio.linked.noEcho':
    'エコーなし：{name} の音が送り返されることはありません。',
  'remoteAudio.linked.untouched':
    '双方向とも手を加えずに送られ、それぞれのコンピューターが自分の EQ と DSP をかけます。',
  'remoteAudio.lane.from': '{name} から',
  'remoteAudio.lane.to': '{name} へ',
  'remoteAudio.lane.playsHere': 'ここで再生',
  'remoteAudio.lane.yourSound': 'あなたの音',
  'remoteAudio.lane.playItHere': 'ここで再生する',
  'remoteAudio.lane.sendMySound': '自分の音を送る',
  'remoteAudio.lane.delay': '遅延',
  'remoteAudio.lane.sent': '送信',
  'remoteAudio.lane.received': '受信',
  'remoteAudio.lane.milliseconds': '{milliseconds} ms',
  'remoteAudio.lane.megabits': '{megabits} Mb/s',
  'remoteAudio.lane.receiving': '受信中',
  'remoteAudio.lane.paused': '一時停止',
  'remoteAudio.lane.inQuiet': '{name} では何も再生されていません',
  'remoteAudio.lane.reconnecting': '再接続しています…',
  'remoteAudio.lane.unreachable': 'このネットワークに {name} が見つかりません',
  'remoteAudio.lane.inOff':
    'オフ：{name} の音はこのコンピューターでは再生されません。',
  'remoteAudio.lane.inNotSent': '{name} は「自分の音を送る」がオフです。',
  'remoteAudio.lane.inOld':
    '{name} がここへ音を送るには、最新の FluidEQ が必要です。',
  'remoteAudio.lane.inOneWay':
    '双方向の再生には Windows、または Linux の FluidEQ Engine が必要です。',
  'remoteAudio.lane.outQuiet': 'このコンピューターでは何も再生されていません',
  'remoteAudio.lane.outSounding': 'このコンピューターで音が再生されています',
  'remoteAudio.lane.outOff':
    '送信していません。{name} にはこのコンピューターの音は聞こえません。',
  'remoteAudio.lane.outNotPlayed': '{name} は「ここで再生する」がオフです。',
  'remoteAudio.lane.outOld':
    '{name} がこのコンピューターの音を再生するには、最新の FluidEQ が必要です。',
  'remoteAudio.lane.outOneWay':
    '双方向の送信には Windows、または Linux の FluidEQ Engine が必要です。',
  'remoteAudio.lane.outFailed':
    'このコンピューターの音をキャプチャできませんでした。「自分の音を送る」をオフにしてからオンにし直してください。',
  'remoteAudio.singlePlayer.title': '再生はひとつだけ',
  'remoteAudio.singlePlayer.body':
    'はリンクしたコンピューターにも及びます。片方で再生を始めると、もう片方で再生中のものが一時停止します。',
  'remoteAudio.code.copy': 'コードをコピー',
  'remoteAudio.code.copied': 'コピー済み',
  'remoteAudio.code.label': 'このコンピューターのコード',
  'remoteAudio.status.preparing': '準備中…',
  'remoteAudio.status.noNetwork':
    'コードを表示するには、このコンピューターをネットワークに接続してください。',
  'remoteAudio.status.playbackBlocked':
    '音声を聴くには「音声を再開」を押してください',
  'remoteAudio.resume': '音声を再開',
  'remoteAudio.retry': '再試行',
  'remoteAudio.monitor.networkHealthy': 'ネットワーク良好',
  'remoteAudio.monitor.networkQueued': '{milliseconds} ms 待機中',
  'remoteAudio.note.title': '小さい音量から始めてください。',
  'remoteAudio.note.body':
    '2 台が同時に鳴ると音量が重なります。最初のリンクの前に音量を下げてください。',
  'remoteAudio.error.lan':
    'ローカル接続を開始できませんでした。両方のコンピューターが同じプライベートネットワークにあり、ファイアウォールで FluidEQ が許可されていることを確認してください。',
  'remoteAudio.error.code':
    'FluidEQ のコードではないか、このコンピューター自身のコードです。もう一方のコンピューターの「音声を共有」ページからコードをコピーしてください。',
  'remoteAudio.error.capture':
    'このコンピューターのシステム音声をキャプチャできませんでした。現在の出力デバイスを確認して、もう一度お試しください。',
  'remoteAudio.error.playback':
    'ロスレス音声エンジンを開始できませんでした。FluidEQ を再起動して、もう一度お試しください。',
  'remoteAudio.error.connection':
    '暗号化された音声接続が途切れました。FluidEQ はもう一方のコンピューターを探し続け、戻ってきたら自動で再接続します。',
  'remoteAudio.sound.inSong': '曲のサウンド付き',
  'remoteAudio.sound.inAlbum': 'アルバムのサウンド付き',
  'remoteAudio.sound.outSong': '曲のサウンド付きで送信',
  'remoteAudio.sound.outAlbum': 'アルバムのサウンド付きで送信',
  'remoteAudio.sound.playsHere': 'ここで使用中',
  'remoteAudio.sound.ownPlays': 'あなたのサウンドを使用中',
  'remoteAudio.sound.eqOnly': 'EQ のみ',
  'remoteAudio.sound.inHint':
    '相手のオート EQ がこの曲に使うサウンドです。この曲やアルバムに自分のサウンドを保存していない場合だけ、ここで使われます。',
  'remoteAudio.sound.outHint':
    'あなたのオート EQ がこの曲に使うサウンドが曲と一緒に送られるので、それを持たないコンピューターでも使えます。',
};

export default remoteAudio;
