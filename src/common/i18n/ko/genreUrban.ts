/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const genreUrban = {
  'genre.hiphop.hook': '붐뱁: 강한 킥, 맨 위의 목소리',
  'genre.hiphop.story':
    '붐뱁은 85~95 BPM으로 스윙하며, 짧고 강한 샘플 킥 위에 목소리가 놓입니다. 믹스는 차트에서 가장 좁습니다. 옛 음반은 50 Hz 아래가 얇고, 샘플과 바이닐, 808은 이미 포화되어 있습니다.',
  'genre.hiphop.pin.50': '옛 음반을 위한 서브',
  'genre.hiphop.pin.50.why': '붐뱁이 얇았던 대역을 올립니다.',
  'genre.hiphop.pin.500': '베이스와 목소리 사이의 탁함',
  'genre.hiphop.pin.500.why': '랩이 맨 위에 놓이도록 비웁니다.',
  'genre.hiphop.pin.12500': '먼지 낀 듯한 고음',
  'genre.hiphop.pin.12500.why': '샘플링한 음반으로 만든 비트의 소리입니다.',
  'genre.hiphop.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.hiphop.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.hiphop.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.',
  'genre.hiphop.off':
    '익사이터, Bass Forge, Bass Punch는 준비해 두되 꺼 놓습니다. 샘플이 이미 포화되어 있고, Bass Forge는 베이스 음에 새로운 소리를 16%나 더했습니다.',
  'genre.rap.hook': '목소리가 곧 음악',
  'genre.rap.story':
    '템포는 85 BPM의 붐뱁부터 140 BPM의 드릴까지 비트를 따르지만, 음반의 주인공은 가운데에서 건조하고 또렷하게 들리는 목소리입니다.',
  'genre.rap.pin.50': '목소리 아래에 머무는 베이스',
  'genre.rap.pin.50.why': '가사를 가리지 않는 무게감입니다.',
  'genre.rap.pin.200': '목소리의 가슴 울림 정리',
  'genre.rap.pin.200.why': '베이스가 랩을 흐리게 하는 대역입니다.',
  'genre.rap.pin.2000': '자음',
  'genre.rap.pin.2000.why': '또렷함을 조금 앞으로.',
  'genre.rap.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.rap.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.rap.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.',
  'genre.rap.off':
    'Bass Forge는 준비해 두되 꺼 놓습니다. 베이스의 배음이 목소리의 가슴 울림에 겹칩니다.',
  'genre.trap.hook': '휴대폰에서도 들리는 긴 808',
  'genre.trap.story':
    '세기는 140 BPM, 느낌은 70입니다. 30~60 Hz의 긴 808에 일부러 디스토션을 걸고, 하이햇은 셋잇단으로 굴립니다. 120 Hz 아래는 모두 모노입니다.',
  'genre.trap.pin.50': '808은 그대로',
  'genre.trap.pin.50.why':
    '전 대역 스피커에서는 절대 올리지 않습니다. 이미 음반에서 가장 큰 소리입니다.',
  'genre.trap.pin.315': '가벼운 중저음',
  'genre.trap.pin.315.why': '트랩이 믹싱되는 방식대로입니다.',
  'genre.trap.pin.8000': '또렷한 하이햇',
  'genre.trap.pin.8000.why': '롤이 선명하게 들립니다.',
  'genre.trap.stage.bassForge':
    '808의 배음(40 Hz 음이라면 80, 120, 160 Hz)을 더해 작은 스피커로도 들리게 합니다. 아래 옥타브는 더하지 않습니다.',
  'genre.trap.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.trap.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.trap.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.',
  'genre.trap.off':
    '익사이터와 Bass Punch는 쓰지 않습니다. 808에 이미 디스토션이 걸려 있습니다.',
  'genre.rnb.hook': '둥근 저음 위의 매끄러운 고음',
  'genre.rnb.story':
    '60~100 BPM으로 느껴집니다. 808이나 신스 베이스와 함께하는 부드럽고 둥근 킥, 그리고 가운데에 가까이 있는 친밀한 보컬을 겹겹의 코러스와 패드가 감쌉니다.',
  'genre.rnb.pin.50': '둥근 저음',
  'genre.rnb.pin.50.why': '벙벙하지 않고 따뜻하게.',
  'genre.rnb.pin.1250': '콧소리 없이 부드럽게',
  'genre.rnb.pin.1250.why': '목소리가 매끄럽게 들리도록 누그러뜨립니다.',
  'genre.rnb.pin.12500': '매끄러운 고음',
  'genre.rnb.pin.12500.why': '목소리 위의 공기감입니다.',
  'genre.rnb.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.rnb.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.rnb.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.',
  'genre.rnb.off':
    '익사이터는 준비해 두되 꺼 놓습니다. 이런 보컬에서는 배음이 숨소리에 얹힙니다.',
  'genre.soul.hook': '테이프, 진공관, 라이브 밴드',
  'genre.soul.story':
    '60~72 BPM의 발라드와 88~110의 미드템포. 선율적인 일렉트릭 베이스와 먹먹한 킥을 밴드가 함께 테이프에 녹음했습니다. 60년대 스테레오 믹스는 좌우로 극단적으로 패닝했고, 원본은 −12 ~ −16 LUFS였습니다.',
  'genre.soul.pin.32': '테이프에 없는 저음은 그대로',
  'genre.soul.pin.32.why':
    '테이프 시대의 음반은 50 Hz 아래에 거의 아무것도 없습니다.',
  'genre.soul.pin.80': '선율적인 베이스의 따뜻함',
  'genre.soul.pin.80.why': '노래를 이끄는 라인입니다.',
  'genre.soul.pin.5000': '공기감은 더하지 않음',
  'genre.soul.pin.5000.why':
    '낮춥니다. 공기감을 더하면 테이프 히스가 커집니다.',
  'genre.soul.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.soul.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.soul.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.느린 릴리스로 개별 비트를 따라가는 것을 피합니다.',
  'genre.soul.off':
    '익사이터는 준비해 두되 꺼 놓습니다. 테이프와 진공관이 곧 이 소리이며, 익사이터는 그 히스를 키웁니다.',
  'genre.neoSoul.hook': '살짝 뒤로 처지는 라이브 그루브',
  'genre.neoSoul.story':
    '60~85 BPM으로 느껴집니다. 비트보다 살짝 뒤로 처지는 고스트 노트의 그루브에 라이브 베이스와 로즈가 함께합니다. 일부러 따뜻하고, 어둡고, 빈티지하게 만든 소리입니다.',
  'genre.neoSoul.pin.125': '따뜻하고 둥글게',
  'genre.neoSoul.pin.125.why': '라이브 베이스와 로즈입니다.',
  'genre.neoSoul.pin.1250': '어둡고 매끄럽게',
  'genre.neoSoul.pin.1250.why': '아무것도 튀지 않도록 누그러뜨립니다.',
  'genre.neoSoul.pin.12500': '반짝임은 더하지 않음',
  'genre.neoSoul.pin.12500.why': '따뜻함과 어두움이 목표입니다.',
  'genre.neoSoul.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.neoSoul.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.neoSoul.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.느린 릴리스로 개별 비트를 따라가는 것을 피합니다.',
  'genre.neoSoul.off':
    '익사이터는 준비해 두되 꺼 놓습니다. 쓰지 않아야 따뜻하고 어두운 소리가 유지됩니다.',
  'genre.funk.hook': '베이스가 주인공, 첫 박이 전부',
  'genre.funk.story':
    '100~125 BPM의 고른 16분음표. 먹먹한 킥과 단단한 스네어 위에 슬랩 베이스와 고스트 노트가 있습니다. 건조하고 힘 있으며 중음이 앞섭니다. 70년대 마스터는 −12 ~ −16 LUFS였습니다.',
  'genre.funk.pin.80': '단단한 저음 베이스',
  'genre.funk.pin.80.why': '음이 뭉개지지 않는 무게감입니다.',
  'genre.funk.pin.500': '또렷한 연주를 위한 자리',
  'genre.funk.pin.500.why': '슬랩과 고스트 노트가 하나하나 들립니다.',
  'genre.funk.pin.2000': '슬랩과 기타 스크래치',
  'genre.funk.pin.2000.why': '타악기 같은 날카로움을 앞으로 냅니다.',
  'genre.funk.pin.12500': '테이프다운 고음, 부풀리지 않게',
  'genre.funk.pin.12500.why': '누그러뜨리되, 밝게 하지는 않습니다.',
  'genre.funk.stage.bassPunch':
    '연주를 뭉개는 울림 없이 저음을 단단하게 합니다.',
  'genre.funk.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.funk.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.funk.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.',
  'genre.funk.off':
    '익사이터와 Bass Forge는 쓰지 않습니다. 건조하고 중음이 앞선 것이 곧 이 소리입니다.',
  'genre.disco.hook': '현악의 벽 아래, 포 온 더 플로어',
  'genre.disco.story':
    '약 122 BPM의 포 온 더 플로어. 오픈 하이햇과 옥타브 베이스 라인 위로 현악, 관악, 코러스가 넓은 벽을 이룹니다. 원본은 −12 ~ −16 LUFS로 마스터링되었습니다.',
  'genre.disco.pin.80': '킥의 무게감',
  'genre.disco.pin.80.why': '매 박자의 킥입니다.',
  'genre.disco.pin.800': '현악 아래의 공간',
  'genre.disco.pin.800.why': '중음을 조금 줄여 소리의 벽에 숨통을 틔웁니다.',
  'genre.disco.pin.8000': '오픈 하이햇과 반짝임',
  'genre.disco.pin.8000.why': '그 시대의 반짝임입니다.',
  'genre.disco.stage.bassPunch':
    '킥에 무게를 조금 더하고, 여운은 다음 박자 전에 끝나게 합니다.',
  'genre.disco.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.disco.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.disco.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.',
  'genre.disco.off':
    '익사이터와 Bass Forge는 쓰지 않습니다. 켜면 하이햇과 현악이 날카롭고 얇아집니다.',
} satisfies Partial<Dictionary>;

export default genreUrban;
