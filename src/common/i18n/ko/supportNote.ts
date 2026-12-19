/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import type en from '../en/supportNote';

const supportNote: Record<keyof typeof en, string> = {
  'supportNote.eyebrow': '만든 사람의 메시지',
  'supportNote.title': 'FluidEQ는 무료입니다. 계속될 수 있도록 도와주세요.',
  'supportNote.from': 'FluidEQ를 만드는 {author} 드림.',
  'supportNote.portrait': '책상 앞의 {author}',
  'supportNote.fact.years': '년째 소프트웨어 개발',
  'supportNote.fact.days': '일째 FluidEQ 개발',
  'supportNote.fact.languages': '개 언어',
  'supportNote.pitch':
    'FluidEQ는 멋진 소프트웨어이며 완전히 무료입니다. 모든 빌드는 서명되어 있고, 바로 실행할 수 있으며, 모두에게 똑같습니다. 여러분의 환경에서 자리를 잡았다면, 제가 계속 멋진 것을 만들 수 있도록 이 작업을 후원해 주세요.',
  'supportNote.why':
    'FluidEQ는 모두가 무료로 쓸 수 있는 개인 프로젝트로 만들었습니다. 또한 저희를 받아 준 멋진 새 나라, 미국에서 보내는 첫 몇 해 동안 가족과 아이들을 부양하는 방법이기도 합니다. 여러분의 후원이 제 가족을 지탱합니다.',
  'supportNote.story': '여기까지 온 길',
  'supportNote.story.1.when': '12살',
  'supportNote.story.1.what':
    '첫 프로그램은 한 줄짜리 화면과 감열식 프린터가 달린 PC에서 아버지를 위해 변압기를 계산하는 것이었습니다.',
  'supportNote.story.2.when': 'MSX · BASIC',
  'supportNote.story.2.what': '기계의 문자를 직접 재정의해서 만든 미니 게임.',
  'supportNote.story.3.when': '학교',
  'supportNote.story.3.what':
    '게임과, 그림을 카세트에 저장하는 그림 앱으로 학교 대회에서 우승했습니다.',
  'supportNote.story.4.when': 'Pascal · UCI',
  'supportNote.story.4.what':
    '전국 프로그래밍 대회, 그리고 UCI에서 정보공학 전공, 2003–2009.',
  'supportNote.story.5.when': '28년 이상',
  'supportNote.story.5.what':
    'C++, Java, .NET 기업 시스템; Swift와 React Native 모바일 팀을 이끌었습니다.',
  'supportNote.story.6.when': '2024 · 미국',
  'supportNote.story.6.what':
    '두 아들이 자유롭게 자라 스스로 미래를 만들 수 있도록 가족과 함께 미국에 왔습니다.',
  'supportNote.story.7.when': '2026 · FluidEQ',
  'supportNote.story.7.what':
    '2026년 8월부터: 자체 오디오 엔진과 {languages}개 언어. 이 모든 것을 한 사람이 만듭니다.',
  'supportNote.ways': '후원 방법',
  'supportNote.github.hint': '매월 또는 한 번, GitHub 계정으로.',
  'supportNote.qr.github': 'GitHub Sponsors 페이지 QR 코드',
  'supportNote.share': '후원이 어렵다면 공유해 주세요',
  'supportNote.share.hint':
    'FluidEQ를 공유하는 것도 똑같이 큰 도움이 됩니다. 여러분을 통해 알게 된 한 사람 한 사람이 FluidEQ를 키웁니다. 공유한 뒤 “이미 FluidEQ를 후원하고 있어요”를 누르면 이 메시지는 다시 나타나지 않습니다.',
  'supportNote.shareOpen': 'FluidEQ 공유하기',
  'supportNote.shareWindow.eyebrow': '널리 알려 주세요',
  'supportNote.shareWindow.description':
    '후원이 어렵다면? 게시물 하나도 똑같이 도움이 됩니다.',
  'supportNote.shareWindow.hint':
    '카드를 복사하고 SNS를 열어 게시물에 붙여 넣으세요.',
  'supportNote.shareWindow.note':
    'X는 글도 함께 받지만 LinkedIn과 Facebook은 링크만 받으니 카드와 글을 붙여 넣으세요.',
  'supportNote.card.free': '무료',
  'supportNote.card.openSource': '오픈 소스',
  'supportNote.hire': '함께 일해요',
  'supportNote.hire.body':
    'FluidEQ는 정성과 애정을 담아, 아주 작은 부분까지 신경 써서 만들었습니다. 곡선이 한눈에 어떻게 읽히는지, 노브를 천천히 돌리면 무엇이 일어나는지, 버튼에 어떤 말을 넣을지까지요. 오디오 엔진부터 마지막 픽셀까지 이렇게 만드는 사람이 귀사에 필요하다면, 이야기 나눠요.',
  'supportNote.note':
    '응답하실 때까지 이 메시지는 일주일에 한 번 다시 표시됩니다.',
  'supportNote.already': '이미 FluidEQ를 후원하고 있어요',
  'supportNote.support': 'FluidEQ 후원하기',
  'supportNote.later': '다음 주에 다시 알림',
  'supportNote.thanks.title': '감사합니다!',
  'supportNote.thanks.body':
    '브라우저에 페이지가 열려 있습니다. 끝나면 여기서 알려 주세요. 그러면 이 메시지는 다시 나타나지 않습니다.',
  'supportNote.thanks.notYet': '아직이요',
  'supportNote.thanks.done': '완료, FluidEQ를 후원합니다',
  'supportNote.tour.name': '한 사람이 만들었습니다',
  'supportNote.tour.subtitle': '개발 후원',
  'supportNote.tour.title': '한 사람이 만든 소프트웨어',
};

export default supportNote;
