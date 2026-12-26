/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const genreRock = {
  'genre.rock.hook': '킥과 스네어는 온전하게, 기타는 원래 패닝대로',
  'genre.rock.story':
    '백비트 위의 기타 밴드, 110~140 BPM. 기타는 좌우 끝에 겹쳐 녹음되고 목소리는 가운데에 있습니다. 디스토션이 이미 기타의 배음을 만들므로, 재생할 때 필요한 것은 온전한 킥과 스네어, 그리고 서로 상쇄되지 않는 저음입니다.',
  'genre.rock.pin.80': '킥과 베이스 기타',
  'genre.rock.pin.80.why': '백비트의 무게감입니다.',
  'genre.rock.pin.315': '기타가 탁해지는 곳',
  'genre.rock.pin.315.why': '디스토션 기타의 벽이 여기에 쌓이므로 낮춥니다.',
  'genre.rock.pin.3150': '기타의 날카로운 맛',
  'genre.rock.pin.3150.why': '피크 어택과 윤곽을 조금 앞으로 냅니다.',
  'genre.rock.pin.12500': '심벌즈는 그대로',
  'genre.rock.pin.12500.why': '디스토션이 이미 고음을 채우고 있습니다.',
  'genre.rock.stage.bassPunch':
    '킥의 타격은 그대로 두고, 베이스 기타 아래로 이어지는 여운을 줄입니다.',
  'genre.rock.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.rock.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.rock.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.',
  'genre.rock.off':
    '익사이터와 Bass Forge는 준비해 두되 꺼 놓습니다. 디스토션 기타는 스스로 배음을 만들고, 베이스 기타에는 진짜 저음이 있습니다.',
  'genre.popRock.hook': '목소리를 앞세운 록 밴드',
  'genre.popRock.story':
    '비틀스 이후 라디오를 위해 만든 록입니다. 피아노, 어쿠스틱 기타, 클린 일렉트릭 기타 아래에 라이브 드럼과 베이스 기타가 있고, 보컬과 훅이 맨 앞에 나옵니다. Fleetwood Mac은 이것을 앨범의 음악으로, Coldplay, The Killers, Maroon 5, Imagine Dragons는 아레나의 음악으로 만들었습니다. 요즘 CD는 팝만큼 매끈하게 다듬어져 다이내믹 레인지가 4~7이고, 이미 밝습니다.',
  'genre.popRock.pin.32': '808이 아니라 베이스 기타',
  'genre.popRock.pin.32.why': '실제 악기 아래에 없는 서브를 만들지 않습니다.',
  'genre.popRock.pin.80': '킥과 베이스 기타',
  'genre.popRock.pin.80.why': '밴드를 떠받치는 음입니다.',
  'genre.popRock.pin.315': 'Rock보다 가벼운 정리',
  'genre.popRock.pin.315.why':
    '피아노와 클린 기타는 디스토션의 벽처럼 탁해지지 않습니다.',
  'genre.popRock.pin.3150': '목소리와 훅',
  'genre.popRock.pin.3150.why': '노래의 중심을 앞으로 냅니다.',
  'genre.popRock.stage.bassPunch':
    '킥의 타격은 그대로 두고, 움직이는 베이스 라인 아래의 여운을 줄입니다.',
  'genre.popRock.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.popRock.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.popRock.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.',
  'genre.popRock.off':
    '이미 밝은 목소리에는 익사이터를 쓰지 않고, 실제 베이스 기타 아래에는 Bass Forge를 쓰지 않습니다.',
  'genre.classicRock.hook': '클릭 없이 연주한, 숨 쉴 여유가 있는 소리',
  'genre.classicRock.story':
    '한 방에 모인 밴드가 110~140 BPM으로 클릭 없이 연주해 테이프에 녹음했습니다. 60년대 믹스는 좌우로 극단적으로, 70년대는 더 자연스럽게 패닝했습니다. 원래 CD는 −18 ~ −13 LUFS에 다이내믹 레인지가 11~14였지만, 리마스터 대부분이 이를 없앴습니다.',
  'genre.classicRock.pin.32': '테이프에 없던 서브는 넣지 않음',
  'genre.classicRock.pin.32.why':
    '낮은 채로 둡니다. 이 음반들은 원래 그 대역을 쓰지 않았습니다.',
  'genre.classicRock.pin.125': '테이프처럼 따뜻한 베이스',
  'genre.classicRock.pin.125.why': '오리지널 음반의 둥근 저음입니다.',
  'genre.classicRock.pin.3150': '부드러운 고음',
  'genre.classicRock.pin.3150.why': '원래 음반의 소리처럼 누그러뜨립니다.',
  'genre.classicRock.stage.exciter':
    '중저음에 약간의 따뜻함, 곧 테이프 소리만 더하고 고음에는 아무것도 더하지 않습니다.',
  'genre.classicRock.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.classicRock.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.classicRock.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.느린 릴리스로 개별 비트를 따라가는 것을 피합니다.',
  'genre.classicRock.off':
    'Bass Punch와 Bass Forge는 쓰지 않습니다. 공간감 있는 킥과 테이프처럼 따뜻한 베이스를 녹음 그대로 둡니다.',
  'genre.alternativeRock.hook': '한 곡 안의 큰 소리와 작은 소리',
  'genre.alternativeRock.story':
    '90~150 BPM에서 벌스와 코러스의 대비가 곧 형식입니다. 오버드라이브 베이스, 그리고 좌우 끝으로 패닝된 퍼즈 기타가 특징입니다. 90년대 후반 마스터는 역사상 클리핑이 가장 심한 축에 들며, 다이내믹 레인지가 4입니다.',
  'genre.alternativeRock.pin.125': '오버드라이브 베이스의 무게',
  'genre.alternativeRock.pin.125.why': '퍼즈 아래를 받치는 몸체입니다.',
  'genre.alternativeRock.pin.500': '퍼즈의 탁함 제거',
  'genre.alternativeRock.pin.500.why': '기타들이 서로 뭉치지 않도록 비웁니다.',
  'genre.alternativeRock.pin.3150': '기타의 윤곽',
  'genre.alternativeRock.pin.3150.why': '퍼즈가 뚫고 나오는 대역입니다.',
  'genre.alternativeRock.pin.8000': '고음을 살짝 줄임',
  'genre.alternativeRock.pin.8000.why':
    '클리핑된 90년대 마스터의 거친 느낌을 누그러뜨립니다.',
  'genre.alternativeRock.stage.bassPunch':
    '킥의 타격은 그대로, 여운은 짧게 합니다.',
  'genre.alternativeRock.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.alternativeRock.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.alternativeRock.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.',
  'genre.alternativeRock.off':
    '익사이터와 Bass Forge는 쓰지 않습니다. 퍼즈가 스스로 배음을 만듭니다.',
  'genre.indieRock.hook': '방 안의 라이브 드럼, 따뜻하고 어둡게',
  'genre.indieRock.story':
    '방에서 100~140 BPM으로 라이브 녹음한 밴드이며, 테이프를 거치는 경우가 많고, 따뜻하고 일부러 어둡습니다. 방의 울림이 곧 음반입니다.',
  'genre.indieRock.pin.50': '저음을 부풀리지 않음',
  'genre.indieRock.pin.50.why':
    '눌러 둡니다. 방의 드럼은 이미 충분히 묵직합니다.',
  'genre.indieRock.pin.1250': '방 안의 기타와 목소리',
  'genre.indieRock.pin.1250.why': '밴드가 밴드답게 들리는 대역입니다.',
  'genre.indieRock.pin.8000': '녹음된 그대로 따뜻하고 어둡게',
  'genre.indieRock.pin.8000.why': '고음은 부드럽게 둡니다.',
  'genre.indieRock.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.indieRock.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.indieRock.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.',
  'genre.indieRock.off':
    '익사이터, Bass Punch, Bass Forge는 쓰지 않습니다. 드럼을 다듬거나 방의 울림에 색을 입히지 않습니다.',
  'genre.progressiveRock.hook': '거의 정적에서 쌓아 올리는 긴 곡',
  'genre.progressiveRock.story':
    '변박과 변하는 템포, 선율적인 베이스와 Moog의 저음, 세밀한 패닝과 전 대역 녹음이 특징입니다. 음반의 다이내믹 레인지는 10~14입니다.',
  'genre.progressiveRock.pin.125': 'Moog와 베이스의 저음',
  'genre.progressiveRock.pin.125.why': '길게 쌓아 올리는 전개의 토대입니다.',
  'genre.progressiveRock.pin.800': '디테일을 위한 중음의 여유',
  'genre.progressiveRock.pin.800.why': '레이어가 뭉치지 않도록 조금 줄입니다.',
  'genre.progressiveRock.pin.12500': '전 대역 하이파이의 고음',
  'genre.progressiveRock.pin.12500.why': '이 음반들이 담고 있는 공기감입니다.',
  'genre.progressiveRock.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.progressiveRock.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.progressiveRock.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.느린 릴리스로 개별 비트를 따라가는 것을 피합니다.',
  'genre.progressiveRock.off':
    '익사이터, Bass Punch, Bass Forge는 쓰지 않습니다. 조용한 부분을 빠르게 끌어올리는 처리가 없습니다.',
  'genre.hardRock.hook': '울림이 살아 있는 방의 큰 킥',
  'genre.hardRock.story':
    '90~145 BPM의 부기와 셔플. 공간감 있는 강한 킥과 백비트, 좌우로 패닝된 기타의 진공관 크런치가 특징입니다. 고전 음반의 다이내믹 레인지는 13이었고, 요즘 음반은 훨씬 큽니다.',
  'genre.hardRock.pin.80': '큰 킥',
  'genre.hardRock.pin.80.why': '그 무게감을 유지합니다.',
  'genre.hardRock.pin.315': '중저음을 조임',
  'genre.hardRock.pin.315.why': '이 장르가 믹싱되는 방식대로입니다.',
  'genre.hardRock.pin.3150': '진공관 크런치',
  'genre.hardRock.pin.3150.why': '기타가 날카롭게 파고드는 대역입니다.',
  'genre.hardRock.pin.12500': '지글거림 완화',
  'genre.hardRock.pin.12500.why': '오버드라이브의 고음은 올리지 않습니다.',
  'genre.hardRock.stage.bassPunch':
    '킥의 타격은 그대로, 여운은 조금 짧게 합니다.',
  'genre.hardRock.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.hardRock.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.hardRock.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.',
  'genre.hardRock.off':
    '익사이터와 Bass Forge는 쓰지 않습니다. 진공관 크런치만으로 배음이 충분합니다.',
  'genre.metal.hook': '더블 킥의 한 타 한 타를 또렷하게',
  'genre.metal.story':
    '최대 220 BPM의 더블 킥을 한 타씩 또렷이 들려주어야 하고, 다운 튜닝한 기타가 저음을 맡습니다. 가장 큰 소리의 장르로, 중앙값이 −8.4 LUFS입니다. 타격을 또렷하게 하는 딸깍 소리는 4~8 kHz에, 무게감은 60~110 Hz에 있습니다.',
  'genre.metal.pin.32': '75 Hz 아래는 올리지 않음',
  'genre.metal.pin.32.why':
    '저음은 기타의 몫입니다. 더 올리면 킥이 뭉개집니다.',
  'genre.metal.pin.80': '킥의 무게감은 그대로',
  'genre.metal.pin.80.why':
    '이 대역을 올리는 밴드는 75 Hz 아래까지 모두 함께 올립니다.',
  'genre.metal.pin.315': '다운 튜닝 기타의 탁함 제거',
  'genre.metal.pin.315.why':
    '저중역을 절제해 줄여 기타의 두께를 비우지 않고 밀도 높은 리프를 선명하게 유지합니다.',
  'genre.metal.pin.3150': '타격을 또렷하게 하는 딸깍 소리',
  'genre.metal.pin.3150.why': '더블 킥이 한 타씩 나뉘어 들리는 이유입니다.',
  'genre.metal.stage.bassPunch':
    '어택을 세게 하는 대신 여운을 줄여, 연타가 뭉치지 않게 합니다.',
  'genre.metal.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.metal.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.metal.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.',
  'genre.metal.off':
    '익사이터는 준비해 두되 꺼 놓습니다. 배음을 더하면 지글거리는 대역에 쌓입니다. 다운 튜닝 기타 아래에는 Bass Forge를 쓰지 않습니다.',
  'genre.punk.hook': '건조하고, 중음이 두껍고, 빠르게',
  'genre.punk.story':
    '날것 그대로의 버즈소 기타 아래에서 루트음 베이스와 묵직하고 건조한 드럼이 150~200 BPM으로 달립니다(Ramones는 약 170). 70년대 원본의 다이내믹 레인지는 12~13이었습니다.',
  'genre.punk.pin.32': '서브 없음',
  'genre.punk.pin.32.why': '펑크는 원래 그 대역을 쓰지 않습니다.',
  'genre.punk.pin.1250': '버즈소 기타의 중음',
  'genre.punk.pin.1250.why': '기타의 중심이 있는 대역입니다.',
  'genre.punk.pin.5000': '공기감 없이 건조하게',
  'genre.punk.pin.5000.why':
    '낮춥니다. 밴드가 연주한 것보다 밝게 하지 않습니다.',
  'genre.punk.stage.bassPunch': '킥만 조입니다.',
  'genre.punk.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.punk.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.punk.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.',
  'genre.punk.off':
    '익사이터와 Bass Forge는 쓰지 않습니다. 거친 날것이 곧 이 소리입니다.',
  'genre.popPunk.hook': '단단하고 딸깍이는 킥과 윤기 나는 기타',
  'genre.popPunk.story':
    '150~185 BPM으로 빠르며, 피크로 치는 베이스와 좌우 끝의 기타가 밝고 공격적입니다. 마스터는 −7 ~ −5 LUFS에서 다이내믹 레인지 4~6으로 짓눌려 있습니다.',
  'genre.popPunk.pin.125': '피크 베이스의 펀치',
  'genre.popPunk.pin.125.why': '파워 코드 아래의 음입니다.',
  'genre.popPunk.pin.500': '중저음을 조임',
  'genre.popPunk.pin.500.why': '기타의 벽을 맑게 유지합니다.',
  'genre.popPunk.pin.3150': '윤곽은 조금만',
  'genre.popPunk.pin.3150.why': '이미 밝고 짓눌린 마스터입니다.',
  'genre.popPunk.stage.bassPunch':
    '킥을 더 단단하게 하되, 더 깊게 하지는 않습니다.',
  'genre.popPunk.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.popPunk.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.popPunk.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.',
  'genre.popPunk.off':
    '이렇게 밝고 큰 마스터에는 익사이터와 Bass Forge를 쓰지 않습니다.',
  'genre.grunge.hook': '질척하고, 조용하다가 커지고, 일부러 어둡게',
  'genre.grunge.story':
    '75~140 BPM의 다운 튜닝 디스토션 기타와 공간감 있는 큰 킥, 조용한 벌스에서 시끄러운 코러스로 이어집니다. 두꺼운 중음과 깎인 고음이 특징이며, 다이내믹 레인지는 원본이 12, 리마스터가 7이었습니다.',
  'genre.grunge.pin.125': '질척한 저음',
  'genre.grunge.pin.125.why': '다운 튜닝의 무게를 유지합니다.',
  'genre.grunge.pin.2000': '윤곽이 부드러운 기타',
  'genre.grunge.pin.2000.why':
    '디스토션이 거칠지 않고 두껍게 들리도록 누그러뜨립니다.',
  'genre.grunge.pin.12500': '깎인 고음',
  'genre.grunge.pin.12500.why': '더 낮춥니다. 어두움이 곧 이 음반입니다.',
  'genre.grunge.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.grunge.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.grunge.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.느린 릴리스로 개별 비트를 따라가는 것을 피합니다.',
  'genre.grunge.off':
    '익사이터, Bass Punch, Bass Forge는 쓰지 않습니다. 아무것도 밝게 만들지 않습니다.',
} satisfies Partial<Dictionary>;

export default genreRock;
