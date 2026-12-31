// 2.6의 새로운 기능 (`renderer/components/featureTour/release26.tsx`, `release26Visuals.tsx`).
const tour26 = {
  'tour.v26.window.name': '새 창',
  'tour.v26.window.subtitle': '평평하고 차분하게, 다크 또는 화이트로',
  'tour.v26.window.kicker': 'FLUIDEQ 2.6',
  'tour.v26.window.title': '창 전체를 새롭게',
  'tour.v26.window.lead':
    '모든 페이지가 평평하고 차분하며, 완전히 어두운 창부터 완전히 흰 창까지 고를 수 있고, 색조에는 두 번째 색이 생겼습니다.',
  'tour.v26.window.hint':
    '핸들을 창 위로 드래그하면 다크에서 화이트로 바뀝니다.',
  'tour.v26.window.seamLabel': '화이트와 다크의 경계',
  'tour.v26.window.seamValue': '화이트 {percent}%',
  'tour.v26.window.white': '화이트',
  'tour.v26.window.dark': '다크',

  'tour.v26.autoEq.name': 'Auto EQ',
  'tour.v26.autoEq.subtitle': '노래마다 자기만의 사운드',
  'tour.v26.autoEq.kicker': 'EQ · AUTO EQ',
  'tour.v26.autoEq.title': '모든 노래가 제 사운드로 재생됩니다',
  'tour.v26.autoEq.lead':
    '하나의 패널이 각 노래의 사운드를 정합니다. 사운드를 저장한 노래는 그 사운드로, 사운드를 지정한 앨범은 모든 노래가 그 사운드로, 그 밖의 노래는 내 사운드를 마지막으로 둔 그대로 재생됩니다.',
  'tour.v26.autoEq.point1':
    '재생 중인 노래와 그 사운드의 주인: 노래 자체, 앨범, 또는 나.',
  'tour.v26.autoEq.point2':
    '노래 사운드와 앨범 사운드, 각각의 스위치, 그리고 이 노래에 저장.',
  'tour.v26.autoEq.point3':
    '스마트 보정은 노래마다 한 번 측정하고, 안정되면 그 보정을 유지합니다. 어떤 프리셋 위에도 적용됩니다.',
  'tour.v26.autoEq.open': 'EQ 열기',

  'tour.v26.mic.name': '마이크',
  'tour.v26.mic.subtitle': '마이크를 위한 랙',
  'tour.v26.mic.kicker': '마이크',
  'tour.v26.mic.title': '모든 앱에서 깨끗하고 안정된 목소리',
  'tour.v26.mic.lead':
    '새 마이크 탭은 FluidEQ Engine에서 각 마이크의 사운드를 다듬으므로, 그 마이크를 쓰는 모든 앱이 결과를 듣습니다.',
  'tour.v26.mic.point1':
    '로우 컷과 노이즈 캔슬링부터 목소리 레벨과 리버브까지 아홉 단계. 단계마다 스위치와 프리셋이 있습니다.',
  'tour.v26.mic.point2':
    '말하는 동안 들리는 내 목소리: 마이크에 닿는 소리가, 다른 사람이 듣는 소리 뒤에 희미하게.',
  'tour.v26.mic.point3':
    '시작하기 좋은 프로필: 스트리밍, 팟캐스트, 게임 채팅, 노래, 목소리 효과 등.',
  'tour.v26.mic.open': '마이크 열기',

  'tour.v26.eq.name': 'EQ 페이지',
  'tour.v26.eq.subtitle': '세 개의 탭과 나만의 프리셋',
  'tour.v26.eq.kicker': 'EQ',
  'tour.v26.eq.title': '세 개의 탭으로 나뉜 EQ 페이지',
  'tour.v26.eq.lead':
    '내 EQ, 프리셋, 톤은 각자의 도구를 한 줄에 두고, 밴드는 그래프 바로 아래에 있습니다. 모든 프리셋 카드에 커브가 그려지고, 새 프리셋으로 나만의 프리셋을 만들 수 있습니다.',
  'tour.v26.eq.point1':
    '내 EQ, 프리셋, 톤. 이름 옆에 각각 담고 있는 내용이 표시됩니다.',
  'tour.v26.eq.point2':
    '내 프리셋 목록에서 새 프리셋으로 만듭니다. 그래프에서 다듬는 커브와 DSP 페이지용 랙입니다.',
  'tour.v26.eq.point3':
    '모든 프리셋 카드에 커브와 별표가 있고, 공유로 내 프리셋을 링크나 파일로 보내면 다른 사람이 평가할 수 있습니다.',
  'tour.v26.eq.open': 'EQ 열기',

  'tour.v26.dynamics.name': '다이내믹스',
  'tour.v26.dynamics.subtitle': '밴드마다 커브 하나',
  'tour.v26.dynamics.kicker': 'DSP · 다이내믹스',
  'tour.v26.dynamics.title': '다이내믹스가 각 밴드에 하는 일을 보세요',
  'tour.v26.dynamics.lead':
    '각 밴드가 커브를 그리고, 그 레벨이 음악에 맞춰 실시간으로 커브를 따라 움직입니다. 조용할 때는 끌어올리고, 클 때는 눌러 줍니다.',
  'tour.v26.dynamics.point1':
    '각 밴드가 지금 하는 일(끌어올리는지, 누르는지)을 노래가 재생되는 동안 보여 줍니다.',
  'tour.v26.dynamics.point2':
    '점을 드래그해 커브를 다듬으세요. 빈 점은 밴드가 시작되는 곳, 채워진 점은 얼마나 세게 작용하는지입니다.',
  'tour.v26.dynamics.point3': '정확한 값이 필요하면 커브 아래에 입력하세요.',
  'tour.v26.dynamics.open': 'DSP 열기',

  'tour.v26.library.name': '라이브러리',
  'tour.v26.library.subtitle': '가사, 태그, 3D Cover Flow',
  'tour.v26.library.kicker': '라이브러리',
  'tour.v26.library.title': '모든 노래에 가사를 곁들인 새 라이브러리',
  'tour.v26.library.lead':
    '폴더 트리가 들어 있는 선반, 페이지처럼 열리는 앨범, 고칠 수 있는 태그, 3D Cover Flow, 그리고 불리는 단어를 하나씩 밝혀 주는 가사 탭.',
  'tour.v26.library.point1':
    '타이밍이 맞춰진 줄이 노래에 따라 단어별로 빛납니다. 줄을 누르면 거기서부터 재생됩니다.',
  'tour.v26.library.point2':
    '브라우저에서 LRCLIB, Genius, Musixmatch로 가사를 찾거나 가져오면, 가사가 노래와 함께 남습니다.',
  'tour.v26.library.point3':
    '노래방에서 열기를 누르면 가사가 노래방 제작 도구로 넘어갑니다.',
  'tour.v26.library.open': '라이브러리 열기',

  'tour.v26.karaoke.name': '노래방',
  'tour.v26.karaoke.subtitle': '노래를 채점합니다',
  'tour.v26.karaoke.kicker': '노래방',
  'tour.v26.karaoke.title': '노래하고, 얼마나 가까웠는지 확인하세요',
  'tour.v26.karaoke.lead':
    '노래방은 모든 음을 부른 그 자리에서 채점하고, 음 이름을 노래의 조로 표시하며, 코드를 훨씬 정확하게 듣고, 다른 언어로도 부를 수 있게 합니다.',
  'tour.v26.karaoke.point1':
    '노래하는 동안 피치 띠가 내 목소리의 색으로 채워집니다.',
  'tour.v26.karaoke.point2':
    '음마다 내려지는 판정, 그리고 띠 아래에 칸의 줄로 놓인 가사 줄.',
  'tour.v26.karaoke.point3':
    '노래하는 동안의 점수와, 끝에 노래의 지도가 담긴 요약.',
  'tour.v26.karaoke.open': '노래방 열기',

  'tour.v26.also': '2.6의 다른 새 기능',
  'tour.v26.also.normalizer':
    '노멀라이저와 마스터는 이제 내 것입니다. 어떤 DSP 프리셋도 더 이상 켜거나 끄지 않습니다.',
  'tour.v26.also.deEsser':
    '더 많은 DSP 프리셋에서 “s” 소리가 부드러워지고, 로우 컷과 하이 컷은 다이얼을 돌리는 순간 들립니다.',
  'tour.v26.also.amp':
    '컴팩트 플레이어의 사운드는 EQ 페이지와 같습니다. 내 EQ, 프리셋, 톤이 한 줄에, 그 아래 Auto EQ와 EQ 저장, 그리고 그림 위의 마스코트까지.',
  'tour.v26.also.saveEq':
    '저장한 EQ의 이름을 누르면 불러오고, 옆의 디스크는 변경 사항을 저장하며 실행 취소도 됩니다.',
  'tour.v26.also.wave':
    '제목 표시줄의 새 이름. 그 파형에 새 스타일 열 가지와 레코더가 추가되었고, 재생 중인 프리셋 이름을 보여 줍니다.',
  'tour.v26.also.lighter':
    '컴퓨터의 부담이 줄었습니다. 창이 더 이상 오디오 블록마다 다시 그려지지 않습니다.',

  'tour.v26.looks.name': '모양 선택기',
  'tour.v26.looks.subtitle': '모든 모양을 한눈에, 하나의 순서로',
  'tour.v26.looks.kicker': '장면 · 모양',
  'tour.v26.looks.title': '모든 모양을 한눈에',
  'tour.v26.looks.lead':
    '모양 선택기는 라이브러리처럼 배치되고 재생 중인 모양에서 열리며, 모든 모양이 처음부터 그림으로 보입니다. 포인터를 올린 모양이 움직이고, 화살표는 선택기의 순서대로 모양을 넘깁니다.',
  'tour.v26.looks.point1':
    '라이브러리처럼 장소를 모은 레일: 스타일, 그다음 종류별 장면.',
  'tour.v26.looks.point2':
    '모든 모양이 바로 그림으로, 재생 중인 것에 표시. 포인터를 올린 것이 움직입니다.',
  'tour.v26.looks.point3': '그리드 또는 자세히, 그리고 모두를 아우르는 검색.',
  'tour.v26.looks.open': '그래프 열기',

  'tour.v26.colours.name': '창 색상',
  'tour.v26.colours.subtitle': '장면이 창에 빌려주는 색',
  'tour.v26.colours.kicker': '장면 · 창 색상',
  'tour.v26.colours.title': '장면이 창에 빌려주는 색을 조정하세요',
  'tour.v26.colours.lead':
    '장면에는 창 색상이 한 벌 있으며, 낮의 색이 밤이 되면 어두워집니다. 창 색상에서 바꿀 수 있고, 자동으로 다시 찾거나 장면의 색 사용으로 되돌릴 수 있습니다.',
  'tour.v26.colours.point1':
    '장면이 창에 빌려주는 색. 각각 견본을 눌러 바꿉니다.',
  'tour.v26.colours.point2': '그 색으로 보일 창 자체.',
  'tour.v26.colours.point3':
    '자동은 장면 고유의 색을 다시 찾고, 장면의 색 사용은 원래대로 되돌립니다.',
  'tour.v26.colours.open': 'Plus 열기',
  'tour.v26.plus.name': 'Plus',
  'tour.v26.plus.subtitle': '갤러리의 모든 장면',
  'tour.v26.plus.kicker': '장면 · PLUS',
  'tour.v26.plus.title': '구독 하나로 모든 장면을',
  'tour.v26.plus.lead':
    'Plus는 FluidEQ의 장면과 커뮤니티의 장면, 새 장면까지 갤러리의 모든 장면을 회원인 동안 재생하며, FluidEQ와 FluidWallpapers 모두에서 쓸 수 있습니다. 크레딧은 장면 하나를 영원히 간직하며, 새 계정은 크레딧 하나로 시작합니다.',
  'tour.v26.plus.point1':
    '모든 장면을 그래프와 조명에서, FluidWallpapers에서는 바탕 화면에서도.',
  'tour.v26.plus.point2':
    'Plus 가입. 월간 또는 연간으로, 브라우저의 Stripe 페이지에서 결제합니다.',
  'tour.v26.plus.point3':
    '크레딧으로 장면 하나를 영원히 간직합니다. Plus가 있든 없든.',
  'tour.v26.plus.open': 'Plus 열기',

  'tour.v26.publish.name': '누르면 게시',
  'tour.v26.publish.subtitle': '미리 보기가 저절로 녹화됩니다',
  'tour.v26.publish.kicker': '스튜디오 · 게시',
  'tour.v26.publish.title': '보내기만 하면 미리 보기가 저절로 녹화됩니다',
  'tour.v26.publish.lead':
    '게시할 때 검토를 위해 보내기를 누르면 무음 데모 곡으로 장면의 미리 보기가 녹화되고, AI로 쓰기는 장면의 채팅에서 설명을 채웁니다.',
  'tour.v26.publish.point1': 'AI로 쓰기가 채우거나 직접 쓰는 설명.',
  'tour.v26.publish.point2':
    '직접 쓴 한 줄은 보내기 전에 모든 언어로 번역됩니다.',
  'tour.v26.publish.point3':
    '검토를 위해 보내기가 미리 보기 클립을 녹화하므로, 따로 준비할 필요가 없습니다.',
  'tour.v26.publish.open': 'Plus 열기',

  'tour.v26.alsoScenes': '2.6의 다른 새 기능',
  'tour.v26.alsoScenes.auto':
    '자동은 모양 선택기 막대에 있으며, 현재 장면이 재생되는 동안 다음 장면을 준비해 크로스페이드로 넘어가고 로딩 링이 없습니다.',
  'tour.v26.alsoScenes.quality':
    '장면은 빠른 그래픽 카드에서 그려지며, 화질은 하나로: 자동, 균형, 최대.',
  'tour.v26.alsoScenes.looks':
    '내 모양에 점이 있는 그라데이션, 새 패턴 네 가지, 음악에 맞춰 움직이는 질감을 쓸 수 있습니다.',
  'tour.v26.alsoScenes.ambient':
    '앰비언트는 패널을 평평하게 유지하고, 장면은 라이브러리의 커버 뒤와 노래방의 가사 창에서 재생됩니다.',
  'tour.v26.alsoScenes.studio':
    '스튜디오는 10MB까지의 장면을 게시하고, 채팅은 모든 Claude 모델을 버전과 함께 보여 줍니다.',
} as const;

export default tour26;
