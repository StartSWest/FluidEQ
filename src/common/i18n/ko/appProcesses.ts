/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import type en from '../en/appProcesses';

const appProcesses: Record<keyof typeof en, string> = {
  'app.processes.menu': '프로세스…',
  'app.processes.eyebrow': '프로세스',
  'app.processes.hint':
    'Windows는 이들 모두가 동일한 프로그램이기 때문에 앱 이름을 따서 명명합니다. 이것이 FluidEQ에 대해 각각이 실제로 수행하는 작업입니다.',
  'app.processes.hintSplit':
    '분할은 의도적입니다. 인터페이스, 그림 및 사운드가 각각 자체적으로 실행되므로 바쁜 창으로 인해 음악이 멈출 수 없으며 한 부분의 결함으로 인해 나머지 부분이 해결되지 않습니다.',
  'app.processes.process': '프로세스',
  'app.processes.pid': 'PID',
  'app.processes.memory': '메모리',
  'app.processes.cpu': 'CPU',
  'app.processes.thisWindow': '이 창',
  'app.processes.unmeasured': '대시는 아직 아무것도 측정하지 않은 수치입니다.',
  'app.processes.scene':
    '{place}: {name}, {ms} ms {fps} fps의 프레임, {shown}에 대해 {drawn}에서 그려짐',
  'app.processes.sceneRate':
    '{place}: {fps} fps의 {name}, {shown}의 경우 {drawn}에서 그려짐',
  'app.processes.place.graph': '그래프 장면',
  'app.processes.place.studio': '스튜디오 스테이지',
  'app.processes.name.window': '인터페이스',
  'app.processes.what.window':
    '당신이 보고 있는 창: 커브, 라이브러리, 플레이어, 모든 컨트롤. 창당 하나의 프로세스이므로 다시 그려도 소리가 멈출 수 없습니다. 장면은 자체 스레드에서 실행되므로 무거운 장면이 컨트롤을 방해하지 않습니다.',
  'app.processes.name.core': '앱 코어',
  'app.processes.what.core':
    '창문이 없는 부분. 설정을 유지하고, 오디오 장치 및 시스템 이퀄라이저와 통신하고, 업데이트를 확인하고, 이 목록의 다른 모든 것을 시작합니다.',
  'app.processes.name.engine': '오디오 엔진(C++)',
  'app.processes.what.engine':
    'FluidEQ 자체 엔진입니다. 재생하는 내용을 디코딩하고 이퀄라이저를 적용합니다. 나머지 프로그램과 별도의 프로그램이므로 Windows에서 해당 프로그램을 따로 보관합니다.',
  'app.processes.name.graphics': '그래픽',
  'app.processes.what.graphics':
    '스펙트럼, 곡선, 모든 애니메이션 및 장면 등 그래픽 카드의 화면에 모든 것을 그립니다. 무엇이든 움직일 때마다 바쁘다. 모델을 실행하지 않습니다.',
  'app.processes.name.shareCapture': '오디오 캡처',
  'app.processes.what.shareCapture':
    '오디오 공유 탭, 두 번째 출력 및 스마트 보정을 위해 이퀄라이저 이전에 이 PC가 재생하는 내용을 캡처합니다. 둘 중 하나가 사용 중인 동안에만 실행됩니다.',
  'app.processes.name.sharePlayback': '공유 오디오 재생',
  'app.processes.what.sharePlayback':
    '다른 FluidEQ가 이 PC와 공유하는 사운드를 재생하고 오디오 캡처를 시작하므로 이 PC가 전송하는 내용은 해당 사운드를 다시 전달하지 않습니다. 둘 중 하나가 사용 중인 동안에만 실행됩니다.',
  'app.processes.name.volume': '시스템 볼륨',
  'app.processes.what.volume':
    'Windows의 볼륨을 따르고 FluidEQ의 볼륨 슬라이더에 대한 음소거를 수행하고 움직일 때 설정합니다. 슬라이더가 화면에 있는 동안에만 실행됩니다.',
  'app.processes.name.games': '게임 감지',
  'app.processes.what.games':
    'FluidEQ에 어떤 프로그램이 앞에 있는지 알려주므로 해당 프로그램으로 전환하는 순간 게임이 고유한 사운드를 들을 수 있습니다. 게임에 자체 사운드가 있거나 게임 프리셋 페이지가 열려 있는 동안에만 실행됩니다.',
  'app.processes.name.gameCard': '게임 알림',
  'app.processes.what.gameCard':
    '게임을 시작하면 게임 사운드가 켜졌다고, 게임을 닫으면 음악 사운드로 돌아왔다고 알려 주는 바탕 화면 알림입니다. 몇 초 동안 표시된 뒤 저절로 닫힙니다.',
  'app.processes.name.ornaments': '창 장식',
  'app.processes.what.ornaments': '창 테마가 창 바깥에 거는 조명과 그림입니다.',
  'app.processes.name.trayMenu': '트레이 메뉴',
  'app.processes.what.trayMenu':
    '작업 표시줄 트레이에 있는 FluidEQ 아이콘의 메뉴입니다. 포인터가 아이콘 위에 있거나 메뉴가 열려 있는 동안에만 있고, 그 뒤에는 사라집니다.',
  'app.processes.name.outputs': '출력 감시자',
  'app.processes.what.outputs':
    'Windows에서 출력이 연결되었거나 분리되었거나 변경되었다는 메시지가 들리면 FluidEQ는 창이 숨겨진 동안에도 해당 출력 프로필로 이동합니다. FluidEQ가 실행되는 동안 실행됩니다.',
  'app.processes.name.mediaWatch': '다른 앱의 미디어',
  'app.processes.what.mediaWatch':
    'Spotify, 브라우저 또는 다른 플레이어가 재생 중인 내용을 읽어 플레이어 표시줄에 표시하고 제어할 수 있습니다. FluidEQ가 더 이상 필요하지 않으면 중지됩니다.',
  'app.processes.name.models': '노래방 모델',
  'app.processes.what.models':
    '노래방에서 노래를 준비할 때 음악과 음성을 분리하고 가수의 음높이를 따라갑니다. 처음 필요할 때 시작되어 분리되므로 실패한 모델로 인해 앱이 중단될 수 없습니다.',
  'app.processes.name.libraryScan': '라이브러리 스캔',
  'app.processes.what.libraryScan':
    '라이브러리에서 태그, 길이, 커버 아트 등 음악 폴더를 검색하는 동안 음악 폴더를 읽습니다. 스캔을 시작하고 스캔이 끝나면 닫힙니다.',
  'app.processes.name.sound': '브라우저 소리',
  'app.processes.what.sound':
    '온라인 미디어 탭 및 페이지 재생 사운드를 위한 Chromium 자체 오디오입니다. 당신의 음악은 그것을 거치지 않습니다.',
  'app.processes.name.network': '네트워크',
  'app.processes.what.network':
    '업데이트 확인, 표지 아트 및 온라인 미디어 탭이 로드하는 모든 것. 여기에 있는 다른 어떤 것도 네트워크에 도달하지 않습니다.',
  'app.processes.name.devices': '장치 목록',
  'app.processes.what.devices':
    '앱이 Windows에 어떤 오디오 장치가 있는지 물을 때 Chromium에 의해 시작됩니다. 동일한 요청에는 비디오 장치도 나열됩니다. 카메라가 열리지 않고 아무것도 기록되지 않습니다.',
  'app.processes.name.page': '웹페이지',
  'app.processes.what.page':
    '온라인 미디어 탭에 페이지가 열립니다. 인터페이스와 별도로 자체 프로세스에서 실행됩니다.',
  'app.processes.name.systemEngine': 'FluidEQ 엔진(Windows 오디오)',
  'app.processes.what.systemEngine':
    'Windows 자체 오디오 서비스 내에서 실행되는 이퀄라이저는 듣는 모든 것에 적용됩니다. Windows는 해당 서비스를 사운드 카드 효과와 공유하므로 해당 메모리와 CPU가 표시되지만 전체에 추가되지는 않습니다.',
  'app.processes.name.meter': '프로세스 미터',
  'app.processes.what.meter':
    '작업 관리자와 같은 방식으로 이 목록의 수치를 측정하여 합산합니다. 이 목록이 열려 있는 동안에만 실행됩니다.',
  'app.processes.name.lighting': '동적 조명',
  'app.processes.what.lighting':
    'Windows 동적 조명과 함께 작동하는 장치에 장면의 색상을 전달합니다. 조명이 켜져 있거나 해당 페이지가 열려 있는 동안에만 실행됩니다.',
  'app.processes.name.helper': '도우미',
  'app.processes.what.helper':
    '요청 시 Chromium 서비스가 시작되었습니다. FluidEQ는 절대로 이름을 물어보지 않습니다.',
  'app.processes.gpu': 'GPU',
  'app.processes.gpuMemory': 'GPU 메모리',
  'app.processes.io': 'I/O',
  'app.processes.memoryHelp':
    '각 프로세스가 혼자 차지하는 RAM으로, 공유 부분은 한 번만 셉니다. 작업 관리자의 메모리 열과 같습니다.',
  'app.processes.cpuHelp':
    '최근 2초 동안 PC의 모든 프로세서 중 사용한 비율로, 작업 관리자와 같은 방식으로 셉니다.',
  'app.processes.gpuHelp':
    '최근 2초 동안 가장 바쁜 그래픽 엔진의 사용률로, 작업 관리자의 GPU 열과 같습니다. 아래는 어떤 엔진인지입니다.',
  'app.processes.gpuMemoryHelp':
    '그래픽 카드 자체의 메모리입니다. 아래는 카드가 PC의 RAM에서 빌려 쓰는 양입니다.',
  'app.processes.ioHelp':
    '최근 2초 동안 초당 읽고 쓴 모든 것: 파일, 그리고 FluidEQ 프로세스끼리 주고받는 작업도 포함합니다.',
  'app.processes.megabytes': '{value}MB',
  'app.processes.megabytesPerSecond': '{value}MB/s',
  'app.processes.gpuShared': '+{value}MB 공유',
  'app.processes.started': '이 프로세스가 시작한 것도 여기에 포함: {names}',
  'app.processes.totalLabel': 'FluidEQ 합계',
  'app.processes.totalWhat':
    '위의 모든 행. 단, 다른 프로그램과 함께 쓰는 Windows 오디오 서비스는 제외합니다. 브라우저처럼 FluidEQ가 열어 주기만 하는 프로그램은 FluidEQ가 아니므로 표시되지 않습니다.',
  'app.processes.ioNote':
    'I/O는 모든 읽기와 쓰기를 셉니다. 파일뿐 아니라 인터페이스가 그림을 그래픽에 넘기는 것처럼 FluidEQ 프로세스끼리 주고받는 작업도 포함합니다. 작업 관리자 디스크 열의 디스크만의 수치는 Windows가 관리자 권한으로 실행된 프로그램에만 제공합니다.',
  'app.processes.sharedTag': '합계 제외',
  'app.processes.name.crashReporter': '충돌 보고',
  'app.processes.what.crashReporter':
    'Chromium의 충돌 보고 도구입니다. 거의 아무것도 쓰지 않고 기다리다가 이 프로세스 중 하나가 충돌할 때만 보고서를 씁니다.',
  'app.processes.name.chatRelay': 'Studio 채팅 중계 (개발용)',
  'app.processes.what.chatRelay':
    '개발 빌드가 다시 시작되는 동안에도 Studio 채팅이 계속 돌아가게 합니다. 설치된 FluidEQ에는 없습니다.',
  'app.processes.name.studioChat': 'Studio 채팅',
  'app.processes.what.studioChat':
    'Studio 채팅을 위해 일하는 사용자 자신의 Claude Code입니다. 그 채팅을 위해 실행하는 모든 프로그램이 이 행에 포함됩니다.',
};

export default appProcesses;
