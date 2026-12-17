/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import type en from '../en/help';

const help: Record<keyof typeof en, string> = {
  'help.menu': '帮助',
  'help.title': '用户指南',
  'help.subtitle': '找到你的声音，轻松上手。',
  'help.intro':
    '一份实用的 FluidEQ 指南，配有应用自身控件绘制的插图。从第一次聆听开始，按自己的节奏探索。',
  'help.offline': '可离线阅读',
  'help.search': '搜索指南',
  'help.searchHint': '试试：引擎、低音、场景…',
  'help.contents': '指南目录',
  'help.results': '{count} 个章节',
  'help.resultsOne': '{count} 个章节',
  'help.empty': '没有找到章节。请缩短关键词或清除搜索。',
  'help.clear': '清除搜索',
  'help.close': '关闭指南',
  'help.enlarge': '放大截图：{title}',
  'help.closeImage': '关闭截图',
  'help.controlsOf': '{title}：各控件的作用',
  'help.captureNote':
    '实时插图会跟随你的语言和窗口配色。示例设置只是说明控件用法，并不是推荐预设。',
  'help.steps': '动手试试',
  'help.tip': '实用提示',
  'help.back': '返回顶部',

  'help.group.start': '开始使用',
  'help.group.sound': '塑造你的声音',
  'help.group.visuals': '看见你的音乐',
  'help.group.plus': '场景与你的账户',
  'help.group.listen': '聆听、歌唱与分享',
  'help.group.help': '需要帮助时',

  'help.start.title': '上手的前五分钟',
  'help.start.intro':
    '先用一首熟悉的歌，以舒适的音量开始。左侧栏有 FluidEQ 的电源键和前级增益；中间是你的工作区，图表位于频段之上；右侧的声音面板跟随你的输出及其配置。窗口底部的栏可以控制正在播放的内容。下面的导览只有在你按下播放时才会加载。游戏页面请参阅“游戏实验室”。',
  'help.start.steps':
    '安装 FluidEQ，安装程序询问如何处理声音时，保持选中“FluidEQ 引擎”。Windows 只会请求一次权限，无需重启。\n在声音面板的“输出”卡片中选择你的收听设备。按左侧栏顶部的电源键，并保持“自动归一化”开启。\n播放一首歌，打开 均衡器 → 频段，稍微拖动某个频段的滑块，然后关、开电源键对比一下。',
  'help.start.tip':
    '系统级 EQ 需要 Windows 和一个音频引擎：FluidEQ 引擎或 Equalizer APO。在 macOS 和 Linux 上，应用显示的是演示输出设备，因此那里的图表在动并不能证明有任何声音被处理。',
  'help.start.keywords':
    '新手教程, 使用教程, 安装教程, 快速入门, 快速上手, 怎么用, 怎么使用, 如何使用, 使用方法, 使用说明, 第一次使用, 初次使用, 开始使用, 初始设置, 基础教程, 小白, 电源键, 图表, 标签页, 频段',
  'help.start.pagesName': '均衡器的页面',
  'help.start.pages':
    '频段、耳机校正、卷积和 Config：塑造声音的各个部分，每样一页。',
  'help.start.engineName': '引擎',
  'help.start.engine':
    '由哪个引擎播放你的均衡：FluidEQ 引擎或 Equalizer APO。红点表示它没有作用到你正在收听的输出。',
  'help.start.delay':
    '引擎在这个输出上播放声音的延迟。点击可查看每一级各增加了多少。',
  'help.start.graphName': '图表',
  'help.start.graph':
    '你的均衡曲线和每个频段上的一个点，背后是正在播放的声音。拖动一个点来塑造声音；其余内容见图表一章。',
  'help.start.tabsName': '你的均衡、预设、音色',
  'help.start.tabs':
    '图表下方的三个标签页：你自己的频段、垫在其下的现成预设，以及音色的低切、高切和旋钮。每个标签页的工具在这一行的末端。',
  'help.start.bandsName': '你的频段',
  'help.start.bands':
    '每个频段一个滑块，上方是频率，下方是增益。均衡器一章会介绍每个部分。',
  'help.video.play': '播放视频：{title}',
  'help.video.loading': '正在从 fluideq.com 加载…',
  'help.video.failed': '无法加载视频。它从 fluideq.com 播放，因此需要联网。',
  'help.video.retry': '重试',

  'help.window.title': '窗口导览',
  'help.window.intro':
    '标题栏带你在 FluidEQ 的各个页面之间切换，并实时显示正在播放的声音。左侧栏有 FluidEQ 的电源键、前级增益和电平表；右侧的声音面板跟随你的输出及其配置。',
  'help.window.steps':
    '从标题栏打开页面：场景、共享音频、麦克风、游戏实验室、均衡器、DSP、媒体库、卡拉OK、在线媒体。\n按左侧栏顶部的电源键开启 FluidEQ，并保持“自动归一化”开启，这样任何提升都不会削波。\n点击电平表切换到下一种样式；按住 Ctrl 点击则回到上一种。\n在 ≡ 菜单中把“亮度”放在从全黑到全白之间的任意位置，并给“色调”设置第二种颜色，频段、标题和亮起的控件就会以两种颜色之间的渐变绘制。\n要从其他应用切换处理，打开 ≡ → 开关快捷键 并选择组合键。起初没有分配快捷键；其他窗口上方的通知会确认 FluidEQ 已开启或关闭。\n在任意文本框中右键单击，即可使用剪切、复制、粘贴和全选。搜索会忽略大小写、重音符号、空格和标点：输入kpop就能找到K-pop。\n按音频信号上方的预设名称可以换一个；“最近使用”里也会列出歌曲或专辑带来的声音。Ctrl 加 +、− 或 0 可缩放整个界面；在比 2K 窄的屏幕上，FluidEQ 本来就会把控件画得小一些，好放下同样多的内容。',
  'help.window.tip':
    '“帮助”菜单可打开本指南、“更新说明”、音频排障工具和“报告问题”。旁边的 ≡ 菜单分为两列。左列是引擎卡片、修复音频问题、重启 Windows 音频、开关快捷键、导入均衡设置或脉冲响应、“进程”（显示 FluidEQ 的每个部分正在占用什么）、重置所有设置、动画、“随 Windows 启动”（FluidEQ 会在系统托盘中启动，无需打开窗口即可处理你的声音）和语言。右列是窗口的外观：“亮度”“色调”（它的两个色块分别是窗口的颜色和用于渐变的第二种颜色）、“为应用图标着色”（默认关闭；让任务栏、托盘及托盘菜单中的图标使用窗口的颜色）和控件（滑块的手柄和旋钮）。通知会叠放在窗口右下角。菜单之后的开关会把窗口变成迷你播放器。在最大缩放时，放不下的标签页会按使用频率从低到高移到 ≡ 菜单顶部。',
  'help.window.keywords':
    '主界面, 界面介绍, UI, 导航, 标签页, 选项卡, 工具栏, 侧边栏, 顶栏, 底栏, 播放栏, 音量表, 色调, 颜色, 第二种颜色, 渐变, tint, colour, color, second colour, gradient, 主题, 深色模式, 浅色模式, 暗黑模式, 夜间模式, 深色主题, 浅色主题, 语言, 界面语言, 切换语言, 随 Windows 启动, 开机启动, 开机自启, 自启动, 启动项, 搜索, 大小写, 重音符号, 空格, 标点, search, accents, spaces, punctuation, case insensitive, 电源, 电源键, 亮度, 白色窗口, 右键, 右键菜单, 剪切, 复制, 粘贴, 通知, 麦克风',
  'help.window.headerLeftCaption': '标题栏，到音频信号为止',
  'help.window.headerRightCaption': '标题栏，音频信号之后',
  'help.window.railCaption': '左侧栏',
  'help.window.controlsCaption': '≡ 菜单里的“控件”',
  'help.window.controlsSample':
    '窗口现在用的样式，画在一个滑块和一个旋钮上。指向下面的手柄或旋钮，选择之前样本会先试戴。',
  'help.window.controlsSliders':
    '应用自带的两种手柄：圆形和矩形，下面是你从商店买到的。按一下就会立刻在所有地方换上。',
  'help.window.controlsSize': '手柄画多大：小、中、大或特大。',
  'help.window.controlsKnobs':
    '应用自带的旋钮，下面是你从商店买到的，每个都带着自己的电源键。应用和迷你播放器各自记住自己的选择。',
  'help.window.media':
    'YouTube、YouTube Music、Bandcamp、Twitch 和 Suno，在 FluidEQ 内播放，并经过你的 EQ 处理。',
  'help.window.share':
    '把这台电脑的声音发送到另一台电脑，或在这里播放另一台电脑的声音。',
  'help.window.mic': '你的麦克风，每个都有自己的人声音色，所有应用都能听到。',
  'help.window.gaming': '你的游戏，每个都有为它调整的专属声音。',
  'help.window.eq': '你的频段、预设、耳机校正以及引擎配置。',
  'help.window.waveName': '音频信号',
  'help.window.wave':
    '正在播放的内容及其峰值电平，实时呈现；在图表的“视图”菜单中可以隐藏它。',
  'help.window.dsp': '效果机架：预设、“房间”，以及处理链的每个环节。',
  'help.window.library': '你的音乐文件、专辑和播放队列。',
  'help.window.karaoke': '跟着唱，也可以用你自己的歌曲制作卡拉OK。',
  'help.window.plus': '商店：场景和它的工作室、FluidEQ 本身的外观和动态灯光。',
  'help.window.support':
    'Fluid，FluidEQ 的宠物。点它会打开作者的留言，里面有支持这份工作的方式。每种方式都有可用手机扫描的二维码，“分享 FluidEQ”会生成一张带有支持页面二维码的卡片。',
  'help.window.help':
    '打开本指南、更新内容、完整发行说明、论坛、音频故障排除、报告问题、支持本项目和关于 FluidEQ。完整发行说明可以直接打开。“关于”包含各章节的跳转链接；支持链接可用时，还会显示带二维码的 Buy Me a Coffee 卡片。',
  'help.window.actions':
    '分为两列。命令与行为：引擎、修复音频问题、重启 Windows 音频、开关快捷键（在其他应用位于前台时开关 FluidEQ 的全部处理；起初没有分配，每次切换都会在其他窗口上方显示一张卡片确认）、导入均衡设置或脉冲响应、进程、重置所有设置、动画、随 Windows 启动和语言。外观：亮度、色调及其第二种颜色、为应用图标着色和控件（滑块的手柄和旋钮）。',
  'help.window.systemEq':
    'FluidEQ 的电源键：为电脑播放的所有声音开启或关闭处理。下面一行显示引擎名称；当引擎没有作用到你正在收听的输出时会变成红色，此时按下会询问引擎的情况。',
  'help.window.preamp':
    '在均衡器之前降低电平，为提升留出余量。由“自动归一化”控制时显示“自动”；关闭后可转动旋钮，或点击数字输入电平。Ctrl+单击可回到 0 dB。',
  'help.window.autoNormalize':
    '把前级增益保持在刚好够低的位置，让你的任何提升都不会削波。',
  'help.window.responseGraph':
    '在当前页面显示或隐藏频响图。除 EQ 页外，图表顶部的标签页会在它的位置打开你的均衡、预设和音色。',
  'help.window.meterName': '电平表',
  'help.window.meter':
    '左右声道的输出电平，以真实分贝显示，上方是较响声道的峰值。点击切换到下一种样式；按住 Ctrl 点击则回到上一种。',
  'help.player.title': '迷你播放器',
  'help.player.intro':
    '一个开关就能把 FluidEQ 的窗口变成迷你播放器，窄窄的一列：最上面是场景或样式，歌曲显示在它上面，下面是播放控制；接着是“声音”，也就是你的均衡器；再往下是“接下来播放”和你的播放列表。正在播放的内容不会中断，同一个开关也能把完整界面带回你离开时的页面。',
  'help.player.steps':
    '按下标题栏中“帮助”旁边的“迷你播放器”开关。在播放器上，同一个开关会带回完整界面。\n把“声音”，或者“接下来播放”和“播放列表”，收起到只剩标题，空出的地方会留给画面；点击标题即可重新展开。拖动播放器的上边缘或下边缘，可以把它拉高或缩短。\n点击随机播放和循环旁边的样式名称，就能从所有样式和场景中选择。\n在 FluidEQ 标志的菜单中选择“折叠为一行”，即可把播放器折叠成一行；点击标志即可重新展开。\n在同一个菜单中，调整播放器自己的“亮度”、场景上的“透明度”或标准样式上窗口的“色调”，以及场景的“时段”。“窗口置顶”在菜单和标题栏中都有，能让播放器保持在其他窗口之上。\n把音乐文件拖放到播放器上的任何地方：它们会加入媒体库，并排到“接下来播放”的末尾；如果放在列表上，就会插到你松手的位置。\n在声音区，电源键打开或关闭你的均衡，旁边一行按均衡器页面的顺序排着“你的均衡”、预设和“音色”：“你的均衡”和“音色”打开频段或低、中、高频和倾斜旋钮。下面一行是均衡器页面自己的工具图标，接着是曲线、“EQ 模式”，最右端是“自动均衡”；它们的菜单在播放器上方打开，修改的输出与完整应用相同。通向某个页面的操作，比如“自动均衡”标出的预设，会在完整窗口中打开那个页面。探索场景可打开完整窗口中的图库，外观选择器栏中的“自动”也能在紧凑播放器中自动切换场景。\n在“接下来播放”里右键点击歌曲可打开它的菜单；右键点击播放列表可以播放、加入“接下来播放”、重命名或删除。\n在场景上方，按网格按钮或 Ctrl+G 可在画面上显示图表的网格；标志菜单里的“模糊”会让按钮后面的画面更柔和。',
  'help.player.tip':
    '播放器的音量就是电脑本身的音量，和 Windows 中的一样，因此它控制着电脑播放的所有声音。如果播放器跑到了屏幕之外，请在任务栏托盘中右键点击 FluidEQ，然后选择“恢复窗口”。 游戏声音启用时，紧凑播放器的游戏按钮只显示游戏名称，避免占用过多空间。',
  'help.player.keywords':
    '迷你播放器, 小播放器, 迷你模式, 精简模式, 紧凑模式, 小窗模式, 播放器模式, mini player, winamp, 窗口置顶, 置顶, 总在最前, 折叠, 一行, 单行, 队列, 播放队列, 接下来播放, 拖放文件, 拖入文件, 主题, 浅色主题, 深色主题, 深色模式, 浅色模式, 小窗口, 小窗, 悬浮窗, 悬浮播放器, 音量',
  'help.player.topCaption': '顶部：歌曲，以及它如何播放',
  'help.player.eqCaption': '声音（均衡器）',
  'help.player.queueCaption': '接下来播放',
  'help.player.menuCaption': '播放器菜单',
  'help.player.foldedCaption': '折叠为一行时',
  'help.player.menu':
    '返回完整界面或其中某个页面；播放器自己的“亮度”、“透明度”或“色调”、场景的“时段”、“为应用图标着色”和“控件”（滑块的手柄和旋钮）；“窗口置顶”、“折叠为一行”和“显示宠物”。',
  'help.player.pin': '让播放器保持在所有其他窗口之上。',
  'help.player.switch': '返回完整界面，回到你离开时的页面。',
  'help.player.clock': '已播放时间。点击它可显示剩余时间。',
  'help.player.level': '离开 FluidEQ 的声音电平，以分贝为单位。',
  'help.player.volume':
    '你电脑的音量，和 Windows 中的一样：它控制着电脑播放的所有声音。',
  'help.player.seek': '歌曲播放到的位置。拖动即可跳转。',
  'help.player.playingName': '播放控制',
  'help.player.playing':
    '上一首、后退五秒、播放或暂停、前进五秒、下一首和停止。',
  'help.player.orderName': '随机播放和循环',
  'help.player.order':
    '随机打乱“接下来播放”，并可设为不循环、列表循环或单曲循环。',
  'help.player.lookName': '样式',
  'help.player.look': '播放器上的样式或场景。点击即可从全部样式和场景中选择。',
  'help.player.bands': '上下拖动频段即可提升或衰减。它的频率标在下方。',
  'help.player.tone':
    '“你的均衡”显示所有频段；“音色”显示“低音”“中音”“高音”和“倾斜”旋钮。每个标签页都显示它当前的内容。',
  'help.player.upNext':
    '“接下来播放”和“播放列表”，各自显示数量，以及队列剩余的时间。',
  'help.player.songsName': '歌曲',
  'help.player.songs':
    '接下来要播放的内容。点击一首歌即可播放，拖动可以调整顺序，也可以把音乐文件拖放到这里，插到你松手的位置。',
  'help.player.openIn': '打开完整界面，直接进入其中某个页面。',
  'help.player.theme':
    '播放器自己的“亮度”，与完整应用分开；场景上的“透明度”，或标准样式上窗口的“色调”；场景的“时段”；还有“为应用图标着色”，默认关闭，让任务栏图标、托盘图标及托盘菜单中的图标使用窗口的颜色。',
  'help.player.fold': '把播放器折叠为一行。',
  'help.player.unfold': '展开播放器。另一端的箭头也可以。',
  'help.player.foldedPlaying': '播放或暂停。',
  'help.player.sourceName': '来源',
  'help.player.source':
    '歌曲的来源：媒体库、在线媒体、卡拉OK、另一台电脑，或这台电脑上的其他程序。点击它会在完整界面中打开对应的页面。',
  'help.player.heart': '把媒体库中的歌曲加入收藏，或从收藏中移除。',
  'help.player.soundFold':
    '把声音控制收起到这一行，“你的均衡”“音色”、预设和开关仍留在手边；再次点击即可展开。',
  'help.player.mode':
    '打开“EQ 模式”：设置你的 EQ 和曲线的作用强度、频段 Q 值、相位和高音。',
  'help.player.save': '把“接下来播放”保存为一个单独的播放列表。',
  'help.player.queueFold':
    '把“接下来播放”和“播放列表”收起到只剩标签页，空出的地方留给画面。',
  'help.player.remove': '把还没播放的歌曲从“接下来播放”中移除。',
  'help.player.output': '声音的去向：Windows 用来播放的输出设备。',
  'help.player.engineName': '引擎',
  'help.player.engine': '正在处理声音的引擎；FluidEQ 开启时会亮起。',

  'help.requirements.title': '你的电脑需要什么',
  'help.requirements.intro':
    'FluidEQ 能在近十年的任何 Windows 电脑上运行。只有两部分要求更高：场景由显卡绘制，AI 卡拉OK 会在你第一次使用时下载它的模型。',
  'help.requirements.steps':
    '先看看你的 Windows：64 位的 Windows 10 1803 版或更高，或 Windows 11，4 GB 内存，约 600 MB 磁盘空间。要处理电脑播放的所有声音，需要 FluidEQ 引擎或 Equalizer APO，安装时 Windows 会请求一次权限。\n播放场景：2013 年以后的任何显卡或核显。1080p 用核显就够；4K 用独立显卡更合适。在有两块显卡的电脑上，场景在高速的那块上绘制。显卡繁忙时，FluidEQ 会把场景画得更小，并放开你看不到的场景。\n试一次 AI 卡拉OK：分离人声第一次会下载 713 MB 的模型，音高模型再加约 360 MB，降噪模型 11 MB。有支持 DirectX 12 的显卡时，四分钟的歌大约半分钟就能分离；只用处理器则约需四分钟。处理期间请留出 2 GB 内存。\n条件允许就照这个来：Windows 11、8 GB 内存、2018 年以后的显卡；如果使用 AI 功能，再留出 3 GB 磁盘空间。',
  'help.requirements.tip':
    '除了 AI 模型，其余都在安装程序里；模型只在你第一次使用该功能时下载。操作菜单中的“进程”会显示 FluidEQ 的每个部分此刻在你电脑上占用了什么。',
  'help.requirements.keywords':
    '系统要求, 配置要求, 硬件要求, 电脑配置, 最低配置, 推荐配置, GPU, 独显, 集显, 集成显卡, 显存, CPU, RAM, 硬盘, 存储空间, 笔记本, 性能, 卡顿, 兼容性, 资源占用, Win10, Win11, Win7, Mac, Linux',

  'help.engine.title': 'FluidEQ 引擎',
  'help.engine.intro':
    'FluidEQ 可以用自己的引擎或 Equalizer APO 处理你的声音。FluidEQ 引擎在 Windows 音频服务内部、声卡音效之后运行，让电脑播放的一切声音都经过你的 EQ 和 DSP 机架，并在 FluidEQ 关闭的那一刻停止介入。',
  'help.engine.steps':
    '打开操作菜单（≡），点击顶部的引擎卡片。\n选择“FluidEQ 引擎”并按“应用”。Windows 会请求授权，音频会在重启时暂停几秒钟。\n如果某个输出显示“已关闭”，请在它的提示中按“启用”。如果提示说引擎没有运行，请按“重启 Windows 音频”。',
  'help.engine.tip':
    'Equalizer APO 仍可用于 APO 自定义命令、Peace 和 VST 插件。更新带来新版引擎时，会出现提示并提供“更新引擎”。从托盘退出 FluidEQ 会关闭所有输出上的 EQ。',
  'help.engine.keywords':
    '音频引擎, Audio Processing Engine, EqualizerAPO, 驱动, 系统级, 全局, 全局音效, 所有应用, 所有软件, 系统声音, 管理员权限, 网易云音乐, QQ音乐, Spotify, 浏览器',
  'help.engine.fluid': '推荐。声卡音效继续可用，EQ 和 DSP 机架作用于每个应用。',
  'help.engine.apo':
    '可运行 APO 自定义命令、Peace 和 VST 插件。DSP 机架只作用于媒体库播放。',
  'help.engine.apply': '切换引擎。Windows 会请求一次授权，音频会重启几秒钟。',
  'help.engine.nowName': '当前引擎',
  'help.engine.now': '当前播放你声音的引擎；在选择另一个之前，“应用”不可用。',

  'help.eq.title': '用 EQ 塑造声音',
  'help.eq.intro':
    '“你的均衡”是你自己调的频段。频率决定频段作用在哪里，增益决定提升或衰减多少，Q 决定宽度：Q 越高越窄。图表下方有三个标签页共用这一页：你的均衡、预设和音色，各自是独立的一层。先从小幅、宽缓的调整开始，并经常对比。',
  'help.eq.steps':
    '打开 均衡器 → 频段。“你的均衡”是你的频段；“预设”在它们下面垫一种现成的声音，“新建预设”可以做一个你自己的；“音色”有低切、高切、低音、中音、高音和倾斜，画成单独的一条线。\n拖动频段的滑块或它在图表上的点来提升或衰减；曲线会跟着移动。点击频段的频率或它的点即可选中。在频段上按住 Ctrl 滚动可改变它的 Q。\n选中一个频段后按住 Shift，旁边会出现它的弹出面板：滤波器、频率、增益和 Q 旋钮、启用和删除。Shift+Tab 和 Shift+← → 切换到前一个或后一个频段；Esc 或 × 将其收起。\n所有操作都可以用键盘完成：用 Tab 移到滑块、旋钮或图表上的点，方向键调节；Page Up 和 Page Down 调节幅度更大。\n右键单击频段可重置、关闭、删除（需再按一次确认）、在旁边添加频段，或选择“左 + 右”：同一频率上每只耳朵各一个频段，左耳曲线为实线，右耳为虚线。选“双耳”可重新合并。\n用 Ctrl 或 Shift 选中多个频段，或拖出方框框住它们，即可一起移动；在图表上按 Ctrl+A 选中所有频段。\n“保存均衡器”把正在播放的声音存为已保存的均衡器，之后可以重新应用、更新或管理。“清空”把每个增益设为 0 dB 并保留你的频段；会先询问。\n你自己的预设（预设 → 新建预设）从某个预设或平直开始曲线；你在 DSP 页面塑造它的曲线和效果架，它会在紫色条下打开到“曲线”，并提供“保存预设”和“放弃”。它卡片上的分享菜单可以用“分享到社区…”发布它，用“复制分享链接”生成在 fluideq.com 和 FluidEQ 中打开它的短链接，用“导出…”把它写成文件或 Equalizer APO 曲线；“预设”标签页上的“导入”可以读取粘贴的帖子、链接或文件。分享的预设会在“预设”标签页的备注中显示评分：“评分”可以给它一到五颗星和几句话，“举报”会把违反规则的预设发给 FluidEQ 的作者。',
  'help.eq.tip':
    '“曲线”列出除你的频段外塑造这个输出的其他内容，每项都有自己的强度和 ×。图表上方引擎名称旁的“游戏模式”会减少 FluidEQ 增加的延迟，适合游戏和通话；游戏预设会开启它。从标签上关闭均衡时，频段会变暗，不会被误改；“音色”标签页仍然可用。',
  'help.eq.keywords':
    '调音, 参数均衡, 参量均衡, PEQ, 图示均衡, 低音增强, 高音增强, 高低音, 重低音, Q值, 频点, 带宽, 低切, 高切, 低架, 高架, 峰值滤波, 分贝, 赫兹, 均衡器, 延迟, 标签, 频段标签, EQ标签, 数值显示, 读数, 键盘, 方向键, 键盘操作, 无障碍, 读屏, 屏幕阅读器, 左耳, 右耳, 左右分开, 单耳, 立体声均衡, 删除频段, 移除频段, left ear, right ear, 弹出面板, shift, 保存均衡器, 已保存的均衡器, 你的均衡, 预设标签页, 音色, 新建预设, 导出, 导入, 倾斜, tilt, 温暖, 明亮, 音色平衡',
  'help.eq.rowCaption': '图表下方的标签页，位于“你的均衡”',
  'help.eq.tabBands': '你自己的频段，以及频段数量。',
  'help.eq.tabPreset':
    '垫在你频段下面的预设，以及可选的预设：按风格、按用途，还有你自己的。',
  'help.eq.tabTone':
    '低切、高切、低音、中音、高音和倾斜：快速调整音色，不动你的频段。',
  'help.eq.bandsCaption': '你的频段',
  'help.eq.bandCaption': '按住 Shift 时频段的弹出面板',
  'help.eq.gameMode':
    '减少 FluidEQ 带来的延迟，适合游戏和通话。“游戏”预设会开启它。',
  'help.eq.layers':
    '还有哪些在塑造这个输出——预设、耳机校正、智能校正、卷积——每项都有自己的强度、开关和 ×。',
  'help.eq.bandName': '一个频段',
  'help.eq.band':
    '拖动滑块来提升或衰减，或用方向键调节。在上面按住 Ctrl 滚动可改变 Q。',
  'help.eq.caption':
    '点击即可选中该频段。Ctrl+单击或双击可把它放回布局的频率。',
  'help.eq.gainCaption': '该频段的增益，单位 dB。',
  'help.eq.scaleName': 'dB 刻度',
  'help.eq.scale':
    '滑块旁从 +20 到 −20 dB，标出 0 dB，就像调音台印在推子旁那样。',
  'help.eq.stepName': '前后频段',
  'help.eq.step':
    '‹ 和 › 把弹出面板移到下一个或上一个频段，就像在面板内按 Shift+Tab 和 Tab。',
  'help.eq.close': '收起弹出面板，频段保持选中。松开 Shift 效果相同。',
  'help.eq.filter': '它的形状：峰值、搁架、陷波或通滤波器。',
  'help.eq.voicing':
    '为声音准备好的一整条链，例如“音乐”或某个流派；选“无”则只保留你自己的频段。',
  'help.eq.smart':
    '自动均衡：每首歌保存的声音、来自媒体库的专辑声音，以及叠加其上的智能校正。',
  'help.eq.clear': '把每个增益设为 0 dB，保留你的频段。会先询问。',
  'help.eq.loadEq':
    '按名称显示当前使用的已保存均衡器。打开已保存的均衡器以载入其中一个，把当前使用的恢复为保存时的样子，或打开全部进行管理。',
  'help.eq.saveEq':
    '把你的更改保存到当前使用的已保存均衡器（在下次更改前可以撤销），或把正在播放的声音存为新的均衡器。',
  'help.eq.mode':
    '你的均衡和曲线作用的强度、频段 Q、相位、高频和平滑；未做改动时显示“普通”。EQ 模式卡片已固定时，它会把卡片带到视野中。',
  'help.eq.add': '在选中的频段旁添加一个频段，Q 取已有频段的值。',
  'help.eq.layouts':
    '频段数量：让每个频段从同一个 Q 开始的频段数、你保存的频段设计，以及重置布局。',
  'help.eq.frequency': '频段作用的位置，从 1 Hz 到 20 kHz。',
  'help.eq.gain': '提升或衰减多少。Ctrl+单击回到 0 dB。',
  'help.eq.q': '宽度：越高越窄。Ctrl+单击回到布局的 Q。',
  'help.eq.delete': '按一次准备删除，再按一次删除频段；旁边的 × 可以反悔。',
  'help.eq.menuDelete': '变成红色，再按一次才会删除频段。',
  'help.eq.ears':
    '同一频率上每只耳朵各一个频段，可分别调整；“双耳”可重新合并。',
  'help.eq.menuCaption': '频段的右键菜单',
  'help.eq.reset': '增益恢复为 0 dB，Q 恢复为 2。',
  'help.eq.disable': '把该频段从声音中移除，保留其设置。',
  'help.eq.addLeft': '在它与较低相邻频段的正中间添加一个频段。',
  'help.eq.addRight': '在它与较高相邻频段的正中间添加一个频段。',
  'help.eq.presetCaption': '“预设”标签页里的“流派”',
  'help.eq.presetGroups':
    '“我的”（“新建预设”就在这里）、收藏、经典预设和每个流派，各自标出数量。',
  'help.eq.presetPeople':
    '成员在论坛分享的预设：“精选”是 FluidEQ 作者挑选的，“社区”是全部，可按最受欢迎、最新或本周排序。留下之前可以先试听。',
  'help.eq.presetTileName': '一个预设',
  'help.eq.presetTile':
    '按一下即可播放，正在播放的会亮起。底部画着它的曲线，星标把它放进收藏，菜单里有“编辑副本”。',
  'help.eq.presetNotesName': '它做什么',
  'help.eq.presetNotes':
    '指针下的预设或正在播放的预设：它的曲线、机架每一级做什么，流派预设还有它的说明和可以听出它的唱片。',
  'help.eq.presetSearch':
    '按名称在所有分组中一次查找预设，包括“精选”和“社区”。',
  'help.eq.presetNew': '从其中某个预设或从平直开始，做一个你自己的预设。',
  'help.eq.toneCaption': '“音色”标签页',
  'help.eq.toneDialsName': '低音、中音和高音',
  'help.eq.toneDials':
    '低、中、高三段，像高保真功放的旋钮：100 Hz 和 10 kHz 的搁架，1 kHz 的宽钟形，每个方向最多 16 dB。按住 Ctrl 单击可归零。',
  'help.eq.toneLineName': '音色曲线',
  'help.eq.toneCurves': '在这里开关音色曲线，旋钮保持不动。',
  'help.eq.toneReset':
    '把所有旋钮和两个切除都归零。“你的均衡”里的“清空”不会动音色。',

  'help.eqmode.title': 'EQ 模式与频段布局',
  'help.eqmode.intro':
    'EQ 模式改变声音的塑造方式，而不改动任何设置。它是图表下方“你的均衡”工具中的一个按钮，固定后会成为声音面板的第一张卡片，就在它所改变的曲线旁边。它有两个标签页：“自定义 EQ”涵盖你的频段、音色、预设、驱动类型和智能校正；“校正”涵盖耳机校正以及导入或自制的曲线。频段布局可保存你喜欢的布局的频率和 Q，随时用于任何输出。',
  'help.eqmode.steps':
    '在图表下方“你的均衡”工具中按“EQ 模式”。若已固定，卡片会出现在声音面板中；否则会以菜单形式在图表上方打开。\n选择“自定义 EQ”或“校正”标签页，在播放音乐时试试不同的强度或频段 Q。使用 FluidEQ 引擎时，可为每个标签页选择精确或经典高音，并在标签页提供时选择最小相位或线性相位。\n在“校正”上，曲线平滑可以 1/12 或 1/3 倍频程柔化采样曲线；选择之前它是关闭的。“重置”会把一切恢复为普通，平滑恢复为关闭。\n更喜欢菜单？按卡片上的图钉：EQ 模式就会以菜单形式在图表上方打开，菜单里的图钉可以把卡片找回来。\n在“你的均衡”工具中打开频段数量按钮。选择 6、10、15、20 或 31 个频段，或按“保存布局…”为当前布局命名。',
  'help.eqmode.tip':
    '新布局让所有频段从同一个 Q 开始，你添加的频段则沿用其他频段的 Q。布局只保存频率和 Q：载入布局后，每个频段都从 0 dB 开始。线性相位会增加延迟，并可能在尖锐的瞬态之前产生振铃。 选择内置布局时会从头开始：使用它自己的频率和 Q，每个频段都为 0 dB，作用于双耳。',
  'help.eqmode.keywords':
    '均衡模式, EQ模式, 最小相位, 前振铃, 预振铃, 图示均衡, 段数, 10段, 31段, 恒定Q, 比例Q, 频段模板, 高音, 精确, 经典, 固定, 图钉, 取消固定, 卡片, 侧边面板, 侧栏, 菜单, 标签页, 自定义EQ, 校正, 1/12倍频程, 平滑',
  'help.eqmode.modeCaption': 'EQ 模式卡片',
  'help.eqmode.tabsName': '自定义 EQ 与校正',
  'help.eqmode.tabs': '两个标签页，各有自己的设置。',
  'help.eqmode.pin':
    '把这些设置放回图表上的菜单里。菜单中的图钉会把卡片带回来。',
  'help.eqmode.strength': '“普通”“录音室 ×1.5”或“×2”。每个标签页各自保留设置。',
  'help.eqmode.q':
    '“恒定”保留每个频段的 Q；“比例”和“非对称”会在增益变大时让频段变窄。在“自定义 EQ”中，它只影响你自己的频段，绝不影响预设或校正。',
  'help.eqmode.treble':
    '“精确”按绘制的样子发声，“经典”与 Equalizer APO 相同。仅限 FluidEQ 引擎。',
  'help.eqmode.reset': '全部恢复为“普通”，“曲线平滑”恢复为“关闭”。',
  'help.eqmode.designsCaption': '频段布局',
  'help.eqmode.builtIn': '6、10、15、20 或 31 个频段的标准布局。',
  'help.eqmode.resetBands': '把每个频段恢复到布局的频率和 Q；增益保持不变。',
  'help.eqmode.saved':
    '你保存的布局：点击即可载入其频率和 Q，每个频段设为 0 dB。旁边的删除按钮会在询问后删除它。',
  'help.eqmode.sampleDesign': '录音室监听',
  'help.eqmode.save': '把当前的频率和 Q 命名保存为一个布局，列在“我的布局”下。',

  'help.games.title': '游戏实验室',
  'help.games.intro':
    '让每个游戏都有自己的声音。游戏从为它准备的游戏配置开始，并得到自己的副本：你在游戏实验室里调整副本，配置本身永远不会改变。游戏切到前台时，FluidEQ 启用它的声音，并一直保持到你关闭游戏，中途用 Alt+Tab 切到哪里都一样。之后你的音乐声音会恢复。',
  'help.games.steps':
    '在标题栏打开游戏实验室，点“添加游戏”。从你的启动器、当前打开的程序中选择，或浏览查找它的程序。它从为它推荐的游戏配置开始；随时可以在它的游戏配置列表里换一个。列表提供 32 个特定游戏配置，包括 Counter-Strike 2、Valorant 和 Fortnite，另有 9 类游戏配置。\n点“立即试听”启用游戏的声音。在左侧选一个部分——游戏滤镜、曲线或其他任意一级，分组方式与 DSP 页面相同——就地调整。每处更改都保存在这个游戏的副本里。 游戏的声音关闭时，不会标记任何部分；点一个部分就会启用声音并打开它。\n“另存为配置”可以把副本保存为你自己的游戏配置供其他游戏使用，或更新你的配置。“编辑”会在与预设副本相同的紫色条下打开你的某个配置，或某个现成配置的副本，并提供“保存配置”和“放弃”。对你自己的配置，“重命名”会重命名配置本身，“分享”可以分享它，菜单还能把副本重置为它的配置或删除它。\n打开“游戏配置”，可以看到 FluidEQ 自带的、精选（FluidEQ 挑选的）和社区（成员分享的）配置。“在…上试听”会把分享的配置放到正在玩的游戏上，实验室上方会出现一条提示：“用于”把它保留为你的配置，“停止试听”让游戏恢复原样。你每个配置上的“分享”可以在社区中展示、发布到论坛、复制链接或导出为文件；“导入”接受粘贴的代码或文件，链接会在游戏实验室中打开。\n启动游戏。桌面上的卡片会告诉你它的声音已启用，关闭游戏时另一张卡片会告诉你音乐声音已恢复。 通知会显示已加载的配置名称，并在返回音乐时显示恢复的音乐配置名称。',
  'help.games.tip':
    '游戏的声音启用期间，DSP 页面会显示已暂停的音乐机架和一个调整该游戏的按钮，配置列表也会停用，所以在那里做的任何操作都不会用游戏的声音覆盖你的音乐配置。游戏滤镜会在细小的脚步声和换弹声出现的瞬间把它们提上来，并把人声推到前面。',
  'help.games.list':
    '你的游戏列在左侧，可独立滚动。拖动面板边缘可调整宽度。图钉可将面板收起为游戏图标，指针停在图标上时面板会在页面上方展开；再按一次图钉即可保持展开。宽度和收起状态会被记住。',
  'help.games.keywords':
    '游戏音效, 游戏配置, 电竞, 竞技, FPS, 射击游戏, 吃鸡, 脚步声, 听声辨位, 自动切换, 按程序, 按应用, 切屏, 低延迟, 暴雪, game filter, dialogue, voices, ambience, environment, hooves, 游戏实验室, gaming lab, 游戏配置, 副本, share, sharing, community, featured, copy link, import, export, try, gaming presets',
  'help.games.switch':
    '让前台的游戏启用自己的声音。关闭时，你的游戏沿用你的音乐声音。',
  'help.games.add':
    '从 Steam、Epic、EA、GOG、育碧、战网或 Xbox 添加游戏，或添加任何当前打开的程序。 FluidEQ、Windows 资源管理器、已知的系统及启动器进程，以及共享运行库安装程序不会列为游戏。',
  'help.games.gameName': '游戏',
  'help.games.game':
    '一个游戏。已打开的游戏会被标出，末尾的圆点表示它现在在前台。提示中会说明它的声音来自哪个配置，以及你是否调整过。',
  'help.games.profile':
    '这个游戏的副本所基于的游戏配置。选另一个会给游戏一份它的全新副本。',
  'help.games.save':
    '把副本另存为新配置或更新你的某个配置；在紫色条下编辑你的某个配置或某个现成配置的副本；重命名、分享、重置或删除。现成配置永远不会改变。',
  'help.games.try':
    '现在就启用游戏的声音，让你听到所调整的内容。启用期间，这里显示“卸载”，可恢复你的音乐声音。',
  'help.games.statusName': '调整了什么',
  'help.games.status': '这个副本中哪些部分与它的配置不同。',
  'help.games.railName': '各个部分',
  'help.games.rail':
    '游戏声音的每个部分，各自在列表旁的编辑器中调整。“已调整”标出与配置不同的部分。',

  'help.headphones.title': '耳机校正与导入',
  'help.headphones.intro':
    '耳机校正补偿已测量型号的响应。它是一个起点，可以和自己的频段及预设一起使用。应用结果前，请核对准确型号及测量作者。',
  'help.headphones.steps':
    '打开 均衡器 → 耳机校正。它会先打开你自己的列表“我的曲线”；旁边的“OPRA 曲线库”标签页收录了数千款耳机型号的实测校正。搜索你的确切型号并选择对应的条目。\n来自其他工具的均衡文本，请使用操作菜单中的“导入均衡设置”。应用前请检查读取到的频段和曲线。\n对于 Squiglink，在“我的曲线”上按“从 Squiglink 导入”，粘贴其导出内容并查看曲线的实时预览，然后把它作为曲线或可编辑的均衡使用。\n“添加曲线”可接受 Squiglink 导出、.txt 文件、你当前的均衡或从 OPRA 选的条目，并会询问用于哪只耳朵：双耳、左耳或右耳。每条曲线都有“作为曲线应用”和“作为 EQ 应用”；“作为 EQ 应用”会在询问后只替换这些耳朵的频段。\n曲线的菜单（≡）可以重命名、编辑频段、复制一份、复制为文本或删除。“导出列表”和“导入列表”可把整个列表带到另一台电脑。',
  'help.headphones.tip':
    '标记为“未应用”的预览不会改变声音。避免意外叠加同一耳机的两套完整校正。',
  'help.headphones.keywords':
    'AutoEq, 耳机均衡, 耳机EQ, 耳机补偿, 耳机预设, 哈曼曲线, Harman, 目标曲线, 频响曲线, IEM, 入耳式, 耳塞, Crinacle, oratory1990, 导入EQ, 左耳, 右耳, 单耳, 我的曲线, 已保存的曲线, 曲线列表, 导出列表, 导入列表',
  'help.headphones.tabsName': '我的曲线与 OPRA',
  'help.headphones.tabs':
    '你自己的曲线（附数量），以及 OPRA 的实测耳机校正曲线库。',
  'help.headphones.libraryName': 'OPRA 更新',
  'help.headphones.library':
    'OPRA 曲线库是否为最新以及收录的型号数量；有新版本时，“更新数据库”会获取它。',
  'help.headphones.add':
    'Squiglink 导出、.txt 文件、你当前的均衡或从 OPRA 选的条目，可用于双耳或单耳。旁边的“从 Squiglink 导入”可直接粘贴 Squiglink 的内容；“导入列表”和“导出列表”可带走整个列表。',
  'help.headphones.searchName': '搜索与排序',
  'help.headphones.search': '按名称查找曲线；旁边的“最近”和 A–Z 用于排序列表。',
  'help.headphones.applyEq':
    '“作为曲线应用”把它作为校正层播放并保留你的频段；“作为 EQ 应用”会在询问后改为写入你的频段（只用于保存时指定的耳朵）。',
  'help.headphones.moreName': '曲线菜单',
  'help.headphones.more': '重命名、编辑频段、复制一份、复制为文本或删除。',

  'help.convolution.title': '使用脉冲响应',
  'help.convolution.intro':
    '卷积将 WAV 脉冲响应作为独立校正层。可以搜索 AutoEq 目录或导入自己的 WAV；参数均衡频段仍保持独立。',
  'help.convolution.steps':
    '打开“均衡器 → 卷积”，按型号或测量作者搜索。\n核对来源，然后使用“下载并应用”；下载的文件会匹配你的输出采样率。已有文件时，请使用“导入 WAV”。\n在“曲线”中开启和关闭卷积层，对比聆听。',
  'help.convolution.tip':
    'FluidEQ 引擎会自行转换任何脉冲采样率。Equalizer APO 需要导入与输出采样率相同的 WAV。目录下载需要联网，指南本身不需要。',
  'help.convolution.keywords':
    'IR, IR文件, 冲激响应, 卷积器, FIR, REW, 校正文件',
  'help.convolution.import':
    '应用你已有的 WAV；使用 FluidEQ 引擎时可为任意采样率。',
  'help.convolution.applied': '这个输出当前播放的脉冲。“移除”可将其去掉。',
  'help.convolution.search': '按型号或测量作者搜索 AutoEq 的目录。',
  'help.convolution.resultName': '一条结果',
  'help.convolution.result':
    '型号、测量者，以及脉冲的相位和采样率。“来源”会打开发布它的地方。',
  'help.convolution.apply':
    '按输出的采样率下载脉冲并应用。“已应用”标出正在播放的那个。',

  'help.profiles.title': '设备、配置与第二路输出',
  'help.profiles.intro':
    '每个输出都保留自己的声音：EQ、预设、音色、低切与高切、DSP 机架、房间和响度平衡都随它保存，一切换到它就立即回来。“配置”让同一个输出保留其他声音方案。“第二路输出”同时在另一台设备上播放，拥有独立的声音和音量。',
  'help.profiles.steps':
    '编辑前先确认“输出”卡片顶部的输出设备；蓝牙耳机会在旁边显示电量。想保留的声音用“新建配置”保存；“更新”会把修改保存到该配置，“还原”则载回它已保存的设置。\n每首歌自己的声音现在位于 EQ 页面的自动均衡中：一首歌在每个输出上都保留它的预设、音色和 EQ，媒体库还可以为专辑设置一个声音。\n打开“第二路输出”，开启一个设备并设置音量。在它下方选择它的配置，或按“编辑声音”在 EQ 页面修改它的声音，而不切换主输出；按“完成”或“编辑主输出”即可返回。\n每路第二输出都会自行保持同步，并以毫秒显示其延迟；使用“共享音频”时，另一台电脑的声音会显示其自身的延迟，包含网络部分。\n使用 FluidEQ Engine 时，“此输出自带效果”会列出耳机或声卡厂商在 FluidEQ 旁边运行的效果。关闭它就只听 FluidEQ，再打开就把一切原样恢复；每次切换 Windows 都会请求权限。设备内部或厂商应用里运行的处理，Windows 的任何开关都管不到：请在那个应用里关闭。Windows 空间音效打开时，会在下方显示它的名称，只有 Windows 的“声音”页面能关闭它。\n第二个输出的配置可以在选择它的地方，用旁边的铅笔重命名。',
  'help.profiles.tip':
    '使用 FluidEQ 引擎时，第二路输出直接从引擎播放，主输出从不等待它。自动均衡默认关闭。在 EQ 页面上，面板以 EQ 模式卡片开头；把它折叠起来就能更快找到你的输出。',
  'help.profiles.keywords':
    '扬声器, 音箱, 声卡, DAC, 蓝牙, 切换设备, 切换输出, 默认设备, 播放设备, 音频设备, 自动切换, 保存设置, 第二输出, 双输出, 多设备, 同时输出, 延时, 每个输出, 按输出, 独立声音, 电量, 电池, 编辑声音, 编辑主输出, own effects, maker effects, thx, nahimic, audio enhancements, spatial sound, windows sonic, dolby atmos, dts headphone:x',
  'help.profiles.list':
    '你保存的声音。“在用”标出这个输出正在使用的配置；点击另一个即可切换。配置上的铅笔可重命名，删除按钮会在询问后删除。',
  'help.profiles.update':
    '把你的修改保存到当前所在的配置。旁边的“还原”把配置恢复为你上次保存时的样子。',
  'help.profiles.new': '用你现在的 EQ 新建一个配置。',
  'help.profiles.output':
    '你正在聆听的输出，以及它播放的配置，蓝牙耳机还会显示电量。“已关闭”表示你的 EQ 作用不到它；“使用中”表示 Windows 正在通过它播放。',
  'help.profiles.onePlayer':
    '在 FluidEQ 中开始播放，会暂停电脑上其他地方正在播放的内容，反之亦然。',
  'help.profiles.outputs':
    '你的其他输出。开启其中一个，声音也会在那里播放，并拥有它自己的声音、音量和以毫秒计的延迟。“编辑声音”可在 EQ 页面修改它的声音，而不切换主输出。',
  'help.profiles.driver':
    '为你的聆听设备提供一个温和的起点——头戴式耳机、入耳式耳机、单元尺寸或材质。如果声音已经合适，就保持“不做补偿”。',
  'help.profiles.own':
    '输出的厂商和 Windows 在 FluidEQ Engine 旁边运行的效果，各自显示名称。开关会全部关闭或原样恢复，每次都需要 Windows 授权。',
  'help.profiles.spatial':
    '此输出上的 Windows 空间音效及其名称。它和 FluidEQ 一起播放，只有 Windows 的“声音”页面能关闭它。',
  'help.profiles.sampleHeadset': '耳机 (USB 音频)',
  'help.profiles.sampleSpeakers': '扬声器 (Realtek Audio)',
  'help.profiles.sampleMusic': '音乐',
  'help.profiles.sampleMovies': '电影',
  'help.profiles.sampleNight': '深夜',

  'help.config.title': '检查与备份处理链',
  'help.config.intro':
    '“均衡器 → Config”显示音频引擎实际保存在磁盘上的内容。输出卡片和包含文件树帮助你看清涉及哪些设备和层。在大幅尝试之前或迁移设置时，请先导出处理链。',
  'help.config.steps':
    '打开均衡器 → Config，选择输出并查看状态和活动层。\n使用导出链路保存 .fluideq 文件。\n恢复时先选择目标输出，再导入链路并检查结果。',
  'help.config.tip':
    '生成的层文件会在其设置改变时被重写；需要长期保留的手动配置行，请写入每个输出各自的自定义文件。FluidEQ 引擎会读取其中的 Filter、Preamp、GraphicEQ 和 Convolution 行；其他 APO 命令和插件需要 Equalizer APO。',
  'help.config.keywords':
    '配置文件, config.txt, APO配置, 文本文件, 导入导出, 还原, 换电脑, 重装系统, 高级设置, include',
  'help.config.statusName': '是否已应用',
  'help.config.status': '引擎是否正在读取这份配置，最先说明。',
  'help.config.outputsName': '输出',
  'help.config.outputs':
    '配置中的每个输出，附其配置和所用滤波器数量；“正在播放”标出你正在听的那个。点击一个即可查看其链路。',
  'help.config.transferName': '导出与导入',
  'help.config.transfer':
    '“导出链路”把这个输出的链路保存为 .fluideq 文件；“导入链路”把它带回你正在收听的输出。',
  'help.config.treeName': '链路的文件',
  'help.config.tree':
    '输出的文件以及其下每一层的文件，按引擎读取的顺序排列，并显示各自的内容。',
  'help.config.customName': '你自己的文件',
  'help.config.custom':
    'FluidEQ 永远不会改写的唯一文件：用“编辑”把你自己的长期内容写在这里。',
  'help.config.reload': '重新从磁盘读取配置。',

  'help.dsp.title': '探索 DSP 机架',
  'help.dsp.intro':
    'DSP 机架是一条由录音棚级环节组成的处理链。使用 FluidEQ 引擎时，它处理电脑播放的一切声音；使用 Equalizer APO 时，它处理媒体库中的音频曲目。FluidEQ 关闭期间，它也处于关闭状态。',
  'help.dsp.steps':
    '打开 DSP，在顶部的“整条链”里选一条链：它一次设置所有级。“说明”会打开流派链的说明，附有 YouTube 上的试听示例。\n点击侧栏中的某一级即可打开它，再用它自己的开关打开。它的预设选择只设置这一级，旁边的“保存”只保存这一级。\nNormalizer 独立于各条链：选择链永远不会改变它。\n在相近的音量下关掉某一级来对比。有“独听”的级，只播放这一级改变的部分。按住 Ctrl 点击旋钮即可恢复默认值。\n“保存”把整个处理架存成你自己的链；“导出”和“导入”把它带到另一台电脑，“重置”把链恢复原样。\n“所有声道”让处理架作用于环绕输出的每个声道；旁边的开关打开或关闭整个处理架，预设的曲线也随之开关。\nDynamics、去齿音、Denoise、旋钮均衡器、房间和 Crossfade 各有一章。游戏滤镜在 Gaming Lab；当某个游戏自己的声音在播放时，这个页面会暂停，以免这里的操作覆盖它。\n“曲线”是第一个滤镜，是预设的音色：拖动它的点，使用“添加频段”、从另一条曲线“起点”开始，或调整“强度”。侧栏上的圆点标出自选择效果链以来改动过的每一级。标准化、交叉淡化和母带保持你设置的样子，即使歌曲或专辑借用了自己的效果链也不变。',
  'help.dsp.tip':
    '更响的声音往往只是因为更响才显得更好，所以请在音量一致时比较。按住 Ctrl 点击旋钮，可将其恢复为默认值。',
  'help.dsp.keywords':
    '效果器, 音频效果, 效果链, 效果插件, 音效插件, FX, DSP机架, 限制器, 限幅器, limiter, 响度均衡, 音量均衡, 自动音量, 增强器, 音效增强, 立体声扩展, 声场扩展, 重低音, 次谐波, 瞬态, 淡入淡出, 无缝播放, 齿音消除, 齿音, 嘶声, de-esser, 尖锐 s, 人声, 播客, 配置, 保存配置, 脚步声, 听脚步, footsteps, 游戏, 游戏音效, 换弹, 响度均衡, game, game filter, dialogue, voice clarity, voices forward, ambience, environment, rain, wind, hooves, horses, headset',
  'help.dsp.normalizer':
    '在所有效果之前统一音源的电平：响度、True Peak 或关闭。选择链不会改变它。',
  'help.dsp.denoise':
    '修复嘶声、哼声和爆音。神经网络人声清理器用于媒体库曲目。',
  'help.dsp.exciter': '添加谐波，增加厚度和空气感。',
  'help.dsp.bassForge': '在低音之下加上真正的低八度，或为小音箱加上它的谐波。',
  'help.dsp.equaliser': '十五个参数频段，可选最小相位或线性相位。',
  'help.dsp.knobEq': '低音、中音和高音各用旋钮，另有“质感”增添模拟音色。',
  'help.dsp.bassPunch': '塑造低音的起音、延音和绽放。',
  'help.dsp.dimension': '拓宽立体声声场，而不改变单声道总和。',
  'help.dsp.room': '耳机上的环绕声：每个声道都成为你周围房间里的一只音箱。',
  'help.dsp.maximizer': '提高电平，同时不让峰值超过上限。',
  'help.dsp.master': '最终电平、响度目标和峰值保护。',
  'help.dsp.curve':
    '预设或游戏的音色，叠在你的均衡之上播放。拖动一个点即可修改。',
  'help.dsp.crossfade': '让一首媒体库曲目平滑过渡到下一首。',
  'help.dsp.presets':
    '为音乐、流派、设备和修复准备好的链。选一条即可一次设置所有级。',
  'help.dsp.chainActionsName': '链的操作',
  'help.dsp.chainActions':
    '“重置”恢复这条链；“保存”把处理架存成你自己的链；“导出”和“导入”把它带到另一台电脑。 当你自己的某个预设以修改后的状态播放时，会出现“更新”，它把正在播放的声音写入该预设；FluidEQ 自带的预设永远不会被更改。',
  'help.dsp.switchesName': '处理架开关',
  'help.dsp.switches':
    '“所有声道”让处理架作用于环绕输出的每个声道，关闭时只作用于前置声道对；“开启”切换整个处理架。',
  'help.dsp.stagePresetName': '这一级的预设',
  'help.dsp.stagePreset':
    '打开的这一级自己的预设，以及它的箭头、“重置”和“保存”，只作用于这一级。',
  'help.dsp.tune':
    '一个聊天：测量你说出的参考，套上一份机架草稿给你听。它有自己的一章。',

  'help.room.title': '房间：耳机上的环绕声',
  'help.room.intro':
    '房间把耳机变成一间听音室。声音的每个声道都成为你头部周围的一只音箱，经由测量得到的头部模型和你亲手塑造的房间反射渲染，于是电影在你面前，游戏在你四周。它需要 FluidEQ 引擎和耳机；在音箱上没有用处。',
  'help.room.steps':
    '打开 DSP，在侧栏选择“房间”并打开它。立体声变成你面前的两只音箱；5.1 电影是五只加低音炮；7.1 游戏是整圈音箱。预设下方的那一行会说明是哪种。\n在“房间预设”中选一个房间（先是精选房间，再是经典房间和你自己的），或者自己转动空间、氛围和距离，并沿着圆环拖动音箱。正在播放的声音到不了的音箱会画成睡着的样子。\n点击一只音箱：图旁边的面板就归它所有，可设它的角度、距离、电平，以及静音或独奏。\n在“你的头部”中点击“开始听音测试”，回答五组简短的听音对比：房间会选用让声音出现在你面前的头部。小、中、大也可以手动选择。\n把喜欢的房间存成一个名字；保存的房间一按即回，而且从不改变你的头部。',
  'help.room.tip':
    '游戏和影片只会把环绕声道送到 Windows 认为具备相应扬声器数量的输出：若驱动接受，输出面板会提供一键切换到 7.1。',
  'help.room.keywords':
    '虚拟环绕, 耳机环绕, 空间音频, 空间音效, 3D音效, 沉浸式, 双耳, HRTF, 声场, 混响, 家庭影院, 看电影, 头部大小, 音箱模拟, 7.1声道, 5.1声道, 多声道, crossfeed',
  'help.room.picker':
    '起点房间，像其他处理级的配置一样分组；一经修改即为“自定义”。',
  'help.room.picture':
    '从上方看到的房间：随吸收而变淡的墙、环上的音箱、中间的头部。全部按同一比例绘制，因此比房间还远的音箱会画在墙外。拖动一只，它的配对会跟着移动；按住 Shift 可单独移动。',
  'help.room.speaker':
    '按下房间里的一只音箱，这个面板就属于它：以数字表示的角度、它自己的距离、它的电平，以及用于单独试听的静音与独奏。',
  'help.room.speakerName': '选中的音箱',
  'help.room.dials':
    '你能听到多少墙的声音、其后柔和的余韵，以及音箱的距离。大小、墙面以及尾音长度和音色在下方的“房间特性”中。',
  'help.room.head':
    '房间渲染所用的实测头部（小、中或大），以及为你的耳朵挑选头部的听音测试。',
  'help.room.bass':
    '把音箱的低音送往低音炮或保持全频，分频点由你选择，并设置中置和低音炮的电平。',
  'help.room.stereo':
    '仅用于立体声音源：保持在前方舞台，或按你选择的程度充满你周围的房间。',
  'help.room.saved': '为当前房间命名；一按即回。',
  'help.room.liveName': '房间正在做什么',
  'help.room.live':
    '读取自引擎：播放中的音频流到达了哪些音箱，或房间为何闲置。',

  'help.denoise.title': '降噪与音源分析',
  'help.denoise.intro':
    '降噪可以减少嘶声、市电哼声和爆音。使用 FluidEQ 引擎时，它会实时处理电脑播放的任何声音；神经网络人声清理器和扫描得到的本底噪声只用于媒体库曲目。降噪越强并不一定越好。',
  'help.denoise.steps':
    '播放带有待处理噪声的内容，并在 DSP 中选择“降噪”。\n以较轻的设置开启“嘶声”“哼声”或“爆音”，聆听安静的段落和音乐细节。\n逐步加大降噪量，然后旁路该环节，确认改善是否值得损失一些细节。\n播放媒体库文件时，等待音源分析后再比较测得的噪声底或神经人声清理。系统音频可降低嘶声、嗡声和点击声；神经清理仅用于媒体库播放。',
  'help.denoise.tip':
    '留意细节是否变得模糊，以及是否出现水声感或抽吸感。它不是用来清理麦克风声音的。如果听不出变化，请确认机架和该环节都已开启。',
  'help.denoise.keywords':
    '去噪, 杂音, 电流声, 嗡嗡声, 滋滋声, 沙沙声, 嘶嘶声, 咔哒声, 噼啪声, 背景噪音, 消除噪音, 黑胶, 老录音, 音频修复, AI降噪',
  'help.denoise.preset':
    '温和或强力清理、嘶声、嗡声、咔嗒声、黑胶、磁带或播客的起点。“保存”保存你自己的设置。',
  'help.denoise.isolate':
    '只播放 Denoise 去掉的部分，方便你确认它没有去掉想保留的声音。',
  'help.denoise.graphName': '噪声图',
  'help.denoise.graph':
    '声音与其本底噪声对照，嘶声衰减、嗡声和咔嗒修复随发生随画出。',
  'help.denoise.analysis':
    '在资料库曲目上：本底噪声、嗡声和每分钟咔嗒声，均从文件本身测得。“重新扫描”会再测一次。',
  'help.denoise.hiss':
    '降低音乐下方持续的嘶声。“衰减上限”保留一点，让剩下的声音不发颤。',
  'help.denoise.hum':
    '滤除电源嗡声及其谐波。“自动”按扫描结果选用 50 或 60 Hz。',
  'help.denoise.clicks':
    '找出并修补短促的咔嗒声和爆裂声；更长的声音保持原样，鼓声得以保留。',
  'help.denoise.voice':
    '神经网络人声清理器，用于资料库播放。首次使用时下载它的模型。',
  'help.denoise.liveName': '正在做什么',
  'help.denoise.live':
    '此刻衰减了多少、修复了多少咔嗒声，以及人声清理器跟不上的时刻。',

  'help.graph.title': '图表及其控件',
  'help.graph.intro':
    '响应图表在实时声音上绘制你的均衡曲线。它的选项平时隐藏，指针移上去就会回来：一角是图例，另一角是“视图”和全屏，底部是外观画廊——当前外观及其开关在中间，前一个和后一个在两端。画廊提供的内容随外观而变：标准样式或场景。',
  'help.graph.steps':
    '点击外观名称来选择样式或场景。旁边的箭头、空格键和 Ctrl+空格键可依次切换。\n打开“视图”设置图表绘制的内容（每种绘制都有开关，每条曲线也各有一个）、频率范围、波形的高度和位置，以及如何绘制：帧率（显示器能提供的全部帧，或 60、30、15，电池供电时保持 60）和“画质”：自动、平衡或完整。标准样式与场景分开保存各自的设置。\n场景自己的控件（作者留给你调整的部分）、颜色和窗口颜色都在名称旁的“编辑外观”里；“视图”中的“使用它自带的波形”会把波形恢复到作者选择的高度和位置。\n双击图表让它铺满屏幕，再双击即可返回。全屏时，窗口上边缘唤出页眉，下边缘唤出播放控制；点击一下即可收起。\n按键：Ctrl+F 全屏，Esc 返回，Ctrl+G 网格，Ctrl+W 和 Ctrl+S 在“仅波形”“波形与曲线”“仅曲线”之间切换，Ctrl+I 波形朝向，Ctrl+A 全部频段。在频段的点上拖动可移动，方向键可微调，右键打开菜单；Ctrl+滚轮改变选中点的 Q。\n在图表图例中点击曲线名称可隐藏或显示它的绘制。声音不会改变。想改变听到的声音，请在“曲线”中移除或修改那一层。\n除 EQ 页外，每个页面下方的图表都与页面同在一张卡片里，顶部有标签页：图表，然后是与 EQ 页相同的你的均衡、预设和音色。每个都在图表的位置打开，无需离开页面就能调频段、选预设或调音色，每个页面都会记住自己的标签页。',
  'help.graph.tip': '这里的一切只改变画面，从不改变你的声音。',
  'help.graph.keywords':
    '频谱分析仪, 频谱分析器, 频谱图, 实时频谱, 波形图, 曲线图, 帧数, FPS, 高刷, 快捷键, 键盘快捷键, 双击, 展开视图, 标签, 频段标签, EQ标签, 键盘, 方向键, 画面, 图形, 图形设置, 画质, 分辨率, 平滑, 画廊, 图例, 频率范围, 分析仪斜率, 标签页, 你的均衡, 预设, 音色',
  'help.graph.stripCaption': '使用标准样式时',
  'help.graph.legend':
    '每条已绘制曲线的名称，以及代表波形的“实时输出”。点击一项即可隐藏或显示它的绘制；声音不变。',
  'help.graph.previous': '切换到上一个外观。',
  'help.graph.picker': '打开所有样式和场景。',
  'help.graph.placeName': '在序列中的位置',
  'help.graph.place': '这个外观在箭头依次切换的外观中所处的位置。',
  'help.graph.next': '切换到下一个外观。',
  'help.graph.auto': '按 10 秒到 2 分钟的间隔自动更换外观。',
  'help.graph.colouring': '为样式着色：“自动”“纯色”“频率”“电平”或“热度”。',
  'help.graph.newLook':
    '修改此样式的颜色、律动和峰值。“保存”会更改样式，“另存为副本”生成你自己的外观，“恢复原样”还原 FluidEQ 的样式。',
  'help.graph.gridName': '网格',
  'help.graph.grid': '显示或隐藏网格和刻度。',
  'help.graph.hintName': '如何在图表上编辑',
  'help.graph.hint':
    '指针移上去可查看操作：拖动点，用 Ctrl 或 Shift 选择，Ctrl+滚动调 Q，Ctrl+拖动把一组点按钟形移动。',
  'help.graph.viewName': '视图',
  'help.graph.view':
    '图表绘制什么、如何绘制：每条曲线、标签、图例、波形、网格、频率范围和电平表。',
  'help.graph.plusCaption': '使用场景时',
  'help.graph.creditName': '场景及其作者',
  'help.graph.credit': '正在播放的场景及其作者。点击可选择其他样式或场景。',
  'help.graph.likeName': '点赞',
  'help.graph.like':
    '为正在播放的场景点赞，作者会因此得分。在你自己的场景上，它显示获得了多少个赞。',
  'help.graph.editLook':
    '这个场景可以调整的内容：它的控件、颜色、对音乐的反应，以及窗口的颜色。',
  'help.graph.lighting': '用这个场景点亮你的 RGB 设备。',
  'help.graph.viewCaption': '“视图”菜单',
  'help.graph.fullscreen': '图表铺满整个屏幕。',
  'help.graph.curves':
    '图表绘制的每条曲线各有一个开关，按应用顺序排列。Ctrl+W 依次切换“仅波形”“波形和曲线”“仅曲线”；Ctrl+S 反向切换。',
  'help.graph.labels': '在每个频段的控制点上显示它的频率、Q 和增益。',
  'help.graph.wave': '你所听到声音的实时波形，以你选择的外观绘制。',
  'help.graph.range':
    '图表涵盖的频谱范围：起初为 10 Hz–20 kHz，另有 20 Hz–20 kHz、10 Hz–30 kHz，或录音中有声音的 20 Hz–16 kHz。关闭网格时为 20 Hz–16 kHz。',
  'help.graph.slope':
    '把分析仪以及每个场景听到的频谱倾斜最多每倍频程 6 dB，让向高频衰减的音乐看起来更平。默认关闭；不绘制分析仪的标准样式会忽略它。',
  'help.graph.meter': '左侧栏里的输出电平表。',
  'help.graph.drawing': '帧率和画质，标准样式与场景分开保存。',
  'help.graph.sampleScene': '极光',
  'help.graph.sampleScenePrevious': '绽放',
  'help.graph.sampleSceneNext': '霓虹城市',
  'help.graph.sampleMaker': 'Lumen Works',
  'help.looks.title': '样式与场景',
  'help.looks.intro':
    '标准样式是免费的实时声音绘图，你可以自己配色和设计：“频谱波”适合干净的轨迹，“LED 频柱”和“霓虹频柱”更有冲击力，“天际线”“玻璃塔”和“回声”则呈现完整的画面。场景是由显卡绘制的鲜活画面，例如阿尔卑斯、极光、绽放和霓虹之城，其中低音、节拍和高音各自带动不同的部分。',
  'help.looks.steps':
    '点击图表上的外观名称。在左侧选择一个分区，或一次搜索全部。\n用“来源”只看 FluidEQ 的外观、会员的场景或你自己的。还不属于你的场景处于锁定状态，选择它会告诉你如何获得。\n在标准样式上按“编辑外观”，修改它的颜色、律动和峰值。“保存”会更改样式本身，“另存为副本”会在“来源：你的”下面生成你自己的外观，“恢复原样”还原 FluidEQ 的样式。它的颜色是一条渐变：选一个现成的，或按渐变条添加节点、拖动它、点击它选择颜色。“纹理”可以按你选的“平铺大小”铺上图案或图片，“随音乐而动”让它动起来。\n指向一个外观并点它的星标，就能把它放进“全部”下方的“收藏”；收藏只保存在这台电脑上，“新增和更新”现在用闪光图标。样式编辑器只显示该样式用到的设置，声谱图也能使用纹理或图片。',
  'help.looks.tip':
    '场景自带颜色：它的控件、颜色、起音和释放都在名称旁的“编辑外观”里。标准样式在“视图”中有一套独立于场景的图形设置：两者起初都是“自动”画质，场景在高速显卡上绘制。如果某个场景无法在这台电脑上运行，图表会改为绘制一种免费样式，而不是留下空白。',
  'help.looks.keywords':
    '皮肤, 换肤, 主题, 风格, 视觉效果, 场景, 音乐可视化, 特效, 动画, 色彩, 自定义外观, 柱状, 画面, 图形, 图形设置, 画质, 分辨率, 质量, favourites, favorites, star, starred',
  'help.looks.searchName': '搜索',
  'help.looks.search': '按名称、作者或分类查找样式和场景。',
  'help.looks.placesName': '分区',
  'help.looks.places':
    '全部、收藏（所有加星的外观）、新增和更新、样式类型和每个场景分类，各自标出数量。',
  'help.looks.from': '由谁制作：FluidEQ、会员或你。',
  'help.looks.viewName': '视图和排序',
  'help.looks.view':
    '以图片或详细列表显示，可按最新、最近更新、名称或最常用排序。',
  'help.looks.plus':
    '每个外观都以图片显示。“新”或“已更新”标出变化，“正在播放”标出图表上的外观。',

  'help.plus.title': '你的账户、Plus 和点数',
  'help.plus.intro':
    '账户是可选的：原本免费的一切在这台电脑上无需账户即可运行。登录后，“商店”包含场景图库（按“创建场景”打开工作室）、FluidEQ 本身的外观和动态灯光。订阅 Plus 能在你作为会员期间播放图库中的每个场景，在 FluidEQ 和 FluidWallpapers 中都可以，商店中的每个外观也从加入 Plus 的那天起归你使用。点数可以永久保留一个场景，有没有 Plus 都行；已确认的账户可免费获得 1 个点数，点数包只需付款一次。',
  'help.plus.steps':
    '打开“Plus”，按“登录”或“创建免费账户”，然后输入发送到你邮箱的六位验证码。登录后，标签页左栏底部的卡片就是你的账户。\n选择“场景”。打开一个场景，观看后按“获取”，用一个点数永久保留它，或开通 Plus 获得所有场景。\n要开通 Plus，在图库顶部按“开通 Plus”，选择按月或按年；在浏览器中通过 Stripe 付款。账户里的“管理 Plus”可以更改或取消订阅，“续订 Plus”可以恢复已取消的订阅。\n需要更多点数时，从那张卡片打开账户并选择一个点数包。它在浏览器中通过 Stripe 一次性付款。\n还没用过 Plus？同一页面上的免费试用让你不用银行卡就能用满一周，到期自动结束。\n商店里的“DSP 皮肤”和“窗口主题”是 FluidEQ 本身的外观。打开一个即可在窗口图片中查看，按“购买”用点数永久拥有它，再在它的页面或“你的”中按“换上”。外观绝不会改变声音。',
  'help.plus.tip':
    '应用从不接触你的银行卡。点数包只需付款一次；Plus 会一直续订，直到你取消，取消后每个场景仍会播放到显示的日期。Plus 结束后，它提供的场景和外观会停止并从这台电脑上移除，用点数保留的内容仍归你。一个账户最多可在五台电脑上保持登录。',
  'help.plus.keywords':
    '账户, 登录, 注册, 点数, 积分, 点数包, 购买, 价格, 费用, 付款, 支付, 高级, 付费, 场景, 订阅, 取消, 会员, 邮箱验证码, plus, 开通 plus, 管理 plus, 续订 plus, 订阅, 按月, 按年, fluidwallpapers',
  'help.plus.visualizers': 'FluidEQ 和会员创作的场景，随你的音乐律动。',
  'help.plus.lighting': '你的 RGB 设备跟随场景变化。',
  'help.plus.looks':
    'FluidEQ 本身的外观，可用点数获取，或从各自加入 Plus 的那天起通过 Plus 使用。',
  'help.plus.fold': '把侧栏收起，只显示图片；鼠标悬停时会重新展开。',
  'help.plus.offerCaption': '图库顶部的 Plus',
  'help.plus.offer':
    '只要你是会员，图库中的每个场景都能播放，新的也包括，在这里和 FluidWallpapers 中。',
  'help.plus.get': '打开按月或按年的方案；在浏览器的 Stripe 页面付款。',
  'help.plus.creditName': '点数',
  'help.plus.credit': '永久保留一个场景，有没有 Plus 都行。',

  'help.gallery.title': '场景图库',
  'help.gallery.intro':
    '图库汇集了 FluidEQ 自己的场景和会员发布的场景。有账户就可以浏览图库。如果场景有已发布的预览，十秒的无声短片会循环播放，直到你切换场景。没有短片时会显示封面。用一点获取的场景会随你的音乐播放，并保留在你的外观中。有 Plus 时其中每个场景都能播放；没有时，图库会先展示 Plus。',
  'help.gallery.steps':
    '打开“Plus → 场景”。可以搜索，按“最多赞”“本周”或“最新”排序，或选择一个分类。\n打开一个场景，按“获取”用一点保留它，再按“在图表上播放”。用箭头按钮或 ← 和 → 在场景之间切换。\n用爱心为你拥有的场景点赞，并举报不该出现在那里的场景。',
  'help.gallery.tip':
    '你外观中的场景会自动更新，场景页面会显示它当前的版本和该版本的新内容；只播放最新版本。你发布的场景，会在 FluidEQ 作者批准后出现。“在工作室中打开”可以查看 FluidEQ 自己的场景是怎么做的。3D 场景会在卡片和页面上注明，并列出移动镜头的按键。场景播放时，在“编辑外观”→“窗口颜色”中选择窗口的颜色：原始、颜色或氛围。',
  'help.gallery.keywords': '画廊, 场景库, 下载场景, 下载可视化, 社区场景, 热门',
  'help.gallery.search': '查找场景和作者。',
  'help.gallery.sortName': '排序',
  'help.gallery.sort': '最多赞、本周获赞最多，或最新。',
  'help.gallery.categoriesName': '分类',
  'help.gallery.categories': '只显示一类场景。',
  'help.gallery.app':
    '显示为 FluidEQ 制作的场景、为 FluidWallpapers 制作的场景，或两者。',
  'help.gallery.mine': '你发布的场景及其获赞数。',
  'help.gallery.cardName': '场景',
  'help.gallery.card':
    '点击图片打开场景。“获取”会提供 Plus，或用 1 点数只保留这个场景，心形按钮为它点赞。',
  'help.gallery.sceneCaption': '场景页面',
  'help.gallery.back': '回到图库中你离开时的位置。',
  'help.gallery.play':
    '在图表上播放场景。你还没有的场景会先提供 Plus，也可以用 1 点数只保留这一个。',
  'help.gallery.inspect': '在工作室中打开 FluidEQ 的场景，看看它是怎么做的。',

  'help.studio.title': '在工作室中创作场景',
  'help.studio.intro':
    '工作室能把一段描述变成场景。你自己的 AI 助手在项目文件夹中编写场景，每个版本一保存，FluidEQ 就会立即随你的音乐播放它。工作室对所有账户免费。',
  'help.studio.steps':
    '打开“Plus → 场景”，按“创建场景”，再按“新建项目…”。给它起个名字；FluidEQ 会创建它的文件夹，里面已有一个会动的场景。\n描述你的想法，在你的 AI 助手中打开这个文件夹，然后粘贴用“复制 AI 提示词”复制的提示词。\n或者在舞台旁的聊天里写下要改什么：这台电脑上用你自己的方案登录的 Claude Code 会编辑场景并播放每个版本。每条回复都保留它的版本，可用“恢复”换回。空的聊天会给出可以起步的点子，多半是音频可视化；打开场景时则给出可以尝试的修改。消息框里的 + 可以添加图片、展示四个随你的音乐动起来的点子供你挑选或混合，或者为这条消息选择一项技能，例如 LED 电平表或玻璃。如果你的要求很开放，它会先问你想往哪个方向走。\n保存文件时观察舞台，并试试测试信号。然后选择“添加到我的外观”“发布…”或“导出…”。\n在“发布…”中为场景写一句介绍，或点击“用 AI 撰写”，然后点击“提交审核”：提交时，FluidEQ 会用演示歌曲录制用于图库的十秒无声预览。\n项目名称旁边的箭头会依次切换你的项目，并显示你当前的位置，例如 3 / 23。舞台的操作条可以打开图表的频率范围和斜率，与图表“视图”菜单是同一个设置；Ctrl+G 显示或隐藏舞台的网格。\n打开“发布…”时，图表场景会接受“网格与刻度”检查：每个频率都在它的网格线上，每个电平都在 dB 刻度上，共十个位置、三个电平，其中一个打开斜率，并一直延伸到 20 Hz 和 20 kHz 之外的图表边缘。如果有问题，发布会用你的语言说明，“让聊天修正”会把它交给场景的聊天。\n在“调整”里刚点过“重置”时，同一个按钮会变成“撤销”，放回原来的内容，包括 AI 的修改。',
  'help.studio.tip':
    '双击舞台可全屏。“查看 FluidEQ 场景的内部…”会打开 FluidEQ 自己的某个场景供你学习；它不能被发布。闪烁过于强烈或运行过重的场景会被拦下。你发布的场景会先由 FluidEQ 作者阅读，获批后它会在任何地方为你免费播放。场景最大可发布 10 MB，聊天会在你上次离开的位置重新打开。工作室的 AI 专门制作贴合均衡器网格、为你的音乐服务的可视化，你要什么它仍然都会做。项目的聊天和 FluidWallpapers 工作室里是同一个聊天；FluidWallpapers 在里面回复时，你发送的内容会排队等候。',
  'help.studio.keywords':
    '着色器, shader, GLSL, 编程, ChatGPT, Claude, DeepSeek, prompt, 制作场景, 场景, 制作可视化, 场景编辑器, 创作者, 投稿, 聊天, 工作室聊天, 提出修改, claude code, 恢复, 版本, grid and scale, frequency range, slope, ctrl+g, undo, reset, fluidwallpapers chat',
  'help.studio.project': '你的项目，以及可查看内部的 FluidEQ 场景。',
  'help.studio.stageName': '舞台',
  'help.studio.stage':
    '随你的音乐播放的场景。双击可全屏。它的操作条可以打开图表的频率范围和斜率，Ctrl+G 显示或隐藏网格。',
  'help.studio.hears':
    '场景接收到的内容：音量、节拍、低音、中音、高音。频谱从 10 Hz 一直到输出的上限，没有测量的地方以斜线标出。',
  'help.studio.tabs':
    '“调整”用来试波形和场景自己的设置，“代码”在你的 AI 保存时显示场景代码，“性能”显示它在这里运行得如何，下方打开的是“它此刻听到的”。',
  'help.studio.chat':
    '用你自己的话请 Claude 修改。每条改动过场景的回复都能把那个版本找回来。',
  'help.studio.signals': '只驱动当前预览的测试信号。',
  'help.studio.size': '在全屏下试看场景。',

  'help.desktop.title': '桌面背景',
  'help.desktop.intro':
    'FluidEQ 在图表、播放器和工作室里绘制场景。桌面背景、3D 壁纸和带文字的场景都在它的配套应用 FluidWallpapers 中，可以放在一台或所有显示器上。',
  'help.desktop.steps':
    '从 fluidwallpapers.com 获取 FluidWallpapers。图表上有场景时，图表“视图”菜单中的“想把场景放到桌面上？”会在那里打开这个场景；“商店”侧栏的底部也能到那里。\n用同一个账户登录 FluidWallpapers：Plus 在那里同样能播放所有场景。\n安装 FluidWallpapers 后，这些按钮会直接打开它。',
  'help.desktop.tip':
    'FluidEQ 和 FluidWallpapers 共用一个 Plus 订阅和一份积分余额：用同一个账户，在两个应用中都有效。',
  'help.desktop.keywords':
    '动态壁纸, 桌面壁纸, 桌面美化, 多屏, 双屏, 副屏, 多显示器, Wallpaper Engine, fluidwallpapers',

  'help.lighting.title': '动态灯效（Beta）',
  'help.lighting.intro':
    '动态灯效通过 Windows Dynamic Lighting 和 Razer Chroma，让你的键盘、鼠标、鼠标垫、耳机和支架随图表上的场景亮起。它目前仍是 Beta 版，请告诉我们你的设备表现如何。',
  'help.lighting.steps':
    '打开“Plus → 动态灯效”并开启它，或按图表上场景旁边的灯效按钮。\n为这个场景选择灯光风格（“场景”“色彩波浪”“频谱”或“节拍涟漪”），并设置它的亮度和“响应频段”。\n点击“你的设备”下的某台设备可单独调整它；“所有设备”则回到调整全部设备。',
  'help.lighting.tip':
    '如果 Windows 把某台设备留给了另一个应用，页面会指出需要更改的设置，并为你打开它。Razer 设备需要运行 Razer Synapse，并允许 Chroma Apps。',
  'help.lighting.keywords':
    'RGB, 雷蛇, 雷云, 幻彩, 动态照明, 光效, 背光, 键盘灯, 氛围灯, 灯光同步, 外设, LED, 罗技, 华硕',
  'help.lighting.switch': '在场景播放时点亮你的设备。',
  'help.lighting.browse': '打开图库选择场景。',
  'help.lighting.previewName': '桌面实时预览',
  'help.lighting.preview': '你自己的桌面，以发送给它的颜色亮起。',
  'help.lighting.devices':
    '找到的所有设备。点击其中一台可单独调整；列表上方的“所有设备”可重新同时调整所有设备。',
  'help.lighting.style':
    '“场景”“色彩波浪”“频谱”或“节拍涟漪”，为每个场景分别保存。',

  'help.online.title': '用在线媒体收听',
  'help.online.intro':
    '在线媒体在 FluidEQ 中播放 YouTube、YouTube Music、Bandcamp、Twitch 和 Suno，布局与媒体库相同：侧栏里是网站和你最近的搜索，页面上方是工具栏。播放的声音像其他应用一样经过你的 EQ；播放和登录由各网站自己负责。',
  'help.online.steps':
    '在侧栏选择一个网站。从工具栏搜索它，或在网站页面上找到内容并播放。\n按一下最近的搜索，即可在当前打开的网站上再次搜索。\n播放时切换到其他标签页：页面会继续播放，窗口底部的栏会跟着它。\n如果希望 FluidEQ 和其他播放器互相暂停而不是同时发声，请开启“同时只播放一处”。',
  'help.online.tip':
    '使用 FluidEQ 引擎时，在线媒体会像其他应用一样经过你的 EQ 和 DSP 机架。使用 Equalizer APO 时，机架仍只作用于媒体库曲目。',
  'help.online.keywords':
    'youtube, youtube music, bandcamp, twitch, suno, 流媒体, 网页, 网站, 浏览器, 在线, 搜索记录, 最近搜索, 退出登录, 配色, 深色页面',
  'help.online.sites':
    '网站列表。旁边的圆点表示正在播放。侧栏上方的图钉可把它收起为图标。',
  'help.online.recent':
    '你之前的搜索。按一下即可在当前网站再次搜索；× 可删除这条记录。',
  'help.online.colours':
    '把网站页面配成 FluidEQ 的颜色，只在你的屏幕上生效。视频、图片和标志不会改变；页面本身是浅色的网站保持原样。',
  'help.online.signOut': '清除播放器保存的所有登录、Cookie 和缓存页面。',
  'help.online.navName': '后退、前进和刷新',
  'help.online.nav': '在网站上打开过的页面之间来回，或重新加载页面。',
  'help.online.search': '搜索当前打开的网站，并把搜索记入“最近的搜索”。',

  'help.library.title': '浏览和整理媒体库',
  'help.library.intro':
    '媒体库把你磁盘上的音乐和视频汇集到一页：侧栏是各个书架，上方的栏用来查找和排列，栏下显示你所在的位置。封面和信息来自文件的标签，可用标签编辑器修正。',
  'help.library.steps':
    '按侧栏底部的“添加文件夹”，选择你的音乐所在的文件夹。页面下方的状态行会显示媒体库何时已是最新。\n选择一个书架：专辑、歌手、流派、歌曲、文件夹（你的文件夹会在它下面以树状展开）、视频或某个播放列表。视频直接在页面中播放，“字幕”标签页负责它的字幕。\n从工具栏搜索，用“详细信息”“网格”或 Cover Flow 显示书架，并用“排序”调整顺序。箭头可在去过的位置之间后退和前进。\n打开专辑、歌手或文件夹即可看到其中的歌曲。歌手的名字无论出现在哪里，按一下都会打开其页面：所有专辑以及参与的每首歌曲。\n要修正标签，请右键点按一首歌、几首歌或一张专辑，选择“编辑标签…”（Ctrl+I）或“自动修正标签…”（Ctrl+Shift+I）。单首歌曲在页面旁打开；专辑、文件夹或所选歌曲以整页打开。\n检查更改后按“保存”。文件在后台写入，角落的卡片提供“撤销”，可恢复原来的标签。\n拖动列标题的边缘，只加宽这一列；列表比页面宽时可以横向滚动，双击边缘就回到适合窗口的表格。在侧栏或播放列表中右键点击一个播放列表，可以播放、加入“接下来播放”、重命名或删除。\n正在播放的歌曲也能立即写入新标签：它会暂停片刻后继续播放。你输入的专辑艺术家会填到没有艺术家的歌曲上，封面菜单可以把专辑显示的任何封面用于所有歌曲。',
  'help.library.tip':
    '即使窗口已最小化，把指针停在 Windows 任务栏上的 FluidEQ 按钮上即可使用上一首、播放和下一首。把音乐拖放到媒体库上即可播放。媒体库需要文件留在原来找到它们的位置：请重新连接驱动器，或重新添加移动过的文件夹。',
  'help.library.keywords':
    '音乐播放器, 本地音乐, 音乐库, 曲库, MP3, FLAC, WAV, AAC, 无损, 歌手页面, 文件夹树, Cover Flow, 网格, 排序, 字幕, 标签, 编辑标签, 标签编辑器, 修正标签, ID3, 重命名文件, 专辑封面, MusicBrainz, 撤销, 导入音乐, 歌单, 播放列表, 新建播放列表, columns, column width, resize columns, right-click, playlist menu, rename playlist, delete playlist',
  'help.library.shelvesName': '书架',
  'help.library.shelves':
    '媒体库里有什么，以及每个书架上的数量。“文件夹”会在下方展开你的文件夹树。',
  'help.library.playlists':
    '你的所有播放列表，也在这里新建；下方是“收藏”和你自己的列表。',
  'help.library.addFolder':
    '添加一个音乐或视频文件夹。下方的“管理文件夹”列出它们，也可移除。',
  'help.library.history': '在打开过的位置之间后退和前进。',
  'help.library.search': '在整个媒体库中查找歌曲、歌手和专辑。',
  'help.library.views': '每个书架都可用“详细信息”“网格”或 Cover Flow 显示。',
  'help.library.sort':
    '按标题、歌手、年份、最近添加、最常播放等为书架排序。箭头可反转顺序。',
  'help.library.upNext':
    '打开或收起右侧面板：正在播放的歌曲、“接下来播放”“详情”和“歌词”。',
  'help.library.album':
    '打开专辑。右键点按可整张播放、加入队列、加入播放列表或编辑标签。',
  'help.library.rescan':
    '显示媒体库是否已是最新。“重新扫描”检查文件夹的变化；旁边的“强制重新扫描”会把每个文件重新读一遍。',
  'help.library.tagsCaption': '自动修正之后，标签编辑器中的一张专辑',
  'help.library.fixAuto':
    '根据文件名、文件夹名、.cue 文件以及多数歌曲一致的信息补全缺失的内容，并把文件夹中的图片作为封面。不会在网上查找任何内容。',
  'help.library.searchWeb':
    '在浏览器中打开 MusicBrainz 上的这张专辑。FluidEQ 不会下载任何内容。',
  'help.library.cover':
    '所有歌曲共用一张封面。按一下可选择、粘贴或搜索图片，也可以把图片拖放上来。',
  'help.library.albumFields':
    '为所有歌曲一次填写的值。改动的内容以彩色显示，被替换的旧值以删除线显示在下方；箭头可恢复旧值。',
  'help.library.findReplace': '在所有标题中查找文字并一次全部替换。',
  'help.library.fileNames':
    '按模式根据标签重命名文件。每个新文件名显示在对应歌曲下方，旧名以删除线显示。',
  'help.library.sheet':
    '像电子表格一样编辑每首歌的编号、标题和歌手。拖动行左侧的手柄后，按“按顺序重新编号”。',
  'help.library.save':
    '写入更改；在此之前磁盘上什么都不会变。“放弃”会丢弃全部更改。',
  'help.library.changesCaption': '更改：按“保存”会写入的内容',
  'help.library.changes':
    '按“保存”会写入的全部内容及数量。编辑器打开时，它显示在“接下来播放”的位置。',
  'help.library.changesAlbum':
    '每首歌都会改变的内容。原本空着、新填入的值为绿色；被替换的值会以删除线显示旧值。',
  'help.library.changesSongs': '每首歌各自的更改，之后是将被重命名的文件。',

  'help.queue.title': '专辑、接下来播放和歌词',
  'help.queue.intro':
    '打开专辑时，歌曲列表显示在封面下方，正在播放的内容不会停止。旁边的右侧面板显示正在播放的歌曲和三个标签页：“接下来播放”、歌曲的“详情”和“歌词”。',
  'help.queue.steps':
    '打开专辑并按“播放”，或按一首歌从那里开始。对同一首歌再按一次会从头播放。\n右键点按歌曲可选择“加入播放队列”“加入收藏”或“加入播放列表”；按住 Ctrl 或 Shift 可选多首。\n在“接下来播放”中，按一首歌立即播放，拖动可调整顺序，指针移上去按 × 可移除。\n开启“继续播放”后，列表播完会继续播放同一流派的歌曲。“给我惊喜”位于“接下来播放”底部和播放栏上，会从媒体库随机播放一首歌，并按它的风格继续。\n“歌词”显示歌曲标签中的歌词，或旁边同名 .lrc、.txt 文件中的歌词。带时间的歌词行会随歌曲逐词点亮。\n没有歌词，或歌词不对？“查找其他歌词”会在浏览器中在线搜索这首歌。导入下载的文件、粘贴歌词，或把文件拖放到标签页上，FluidEQ 会把歌词和歌曲保存在一起。\n在“接下来播放”里右键点击歌曲，可以播放、加星标、在资源管理器中显示或移出。\n歌曲或专辑的菜单还能选择它的声音：预设、已保存的均衡、Smart EQ 或“用 AI 调音”。',
  'help.queue.tip':
    '“在卡拉OK中打开”会用歌曲的歌词在卡拉OK 制作器中生成卡拉OK，可在那里修正时间。在 Windows 上，把音乐文件或文件夹拖放到迷你播放器上，即可加入媒体库并排入队列。有其他语言歌词的歌曲，在“歌词”标签页里也可以选择，所选语言会为这首歌保留。',
  'help.queue.keywords':
    '队列, 接下来播放, 下一首, 随机播放, 重复, 收藏, 播放列表, 继续播放, 自动播放, 给我惊喜, 随机, 正在播放, 歌词, lrc, 同步歌词, 逐字歌词, lrclib, genius, musixmatch, 卡拉OK, 播放顺序',
  'help.queue.recordCaption': '打开的专辑',
  'help.queue.place': '你所在的位置：先是书架，再是专辑。按书架即可回到那里。',
  'help.queue.artist': '打开歌手页面：其所有专辑以及参与的每首歌曲。',
  'help.queue.fix': '在标签编辑器中打开专辑，并已填入修正建议。',
  'help.queue.actionsName': '专辑的按钮',
  'help.queue.actions':
    '“播放”“随机播放”“加入播放队列”“在资源管理器中显示”，以及专辑菜单：收藏、播放列表、编辑标签等。',
  'help.queue.albumSound':
    '这张专辑的声音（已保存的 EQ 或预设），播放其中任何一首歌时都会使用。',
  'help.queue.filter':
    '输入时筛选这张专辑的歌曲。工具栏的搜索则查找整个媒体库。',
  'help.queue.songsName': '歌曲',
  'help.queue.songs':
    '按一首歌即可播放。跳动的条表示正在播放的歌曲，星标表示收藏；右键点按打开它的菜单。',
  'help.queue.paneCaption': '右侧面板，“接下来播放”',
  'help.queue.now': '正在播放的歌曲。按歌手名可打开其页面。',
  'help.queue.tabs':
    '“接下来播放”、歌曲的“详情”（文件、格式和响度）及“歌词”。视频的最后一个标签页是“字幕”。',
  'help.queue.keep': '列表播完后，继续播放同一流派的歌曲，然后是惊喜。',
  'help.queue.rowsName': '接下来播放的内容',
  'help.queue.rows':
    '你正在听的内容的其余部分，以所属专辑为标题。按一首歌立即播放，拖动可调整顺序，指针移上去会出现 ×。',
  'help.queue.picks':
    '你自己添加的歌曲，排在专辑其余部分之后，按添加的顺序排列。',
  'help.queue.surprise':
    '立即从你的媒体库随机播放一首歌，之后继续播放相同风格的音乐。旁边的箭头可返回刚才播放的内容。',
  'help.queue.lyricsCaption': '“歌词”与“查找其他歌词”',
  'help.queue.lyricsLine': '正在唱的歌词行逐词点亮。按任意一行即可从那里播放。',
  'help.queue.sourceName': '歌词来源',
  'help.queue.source':
    '歌曲的标签，或旁边歌词文件的名称。垃圾桶会删除与歌曲一起保存的歌词文件；歌曲文件内部的歌词永远不会被改动。',
  'help.queue.karaoke':
    '用这些歌词在卡拉OK 制作器中开始一首卡拉OK，可在那里修正时间。',
  'help.queue.findOther': '打开右侧所示的查找页面，导入其他歌词。',
  'help.queue.sites':
    '在浏览器中到 LRCLIB（免费、带时间）、Genius 或 Musixmatch 搜索这首歌。FluidEQ 自己不抓取任何歌词。',
  'help.queue.import':
    '把歌词和歌曲保存在一起：下载的文件、粘贴的文字，或拖放到标签页上的文件（.lrc、.srt、.vtt、.ttml、.json、.yaml 或 .txt）。',

  'help.karaoke.title': '用卡拉OK 歌唱',
  'help.karaoke.intro':
    '卡拉OK 把你自己的歌曲放上舞台：随演唱推进的歌词、和弦，以及一条音高条，在歌曲的音符上画出你的声音，并为每一行打分。歌曲像媒体库一样排在旁边的列表里，并通过媒体库的播放器、按你的声音设置播放。',
  'help.karaoke.steps':
    '打开卡拉OK，按歌曲旁的 + 添加文件或整个文件夹：每首歌曲带上它的歌词文件。双击一首歌曲即可开唱。\n使用舞台顶部这一行：音高和和弦分别开关音高条和和弦标签；场景、封面、视频或无决定歌词后面显示什么。选了场景时，旁边会出现场景选择。\n在音高条角落打开麦克风开始唱。每个音符是一个方块，你的声音是穿过它的一条线：唱准是绿色，接近是黄色，跑调是红色。每个音符结束时都会得到评判。\n音高条下方，歌曲的每一行是一排带分数的格子。按下某一行，就会从它前一点重新唱。歌曲结束时，总结会显示满分 10,000 的得分、最难的地方、一条建议，以及每一行与你最佳成绩的对比；查看结果可再次打开。\n在播放栏打开混音设置，可调整音量、旋律提示音、伴奏，以及制作器分离歌曲后的引导人声：原唱的声音垫在音乐下方，想多响就多响。\n全屏时整个窗口都给舞台。静止几秒后，这一行和播放栏会让开：把指针移到上边缘显示页眉，移到下边缘显示播放栏，或用全屏旁的按钮把它们固定。',
  'help.karaoke.tip':
    '只有文字的歌词文件没有音符，音高条上就没有可唱、可评分的内容；UltraStar 文件自带音符，卡拉OK 制作器也能补上。和弦优先取自歌曲自己的文件（歌曲旁的和弦谱或歌词文件里的和弦），没有时再从音乐中推算。麦克风只在这台电脑上分析音量和音高；FluidEQ 从不录音，也不会通过扬声器播放它。卡拉OK 会扣除麦克风的延迟，所以每个音都在你唱的位置评分。有其他语言歌词的歌曲，可以在舞台那一行的“歌词语言”中选择：所选语言成为歌词，原文以小字显示在下方。',
  'help.karaoke.keywords':
    '唱歌, 歌词, 麦克风, 音高, 打分, 评分, 和弦, 引导人声, 全屏, lrc, ultrastar, sing, lyrics, karaoke',
  'help.karaoke.stageCaption': '舞台：歌词、和弦、你的音高与得分',
  'help.karaoke.guides':
    '音高显示音符条，和弦显示和弦标签。两者各自开关；都关掉时舞台只显示歌词。',
  'help.karaoke.background':
    '歌词后面显示什么：场景、歌曲封面、歌曲视频，或什么都不放。歌曲自带封面和视频时才能选择它们。',
  'help.karaoke.maker':
    '在卡拉OK 制作器中打开这首歌，修正它的时间、歌词或音符。',
  'help.karaoke.textSize': '按你唱歌时离屏幕的距离，把歌词放大或缩小。',
  'help.karaoke.micSettings':
    '选择用哪个麦克风、它听到你的音量大小以及麦克风音量。麦克风开着时它会亮起。',
  'help.karaoke.fullScreen':
    '把整个窗口交给舞台；双击舞台也一样。全屏时这里会多出两个按钮，让页眉或播放栏一直显示。',
  'help.karaoke.chords':
    '刚弹过的和弦、正在响的和弦（高亮），以及接下来的两个。',
  'help.karaoke.pitch':
    '要唱的音符是一个个方块，你的声音是穿过它们的线：唱准是绿色，接近是黄色，跑调是红色。拖动它可在歌曲中前后移动，拖动上方的手柄可把它拉高。',
  'help.karaoke.micToggle':
    '开启或关闭麦克风。它在听的时候，旁边会显示你正在唱的音。',
  'help.karaoke.score':
    '每一行是一排格子，每个音符一格，按评判着色，旁边是当前得分和连击。按下某一行可以重唱。',
  'help.karaoke.playlistCaption': '舞台旁的歌曲',
  'help.karaoke.search': '按标题或文件名在列表中查找歌曲。',
  'help.karaoke.add': '添加文件或文件夹、按文件夹分组列表，或清空列表。',
  'help.karaoke.fold':
    '把列表收起，让出空间给舞台。舞台这一行开头的播放列表按钮可把它找回来。',
  'help.karaoke.singingName': '舞台上的歌曲',
  'help.karaoke.singing':
    '正在唱时它会显示跳动的条。单击歌曲选中它，双击开唱；把指针移到某一行上，可以上移、下移或从列表中移除。',
  'help.karaoke.folderName': '文件夹',
  'help.karaoke.folder':
    '列表按文件夹分组时，按下文件夹可收起或展开其中的歌曲。数字是它包含的歌曲数。',
  'help.karaoke.mixCaption': '混音设置，位于窗口底部的播放栏',
  'help.karaoke.volume':
    '电脑的音量，与各标签页播放栏上的推子相同。点它的图标可静音。',
  'help.karaoke.melody': '弹奏歌曲音符的提示音，可跟着唱。它的按钮可开关它。',
  'help.karaoke.backing': '音乐：歌曲本身，或卡拉OK 制作器分离人声后的伴奏。',
  'help.karaoke.vocal': '歌曲分离后垫在伴奏下方的原唱人声。降到零就只剩音乐。',
  'help.karaoke.scene':
    '歌词后面是场景时，它透出多少、模糊多少。卡拉OK 有自己的数值，与图表的分开。',
  'help.karaoke.micCaption': '麦克风设置',
  'help.karaoke.micInput': '你唱歌用的麦克风。',
  'help.karaoke.micOn': '开始或停止收音。是否开启显示在面板右上角。',
  'help.karaoke.micLevel': '麦克风此刻听到你的音量。唱几句，看它跳动。',
  'help.karaoke.micVolume': '麦克风太小声、听不出音高时调大，太大声时调小。',
  'help.karaoke.scoreCaption': '一首歌结束时的总结',
  'help.karaoke.total':
    '满分 10,000 的得分、它的评语，以及与这首歌最佳成绩的对比。',
  'help.karaoke.statsName': '音准 · 节奏 · 音符',
  'help.karaoke.stats':
    '你在音符内唱的时间比例、按时进入的音符数和唱中的音符数，下方列出各种评判的次数。',
  'help.karaoke.hardest':
    '最让你吃力的一行及原因，下方附一条下次可以试试的建议。',
  'help.karaoke.practise': '回到那一行之前一点，再唱一遍。',
  'help.karaoke.again': '从头再唱整首歌。',
  'help.karaoke.map':
    '每一行的评级，以及与你最佳成绩相比变化了多少分。按下某一行即可练习它。',
  'help.karaoke.attempts': '你最近几次唱这首歌的成绩，包括这次和最佳的一次。',

  'help.maker.title': '在卡拉OK 制作器中制作',
  'help.maker.intro':
    '卡拉OK 制作器把一首歌做成可以唱的卡拉OK：歌词、每个词何时唱，以及旋律的音符。它在一个编辑器里打开舞台上的歌曲：顶部是工具，下方是带歌词和音符的歌曲声音，还有一个实时预览，显示舞台将如何呈现它们。',
  'help.maker.steps':
    '在卡拉OK 舞台上按在制作器中打开。按歌词，粘贴歌曲的歌词或载入歌词文件，每行一句，每次重复都写出来。\n按检测时间和旋律，让 FluidEQ 听出每个词何时唱、由哪些音符承载；或按接受并录制时间，在歌曲播放时自己逐行打点。第一次会下载所需的 AI 模型。\n在网格中检查结果：词语排在音符上方的轨道里，音符的画法与舞台相同。拖动词语或音符可移动它，拖动边缘可改变长短。选择音符可框选多个；绘制音符可画出新的音符。\n用网格下方的总览在歌曲中移动，或在网格任意处按住鼠标中键拖动，同时在时间和音高上移动。网格左边缘的音域可缩放和滚动音符。跟随歌词让播放头始终可见，到达边缘时翻页。\n按在播放器中使用即可在舞台上演唱。导出可保存为 FluidEQ 项目、UltraStar TXT、LRC 或增强 LRC；来自媒体库的歌曲还可以用保存到媒体库写回去。',
  'help.maker.editorCaption': '编辑器：歌曲的声音、歌词和音符',
  'help.maker.gridName': '网格',
  'help.maker.grid':
    '上方是歌曲的声音，下面三条轨道是歌词，音高网格上的方块是音符，画法与舞台相同。按住鼠标中键拖动，可在时间和音高上移动。',
  'help.maker.pitchRange':
    '网格在整个音域中所处的高度。拖动两端缩放，拖动中间滚动；双击让它适配音符。',
  'help.maker.overview':
    '整首歌曲，网格中显示的部分用框标出。拖动框可移动，拖动框的边缘可缩放。',
  'help.maker.follow': '播放时让播放头始终可见，到达边缘时翻页。',
  'help.maker.preview':
    '歌曲播放时，歌词在舞台上的样子。A 滑块调整字号；隐藏它可腾出空间。',
  'help.maker.checked':
    '你手动调整过的词数，以及仍保持检测或导入时状态的词数，旁边是歌曲的音符、词语和检查数。',

  'help.maker.lyricsCaption': '歌词，以及每个词何时唱出',
  'help.maker.reference':
    '整首歌的文字，一行一句。粘贴进来或载入文件，FluidEQ 会据此找出时间点。',
  'help.maker.timing':
    '按顺序排列的所有词，并显示已定时的数量。点一个即可调整它。',
  'help.maker.word':
    '所选词从哪里开始、持续多久。移动它的边界会把时间让给或取自旁边的词，整行长度不变。',
  'help.maker.toolsCaption': '修复工具及其所需的 AI 模型',
  'help.maker.separate':
    '把录音分成人声和音乐。之后卡拉OK 可以不带原唱播放，引导人声推子可以把人声垫回去，检测也能把歌词听得更清楚。',
  'help.maker.loadVocals': '使用你已有的纯人声文件，而不在这里做分离。',
  'help.maker.redetectTiming':
    '重新听分离出的人声，为已有的词重新定时。需先分离人声。',
  'help.maker.redetectNotes':
    '重新从分离出的人声中听取旋律，改写歌词下方的音符。需先分离人声。',
  'help.maker.models':
    '每个模型需要什么，以及是否已在这台电脑上。首次使用时会自动下载。',
  'help.maker.idle':
    '模型在两次使用之间是否留在内存中，以及保留多久。释放可腾出内存；保留则下次立即开始。',

  'help.makerBar.caption': '制作器顶部的工具',
  'help.makerBar.import':
    '打开卡拉OK文件或已保存的项目，并保留当前已载入的音频。',
  'help.makerBar.lyrics': '歌词和它们的时间，都在同一个窗口里。',
  'help.makerBar.timing':
    '把词与音符一起移动，适合整首从第一秒起就偏早或偏晚的歌。',
  'help.makerBar.language':
    '歌词用的是哪种语言，以及旁边的第二种，两种都能唱。',
  'help.makerBar.record':
    '播放歌曲，在每行开始和结束时按键。时间由你的按键决定。',
  'help.makerBar.select': '框选音符，一起移动或删除。',
  'help.makerBar.paint': '直接在音高网格上画出旋律。',
  'help.makerBar.repair':
    '把人声与伴奏分离，并重新听取歌词或旋律，附带所需的 AI 模型。',
  'help.makerBar.export':
    '把做好的卡拉OK导出为 FluidEQ 项目、UltraStar TXT、LRC 或增强 LRC。',
  'help.makerBar.apply': '把做好的卡拉OK 交给舞台，并关闭制作器。',
  'help.maker.tip':
    '检测只是起点：播放短片段，对照录音修正词语和音符。先把人声与伴奏分离，检测能把歌词听得更清楚，播放器也会多出引导人声推子。模型第一次需要联网和磁盘空间；请使用你有权处理的音频和歌词。要用另一种语言唱一首歌，请选择“添加语言”，按歌曲的每一行粘贴一行歌词；每一行都会显示音节是否合上音符。“带编号复制”会带着编号复制歌曲的各行，方便在别处翻译；“复制给 AI”会附上一段给聊天 AI 的请求，要求可演唱的翻译。把回答粘贴回来，带编号的各行会自动对齐。',
  'help.maker.keywords':
    '去人声, 人声, 消音, 伴奏, 清唱, 分轨, 人声分离, 提取人声, 歌词同步, 时间, 旋律, 音符, 音高, ultrastar, lrc, 制作卡拉OK, 转录, 制作器',

  'help.share.title': '在电脑之间共享音频',
  'help.share.intro':
    '“共享音频”把同一专用网络中的电脑连成一个群组，每台播放其他电脑的声音：无论你坐在哪台前，都能听到其余的。每台电脑把自己的声音原样直接发给其他电脑，绝不把收到的声音发回去，因此没有回声；你收听的那台电脑会套用自己的 EQ、曲线和 DSP。这与在一台电脑上镜像到第二个设备是不同的功能。',
  'help.share.steps':
    '在一台电脑上打开“共享音频”，按“添加电脑”，然后按“复制代码”。先从低音量开始。\n在另一台电脑上按“添加电脑”，把连接码粘贴到“另一台电脑的连接码”下，然后按“链接”。两台电脑会立即互相播放。用同样的方法链接更多电脑：每台都会加入整个群组，通过另一台加入的电脑会显示为“接收”关闭，直到你把它打开。\n在“整个群组”里，每台电脑都有两个开关：“接收”和“发送”；“共享”会对所有电脑关闭本机的声音。“你的混音”设置“本机”的音量和每台电脑的音量。\n“暂停”、“继续”和“取消链接”在每台电脑的菜单里。不在线的电脑会以“离线”留在列表里，重启、睡眠、网络中断或切换引擎后，群组会自动重新连上。\n在容易卡顿的连接上听音乐时，开启共享旁的 Fluid。它增加少量播放缓冲；更重视低延迟时可关闭。\n已保存的电脑仍离线时，在其 ••• 菜单选择重新连接。它会重试保存的代码而不忘记链接；地址改变时，粘贴对方当前代码。\n通过“共享音频”播放的歌曲会带上那边 Auto EQ 为它播放的声音：歌曲的声音或专辑的声音。只有你没有为这首歌或它的专辑保存自己的声音时，它才会在这里播放；否则播放你的，Auto EQ 会说明。每台电脑的一行会显示发出或收到的是哪个声音。',
  'help.share.tip':
    '连接码授权链接，请保密。使用 FluidEQ 引擎时，这台电脑在共享时会保持 DSP 开启，播放其声音的电脑会套用自己的 DSP。同时播放和发送需要那台电脑使用 Windows；在其他系统上，链接只能单向工作。',
  'help.share.keywords':
    '局域网, 内网, LAN, WiFi, 串流, 音频传输, 声音共享, 远程, 另一台电脑, 两台电脑, 防火墙, 双向, 链接, 取消链接, 暂停, 继续, 恢复, 音量, 群组, 添加电脑, 接收, 发送, 共享, 混音, 离线, 多台电脑',
  'help.share.mix': '本机的音量，以及你听到的每台电脑各自的电平。',
  'help.share.outputName': '输出',
  'help.share.output': '本机播放整个组的声音所用的输出。',
  'help.share.add': '复制本机的代码，或粘贴另一台电脑的代码并点击“链接”。',
  'help.share.shareSwitch':
    '“共享”把本机的声音发送给整个组；旁边的 Fluid 为容易卡顿的连接加一点缓冲。',
  'help.share.switchesName': '接收与发送',
  'help.share.switches':
    '“接收”在这里播放那台电脑的声音；“发送”在那里播放本机的声音。它的 ••• 菜单可暂停、继续、重新连接或解除连接。',
  'help.share.laneName': '正在播放的内容',
  'help.share.lane':
    '那台电脑正在播放的歌曲和到达时的声音，以及两个方向的延迟。',

  'help.trouble.title': '声音不对时怎么办',
  'help.trouble.intro':
    '先查来源与输出，再逐层排除。图表、已保存的预设或已开启的开关，都不能单独证明声音到达了正确的设备。“帮助”菜单还提供音频排障、问题报告和论坛入口。',
  'help.trouble.steps':
    '没有声音：确认正在播放、选中了预期的输出、音量已调高且设备已连接。检查“同时只播放一处”是否暂停了其他来源。\n均衡没有效果：确认左侧栏顶部的电源键已开启，且输出没有显示“已关闭”标记；如有，请按“启用”。如果引擎通知说它没有运行，请按“重启 Windows 音频”。\n一切看起来都对但均衡仍然无效：Windows 可能绕过引擎播放音乐。通知会说明这一点，并提供一键把引擎移到 Windows 会使用的位置；这需要一次权限确认和一秒钟的静音。\n失真或低音过多：保持“自动归一化”开启，减少提升，并逐一旁路各层。如果仍然存在，请使用“报告问题”，并在发送前检查报告。',
  'help.trouble.tip':
    'F1 打开本指南。Esc 先关闭放大的截图，再关闭指南。如果界面太大，按 Ctrl + 0 可重置缩放。操作菜单中的“进程”会显示 FluidEQ 各部分正在做什么。',
  'help.trouble.keywords':
    '没声音, 无声, 没效果, 没有效果, 不起作用, 无效, 异常, 故障, 爆音, 破音, 杂音, 声音卡顿, 断断续续, 削波, 声音小, 声音太小, 声音太大, 重启音频, 快捷键, bug, 报错, 闪退, 崩溃, 没反应, 问题反馈',
  'help.trouble.noticeName': '引擎通知',
  'help.trouble.notice':
    '一旦某个输出有声音，窗口顶部就会在变暗的页面上说明引擎没有作用到哪个输出以及原因。窗口会等你回应；按 Esc 可稍后再处理。',
  'help.trouble.useApo': '改为通过引擎对话框切换到 Equalizer APO。',
  'help.trouble.restart':
    '重启 Windows 音频，通常能让引擎恢复。Windows 会请求权限。',

  'help.forum.title': '在论坛提问',
  'help.forum.intro':
    '论坛把 FluidEQ 的 GitHub Discussions 带进应用：公告、想法、问题，以及大家引以为傲的调音。任何人都可以阅读；发帖使用你的 GitHub 账户，而不是 FluidEQ 账户。',
  'help.forum.steps':
    '打开“帮助 → 论坛”，选择一个版块：“公告”“综合”“想法”“投票”“Q&A”“作品展示”“技巧与窍门”或“支持 FluidEQ”。“你的新消息”汇集上次查看后新来的内容，“议题”列出在 GitHub 上报告的问题。\n搜索论坛，或打开一个话题阅读回复。\n按“使用 GitHub 登录”，在浏览器中完成，然后发布“新话题”或回复。\n“预设”和 Gaming presets 汇集成员分享的内容：那里的帖子会把它的预设或游戏配置显示为卡片。',
  'help.forum.tip':
    '发布的所有内容都会以你的 GitHub 名字在 GitHub 上公开。在 Q&A 中，请把有用的回答标记出来，方便后来的人找到。 各板块的黄色数字表示有你尚未看过的动态的话题数；“问题”统计仍未关闭的问题。离开后，没写完的话题和回复仍会保留。点击帖子中的图片，即可在 FluidEQ 内放大。',
  'help.forum.keywords':
    '社区, 交流, 讨论, 反馈, 功能建议, 求助, 联系开发者, 留言, 帖子, 意见, 问答',
  'help.forum.boardsName': '版块',
  'help.forum.boards':
    '每个版块及其数量。“你的新消息”汇总你上次查看后的新帖，Issues 列出在 GitHub 上报告的问题。',
  'help.forum.textSize': '放大或缩小论坛和本指南的文字。',
  'help.forum.meName': '你的 GitHub 账号',
  'help.forum.me': '你发帖使用的身份。退出后仍可阅读论坛，但不能发帖。',
  'help.forum.newTopic':
    '“新主题”发起讨论；“全部标为已读”清空计数，箭头获取新内容。',
  'help.forum.search': '搜索所有版块的主题和回复。',
  'help.forum.topicsName': '主题',
  'help.forum.topics':
    '最新动态在前，每个都显示版块、状态、回复和投票。打开即可阅读和回复。',
  'help.games.profiles':
    '打开“游戏配置”可按配置、游戏、曲线或效果链搜索。FluidEQ 自带、精选和社区各有位置，每种游戏都有自己的颜色。你保存的配置会显示曲线、游戏滤波器的电平、效果链和“分享”。“用于游戏”会创建新副本。',
  'help.mic.title': '你的麦克风声音',
  'help.mic.intro':
    '“麦克风”标签页给每个麦克风一套自己的人声处理架。FluidEQ Engine 直接在麦克风上运行它，因此 Discord、OBS、游戏或通话听到的都是你调好的声音。需要 FluidEQ Engine。',
  'help.mic.steps':
    '在页眉打开“麦克风”，在顶部选择你的麦克风。如果 FluidEQ 还没在它上面，点击“在这个麦克风上设置”；Windows 会请求一次权限。\n按用途（直播、播客、游戏语音、会议）、按麦克风、为唱歌或为人声效果选择一个麦克风配置。它会为人声设置每一级；改动某一级会把配置标为“已调校”，“重置”可以恢复。\n点击侧栏中的某一级即可打开它。每一级都有自己的开关、随你的声音跳动的电平表和它增加的延迟；关掉的级会从声音中完全移除。\n说话时看图：淡色是麦克风收到的声音，亮色是别人听到的声音，露出的灰色是滤镜去掉的部分。“收听最终效果”会回放给你听；请戴耳机，否则会啸叫。\n“麦克风自带效果”显示麦克风厂商在 FluidEQ 之前给你的声音加了什么。关掉它们可避免对声音清理两次；Windows 会请求权限，重新打开后它们会原样恢复。\n下方的“Windows 里与这支麦克风有关的设置”会显示 Windows 自己对麦克风做的事：它是否是默认麦克风和通话默认麦克风、蓝牙通话模式、增益或驱动的自动增益、“侦听此设备”、正在录音的应用、可以独占它的应用，以及通话时压低其他声音。FluidEQ 只读取这些：影响声音的项会点亮侧栏最后一行，“重新查看”会重新读取，要更改请去 Windows 的声音设置。',
  'help.mic.tip':
    '关掉的级不会改动声音，也不增加延迟；如果“延迟”读数偏高，就关掉不需要的级。在 Equalizer APO 下，“麦克风”标签页没有可运行的地方。',
  'help.mic.keywords':
    '麦克风, 话筒, 人声, 直播, obs, discord, 播客, 通话, 会议, 降噪, 噪声抑制, 噪声门, 门限, 去齿音, 压缩器, 限制器, 混响, 人声效果, 唱歌, usb 麦克风, 耳机麦克风, 自带效果, 默认麦克风, 通话, 蓝牙免提, 通话模式, 麦克风加强, 自动增益, 侦听此设备, 独占模式, 闪避',
  'help.mic.own':
    '麦克风厂商在 FluidEQ 之前给你的声音加的处理，以及 Windows 对麦克风做的事。它的开关每次切换都会请求 Windows 权限。',
  'help.mic.master': '打开或关闭这个麦克风的整套人声处理架。',
  'help.mic.stagesName': '各级',
  'help.mic.stages':
    '按声音经过的顺序排列，每一级都有开关、随声音跳动的电平表和它增加的延迟。点击即可打开。',
  'help.mic.pick':
    '你正在调整的麦克风；每个麦克风都保留自己的声音。下方那一行说明引擎此刻是否正在它上面工作。',
  'help.mic.pictureName': '你的声音',
  'help.mic.picture':
    '淡色是麦克风收到的声音，亮色是别人听到的声音，露出的灰色是滤镜去掉的部分。',
  'help.mic.profile':
    '按用途、按麦克风、为唱歌以及作为人声效果准备好的人声音色。改动会把配置标为“已调校”，“重置”可以恢复。',
  'help.mic.delay': '整套处理架让你的声音延迟多少，以引擎测得的为准。',
  'help.window.camera':
    '给 FluidEQ 的窗口拍一张图并放到剪贴板，可直接粘贴到论坛。',
};

export default help;
