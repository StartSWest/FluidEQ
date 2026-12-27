/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const tour = {
  'tour.contribute': '함께 만들어 주세요',
  'tour.eyebrow': '이 버전의 새로운 기능',
  'tour.title': 'FluidEQ의 새로운 소식',
  'tour.close': '닫기',
  'tour.rail': '새로운 기능',
  'tour.stepOf': '{current} / {total}',
  'tour.back': '뒤로',
  'tour.next': '다음',
  'tour.done': '확인',
  'tour.dontShowAgain': '이 버전에서 다시 표시하지 않기',
  'tour.releaseNotes': '전체 릴리스 노트',
  'tour.rail.newIn': '{version}의 새로운 기능',
  'tour.rail.always': 'FLUIDEQ의 다른 기능',
  'tour.newBadge': '신규',
  'tour.howTitle': '시작하는 방법',
  'tour.beta': '베타',
  'tour.player.kicker': '컴팩트 플레이어',
  'tour.player.title': '앱 전체를 한 줄 세로 창에',
  'tour.player.subtitle': '플레이어는 하나, 모든 창 색상에서 똑같이',
  'tour.player.lead':
    '제목 표시줄의 스위치 하나로 FluidEQ가 세로 한 줄로 접힙니다. 맨 위에는 노래 정보가 놓인 장면이 있고, 그 아래에 재생 버튼, 사운드, 다음에 재생할 곡이 있습니다. 모든 창 색상에서 같은 플레이어이며, {backdrop} 모드에서는 고른 장면이 전체 뒤에서 재생됩니다.',
  'tour.player.point1':
    '{sound}에는 저음, 중음, 고음 손잡이 또는 EQ의 밴드가 있고, 옆에 프리셋, Auto EQ, EQ 모드가 있습니다.',
  'tour.player.point2':
    '맨 아래에 {upNext}과 {playlists}이 있습니다. 어느 쪽이든 접으면 그림이 커지고, 플레이어 아무 곳에나 음악을 놓으면 대기열에 추가됩니다.',
  'tour.player.point3':
    '너비는 일정하고, 높이는 위쪽이나 아래쪽 가장자리를 끌어 바꿀 수 있습니다. 한 줄로 접거나 항상 위에 둘 수도 있습니다.',
  'tour.player.how':
    '제목 표시줄의 도움말 옆에 있는 컴팩트 플레이어 스위치를 누르세요. 플레이어에서 같은 스위치를 누르면 전체 앱으로 돌아갑니다.',
  'tour.player.open': '컴팩트 플레이어 써 보기',
  'tour.player.imageAlt':
    '제목 표시줄 모서리의 {player} 스위치에 동그라미가 그려져 있고, 컴팩트 플레이어가 두 번 나옵니다. 하나는 {backdrop} 모드의 장면 위에 EQ 밴드를 펼친 모습, 다른 하나는 노래 뒤에 기본 스타일이 있고 톤 손잡이를 펼친 모습입니다.',
  'tour.player.scene': '장면과 함께, {backdrop} 모드에서',
  'tour.player.standard': '기본 스타일 사용',
  'tour.look.kicker': '새로운 모습',
  'tour.look.title': '새로운 색을 입은 새 창',
  'tour.look.subtitle': '테마 슬라이더 하나, 그리고 모든 것 뒤의 장면',
  'tour.look.lead':
    '패널들이 새 아이콘의 색을 입고 하나의 열린 바닥 위에 놓입니다. {brightness} 슬라이더 하나로 창 전체를 거의 검은색에서 밝은 바다색까지 바꿀 수 있습니다. 그래프에 장면이 있으면 창이 그 색을 따르거나, 장면을 모든 것 뒤에서 재생할 수 있습니다.',
  'tour.look.point1':
    '{brightness}는 펄스 아이콘 뒤의 메뉴에, 그리고 {windowColours}의 {transparency} 옆에 있습니다.',
  'tour.look.point2':
    '{windowColours}에서 {original}, {colours}, {ambient}, {backdrop}을 고를 수 있으며, 각각 창이 어떻게 바뀌는지 한 줄로 알려 줍니다.',
  'tour.look.point3':
    '대화 상자와 메뉴가 같은 재질을 쓰고, 밴드와 켜진 조절 항목은 아이콘의 색이나 장면의 색을 입습니다.',
  'tour.look.how':
    '오른쪽 위 펄스 아이콘 뒤의 메뉴에서 {brightness}를 움직여 보세요. 그래프에 장면이 있으면 그래프 막대에서 {windowColours}을 열고 {backdrop}을 선택하세요.',
  'tour.look.open': 'EQ 열기',
  'tour.look.imageAlt':
    'EQ 페이지에서 자체 색을 입은 FluidEQ. 곡선 아래에 분석기가 노래를 그리고, 모서리에는 펄스 아이콘의 메뉴가 열려 있으며 밝기는 절반입니다.',
  'tour.gpu.kicker': '새로운 장면 엔진',
  'tour.gpu.title': '모든 장면을 그래픽 카드로',
  'tour.gpu.subtitle': '모든 스타일을 화면 속도 그대로, 그리고 3D 월드',
  'tour.gpu.lead':
    '그래프의 스타일 {looks}가지가 이제 장면과 같은 엔진에서 그려집니다. 그래픽 카드에서 화면의 새로 고침 빈도에 맞춰 그려지므로 막대, 입자, 피크가 끊기지 않고 부드럽게 움직입니다. 이제 장면은 실제 3D 월드가 될 수도 있습니다.',
  'tour.gpu.point1':
    '{scenes}에 새 스타일이 추가되었습니다. {halo}, {horizon}, {towers}, {ledwall} 등이 있으며, 자체 색이 없는 스타일은 창의 색을 따릅니다.',
  'tour.gpu.point2':
    '3D 월드는 킥에 맞춰 걷고, 스네어에 흔들리고, 드롭에서 뛰어오르며, {brightness}에 따라 밤에서 낮으로 바뀝니다. 드래그하면 다른 쪽에서 볼 수 있습니다.',
  'tour.gpu.point3':
    '스타일이나 장면을 바꾸면 서서히 넘어가며, 창이 가려져 있는 동안 3D 월드는 그래픽 메모리를 돌려줍니다.',
  'tour.gpu.how':
    '그래프에서 스타일 이름을 클릭하고 {scenes}에서 하나를 선택하세요.',
  'tour.gpu.open': 'EQ 열기',
  'tour.gpu.imageAlt':
    '밤의 3D 도시 장면과 그래프에서 촬영한 새 스타일 네 가지({halo}, {horizon}, {towers}, {ledwall}). 첫 번째 이미지에는 스타일 선택기에 동그라미가 그려져 있습니다.',
  'tour.gpu.world': '3D 월드',
  'tour.sparks.kicker': '포인터 스파크',
  'tour.sparks.title': '마우스에 응답하는 장면',
  'tour.sparks.subtitle': '포인터에서 나오는 불꽃, 꽃잎, 눈',
  'tour.sparks.lead':
    '장면 위에서 마우스를 움직이면 장면을 이루는 불꽃, 꽃잎, 눈, 불씨가 포인터를 따라 흩날리고, 클릭한 자리에서 터집니다. {ambient}와 {backdrop}에서는 새, 꽃잎, 빛이 창 전체 위로도 떠다닙니다.',
  'tour.sparks.point1':
    '장면마다 다른 것이 흩날립니다. 겨울 장면에서는 눈, 캠프파이어에서는 불씨, 정원에서는 꽃잎입니다.',
  'tour.sparks.point2':
    '스튜디오의 무대에서는 항상 표시되므로, 장면을 만드는 사람이 무엇을 흩날릴지 다듬을 수 있습니다.',
  'tour.sparks.point3':
    '스위치 하나로 모든 장면에: {windowColours}의 {sparks}.',
  'tour.sparks.how':
    '그래프에 장면이 있을 때 그 위에서 마우스를 움직이고 클릭해 보세요. {sparks}는 {windowColours}에 있습니다.',
  'tour.sparks.open': 'EQ 열기',
  'tour.sparks.imageAlt':
    '포인터 뒤로 빛나는 불꽃이 이어지고 클릭한 곳에서 터지는 오로라 장면, 그리고 {sparks} 스위치에 동그라미가 그려진 {windowColours}.',
  'tour.sound.kicker': 'FLUIDEQ 엔진',
  'tour.sound.title': '그린 그대로 들리는 사운드',
  'tour.sound.subtitle': '그린 그대로의 고음, 조용한 전환, 한 번에 맞는 레벨',
  'tour.sound.lead':
    'FluidEQ 엔진에서는 이제 곡선이 20 kHz까지 그린 그대로 재생되고, 모든 변경이 딸깍 소리 없이 크로스페이드로 넘어가며, {autoNormalize}가 새 곡선의 레벨에 한 번에 맞춰집니다. 고음을 만드는 방식은 {precise}과 {classic} 중에서 고를 수 있습니다.',
  'tour.sound.point1':
    '{precise}은 각 밴드를 그린 그대로 만듭니다. 48 kHz 출력에서는 고음이 20 kHz에서 3.8 dB 모자라곤 했습니다. {classic}은 Equalizer APO와 같은 방식, AutoEQ가 보정을 조정하는 방식으로 만듭니다.',
  'tour.sound.point2':
    '프리셋을 바꿀 때 서로 교차하며 넘어갑니다. 이전에는 636번의 전환 중 534번에서 잡음이 났지만, 이제는 −80 dBFS를 넘는 것이 하나도 없습니다.',
  'tour.sound.point3':
    '편집하는 즉시 소리에 반영되고, {autoNormalize}가 최근 10초의 음악으로 계산한 레벨로 한 번에 맞춥니다.',
  'tour.sound.how':
    'EQ를 열고 {eqMode}를 누르세요. {treble}에서 {precise} 또는 {classic}을 내 EQ와 보정에 각각 선택할 수 있습니다.',
  'tour.sound.open': 'EQ 열기',
  'tour.sound.imageAlt':
    '버튼 아래에 열린 {eqMode} 메뉴에서 {treble}이 {precise}으로 설정된 모습. {precise}은 그린 그대로 재생하고 {classic}은 48 kHz 출력의 20 kHz에서 3.8 dB 모자라는 고음 곡선. 프리셋을 바꿀 때 5 kHz 위의 소리: 2.0 이전에는 −26 dBFS의 딸깍 소리, 지금은 −80 dBFS를 넘는 것이 없음.',
  'tour.sound.trebleChart': '고음, 1~20kHz',
  'tour.sound.switchChart': '5 kHz 이상, 프리셋을 바꿀 때',
  'tour.sound.before': '2.0 이전',
  'tour.sound.now': '2.0',
  'tour.graph.kicker': '스튜디오 뷰',
  'tour.graph.title': '스튜디오처럼 소리를 읽는 그래프',
  'tour.graph.subtitle': '12가지 보기, 80 dB 분석기',
  'tour.graph.lead':
    '그래프가 스튜디오 분석기처럼 재생 중인 소리를 측정합니다. 스펙트로그램과 워터폴부터 스테레오, 음량, 위상까지 12가지 보기가 있으며, 음악이 움직여도 눈금은 고정되어 있습니다.',
  'tour.graph.point1':
    '스타일 선택기의 {analysis}에 {analyzer}, {spectrogram}, {rta}, {waterfall}, {scope} 외 7개가 있습니다.',
  'tour.graph.point2':
    '실시간 소리를 80 dB 깊이로 10 Hz까지, 점마다 1/12옥타브로 그리므로 음의 실제 레벨을 그대로 읽을 수 있습니다.',
  'tour.graph.point3':
    'EQ는 ±20 dB 범위를 유지하고, 더 멀리 가는 곡선을 위해 가장자리에 여유가 있습니다. 주파수는 분석기처럼 10, 20, 50, 100으로 표시됩니다.',
  'tour.graph.how':
    '그래프의 스타일 이름을 클릭하고 {analysis}에서 보기를 선택하세요. 그래프를 두 번 클릭하면 화면을 가득 채우고, Ctrl+G로 그리드를 표시하거나 숨깁니다.',
  'tour.graph.open': 'EQ 열기',
  'tour.graph.imageAlt':
    '노래가 재생 중인 그래프의 분석기: 80 dB 깊이의 실시간 스펙트럼과 그 위의 피크, 맨 위의 EQ 곡선, 모서리에는 분석 아래의 보기 목록.',
  'tour.games.kicker': '게이밍 랩',
  'tour.games.title': '게임마다 자기만의 사운드',
  'tour.games.subtitle': '게임이 앞으로 나오면 자동 전환',
  'tour.games.lead':
    '게임마다 게이밍 프로필의 전용 복사본이 생기고, 게이밍 랩에서 조정합니다. 게임이 앞으로 오면 사운드가 켜지고 Alt+Tab을 몇 번 하든 유지되며, 게임을 닫으면 음악용 사운드가 돌아옵니다.',
  'tour.games.point1':
    'Steam, Epic Games, EA, GOG, Ubisoft, Battle.net, Xbox 게임, 또는 열려 있는 어떤 프로그램이든.',
  'tour.games.point2':
    '특정 게임용 프로필 33개와 게임 유형 9가지 중에서 고른 뒤 게임 필터, EQ, 곡선, DSP 단계를 한 페이지에서 조정하세요.',
  'tour.games.point3':
    '랩과 EQ 페이지에 재생 중인 게임과 그 프리셋이 표시됩니다.',
  'tour.games.how':
    '제목 표시줄에서 게이밍 랩을 열고 게임 추가를 누르세요. 게이밍 프로필을 고른 뒤 지금 사용해 보기을 누르고 소리를 조정하세요.',
  'tour.games.open': '게이밍 랩 열기',
  'tour.games.imageAlt':
    'Counter-Strike 2가 있는 게이밍 랩. 처음에는 음악이 재생되고, 다음에는 게임 고유의 사운드가 켜집니다. 위쪽에 프리셋 이름, 게임 모드 켜짐, 지금 사용해 보기 대신 언로드.',
  'tour.presets.kicker': '새로운 프리셋',
  'tour.presets.title': '음악에 어울리는 프리셋',
  'tour.presets.subtitle': '체인 전체를 같은 음량으로',
  'tour.presets.lead':
    '모든 프리셋을 다시 측정해 레벨을 맞췄습니다. 프리셋을 바꾸면 음량이 아니라 성격이 바뀌며, 이제 모두 FluidEQ 엔진에서도 Equalizer APO에서처럼 또렷하게 들립니다.',
  'tour.presets.point1':
    '체인 {chains}개, 그중 음악 스타일 {styles}개, 그리고 음악, 영화, 게임의 룸 버전.',
  'tour.presets.point2':
    '프리셋의 곡선이 그래프에 별도의 레이어로 표시되며, 강도를 낮출 수 있습니다.',
  'tour.presets.point3':
    '모든 스타일에 설명이 있습니다. 하나를 가리키면 목록 옆에 노트가 열립니다.',
  'tour.presets.how':
    'EQ를 열고 프리셋을 누르거나, DSP 맨 위에서 체인을 선택하세요.',
  'tour.presets.open': 'EQ 열기',
  'tour.presets.imageAlt':
    'Rock이 선택된 프리셋 선택기와 목록 옆의 노트: 번호가 매겨진 점이 있는 곡선, 각 점의 역할, 그리고 재생 음량.',
  'tour.tone.kicker': '톤 컨트롤',
  'tour.tone.title': '앰프처럼 저음, 중음, 고음',
  'tour.tone.subtitle': '손잡이 세 개, 별도의 곡선 하나',
  'tour.tone.lead':
    '밴드를 선택하지 않은 상태에서는 저음, 중음, 고음이 별도의 곡선으로 소리를 다듬고, 양쪽 끝에 로우 컷과 하이 컷이 있습니다. 노래를 따뜻하게 하거나 밝게 하는 가장 빠른 방법이며, 모든 밴드는 설정한 그대로 유지됩니다.',
  'tour.tone.point1':
    '이퀄라이저를 열면 아무것도 선택되지 않은 채 모든 밴드가 보입니다.',
  'tour.tone.point2':
    '새로운 20밴드 구성이 생겼고, 모든 구성이 표준 주파수를 사용합니다.',
  'tour.tone.point3':
    '밴드는 간격에 맞는 폭으로 열립니다. 사이에 빈 곳이 없고, 두 밴드가 같은 음을 다루지도 않습니다.',
  'tour.tone.how':
    '밴드를 선택하지 않은 채 EQ를 열고 저음, 중음, 고음을 돌려 보세요. 손잡이를 Ctrl+클릭하면 그 부분이 평탄하게 돌아갑니다.',
  'tour.tone.open': 'EQ 열기',
  'tour.tone.imageAlt':
    '저음, 중음, 고음으로 나뉜 이퀄라이저 곡선과 이를 움직이는 손잡이 세 개, 그리고 6밴드부터 31밴드까지의 빠른 구성.',
  'tour.studio.kicker': 'FLUIDEQ PLUS',
  'tour.studio.title': '나만의 장면 만들기',
  'tour.studio.subtitle': '모든 계정에 무료',
  'tour.studio.lead':
    '스튜디오는 아이디어를 음악에 맞춰 움직이는 장면으로 만듭니다. 모든 계정에 무료이며, 원하는 만큼 장면을 만들고, 내보내고, 게시할 수 있습니다.',
  'tour.studio.point1':
    '모든 장면은 갤러리에 올라가기 전에 검토되며, 승인되면 내 장면은 어디서나 무료로 재생됩니다.',
  'tour.studio.point2':
    '킥에 맞춰 걷고 드롭에서 뛰어오르는 진짜 3D 월드도 장면이 될 수 있습니다.',
  'tour.studio.point3':
    'AI 프롬프트를 복사하면 AI 어시스턴트가 장면을 보고 노래가 어떻게 움직이는지 들을 수 있습니다.',
  'tour.studio.how': 'Plus를 열고 장면을 선택한 다음 장면 만들기를 누릅니다.',
  'tour.studio.open': 'Plus 열기',
  'tour.studio.imageAlt':
    '스튜디오의 무대에서 눈 덮인 봉우리와 오로라 아래 호수가 있는 Alpine이 재생되는 모습. 아래에는 AI로 장면을 만드는 세 단계와 두 가지 안내: 모든 계정에 무료, 게시한 장면은 만든 사람에게 무료.',
  'tour.studio.earned': '게시됨: 내게는 무료로 재생',
  'tour.help.kicker': '도움말',
  'tour.help.title': '내 말로 가이드에 물어보기',
  'tour.help.subtitle': '오타와 복수형도 이해하는 우리말 가이드',
  'tour.help.lead':
    '친구에게 묻듯이 “소리가 안 나요”, “리미터”, “배경화면”처럼 원하는 내용을 우리말로 검색하세요. 가장 알맞은 장이 먼저 나오며, 그림에서 동그라미로 표시된 해당 조작 항목으로 바로 이동할 수 있습니다.',
  'tour.help.point1':
    '오타와 복수형도 알아듣고, 사람들이 흔히 쓰는 말도 이해합니다.',
  'tour.help.point2':
    '그림의 모든 조작 항목에 인쇄된 설명서처럼 번호가 있습니다.',
  'tour.help.point3':
    'F1을 누르면 어디서나 열리고, Enter를 누르면 다음 검색 결과로 이동합니다.',
  'tour.help.how':
    'F1을 누르거나 제목 표시줄의 책 아이콘에서 사용자 가이드를 선택한 뒤, 찾는 내용을 입력하세요.',
  'tour.help.open': '도움말 열기',
  'tour.help.imageAlt':
    '“소리가 안 나요”를 검색한 사용자 가이드: 표시된 단어와 함께 순서대로 정렬된 장, 그리고 조작 항목에 번호가 붙은 그림.',
  'tour.help.query': '소리가 안 나요',
  'tour.engine.kicker': '우리가 만든 오디오 엔진',
  'tour.engine.title': 'FluidEQ 엔진을 만나보세요',
  'tour.engine.subtitle': '들리는 모든 소리에 EQ와 DSP를',
  'tour.engine.lead':
    '이제 FluidEQ에 자체 오디오 엔진이 있습니다. 사운드 카드 효과 다음, Windows 오디오 서비스 안에서 실행되며, 라이브러리뿐 아니라 게임, 브라우저, 스트리밍 앱 등 컴퓨터가 재생하는 모든 소리에 EQ와 DSP 랙 전체를 적용합니다.',
  'tour.engine.point1':
    'FluidEQ에서 아무것도 재생하지 않아도 모든 시스템 오디오에 DSP 랙이 적용됩니다.',
  'tour.engine.point2':
    '곡을 알아보는 실시간 레벨링과, 재생되는 동안 소리를 정리하는 노이즈 제거.',
  'tour.engine.point3':
    'FluidEQ를 종료하면, 비정상 종료된 경우에도 소리가 즉시 원래대로 돌아옵니다.',
  'tour.engine.how':
    '설치할 때 FluidEQ 엔진을 선택하거나, 오른쪽 위 펄스 아이콘 뒤의 메뉴를 열고 맨 위의 엔진 카드를 눌러 FluidEQ 엔진을 고른 뒤 적용을 누르세요. 그런 다음 DSP를 열고 아무 앱이나 재생하면서 단계를 하나 켜 보세요.',
  'tour.engine.open': 'DSP 열기',
  'tour.engine.flow.label':
    '컴퓨터가 재생하는 모든 소리는 FluidEQ 엔진의 EQ와 DSP 랙을 차례로 거쳐 헤드폰과 스피커로 나갑니다.',
  'tour.engine.flow.games': '게임',
  'tour.engine.flow.browser': '브라우저',
  'tour.engine.flow.music': '음악 앱',
  'tour.engine.flow.video': '비디오',
  'tour.engine.flow.inside': 'Windows 오디오 내부',
  'tour.engine.flow.eq': '내 EQ',
  'tour.engine.flow.rack': 'DSP 랙',
  'tour.engine.flow.headphones': '헤드폰',
  'tour.engine.flow.speakers': '스피커',
  'tour.room.kicker': '헤드폰 서라운드',
  'tour.room.title': '룸 안에 앉아 보세요',
  'tour.room.subtitle': '룸 24개, 모두 무료',
  'tour.room.lead':
    '룸은 헤드폰을 감상실로 바꿔 주며, 모든 채널이 주변에 놓인 스피커가 됩니다. 기존의 클래식 룸 11개에 새로운 룸 13개가 더해졌고, 모두 측정으로 구분되며 전부 무료입니다.',
  'tour.room.point1':
    '스테레오는 앞에 놓인 스피커 두 대가 되고, 원하면 룸을 가득 채웁니다. 5.1 영화는 스피커 다섯 대와 서브, 7.1 게임은 전체를 둘러싼 스피커가 됩니다.',
  'tour.room.point2':
    '추천, 클래식 룸, 내 룸에서 룸을 고르세요. 룸을 이루는 모든 것이 한 페이지에 있습니다.',
  'tour.room.point3':
    '듣기 테스트에서 다섯 쌍을 귀로 비교해, 소리가 앞에서 들리는 머리 모델을 고릅니다.',
  'tour.room.how':
    'DSP를 열고 레일에서 룸을 골라 켜세요. 룸을 고른 뒤 스피커를 드래그하거나 다이얼을 돌리고, 헤드 모델에서 듣기 테스트 시작을 누르세요.',
  'tour.room.open': '룸 열기',
  'tour.room.imageAlt':
    '위에서 본 룸: 가운데 머리 주위에 스피커 일곱 대와 서브 하나가 서 있고, 각각 귀까지 이어지는 경로가 그려져 있습니다.',
  'tour.plus.kicker': '장면',
  'tour.plus.title': '영원히 내 것이 되는 장면',
  'tour.plus.subtitle': '장면, 스튜디오, 조명 등',
  'tour.plus.lead':
    'FluidEQ가 계속 자라게 해 주는 부가 기능을 모은 탭입니다. 그래픽 카드로 그리는 장면, 직접 만드는 스튜디오, 바탕 화면 배경, 동적 조명이 있습니다. 장면은 크레딧 하나로 계속 내 것이 되며, 이퀄라이저와 랙, 플레이어는 지금까지처럼 무료입니다.',
  'tour.plus.point1':
    'Plus에서 로그인하세요. 확인된 계정은 시작할 수 있는 무료 크레딧을 받습니다.',
  'tour.plus.point2':
    '크레딧 팩은 한 번만 결제하며, 결제하기 전에 약관을 쉬운 말로 보여 줍니다. 자동 갱신은 없고, 앱은 카드 정보를 볼 수 없습니다.',
  'tour.plus.point3':
    '모든 장면은 먼저 볼 수 있고, 받은 장면은 로그인한 모든 컴퓨터에서 재생됩니다.',
  'tour.plus.how':
    'Plus를 엽니다. 장면, 룩, 동적 조명이 왼쪽에 있고, 장면의 장면 만들기로 스튜디오가 열립니다.',
  'tour.plus.open': 'Plus 열기',
  'tour.plus.imageAlt':
    '장면 탭: 옆에는 갤러리, 스튜디오, 동적 조명이 있고, 갤러리에는 Chrome, Bloom, Aurora, Alpine, Neon City가 있습니다.',
  'tour.scene.alpine': '알파인',
  'tour.scene.aurora': '오로라',
  'tour.scene.bloom': '블룸',
  'tour.scene.chrome': '크롬',
  'tour.scene.neonCity': '네온 시티',
  'tour.visualizers.kicker': '장면',
  'tour.visualizers.title': '음악에 맞춰 움직이는 장면',
  'tour.visualizers.subtitle': '그래픽 카드로 그립니다',
  'tour.visualizers.lead':
    '장면은 살아 있는 그림입니다. 별빛 아래 산, 오로라 커튼, 네온 도시를 EQ 곡선 아래에 그래픽 카드로 그립니다. 저음, 비트, 고음이 각각 다른 것을 움직이고, 주위의 창이 그 색을 입을 수도 있습니다.',
  'tour.visualizers.point1':
    '선택기 하나에 모두 모았습니다. 모양과 색을 바꿀 수 있는 무료 스타일 {styles}개와, 카테고리별 장면.',
  'tour.visualizers.point2':
    '갤러리를 둘러보고, FluidEQ의 샘플을 10초 동안 써 본 뒤, 마음에 드는 장면을 추가하세요.',
  'tour.visualizers.point3':
    '스타일을 자동으로 바꾸고, 전체 화면으로 보고, 보기에서 장면의 어택과 릴리스를 조절하세요.',
  'tour.visualizers.how':
    '그래프에서 스타일 이름을 클릭해 장면에서 하나를 고르거나, Plus → 장면에서 모두 둘러보세요.',
  'tour.visualizers.open': 'EQ 열기',
  'tour.visualizers.imageAlt':
    '밤의 호수와 산을 그린 장면 Alpine이 그래프의 EQ 곡선 아래에서 재생되고, 그 아래에 장면 네 개가 더 있는 모습.',
  'tour.lighting.kicker': '동적 조명',
  'tour.lighting.title': '장면에 맞춰 책상이 빛납니다',
  'tour.lighting.subtitle': '베타 · RGB 장치가 장면을 따라갑니다',
  'tour.lighting.lead':
    'Windows Dynamic Lighting과 Razer Chroma를 통해 키보드, 마우스, 마우스패드, 헤드셋, 스탠드가 그래프 장면의 색과 리듬을 따라갑니다.',
  'tour.lighting.point1':
    '장면마다 스타일 네 가지: 장면, 컬러 웨이브, 스펙트럼, 비트 물결.',
  'tour.lighting.point2':
    '장치마다 따로 조정하고, 음악이 멈추면 어떻게 할지 고르세요.',
  'tour.lighting.point3':
    '실시간 미리보기가 내 책상을 빛나는 모습 그대로 그립니다. 아직 베타이니, 장치가 어떻게 작동하는지 알려 주세요.',
  'tour.lighting.how':
    'Plus → 동적 조명을 열어 켠 다음, 그래프에 장면을 올리세요.',
  'tour.lighting.open': 'Plus 열기',
  'tour.lighting.imageAlt':
    'Neon City의 분홍, 보라, 청록으로 빛나는 키보드, 마우스, 마우스패드.',
  'tour.share.kicker': '모든 PC에서, 양방향으로',
  'tour.share.title': '컴퓨터끼리 오디오 공유',
  'tour.share.subtitle':
    '어느 컴퓨터 앞에 앉아 있든 그룹의 모든 컴퓨터 소리를 듣습니다',
  'tour.share.lead':
    '게임용 PC, 노트북, 그리고 네트워크의 다른 컴퓨터를 한 그룹으로 묶습니다. 어느 컴퓨터 앞에 앉아 있든 다른 컴퓨터의 소리를 무손실로, 암호화해서, 그 컴퓨터의 EQ를 거쳐 듣습니다.',
  'tour.share.pairLabel': '양방향',
  'tour.share.pairName': '각 컴퓨터가 다른 컴퓨터의 소리를 재생합니다',
  'tour.share.wireLabel': '무손실 · 암호화 · 사설 LAN',
  'tour.share.stepsTitle': '세 단계로 설정하기',
  'tour.share.step1Title': '한 컴퓨터에서 코드를 복사하세요',
  'tour.share.step1':
    '오디오 공유 탭을 열고 “컴퓨터 추가”, “코드 복사”를 차례로 누르세요. 코드는 항상 같습니다.',
  'tour.share.step2Title': '다른 컴퓨터에서 붙여넣고 연결하세요',
  'tour.share.step2':
    '그 컴퓨터에서 “컴퓨터 추가”를 누르고 “다른 컴퓨터의 코드”에 코드를 붙여넣은 뒤 “연결”을 누르세요. 나중에 연결하는 컴퓨터는 그룹 전체에 들어옵니다.',
  'tour.share.step3Title': '무엇을 어디로 보낼지 선택하세요',
  'tour.share.step3':
    '컴퓨터마다 “받기”와 “보내기”가 있고, “공유”를 끄면 모든 컴퓨터로 가는 내 소리가 꺼집니다. “내 믹스”에서 각각의 레벨을 맞춥니다. 일시 중지와 연결 해제는 컴퓨터별 메뉴에 있으며, 재생 막대의 버튼은 다른 컴퓨터에도 작동합니다.',
  'tour.share.fact1Title': '무손실',
  'tour.share.fact1':
    '처음부터 끝까지 Float32 PCM. 미디어 코덱도, 세대 손실도 없습니다.',
  'tour.share.fact2Title': '암호화됨',
  'tour.share.fact2':
    '모든 패킷을 AES-256-GCM으로 암호화합니다. 코드가 곧 열쇠이므로, 코드가 없으면 누구도 엿들을 수 없습니다.',
  'tour.share.fact3Title': '연결된 상태 유지',
  'tour.share.fact3':
    '다시 시작하거나, 절전 모드에 들어가거나, 네트워크가 끊기거나, 엔진을 바꿔도 그룹이 다시 연결됩니다. 자리에 없는 컴퓨터도 목록에 남습니다.',
  'tour.share.tip':
    '처음에는 작은 소리로 시작하세요. 여러 컴퓨터가 동시에 재생하면 소리가 더해집니다. 처음 연결하기 전에 볼륨을 낮추세요.',
  'tour.share.open': '오디오 공유 열기',
  'tour.library.kicker': '내 음악, 내 플레이어',
  'tour.library.title': '가지고 있는 음악을 위한 라이브러리',
  'tour.library.subtitle': '폴더를 넣으면 앨범이 됩니다',
  'tour.library.lead':
    'FluidEQ에 폴더를 알려 주면 태그와 커버 아트까지 포함해 안에 있는 모든 노래와 비디오를 읽고, 앨범, 아티스트, 장르, 노래, 폴더별로 둘러볼 수 있는 컬렉션으로 만듭니다. FluidEQ의 자체 플레이어로 재생하므로 EQ와 DSP 랙이 항상 적용됩니다.',
  'tour.library.point1':
    '같은 책장을 보는 세 가지 방법: 목록, 그리드, 커버 플로우. 컬렉션이 크면 첫 글자로 바로 이동할 수 있습니다.',
  'tour.library.point2':
    '“계속 재생”을 켜면 목록이 끝나도 같은 장르의 음악을 이어서 재생하는 다음 재생 목록.',
  'tour.library.point3':
    '재생목록과 항상 있는 즐겨찾기. 아무 노래나 마우스 오른쪽 버튼으로 클릭해 거기에, 또는 대기열에 추가하세요.',
  'tour.library.point4':
    'Auto EQ: 라이브러리에서 노래, 선택 항목 또는 앨범 전체에 자체 프리셋을 지정하면 그 음악이 재생될 때마다 그 프리셋으로 재생됩니다.',
  'tour.library.how':
    '라이브러리 탭을 열고 “폴더 추가”를 누르거나 페이지에 폴더를 놓은 뒤, 스캔이 끝날 때까지 기다리세요. 앨범, 아티스트, 장르, 노래, 폴더, 트리 중에서 고르고 재생을 누르세요.',
  'tour.library.open': '라이브러리 열기',
  'tour.dsp.kicker': '마스터링 랙',
  'tour.dsp.title': 'DSP 랙',
  'tour.dsp.subtitle': '단계 10개, 각각 전용 페이지로',
  'tour.dsp.lead':
    '스튜디오 효과를 모은 랙입니다. 노멀라이저, 노이즈 제거, 익사이터, Bass Forge, 이퀄라이저, Bass Punch, 스테레오 확장, 룸, 맥시마이저, 마스터와 라이브러리 트랙 사이의 크로스페이드가 있습니다. FluidEQ 엔진에서는 컴퓨터에서 재생되는 모든 소리에 적용되며, Equalizer APO에서는 라이브러리 재생에 적용됩니다. 각 단계에는 실시간 시각화가 있는 전용 페이지가 있고 대부분 프리셋도 제공합니다. 다섯 단계는 분리 듣기를 켜서 해당 효과가 더하는 소리만 들을 수 있습니다.',
  'tour.dsp.point1':
    '노이즈 제거는 재생되는 동안 히스, 험, 클릭을 복구하고, 신경망 음성 정리기는 라이브러리 트랙에서 작동합니다.',
  'tour.dsp.point2':
    'Bass Forge는 저음 아래에 진짜 한 옥타브를 더하고, Bass Punch는 저음의 어택, 서스테인, 울림을 다듬으며 믹스는 200%까지 올릴 수 있습니다.',
  'tour.dsp.point3':
    '6~31밴드(기본 15밴드) 파라메트릭 이퀄라이저: 최소 또는 선형 위상, 미드/사이드, 오버샘플링, 이름이 붙은 프리셋 100개 이상.',
  'tour.dsp.point4':
    'LUFS 라우드니스 목표와 트루 피크 보호, 스트리밍부터 바이닐까지의 용도별 프리셋, 음량이 아닌 소리를 비교하는 게인 매치를 갖춘 마스터.',
  'tour.dsp.how':
    'DSP 탭을 열고 프리셋에서 체인을 고른 뒤, 옆 탭에서 단계를 클릭해 켜세요. Equalizer APO를 사용 중이라면 먼저 라이브러리에서 곡을 재생하세요.',
  'tour.dsp.open': 'DSP 열기',
  'tour.output.kicker': '두 곳에서 동시에 재생',
  'tour.output.title': '두 번째 출력 프로필',
  'tour.output.subtitle': '헤드셋과 스피커를 동시에, 각각 자기 프로필로',
  'tour.output.lead':
    '헤드셋과 스피커를 서로 다른 EQ로 함께 재생하세요. 두 번째 출력은 기본 출력의 EQ를 거치기 전의 소리를 받아 자신의 저장된 프로필을 적용합니다. 라우팅 드라이버가 필요 없습니다.',
  'tour.output.point1':
    '두 번째 출력에서 다른 장치를 켜고 볼륨을 따로 맞추세요.',
  'tour.output.point2':
    '장치 아래에서 저장된 프로필을 고르거나, 옆의 {editSound}을 눌러 기본 출력을 바꾸지 않고 소리를 바꾸세요. 기본 출력의 튜닝은 그대로입니다.',
  'tour.output.point3':
    '한 번에 하나만 재생합니다. FluidEQ에서 재생을 시작하면 컴퓨터의 다른 재생이 일시 중지되고, 반대도 마찬가지입니다.',
  'tour.output.point4':
    '각 출력은 스스로 시간을 맞춥니다. 시작할 때 약 30 ms 늦고, 소리가 끊긴 뒤에만 조금 더 늘어나며, 지연은 밀리초로 표시됩니다. 오디오 공유로 재생하는 다른 컴퓨터의 소리도 포함됩니다.',
  'tour.output.how':
    'EQ 탭을 열고 오른쪽의 두 번째 출력을 펼치세요. 장치를 켜고 이름 아래에서 EQ 프로필을 고른 뒤 볼륨을 맞추세요. 지연은 그 아래에 표시됩니다.',
  'tour.output.open': 'EQ 열기',
  'tour.output.imageAlt':
    'BlackShark V2 Pro 헤드셋이 켜진 두 번째 출력 패널: EQ 프로필 선택기, 볼륨 슬라이더, 지연.',
  'tour.outputs.kicker': '출력마다 기억합니다',
  'tour.outputs.title': '출력마다 자기만의 사운드를 유지합니다',
  'tour.outputs.subtitle': '헤드폰과 스피커를 각각 알맞게 조정',
  'tour.outputs.lead':
    '헤드폰에서 스피커로 바꾸면 각 출력이 자기 사운드를 되찾습니다. EQ, 프리셋, 톤, 컷, DSP 랙, 룸, 음량 맞춤이 모두 출력마다 저장됩니다.',
  'tour.outputs.point1':
    '출력을 고르면 그 출력에 설정한 모든 것이 한꺼번에 돌아옵니다. 이제 헤드폰과 스피커가 하나의 프리셋이나 곡선을 함께 쓰지 않습니다.',
  'tour.outputs.point2':
    '두 번째 출력은 FluidEQ 엔진에서 자기만의 사운드로 바로 재생되며, 기본 출력은 이를 기다리지 않습니다. 옆의 {editSound}을 누르면 기본 출력을 바꾸지 않고 그 소리를 바꿀 수 있습니다.',
  'tour.outputs.point3':
    'Bluetooth 헤드폰은 출력 옆에 배터리가 표시되고, 두 번째 출력에는 얼마나 늦게 재생되는지 밀리초로 표시됩니다.',
  'tour.outputs.how':
    'EQ를 열고 오른쪽 {output}에서 출력을 고르세요. 그때부터 설정하는 모든 것이 그 출력에 남습니다. 두 번째 출력은 {secondOutput}에서 켜고 {editSound}을 누르세요.',
  'tour.outputs.open': 'EQ 열기',
  'tour.outputs.imageAlt':
    '헤드셋과 스피커가 있는 출력 카드: 각각 자기 프리셋, 곡선, DSP 단계로 번갈아 재생되고, 옆에서 두 번째 출력이 자기 사운드로 재생되며 배터리와 사운드 편집이 표시됩니다.',
  'tour.bands.kicker': '숫자로 보는 EQ',
  'tour.bands.title': '모든 밴드의 숫자를 그래프에서 바로',
  'tour.bands.subtitle': '곡선 위의 라벨, 옆에는 EQ 모드',
  'tour.bands.lead':
    '각 밴드의 주파수, Q, 게인을 그 점 위에 표시할 수 있으며, 라벨은 서로 겹치지 않습니다. EQ 모드가 그래프 위가 아니라 옆에 있으므로, 재생 방식을 바꾸는 동안에도 곡선이 계속 보입니다.',
  'tour.bands.point1':
    '라벨은 점의 바로 위나 아래에 놓이고 서로 겹치지 않습니다. 밴드를 드래그하는 동안에는 그대로 있다가, 자리가 나면 제자리로 돌아갑니다.',
  'tour.bands.point2':
    '{eqMode}는 옆 패널의 첫 번째 카드이며, {yourEq}와 {corrections}이 각각 탭으로 있습니다. 그래프 위의 버튼을 누르면 이 카드가 보이도록 이동합니다.',
  'tour.bands.point3':
    '모든 핸들, 슬라이더, 손잡이를 키보드로 조작할 수 있고, 슬라이더를 움직이면 곡선도 같은 프레임에 다시 그려집니다.',
  'tour.bands.how':
    'EQ를 열고 그래프 위에서 {view} → {everything}를 고르거나 {shortcut}를 누른 뒤 밴드를 움직여 보세요. 숫자가 따라옵니다. {eqMode}는 오른쪽 패널 맨 위에 있습니다.',
  'tour.bands.open': 'EQ 열기',
  'tour.bands.imageAlt':
    '각 밴드의 주파수, Q, 게인이 점 위에 쌓여 있는 EQ 그래프. 화살표 키로 밴드 하나가 움직이고, 곡선 아래 EQ 모드 카드에 내 EQ와 보정이 있습니다.',
  'tour.bands.shortcut': 'Ctrl+W',
  'tour.ears.kicker': '밴드 하나, 두 귀',
  'tour.ears.title': '귀마다 따로 튜닝하기',
  'tour.ears.subtitle': '밴드 메뉴의 ‘왼쪽 + 오른쪽’',
  'tour.ears.lead':
    '밴드를 마우스 오른쪽 버튼으로 클릭하고 {split}을 고르세요. 같은 주파수에서 귀마다 하나씩 두 밴드가 되고, 각각 따로 움직일 수 있습니다. 왼쪽 귀의 곡선은 실선, 오른쪽 귀의 곡선은 점선입니다.',
  'tour.ears.point1':
    '{both}를 고르면 두 밴드가 주파수와 게인의 중간 지점에서 다시 합쳐집니다. {reset}과 {clear}도 둘을 합칩니다.',
  'tour.ears.point2':
    '{delete}는 기본 EQ와 DSP 랙의 같은 메뉴에 있으며, 한 번 더 눌러야 삭제됩니다.',
  'tour.ears.point3':
    'Squiglink 곡선을 한쪽 귀에만 가져올 수 있습니다. {importInto}에서 왼쪽이나 오른쪽만 고르면 다른 쪽 귀는 그대로입니다.',
  'tour.ears.how':
    'EQ를 열고 그래프에서 밴드를 마우스 오른쪽 버튼으로 클릭한 뒤 {split}을 고르세요. DSP 랙의 이퀄라이저도 스테레오에 적용될 때 같은 메뉴가 있습니다.',
  'tour.ears.open': 'EQ 열기',
  'tour.ears.imageAlt':
    '밴드 하나가 왼쪽 귀와 오른쪽 귀 밴드로 나뉘어 멀어졌다가 가운데에서 다시 합쳐지는 EQ 그래프. 왼쪽 귀의 곡선은 실선, 오른쪽은 점선이며, 옆의 밴드 메뉴에 양쪽 귀와 왼쪽 + 오른쪽이 있습니다.',
  'tour.film.eachEar.intro':
    'FluidEQ의 각 밴드를 이제 왼쪽 귀와 오른쪽 귀에 다르게 적용할 수 있습니다.',
  'tour.film.eachEar.menu':
    '밴드를 마우스 오른쪽 버튼으로 클릭하여 메뉴를 여세요.',
  'tour.film.eachEar.split':
    '왼쪽 + 오른쪽을 선택하세요. 밴드가 귀마다 하나씩 두 개로 나뉩니다.',
  'tour.film.eachEar.lines':
    '각 밴드를 따로 드래그하세요. 실선은 왼쪽 귀, 점선은 오른쪽 귀입니다.',
  'tour.film.eachEar.sliders':
    '각 귀에는 L 또는 R로 표시된 별도의 슬라이더도 있습니다.',
  'tour.film.eachEar.join':
    '다시 합치려면 양쪽 귀를 선택하세요. 두 밴드가 중간 지점에서 하나로 합쳐집니다.',
  'tour.film.sound.intro':
    'FluidEQ에서 바꾼 설정은 즉시, 부드럽게 소리에 반영됩니다.',
  'tour.film.sound.glide':
    '음악이 재생되는 동안 밴드를 움직여 보세요. 변화가 부드럽게 이어져 클릭 노이즈가 들리지 않습니다.',
  'tour.film.sound.precise':
    'EQ 모드 메뉴의 고음은 정밀로 설정되어 있습니다. 모든 밴드가 20킬로헤르츠까지 그래프에 그려진 그대로 적용됩니다.',
  'tour.film.sound.classic':
    'Equalizer APO와 같은 방식으로 밴드를 만들려면 클래식을 선택하세요.',
  'tour.film.games.intro':
    '게이밍 랩은 게임마다 고유한 사운드를 주고, 모두 한곳에서 조정합니다.',
  'tour.film.games.add':
    '게임 추가를 누르고 이 PC에 있는 게임 중에서 선택하세요.',
  'tour.film.games.profile':
    '게이밍 프로필에서 시작합니다. 게임 종류에 맞춘 프로필이나 해당 게임 전용 프로필입니다.',
  'tour.film.games.try':
    '지금 사용해 보기를 누르세요. 게임 고유의 사운드가 재생되고, 지연을 줄이도록 게임 모드가 켜집니다.',
  'tour.film.games.tune':
    '게임 필터, EQ와 커브까지 원하는 부분을 바로 여기서 조정하세요.',
  'tour.film.games.presets':
    '모든 DSP 단계에 게임용으로 조정된 프리셋이 있습니다.',
  'tour.film.games.save':
    '조정한 사운드를 나만의 프로필로 저장하거나, 원래 상태에서 다시 시작하세요.',
  'tour.film.games.front':
    '게임이 앞으로 나오면 해당 사운드가 자동으로 켜집니다.',
  'tour.film.games.eqPage':
    'EQ 페이지에 어떤 게임이 재생 중인지 프리셋과 함께 표시됩니다.',
  'tour.film.games.closed': '게임을 닫으면 음악용 사운드가 돌아옵니다.',
  'tour.film.compact.intro':
    '재생 조작만 필요할 때는 FluidEQ를 작은 플레이어로 접을 수 있습니다.',
  'tour.film.compact.go':
    '상단의 플레이어 버튼을 누르면 창이 컴팩트 플레이어로 바뀝니다.',
  'tour.film.compact.eq':
    'EQ도 함께 사용할 수 있습니다. 노브를 돌리면 즉시 소리가 바뀝니다.',
  'tour.film.compact.back': '한 번 누르면 전체 창으로 돌아옵니다.',
  'tour.film.deleteImport.intro':
    '두 가지 작은 개선으로 EQ를 더 안심하고 편집할 수 있습니다.',
  'tour.film.deleteImport.asks':
    '이제 밴드 삭제를 누르면 먼저 확인합니다. 한 번 더 눌러야 실제로 삭제됩니다.',
  'tour.film.deleteImport.oneEar':
    '한쪽 귀에만 가져올 수도 있습니다. 가져올 대상을 연 뒤 왼쪽 귀를 선택하세요.',
  'tour.film.deleteImport.otherEar':
    '왼쪽 귀만 교체되고 오른쪽 귀는 그대로 유지됩니다.',
  'tour.film.outputs.intro':
    '컴퓨터의 각 출력은 자신만의 사운드 설정을 기억합니다.',
  'tour.film.outputs.each':
    '스피커에서 헤드폰으로 전환하면 헤드폰의 EQ로 바뀝니다.',
  'tour.film.outputs.back':
    '다시 전환하면 스피커가 이전 설정 그대로 재생됩니다.',
  'tour.film.outputs.second':
    '두 번째 출력으로 동시에 재생하면서 별도의 사운드를 적용할 수도 있습니다.',
  'tour.film.outputs.edit':
    '사운드 편집을 누르면 기본 출력의 재생을 유지한 채 여기서 바로 조정할 수 있습니다.',
  'tour.film.dsp.intro': 'DSP 랙은 EQ 뒤에서 모든 소리를 다듬습니다.',
  'tour.film.dsp.preset': '프리셋 하나를 고르면 전체 랙이 한 번에 설정됩니다.',
  'tour.film.dsp.stages':
    '각 단계에는 모든 조작 항목을 볼 수 있는 전용 페이지가 있습니다.',
  'tour.film.dsp.meters':
    '미터가 음악에 맞춰 움직여 효과의 동작을 확인할 수 있습니다.',
  'tour.film.deesser.intro':
    'DSP 랙에 날카로운 S 발음을 줄여 주는 디에서가 추가되었습니다.',
  'tour.film.deesser.cuts':
    '팟캐스트 및 음성 같은 프리셋을 선택하세요. 날카로운 S 발음을 줄이고 주황색으로 표시하며 심벌 소리는 그대로 유지합니다.',
  'tour.film.deesser.isolate':
    '분리 듣기를 누르면 제거되는 소리만 들을 수 있습니다.',
  'tour.film.headphones.intro':
    'FluidEQ는 다른 사람이 측정한 데이터를 이용하여 헤드폰을 보정할 수 있습니다.',
  'tour.film.headphones.search':
    '헤드폰 보정을 열고 OPRA 라이브러리에서 헤드폰을 검색하세요.',
  'tour.film.headphones.measure':
    '측정값을 선택하세요. 각 항목에 측정한 사람이 표시됩니다.',
  'tour.film.headphones.applied':
    '헤드셋 EQ 적용을 누르세요. 보정이 별도의 레이어에 적용되고 기존 밴드는 그대로 유지됩니다.',
  'tour.film.headphones.paste':
    'Squiglink에서 내보낸 내용을 붙여넣을 수도 있습니다.',
  'tour.film.headphones.ears':
    'EQ로 적용하여 양쪽 귀 또는 한쪽 귀에 사용할 수 있습니다.',
  'tour.film.headphones.curve': '또는 별도의 곡선으로 적용할 수 있습니다.',
  'tour.film.karaoke.intro':
    '노래방은 FluidEQ를 내 노래를 위한 무대로 바꿔 줍니다.',
  'tour.film.karaoke.open':
    '노래 열기를 누르고 곡과 가사 파일을 함께 선택하세요.',
  'tour.film.karaoke.words':
    '재생을 누르면 노래에 맞춰 가사가 한 단어씩 강조됩니다.',
  'tour.film.karaoke.pitch':
    '아래의 피치 가이드에는 불러야 할 음표가 표시됩니다. 마이크를 켜면 내 목소리의 음정도 볼 수 있습니다.',
  'tour.film.maker.intro':
    '노래방 제작 도구로 곡을 노래방 파일로 만들 수 있습니다.',
  'tour.film.maker.timeline':
    '곡을 불러온 뒤 만들기를 누르세요. 곡의 모든 가사와 음표가 타임라인에 표시됩니다.',
  'tour.film.maker.play':
    '재생하면 재생 헤드가 가사와 음표를 따라 움직입니다. 원하는 항목을 드래그하여 타이밍이나 음높이를 수정하세요.',
  'tour.film.maker.use':
    '제작 도구가 가수의 목소리를 분석하여 곡을 자동으로 준비할 수도 있습니다. 결과가 만족스러우면 플레이어에서 사용을 누르세요.',
  'tour.film.looks.intro':
    'EQ 아래의 스펙트럼을 원하는 모습으로 꾸밀 수 있습니다.',
  'tour.film.looks.open': '그래프 도구 모음에서 새 스타일을 누르세요.',
  'tour.film.looks.forms':
    '화살표로 LED 막대, 네온 막대, 스카이라인, 유리 타워 등 여러 형태를 살펴보세요.',
  'tour.film.looks.shape':
    '그런 다음 모양을 다듬으세요. 조각 수로 막대 개수를 정하고 색상, 간격, 움직임도 직접 설정할 수 있습니다.',
  'tour.film.looks.save':
    '저장을 누르면 내 스타일로 보관할 수 있고 파일로 공유할 수도 있습니다.',
  'tour.walkthrough.kicker': '전체 둘러보기',
  'tour.walkthrough.title': '비디오 하나로 보는 FluidEQ의 모든 것',
  'tour.walkthrough.subtitle': '처음부터 끝까지 보기',
  'tour.walkthrough.lead':
    '처음 끌어 보는 밴드부터 장면까지, FluidEQ가 하는 모든 것을 안내합니다. 각 부분을 쓰는 방법은 음성으로 설명합니다.',
  'tour.film.walkthrough.intro': '비디오 하나로 보는 FluidEQ의 모든 것',
  'tour.film.engine.intro':
    'FluidEQ에는 자체 오디오 엔진이 있습니다. 컴퓨터에서 재생되는 모든 소리에 EQ와 DSP 랙을 적용합니다.',
  'tour.film.engine.choose':
    '오른쪽 위의 작업 메뉴를 열고 엔진 카드를 누르세요. FluidEQ 엔진을 선택하면 됩니다.',
  'tour.film.engine.rack':
    '그런 다음 DSP를 열고 프리셋을 선택하세요. 게임, 브라우저, 음악 앱의 소리가 모두 이 랙을 거쳐 재생됩니다.',
  'tour.film.library.intro':
    '라이브러리는 내가 가진 음악을 EQ를 거쳐 재생합니다.',
  'tour.film.library.albums': '앨범이 표지로 표시됩니다. 화살표로 넘겨 보세요.',
  'tour.film.library.album': '앨범을 클릭하면 수록된 모든 곡을 볼 수 있습니다.',
  'tour.film.library.play':
    '재생을 누르면 다른 소리와 동일한 EQ 및 DSP 랙을 거쳐 재생됩니다.',
  'tour.film.soundOn': '소리를 켜세요',
  'tour.film.soundOff': '소리 끄기',
  'tour.film.watch': '비디오 보기',
  'tour.film.close': '비디오 닫기',
  'tour.film.unavailable':
    '지금은 이 동영상을 재생할 수 없습니다. 나중에 다시 시도해 주세요.',
  'tour.deesser.kicker': '더 부드러운 치찰음',
  'tour.deesser.title': 'DSP 랙의 디에서',
  'tour.deesser.subtitle': '날카로운 치찰음은 줄이고 심벌즈는 그대로',
  'tour.deesser.lead':
    '{deEsser}는 목소리의 날카로운 S, T, SH 소리를 그 소리가 날 때만 줄이고, 심벌즈와 하이햇, 나머지 고음은 그대로 둡니다.',
  'tour.deesser.point1':
    '노래 자체의 레벨을 기준으로 S를 찾으므로 조용한 곡과 큰 곡을 똑같이 다루며, 무엇을 잡았고 얼마나 줄였는지 모두 볼 수 있습니다.',
  'tour.deesser.point2':
    'S를 이루는 주파수만, 그 위 전체를, 또는 목소리 전체를 줄이도록 고를 수 있고, {isolate}를 켜면 줄인 소리만 들립니다.',
  'tour.deesser.point3':
    '{speech}, {podcast}, {audiobook} 프리셋에서는 자동으로 켜집니다. 이제 랙의 모든 필터에 나만의 프로필을 저장할 수 있습니다.',
  'tour.deesser.how':
    'DSP를 열고 왼쪽 목록에서 {deEsser}를 고르거나 {podcast} 프리셋을 고르세요. 프로필에서 시작해 S가 모두 잡힐 때까지 {sensitivity}를 올리세요.',
  'tour.deesser.open': 'DSP 열기',
  'tour.deesser.imageAlt':
    '옆으로 흘러가는 디에서의 띠: 목소리의 S마다 작동이 시작되는 선 위로 솟고, 줄어든 양이 그 아래에 호박색으로 매달립니다. 하이햇은 회색으로 그대로 남습니다. 위에는 스펙트럼을 고른 단계가, 아래에는 음성, 팟캐스트, 오디오북이 있습니다.',
  'tour.chat.kicker': '말로 장면 만들기',
  'tour.chat.title': '바꿀 것을 말하고, 무대에서 바로 확인하세요',
  'tour.chat.subtitle': '스튜디오 무대 옆에서 나누는 대화',
  'tour.chat.lead':
    '이제 {studio}의 무대 옆에 채팅이 있습니다. 장면의 모습, 음악에 맞춰 움직이는 방식, 색이나 빛 등 바꿀 것을 말하면, 내 AI가 장면을 편집하면서 버전마다 무대에서 재생합니다.',
  'tour.chat.point1':
    '답변마다 그때 만든 버전이 남아 있어 {bringBack}로 이전 버전을 되살릴 수 있습니다. 장면마다 지난 채팅도 보관됩니다.',
  'tour.chat.point2':
    '{attach}를 누르면 장면 이미지가 메시지와 함께 전송되고, 그 위에 그려서 원하는 것을 보여 줄 수 있습니다. 작업 중에 보낸 메시지는 대기했다가 함께 전달됩니다.',
  'tour.chat.point3':
    '이 컴퓨터에 설치된 Claude Code에서 내 요금제로 실행되며, 한도가 얼마나 남았는지 보여 줍니다.',
  'tour.chat.how':
    '{plus}를 열고 옆 메뉴에서 {studio}를 고른 뒤, 장면을 선택하거나 새로 시작하고 무대 옆 상자에 입력하세요.',
  'tour.chat.open': 'Plus 열기',
  'tour.chat.imageAlt':
    '스튜디오의 무대와 채팅: 스네어에 맞춰 무대 조명을 번쩍이게 해 달라는 요청, 하나씩 표시되는 답변 단계, 되돌리기가 있는 버전 2, 그리고 버전 2가 재생되며 번쩍이기 시작하는 조명.',
  'tour.chat.ask': '스네어에 맞춰 무대 조명이 번쩍이게 해 줘.',
  'tour.chat.reply':
    '완료: 스네어가 울릴 때마다 두 스포트라이트가 흰색으로 번쩍였다가 다시 분홍색으로 돌아갑니다.',
  'tour.myCurves.kicker': '나만의 곡선',
  'tour.myCurves.title': 'OPRA 옆에 생긴 나만의 곡선 목록',
  'tour.myCurves.subtitle': '내 곡선을 보관하고, 이름을 붙이고, 다시 쓰기',
  'tour.myCurves.lead':
    '{eqPresets} 페이지의 OPRA 라이브러리 옆에 {myCurves}이 생겼습니다. 다시 쓰고 싶은 모든 곡선을 이름과 모양 그림과 함께 모아 둡니다. Squiglink에서 내보낸 파일, .txt 파일, 지금의 EQ, 또는 OPRA 항목에서 추가하세요.',
  'tour.myCurves.point1':
    '{applyCurve}을 누르면 곡선이 헤드폰 보정으로 재생되며, 강도와 스위치가 따로 있습니다. {applyEq}을 누르면 대신 밴드가 EQ에 들어갑니다.',
  'tour.myCurves.point2':
    '{myCurves}의 {squiglink} 바로가기를 누르면 가져오기 미리보기가 열리고, {save}을 누르면 나중에 쓸 수 있게 보관됩니다.',
  'tour.myCurves.point3':
    '{exportList}로 목록 전체를 파일 하나에 담아 백업하거나 다른 컴퓨터로 옮길 수 있습니다. {importList}로 다시 읽으면 빠진 항목을 알려 줍니다.',
  'tour.myCurves.how':
    'EQ 아래의 {eqPresets}을 열고 {myCurves}에서 {add}를 누르세요.',
  'tour.myCurves.open': '헤드폰 보정 열기',
  'tour.myCurves.imageAlt':
    '헤드폰 보정 페이지의 내 곡선: 헤드폰 곡선 네 개가 이름, 출처, 추가한 날짜, 모양 그림과 함께 나열되어 있습니다. Squiglink에서 방금 저장한 곡선이 맨 위에 나타나 헤드폰 보정으로 재생됩니다.',
  'tour.songs.kicker': '노래마다 어울리는 사운드',
  'tour.songs.title': '내 취향을 기억하는 노래',
  'tour.songs.subtitle': '한 번 조정하면 들을 때마다 그대로',
  'tour.songs.lead':
    '{songSound}을 켜면 노래가 끝날 때의 프리셋, 톤, EQ가 다음에 재생할 때, 조정했던 그 출력에서 돌아옵니다.',
  'tour.songs.point1':
    '노래가 재생되는 동안 프리셋이나 톤, 밴드를 바꾸면 그 상태가 저장됩니다. 건드리지 않은 노래에는 아무것도 저장되지 않습니다.',
  'tour.songs.point2':
    '돌아올 때는 노래 이름과 적용된 설정을 알려 주는 알림이 뜨고, 거기에 {undo}와 {forget}가 있습니다.',
  'tour.songs.point3':
    '노래가 끝나면 이전 사운드로 돌아갑니다. 출력마다 따로 기억하므로, 같은 노래도 헤드폰과 스피커에서 다르게 들리게 할 수 있습니다.',
  'tour.songs.how':
    'EQ를 열고 오른쪽 {output}에서 {songSound}을 켜세요. 노래를 재생하면서 프리셋을 고르거나 톤을 돌린 뒤, 노래가 끝나게 두거나 다음 곡으로 넘기세요.',
  'tour.songs.open': 'EQ 열기',
  'tour.songs.imageAlt':
    '차례로 재생되는 노래 네 곡의 대기열. 세 곡에는 마지막에 쓴 프리셋과 곡선이 있고 한 곡은 조정한 적이 없습니다. 위에는 기억된 노래가 띄우는 알림이 있고 실행 취소와 이 노래 잊기가 있습니다.',
  'tour.looks.kicker': '나만의 장면',
  'tour.looks.title': '그래프를 위한 나만의 스타일',
  'tour.looks.subtitle': '나만의 형태, 색, 움직임',
  'tour.looks.lead':
    'EQ 아래의 스펙트럼을 원하는 대로 그릴 수 있습니다. LED와 네온 막대부터 테라스, 스카이라인, 유리 타워까지 {forms}가지 형태 중 하나를 고르고, 자체 자동 색상이나 주파수, 레벨, 열에 따라 색을 입히고, 얼마나 빨리 반응하고 피크가 얼마나 머무를지 정하고, 피크를 불꽃, 혜성, 물결로 표시하세요. 나만의 스타일로 저장하고 파일로 공유할 수 있습니다.',
  'tour.looks.point1':
    '형태 {forms}가지, 각각 자체 조절 항목이 있습니다. 조각, 간격, 채움, 굵기, 그리고 채울지 선으로 그릴지.',
  'tour.looks.point2':
    '각 형태를 자체 자동 색상으로, 직접 고른 색 그라데이션으로 주파수·레벨·열에 따라, 또는 단색으로 칠하세요.',
  'tour.looks.point3':
    '어택과 릴리스로 움직임을 정하고, 빛나는 피크, 채워진 피크, 12가지 피크 표시로 타격감을 표현합니다.',
  'tour.looks.point4':
    '빛 효과는 모든 모드에서 작동하고, 스타일은 파일로 내보내고 가져올 수 있습니다.',
  'tour.looks.how':
    'EQ 탭의 그래프 도구 모음에서 “스타일 수정”을 누르세요. 선택기에서 형태를 고르거나 Space를 눌러 차례로 넘기고, 음악이 재생되는 동안 색과 움직임을 조절한 뒤 저장하세요.',
  'tour.looks.open': 'EQ 열기',
  'tour.karaoke.kicker': '집이 곧 무대',
  'tour.karaoke.title': '음정 가이드가 있는 노래방',
  'tour.karaoke.subtitle': '내 노래, 내 가사, 내 마이크',
  'tour.karaoke.lead':
    '노래를 넣으면, 가사 파일이 있든 없든 FluidEQ가 짝을 맞춰 재생목록을 만들고, 커버 아트나 비디오 위에 시간에 맞춘 가사를 보여 주고, 마이크를 들으며 멜로디 위에 내 음정을 그립니다. 모든 것은 이 컴퓨터에만 있으며, 마이크 소리는 녹음되거나 다시 재생되지 않습니다.',
  'tour.karaoke.point1':
    'FluidEQ가 제작 도구에서 노래의 목소리를 분리하면 가이드 보컬 슬라이더를 쓸 수 있습니다. 반주만 듣는 것부터 원곡 전체까지 조절되며, 반주 파일이 따로 필요 없습니다.',
  'tour.karaoke.point2':
    '음정 레인: 노래의 음표는 블록으로, 내 목소리는 그 위에 실시간 선으로 표시되며, 높음, 정확함, 낮음을 알려 줍니다.',
  'tour.karaoke.point3':
    '끝나면 연습할 부분을 정리한 공연 리뷰가 나오고, 카운트인과 함께 다시 도전할 수 있습니다.',
  'tour.karaoke.point4':
    'LRC, 단어 타이밍이 있는 확장 LRC, 음절과 음정이 있는 UltraStar를 MP3, FLAC, WAV, OGG, M4A 등과 함께 읽습니다. 번역된 가사와 추정한 기타 코드도 표시됩니다.',
  'tour.karaoke.how':
    '노래방 탭을 열고 “노래 열기” 또는 “폴더 추가”를 누르세요. 재생목록에서 곡을 고르고, 마이크를 켜고, 음정 가이드를 표시한 뒤 재생을 누르세요.',
  'tour.karaoke.open': '노래방 열기',
  'tour.maker.kicker': '직접 만들기',
  'tour.maker.title': '노래방 제작 도구',
  'tour.maker.subtitle': '어떤 노래든 노래방 파일이 됩니다',
  'tour.maker.lead':
    '노래방 탭 안에 있는 완전한 제작 스튜디오입니다. 음악에서 목소리를 분리하고, 이 컴퓨터의 음성 모델로 가사와 타이밍을 읽고, 멜로디 음표를 감지하는 모든 작업을 알아서 할 수 있습니다. 또는 확대·축소되는 타임라인에서 직접 탭하고, 녹음하고, 그려서 타이밍을 맞출 수도 있습니다. 모든 것이 이 컴퓨터에서 실행됩니다.',
  'tour.maker.point1':
    '“이 노래 자동 설정”: 목소리를 분리한 뒤 가사와 타이밍을 읽습니다. 백그라운드에서 계속하게 할 수도 있습니다.',
  'tour.maker.point2':
    '분리한 트랙인 목소리와 반주를 보관하고, 각각 MP3로도 저장할 수 있습니다.',
  'tour.maker.point3':
    '세밀하게 다듬는 도구: 단어 탭하기, 줄 시작 녹음, 시작과 길이를 보여 주는 단어 속성, 단어를 음절로 나누기.',
  'tour.maker.point4':
    '음정 그리드에 멜로디를 그리고 골든 노트를 표시한 뒤, FluidEQ 프로젝트, UltraStar TXT, LRC, 확장 LRC 또는 반주 트랙으로 내보내세요.',
  'tour.maker.how':
    '노래방에서 노래를 불러온 뒤 “만들기”를 누르세요. 마법사에서 “자동 설정”을 수락하고, 타임라인에서 가사를 고친 다음 “플레이어에서 사용”과 “내보내기”를 누르세요.',
  'tour.maker.open': '노래방 열기',
  'tour.media.kicker': '내 EQ로 듣는 웹',
  'tour.media.title': '온라인 미디어',
  'tour.media.subtitle': 'YouTube, YouTube Music, Bandcamp, Twitch, Suno',
  'tour.media.lead':
    '스트리밍 사이트용 내장 플레이어이므로, 온라인에서 보고 듣는 것이 별도 브라우저가 아니라 내 EQ를 거칩니다. 다섯 개 사이트가 들어 있고 각각 자체 검색이 있으며, 사이트 밖으로 나가는 링크는 멈추고 “브라우저에서 열기”를 선택할 수 있게 합니다.',
  'tour.media.point1':
    '열려 있는 사이트를 바로 검색하는 검색창 하나. 최근 검색어는 지울 수 있습니다.',
  'tour.media.point2':
    '한 번만 로그인하세요. 로그아웃할 때까지 플레이어가 로그인을 유지합니다.',
  'tour.media.point3':
    '이어 보기: 마지막 페이지와 보던 위치를 기억해 그곳으로 다시 데려갑니다.',
  'tour.media.point4':
    '다운로드할 때는 진행 상황이 표시되고 끝나면 “폴더에 표시”가 나타납니다. 도구 모음 끝의 문 모양 로그아웃 버튼을 한 번 누르면 모든 쿠키와 로그인이 지워집니다.',
  'tour.media.how':
    '온라인 미디어 탭을 열고 맨 위 줄에서 사이트를 고른 뒤, 검색창에 입력하고 검색을 누르세요. 뒤로, 앞으로, 새로고침은 브라우저와 똑같이 작동합니다.',
  'tour.media.open': '온라인 미디어 열기',
  'tour.studio.free': '모든 계정에 무료',
  'tour.film.englishAudio': '영어 음성 · 번역 자막',
  'tour.karaokeBackground.title': '가사 뒤에 펼쳐지는 장면',
  'tour.karaokeBackground.subtitle': '선택한 스타일을 노래방 무대에',
  'tour.karaokeBackground.lead':
    '노래방 배경으로 장면이나 기본 스타일을 선택하세요.',
  'tour.karaokeBackground.how':
    'EQ의 {looks}에서 원하는 스타일이나 장면을 선택한 다음, 노래방에서 {showGraph} 버튼을 누르세요.',
  'tour.karaokeBackground.open': '노래방 열기',
  'tour.karaokeBackground.imageAlt':
    '노래방 배경 설정 버튼과 가사 뒤에 펼쳐진 장면.',
  'tour.karaokeBackground.lyric': '우리 노래로 이 밤을 밝혀요',
  'tour.tray.kicker': '로그인부터 조용하게',
  'tour.tray.title': 'FluidEQ가 알림 영역에서 시작합니다',
  'tour.tray.subtitle': '로그인한 순간부터, 창 없이 나만의 소리',
  'tour.tray.lead':
    '‘{startup}’을 켜 두면 FluidEQ는 Windows에 로그인할 때 알림 영역에서 시작해, 창을 띄우지 않고도 첫 순간부터 소리를 다듬습니다.',
  'tour.tray.point1':
    'EQ, 프리셋, 출력마다의 소리가 아무것도 열지 않아도 첫 곡부터 적용됩니다.',
  'tour.tray.point2':
    '알림 영역 아이콘을 누르면 창이 열리고, 창의 닫기 버튼을 누르면 다시 알림 영역으로 돌아갑니다.',
  'tour.tray.point3': 'FluidEQ를 직접 열면 지금처럼 창이 열립니다.',
  'tour.tray.how': '여기서 켜거나, 메뉴(세 줄) 맨 아래에서 켤 수 있습니다:',
  'tour.tray.imageAlt':
    'Windows 작업 표시줄 알림 영역의 FluidEQ 아이콘과, 그 위에 FluidEQ가 소리를 다듬고 있음을 알려 주는 카드.',
  'tour.tray.card': '모든 앱의 소리를 다듬는 중',
  'tour.languages.kicker': '12개 언어',
  'tour.languages.title': '이제 한국어와 번체 중국어로',
  'tour.languages.subtitle': '한국어와 繁體中文이 새로 합류했습니다',
  'tour.languages.lead':
    'FluidEQ는 12개 언어를 지원합니다. 대만, 홍콩, 마카오에서는 번체 중국어가 선택되며, 직접 고른 언어는 언제나 그대로 유지됩니다.',
  'tour.languages.point1':
    '창 전체와 도움말, 새로운 소식, 설치 프로그램이 두 언어를 모두 지원합니다.',
  'tour.languages.point2':
    '목록에서 각 언어가 자기 이름으로 표시되므로 언제든 내 언어를 찾을 수 있습니다.',
  'tour.languages.point3':
    '중국 본토와 싱가포르에서는 간체 중국어가 그대로 쓰입니다.',
  'tour.languages.how': '메뉴(세 줄) 맨 아래에서 고르세요:',
  'tour.languages.imageAlt':
    'FluidEQ가 지원하는 12개 언어를 각자의 문자로 보여 주고, 한국어와 번체 중국어에 새 표시를 한 그림.',
  'tour.v23.also': '2.3의 다른 변경 사항',
  'tour.v23.engineKey':
    '메뉴에서 켜기/끄기 키를 골라 다른 앱이 앞에 있어도 FluidEQ의 모든 처리를 전환하세요. 카드가 전환을 알려 줍니다.',
  'tour.v23.profiles':
    '게임 목록은 크기를 조절하거나 접을 수 있고, 전환 알림에는 사운드 이름이 표시됩니다. 게임, 곡선, 체인으로 프로필을 찾을 수 있으며 저장한 프로필도 곡선과 게임 필터 레벨을 보여 줍니다.',
  'tour.v23.dsp':
    '기본 음악 및 장르 프리셋을 더 또렷하고 힘 있는 소리와 더 일관된 청취 경험을 위해 새롭게 조정하고 83개 장르의 측정값을 갱신했습니다. 다이내믹스는 세 대역에서 작은 소리를 높이고, 더 깨끗한 맥시마이저는 저음을 유지하며, 트루 피크는 곡마다 하나의 게인을 씁니다.',
  'tour.v23.help':
    '로컬 검색은 대소문자, 악센트, 공백과 문장부호를 구분하지 않습니다. 도움말에는 2.2 둘러보기와 전체 릴리스 노트가 있고, 정보 화면에는 섹션 링크와 사용 가능한 경우 후원 QR 코드가 있습니다.',
  'tour.v23.forum':
    '포럼의 각 게시판은 보지 않은 활동을 세고 이슈는 열린 이슈만 셉니다. 미완성 주제와 답글도 저장됩니다.',
  'tour.v23.layout':
    '헤더의 맨 앞은 장면, 마지막은 온라인 미디어로 바뀌었습니다. 컴팩트 플레이어의 게임 이름은 짧게 표시되고, 볼륨 수치는 안정적이며, 게임 추가 버튼은 항상 보이고 스크롤바는 가장자리에 붙습니다.',
} satisfies Partial<Dictionary>;

export default tour;
