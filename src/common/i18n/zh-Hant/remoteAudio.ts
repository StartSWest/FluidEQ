/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const remoteAudio = {
  'remoteAudio.lag.in': '接收延遲',
  'remoteAudio.lag.out': '傳送延遲',
  'remoteAudio.lag.value': '≈{milliseconds} ms',
  'remoteAudio.lag.hint':
    '各方向的估計延遲：實測網路往返時間的一半，加上接收電腦的播放緩衝、已回報的輸出延遲及已知的 EQ/DSP 延遲。此處無法測量擷取延遲及未回報的硬體延遲。— 表示已關閉、無法使用或正在等待最新資料。不會增加音訊緩衝。',
  'remoteAudio.group.add': '新增電腦',
  'remoteAudio.group.title': '整個群組',
  'remoteAudio.group.mix': '你的混音',
  'remoteAudio.group.thisPC': '這台電腦',
  'remoteAudio.group.receive': '接收',
  'remoteAudio.group.send': '傳送',
  'remoteAudio.group.share': '分享',
  'remoteAudio.group.smooth': '流暢',
  'remoteAudio.group.smoothHint': '適合音樂：永不中斷，約晚半秒播放',
  'remoteAudio.group.options': '{name} 的選項',
  'remoteAudio.group.count.one': '{count} 台電腦',
  'remoteAudio.group.count.few': '{count} 台電腦',
  'remoteAudio.group.count.many': '{count} 台電腦',
  'remoteAudio.group.count.other': '{count} 台電腦',
  'remoteAudio.group.sourceOff': '分享已關閉',
  'remoteAudio.group.offline': '離線',
  'remoteAudio.group.unavailable': '無法使用系統音量',
  'remoteAudio.group.mute': '將這台電腦靜音',
  'remoteAudio.group.unmute': '取消這台電腦的靜音',
  'remoteAudio.group.output': '輸出',
  'remoteAudio.group.hint':
    '連結一台電腦即可加入它的群組。每台電腦會把自己的聲音直接送給其他電腦；你可以在「你的混音」中調整要聽到的內容。',
  'tabs.share': '分享音訊',
  'remoteAudio.title': '在電腦之間分享音訊',
  'remoteAudio.security': '連線屬性',
  'remoteAudio.badge.local': '僅限私人區域網路',
  'remoteAudio.badge.lossless': '無損 Float32 PCM 傳輸',
  'remoteAudio.badge.encrypted': 'AES-256-GCM 加密',
  'remoteAudio.link.thisComputer': '這台電腦',
  'remoteAudio.link.thisHint':
    '把這個代碼貼到另一台電腦，或把那台電腦的代碼貼到這裡，兩種方式都可以。',
  'remoteAudio.link.or': '或',
  'remoteAudio.link.otherComputer': '另一台電腦的代碼',
  'remoteAudio.link.codeLabel': '連線代碼',
  'remoteAudio.link.placeholder': '貼上 FLUIDEQ-LAN-2…',
  'remoteAudio.link.start': '連線',
  'remoteAudio.link.otherHint':
    '兩台電腦會立即播放彼此的聲音。如果只需要單向，之後可以關閉其中一個方向。',
  'remoteAudio.link.once':
    '只需設定一次。無論哪一台重新啟動，已連結的電腦都會再次找到對方。',
  'remoteAudio.link.many':
    '同一個代碼可以連結任意數量的電腦；解除其中一台，其他電腦仍保持連結。',
  'remoteAudio.rule.echoTitle': '雙向傳送，沒有回音',
  'remoteAudio.rule.echo':
    '每台電腦只傳送自己播放的聲音，絕不傳送收到的聲音，因此不會有聲音繞回來。',
  'remoteAudio.rule.eqTitle': 'EQ 在你聆聽的地方套用',
  'remoteAudio.rule.eq':
    '聲音會原封不動地送出，由你聆聽的那台電腦套用一次 EQ、耳機曲線和 DSP。',
  'remoteAudio.rule.steadyTitle': '穩定播放，不隨時間偏移',
  'remoteAudio.rule.steady':
    '約延遲 30 ms，並持續維持這個延遲。兩端時鐘會保持同步，避免斷音或隨時間逐漸偏移。',
  'remoteAudio.linked.cardLabel': '與 {name} 連結',
  'remoteAudio.linked.bothWays': '雙向',
  'remoteAudio.linked.incomingOnly': '僅接收',
  'remoteAudio.linked.outgoingOnly': '僅傳送',
  'remoteAudio.linked.paused': '已暫停',
  'remoteAudio.linked.lossless': '無損',
  'remoteAudio.linked.unlink': '取消連結',
  'remoteAudio.linked.reconnect': '重新連線',
  'remoteAudio.linked.pause': '暫停',
  'remoteAudio.linked.resume': '繼續',
  'remoteAudio.lane.inPaused': '已暫停。在你繼續之前，這裡不會播放任何聲音。',
  'remoteAudio.lane.outPaused': '已暫停。在你繼續之前，不會傳送任何聲音。',
  'remoteAudio.lane.volume': '{name} 的聲音音量',
  'remoteAudio.lane.pausedThere': '{name} 已暫停連線。',
  'remoteAudio.linked.noEcho': '沒有回音：{name} 的聲音絕不會送回給它。',
  'remoteAudio.linked.untouched':
    '兩個方向的聲音都原封不動地送出，每台電腦各自套用自己的 EQ 和 DSP。',
  'remoteAudio.lane.from': '來自 {name}',
  'remoteAudio.lane.to': '至 {name}',
  'remoteAudio.lane.playsHere': '在這裡播放',
  'remoteAudio.lane.yourSound': '你的聲音',
  'remoteAudio.lane.playItHere': '在這裡播放',
  'remoteAudio.lane.sendMySound': '傳送我的聲音',
  'remoteAudio.lane.delay': '延遲',
  'remoteAudio.lane.sent': '已傳送',
  'remoteAudio.lane.received': '已接收',
  'remoteAudio.lane.milliseconds': '{milliseconds} ms',
  'remoteAudio.lane.megabits': '{megabits} Mb/s',
  'remoteAudio.lane.receiving': '正在接收',
  'remoteAudio.lane.paused': '已暫停',
  'remoteAudio.lane.inQuiet': '{name} 上沒有播放任何聲音',
  'remoteAudio.lane.reconnecting': '正在重新連線…',
  'remoteAudio.lane.unreachable': '在這個網路上找不到 {name}',
  'remoteAudio.lane.inOff': '已關閉：這台電腦不播放 {name} 的聲音。',
  'remoteAudio.lane.inNotSent': '{name} 已關閉「傳送我的聲音」。',
  'remoteAudio.lane.inOld':
    '{name} 需要最新的 FluidEQ 才能將其聲音傳送到此處。',
  'remoteAudio.lane.inOneWay':
    '雙向播放需要 Windows，或 Linux 上的 FluidEQ 引擎。',
  'remoteAudio.lane.outQuiet': '這台電腦上沒有播放任何聲音',
  'remoteAudio.lane.outSounding': '這台電腦上正在播放聲音',
  'remoteAudio.lane.outOff': '未傳送。{name} 聽不到這台電腦的聲音。',
  'remoteAudio.lane.outNotPlayed': '{name} 已關閉「在這裡播放」。',
  'remoteAudio.lane.outOld': '{name} 需要最新的 FluidEQ 才能播放此電腦的聲音。',
  'remoteAudio.lane.outOneWay':
    '雙向傳送需要 Windows，或 Linux 上的 FluidEQ 引擎。',
  'remoteAudio.lane.outFailed':
    '無法擷取這台電腦的聲音。請將「傳送我的聲音」關閉再開啟，以重試。',
  'remoteAudio.singlePlayer.title': '一次使用一個播放器',
  'remoteAudio.singlePlayer.body':
    '也適用於已連結的電腦：在任一台開始播放，另一台正在播放的內容就會暫停。',
  'remoteAudio.code.copy': '複製代碼',
  'remoteAudio.code.copied': '已複製',
  'remoteAudio.code.label': '這台電腦的代碼',
  'remoteAudio.status.preparing': '正在準備…',
  'remoteAudio.status.noNetwork': '將這台電腦連上網路即可取得它的代碼。',
  'remoteAudio.status.playbackBlocked': '按「繼續」即可聽到聲音',
  'remoteAudio.resume': '恢復音訊',
  'remoteAudio.retry': '再試一次',
  'remoteAudio.monitor.networkHealthy': '網路暢通',
  'remoteAudio.monitor.networkQueued': '緩衝 {milliseconds} ms',
  'remoteAudio.note.title': '請從小音量開始。',
  'remoteAudio.note.body':
    '兩台電腦同時播放時，音量會疊加。首次連結之前請先調低音量。',
  'remoteAudio.error.lan':
    'FluidEQ 無法開啟該區域連線。請確認兩台電腦位於同一個私人網路，且防火牆允許 FluidEQ。',
  'remoteAudio.error.code':
    '這不是 FluidEQ 代碼，或者是這台電腦自己的代碼。請從另一台電腦的「分享音訊」頁面複製代碼。',
  'remoteAudio.error.capture':
    'FluidEQ 無法擷取該電腦的系統音訊。檢查目前的輸出裝置，然後重試。',
  'remoteAudio.error.playback':
    'FluidEQ 無法啟動無損音訊引擎。重新啟動 FluidEQ 並重試。',
  'remoteAudio.error.connection':
    '加密的音訊連線已中斷。FluidEQ 會持續尋找另一台電腦，等它恢復後會自動重新連線。',
  'remoteAudio.sound.inSong': '附帶歌曲聲音',
  'remoteAudio.sound.inAlbum': '附帶專輯聲音',
  'remoteAudio.sound.outSong': '隨歌曲聲音傳送',
  'remoteAudio.sound.outAlbum': '隨專輯聲音傳送',
  'remoteAudio.sound.playsHere': '在這裡使用',
  'remoteAudio.sound.ownPlays': '正在使用你的',
  'remoteAudio.sound.eqOnly': '僅 EQ',
  'remoteAudio.sound.inHint':
    '它的 Auto EQ 為這首歌使用的聲音。只有當你沒有為這首歌或它的專輯儲存自己的聲音時，才會在這裡使用。',
  'remoteAudio.sound.outHint':
    '你的 Auto EQ 為這首歌使用的聲音會隨歌曲一起傳送，沒有它的電腦也能使用。',
} satisfies Partial<Dictionary>;

export default remoteAudio;
