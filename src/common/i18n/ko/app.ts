/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const app = {
  'recovery.title': 'FluidEQ가 복구 중입니다.',
  'recovery.working':
    '재생을 중지하고 저장된 설정으로 창을 다시 로드합니다. 저장하지 않은 작업은 손실될 수 있습니다.',
  'recovery.stopped':
    'FluidEQ가 안전하게 복구하지 못했습니다. 자동 재시도를 중지했습니다. 다시 로드하거나 종료할 수 있습니다. 저장하지 않은 작업은 손실될 수 있습니다.',
  'recovery.reload': 'FluidEQ 다시 로드',
  'recovery.quit': '종료',
  'recovery.copy': '세부정보 복사',
  'recovery.history': '이전 실패',
  'startFailure.title': 'FluidEQ를 시작할 수 없습니다',
  'startFailure.lead':
    '시작하는 동안 여러 번 연속으로 종료되어 다시 시도하지 않습니다. 보고서를 보내면 문제 해결에 도움이 됩니다. 마지막 보고서 이후의 로그가 개인 정보를 제거한 채 포함됩니다.',
  'startFailure.cause': '문제 내용',
  'startFailure.unknown': '기록된 오류가 없습니다.',
  'startFailure.send': '보고서 보내기',
  'startFailure.sent':
    '보고서가 클립보드에 복사되었고 보낼 페이지가 열렸습니다. 감사합니다.',
  'startFailure.sendFailed':
    '보고서를 준비할 수 없습니다. 로그 폴더를 열고 로그를 첨부해 주세요.',
  'startFailure.logs': '로그 폴더 열기',
  'startFailure.retry': '다시 시도',
  'startFailure.quit': '종료',
  'app.tagline': '나만의 소리. 모든 장치에서. 자동으로.',
  'app.knob.type': '클릭하면 값을 입력할 수 있습니다',
  'app.actions': 'FluidEQ 작업',
  'app.actions.title': '오디오 작업',
  'app.status.ready': '오디오 엔진이 연결됨',
  'app.status.checking': '오디오 엔진을 확인하는 중…',
  'app.status.error': '오디오 엔진이 응답하지 않습니다',
  'app.menu.importEq': 'EQ 설정 가져오기…',
  'app.menu.importConvolution': '임펄스 응답 가져오기…',
  'app.menu.restartAudio': 'Windows 오디오 다시 시작',
  'app.menu.engineKey': '켜기/끄기 키…',
  'engineKey.title': '켜기/끄기 키',
  'engineKey.body':
    'FluidEQ 엔진을 껐다가 다시 켜는 키를 누르세요. 게임을 포함해 어떤 프로그램에서든 작동합니다.',
  'engineKey.field': '키',
  'engineKey.waiting': '키를 누르세요',
  'engineKey.none': '키 없음',
  'engineKey.use': '{key} 사용',
  'engineKey.useKey': '이 키 사용',
  'engineKey.problem.invalid':
    'Ctrl, Alt 또는 Shift와 함께 문자, 숫자 또는 F1~F24를 사용하세요.',
  'engineKey.problem.modifier':
    '다른 프로그램에 방해가 되지 않도록 Ctrl 또는 Alt를 추가하세요.',
  'engineKey.problem.altgr':
    '많은 키보드에서 Ctrl + Alt와 문자를 누르면 € 같은 기호가 입력됩니다. Ctrl + Shift를 사용해 보세요.',
  'engineKey.problem.taken':
    '{key}는 이미 다른 프로그램이 사용 중입니다. 다른 키를 사용해 보세요.',
  'engineKey.toast.off': 'FluidEQ 꺼짐',
  'engineKey.toast.offDetail': '아무것도 처리하지 않음',
  'engineKey.toast.on': 'FluidEQ 켜짐',
  'engineKey.toast.onDetail': '그대로 두신 사운드',
  'engine.apo.reconfigure': 'Equalizer APO 재구성',
  'engine.apo.settings': 'Equalizer APO 설정',
  'app.menu.support': '개발 후원',
  'app.menu.fix': '문제 해결',
  'app.menu.reportProblem': '문제 신고',
  'app.menu.about': '{product} 소개…',
  'app.menu.resetSettings': '모든 설정 재설정…',
  'settingsReset.title': '모든 설정을 재설정하시겠습니까?',
  'settingsReset.body':
    '그래프와 장면, 창 색상, 플레이어, 라이브러리, 각 페이지에서 보던 위치, 애니메이션, Windows 시작 시 실행, 동적 조명이 FluidEQ를 새로 설치했을 때의 상태로 돌아갑니다.',
  'settingsReset.kept':
    'EQ, 프리셋, 곡선 및 DSP는 그대로 유지되며 출력, 오디오 엔진, 언어 및 저장한 모든 것도 그대로 유지됩니다.',
  'settingsReset.action': '설정 재설정',
  'settingsReset.failed': '설정을 재설정할 수 없습니다. 다시 시도해 보세요.',
  'app.menu.reinstallApp': '{product} 다시 설치…',
  'app.menu.fixAudio': '오디오 문제 해결…',
  'engine.apo.reinstall': 'Equalizer APO 다시 설치…',
  'engine.title': 'FluidEQ에서 소리를 어떻게 처리할까요?',
  'engine.subtitle':
    '엔진 하나가 PC 전체에서 작동합니다. 전환할 때 Windows가 권한을 한 번 묻습니다.',
  'engine.now': '현재: {engine}',
  'engine.recommended': '권장',
  'engine.fluid.name': 'FluidEQ 엔진',
  'engine.fluid.l1': '사운드 카드의 자체 효과와 패널이 계속 작동합니다.',
  'engine.fluid.l2':
    '다시 시작하지 않아도 EQ와 DSP 랙이 모든 소리에 적용됩니다',
  'engine.fluid.l3':
    '사용자 정의 APO 명령, Peace 및 VST 플러그인이 실행되지 않습니다.',
  'engine.fluid.l4':
    '이 엔진이 실행되는 동안 Equalizer APO는 꺼지며, 다시 전환하면 원래 상태 그대로 돌아옵니다',
  'engine.apo.name': 'Equalizer APO',
  'engine.apo.l1': '사용자 정의 명령, Peace, VST 플러그인',
  'engine.apo.l2':
    '사운드 카드의 효과 슬롯을 차지합니다. 제조사 제어판의 일부 기능이 작동하지 않을 수 있습니다',
  'engine.apo.l3':
    'DSP 랙은 라이브러리 재생에서만 작동합니다. 별도로 설치하며 Windows를 다시 시작해야 합니다.',
  'engine.apply': '적용',
  'engine.cancel': '취소',
  'engine.close': '닫기',
  'engine.switched': '{engine}로 전환됨',
  'engine.installing': '엔진을 바꾸는 중…',
  'engine.declined': 'Windows 권한이 거부되었으므로 변경된 사항이 없습니다.',
  'engine.failed': '엔진을 전환할 수 없습니다. 아무것도 바뀌지 않았습니다.',
  'engine.detachFailed':
    'FluidEQ 엔진을 이 출력에서 제거할 수 없습니다. 아무것도 바뀌지 않았습니다.',
  'engine.unsupported': 'Windows 10 버전 1803 이상이 필요합니다.',
  'prereq.title.apo': 'Equalizer APO에 주의가 필요함',
  'prereq.title.fluid': 'FluidEQ 엔진에 주의가 필요합니다.',
  'prereq.install.apo': 'APO 설치',
  'prereq.install.fluid': 'FluidEQ 엔진 설치',
  'prereq.retry': '다시 시도',
  'prereq.dismiss': '닫기',
  'prereq.credit.apo':
    'Equalizer APO는 {product}에 포함되어 있어 아무것도 다운로드하지 않습니다. 설치 중에 이퀄라이저를 적용할 오디오 장치를 묻고, 끝나면 다시 시작하라고 합니다. {author}의 별도 GPLv2 프로젝트이며 수정 없이 함께 제공됩니다.',
  'prereq.starting': '시작 중…',
  'prereq.bundleMissing':
    '이 빌드에는 Equalizer APO 사본이 없습니다. 대신 공식 프로젝트 페이지를 엽니다.',
  'prereq.notStarted':
    'Equalizer APO가 시작되지 않았습니다. 관리자 권한이 필요합니다. 다시 시도하고 Windows 메시지에서 승인하세요.',
  'whatsNew.eyebrow': '버전 기록',
  'whatsNew.title': 'FluidEQ 릴리스 노트',
  'whatsNew.loading': '릴리스 노트를 불러오는 중…',
  'whatsNew.missing':
    '이 빌드에서는 릴리스 노트를 찾을 수 없습니다. GitHub에도 있습니다.',
  'whatsNew.ok': '확인',
  'app.menu.whatsNew': '새로운 소식',
  'app.menu.language': '언어',
  'app.window.minimize': '최소화',
  'app.window.maximize': '최대화',
  'app.window.restore': '복원',
  'app.window.close': '닫기',
  'app.tray.open': '{product} 열기',
  'app.tray.recoverWindow': '창 복구',
  'app.tray.quit': '{product} 종료',
  'app.tray.tooltip': '{product} — 아직 실행 중',
  'app.tray.installUpdate': '업데이트 설치 및 다시 시작',
  'app.tray.checkForUpdates': '업데이트 확인',
  'app.tray.tooltip.updateReady': '{product} — 업데이트 설치 준비 완료',
  'app.notification.updateReady.title': 'FluidEQ 업데이트 준비됨',
  'app.notification.updateReady.body':
    '버전 {version}이 준비되었습니다. 클릭하면 FluidEQ를 다시 시작합니다.',
  'app.notification.updateReady.bodyNoVersion':
    '업데이트가 준비되었습니다. FluidEQ를 다시 시작하려면 클릭하세요.',
  'app.notification.upToDate.title': 'FluidEQ가 최신 상태입니다.',
  'app.notification.upToDate.body': '이미 최신 버전이 있습니다.',
  'app.notification.updateFound.title': 'FluidEQ 업데이트 발견',
  'app.notification.updateFound.body':
    '{version} 버전을 다운로드하는 중입니다. 설치할 준비가 되면 알려 드립니다.',
  'app.notification.checkFailed.title': '업데이트를 확인할 수 없습니다.',
  'app.notification.checkFailed.body':
    '업데이트 서버에 연결할 수 없습니다. FluidEQ는 나중에 다시 시도합니다.',
  'app.notification.installFailed.title': '업데이트를 설치할 수 없습니다.',
  'app.notification.installFailed.body':
    'FluidEQ가 설치 프로그램을 시작할 수 없습니다. 클릭해서 FluidEQ를 열고 다시 시도하세요.',
  'app.window.minimizeApp': 'FluidEQ 최소화',
  'app.window.maximizeApp': 'FluidEQ 최대화',
  'app.window.restoreApp': 'FluidEQ 복원',
  'app.window.closeApp': 'FluidEQ 닫기',
  'app.media.previous': '이전 트랙',
  'app.media.playPause': '재생 또는 일시중지',
  'app.media.next': '다음 트랙',
  'app.dismiss': '닫기',
  'common.search': '검색…',
  'common.recentSearches': '최근 검색어',
  'common.clearRecentSearches': '최근 검색 지우기',
  'common.clearSearch': '검색 지우기',
  'common.noMatches': '일치하는 항목 없음',
  'common.filterOptions': '필터 옵션',
  'common.increase': '{item} 증가',
  'common.decrease': '{item} 감소',
  'common.icon.edit': '편집',
  'common.icon.delete': '삭제',
  'common.icon.trash': '제거',
  'common.icon.accept': '수락',
  'common.icon.cancel': '취소',
  'tabs.aria': '사운드 작업 공간',
  'tabs.eq': 'EQ',
  'tabs.eqMain': '밴드',
  'tabs.presets': '헤드폰 보정',
  'tabs.convolution': '컨볼루션',
  'tabs.config': '설정 파일',
  'tabs.media': '온라인 미디어',
  'tabs.mediaShort': '미디어',
  'tabs.karaoke': '노래방',
  'tabs.plus': 'Plus',
  'tabs.plusTab': 'Plus',
  'tabs.scrollBack': '탭을 뒤로 넘기기',
  'tabs.scrollForward': '탭을 앞으로 넘기기',
  'notice.apoReconfigured':
    'Equalizer APO가 설치되었거나 다시 구성되었습니다. 소리가 나지 않으면 PC를 재부팅하지 말고 Windows 오디오를 다시 시작하세요.',
  'notice.restartNow': '지금 오디오 다시 시작',
  'notice.importComplete': '가져오기 완료',
  'notice.profileRecovered.title': '출력의 프로필이 없어졌습니다',
  'notice.profileRecovered.titleMany': '일부 출력의 프로필이 없어졌습니다',
  'notice.profileRecovered.copied':
    '“{missing}”이(가) 없어서 다른 출력의 사본을 다시 넣었습니다.',
  'notice.profileRecovered.own':
    '“{missing}”이(가) 없어서 이제 “{now}”(으)로 재생합니다.',
  'notice.profileRecovered.new':
    '“{missing}”이(가) 없어서 이제 새 빈 프로필 “{now}”(으)로 시작합니다.',
  'notice.apoReconfiguredTitle': 'Equalizer APO가 변경됨',
  'notice.captureFailed': '실시간 출력을 시작할 수 없습니다',
  'notice.captureFailedBody':
    '그래프의 레벨 미터와 실시간 곡선이 잠시 꺼져 있습니다. 나머지는 모두 정상적으로 작동합니다.',
  'notice.tryAgain': '다시 시도',
  'notice.restartConfirm':
    '오디오가 몇 초 동안 멈추고 Windows가 관리자 권한을 요청합니다. 계속할까요?',
  'restart.title': 'Windows 오디오 다시 시작',
  'restart.action': '오디오 다시 시작',
  'restart.running': '오디오 다시 시작 중…',
  'restart.failed': 'Windows 오디오를 다시 시작할 수 없습니다.',
  'restart.tryAgain': '다시 시도',
  'restart.close': '닫기',
  'restart.declined':
    'Windows 권한이 거부되어 오디오가 다시 시작되지 않았습니다.',
  'update.title': 'FluidEQ 업데이트',
  'update.available':
    '버전 {version}이 나왔습니다. 지금 다운로드하는 중입니다.',
  'update.downloading': '업데이트 다운로드 중… {percent}%',
  'update.ready':
    '{version} 버전이 준비되었습니다. FluidEQ를 다시 시작하면 완료됩니다.',
  'update.restart': '지금 다시 시작',
  'update.restarting': '다시 시작하는 중…',
  'update.mandatory.title': '이 버전은 업데이트해야 합니다',
  'update.mandatory.body':
    '이번 릴리스는 FluidEQ를 지금 상태로 계속 실행하면 안 될 만큼 심각한 문제를 해결합니다. 지금 업데이트를 가져오는 중입니다.',
  'update.mandatory.notOptional':
    '선택 사항이 아닌 업데이트입니다. 이 알림을 닫고 하던 일을 마쳐도 됩니다. FluidEQ를 업데이트할 때까지 알림이 다시 나타납니다.',
  'update.mandatory.later': '나중에',
  'update.mandatory.waiting': '업데이트를 가져오는 중…',
  'update.mandatory.readyPrompt':
    '업데이트가 다운로드되었습니다. FluidEQ는 설치하는 동안 닫혔다가 나중에 다시 열립니다.',
  'update.mandatory.install': '설치 및 다시 시작',
  'update.mandatory.installing': '설치 중…',
  'update.mandatory.failedDownload':
    '업데이트를 다운로드할 수 없습니다. 다운로드 서버에 연결할 수 없거나 연결이 도중에 중단되었습니다.',
  'update.mandatory.failedInstall':
    '업데이트가 다운로드되었지만 설치 프로그램이 시작되지 않았습니다. Windows에서 거부했거나 다운로드한 파일이 손상되었을 수 있습니다.',
  'update.mandatory.manual':
    '직접 설치할 수도 있습니다. 릴리스 페이지에서 최신 버전을 다운로드해 실행하세요. 설정과 프로필은 그대로 유지됩니다.',
  'update.mandatory.releasePage': '다운로드 페이지 열기',
  'notice.restartDone':
    'Windows 오디오가 다시 시작되었습니다. 아직 소리가 나지 않는 앱은 다시 여세요.',
  'sidebar.systemEq': '시스템 EQ',
  'sidebar.state.on': '{engine} · 켜짐',
  'sidebar.state.off': '꺼짐',
  'sidebar.state.onShort': '켜짐',
  'sidebar.punch': '펀치',
  'sidebar.punch.hint':
    '음악을 리미터에 얼마나 세게 밀어 넣을지 정합니다. 타격 사이가 더 꽉 차고, 한계는 절대 넘지 않습니다. 0이면 ‘자동 정규화’만 작동합니다.',
  'sidebar.punch.return': '타격 뒤에 음악이 돌아오는 방식',
  'sidebar.punch.tight': '타이트',
  'sidebar.punch.tightHint': '타이트: 타격마다 곧바로 돌아옵니다',
  'sidebar.punch.breathe': '브리드',
  'sidebar.punch.breatheHint': '브리드: 박자에 맞춰 부풀며 돌아옵니다',
  'sidebar.punch.needsFluid': '펀치는 FluidEQ 엔진에서 작동합니다',
  'sidebar.punch.needsAuto': '펀치는 ‘자동 정규화’가 켜져 있을 때 작동합니다',
  'sidebar.punch.needsEngine':
    '펀치에는 더 새로운 엔진이 필요합니다. 엔진을 업데이트하세요',
  'sidebar.state.notOnOutput': '이 출력에는 적용되지 않음',
  'sidebar.preamp': '프리앰프',
  'sidebar.autoLabel': '자동',
  'sidebar.preampAria': '프리앰프 게인(dB)',
  'sidebar.preampAuto':
    '자동으로 설정됩니다. 직접 조절하려면 자동 정규화를 끄세요.',
  'sidebar.autoPreamp': '자동 정규화',
  'sidebar.graphView': '응답 그래프',
  'sidebar.output': '출력',
  'config.eyebrow': '엔진이 읽는 것',
  'config.title': 'Equalizer APO 구성',
  'config.title.fluid': 'FluidEQ 엔진 구성',
  'config.lede':
    'FluidEQ가 쓰려는 내용이 아니라, 지금 디스크에 실제로 있는 내용입니다.',
  'config.reload': '새로고침',
  'config.reloadTitle': '디스크에서 구성을 다시 읽습니다.',
  'config.reading': '읽는 중…',
  'config.absent':
    'FluidEQ가 아직 이 Equalizer APO에 아무것도 쓰지 않았습니다.',
  'config.absent.fluid': 'FluidEQ가 아직 FluidEQ 엔진 구성을 쓰지 않았습니다.',
  'config.status.notIncluded':
    'Equalizer APO가 이 구성을 불러오지 않고 있습니다. 아래 내용은 적용되지 않습니다.',
  'config.status.notIncluded.fluid':
    'FluidEQ 엔진이 이 구성을 읽지 않고 있습니다. 아래 내용은 적용되지 않습니다.',
  'config.status.engineOff':
    '시스템 EQ가 꺼져 있습니다. 이 구성에 지정된 출력이 없으므로 Equalizer APO는 아무것도 적용하지 않습니다.',
  'config.status.engineOff.fluid':
    '시스템 EQ가 꺼져 있습니다. 이 구성에 지정된 출력이 없으므로 FluidEQ 엔진은 아무것도 적용하지 않습니다.',
  'config.status.active':
    '사용 중: Equalizer APO가 이 구성을 적용하고 있습니다.',
  'config.status.active.fluid':
    '사용 중: FluidEQ 엔진이 이 구성을 적용하고 있습니다.',
  'config.outputsAria': 'Equalizer APO 구성의 출력',
  'config.outputsAria.fluid': 'FluidEQ 엔진 구성의 출력',
  'config.filters.one': '필터 {count}개',
  'config.filters.many': '필터 {count}개',
  'config.impulse': '임펄스 응답',
  'config.playingNow': '지금 재생 중',
  'config.liveTitle': 'Continuous EQ가 계속 측정하고 있습니다',
  'config.layer.on': '켜짐',
  'config.layer.off': '꺼짐',
  'config.layers.noFile': '자체 파일 없음',
  'config.layers.inFile': '자체 파일 없이 이 파일에 기록됩니다.',
  'config.empty': '포함된 것이 없습니다. 이 출력은 건드리지 않습니다.',
  'config.file.missing': '파일 없음',
  'config.export': '효과 체인 내보내기',
  'config.import': '효과 체인 가져오기',
  'config.import.hint': '현재 듣고 있는 출력 장치에 가져온 설정을 적용합니다.',
  'config.import.customSkipped':
    '보낸 사람의 사용자 파일은 건너뛰었습니다. 그 안의 Include: 또는 Plugin: 줄이 Windows 오디오에 코드를 불러올 수 있기 때문입니다.',
  'config.file.yours': '사용자 파일',
  'config.hint.custom':
    '사용자가 작성한 파일입니다. 자동으로 덮어쓰지 않습니다.',
  'config.hint.generated': '자동 생성됨. 다음에 변경할 때 다시 작성됩니다.',
  'config.hint.saving':
    '저장하면 파일이 기록되고 Equalizer APO가 변경 사항을 적용합니다.',
  'config.hint.saving.fluid':
    '저장하면 파일이 기록되고 FluidEQ Engine이 변경 사항을 적용합니다.',
  'config.edit': '편집',
  'config.cancel': '취소',
  'config.save': '저장',
  'disclaimer.heading': '보증도 없고 책임도 없습니다',
  'disclaimer.asIs':
    'FluidEQ는 어떠한 보증도 없이 있는 그대로 제공됩니다. 작동한다거나, 원하는 용도에 맞는다거나, 앞으로도 계속 작동한다고 누구도 약속하지 않습니다. 이는 GNU General Public License 15조와 16조의 내용이며, 이 사본을 무료로 받았든 돈을 내고 받았든 똑같이 적용됩니다.',
  'disclaimer.liability':
    'FluidEQ는 컴퓨터에서 오디오가 처리되는 방식을 바꾸며, 관리자 권한으로 실행되고 Windows 오디오 경로에 들어가는 별도의 프로그램인 Equalizer APO를 설치하고 제어합니다. {author}는 법이 허용하는 최대 한도 내에서, FluidEQ 사용으로 청력, 스피커나 헤드폰 등의 장비, 데이터나 다른 소프트웨어, 그 밖의 모든 것에 생기는 손해에 대해 책임지지 않으며, 여기에는 예상할 수 없었던 손실도 포함됩니다.',
  'disclaimer.volume':
    '소리가 클 수 있고, 이퀄라이저를 쓰면 원본보다 더 커질 수 있습니다. 설정을 바꾸기 전에 볼륨을 낮추고, 바꾼 뒤에 올리세요.',
  'disclaimer.localLaw':
    '일부 국가에서는 판매자가 특정 보증이나 책임을 제외하는 것을 허용하지 않습니다. 그런 경우에는 해당 규칙이 적용되며, 이 고지는 법이 보장하는 권리를 빼앗지 않습니다.',
  'disclaimer.accepting': 'FluidEQ를 사용하면 위 내용에 동의하게 됩니다.',
  'disclaimer.language':
    '이 고지는 영어로 작성되었습니다. 번역문이 영어 원문과 다르면 영어 원문이 적용됩니다.',
  'disclaimer.accept': '내용을 이해했으며 동의합니다',
  'disclaimer.decline': '종료',
  'provenance.heading': '이 사본의 출처를 확인하세요',
  'provenance.body':
    'FluidEQ의 공식 서명 설치 프로그램은 fluideq.com을 통해서만 제공됩니다. 소스 빌드는 공식 저장소에서 받아야 합니다. GPL은 제3자가 FluidEQ를 복사, 수정, 재빌드, 판매하는 것을 허용하지만, 그런 빌드를 FluidEQ가 서명하거나 검토, 지원, 보증하는 것은 아닙니다. 공식이라고 주장하면서 유효한 Windows 디지털 서명이 없는 다운로드라면 닫고 신고해 주세요.',
  'provenance.site': '공식 사이트: fluideq.com',
  'provenance.repository': '공식 소스: github.com/StartSWest/FluidEQ',
  'language.aria': '인터페이스 언어',
  'motion.aria': '애니메이션',
  'motion.restart': '적용하려면 FluidEQ를 다시 시작하세요.',
  'startup.label': 'Windows 시작 시 실행',
  'startup.blocked': 'Windows의 시작 앱에서 이 기능이 꺼져 있습니다.',
  'startup.failed': 'Windows에서 설정을 변경하지 못했습니다.',
  'settings.group.picture': '그래프',
  'settings.group.visualizer': '장면',
  'settings.group.drawing': '렌더링 방식',
  'settings.group.thisView': '이 보기',
  'settings.group.studioOnly': '스튜디오에서만 적용',
  'games.source.steam': 'Steam',
  'games.source.epic': 'Epic Games',
  'games.source.ea': 'EA',
  'games.source.gog': 'GOG',
  'games.source.ubisoft': 'Ubisoft',
  'games.source.battlenet': 'Battle.net',
  'games.source.xbox': 'Xbox',
  'games.source.running': '현재 실행 중',
  'games.source.file': '직접 선택',
  'games.toast.forGame': '{game}용',
  'games.toast.afterGame': '{game} 이후',
  'error.apoMissing': 'Equalizer APO가 설치되지 않았습니다.',
  'error.apoMissing.action': '다시 시도하기 전에 Equalizer APO를 설치하세요.',
  'error.configMissing': 'Equalizer APO에 대한 구성 파일을 찾을 수 없습니다.',
  'error.configMissing.action':
    'Equalizer APO의 config 폴더에 config.txt 파일이 있는지 확인하세요.',
  'error.invalidParameter': '내부 오류: 잘못된 매개변수입니다.',
  'error.reachOut': '문제를 해결하려면 개발자에게 문의하세요.',
  'error.failure': '내부 오류: 이퀄라이저 설정을 적용하지 못했습니다.',
  'error.failure.action':
    '앱을 다시 시작하세요. 오류가 계속되면 개발자에게 연락해 주세요.',
  'error.presetFile': '내부 오류: 프리셋 파일을 읽거나 수정하지 못했습니다.',
  'error.presetFile.action':
    '프리셋 이름을 파일 이름으로 쓸 수 있는지, 설치 폴더에 쓸 수 있는지, 저장 공간이 남아 있는지 확인하세요. 오류가 계속되면 개발자에게 연락해 주세요.',
  'error.presetName': '내부 오류: 잘못된 프리셋 이름이 제공되었습니다.',
  'error.presetName.action':
    '다른 프리셋 이름을 입력하세요. 오류가 계속되면 개발자에게 연락해 주세요.',
  'error.opra': '내부 오류: 헤드폰 프리셋 라이브러리를 읽지 못했습니다.',
  'error.convolutionCatalog': '컨볼루션 카탈로그에 연결할 수 없습니다.',
  'error.convolutionCatalog.action': '연결을 확인하고 다시 시도해 주세요.',
  'error.import': '해당 파일을 가져올 수 없습니다.',
  'error.import.action':
    '파일이 Equalizer APO EQ 텍스트 파일, FluidEQ 프로필 또는 WAV 임펄스 응답인지 확인하세요.',
  'error.engineNotChosen': '아직 오디오 엔진이 선택되지 않았습니다.',
  'error.engineNotChosen.action':
    'FluidEQ에서 사용할 오디오 엔진을 선택하세요.',
  'error.engineMissing': 'FluidEQ 엔진이 설치되지 않았습니다.',
  'error.engineMissing.action': 'FluidEQ 엔진을 설치한 뒤 다시 시도하세요.',
  'app.apoReinstall.confirm':
    'Equalizer APO를 다시 설치할까요?\n\n설치 창이 열리면 이퀄라이저를 적용할 오디오 장치를 다시 선택할 수 있습니다. Windows가 관리자 권한을 요청하고, 끝나면 컴퓨터를 다시 시작해야 합니다.\n\nFluidEQ 설정과 프로필은 바뀌지 않습니다.',
  'app.apoReinstall.noBundle':
    '이 FluidEQ에는 Equalizer APO 설치 프로그램이 들어 있지 않습니다.\n\n대신 Equalizer APO의 다운로드 페이지를 엽니다. 거기서 설치하면 FluidEQ가 찾아냅니다.',
  'app.apoReinstall.notStarted':
    'Equalizer APO가 시작되지 않았습니다.\n\n관리자 권한이 필요합니다. 다시 시도하고 Windows 메시지에서 승인하세요.',
  'app.site.open': '브라우저에서 fluideq.com 열기',
  'config.customCommands': '직접 작성한 맞춤형 APO 명령',
} satisfies Partial<Dictionary>;

export default app;
