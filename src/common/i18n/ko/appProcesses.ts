/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import type en from '../en/appProcesses';

const appProcesses: Record<keyof typeof en, string> = {
  'app.processes.menu': '프로세스…',
  'app.processes.eyebrow': '프로세스',
  'app.processes.hint':
    '모두 같은 프로그램이라서 Windows에는 전부 앱 이름으로 표시됩니다. 각각이 FluidEQ에서 실제로 하는 일은 다음과 같습니다.',
  'app.processes.hintSplit':
    '일부러 나누어 두었습니다. 화면, 그림, 소리가 저마다 따로 실행되므로 창이 바빠도 음악이 멈추지 않고, 한 부분에 문제가 생겨도 나머지는 계속 작동합니다.',
  'app.processes.process': '프로세스',
  'app.processes.pid': 'PID',
  'app.processes.memory': '메모리',
  'app.processes.cpu': 'CPU',
  'app.processes.thisWindow': '이 창',
  'app.processes.unmeasured': '줄표(—)는 아직 측정되지 않은 값입니다.',
  'app.processes.scene':
    '{place}: {name}, 프레임당 {ms} ms, {fps} fps, {shown} 크기를 {drawn}(으)로 그림',
  'app.processes.sceneRate':
    '{place}: {name}, {fps} fps, {shown} 크기를 {drawn}(으)로 그림',
  'app.processes.place.graph': '그래프 장면',
  'app.processes.place.studio': '스튜디오 무대',
  'app.processes.name.window': '인터페이스',
  'app.processes.what.window':
    '지금 보고 있는 창입니다: 곡선, 라이브러리, 플레이어, 모든 컨트롤. 창마다 프로세스가 하나씩이라 화면을 많이 다시 그려도 소리가 멈추지 않습니다. 장면은 그 안의 별도 스레드에서 실행되므로 무거운 장면이 컨트롤을 느리게 하지 않습니다.',
  'app.processes.name.core': '앱 코어',
  'app.processes.what.core':
    '창이 없는 부분입니다. 설정을 보관하고, 오디오 장치와 시스템 이퀄라이저와 통신하고, 업데이트를 확인하며, 이 목록의 나머지를 모두 시작합니다.',
  'app.processes.name.engine': '오디오 엔진(C++)',
  'app.processes.what.engine':
    'FluidEQ의 자체 엔진입니다. 재생하는 내용을 디코딩하면서 이퀄라이저를 적용합니다. 나머지와는 별개의 프로그램이라 Windows에서 따로 표시됩니다.',
  'app.processes.name.graphics': '그래픽',
  'app.processes.what.graphics':
    '화면의 모든 것을 그래픽 카드로 그립니다: 스펙트럼, 곡선, 모든 애니메이션, 장면. 무언가 움직일 때마다 바쁘며, AI 모델은 실행하지 않습니다.',
  'app.processes.name.shareCapture': '오디오 캡처',
  'app.processes.what.shareCapture':
    '오디오 공유, 두 번째 출력, 스마트 보정에 쓰기 위해, 이 PC에서 재생되는 소리를 이퀄라이저를 거치기 전에 캡처합니다. 그중 하나를 사용하는 동안에만 실행됩니다.',
  'app.processes.name.sharePlayback': '공유 오디오 재생',
  'app.processes.what.sharePlayback':
    '다른 FluidEQ가 이 PC로 공유하는 소리를 재생하고 오디오 캡처를 시작합니다. 그래서 이 PC가 보내는 소리에 받은 소리가 다시 섞이지 않습니다. 그중 하나를 사용하는 동안에만 실행됩니다.',
  'app.processes.name.volume': '시스템 볼륨',
  'app.processes.what.volume':
    'FluidEQ의 볼륨 슬라이더에 Windows의 볼륨과 음소거를 반영하고, 슬라이더를 움직이면 Windows의 볼륨을 바꿉니다. 슬라이더가 화면에 있는 동안에만 실행됩니다.',
  'app.processes.name.games': '게임 감지',
  'app.processes.what.games':
    '어떤 프로그램이 맨 앞에 있는지 FluidEQ에 알려 주어, 게임으로 전환하는 순간 그 게임의 사운드가 켜지게 합니다. 전용 사운드가 있는 게임이 있거나 게이밍 랩이 열려 있을 때만 실행됩니다.',
  'app.processes.name.gameCard': '게임 알림',
  'app.processes.what.gameCard':
    '게임을 시작하면 게임 사운드가 켜졌다고, 게임을 닫으면 음악 사운드로 돌아왔다고 알려 주는 바탕 화면 알림입니다. 몇 초 동안 표시된 뒤 저절로 닫힙니다.',
  'app.processes.name.awayCard': '보이지 않을 때 확인',
  'app.processes.what.awayCard':
    '동영상이나 노래방 곡이 재생되는 중에 FluidEQ가 보이지 않게 되면, 계속 재생할지 멈추고 메모리를 비울지 묻는 바탕 화면 알림입니다. 답하거나 창을 다시 열 때까지 표시됩니다.',
  'app.processes.name.ornaments': '창 장식',
  'app.processes.what.ornaments': '창 테마가 창 바깥에 거는 조명과 그림입니다.',
  'app.processes.name.trayMenu': '트레이 메뉴',
  'app.processes.what.trayMenu':
    '작업 표시줄 트레이에 있는 FluidEQ 아이콘의 메뉴입니다. 포인터가 아이콘 위에 있거나 메뉴가 열려 있는 동안에만 있고, 그 뒤에는 사라집니다.',
  'app.processes.name.outputs': '출력 감시자',
  'app.processes.what.outputs':
    '출력이 연결되거나, 분리되거나, 바뀌었다는 Windows의 알림을 받습니다. 그래서 창이 숨겨져 있어도 FluidEQ가 그 출력의 프로필로 바꿉니다. FluidEQ가 실행되는 동안 계속 실행됩니다.',
  'app.processes.name.soundCore': '사운드 코어',
  'app.processes.what.soundCore':
    'FluidEQ가 실행되는 동안 창이 어떤 상태이든 오디오 엔진이 사운드를 계속 적용하도록 합니다. FluidEQ가 사운드를 해제하지 않고 종료되면 모든 출력에서 사운드를 해제합니다. FluidEQ가 실행되는 동안 계속 실행됩니다.',
  'app.processes.name.mediaWatch': '다른 앱의 미디어',
  'app.processes.what.mediaWatch':
    'Spotify, 브라우저 등 다른 플레이어에서 재생 중인 내용을 읽어, 플레이어 바에 표시하고 제어할 수 있게 합니다. FluidEQ에 더 이상 필요 없으면 멈춥니다.',
  'app.processes.name.models': '노래방 모델',
  'app.processes.what.models':
    '노래방을 준비할 때 음악에서 목소리를 분리하고 가수의 음정을 따라갑니다. 처음 필요할 때 시작되고 따로 실행되므로, 모델에 문제가 생겨도 앱은 멈추지 않습니다.',
  'app.processes.name.libraryScan': '라이브러리 스캔',
  'app.processes.what.libraryScan':
    '라이브러리가 스캔하는 동안 음악 폴더를 읽습니다: 태그, 길이, 커버 이미지. 스캔할 때 시작되고 끝나면 닫힙니다.',
  'app.processes.name.sound': '브라우저 소리',
  'app.processes.what.sound':
    '온라인 미디어 탭과 페이지에서 재생되는 소리를 위한 Chromium 자체 오디오입니다. 내 음악은 이곳을 거치지 않습니다.',
  'app.processes.name.network': '네트워크',
  'app.processes.what.network':
    '업데이트 확인, 커버 이미지, 온라인 미디어 탭이 불러오는 모든 것을 담당합니다. 여기의 다른 프로세스는 네트워크에 연결하지 않습니다.',
  'app.processes.name.devices': '장치 목록',
  'app.processes.what.devices':
    '앱이 Windows에 어떤 오디오 장치가 있는지 물을 때 Chromium이 시작합니다. 같은 요청에 비디오 장치 목록도 들어 있지만, 카메라를 켜거나 녹화하지 않습니다.',
  'app.processes.name.page': '웹페이지',
  'app.processes.what.page':
    '온라인 미디어 탭에서 열린 페이지입니다. 앱 화면과 별도의 프로세스에서 실행됩니다.',
  'app.processes.name.systemEngine': 'FluidEQ 엔진(Windows 오디오)',
  'app.processes.what.systemEngine':
    'Windows의 오디오 서비스 안에서 실행되는 이퀄라이저로, 들리는 모든 소리에 적용됩니다. 이 서비스는 사운드 카드의 효과와 함께 쓰이므로 메모리와 CPU를 표시만 하고 합계에는 넣지 않습니다.',
  'app.processes.name.meter': '프로세스 미터',
  'app.processes.what.meter':
    '작업 관리자와 같은 방식으로 이 목록의 수치를 재므로 서로 맞아떨어집니다. 이 목록이 열려 있는 동안에만 실행됩니다.',
  'app.processes.name.lighting': '동적 조명',
  'app.processes.what.lighting':
    'Windows Dynamic Lighting을 지원하는 장치에 장면의 색을 전달합니다. 조명이 켜져 있거나 그 페이지가 열려 있는 동안에만 실행됩니다.',
  'app.processes.name.helper': '도우미',
  'app.processes.what.helper':
    '필요할 때 시작되는 Chromium 서비스입니다. FluidEQ가 직접 지정해 요청하는 것은 아닙니다.',
  'app.processes.gpu': 'GPU',
  'app.processes.gpuMemory': 'GPU 메모리',
  'app.processes.io': 'I/O',
  'app.processes.memoryHelp':
    '각 프로세스가 혼자 차지하는 RAM으로, 작업 관리자의 메모리 열과 같습니다. 여러 프로세스가 함께 쓰는 메모리는 그곳이나 여기의 어느 수치에도 들어 있지 않습니다.',
  'app.processes.cpuHelp':
    '최근 2초 동안 PC의 모든 프로세서 중 사용한 비율로, 작업 관리자의 세부 정보 탭과 같은 방식으로 셉니다.',
  'app.processes.gpuHelp':
    '최근 2초 동안 가장 바쁜 그래픽 엔진의 사용률로, 작업 관리자의 GPU 열과 같습니다. 아래는 어떤 엔진인지입니다. FluidEQ는 가려져 있거나 최소화되어 있으면 아무것도 그리지 않으므로, 작업 관리자로 덮으면 그 열은 0%로 내려갑니다.',
  'app.processes.gpuMemoryHelp':
    '그래픽 카드 자체의 메모리입니다. 아래는 카드가 PC의 RAM에서 빌려 쓰는 양입니다.',
  'app.processes.ioHelp':
    '매초 읽고 쓰는 모든 것입니다. 파일뿐 아니라 인터페이스가 그림을 그래픽에 넘기는 것처럼 FluidEQ 프로세스끼리 주고받는 작업도 포함하며, 이는 양쪽에서 한 번씩 셉니다. 작업 관리자 디스크 열의 디스크만의 수치는 Windows가 관리자 권한으로 실행된 프로그램에만 제공합니다.',
  'app.processes.megabytes': '{value}MB',
  'app.processes.megabytesPerSecond': '{value}MB/s',
  'app.processes.gpuShared': '+{value}MB 공유',
  'app.processes.started': '이 프로세스가 시작한 것도 여기에 포함: {names}',
  'app.processes.totalLabel': 'FluidEQ 합계',
  'app.processes.totalWhat':
    '위의 모든 행. 단, 다른 프로그램과 함께 쓰는 Windows 오디오 서비스는 제외합니다. 브라우저처럼 FluidEQ가 열어 주기만 하는 프로그램은 FluidEQ가 아니므로 표시되지 않습니다.',
  'app.processes.resize':
    '드래그하여 {column} 너비를 조절합니다. 두 번 클릭하면 원래 너비로 돌아갑니다.',
  'app.processes.counted': '각 수치가 세는 것',
  'app.processes.ended': '종료됨',
  'app.processes.noScene': '재생 중인 장면이 없습니다.',
  'app.processes.sharedTag': '합계 제외',
  'app.processes.name.crashReporter': '충돌 보고',
  'app.processes.what.crashReporter':
    'Chromium의 충돌 보고 도구입니다. 거의 아무것도 쓰지 않고 기다리다가 이 프로세스 중 하나가 충돌할 때만 보고서를 씁니다.',
  'app.processes.name.chatRelay': '스튜디오 채팅 중계 (개발용)',
  'app.processes.what.chatRelay':
    '개발 빌드가 다시 시작되는 동안에도 스튜디오 채팅이 계속 돌아가게 합니다. 설치된 FluidEQ에는 없습니다.',
  'app.processes.name.studioChat': '스튜디오 채팅',
  'app.processes.what.studioChat':
    '스튜디오 채팅을 위해 일하는 사용자 자신의 Claude Code입니다. 그 채팅을 위해 실행하는 모든 프로그램이 이 행에 포함됩니다.',
};

export default appProcesses;
