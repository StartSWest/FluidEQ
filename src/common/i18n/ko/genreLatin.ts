/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const genreLatin = {
  'genre.latin.hook': '클라베, 타악기, 금관',
  'genre.latin.story':
    '60~80 BPM의 볼레로부터 220 BPM의 살사까지, 클라베와 트레시요 위에서 저음을 이끄는 방식은 두 가지입니다. 핸드 드럼 아래에서 한발 앞서 나오는 베이스(킥이 없는 경우가 많음), 또는 808 위에 매 박자 울리는 킥입니다. 에너지는 대부분 스테레오 가운데에 있습니다.',
  'genre.latin.pin.80': '베이스의 따뜻함',
  'genre.latin.pin.80.why': '드럼 아래에 있습니다.',
  'genre.latin.pin.315': '탁함 제거',
  'genre.latin.pin.315.why': '타악기를 위한 자리를 만듭니다.',
  'genre.latin.pin.3150': '타악기와 목소리',
  'genre.latin.pin.3150.why': '존재감을 조금 앞으로 냅니다.',
  'genre.latin.pin.12500': '금관의 고음은 올리지 않음',
  'genre.latin.pin.12500.why': '이미 배음이 풍부합니다.',
  'genre.latin.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.latin.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.latin.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.',
  'genre.latin.off':
    '익사이터는 준비해 두되 꺼 놓습니다. 켜면 금관과 구이라가 거칠어집니다.',
  'genre.latinPop.hook': '매끈한 목소리 아래의 뎀보우',
  'genre.latinPop.story':
    '85~105 BPM의 뎀보우와 트레시요. 모노 서브에 맞물린 프로그래밍 킥이 밝고 매끈하며, 피크가 풀 스케일을 넘은 채 −8 LUFS 정도로 마스터링됩니다.',
  'genre.latinPop.pin.50': '타이트한 모노 서브',
  'genre.latinPop.pin.50.why': '프로그래밍된 저음입니다.',
  'genre.latinPop.pin.200': '중저음 정리',
  'genre.latinPop.pin.200.why': '서브와 목소리 사이의 공간을 만듭니다.',
  'genre.latinPop.pin.3150': '보컬의 또렷함',
  'genre.latinPop.pin.3150.why': '가사가 들리는 대역입니다.',
  'genre.latinPop.stage.exciter':
    '보컬 아래에 따뜻함과 두께를 더하고, 고음에는 아무것도 더하지 않습니다.',
  'genre.latinPop.stage.bassPunch': '서브를 조금 조입니다.',
  'genre.latinPop.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.latinPop.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.latinPop.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.',
  'genre.latinPop.off':
    'Bass Forge는 쓰지 않습니다. 서브가 이미 킥과 맞물려 있습니다.',
  'genre.reggaeton.hook': '음을 맞춘 808 위, 매 박자의 킥',
  'genre.reggaeton.story':
    '약 95 BPM의 뎀보우. 매 박자의 킥과 트레시요 스네어 아래에 길고, 음을 맞추고, 포화시킨 모노 808이 깔립니다. −8 LUFS, 다이내믹 레인지 5로 마스터링됩니다.',
  'genre.reggaeton.pin.50': '깊은 모노 808',
  'genre.reggaeton.pin.50.why': '더 깊게, 가운데로 모읍니다.',
  'genre.reggaeton.pin.315': '탁함 제거',
  'genre.reggaeton.pin.315.why': '뎀보우를 위한 공간입니다.',
  'genre.reggaeton.pin.5000': '스네어의 타격감',
  'genre.reggaeton.pin.5000.why': '또렷하게 합니다.',
  'genre.reggaeton.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.reggaeton.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.reggaeton.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.',
  'genre.reggaeton.off':
    'Bass Forge는 준비해 두되 꺼 놓습니다. 이미 디스토션이 걸린 808 아래에서 추가한 옥타브와 배음이 음의 13%에 달했습니다.',
  'genre.salsa.hook': '빠른 클라베, 한쪽의 콩가',
  'genre.salsa.story':
    '160~220 BPM의 손 클라베. 첫 박을 건너뛰는 툼바오가 있고 킥은 없으며, 콩가는 한쪽, 팀발레스는 가운데, 관악기는 넓게 펼쳐집니다. 70년대 음반의 다이내믹 레인지는 12~13이었습니다.',
  'genre.salsa.pin.80': '따뜻한 툼바오',
  'genre.salsa.pin.80.why': '밴드 아래에서 은은하게.',
  'genre.salsa.pin.315': '탁함 제거',
  'genre.salsa.pin.315.why': '콩가를 위한 공간입니다.',
  'genre.salsa.pin.1250': '피아노 몬투노와 코러스',
  'genre.salsa.pin.1250.why': '중음을 또렷하게 합니다.',
  'genre.salsa.pin.12500': '금관과 카우벨은 밝게 하지 않음',
  'genre.salsa.pin.12500.why': '올리면 거칠어집니다.',
  'genre.salsa.stage.exciter':
    '툼바오 아래에 따뜻함만 살짝 더하고, 금관에는 아무것도 더하지 않습니다.',
  'genre.salsa.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.salsa.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.salsa.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.느린 릴리스로 개별 비트를 따라가는 것을 피합니다.',
  'genre.salsa.off':
    'Bass Punch와 Bass Forge는 쓰지 않고, 고음에도 아무것도 더하지 않습니다. 금관과 카우벨은 이미 배음이 풍부합니다.',
  'genre.bachata.hook': '흐느끼는 레킨토와 금속성 구이라',
  'genre.bachata.story':
    '120~140 BPM. 당김음 베이스 위에서 리드 기타가 흐느끼고 구이라가 금속성 소리를 냅니다. 3~8 kHz를 올리면 귀가 피로해지며, 구이라는 춤추는 사람들의 메트로놈입니다.',
  'genre.bachata.pin.50': '따뜻한 당김음 베이스',
  'genre.bachata.pin.50.why': '유일하게 따뜻함을 더하는 곳입니다.',
  'genre.bachata.pin.1250': '또렷한 레킨토',
  'genre.bachata.pin.1250.why': '리드 기타의 목소리.',
  'genre.bachata.pin.8000': '3~8 kHz는 절대 올리지 않음',
  'genre.bachata.pin.8000.why': '구이라와 레킨토는 귀를 빨리 피로하게 합니다.',
  'genre.bachata.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.bachata.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.bachata.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.',
  'genre.bachata.off':
    '익사이터는 준비해 두되 꺼 놓습니다. 켜면 레킨토와 구이라가 거칠어집니다.',
  'genre.merengue.hook': '탐보라와 16분음표 구이라',
  'genre.merengue.story':
    '120~160 BPM의 2박자 메렝게. 색소폰과 금관 아래에 탐보라와 16분음표 구이라가 있으며, 리미터가 뭉갤 만큼 빽빽합니다.',
  'genre.merengue.pin.80': '탐보라와 베이스',
  'genre.merengue.pin.80.why': '2박자의 펀치입니다.',
  'genre.merengue.pin.315': '탁함 제거',
  'genre.merengue.pin.315.why': '빽빽한 밴드에 공간을 만듭니다.',
  'genre.merengue.pin.5000': '고음을 누그러뜨림',
  'genre.merengue.pin.5000.why': '구이라와 색소폰은 이미 밝습니다.',
  'genre.merengue.stage.bassPunch': '탐보라의 펀치를 단단하게 유지합니다.',
  'genre.merengue.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.merengue.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.merengue.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.',
  'genre.merengue.off':
    '익사이터와 Bass Forge는 쓰지 않습니다. 색소폰과 구이라에 고음을 더하지 않습니다.',
  'genre.cumbia.hook': '꾸준한 긁는 소리와 2박자 베이스',
  'genre.cumbia.story':
    '춤곡 가운데 가장 느린 85~110 BPM입니다. 꾸준히 긁는 과차라카와 단순한 2박자 베이스, 아코디언이나 건반과 함께 따뜻하고 중음이 앞섭니다.',
  'genre.cumbia.pin.125': '따뜻한 2박자 베이스',
  'genre.cumbia.pin.125.why': '춤을 받치는 대역입니다.',
  'genre.cumbia.pin.315': '탁함 제거',
  'genre.cumbia.pin.315.why': '아코디언과 목소리를 위한 자리입니다.',
  'genre.cumbia.pin.12500': '긁는 소리는 날카롭게 하지 않음',
  'genre.cumbia.pin.12500.why': '그 맥박은 그대로 둡니다.',
  'genre.cumbia.stage.exciter':
    '베이스에는 따뜻함을, 고음에는 아무것도 더하지 않습니다.',
  'genre.cumbia.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.cumbia.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.cumbia.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.느린 릴리스로 개별 비트를 따라가는 것을 피합니다.',
  'genre.cumbia.off':
    'Bass Punch와 Bass Forge는 쓰지 않습니다. 긁는 소리와 베이스를 연주 그대로 둡니다.',
  'genre.bossaNova.hook': '나일론 기타와 절제된 목소리',
  'genre.bossaNova.story':
    '세기는 120~150 BPM, 느낌은 60~75입니다. 절제된 목소리 아래에 나일론 기타, 엄지로 치는 베이스, 브러시가 있습니다. 다이내믹 레인지 11~16으로 이 계열에서 가장 다이내믹한 음반에 속합니다.',
  'genre.bossaNova.pin.125': '나일론 기타의 따뜻함',
  'genre.bossaNova.pin.125.why': '기타 몸통의 울림입니다.',
  'genre.bossaNova.pin.800': '상자 소리 없이 부드럽게',
  'genre.bossaNova.pin.800.why': '조금 줄입니다.',
  'genre.bossaNova.pin.5000': '목소리에 약간의 공기감',
  'genre.bossaNova.pin.5000.why': '존재감을 은은하게.',
  'genre.bossaNova.stage.exciter':
    '기타에는 따뜻함을, 목소리에는 약간의 공기감을 더합니다.',
  'genre.bossaNova.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.bossaNova.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.bossaNova.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.느린 릴리스로 개별 비트를 따라가는 것을 피합니다.',
  'genre.bossaNova.off':
    'Bass Punch와 Bass Forge는 쓰지 않습니다. 압축하지도, 서브를 더하지도 않습니다.',
  'genre.samba.hook': '주고받는 수르두',
  'genre.samba.story':
    '2/4박자이며, 카리오카는 100~120 BPM, 엔헤두는 더 빠릅니다. 탐보링, 판데이루, 카이샤 아래에서 수르두가 둘째 박을 강조합니다. 원본의 다이내믹 레인지는 12였습니다.',
  'genre.samba.pin.80': '단단한 수르두',
  'genre.samba.pin.80.why': '울리게 하지 않고 단단하게 합니다.',
  'genre.samba.pin.315': '탁함 제거',
  'genre.samba.pin.315.why': '바테리아 안에 공간을 만듭니다.',
  'genre.samba.pin.5000': '탐보링과 판데이루',
  'genre.samba.pin.5000.why': '또렷하고 금속성입니다.',
  'genre.samba.stage.bassPunch': '수르두를 울리게 하지 않고 단단하게 합니다.',
  'genre.samba.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.samba.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.samba.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.',
  'genre.samba.off':
    '이미 밝은 고음에는 익사이터와 Bass Forge를 쓰지 않습니다.',
  'genre.flamenco.hook': '라스게아도, 팔마스, 발 구르기',
  'genre.flamenco.story':
    '자유로운 박자의 솔레아부터 195~240 BPM의 불레리아까지, 기타와 손뼉, 발 구르기가 곧 리듬입니다. 녹음의 다이내믹도 손꼽힐 만큼 커서, Paco de Lucía의 음반은 다이내믹 레인지가 13~17입니다.',
  'genre.flamenco.pin.50': '최소한의 저음',
  'genre.flamenco.pin.50.why': '기타, 카혼, 발소리뿐입니다.',
  'genre.flamenco.pin.2000': '기타의 어택',
  'genre.flamenco.pin.2000.why': '줄을 타악기처럼 치는 소리입니다.',
  'genre.flamenco.pin.12500': '고음을 누그러뜨림',
  'genre.flamenco.pin.12500.why': '이미 밝으므로 아무것도 더하지 않습니다.',
  'genre.flamenco.stage.exciter': '두께만 더하고, 고음은 절대 더하지 않습니다.',
  'genre.flamenco.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.flamenco.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.flamenco.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.느린 릴리스로 개별 비트를 따라가는 것을 피합니다.',
  'genre.flamenco.off':
    'Bass Punch와 Bass Forge는 쓰지 않습니다. 리듬을 압축하지 않습니다.',
  'genre.regionalMexican.hook': '튜바, 아코디언 및 트럼펫',
  'genre.regionalMexican.story':
    '반다의 튜바와 탐보라, 노르테뇨의 아코디언과 바호 섹스토, 마리아치의 기타론과 트럼펫이 폴카, 란체라, 손을 연주합니다. 밝고 크고 앞으로 나오며, 고전 음반의 다이내믹 레인지는 9~14입니다.',
  'genre.regionalMexican.pin.80': '튜바와 기타론',
  'genre.regionalMexican.pin.80.why': '무게감과 따뜻함입니다.',
  'genre.regionalMexican.pin.1250': '목소리를 앞으로',
  'genre.regionalMexican.pin.1250.why': '힘 있게, 맨 앞에 둡니다.',
  'genre.regionalMexican.pin.3150': '트럼펫과 아코디언 다스리기',
  'genre.regionalMexican.pin.3150.why': '줄이기만 하고 올리지는 않습니다.',
  'genre.regionalMexican.pin.12500': '금관의 고음을 누그러뜨림',
  'genre.regionalMexican.pin.12500.why': '이미 충분히 큽니다.',
  'genre.regionalMexican.stage.bassPunch':
    '탐보라의 펀치를 단단하게 유지합니다.',
  'genre.regionalMexican.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.regionalMexican.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.regionalMexican.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.',
  'genre.regionalMexican.off':
    '익사이터는 준비해 두되 꺼 놓습니다. 금관, 아코디언, 바이올린은 이미 밝습니다.',
  'genre.corridos.hook': '튜바 위의 스틸 레킨토',
  'genre.corridos.story':
    '3/4박자나 6/8박자에서 105 BPM 정도로 느껴집니다. 튜바 위에 스틸 현 레킨토가 있고, 툼바도에서는 808이 튜바를 겹쳐 연주합니다.',
  'genre.corridos.pin.80': '튜바의 따뜻함, 808은 모노로',
  'genre.corridos.pin.80.why': '저음을 가운데로 모읍니다.',
  'genre.corridos.pin.315': '탁함 제거',
  'genre.corridos.pin.315.why': '레킨토를 위한 공간입니다.',
  'genre.corridos.pin.12500': '스틸 레킨토는 밝게 하지 않음',
  'genre.corridos.pin.12500.why': '이미 또렷합니다.',
  'genre.corridos.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.corridos.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.corridos.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.',
  'genre.corridos.off':
    'Bass Forge는 준비해 두되 꺼 놓습니다. 808에 이미 서브가 있습니다.',
} satisfies Partial<Dictionary>;

export default genreLatin;
