// 2.7의 새 기능(`renderer/components/featureTour/release27.tsx`).
const tour27 = {
  'tour.v27.tune.name': 'AI로 조율하기',
  'tour.v27.tune.subtitle': '소리를 말하면 프로필을 들려줍니다',
  'tour.v27.tune.kicker': 'DSP · AI로 조율하기',
  'tour.v27.tune.title': '원하는 소리를 말하고, 그에 맞춘 프로필을 들어 보세요',
  'tour.v27.tune.lead':
    'DSP 페이지에서 곡, 아티스트, 장르, 아니면 그냥 원하는 소리를 말하세요. 곡은 재생하지 않고 측정되며, 초안이 적용되어 이전 소리와 나란히 들어 볼 수 있습니다. 무료이며 내 Claude Code로 작동합니다. 고정한 곡은 플레이어가 넘어가도 기준으로 남고, “지금 들리는 출력”은 무엇이 재생되든 조율합니다.',
  'tour.v27.tune.point1':
    '재생 중인 초안과 이전 소리: 유지는 내 프리셋으로 저장하고, 다시 가져와는 내 소리를 다시 들려줍니다.',
  'tour.v27.tune.point2':
    '초안이 바꾼 내용을 대역별로, 그리고 그 곡 자체에서 한 확인: 피크와 이전 대비 라우드니스.',
  'tour.v27.tune.point3':
    '채팅의 모든 초안은 카드에서 다시 재생해 서로 비교하고 고를 수 있습니다.',
  'tour.v27.tune.open': 'DSP 열기',
  'tour.v27.tune.ask': '{song}처럼 들리게 해 줘. 고음은 덜 거칠게.',
  'tour.v27.tune.reply':
    '초안을 적용하고 그 곡 자체로 확인했습니다. 150 Hz 아래는 더 따뜻하게, 3 kHz는 덜 날카롭게 했습니다.',
  'tour.v27.tune.why1': '이 곡은 저음이 더 따뜻합니다',
  'tour.v27.tune.why2': '곡이 부드러운 대역의 날카로움을 줄임',

  'tour.v27.gaming.name': '게이밍 프로필 공유',
  'tour.v27.gaming.subtitle': '추천, 커뮤니티, 공유 메뉴',
  'tour.v27.gaming.kicker': '게이밍 랩 · 공유',
  'tour.v27.gaming.title': '프리셋처럼 공유하는 게이밍 프로필',
  'tour.v27.gaming.lead':
    '게이밍 랩에는 FluidEQ가 고른 프로필과 다른 회원들이 공유한 프로필이 모입니다. 간직하기 전에 내 게임에서 체험해 보고, 내 프로필은 링크, 포럼 게시물, 파일로 공유하세요.',
  'tour.v27.gaming.point1':
    '플레이 중인 게임에서 프로필을 체험하는 중: 사용하면 간직하고, 체험 그만하기는 게임을 원래대로 돌립니다.',
  'tour.v27.gaming.point2':
    '추천: FluidEQ가 고른 프로필. 각각 자신의 커브, 게임 필터, 만든 대상 게임을 보여 줍니다.',
  'tour.v27.gaming.point3':
    '내 프로필마다 공유: 커뮤니티에 표시, 포럼에 게시, 링크 복사, 파일로 내보내기.',
  'tour.v27.gaming.open': '게이밍 랩 열기',

  'tour.v27.output.name': '출력의 자체 효과',
  'tour.v27.output.subtitle': '헤드셋 제조사 효과 끄기',
  'tour.v27.output.kicker': '출력 · 자체 효과',
  'tour.v27.output.title': '원하면 헤드셋에는 FluidEQ만',
  'tour.v27.output.lead':
    '많은 헤드셋과 사운드 카드가 FluidEQ 옆에서 제조사 효과를 실행합니다. 출력 카드는 그 이름을 보여 주고, 스위치 하나로 모두 끄며, Windows 공간 음향의 이름도 알려 줍니다.',
  'tour.v27.output.point1':
    '스위치 하나로 제조사 효과를 끕니다. Windows 권한은 한 번이면 되고, 원래대로 정확히 되돌립니다.',
  'tour.v27.output.point2':
    '장치 안이나 제조사 앱에서 재생되는 것도 알려 줍니다. Windows의 어떤 스위치도 거기에는 닿지 않으니까요.',
  'tour.v27.output.point3':
    '이 출력의 Windows 공간 음향을 이름으로 보여 주고, Windows 소리 페이지로 바로 갑니다.',
  'tour.v27.output.open': 'EQ 열기',

  'tour.v27.mic.name': '마이크: Windows에서',
  'tour.v27.mic.subtitle': 'Windows가 마이크에 하는 일',
  'tour.v27.mic.kicker': '마이크 · WINDOWS에서',
  'tour.v27.mic.title': 'Windows가 마이크에 하는 일을 확인하세요',
  'tour.v27.mic.lead':
    '마이크 탭이 이제 드라이버의 부스트부터 녹음 중인 앱까지 Windows가 마이크 주변에서 하는 일을 읽고, 무엇을 살펴야 하는지 알려 줍니다.',
  'tour.v27.mic.point1':
    'Windows의 무언가가 목소리를 망칠 때 레일의 마지막 행이 켜집니다.',
  'tour.v27.mic.point2':
    'Windows가 하는 일마다 한 행: 통화용 기본 마이크, 부스트, 녹음 중인 앱, 통화 중 다른 소리 줄이기.',
  'tour.v27.mic.point3':
    '읽기만 하고 바꾸지 않습니다. Windows 소리 설정은 클릭 한 번, 다시 확인은 새로 읽어 옵니다.',
  'tour.v27.mic.open': '마이크 열기',

  'tour.v27.library.name': '라이브러리 메뉴',
  'tour.v27.library.subtitle': '오른쪽 클릭 메뉴와 크기를 바꾸는 열',
  'tour.v27.library.kicker': '라이브러리',
  'tour.v27.library.title': '재생목록을 오른쪽 클릭, 열을 드래그',
  'tour.v27.library.lead':
    '다음 목록과 모든 재생목록에 오른쪽 클릭 메뉴가 생겼습니다. 전체 창과 컴팩트 플레이어 모두에서 쓸 수 있고, 목록의 각 열은 넓히거나 좁힐 수 있습니다.',
  'tour.v27.library.point1':
    '재생목록 메뉴: 재생, 다음에 추가, 이름 바꾸기, 삭제.',
  'tour.v27.library.point2':
    '머리글의 가장자리를 드래그하면 그 열만 넓어지고, 필요하면 표가 옆으로 스크롤됩니다.',
  'tour.v27.library.point3':
    '다음 목록의 곡에도 메뉴가 있습니다: 재생, 별표, 탐색기에서 보기, 빼기.',
  'tour.v27.library.open': '라이브러리 열기',

  'tour.v27.also': '2.7의 다른 새 기능',
  'tour.v27.also.curve':
    '하나로 모인 커브 필터: 프리셋이나 게임의 음색이 DSP 페이지와 게이밍 랩에 자기 카드를 갖고, 바로 모양을 바꿀 수 있습니다.',
  'tour.v27.also.denoise':
    '노이즈 제거가 각 프로필이 약속한 히스 노이즈를 지우고, 클릭 복구가 더는 클릭을 만들지 않습니다.',
  'tour.v27.also.normalizer':
    '곡이 자기 랙을 빌려주는 동안에도 노멀라이저, 크로스페이드, 마스터가 켜진 채로 있습니다.',
  'tour.v27.also.library':
    '라이브러리는 떠났던 자리로 돌아오고, 재생 중인 곡도 새 태그를 바로 받으며, 탐색 막대가 더는 멈추지 않습니다.',
  'tour.v27.also.shareSound':
    '오디오 공유로 재생된 곡은 자기 사운드를 가져옵니다. 내 사운드가 있으면 내 것이 재생되고, Auto EQ가 누구의 것이 재생되는지 알려 줍니다.',
  'tour.v27.also.presetKept':
    '곡의 사운드가 빌려준 프리셋을 편집하면, 다음 곡이 같은 프리셋을 요청해도 편집한 그대로 계속 재생됩니다.',
  'tour.v27.also.graphTabs':
    '모든 페이지 아래 그래프에 내 EQ, 프리셋, 톤 탭이 생겼습니다.',

  'tour.v27.grid.name': '격자에 맞는 그래프 장면',
  'tour.v27.grid.subtitle': '모든 주파수가 제 선 위에',
  'tour.v27.grid.kicker': '장면 · 격자',
  'tour.v27.grid.title': '음악을 위한 비주얼라이저, EQ 격자 위에',
  'tour.v27.grid.lead':
    '장면이 이제 음악을 위한 비주얼라이저에 집중합니다. 파형, 스펙트럼, 막대, 선이 각 주파수를 격자의 제 선에, 각 레벨을 dB 눈금에 둡니다. 게시 전에 이것을 확인합니다.',
  'tour.v27.grid.point1':
    '그래프 위의 장면. 모든 주파수가 그래프가 마련한 그 선 위에 있습니다.',
  'tour.v27.grid.point2':
    '격자와 눈금: 여덟 개의 음과 세 개의 레벨을, 장면이 그린 자리에 표시합니다.',
  'tour.v27.grid.point3':
    '확인에서 찾은 것을, 게시하기 전에 여러분의 언어로 알려 줍니다.',
  'tour.v27.grid.open': '장면 열기',

  'tour.v27.favourites.name': '즐겨찾기',
  'tour.v27.favourites.subtitle': '모든 스타일과 장면에 별표',
  'tour.v27.favourites.kicker': '장면 · 모양',
  'tour.v27.favourites.title': '좋아하는 모양을 즐겨찾기에',
  'tour.v27.favourites.lead':
    '모양 선택기의 모든 스타일과 장면에, 직접 만든 것까지 별표가 있습니다. 별표를 달면 즐겨찾기에서 기다리며, 이 컴퓨터에 저장됩니다.',
  'tour.v27.favourites.point1':
    '전체 아래의 즐겨찾기에 별표를 단 모양이 모두 모입니다.',
  'tour.v27.favourites.point2':
    '모양의 별표. 표시해 둔 동안 계속 켜져 있습니다.',
  'tour.v27.favourites.point3':
    '새 항목과 업데이트에는 이제 반짝임이 붙어, 별표는 한 가지 뜻만 갖습니다.',
  'tour.v27.favourites.open': '그래프 열기',

  'tour.v27.studio.name': '더 단순해진 스튜디오',
  'tour.v27.studio.subtitle': '그래프 장면을 위해',
  'tour.v27.studio.kicker': '스튜디오',
  'tour.v27.studio.title': '그래프를 위한, 더 단순해진 스튜디오',
  'tour.v27.studio.lead':
    '편집 모드가 사라졌습니다. AI, 코드 탭, 튜닝이 일을 맡습니다. 스튜디오의 AI는 음악을 위한 비주얼라이저를 전문으로 하면서도 요청한 것은 무엇이든 만듭니다.',
  'tour.v27.studio.point1': '내 프로젝트와 그 안에서의 위치: “3 / 23”.',
  'tour.v27.studio.point2':
    '무대의 플레이트. 여기서 눈금이 열립니다. Ctrl+G로 무대의 격자를 보이거나 숨깁니다.',
  'tour.v27.studio.point3':
    '그래프의 주파수 범위와 경사. 그래프의 보기 메뉴와 같은 설정입니다.',
  'tour.v27.studio.open': '장면 열기',

  'tour.v27.alsoScenes': '2.7의 다른 새 기능',
  'tour.v27.alsoScenes.slope':
    '장면이 그래프가 그리는 전체 스펙트럼을 10 Hz부터 출력의 한계까지, 그리고 그 경사까지 듣습니다: 보기 메뉴의 분석기 경사가 모든 장면이 듣는 스펙트럼을 기울입니다.',
  'tour.v27.alsoScenes.edges':
    '그래프 장면이 20 Hz와 20 kHz 너머 그래프 끝까지 닿고 경사를 켜도 선을 지키며, 빈 스튜디오 채팅은 시작할 오디오 디스플레이를 제안합니다.',
  'tour.v27.alsoScenes.editor':
    '스타일 편집기는 스타일이 쓰는 설정만 보여 주고, 스펙트로그램은 텍스처와 그림을 받습니다.',
  'tour.v27.alsoScenes.undo':
    '튜닝에서 재설정한 직후에는 실행 취소가 AI의 작업까지 포함해 원래대로 돌려놓습니다.',
  'tour.v27.alsoScenes.wallpapers':
    '바탕 화면 배경, 3D 배경, 글자가 있는 장면은 새 앱 FluidWallpapers로 옮겨 갔습니다. “바탕 화면에 장면을 두고 싶으신가요?”가 그 장면을 거기서 엽니다.',
  'tour.v27.alsoScenes.plus':
    'Plus 구독 하나와 크레딧 잔액 하나가 FluidEQ와 FluidWallpapers 모두에서 통합니다.',
} as const;

export default tour27;
