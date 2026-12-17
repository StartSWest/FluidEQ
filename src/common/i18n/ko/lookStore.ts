/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** The Store's looks; see `../en/lookStore.ts`. */
const lookStore = {
  'lookStore.place.featured': '추천',
  'lookStore.place.featured.blurb': '스토어의 새 항목',
  'lookStore.place.scenes': '장면',
  'lookStore.place.graphs': '그래프 스타일',
  'lookStore.place.graphs.blurb': '그래프를 그리는 스타일',
  'lookStore.place.knobs': '노브',
  'lookStore.place.knobs.blurb': 'EQ, 앰프, DSP의 다이얼',
  'lookStore.place.sliders': '슬라이더',
  'lookStore.place.sliders.blurb': '모든 슬라이더의 손잡이',
  'lookStore.place.waves': '상단 파형',
  'lookStore.place.waves.blurb': '제목 표시줄이 그리는 음악의 모습',
  'lookStore.place.meters': '미터',
  'lookStore.place.meters.blurb': 'EQ 옆의 출력 미터',
  'lookStore.waves.lead':
    '제목 표시줄이 재생 중인 소리로 그리는 파형을 고유한 색으로',
  'lookStore.meters.lead': '사이드바의 출력 미터를 고유한 모양과 색으로',
  'lookStore.part.wave': '상단 파형',
  'lookStore.part.meter': '미터',
  'lookStore.page.what.wave': '제목 표시줄이 음악으로 그리는 파형을 바꿉니다.',
  'lookStore.page.what.meter': '사이드바의 출력 미터를 바꿉니다.',
  'lookStore.place.rack': 'DSP 스킨',
  'lookStore.place.rack.blurb': '모든 DSP 카드의 프레임과 소재',
  'lookStore.place.theme': '창 테마',
  'lookStore.place.theme.blurb': '창 전체를 한 번에',
  'lookStore.place.yours': '내 룩',
  'lookStore.place.yours.blurb': '내 룩, 모든 컴퓨터에서',
  'lookStore.kind.rack': 'DSP 스킨',
  'lookStore.kind.theme': '창 테마',
  'lookStore.kind.newer': '새 룩',
  'lookStore.newer.chip': '새 FluidEQ가 필요합니다',
  'lookStore.newer.note':
    '이 룩은 새 FluidEQ에서 그려집니다. 앱을 업데이트하면 입힐 수 있으며, 룩은 계속 귀하의 것입니다.',
  'lookStore.brings': '포함된 것',
  'lookStore.part.colours': '창 색상',
  'lookStore.part.surfaces': '창 질감',
  'lookStore.part.frame': '창 프레임',
  'lookStore.part.amp': '컴팩트 플레이어',
  'lookStore.part.rack': 'DSP 스킨',
  'lookStore.part.knob': '노브',
  'lookStore.part.slider': '슬라이더',
  'lookStore.part.pane': '슬라이더 뒤 질감',
  'lookStore.part.graph': '그래프 스타일',
  'lookStore.featured.title': '추천',
  'lookStore.graphs.lead': '음악에 맞춰 움직이는 그래프 스타일',
  'lookStore.knobs.lead': '노브 EQ, 앰프, 모든 DSP 카드의 다이얼',
  'lookStore.sliders.lead': 'EQ 슬라이더를 비롯한 모든 슬라이더의 손잡이',
  'lookStore.rack.lead': 'DSP 페이지의 모든 노브 카드의 프레임과 소재',
  'lookStore.theme.lead': '색, DSP 스킨, 컨트롤을 함께',
  'lookStore.owned': '영원히 내 것',
  'lookStore.plus.included': 'Plus에 포함',
  'lookStore.plus.yours': '내 Plus에 포함',
  'lookStore.plus.while':
    'Plus가 유지되는 동안 내 것입니다. 구매하면 영원히 내 것이 됩니다.',
  'lookStore.plus.joins': '{date}에 Plus에 추가',
  'lookStore.plus.joinsIn.one': '{count}일 후 Plus에 추가',
  'lookStore.plus.joinsIn.few': '{count}일 후 Plus에 추가',
  'lookStore.plus.joinsIn.many': '{count}일 후 Plus에 추가',
  'lookStore.plus.joinsIn.other': '{count}일 후 Plus에 추가',
  'lookStore.plus.soonIn.one':
    '지금 얻으면 영원히 내 것이 되고, {count}일 후에는 Plus에도 추가됩니다.',
  'lookStore.plus.soonIn.few':
    '지금 얻으면 영원히 내 것이 되고, {count}일 후에는 Plus에도 추가됩니다.',
  'lookStore.plus.soonIn.many':
    '지금 얻으면 영원히 내 것이 되고, {count}일 후에는 Plus에도 추가됩니다.',
  'lookStore.plus.soonIn.other':
    '지금 얻으면 영원히 내 것이 되고, {count}일 후에는 Plus에도 추가됩니다.',
  'lookStore.page.plusNote':
    'Plus에 포함되어 있습니다. Plus나 무료 1주일로 바로 사용할 수 있습니다. 크레딧으로 얻으면 영원히 내 것입니다.',
  'lookStore.band.eyebrow': '창 테마 · Plus',
  'lookStore.band.title': '모든 테마를 Plus로',
  'lookStore.band.body':
    '헤더, 바, 패널, 노브, 슬라이더, 상단 파형, 미터까지 창 전체를 꾸밉니다. Plus로 모두 사용할 수 있습니다.',
  'lookStore.band.credits': '또는 크레딧으로 하나를 영원히 소장',
  'lookStore.plusBand.eyebrow': '{kind} · Plus',
  'lookStore.plusBand.title.knob': '모든 노브를 Plus로',
  'lookStore.plusBand.title.slider': '모든 슬라이더를 Plus로',
  'lookStore.plusBand.title.wave': '모든 상단 파형을 Plus로',
  'lookStore.plusBand.title.meter': '모든 미터를 Plus로',
  'lookStore.plusBand.title.rack': '모든 DSP 스킨을 Plus로',
  'lookStore.plusBand.title.graph': '모든 그래프 스타일을 Plus로',
  'lookStore.plusBand.body':
    'Plus로 무엇이든 사용할 수 있고, 새로 나온 것도 Plus에 들어오는 날부터 사용할 수 있습니다.',
  'lookStore.plusBand.credits': '또는 카드에서 크레딧으로 하나를 영원히 소장',
  'lookStore.parade.body':
    '가장 새로운 장면과 창 테마부터 미터까지 모든 종류의 룩 중 최신작.',
  'lookStore.parade.scenes': '장면 보기',
  'lookStore.parade.themes': '창 테마 보기',
  'lookStore.parade.previous': '이전',
  'lookStore.parade.next': '다음',
  'lookStore.band.trialNote':
    '카드 없이 시작합니다. 저절로 끝나며 요금은 청구되지 않습니다.',
  'lookStore.band.previous': '이전 테마',
  'lookStore.band.next': '다음 테마',
  'lookStore.arrival.title': '{name} 사용 중',
  'lookStore.arrival.back': '스토어로 돌아가기',
  'lookStore.soon.title': '곧 출시',
  'lookStore.soon.on': '{date} 출시',
  'lookStore.soon.yours': '내 것 · {date}에 도착',
  'lookStore.soon.note':
    '{date} 출시. 지금 얻으면 내 것이 되고 그날 도착합니다.',
  'lookStore.soon.mine': '내 것입니다. {date}에 도착합니다.',
  'lookStore.plus.soon':
    '지금 구매하면 영원히 내 것이 됩니다. 아니면 {date}에 Plus에 추가됩니다.',
  'lookStore.new': '새 항목',
  'lookStore.notice.title': '스토어 신규: {name}',
  'lookStore.notice.yours':
    '내 Plus에 포함되어 있습니다. 지금 바로 사용하세요.',
  'lookStore.notice.see': '보기',
  'lookStore.notice.manyTitle': '스토어 신규 ({count})',
  'lookStore.notice.manyMore': '{names} 외 {count}개',
  'lookStore.notice.seeAll': '보기',
  'lookStore.open': '{name} 보기',
  'lookStore.kind.scene': '장면',
  'lookStore.featured.seeAll': '모두 보기',
  'lookStore.coming.title': '룩이 곧 도착합니다',
  'lookStore.coming.body':
    '이 선반은 스토어가 여는 대로 채워집니다. 장면은 이미 준비되어 있습니다.',
  'lookStore.coming.scenes': '장면 보기',
  'lookStore.failed':
    '스토어에 연결할 수 없습니다. 연결을 확인하고 다시 시도하세요.',
  'lookStore.retry': '다시 시도',
  'lookStore.worn.title': '모양',
  'lookStore.worn.own': 'FluidEQ 기본',
  'lookStore.worn.choose': '고르기',
  'lookStore.worn.takeOff': '{name} 벗기기',
  'lookStore.worn.themeBrightness': '{name}의 밝기로 되돌리기',
  'lookStore.worn.themeKeepsDark': '{name} 테마는 창을 어둡게 유지합니다',
  'lookStore.worn.themeKeepsLight': '{name} 테마는 창을 밝게 유지합니다',
  'lookStore.worn.themeTint': '{name}의 색조로 되돌리기',
  'lookStore.page.back': '뒤로',
  'lookStore.page.photos':
    '이 룩을 입힌 FluidEQ 자체 창의 사진입니다. 룩은 내 것이 된 뒤에 컴퓨터로 옵니다.',
  'lookStore.page.photo': '사진 {number}/{count}',
  'lookStore.page.what.theme':
    '창 전체를 한 번에: 색, 질감, 그리고 테마에 담긴 모든 것.',
  'lookStore.page.what.rack': 'DSP의 모든 카드를 꾸밉니다: 테두리와 재질.',
  'lookStore.page.what.knob': '모든 노브를 바꿉니다: EQ, 앰프, 각 효과의 노브.',
  'lookStore.page.what.slider':
    '모든 슬라이더의 손잡이를 바꿉니다: EQ와 각 효과의 슬라이더.',
  'lookStore.page.what.graph':
    'EQ 그래프를 그리는 방식을 바꿉니다: 막대, 색, 빛.',
  'lookStore.page.sides': '내 창에서',
  'lookStore.page.pictures': '이미지',
  'lookStore.page.side.dark': '어두운 창',
  'lookStore.page.side.light': '밝은 창',
  'lookStore.page.buy': '구매 · {credits}',
  'lookStore.page.wear': '입히기',
  'lookStore.card.wear': '{name} 적용',
  'lookStore.card.buy': '구매',
  'lookStore.card.buyName': '{name} 구매 · {credits}',
  'lookStore.page.worn': '지금 입힘',
  'lookStore.page.takeOff': '벗기기',
  'lookStore.page.downloading': '이 컴퓨터로 오는 중…',
  'lookStore.page.fetchFailed': '이 컴퓨터로 가져오지 못했습니다.',
  'lookStore.page.fetchPaused':
    '오늘은 다운로드가 일시 중지되었습니다. 다시 열리면 도착합니다.',
  'lookStore.page.offSale':
    '더 이상 판매하지 않습니다. 내 것은 그대로 내 것입니다.',
  'lookStore.buy.title': '{name} 구매',
  'lookStore.buy.lead':
    'FluidEQ용 룩. 로그인하는 모든 컴퓨터에서 영원히 내 것입니다.',
  'lookStore.buy.keep': '영원히 내 것, 모든 컴퓨터에서',
  'lookStore.buy.notPlus': 'Plus가 아닙니다. 한 번 사면 내 것입니다.',
  'lookStore.packs.title': '{name}에 쓸 크레딧 받기',
  'lookStore.packs.lead':
    '{name}은(는) {price}이고, 가진 크레딧은 {balance}입니다. 크레딧 팩이면 손에 넣고, 다른 장면과 룩에 쓸 크레딧도 넉넉히 남습니다.',
  'lookStore.buy.use': '구매 · {credits}',
  'lookStore.buy.buying': '구매하는 중…',
  'lookStore.buy.priceChanged':
    '가격이 방금 바뀌었습니다. 구매하기 전에 다시 확인하세요.',
  'lookStore.buy.gone': '이 룩은 더 이상 판매하지 않습니다.',
  'lookStore.yours.title': '내 룩',
  'lookStore.yours.lead': '가진 모든 룩, 로그인하는 모든 컴퓨터에서 준비됨',
  'lookStore.yours.none': '얻은 룩이 여기에 표시됩니다.',
  'lookStore.scenes.create': '장면 만들기',
  'lookStore.scenes.createHint': 'Studio에서 나만의 장면 만들기',
};

export default lookStore;
