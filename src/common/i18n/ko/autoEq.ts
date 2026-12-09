/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

/** Auto EQ on the EQ page: its button, its panel, Manage, and the note that
 * took the Output panel’s old switch’s place. */
const autoEq = {
  'autoEq.title': 'Auto EQ',
  'autoEq.aria': 'Auto EQ: 각 노래의 사운드를 정하는 기능',
  'autoEq.chip.title': '재생 중: {sound}. Auto EQ 열기',
  'autoEq.chip.song': '노래 · {preset}',
  'autoEq.restore': '{preset}(으)로 복원',
  'autoEq.now.albumSound': '앨범 사운드: {preset}',
  'autoEq.now.songSound': '이 노래의 사운드: {preset}',
  'autoEq.now.playingNow': '지금 재생 중: {preset}',
  'autoEq.chip.changedAlbum': '직접 변경했습니다. 앨범 사운드는 {preset}입니다',
  'autoEq.chip.changedSong':
    '직접 변경했습니다. 이 노래의 사운드는 {preset}입니다',
  'autoEq.chip.open': 'Auto EQ 열기',
  'autoEq.tagline': '노래마다 알맞은 사운드를 골라 드립니다',
  'autoEq.state.measuring': '측정 중',
  'autoEq.state.song': '노래',
  'autoEq.state.album': '앨범',
  'autoEq.state.yours': '내 사운드',
  'autoEq.aside':
    '게임이 자체 사운드를 재생 중이라 노래 및 앨범 사운드가 기다립니다. 게임이 멈추면 돌아옵니다.',
  'autoEq.now.nothing': '재생 중인 항목 없음',
  'autoEq.now.yours': '내 사운드',
  'autoEq.now.yoursWhy':
    '이 노래에 저장된 것이 없어 내 사운드를 마지막으로 둔 그대로 재생합니다.',
  'autoEq.now.song': '이 노래의 사운드',
  'autoEq.now.songWhy': '이 노래가 재생될 때마다 돌아옵니다.',
  'autoEq.now.album': '{album}의 사운드',
  'autoEq.now.albumUnnamed': '앨범의 사운드',
  'autoEq.now.albumWhy': '라이브러리에서 앨범 전체에 설정했습니다.',
  'autoEq.now.showPreset': '프리셋 탭에서 {preset} 보기',
  'autoEq.songs.title': '노래 사운드',
  'autoEq.songs.hint':
    '사운드가 저장된 곡은 그 사운드로 재생됩니다. 변경 사항은 저장할 때까지 그 곡에만 남습니다. 다른 곡은 내 사운드로 재생됩니다.',
  'autoEq.songs.nothing': '노래를 재생하면 그 사운드를 저장할 수 있습니다',
  'autoEq.songs.saved': '이 노래에 저장됨',
  'autoEq.songs.none': '이 노래에 저장된 것 없음',
  'autoEq.songs.save': '이 노래에 저장',
  'autoEq.songs.forget': '잊기',
  'autoEq.button.save': '저장',
  'autoEq.state.changed': '변경됨',
  'autoEq.songs.changed': '변경됨, 저장 안 됨',
  'autoEq.songs.saveChanges': '변경 사항 저장',
  'autoEq.button.saveFor': '재생 중인 사운드를 {title}에 저장',
  'autoEq.button.saved': '저장됨',
  'autoEq.holds.preset': '프리셋',
  'autoEq.holds.eq': '내 EQ',
  'autoEq.holds.curves': '커브',
  'autoEq.holds.bands': '{count}개 밴드',
  'autoEq.holds.bandsOne': '1개 밴드',
  'autoEq.holds.flat': '플랫',
  'autoEq.holds.none': '없음',
  'autoEq.holds.curve': '{preset} 커브',
  'autoEq.holds.correction': '헤드폰 보정은 출력에 남습니다',
  'autoEq.albums.title': '앨범 사운드',
  'autoEq.albums.hint':
    '라이브러리 전용입니다. 앨범의 모든 노래가 이 사운드로 재생되며, 자체 프리셋이 있는 노래는 예외입니다.',
  'autoEq.albums.nothing':
    '라이브러리의 앨범 페이지에서 앨범 사운드를 설정하세요',
  'autoEq.albums.libraryOnly':
    '라이브러리 전용: 다른 플레이어에는 적용되지 않습니다',
  'autoEq.albums.set': '{album}: {preset}',
  'autoEq.albums.none': '이 앨범에는 설정된 사운드가 없습니다',
  'autoEq.smart.title': '스마트 보정',
  'autoEq.smart.hint':
    '각 노래를 소스에서 측정하고 그 보정을 노래별로 보관합니다. 어떤 프리셋 위에도 적용됩니다.',
  'autoEq.smart.waiting': '노래를 기다리는 중',
  'autoEq.smart.onceHint': '재생 중인 소리를 한 번 측정해 바로 적용',
  'autoEq.smart.once': '한 번 측정',
  'autoEq.smart.phase.listening': '듣는 중',
  'autoEq.smart.phase.settling': '안정화 중',
  'autoEq.smart.phase.held': '이 노래에 고정됨',
  'autoEq.smart.phase.paused': '일시중지됨',
  'autoEq.smart.heard': '{seconds}초',
  'autoEq.smart.note.listening':
    '이 노래의 보정이 고정될 때까지 지금 소리가 그대로 재생됩니다.',
  'autoEq.smart.note.waitingOn':
    '{ranges} 기다리는 중. 이 노래의 보정이 고정될 때까지 지금 소리가 그대로 재생됩니다.',
  'autoEq.smart.note.listeningLive': '듣는 동안 보정이 조금씩 적용됩니다.',
  'autoEq.smart.note.waitingOnLive':
    '{ranges} 기다리는 중. 듣는 동안 보정이 조금씩 적용됩니다.',
  'autoEq.smart.note.settling':
    '기록하기 전에 곡선이 멈췄는지 확인하는 중입니다.',
  'autoEq.smart.note.held': '측정이 끝났습니다. 다음 노래에서 다시 듣습니다.',
  'autoEq.smart.note.heldMissing':
    '이 녹음에 없어 그대로 두었습니다: {ranges}. 측정이 끝났습니다.',
  'autoEq.smart.note.heldShort':
    '보정하기에는 녹음이 너무 적어 소리는 그대로입니다.',
  'autoEq.smart.again': '다시 측정',
  'autoEq.smart.againHint': '이 노래를 다시 듣고 보정을 바꿉니다',
  'autoEq.savedCount': '저장됨: {songs} · {albums}',
  'autoEq.manage': '관리',
  'autoEq.manage.title': '저장된 사운드',
  'autoEq.manage.back': 'Auto EQ로 돌아가기',
  'autoEq.manage.songs': '노래',
  'autoEq.manage.albums': '앨범',
  'autoEq.manage.search': '저장된 사운드 검색',
  'autoEq.manage.wholeSound': '{preset}, 톤과 EQ 포함',
  'autoEq.manage.forget': '잊기',
  'autoEq.manage.others': '다른 플레이어의 노래: {count}',
  'autoEq.manage.othersHint':
    'Spotify, YouTube, 브라우저. 이름은 저장하지 않습니다.',
  'autoEq.manage.empty': '아직 저장된 것이 없습니다',
  'autoEq.manage.noMatch': '일치하는 항목 없음',
  'autoEq.manage.resetKeeps':
    '모든 설정 재설정을 해도 이 항목은 유지됩니다. 잊기로만 삭제됩니다.',
  'autoEq.manage.forgetAll': '모두 잊기',
  'autoEq.manage.forgetAllConfirm': '모두 영구히 잊기',
  'autoEq.moved.title': '각 노래의 사운드가 이제 Auto EQ에 있습니다',
  'autoEq.moved.body':
    '각 노래의 사운드 기억이 EQ 페이지의 Auto EQ로 옮겨졌습니다. 저장된 노래 {count}곡도 함께 옮겨졌습니다.',
  'autoEq.moved.bodyOne':
    '각 노래의 사운드 기억이 EQ 페이지의 Auto EQ로 옮겨졌습니다. 저장된 노래도 함께 옮겨졌습니다.',
  'autoEq.moved.open': 'Auto EQ 열기',
  'autoEq.moved.dismiss': '알았어요',
  'autoEq.eqs.title': '저장한 EQ',
  'autoEq.eqs.saveThis': '이 EQ 저장',
  'autoEq.eqs.empty': '아직 저장한 것이 없습니다',
  'autoEq.eqs.name': '이름',
  'autoEq.eqs.defaultName': '내 EQ {count}',
  'autoEq.eqs.keepPreset': '프리셋도 함께 저장',
  'autoEq.eqs.anyPreset': '어떤 프리셋 위에서도 재생',
  'autoEq.eqs.stays': '헤드폰 보정과 스마트 보정은 그대로 남습니다.',
  'autoEq.eqs.cancel': '취소',
  'autoEq.eqs.save': '저장',
  'autoEq.eqs.saveFailed': '저장하지 못했습니다. 다시 시도하세요.',
  'autoEq.eqs.update': '업데이트',
  'autoEq.eqs.updateWithLive': '재생 중인 소리로 업데이트',
  'autoEq.eqs.playing': '재생 중',
  'autoEq.eqs.more': '{name} 더 보기',
  'autoEq.eqs.renameLabel': '{name}의 새 이름',
  'autoEq.eqs.deleteAsk': '{name}을(를) 삭제할까요?',
  'autoEq.eqs.deleteKeeps':
    '{what}에서 사용 중입니다. 각각 그 사운드를 자기 것으로 유지합니다.',
  'autoEq.eqs.usedBy': '{what}에 사용',
  'autoEq.eqs.use': '저장한 EQ 사용',
  'autoEq.eqs.saveNew': '새 EQ로 저장…',
  'autoEq.eqs.manageAll': '저장한 EQ 관리…',
  'autoEq.eqs.search': '저장한 EQ 검색',
  'autoEq.eqs.load': '불러오기',
  'autoEq.eqs.reload': '다시 불러오기',
  'autoEq.eqs.loadNamed': '{name} 불러오기',
  'autoEq.eqs.reloadNamed': '{name}을(를) 저장된 상태로 다시 불러오기',
  'autoEq.eqs.saveChangesNamed': '“{name}”에 변경 사항 저장',
  'autoEq.eqs.usedByWhat': '{what}에서 사용 중',
  'autoEq.eqs.savedNamed': '“{name}” 저장됨',
  'autoEq.eqs.undo': '실행 취소',
  'autoEq.eqs.undoNamed': '“{name}” 저장 실행 취소',
  'autoEq.eqs.replaceAsk': '“{name}”을(를) 재생 중인 소리로 바꿀까요?',
  'autoEq.eqs.replaceReach':
    '{what}에서 사용 중입니다. 새 사운드로 재생됩니다.',
  'autoEq.eqs.replace': '바꾸기',
  'autoEq.songs.follows': '{name} 따름',
  'autoEq.state.linked': '공유',
  'autoEq.chip.linked': '공유 · {preset}',
  'autoEq.chip.changedLinked':
    '직접 변경했습니다. 이 노래는 {preset}와 함께 왔습니다',
  'autoEq.now.linked': '{name}의 사운드',
  'autoEq.now.linkedSound': '{name}의 사운드: {preset}',
  'autoEq.now.linkedWhy':
    '{name}에서 노래와 함께 왔으며 그 노래가 재생되는 동안만 적용됩니다.',
  'autoEq.now.linkedOther':
    '{name}에서 이 노래의 다른 사운드를 보냈습니다. 내 사운드가 적용됩니다.',
  'autoEq.songs.linked':
    '{name}의 사운드가 적용 중입니다. 저장하면 유지됩니다.',
} satisfies Partial<Dictionary>;

export default autoEq;
