/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const files = {
  'files.title.sharePreset': 'EQ 프리셋 공유',
  'files.title.exportDspChain': 'DSP 체인 프리셋 내보내기',
  'files.title.importEq': 'EQ 설정 가져오기',
  'files.title.importImpulse': '임펄스 응답 가져오기',
  'files.title.exportChain': '이 체인 내보내기',
  'files.title.importChain': '체인 가져오기',
  'files.title.exportKaraoke': '노래방 내보내기',
  'files.title.saveDownload': '다운로드한 파일을 컴퓨터에 저장',
  'files.save': '저장',
  'files.type.eqPreset': 'FluidEQ EQ 프리셋',
  'files.type.dspChain': 'FluidEQ DSP 체인',
  'files.type.eqSettings': 'EQ 설정',
  'files.type.impulse': 'WAV 임펄스 응답',
  'files.type.chain': 'FluidEQ 체인',
  'files.type.scene': 'FluidEQ 장면',
  'files.type.programs': '프로그램',
  'files.type.pictures': '이미지',
  'files.type.all': '모든 파일',
  'files.type.lyrics': '가사',
  'files.type.subtitles': '자막',
  'files.imported.profile': 'FluidEQ 프로필에서 밴드 {count}개를 가져왔습니다.',
  'files.imported.graphicEq':
    'GraphicEQ 파일에서 밴드 {count}개를 가져왔습니다.',
  'files.imported.parametricEq':
    'Equalizer APO ParametricEQ 파일에서 밴드 {count}개를 가져왔습니다.',
  'files.imported.skipped':
    'FluidEQ에서 편집할 수 없는 필터 유형을 쓰는 밴드 {count}개를 건너뛰었습니다.',
  'files.imported.squiglink':
    'Squiglink에서 내보낸 텍스트에서 밴드 {count}개를 가져왔습니다.',
  'files.imported.squiglinkSkipped':
    'FluidEQ에서 편집할 수 없는 밴드 {count}개를 건너뛰었습니다.',
  'files.imported.preampKept':
    '{gain} dB 프리앰프를 유지했으므로 자동 정규화가 꺼져 있습니다.',
  'files.impulse.applied': '{name} 적용됨.',
  'files.chain.exported': '{device}의 체인을 내보냈습니다.',
  'files.chain.imported': '체인을 가져왔습니다.',
  'files.chain.importedFrom': '{device}에서 체인을 가져왔습니다.',
  'files.chain.noOutput': '사용 중인 출력이 없어 가져올 대상이 없습니다.',
  'files.chain.notChain': '해당 파일은 FluidEQ 체인이 아닙니다.',
  'files.squiglink.empty': '먼저 Squiglink에서 내보낸 EQ를 붙여넣으세요.',
  'files.squiglink.tooLarge': '내보낸 EQ 파일이 너무 커서 가져올 수 없습니다.',
  'files.squiglink.earsNeedBands':
    '내보낸 내용이 양쪽 귀에 함께 적용되는 샘플링 곡선입니다. 양쪽 귀에 적용하거나, 파라메트릭 필터로 다시 내보내세요.',
  'files.squiglink.tooManyBands':
    '밴드가 {max}개를 넘게 됩니다. 먼저 밴드를 몇 개 삭제하거나, 양쪽 귀에 적용하세요.',
  'files.squiglink.noFilters':
    'Equalizer APO 필터를 찾을 수 없습니다. Squiglink에서 내보낸 ParametricEQ 또는 GraphicEQ 텍스트를 복사하세요.',
  'files.eq.tooLarge': 'EQ 설정 파일이라기에는 파일이 너무 큽니다.',
  'files.eq.notProfile': '해당 JSON 파일은 FluidEQ 프로필이 아닙니다.',
  'files.eq.noFilters':
    '해당 파일에서 Equalizer APO 필터를 찾을 수 없습니다. ParametricEQ, GraphicEQ 또는 FluidEQ 프로필이 필요합니다.',
  'files.wav.notWav': '해당 파일은 WAV 임펄스 응답이 아닙니다.',
  'files.wav.truncated': '이 WAV 파일은 끝부분이 잘려 있습니다.',
  'files.wav.unsupported':
    '해당 WAV 형식은 Equalizer APO에서 지원되지 않습니다.',
  'files.wav.noFormat': '해당 WAV 파일에는 형식 청크가 없습니다.',
  'files.wav.tooLarge': '임펄스 응답이 너무 커서 안전하게 가져올 수 없습니다.',
  'files.wav.rate':
    '이 임펄스 응답은 {rate} Hz입니다. Equalizer APO에는 {rates} Hz 중 하나가 필요합니다.',
  'files.wav.noChunks':
    '해당 WAV 파일에는 사용 가능한 형식이나 데이터 청크가 없습니다.',
  'files.wav.sampleFormat': '해당 WAV 샘플 형식은 안전하게 분석할 수 없습니다.',
  'files.wav.noSamples':
    '해당 WAV 임펄스 응답에는 샘플이 포함되어 있지 않습니다.',
  'files.wav.badSamples': 'WAV 임펄스 응답에 잘못된 샘플이 포함되어 있습니다.',
  'files.wav.silent': 'WAV 임펄스 응답에는 측정 가능한 응답이 없습니다.',
  'files.apo.notLocated':
    'Equalizer APO가 설치되어 있지 않거나 설치 위치를 찾을 수 없습니다.',
  'files.apo.selectorMissing':
    'Equalizer APO의 장치 설정 프로그램을 찾을 수 없습니다.',
  'files.apo.editorMissing': 'Equalizer APO 설정을 찾을 수 없습니다.',
  'files.wav.tooLong':
    '임펄스 응답이 너무 길어서, 안전하게 정규화하기 위한 분석을 할 수 없습니다.',
  'files.title.exportCurves': '내 곡선 내보내기',
  'files.type.curveList': 'FluidEQ 곡선 목록',
  'files.title.openRoom': '녹음된 룸 열기',
  'files.type.room': '녹음된 룸',
  'files.title.exportCurveFolder': '곡선을 저장할 폴더를 선택하세요',
} satisfies Partial<Dictionary>;

export default files;
