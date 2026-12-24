/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const engineUpdate = {
  'engineUpdate.title': '새로운 FluidEQ 엔진이 준비되었습니다',
  'engineUpdate.body':
    '이 버전의 FluidEQ에는 업데이트된 오디오 엔진이 들어 있습니다. 설치할 때 Windows가 권한을 요청하고, 오디오가 몇 초 동안 다시 시작됩니다.',
  'engineUpdate.action': '엔진 업데이트',
  'engineUpdate.running': '엔진 업데이트 중…',
  'engineUpdate.doneTitle': 'FluidEQ 엔진이 최신 상태입니다.',
  'engineUpdate.doneBody':
    'Windows 오디오가 새 엔진으로 다시 시작되었습니다. 출력과 EQ는 그대로입니다. 아직 소리가 나지 않는 앱은 다시 여세요.',
  'engineUpdate.declined':
    'Windows 권한이 거부되어, 기존 엔진이 계속 EQ를 재생합니다.',
  'engineUpdate.failed':
    '엔진을 업데이트할 수 없어, 기존 엔진이 계속 EQ를 재생합니다.',
} satisfies Partial<Dictionary>;

export default engineUpdate;
