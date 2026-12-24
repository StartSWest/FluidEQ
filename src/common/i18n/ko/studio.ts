/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const studio = {
  'studio.notes.failed':
    '프로젝트 설명을 저장할 수 없습니다. 다시 시도해 보세요.',
  'studio.stage.loading': '장면 로드 중…',
  'studio.stage.updating': '업데이트 중…',
  'studio.stage.demoSong': '데모 곡에 맞춰 재생 중',
  'studio.stage.music': '음악과 함께',
  'studio.stage.calm': '잔잔함',
  'studio.picture.download': '이미지 저장',
  'studio.picture.downloaded': '이미지가 저장되었습니다',
  'studio.picture.downloadFailed': '이미지를 저장할 수 없습니다.',
  'studio.picture.copy': '이미지 복사',
  'studio.picture.copying': '복사하는 중…',
  'studio.picture.copied': '복사됨',
  'studio.picture.copyFailed': '복사할 수 없습니다',
  'studio.picture.separate': '개별 이미지({count})',
  'studio.picture.separateHint':
    '한 이미지의 여러 부분입니다. 저장해도 장면은 바뀌지 않습니다.',
  'studio.picture.view': '{name} 크게 보기',
  'studio.picture.previous': '이전 이미지',
  'studio.picture.next': '다음 이미지',
  'studio.picture.position': '{count}개 중 {index}번째',
  'studio.picture.all': '모든 이미지',
  'studio.picture.close': '닫기',
  'studio.picture.zoomIn': '확대',
  'studio.picture.zoomOut': '축소',
  'studio.picture.fit': '맞춤',
  'studio.project.previous': '이전 프로젝트',
  'studio.project.next': '다음 프로젝트',
  'studio.project.position': '{at} / {total}',
  'studio.project.positionNone': '– / {total}',
  'studio.title': '스튜디오',
  'studio.description': 'AI로 장면을 만들고 실시간으로 확인하세요',
  'studio.rail.blurb': '나만의 장면 만들기',
  'studio.maker.title': '내 AI로 만들기',
  'studio.maker.describe': '장면을 설명하세요',
  'studio.maker.placeholder':
    '무엇을 보여 주고, 무엇이 비트나 저음, 고음에 맞춰 움직이는지 적으세요. 내 사진도 살아 움직이게 할 수 있습니다.',
  'studio.maker.examples': '또는 다음 중 하나로 시작:',
  'studio.maker.openTitle': 'AI 어시스턴트에서 프로젝트 폴더를 여세요',
  'studio.maker.openBody':
    '파일을 다룰 수 있는 AI 어시스턴트라면 무엇이든 됩니다: Claude, Cursor, Codex, Copilot. 채팅형 AI를 쓴다면, 받은 파일을 이 폴더에 저장하세요.',
  'studio.maker.openNoProject':
    '먼저 프로젝트를 시작하세요. AI는 그 폴더 안에서 작업합니다.',
  'studio.maker.copyPath': '경로 복사',
  'studio.maker.pathCopied': '경로가 복사되었습니다.',
  'studio.maker.pathCopyFailed':
    '클립보드를 사용할 수 없습니다. 경로가 선택되어 있으니 Ctrl+C를 누르세요.',
  'studio.maker.pasteTitle': '이 프롬프트를 거기에 붙여넣으세요',
  'studio.maker.pasteBody':
    'FluidEQ 장면을 만드는 방법을 AI에게 알려 주는 글이며, 끝에 내 아이디어가 들어갑니다. AI가 파일을 저장할 때마다 바로 무대에서 재생됩니다.',
  'studio.maker.copied': '복사됨',
  'studio.maker.showPrompt': '프롬프트 보기',
  'studio.maker.hidePrompt': '프롬프트 숨기기',
  'studio.action.copyPrompt': 'AI 프롬프트 복사',
  'studio.action.showFolder': '폴더 표시',
  'studio.action.addToLooks': '내 스타일에 추가',
  'studio.action.playOnGraph': '그래프에서 재생',
  'studio.action.export': '내보내기…',
  'studio.action.publish': '게시…',
  'studio.action.import': '장면 파일 열기…',
  'studio.project.label': '프로젝트',
  'studio.project.group': '내 프로젝트',
  'studio.project.groupOfficial': '들여다볼 수 있는 FluidEQ 장면',
  'studio.project.groupMember': '들여다볼 수 있는 회원 장면',
  'studio.project.groupPinned': '고정됨',
  'studio.project.wallpapers':
    '이 프로젝트는 FluidWallpapers의 것입니다. FluidWallpapers의 스튜디오에서 여세요.',
  'studio.project.groupRecent': '최근 작업',
  'studio.pin.add': '맨 위에 고정',
  'studio.pin.remove': '고정 해제',
  'studio.project.inspect': 'FluidEQ 장면 들여다보기…',
  'studio.project.none': '프로젝트를 선택하세요',
  'studio.project.empty': '아직 프로젝트가 없습니다.',
  'studio.project.add': '폴더 열기…',
  'studio.project.rescan': '새 프로젝트 찾기',
  'studio.project.rescanning': '새 프로젝트를 찾는 중…',
  'studio.project.rescanNone': '새 프로젝트 없음',
  'studio.project.rescanOne': '새 프로젝트 1개를 찾았습니다',
  'studio.project.rescanMany': '찾은 새 프로젝트: {count}개',
  'studio.project.rescanHint':
    '프로젝트 폴더에서 아직 이 목록에 없는 씬을 찾습니다',
  'studio.project.published': '게시됨',
  'studio.project.publishedHint':
    '이 버전은 모두를 위해 갤러리에 있으며 이후 변경된 것이 없습니다',
  'studio.project.inReview': '검토 중',
  'studio.project.inReviewHint':
    '이 버전은 검토를 기다리고 있으며 이후 변경된 것이 없습니다',
  'studio.project.changed': '변경됨',
  'studio.project.changedHint':
    '갤러리 버전 이후 변경되었으며 아직 게시되지 않았습니다',
  'studio.project.aiWorking': 'AI 작업 중',
  'studio.project.aiReplied': 'AI가 답변함',
  'studio.project.aiWorkingElsewhere': '다른 장면에서 AI가 작업 중입니다',
  'studio.project.aiRepliedElsewhere': '다른 장면의 AI가 답변했습니다',
  'studio.project.aiWaiting': '응답 대기 중',
  'studio.project.aiWaitingElsewhere':
    '다른 장면에서 AI가 허용을 기다리고 있습니다',
  'studio.project.forget': '목록에서 {name} 제거',
  'studio.project.new': '새 프로젝트…',
  'studio.project.forgetHint': '폴더와 파일은 내 컴퓨터에 그대로 남습니다.',
  'studio.project.rename': '{name} 이름 바꾸기…',
  'studio.rename.title': '프로젝트 이름 바꾸기',
  'studio.rename.lead':
    '장면과 폴더가 모두 새 이름으로 바뀝니다. 폴더 이름을 바꾸는 동안 FluidEQ가 파일을 잠시 놓았다가 장면을 다시 엽니다.',
  'studio.rename.where': '폴더',
  'studio.rename.save': '이름 바꾸기',
  'studio.rename.saving': '이름을 바꾸는 중…',
  'studio.rename.exists':
    '같은 위치에 {name} 폴더가 이미 있습니다. 다른 이름을 선택하세요.',
  'studio.rename.failed':
    '폴더 이름을 바꿀 수 없었습니다. 이 폴더의 파일을 쓰고 있는 프로그램을 모두 닫고 다시 시도하세요.',
  'studio.rename.working':
    '어시스턴트가 아직 이 폴더에서 작업 중입니다. 끝날 때까지 기다리거나 정지를 누른 다음 이름을 바꾸세요.',
  'studio.new.title': '새 프로젝트',
  'studio.new.lead':
    '이름을 짓고 무엇으로 시작할지 고르세요. FluidEQ가 폴더를 만듭니다.',
  'studio.new.start': '시작 내용',
  'studio.new.template': '기본 템플릿',
  'studio.new.templateAbout': '이미 움직이는 장면을 바꿔 나갑니다',
  'studio.new.blank': '빈 프로젝트',
  'studio.new.blankAbout': '빈 화면에서 바로 시작합니다',
  'studio.new.name': '이름',
  'studio.new.placeholder': '북극광',
  'studio.new.where': '저장 위치',
  'studio.new.change': '변경…',
  'studio.new.create': '프로젝트 만들기',
  'studio.new.creating': '만드는 중…',
  'studio.new.cancel': '취소',
  'studio.new.exists':
    '그 위치에 {name} 폴더가 이미 있습니다. 다른 이름을 선택하세요.',
  'studio.new.invalid':
    '폴더 이름으로 쓸 수 없는 이름입니다. 글자와 숫자를 사용해 보세요.',
  'studio.new.failed':
    '그 위치에 폴더를 만들 수 없었습니다. ‘변경’으로 다른 위치를 선택하세요.',
  'studio.publish.videoUploading': '미리 보기 업로드 중…',
  'studio.publish.videoChanged':
    '녹화 후 장면이 변경되었습니다. 게시 화면을 열어 현재 버전을 녹화하세요.',
  'studio.publish.videoUploadFailed':
    '미리 보기를 첨부할 수 없습니다. 게시 화면을 열고 다시 시도하세요.',
  'studio.publish.videoTitle': '비디오 미리 보기',
  'studio.publish.videoOnSend':
    '장면을 보낼 때 녹화됩니다. 위에서 고른 시간대에 데모 곡에 맞춰 움직이는 10초를 소리 없이 담습니다.',
  'studio.publish.videoStarting': '녹화를 시작하는 중…',
  'studio.publish.videoDone':
    '녹화했습니다. 위쪽 미리 보기 동영상 탭에서 재생됩니다.',
  'studio.publish.videoNotRecorded':
    '미리 보기 동영상을 녹화하지 못했습니다. 장면을 다시 보내면 다시 시도합니다.',
  'studio.publish.videoStopped': '중지했습니다. 아무것도 보내지 않았습니다.',
  'studio.publish.timeOfDayFor':
    '표지와 미리 보기 동영상을 촬영할 시간대로, 밤부터 한낮까지입니다. 앱 자체의 일광 설정은 그대로입니다.',
  'studio.publish.askNote':
    '새로운 점에 대한 문장이 아직 없습니다. AI가 쓰게 할까요?',
  'studio.publish.askNoteFirst':
    '이 장면에는 아직 설명이 없습니다. AI가 쓰게 할까요?',
  'studio.publish.askNoteMine': '직접 쓸게요',
  'studio.publish.videoPreparing': '장면 녹화 준비 중…',
  'studio.publish.videoRecording': '미리 보기 녹화 중 · {seconds} / 10초',
  'studio.publish.videoPaused': '조용한 동안 일시 정지 · {seconds} / 10초',
  'studio.publish.videoWaitingView':
    '미리 보기 동영상은 일반 보기에서 녹화됩니다.',
  'studio.publish.videoHeldView':
    '이 보기에서는 일시 정지 · {seconds} / 10초. 일반 보기에서 이어집니다.',
  'studio.publish.videoEncoding': '동영상 마무리 중…',
  'studio.publish.videoChecking': '동영상 재생 확인 중…',
  'studio.publish.videoCancel': '녹화 취소',
  'studio.publish.clipLocked':
    '이 클립을 게시하는 중입니다. 게시에 실패하면 다시 녹화할 수 있습니다.',
  'studio.publish.videoPlay': '장면 미리 보기 재생',
  'studio.publish.viewChoice': '화면에 표시할 내용',
  'studio.publish.viewLive': '실시간 장면',
  'studio.publish.viewRecorded': '미리 보기 동영상',
  'studio.publish.videoWatermark': 'FluidEQ · 미리보기',

  'studio.publish.title': '{name} 게시',
  'studio.publish.titleUpdate': '갤러리에서 {name} 업데이트',
  'studio.publish.version': '버전 {version}',
  'studio.publish.publishedVersion': '현재 갤러리에 있음: 버전 {version}',
  'studio.publish.note': '이 버전에서 달라진 점',
  'studio.publish.notePlaceholder':
    '사용자에게 보일 한 줄입니다. 예: 넓은 패널에서 피크가 더 이상 잘리지 않습니다',
  'studio.publish.capture': '이 순간 캡처',
  'studio.publish.nightToDay': '밤에서 낮으로',
  'studio.publish.nightToDayHint':
    '미리보기 영상이 10초 동안 밤에서 한낮으로 바뀝니다. 끄면 위의 시간대로 촬영됩니다.',
  'studio.publish.timeOfDay': '시간대',
  'studio.publish.capturing': '캡처 중…',
  'studio.publish.cover': '커버',
  'studio.publish.coverHint':
    '장면이 가장 멋져 보이는 순간을 캡처하세요. 체크 표시가 있는 커버가 갤러리에 표시됩니다.',
  'studio.publish.auto': '자동',
  'studio.publish.shot': '커버 {number}',
  'studio.publish.missed': '그 순간을 캡처할 수 없었습니다. 다시 시도하세요.',
  'studio.publish.stageHeavy':
    '장면이 너무 무거워 여기서 재생할 수 없습니다. 아래 커버는 그대로 사용할 수 있습니다.',
  'studio.publish.stageUnavailable':
    '지금은 여기서 장면을 재생할 수 없습니다. 아래 커버는 그대로 사용할 수 있습니다.',
  'studio.publish.category': '카테고리',
  'studio.publish.categoryHint': '최대 두 개. 카드에는 첫 번째가 표시됩니다.',
  'studio.publish.stillNeeded': '아직 필요한 것:',
  'studio.publish.missing.name': '이름과 @핸들(맨 위)',
  'studio.publish.missing.category': '카테고리',
  'studio.publish.missing.size': '더 작은 장면',
  'studio.publish.missing.grid': '그리드 확인 통과',
  'studio.publish.missing.note': '새로운 점 한 줄',
  'studio.publish.missing.noteFirst': '장면 소개 한 줄',
  'studio.publish.missing.under': '{what}({section})',
  'studio.publish.writingButton': '한 줄을 쓰는 중…',
  'studio.publish.recordingButton': '미리보기를 녹화하는 중…',
  'studio.publish.gridButton': '그리드를 확인하는 중…',
  'studio.publish.needNote': '먼저 이 버전에서 새로워진 점을 적어 주세요',
  'studio.publish.noteFirst': '이 장면에 대해',
  'studio.publish.notePlaceholderFirst':
    '청취자가 보게 될 한 줄, 예: 베이스에 맞춰 빛이 휩쓰는 등대',
  'studio.publish.noteWritingFirst':
    '장면의 채팅이 이 장면이 무엇인지 쓰는 중입니다…',
  'studio.publish.needNoteFirst': '먼저 이 장면이 무엇인지 적어 주세요',
  'studio.publish.noteUnreadable':
    '장면의 채팅이 남긴 한 줄을 FluidEQ가 읽을 수 없습니다. 여기에 직접 입력하거나 채팅에 다시 써 달라고 하세요.',
  'studio.publish.noteYours': '내 언어',
  'studio.publish.noteFallback': '빠진 언어에 대신 표시',
  'studio.publish.noteFollows': '보낼 때 내 문장에 맞춰 다시 쓰입니다',
  'studio.publish.noteMore': '다른 언어 {count}개',
  'studio.publish.noteMoreWritten': '다른 언어 {count}개, 모두 작성됨',
  'studio.publish.noteMoreAsWritten': '다른 언어 {count}개, 쓴 그대로',
  'studio.publish.noteRowEmpty': '쓴 그대로 나갑니다',
  'studio.publish.noteTranslating': '{count}개 언어로 번역하는 중…',
  'studio.publish.noteTranslatingHint': '장면의 채팅이 작성하고 있습니다.',
  'studio.publish.noteNotTranslated':
    '번역되지 않음: 모든 언어에 쓴 그대로 표시됩니다.',
  'studio.publish.noteStopWaiting': '기다리지 않기',
  'studio.publish.shapeChoice': '확인할 보기',
  'studio.publish.shapeNormal': '일반',
  'studio.publish.shapeUltra': '울트라와이드',
  'studio.publish.shapeAmp': '앰프',
  'studio.publish.shapeHint':
    '보내기 전에 모든 보기에서 확인하세요. 커버와 미리보기 영상은 일반 보기입니다.',
  'studio.publish.coversNormal': '커버는 일반 보기에서 찍습니다',
  'studio.publish.noteWriting': '장면의 채팅이 새로운 점을 쓰고 있습니다…',
  'studio.publish.noteNeeded': '필요',
  'studio.publish.noteWriteAi': 'AI로 쓰기',
  'studio.publish.point1':
    '로그인한 사람은 누구나 장면 갤러리에서 보고, 몇 초 동안 재생해 보고, 크레딧으로 받을 수 있습니다. 나에게는 무료로 재생됩니다.',
  'studio.publish.point3':
    '게시를 취소하면 새로 받을 수 없게 됩니다. 이미 가진 사람은 계속 사용합니다.',
  'studio.publish.point3Update':
    '이 장면을 추가한 회원에게는 ‘업데이트’가 표시되며, 누르기 전까지는 이전 버전을 유지합니다.',
  'studio.publish.read': '약관 읽기',
  'studio.publish.cancel': '취소',
  'studio.publish.done':
    '{name}이(가) 갤러리에 올라갔고 내 그래프에서 재생 중입니다.',
  'studio.publish.updated':
    '갤러리와 내 그래프에 {name}의 새 버전이 적용되었습니다.',
  'studio.publish.noPicture':
    '이미지를 찍을 수 없었습니다. 장면이 재생되게 둔 뒤 다시 시도하세요.',
  'studio.publish.offline':
    '게시하려면 인터넷 연결이 필요합니다. 연결한 뒤 다시 시도하세요.',
  'studio.publish.rateLimited':
    '한 시간 동안 너무 많이 게시했습니다. 나중에 다시 시도하세요.',
  'studio.publish.tooManyThisMonth':
    '이번 달에 보낼 수 있는 장면을 모두 보냈습니다. 다음 달에 다시 게시할 수 있습니다.',
  'studio.publish.tooManyScenes':
    '갤러리에 있거나 검토를 기다리는 장면이 {count}개로, 회원 한 명이 가질 수 있는 최대치입니다. 새 장면을 게시하려면 ‘내 장면’에서 하나를 게시 취소하세요.',
  'studio.publish.signedOut': '장면을 게시하려면 로그인하세요.',
  'studio.publish.size': '패키지 크기',
  'studio.publish.sizeOf': '{size} / {limit}',
  'studio.publish.sizeArtwork': '아트워크',
  'studio.publish.sizeModels': '3D 모델',
  'studio.publish.sizeCode': '코드 및 설정',
  'studio.publish.tooLarge':
    '이 장면은 게시할 수 있는 최대 크기인 {limit}를 넘습니다. 아트워크를 줄이거나(이미지 수를 줄이거나 더 작게) AI에게 가볍게 만들어 달라고 요청하세요.',
  'studio.publish.grid': '그리드와 눈금',
  'studio.publish.gridChecking': '확인 중 {done}/{total}',
  'studio.publish.gridPassed': '그리드에 맞음',
  'studio.publish.gridFailed': '그리드에서 벗어남',
  'studio.publish.gridStopped': '중지됨',
  'studio.publish.gridUnchecked': '확인 안 됨',
  'studio.publish.gridCheckingLine':
    '각 톤과 각 레벨을 장면에 들려주고 그래프와 dB 눈금에서 찾습니다. 모든 패널, 모든 범위, 파형을 낮춘 화면, 경사를 적용한 화면에서 그래프 끝까지 확인합니다.',
  'studio.publish.gridPassedLine':
    '모든 톤이 제 선 위에, 모든 레벨이 dB 눈금 위에 놓이고, 장면이 그래프 끝까지 닿습니다. 모든 패널, 모든 범위, 파형을 낮춘 화면, 경사를 적용한 화면에서도 마찬가지입니다.',
  'studio.publish.gridStoppedLine':
    '그래프 장면은 확인을 마친 뒤에 게시됩니다.',
  'studio.publish.gridUncheckedLine':
    '이 컴퓨터에서는 확인을 그릴 수 없었습니다. 장면은 확인 없이도 게시할 수 있습니다.',
  'studio.publish.gridDark':
    '톤이 울리는 곳에서 아무것도 빛나지 않습니다. 그래프 장면은 소리를 그래프를 따라 그립니다. 저음은 왼쪽, 고음은 오른쪽입니다.',
  'studio.publish.gridShiftedUp':
    '모든 톤이 제 선보다 {octaves}옥타브 오른쪽, 고음 쪽에 놓입니다.',
  'studio.publish.gridShiftedDown':
    '모든 톤이 제 선보다 {octaves}옥타브 왼쪽, 저음 쪽에 놓입니다.',
  'studio.publish.gridStretchedWide':
    '톤 사이가 그리드 선보다 넓습니다. 장면이 소리를 그래프보다 넓게 펼쳐 그립니다.',
  'studio.publish.gridStretchedNarrow':
    '톤 사이가 그리드 선보다 좁습니다. 장면이 소리를 그래프보다 좁게 몰아 그립니다.',
  'studio.publish.gridUneven': '일부 음이 제 선에서 벗어나 있습니다.',
  'studio.publish.gridCheckingHeights': '높이 확인 중 {done}/{total}',
  'studio.publish.gridCheckingSlope': '기울기 적용 확인 중 {done}/{total}',
  'studio.publish.gridHeightsFlat':
    '음악이 나와도 아무것도 올라오지 않습니다. 그래프 장면은 각 레벨을 그래프 옆 dB 눈금을 따라 그립니다. 맨 위 선이 0 dB, 바닥이 −40 dB입니다.',
  'studio.publish.gridHeightsLow':
    '모든 레벨이 그래프 옆 dB 눈금의 제 선보다 약 {db} dB 낮게 놓입니다.',
  'studio.publish.gridHeightsHigh':
    '모든 레벨이 그래프 옆 dB 눈금의 제 선보다 약 {db} dB 높게 놓입니다.',
  'studio.publish.gridHeightsSquashed':
    '큰 소리와 작은 소리가 너무 가깝게 놓입니다. 장면이 그래프 옆 dB 눈금의 {percent}만큼만 올라옵니다.',
  'studio.publish.gridHeightsStill':
    '큰 소리와 작은 소리가 같은 높이에 놓입니다. 장면이 그래프 옆 dB 눈금을 따라 올라오지 않습니다.',
  'studio.publish.gridHeightsStretched':
    '큰 소리와 작은 소리가 너무 멀리 떨어져 놓입니다. 장면이 그래프 옆 dB 눈금의 {percent}만큼 올라옵니다.',
  'studio.publish.gridHeightsUneven':
    '일부 레벨이 dB 눈금의 제 선에서 벗어나 있습니다.',
  'studio.publish.gridStopsLow':
    '장면이 20 Hz에서 끊깁니다. 그래프는 그 아래로도 이어지므로 그 구간이 비어 있습니다.',
  'studio.publish.gridStopsHigh':
    '장면이 20 kHz에서 끊깁니다. 그래프는 그 위로도 이어지므로 그 구간이 비어 있습니다.',
  'studio.publish.gridStopsBoth':
    '장면이 20 Hz와 20 kHz에서 끊깁니다. 그래프는 양쪽 너머로도 이어지므로 그 구간들이 비어 있습니다.',
  'studio.publish.gridFixHint':
    '장면의 채팅이 같은 확인을 실행하고 고칠 수 있습니다. 장면이 바뀔 때마다 확인이 자동으로 다시 실행됩니다.',
  'studio.publish.gridOnGraph': 'EQ 그래프',
  'studio.publish.gridStop': '중지',
  'studio.publish.gridCheck': '확인',
  'studio.publish.gridAgain': '다시 확인',
  'studio.publish.gridAskChat': '채팅에 고쳐 달라고 하기',
  'studio.publish.gridChatWorking': '채팅이 작업 중…',
  'studio.publish.gridRequest':
    '게시가 멈춰 있어. 이 그래프 장면이 EQ 그리드나 dB 눈금에서 벗어나 있어. {problem} ({where}) check_grid를 실행하고, 알려 주는 문제를 고친 다음, 통과할 때까지 check_grid를 다시 실행해 줘.',
  'studio.publish.noReceipt':
    '서버가 장면을 받았다고 확인하지 않아 보낸 것으로 처리되지 않았습니다. 잠시 후 다시 시도하세요.',
  'studio.publish.failedSaid': '{sentence} 서버 응답: {said}',
  'studio.publish.failed': '장면을 게시할 수 없습니다. 다시 시도해 보세요.',
  'studio.publish.officialCopy':
    '이 장면은 대부분 FluidEQ의 장면과 같습니다. 아이디어는 얼마든지 가져와도 되지만, 게시하기 전에 나만의 장면으로 만드세요.',
  'studio.publish.outdated':
    '약관이 새 버전으로 바뀌었습니다. FluidEQ를 업데이트해 읽어 본 뒤 게시하세요.',
  'studio.publish.versionTaken':
    '이 장면은 방금 다시 게시되었습니다. 한 번 더 시도하면 다음 버전으로 게시됩니다.',
  'studio.publish.packDiffers':
    '아무것도 게시되지 않았습니다. 갤러리가 이 장면을 여기서 재생되는 것과 다르게 읽었습니다. FluidEQ를 업데이트한 뒤 다시 게시해 주세요. 또 발생하면 버그 보고서를 보내 주세요.',
  'studio.publish.takenDown':
    'FluidEQ가 이 장면을 갤러리에서 내렸으므로 새 버전을 올릴 수 없습니다. FluidEQ가 복원하는 경우에만 원래대로 돌아옵니다.',
  'studio.publish.deleted':
    'FluidEQ가 이 장면을 갤러리에서 영구 삭제했으므로 다시 게시할 수 없습니다.',
  'studio.publish.blockedAccount':
    '{date}까지 장면을 게시하거나 내보낼 수 없습니다.',
  'studio.publish.identityRequired':
    '먼저 표시 이름과 핸들을 정하세요. 갤러리는 그 이름으로 장면을 보여줍니다. 방금 열린 ‘계정’ 패널에서 정한 다음 다시 게시하세요.',
  'studio.publish.blockedScene':
    '{date}까지 이 장면을 게시하거나 내보낼 수 없습니다.',
  'studio.picture.files': '이미지',
  'studio.picture.missing':
    '이 장면은 내 이미지를 사용하는데, 폴더에 아직 이미지가 없습니다.',
  'studio.picture.hint':
    '아래 ‘장면의 이미지’에서 선택하세요. 어떤 사진이든 됩니다.',
  'studio.picture.title': '장면의 이미지',
  'studio.picture.lead':
    '이 장면에 필요한 이미지입니다. 각각 아무 사진이나 고르면 FluidEQ가 맞춰 넣습니다.',
  'studio.picture.pick': '사진을 선택하세요…',
  'studio.picture.replace': '변경…',
  'studio.picture.empty': '아직 사진이 없습니다',
  'studio.picture.size': '{width} × {height}',
  'studio.picture.unnamed': '이미지 {number}',
  'studio.picture.saving': '이미지를 저장하는 중…',
  'studio.picture.saved': '이미지를 장면에 넣었습니다.',
  'studio.picture.noSlot': '이 장면은 이미지를 사용하지 않습니다.',
  'studio.picture.askTitle': '채팅에서 요청하세요',
  'studio.picture.askExample':
    '“무대 뒤에 밤하늘 사진을.” 채팅이 이미지를 만들어 장면에 넣으면 여기에 나타나고, 내 사진으로 바꿀 수도 있습니다.',
  'studio.picture.badSlot':
    'pack.json이 FluidEQ가 만들 수 없는 이미지를 요구합니다. AI에게 단순한 파일 이름과 최대 4096 × 2048 크기로 해 달라고 요청하세요.',
  'studio.picture.tooLarge':
    '파일이 40 MB를 넘습니다. 더 작은 이미지를 선택하세요.',
  'studio.picture.unreadable':
    'FluidEQ가 이 이미지를 읽을 수 없었습니다. JPG나 PNG를 사용해 보세요.',
  'studio.picture.failed':
    '이미지를 프로젝트 폴더에 저장할 수 없었습니다. 다시 시도하세요.',
  'studio.notice.copyFailed':
    '클립보드를 사용할 수 없습니다. 아래에 프롬프트가 선택되어 있으니 Ctrl+C를 누르세요.',
  'studio.notice.added':
    '{name}이(가) 내 스타일의 ‘내가 만든’에 추가되었습니다.',
  'studio.notice.updated':
    '내 스타일의 ‘내가 만든’에 있는 {name}을(를) 업데이트했습니다.',
  'studio.notice.addFailed': '이 버전은 재생되어야 추가할 수 있습니다.',
  'studio.unfit.lead': '이 장면은 아직 재생되지 않습니다. {reason}',
  'studio.unfit.show': '문제 보기',
  'studio.unfit.noDaylight': '일광 컨트롤이 없습니다.',
  'studio.unfit.missingFile': '필요한 파일이 없습니다.',
  'studio.unfit.badJson': 'pack.json을 읽을 수 없습니다.',
  'studio.unfit.world': '3D 월드를 만들 수 없습니다.',
  'studio.unfit.tooLarge': '장면이 가질 수 있는 크기보다 큽니다.',
  'studio.unfit.compile': '셰이더가 컴파일되지 않습니다.',
  'studio.unfit.heavy': '이 컴퓨터에는 너무 무겁습니다.',
  'studio.unfit.unavailable': '이 컴퓨터에서는 그릴 수 없습니다.',
  'studio.unfit.file': '고쳐야 할 곳: {file}.',
  'studio.notice.signedOut': '이 장면을 내 스타일에 저장하려면 로그인하세요.',
  'studio.notice.saveFailed': '이 버전을 저장하지 못했습니다. 다시 시도하세요.',
  'studio.notice.exported':
    '{file} 파일이 준비되었습니다. 받은 사람은 누구나 FluidEQ에서 열 수 있습니다.',
  'studio.share.title': '내가 만든 장면 공유하기',
  'studio.share.lead':
    '내 장면은 계속 내 것입니다. 내보내면 다른 회원이 열어 볼 수 있으며, 장면을 소유해야 재생할 수 있습니다.',
  'studio.share.point1':
    '파일을 받은 사람은 장면이 게시된 뒤 크레딧으로 소유해야만 재생할 수 있습니다. 다시 팔 수는 없습니다.',
  'studio.share.point3':
    '셰이더의 주석은 제거되며, 장면에 내 표시 이름이 함께 들어갑니다.',
  'studio.share.read': '약관 읽기',
  'studio.share.cancel': '나중에',
  'studio.share.agree': '동의하고 내보내기',
  'studio.share.running': '내보내는 중…',
  'studio.export.offline':
    '내보내려면 인터넷 연결이 필요합니다. 연결한 뒤 다시 시도하세요.',
  'studio.export.rateLimited':
    '한 시간 동안 너무 많이 내보냈습니다. 나중에 다시 시도하세요.',
  'studio.export.refused':
    'FluidEQ가 이 버전을 받을 수 없었습니다. 표시된 문제를 고치고 저장하세요.',
  'studio.export.signedOut': '장면을 내보내려면 로그인하세요.',
  'studio.export.failed': '장면을 내보낼 수 없습니다. 다시 시도해 보세요.',
  'studio.export.officialCopy':
    '이 장면은 대부분 FluidEQ의 장면과 같습니다. 아이디어는 얼마든지 가져와도 되지만, 내보내기 전에 나만의 장면으로 만드세요.',
  'studio.inspect.title': '들여다볼 수 있는 FluidEQ 장면',
  'studio.inspect.body':
    '어떻게 만들었는지 보고 내 장면의 아이디어를 얻으세요. 여기서는 무엇이든 바꿔 볼 수 있지만, 내 스타일에 추가하거나 게시하거나 내보낼 수는 없습니다.',
  'studio.inspect.locked':
    '들여다보기 위해 연 FluidEQ 장면입니다. 내 스타일에 추가하거나 게시하거나 내보낼 수 없습니다.',
  'studio.memberCopy.title': '{maker} 님의 장면, 들여다보기용',
  'studio.memberCopy.titleNoName': '회원의 장면, 들여다보기용',
  'studio.memberCopy.body':
    '버전 {version}의 내 사본으로, 읽고 변경을 시험해 볼 수 있습니다. 갤러리의 장면은 절대 바뀌지 않으며, 이 사본은 내 룩에 추가하거나 게시하거나 내보낼 수 없습니다.',
  'studio.export.banned': '이 계정은 더 이상 장면을 공유할 수 없습니다.',
  'studio.export.outdated':
    '약관이 새 버전으로 바뀌었습니다. FluidEQ를 업데이트해 읽어 본 뒤 내보내세요.',
  'studio.import.done': '{author} 님의 {name}이(가) 내 스타일에 있습니다.',
  'studio.import.doneAnonymous': '{name}이(가) 내 스타일에 있습니다.',
  'studio.import.own':
    '{name}은(는) 내가 만든 장면이며, 다시 내 스타일에 들어왔습니다.',
  'studio.import.ownRestored':
    '{name}은(는) 내가 만든 장면입니다. 내 스타일에 다시 들어왔고, 여기서 열려 있으니 이어서 작업하세요.',
  'studio.import.unreadable': '해당 파일은 FluidEQ 장면이 아닙니다.',
  'studio.import.signedOut': '장면 파일을 열려면 로그인하세요.',
  'studio.new.signedOut': '프로젝트를 시작하려면 로그인하세요.',
  'studio.import.changed':
    '내보낸 뒤에 파일이 변경되어 FluidEQ에서 재생하지 않습니다.',
  'studio.import.blocked': '그 장면은 더 이상 사용할 수 없습니다.',
  'studio.idea.line.label': '빛나는 선',
  'studio.idea.line.text':
    '스튜디오 장비처럼 정밀한 스펙트럼 분석기: 그래프의 실제 주파수 위로 빛나는 선 하나가 지나가고, 모든 주파수가 그리드의 자기 선 바로 위, 그래프 옆 dB 눈금의 제 높이에 있으며, 그래프 전체를 끝에서 끝까지 가로지릅니다. 선 아래에는 부드러운 채움이 음악에 맞춰 숨 쉬고, 조금 더 어두운 두 번째 선이 방금 음악이 지나간 자리에 남으며, 모든 것이 윤이 나는 검은 바닥에 비칩니다. 선은 저음의 파랑에서 고음의 금빛으로 따뜻해집니다. 무음일 때는 평평하고 고요하게 쉽니다. 빛, 부드러움, 선 두께 슬라이더.',
  'studio.idea.mirror.label': '거울 파형',
  'studio.idea.mirror.text':
    '스튜디오 편집기 같은 파형: 스펙트럼을 가늘게 빛나는 중심선 위아래로 비친 파형으로 그리고, 모든 주파수가 그리드의 자기 선 위에, 위쪽 절반은 dB 눈금의 제 레벨에, 아래쪽 절반은 그 반사로, 그래프 전체를 끝에서 끝까지 그립니다. 저음의 깊은 보라가 고음에서 얼음 같은 파랑으로 바뀌고, 물마루에는 부드러운 빛이 흐릅니다. 무음일 때는 가늘고 고요한 선 하나로 남습니다. 빛, 부드러움, 반사 깊이 슬라이더.',
  'studio.idea.peaks.label': '피크 막대',
  'studio.idea.peaks.text':
    '3분의 1 옥타브 너비의 막대가 각각 그래프 그리드에서 자기 주파수 바로 위에 서서 dB 눈금이 말하는 높이까지 오르고, 위에는 밝은 캡이 잠시 꼭대기에 머물렀다가 천천히 내려옵니다. 줄은 그래프 전체를 끝에서 끝까지 이어지고, 그것을 비추는 어둡고 윤이 나는 바닥 위에 섭니다. 저음의 분홍에서 금빛을 지나 고음의 청록까지. 무음일 때는 막대가 캡을 얹은 짧은 그루터기로 쉽니다. 막대 너비, 피크 홀드, 빛 슬라이더.',
  'studio.idea.led.label': 'LED 미터',
  'studio.idea.led.text':
    '그래프 위의 진짜 LED 레벨 미터: 3분의 1 옥타브마다 작은 불빛 세그먼트 기둥이 하나씩, 각각 그리드의 자기 주파수 위에서 dB 눈금상의 음악 레벨까지 켜지고, 아래는 초록, 위는 호박색, 0 dB 근처는 빨강이며, 꺼진 세그먼트도 희미하게 보입니다. 기둥은 그래프 전체를 끝에서 끝까지 늘어서고, 피크 세그먼트가 잠깐 꼭대기에 머물렀다가 떨어집니다. 무음일 때는 꺼진 세그먼트만 보입니다. 세그먼트 크기, 피크 홀드, 밝기 슬라이더.',
  'studio.idea.scope.label': '오실로스코프',
  'studio.idea.scope.text':
    '스펙트럼의 오실로스코프 궤적: 그래프의 실제 주파수 위로 형광 초록의 가는 빔이 지나가고, 각각 그리드의 자기 선 위, dB 눈금의 제 높이에서 그래프 전체를 끝에서 끝까지 가로지르며, 방금 음악이 지나간 자리에 사라져 가는 잔광을 남깁니다. 빔 주위의 부드러운 번짐과 깊은 검은 화면의 희미한 주사선. 무음일 때는 빔이 평평하고 고요하게 쉽니다. 빔 두께, 잔광, 빛 슬라이더.',
  'studio.idea.fill.label': '부드러운 스펙트럼',
  'studio.idea.fill.text':
    '부드럽게 채워진 모양의 스펙트럼: 매끈하고 둥근 몸체가 그래프 바닥에서 각 주파수의 dB 눈금 레벨까지, 그리드의 자기 선 위로 솟아 그래프 전체를 끝에서 끝까지 덮습니다. 꼭대기는 빛나고, 몸체는 위의 선명한 색에서 바닥 근처의 거의 검은색으로 옅어지며, 색은 음악과 함께 천천히 흐릅니다. 무음일 때는 낮고 고요하게 누워 있습니다. 부드러움, 빛, 색 슬라이더.',
  'studio.idea.city.label': '네온 스카이라인',
  'studio.idea.city.text':
    '비 갠 밤, 네온 도시의 스카이라인. 빌딩들이 내 스펙트럼입니다: 각각 그래프 그리드에서 자기 주파수 위에 서서 dB 눈금이 말하는 높이까지 오르고, 스카이라인은 그래프 전체를 끝에서 끝까지 이어집니다. 창문은 중음에 맞춰 깜박이고, 옥상 신호등은 비트에 맞춰 점멸하며, 젖은 거리가 모든 것을 비춥니다. 무음일 때는 빌딩들이 어둡고 낮게 쉽니다. 비, 창문, 네온 빛 슬라이더.',

  'studio.change.bass.label': '저음에 더 큰 펀치',
  'studio.change.bass.text':
    '장면이 저음에 더 반응하게 해 주세요. 킥과 베이스 음이 빛, 광채, 맥동으로 더 세게 때려 저역이 잘 느껴지게, 하지만 무엇도 그리드 선이나 dB 눈금의 높이에서 들어 올리지 말고요.',
  'studio.change.peaks.label': '머무는 피크',
  'studio.change.peaks.text':
    '머무는 피크를 추가해 주세요. 모든 주파수에서 음악 위에 밝은 표시가 가장 높은 곳에 잠시 머물렀다가 천천히 내려오고, 각각 그리드의 자기 선 위, dB 눈금에 맞게요.',
  'studio.change.smooth.label': '더 부드러운 선',
  'studio.change.smooth.text':
    '선과 꼭대기를 더 부드럽게 해 주세요. 스펙트럼을 곡선으로 읽고 옥타브의 일부 폭으로 다듬어 떨리지 않고 흐르게, 어떤 주파수도 그리드 선에서 옮기지 말고요.',
  'studio.change.glow.label': '큰 소리에 빛',
  'studio.change.glow.text':
    '큰 순간에 빛을 더해 주세요. 음악의 가장 큰 부분이 빛으로 피어났다가 다시 차분해지게, 빛은 꼭대기보다 은은하게 해서 dB 눈금이 여전히 읽을 수 있게, 깜박임은 없이요.',
  'studio.change.calm.label': '조용할 땐 차분하게',
  'studio.change.calm.text':
    '조용한 부분에서는 장면을 차분하게 해 주세요. 음악이 작을 때는 움직임을 줄이고 빛을 부드럽게, 변화를 느리게, 커지면 원래의 생기를 돌려주세요.',
  'studio.change.colours.label': '새 색상',
  'studio.change.colours.text':
    '장면에 어울리는 새 색상 팔레트를 주세요. 밤에도 낮에도 똑같이, 음악 각 부분의 색은 그 주파수에 묶어 두고요.',
  'studio.change.edges.label': '양쪽 끝까지',
  'studio.change.edges.text':
    '보기 메뉴의 모든 범위에서 장면이 그래프 양쪽 끝까지 닿게 해 주세요. 가장 넓은 범위에서 그래프는 10 Hz에서 30 kHz까지, 스펙트럼의 20 Hz와 20 kHz 바깥까지 갑니다. 선과 그 몸체와 바닥을 패널 가장자리까지 이어 빈 띠를 절대 남기지 말고, 그다음 check_grid를 통과할 때까지 실행해 주세요.',
  'studio.prompt.label': 'AI 프롬프트',
  'studio.hears.level': '전반적인 음량',
  'studio.hears.beat': '모든 비트마다 한 번씩 오는 펄스',
  'studio.hears.bass': '베이스 라인과 킥 드럼',
  'studio.hears.mid': '목소리와 화음',
  'studio.hears.treble': '하이햇과 에어',
  'studio.hears.voice': '노래하는 목소리: 입을 얼마나 벌렸는지와 음높이',
  'studio.hears.spectrum':
    '10 Hz부터 측정된 곳까지의 모든 주파수입니다. 빗금은 아무것도 측정되지 않은 곳입니다.',
  'studio.hears.accent': '몇 초에 한 번 오는 드문 큰 순간',
  'studio.hears.balance': '음악이 왼쪽과 오른쪽 중 어디로 쏠리는지',
  'studio.hears.width': '스테레오가 얼마나 넓은지',
  'studio.hears.tempo':
    '음악의 시계: 마디의 네 박자, 지금 몇 번째 박자인지, 그리고 BPM으로 나타낸 템포',
  'studio.hears.sure':
    '시계가 비트를 얼마나 확신하는지. 낮아지면 춤추는 움직임이 차분해집니다',
  'studio.hears.kick': '킥 드럼, 칠 때마다',
  'studio.hears.snare': '스네어와 클랩, 칠 때마다',
  'studio.hears.hats': '하이햇과 심벌, 칠 때마다',
  'studio.hears.momentum':
    '음악이 돌리는 바퀴: 킥과 큰 소리에 빨라지고, 저절로 느려집니다',
  'studio.hears.intensity': '노래의 이 부분이 얼마나 강렬한지',
  'studio.hears.build': '무언가를 향해 고조되는 노래',
  'studio.hears.drop':
    '드롭이 터지는 순간. 숫자로 세므로 매번 다르게 보이게 할 수 있습니다',
  'studio.status.problem':
    '최근 저장본이 재생되지 않습니다. 무대에서는 마지막으로 작동한 저장본을 유지합니다.',
  'studio.status.waiting':
    '아직 재생되는 것이 없습니다. 작동하는 저장본을 기다리는 중입니다.',
  'studio.line.unpublished': '이 컴퓨터에만 있습니다. 아직 갤러리에 없습니다.',
  'studio.line.same':
    '버전 {version}이(가) 갤러리에 있으며, 지금 보이는 그대로입니다.',
  'studio.line.changed':
    '버전 {version}이(가) 갤러리에 올라간 뒤로 장면을 바꿨습니다.',
  'studio.line.elsewhere':
    '버전 {version}이(가) 갤러리에 있습니다. 이 컴퓨터에서는 그 뒤로 바뀌었는지 알 수 없습니다.',
  'studio.line.inGallery': '버전 {version}이(가) 갤러리에 있습니다.',
  'studio.line.review':
    '버전 {version}이(가) 검토를 기다리고 있습니다. 그때까지 갤러리에는 버전 {live}이(가) 남습니다.',
  'studio.line.firstReview':
    '버전 {version}이(가) 검토를 기다리고 있습니다. 승인되면 갤러리에 올라갑니다.',
  'studio.line.rejected':
    '버전 {version}이(가) 승인되지 않았습니다. 갤러리에는 아직 버전 {live}이(가) 있습니다.',
  'studio.line.firstRejected':
    '버전 {version}이(가) 승인되지 않아 갤러리에 없습니다.',
  'studio.line.sending': '버전 {version}을(를) 검토용으로 보내는 중…',
  'studio.line.failed':
    '버전 {version}이(가) 갤러리에 도착하지 않았습니다. {reason}',
  'studio.line.serverSaid': '서버 응답: {said}',
  'studio.line.tryAgain': '다시 시도',
  'studio.line.unknown': '지금은 갤러리를 확인할 수 없습니다.',
  'studio.line.inspect': '이 장면의 버전 {version}.',
  'studio.line.seeWhy': '이유 보기',
  'studio.line.seeSuggestion': '제안 보기',
  'studio.line.inLooks': '내 스타일에 있음',
  'studio.line.looksOlder': '내 스타일에 이전 사본이 있음',
  'studio.version.group': '버전',
  'studio.version.looksCurrent': '내 스타일에 바로 이 장면이 있습니다.',
  'studio.version.looksBehind':
    '내 스타일에 버전 {version}의 이전 저장본이 있습니다. ‘내 스타일에 추가’를 누르면 최신 상태가 됩니다.',
  'studio.empty': '아직 표시할 항목이 없습니다.',
  'studio.stage.label': '{name}, 실시간 재생 중',
  'studio.stage.ultraBand': '울트라와이드 그래프',
  'studio.stage.ultraRest': '앱 뒤의 나머지 창',
  'studio.stage.ultraWhole': '전체 화면',
  'studio.stage.ultraWholeHint': '앱 뒤에 있는 부분도 원래 밝기로 표시합니다',
  'studio.stage.resize': '미리보기 크기를 조정하려면 드래그하세요.',
  'studio.stage.zoomHint':
    'Ctrl + 휠로 확대/축소, Space를 누른 채 드래그해 이동',
  'studio.stage.startTitle': '여기서 장면이 재생됩니다.',
  'studio.stage.startBody':
    '프로젝트를 시작하면 FluidEQ가 이미 움직이는 장면이 든 폴더를 만듭니다. 거기서부터 AI가 바꿔 나갑니다.',
  'studio.meters.title': '지금 들리는 것',
  'studio.meters.sound': '소리',
  'studio.meters.rhythm': '리듬',
  'studio.meters.song': '노래',
  'studio.meter.level': '레벨',
  'studio.meter.beat': '비트',
  'studio.meter.bass': '저음',
  'studio.meter.mid': '중음',
  'studio.meter.treble': '고음',
  'studio.meter.voice': '목소리',
  'studio.meter.voiceNotes': 'C C♯ D D♯ E F F♯ G G♯ A A♯ B',
  'studio.meter.accent': '악센트',
  'studio.meter.balance': '밸런스',
  'studio.meter.width': '폭',
  'studio.meter.tempo': '템포',
  'studio.meter.sure': '신뢰도',
  'studio.meter.kick': '킥',
  'studio.meter.snare': '스네어',
  'studio.meter.hats': '하이햇',
  'studio.meter.momentum': '회전',
  'studio.meter.intensity': '강도',
  'studio.meter.build': '고조',
  'studio.meter.drop': '드롭',
  'studio.test.title': '장면을 시험하는 중',
  'studio.ship.title': '준비가 되면',
  'studio.work.label': '장면 작업하기',
  'studio.work.make': 'AI로 만들기',
  'studio.work.pictures': '이미지',
  'studio.work.animations': '애니메이션',
  'studio.animation.title': '장면의 애니메이션',
  'studio.animation.lead':
    '각 애니메이션은 장면에서처럼 재생됩니다. 하나를 열면 프레임을 하나씩 넘겨 보고, 땅 위에서 시험하고, 크게 볼 수 있습니다.',
  'studio.animation.hint':
    '더 필요하세요? 장면 채팅이 장면의 이미지를 움직이거나, 가져온 프레임을 배치합니다.',
  'studio.animation.askChat': '장면 채팅에 요청',
  'studio.animation.askDraft': '다음 애니메이션을 만들어 줘: ',
  'studio.animation.emptyTitle': '아직 애니메이션이 없습니다',
  'studio.animation.emptyText':
    '장면 채팅에 요청하세요. 장면의 이미지를 움직이거나, 가져온 프레임을 배치합니다. 스프라이트 시트, GIF, Aseprite 파일은 가져오기로 불러올 수 있습니다.',
  'studio.animation.menu': '{name} 더 보기',
  'studio.animation.menuOpen': '열기',
  'studio.animation.menuRename': '이름 바꾸기',
  'studio.animation.menuShow': '폴더에서 보기',
  'studio.animation.menuDelete': '삭제',
  'studio.animation.removing': '채팅이 제거하는 중',
  'studio.animation.renameTitle': '애니메이션 이름 바꾸기',
  'studio.animation.renameLead':
    '파일, 시트, 기록이 새 이름을 갖습니다. 장면은 그대로 재생됩니다.',
  'studio.animation.renameRule':
    '영문 소문자, 숫자, 하이픈을 쓰고 영문자로 시작하세요(최대 40자).',
  'studio.animation.renameTaken':
    '{name}(이)라는 다른 애니메이션이 이미 있습니다.',
  'studio.animation.renameFailed':
    '이름을 바꿀 수 없었습니다. 다시 시도하세요.',
  'studio.animation.deleteTitle': '{name}을(를) 삭제할까요?',
  'studio.animation.deleteLead':
    '장면이 이것을 쓰고 있을 수 있습니다. 장면 채팅이 이것을 제거하고 장면이 쓰는 모든 곳을 고쳐서 망가진 채로 남는 것이 없게 합니다.',
  'studio.animation.unused': '장면에서 쓰지 않음',
  'studio.animation.deleteLeadUsed':
    '장면이 이것을 씁니다. 장면 채팅이 이것을 제거하고 장면이 쓰는 모든 곳을 고쳐서 망가진 채로 남는 것이 없게 합니다.',
  'studio.animation.deleted': '{name}을(를) 삭제했습니다.',
  'studio.animation.undeleteTaken':
    '{name}을(를) 되돌릴 수 없습니다. 다른 애니메이션이 지금 그 이름을 쓰고 있습니다.',
  'studio.animation.deleteFailed':
    '{name}을(를) 바꿀 수 없었습니다. 다시 시도하세요.',
  'studio.animation.deleteAsk': '채팅에 제거 요청',
  'studio.animation.deleteRequest':
    '이 프로젝트에서 애니메이션 “{name}”({file}과 그 시트)을 제거하고, 장면이 쓰는 모든 곳을 고쳐서 망가진 채로 남는 것이 없게 해 줘.',
  'studio.animation.history': '버전',
  'studio.animation.undo': '실행 취소',
  'studio.animation.redo': '다시 실행',
  'studio.animation.original': '원본으로 되돌리기',
  'studio.animation.meta': '{count}프레임 · {fps}fps · 반복',
  'studio.animation.metaOnce': '{count}프레임 · {fps}fps · 한 번 재생',
  'studio.animation.open': '{name} 열기',
  'studio.animation.unreadable': '그림을 읽을 수 없습니다',
  'studio.animation.back': '애니메이션',
  'studio.animation.frameOf': '프레임 {frame} / {count}',
  'studio.animation.frameLabel': '{name}, 프레임 {frame}',
  'studio.animation.background': '배경',
  'studio.animation.ground.none': '없음',
  'studio.animation.ground.ground': '땅',
  'studio.animation.ground.sky': '하늘',
  'studio.animation.ground.water': '물',
  'studio.animation.slope': '땅의 기울기',
  'studio.animation.slope.flat': '평지',
  'studio.animation.slope.up': '오르막',
  'studio.animation.slope.down': '내리막',
  'studio.animation.baseline': '기준선 · 발이 이 선을 딛습니다',
  'studio.animation.backgroundNote':
    '배경은 여기서 작업할 때만 쓰입니다. 카드, 장면, 게시된 것에는 동물만 보입니다.',
  'studio.animation.previous': '이전 프레임',
  'studio.animation.next': '다음 프레임',
  'studio.animation.play': '재생',
  'studio.animation.playLoops': '일시 정지할 때까지 반복 재생합니다',
  'studio.animation.repeatsHere':
    '장면에서는 한 번 재생됩니다. 여기서는 보기 쉽도록 반복합니다.',
  'studio.animation.pause': '일시정지',
  'studio.animation.speed': '속도',
  'studio.animation.fps': '{fps}fps',
  'studio.animation.asMade': '만들어진 속도',
  'studio.animation.onion': '이전 프레임 표시',
  'studio.animation.strip': '모든 프레임',
  'studio.animation.frame': '프레임 {frame}',
  'studio.animation.expand': '크게 보기',
  'studio.animation.close': '스튜디오로 돌아가기',
  'studio.animationImport.formats':
    '스프라이트 시트, 움직이는 GIF·PNG·WebP, Aseprite 파일, 프레임마다 한 장씩인 그림, 또는 TexturePacker·Phaser·Aseprite JSON이 딸린 시트.',
  'studio.animationImport.button': '가져오기',
  'studio.animationImport.drop': '놓아서 가져오기',
  'studio.animationImport.title': '애니메이션 가져오기',
  'studio.animationImport.lead':
    '재생되는 모습을 확인한 뒤 추가하세요. 장면 채팅이 만드는 애니메이션처럼 장면의 art 폴더에 시트로 저장됩니다.',
  'studio.animationImport.reading': '{file} 읽는 중…',
  'studio.animationImport.kind.grid': '스프라이트 시트를 프레임으로 자릅니다:',
  'studio.animationImport.kind.atlas':
    'JSON에 따라 자른 시트로, 각 프레임의 길이는 파일에 적힌 대로입니다.',
  'studio.animationImport.kind.animated':
    '움직이는 그림으로, 각 프레임의 길이는 파일에 적힌 대로입니다.',
  'studio.animationImport.kind.aseprite':
    'Aseprite 파일: 보이는 레이어, 태그, 각 프레임의 길이는 파일에 적힌 대로입니다.',
  'studio.animationImport.kind.sequence':
    '프레임마다 한 장씩인 그림을 이름 순서대로 씁니다.',
  'studio.animationImport.columns': '가로',
  'studio.animationImport.rows': '세로',
  'studio.animationImport.count': '프레임',
  'studio.animationImport.gridFound':
    '프레임 사이의 빈 곳에서 읽었습니다. 선이 프레임 사이에 오지 않으면 바꾸세요.',
  'studio.animationImport.gridGuess':
    '시트에 가로·세로로 프레임이 몇 개인지, 모두 몇 개인지 정하세요. 선이 각 프레임을 자르는 위치를 보여 줍니다.',
  'studio.animationImport.clips': '이 파일의 애니메이션',
  'studio.animationImport.include': '이것 추가',
  'studio.animationImport.name': '이름',
  'studio.animationImport.nameRule':
    '영문 소문자, 숫자, 하이픈을 쓰고 영문자로 시작하세요.',
  'studio.animationImport.nameTaken':
    '이 장면에는 이미 {name}(이)라는 애니메이션이 있습니다.',
  'studio.animationImport.loop': '반복',
  'studio.animationImport.saved': '{file}(으)로 저장',
  'studio.animationImport.add': '장면에 추가',
  'studio.animationImport.addCount': '애니메이션 {count}개 추가',
  'studio.animationImport.cancel': '취소',
  'studio.animationImport.again': '다른 파일 선택',
  'studio.animationImport.refused.mixed':
    '한 번에 한 애니메이션의 파일만 고르세요: 그림 한 장, 시트와 그 JSON, 또는 프레임마다 한 장씩인 그림.',
  'studio.animationImport.refused.tooLarge':
    '{file}은(는) 너무 커서 가져올 수 없습니다. 그림은 40MB, JSON은 4MB까지입니다.',
  'studio.animationImport.refused.tooMany':
    '{most}프레임이 넘습니다. 애니메이션이 가질 수 있는 최대치입니다.',
  'studio.animationImport.refused.unreadable':
    '{file}을(를) 한 변이 16384픽셀 이하인 PNG, JPEG, WebP, GIF, Aseprite 파일로 읽을 수 없습니다.',
  'studio.animationImport.refused.noFrames':
    '{file}에는 함께 고른 그림 안에 들어가는 프레임이 없습니다.',
  'studio.animationImport.failed.full':
    '이 장면에는 이미 애니메이션이 {most}개 있어 더 넣을 수 없습니다.',
  'studio.animationImport.failed.write':
    '{name}을(를) 장면 폴더에 쓸 수 없습니다.',
  'studio.animationImport.failed.closed':
    '애니메이션을 추가하기 전에 장면이 닫혔습니다.',
  'studio.work.tune': '튜닝',
  'studio.ship.more': '더보기',
  'studio.signals.title': '오디오 미리보기',
  'studio.signals.hint':
    '사용자는 언제나 자기 음악에 반응하는 장면을 봅니다. 테스트 신호는 이 미리보기에만 쓰이며, 저장되거나 게시되지 않고 내 오디오도 바꾸지 않습니다.',
  'studio.signal.live': '내 음악',
  'studio.signal.silence': '무음',
  'studio.signal.bass': '저음',
  'studio.signal.mid': '중음',
  'studio.signal.treble': '고음',
  'studio.signal.beat': '비트',
  'studio.signal.accent': '악센트',
  'studio.signal.showcase': '시뮬레이션된 믹스',
  'studio.signalHint.live':
    '이 컴퓨터에서 재생 중인 소리입니다. 그래프에서 장면이 듣게 될 그대로입니다.',
  'studio.signalHint.silence':
    '아무 소리도 없습니다. 좋은 장면은 이때 천천히 흐르기만 하며 쉽니다.',
  'studio.signalHint.bass':
    '재생 중인 소리의 저음만 남깁니다. 저음에 맞춰 무엇이 움직이는지 보여 줍니다.',
  'studio.signalHint.mid': '재생 중인 소리의 중음만 남깁니다: 목소리와 화음.',
  'studio.signalHint.treble':
    '재생 중인 소리의 고음만 남깁니다: 하이햇과 에어.',
  'studio.signalHint.beat': '118 BPM으로 비트마다 킥이 울립니다.',
  'studio.signalHint.accent':
    '7.5초마다 한 번, 후렴이 터지는 듯한 큰 순간이 옵니다.',
  'studio.signalHint.showcase':
    '커버를 찍을 때처럼 모든 채널이 한꺼번에 바쁘게 움직입니다.',
  'studio.meters.heard': '재생된 소리',
  'studio.meters.got': '장면이 받는 값',
  'studio.settings.title': '장면 설정',
  'studio.settings.controls': '컨트롤',
  'studio.settings.controlsLead':
    '이 장면에 들어 있는 슬라이더이며, 코드에 적힌 이름 그대로 표시됩니다.',
  'studio.settings.response': '음악에 반응하는 방식',
  'studio.settings.responseLead':
    '장면이 듣기 전에 소리를 조절합니다. 100%와 0에서는 음악을 있는 그대로 듣습니다.',
  'studio.settings.ambient': '창 위의 요소',
  'studio.settings.ambientLead':
    '앰비언트 모드에서 이 장면이 앱 주위에 더하는 것입니다.',
  'studio.settings.ambientOff': '이것을 보려면 창 색상을 앰비언트로 바꾸세요.',
  'studio.settings.sensitivity': '감도',
  'studio.settings.sensitivityHint':
    '얼마나 강하게 반응할지 정합니다. 조용한 곡에는 높이고, 큰 곡에서 계속 최대에 붙어 있으면 낮추세요.',
  'studio.settings.threshold': '임계값',
  'studio.settings.thresholdHint':
    '이 값보다 작은 소리는 듣지 않으므로, 조용한 부분에서 쉴 수 있습니다.',
  'studio.settings.attack': '어택',
  'studio.settings.attackHint':
    '들리는 소리에 맞춰 얼마나 빨리 커지는지 정합니다. 짧으면 즉각 반응하고, 길면 서서히 커집니다.',
  'studio.settings.release': '릴리스',
  'studio.settings.releaseHint':
    '얼마나 천천히 가라앉는지 정합니다. 길면 소리가 날 때마다 잔광이 남습니다.',
  'studio.settings.percent': '{percent}%',
  'studio.settings.ms': '{ms}ms',
  'studio.settings.reset': '재설정',
  'studio.settings.undo': '실행 취소',
  'studio.settings.undoHint': '재설정하기 전의 설정으로 되돌립니다.',
  'studio.settings.resetsToScene':
    '재설정하면 장면 자체의 설정으로 돌아갑니다.',
  'studio.settings.resetsToPublished':
    '재설정하면 게시한 버전 {version}의 설정으로 돌아갑니다.',
  'studio.settings.carries':
    '손을 떼면 장면에 저장되며, 내 스타일과 갤러리에도 반영됩니다.',
  'studio.settings.saving': '장면에 저장 중…',
  'studio.settings.saved': '장면에 저장했습니다.',
  'studio.settings.savedLook': '장면과 내 스타일의 사본에 저장했습니다.',
  'studio.settings.failed': '설정을 저장할 수 없습니다. 다시 시도해 보세요.',
  'studio.picture.adjust': '프레임 맞추기…',
  'studio.framing.title': '“{name}” 프레임 맞추기',
  'studio.framing.hint':
    '드래그하면 사진이 움직입니다. 스크롤하거나 슬라이더로 확대·축소하세요.',
  'studio.framing.stage':
    '제자리에 놓인 {name}. 화살표 키로 사진을 옮기고, +와 −로 확대·축소합니다.',
  'studio.framing.role': '사진 프레임 맞추기',
  'studio.framing.fit': '사진 맞춤 방식',
  'studio.framing.cover': '공간 채우기',
  'studio.framing.contain': '전체 사진',
  'studio.framing.zoom': '줌',
  'studio.framing.percent': '{percent}%',
  'studio.framing.reset': '장면이 제안하는 대로',
  'studio.framing.another': '다른 사진…',
  'studio.framing.cancel': '취소',
  'studio.framing.use': '이 사진 사용',
  'studio.framing.saving': '저장 중…',
  'studio.size.full': '전체 화면',
  'studio.size.ultraWide': '울트라와이드 그래프',
  'studio.size.ultraWideHint':
    '가로 3440픽셀 울트라와이드 모니터의 EQ 그래프에 표시되는 그대로의 장면입니다. 너비가 높이의 5.5배입니다.',
  'studio.size.player': '컴팩트 플레이어',
  'studio.size.playerHint':
    '컴팩트 플레이어의 틀에 담긴 장면입니다. 열 전체에서 곡 정보와 컨트롤이 있는 위쪽 패널에 맞춰지고, 그 아래로 창의 나머지 부분까지 이어집니다.',
  'studio.size.playerParts': '플레이어 겹치기',
  'studio.size.playerPartsHint':
    '컴팩트 플레이어의 곡 정보, 컨트롤, 반투명 패널을 플레이어와 똑같이 장면 위에 겹칩니다. 끄면 플레이어의 틀에 장면만 표시됩니다.',
  'studio.size.workPane': '작업 패널',
  'studio.size.workPaneHint': '조정, 코드 등을 장면 위에',
  'studio.size.workPaneHeight': '작업 패널 높이',
  'studio.size.hidePane': '작업 패널 숨기기',
  'studio.size.chat': '채팅',
  'studio.size.chatHint': 'AI와의 채팅을 장면 옆에',
  'studio.size.exit': '전체 화면 종료',
  'studio.wave.title': '그래프의 파형',
  'studio.wave.hint':
    '장면에 저장되고 함께 게시되므로, 내가 맞춰 둔 그대로 열립니다. 사용하는 사람은 그래프의 보기에서 바꾸거나 원래대로 되돌릴 수 있습니다. 낮은 파형이나 가운데까지 올린 파형처럼 극단적인 값도 시험해 보세요.',
  'studio.tint.label': '이 장면을 적용한 FluidEQ',
  'studio.brightness.hint':
    '앱 전체의 밝기이며, 창 색상에 있는 것과 같은 슬라이더입니다. 모든 장면은 0에서 밤, 100에서 한낮이 됩니다. 게시하기 전에 양쪽 끝을 모두 시험해 보세요.',
  'studio.tint.hint':
    '여기에서 작업하는 동안에만 적용되며 그래프의 창 색상은 설정한 대로 유지됩니다. 두 가지 모두 창에 이 장면의 색상을 입히고, 두 번째는 장면의 요소를 창 주위에 띄우기까지 해서 모든 청취자가 느끼는 대로 보고 느낄 수 있습니다.',
  'studio.tint.short': '여기에서 작업하는 동안에만 적용됩니다.',
  'studio.grid.label': '그래프 그리드 표시',
  'studio.grid.hint':
    '장면 위에 주파수 선과 레벨 선을 그래프에서와 같은 여백으로 표시합니다. 파형과 장면의 각 부분이 어디에 오는지 재 볼 수 있습니다.',
  'studio.scale.label': '주파수 범위와 기울기',
  'studio.scale.hint':
    '그래프가 보여 주는 주파수와 장면이 듣는 스펙트럼의 기울기',
  'studio.scale.note':
    '그래프의 보기 메뉴와 같은 설정입니다. 그곳도 함께 바뀝니다.',
  'studio.performance.title': '성능',
  'studio.performance.hint':
    '그래프와 이 무대에 하나의 선택: 그래프 메뉴와 같은 항목입니다.',
  'studio.cost.full': '원활하게 실행',
  'studio.cost.reading': '{ms} ms · {fps} fps · {size}%',
  'studio.cost.readingRate': '{fps}fps · {size}%',
  'studio.cost.scaled': '{percent}% 크기로 그려짐',
  'studio.cost.heavy': '이 컴퓨터에는 너무 무거움',
  'studio.cost.unavailable': '이 컴퓨터는 지금 장면을 그릴 수 없습니다',
  'studio.file.pack': 'pack.json',
  'studio.file.source': '셰이더',
  'studio.file.artwork': '그림',
  'studio.file.world': '3D 월드',
  'studio.problem.heading': '이 버전은 아직 재생할 수 없습니다',
  'studio.problem.line': '{file}, {line}번째 줄',
  'studio.problem.too-large': '셰이더가 256 KB를 넘습니다.',
  'studio.problem.unterminated-comment': '/* 주석이 닫히지 않았습니다.',
  'studio.problem.preprocessor':
    '#으로 시작하는 줄은 쓸 수 없습니다. #define 대신 const를 사용하세요.',
  'studio.problem.non-ascii': '주석 밖에서는 ASCII 문자만 쓸 수 있습니다.',
  'studio.problem.while':
    'while 루프는 쓸 수 없습니다. 횟수가 정해진 for 루프를 사용하세요.',
  'studio.problem.do':
    'do 루프는 쓸 수 없습니다. 횟수가 정해진 for 루프를 사용하세요.',
  'studio.problem.main':
    '장면에서 main()을 정의하면 안 됩니다. FluidEQ가 작성합니다.',
  'studio.problem.loop-shape':
    '루프는 정해진 숫자에서 정해진 숫자까지 세어야 합니다.',
  'studio.problem.loop-bound': '128번 넘게 도는 루프가 있습니다.',
  'studio.problem.loop-assign':
    '루프가 자신의 카운터를 바꾸거나, out 또는 inout 매개변수가 있는 함수에 넘깁니다. 대신 사본을 넘기세요.',
  'studio.problem.loop-budget':
    '루프 안의 루프와 그 안에서 호출하는 함수가 픽셀마다 너무 많이 실행됩니다. 중첩을 줄이거나 반복 횟수를 줄이세요.',
  'studio.problem.entry-point': 'vec4 sceneColour(vec2 uv) 함수가 없습니다.',
  'studio.problem.not-a-pack': 'FluidEQ가 읽을 수 있는 장면이 아닙니다.',
  'studio.problem.bad-id': 'id는 소문자, 숫자, 하이픈으로 2~48자여야 합니다.',
  'studio.problem.names-missing': '영어 이름이 필요합니다.',
  'studio.problem.name-too-long': '이름이 40자를 초과합니다.',
  'studio.problem.bad-swatch':
    'swatch에는 #00e5cf 같은 색상이 2~4개 필요합니다.',
  'studio.problem.bad-artwork':
    '이미지가 pack.json에 적힌 크기의 WebP가 아닙니다.',
  'studio.problem.bad-param':
    'params의 컨트롤에는 a-z, 0-9, _로 된 id와 영어 이름, 그리고 max보다 작은 min이 필요합니다.',
  'studio.problem.too-many-params':
    '장면의 params에는 컨트롤을 최대 8개까지 넣을 수 있습니다.',
  'studio.problem.bad-palette':
    'params의 팔레트에는 a-z, 0-9, _로 된 id, 영어 이름, #ff3030 같은 지점 2~8개가 필요합니다. positions를 쓴다면 지점마다 하나씩 0~1 사이에서 순서대로 적습니다.',
  'studio.problem.too-many-palettes':
    '장면의 params에는 팔레트를 2개까지만 둘 수 있습니다.',
  'studio.problem.bad-choice':
    'params의 선택 항목에는 a-z, 0-9, _로 된 id, 영어 이름, 영어 이름이 40자 이하인 옵션 2~8개가 필요합니다. min을 쓴다면 0, max는 옵션 수보다 하나 적게 적습니다.',
  'studio.problem.bad-colour':
    'params의 색에는 a-z, 0-9, _로 된 id, 영어 이름, #00b3a4 같은 값이 필요합니다. 장면에는 4개까지 둘 수 있습니다.',
  'studio.problem.bad-show-when':
    'params의 showWhen에는 선택 항목의 id와, 그 컨트롤을 보여 줄 옵션 번호를 적습니다(예: "style": [0, 2]). 선택 항목은 2개까지입니다.',
  'studio.problem.no-daylight':
    '모든 장면에는 params에 일광 컨트롤 {control}이(가) 있어야 하며, 0에서 밤, 100에서 낮을 그려야 합니다.',
  'studio.problem.bad-ambient':
    'pack.json의 앰비언트 요소나 컨트롤 일부가 제외되었습니다. 모양, 움직임, 색, 개수, 그리고 각 컨트롤이 움직이는 것을 확인하세요.',
  'studio.problem.bad-window-colours':
    'pack.json의 windowColours/windowColourStops에는 surface, accent, glow가 필요하며, 각각 #00e5cf 같은 색이어야 합니다.',
  'studio.windowColours.failed': '색을 저장하지 못했습니다. 다시 시도하세요.',
  'studio.windowColours.note':
    '장면에 저장되므로 재생하는 모든 사람이 이 색을 봅니다.',
  'studio.windowColours.none':
    '장면이 재생되면 FluidEQ가 그림에서 색을 뽑아냅니다. 직접 정하고 싶다면 AI에게 골라 달라고 하세요.',
  'studio.windowColours.title': '창 색',
  'studio.windowColours.sourceAi': '내 AI가 선택',
  'studio.windowColours.sourceYou': '내가 선택',
  'studio.windowColours.resetHint':
    '이 시간대의 색을 장면을 게시할 때의 색으로 되돌립니다',
  'studio.problem.bad-world':
    '이 3D 월드에는 이 버전에서 그릴 수 있는 것이 없습니다. 노드, 머티리얼, 수식을 확인하세요.',
  'studio.problem.bad-model':
    '3D 모델은 모든 버퍼와 이미지를 안에 담은 .glb여야 하며, 조명, 인스턴싱, 자체 압축이 없어야 합니다.',
  'studio.problem.model-too-heavy':
    '3D 모델을 모두 합해 삼각형이 500,000개를 넘거나 이미지가 1,600만 픽셀을 넘습니다.',
  'studio.problem.pack-too-large':
    '장면 전체가 10 MB를 넘습니다. 공유할 수 있는 최대 크기입니다. 더 가벼운 모델이나 더 작은 이미지를 사용하세요.',
  'studio.problem.bad-json': 'pack.json은 유효한 JSON이 아닙니다.',
  'studio.problem.missing-file': '장면에 필요한 파일이 없습니다.',
  'studio.problem.unsafe-path':
    '파일 이름은 경로 없이 이 폴더에 있는 파일의 이름이어야 합니다.',
  'studio.problem.file-too-large': '장면에 허용된 크기보다 큰 파일이 있습니다.',
  'studio.world.heading': '3D 월드는 그려지지 않고 하늘만 그려졌습니다',
  'studio.world.partial': '3D 월드의 일부가 빠졌습니다',
  'studio.worldNote.engine-missing':
    '여기서는 FluidEQ의 3D 엔진을 실행할 수 없어 하늘만 재생됩니다.',
  'studio.worldNote.engine-failed':
    '3D 엔진이 오류로 인해 중지되었습니다: {detail}',
  'studio.worldNote.engine-unsupported':
    '이 컴퓨터의 그래픽으로는 장면에 3D 월드를 그릴 수 없습니다.',
  'studio.worldNote.material':
    '머티리얼의 GLSL이 컴파일되지 않았습니다. 그래픽 드라이버의 메시지:',
  'studio.worldNote.model-refused':
    '모델 “{model}”은(는) FluidEQ가 읽을 수 없어 제외했습니다.',
  'studio.worldNote.model-unreadable':
    '모델 “{model}”를 읽을 수 없습니다: {detail}',
  'studio.compile.heading': '셰이더가 컴파일되지 않았습니다',
  'studio.compile.hint': '고쳐서 저장하거나, 오류를 AI에 붙여넣으세요.',
  'studio.compileNote.heading':
    '이 버전은 Windows에서 불러오는 데 오래 걸립니다',
  'studio.compileNote.repeated-subsystem':
    '“{name}”이(가) {sites}곳의 호출마다 다시 만들어집니다. 필요한 작업을 하나의 루프로 모으고 한 번만 호출하세요.',
  'studio.compileNote.nearest-offers':
    '“{name}”이(가) 유지하는 가장 가까운 것들의 목록이 {sites}곳에서 채워집니다. 모든 후보를 하나의 루프에 모아 한 번만 삽입하세요.',
  'studio.compileNote.loop-invariant':
    '이 루프는 매번 똑같은 작업을 다시 합니다. 루프 전에 한 번만 계산하세요.',
  'studio.compileNote.hint':
    '재생은 됩니다. AI에게 더 빨리 빌드되게 만들어 달라고 요청하세요.',
  'studio.heavy.body':
    '크기를 8분의 1로 줄여도 부드럽게 움직이지 않아, 화면이 멈추기 전에 FluidEQ가 중지했습니다. 루프 횟수, 텍스처 읽기, 레이어를 줄여 보세요.',
  'studio.code.title': '코드',
  'studio.code.label': '{file}의 코드',
  'studio.code.watching': '저장될 때마다 업데이트됩니다',
  'studio.code.save': '저장',
  'studio.code.saving': '저장 중…',
  'studio.code.undo': '실행 취소',
  'studio.code.redo': '다시 실행',
  'studio.code.discard': '버리기',
  'studio.code.checking': '확인 중…',
  'studio.code.ready': '저장할 수 있음',
  'studio.code.problemOne': '문제 1개',
  'studio.code.problems': '문제 {count}개',
  'studio.code.noCompile': '컴파일되지 않음',
  'studio.code.saveBlocked': '빨간색으로 표시된 것을 먼저 고치세요',
  'studio.code.atLine': '{line}번째 줄',
  'studio.code.badJson':
    '여기부터 올바른 JSON이 아닙니다. 쉼표, 따옴표 또는 괄호가 빠졌거나 하나 더 있습니다.',
  'studio.code.badAnimation':
    'FluidEQ가 재생할 수 있는 애니메이션이 아닙니다. 시트는 art/<name>.png 그대로이고, count와 columns는 정수, fps는 1에서 60, loop는 true 또는 false입니다.',
  'studio.code.compileError': '셰이더가 컴파일되지 않습니다: {detail}',
  'studio.code.checkedBy': 'AI가 저장할 때와 같은 규칙으로 확인함',
  'studio.code.playsDraft': '만들어지는 대로 무대가 초안을 재생합니다',
  'studio.code.notEditable':
    '이 파일은 여기서 바꿀 수 없습니다. 직접 편집기를 쓰거나 AI에게 요청하세요.',
  'studio.code.failed': '저장할 수 없었습니다. 다시 시도하세요.',
  'studio.code.changed':
    '여기에 입력하는 동안 스튜디오 밖에서 파일이 변경되었습니다.',
  'studio.code.load': '새 버전 불러오기',
  'studio.code.keep': '내 수정 내용 유지',
  'studio.code.missing': '이 프로젝트에는 아직 표시할 장면 파일이 없습니다.',
  'studio.code.showChanges': '변경사항 표시',
  'studio.code.showCode': '코드로 돌아가기',
  'studio.code.updatedAt': '{time}에 외부에서 변경됨',
  'studio.code.unchanged': '변경되지 않은 줄 {count}개',
  'studio.code.delta': '{added}줄 추가, {removed}줄 삭제',
  'studio.code.expandAll': '모두 펼치기',
  'studio.code.collapseAll': '모두 접기',
  'studio.code.lines': '{count}줄',
  'studio.code.oneLine': '1줄',
  'studio.code.viewOnly': '보기 전용',
  'studio.code.viewOnlyHint':
    '디스크에 있는 그대로 표시됩니다. 변경하려면 사용하시는 편집기를 쓰거나 AI에게 요청하세요.',
  'studio.notes.description': '설명',
  'studio.notes.descriptionHint':
    '내 말로 쓴 장면 설명입니다. AI가 가장 먼저 읽습니다.',
  'studio.notes.whatsNew': '새로운 점',
  'studio.notes.whatsNewHint':
    '이 버전에 대한 한 줄입니다. 게시할 때 메모로 제안됩니다.',
  'studio.notes.count': '{count} / {max}',
  'studio.notes.unsaved': '저장 안 됨',
  'studio.notes.save': '저장',
  'studio.notes.discard': '버리기',
  'studio.notes.showFile': '파일 보기',
  'studio.notes.saveFailed': '메모를 저장할 수 없습니다. 다시 시도하세요.',
  'studio.notes.changedOutside':
    '입력하는 동안 디스크의 메모가 바뀌었습니다. 저장하면 내 내용으로 덮어쓰고, 취소하면 새 내용을 유지합니다.',
  'studio.code.tooLargeToShow':
    '이 파일은 너무 커서 여기에 표시할 수 없습니다({size}).',
  'studio.code.role.scene': '장면',
  'studio.code.role.pack': '세부 정보',
  'studio.code.role.world': '3D 월드',
  'studio.code.role.material': '재질',
  'studio.code.role.animation': '애니메이션',
  'studio.code.role.notes': '메모',
  'studio.publish.pointReview':
    '갤러리에 올라가기 전에 FluidEQ가 모든 장면을 검토합니다. 승인되면 알려 드립니다.',
  'studio.publish.pointReviewUpdate':
    '새 버전도 모두 FluidEQ가 검토합니다. 승인될 때까지 이 장면을 가진 사람은 현재 버전을 유지합니다.',
  'studio.publish.pointQuality':
    '장면이 승인되려면 갤러리의 품질 기준을 충족해야 합니다. 승인되지 않아도 내 컴퓨터에서는 계속 재생할 수 있지만, 갤러리에 올라가지 않으며 수익도 생기지 않습니다.',
  'studio.publish.goReview': '검토 요청 보내기',
  'studio.publish.goReviewUpdate': '업데이트 검토 요청 보내기',
  'studio.publish.agreeReview': '동의하고 검토 요청 보내기',
  'studio.publish.runningReview': '보내는 중…',
  'studio.publish.submitted':
    '{name}이(가) 내 그래프에서 재생 중이며 검토를 요청했습니다. 승인되면 알려 드립니다.',
  'studio.publish.submittedUpdate':
    '{name}의 새 버전이 내 그래프에서 재생 중이며 검토를 요청했습니다. 승인될 때까지 다른 사람은 현재 버전을 유지합니다.',
  'studio.agent.title': 'AI에게 무대 보여 주기',
  'studio.agent.body':
    'AI 어시스턴트가 작성 중인 장면을 FluidEQ가 재생하는 그대로 보고, 재생되지 않을 때는 FluidEQ가 알려 주는 이유를 읽습니다. 재생하는 노래가 어떻게 움직이는지도 알게 되지만, 소리 자체나 노래 이름은 알 수 없습니다. 복사한 프롬프트로 저절로 연결됩니다. 이 컴퓨터에서만, 내 키로만, 내 스튜디오 프로젝트에만 접근합니다.',
  'studio.agent.failed':
    'FluidEQ가 이 기능을 켤 수 없었습니다. 껐다가 다시 켜세요.',
  'studio.agent.setupTitle': 'AI를 한 번만 연결하기',
  'studio.agent.byHand': 'AI 직접 연결하기',
  'studio.agent.assistant': '내 AI 어시스턴트',
  'studio.agent.claude': 'Claude Code',
  'studio.agent.codex': 'Codex',
  'studio.agent.other': '기타',
  'studio.agent.claudeHint':
    '터미널에서 이 명령을 실행한 뒤 새 Claude Code 세션을 시작하세요.',
  'studio.agent.codexHint':
    '사용자 폴더의 .codex/config.toml 끝에 이 내용을 추가한 뒤 새 Codex 세션을 시작하세요.',
  'studio.agent.otherHint':
    '대부분의 AI 도구에서는 MCP 서버 설정에 이 내용을 넣습니다. 추가한 뒤 새 세션을 시작하세요.',
  'studio.agent.copy': '설정 복사',
  'studio.agent.copyFailed':
    '컴퓨터에서 복사할 수 없었습니다. 전체 내용이 아래에 표시되고 선택되어 있으니 Ctrl+C를 누르세요.',
  'studio.agent.newKey': '새 키',
  'studio.agent.keyHint':
    '이 키가 있는 AI만 접근할 수 있습니다. 새 키를 만들면 이전 키를 준 AI는 모두 접근할 수 없게 됩니다.',
  'studio.agent.hearing': 'AI를 위해 듣는 중',
  'studio.agent.hearingIdle': '장면에 쓸 노래를 재생하세요.',
  'studio.agent.hearingSong': '지금까지 이 노래를 {time} 들었습니다',
} satisfies Partial<Dictionary>;

export default studio;
