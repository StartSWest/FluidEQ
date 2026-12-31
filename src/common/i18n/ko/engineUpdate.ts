/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const engineUpdate = {
  'engineUpdate.title': 'FluidEQ의 오디오 엔진을 업데이트하세요',
  'engineUpdate.body':
    '오디오 엔진은 FluidEQ에서 소리를 실제로 바꾸는 부분입니다. 이 PC에 설치된 엔진은 이 버전의 것이 아닙니다. 업데이트하기 전까지 일부 사운드 기능이 작동하지 않을 수 있습니다. Windows가 권한을 요청하고, 소리가 몇 초 동안 멈춥니다.',
  'engineUpdate.action': '오디오 엔진 업데이트',
  'engineUpdate.running': '오디오 엔진 업데이트 중…',
  'engineUpdate.doneTitle': 'FluidEQ의 오디오 엔진이 최신 상태입니다',
  'engineUpdate.doneBody':
    'Windows 오디오가 새 엔진으로 다시 시작되었습니다. 출력과 EQ는 그대로입니다. 아직 소리가 나지 않는 앱은 다시 여세요.',
  'engineUpdate.declined':
    'Windows 권한이 거부되어 오디오 엔진이 업데이트되지 않았습니다. 업데이트하기 전까지 일부 사운드 기능이 작동하지 않을 수 있습니다.',
  'engineUpdate.failed':
    '오디오 엔진을 업데이트할 수 없습니다. 업데이트하기 전까지 일부 사운드 기능이 작동하지 않을 수 있습니다.',
} satisfies Partial<Dictionary>;

export default engineUpdate;
