/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const store = {
  'store.credit.one': '{count} 크레딧',
  'store.credit.few': '{count} 크레딧',
  'store.credit.many': '{count} 크레딧',
  'store.credit.other': '{count} 크레딧',
  'store.credits.unit.one': '크레딧',
  'store.credits.unit.few': '크레딧',
  'store.credits.unit.many': '크레딧',
  'store.credits.unit.other': '크레딧',
  'store.credits.title': '크레딧',
  'store.credits.buyTitle': '크레딧 받기',
  'store.credits.lead':
    '크레딧 하나로 장면 하나를 영원히 소유합니다. 한 번만 결제하며, 자동 갱신은 없습니다.',
  'store.credits.what':
    '각 크레딧은 갤러리의 장면 하나를 영원히 간직합니다. 그래프와 조명에서, FluidWallpapers에서는 바탕 화면에서도.',
  'store.credits.half':
    '크레딧 절반이 쌓여 있습니다. 내 장면이 유료 크레딧으로 한 번 더 판매되면 하나가 됩니다.',
  'store.credits.buy': '크레딧 더 받기',
  'store.credits.getFree': '무료 크레딧 받기',
  'store.error.offline':
    'FluidEQ에 연결할 수 없습니다. 연결을 확인하고 다시 시도하세요.',
  'store.error.signedOut': '크레딧을 사용하려면 다시 로그인하세요.',
  'store.error.unavailable':
    '장면 스토어는 아직 열리지 않았습니다. 나중에 다시 시도하세요.',
  'store.error.server':
    '저희 쪽에서 문제가 생겼습니다. 사용된 크레딧은 없으니 잠시 후 다시 시도하세요.',
  'store.error.unconfirmed':
    '먼저 이메일 주소를 확인하세요. 코드는 받은편지함에 있습니다.',
  'store.error.notOnSale':
    '지금은 판매하지 않는 팩입니다. 다른 팩을 선택하세요.',
  'store.error.noCredits': '크레딧이 없습니다.',
  'store.error.alreadyOwned': '이미 가지고 있는 장면입니다.',
  'store.error.gone': '이 장면은 더 이상 갤러리에 없습니다.',
  'store.error.negative':
    '환불로 잔액이 0보다 낮아졌습니다. 팩을 구매하면 다시 채워집니다.',
  'store.error.banned': '이 계정은 장면을 받을 수 없습니다.',
  'store.notice.refundedBody':
    '{name} 구매가 환불되어 그로 얻은 수익이 차감되었습니다.',
  'store.notice.refunded': '구매가 환불되었습니다',
  'store.notice.restored': '{name}이(가) 갤러리에 다시 올라왔습니다.',
  'store.notice.blockScene':
    '{count}일 동안 이 장면을 다시 게시할 수 없습니다.',
  'store.notice.blockAccount': '{count}일 동안 게시할 수 없습니다.',
  'store.notice.takenDownBody':
    '{name}이(가) 규칙을 위반하여 갤러리에서 내렸습니다. 구매한 사람들은 크레딧을 돌려받았고, 그 구매로 얻은 수익은 차감되었습니다.',
  'store.notice.takenDown': '{name}이(가) 갤러리에서 내려갔습니다',
  'store.notice.returnedBody': '이 장면에 쓴 크레딧을 돌려드렸습니다.',
  'store.notice.returned': '이 장면은 더 이상 사용할 수 없습니다.',
  'store.pack.each': '크레딧당 {price}',
  'store.pack.best': '최저가',
  'store.buy.title': '{name}을(를) 영원히 소유할까요?',
  'store.buy.lead':
    '내 것이 됩니다. 그래프와 조명에서, FluidWallpapers에서는 바탕 화면에서도, 로그인하는 모든 컴퓨터에서.',
  'store.buy.keep':
    '영원히 내 것이며, 제작자가 게시하는 업데이트도 모두 받습니다.',
  'store.buy.balance': '현재 {credits}, 사용 후 {after}.',
  'store.buy.final': '되돌릴 수 없습니다. 확인하는 즉시 크레딧이 사용됩니다.',
  'store.buy.buying': '받는 중…',
  'store.buy.use': '{credits} 사용',
  'store.loading': '크레딧 확인 중…',
  'store.packs.title': '크레딧이 필요합니다',
  'store.packs.lead':
    '크레딧 하나로 장면 하나를 영원히 소유합니다. 팩을 구매하면 클릭 한 번으로 {name}을(를) 받을 수 있습니다.',
  'store.packs.negative':
    '이미 사용한 크레딧이 환불로 회수되어 잔액이 {credits}입니다. 팩을 구매하면 0 이상으로 돌아옵니다.',
  'store.packs.choose': '팩을 선택하세요',
  'store.packs.waiting':
    '브라우저에서 결제를 마치세요. 결제가 완료되면 바로 여기에 크레딧이 표시됩니다.',
  'store.packs.fine':
    'Stripe를 통해 안전하게 결제됩니다. 한 번만 결제하며 자동 갱신은 없습니다. 크레딧은 현금 가치가 없습니다. 결제하면 FluidEQ 약관에 동의하는 것입니다.',
  'store.packs.arrived': '{credits}을 추가했습니다. 감사합니다!',
  'store.celebration.line': '+{credits}',
  'store.packs.again': '결제 페이지 다시 열기',
  'store.packs.pay': '{price} 결제',
  'store.packs.none': '지금 판매 중인 팩이 없습니다. 나중에 다시 시도하세요.',
  'store.cancel': '취소',
  'store.starter.title': '시작 선물: {credits}',
  'store.starter.body': '확인된 이메일 주소로 계정마다 한 번.',
  'store.starter.claim': '{credits} 받기',
  'store.welcome.title.one': '무료 크레딧 {count}개가 있습니다',
  'store.welcome.title.few': '무료 크레딧 {count}개가 있습니다',
  'store.welcome.title.many': '무료 크레딧 {count}개가 있습니다',
  'store.welcome.title.other': '무료 크레딧 {count}개가 있습니다',
  'store.welcome.claimedTitle.one': '크레딧 {count}개를 받았습니다',
  'store.welcome.claimedTitle.few': '크레딧 {count}개를 받았습니다',
  'store.welcome.claimedTitle.many': '크레딧 {count}개를 받았습니다',
  'store.welcome.claimedTitle.other': '크레딧 {count}개를 받았습니다',
  'store.welcome.cardTitle.one': '무료 크레딧 {count}개가 기다리고 있습니다',
  'store.welcome.cardTitle.few': '무료 크레딧 {count}개가 기다리고 있습니다',
  'store.welcome.cardTitle.many': '무료 크레딧 {count}개가 기다리고 있습니다',
  'store.welcome.cardTitle.other': '무료 크레딧 {count}개가 기다리고 있습니다',
  'store.welcome.cardClaimedTitle.one': '사용할 수 있는 크레딧 {count}개',
  'store.welcome.cardClaimedTitle.few': '사용할 수 있는 크레딧 {count}개',
  'store.welcome.cardClaimedTitle.many': '사용할 수 있는 크레딧 {count}개',
  'store.welcome.cardClaimedTitle.other': '사용할 수 있는 크레딧 {count}개',
  'store.welcome.eyebrow': 'FluidEQ에 오신 것을 환영합니다',
  'store.welcome.body':
    '크레딧 1개로 {visualizers} 탭의 장면 하나를 영구히 가질 수 있습니다. 지금 받고 첫 장면을 고르세요.',
  'store.welcome.fine':
    '계정당 한 번. 크레딧을 쓰기 전에 모든 장면을 몇 초 동안 볼 수 있습니다.',
  'store.welcome.later': '나중에',
  'store.welcome.claimedBody':
    '첫 장면을 고르세요. ‘{notMine}’이 켜져 있어 {visualizers} 탭에는 아직 없는 장면만 표시됩니다.',
  'store.welcome.pick': '첫 장면 고르기',
  'store.welcome.cardBody': '받고 나서 간직할 첫 장면을 고르세요.',
  'store.welcome.cardClaimedBody':
    '아직 없는 장면을 보여 줍니다. 몇 초 동안 본 다음 크레딧 1개로 가져가세요.',
  'store.welcome.gotIt': '확인',
  'store.get': '받기 · {credits}',
  'store.scene.tasted':
    '{seconds}초 맛보기였습니다. 받으면 영원히 계속 볼 수 있습니다.',
  'store.scene.locked': '받으면 여기서 내 음악에 맞춰 재생됩니다.',
  'store.scene.yours': '영원히 내 것',
  'store.scene.keep': '영원히 소유 가능',
  'store.scene.fine':
    '받은 장면은 내 계정에서 영원히 내 것입니다. 누구도 되팔 수 없습니다.',
  'store.official.fine':
    'FluidEQ 컬렉션의 장면: 한 번 받으면 영원히 내 것입니다.',
  'store.like.ownersOnly':
    '좋아요 {count}개. 장면을 받으면 좋아요를 누를 수 있습니다.',
  'store.error.termsOutdated':
    '약관이 바뀌었습니다. 크레딧을 구매하려면 먼저 FluidEQ를 업데이트해 새 버전을 읽으세요.',
  'store.download.limit':
    '오늘의 장면 다운로드 한도에 도달했습니다. {time}에 다시 시작됩니다.',
  'store.download.limitTomorrow':
    '오늘의 장면 다운로드 한도에 도달했습니다. 내일 {time}에 다시 시작됩니다.',
  'store.download.busy':
    '갤러리가 매우 붐벼 오늘 남은 시간 동안 장면 미리보기를 일시 중지합니다. 보유한 장면은 계속 다운로드됩니다.',
} satisfies Partial<Dictionary>;

export default store;
