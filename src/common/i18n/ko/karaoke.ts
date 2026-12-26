/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const karaoke = {
  'karaoke.fullscreen.enter': '전체 화면으로 전환',
  'karaoke.fullscreen.exit': '전체 화면 종료',
  'karaoke.fullscreen.hideHeader': 'FluidEQ 헤더 숨기기',
  'karaoke.fullscreen.showHeader': 'FluidEQ 헤더 표시',
  'karaoke.fullscreen.pinBar': '재생 바 고정',
  'karaoke.fullscreen.unpinBar': '재생 바 자동 숨기기',
  'karaoke.actions': '노래방 작업',
  'karaoke.empty.title': '무대가 준비되었습니다',
  'karaoke.empty.body':
    '오디오 파일을 열거나 폴더 전체를 추가하세요. 가사 파일도 함께 넣을 수 있습니다. FluidEQ가 이름이 같은 파일을 연결하여 재생목록을 만듭니다.',
  'karaoke.import.open': '노래 열기',
  'karaoke.import.addFiles': '파일 추가',
  'karaoke.import.folder': '폴더 추가',
  'karaoke.import.clear': '지우기',
  'karaoke.import.loading': '노래 준비 중…',
  'karaoke.import.formats':
    '오디오: MP3, WAV, OGG, Opus, FLAC, M4A 또는 AAC · 가사: LRC, eLRC 또는 UltraStar TXT · 표지 아트 및 비디오도 추가',
  'karaoke.import.drop': '여기에 노래, 가사 또는 폴더를 드롭하세요.',
  'karaoke.error.missingAudio': '그 가사 파일과 함께 오디오 파일도 추가하세요.',
  'karaoke.error.ambiguous':
    '여러 가지로 짝지을 수 있습니다. 오디오 파일 하나와, 원하면 가사 파일 하나를 선택하세요.',
  'karaoke.error.unsupported':
    '노래방에서 지원하는 오디오나 가사 파일이 없습니다. 커버 이미지와 비디오는 노래와 함께 있어야 합니다.',
  'karaoke.error.read': '선택한 파일을 FluidEQ가 읽을 수 없었습니다.',
  'karaoke.error.playback':
    '이 Chromium 빌드에서는 해당 오디오 파일이나 코덱을 재생할 수 없습니다.',
  'karaoke.warning.lyrics': '해석할 수 없습니다.',
  'karaoke.warning.lyricsEmpty': '비어 있습니다.',
  'karaoke.warning.lyricsMissingTiming':
    'FluidEQ가 읽을 수 있는 타이밍이 없습니다.',
  'karaoke.warning.lyricsMissingBpm':
    'UltraStar 파일에 필요한 BPM이 선언되어 있지 않습니다.',
  'karaoke.warning.lyricsInvalidBpm': '선언된 BPM 값을 사용할 수 없습니다.',
  'karaoke.warning.lyricsMalformedNote':
    'FluidEQ가 읽을 수 없는 음표 줄이 있습니다.',
  'karaoke.warning.lyricsUnsupportedVariant':
    '듀엣처럼 FluidEQ가 아직 지원하지 않는 노래방 형식을 사용합니다.',
  'karaoke.warning.lyricsAtLine': '{line}번째 줄.',
  'karaoke.warning.lyricsAudioIntact':
    '오디오는 싱크 가사 없이 계속 사용할 수 있습니다.',
  'karaoke.warning.setAside':
    'FluidEQ가 아직 이 형식의 노래방 파일을 읽을 수 없어 제외했습니다: {formats}.',
  'karaoke.warning.unpairedLyrics':
    '이 가사 파일과 맞는 오디오 파일이 없어 사용하지 않았습니다: {files}.',
  'karaoke.warning.ambiguousLyrics':
    '같은 노래에 맞는 가사 파일이 두 개라서 둘 다 사용하지 않았습니다: {files}.',
  'karaoke.warning.andMore': '외 {count}개',
  'karaoke.countdown.sing': '노래하기',
  'karaoke.stage.videoUnsupported':
    '{format} 비디오는 여기에서 재생할 수 없습니다',
  'karaoke.stage.videoFailed': '{format} 비디오는 여기서 디코딩할 수 없습니다.',
  'karaoke.stage.showGraph': '그래프의 장면이나 스타일을 배경으로 사용',
  'karaoke.stage.hideGraph': '장면 배경 끄기',
  'karaoke.stage.noArt': '이 노래에는 커버 아트가 없습니다.',
  'karaoke.stage.show': '무대에 표시할 내용',
  'karaoke.stage.pitch': '음정',
  'karaoke.stage.chords': '코드',
  'karaoke.stage.none': '없음',
  'karaoke.stage.background': '배경',
  'karaoke.stage.scene': '장면',
  'karaoke.stage.art': '커버',
  'karaoke.stage.video': '비디오',
  'karaoke.stage.noVideo': '이 노래에는 비디오가 없습니다',
  'karaoke.maker.openIn': '제작 도구에서 열기',
  'karaoke.playlist.songs': '노래',
  'karaoke.playlist.search': '노래 검색',
  'karaoke.playlist.add': '노래 추가',
  'karaoke.playlist.noMatch': '“{query}”와 일치하는 노래가 없습니다',
  'karaoke.playlist.title': '재생목록',
  'karaoke.playlist.groupFolders': '폴더별로 그룹화',
  'karaoke.playlist.looseFiles': '폴더 밖의 파일',
  'karaoke.playlist.resize': '재생목록과 무대 크기 조절',
  'karaoke.playlist.collapse': '재생목록 접기',
  'karaoke.playlist.expand': '재생목록 펼치기',
  'karaoke.playlist.select': '{title} 선택',
  'karaoke.playlist.moveUp': '{title} 위로 이동',
  'karaoke.playlist.moveDown': '{title} 아래로 이동',
  'karaoke.playlist.remove': '{title} 제거',
  'karaoke.lyrics.none':
    '싱크 가사가 선택되지 않았습니다. 재생과 실시간 튜너는 그대로 작동합니다.',
  'karaoke.lyrics.line': '가사 {number}번째 줄',
  'karaoke.lyrics.follow': '가사 따라가기',
  'karaoke.lyrics.textSize': '가사 글자 크기',
  'karaoke.transport.title': '노래방 재생 컨트롤',
  'karaoke.transport.play': '재생',
  'karaoke.transport.pause': '일시 정지',
  'karaoke.transport.spaceShortcut': '{action} · 스페이스바',
  'karaoke.transport.seek': '노래 위치',
  'karaoke.transport.vocalLevel': '가이드 보컬',
  'karaoke.transport.vocalOff': '반주만',
  'karaoke.transport.vocalFull': '원본',
  'karaoke.transport.mixSettings': '믹스 설정',
  'karaoke.mic.title': '마이크',
  'karaoke.mic.settings': '마이크 설정',
  'karaoke.mic.off': '끔',
  'karaoke.mic.hint':
    '입력을 선택하세요. FluidEQ는 마이크를 켤 때만 마이크 액세스를 요청합니다.',
  'karaoke.mic.select': '마이크 입력',
  'karaoke.mic.default': '시스템 기본값',
  'karaoke.mic.unnamed': '마이크 {number}',
  'karaoke.mic.turnOn': '마이크 켜기',
  'karaoke.mic.turnOff': '마이크 끄기',
  'karaoke.mic.requesting': '연결 중…',
  'karaoke.mic.live': '실시간',
  'karaoke.mic.denied': '권한이 거부되었습니다',
  'karaoke.mic.unavailable': '마이크 없음',
  'karaoke.mic.disconnected': '연결이 끊김',
  'karaoke.mic.error': '시작할 수 없습니다.',
  'karaoke.mic.level': '마이크 입력 레벨',
  'karaoke.mic.levelValue': '마이크 입력 레벨: {percent}%',
  'karaoke.mic.privacy':
    '이 컴퓨터에서 레벨과 음정만 분석합니다. FluidEQ는 마이크 소리를 녹음하거나 스피커로 내보내지 않습니다.',
  'karaoke.mic.volume': '마이크 볼륨',
  'karaoke.mic.volumeValue': '마이크 볼륨: {percent}%',
  'karaoke.pitch.title': '음정 레인',
  'karaoke.pitch.resize': '음정 레인 크기 조절',
  'karaoke.pitch.micOff': '마이크를 켜면 내 음정이 보입니다.',
  'karaoke.pitch.toneVolume': '멜로디 음 볼륨',
  'karaoke.pitch.scrubHint':
    '왼쪽이나 오른쪽으로 드래그하면 노래 안에서 이동합니다. 놓으면 일시정지 상태로 멈춥니다.',
  'karaoke.pitch.waveCanvas': '노래의 음표 위에 그려지는 실시간 노래 음정 곡선',
  'karaoke.practice.go': '시작',
  'karaoke.practice.ready': '다시 노래할 준비를 하세요',
  'karaoke.countIn.ready': '준비하세요. ‘시작’ 다음에 노래가 나옵니다',
  'karaoke.pitch.canvas': '실시간 마이크 음정과 목표 음표 레인',
  'karaoke.pitch.loading': '음정 분석을 시작하는 중…',
  'karaoke.pitch.unavailable':
    '음정을 분석할 수 없습니다. 마이크 레벨은 그대로 작동합니다.',
  'karaoke.pitch.noSignal': '마이크에 대고 노래하면 음정이 그려집니다.',
  'karaoke.chords.aria': '반주 트랙에서 추정한 기타 코드',
  'karaoke.chords.analyzing': '코드를 찾는 중… {percent}%',
  'karaoke.chords.none': '뚜렷한 코드를 찾지 못했습니다',
  'karaoke.chords.confidence': '오디오 추정 신뢰도: {percent}%',
  'karaoke.maker.openTitle': '이 노래방 만들기 또는 편집',
  'karaoke.maker.dialog': '노래방 제작 도구',
  'karaoke.maker.eyebrow': 'FLUIDEQ 노래방 메이커',
  'karaoke.maker.close': '제작 도구 닫기',
  'karaoke.maker.exitBusy':
    '로컬 모델이 아직 실행 중입니다. 편집기를 나가기 전에 취소하거나 끝날 때까지 기다리세요.',
  'karaoke.maker.songTitle': '노래 제목',
  'karaoke.maker.untitled': '제목 없는 노래방',
  'karaoke.maker.undo': '실행 취소',
  'karaoke.maker.redo': '다시 실행',
  'karaoke.maker.apply': '플레이어에서 사용',
  'karaoke.maker.applyHint':
    '편집한 내용을 플레이어에서 사용합니다. 원래 노래방 파일은 바뀌지 않으며, 내보내기를 하면 새 파일이 만들어집니다.',
  'karaoke.maker.lyrics': '가사',
  'karaoke.maker.toolsEdit': '편집 도구',
  'karaoke.maker.lyricsTiming': '가사 타이밍',
  'karaoke.maker.timingAll': '노래 전체',
  'karaoke.maker.timingFromWord': '선택한 단어부터',
  'karaoke.maker.timingAllHint':
    '타이밍이 있는 모든 단어와 멜로디 음표를 함께 옮깁니다.',
  'karaoke.maker.timingFromWordHint':
    '“{word}”와 그 뒤의 모든 것을 옮깁니다. 앞쪽 타이밍은 그대로 고정됩니다.',
  'karaoke.maker.earlier': '모든 가사를 앞으로 이동',
  'karaoke.maker.later': '모든 가사를 뒤로 이동',
  'karaoke.maker.openProject': '노래방 가져오기',
  'karaoke.maker.projectLoaded':
    '프로젝트를 불러왔습니다. 지금 오디오는 그대로 연결되어 있습니다.',
  'karaoke.maker.karaokeImported':
    '노래방 타이밍을 가져왔습니다. 지금 오디오는 그대로 연결되어 있습니다.',
  'karaoke.maker.recordLines': '줄 시작 시점 기록',
  'karaoke.maker.syncLinesFromHere': '여기부터 줄 맞추기',
  'karaoke.maker.markLine': '줄 시작 표시',
  'karaoke.maker.markLineEnd': '줄 끝 표시',
  'karaoke.maker.capturePressStart': '1단계 · 시작에서 Enter를 누르세요',
  'karaoke.maker.captureReplaceStart':
    '다음 가사 준비됨 · Enter를 누르면 시작 시점이 바뀝니다',
  'karaoke.maker.captureStartSaved':
    '시작 {time} 저장됨 · 끝에서 Enter를 누르세요',
  'karaoke.maker.captureAutomaticStart':
    '자동 시작 {time} · 끝에서 Enter를 누르세요',
  'karaoke.maker.captureStartPoint': '시작',
  'karaoke.maker.captureEndPoint': '끝',
  'karaoke.maker.captureGuideTitle': '줄 타이밍',
  'karaoke.maker.captureSetupTitle': '가사 타이밍을 기록할 준비가 되셨나요?',
  'karaoke.maker.captureSetupBody':
    '노래를 들으면서 줄이 시작되면 Enter를 누르세요. 원하면 새 단어마다 Tab을 누르고, 줄이 끝나면 다시 Enter를 누르세요. 이렇게 하면 길게 끄는 마지막 단어도 길이가 그대로 남습니다.',
  'karaoke.maker.captureStartRecording': '기록 시작',
  'karaoke.maker.captureMoveGuide':
    '드래그하면 이 안내가 이동합니다. 두 번 클릭하면 위치가 초기화됩니다.',
  'karaoke.maker.selectionPanel': '선택 도구',
  'karaoke.maker.selectionMoveGuide':
    '드래그하면 선택 도구가 이동합니다. 두 번 클릭하면 위치가 초기화됩니다.',
  'karaoke.maker.dismissSelection': '선택 도구 닫기',
  'karaoke.maker.captureCountdownReady': '첫 번째 줄을 준비하세요',
  'karaoke.maker.captureGuideNext': '다음 줄',
  'karaoke.maker.captureGuideAudio': '오디오 2초 이동 · Shift: 1초',
  'karaoke.maker.captureGuideLyrics': '가사 줄 선택',
  'karaoke.maker.captureGuidePlayback': '재생 또는 일시중지',
  'karaoke.maker.captureGuideWords': '다음 단어 표시',
  'karaoke.maker.captureGuideUndo': '마지막 표시 취소',
  'karaoke.maker.stopRecording': '기록 중지',
  'karaoke.maker.markNextWord': '다음 단어',
  'karaoke.maker.ignoreLine': '줄 무시',
  'karaoke.maker.lineTimingComplete':
    '줄 타이밍을 모두 기록했습니다. 확인한 뒤 플레이어에서 사용할 수 있습니다.',
  'karaoke.maker.panView': '손 도구 · 타임라인 이동',
  'karaoke.maker.panHint':
    '손 도구: 캔버스 아무 곳이나 드래그하면 편집하지 않고 노래 안에서 이동합니다.',
  'karaoke.maker.scrubHint':
    '재생 위치를 드래그하면 소리 없이 이동합니다. 가사 위에서는 FluidEQ가 아주 짧은 소리만 들려 줍니다.',
  'karaoke.maker.addNote': '음표',
  'karaoke.maker.selectNotes': '음표 선택',
  'karaoke.maker.paintNotes': '음표 그리기',
  'karaoke.maker.selectNotesHint':
    '음표 둘레로 드래그해 상자로 선택하세요. 선택한 음표 중 하나를 드래그하면 모두 함께 움직입니다. 가사 음절을 Ctrl+클릭하면 선택한 음표가 그 음절에 연결됩니다.',
  'karaoke.maker.paintNotesHint':
    '음정 그리드 위를 드래그하면 음표가 그려집니다. 그리기 도구는 켜진 상태로 남으므로 여러 개를 이어서 그릴 수 있습니다.',
  'karaoke.maker.notesSelected': '개 음표 선택됨',
  'karaoke.maker.copyNotes': '선택한 음표 복사',
  'karaoke.maker.pasteNotes': '재생 위치에 음표 붙여넣기',
  'karaoke.maker.notePasted': '재생 위치에 음표를 붙여넣었습니다.',
  'karaoke.maker.notesPasted': '재생 위치에 음표 {count}개를 붙여넣었습니다.',
  'karaoke.maker.detachNotes': '가사에서 분리',
  'karaoke.maker.noteAttachHelp':
    'Ctrl을 누른 채 선택한 음표를 단어나 음절 위로 끌면 연결됩니다. 연결된 음표는 그 가사의 타이밍을 따르며, 분리할 때까지 고정됩니다.',
  'karaoke.maker.noteCopyHelp':
    'Ctrl+C는 선택한 음표를 복사하고, Ctrl+V는 첫 음표가 재생 위치에 오도록 붙여넣습니다.',
  'karaoke.maker.attachedTo': '“{word}”에 연결됨',
  'karaoke.maker.noteUnattached': '가사에 연결되지 않음',
  'karaoke.maker.splitWordSyllables': '단어를 음절로 나누기',
  'karaoke.maker.syllableEditorEyebrow': '음절 편집기',
  'karaoke.maker.syllableEditorTitle': '“{word}” 나누기',
  'karaoke.maker.syllableEditorHint':
    '글자 사이를 클릭하면 음절 경계를 추가하거나 제거합니다.',
  'karaoke.maker.syllableSplitPoint': '“{text}” 뒤에서 나누기 전환',
  'karaoke.maker.syllableEditorPreview': '나눈 음절',
  'karaoke.maker.applySyllableSplit': '음절 나누기 적용',
  'karaoke.maker.hearNote': '음표 듣기',
  'karaoke.maker.split': '나누기',
  'karaoke.maker.delete': '삭제',
  'karaoke.maker.advanced': '복구 도구',
  'karaoke.maker.prepared': '이 노래방에는 이미 싱크 가사와 멜로디가 있습니다.',
  'karaoke.maker.repairLyrics': '가사 타이밍 다시 감지',
  'karaoke.maker.repairMelody': '멜로디 음표 다시 감지',
  'karaoke.maker.rebuildKaraoke': '가사와 멜로디 다시 만들기',
  'karaoke.maker.vocalStem': '보컬만 있는 트랙 불러오기',
  'karaoke.maker.groupVoice': '목소리와 음악',
  'karaoke.maker.stemsTitle': '분리된 트랙',
  'karaoke.maker.stemBacking': '반주 트랙',
  'karaoke.maker.stemSaveAs': '{name}을(를) 다른 이름으로 저장',
  'karaoke.maker.stemSaveFormat': '{name}을(를) {format}(으)로 저장',
  'karaoke.maker.stemMp3Encoding': 'MP3 인코딩 중…',
  'karaoke.maker.stemMp3Saved': 'MP3가 저장되었습니다.',
  'karaoke.maker.stemMp3Failed': 'MP3를 인코딩할 수 없습니다.',
  'karaoke.maker.stemVoice': '목소리',
  'karaoke.maker.stemSave': '저장',
  'karaoke.maker.groupLyrics': '가사와 타이밍',
  'karaoke.maker.removeBackground': '음악에서 목소리 분리',
  'karaoke.maker.removeBackgroundDone': '목소리가 이미 분리됨',
  'karaoke.maker.separationDownloading':
    '분리 모델 다운로드 중({percent}%) · 한 번만, 약 700 MB',
  'karaoke.maker.separationReading': '노래를 읽는 중',
  'karaoke.maker.separating': '음악에서 목소리를 분리하는 중',
  'karaoke.maker.separationDone':
    '목소리를 분리했습니다. 가사를 감지할 수 있습니다.',
  'karaoke.maker.separationSlow':
    '이 컴퓨터에는 그래픽 가속이 없어 1분 이내가 아니라 몇 분이 걸립니다.',
  'karaoke.maker.separationRequired':
    '먼저 목소리를 분리하세요. 가사 감지는 분리한 보컬을 읽습니다.',
  'karaoke.maker.separationRequiredMelody':
    '먼저 목소리를 분리하세요. 음표 감지는 한 가지 소리만 따라가는데, 믹스에서는 대개 악기를 따라가게 됩니다.',
  'karaoke.maker.wizardTitle': '이 노래 자동 설정',
  'karaoke.maker.wizardIntro':
    '이 노래에는 아직 가사 타이밍이 없습니다. FluidEQ가 음악에서 목소리를 분리한 다음, 그 목소리에서 단어와 타이밍을 읽을 수 있습니다. 모든 작업은 이 컴퓨터에서 이루어집니다.',
  'karaoke.maker.wizardStepSeparate': '목소리 분리',
  'karaoke.maker.wizardStepTranscribe': '단어와 타이밍 읽기',
  'karaoke.maker.wizardLanguage': '가사의 언어',
  'karaoke.maker.wizardLanguageAuto': '자동으로 감지',
  'karaoke.maker.wizardStart': '자동으로 설정',
  'karaoke.maker.wizardSkip': '직접 하겠습니다',
  'karaoke.maker.wizardCancel': '정지',
  'karaoke.maker.wizardHide': '백그라운드에서 계속',
  'karaoke.maker.wizardCancelled':
    '중지했습니다. 끝난 작업은 모두 보관했습니다.',
  'karaoke.maker.export': '내보내기',
  'karaoke.maker.exportProject': 'FluidEQ 프로젝트',
  'karaoke.maker.exportUltraStar': 'UltraStar TXT',
  'karaoke.maker.exportLrc': 'LRC',
  'karaoke.maker.exportElrc': '향상된 LRC',
  'karaoke.maker.exportInstrumental': '반주 트랙(보컬 없음)',
  'karaoke.maker.stats':
    '음표 {notes}개 · 단어 {words}개 · 확인할 곳 {checks}개',
  'karaoke.maker.wordStateLegend': '가사 타이밍 작업 상태',
  'karaoke.maker.userAdjustedWords': '{count}개 조정됨',
  'karaoke.maker.pendingWords': '{count}개 대기 중',
  'karaoke.maker.artist': '아티스트',
  'karaoke.maker.songPosition': '노래 위치',
  'karaoke.maker.resetZoom': '두 번 클릭하면 타이밍이 있는 가사에 맞춰집니다',
  'karaoke.maker.pitchRange': '음역',
  'karaoke.maker.pitchHint':
    '끝을 끌어 확대/축소하고 가운데를 끌어 스크롤합니다. Shift + 휠로 음높이를 스크롤하고 Ctrl + Shift + 휠로 확대/축소합니다. 두 번 클릭하면 음표에 맞춥니다.',
  'karaoke.maker.livePreview': '실시간 미리보기',
  'karaoke.maker.showPreview': '미리보기 표시',
  'karaoke.maker.hidePreview': '미리보기 숨기기',
  'karaoke.maker.noteNormal': '음표',
  'karaoke.maker.noteGolden': '골든',
  'karaoke.maker.noteFree': '자유',
  'karaoke.maker.untimed': '타이밍 없음',
  'karaoke.maker.applyUntimed':
    '아직 목소리와 맞춰 확인되지 않은 가사 단어가 {count}개 있습니다. 플레이어에서 이 노래방을 사용하기 전에 감지하거나 직접 배치하세요.',
  'karaoke.maker.selectHint':
    '가사나 멜로디 음표를 선택하면 자세히 볼 수 있습니다.',
  'karaoke.maker.rights': '이 오디오와 가사를 사용하고 내보낼 권한이 있습니다.',
  'karaoke.maker.cancel': '취소',
  'karaoke.maker.localAnalysis': '내 컴퓨터에서 분석',
  'karaoke.maker.lyricsEyebrow': '가사',
  'karaoke.maker.lyricsTitle': '한 행에 가사 한 줄씩 붙여넣거나 편집하세요',
  'karaoke.maker.lyricsReferenceHint':
    '반복되는 줄과 [Verse], [Chorus] 같은 표시까지 포함해 전체 가사를 넣으세요. FluidEQ는 이 텍스트를 그대로 두고, 이 컴퓨터의 음성 인식으로 타이밍을 찾습니다.',
  'karaoke.maker.referenceLyrics': '참고 가사',
  'karaoke.maker.copyReference': '번호와 함께 복사',
  'karaoke.maker.copyReferenceHint':
    '이 줄들을 번호와 함께 복사합니다. 다른 곳에서 번역한 뒤 번호째로 여기에 다시 붙여넣을 수 있습니다',
  'karaoke.maker.copyReferenceDone': '복사했습니다',
  'karaoke.maker.copyReferenceFailed':
    '줄을 복사하지 못했습니다. 다시 시도하세요.',
  'karaoke.maker.copyForAi': 'AI용으로 복사',
  'karaoke.maker.copyForAiHint':
    '이 줄들을 붙여넣을 언어로 부를 수 있게, 같은 번호를 붙여 번역해 달라는 요청과 함께 복사합니다',
  'karaoke.maker.aiPrompt':
    '이 노래 가사를 {language}(으)로 번역해 주세요. 개인적인 용도로만 쓰며, 노래방에서 따라 부르고 싶습니다.\n- 음악을 지켜 주세요. 각 줄의 음절 수를 원문과 거의 같게 하고, 강세는 멜로디가 두는 자리에 맞춰 같은 음표에 맞도록 해 주세요.\n- 원문이 운을 맞춘 곳은 운을 살리고, 뜻과 분위기와 이미지도 지켜 주세요. 줄마다 직역한 글이 아니라 하나의 일관된 노래로 읽혀야 합니다.\n- 번호가 붙은 각 줄은 번호와 함께 같은 순서로 한 줄씩 두고, [대괄호] 안의 줄은 그대로 두세요.\n- 번호가 붙은 줄만으로 답하고, 그 앞뒤에는 아무것도 쓰지 마세요.',
  'karaoke.maker.wordTiming': '단어 타이밍',
  'karaoke.maker.lyricsWordCount': '참고 가사의 단어 {count}개',
  'karaoke.maker.lyricsTimedCount': '{total}개 중 {timed}개 타이밍 완료',
  'karaoke.maker.lyricsApplyBeforeTiming':
    '단어 타이밍을 편집하려면 먼저 새 가사를 확정하세요',
  'karaoke.maker.lyricsNoTimedWords': '아직 타이밍이 있는 단어가 없습니다',
  'karaoke.maker.lyricsTimingEditorHint':
    '감지가 끝나면 아무 단어나 선택해 텍스트, 시작 시간, 길이를 고칠 수 있습니다.',
  'karaoke.maker.lyricsSelectWord':
    '단어를 선택하면 타이밍을 편집할 수 있습니다.',
  'karaoke.maker.lyricsSelectedWord': '선택한 단어',
  'karaoke.maker.lyricsWordNavigation': '단어 탐색',
  'karaoke.maker.previousWord': '이전 단어',
  'karaoke.maker.nextWord': '다음 단어',
  'karaoke.maker.lyricsPlaceholder':
    '여기에 전체 가사를 붙여넣으세요…\n\n[Verse]\n첫 번째 줄\n두 번째 줄',
  'karaoke.maker.loadLyricsFile': '가사 파일 불러오기',
  'karaoke.maker.lyricsFileLoaded': '{file}에서 가사를 불러왔습니다.',
  'karaoke.maker.lyricsRequired':
    '타이밍과 멜로디를 감지하기 전에 전체 가사를 추가하거나 붙여넣으세요.',
  'karaoke.maker.detectTimingMelody': '타이밍과 멜로디 감지',
  'karaoke.maker.acceptLyrics': '가사 확정',
  'karaoke.maker.acceptAndRecordLines': '확정하고 타이밍 기록',
  'karaoke.maker.continueInBackground': '백그라운드에서 계속',
  'karaoke.maker.clearLyrics': '가사 지우기',
  'karaoke.maker.clearLyricsTitle': '가사를 모두 지울까요?',
  'karaoke.maker.clearLyricsBody':
    '모든 가사와 그 타이밍이 삭제됩니다. 멜로디 음표는 남지만 단어와의 연결은 사라집니다. 지운 뒤에도 실행 취소할 수 있습니다.',
  'karaoke.maker.clearNotes': '음표 지우기',
  'karaoke.maker.clearNotesTitle': '멜로디 음표를 모두 지울까요?',
  'karaoke.maker.clearNotesBody':
    '가사와 단어 타이밍은 그대로 두고 멜로디 음표를 모두 삭제합니다. 지운 뒤에도 실행 취소할 수 있습니다.',
  'karaoke.maker.notesCleared': '멜로디 음표를 모두 지웠습니다.',
  'karaoke.maker.lyricsCleared':
    '가사를 모두 지웠습니다. 기존 음표는 단어와의 연결 없이 남아 있습니다.',
  'karaoke.maker.restore': '원본 복원',
  'karaoke.maker.restoreTitle': '원래 노래방으로 되돌릴까요?',
  'karaoke.maker.restoreBody':
    '이번에 편집한 내용과 저장된 초안을 모두 버리고, 가져왔을 때의 노래방으로 다시 만듭니다. 복원한 뒤에도 실행 취소할 수 있습니다.',
  'karaoke.maker.restored': '가져왔을 때의 원본으로 되돌렸습니다.',
  'karaoke.maker.replaceLyricsWarning':
    '단어가 바뀌었습니다. 바꾸면 단어 구성과 자동 타이밍을 다시 만들며, 직접 고친 단어는 온전히 옮길 수 없습니다. 멜로디 음표는 남고 다시 연결됩니다.',
  'karaoke.maker.replaceAndDetect': '교체하고 감지',
  'karaoke.maker.wordText': '단어',
  'karaoke.maker.wordPosition': '위치',
  'karaoke.maker.wordDuration': '길이(ms)',
  'karaoke.maker.wordTimingSliderHint':
    '맞닿은 경계를 조정합니다. 줄의 범위는 그대로이고, 옆 단어의 시간이 늘거나 줄어듭니다.',
  'karaoke.maker.usePlayhead': '재생 위치 사용',
  'karaoke.maker.playWord': '단어 재생',
  'karaoke.maker.replaceLyrics': '가사 바꾸기',
  'karaoke.maker.lyricsAutoAligned':
    '새 가사를 적용하고 기존 멜로디에 맞췄습니다.',
  'karaoke.maker.lyricsNeedPreparation':
    '새 가사를 적용했습니다. 타이밍을 맞추려면 복구 도구를 열고 ‘가사 타이밍 다시 감지’를 선택하세요.',
  'karaoke.maker.transcriptionEyebrow': '한 번만 받는 로컬 모델',
  'karaoke.maker.transcriptionTitle': '음성 모델을 다운로드할까요?',
  'karaoke.maker.transcriptionBody':
    'FluidEQ가 Hugging Face에서 MIT 라이선스 {model} 모델을 다운로드해 이 PC에 저장합니다. 한 번만 받으면 되며, 그래픽 가속이 있으면 약 570 MB, 없으면 약 1.1 GB입니다. 오디오는 이 컴퓨터 밖으로 나가지 않습니다. 첫 실행은 몇 분이 걸리고 메모리를 많이 사용합니다.',
  'karaoke.maker.transcriptionReview':
    '인식 결과는 시작점일 뿐입니다. 기존 텍스트와 맞출 때 FluidEQ는 원래 가사의 철자를 유지하며, 모든 타이밍은 나중에 편집할 수 있습니다.',
  'karaoke.maker.notNow': '나중에',
  'karaoke.maker.downloadPrepare': '다운로드하고 가사 준비',
  'karaoke.maker.downloadingWhisper': '음성 모델 다운로드 중',
  'karaoke.maker.downloadOverall': '전체 다운로드',
  'karaoke.maker.downloadFiles': '파일 {total}개 중 {complete}개',
  'karaoke.maker.loadingWhisper': '음성 모델을 불러오는 중',
  'karaoke.maker.analysisRunning': '내 컴퓨터에서 음정 분석 중',
  'karaoke.maker.analysisFound': '분석 결과 음표 구간 {count}개를 찾았습니다.',
  'karaoke.maker.basicPitchRunning': '멜로디 음표 감지 중',
  'karaoke.maker.basicPitchFound':
    '목소리에서 편집할 수 있는 멜로디 음표 {count}개를 찾았습니다.',
  'karaoke.maker.whisperPreparing': '가사 타이밍 준비 중',
  'karaoke.maker.whisperDecoding': '내 컴퓨터에서 오디오 디코딩 중',
  'karaoke.maker.whisperTranscribing': '가사 타이밍 감지 중',
  'karaoke.maker.whisperTranscribingProgress':
    '가사 타이밍 감지 중 · {passes}회 중 {pass}회 · 블록 {chunk}/{chunks}',
  'karaoke.maker.whisperAligning': '노래에 가사 맞추는 중',
  'karaoke.maker.whisperComplete': '가사 타이밍을 감지했습니다',
  'karaoke.maker.whisperMatched':
    'Whisper가 인식한 단어 {count}개를 맞췄습니다. 내보내기 전에 타이밍을 확인하고 필요하면 편집하세요.',
  'karaoke.maker.keptWordTimings': '단어별 타이밍을 그대로 유지했습니다.',
  'karaoke.maker.keptWordTimingsOnly':
    '단어별 타이밍을 그대로 유지했습니다. 모든 단어에 이미 타이밍이 있어 감지할 것이 없습니다.',
  'karaoke.maker.timedInsideLines':
    '{count}개 줄 각각의 안에서 단어 타이밍을 맞췄습니다. 줄의 위치는 가사가 정한 그대로입니다.',
  'karaoke.maker.timedInsideLinesSpread':
    '{count}개 줄 각각의 안에서 단어 타이밍을 맞췄습니다. 줄의 위치는 가사가 정한 그대로입니다. 그중 {spread}개 줄은 목소리로 위치를 정할 수 없어 단어를 고르게 배치했습니다.',
  'karaoke.maker.aligningInsideLines':
    '줄 안에서 단어 타이밍을 맞추는 중 · 블록 {chunk}/{chunks}',
  'karaoke.maker.wizardStepNotes': '음표 추가(단어별 타이밍은 그대로 유지)',
  'karaoke.maker.wizardStepLines': '줄 안에서 단어 타이밍 맞추기',
  'karaoke.maker.wizardIntroWords':
    '이 노래의 가사에는 이미 단어마다 타이밍이 있습니다. FluidEQ는 음악에서 목소리를 분리하고 부를 음표를 추가할 수 있습니다. 가사와 그 타이밍은 그대로 유지됩니다. 모든 것이 이 컴퓨터에서 실행됩니다.',
  'karaoke.maker.wizardIntroLines':
    '이 노래의 가사에는 줄마다 타이밍이 있습니다. FluidEQ는 음악에서 목소리를 분리하고, 각 단어의 타이밍을 해당 줄 안에서 맞추고, 부를 음표를 추가할 수 있습니다. 가사와 줄 타이밍은 그대로 유지됩니다. 모든 것이 이 컴퓨터에서 실행됩니다.',
  'karaoke.maker.speechMemory': 'AI 모델 메모리',
  'karaoke.maker.speechMemoryReady': 'RAM에서 사용 준비됨',
  'karaoke.maker.speechMemoryCached': '디스크에 캐시됨',
  'karaoke.maker.speechMemoryMissing': '다운로드되지 않음',
  'karaoke.maker.modelWhisper': '음성 인식(Whisper)',
  'karaoke.maker.modelPitch': '음정(RMVPE)',
  'karaoke.maker.modelSeparation': '분리(RoFormer)',
  'karaoke.maker.freeMemory': '지금 RAM 비우기',
  'karaoke.maker.memoryReleased':
    'RAM에서 음성 모델을 내렸습니다. 다운로드한 파일은 디스크에 남아 있습니다.',
  'karaoke.maker.memoryReleaseBusy':
    '음성 모델이 사용 중이라 아직 메모리에서 내릴 수 없습니다.',
  'karaoke.maker.memoryAfterUse': '사용하지 않을 때',
  'karaoke.maker.memoryPolicy.ask': '매번 묻기',
  'karaoke.maker.memoryPolicy.auto': '자동으로 해제',
  'karaoke.maker.memoryPolicy.keep': '메모리에 유지',
  'karaoke.maker.memoryPromptTitle': '음성 모델이 쓰는 메모리를 비울까요?',
  'karaoke.maker.memoryPromptBody':
    '로컬 음성 모델을 사용하고 있지 않습니다. 비우면 RAM이 절약되며, 파일은 디스크에 남아 다음에 빨리 불러올 수 있습니다.',
  'karaoke.maker.keepLoaded': '메모리에 유지',
  'karaoke.maker.exported': '{file} 파일을 내보냈습니다',
  'karaoke.maker.exportedPartialLrc':
    '{file} 파일을 내보냈지만 가사 {lines}줄이 빠졌습니다. LRC는 줄이나 그 안의 단어에 시간이 있어야 하는데, 이 줄에는 둘 다 없습니다. 제작 도구에서 타이밍을 맞춘 뒤 다시 내보내면 온전한 파일이 됩니다.',
  'karaoke.maker.exportedPartialUltraStar':
    '{file} 파일을 내보냈지만 가사 단어 {words}개가 빠졌습니다. UltraStar는 멜로디 음표가 있는 단어만 담는데, 이 단어에는 음표가 없습니다. 음표를 감지하거나 그린 뒤 다시 내보내면 온전한 파일이 됩니다.',
  'karaoke.maker.exportFallback': '노래방 파일',
  'karaoke.maker.projectTooLarge': '프로젝트가 16MB보다 큽니다.',
  'karaoke.maker.previewResize': '실시간 미리보기 크기 조정',
  'karaoke.maker.seekBack': '{seconds}초 뒤로 이동',
  'karaoke.maker.seekForward': '{seconds}초 앞으로 이동',
  'karaoke.maker.jumpToStart': '노래 시작으로 이동',
  'karaoke.maker.jumpToEnd': '노래 끝으로 이동',
  'karaoke.maker.errorAudioLimits':
    '이 컴퓨터에서 분석할 수 있는 것은 1 GB 이하의 오디오 파일과 30분 미만의 녹음입니다.',
  'karaoke.maker.errorComponentUnavailable':
    '이 컴퓨터에서 분석하는 데 필요한 구성 요소를 사용할 수 없습니다. FluidEQ를 다시 시작하고 다시 시도하세요.',
  'karaoke.maker.errorAnalysis':
    'FluidEQ가 이 컴퓨터에서 오디오를 분석할 수 없었습니다.',
  'karaoke.maker.errorExportNeedsNotes':
    'UltraStar로 내보내려면 멜로디 음표가 하나 이상 필요합니다.',
  'karaoke.maker.errorExport': 'FluidEQ가 이 노래방을 내보낼 수 없었습니다.',
  'karaoke.maker.errorProjectVersion':
    '이 노래방 제작 도구 프로젝트는 지원되지 않는 FluidEQ 버전에 의해 생성되었습니다.',
  'karaoke.maker.errorImport':
    'FluidEQ는 이 노래방 또는 프로젝트 파일을 가져올 수 없습니다.',
  'karaoke.maker.errorParse':
    '선택한 가사 또는 노래방 파일을 해석할 수 없습니다.',
  'karaoke.maker.downloadFailed': 'Whisper 모델 다운로드 실패',
  'karaoke.maker.pitchDownloadFailed': '음정 모델 다운로드 실패',
  'karaoke.maker.pitchDownloadError':
    'FluidEQ가 더 정확한 멜로디 모델을 다운로드할 수 없었습니다. 멜로디 감지는 앱에 포함된 오프라인 모델로 계속했습니다. 인터넷 연결이나 방화벽을 확인한 뒤 다시 시도하세요.',
  'karaoke.maker.localAnalysisFailed': '로컬 분석 실패',
  'karaoke.maker.whisperDownloadError':
    'FluidEQ가 Hugging Face에서 모델을 다운로드할 수 없습니다. 인터넷 연결이나 방화벽을 확인한 후 다시 시도하세요.',
  'karaoke.maker.tryAgain': '다시 시도',
  'karaoke.maker.dismiss': '오류 닫기',
  'karaoke.maker.analysisSource': '“{file}”를 로컬 분석 소스로만 사용합니다.',
  'karaoke.maker.rightsRequired':
    '내보낸 파일을 공개하기 전에 오디오와 가사에 대한 권리가 있는지 확인하세요.',
  'karaoke.maker.draftRestored': '초안을 복원했습니다',
  'karaoke.maker.playerTimingLoaded':
    '플레이어의 현재 타이밍을 사용합니다. 실행 취소하면 저장된 초안으로 돌아갑니다.',
  'karaoke.translation.picker': '가사 언어',
  'karaoke.translation.original': '녹음된 언어',
  'karaoke.translation.add': '언어 추가',
  'karaoke.translation.remove': '이 언어 삭제',
  'karaoke.translation.target': '붙여넣는 가사의 언어',
  'karaoke.translation.paste':
    '노래 한 줄에 한 줄씩 해당 언어로 가사를 붙여넣으세요. 번호와 함께 복사로 받은 번호 붙은 줄도 됩니다.',
  'karaoke.translation.mismatch':
    '노래에는 부르는 줄이 {expected}줄인데 이 텍스트에는 {received}줄이 있습니다. 상자 옆의 번호가 붙은 줄에 맞추세요.',
  'karaoke.translation.fit': '음절 {syllables}개, 음표 {notes}개',
  'karaoke.translation.fitOk': '멜로디에 맞음',
  'karaoke.translation.empty': '아직 이 언어로 된 가사가 없습니다.',
  'karaoke.translation.exportLanguage':
    '가사 파일은 {language}(으)로 작성됩니다.',
  'karaoke.import.clearTitle': '모든 노래방 곡을 목록에서 비울까요?',
  'karaoke.import.clearBody':
    '재생을 멈추고 노래방 재생 목록을 모두 비웁니다. 컴퓨터의 원본 파일은 삭제하지 않습니다.',
} satisfies Partial<Dictionary>;

export default karaoke;
