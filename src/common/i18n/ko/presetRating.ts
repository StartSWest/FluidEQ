/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** 공유 프리셋의 평점, 리뷰, 신고. `en/presetRating.ts` 참고. */
export default {
  'presetRating.reportPreset': '프리셋 신고',
  'presetRating.reportedPreset': '이 프리셋을 신고했습니다',

  'presetRating.cancel': '취소',

  'presetRating.error.suspended':
    '이 계정은 지금 평가하거나 신고할 수 없습니다.',
  'presetRating.error.own': '내가 만든 프리셋입니다.',
  'presetRating.error.takenDown': '이 프리셋에 대한 내 평가가 삭제되었습니다.',
  'presetRating.error.rateLimited':
    '이번 시간에 너무 많았습니다. 나중에 다시 시도하세요.',
  'presetRating.error.hasLink':
    '링크를 빼 주세요. 리뷰에는 주소를 넣을 수 없습니다.',
  'presetRating.error.tooLong': '280자 이내로 써 주세요.',
  'presetRating.error.missing': '이 프리셋은 더 이상 공유되지 않습니다.',
  'presetRating.error.offline': 'FluidEQ 서버에서 응답이 없습니다.',

  'presetRating.reportTitle': '{name} 신고',
  'presetRating.reportReviewTitle': '이 리뷰 신고',
  'presetRating.reportLead':
    '무엇이 문제인지 알려 주세요. 누가 보냈는지는 작성자에게 보이지 않습니다.',
  'presetRating.reason.loud': '너무 크거나 귀가 아픔',
  'presetRating.reason.loudHint': '듣기 괴롭거나 심하게 찢어짐',
  'presetRating.reason.offensive': '불쾌한 이름이나 글',
  'presetRating.reason.offensiveHint': '혐오, 괴롭힘, 성인 콘텐츠',
  'presetRating.reason.copied': '다른 사람 것을 베낌',
  'presetRating.reason.copiedHint': '남의 프리셋을 자기 것처럼 올림',
  'presetRating.reason.spam': '스팸 또는 광고',
  'presetRating.reason.spamHint': '무언가를 파는 이름이나 리뷰',
  'presetRating.reportNote': '신고가 3건이면 검토할 때까지 숨겨집니다.',
  'presetRating.send': '신고 보내기',
  'presetRating.sending': '보내는 중…',
} as const;
