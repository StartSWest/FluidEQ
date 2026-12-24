/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Recorded rooms in the Room's page: the menu's group, its two dialogs, and
 * why a file somebody picked is no room (`dsp.room.recorded.*`).
 */
export default {
  'dsp.room.recorded.title': '實錄房間',
  'dsp.room.recorded.mine': '我的房間',
  'dsp.room.recorded.library': '房間庫',
  'dsp.room.recorded.hint': '真實的房間，和坐在裡面的人聽到的喇叭聲音一樣。',
  'dsp.room.recorded.stereo': '立體聲',
  'dsp.room.recorded.count': '{count} 支喇叭',
  'dsp.room.recorded.own': '你自己的錄音',
  'dsp.room.recorded.where': '地點',
  'dsp.room.recorded.speakers': '喇叭',
  'dsp.room.recorded.reverb': '殘響',
  'dsp.room.recorded.recordedWith': '錄音設備',
  'dsp.room.recorded.credit': '作者',
  'dsp.room.recorded.adapted': '{names}。已為 FluidEQ 調整。',
  'dsp.room.recorded.licence': '授權條款',
  'dsp.room.recorded.use': '使用這個房間',
  'dsp.room.recorded.pickFiles': '選擇檔案',
  'dsp.room.recorded.pickFolder': '選擇資料夾',
  'dsp.room.recorded.pickHint':
    'WAV 檔案、裝有它們的資料夾、HeSuVi 或 Impulcifer 的檔案，或 Equalizer APO 的設定檔。',
  'dsp.room.recorded.empty': '你還沒有自己的房間',
  'dsp.room.recorded.mirrored': '由對側喇叭產生',
  'dsp.room.recorded.leftOut': '這份設定檔裡的等化器不屬於房間，沒有帶入。',
  'dsp.room.recorded.name': '名稱',
  'dsp.room.recorded.dummyHead': '人工頭',
  'dsp.room.recorded.ownEars': '我自己的耳朵，耳機已校正',
  'dsp.room.recorded.save': '儲存並使用',
  'dsp.room.recorded.remove': '移除',
  'dsp.room.recorded.doubled': '這個房間已經校正了你的耳機，而耳機校正也開著。',
  'dsp.room.recorded.resting':
    '距離、尺寸、牆壁、頭部和喇叭的位置都由錄音決定。',
  'dsp.room.recorded.missing': '找不到這個房間的錄音',
  'dsp.room.recorded.engineOld':
    '實錄房間需要最新的 FluidEQ Engine。引擎更新後房間就會啟用。',
  'dsp.room.recorded.refused.oneEar':
    '這個檔案每支喇叭只有一個聲道。房間需要兩個：每隻耳朵一個。',
  'dsp.room.recorded.refused.channels':
    '這個檔案的聲道數不符合 FluidEQ 認識的任何房間格式。',
  'dsp.room.recorded.refused.mixed':
    '這些檔案不屬於同一個房間：取樣率或聲道不一致。',
  'dsp.room.recorded.refused.noFront': '這份錄音裡沒有前方的一對喇叭。',
  'dsp.room.recorded.refused.noRoom': '這份設定檔不構成房間。',
  'dsp.room.recorded.refused.network':
    '這份設定檔指向網路上的檔案，FluidEQ 不會開啟它。',
  'dsp.room.recorded.refused.missingFile': '這個房間需要的一個檔案不在原位。',
  'dsp.room.recorded.refused.noFiles': '這裡沒有 WAV 檔案。',
  'dsp.room.recorded.refused.tooLarge': '檔案太大，不可能是房間。',
};
