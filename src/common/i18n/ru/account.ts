const account = {
  'account.validation.passwordRequired': 'Введите пароль.',
  'account.validation.passwordShort': 'Используйте не менее {count} символов.',
  'account.validation.passwordLong': 'Используйте не более 128 символов.',
  'account.validation.nameLong': 'Используйте не более 80 символов.',
  'account.validation.code': 'Введите шестизначный код.',
  'account.menu': 'Аккаунт',
  'account.eyebrow': 'FluidEQ',
  'account.title': 'Аккаунт',
  'account.checking': 'Проверяем аккаунт…',
  'account.close': 'Закрыть',

  'account.optional':
    'Вход необязателен. Без аккаунта FluidEQ работает точно так же, как всегда: всё выполняется на этом компьютере, и ничего не отслеживается. Аккаунт нужен только для тех частей, которым он действительно необходим.',

  'account.signIn': 'Войти',
  'account.signUp': 'Создать аккаунт',
  'account.working': 'Секунду…',
  'account.signOut': 'Выйти',
  'account.signOut.confirm': 'Выйти из этого аккаунта?',
  'account.signOut.detail': 'Войти снова можно в любой момент.',
  'account.suspended.failed':
    'Не удалось запросить возврат. Попробуйте ещё раз.',
  'account.suspended.until': 'до {date}',
  'account.suspended.daysLeft.other': 'Осталось {count} дня',
  'account.suspended.daysLeft.many': 'Осталось {count} дней',
  'account.suspended.daysLeft.few': 'Осталось {count} дня',
  'account.suspended.daysLeft.one': 'Остался {count} день',
  'account.suspended.asked':
    'Возврат запрошен: {amount}. Он поступит {date}, когда аккаунт будет удалён.',
  'account.suspended.ask': 'Запросить возврат',
  'account.suspended.maker':
    'Ваших сцен больше нет в галерее, а ожидавшие выплаты средства отменены.',
  'account.suspended.paid': 'Оплачено в эти дни',
  'account.suspended.bodyAsked':
    'Ваш аккаунт приостановлен за нарушение правил. Вы больше не можете им пользоваться и совершать покупки.',
  'account.suspended.bodyNothing':
    'Ваш аккаунт приостановлен за нарушение правил. Вы больше не можете им пользоваться и совершать покупки. {until} ваш аккаунт будет удалён.',
  'account.suspended.body':
    'Ваш аккаунт приостановлен за нарушение правил. Вы больше не можете им пользоваться и совершать покупки. До {until} вы можете запросить возврат оплаченного с {from} по {to}. В этот день ваш аккаунт будет удалён.',
  'account.suspended.title': 'Аккаунт приостановлен',
  'account.suspended.eyebrow': 'Аккаунт',
  'account.signOut.detailPlus':
    'Ваши сцены останутся здесь заблокированными, пока вы снова не войдёте.',
  'account.signOut.kept': 'На этом компьютере ничего не удалится.',
  'account.cover.onGraph': '{name} на графике',
  'account.stats.owned': 'Ваши',
  'account.stats.likes': 'Лайки',
  'account.scenes.title': 'Ваша коллекция',
  'account.scenes.openGallery': 'Открыть галерею',
  'account.scenes.empty':
    'Полученные сцены остаются вашими, и отсюда их можно включить на графике.',
  'account.scenes.playing': 'Играет',
  'account.scenes.unpublished': 'Не в галерее',
  'account.scenes.unpublishedHint':
    'Автор убрал её из галереи. Она остаётся вашей.',
  'account.scenes.play': 'Включить {name} на графике',
  'account.published.title': 'Публикации',
  'account.published.live': 'В галерее',
  'account.name.change': 'Изменить имя',
  'account.name.changeTitle': 'Измените, как вас видят',
  'account.name.changeBody':
    'Ваш ник и имя на опубликованных вами сценах. Они меняются везде сразу; ваш адрес почты остаётся скрытым.',
  'account.name.cancel': 'Отмена',
  'account.backToSignIn': 'Назад ко входу',

  'account.field.email': 'Эл. почта',
  'account.field.emailHint':
    'никому не показывается — только для входа и кодов',
  'account.field.password': 'Пароль',
  'account.field.passwordHint': 'не меньше {count} символов',
  'account.field.showPassword': 'Показать пароль',
  'account.field.hidePassword': 'Скрыть пароль',
  'account.field.code': 'Код из письма',

  'account.code.sent': 'Мы отправили шестизначный код на {email}.',
  'account.code.sendAgain': 'Отправить код ещё раз',
  'account.code.sentAgain': 'Отправлено снова',
  'account.code.otherEmail': 'Другой адрес',
  'account.code.hint':
    'Ничего не пришло? Проверьте папку «Спам». А если аккаунт с этим адресом уже был, код не отправляется — просто войдите.',

  'account.forgot.link': 'Забыли пароль?',
  'account.forgot.title': 'Сброс пароля',
  'account.forgot.lead':
    'Введите адрес, с которым регистрировались, и туда придёт код.',
  'account.forgot.submit': 'Отправить код для сброса',
  'account.reset.title': 'Придумайте новый пароль',
  'account.reset.sent':
    'Мы отправили шестизначный код на {email}. Введите его здесь вместе с новым паролем.',
  'account.reset.submit': 'Задать новый пароль',

  'account.macKeychainTitle': 'Разрешите доступ к Связке ключей для входа',
  'account.macKeychainHint':
    'FluidEQ не смог получить доступ к Связке ключей Mac. Перезапустите FluidEQ и выберите «Разрешить» в запросе macOS. Сохранённые данные остаются зашифрованными.',
  'account.macKeychainRestart': 'Перезапустить FluidEQ',
  'account.macKeychainRestarting': 'Перезапуск FluidEQ…',
  'account.macKeychainManual':
    'Полностью закройте FluidEQ, затем откройте его снова, чтобы повторить доступ к Связке ключей.',

  'account.unavailable': 'Вход недоступен в этой системе',
  'account.unavailableHint':
    'На этом компьютере нет безопасного места для хранения входа, поэтому FluidEQ не будет его сохранять. Всё остальное работает как обычно.',

  'account.error.network':
    'Не удалось связаться с сервисом аккаунтов. Проверьте подключение и попробуйте снова.',
  'account.error.rejected':
    'Сервис аккаунтов отклонил запрос. Попробуйте ещё раз через минуту.',
  'account.error.expired': 'Этот вход больше не действителен. Войдите снова.',
  'account.error.signedOutElsewhere':
    'С этого компьютера выполнен выход, потому что ваш аккаунт вошёл на другом. Аккаунт может быть активен одновременно не более чем на 5 компьютерах: войдите снова, чтобы пользоваться им здесь, и вместо этого будет выполнен выход на компьютере, которым пользовались дольше всего назад.',
  'account.error.malformed':
    'Сервис аккаунтов прислал то, что FluidEQ не смог прочитать.',
  'account.error.wrongCredentials': 'Неверная почта или пароль.',
  'account.error.unconfirmed':
    'Этот аккаунт ещё не подтверждён. Введите код из письма, чтобы завершить.',
  'account.error.weakPassword':
    'Этот пароль слишком легко угадать. Попробуйте длиннее — и не тот, что уже использовали.',
  'account.error.badCode': 'Код неверен или устарел. Запросите новый.',
  'account.error.rateLimited':
    'Слишком много попыток за короткое время. Подождите минуту и попробуйте снова.',
  'account.error.invalidEmail': 'Это не похоже на адрес электронной почты.',
  'account.error.alreadyRegistered':
    'Аккаунт с этим адресом уже существует. Просто войдите.',

  'account.plus.eyebrow': 'FluidEQ',

  // Signing in with Google, in the browser (main/account/googleSignIn.ts).
  'account.google': 'Продолжить с Google',
  'account.google.waitingTitle': 'Завершите вход в браузере',
  'account.google.waitingBody':
    'Google открыт в вашем браузере. FluidEQ сам выполнит вход, как только вы закончите там.',
  'account.google.cancel': 'Отмена',
  // The sign-in screens Ivan approved on 2026-11-13 (`AccountWelcome`).
  'account.welcome.createTitle.one': 'Ваша бесплатная сцена ждёт',
  'account.welcome.createTitle.few': 'Ваши {count} сцены ждут',
  'account.welcome.createTitle.many': 'Ваши {count} сцен ждут',
  'account.welcome.createTitle.other': 'Ваши {count} сцены ждут',
  'account.welcome.createLine.one':
    'Бесплатный аккаунт начинается с {count} кредита. Он даёт сцену, которая останется у вас навсегда.',
  'account.welcome.createLine.few':
    'Бесплатный аккаунт начинается с {count} кредитов. Каждый даёт сцену, которая останется у вас навсегда.',
  'account.welcome.createLine.many':
    'Бесплатный аккаунт начинается с {count} кредитов. Каждый даёт сцену, которая останется у вас навсегда.',
  'account.welcome.createLine.other':
    'Бесплатный аккаунт начинается с {count} кредитов. Каждый даёт сцену, которая останется у вас навсегда.',
  'account.welcome.step.create': 'Создайте аккаунт',
  'account.welcome.step.confirm': 'Подтвердите почту',
  'account.welcome.step.pick.one': 'Выберите свою сцену',
  'account.welcome.step.pick.few': 'Выберите {count} сцены',
  'account.welcome.step.pick.many': 'Выберите {count} сцен',
  'account.welcome.step.pick.other': 'Выберите {count} сцены',
  'account.welcome.backTitle': 'С возвращением',
  'account.welcome.backLine':
    'Ваши сцены, кредиты и проекты «Студии» там, где вы их оставили.',
  'account.welcome.back.scenes':
    'Ваши сцены работают на любом компьютере, где вы входите',
  'account.welcome.back.credits': 'Ваши кредиты, готовые к тратам',
  'account.welcome.back.studio': 'Ваши сцены из «Студии» и галерея',
  'account.welcome.free':
    'Эквалайзер и звук FluidEQ остаются бесплатными — с аккаунтом или без.',
  'account.google.note': 'Быстрее всего: один клик, никаких паролей.',
  'account.or.email': 'или по электронной почте',
  'account.signUp.withEmail': 'Создать аккаунт по почте',
  'account.signIn.withEmail': 'Войти по почте',
  'account.signUp.terms':
    'Создавая аккаунт, вы принимаете Условия и Политику конфиденциальности.',
  'account.code.step': 'Шаг 2 из 3',
  'account.code.title': 'Проверьте почту',
  'account.code.confirmEmail': 'Подтвердить почту',
  'account.error.googleUnfinished':
    'Вход через Google не завершён. Попробуйте ещё раз или войдите по электронной почте.',
  'account.google.doneTitle': 'Вы вошли',
  'account.google.doneBody': 'Эту вкладку можно закрыть и вернуться в FluidEQ.',
  'account.google.doneInvite.one':
    'Новые аккаунты получают {count} бесплатный кредит на сцены в FluidEQ.',
  'account.google.doneInvite.few':
    'Новые аккаунты получают {count} бесплатных кредита на сцены в FluidEQ.',
  'account.google.doneInvite.many':
    'Новые аккаунты получают {count} бесплатных кредитов на сцены в FluidEQ.',
  'account.google.doneInvite.other':
    'Новые аккаунты получают {count} бесплатных кредита на сцены в FluidEQ.',
  'account.google.failedTitle': 'Вход не завершён',
  'account.google.failedBody':
    'Вернитесь в FluidEQ, чтобы попробовать снова, или войдите по электронной почте.',
} as const;

export default account;
