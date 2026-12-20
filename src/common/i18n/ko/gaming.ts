/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** The Gaming Lab. See `en/gaming.ts`. */
export default {
  'gaming.tab': '게이밍 랩',
  'gaming.view.games': '게임',
  'gaming.view.profiles': '게이밍 프로필',
  'gaming.switch': '게임이 앞에 있으면 전환',
  'gaming.switch.hint':
    '끄면 게임도 음악용 사운드를 그대로 쓰고, 저절로 바뀌는 것은 없습니다.',
  'gaming.add': '게임 추가',
  'gaming.list.count': '내 게임 · {count}',
  'gaming.list.from': '{profile}에서',
  'gaming.list.tuned': '조정됨',
  'gaming.list.playing': '플레이 중',
  'gaming.empty.title': '아직 게임이 없습니다',
  'gaming.empty.more':
    '게임을 추가하면 그 게임을 위해 만든 게이밍 프로필에서 복사한 전용 사운드가 생깁니다. 여기서 조정하는 것은 복사본이며, 프로필은 그대로입니다.',
  'gaming.game.where': '{source} · {output}에서',
  'gaming.profile.label': '게이밍 프로필',
  'gaming.profile.kind.title': '이 게임용',
  'gaming.profile.kind.kind': '장르별',
  'gaming.profile.kind.yours': '내 프로필',
  'gaming.profile.kind.chain': 'DSP 프리셋',
  'gaming.profile.gone': '더 이상 없는 프로필',
  'gaming.profile.pickHint':
    '다른 프로필을 고르면 이 게임에 그 프로필의 새 복사본이 생깁니다.',
  'gaming.save': '프로필로 저장',
  'gaming.save.new': '새 프로필로 저장…',
  'gaming.save.newHint':
    '내 프로필에 들어가 다른 게임도 여기서 시작할 수 있습니다. 이후 {game}도 여기서 시작합니다.',
  'gaming.save.update': '{profile} 업데이트',
  'gaming.save.updateHint':
    '내 프로필이 이 변경을 받습니다. 여기서 시작한 게임은 각자의 복사본을 유지합니다.',
  'gaming.save.reset': '{profile}(으)로 되돌리기',
  'gaming.save.resetHint':
    '이 게임의 조정을 버리고 프로필에서 다시 시작합니다.',
  'gaming.save.rename': '이 복사본 이름 바꾸기…',
  'gaming.save.renameProfile': '{profile} 이름 바꾸기…',
  'gaming.save.renameProfileHint':
    '이 프로필에서 시작한 모든 게임에 새 이름이 표시됩니다.',
  'gaming.save.share': '{profile} 공유',
  'gaming.save.shareHint': '링크, 파일, 커뮤니티 또는 포럼.',
  'gaming.save.shareTuned':
    '{profile}을(를) 저장된 그대로 공유합니다. 이 게임의 조정은 프로필을 업데이트해야 들어갑니다.',
  'gaming.save.back': '뒤로',
  'gaming.save.delete': '이 복사본 삭제',
  'gaming.save.deleteHint':
    '이 게임과 그 조정을 지웁니다. 프로필은 그대로 남습니다.',
  'gaming.edit.copy': '{profile} 사본 편집',
  'gaming.edit.copyHint':
    '여기서 다듬어 나만의 프로필로 남깁니다. 버리기를 누르면 이 게임이 원래대로 돌아갑니다.',
  'gaming.edit.own': '{profile} 편집',
  'gaming.edit.ownHint':
    '이 게임의 사본뿐 아니라 프로필 자체를 바꿉니다. 버리기를 누르면 둘 다 원래대로 돌아갑니다.',
  'gaming.edit.save': '프로필 저장',
  'gaming.edit.descCopy':
    '프로필 사본의 커브입니다. 프로필 저장을 누르면 나만의 프로필로 남고, 이 게임은 거기서 시작합니다.',
  'gaming.edit.descOwn':
    '프로필의 커브입니다. 프로필 저장을 누르면 프로필에 남고, 거기서 시작한 게임은 각자의 사본을 유지합니다.',
  'gaming.action.unload': '언로드',
  'gaming.action.unloadHint': '음악용 사운드가 지금 돌아옵니다.',
  'gaming.action.try': '지금 사용해 보기',
  'gaming.action.tryHint':
    '{game} 전용 사운드를 지금 켜서 들으며 조정할 수 있게 합니다.',
  'gaming.status.tuned':
    '이 게임용 {profile} 복사본. 조정됨: {parts}. 프로필 자체는 그대로입니다.',
  'gaming.status.tunedNamed':
    '{copy}: 이 게임용 {profile} 복사본. 조정됨: {parts}. 프로필 자체는 그대로입니다.',
  'gaming.status.gone':
    '이 게임이 시작한 프로필이 삭제되었습니다. 소리는 이 게임에 그대로 남고, 새 프로필로 저장하면 다시 프로필이 됩니다.',
  'gaming.status.sameNamed':
    '{copy}: 프로필과 같습니다. 여기서 바꾼 것은 이 게임에만 남고, 프로필 자체는 절대 바뀌지 않습니다.',
  'gaming.status.same':
    '프로필과 같습니다. 여기서 바꾼 것은 이 게임에만 남고, 프로필 자체는 절대 바뀌지 않습니다.',
  'gaming.rail.game': '게임',
  'gaming.rail.dsp': 'DSP',
  'gaming.rail.tuned': '조정됨',
  'gaming.stage.footsteps': '게임 필터',
  'gaming.stage.headset': '헤드셋 보정',
  'gaming.headset.playing':
    '이 게임의 커브 아래에서 이 헤드폰 보정이 재생됩니다. 끄거나, 아래에서 다른 보정을 고르거나, ×로 제거하세요.',
  'gaming.headset.none':
    '이 게임의 커브 아래에서 재생되는 헤드폰 보정이 없습니다. 아래의 내 커브나 헤드폰 보정에서 하나를 고르세요.',
  'dsp.headset.playing':
    '내 커브 아래에서 이 헤드폰 보정이 재생됩니다. 끄거나, 아래에서 다른 보정을 고르거나, ×로 제거하세요.',
  'dsp.headset.none':
    '내 커브 아래에서 재생되는 헤드폰 보정이 없습니다. 아래의 내 커브나 헤드폰 보정에서 하나를 고르세요.',
  'gaming.stage.mainEq': 'EQ',
  'gaming.stage.curve': '커브',
  'gaming.curve.any': '어떤 게임이든',
  'gaming.curve.own': '나만의 커브',
  'gaming.editor.notLoaded': '{game} 전용 사운드가 재생되고 있지 않습니다',
  'gaming.sheet.lead':
    '음악용 사운드가 재생 중입니다. 아래는 {game}이(가) 재생하는 내용입니다. 지금 사용해 보거나 각 부분의 조정을 눌러 들으면서 바로 여기서 조정하세요.',
  'gaming.sheet.tune': '조정',
  'gaming.sheet.tuneHint': '{game} 전용 사운드를 켜고 {part}을(를) 엽니다.',
  'gaming.sheet.tuneRackHint': '{game} 전용 사운드를 켜고 DSP 단계를 엽니다.',
  'gaming.sheet.off': '끔',
  'gaming.sheet.asMixed': '믹스 그대로',
  'gaming.sheet.filterOff': '이 게임의 사운드에서는 게임 필터가 꺼져 있습니다.',
  'gaming.sheet.footstepsOn': '작은 발소리가 들려오는 동안 커집니다',
  'gaming.sheet.footstepsOff': '발소리는 게임이 믹스한 그대로입니다',
  'gaming.sheet.dialogueOn': '누군가 말하는 동안 그 목소리가 앞으로 나옵니다',
  'gaming.sheet.dialogueOff': '목소리는 게임이 둔 자리 그대로입니다',
  'gaming.sheet.environmentDown': '비, 바람, 웅웅거림을 줄임',
  'gaming.sheet.environmentUp': '비, 바람, 웅웅거림을 키움',
  'gaming.sheet.environmentAsMixed': '비, 바람, 웅웅거림은 게임이 만든 그대로',
  'gaming.sheet.calm': '억제 최대 {db}',
  'gaming.sheet.alsoOn': '함께 켜짐: {parts}',
  'gaming.sheet.correction': '헤드폰 보정이 함께 재생됩니다.',
  'gaming.sheet.rackOff': '랙의 모든 단계가 꺼져 있습니다.',
  'gaming.sheet.gameMode': '게임 모드 켜짐',
  'gaming.sheet.restOff': '꺼짐: {stages}',
  'gaming.sheet.dbUnit': 'dB',
  'gaming.saveDialog.title': '게이밍 프로필로 저장',
  'gaming.saveDialog.hint':
    '게이밍 프로필 목록에서 다른 게임도 여기서 시작할 수 있습니다.',
  'gaming.saveDialog.placeholder': '프로필 이름',
  'gaming.renameDialog.title': '이 복사본 이름 바꾸기',
  'gaming.renameDialog.hint': '이 게임의 복사본에만 이름이 붙습니다.',
  'gaming.renameDialog.placeholder': '복사본 이름',
  'gaming.addDialog.title': '게임 추가',
  'gaming.addDialog.intro':
    '게임을 고르세요. 게이밍 프로필에서 시작해 전용 복사본을 받습니다. 이 게임용 복사본을 조정하며, 프로필 자체는 절대 바뀌지 않습니다.',
  'gaming.addDialog.running': '실행 중',
  'gaming.addDialog.installed': '이 PC에서 찾음',
  'gaming.addDialog.startsFrom': '시작 프로필',
  'gaming.addDialog.browse': '없나요? 게임 프로그램 찾아보기…',
  'gaming.addDialog.later': '언제든지 다른 게이밍 프로필을 고를 수 있습니다.',
  'gaming.addDialog.add': '{game} 추가',
  'gaming.addDialog.cancel': '취소',
  'gaming.addDialog.loading': '게임을 찾는 중…',
  'gaming.addDialog.none':
    '런처에 아직 여기 없는 게임이 없습니다. 대신 게임 프로그램을 찾아보세요.',
  'gaming.addDialog.close': '닫기',
  'gaming.profiles.intro':
    '게임은 프로필의 전용 복사본을 받습니다. 조정하는 것은 복사본이며, 프로필은 바뀌지 않습니다.',
  'gaming.profiles.search': '프로필과 게임 검색',
  'gaming.profiles.searchClear': '검색 지우기',
  'gaming.profiles.noMatch': '“{query}”와 일치하는 게이밍 프로필이 없습니다.',
  'gaming.profiles.filterLabel': '보기',
  'gaming.profiles.noCurve': '커브 없음: 게임이 믹스된 그대로',
  'gaming.profiles.filter.all': '전체',
  'gaming.profiles.filter.yours': '내 프로필',
  'gaming.profiles.yours': '내 프로필 · 게임 복사본에서 저장',
  'gaming.profiles.yoursEmpty':
    '아직 없습니다. 게임을 조정하고 프로필로 저장을 사용하면 그 사운드를 여기에 남길 수 있습니다.',
  'gaming.profiles.readyGroup': '기본 제공 · {group}',
  'gaming.profiles.savedFrom': '{game} 복사본에서 저장',
  'gaming.profiles.usedBy': '{games}이(가) 여기서 시작함',
  'gaming.profiles.use': '게임에 사용',
  'gaming.profiles.rename': '이름 바꾸기',
  'gaming.profiles.delete': '삭제',
  'gaming.profiles.confirmDelete':
    '삭제할까요? 게임은 각자의 복사본을 유지합니다.',
  'gaming.profiles.keep': '유지',
  'gaming.profiles.renameTitle': '게이밍 프로필 이름 바꾸기',
  'gaming.profiles.renameHint':
    '여기서 시작한 게임은 복사본을 유지하며, 이름만 바뀝니다.',
  'gaming.toast.loaded': '게임 프로필 로드됨',
  'gaming.toast.restored': '음악 프로필 복원됨',
  'gaming.paused.notice': '일시 중지됨: {game} 전용 사운드 재생 중',
  'gaming.paused.tune': '{game} 조정',
  'gaming.paused.title': '음악용 랙이 기다리고 있습니다',
  'gaming.paused.body':
    '{game}이(가) 실행되는 동안에는 전용 사운드가 켜지고 이 랙은 일시 중지됩니다. 게임을 닫거나 지금 언로드하면 그대로 돌아옵니다.',
  'gaming.paused.stages': '{preset} · 돌아올 것',
  'gaming.paused.none': '모든 단계가 꺼져 있습니다.',
  'gaming.profileSelect.game': '{game} · 게임 사운드',
  'gaming.preset.tuned': '{game} (맞춤)',
  'gaming.preset.openHint':
    '{game} 전용 사운드가 로드되어 있습니다. 프리셋은 게이밍 랩에서 바꿉니다.',
  'gaming.now.hint': '{game} 전용 사운드가 재생 중입니다. 게임을 표시합니다.',
} as const;
