/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const genreCountry = {
  'genre.country.hook': '가사가 먼저',
  'genre.country.story':
    '70~130 BPM의 투스텝, 셔플, 왈츠. 어쿠스틱 킥과 일렉트릭 베이스가 있고, 목소리는 가운데, 가사는 맨 앞입니다. 전통적인 음반은 자연스럽고 깨끗하며, 마스터링 자료는 거기에 약간의 배음을 더하라고 권합니다.',
  'genre.country.pin.125': '저음을 부풀리지 않음',
  'genre.country.pin.125.why':
    '거의 건드리지 않습니다. 컨트리는 저음에 기대는 음악이 아닙니다.',
  'genre.country.pin.500': '목소리의 상자 소리 제거',
  'genre.country.pin.500.why': '가수가 갇힌 듯하지 않고 가까이 들리게 합니다.',
  'genre.country.pin.3150': '또렷한 가사',
  'genre.country.pin.3150.why': '자음의 존재감입니다.',
  'genre.country.stage.exciter':
    '자음의 존재감과, 한 옥타브 위 현의 공기감을 모두 가볍게 더합니다.',
  'genre.country.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.country.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.country.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.',
  'genre.country.off':
    'Bass Punch와 Bass Forge는 쓰지 않습니다. 킥과 베이스를 연주 그대로 둡니다.',
  'genre.modernCountry.hook': '스틸 기타가 있는 팝 프로덕션',
  'genre.modernCountry.story':
    '75~125 BPM, 매끈하고 밝습니다. 808 스타일 킥이 서브를 채우고, 목소리는 가운데, 고음이 양옆을 넓힙니다. 마스터의 다이내믹 레인지는 5~6입니다.',
  'genre.modernCountry.pin.125': '808 스타일의 킥',
  'genre.modernCountry.pin.125.why': '요즘 컨트리의 저음이 있는 대역입니다.',
  'genre.modernCountry.pin.500': '중저음 정리',
  'genre.modernCountry.pin.500.why': '목소리와 스틸 기타를 위한 자리입니다.',
  'genre.modernCountry.pin.3150': '목소리의 존재감',
  'genre.modernCountry.pin.3150.why': '거칠어지지 않는 선에서 조금 올립니다.',
  'genre.modernCountry.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.modernCountry.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.modernCountry.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.',
  'genre.modernCountry.off':
    '새로 만드는 소리가 없습니다. 808이 이미 서브를 채우고 있어 익사이터, Bass Punch, Bass Forge를 쓰지 않습니다.',
  'genre.americana.hook': '한 방에 모인 밴드, 다이내믹 그대로',
  'genre.americana.story':
    '60~130 BPM의 루츠 음악. 가볍게 치거나 브러시로 치는 드럼, 업라이트나 일렉트릭 베이스, 함께 녹음한 밴드가 특징이며 테이프를 쓰는 경우도 많습니다. 음반의 다이내믹 레인지는 7~12입니다.',
  'genre.americana.pin.125': '따뜻한 업라이트 베이스',
  'genre.americana.pin.125.why': '방에 모인 밴드의 둥근 저음입니다.',
  'genre.americana.pin.800': '좁은 방의 상자 소리 제거',
  'genre.americana.pin.800.why': '공간이 트인 듯 들리게 합니다.',
  'genre.americana.pin.3150': '목소리',
  'genre.americana.pin.3150.why': '조금 앞으로.',
  'genre.americana.stage.exciter':
    '따뜻함, 그리고 현 위에 약간의 공기감을 더합니다.',
  'genre.americana.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.americana.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.americana.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.느린 릴리스로 개별 비트를 따라가는 것을 피합니다.',
  'genre.americana.off':
    'Bass Punch와 Bass Forge는 쓰지 않습니다. 브러시 드럼이나 업라이트 베이스의 모양을 바꾸지 않습니다.',
  'genre.bluegrass.hook': '드럼 없이, 피킹이 곧 리듬',
  'genre.bluegrass.story':
    '밴조, 만돌린, 피들, 기타, 업라이트 베이스가 50 BPM 안팎의 발라드부터 130을 넘는 브레이크다운까지 연주합니다. 드럼은 전혀 없습니다. 업라이트 베이스가 저음 전체를 맡고, 피크 어택이 비트입니다.',
  'genre.bluegrass.pin.80': '저음은 업라이트 베이스가 전부',
  'genre.bluegrass.pin.80.why': '그 아래에는 아무것도 더하지 않습니다.',
  'genre.bluegrass.pin.5000': '밴조와 만돌린의 반짝임',
  'genre.bluegrass.pin.5000.why': '피킹이 빛나는 대역입니다.',
  'genre.bluegrass.pin.12500': '현의 공기감',
  'genre.bluegrass.pin.12500.why': '밴드를 둘러싼 공간입니다.',
  'genre.bluegrass.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.bluegrass.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.bluegrass.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.느린 릴리스로 개별 비트를 따라가는 것을 피합니다.',
  'genre.bluegrass.off':
    'Bass Punch와 Bass Forge는 쓰지 않습니다. 다듬을 킥도, 만들어 낼 서브도 없습니다.',
  'genre.folk.hook': '최소한으로, 자연스럽게',
  'genre.folk.story':
    '자연스러운 방에서 60~130 BPM으로, 자주 루바토로 연주하는 목소리와 기타입니다. 포크 마스터링은 0.5 dB 단위로 움직이고 배음을 1~2% 더하는데, 이 프리셋도 똑같이 합니다.',
  'genre.folk.pin.200': '기타의 두께',
  'genre.folk.pin.200.why': '향판의 따뜻함입니다.',
  'genre.folk.pin.3150': '은은한 존재감',
  'genre.folk.pin.3150.why': '목소리를 조금 더 가까이.',
  'genre.folk.pin.12500': '공기감',
  'genre.folk.pin.12500.why': '7 kHz 위에 가볍게.',
  'genre.folk.stage.exciter':
    '2 kHz 부근에 은은한 존재감, 7 kHz 위에 공기감, 그리고 포크 마스터링에서 쓰는 소량의 배음을 더합니다.',
  'genre.folk.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.folk.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.folk.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.느린 릴리스로 개별 비트를 따라가는 것을 피합니다.',
  'genre.folk.off':
    'Bass Punch와 Bass Forge는 쓰지 않습니다. 목소리와 기타뿐인 음악의 저음을 부풀리지 않습니다.',
  'genre.acoustic.hook': '기타의 몸통과 현',
  'genre.acoustic.story':
    '킥 없이 60~130 BPM으로, 스테레오 마이크 한 쌍으로 녹음한 어쿠스틱 기타입니다. 벙벙한 저음을 다스리고, 스틸 현의 4~6 kHz 날카로움을 누그러뜨리고, 10 kHz 위에 공기감을 더하면 좋습니다.',
  'genre.acoustic.pin.32': '벙벙한 저음 완화',
  'genre.acoustic.pin.32.why': '가까운 마이크 때문에 생기는 낮은 울림입니다.',
  'genre.acoustic.pin.5000': '스틸 현의 날카로움 다스리기',
  'genre.acoustic.pin.5000.why': '귀를 피로하게 하는 바로 그 대역입니다.',
  'genre.acoustic.pin.12500': '고음의 공기감',
  'genre.acoustic.pin.12500.why': '10 kHz 위, 현이 반짝이는 대역입니다.',
  'genre.acoustic.stage.exciter':
    '향판의 두께와 10 kHz 위의 공기감을 더합니다.',
  'genre.acoustic.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.acoustic.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.acoustic.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.느린 릴리스로 개별 비트를 따라가는 것을 피합니다.',
  'genre.acoustic.off':
    'Bass Punch 프로필은 준비해 두되 꺼 놓습니다. 기타에는 다듬을 킥이 없습니다.',
  'genre.singerSongwriter.hook': '목소리와 악기 하나, 가깝게',
  'genre.singerSongwriter.story':
    '기타나 피아노 위의 목소리, 60~120 BPM, 자주 루바토로, 가운데에 가깝게 들립니다. 음반은 중앙값 −10.6 LUFS로 대부분보다 조용합니다. 친밀함과 다이내믹이 전부입니다.',
  'genre.singerSongwriter.pin.80': '저음을 부풀리지 않음',
  'genre.singerSongwriter.pin.80.why':
    '목소리와 기타 아래에서 낮게 유지합니다.',
  'genre.singerSongwriter.pin.2000': '가깝고 또렷한 목소리',
  'genre.singerSongwriter.pin.2000.why': '가사가 들리는 대역입니다.',
  'genre.singerSongwriter.pin.12500': '은은한 공기감',
  'genre.singerSongwriter.pin.12500.why': '목소리 위에 살짝.',
  'genre.singerSongwriter.stage.exciter':
    '두께만 더하고, 치찰음에는 배음을 더하지 않습니다.',
  'genre.singerSongwriter.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.singerSongwriter.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.singerSongwriter.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.느린 릴리스로 개별 비트를 따라가는 것을 피합니다.',
  'genre.singerSongwriter.off':
    'Bass Punch와 Bass Forge는 쓰지 않습니다. 목소리와 악기 하나의 자리를 비집고 들어가지 않습니다.',
} satisfies Partial<Dictionary>;

export default genreCountry;
