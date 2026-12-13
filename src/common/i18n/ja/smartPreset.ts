/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

const smartPreset = {
  'smartPreset.title': 'Smart EQ',
  'smartPreset.label': 'Smart EQ：FluidEQ が作るプリセット',
  'smartPreset.sides': '調整する方法',
  'smartPreset.where': 'FluidEQ 独自のルール · AI なし',
  'smartPreset.noAi': 'AI がなくても Smart EQ が作成',
  'smartPreset.row.key': 'AI なし',
  'smartPreset.row.hint':
    'FluidEQ が測定し、独自のルールでプリセット全体を作ります',
  'smartPreset.empty.title': 'FluidEQ が作る、レコードのためのプリセット。',
  'smartPreset.empty.body':
    'レコードを測定し、スタイルを読み取り、カーブとフィルターを設定します。入力も AI も不要です。',
  'smartPreset.empty.playing': '再生中の曲',
  'smartPreset.empty.playingNone': 'ライブラリの曲を再生してください',
  'smartPreset.empty.library':
    'またはライブラリで曲やアルバムを右クリックして Smart EQ を選びます。',
  'smartPreset.empty.fine':
    'あなたのファイルの測定と FluidEQ のジャンルプリセットから作ります。「もう少し柔らかく」のような注文は「AI で調整」をお使いください。',
  'smartPreset.step.measure': 'レコードを測定',
  'smartPreset.step.style': 'スタイルを読み取る',
  'smartPreset.step.build': 'カーブとフィルターを作成',
  'smartPreset.step.check': '曲で確認',
  'smartPreset.progress.starting': '測定を開始しています',
  'smartPreset.progress.building': 'プリセットを作成中',
  'smartPreset.progress.checking': '{title} で確認中',
  'smartPreset.measured.songs': '{total} 曲中 {count} 曲',
  'smartPreset.style.label': 'スタイル',
  'smartPreset.style.none': 'スタイルなし',
  'smartPreset.style.noneHint': '測定だけで作成',
  'smartPreset.style.hint': 'このプリセットの出発点になるジャンルプリセット',
  'smartPreset.style.fromTags': 'レコードのタグから読み取り',
  'smartPreset.style.fromYou': 'あなたが選択',
  'smartPreset.style.fromNone': 'タグにジャンルなし：測定だけで作成',
  'smartPreset.retouch.tone': 'トーン',
  'smartPreset.retouch.warmer': '暖かく',
  'smartPreset.retouch.brighter': '明るく',
  'smartPreset.retouch.bass': '低音',
  'smartPreset.retouch.lessBass': '低音を減らす',
  'smartPreset.retouch.moreBass': '低音を増やす',
  'smartPreset.retouch.strength': '強さ',
  'smartPreset.retouch.gentler': '控えめに',
  'smartPreset.retouch.stronger': '強めに',
  'smartPreset.retouch.note':
    '手直しのたびにプリセットを作り直して確認します。',
  'smartPreset.why.excess': 'このレコードはここでバランスより {db} dB 多い。',
  'smartPreset.why.lack': 'このレコードはここでバランスより {db} dB 少ない。',
  'smartPreset.why.retouch': 'あなたの手直し：{name}。',
  'smartPreset.why.style': 'このスタイル本来の質感。',
  'smartPreset.why.styleHalved':
    'このスタイルの質感を半分で：音源が強くリミッターをかけられています。',
  'smartPreset.why.wide':
    'すでに広い：サイドはセンターより {db} dB 下。これ以上は広げません。',
  'smartPreset.why.bright':
    '高域はすでにバランスより {db} dB 上：倍音は加えません。',
  'smartPreset.why.deep':
    '低域はすでにバランスより {db} dB 上：低音は生成しません。',
  'smartPreset.why.sibilant':
    'サ行の帯域がその下のプレゼンスより {db} dB 高い。',
  'smartPreset.why.louder':
    'あなたのサウンドより {lu} LU 大きかったため下げました。',
  'smartPreset.why.quieter':
    'あなたのサウンドより {lu} LU 小さかったため上げました。',
  'smartPreset.why.peak':
    'ピークが {dbtp} dBTP に達したため、シーリングを下げました。',
  'smartPreset.note.missed': '開けませんでした：{titles}。',
  'smartPreset.note.unjudged':
    '音が少なくトーンを判断できません：カーブはスタイルのままです。',
  'smartPreset.note.compromise':
    '曲同士が最大 {db} dB 離れています：一つのプリセットは折衷になります。',
  'smartPreset.note.asItIs':
    'このレコードはバランスどおり：スタイルのプリセットがそのまま合います。',
  'smartPreset.failed.notFound': 'そのレコードはもうライブラリにありません。',
  'smartPreset.failed.noHost':
    '測定用の FluidEQ プレーヤーを起動できませんでした。',
  'smartPreset.failed.unreadable':
    'ファイルを開けませんでした：移動された可能性があります。',
  'smartPreset.failed.cancelled': 'キャンセルしました。何も変更していません。',
  'smartPreset.failed.failed': '測定が完了しませんでした。',
  'smartPreset.again': '再試行',
  'smartPreset.auto.make': 'Smart EQ で調整',
  'smartPreset.auto.hint':
    'レコードを測定し、カーブとフィルターを含むプリセットを丸ごと作ります。AI は使いません。',
  'smartPreset.auto.album': 'そのアルバム',
  'smartPreset.graph.measuring': '測定中 {percent}%',
  'smartPreset.graph.checking': 'プリセットを確認中',
  'smartPreset.graph.done': '下書きを再生中',
} as const;

export default smartPreset;
