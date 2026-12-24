/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const genreReggae = {
  'genre.reggae.hook': '베이스 라인이 주인공',
  'genre.reggae.story':
    '약 76 BPM의 원 드롭. 고음을 깎은 두꺼운 베이스 기타가 이끌고, 부드럽고 깊은 킥과 밝은 스타카토 스캥크가 함께합니다. 테이프에 라이브로 녹음했고 상당수가 모노입니다. Marley의 원본 CD는 다이내믹 레인지가 14~15입니다.',
  'genre.reggae.pin.80': '베이스가 이끕니다',
  'genre.reggae.pin.80.why': '무게감을 가운데에 유지합니다.',
  'genre.reggae.pin.500': '탁함 제거',
  'genre.reggae.pin.500.why': '베이스 라인이 또렷하게 움직이게 합니다.',
  'genre.reggae.pin.12500': '부드러운 고음',
  'genre.reggae.pin.12500.why':
    '빈티지 테이프이므로 히스 노이즈를 키우지 않습니다.',
  'genre.reggae.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.reggae.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.reggae.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.느린 릴리스로 개별 비트를 따라가는 것을 피합니다.',
  'genre.reggae.off':
    'Bass Forge는 준비해 두되 꺼 놓습니다. 베이스에 이미 배음이 있습니다. 테이프 시대의 고음에는 익사이터를 쓰지 않습니다.',
  'genre.dub.hook': '드럼, 베이스, 그리고 비우기',
  'genre.dub.story':
    '65~75 BPM에서 드럼과 서브 베이스가 앞에 나서고, 나머지는 테이프 에코와 스프링 리버브를 타고 들어왔다 빠집니다. 소리를 빼는 것이 곧 작곡입니다. 음반의 다이내믹 레인지는 9~15입니다.',
  'genre.dub.pin.50': '모노 서브의 무게감',
  'genre.dub.pin.50.why': '리딤의 바닥입니다.',
  'genre.dub.pin.500': '에코를 위한 공간',
  'genre.dub.pin.500.why': '딜레이가 피어나는 대역입니다.',
  'genre.dub.pin.8000': '에코와 스프링 리버브의 윤기',
  'genre.dub.pin.8000.why': '이펙트의 반짝임을 유지합니다.',
  'genre.dub.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.dub.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.dub.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.느린 릴리스로 개별 비트를 따라가는 것을 피합니다.',
  'genre.dub.off':
    'Bass Forge는 준비해 두되 꺼 놓고, 익사이터는 쓰지 않으며, 소리가 빠지는 순간을 메우는 처리도 없습니다.',
  'genre.dancehall.hook': '808 스타일 서브 위의 디지털 리딤',
  'genre.dancehall.story':
    '1985년부터 이어진 약 100 BPM의 디지털 리딤. 모노 808이나 사인파 서브, 또렷한 타악기, 앞에 나선 보컬이 특징입니다.',
  'genre.dancehall.pin.80': '디지털 서브',
  'genre.dancehall.pin.80.why': '모노로, 든든하게 받칩니다.',
  'genre.dancehall.pin.315': '탁함 제거',
  'genre.dancehall.pin.315.why': '목소리를 위한 공간입니다.',
  'genre.dancehall.pin.1250': '보컬을 앞으로',
  'genre.dancehall.pin.1250.why': '디제이의 목소리가 맨 위에 있습니다.',
  'genre.dancehall.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.dancehall.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.dancehall.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.',
  'genre.dancehall.off':
    'Bass Forge는 준비해 두되 꺼 놓습니다. 또렷한 타악기에는 익사이터를 쓰지 않습니다.',
  'genre.ska.hook': '워킹 베이스와 엇박의 관악기',
  'genre.ska.story':
    '1세대의 120~150 BPM에서 더 빨라진 3세대까지. 관악기와 밝은 엇박 스캥크 아래에 워킹 베이스와 가벼운 킥이 있습니다. 1960년대 음반은 모노이고 테이프 포화가 걸려 있습니다.',
  'genre.ska.pin.32': '가짜 서브 없음',
  'genre.ska.pin.32.why': '빈티지 음반 아래에 없는 소리를 만들지 않습니다.',
  'genre.ska.pin.80': '워킹 베이스',
  'genre.ska.pin.80.why': '스윙하는 라인입니다.',
  'genre.ska.pin.315': '탁함 제거',
  'genre.ska.pin.315.why': '관악기를 위한 공간입니다.',
  'genre.ska.pin.2000': '관악기와 스캥크',
  'genre.ska.pin.2000.why': '밝은 엇박입니다.',
  'genre.ska.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.ska.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.ska.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.',
  'genre.ska.off':
    '익사이터, Bass Punch, Bass Forge는 쓰지 않습니다. 빈티지 녹음 아래에 없는 저음을 만들지 않습니다.',
} satisfies Partial<Dictionary>;

export default genreReggae;
