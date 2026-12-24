/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const files = {
  'files.title.sharePreset': '分享 EQ 預設組',
  'files.title.exportDspChain': '匯出 DSP 鏈預設組',
  'files.title.importEq': '匯入等化器設定',
  'files.title.importImpulse': '匯入脈衝響應',
  'files.title.exportChain': '匯出此效果鏈',
  'files.title.importChain': '匯入效果鏈',
  'files.title.exportKaraoke': '匯出卡拉 OK',
  'files.title.saveDownload': '將下載儲存到您的電腦',
  'files.save': '儲存',
  'files.type.eqPreset': 'FluidEQ EQ 預設組',
  'files.type.dspChain': 'FluidEQ DSP 鏈',
  'files.type.eqSettings': '等化器設定',
  'files.type.impulse': 'WAV 脈衝響應',
  'files.type.chain': 'FluidEQ 效果鏈',
  'files.type.scene': 'FluidEQ 場景',
  'files.type.programs': '程式',
  'files.type.pictures': '圖片',
  'files.type.all': '所有檔案',
  'files.type.lyrics': '歌詞',
  'files.type.subtitles': '字幕',
  'files.imported.profile': '已從 FluidEQ 設定檔匯入 {count} 個頻段。',
  'files.imported.graphicEq': '已從 GraphicEQ 檔案匯入 {count} 個頻段。',
  'files.imported.parametricEq':
    '已從 Equalizer APO ParametricEQ 檔案匯入 {count} 個頻段。',
  'files.imported.skipped':
    '有 {count} 個頻段使用了 FluidEQ 無法編輯的濾波器類型，已略過。',
  'files.imported.squiglink': '已從 Squiglink 的匯出內容匯入 {count} 個頻段。',
  'files.imported.squiglinkSkipped':
    '有 {count} 個頻段無法在 FluidEQ 中編輯，已略過。',
  'files.imported.preampKept':
    '已保留其 {gain} dB 前級增益，因此「自動正規化」已關閉。',
  'files.impulse.applied': '已套用 {name}。',
  'files.chain.exported': '已匯出 {device} 的效果鏈。',
  'files.chain.imported': '已匯入效果鏈。',
  'files.chain.importedFrom': '已從 {device} 匯入效果鏈。',
  'files.chain.noOutput': '沒有使用中的輸出，因此無處可匯入。',
  'files.chain.notChain': '該檔案不是 FluidEQ 效果鏈。',
  'files.squiglink.empty': '匯入前請先貼上 Squiglink 匯出的 EQ。',
  'files.squiglink.tooLarge': '匯出的 EQ 檔案太大，無法匯入。',
  'files.squiglink.earsNeedBands':
    '匯出的內容是取樣曲線，會同時涵蓋雙耳。請套用到雙耳，或改以參數濾波器匯出。',
  'files.squiglink.tooManyBands':
    '這樣會超過 {max} 個頻段。請先刪除一些頻段，或套用到雙耳。',
  'files.squiglink.noFilters':
    '找不到 Equalizer APO 濾波器。請從 Squiglink 複製匯出的 ParametricEQ 或 GraphicEQ 文字。',
  'files.eq.tooLarge': '該檔案太大，不像是 EQ 設定檔。',
  'files.eq.notProfile': '該 JSON 檔案不是 FluidEQ 設定檔。',
  'files.eq.noFilters':
    '該檔案中找不到 Equalizer APO 濾波器。需要 ParametricEQ、GraphicEQ 或 FluidEQ 設定檔。',
  'files.wav.notWav': '該檔案不是 WAV 脈衝響應。',
  'files.wav.truncated': '該 WAV 檔案不完整。',
  'files.wav.unsupported': 'Equalizer APO 不支援該 WAV 格式。',
  'files.wav.noFormat': '該 WAV 檔案沒有格式區塊。',
  'files.wav.tooLarge': '該脈衝響應太大，無法安全匯入。',
  'files.wav.rate':
    '該脈衝響應為 {rate} Hz。Equalizer APO 需要 {rates} Hz 其中之一。',
  'files.wav.noChunks': '該 WAV 檔案沒有可用的格式或資料區塊。',
  'files.wav.sampleFormat': '無法安全分析該 WAV 的取樣格式。',
  'files.wav.noSamples': '該 WAV 脈衝響應不含任何取樣。',
  'files.wav.badSamples': '該 WAV 脈衝響應含有無效的取樣。',
  'files.wav.silent': '該 WAV 脈衝響應沒有可測量的響應。',
  'files.apo.notLocated': 'Equalizer APO 未安裝或無法找到其安裝位置。',
  'files.apo.selectorMissing': '找不到 Equalizer APO 的裝置設定程式。',
  'files.apo.editorMissing': '未找到 Equalizer APO 設定。',
  'files.wav.tooLong': '該脈衝響應太長，無法進行安全正規化所需的分析。',
  'files.title.exportCurves': '匯出我的曲線',
  'files.type.curveList': 'FluidEQ 曲線清單',
  'files.title.openRoom': '開啟實錄房間',
  'files.type.room': '實錄房間',
  'files.title.exportCurveFolder': '選擇存放曲線的資料夾',
} satisfies Partial<Dictionary>;

export default files;
