/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** 프리셋 탭의 추천과 커뮤니티. `en/presetCommunity.ts` 참고. */
export default {
  'presetCommunity.fromPeople': '사람들이 만든',
  'presetCommunity.featured': '추천',
  'presetCommunity.community': '커뮤니티',
  'presetCommunity.pick': 'FluidEQ 추천',
  'presetCommunity.member': 'FluidEQ 회원',

  'presetCommunity.sort.label': '정렬',
  'presetCommunity.sort.top': '인기',
  'presetCommunity.sort.new': '최신',
  'presetCommunity.sort.week': '이번 주',

  'presetCommunity.likes':
    '좋아요: {count}. 좋아요는 별 네 개나 다섯 개 평가입니다.',
  'presetCommunity.byline': '{author} 님이 공유 · {date}',
  'presetCommunity.trying':
    '지금 재생 중입니다. 다른 것을 고르면 원래 소리로 돌아옵니다.',
  'presetCommunity.cantTry':
    'EQ가 Equalizer APO 자체 파일에서 바뀌어 있어서, 이것을 들어 보면 그 변경이 사라집니다. 들으려면 프리셋을 추가하세요.',
  'presetCommunity.inYours': '이미 너의 것에 있음',
  'presetCommunity.copyLink': '링크 복사',
  'presetCommunity.linkCopied': '링크를 복사했습니다',
  'presetCommunity.report': '이 프리셋 신고',
  'presetCommunity.reported': '신고함',
  'presetCommunity.more': '더 보기',
  'presetCommunity.searching': '커뮤니티에서 찾는 중…',

  'presetCommunity.loading': 'FluidEQ에서 프리셋을 가져오는 중…',
  'presetCommunity.offline':
    'FluidEQ가 서버에 연결하지 못했습니다. 연결을 확인하고 다시 시도하세요.',
  'presetCommunity.retry': '다시 시도',
  'presetCommunity.empty':
    '아직 아무것도 없습니다. 내 프리셋을 공유해 보세요. 너의 것에서 ⋯ 메뉴를 열고 커뮤니티에 표시를 고르세요.',
  'presetCommunity.emptyWeek':
    '이번 주에는 아직 공유된 것이 없습니다. 나머지는 인기와 최신에 있습니다.',

  'presetCommunity.list': '커뮤니티에 표시',
  'presetCommunity.unlist': '커뮤니티에서 내리기',
  'presetCommunity.listed': '커뮤니티에 표시됨',
  'presetCommunity.listedHint':
    '회원들이 커뮤니티에서 내 이름과 함께 찾을 수 있습니다. 언제든 내릴 수 있습니다.',
  'presetCommunity.notListed':
    '링크가 있는 사람만 볼 수 있습니다. 커뮤니티에 표시하면 모든 회원이 찾을 수 있습니다.',
  'presetCommunity.listing': '저장하는 중…',
  'presetCommunity.unlisted': '커뮤니티에서 내렸습니다',
  'presetCommunity.notYours':
    '다른 회원의 링크로 받은 것이라, 공유는 그 회원의 몫입니다.',
  'presetCommunity.hidden':
    'FluidEQ가 신고를 검토하는 동안 숨겨집니다. 유지되면 다시 나타납니다.',
} as const;
