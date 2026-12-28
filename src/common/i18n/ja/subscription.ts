/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { Dictionary } from '../en';

const subscription: Partial<Dictionary> = {
  'subscription.name': 'Plus',
  'subscription.get': 'Plus に登録',
  'subscription.getAgain': 'Plus に再登録',
  'subscription.manage': 'Plus を管理',
  'subscription.included': 'Plus に含まれます',
  'subscription.veil.withPlus': 'あなたの Plus で再生されます',

  'subscription.plan.monthly': '月額',
  'subscription.plan.yearly': '年額',
  'subscription.plan.perMonth': '月 {price}',
  'subscription.plan.perYear': '年 {price}',
  'subscription.plan.both': '月 {monthly} または年 {yearly}',
  'subscription.plan.cancelAnytime': 'いつでも解約できます。',
  'subscription.plan.monthlyEquivalent': '月あたり {price} です。',
  'subscription.plan.save': '{percent}% お得',

  'subscription.status.grace':
    'FluidEQ はサーバーで Plus を確認できませんでした。{date} までは引き続き使えます。',
  'subscription.status.waiting':
    'Stripe による支払いの確認を待っています。Plus はここで自動的に有効になります。',

  'subscription.ways.title': 'Plus とクレジット、どちら?',
  'subscription.ways.credits.each': '1 回に 1 シーン、各 {credits}',
  'subscription.ways.credits.keep': 'Plus がなくてもずっとあなたのもの',
  'subscription.ways.plus.every': 'すべてのシーンと Plus のルック',
  'subscription.ways.plus.while': 'メンバーの間',

  'subscription.scene.twoWays': '手に入れる 2 つの方法',
  'subscription.scene.keep.title': 'このシーンを持つ',
  'subscription.scene.keep.body':
    'すべてのアップデート込みで、ずっとあなたのもの。{credits}。',
  'subscription.scene.plus.title': 'すべてのシーンと Plus のルック',
  'subscription.scene.plus.body':
    'このシーンもほかのシーンも、メンバーの間すべて。{prices}。',
  'subscription.scene.member.note':
    'Plus がある限り、グラフとライトで再生され、FluidWallpapers ならデスクトップでも再生されます。',
  'subscription.scene.member.keep':
    'Plus が終わっても使いたいですか? クレジットで持てば、ずっとあなたのものです。',
  'subscription.scene.member.keepButton': 'ずっと持つ · {credits}',

  'subscription.lapse.title': 'Plus メンバーシップが終了しました',
  'subscription.lapse.body':
    'これらのシーンは Plus で再生していたため、ダウンロードはこのコンピューターから削除されました。クレジットで入手してずっと持つか、Plus に再登録してすべてのシーンを使えます。',
  'subscription.lapse.more': 'ほか {count} 件',
  'subscription.lapse.find': '探す',
  'subscription.lapse.notNow': '今はしない',

  'subscription.sheet.eyebrow': 'シーンとルック',
  'subscription.sheet.description':
    'シーンにあるすべてのシーン（FluidEQ のものもコミュニティのものも）と、Plus のルック（ウィンドウテーマ、DSP スキン、ノブ、スライダー、グラフスタイル、上部の波形、メーター）を、それぞれ Plus に入った日から。',
  'subscription.sheet.heading': 'Plus がある間、すべてのシーンと Plus のルック',
  'subscription.sheet.lead':
    'シーンはここでグラフとライトに、FluidWallpapers ではデスクトップに流れます。ルックは FluidEQ そのものを飾ります。サインインするどのコンピューターでも。',
  'subscription.sheet.choose': '支払い方法',
  'subscription.sheet.renews':
    'Plus は解約するまで更新されます。Stripe のページでいつでも解約できます。',
  'subscription.sheet.ends':
    'Plus が終わると、それで使えていたシーンとルックは止まり、ダウンロードはこのコンピューターから削除されます。',
  'subscription.sheet.pay': '支払いへ進む · {price}',
  'subscription.sheet.again': 'Stripe のページをもう一度開く',
  'subscription.sheet.waiting':
    'ブラウザーの Stripe のページで手続きを完了してください。Plus はここで自動的に有効になります。',
  'subscription.sheet.fine':
    '続行すると規約への同意が記録されます。支払いは Stripe のページで行い、FluidEQ がカード情報を見ることはありません。',
  'subscription.sheet.notNow': '今はしない',
  'subscription.sheet.done.title': 'Plus が有効になりました',
  'subscription.sheet.done.body':
    'すべてのシーンと Plus のルックが使えるようになりました。',
  'subscription.sheet.done.see': 'シーンを見る',

  'subscription.error.termsChanged':
    '規約が更新されました。内容を確認してから続行してください。',
  'subscription.error.needsEmail':
    '先にメールアドレスを確認してから、もう一度お試しください。',
  'subscription.error.needsUpdate':
    'Plus に登録するには FluidEQ を更新してください。',
  'subscription.error.alreadySubscribed':
    'このアカウントはすでに Plus に登録しています。',
  'subscription.error.notOnSale': '現在 Plus は販売されていません。',
  'subscription.error.banned': 'このアカウントは現在 Plus に登録できません。',
  'subscription.error.signedOut':
    'Plus に登録するには、もう一度サインインしてください。',
  'subscription.error.failed':
    'Stripe のページを開けませんでした。接続を確認して、もう一度お試しください。',

  'subscription.manage.opened': 'Stripe のページがブラウザーで開きました。',
  'subscription.manage.none':
    'このアカウントには管理する Plus メンバーシップがありません。',
  'subscription.manage.signedOut':
    'Plus を管理するには、もう一度サインインしてください。',
  'subscription.manage.failed':
    'Stripe のページを開けませんでした。接続を確認して、もう一度お試しください。',

  'subscription.cardGet': '入手',
  'subscription.makeScenes': 'FluidWallpapers で自分のシーンを作る',
  'subscription.banner.title':
    'Plus: シーンもルックも、ひとつのサブスクリプションで',
  'subscription.banner.body':
    'FluidEQ と FluidWallpapers でひとつのサブスクリプション。新しいものも含むすべてのシーンと、ルック（ウィンドウテーマ、DSP スキン、ノブ、スライダー、グラフスタイル、上部の波形、メーター）を、それぞれ Plus に入った日から。',
  'subscription.banner.credit':
    'Plus がなくてもシーンやルックがほしいですか？クレジットで手に入れれば、ずっとあなたのものです。',
  'subscription.banner.or': 'または {price}',
  'subscription.line.renews':
    'すべてのシーンと Plus のルックが使えます · {date} に更新 · FluidWallpapers でも使えます',
  'subscription.line.ends':
    '{date} まですべてのシーンと Plus のルックが使えます · FluidWallpapers でも使えます',
  'subscription.line.plain':
    'すべてのシーンと Plus のルックが使えます · FluidWallpapers でも使えます',
  'subscription.sheet.both':
    'FluidEQ と FluidWallpapers で共通のサブスクリプションです。どちらで登録しても両方で使えます。',
  'subscription.sheet.keepOne':
    'または、{name} だけを Plus がなくてもずっと持つ:',

  'subscription.account.yours': 'すべてのシーンと Plus のルックが使えます',
  'subscription.includes':
    'シーン、ウィンドウテーマ、DSP スキン、ノブ、スライダー、グラフスタイル、上部の波形、メーター。各ルックは Plus に入った日から。',
  'subscription.account.renews': '{date} に更新 · FluidWallpapers でも有効',
  'subscription.account.ends': '{date} に終了 · FluidWallpapers でも有効',
  'subscription.welcome.title': 'または Plus で、すべてを',
  'subscription.welcome.body':
    'FluidEQ と FluidWallpapers でひとつのサブスクリプション。新しいものも含むすべてのシーンと、ルック（ウィンドウテーマ、DSP スキン、ノブ、スライダー、グラフスタイル、上部の波形、メーター）を、それぞれ Plus に入った日から。',
  'subscription.welcome.signIn': 'サインインして Plus に登録',
  'subscription.welcome.trial':
    'Plus は初めてですか？{days} 日間無料で試せます。カード不要で、終了後も請求はありません。',
  'subscription.renew': 'Plus を再開',
  'subscription.pass.member': 'メンバー',
  'subscription.pass.ending': '解約済み · その日までは使えます',
  'subscription.everyScene.title': 'すべてのシーンがあなたのものです',
  'subscription.everyScene.body':
    'このアカウントはギャラリーのすべてのシーンを所有しているため、Plus で増えるものはありません。',
  'subscription.chip.until': 'Plus {date} まで',
  'subscription.trial.button': 'Plus を {days} 日間無料で試す',
  'subscription.trial.dialFree': '日間無料',
  'subscription.trial.title': 'Plus を {days} 日間無料で',
  'subscription.trial.lead':
    'Plus のシーンを 40 個、ルックを 40 個まで、FluidEQ でも FluidWallpapers でも、まる 1 週間。',
  'subscription.trial.noCard': 'カード不要',
  'subscription.trial.noCardDetail': '入力するものはなく、請求もありません。',
  'subscription.trial.ends': 'そのまま終わります',
  'subscription.trial.endsDetail':
    '{date} に終わります。それまでに Plus を選ばなければ。',
  'subscription.trial.kept': '買ったものは残ります',
  'subscription.trial.keptDetail':
    'クレジットで買ったシーンとルックはずっとあなたのものです。',
  'subscription.trial.start': '無料の 1 週間を始める',
  'subscription.trial.starting': '開始しています…',
  'subscription.trial.plans': 'プランを見る',
  'subscription.trial.once':
    '無料の 1 週間はお一人様 1 回です。始めると、次に同意したことになります:',
  'subscription.trial.startedTitle': '無料の 1 週間が始まりました',
  'subscription.trial.startedBody':
    '{date} まで、Plus のシーンを 40 個、ルックを 40 個まで使えます。料金はかかりません。',
  'subscription.trial.explore': 'シーンを見る',
  'subscription.trial.daysLeft': '無料期間 · 残り {count} 日',
  'subscription.trial.lastDay': '無料期間 · 最終日',
  'subscription.trial.lineEnds': '{date} に終わります。請求はありません。',
  'subscription.trial.keep': 'Plus を続ける',
  'subscription.trial.during':
    '無料の 1 週間を利用中です。{date} 以降も Plus を続けるにはプランを選んでください。',
  'subscription.trial.reminderTitle': '無料の 1 週間は {date} に終わります',
  'subscription.trial.reminderBody':
    'すべてのシーンと Plus のルックを続けるには Plus を選んでください。選ばなければそのまま終わり、料金はかかりません。',
  'subscription.trial.reminderDismiss': '閉じる',
  'subscription.trial.endedTitle': '無料の 1 週間が終わりました',
  'subscription.trial.endedBody':
    '料金はかかっていません。クレジットで買ったシーンとルックはあなたのものです。',
  'subscription.trial.endedDismiss': '今はしない',
  'subscription.trial.exitTitle': 'Plus にしなかった理由は?',
  'subscription.trial.exitHint': '任意、ワンタップ。',
  'subscription.trial.exitThanks': 'ありがとうございます。参考になります。',
  'subscription.trial.reasonPrice': '価格',
  'subscription.trial.reasonNotEnough': '好きなシーンが少ない',
  'subscription.trial.reasonFreeIsEnough': '無料のシーンで十分',
  'subscription.trial.reasonNoTime': '試す時間がなかった',
  'subscription.trial.reasonProblems': 'うまく動かなかった',
  'subscription.trial.reasonPayment': '支払えなかった',
  'subscription.trial.reasonOther': 'その他',
  'subscription.trial.ineligible':
    'このアカウントは無料の 1 週間を利用済みです。',
  'subscription.trial.unavailable': '無料の 1 週間は現在ご利用いただけません。',
  // A gift of Plus (premium 0144).
  'subscription.pass.gift': 'ギフト',
  'subscription.gift.lineUntil':
    'すべてのシーンと Plus のルックが使えます。{date} までのギフト · FluidWallpapers でも使えます',
  'subscription.gift.line':
    'すべてのシーンと Plus のルックが使えます。ギフト · FluidWallpapers でも使えます',
  'subscription.gift.accountUntil':
    'ギフト（{date} まで） · FluidWallpapers でも有効',
  'subscription.gift.account': '終了日のないギフト · FluidWallpapers でも有効',
};

export default subscription;
