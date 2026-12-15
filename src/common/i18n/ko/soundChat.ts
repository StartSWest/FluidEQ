/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

const soundChat = {
  'soundChat.title': 'AI로 조율하기',
  'soundChat.label': 'AI로 조율하기 채팅',
  'soundChat.key.working': '작업 중',
  'soundChat.key.waiting': '답변을 기다리는 중',
  'soundChat.key.ready': '들어 볼 것이 있습니다',
  'soundChat.key.hint':
    '곡, 아티스트, 장르를 말하면 음악을 측정해 사운드 프로필을 만듭니다',
  'soundChat.empty.title':
    '원하는 소리를 말해 보세요. Claude가 측정해서 프로필을 만듭니다.',
  'soundChat.empty.body':
    '곡, 아티스트, 장르, 아니면 그냥 말로도 됩니다. “메탈인데 덜 거칠게”처럼요.',
  'soundChat.placeholderFirst': '기준이 될 소리를 말해 보세요…',
  'soundChat.placeholder': '변경을 요청하거나 다른 기준을 말해 보세요',
  'soundChat.missingTitle': 'AI와 채팅하며 소리를 조율하세요',
  'soundChat.fine':
    '어시스턴트에게는 음악에 대한 숫자만 전달됩니다. 대역별 레벨과 라우드니스이며, 오디오는 전달되지 않습니다.',
  'soundChat.draft.playing': '초안 재생 중',
  'soundChat.draft.before': '이전 소리를 듣는 중',
  'soundChat.draft.note':
    '저장되지 않았습니다. 채팅 전의 소리는 한 번만 누르면 돌아옵니다.',
  'soundChat.draft.keep': '유지',
  'soundChat.draft.keepHint': '이 초안을 내 프리셋으로 저장',
  'soundChat.draft.bringBackHint': '채팅 전의 소리로 되돌립니다',
  'soundChat.draft.hearBefore': '이전',
  'soundChat.draft.hearDraft': '초안',
  'soundChat.draft.compare': '비교',
  'soundChat.draft.kept': '{name}(으)로 저장됨',
  'soundChat.draft.keptWhere': '내 프리셋에 있음',
  'soundChat.draft.from': '{name}에서 시작',
  'soundChat.draft.curveOnly':
    'Equalizer APO에서는 시스템 전체에 커브만 들립니다. 필터는 라이브러리 플레이어에서 작동합니다.',
  'soundChat.draft.checked': '{title}(으)로 확인',
  'soundChat.draft.peak': '피크 {value} dBTP',
  'soundChat.draft.crest': '크레스트 {value} dB',
  'soundChat.draft.level': '이전 대비 {value} LU',
  'soundChat.draft.unchecked': '곡으로 확인하지 않음',
  'soundChat.basis.measured': '측정됨 · 내 파일',
  'soundChat.basis.heard': '라이브로 들음',
  'soundChat.basis.notes': 'FluidEQ 노트에서',
  'soundChat.basis.knowledge': '지식에서 · 측정 안 됨',
  'soundChat.measure.loudness': '라우드니스',
  'soundChat.measure.truePeak': '트루 피크',
  'soundChat.measure.crest': '크레스트',
  'soundChat.measure.range': '레인지',
  'soundChat.measure.through': '내 프로필 통과 후 {value}',
  'soundChat.measure.spectrum': '{title}의 스펙트럼',
  'soundChat.measure.legendSong': '곡',
  'soundChat.measure.legendThrough': '내 프로필 통과 후',
  'soundChat.live.title': '재생 중인 소리',
  'soundChat.playingNow': '재생 중인 프로필',
  'soundChat.progress.measuring': '{title} 측정 중',
  'soundChat.progress.listening': '재생 중인 소리를 듣는 중',
  'soundChat.progress.note':
    '소리 없이 측정합니다. 음악은 계속 나오고 결과에 영향을 주지 않습니다.',
  'soundChat.progress.cancel': '취소',
  'soundChat.row.on': '켜짐',
  'soundChat.row.off': '꺼짐',
  'soundChat.row.none': '—',
  'soundChat.row.band': '밴드 {index}',
  'soundChat.row.type.peak': '피크',
  'soundChat.row.type.low_shelf': '로우 셸프',
  'soundChat.row.type.high_shelf': '하이 셸프',
  'soundChat.step.read_sound': '재생 중인 소리를 읽음',
  'soundChat.step.read_soundNow': '재생 중인 소리를 읽는 중',
  'soundChat.step.list_presets': '프리셋을 살펴봄',
  'soundChat.step.list_presetsNow': '프리셋을 살펴보는 중',
  'soundChat.step.read_preset': '프리셋을 읽음',
  'soundChat.step.read_presetNow': '프리셋을 읽는 중',
  'soundChat.step.read_genre_notes': '장르 노트를 읽음',
  'soundChat.step.read_genre_notesNow': '장르 노트를 읽는 중',
  'soundChat.step.find_tracks': '라이브러리를 검색함',
  'soundChat.step.find_tracksNow': '라이브러리를 검색하는 중',
  'soundChat.step.measure_track': '곡을 측정함',
  'soundChat.step.measure_trackNow': '곡을 측정하는 중',
  'soundChat.step.listen_live': '재생 중인 소리를 들음',
  'soundChat.step.listen_liveNow': '재생 중인 소리를 듣는 중',
  'soundChat.step.check_draft': '곡으로 프로필을 확인함',
  'soundChat.step.check_draftNow': '곡으로 프로필을 확인하는 중',
  'soundChat.step.try_draft': '초안을 적용함',
  'soundChat.step.try_draftNow': '초안을 적용하는 중',
  'soundChat.step.try_draftAgain': '초안 조정이 필요해 다시 시도하는 중',
  'soundChat.step.try_draftAgainHint':
    'FluidEQ는 초안을 들려주기 전에 내 음악으로 먼저 확인합니다. 피크가 너무 높거나 음량이 달라지면 조정하도록 돌려보냅니다. 오류가 아닙니다.',
  'soundChat.step.keep_as_preset': '초안을 저장함',
  'soundChat.step.keep_as_presetNow': '초안을 저장하는 중',
  'soundChat.step.bring_back': '소리를 되돌림',
  'soundChat.step.bring_backNow': '소리를 되돌리는 중',
  'soundChat.step.other': '소리를 다듬음',
  'soundChat.step.otherNow': '소리를 다듬는 중',
  'soundChat.ask.web':
    '음반이나 아티스트에 대해 웹에서 읽기 위해서입니다. 찾은 내용은 측정 안 됨으로 표시됩니다.',
  'soundChat.curve.draft':
    '{name}, AI로 조율하기의 초안입니다. 채팅 전의 커브가 뒤에 그려져 있습니다.',
  'soundChat.pin.add': '고정',
  'soundChat.pin.addHint':
    '이 메시지에 기준을 고정합니다. 입력란에 @를 입력해도 같은 목록이 열립니다',
  'soundChat.pin.remove': '{name} 고정 해제',
  'soundChat.pin.use': '“{name}” 고정',
  'soundChat.pin.none': '라이브러리에 일치하는 항목이 없습니다',
  'soundChat.pin.nothingPlaying': '재생 중인 소리가 없습니다',
  'soundChat.pin.library': '라이브러리의 곡',
  'soundChat.pin.libraryHint': '검색해 보세요. 재생 중인 곡이 맨 위에 있습니다',
  'soundChat.pin.playing': '지금 재생 중인 소리',
  'soundChat.pin.playingHint': '어떤 프로그램이든, 재생되는 그대로 고정',
  'soundChat.pin.preset': '프리셋',
  'soundChat.pin.presetHint': 'FluidEQ의 것 또는 내 것',
  'soundChat.pin.genre': '장르',
  'soundChat.pin.genreHint': 'FluidEQ 노트가 있는 장르, 또는 직접 말한 장르',
  'soundChat.pin.artist': '아티스트',
  'soundChat.pin.artistHint': '어떤 이름이든: 먼저 라이브러리, 그다음 웹',
  'soundChat.pin.sound': '사운드',
  'soundChat.pin.soundHint': '원하는 소리에 붙이는 나만의 이름',
  'soundChat.pin.searchLibrary': '라이브러리 검색…',
  'soundChat.pin.searchPreset': '프리셋 검색…',
  'soundChat.pin.searchGenre': '장르 이름…',
  'soundChat.pin.searchArtist': '아티스트 이름…',
  'soundChat.pin.searchSound': '사운드 이름…',
  'soundChat.mode.new': '새 프리셋',
  'soundChat.pin.output': '지금 들리는 출력',
  'soundChat.pin.outputHint': '무엇이 재생되든, 한 곡이 아닙니다',
  'soundChat.draft.listed': '여기서 만든, 아직 저장하지 않은 소리',
  'soundChat.pin.album': '라이브러리의 앨범',
  'soundChat.pin.albumHint': '앨범 전체를 위한 프리셋 하나',
  'soundChat.pin.searchAlbum': '앨범 검색…',
  'soundChat.pin.albumSongs': '{count}곡',
  'soundChat.step.measure_album': '앨범을 측정했습니다',
  'soundChat.step.measure_albumNow': '앨범 측정 중',
  'soundChat.draft.playThis': '이 버전 재생',
  'soundChat.draft.playThisHint':
    '이 버전을 다시 겁니다. 이전, 초안, 저장이 이 버전에 적용됩니다',
  'soundChat.progress.waitingSilent':
    '일시 정지: 재생 중인 소리가 없습니다. 다시 재생하면 듣기를 이어갑니다',
  'soundChat.progress.waitingOther':
    '일시 정지: 다른 곡이 재생 중입니다. “{title}”을(를) 다시 재생하면 듣기를 이어갑니다',
  'soundChat.own.title': '내 AI 사용',
  'soundChat.own.body':
    'FluidEQ의 사운드 도구를 내 AI 어시스턴트에게 엽니다. 이 채팅처럼 소리를 읽고, 곡을 측정하고, 초안을 걸고, 프리셋을 저장합니다. 이 컴퓨터에서만, 내 키로만 접근하며, 음악에 대한 수치만 전달되고 오디오는 전달되지 않습니다.',
  'soundChat.own.bodyOn':
    'FluidEQ가 이 컴퓨터의 AI 어시스턴트에 스스로 추가되었습니다:',
  'soundChat.own.connected':
    '{name} 연결됨',
  'soundChat.own.connectedAnyone':
    '내 AI 연결됨',
  'soundChat.own.since':
    '{time}부터',
  'soundChat.own.connection':
    '연결',
  'soundChat.own.providers':
    '이 컴퓨터의 AI 어시스턴트',
  'soundChat.own.state.connected':
    '연결됨',
  'soundChat.own.state.working':
    '연결 중…',
  'soundChat.own.state.missing':
    '설치되지 않음',
  'soundChat.own.state.off':
    '연결 안 됨',
  'soundChat.own.why.busy':
    '실패: 설정 파일이 사용 중이었습니다',
  'soundChat.own.why.format':
    '실패: 설정 파일에 주석이 있거나 FluidEQ가 다시 쓰지 않는 형식입니다',
  'soundChat.own.why.unreadable':
    '설정 파일을 읽거나 쓸 수 없었습니다',
  'soundChat.own.why.command':
    '실패: 어시스턴트 자체 명령이 처리하지 못했습니다',
  'soundChat.own.retry':
    '다시 시도',
  'soundChat.own.other':
    '다른 AI',
  'soundChat.own.otherHint':
    '직접 추가할 주소와 키',
  'soundChat.own.copyOther':
    '정보 복사',
  'soundChat.own.oldKey':
    '새 키 이전에 열린 AI 세션은 아직 이전 키를 씁니다: 그 AI에서 새 세션을 시작하세요.',
  'soundChat.own.keyHint':
    '이 키는 이 컴퓨터에서 이 도구만 엽니다.',
  'soundChat.own.yourAi':
    '내 AI',
  'soundChat.own.watch':
    '보기',
  'soundChat.own.howTitle': '사용 방법',
  'soundChat.own.step.open': 'AI를 새 대화로 여세요. 이미 열려 있던 대화에서는 FluidEQ가 보이지 않습니다.',
  'soundChat.own.step.openWith':
    'AI 줄의 {open} 버튼으로 새 대화를 여세요. 이미 열려 있던 대화에서는 FluidEQ가 보이지 않습니다.',
  'soundChat.own.step.ask': '원하는 것을 직접 말하세요. 예를 들어:',
  'soundChat.own.step.watch':
    'AI가 하는 일을 여기서 보며 들어 보세요. 그런 다음 {keep} 버튼을 누르거나, 이전 소리로 돌아가려면 {back} 버튼을 누르세요.',
  'soundChat.own.example.concert': 'FluidEQ로 라이브 콘서트처럼 들리게 해 주세요',
  'soundChat.own.example.harsh': '지금 재생 중인 곡을 조정해 주세요: 고음은 덜 날카롭게',
  'soundChat.own.example.metal': '메탈용 프리셋을 만들어 주세요. 단, 덜 거칠게요',
  'soundChat.own.copyExample': '복사',
  'soundChat.own.quoted': '“{text}”',
  'soundChat.own.open': '열기',
  'soundChat.own.openName': '{name} 열기',
  'soundChat.own.openHint': '{name}을(를) 새 대화로 시작합니다',
  'soundChat.own.openFailed': '{name}을(를) 시작하지 못했습니다. 직접 여세요.',
  'soundChat.own.connectedCount': '연결된 AI: {count}',
  'soundChat.own.tuning': '{name} 조정 중…',
  'soundChat.own.lastSeen': '마지막 연결: {name}, {time}',
  'soundChat.own.state.updated': '업데이트됨',
  'soundChat.own.why.edited': '직접 변경됨: FluidEQ는 그대로 둡니다',
  'soundChat.own.update': '업데이트',
  'soundChat.own.live':
    '직접 업데이트할 것은 없습니다. FluidEQ가 모든 연결을 최신으로 유지하며, AI는 다음 새 대화에서 FluidEQ의 최신 도구와 지침을 받습니다.',
  'soundChat.own.copyFor': '내 AI용으로 복사',
  'soundChat.own.copiedFor': '복사됨: AI의 새 대화에 붙여 넣으세요',
  'soundChat.own.copyForHint': '이 요청을 복사해 내 AI의 새 대화에 붙여 넣습니다',
  'soundChat.own.prompt.tools': 'FluidEQ의 사운드 도구(fluideq-sound)로 해 주세요.',
  'soundChat.own.prompt.sound':
    'FluidEQ의 사운드 도구(fluideq-sound)로 내 사운드를 조정해 주세요. 먼저 사운드를 읽고, 그다음 원하는 것을 물어봐 주세요.',
  'soundChat.feed.title':
    '내 AI가 하는 일',
  'soundChat.feed.note':
    'AI가 나에게 쓴 내용은 AI 자신의 창에 남습니다. 여기에서는 FluidEQ에 요청한 것과 그 결과를 봅니다.',
  'soundChat.feed.now':
    '지금',
  'soundChat.feed.someSong':
    '곡',
  'soundChat.feed.someAlbum':
    '앨범',
  'soundChat.feed.somePreset':
    '프리셋',
  'soundChat.feed.curveBands':
    '커브 밴드: {count}',
  'soundChat.feed.curveEmpty':
    '커브 비어 있음',
  'soundChat.feed.rackOff':
    '필터 꺼짐',
  'soundChat.feed.found':
    '찾은 곡: {count}',
  'soundChat.feed.presetsListed':
    '프리셋: {count}',
  'soundChat.feed.curve':
    '초안의 커브 (밴드: {count})',
  'soundChat.feed.why.refused':
    'FluidEQ 자체 확인에서 거부됨: 더 크거나 피크를 넘었습니다. AI가 고칩니다.',
  'soundChat.feed.why.cancelled':
    '취소했습니다.',
  'soundChat.feed.why.unreadable':
    '곡 파일을 열 수 없었습니다.',
  'soundChat.feed.why.other':
    'FluidEQ가 하지 못했습니다.',
  'soundChat.feed.read_sound.done':
    '재생 중인 사운드를 읽었습니다',
  'soundChat.feed.read_sound.doing':
    '재생 중인 사운드를 읽는 중',
  'soundChat.feed.list_presets.done':
    '프리셋 목록을 읽었습니다',
  'soundChat.feed.list_presets.doing':
    '프리셋 목록을 읽는 중',
  'soundChat.feed.read_preset.done':
    '프리셋 {subject}을(를) 읽었습니다',
  'soundChat.feed.read_preset.doing':
    '프리셋 {subject}을(를) 읽는 중',
  'soundChat.feed.read_genre_notes.done':
    '{subject} 노트를 읽었습니다',
  'soundChat.feed.read_genre_notes.doing':
    '{subject} 노트를 읽는 중',
  'soundChat.feed.find_tracks.done':
    '라이브러리에서 “{subject}”을(를) 검색했습니다',
  'soundChat.feed.find_tracks.doing':
    '라이브러리에서 “{subject}”을(를) 검색 중',
  'soundChat.feed.measure_track.done':
    '{subject}을(를) 측정했습니다',
  'soundChat.feed.measure_track.doing':
    '{subject}을(를) 측정 중',
  'soundChat.feed.measure_album.done':
    '앨범 {subject}을(를) 측정했습니다',
  'soundChat.feed.measure_album.doing':
    '앨범 {subject}을(를) 측정 중',
  'soundChat.feed.listen_live.done':
    '재생 중인 소리를 들었습니다',
  'soundChat.feed.listen_live.doing':
    '재생 중인 소리를 듣는 중',
  'soundChat.feed.check_draft.done':
    '{subject}에서 초안을 확인했습니다',
  'soundChat.feed.check_draft.doing':
    '{subject}에서 초안을 확인 중',
  'soundChat.feed.try_draft.done':
    '초안을 적용했습니다: {subject}',
  'soundChat.feed.try_draft.doing':
    '초안을 적용 중: {subject}',
  'soundChat.feed.keep_as_preset.done':
    '프리셋 {subject}을(를) 저장했습니다',
  'soundChat.feed.keep_as_preset.doing':
    '프리셋 {subject}을(를) 저장 중',
  'soundChat.feed.bring_back.done':
    '이전 사운드로 되돌렸습니다',
  'soundChat.feed.bring_back.doing':
    '이전 사운드로 되돌리는 중',
  // The first message, sent by itself when Tune with AI is pressed on a
  // record in the Library.
  'soundChat.start.album':
    '이 앨범에 맞는 프리셋을 조정해 주세요. 측정하고, 스타일을 고려해서, 들어 볼 수 있게 초안을 적용하고 무엇을 바꿨는지 알려 주세요.',
  'soundChat.start.song':
    '이 곡에 맞는 프리셋을 조정해 주세요. 측정하고, 스타일을 고려해서, 들어 볼 수 있게 초안을 적용하고 무엇을 바꿨는지 알려 주세요.',
  // Keep, for the song or the album the conversation tunes.
  'soundChat.draft.keepSong': '이 곡용으로 보관',
  'soundChat.draft.keepAlbum': '이 앨범용으로 보관',
  'soundChat.draft.keepSongHint':
    '이 초안을 이 곡 전용 사운드로 저장합니다. 이 곡이 재생될 때마다 적용되고, 그 뒤에는 내 사운드로 돌아옵니다',
  'soundChat.draft.keepAlbumHint':
    '이 초안을 이 앨범 전용 사운드로 저장합니다. 앨범의 모든 곡에 적용되고, 그 뒤에는 내 사운드로 돌아옵니다',
  'soundChat.draft.asPreset': '프리셋으로',
  'soundChat.draft.keptSong': '{name}이(가) 이제 이 곡과 함께 재생됩니다',
  'soundChat.draft.keptAlbum': '{name}이(가) 이제 이 앨범과 함께 재생됩니다',
  'soundChat.draft.keptElsewhereAlbum':
    '지금은 다른 앨범이 재생 중이라 내 사운드로 들립니다. 이 앨범의 곡이 재생되면 이 사운드가 적용됩니다.',
  'soundChat.draft.keptElsewhereSong':
    '지금은 다른 곡이 재생 중이라 내 사운드로 들립니다. 이 곡이 재생되면 이 사운드가 적용됩니다.',
  'soundChat.draft.yours':
    '직접 바꾼 내용이 들어 있습니다. 보관하면 지금 들리는 그대로 저장되고, 채팅의 버전은 해당 카드에서 다시 재생할 수 있습니다.',
  'soundChat.start.any':
    '이것에 맞춰 내 사운드를 조정해 주세요. 필요한 것을 측정하거나 읽고, 들어 볼 수 있게 초안을 적용한 뒤 무엇을 바꿨는지 알려 주세요.',
  'soundChat.start.again':
    '이것을 다시 조정해 주세요. 지금의 사운드를 읽고, 필요한 것을 측정하고, 새 초안을 적용한 뒤 무엇을 바꿨는지 알려 주세요.',
} as const;

export default soundChat;
