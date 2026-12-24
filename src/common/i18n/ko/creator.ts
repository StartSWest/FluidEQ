/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const creator = {
  'creator.title': '크리에이터 정산',
  'creator.badge.active': '사용 중',
  'creator.badge.checking': '확인 중',
  'creator.invite':
    '갤러리에 장면을 게시하고, 회원이 구매하면 수익을 받으세요. 판매마다 {share}%를 Stripe가 은행 계좌로 보내 줍니다.',
  'creator.unfinished':
    'Stripe 가입이 끝나지 않았습니다. 멈춘 곳부터 이어서 하세요.',
  'creator.newTerms':
    '크리에이터 약관이 바뀌었습니다. 계속 정산받으려면 읽고 동의하세요.',
  'creator.checking':
    'Stripe에서 정보를 확인하고 있습니다. 보통 몇 분, 때로는 며칠이 걸립니다.',
  'creator.paidLine': '지금까지 내 장면이 {sales} 판매되었습니다.',
  'creator.sales.one': '{count}건',
  'creator.sales.few': '{count}건',
  'creator.sales.many': '{count}건',
  'creator.sales.other': '{count}건',
  'creator.ready': '지급 준비됨',
  'creator.held': '보류 중',
  'creator.paid': '지금까지 지급됨',
  'creator.paidHint':
    '환불에 대비해 판매 금액은 {days}일 동안 보류됩니다. {amount} 이상 준비되면 {every}일마다 크리에이터에게 지급합니다.',
  'creator.opened':
    '브라우저에 Stripe 페이지가 열렸습니다. 거기서 마치고 돌아오면 이 카드가 업데이트됩니다.',
  'creator.setUp': '정산 설정',
  'creator.finish': '설정 마치기',
  'creator.readTerms': '새 약관 읽기',
  'creator.checkAgain': '다시 확인',
  'creator.dashboard': 'Stripe 대시보드',
  'creator.dialog.title': '내 장면으로 수익 받기',
  'creator.dialog.lead':
    'Stripe가 대금을 지급하고 신원, 은행, 세금 정보를 보관합니다. FluidEQ는 이 정보를 볼 수 없습니다.',
  'creator.dialog.step1': '거주 국가를 고르고 여기서 약관에 동의하세요.',
  'creator.dialog.step2': '브라우저의 Stripe 페이지에서 가입하세요.',
  'creator.dialog.step3': 'FluidEQ로 돌아오면 여기에 수익이 표시됩니다.',
  'creator.dialog.country': '거주 국가',
  'creator.dialog.search': '국가 검색',
  'creator.dialog.choose': '국가를 선택하세요',
  'creator.dialog.countryHint':
    'Stripe는 미국, 영국, 캐나다, 스위스, 유럽 경제 지역의 크리에이터에게 지급할 수 있으며, 국가는 나중에 바꿀 수 없습니다. 목록에 없나요? 회원은 그래도 내 장면을 구매할 수 있고, 대신 두 건 판매될 때마다 크레딧 하나를 받습니다.',
  'creator.dialog.cancel': '취소',
  'creator.dialog.go': '동의하고 Stripe로 이동',
  'creator.dialog.opening': 'Stripe 여는 중…',
  'creator.terms.title': '크리에이터 약관',
  'creator.terms.share':
    '장면이 판매될 때마다 Stripe 수수료를 뺀 금액의 {share}%를 받습니다. 나머지는 FluidEQ가 가집니다.',
  'creator.terms.paidCredits':
    '유료 크레딧으로 구매한 장면만 수익이 됩니다. 무료 크레딧과 FluidEQ의 장면은 수익이 없습니다.',
  'creator.terms.hold':
    '수익은 {days}일 동안 보류되므로 그동안 환불이나 분쟁으로 취소될 수 있습니다. 이미 지급된 뒤에 취소되면 다음 지급액에서 뺍니다.',
  'creator.terms.minimum':
    '{amount} 이상 준비되면 FluidEQ가 {every}일마다 크리에이터에게 지급합니다. 그런 다음 Stripe가 내가 정한 일정에 따라 은행으로 보냅니다.',
  'creator.terms.stripe':
    'Stripe가 신원, 은행, 세금 정보를 요청하고 자체 약관을 보여 줍니다. Stripe가 더 이상 지급할 수 없게 되면 정산이 중단됩니다.',
  'creator.terms.rights':
    '장면에 들어 있는 모든 것은 내가 판매할 권리가 있어야 합니다. 장면은 계속 검토되며, 약관을 어기면 게시가 중단될 수 있습니다.',
  'creator.terms.taxes':
    '수익에 대한 세금은 거주하는 곳에서 직접 신고해야 합니다.',
  'creator.terms.changes':
    '이 약관은 바뀔 수 있습니다. 바뀌면 앱에서 알려 드리며, 다음 지급 전에 새 약관에 동의해야 합니다.',
  'creator.error.signedOut': '정산을 관리하려면 다시 로그인하세요.',
  'creator.error.unconfirmed':
    '먼저 이메일 주소를 확인하세요. 코드는 받은편지함에 있습니다.',
  'creator.error.offline':
    'FluidEQ에 연결할 수 없습니다. 연결을 확인하고 다시 시도하세요.',
  'creator.error.unavailable':
    '크리에이터 정산은 아직 시작되지 않았습니다. 나중에 다시 시도하세요.',
  'creator.error.agreementOutdated':
    '크리에이터 약관이 바뀌었습니다. 다시 읽고 동의하세요.',
  'creator.error.country':
    'Stripe가 아직 이 국가의 크리에이터에게 지급할 수 없습니다.',
  'creator.error.banned': '이 계정은 장면 수익을 받을 수 없습니다.',
  'creator.error.server':
    '저희 쪽에서 문제가 생겼습니다. 바뀐 것은 없으니 잠시 후 다시 시도하세요.',
} satisfies Partial<Dictionary>;

export default creator;
