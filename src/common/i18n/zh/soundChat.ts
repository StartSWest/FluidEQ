/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

const soundChat = {
  'soundChat.title': '用 AI 调音',
  'soundChat.label': '“用 AI 调音”聊天',
  'soundChat.key.working': '正在处理',
  'soundChat.key.waiting': '等待你的回答',
  'soundChat.key.ready': '有内容可以试听',
  'soundChat.key.hint':
    '说出一首歌、一位艺人或一种流派：会测量你的音乐并为它创建声音配置',
  'soundChat.empty.title': '说出你想要的声音。Claude 会测量并创建你的配置。',
  'soundChat.empty.body':
    '一首歌、一位艺人、一种流派，或者只是几个词：“金属，但别那么刺耳”。',
  'soundChat.placeholderFirst': '说出一个参考…',
  'soundChat.placeholder': '提出修改，或说出另一个参考',
  'soundChat.missingTitle': '与你的 AI 聊天来调校声音',
  'soundChat.fine':
    '助手只会收到关于你音乐的数字：各频段电平和响度。绝不会收到音频。',
  'soundChat.draft.playing': '正在播放草稿',
  'soundChat.draft.before': '正在听你之前的声音',
  'soundChat.draft.note': '尚未保存。一键即可回到聊天之前的声音。',
  'soundChat.draft.keep': '保留',
  'soundChat.draft.keepHint': '将此草稿保存为你自己的预设',
  'soundChat.draft.bringBackHint': '恢复到聊天之前的声音',
  'soundChat.draft.hearBefore': '之前',
  'soundChat.draft.hearDraft': '草稿',
  'soundChat.draft.compare': '比较',
  'soundChat.draft.kept': '已保存为 {name}',
  'soundChat.draft.keptWhere': '在你的预设中',
  'soundChat.draft.from': '基于 {name}',
  'soundChat.draft.curveOnly':
    '使用 Equalizer APO 时，整个系统只能听到曲线。滤波器在媒体库播放器中生效。',
  'soundChat.draft.checked': '已用 {title} 检查',
  'soundChat.draft.peak': '峰值 {value} dBTP',
  'soundChat.draft.crest': '峰值因数 {value} dB',
  'soundChat.draft.level': '相对之前 {value} LU',
  'soundChat.draft.unchecked': '未用歌曲检查',
  'soundChat.basis.measured': '已测量 · 你的文件',
  'soundChat.basis.heard': '现场聆听',
  'soundChat.basis.notes': '来自 FluidEQ 的笔记',
  'soundChat.basis.knowledge': '来自知识 · 未测量',
  'soundChat.measure.loudness': '响度',
  'soundChat.measure.truePeak': '真峰值',
  'soundChat.measure.crest': '峰值因数',
  'soundChat.measure.range': '范围',
  'soundChat.measure.through': '经过你的配置 {value}',
  'soundChat.measure.spectrum': '{title} 的频谱',
  'soundChat.measure.legendSong': '歌曲',
  'soundChat.measure.legendThrough': '经过你的配置',
  'soundChat.live.title': '正在播放的声音',
  'soundChat.playingNow': '正在播放的配置',
  'soundChat.progress.measuring': '正在测量 {title}',
  'soundChat.progress.listening': '正在聆听播放的声音',
  'soundChat.progress.note': '静音测量。你的音乐照常播放，不会影响结果。',
  'soundChat.progress.cancel': '取消',
  'soundChat.row.on': '开启',
  'soundChat.row.off': '已关闭',
  'soundChat.row.none': '—',
  'soundChat.row.band': '频段 {index}',
  'soundChat.row.type.peak': '峰值',
  'soundChat.row.type.low_shelf': '低架',
  'soundChat.row.type.high_shelf': '高架',
  'soundChat.step.read_sound': '读取了正在播放的声音',
  'soundChat.step.read_soundNow': '正在读取播放的声音',
  'soundChat.step.list_presets': '查看了预设',
  'soundChat.step.list_presetsNow': '正在查看预设',
  'soundChat.step.read_preset': '读取了一个预设',
  'soundChat.step.read_presetNow': '正在读取预设',
  'soundChat.step.read_genre_notes': '读取了流派笔记',
  'soundChat.step.read_genre_notesNow': '正在读取流派笔记',
  'soundChat.step.find_tracks': '搜索了你的媒体库',
  'soundChat.step.find_tracksNow': '正在搜索你的媒体库',
  'soundChat.step.measure_track': '测量了一首歌',
  'soundChat.step.measure_trackNow': '正在测量一首歌',
  'soundChat.step.listen_live': '聆听了正在播放的声音',
  'soundChat.step.listen_liveNow': '正在聆听播放的声音',
  'soundChat.step.check_draft': '用一首歌检查了配置',
  'soundChat.step.check_draftNow': '正在用一首歌检查配置',
  'soundChat.step.try_draft': '应用了草稿',
  'soundChat.step.try_draftNow': '正在应用草稿',
  'soundChat.step.try_draftAgain': '草稿需要调整：正在重试',
  'soundChat.step.try_draftAgainHint':
    '每个草稿在你听到之前，FluidEQ 都会先用你的音乐检查。峰值过高或音量变化的会退回调整。这不是出错。',
  'soundChat.step.keep_as_preset': '保存了草稿',
  'soundChat.step.keep_as_presetNow': '正在保存草稿',
  'soundChat.step.bring_back': '恢复了你的声音',
  'soundChat.step.bring_backNow': '正在恢复你的声音',
  'soundChat.step.other': '调整了声音',
  'soundChat.step.otherNow': '正在调整声音',
  'soundChat.ask.web':
    '用于在网上查阅唱片或艺人的资料。查到的内容会标为未测量。',
  'soundChat.curve.draft':
    '{name}，来自“用 AI 调音”的草稿。聊天之前的曲线画在它后面。',
  'soundChat.pin.add': '固定',
  'soundChat.pin.addHint':
    '为这条消息固定一个参考。在输入框中输入 @ 会打开同一个列表',
  'soundChat.pin.remove': '取消固定 {name}',
  'soundChat.pin.use': '固定“{name}”',
  'soundChat.pin.none': '你的媒体库中没有匹配项',
  'soundChat.pin.nothingPlaying': '没有正在播放的声音',
  'soundChat.pin.library': '媒体库中的一首歌',
  'soundChat.pin.libraryHint': '可以搜索；正在播放的在最上面',
  'soundChat.pin.playing': '正在播放的声音',
  'soundChat.pin.playingHint': '任何程序，按播放的样子固定',
  'soundChat.pin.preset': '一个预设',
  'soundChat.pin.presetHint': 'FluidEQ 的或你自己的',
  'soundChat.pin.genre': '一种流派',
  'soundChat.pin.genreHint': 'FluidEQ 有笔记的，或你说出的任何流派',
  'soundChat.pin.artist': '一位艺人',
  'soundChat.pin.artistHint': '任何名字：先查你的媒体库，再查网络',
  'soundChat.pin.sound': '一种声音',
  'soundChat.pin.soundHint': '你给想要的声音起的名字',
  'soundChat.pin.searchLibrary': '搜索你的媒体库…',
  'soundChat.pin.searchPreset': '搜索预设…',
  'soundChat.pin.searchGenre': '说出一种流派…',
  'soundChat.pin.searchArtist': '说出一位艺人…',
  'soundChat.pin.searchSound': '给声音起个名字…',
  'soundChat.mode.new': '新建预设',
  'soundChat.pin.output': '当前的输出声音',
  'soundChat.pin.outputHint': '无论播放什么，不限于一首歌',
  'soundChat.draft.listed': '在这里制作，尚未保留',
  'soundChat.pin.album': '媒体库中的一张专辑',
  'soundChat.pin.albumHint': '为整张专辑做一个预设',
  'soundChat.pin.searchAlbum': '搜索你的专辑…',
  'soundChat.pin.albumSongs': '{count} 首歌',
  'soundChat.step.measure_album': '已测量一张专辑',
  'soundChat.step.measure_albumNow': '正在测量专辑',
  'soundChat.draft.playThis': '播放这一版',
  'soundChat.draft.playThisHint':
    '重新用上这一版；“之前”“草稿”“保留”随后都作用于它',
  'soundChat.progress.waitingSilent':
    '已暂停：没有声音在播放。重新播放后会继续聆听',
  'soundChat.progress.waitingOther':
    '已暂停：正在播放另一首歌。重新播放“{title}”后会继续聆听',
  'soundChat.own.title': '使用你自己的 AI',
  'soundChat.own.body':
    '把 FluidEQ 的声音工具开放给你自己的 AI 助手：它会像这个聊天一样读取你的声音、测量你的歌曲、应用草稿并保留预设。仅限这台电脑，并需要你的密钥；传递的只有关于音乐的数值，绝不是音频。',
  'soundChat.own.paste':
    '把这段内容粘贴到与你的 AI 的对话中。它说明了这些工具的用途和连接方法；连接完成后请开始新的会话。',
  // The first message, sent by itself when Tune with AI is pressed on a
  // record in the Library.
  'soundChat.start.album':
    '为这张专辑调一个预设。先测量它，考虑它的风格，放上一个草稿让我听，并告诉我你改了什么。',
  'soundChat.start.song':
    '为这首歌调一个预设。先测量它，考虑它的风格，放上一个草稿让我听，并告诉我你改了什么。',
  // Keep, for the song or the album the conversation tunes.
  'soundChat.draft.keepSong': '为这首歌保留',
  'soundChat.draft.keepAlbum': '为这张专辑保留',
  'soundChat.draft.keepSongHint':
    '把这个草稿存为这首歌自己的声音：这首歌播放时就用它，之后恢复你自己的声音',
  'soundChat.draft.keepAlbumHint':
    '把这个草稿存为这张专辑自己的声音：专辑里每首歌都用它，之后恢复你自己的声音',
  'soundChat.draft.asPreset': '存为预设',
  'soundChat.draft.keptSong': '{name} 现在随这首歌播放',
  'soundChat.draft.keptAlbum': '{name} 现在随这张专辑播放',
  'soundChat.draft.keptElsewhereAlbum':
    '现在播放的是另一张专辑，所以你听到的是自己的声音。播放这张专辑的歌曲时，就会用这个声音。',
  'soundChat.draft.keptElsewhereSong':
    '现在播放的是另一首歌，所以你听到的是自己的声音。播放这首歌时，就会用这个声音。',
  'soundChat.draft.yours':
    '包含你自己的改动。保留会按你听到的样子保存；对话的版本可从它的卡片再次播放。',
  'soundChat.start.any':
    '按这个来调我的声音。测量或读取你需要的内容，放上一个草稿让我听，并告诉我你改了什么。',
  'soundChat.start.again':
    '把这个再调一次。读取现在的声音，测量你需要的内容，放上一个新草稿，并告诉我你改了什么。',
} as const;

export default soundChat;
