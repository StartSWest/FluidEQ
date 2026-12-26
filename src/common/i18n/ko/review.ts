/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const review = {
  'review.sent': '{date}에 보냄',
  'review.reason.flashing': '번쩍이거나 깜박임',
  'review.reason.rights': '다른 사람의 작품',
  'review.reason.offensive': '불쾌한 내용',
  'review.reason.broken': '깨졌거나 너무 무거워 재생할 수 없음',
  'review.reason.quality': '아직 갤러리 수준에 미치지 못함',
  'review.reason.other': '기타',
  'review.state.pending': '검토 중',
  'review.state.pendingUpdate': '버전 {version} 검토 중',
  'review.state.rejected': '승인되지 않음',
  'review.state.rejectedUpdate': '버전 {version}이 승인되지 않음',
  'review.withdraw': '검토 취소',
  'review.withdrawConfirm': '검토를 취소할까요?',
  'review.remove': '제거',
  'review.removeConfirm': '목록에서 제거할까요?',
  'review.withdrawn': '{name}의 검토를 취소했습니다.',
  'review.notice.approved': '{name}이(가) 갤러리에 있습니다',
  'review.notice.approvedBody':
    '승인되었습니다. 이제 어디서나 무료로 재생할 수 있고, 누구나 받을 수 있습니다.',
  'review.notice.approvedUpdate': '{name} 버전 {version}이 갤러리에 있습니다',
  'review.notice.approvedUpdateBody':
    '승인되었습니다. 이 장면을 가진 모든 사람이 새 버전을 받습니다.',
  'review.notice.rejected': '{name}이(가) 승인되지 않았습니다',
  'review.notice.rejectedUpdate': '{name} 버전 {version}이 승인되지 않았습니다',
  'review.notice.keepsLive':
    '이 장면을 가진 사람은 모두 버전 {version}을 유지합니다.',
  'review.notice.blockAccount':
    '{count}일 동안 장면을 검토에 보낼 수 없습니다.',
  'review.notice.blockScene':
    '{count}일 동안 이 장면을 다시 검토에 보낼 수 없습니다.',
  'review.notice.gotIt': '확인',
  'review.notice.openStudio': '스튜디오 열기',
  'review.notice.openMine': '내 장면',
  'review.next': '수정한 뒤 다시 게시하세요.',
  'review.mark.rejected': '갤러리 승인 안 됨',
  'review.mark.rejectedOn': '{date}에 승인되지 않음',
  'review.mark.pending': '검토 대기 중',
  'review.mark.suggestion': '승인됨 · 검토 제안 있음',
  'review.suggestion.label': '검토에서 받은 제안',
  'review.suggestion.approvedOn': '{date}에 승인됨',
  'review.suggestion.aside':
    '장면은 지금 그대로 갤러리에 있습니다. 다음 버전을 위한 아이디어일 뿐입니다.',
  'review.suggestion.short': '제안',
} satisfies Partial<Dictionary>;

export default review;
