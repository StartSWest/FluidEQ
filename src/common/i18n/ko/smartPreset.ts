/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

const smartPreset = {
  'smartPreset.title': 'Smart EQ',
  'smartPreset.label': 'Smart EQ: FluidEQ가 만드는 프리셋',
  'smartPreset.sides': '조율 방식',
  'smartPreset.where': 'FluidEQ 자체 규칙 · AI 없음',
  'smartPreset.noAi': 'AI가 없나요? Smart EQ가 만듭니다',
  'smartPreset.row.key': 'AI 없음',
  'smartPreset.row.hint':
    'FluidEQ가 측정하고 자체 규칙으로 프리셋 전체를 만듭니다',
  'smartPreset.empty.title': 'FluidEQ가 만드는, 음반을 위한 프리셋 전체.',
  'smartPreset.empty.body':
    '음반을 측정하고 스타일을 읽어 커브와 필터를 맞춥니다. 입력할 것도, AI도 필요 없습니다.',
  'smartPreset.empty.playing': '재생 중인 노래',
  'smartPreset.empty.playingNone': '라이브러리의 노래를 재생하세요',
  'smartPreset.empty.library':
    '또는 라이브러리에서 노래나 앨범을 오른쪽 클릭하고 Smart EQ를 선택하세요.',
  'smartPreset.empty.fine':
    '내 파일의 측정값과 FluidEQ의 장르 프리셋으로 만듭니다. “덜 거칠게” 같은 요청은 AI로 조율하기를 사용하세요.',
  'smartPreset.step.measure': '음반 측정',
  'smartPreset.step.style': '스타일 읽기',
  'smartPreset.step.build': '커브와 필터 만들기',
  'smartPreset.step.check': '노래로 확인',
  'smartPreset.progress.starting': '측정을 시작하는 중',
  'smartPreset.progress.building': '프리셋 만드는 중',
  'smartPreset.progress.checking': '{title}(으)로 확인 중',
  'smartPreset.measured.songs': '{total}곡 중 {count}곡',
  'smartPreset.style.label': '스타일',
  'smartPreset.style.none': '스타일 없음',
  'smartPreset.style.noneHint': '측정만으로 만듦',
  'smartPreset.style.hint': '이 프리셋의 바탕이 되는 장르 프리셋',
  'smartPreset.style.fromTags': '음반의 태그에서 읽음',
  'smartPreset.style.fromYou': '직접 선택함',
  'smartPreset.style.fromNone': '태그에 장르 없음: 측정만으로 만듦',
  'smartPreset.retouch.tone': '톤',
  'smartPreset.retouch.warmer': '더 따뜻하게',
  'smartPreset.retouch.brighter': '더 밝게',
  'smartPreset.retouch.bass': '저음',
  'smartPreset.retouch.lessBass': '저음 줄이기',
  'smartPreset.retouch.moreBass': '저음 늘리기',
  'smartPreset.retouch.strength': '강도',
  'smartPreset.retouch.gentler': '더 부드럽게',
  'smartPreset.retouch.stronger': '더 강하게',
  'smartPreset.retouch.note': '손볼 때마다 프리셋을 다시 만들고 확인합니다.',
  'smartPreset.why.excess': '이 음반은 여기서 균형보다 {db} dB 많습니다.',
  'smartPreset.why.lack': '이 음반은 여기서 균형보다 {db} dB 적습니다.',
  'smartPreset.why.retouch': '내 손질: {name}.',
  'smartPreset.why.style': '이 스타일 고유의 질감.',
  'smartPreset.why.styleHalved':
    '이 스타일의 질감을 절반으로: 음원이 강하게 리미팅되어 있습니다.',
  'smartPreset.why.wide':
    '이미 넓음: 사이드가 센터보다 {db} dB 낮습니다. 더 넓히지 않습니다.',
  'smartPreset.why.bright':
    '고음이 이미 균형보다 {db} dB 높음: 배음을 더하지 않습니다.',
  'smartPreset.why.deep':
    '저음이 이미 균형보다 {db} dB 높음: 저음을 만들지 않습니다.',
  'smartPreset.why.sibilant':
    '치찰음 대역이 그 아래 프레즌스보다 {db} dB 높습니다.',
  'smartPreset.why.louder': '내 사운드보다 {lu} LU 컸기에 낮췄습니다.',
  'smartPreset.why.quieter': '내 사운드보다 {lu} LU 작았기에 올렸습니다.',
  'smartPreset.why.peak': '피크가 {dbtp} dBTP에 달해 실링을 낮췄습니다.',
  'smartPreset.note.missed': '열 수 없음: {titles}.',
  'smartPreset.note.unjudged':
    '톤을 판단하기엔 소리가 너무 적음: 커브는 스타일 그대로입니다.',
  'smartPreset.note.compromise':
    '노래들이 최대 {db} dB 차이남: 하나의 프리셋은 절충입니다.',
  'smartPreset.note.asItIs':
    '이 음반은 균형이 맞음: 스타일 프리셋이 그대로 맞습니다.',
  'smartPreset.failed.notFound': '그 음반은 더 이상 라이브러리에 없습니다.',
  'smartPreset.failed.noHost':
    '측정을 위한 FluidEQ 플레이어를 시작할 수 없습니다.',
  'smartPreset.failed.unreadable':
    '파일을 열 수 없습니다: 옮겨졌을 수 있습니다.',
  'smartPreset.failed.cancelled': '취소했습니다. 아무것도 바뀌지 않았습니다.',
  'smartPreset.failed.failed': '측정이 끝나지 않았습니다.',
  'smartPreset.again': '다시 시도',
  'smartPreset.auto.make': 'Smart EQ로 조율하기',
  'smartPreset.auto.hint':
    '음반을 측정해 곡선과 필터까지 프리셋 전체를 만듭니다. AI 없이.',
  'smartPreset.auto.album': '이 곡의 앨범',
  'smartPreset.graph.measuring': '측정 중 {percent}%',
  'smartPreset.graph.checking': '프리셋 확인 중',
  'smartPreset.graph.done': '초안 재생 중',
} as const;

export default smartPreset;
