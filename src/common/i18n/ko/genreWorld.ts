/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const genreWorld = {
  'genre.afrobeat.hook': '대편성 라이브 밴드의 긴 그루브',
  'genre.afrobeat.story':
    '105~135 BPM인 Fela의 아프로비트입니다. 관악기 아래에서 반복되는 베이스 음형, Tony Allen의 당김음 킥, 바쁜 하이햇, 셰케레와 콩가가 움직입니다. 1970년대 원본의 다이내믹 레인지는 11~16이었습니다.',
  'genre.afrobeat.pin.80': '킥과 베이스 음형',
  'genre.afrobeat.pin.80.why': '그루브의 바닥입니다.',
  'genre.afrobeat.pin.315': '큰 밴드 안의 공간',
  'genre.afrobeat.pin.315.why': '탁함을 덜어 냅니다.',
  'genre.afrobeat.pin.800': '관악기와 오르간',
  'genre.afrobeat.pin.800.why': '중음이 풍부한 이 음악의 중심입니다.',
  'genre.afrobeat.pin.3150': '70년대의 부드러운 고음',
  'genre.afrobeat.pin.3150.why': '아날로그 마스터의 소리처럼 누그러뜨립니다.',
  'genre.afrobeat.stage.exciter':
    '아날로그 마스터에 따뜻함과 약간의 공기감을 더합니다.',
  'genre.afrobeat.stage.bassPunch': '베이스를 조금 조입니다.',
  'genre.afrobeat.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.afrobeat.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.afrobeat.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.느린 릴리스로 개별 비트를 따라가는 것을 피합니다.',
  'genre.afrobeat.off':
    'Bass Forge도, 밴드를 짓누르는 처리도 쓰지 않습니다. 상한은 넘치는 피크만 잡습니다.',
  'genre.afrobeats.hook': '둥근 킥과 사인파 서브',
  'genre.afrobeats.story':
    '약 110 BPM. 둥글고 따뜻한 킥과 사인파 서브, 최근 음반에서는 로그 드럼이 쓰입니다. 100~150 Hz 아래는 모두 모노이고 셰이커는 넓게 펼쳐집니다.',
  'genre.afrobeats.pin.50': '따뜻한 사인파 서브',
  'genre.afrobeats.pin.50.why': '모노이며, 절대 넓히지 않습니다.',
  'genre.afrobeats.pin.800': '중음의 여유',
  'genre.afrobeats.pin.800.why': '스윙을 위한 공간입니다.',
  'genre.afrobeats.pin.12500': '셰이커와 보컬의 공기감',
  'genre.afrobeats.pin.12500.why': '맨 위에 가볍게.',
  'genre.afrobeats.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.afrobeats.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.afrobeats.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.',
  'genre.afrobeats.off':
    'Bass Forge는 준비해 두되 꺼 놓습니다. 사인파 서브는 깨끗해서, 아래에 옥타브나 거친 질감이 필요 없습니다.',
  'genre.amapiano.hook': '로그 드럼이 곧 에너지',
  'genre.amapiano.story':
    '약 113 BPM. 로그 드럼은 음정이 있는 타악기 같은 베이스이고, 그 어택이 곧 에너지입니다. 그 위에 재즈풍 피아노, 넓은 패드, 밝은 셰이커가 있습니다.',
  'genre.amapiano.pin.125': '로그 드럼의 몸통',
  'genre.amapiano.pin.125.why': '100~200 Hz, 가운데로.',
  'genre.amapiano.pin.500': '중저음의 탁함 제거',
  'genre.amapiano.pin.500.why': '재즈풍 피아노를 위한 자리입니다.',
  'genre.amapiano.pin.8000': '밝은 셰이커',
  'genre.amapiano.pin.8000.why': '조금 올립니다.',
  'genre.amapiano.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.amapiano.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.amapiano.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.',
  'genre.amapiano.off':
    'Bass Forge는 준비해 두되 꺼 놓습니다. 로그 드럼의 유일한 규칙은 새추레이션을 걸지 않는 것입니다.',
  'genre.highlife.hook': '감미로운 기타와 재즈풍 관악기',
  'genre.highlife.story':
    '벨 패턴 위의 100~130 BPM. 맑고 감미로운 기타들이 맞물리고, 선율적인 베이스 위에 재즈풍 관악기가 있습니다. 옛 음반의 다이내믹 레인지는 10~13이었습니다.',
  'genre.highlife.pin.80': '선율적인 베이스',
  'genre.highlife.pin.80.why': '약간의 따뜻함.',
  'genre.highlife.pin.315': '탁함 제거',
  'genre.highlife.pin.315.why': '기타를 위한 공간입니다.',
  'genre.highlife.pin.3150': '감미로운 기타',
  'genre.highlife.pin.3150.why': '맑고 밝게.',
  'genre.highlife.stage.exciter':
    '옛 녹음에 약간의 따뜻함과 공기감을 더합니다.',
  'genre.highlife.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.highlife.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.highlife.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.느린 릴리스로 개별 비트를 따라가는 것을 피합니다.',
  'genre.highlife.off':
    'Bass Punch와 Bass Forge는 쓰지 않습니다. 깨끗한 기타를 깨끗하게 둡니다.',
  'genre.world.hook': '체인이 할 수 있는 최소한',
  'genre.world.story':
    '온갖 방식으로 만든 녹음이며, 모노 현장 녹음도 있고, 서양 기준에는 없는 음색도 있습니다. 연구 자료의 조언은 아무것도 강요하지 말라는 것입니다.',
  'genre.world.pin.32': '저음은 거의 그대로',
  'genre.world.pin.32.why': '녹음된 그대로 둡니다.',
  'genre.world.pin.3150': '또렷함을 위해 살짝 올림',
  'genre.world.pin.3150.why': '1 dB 미만입니다.',
  'genre.world.pin.12500': '약간의 공기감',
  'genre.world.pin.12500.why': '은은하게.',
  'genre.world.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.world.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.느린 릴리스로 개별 비트를 따라가는 것을 피합니다.',
  'genre.world.off':
    '스테레오 확장, 익사이터, Bass Punch, Bass Forge는 쓰지 않습니다. 스테레오 이미지를 그대로 둡니다.',
  'genre.bollywood.hook': '플레이백 보컬을 감싸는 화려한 배경',
  'genre.bollywood.story':
    '70~95 BPM의 발라드와 110~140 BPM의 댄스곡. 리버브 다섯 겹, 딜레이 네 겹의 화려한 영화음악 배경이 가운데의 플레이백 보컬을 감쌉니다. 요즘 댄스곡은 저음이 강하고 큽니다.',
  'genre.bollywood.pin.80': '댄스곡의 베이스',
  'genre.bollywood.pin.80.why': '벙벙하지 않고 단단하게.',
  'genre.bollywood.pin.315': '배경의 탁함 제거',
  'genre.bollywood.pin.315.why': '목소리를 위한 공간입니다.',
  'genre.bollywood.pin.2000': '플레이백 보컬',
  'genre.bollywood.pin.2000.why': '앞으로, 깨끗하게.',
  'genre.bollywood.stage.bassPunch': '서브를 조입니다.',
  'genre.bollywood.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.bollywood.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.bollywood.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.',
  'genre.bollywood.off':
    '목소리에 익사이터를 쓰지 않고, Bass Forge도 쓰지 않습니다.',
  'genre.bhangra.hook': '돌이 곧 이 장르',
  'genre.bhangra.story':
    '90~110 BPM. 툼비와 앞에 나선 목소리 아래에서 돌의 묵직한 저음과 날카로운 고음이 울립니다. 돌의 어택이 곧 음악입니다.',
  'genre.bhangra.pin.50': '돌의 묵직한 저음',
  'genre.bhangra.pin.50.why': '단단하게, 절대 올리지 않습니다.',
  'genre.bhangra.pin.500': '탁함 제거',
  'genre.bhangra.pin.500.why': '날카로운 고음을 위한 자리입니다.',
  'genre.bhangra.pin.2000': '돌의 타격과 툼비',
  'genre.bhangra.pin.2000.why': '밝고 힘 있게.',
  'genre.bhangra.stage.bassPunch':
    '저음의 여운을 조이고, 절대 올리지 않습니다.',
  'genre.bhangra.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.bhangra.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.bhangra.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.',
  'genre.bhangra.off':
    '익사이터와 Bass Forge는 쓰지 않습니다. 고음을 더하지 않습니다.',
  'genre.indianClassical.hook': '드론 위의 박자 없는 알랍',
  'genre.indianClassical.story':
    '탄푸라의 지속음 위에서 박자 없는 알랍이 흐르고, 이어 타블라가 들어와 느린 빌람빗에서 300 BPM을 넘는 드룻까지 나아갑니다. 지바리 브리지가 시타르와 탄푸라에 배음을 만들며, 녹음은 −14 ~ −20 LUFS로 가볍게만 압축됩니다.',
  'genre.indianClassical.pin.125': '바얀은 연주된 그대로',
  'genre.indianClassical.pin.125.why': '휘어지는 음정이 곧 음악입니다.',
  'genre.indianClassical.pin.800': '독주자의 두께',
  'genre.indianClassical.pin.800.why': '목소리나 시타르를 조금 앞으로.',
  'genre.indianClassical.pin.12500': '탄푸라의 반짝임',
  'genre.indianClassical.pin.12500.why': '지속음을 감싸는 후광입니다.',
  'genre.indianClassical.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.느린 릴리스로 개별 비트를 따라가는 것을 피합니다.',
  'genre.indianClassical.off':
    '스테레오 확장, 익사이터, Bass Punch는 쓰지 않습니다. 지바리의 배음은 악기 자체에 있습니다.',
  'genre.arabicPop.hook': '막숨 위의 장식음 가득한 목소리',
  'genre.arabicPop.story':
    '70~90 BPM의 발라드와 95~130 BPM의 댄스곡. 막숨 리듬의 둠과 텍 위에 울림이 많고 장식음 가득한 목소리, 넓은 현악, 카눈, 우드가 있습니다.',
  'genre.arabicPop.pin.80': '둠과 베이스를 단단하게',
  'genre.arabicPop.pin.80.why': '리듬의 저음입니다.',
  'genre.arabicPop.pin.500': '탁함 제거',
  'genre.arabicPop.pin.500.why': '목소리를 위한 공간입니다.',
  'genre.arabicPop.pin.1250': '목소리를 앞으로',
  'genre.arabicPop.pin.1250.why': '장식음을 또렷하게.',
  'genre.arabicPop.pin.5000': '현악은 밝게 하지 않음',
  'genre.arabicPop.pin.5000.why': '이미 밝습니다.',
  'genre.arabicPop.stage.exciter':
    '목소리 아래에 따뜻함을 더하고, 현악과 텍의 밝기는 그대로 둡니다.',
  'genre.arabicPop.stage.bassPunch': '저음을 조입니다.',
  'genre.arabicPop.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.arabicPop.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.arabicPop.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.',
  'genre.arabicPop.off':
    'Bass Forge는 쓰지 않습니다. 둠 아래에 새 저음을 만들지 않습니다.',
  'genre.turkishPop.hook': '터키 색채를 입힌 세련된 팝',
  'genre.turkishPop.story':
    '약 90~130 BPM, 때로는 9/8박자. 현악, 바을라마, 클라리넷 아래에 킥, 베이스, 다르부카의 낮은 타격이 있습니다. 매끈하고 밝으며, 요즘 앨범의 다이내믹 레인지는 5~6입니다.',
  'genre.turkishPop.pin.80': '단단한 저음',
  'genre.turkishPop.pin.80.why': '킥과 다르부카입니다.',
  'genre.turkishPop.pin.315': '탁함 제거',
  'genre.turkishPop.pin.315.why': '목소리를 위한 공간입니다.',
  'genre.turkishPop.pin.1250': '또렷한 목소리',
  'genre.turkishPop.pin.1250.why': '맨 앞에 둡니다.',
  'genre.turkishPop.pin.8000': '광택을 더하지 않음',
  'genre.turkishPop.pin.8000.why': '이미 매끈하게 다듬어져 있습니다.',
  'genre.turkishPop.stage.exciter':
    '목소리 아래에 따뜻함을 더하고, 다르부카에는 아무것도 더하지 않습니다.',
  'genre.turkishPop.stage.bassPunch': '저음을 단단하게.',
  'genre.turkishPop.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.turkishPop.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.turkishPop.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.',
  'genre.turkishPop.off': '이렇게 매끈한 음반에는 Bass Forge를 쓰지 않습니다.',
  'genre.gospel.hook': '합창단, 그리고 몇 분에 걸쳐 고조되는 반복',
  'genre.gospel.story':
    '60~80 BPM의 발라드와 110~130 BPM의 찬양. 리드 보컬과 넓게 펼쳐진 합창단 아래에 낮은 B까지 내려가는 바쁜 일렉트릭 베이스, 해먼드 오르간, 라이브 드럼이 있습니다. 반복 구간은 몇 분에 걸쳐 고조됩니다.',
  'genre.gospel.pin.80': '바쁜 베이스와 킥',
  'genre.gospel.pin.80.why': '밴드를 움직이는 힘입니다.',
  'genre.gospel.pin.315': '합창과 해먼드의 탁함 제거',
  'genre.gospel.pin.315.why': '꽉 찬 소리 안에 여유를 만듭니다.',
  'genre.gospel.pin.2000': '리드 보컬',
  'genre.gospel.pin.2000.why': '앞으로.',
  'genre.gospel.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.gospel.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.gospel.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.느린 릴리스로 개별 비트를 따라가는 것을 피합니다.',
  'genre.gospel.off':
    '익사이터는 준비해 두되 꺼 놓습니다. 합창에는 배음을 더하지 않습니다.',
  'genre.christian.hook': '조용한 벌스에서 큰 브리지로',
  'genre.christian.story':
    '75~115 BPM의 워십 팝 록. 조용한 벌스가 큰 브리지로 고조되고, 가사가 또렷하며, 앰비언트 기타가 이미 아주 넓게 펼쳐져 있습니다.',
  'genre.christian.pin.80': '팝 록의 저음',
  'genre.christian.pin.80.why': '킥과 베이스입니다.',
  'genre.christian.pin.800': '중음의 여유',
  'genre.christian.pin.800.why': '넓게 펼쳐진 기타를 위한 자리입니다.',
  'genre.christian.pin.3150': '또렷한 가사',
  'genre.christian.pin.3150.why': '가사가 들리는 대역입니다.',
  'genre.christian.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.christian.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.christian.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.느린 릴리스로 개별 비트를 따라가는 것을 피합니다.',
  'genre.christian.off':
    '익사이터, Bass Punch, Bass Forge는 쓰지 않습니다. 고조되는 흐름이 곧 노래입니다.',
} satisfies Partial<Dictionary>;

export default genreWorld;
