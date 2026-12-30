; Everything the engine page, the two engine paths and the last page say, in the
; languages the installer is built for (`build.nsis.installerLanguages` in
; package.json).
;
; Kept apart from installer.nsh because of the way makensis reads files, which
; cost a screenful of mangled apostrophes to learn. electron-builder hands
; makensis the main script on stdin with -INPUTCHARSET UTF8, and that flag
; reaches the main script only: an !include without a byte-order mark is read
; in the machine's ANSI code page instead. The apostrophe in "Windows’"
; arrived on the page as three characters (a-circumflex, euro sign, trade
; mark sign), and every Cyrillic, Devanagari and CJK string here would have
; arrived as nonsense.
;
; A BOM would fix it and cannot be used: this project's encoding check rejects
; one in every tracked text file, because a BOM written by accident is by far
; the more common bug. So the charset is stated at the !include instead, which
; needs neither a BOM nor a flag from whoever is compiling.
;
; Spanish is ${LANG_SPANISHINTERNATIONAL}, not ${LANG_SPANISH}: app-builder-lib
; maps es_ES onto NSIS's SpanishInternational language file (3082), and a
; LangString set for 1034 would leave 3082 unset. That is a warning, and
; electron-builder runs makensis with -WX, so it is also a failed build.
;
; The engine's own name stays in English in every locale. It is the name in the
; binary's version resource, which is what Windows reads out in the consent
; prompt a moment later, and a name that changes between the page and the UAC
; dialog is a name that earns a "no".
!macro EngineLangStrings
LangString EngineTitle ${LANG_ENGLISH} "How should FluidEQ process your sound?"
LangString EngineTitle ${LANG_SIMPCHINESE} "FluidEQ 该如何处理你的声音？"
LangString EngineTitle ${LANG_TRADCHINESE} "您希望 FluidEQ 如何處理音效？"
LangString EngineTitle ${LANG_KOREAN} "FluidEQ에서 소리를 어떻게 처리할까요?"
LangString EngineTitle ${LANG_HINDI} "FluidEQ आपकी आवाज़ को कैसे प्रोसेस करे?"
LangString EngineTitle ${LANG_SPANISHINTERNATIONAL} "¿Cómo debe procesar FluidEQ tu sonido?"
LangString EngineTitle ${LANG_FRENCH} "Comment FluidEQ doit-il traiter votre son ?"
LangString EngineTitle ${LANG_PORTUGUESEBR} "Como o FluidEQ deve processar o seu som?"
LangString EngineTitle ${LANG_RUSSIAN} "Как FluidEQ должен обрабатывать ваш звук?"
LangString EngineTitle ${LANG_JAPANESE} "FluidEQ で音をどう処理しますか？"
LangString EngineTitle ${LANG_GERMAN} "Wie soll FluidEQ Ihren Ton verarbeiten?"
LangString EngineTitle ${LANG_ITALIAN} "Come deve elaborare il suono FluidEQ?"

LangString EngineSubtitle ${LANG_ENGLISH} "One engine runs for the whole PC. You can switch later from the app menu."
LangString EngineSubtitle ${LANG_SIMPCHINESE} "整台电脑只运行一个引擎。之后可以在应用菜单里切换。"
LangString EngineSubtitle ${LANG_TRADCHINESE} "整台電腦使用同一個音效引擎。之後可在應用程式選單中切換。"
LangString EngineSubtitle ${LANG_KOREAN} "PC 전체에 하나의 엔진을 사용합니다. 나중에 앱 메뉴에서 바꿀 수 있습니다."
LangString EngineSubtitle ${LANG_HINDI} "पूरे PC के लिए एक ही इंजन चलता है। बाद में ऐप के मेन्यू से बदल सकते हैं।"
LangString EngineSubtitle ${LANG_SPANISHINTERNATIONAL} "Un único motor funciona en todo el PC. Puedes cambiarlo después desde el menú de la aplicación."
LangString EngineSubtitle ${LANG_FRENCH} "Un seul moteur tourne pour tout le PC. Vous pourrez en changer plus tard depuis le menu de l’application."
LangString EngineSubtitle ${LANG_PORTUGUESEBR} "Um único motor funciona em todo o PC. Você pode trocar depois no menu do app."
LangString EngineSubtitle ${LANG_RUSSIAN} "Для всего компьютера работает один движок. Позже его можно сменить в меню приложения."
LangString EngineSubtitle ${LANG_JAPANESE} "エンジンは PC 全体で 1 つだけ動きます。あとからアプリのメニューで切り替えられます。"
LangString EngineSubtitle ${LANG_GERMAN} "Eine Engine läuft für den ganzen PC. Sie können später im App-Menü wechseln."
LangString EngineSubtitle ${LANG_ITALIAN} "Un solo motore lavora su tutto il PC. Puoi cambiarlo più tardi dal menu dell’app."

LangString EngineFluid ${LANG_ENGLISH} "FluidEQ Audio Processing Engine (recommended)"
LangString EngineFluid ${LANG_SIMPCHINESE} "FluidEQ Audio Processing Engine（推荐）"
LangString EngineFluid ${LANG_TRADCHINESE} "FluidEQ Audio Processing Engine（建議使用）"
LangString EngineFluid ${LANG_KOREAN} "FluidEQ Audio Processing Engine (권장)"
LangString EngineFluid ${LANG_HINDI} "FluidEQ Audio Processing Engine (अनुशंसित)"
LangString EngineFluid ${LANG_SPANISHINTERNATIONAL} "FluidEQ Audio Processing Engine (recomendado)"
LangString EngineFluid ${LANG_FRENCH} "FluidEQ Audio Processing Engine (recommandé)"
LangString EngineFluid ${LANG_PORTUGUESEBR} "FluidEQ Audio Processing Engine (recomendado)"
LangString EngineFluid ${LANG_RUSSIAN} "FluidEQ Audio Processing Engine (рекомендуется)"
LangString EngineFluid ${LANG_JAPANESE} "FluidEQ Audio Processing Engine（推奨）"
LangString EngineFluid ${LANG_GERMAN} "FluidEQ Audio Processing Engine (empfohlen)"
LangString EngineFluid ${LANG_ITALIAN} "FluidEQ Audio Processing Engine (consigliato)"

LangString EngineFluidHint ${LANG_ENGLISH} "Runs inside Windows’ own audio system, after your sound card’s effects, so Alienware Sound Center, Nahimic, MaxxAudio and Dolby keep working. EQ and the DSP rack apply to everything, with no restart."
LangString EngineFluidHint ${LANG_SIMPCHINESE} "运行在 Windows 自己的音频系统内，位于声卡音效之后，因此 Alienware Sound Center、Nahimic、MaxxAudio 和 Dolby 都能继续工作。均衡器和 DSP 机架作用于所有声音，无需重启。"
LangString EngineFluidHint ${LANG_TRADCHINESE} "在 Windows 音訊系統內執行，處理順序位於音效卡的效果之後，因此 Alienware Sound Center、Nahimic、MaxxAudio 和 Dolby 仍可正常使用。EQ 與 DSP 效果器機架適用於所有音訊，無須重新啟動。"
LangString EngineFluidHint ${LANG_KOREAN} "Windows 오디오 시스템 안에서 사운드 카드 효과 다음에 작동하므로 Alienware Sound Center, Nahimic, MaxxAudio, Dolby를 계속 사용할 수 있습니다. 다시 시작하지 않아도 EQ와 DSP 랙이 모든 소리에 적용됩니다."
LangString EngineFluidHint ${LANG_HINDI} "यह Windows के अपने ऑडियो सिस्टम के भीतर, आपके साउंड कार्ड के इफ़ेक्ट के बाद चलता है, इसलिए Alienware Sound Center, Nahimic, MaxxAudio और Dolby चलते रहते हैं। EQ और DSP रैक हर आवाज़ पर लागू होते हैं, बिना पुनः शुरू किए।"
LangString EngineFluidHint ${LANG_SPANISHINTERNATIONAL} "Funciona dentro del propio sistema de audio de Windows, después de los efectos de tu tarjeta de sonido, así que Alienware Sound Center, Nahimic, MaxxAudio y Dolby siguen funcionando. El EQ y el rack DSP se aplican a todo, sin reiniciar."
LangString EngineFluidHint ${LANG_FRENCH} "Fonctionne dans le système audio de Windows, après les effets de votre carte son, si bien qu’Alienware Sound Center, Nahimic, MaxxAudio et Dolby continuent de fonctionner. L’EQ et le rack DSP s’appliquent à tout, sans redémarrage."
LangString EngineFluidHint ${LANG_PORTUGUESEBR} "Roda dentro do próprio sistema de áudio do Windows, depois dos efeitos da sua placa de som, então Alienware Sound Center, Nahimic, MaxxAudio e Dolby continuam funcionando. O EQ e o rack DSP valem para tudo, sem reiniciar."
LangString EngineFluidHint ${LANG_RUSSIAN} "Работает внутри собственной звуковой системы Windows, после эффектов звуковой карты, поэтому Alienware Sound Center, Nahimic, MaxxAudio и Dolby продолжают работать. Эквалайзер и стойка DSP применяются ко всему, без перезапуска."
LangString EngineFluidHint ${LANG_JAPANESE} "Windows 自身のオーディオシステムの中、サウンドカードのエフェクトの後で動くので、Alienware Sound Center、Nahimic、MaxxAudio、Dolby はそのまま使えます。EQ と DSP ラックがすべての音に適用され、再起動は不要です。"
LangString EngineFluidHint ${LANG_GERMAN} "Läuft in Windows’ eigenem Audiosystem, nach den Effekten Ihrer Soundkarte, sodass Alienware Sound Center, Nahimic, MaxxAudio und Dolby weiterlaufen. EQ und DSP-Rack gelten für alles, ohne Neustart."
LangString EngineFluidHint ${LANG_ITALIAN} "Funziona dentro il sistema audio di Windows, dopo gli effetti della tua scheda audio, così Alienware Sound Center, Nahimic, MaxxAudio e Dolby continuano a funzionare. EQ e rack DSP si applicano a tutto, senza riavvio."

LangString EngineApo ${LANG_ENGLISH} "Equalizer APO"
LangString EngineApo ${LANG_SIMPCHINESE} "Equalizer APO"
LangString EngineApo ${LANG_TRADCHINESE} "Equalizer APO"
LangString EngineApo ${LANG_KOREAN} "Equalizer APO"
LangString EngineApo ${LANG_HINDI} "Equalizer APO"
LangString EngineApo ${LANG_SPANISHINTERNATIONAL} "Equalizer APO"
LangString EngineApo ${LANG_FRENCH} "Equalizer APO"
LangString EngineApo ${LANG_PORTUGUESEBR} "Equalizer APO"
LangString EngineApo ${LANG_RUSSIAN} "Equalizer APO"
LangString EngineApo ${LANG_JAPANESE} "Equalizer APO"
LangString EngineApo ${LANG_GERMAN} "Equalizer APO"
LangString EngineApo ${LANG_ITALIAN} "Equalizer APO"

LangString EngineApoHint ${LANG_ENGLISH} "The classic engine: custom commands, Peace and VST plugins, with the DSP rack in Library playback only. It takes your sound card’s effect slot, so vendor panels can lose controls; its setup opens next and Windows must restart."
LangString EngineApoHint ${LANG_SIMPCHINESE} "经典引擎：自定义命令、Peace 和 VST 插件，DSP 机架仅在媒体库播放时生效。它会占用声卡的音效插槽，厂商面板可能失去部分控制项；接着会打开它自己的安装程序，Windows 需要重启。"
LangString EngineApoHint ${LANG_TRADCHINESE} "經典引擎：支援自訂指令、Peace 與 VST 外掛程式，DSP 效果器機架僅適用於媒體庫播放。此引擎會佔用音效卡的效果插槽，廠商控制面板可能因此失去部分控制項；接著將開啟它的安裝程式，完成後須重新啟動 Windows。"
LangString EngineApoHint ${LANG_KOREAN} "기존 엔진입니다. 사용자 지정 명령, Peace, VST 플러그인을 지원하며 DSP 랙은 라이브러리 재생에만 적용됩니다. 사운드 카드의 효과 슬롯을 사용하므로 제조사 제어판의 일부 기능을 사용할 수 없게 될 수 있습니다. 다음으로 전용 설치 프로그램이 열리며 Windows를 다시 시작해야 합니다."
LangString EngineApoHint ${LANG_HINDI} "क्लासिक इंजन: कस्टम कमांड, Peace और VST प्लगइन, DSP रैक केवल लाइब्रेरी प्लेबैक में। यह आपके साउंड कार्ड का इफ़ेक्ट स्लॉट ले लेता है, निर्माता के पैनल से नियंत्रण गायब हो सकते हैं; इसका अपना सेटअप आगे खुलेगा और Windows को पुनः शुरू करना होगा।"
LangString EngineApoHint ${LANG_SPANISHINTERNATIONAL} "El motor clásico: comandos personalizados, Peace y plugins VST, con el rack DSP solo en la reproducción de la Biblioteca. Ocupa la ranura de efectos de tu tarjeta de sonido y los paneles del fabricante pueden perder controles; su instalación se abre después y Windows se reinicia."
LangString EngineApoHint ${LANG_FRENCH} "Le moteur classique : commandes personnalisées, Peace et plugins VST, avec le rack DSP dans la lecture de la Bibliothèque seulement. Il prend la place d’effets de votre carte son et les panneaux du fabricant peuvent perdre des réglages ; son installation s’ouvre ensuite et Windows redémarre."
LangString EngineApoHint ${LANG_PORTUGUESEBR} "O motor clássico: comandos personalizados, Peace e plugins VST, com o rack DSP só na reprodução da Biblioteca. Ocupa o slot de efeitos da sua placa de som, e os painéis do fabricante podem perder controles; depois abre a instalação dele, e o Windows reinicia."
LangString EngineApoHint ${LANG_RUSSIAN} "Классический движок: свои команды, Peace и плагины VST, стойка DSP только при воспроизведении из Библиотеки. Он занимает слот эффектов звуковой карты, панели производителя могут потерять регуляторы; дальше откроется его установка, и Windows перезагрузится."
LangString EngineApoHint ${LANG_JAPANESE} "定番のエンジン。カスタムコマンド、Peace、VST プラグインが使え、DSP ラックはライブラリ再生でのみ動きます。サウンドカードのエフェクト枠を占有してメーカー製パネルの項目が消えることがあり、次に専用のセットアップが開いて Windows は再起動します。"
LangString EngineApoHint ${LANG_GERMAN} "Die klassische Engine: eigene Befehle, Peace und VST-Plugins, mit dem DSP-Rack nur in der Wiedergabe der Bibliothek. Sie belegt den Effekt-Slot Ihrer Soundkarte, Hersteller-Bedienfelder können Regler verlieren; danach öffnet ihre eigene Einrichtung und Windows startet neu."
LangString EngineApoHint ${LANG_ITALIAN} "Il motore classico: comandi personalizzati, Peace e plugin VST, con il rack DSP solo nella riproduzione della Libreria. Occupa lo slot effetti della tua scheda audio e i pannelli del produttore possono perdere controlli; la sua installazione si apre dopo e Windows si riavvia."

LangString EngineWhy ${LANG_ENGLISH} "Windows will ask for permission next. An audio engine has to be placed inside Windows’ audio system, and only an administrator can do that. Either choice asks once."
LangString EngineWhy ${LANG_SIMPCHINESE} "接下来 Windows 会请求授权。音频引擎必须放进 Windows 的音频系统里，而只有管理员才能这么做。两种选择都只会询问一次。"
LangString EngineWhy ${LANG_TRADCHINESE} "接下來 Windows 會要求授權。音效引擎必須安裝到 Windows 音訊系統中，這項操作需要系統管理員權限。兩種選擇都只會要求授權一次。"
LangString EngineWhy ${LANG_KOREAN} "다음 단계에서 Windows가 권한을 요청합니다. 오디오 엔진을 Windows 오디오 시스템에 설치하려면 관리자 권한이 필요합니다. 어느 엔진을 선택해도 한 번만 요청합니다."
LangString EngineWhy ${LANG_HINDI} "आगे Windows अनुमति माँगेगा। ऑडियो इंजन को Windows के ऑडियो सिस्टम के अंदर रखना पड़ता है, और यह केवल एक व्यवस्थापक ही कर सकता है। दोनों में से कोई भी विकल्प एक ही बार पूछता है।"
LangString EngineWhy ${LANG_SPANISHINTERNATIONAL} "A continuación Windows pedirá permiso. Un motor de audio tiene que colocarse dentro del sistema de audio de Windows, y eso solo puede hacerlo un administrador. Cualquiera de las dos opciones lo pide una sola vez."
LangString EngineWhy ${LANG_FRENCH} "Windows va maintenant demander une autorisation. Un moteur audio doit être placé dans le système audio de Windows, et seul un administrateur peut le faire. Les deux choix ne le demandent qu’une fois."
LangString EngineWhy ${LANG_PORTUGUESEBR} "Em seguida, o Windows vai pedir permissão. Um motor de áudio precisa entrar no sistema de áudio do Windows, e só um administrador pode fazer isso. As duas opções perguntam uma só vez."
LangString EngineWhy ${LANG_RUSSIAN} "Дальше Windows запросит разрешение. Звуковой движок нужно поместить внутрь звуковой системы Windows, а это может сделать только администратор. Любой из вариантов спросит один раз."
LangString EngineWhy ${LANG_JAPANESE} "次に Windows が許可を求めます。オーディオエンジンは Windows のオーディオシステムの中に置く必要があり、それができるのは管理者だけです。どちらを選んでも、確認は一度だけです。"
LangString EngineWhy ${LANG_GERMAN} "Als Nächstes fragt Windows nach der Erlaubnis. Eine Audio-Engine muss in Windows’ Audiosystem eingesetzt werden, und das kann nur ein Administrator. Beide Möglichkeiten fragen einmal."
LangString EngineWhy ${LANG_ITALIAN} "Ora Windows chiederà il permesso. Un motore audio deve essere inserito nel sistema audio di Windows, e solo un amministratore può farlo. Entrambe le scelte lo chiedono una sola volta."

LangString EngineDeclined ${LANG_ENGLISH} "FluidEQ Engine was not installed – administrator permission is required. FluidEQ will still install; you can install the engine from the button inside the app."
LangString EngineDeclined ${LANG_SIMPCHINESE} "未安装 FluidEQ Engine – 需要管理员权限。FluidEQ 仍会安装；你可以用应用内的按钮安装引擎。"
LangString EngineDeclined ${LANG_TRADCHINESE} "FluidEQ Engine 尚未安裝，因為需要系統管理員權限。FluidEQ 仍會繼續安裝；之後可透過應用程式中的按鈕安裝引擎。"
LangString EngineDeclined ${LANG_KOREAN} "관리자 권한이 없어 FluidEQ Engine을 설치하지 못했습니다. FluidEQ 설치는 계속됩니다. 나중에 앱의 버튼으로 엔진을 설치할 수 있습니다."
LangString EngineDeclined ${LANG_HINDI} "FluidEQ Engine इंस्टॉल नहीं हुआ – व्यवस्थापक अनुमति चाहिए। FluidEQ फिर भी इंस्टॉल होगा; इंजन आप ऐप के अंदर दिए बटन से इंस्टॉल कर सकते हैं।"
LangString EngineDeclined ${LANG_SPANISHINTERNATIONAL} "FluidEQ Engine no se instaló – hace falta permiso de administrador. FluidEQ se instalará igualmente; puedes instalar el motor desde el botón que hay dentro de la aplicación."
LangString EngineDeclined ${LANG_FRENCH} "FluidEQ Engine n’a pas été installé – une autorisation d’administrateur est nécessaire. FluidEQ s’installe quand même ; vous pourrez installer le moteur depuis le bouton dans l’application."
LangString EngineDeclined ${LANG_PORTUGUESEBR} "O FluidEQ Engine não foi instalado – é preciso permissão de administrador. O FluidEQ será instalado mesmo assim; você pode instalar o motor pelo botão no app."
LangString EngineDeclined ${LANG_RUSSIAN} "Движок FluidEQ Engine не установлен – нужны права администратора. FluidEQ всё равно установится; движок можно установить кнопкой внутри приложения."
LangString EngineDeclined ${LANG_JAPANESE} "FluidEQ Engine はインストールされませんでした – 管理者の許可が必要です。FluidEQ のインストールは続きます。エンジンはアプリ内のボタンからインストールできます。"
LangString EngineDeclined ${LANG_GERMAN} "FluidEQ Engine wurde nicht installiert – dafür sind Administratorrechte nötig. FluidEQ wird trotzdem installiert; die Engine können Sie über die Schaltfläche in der App installieren."
LangString EngineDeclined ${LANG_ITALIAN} "FluidEQ Engine non è stato installato – servono i permessi di amministratore. FluidEQ si installa comunque; puoi installare il motore dal pulsante dentro l’app."

; `$2` is the helper's exit code, put there by ${StdUtils.WaitForProcEx} a
; line before the message box. A LangString compiles to an ordinary NSIS
; string, so a variable reference inside one is resolved when the string is
; used rather than when it is defined — which is why the number goes in as a
; variable and not as a placeholder somebody would have to substitute.
LangString EngineFailed ${LANG_ENGLISH} "FluidEQ Engine setup did not finish (code $2). FluidEQ will still install; the app will offer the engine again."
LangString EngineFailed ${LANG_SIMPCHINESE} "FluidEQ Engine 的安装未能完成（代码 $2）。FluidEQ 仍会安装；应用会再次提供该引擎。"
LangString EngineFailed ${LANG_TRADCHINESE} "FluidEQ Engine 未能完成安裝（代碼 $2）。FluidEQ 仍會繼續安裝；之後可在應用程式中再次安裝引擎。"
LangString EngineFailed ${LANG_KOREAN} "FluidEQ Engine 설치를 완료하지 못했습니다(코드 $2). FluidEQ 설치는 계속되며 앱에서 엔진을 다시 설치할 수 있습니다."
LangString EngineFailed ${LANG_HINDI} "FluidEQ Engine का सेटअप पूरा नहीं हुआ (कोड $2)। FluidEQ फिर भी इंस्टॉल होगा; ऐप इंजन को दोबारा देगा।"
LangString EngineFailed ${LANG_SPANISHINTERNATIONAL} "La instalación de FluidEQ Engine no terminó (código $2). FluidEQ se instalará igualmente; la aplicación volverá a ofrecer el motor."
LangString EngineFailed ${LANG_FRENCH} "L’installation de FluidEQ Engine ne s’est pas terminée (code $2). FluidEQ s’installe quand même ; l’application proposera de nouveau le moteur."
LangString EngineFailed ${LANG_PORTUGUESEBR} "A instalação do FluidEQ Engine não terminou (código $2). O FluidEQ será instalado mesmo assim; o app vai oferecer o motor de novo."
LangString EngineFailed ${LANG_RUSSIAN} "Установка FluidEQ Engine не завершилась (код $2). FluidEQ всё равно установится; приложение снова предложит движок."
LangString EngineFailed ${LANG_JAPANESE} "FluidEQ Engine のセットアップが完了しませんでした（コード $2）。FluidEQ のインストールは続きます。アプリがエンジンを改めて提案します。"
LangString EngineFailed ${LANG_GERMAN} "Die Einrichtung von FluidEQ Engine wurde nicht abgeschlossen (Code $2). FluidEQ wird trotzdem installiert; die App bietet die Engine erneut an."
LangString EngineFailed ${LANG_ITALIAN} "L’installazione di FluidEQ Engine non è stata completata (codice $2). FluidEQ si installa comunque; l’app riproporrà il motore."

LangString EngineBundleMissing ${LANG_ENGLISH} "This build of FluidEQ is missing its copy of the FluidEQ Audio Processing Engine. FluidEQ will install, and it will offer the engine again from the button inside the app."
LangString EngineBundleMissing ${LANG_SIMPCHINESE} "此版本的 FluidEQ 缺少 FluidEQ Audio Processing Engine 的副本。FluidEQ 仍会安装，之后会在应用内的按钮再次提供该引擎。"
LangString EngineBundleMissing ${LANG_TRADCHINESE} "這個 FluidEQ 版本缺少隨附的 FluidEQ Audio Processing Engine。FluidEQ 仍會繼續安裝，之後可透過應用程式中的按鈕安裝引擎。"
LangString EngineBundleMissing ${LANG_KOREAN} "이 FluidEQ 버전에는 FluidEQ Audio Processing Engine이 포함되어 있지 않습니다. FluidEQ 설치는 계속되며 나중에 앱의 버튼으로 엔진을 설치할 수 있습니다."
LangString EngineBundleMissing ${LANG_HINDI} "FluidEQ के इस बिल्ड में FluidEQ Audio Processing Engine की प्रति नहीं है। FluidEQ इंस्टॉल हो जाएगा और बाद में ऐप के अंदर दिए बटन से इंजन फिर से देगा।"
LangString EngineBundleMissing ${LANG_SPANISHINTERNATIONAL} "A esta versión de FluidEQ le falta su copia del FluidEQ Audio Processing Engine. FluidEQ se instalará y volverá a ofrecer el motor desde el botón que hay dentro de la aplicación."
LangString EngineBundleMissing ${LANG_FRENCH} "Il manque à cette version de FluidEQ sa copie du FluidEQ Audio Processing Engine. FluidEQ s’installe quand même et proposera de nouveau le moteur depuis le bouton dans l’application."
LangString EngineBundleMissing ${LANG_PORTUGUESEBR} "Esta versão do FluidEQ veio sem a cópia do FluidEQ Audio Processing Engine. O FluidEQ será instalado e vai oferecer o motor de novo pelo botão no app."
LangString EngineBundleMissing ${LANG_RUSSIAN} "В этой сборке FluidEQ нет копии FluidEQ Audio Processing Engine. FluidEQ всё равно установится и предложит движок снова кнопкой внутри приложения."
LangString EngineBundleMissing ${LANG_JAPANESE} "この FluidEQ のビルドには FluidEQ Audio Processing Engine のコピーがありません。FluidEQ はインストールされ、あとでアプリ内のボタンからエンジンを改めて提案します。"
LangString EngineBundleMissing ${LANG_GERMAN} "Diesem FluidEQ-Build fehlt seine Kopie der FluidEQ Audio Processing Engine. FluidEQ wird installiert und bietet die Engine später über die Schaltfläche in der App erneut an."
LangString EngineBundleMissing ${LANG_ITALIAN} "A questa build di FluidEQ manca la sua copia del FluidEQ Audio Processing Engine. FluidEQ si installa comunque e riproporrà il motore dal pulsante dentro l’app."

LangString EngineNotRemoved ${LANG_ENGLISH} "FluidEQ Engine could not be removed – administrator permission is required.$\r$\n$\r$\nYou can remove it later with “Remove FluidEQ Engine”, in $3"
LangString EngineNotRemoved ${LANG_SIMPCHINESE} "无法移除 FluidEQ Engine – 需要管理员权限。$\r$\n$\r$\n你可以稍后用 $3 中的“Remove FluidEQ Engine”移除它"
LangString EngineNotRemoved ${LANG_TRADCHINESE} "無法移除 FluidEQ Engine，因為需要系統管理員權限。$\r$\n$\r$\n您稍後可以使用 $3 中的「Remove FluidEQ Engine」將它移除"
LangString EngineNotRemoved ${LANG_KOREAN} "관리자 권한이 없어 FluidEQ Engine을 제거하지 못했습니다.$\r$\n$\r$\n나중에 $3에 있는 “Remove FluidEQ Engine”으로 제거할 수 있습니다"
LangString EngineNotRemoved ${LANG_HINDI} "FluidEQ Engine हटाया नहीं जा सका – व्यवस्थापक अनुमति चाहिए।$\r$\n$\r$\nआप इसे बाद में $3 में मौजूद “Remove FluidEQ Engine” से हटा सकते हैं"
LangString EngineNotRemoved ${LANG_SPANISHINTERNATIONAL} "No se pudo quitar FluidEQ Engine – hace falta permiso de administrador.$\r$\n$\r$\nPuedes quitarlo más tarde con «Remove FluidEQ Engine», en $3"
LangString EngineNotRemoved ${LANG_FRENCH} "FluidEQ Engine n’a pas pu être supprimé – une autorisation d’administrateur est nécessaire.$\r$\n$\r$\nVous pourrez le supprimer plus tard avec « Remove FluidEQ Engine », dans $3"
LangString EngineNotRemoved ${LANG_PORTUGUESEBR} "Não foi possível remover o FluidEQ Engine – é preciso permissão de administrador.$\r$\n$\r$\nVocê pode removê-lo depois com “Remove FluidEQ Engine”, em $3"
LangString EngineNotRemoved ${LANG_RUSSIAN} "Не удалось удалить FluidEQ Engine – нужны права администратора.$\r$\n$\r$\nУдалить его можно позже через «Remove FluidEQ Engine» в папке $3"
LangString EngineNotRemoved ${LANG_JAPANESE} "FluidEQ Engine を削除できませんでした – 管理者の許可が必要です。$\r$\n$\r$\n後から $3 にある「Remove FluidEQ Engine」で削除できます"
LangString EngineNotRemoved ${LANG_GERMAN} "FluidEQ Engine konnte nicht entfernt werden – dafür sind Administratorrechte nötig.$\r$\n$\r$\nSie können sie später mit „Remove FluidEQ Engine“ entfernen, in $3"
LangString EngineNotRemoved ${LANG_ITALIAN} "Non è stato possibile rimuovere FluidEQ Engine – servono i permessi di amministratore.$\r$\n$\r$\nPuoi rimuoverlo più tardi con “Remove FluidEQ Engine”, in $3"

; Separate from EngineNotRemoved, which names administrator permission as the
; cause. That is right for a declined consent prompt and a lie for a removal
; that was allowed to run and then failed — and until the exit code was being
; read, those two could not be told apart to write a second message for.
LangString EngineRemoveFailed ${LANG_ENGLISH} "FluidEQ Engine could not be removed (code $2).$\r$\n$\r$\nYou can remove it later with “Remove FluidEQ Engine”, in $3"
LangString EngineRemoveFailed ${LANG_SIMPCHINESE} "无法移除 FluidEQ Engine（代码 $2）。$\r$\n$\r$\n你可以稍后用 $3 中的“Remove FluidEQ Engine”移除它"
LangString EngineRemoveFailed ${LANG_TRADCHINESE} "無法移除 FluidEQ Engine（代碼 $2）。$\r$\n$\r$\n您稍後可以使用 $3 中的「Remove FluidEQ Engine」將它移除"
LangString EngineRemoveFailed ${LANG_KOREAN} "FluidEQ Engine을 제거하지 못했습니다(코드 $2).$\r$\n$\r$\n나중에 $3에 있는 “Remove FluidEQ Engine”으로 제거할 수 있습니다"
LangString EngineRemoveFailed ${LANG_HINDI} "FluidEQ Engine हटाया नहीं जा सका (कोड $2)।$\r$\n$\r$\nआप इसे बाद में $3 में मौजूद “Remove FluidEQ Engine” से हटा सकते हैं"
LangString EngineRemoveFailed ${LANG_SPANISHINTERNATIONAL} "No se pudo quitar FluidEQ Engine (código $2).$\r$\n$\r$\nPuedes quitarlo más tarde con «Remove FluidEQ Engine», en $3"
LangString EngineRemoveFailed ${LANG_FRENCH} "FluidEQ Engine n’a pas pu être supprimé (code $2).$\r$\n$\r$\nVous pourrez le supprimer plus tard avec « Remove FluidEQ Engine », dans $3"
LangString EngineRemoveFailed ${LANG_PORTUGUESEBR} "Não foi possível remover o FluidEQ Engine (código $2).$\r$\n$\r$\nVocê pode removê-lo depois com “Remove FluidEQ Engine”, em $3"
LangString EngineRemoveFailed ${LANG_RUSSIAN} "Не удалось удалить FluidEQ Engine (код $2).$\r$\n$\r$\nУдалить его можно позже через «Remove FluidEQ Engine» в папке $3"
LangString EngineRemoveFailed ${LANG_JAPANESE} "FluidEQ Engine を削除できませんでした（コード $2）。$\r$\n$\r$\n後から $3 にある「Remove FluidEQ Engine」で削除できます"
LangString EngineRemoveFailed ${LANG_GERMAN} "FluidEQ Engine konnte nicht entfernt werden (Code $2).$\r$\n$\r$\nSie können sie später mit „Remove FluidEQ Engine“ entfernen, in $3"
LangString EngineRemoveFailed ${LANG_ITALIAN} "Non è stato possibile rimuovere FluidEQ Engine (codice $2).$\r$\n$\r$\nPuoi rimuoverlo più tardi con “Remove FluidEQ Engine”, in $3"

; The last page, where setup waits to be closed (ClosePageCreate).
LangString CloseTitle ${LANG_ENGLISH} "FluidEQ is installed"
LangString CloseTitle ${LANG_SIMPCHINESE} "FluidEQ 已安装"
LangString CloseTitle ${LANG_TRADCHINESE} "FluidEQ 已安裝"
LangString CloseTitle ${LANG_KOREAN} "FluidEQ가 설치되었습니다"
LangString CloseTitle ${LANG_HINDI} "FluidEQ इंस्टॉल हो गया है"
LangString CloseTitle ${LANG_SPANISHINTERNATIONAL} "FluidEQ está instalado"
LangString CloseTitle ${LANG_FRENCH} "FluidEQ est installé"
LangString CloseTitle ${LANG_PORTUGUESEBR} "O FluidEQ está instalado"
LangString CloseTitle ${LANG_RUSSIAN} "FluidEQ установлен"
LangString CloseTitle ${LANG_JAPANESE} "FluidEQ をインストールしました"
LangString CloseTitle ${LANG_GERMAN} "FluidEQ ist installiert"
LangString CloseTitle ${LANG_ITALIAN} "FluidEQ è installato"

LangString CloseSubtitle ${LANG_ENGLISH} "Setup has finished."
LangString CloseSubtitle ${LANG_SIMPCHINESE} "安装已完成。"
LangString CloseSubtitle ${LANG_TRADCHINESE} "安裝已完成。"
LangString CloseSubtitle ${LANG_KOREAN} "설치가 끝났습니다."
LangString CloseSubtitle ${LANG_HINDI} "सेटअप पूरा हो गया है।"
LangString CloseSubtitle ${LANG_SPANISHINTERNATIONAL} "La instalación ha terminado."
LangString CloseSubtitle ${LANG_FRENCH} "L’installation est terminée."
LangString CloseSubtitle ${LANG_PORTUGUESEBR} "A instalação terminou."
LangString CloseSubtitle ${LANG_RUSSIAN} "Установка завершена."
LangString CloseSubtitle ${LANG_JAPANESE} "セットアップが完了しました。"
LangString CloseSubtitle ${LANG_GERMAN} "Die Installation ist abgeschlossen."
LangString CloseSubtitle ${LANG_ITALIAN} "L’installazione è terminata."

; Its button. NSIS's own word for it is "Beenden" in German and "Fine" in
; Italian, which is to end, not to close.
LangString CloseButton ${LANG_ENGLISH} "&Close"
LangString CloseButton ${LANG_SIMPCHINESE} "关闭(&C)"
LangString CloseButton ${LANG_TRADCHINESE} "關閉(&C)"
LangString CloseButton ${LANG_KOREAN} "닫기(&C)"
LangString CloseButton ${LANG_HINDI} "&बंद करें"
LangString CloseButton ${LANG_SPANISHINTERNATIONAL} "&Cerrar"
LangString CloseButton ${LANG_FRENCH} "&Fermer"
LangString CloseButton ${LANG_PORTUGUESEBR} "&Fechar"
LangString CloseButton ${LANG_RUSSIAN} "&Закрыть"
LangString CloseButton ${LANG_JAPANESE} "閉じる(&C)"
LangString CloseButton ${LANG_GERMAN} "&Schließen"
LangString CloseButton ${LANG_ITALIAN} "&Chiudi"

LangString CloseHint ${LANG_ENGLISH} "Press Close to leave setup."
LangString CloseHint ${LANG_SIMPCHINESE} "点击“关闭”退出安装程序。"
LangString CloseHint ${LANG_TRADCHINESE} "按「關閉」即可離開安裝程式。"
LangString CloseHint ${LANG_KOREAN} "“닫기”를 누르면 설치 프로그램이 닫힙니다."
LangString CloseHint ${LANG_HINDI} "सेटअप से बाहर निकलने के लिए “बंद करें” दबाएँ।"
LangString CloseHint ${LANG_SPANISHINTERNATIONAL} "Pulsa «Cerrar» para salir del instalador."
LangString CloseHint ${LANG_FRENCH} "Cliquez sur « Fermer » pour quitter l’installation."
LangString CloseHint ${LANG_PORTUGUESEBR} "Clique em “Fechar” para sair do instalador."
LangString CloseHint ${LANG_RUSSIAN} "Нажмите «Закрыть», чтобы выйти из программы установки."
LangString CloseHint ${LANG_JAPANESE} "「閉じる」を押すとセットアップを終了します。"
LangString CloseHint ${LANG_GERMAN} "Mit „Schließen“ beenden Sie die Installation."
LangString CloseHint ${LANG_ITALIAN} "Premi “Chiudi” per uscire dall’installazione."

LangString CloseOpen ${LANG_ENGLISH} "Open FluidEQ"
LangString CloseOpen ${LANG_SIMPCHINESE} "打开 FluidEQ"
LangString CloseOpen ${LANG_TRADCHINESE} "開啟 FluidEQ"
LangString CloseOpen ${LANG_KOREAN} "FluidEQ 열기"
LangString CloseOpen ${LANG_HINDI} "FluidEQ खोलें"
LangString CloseOpen ${LANG_SPANISHINTERNATIONAL} "Abrir FluidEQ"
LangString CloseOpen ${LANG_FRENCH} "Ouvrir FluidEQ"
LangString CloseOpen ${LANG_PORTUGUESEBR} "Abrir o FluidEQ"
LangString CloseOpen ${LANG_RUSSIAN} "Открыть FluidEQ"
LangString CloseOpen ${LANG_JAPANESE} "FluidEQ を開く"
LangString CloseOpen ${LANG_GERMAN} "FluidEQ öffnen"
LangString CloseOpen ${LANG_ITALIAN} "Apri FluidEQ"

; The same page when the app's files did not all arrive.
LangString FailTitle ${LANG_ENGLISH} "FluidEQ was not installed"
LangString FailTitle ${LANG_SIMPCHINESE} "FluidEQ 未能安装"
LangString FailTitle ${LANG_TRADCHINESE} "FluidEQ 未能安裝"
LangString FailTitle ${LANG_KOREAN} "FluidEQ를 설치하지 못했습니다"
LangString FailTitle ${LANG_HINDI} "FluidEQ इंस्टॉल नहीं हुआ"
LangString FailTitle ${LANG_SPANISHINTERNATIONAL} "FluidEQ no se ha instalado"
LangString FailTitle ${LANG_FRENCH} "FluidEQ n’a pas été installé"
LangString FailTitle ${LANG_PORTUGUESEBR} "O FluidEQ não foi instalado"
LangString FailTitle ${LANG_RUSSIAN} "FluidEQ не установлен"
LangString FailTitle ${LANG_JAPANESE} "FluidEQ をインストールできませんでした"
LangString FailTitle ${LANG_GERMAN} "FluidEQ wurde nicht installiert"
LangString FailTitle ${LANG_ITALIAN} "FluidEQ non è stato installato"

LangString FailSubtitle ${LANG_ENGLISH} "Some of its files could not be written."
LangString FailSubtitle ${LANG_SIMPCHINESE} "有些文件无法写入。"
LangString FailSubtitle ${LANG_TRADCHINESE} "部分檔案無法寫入。"
LangString FailSubtitle ${LANG_KOREAN} "일부 파일을 쓰지 못했습니다."
LangString FailSubtitle ${LANG_HINDI} "इसकी कुछ फ़ाइलें लिखी नहीं जा सकीं।"
LangString FailSubtitle ${LANG_SPANISHINTERNATIONAL} "No se pudieron escribir algunos de sus archivos."
LangString FailSubtitle ${LANG_FRENCH} "Certains de ses fichiers n’ont pas pu être écrits."
LangString FailSubtitle ${LANG_PORTUGUESEBR} "Alguns arquivos não puderam ser gravados."
LangString FailSubtitle ${LANG_RUSSIAN} "Часть файлов не удалось записать."
LangString FailSubtitle ${LANG_JAPANESE} "一部のファイルを書き込めませんでした。"
LangString FailSubtitle ${LANG_GERMAN} "Einige Dateien konnten nicht geschrieben werden."
LangString FailSubtitle ${LANG_ITALIAN} "Non è stato possibile scrivere alcuni file."

LangString FailHint ${LANG_ENGLISH} "Check that the disk has free space, close this window and open the installer again."
LangString FailHint ${LANG_SIMPCHINESE} "请确认磁盘有可用空间，关闭此窗口，然后重新打开安装程序。"
LangString FailHint ${LANG_TRADCHINESE} "請確認磁碟有可用空間，關閉此視窗，然後重新開啟安裝程式。"
LangString FailHint ${LANG_KOREAN} "디스크에 빈 공간이 있는지 확인하고 이 창을 닫은 다음 설치 프로그램을 다시 여세요."
LangString FailHint ${LANG_HINDI} "देखें कि डिस्क में खाली जगह है, यह विंडो बंद करें और इंस्टॉलर दोबारा खोलें।"
LangString FailHint ${LANG_SPANISHINTERNATIONAL} "Comprueba que el disco tenga espacio libre, cierra esta ventana y vuelve a abrir el instalador."
LangString FailHint ${LANG_FRENCH} "Vérifiez qu’il reste de l’espace libre sur le disque, fermez cette fenêtre et rouvrez le programme d’installation."
LangString FailHint ${LANG_PORTUGUESEBR} "Verifique se há espaço livre no disco, feche esta janela e abra o instalador de novo."
LangString FailHint ${LANG_RUSSIAN} "Убедитесь, что на диске есть свободное место, закройте это окно и снова откройте программу установки."
LangString FailHint ${LANG_JAPANESE} "ディスクに空き容量があることを確認し、このウィンドウを閉じて、もう一度インストーラーを開いてください。"
LangString FailHint ${LANG_GERMAN} "Prüfen Sie, ob auf dem Datenträger Speicherplatz frei ist, schließen Sie dieses Fenster und öffnen Sie das Installationsprogramm erneut."
LangString FailHint ${LANG_ITALIAN} "Controlla che sul disco ci sia spazio libero, chiudi questa finestra e riapri il programma di installazione."
!macroend
