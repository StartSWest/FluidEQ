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

  'presetCommunity.sort.label': '정렬',
  'presetCommunity.sort.top': '인기',
  'presetCommunity.sort.new': '최신',
  'presetCommunity.sort.week': '이번 주',

  'presetCommunity.likes':
    '좋아요: {count}. 좋아요는 포럼 게시글에 남긴 👍입니다.',
  'presetCommunity.byline': '{author} 게시 · {date}',
  'presetCommunity.trying':
    '지금 재생 중입니다. 다른 것을 고르면 원래 소리로 돌아옵니다.',
  'presetCommunity.cantTry':
    'EQ가 Equalizer APO 자체 파일에서 바뀌어 있어서, 이것을 들어 보면 그 변경이 사라집니다. 들으려면 프리셋을 추가하세요.',
  'presetCommunity.inYours': '이미 내 프리셋에 있음',
  'presetCommunity.report': 'GitHub에서 신고',
  'presetCommunity.more': '더 보기',

  'presetCommunity.loading': '포럼에서 프리셋을 가져오는 중…',
  'presetCommunity.offline':
    'FluidEQ가 포럼에 연결하지 못했습니다. 연결을 확인하고 다시 시도하세요.',
  'presetCommunity.retry': '다시 시도',
  'presetCommunity.empty':
    '아직 아무것도 없습니다. 내 프리셋을 공유해 보세요. 내 프리셋에서 ⋯ 메뉴를 열고 커뮤니티에 표시를 고르세요.',
  'presetCommunity.emptyWeek':
    '이번 주에는 아직 공유된 것이 없습니다. 나머지는 인기와 최신에 있습니다.',

  'presetCommunity.onForum': '포럼',
  'presetCommunity.yourPost': '포럼의 내 게시글',
  'presetCommunity.comments': '댓글 {count}개',
  'presetCommunity.comments.one': '댓글 1개',
  'presetCommunity.noComments': '아직 댓글이 없습니다.',
  'presetCommunity.countsLater':
    '포럼 목록이 갱신되면 좋아요와 댓글이 여기에 표시됩니다.',
  'presetCommunity.gone': '이 게시글은 더 이상 포럼에 없습니다.',
  'presetCommunity.like': '좋아요',
  'presetCommunity.liked': '좋아요 누름',
  'presetCommunity.likeElsewhere':
    '포럼에서 게시글을 엽니다. 좋아요를 누르려면 거기서 GitHub에 로그인하세요.',
  'presetCommunity.review': '포럼에서 리뷰',
  'presetCommunity.openPost': '게시글 열기',

  'presetCommunity.list': '커뮤니티에 표시',
  'presetCommunity.unlist': '커뮤니티에서 내리기',
  'presetCommunity.update': '커뮤니티에서 업데이트',
  'presetCommunity.listed': '커뮤니티에 표시됨',
  'presetCommunity.listedHint':
    '포럼 Presets 게시판에 GitHub 이름으로 올린 내 게시글입니다. 언제든 내릴 수 있습니다.',
  'presetCommunity.notListed':
    '커뮤니티에 표시하면 GitHub 이름으로 포럼 Presets 게시판에 올라가 누구나 써 볼 수 있습니다.',
  'presetCommunity.changed':
    '게시한 뒤에 바꾸었습니다. 지금 소리를 공유하려면 게시글을 업데이트하세요.',
  'presetCommunity.listing': '처리 중…',
  'presetCommunity.unlisted': '커뮤니티에서 내렸습니다',
  'presetCommunity.updated': '커뮤니티에서 업데이트됨',
  'presetCommunity.compose':
    '포럼에서 게시글 작성 화면이 열렸습니다. 거기서 GitHub에 로그인하고 주제 게시를 누르세요.',
  'presetCommunity.notYours':
    '다른 회원의 게시글에서 온 것이라 공유는 그분의 몫입니다.',
  'presetCommunity.signedOut': '먼저 포럼에서 GitHub에 로그인하세요.',
  'presetCommunity.rateLimited':
    'GitHub가 잠시 기다려 달라고 합니다. 나중에 다시 시도하세요.',
  'presetCommunity.nameTaken':
    '커뮤니티의 다른 프리셋이 이미 이 이름을 쓰고 있습니다. 이름을 바꾼 뒤 다시 표시하세요.',
  'presetCommunity.unconfigured':
    '이 FluidEQ 빌드는 포럼에 게시할 수 없습니다.',
  'presetCommunity.failed': '포럼이 응답하지 않았습니다. 다시 시도하세요.',
} as const;
