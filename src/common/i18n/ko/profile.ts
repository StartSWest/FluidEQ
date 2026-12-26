/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const profile = {
  'profile.name.title': '갤러리에 표시될 모습을 정하세요',
  'profile.name.body':
    '핸들과 이름입니다. 장면 갤러리에서 내 장면의 제작자로 표시됩니다. 로그인한 사람은 누구나 볼 수 있지만, 이메일은 아무에게도 보이지 않습니다.',
  'profile.name.handle': '핸들',
  'profile.name.handleHint': '영문, 숫자, _ 3~20자',
  'profile.name.name': '표시 이름',
  'profile.name.previewName': '이름',
  'profile.name.save': '저장',
  'profile.name.choose': '이름을 정하세요',
  'profile.name.error.handleTaken':
    '그 핸들은 이미 사용 중입니다. 다른 핸들을 입력해 보세요.',
  'profile.name.error.reserved':
    'FluidEQ 전용으로 예약된 이름입니다. 다른 이름을 선택하세요.',
  'profile.name.error.unreadable':
    '보이지 않는 문자가 이름에 들어 있습니다. 다시 입력하세요.',
  'profile.name.error.signedOut': '로그아웃되었습니다. 다시 로그인하세요.',
  'profile.name.error.network':
    '서버에 연결할 수 없습니다. 연결을 확인하고 다시 시도하세요.',
  'profile.name.error.rejected':
    '서버에서 이 이름을 거부했습니다. 다른 이름을 시도해 보세요.',
} satisfies Partial<Dictionary>;

export default profile;
