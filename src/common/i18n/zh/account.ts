const account = {
  'account.validation.passwordRequired': '请输入密码。',
  'account.validation.passwordShort': '请至少使用 {count} 个字符。',
  'account.validation.passwordLong': '请勿超过 128 个字符。',
  'account.validation.nameLong': '请勿超过 80 个字符。',
  'account.validation.code': '请输入六位验证码。',
  'account.menu': '账户',
  'account.eyebrow': 'FluidEQ',
  'account.title': '账户',
  'account.checking': '正在检查你的账户…',
  'account.close': '关闭',

  'account.optional':
    '登录是可选的。没有账户，FluidEQ 也和往常完全一样——一切都在这台电脑上运行，不会追踪任何内容。账户只用于确实需要它的功能。',

  'account.signIn': '登录',
  'account.signUp': '创建账户',
  'account.working': '请稍候…',
  'account.signOut': '退出登录',
  'account.signOut.confirm': '要退出这个账户吗？',
  'account.signOut.detail': '你可以随时重新登录。',
  'account.suspended.failed': '无法申请退款。请重试。',
  'account.suspended.until': '至 {date}',
  'account.suspended.daysLeft.other': '还剩 {count} 天',
  'account.suspended.daysLeft.many': '还剩 {count} 天',
  'account.suspended.daysLeft.few': '还剩 {count} 天',
  'account.suspended.daysLeft.one': '还剩 {count} 天',
  'account.suspended.asked':
    '已申请退款：{amount}。将在 {date} 账户删除时退还给你。',
  'account.suspended.ask': '申请退款',
  'account.suspended.maker': '你的场景已不在图库中，待支付给你的款项已取消。',
  'account.suspended.paid': '这段时间的付款',
  'account.suspended.bodyAsked':
    '你的账户因违反规则已被暂停。你不能再使用它或购买任何东西。',
  'account.suspended.bodyNothing':
    '你的账户因违反规则已被暂停。你不能再使用它或购买任何东西。你的账户将在 {until} 被删除。',
  'account.suspended.body':
    '你的账户因违反规则已被暂停。你不能再使用它或购买任何东西。在 {until} 之前，你可以申请退还 {from} 至 {to} 期间支付的款项。到那天，你的账户将被删除。',
  'account.suspended.title': '账户已被暂停',
  'account.suspended.eyebrow': '账户',
  'account.signOut.detailPlus': '在你重新登录之前，你的场景在这里会保持锁定。',
  'account.signOut.kept': '这台电脑上的任何内容都不会被删除。',
  'account.cover.onGraph': '图表上：{name}',
  'account.stats.owned': '拥有',
  'account.stats.likes': '赞',
  'account.scenes.title': '你的收藏',
  'account.scenes.openGallery': '打开画廊',
  'account.scenes.empty': '你获取的场景永久归你，可以从这里在图表上播放。',
  'account.scenes.playing': '播放中',
  'account.scenes.unpublished': '已取消发布',
  'account.scenes.unpublishedHint': '作者已将其从展廊中移除。它仍然属于你。',
  'account.scenes.play': '在图表上播放 {name}',
  'account.published.title': '已发布',
  'account.published.live': '在画廊中',
  'account.name.change': '更改名字',
  'account.name.changeTitle': '更改你的显示方式',
  'account.name.changeBody':
    '你在已发布场景上的昵称与名字。改动会同时在所有地方生效；你的邮箱仍然保密。',
  'account.name.cancel': '取消',
  'account.backToSignIn': '返回登录',

  'account.field.email': '电子邮箱',
  'account.field.emailHint': '不会向任何人显示——仅用于登录和验证码',
  'account.field.password': '密码',
  'account.field.passwordHint': '至少 {count} 个字符',
  'account.field.showPassword': '显示密码',
  'account.field.hidePassword': '隐藏密码',
  'account.field.code': '邮件中的验证码',

  'account.code.sent': '我们已向 {email} 发送了一个六位数验证码。',
  'account.code.sendAgain': '重新发送验证码',
  'account.code.sentAgain': '已重新发送',
  'account.code.otherEmail': '使用其他邮箱',
  'account.code.hint':
    '没有收到？请查看垃圾邮件文件夹。如果该地址已有账户，则不会发送验证码——请直接登录。',

  'account.forgot.link': '忘记密码？',
  'account.forgot.title': '重置密码',
  'account.forgot.lead': '输入注册时使用的邮箱地址，验证码将发送到那里。',
  'account.forgot.submit': '发送重置验证码',
  'account.reset.title': '设置新密码',
  'account.reset.sent':
    '我们已向 {email} 发送了一个六位数验证码。在此输入验证码和新密码。',
  'account.reset.submit': '设置新密码',

  'account.macKeychainTitle': '允许访问钥匙串以登录',
  'account.macKeychainHint':
    'FluidEQ 无法访问 Mac 的钥匙串。请重新启动 FluidEQ，然后在 macOS 提示中选择“允许”。已保存的数据仍保持加密。',
  'account.macKeychainRestart': '重新启动 FluidEQ',
  'account.macKeychainRestarting': '正在重新启动 FluidEQ…',
  'account.macKeychainManual':
    '请完全退出 FluidEQ，然后重新打开，以重试访问钥匙串。',

  'account.unavailable': '此系统不支持登录',
  'account.unavailableHint':
    '这台电脑上没有安全的地方保存登录信息，因此 FluidEQ 不会保存。其他功能一切正常。',

  'account.error.network': '无法连接账户服务。请检查网络连接后重试。',
  'account.error.rejected': '账户服务拒绝了该请求。请稍后重试。',
  'account.error.expired': '该登录已失效。请重新登录。',
  'account.error.signedOutElsewhere':
    '这台电脑已退出登录，因为你的账户在另一台电脑上登录了。一个账户最多可同时在 5 台电脑上保持登录：重新登录即可在这里使用，届时最久未使用的那台会被退出。',
  'account.error.malformed': '账户服务返回了 FluidEQ 无法读取的内容。',
  'account.error.wrongCredentials': '邮箱或密码错误。',
  'account.error.unconfirmed': '该账户尚未确认。请输入邮件中的验证码以完成。',
  'account.error.weakPassword':
    '该密码太容易被猜到。请换一个更长的、以前没用过的密码。',
  'account.error.badCode': '验证码错误或已过期。请重新获取。',
  'account.error.rateLimited': '短时间内尝试次数过多。请等待一分钟后重试。',
  'account.error.invalidEmail': '这看起来不像一个邮箱地址。',
  'account.error.alreadyRegistered': '该地址已有账户。请直接登录。',

  'account.plus.eyebrow': 'FluidEQ',

  // Signing in with Google, in the browser (main/account/googleSignIn.ts).
  'account.google': '使用 Google 继续',
  'account.google.waitingTitle': '请在浏览器中完成',
  'account.google.waitingBody':
    'Google 已在浏览器中打开。你在那里完成后，FluidEQ 会自动为你登录。',
  'account.google.cancel': '取消',
  // The sign-in screens Ivan approved on 2026-11-13 (`AccountWelcome`).
  'account.welcome.createTitle.one': '你的 {count} 个场景正在等你',
  'account.welcome.createTitle.few': '你的 {count} 个场景正在等你',
  'account.welcome.createTitle.many': '你的 {count} 个场景正在等你',
  'account.welcome.createTitle.other': '你的 {count} 个场景正在等你',
  'account.welcome.createLine.one':
    '免费账户一开始就有 {count} 点数。每个点数可换一个永久归你的场景。',
  'account.welcome.createLine.few':
    '免费账户一开始就有 {count} 点数。每个点数可换一个永久归你的场景。',
  'account.welcome.createLine.many':
    '免费账户一开始就有 {count} 点数。每个点数可换一个永久归你的场景。',
  'account.welcome.createLine.other':
    '免费账户一开始就有 {count} 点数。每个点数可换一个永久归你的场景。',
  'account.welcome.step.create': '创建账户',
  'account.welcome.step.confirm': '确认邮箱',
  'account.welcome.step.pick.one': '挑选你的 {count} 个场景',
  'account.welcome.step.pick.few': '挑选你的 {count} 个场景',
  'account.welcome.step.pick.many': '挑选你的 {count} 个场景',
  'account.welcome.step.pick.other': '挑选你的 {count} 个场景',
  'account.welcome.backTitle': '欢迎回来',
  'account.welcome.backLine': '你的场景、点数和工作室项目都还在原处。',
  'account.welcome.back.scenes': '你的场景在你登录的每台电脑上都能播放',
  'account.welcome.back.credits': '你的点数，随时可用',
  'account.welcome.back.studio': '你的工作室场景和图库',
  'account.welcome.free':
    '无论有没有账户，FluidEQ 的均衡器和音频处理都保持免费。',
  'account.google.note': '最快：一键完成，无需记住密码。',
  'account.or.email': '或使用邮箱',
  'account.signUp.withEmail': '用邮箱创建账户',
  'account.signIn.withEmail': '用邮箱登录',
  'account.signUp.terms': '创建账户即表示你同意条款和隐私政策。',
  'account.code.step': '第 2 步，共 3 步',
  'account.code.title': '查看你的邮箱',
  'account.code.confirmEmail': '确认我的邮箱',
  'account.error.googleUnfinished':
    'Google 登录未完成。请重试，或使用电子邮件登录。',
  'account.google.doneTitle': '你已登录',
  'account.google.doneBody': '可以关闭此标签页并返回 FluidEQ。',
  'account.google.doneInvite.one':
    '新账户自带 {count} 个免费点数，可用于 FluidEQ 的场景。',
  'account.google.doneInvite.few':
    '新账户自带 {count} 个免费点数，可用于 FluidEQ 的场景。',
  'account.google.doneInvite.many':
    '新账户自带 {count} 个免费点数，可用于 FluidEQ 的场景。',
  'account.google.doneInvite.other':
    '新账户自带 {count} 个免费点数，可用于 FluidEQ 的场景。',
  'account.google.failedTitle': '登录未完成',
  'account.google.failedBody': '请返回 FluidEQ 重试，或使用电子邮件登录。',
} as const;

export default account;
