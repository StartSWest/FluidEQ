/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const genreElectronic = {
  'genre.electronic.hook': '전자 음악 전체의 중앙값',
  'genre.electronic.story':
    '전자 음악은 70~175 BPM에 걸쳐 있습니다. 하우스는 약 125, 테크노 133, 트랜스 138, 드럼 앤 베이스 174입니다. 서브가 에너지의 3분의 1에서 절반을 차지하고, 클럽 시스템에 맞춰 저음은 모노이며, 마스터는 −9.3 LUFS 부근에 피크가 풀 스케일을 넘는 경우가 많습니다.',
  'genre.electronic.pin.50': '서브',
  'genre.electronic.pin.50.why': '음악의 3분의 1 이상이 여기에 있습니다.',
  'genre.electronic.pin.315': '킥을 위해 탁함 제거',
  'genre.electronic.pin.315.why': '킥이 힘 있게 치고 나올 자리입니다.',
  'genre.electronic.pin.8000': '하이햇과 공기감',
  'genre.electronic.pin.8000.why': '밝은 믹스의 고음입니다.',
  'genre.electronic.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.electronic.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.electronic.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.',
  'genre.electronic.off':
    '익사이터, Bass Forge, Bass Punch는 준비해 두되 꺼 놓습니다. 익사이터를 쓰면 이 고음이 금방 거칠어지고, 서브 아래에는 새로 만들 저음이 필요 없습니다.',
  'genre.edm.hook': '빅 룸: 킥이 곧 베이스',
  'genre.edm.story':
    '126~132 BPM의 빅 룸. 드롭에서는 킥이 곧 베이스이고, 슈퍼소는 이미 넓게 펼쳐져 있으며, 마스터는 다이내믹 레인지 3~6으로 클리핑되어 있습니다.',
  'genre.edm.pin.80': '킥이 곧 베이스',
  'genre.edm.pin.80.why': '드롭의 무게입니다.',
  'genre.edm.pin.315': '탁함 제거',
  'genre.edm.pin.315.why': '킥을 위한 공간입니다.',
  'genre.edm.pin.5000': '슈퍼소의 날카로운 맛',
  'genre.edm.pin.5000.why': '리드의 윤곽입니다.',
  'genre.edm.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.edm.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.edm.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.',
  'genre.edm.off':
    '익사이터는 준비해 두되 꺼 놓습니다. 이미 모든 것을 갖춘 드롭에는 서브 강조도, 확장도, 배음도 필요 없습니다.',
  'genre.house.hook': '펌핑이 곧 그루브',
  'genre.house.story':
    '약 125 BPM의 포 온 더 플로어. 깊은 909나 808 킥에 맞춰 베이스가 펌핑합니다. 하우스는 클럽 스타일 가운데 가장 넓지만, 200 Hz 아래에서는 여전히 좁습니다.',
  'genre.house.pin.80': '킥과 펌핑하는 베이스',
  'genre.house.pin.80.why': '그루브가 있는 곳입니다.',
  'genre.house.pin.500': '탁함 제거',
  'genre.house.pin.500.why': '킥과 베이스가 서로 겹치지 않게 합니다.',
  'genre.house.pin.12500': '밝지 않고 따뜻하게',
  'genre.house.pin.12500.why': '고음을 누그러뜨립니다.',
  'genre.house.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.house.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.house.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.',
  'genre.house.off':
    'Bass Punch는 쓰지 않습니다. 킥의 타이밍을 건드리면 안 되기 때문입니다. 익사이터와 Bass Forge도 쓰지 않습니다.',
  'genre.techno.hook': '이어지는 럼블 위의 압축된 킥',
  'genre.techno.story':
    '약 133 BPM의 압축된 909 킥이 이어지는 럼블 위에서 울립니다. 어둡고 저음이 이끌며, 측정한 스타일 가운데 가장 좁습니다.',
  'genre.techno.pin.80': '909 킥',
  'genre.techno.pin.80.why': '맥박입니다.',
  'genre.techno.pin.800': '당연히 어둡게',
  'genre.techno.pin.800.why': '럼블 위의 중음을 조금 줄입니다.',
  'genre.techno.pin.5000': '밝게 하지 않음',
  'genre.techno.pin.5000.why': '고음은 거의 건드리지 않습니다.',
  'genre.techno.stage.bassPunch':
    '럼블이 킥을 뭉개지 않도록 킥만 조금 조이는 정도입니다.',
  'genre.techno.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.techno.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.',
  'genre.techno.off':
    '익사이터와 Bass Forge는 쓰지 않습니다. 서브를 강조하지도, 배음을 더하지도 않습니다.',
  'genre.trance.hook': '슈퍼소, 그리고 대비로 만드는 드롭',
  'genre.trance.story':
    '125~150 BPM, 대개 138 안팎. 아주 넓은 슈퍼소 아래에서 힘 있는 킥과 엇박의 롤링 베이스가 움직입니다. 드롭의 힘은 브레이크다운과의 8~10 LU 차이에서 나옵니다.',
  'genre.trance.pin.50': '킥과 롤링 베이스',
  'genre.trance.pin.50.why': '슈퍼소 아래의 추진력입니다.',
  'genre.trance.pin.315': '트랜스가 싸우는 탁함',
  'genre.trance.pin.315.why': '200~350 Hz, 믹스가 흐려지는 대역입니다.',
  'genre.trance.pin.3150': '날카로운 대역 완화',
  'genre.trance.pin.3150.why':
    '약 3 kHz, 슈퍼소가 유리처럼 날카로워지는 곳입니다.',
  'genre.trance.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.trance.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.',
  'genre.trance.off':
    '익사이터와 Bass Forge는 쓰지 않습니다. 슈퍼소가 이미 고음을 충분히 만듭니다.',
  'genre.drumBass.hook': '174 BPM의 브레이크와 모노 서브',
  'genre.drumBass.story':
    '170~180 BPM의 브레이크 아래에 모노 사인파 서브와 리스 또는 뉴로 미드베이스가 있습니다. 스네어와 브레이크가 이 장르의 정체성입니다.',
  'genre.drumBass.pin.50': '사인파 서브',
  'genre.drumBass.pin.50.why': '모노이며, 원래보다 더 올리지 않습니다.',
  'genre.drumBass.pin.500': '리스 베이스를 위한 자리',
  'genre.drumBass.pin.500.why': '미드베이스에 자기 자리를 줍니다.',
  'genre.drumBass.pin.5000': '스네어와 브레이크의 타격감',
  'genre.drumBass.pin.5000.why': '이 장르의 정체성입니다.',
  'genre.drumBass.stage.bassPunch': '킥을 조이되 올리지는 않습니다.',
  'genre.drumBass.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.drumBass.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.',
  'genre.drumBass.off':
    '익사이터와 Bass Forge는 쓰지 않습니다. 뉴로 베이스에는 배음을 더하지 않습니다.',
  'genre.dubstep.hook': '으르렁거리는 베이스 아래의 사인파 서브',
  'genre.dubstep.story':
    '약 140 BPM이지만 70으로 느껴집니다. 30~60 Hz의 순수한 모노 사인파 서브와, 일부러 디스토션을 건 으르렁거리는 미드베이스가 있습니다. 반드시 살려야 하는 것은 스네어의 타격감입니다.',
  'genre.dubstep.pin.32': '서브는 그대로',
  'genre.dubstep.pin.32.why': '이미 음반에서 가장 큰 소리입니다.',
  'genre.dubstep.pin.80': '작은 스피커도 낼 수 있는 무게감',
  'genre.dubstep.pin.80.why': '서브 바로 위의 두께입니다.',
  'genre.dubstep.pin.500': '스네어와 으르렁거리는 베이스를 위한 자리',
  'genre.dubstep.pin.500.why': '중음을 비웁니다.',
  'genre.dubstep.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.dubstep.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.',
  'genre.dubstep.off':
    '익사이터, Bass Punch, Bass Forge는 쓰지 않습니다. 으르렁거리는 베이스에 이미 거친 고음이 충분합니다.',
  'genre.downtempo.hook': '깊은 베이스 위의 느린 브레이크',
  'genre.downtempo.story':
    '약 90~105 BPM으로 늦춘 브레이크비트 아래에 덥의 영향을 받은 깊은 베이스와 넓은 분위기가 있습니다. 고음은 어둡게 두고 바이닐의 질감도 남깁니다.',
  'genre.downtempo.pin.50': '깊은 베이스',
  'genre.downtempo.pin.50.why': '그 안에 있는 덥입니다.',
  'genre.downtempo.pin.2000': '중고음은 어둡게',
  'genre.downtempo.pin.2000.why': '녹음된 그대로 줄여 둡니다.',
  'genre.downtempo.pin.12500': '먼지 낀 듯한 질감 유지',
  'genre.downtempo.pin.12500.why': '밝게 하지 않습니다.',
  'genre.downtempo.stage.dimension': '분위기는 더 넓게, 베이스는 더 좁게.',
  'genre.downtempo.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.downtempo.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.느린 릴리스로 개별 비트를 따라가는 것을 피합니다.',
  'genre.downtempo.off':
    'Bass Forge는 준비해 두되 꺼 놓습니다. 베이스가 이미 깊습니다.',
  'genre.chillout.hook': '부드럽고 넉넉하게',
  'genre.chillout.story':
    '120 BPM 미만, 보통 70~100. 부드러운 킥, 둥근 베이스, 넓고 부드러운 공간이 특징이며, 여유 있게 마스터링해 다이내믹 레인지가 7~13입니다.',
  'genre.chillout.pin.80': '둥근 베이스',
  'genre.chillout.pin.80.why': '따뜻하게, 절대 무겁지 않게.',
  'genre.chillout.pin.2000': '부드러운 중음',
  'genre.chillout.pin.2000.why': '날카로운 곳이 없습니다.',
  'genre.chillout.pin.12500': '가벼운 공기감',
  'genre.chillout.pin.12500.why': '맨 위의 반짝임입니다.',
  'genre.chillout.stage.dimension': '고음을 더 넓게. 여기서는 폭이 어울립니다.',
  'genre.chillout.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.chillout.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.느린 릴리스로 개별 비트를 따라가는 것을 피합니다.',
  'genre.chillout.off':
    'Bass Punch와 Bass Forge는 쓰지 않습니다. 무거운 처리는 하지 않습니다.',
  'genre.lofi.hook': '일부러 어둡고 먼지 낀 듯하게',
  'genre.lofi.story':
    '70~90 BPM의 스윙 비트, 부드럽고 먼지 낀 듯한 킥, 필터를 건 베이스. 12~16 kHz에서 고음을 잘라 내고 지직거리는 소리도 음반의 일부입니다. 약 −12 LUFS로 마스터링해 이 계열의 다른 음악보다 조용합니다.',
  'genre.lofi.pin.32': '서브를 부풀리지 않음',
  'genre.lofi.pin.32.why': '부드러운 킥은 부드럽게 둡니다.',
  'genre.lofi.pin.200': '중저음의 따뜻함',
  'genre.lofi.pin.200.why': '이 음악에 잘 맞는 단 하나의 방향입니다.',
  'genre.lofi.pin.3150': '일부러 어둡게',
  'genre.lofi.pin.3150.why': '음반보다 밝게 하지 않습니다.',
  'genre.lofi.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.lofi.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.lofi.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.느린 릴리스로 개별 비트를 따라가는 것을 피합니다.',
  'genre.lofi.off':
    '익사이터는 준비해 두되 꺼 놓습니다. 음반이 이미 테이프로 포화되어 있습니다.',
  'genre.ambient.hook': '작은 소리로 듣도록 만든 드론과 스웰',
  'genre.ambient.story':
    '비트가 없는 경우가 많습니다. 조용히 듣도록 만든 드론, 서브 패드, 스웰이며, 압축은 아주 약하게만 걸고 −14 ~ −18 LUFS로 마스터링합니다.',
  'genre.ambient.pin.50': '서브 패드와 드론',
  'genre.ambient.pin.50.why': '소리의 바닥입니다.',
  'genre.ambient.pin.800': '중음의 여유',
  'genre.ambient.pin.800.why': '스웰을 위한 자리입니다.',
  'genre.ambient.pin.12500': '공기감과 반짝임',
  'genre.ambient.pin.12500.why': '패드의 고음입니다.',
  'genre.ambient.stage.dimension':
    '모든 장르 중 가장 넓으면서도 모노에서 문제가 없습니다.',
  'genre.ambient.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.느린 릴리스로 개별 비트를 따라가는 것을 피합니다.',
  'genre.ambient.off':
    '익사이터는 준비해 두되 꺼 놓습니다. 조용한 부분을 압축하거나 끌어올리지 않습니다.',
  'genre.newAge.hook': '피아노, 플루트, 긴 리버브',
  'genre.newAge.story':
    '느리거나 박자가 자유로운 음악입니다. 긴 리버브 속의 피아노, 플루트, 패드가 부드럽고 따뜻하며, 갑자기 커지는 화음이 없습니다. −14 ~ −20 LUFS로 마스터링합니다.',
  'genre.newAge.pin.200': '부드러운 따뜻함',
  'genre.newAge.pin.200.why': '패드의 두께입니다.',
  'genre.newAge.pin.2000': '날카로운 곳 없이',
  'genre.newAge.pin.2000.why': '조금 줄입니다.',
  'genre.newAge.pin.12500': '약간의 공기감',
  'genre.newAge.pin.12500.why': '리버브 위에.',
  'genre.newAge.stage.dimension': '넓은 공간감.',
  'genre.newAge.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.newAge.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.느린 릴리스로 개별 비트를 따라가는 것을 피합니다.',
  'genre.newAge.off':
    '익사이터는 준비해 두되 꺼 놓습니다. 투명함이 목표입니다.',
} satisfies Partial<Dictionary>;

export default genreElectronic;
