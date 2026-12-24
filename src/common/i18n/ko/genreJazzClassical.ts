/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const genreJazzClassical = {
  'genre.jazz.hook': '연주의 중심은 중음',
  'genre.jazz.story':
    '50~80 BPM의 발라드, 90~140의 미디엄 스윙, 200을 넘는 비밥. 업라이트 베이스, 가볍게 밟는 킥, 라이드 심벌의 공기감이 있고, 고전 Blue Note 음반에서는 좌우로 크게 패닝되어 있습니다. 재즈는 중앙값 −12.8 LUFS로, 가장 조용하고 다이내믹한 음악에 속합니다.',
  'genre.jazz.pin.125': '업라이트 베이스의 따뜻함',
  'genre.jazz.pin.125.why': '얇게 옮겨진 옛 음원에 두께를 더합니다.',
  'genre.jazz.pin.1250': '콧소리 같은 대역 완화',
  'genre.jazz.pin.1250.why':
    '관악기와 피아노에 자리를 내줄 뿐, 강조하지는 않습니다.',
  'genre.jazz.pin.12500': '라이드 심벌의 공기감',
  'genre.jazz.pin.12500.why': '드럼의 고음을 시원하게 엽니다.',
  'genre.jazz.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.jazz.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.jazz.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.느린 릴리스로 개별 비트를 따라가는 것을 피합니다.',
  'genre.jazz.off':
    '익사이터는 준비해 두되 꺼 놓습니다. 배음을 더하면 관악기와 피아노의 음색이 눈에 띄게 달라집니다. 압축도, 확장도, 새 저음도 없습니다.',
  'genre.smoothJazz.hook': '윤기 있고, 일부러 부드럽게',
  'genre.smoothJazz.story':
    '90~105 BPM의 고른 R&B 16분음표. 윤기 나는 넓은 스테레오에 부드러운 고음, 맨 앞에는 색소폰이나 기타가 있습니다.',
  'genre.smoothJazz.pin.80': '따뜻한 저음',
  'genre.smoothJazz.pin.80.why': '둥근 일렉트릭 베이스입니다.',
  'genre.smoothJazz.pin.2000': '색소폰의 존재감은 올리지 않음',
  'genre.smoothJazz.pin.2000.why': '리드가 부드럽게 들리도록 누그러뜨립니다.',
  'genre.smoothJazz.pin.12500': '윤기 나는 고음',
  'genre.smoothJazz.pin.12500.why': '스튜디오의 광택을 유지합니다.',
  'genre.smoothJazz.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.smoothJazz.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.smoothJazz.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.느린 릴리스로 개별 비트를 따라가는 것을 피합니다.',
  'genre.smoothJazz.off':
    '익사이터는 준비해 두되 꺼 놓고, Bass Punch는 쓰지 않습니다. 일부러 부드러운 장르입니다.',
  'genre.fusion.hook': '전기적이고, 밝고, 기교적으로',
  'genre.fusion.story':
    '90~180 BPM, 변박의 록과 펑크 그루브. 일렉트릭 베이스와 프렛리스 베이스, 신시사이저, 그리고 핵심인 필인과 유니슨 연주가 있습니다. 70년대 음반은 −13 ~ −17 LUFS였습니다.',
  'genre.fusion.pin.80': '베이스와 킥',
  'genre.fusion.pin.80.why': '그루브의 바닥입니다.',
  'genre.fusion.pin.315': '탁함 제거',
  'genre.fusion.pin.315.why': '빠른 연주를 위한 공간입니다.',
  'genre.fusion.pin.12500': '녹음된 그대로 밝게',
  'genre.fusion.pin.12500.why': '이 음반들이 지닌 고음입니다.',
  'genre.fusion.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.fusion.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.느린 릴리스로 개별 비트를 따라가는 것을 피합니다.',
  'genre.fusion.off':
    '익사이터, Bass Punch, Bass Forge는 쓰지 않습니다. 스스로 배음을 만드는 악기에는 아무것도 더하지 않습니다.',
  'genre.blues.hook': '거칠고, 중음이 앞서게',
  'genre.blues.story':
    '60~75 BPM의 느린 12/8박자와 90~140의 셔플, 워킹 베이스, 그리고 이 음악의 소리 그 자체인 오버드라이브. 고전 음반은 모노이며 −12 ~ −16 LUFS로 마스터링되었습니다.',
  'genre.blues.pin.50': '가짜 서브 없음',
  'genre.blues.pin.50.why': '옛 음반의 저음은 낮은 채로 둡니다.',
  'genre.blues.pin.200': '얇은 음원에 두께를',
  'genre.blues.pin.200.why': '옛 녹음이 잃어버린 따뜻함입니다.',
  'genre.blues.pin.5000': '밝지 않고 거칠게',
  'genre.blues.pin.5000.why': '고음을 누그러뜨립니다.',
  'genre.blues.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.blues.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.blues.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.느린 릴리스로 개별 비트를 따라가는 것을 피합니다.',
  'genre.blues.off':
    '익사이터는 준비해 두되 꺼 놓습니다. 오버드라이브가 곧 이 소리이므로 아무것도 더하지 않습니다.',
  'genre.classical.hook': '홀의 울림이 곧 녹음',
  'genre.classical.story':
    '데카 트리나 간격을 둔 마이크 한 쌍으로 홀에서 녹음하고, 압축은 많아야 0.5 dB만 걸어 마스터링한 음악입니다. 클래식 녹음은 −16 ~ −20 LUFS에 음량 범위가 15~20 LU로, 모든 장르 가운데 다이내믹이 가장 넓습니다.',
  'genre.classical.pin.80': '저음에 홀의 울림을 조금',
  'genre.classical.pin.80.why': '가운데를 낮춘 만큼 올립니다.',
  'genre.classical.pin.800': '중음을 조금 줄임',
  'genre.classical.pin.800.why':
    '양쪽 끝을 올려도 전체 음량이 커지지 않게 합니다.',
  'genre.classical.pin.12500': '홀의 공기감',
  'genre.classical.pin.12500.why': '녹음이 이루어진 공간입니다.',
  'genre.classical.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.느린 릴리스로 개별 비트를 따라가는 것을 피합니다.',
  'genre.classical.off':
    '스테레오 확장은 전혀 쓰지 않습니다. 홀의 울림이 곧 녹음입니다. 익사이터와 Bass Punch는 준비해 두되 꺼 놓습니다.',
  'genre.orchestra.hook': '전체 오케스트라의 다이내믹 그대로',
  'genre.orchestra.story':
    '넓고 깊은 홀의 전체 오케스트라를 −18 ~ −23 LUFS, 음량 범위 15~25 LU로 녹음합니다. 드물게 나오는 총주의 피크, 곧 팀파니와 베이스 드럼이 녹음 전체의 레벨을 결정합니다.',
  'genre.orchestra.pin.125': '더블 베이스와 팀파니는 올리지 않음',
  'genre.orchestra.pin.125.why': '팀파니 롤을 올리면 상한에 부딪힐 뿐입니다.',
  'genre.orchestra.pin.800': '뭉침 완화',
  'genre.orchestra.pin.800.why': '악기군 전체가 겹치는 대역입니다.',
  'genre.orchestra.pin.12500': '홀의 공기감',
  'genre.orchestra.pin.12500.why': '오케스트라를 둘러싼 공간입니다.',
  'genre.orchestra.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.느린 릴리스로 개별 비트를 따라가는 것을 피합니다.',
  'genre.orchestra.off':
    '스테레오 확장, 익사이터, Bass Punch, Bass Forge는 쓰지 않습니다. 저음을 올리면 팀파니에서 넘칩니다.',
  'genre.opera.hook': '이미 오케스트라를 뚫고 나오는 목소리',
  'genre.opera.story':
    '약 2.4~3.1 kHz에 있는 성악가의 포먼트 덕분에 목소리가 마이크 없이도 오케스트라를 넘어 전달됩니다. 오페라 녹음은 −18 ~ −23 LUFS이며 고음에서 아주 커집니다.',
  'genre.opera.pin.315': '오케스트라의 탁함',
  'genre.opera.pin.315.why': '목소리를 가리지 않게 치웁니다.',
  'genre.opera.pin.800': '목소리의 두께',
  'genre.opera.pin.800.why': '조금 앞으로.',
  'genre.opera.pin.3150': '포먼트는 그대로',
  'genre.opera.pin.3150.why':
    '이미 충분히 뻗어 나갑니다. 올리면 목소리가 날카로워집니다.',
  'genre.opera.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.opera.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.느린 릴리스로 개별 비트를 따라가는 것을 피합니다.',
  'genre.opera.off':
    '스테레오 확장, 익사이터, Bass Punch는 쓰지 않습니다. 목소리를 넓히거나, 배음을 더하거나, 모양을 바꾸지 않습니다.',
  'genre.piano.hook': '흠이 가장 잘 드러나는 소리 중 하나',
  'genre.piano.story':
    '27.5 Hz의 A0부터 C8까지 악기 하나가 전 대역을 채우며, 높은 피크와 함께 −16 ~ −20 LUFS로 녹음됩니다. 리미터는 해머 소리를 납작하게 하고 여운을 끌어올리며, 배음을 더하면 화음이 거칠어집니다.',
  'genre.piano.pin.125': '왼손의 무게감',
  'genre.piano.pin.125.why': '저음 현의 두께입니다.',
  'genre.piano.pin.315': '가까운 마이크의 상자 소리 제거',
  'genre.piano.pin.315.why': '뚜껑이 아니라 향판의 소리입니다.',
  'genre.piano.pin.5000': '해머의 어택',
  'genre.piano.pin.5000.why': '음이 시작되는 곳입니다.',
  'genre.piano.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.느린 릴리스로 개별 비트를 따라가는 것을 피합니다.',
  'genre.piano.off':
    '스테레오 확장, 익사이터, Bass Punch는 쓰지 않습니다. 피아노를 포화시키거나 모양을 바꾸지 않습니다.',
  'genre.strings.hook': '이미 배음이 풍부한 소리',
  'genre.strings.story':
    '더블 베이스부터 바이올린까지, 활로 켜는 현악기가 자연스러운 앙상블 배치로 부드럽고 공기감 있게 −16 ~ −22 LUFS로 담깁니다. 이미 배음이 풍부해서 존재감을 더하면 거칠어집니다.',
  'genre.strings.pin.200': '첼로와 베이스의 두께',
  'genre.strings.pin.200.why': '낮은 파트의 따뜻함입니다.',
  'genre.strings.pin.2000': '존재감은 올리지 않음',
  'genre.strings.pin.2000.why':
    '낮춥니다. 활로 켜는 현은 이 대역에서 날카로워집니다.',
  'genre.strings.pin.12500': '현악 파트를 감싸는 공기감',
  'genre.strings.pin.12500.why': '활 위로 퍼지는 홀의 울림입니다.',
  'genre.strings.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.느린 릴리스로 개별 비트를 따라가는 것을 피합니다.',
  'genre.strings.off':
    '스테레오 확장과 익사이터는 쓰지 않습니다. 익사이터를 쓰면 활로 켜는 현이 날카로워집니다.',
} satisfies Partial<Dictionary>;

export default genreJazzClassical;
