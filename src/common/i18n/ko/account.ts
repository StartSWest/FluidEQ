/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const account = {
  'account.validation.passwordRequired': '비밀번호를 입력하세요.',
  'account.validation.passwordShort': '{count}자 이상 입력하세요.',
  'account.validation.passwordLong': '128자 이하로 입력하세요.',
  'account.validation.nameLong': '80자 이하로 입력하세요.',
  'account.validation.code': '6자리 코드를 입력하세요.',
  'account.menu': '계정',
  'account.eyebrow': 'FluidEQ',
  'account.title': '계정',
  'account.checking': '계정을 확인하는 중…',
  'account.close': '닫기',
  'account.optional':
    '로그인은 선택 사항입니다. 계정이 없어도 FluidEQ는 지금까지와 똑같이 작동합니다. 모든 것이 이 컴퓨터에서 실행되고, 아무것도 추적하지 않습니다. 계정은 꼭 필요한 기능에만 쓰입니다.',
  'account.signIn': '로그인',
  'account.signUp': '계정 만들기',
  'account.working': '잠시만…',
  'account.signOut': '로그아웃',
  'account.signOut.confirm': '이 계정에서 로그아웃할까요?',
  'account.signOut.detail': '언제든지 다시 로그인할 수 있습니다.',
  'account.suspended.failed': '환불을 요청하지 못했습니다. 다시 시도하세요.',
  'account.suspended.until': '{date}까지',
  'account.suspended.daysLeft.other': '{count}일 남음',
  'account.suspended.daysLeft.many': '{count}일 남음',
  'account.suspended.daysLeft.few': '{count}일 남음',
  'account.suspended.daysLeft.one': '{count}일 남음',
  'account.suspended.asked':
    '환불 요청됨: {amount}. 계정이 삭제되는 {date}에 환불됩니다.',
  'account.suspended.ask': '환불 요청',
  'account.suspended.maker':
    '내 장면은 더 이상 갤러리에 없으며, 지급 대기 중이던 금액은 취소되었습니다.',
  'account.suspended.paid': '이 기간에 결제한 금액',
  'account.suspended.bodyAsked':
    '규칙을 위반하여 계정이 정지되었습니다. 더 이상 계정을 사용하거나 구매할 수 없습니다.',
  'account.suspended.bodyNothing':
    '규칙을 위반하여 계정이 정지되었습니다. 더 이상 계정을 사용하거나 구매할 수 없습니다. {until}에 계정이 삭제됩니다.',
  'account.suspended.body':
    '규칙을 위반하여 계정이 정지되었습니다. 더 이상 계정을 사용하거나 구매할 수 없습니다. {from}부터 {to}까지 결제한 금액의 환불을 {until}까지 요청할 수 있습니다. 그날 계정이 삭제됩니다.',
  'account.suspended.title': '계정 정지됨',
  'account.suspended.eyebrow': '계정',
  'account.signOut.detailPlus':
    '다시 로그인할 때까지 장면이 여기에서 잠깁니다.',
  'account.signOut.kept': '이 컴퓨터에서 삭제되는 것은 없습니다.',
  'account.cover.onGraph': '그래프의 {name}',
  'account.stats.owned': '보유',
  'account.stats.likes': '좋아요',
  'account.scenes.title': '내 컬렉션',
  'account.scenes.openGallery': '갤러리 열기',
  'account.scenes.empty':
    '받은 장면은 계속 내 것이며, 여기에서 그래프로 바로 재생할 수 있습니다.',
  'account.scenes.playing': '재생 중',
  'account.scenes.unpublished': '게시 중단됨',
  'account.scenes.unpublishedHint':
    '제작자가 갤러리에서 내렸습니다. 계속 내 것으로 남습니다.',
  'account.scenes.play': '그래프에서 {name} 재생',
  'account.published.title': '게시됨',
  'account.published.live': '갤러리에 있음',
  'account.name.change': '이름 변경',
  'account.name.changeTitle': '표시되는 이름 바꾸기',
  'account.name.changeBody':
    '게시한 장면에 표시되는 핸들과 이름입니다. 바꾸면 모든 곳에서 한꺼번에 바뀌며, 이메일은 공개되지 않습니다.',
  'account.name.cancel': '취소',
  'account.backToSignIn': '로그인으로 돌아가기',
  'account.field.email': '이메일',
  'account.field.emailHint':
    '아무에게도 보이지 않습니다. 로그인과 인증 코드에만 사용됩니다',
  'account.field.password': '비밀번호',
  'account.field.passwordHint': '{count}자 이상',
  'account.field.showPassword': '비밀번호 표시',
  'account.field.hidePassword': '비밀번호 숨기기',
  'account.field.code': '이메일로 받은 코드',
  'account.code.sent': '{email}로 6자리 코드를 보냈습니다.',
  'account.code.sendAgain': '코드 다시 보내기',
  'account.code.sentAgain': '다시 보냈습니다',
  'account.code.otherEmail': '다른 이메일 사용',
  'account.code.hint':
    '메일이 오지 않았나요? 스팸 폴더를 확인하세요. 이 주소로 만든 계정이 이미 있으면 코드를 보내지 않으니, 바로 로그인하세요.',
  'account.forgot.link': '비밀번호를 잊으셨나요?',
  'account.forgot.title': '비밀번호 재설정',
  'account.forgot.lead':
    '가입할 때 쓴 주소를 입력하면 그 주소로 코드를 보냅니다.',
  'account.forgot.submit': '재설정 코드 보내기',
  'account.reset.title': '새 비밀번호 정하기',
  'account.reset.sent':
    '{email}(으)로 6자리 코드를 보냈습니다. 여기에 코드와 새 비밀번호를 입력하세요.',
  'account.reset.submit': '새 비밀번호 설정',
  'account.unavailable': '이 시스템에서는 로그인할 수 없습니다',
  'account.unavailableHint':
    '이 컴퓨터에는 로그인 정보를 안전하게 보관할 곳이 없어 FluidEQ가 저장하지 않습니다. 나머지 기능은 모두 정상적으로 작동합니다.',
  'account.error.network':
    '계정 서비스에 연결할 수 없습니다. 연결을 확인하고 다시 시도하세요.',
  'account.error.rejected':
    '계정 서비스에서 요청을 거부했습니다. 잠시 후 다시 시도하세요.',
  'account.error.expired': '로그인이 만료되었습니다. 다시 로그인하세요.',
  'account.error.signedOutElsewhere':
    '다른 컴퓨터에서 로그인해 이 컴퓨터에서 로그아웃되었습니다. 계정은 한 번에 최대 5대의 컴퓨터에서 로그인 상태를 유지할 수 있습니다. 여기서 쓰려면 다시 로그인하세요. 그러면 가장 오래 쓰지 않은 컴퓨터가 대신 로그아웃됩니다.',
  'account.error.malformed':
    '계정 서비스에서 FluidEQ가 읽을 수 없는 내용을 보냈습니다.',
  'account.error.wrongCredentials': '이메일이나 비밀번호가 잘못되었습니다.',
  'account.error.unconfirmed':
    '아직 확인되지 않은 계정입니다. 이메일로 받은 코드를 입력하면 완료됩니다.',
  'account.error.weakPassword':
    '추측하기 너무 쉬운 비밀번호입니다. 더 길고, 전에 쓴 적 없는 비밀번호를 사용하세요.',
  'account.error.badCode':
    '코드가 틀렸거나 만료되었습니다. 새 코드를 요청하세요.',
  'account.error.rateLimited':
    '짧은 시간에 너무 많이 시도했습니다. 잠시 기다렸다가 다시 시도하세요.',
  'account.error.invalidEmail': '이메일 주소 형식이 아닙니다.',
  'account.error.alreadyRegistered':
    '이 주소로 만든 계정이 이미 있습니다. 로그인하세요.',
  'account.plus.eyebrow': 'FluidEQ',
  'account.google': 'Google로 계속하기',
  'account.google.waitingTitle': '브라우저에서 마무리하세요',
  'account.google.waitingBody':
    '브라우저에 Google이 열려 있습니다. 거기서 마치면 FluidEQ가 자동으로 로그인합니다.',
  'account.google.cancel': '취소',
  // The sign-in screens Ivan approved on 2026-11-13 (`AccountWelcome`).
  'account.welcome.createTitle.one': '장면 {count}개가 기다리고 있습니다',
  'account.welcome.createTitle.few': '장면 {count}개가 기다리고 있습니다',
  'account.welcome.createTitle.many': '장면 {count}개가 기다리고 있습니다',
  'account.welcome.createTitle.other': '장면 {count}개가 기다리고 있습니다',
  'account.welcome.createLine.one':
    '무료 계정은 크레딧 {count}개로 시작합니다. 크레딧 하나로 영원히 간직할 장면 하나를 받을 수 있습니다.',
  'account.welcome.createLine.few':
    '무료 계정은 크레딧 {count}개로 시작합니다. 크레딧 하나로 영원히 간직할 장면 하나를 받을 수 있습니다.',
  'account.welcome.createLine.many':
    '무료 계정은 크레딧 {count}개로 시작합니다. 크레딧 하나로 영원히 간직할 장면 하나를 받을 수 있습니다.',
  'account.welcome.createLine.other':
    '무료 계정은 크레딧 {count}개로 시작합니다. 크레딧 하나로 영원히 간직할 장면 하나를 받을 수 있습니다.',
  'account.welcome.step.create': '계정 만들기',
  'account.welcome.step.confirm': '이메일 확인',
  'account.welcome.step.pick.one': '장면 {count}개 고르기',
  'account.welcome.step.pick.few': '장면 {count}개 고르기',
  'account.welcome.step.pick.many': '장면 {count}개 고르기',
  'account.welcome.step.pick.other': '장면 {count}개 고르기',
  'account.welcome.backTitle': '다시 오신 것을 환영합니다',
  'account.welcome.backLine':
    '장면, 크레딧, 스튜디오 프로젝트가 그대로 남아 있습니다.',
  'account.welcome.back.scenes': '로그인하는 모든 컴퓨터에서 장면이 재생됩니다',
  'account.welcome.back.credits': '바로 쓸 수 있는 크레딧',
  'account.welcome.back.studio': '스튜디오 장면과 갤러리',
  'account.welcome.free':
    'FluidEQ의 이퀄라이저와 오디오는 계정이 있든 없든 무료입니다.',
  'account.google.note':
    '가장 빠른 방법: 클릭 한 번, 기억할 비밀번호가 없습니다.',
  'account.or.email': '또는 이메일로',
  'account.signUp.withEmail': '이메일로 계정 만들기',
  'account.signIn.withEmail': '이메일로 로그인',
  'account.signUp.terms':
    '계정을 만들면 약관 및 개인정보 처리방침에 동의하게 됩니다.',
  'account.code.step': '3단계 중 2단계',
  'account.code.title': '이메일을 확인하세요',
  'account.code.confirmEmail': '이메일 확인',
  'account.error.googleUnfinished':
    'Google 로그인이 완료되지 않았습니다. 다시 시도하거나 이메일을 사용하세요.',
  'account.google.doneTitle': '로그인되었습니다',
  'account.google.doneBody': '이 탭을 닫고 FluidEQ로 돌아갈 수 있습니다.',
  'account.google.doneInvite.one':
    '새 계정은 FluidEQ 장면에 쓸 수 있는 무료 크레딧 {count}개로 시작합니다.',
  'account.google.doneInvite.few':
    '새 계정은 FluidEQ 장면에 쓸 수 있는 무료 크레딧 {count}개로 시작합니다.',
  'account.google.doneInvite.many':
    '새 계정은 FluidEQ 장면에 쓸 수 있는 무료 크레딧 {count}개로 시작합니다.',
  'account.google.doneInvite.other':
    '새 계정은 FluidEQ 장면에 쓸 수 있는 무료 크레딧 {count}개로 시작합니다.',
  'account.google.failedTitle': '로그인이 완료되지 않았습니다.',
  'account.google.failedBody':
    'FluidEQ로 돌아가서 다시 시도하거나 이메일로 로그인하세요.',
} satisfies Partial<Dictionary>;

export default account;
