/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { Dictionary } from '../en';

const subscription = {
  'subscription.name': 'Plus',
  'subscription.get': 'Plus 가입',
  'subscription.getAgain': 'Plus 다시 가입',
  'subscription.manage': 'Plus 관리',
  'subscription.included': 'Plus에 포함',
  'subscription.veil.withPlus': '내 Plus로 재생됩니다',

  'subscription.plan.monthly': '월간',
  'subscription.plan.yearly': '연간',
  'subscription.plan.perMonth': '월 {price}',
  'subscription.plan.perYear': '연 {price}',
  'subscription.plan.both': '월 {monthly} 또는 연 {yearly}',
  'subscription.plan.cancelAnytime': '언제든지 해지할 수 있습니다.',
  'subscription.plan.monthlyEquivalent': '월 {price}에 해당합니다.',
  'subscription.plan.save': '{percent}% 절약',

  'subscription.status.grace':
    'FluidEQ가 서버에서 Plus를 확인하지 못했습니다. {date}까지는 계속 재생됩니다.',
  'subscription.status.waiting':
    'Stripe의 결제 확인을 기다리는 중입니다. Plus는 여기서 자동으로 켜집니다.',

  'subscription.ways.title': 'Plus와 크레딧 중 무엇을?',
  'subscription.ways.credits.each': '한 번에 장면 하나, 각 {credits}',
  'subscription.ways.credits.keep': 'Plus 없이도 영원히 내 것',
  'subscription.ways.plus.every': '모든 장면과 Plus의 룩',
  'subscription.ways.plus.while': '회원인 동안',

  'subscription.scene.twoWays': '받는 두 가지 방법',
  'subscription.scene.keep.title': '이 장면 소장하기',
  'subscription.scene.keep.body':
    '모든 업데이트와 함께 영원히 내 것. {credits}.',
  'subscription.scene.plus.title': '모든 장면과 Plus의 룩',
  'subscription.scene.plus.body':
    '이 장면과 다른 모든 장면을 회원인 동안. {prices}.',
  'subscription.scene.member.note':
    'Plus가 있는 동안 그래프와 조명에서 재생되고, FluidWallpapers에서는 바탕 화면에서도 재생됩니다.',
  'subscription.scene.member.keep':
    'Plus가 끝나도 갖고 싶나요? 크레딧으로 소장하면 영원히 내 것입니다.',
  'subscription.scene.member.keepButton': '영원히 소장 · {credits}',

  'subscription.lapse.title': 'Plus 멤버십이 종료되었습니다',
  'subscription.lapse.body':
    '이 장면들은 Plus로 재생되었고, 그 다운로드는 이 컴퓨터에서 삭제되었습니다. 크레딧으로 하나를 받아 영원히 갖거나, Plus에 다시 가입해 모든 장면을 사용하세요.',
  'subscription.lapse.more': '외 {count}개',
  'subscription.lapse.find': '찾기',
  'subscription.lapse.notNow': '나중에',

  'subscription.sheet.eyebrow': '장면과 룩',
  'subscription.sheet.description':
    '장면의 모든 장면(FluidEQ의 장면과 커뮤니티 장면)과 Plus의 룩(창 테마, DSP 스킨, 노브, 슬라이더, 그래프 스타일, 상단 파형, 미터)을 각각 Plus에 들어온 날부터.',
  'subscription.sheet.heading': 'Plus가 있는 동안 모든 장면과 Plus의 룩',
  'subscription.sheet.lead':
    '장면은 여기서 그래프와 조명에, FluidWallpapers에서는 바탕 화면에 재생되고, 룩은 FluidEQ 자체를 꾸밉니다. 로그인하는 모든 컴퓨터에서.',
  'subscription.sheet.choose': '결제 방법',
  'subscription.sheet.renews':
    'Plus는 해지할 때까지 갱신됩니다. Stripe 페이지에서 언제든지 해지할 수 있습니다.',
  'subscription.sheet.ends':
    'Plus가 끝나면 Plus로 쓰던 장면과 룩이 멈추고, 다운로드는 이 컴퓨터에서 삭제됩니다.',
  'subscription.sheet.pay': '결제로 계속 · {price}',
  'subscription.sheet.again': 'Stripe 페이지 다시 열기',
  'subscription.sheet.waiting':
    '브라우저의 Stripe 페이지에서 마무리하세요. Plus는 여기서 자동으로 켜집니다.',
  'subscription.sheet.fine':
    '계속하면 약관 동의가 기록됩니다. 결제는 Stripe 페이지에서 하며, FluidEQ는 카드 정보를 보지 않습니다.',
  'subscription.sheet.notNow': '나중에',
  'subscription.sheet.done.title': 'Plus가 켜졌습니다',
  'subscription.sheet.done.body':
    '이제 모든 장면과 Plus의 룩을 사용할 수 있습니다.',
  'subscription.sheet.done.see': '장면 보기',

  'subscription.error.termsChanged':
    '약관이 업데이트되었습니다. 읽은 다음 계속하세요.',
  'subscription.error.needsEmail':
    '먼저 이메일 주소를 확인한 뒤 다시 시도하세요.',
  'subscription.error.needsUpdate':
    'Plus에 가입하려면 FluidEQ를 업데이트하세요.',
  'subscription.error.alreadySubscribed':
    '이 계정은 이미 Plus에 가입되어 있습니다.',
  'subscription.error.notOnSale': '지금은 Plus를 판매하지 않습니다.',
  'subscription.error.banned': '이 계정은 지금 Plus에 가입할 수 없습니다.',
  'subscription.error.signedOut': 'Plus에 가입하려면 다시 로그인하세요.',
  'subscription.error.failed':
    'Stripe 페이지를 열 수 없습니다. 연결을 확인하고 다시 시도하세요.',

  'subscription.manage.opened': 'Stripe 페이지가 브라우저에서 열렸습니다.',
  'subscription.manage.none': '이 계정에는 관리할 Plus 멤버십이 없습니다.',
  'subscription.manage.signedOut': 'Plus를 관리하려면 다시 로그인하세요.',
  'subscription.manage.failed':
    'Stripe 페이지를 열 수 없습니다. 연결을 확인하고 다시 시도하세요.',

  'subscription.cardGet': '받기',
  'subscription.makeScenes': 'FluidWallpapers에서 나만의 장면 만들기',
  'subscription.banner.title': 'Plus: 장면과 룩, 하나의 구독',
  'subscription.banner.body':
    'FluidEQ와 FluidWallpapers를 위한 하나의 구독: 새 장면을 포함한 모든 장면과 룩(창 테마, DSP 스킨, 노브, 슬라이더, 그래프 스타일, 상단 파형, 미터)을 각각 Plus에 들어온 날부터.',
  'subscription.banner.credit':
    'Plus 없이도 장면이나 룩을 원하나요? 크레딧으로 받으면 영원히 내 것입니다.',
  'subscription.banner.or': '또는 {price}',
  'subscription.line.renews':
    '모든 장면과 Plus의 룩을 사용할 수 있습니다 · {date}에 갱신 · FluidWallpapers에서도 작동',
  'subscription.line.ends':
    '{date}까지 모든 장면과 Plus의 룩을 사용할 수 있습니다 · FluidWallpapers에서도 작동',
  'subscription.line.plain':
    '모든 장면과 Plus의 룩을 사용할 수 있습니다 · FluidWallpapers에서도 작동',
  'subscription.sheet.both':
    'FluidEQ와 FluidWallpapers에서 하나의 구독입니다. 어느 앱에서 가입해도 두 앱 모두에 적용됩니다.',
  'subscription.sheet.keepOne': '또는 Plus 없이도 {name}만 영원히 소장하기:',

  'subscription.account.yours': '모든 장면과 Plus의 룩을 사용할 수 있습니다',
  'subscription.includes':
    '장면, 창 테마, DSP 스킨, 노브, 슬라이더, 그래프 스타일, 상단 파형, 미터. 각 룩은 Plus에 들어온 날부터.',
  'subscription.account.renews': '{date}에 갱신 · FluidWallpapers에서도 사용',
  'subscription.account.ends': '{date}에 종료 · FluidWallpapers에서도 사용',
  'subscription.welcome.title': '또는 Plus로 모두',
  'subscription.welcome.body':
    'FluidEQ와 FluidWallpapers에서 하나의 구독: 새 장면을 포함한 모든 장면과 룩(창 테마, DSP 스킨, 노브, 슬라이더, 그래프 스타일, 상단 파형, 미터)을 각각 Plus에 들어온 날부터.',
  'subscription.welcome.signIn': '로그인하고 Plus 가입',
  'subscription.welcome.trial':
    'Plus가 처음인가요? {days}일 동안 무료로 써 보세요. 카드가 필요 없고, 끝나도 요금이 청구되지 않습니다.',
  'subscription.renew': 'Plus 갱신',
  'subscription.pass.member': '회원',
  'subscription.pass.ending': '해지됨 · 그날까지는 계속 사용',
  'subscription.everyScene.title': '모든 장면이 내 것입니다',
  'subscription.everyScene.body':
    '이 계정은 갤러리의 모든 장면을 소유하고 있어 Plus로 더해지는 것이 없습니다.',
  'subscription.chip.until': 'Plus {date}까지',
  'subscription.trial.button': 'Plus {days}일 무료 체험',
  'subscription.trial.dialFree': '일 무료',
  'subscription.trial.title': 'Plus를 {days}일 무료로',
  'subscription.trial.lead':
    'Plus의 장면 40개와 룩 40개까지, FluidEQ와 FluidWallpapers에서 일주일 내내.',
  'subscription.trial.noCard': '카드 없음',
  'subscription.trial.noCardDetail': '입력할 것도 없고 결제도 없습니다.',
  'subscription.trial.ends': '그냥 끝납니다',
  'subscription.trial.endsDetail':
    '{date}에 끝납니다. 그 전에 Plus를 고르지 않는다면요.',
  'subscription.trial.kept': '구매한 것은 그대로',
  'subscription.trial.keptDetail':
    '크레딧으로 구매한 장면과 룩은 영원히 내 것입니다.',
  'subscription.trial.start': '무료 일주일 시작',
  'subscription.trial.starting': '시작하는 중…',
  'subscription.trial.plans': '요금제 보기',
  'subscription.trial.once':
    '무료 일주일은 한 사람당 한 번입니다. 시작하면 다음에 동의하게 됩니다:',
  'subscription.trial.startedTitle': '무료 일주일이 시작되었습니다',
  'subscription.trial.startedBody':
    '{date}까지 Plus의 장면 40개와 룩 40개까지 사용할 수 있습니다. 요금은 청구되지 않습니다.',
  'subscription.trial.explore': '장면 둘러보기',
  'subscription.trial.daysLeft': '무료 체험 · {count}일 남음',
  'subscription.trial.lastDay': '무료 체험 · 마지막 날',
  'subscription.trial.lineEnds': '{date}에 끝납니다. 결제되지 않습니다.',
  'subscription.trial.keep': 'Plus 계속하기',
  'subscription.trial.during':
    '무료 일주일을 쓰는 중입니다. {date} 이후에도 Plus를 쓰려면 요금제를 고르세요.',
  'subscription.trial.reminderTitle': '무료 일주일이 {date}에 끝납니다',
  'subscription.trial.reminderBody':
    '모든 장면과 Plus의 룩을 계속 쓰려면 Plus를 선택하세요. 아니면 그냥 끝나며 요금은 청구되지 않습니다.',
  'subscription.trial.reminderDismiss': '숨기기',
  'subscription.trial.endedTitle': '무료 일주일이 끝났습니다',
  'subscription.trial.endedBody':
    '요금은 청구되지 않았습니다. 크레딧으로 구매한 장면과 룩은 계속 내 것입니다.',
  'subscription.trial.endedDismiss': '나중에',
  'subscription.trial.exitTitle': 'Plus를 고르지 않은 이유는?',
  'subscription.trial.exitHint': '선택 사항, 한 번 탭.',
  'subscription.trial.exitThanks': '감사합니다. 도움이 됩니다.',
  'subscription.trial.reasonPrice': '가격',
  'subscription.trial.reasonNotEnough': '마음에 드는 장면이 부족함',
  'subscription.trial.reasonFreeIsEnough': '무료 장면으로 충분함',
  'subscription.trial.reasonNoTime': '써 볼 시간이 없었음',
  'subscription.trial.reasonProblems': '무언가 작동하지 않았음',
  'subscription.trial.reasonPayment': '결제할 수 없었음',
  'subscription.trial.reasonOther': '기타',
  'subscription.trial.ineligible': '이 계정은 이미 무료 일주일을 사용했습니다.',
  'subscription.trial.unavailable': '지금은 무료 일주일을 이용할 수 없습니다.',
  // A gift of Plus (premium 0144).
  'subscription.pass.gift': '선물',
  'subscription.gift.lineUntil':
    '모든 장면과 Plus의 룩을 사용할 수 있습니다. {date}까지 선물 · FluidWallpapers에서도 작동',
  'subscription.gift.line':
    '모든 장면과 Plus의 룩을 사용할 수 있습니다. 선물 · FluidWallpapers에서도 작동',
  'subscription.gift.accountUntil':
    '{date}까지 선물 · FluidWallpapers에서도 사용 가능',
  'subscription.gift.account':
    '종료일 없는 선물 · FluidWallpapers에서도 사용 가능',
} satisfies Partial<Dictionary>;

export default subscription;
