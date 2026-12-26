/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const genrePop = {
  'genre.pop.hook': '가장 완성도 높게 다듬어진 음반',
  'genre.pop.story':
    '현대 팝은 탄탄한 베이스와 밝고 열린 믹스 위에 선명한 리드 보컬을 배치합니다. 먼저 곡을 −18 LUFS로 맞춰 큰 마스터와 작은 녹음이 같은 입력 레벨로 처리되도록 합니다. 이후 맥시마이저가 결과를 약 −11 LUFS로 올리고 피크를 −1 dBTP로 제한하면서 절, 후렴, 드럼 타격의 강약을 유지합니다.',
  'genre.pop.pin.50': '팝의 토대인 서브와 킥',
  'genre.pop.pin.50.why':
    '귀로 듣기보다 몸으로 느끼는 무게감이며, 작은 스피커에서 가장 먼저 사라집니다.',
  'genre.pop.pin.315': '목소리를 가리는 상자 소리',
  'genre.pop.pin.315.why':
    '리드 보컬이 믹스에서 또렷이 드러나도록 덜어 냅니다.',
  'genre.pop.pin.5000': '존재감과 광택',
  'genre.pop.pin.5000.why': '보컬의 광택을 거칠어지기 직전까지만 살립니다.',
  'genre.pop.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.pop.stage.exciter':
    '보컬에 약간의 두께와 따뜻함을 더합니다. 고역 밴드 익사이터는 꺼서 녹음 본래의 윤기를 유지합니다.',
  'genre.pop.stage.bassPunch':
    '세게 때리기보다 조입니다. 베이스 라인 아래의 킥 여운을 줄이고, 어택은 살짝만 올립니다.',
  'genre.pop.stage.dimension':
    '팝 마스터가 그렇듯 140 Hz 아래의 저음은 모노로, 공기감은 음반보다 조금 넓게 합니다.',
  'genre.pop.stage.maximizer':
    '입력 정규화 후 7 dB를 더해 −1 dBTP 피크 한도에서 약 −11 LUFS를 목표로 합니다. Master는 끄고 마지막 리미터 하나로 펀치를 유지합니다.',
  'genre.pop.off':
    'Bass Forge는 Pop 이름의 프로필로 준비해 두되 꺼 놓습니다. 서브가 이미 마스터에 있습니다.',
  'genre.dancePop.hook': '댄스 플로어를 위한 팝',
  'genre.dancePop.story':
    '마돈나와 카일리 미노그부터 레이디 가가, 두아 리파, 데미 로바토까지, 클럽을 위해 만든 팝. 115~130 BPM에서 매 박마다 울리는 포 온 더 플로어 킥, 그 아래로 물러나는 베이스, 위에 얹힌 밝은 리드 보컬과 넓은 신스. 프로듀서 중심으로 만들어 크게 마스터링되며, 흔히 −6~−10 LUFS에 피크는 풀스케일을 넘습니다.',
  'genre.dancePop.pin.80': '매 박의 킥',
  'genre.dancePop.pin.80.why':
    '서브를 더하는 대신, 매 박의 타격을 서브 위로 끌어올립니다.',
  'genre.dancePop.pin.315': '킥과 목소리를 위한 공간',
  'genre.dancePop.pin.315.why':
    '패드와 베이스가 쌓는 중저역을 덜어 내어 킥과 보컬이 뚫고 나오게 합니다.',
  'genre.dancePop.pin.3150': '밝고 앞에 선 보컬',
  'genre.dancePop.pin.3150.why':
    '리드에 존재감을 주고, 바로 위의 치찰음은 올리지 않고 부드럽게 합니다.',
  'genre.dancePop.pin.12500': '공기감 있고 매끈한 고역',
  'genre.dancePop.pin.12500.why':
    '댄스 마스터 특유의 광택을 조금 더 넓게 엽니다.',
  'genre.dancePop.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.dancePop.stage.bassPunch':
    '킥마다 베이스 꼬리를 줄여 사이드체인이 연 틈을 깨끗하게 유지합니다. 킥의 어택은 마스터 그대로입니다.',
  'genre.dancePop.stage.dimension':
    '클럽이 킥과 베이스를 합치는 120 Hz 아래는 모노로, 7 kHz 위의 공기감은 더 넓게 엽니다. 보컬 대역은 믹스 그대로입니다.',
  'genre.dancePop.stage.maximizer':
    '고정된 헤드룸 뒤에 최종 리미터 하나만 두어 피크를 −1 dBTP에서 잡고 124 BPM의 16분음표 안에 놓아 주므로, 킥에 맞서 펌핑하지 않습니다. Master와 Dynamics는 꺼 둡니다.',
  'genre.dancePop.off':
    'Bass Forge와 Exciter는 쓰지 않습니다. 댄스 마스터에는 이미 서브와 밝고 제한된 고역이 있고, 생성된 배음은 보컬의 치찰음에 얹히기 때문입니다. 공기 대역 Exciter는 이 장르 이름으로 제공됩니다.',

  'genre.indiePop.hook': '차트 음악보다 가볍고 따뜻하게',
  'genre.indiePop.story':
    '가운데의 목소리를 찰랑거리는 기타와 겹겹의 화음이 감쌉니다. 90~130 BPM이고, 일부러 테이프나 카세트에 녹음하기도 합니다. 차트 팝보다 부드럽고 약 1 dB 조용하며 서브가 적습니다. 따뜻함이 곧 개성입니다.',
  'genre.indiePop.pin.50': '저음을 부풀리지 않음',
  'genre.indiePop.pin.50.why':
    '평탄하게 둡니다. 인디 팝은 서브에 기대는 음악이 아닙니다.',
  'genre.indiePop.pin.315': '종이 상자 같은 소리 제거',
  'genre.indiePop.pin.315.why': '홈 레코딩에서 쌓이는 상자 같은 중저음입니다.',
  'genre.indiePop.pin.1250': '찰랑거림과 화음',
  'genre.indiePop.pin.1250.why': '기타가 울리고 코러스가 겹치는 대역입니다.',
  'genre.indiePop.pin.12500': '약간의 공기감',
  'genre.indiePop.pin.12500.why': '원래 부드러운 고음 위에 은은하게.',
  'genre.indiePop.stage.exciter':
    '중저음에 따뜻함만 더하고, 밝게 하지는 않습니다.',
  'genre.indiePop.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.indiePop.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.indiePop.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.',
  'genre.indiePop.off':
    '밝게 하거나 저음을 더하는 단계는 없습니다. 로파이의 따뜻함이 핵심입니다.',
  'genre.synthPop.hook': '드럼 머신, 시퀀스 베이스, 코러스를 건 패드',
  'genre.synthPop.story':
    'Linn과 808 드럼 머신, 시퀀스로 짠 베이스 라인, 코러스를 건 넓은 패드, 100~135 BPM. 초기 음반은 얇고 밝은 편이고, 80년대 마스터는 요즘과 달리 다이내믹을 살렸습니다(다이내믹 레인지 12~13).',
  'genre.synthPop.pin.125': '초기 음반에 부족했던 두께',
  'genre.synthPop.pin.125.why':
    '중저음의 따뜻함. 이 믹스들이 잘 받아들이는 방향입니다.',
  'genre.synthPop.pin.500': '패드를 위한 자리',
  'genre.synthPop.pin.500.why':
    '코러스를 건 패드와 드럼 머신이 겹치는 중음을 비웁니다.',
  'genre.synthPop.pin.12500': '고음은 올리지 않고 조금 줄임',
  'genre.synthPop.pin.12500.why': '초기 신스팝은 이미 밝은 편입니다.',
  'genre.synthPop.stage.exciter':
    '중저음에 따뜻함만 더하고, 밝은 고음에는 배음을 더하지 않습니다.',
  'genre.synthPop.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.synthPop.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.synthPop.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.느린 릴리스로 개별 비트를 따라가는 것을 피합니다.',
  'genre.synthPop.off':
    'Bass Punch와 Bass Forge는 쓰지 않습니다. 드럼 머신의 킥은 프로그래밍한 그대로입니다.',
  'genre.newWave.hook': '탄력, 짧게 끊는 기타, 군더더기 없는 저음',
  'genre.newWave.story':
    '110~160 BPM으로 빠르고 통통 튑니다. 군더더기 없는 저음 위에 단단한 킥, 선율적인 베이스, 짧게 끊는 밝은 기타가 있습니다. 원본은 여유 있게 마스터링되었지만(다이내믹 레인지 14), 재발매반은 그 대부분을 잃었습니다.',
  'genre.newWave.pin.125': '얇은 원본에 약간의 따뜻함',
  'genre.newWave.pin.125.why': '베이스 라인이 들릴 만큼만 두께를 더합니다.',
  'genre.newWave.pin.315': '베이스가 움직이도록 탁함 제거',
  'genre.newWave.pin.315.why': '선율적인 베이스에는 깨끗한 자리가 필요합니다.',
  'genre.newWave.pin.1250': '짧게 끊는 기타',
  'genre.newWave.pin.1250.why': '리듬 기타의 날카로운 맛이 있는 대역입니다.',
  'genre.newWave.stage.exciter':
    '중저역에 약간의 온기만 더합니다. 세 하모닉 밴드는 모두 꺼서 겹쳐진 보컬을 선명하게 유지합니다.',
  'genre.newWave.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.newWave.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.newWave.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.느린 릴리스로 개별 비트를 따라가는 것을 피합니다.',
  'genre.newWave.off':
    'Bass Punch와 Bass Forge는 쓰지 않습니다. 군더더기 없는 저음이 원래 모습입니다.',
  'genre.kPop.hook': '선명한 보컬, 단단한 베이스와 강력한 드롭',
  'genre.kPop.story':
    'BTS의 Dynamite는 디스코 팝 베이스를, BLACKPINK의 How You Like That은 묵직한 힙합 드롭을 들려줍니다. 두 곡 모두 선명한 보컬과 무게감, 강약의 대비가 중요합니다. 처리 전에 입력을 −18 LUFS로 맞춥니다. 헤드폰 보정 없이 두 곡의 Apple 공식 미리듣기를 기준으로 조정한 감상용 프리셋입니다.',
  'genre.kPop.pin.80': '서브가 아니라 킥의 펀치',
  'genre.kPop.pin.80.why':
    '킥이 울리는 대역입니다. 50 Hz 아래는 올리지 않습니다.',
  'genre.kPop.pin.315': '빽빽한 편곡 아래의 공간',
  'genre.kPop.pin.315.why':
    '중저역을 가볍게 줄여 여러 소리를 정리하면서 보컬의 두께를 유지합니다.',
  'genre.kPop.pin.12500': '공기감은 더하지 않음',
  'genre.kPop.pin.12500.why':
    '고음을 더 올리지 않고 녹음 본래의 공기감을 유지합니다.',
  'genre.kPop.stage.deEsser':
    '중앙 보컬의 5~10 kHz를 최대 1.5 dB로 부드럽게 디에싱하며 심벌을 보호하고 저음은 줄이지 않습니다.',
  'genre.kPop.stage.exciter':
    '중저역에 약간의 온기만 더합니다. 세 하모닉 밴드는 모두 꺼서 겹쳐진 보컬을 선명하게 유지합니다.',
  'genre.kPop.stage.dimension':
    '베이스 폭을 줄이고 기존 고역의 좌우 폭만 약간 넓혀, 중앙 리드 보컬은 퍼뜨리지 않습니다.',
  'genre.kPop.stage.maximizer':
    '−18 LUFS 정규화 후 7 dB를 더해 약 −11 LUFS를 목표로 하고 피크는 −1 dBTP로 제한합니다. Dynamics와 Master는 꺼 둡니다.',
  'genre.kPop.off':
    'Bass Punch와 Bass Forge는 쓰지 않습니다. 킥의 펀치와 서브가 이미 음반에 있습니다.',
  'genre.jPop.hook': '어떤 템포에서도 빽빽하고 밝은 소리의 벽',
  'genre.jPop.story':
    '90 BPM 미만의 발라드와, 150~200을 넘기도 하는 밴드·아이돌·애니메이션 노래. 바쁜 베이스와 디스토션 기타가 빽빽하고 넓은 벽을 이룹니다. 마스터는 클리핑된 채로 나오며 피크가 +2.3 dBTP에 이릅니다.',
  'genre.jPop.pin.125': '중저음에 약간의 따뜻함',
  'genre.jPop.pin.125.why': '이 믹스들이 잘 받아들이는 방향입니다.',
  'genre.jPop.pin.500': '소리의 벽에 숨통을',
  'genre.jPop.pin.500.why': '붐비는 중음을 조금 덜어 냅니다.',
  'genre.jPop.pin.3150': '중고음은 그대로',
  'genre.jPop.pin.3150.why': '이미 밝고 앞서 있으므로 더 밀지 않습니다.',
  'genre.jPop.stage.exciter':
    '중저음에 따뜻함만 더하고, 이렇게 밝은 고음에는 아무것도 더하지 않습니다.',
  'genre.jPop.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.jPop.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.jPop.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.',
  'genre.jPop.off':
    'Bass Punch와 Bass Forge는 쓰지 않습니다. 이미 빽빽하고 큰 소리의 벽입니다.',
  'genre.cPop.hook': '발라드, 맨 앞 한가운데의 목소리',
  'genre.cPop.story':
    '60~90 BPM의 발라드와 95~120 정도의 팝. 피아노와 현악 위로 따뜻하고 부드러운 보컬이 맨 앞에 있습니다. 중국어의 날카로운 자음에는 배음을 더하기보다 치찰음을 줄이는 처리가 필요합니다.',
  'genre.cPop.pin.125': '발라드의 따뜻한 두께',
  'genre.cPop.pin.125.why': '클래식 만도팝의 콘솔이 주는 따뜻함입니다.',
  'genre.cPop.pin.1250': '콧소리 없이 부드럽게',
  'genre.cPop.pin.1250.why': '목소리가 부드럽게 들리도록 누그러뜨립니다.',
  'genre.cPop.pin.12500': '은은한 공기감',
  'genre.cPop.pin.12500.why': '자음이 아니라 그 위를 조금 올립니다.',
  'genre.cPop.stage.exciter':
    '따뜻함만 더하고, 치찰음에는 배음을 더하지 않습니다.',
  'genre.cPop.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.cPop.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.cPop.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.느린 릴리스로 개별 비트를 따라가는 것을 피합니다.',
  'genre.cPop.off':
    'Bass Punch와 Bass Forge는 쓰지 않습니다. 피아노 발라드 아래에 없는 서브를 만들지 않습니다.',
  'genre.ballad.hook': '느린 노래, 모든 것 위의 목소리',
  'genre.ballad.story':
    '팝, 록, 소울, 라틴을 가리지 않고 어디에나 있는 느린 노래로, 대개 60~85 BPM입니다. “Someone Like You”는 67.5, “November Rain”은 84입니다. 리드 보컬을 가장 먼저 믹싱해 가까이, 긴 플레이트나 홀 리버브와 함께 모든 것 위에 두고, 피아노나 현악, 밴드는 뒤로 물립니다. 마스터는 같은 앨범의 싱글보다 다이내믹을 더 많이 살립니다.',
  'genre.ballad.pin.125': '목소리와 피아노의 따뜻함',
  'genre.ballad.pin.125.why':
    '발라드의 목소리와 피아노가 따뜻해지는 대역에 두께를 조금 더합니다.',
  'genre.ballad.pin.500': '탁함 완화',
  'genre.ballad.pin.500.why':
    '피아노와 가까운 보컬이 겹치며 쌓이는 중저음을 낮춰 가사를 또렷하게 합니다.',
  'genre.ballad.pin.3150': '존재감',
  'genre.ballad.pin.3150.why':
    '가사가 들리는 대역에서 목소리를 조금 앞으로 냅니다.',
  'genre.ballad.pin.8000': '치찰음은 밝게 하지 않고 줄임',
  'genre.ballad.pin.8000.why':
    '가까운 목소리의 ‘ㅅ’ 소리가 여기에 있어, 올리면 모두 날카로워집니다.',
  'genre.ballad.stage.dimension':
    '주파수 대역에 걸쳐 이 장르의 스테레오 폭 균형을 유지합니다. 중앙 보컬에 비상관 처리를 더하지 않습니다.',
  'genre.ballad.stage.deEsser':
    '중앙 보컬의 날카로운 S와 SH 소리를 5~10 kHz에서 최대 1.5 dB의 좁은 스펙트럼 감쇠로 제어하고, 심벌을 보호하며 저음은 그대로 유지합니다.',
  'genre.ballad.stage.maximizer':
    '정규화된 입력을 이 장르에서 측정한 감상 음량으로 올리고 피크를 −1 dBTP로 제한합니다. 녹음의 강약을 보존하도록 제한을 절제하며 Master와 Dynamics는 꺼 둡니다.느린 릴리스로 개별 비트를 따라가는 것을 피합니다.',
  'genre.ballad.off':
    '익사이터, Bass Forge, Bass Punch는 쓰지 않습니다. 배음은 치찰음에 얹히고, 발라드의 서브는 프로듀서가 넣은 곳에만 있으며, 다듬을 킥도 거의 없습니다.',
} satisfies Partial<Dictionary>;

export default genrePop;
