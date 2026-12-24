/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const troubleshoot = {
  'troubleshoot.title': '오디오 문제 해결',
  'troubleshoot.description':
    '위에서부터 차례로 해 보고, 효과가 있으면 거기서 멈추세요. 아래로 갈수록 영향이 큰 방법이며, 대부분은 첫 번째에서 해결됩니다.',
  'troubleshoot.footer':
    '다 해 봐도 해결되지 않나요? 같은 메뉴의 **{report}**를 사용하세요. 개인을 알아볼 수 있는 내용을 뺀 로그를 모아, 보내기 전에 전체 내용을 보여 드립니다.',
  'troubleshoot.tried': '해 봤음',
  'troubleshoot.restart.title': 'Windows 오디오 다시 시작',
  'troubleshoot.restart.when':
    '소리가 멈췄거나, 무언가 재생 중인데 그래프가 평평해졌습니다. 거의 모든 경우에 이 방법으로 해결되니 가장 먼저 해 보세요.',
  'troubleshoot.restart.cost':
    '몇 초 동안 소리가 나지 않습니다. Windows가 권한을 요청합니다.',
  'troubleshoot.apo.reselect.title': 'Equalizer APO에서 장치 다시 선택',
  'troubleshoot.apo.reselect.when':
    '어떤 장치에는 이퀄라이저가 적용되고 다른 장치에는 적용되지 않거나, 방금 연결한 헤드셋에 효과가 없습니다. Equalizer APO는 출력마다 따로 연결되며, 새 장치는 직접 선택해야 연결됩니다.',
  'troubleshoot.apo.reselect.cost':
    'Equalizer APO의 Device Selector를 엽니다. 끝나면 컴퓨터를 다시 시작해야 합니다.',
  'troubleshoot.apo.openSelector': 'Device Selector 열기',
  'troubleshoot.apo.mode.title': '다른 설치 모드 사용해 보기',
  'troubleshoot.apo.mode.when':
    'Device Selector에서 장치를 선택했는데도 효과가 없거나, 선택하면 그 장치에서 소리가 아예 나지 않습니다. Equalizer APO는 두 가지 방식으로 Windows 오디오에 연결할 수 있고, 일부 하드웨어는 그중 하나로만 작동합니다.',
  'troubleshoot.apo.mode.cost':
    '컴퓨터를 다시 시작해야 합니다. 같은 방법으로 되돌릴 수 있습니다.',
  'troubleshoot.apo.mode.detail':
    'Device Selector에서 **Troubleshooting options**를 여세요. 기본값은 대부분의 컴퓨터에서 작동하는 **APO** 설치입니다. 다른 방법은 **Install as SFX/EFX**이며, 드라이버에 자체 효과가 있는 장치(노트북과 게이밍 오디오에 많습니다)에 사용합니다. 장치를 선택한 뒤 작동하지 않는다면, 이퀄라이저를 적용할 수 없다고 판단하기 전에 다른 모드를 시도해 보세요.',
  'troubleshoot.apo.reinstall.title': 'Equalizer APO 재설치',
  'troubleshoot.apo.reinstall.when':
    '앞의 두 방법으로 달라진 것이 없거나, Windows 업데이트 뒤로 이퀄라이저가 작동하지 않습니다. 설치 프로그램이 복구 도구이기도 해서, 오디오 구성 요소를 다시 등록하고 장치 목록을 다시 엽니다.',
  'troubleshoot.apo.reinstall.cost':
    '관리자 권한이 필요하고, 끝나면 컴퓨터를 다시 시작해야 합니다. FluidEQ 프로필과 프리셋은 그대로입니다.',
  'troubleshoot.apo.readd.title': '장치를 제거하고 다시 시작한 뒤 다시 추가',
  'troubleshoot.apo.readd.when':
    '다시 설치한 뒤에도 특정 장치에만 문제가 있을 때 사용하세요. Device Selector에서 장치 선택을 해제하고 컴퓨터를 다시 시작한 다음, 다시 선택하고 한 번 더 다시 시작하세요.',
  'troubleshoot.apo.readd.cost': '컴퓨터를 두 번 다시 시작해야 합니다.',
  'troubleshoot.apo.readd.detail':
    '두 번 다시 시작하는 데는 이유가 있습니다. Equalizer APO는 컴퓨터가 시작될 때 오디오 장치에 연결됩니다. 그래서 Windows가 실행 중일 때 해제한 장치는 다시 시작하기 전까지 반쯤 연결된 상태로 남고, 그 전에 다시 추가하면 고장 난 상태가 그대로 되살아납니다.',
  'troubleshoot.engine.enable.title': '출력에 FluidEQ 엔진 다시 설정',
  'troubleshoot.engine.enable.when':
    '어떤 장치에는 이퀄라이저가 적용되고 다른 장치에는 적용되지 않거나, 방금 연결한 헤드셋에 효과가 없습니다. 엔진은 출력마다 따로 연결되며, Windows 업데이트 때문에 이미 연결된 출력에서 분리될 수도 있습니다.',
  'troubleshoot.engine.permission':
    'Windows가 권한을 요청하고, 오디오가 잠시 다시 시작됩니다. 컴퓨터를 다시 시작할 필요는 없습니다.',
  'troubleshoot.engine.remove.title': '이 출력에서 FluidEQ 엔진 제거',
  'troubleshoot.engine.remove.when':
    '이 출력에만 위의 방법으로 고쳐지지 않는 문제가 있거나, 이 출력을 다른 오디오 프로그램에 돌려주고 싶을 때 사용하세요. 지금 Windows가 재생 중인 출력에서 엔진을 빼고, 엔진이 대신했던 것을 다시 넣습니다.',
  'troubleshoot.engine.remove.cost':
    'Windows가 권한을 요청하고, 오디오가 잠시 다시 시작됩니다. 다른 출력은 그대로이며, 위 단계로 다시 넣을 수 있습니다.',
  'troubleshoot.engine.remove.action': '이 출력에서 제거',
} satisfies Partial<Dictionary>;

export default troubleshoot;
