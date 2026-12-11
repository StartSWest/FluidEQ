// 2.7 新功能（`renderer/components/featureTour/release27.tsx`）。
const tour27 = {
  'tour.v27.tune.name': '用 AI 调音',
  'tour.v27.tune.subtitle': '说出声音，听为它做的配置',
  'tour.v27.tune.kicker': 'DSP · 用 AI 调音',
  'tour.v27.tune.title': '说出想要的声音，听一个为它做的配置',
  'tour.v27.tune.lead':
    '在 DSP 页面上说出一首歌、一位艺人、一种流派，或者只说想要怎样的声音。你的歌曲不用播放就能测量，随后套上一份草稿，你可以和之前的声音对比着听。免费，使用你自己的 Claude Code。固定的歌曲在播放器往下播时仍是参考，“当前的输出声音”会调整正在播放的任何内容。',
  'tour.v27.tune.point1':
    '正在播放的草稿与之前的声音：“保留”把它存为你自己的预设，“恢复”重新播放你的声音。',
  'tour.v27.tune.point2':
    '草稿改了什么，逐个频段列出，以及在这首歌上的检查：峰值和相对之前的响度。',
  'tour.v27.tune.point3':
    '聊天里的每个草稿都能从它的卡片重新播放，方便你在它们之间选择。',
  'tour.v27.tune.open': '打开 DSP',
  'tour.v27.tune.ask': '让它听起来像 {song}，但高音别那么刺耳。',
  'tour.v27.tune.reply':
    '草稿已套上，并在这首歌上检查过：150 Hz 以下更温暖，3 kHz 处没那么尖。',
  'tour.v27.tune.why1': '这首歌这里更温暖',
  'tour.v27.tune.why2': '歌曲柔和处少些尖锐',

  'tour.v27.record.name': '每首歌自己的预设',
  'tour.v27.record.subtitle': '跟着歌曲或专辑保存',
  'tour.v27.record.kicker': '媒体库 · 专属预设',
  'tour.v27.record.title': '为一首歌做的预设，就留在这首歌上',
  'tour.v27.record.lead':
    '“用 AI 调音”或 Smart EQ 做好预设后，可以为这首歌或整张专辑保留。播放这些音乐时它就会生效，播完恢复你自己的声音，预设列表也不会变长。',
  'tour.v27.record.point1':
    '为这首歌、这张专辑保留，或存成可用于任何音乐的预设。',
  'tour.v27.record.point2':
    '在这首歌或这张专辑的“选择声音”里，它自己的预设排在最前。',
  'tour.v27.record.point3':
    '它存成音乐旁边的一个小文件，音乐到哪儿它就到哪儿：换电脑或重装都在。',
  'tour.v27.record.open': '打开媒体库',

  'tour.v27.smart.name': 'Smart EQ',
  'tour.v27.smart.subtitle': '一整套预设，不用 AI',
  'tour.v27.smart.kicker': 'DSP · SMART EQ',
  'tour.v27.smart.title': '为你的音乐做一整套预设，不用 AI',
  'tour.v27.smart.lead':
    '在媒体库里右键点一首歌或一张专辑，选择 Smart EQ，或在自动均衡里按“用 Smart EQ 调音”。FluidEQ 会测量音乐，从它的风格出发，按自己的规则设好曲线和滤波器。专辑的预设由它的所有歌曲得出。',
  'tour.v27.smart.point1':
    '看着它成形：测量时，光点聚到图表上，最后合成预设的曲线。',
  'tour.v27.smart.point2': '换风格，或一键微调音色、低音和力度。',
  'tour.v27.smart.point3':
    '每处改动都说明原因。和之前的声音对比，再为歌曲、专辑保留，或存成预设。',
  'tour.v27.smart.open': '打开 DSP',

  'tour.v27.pages.name': '每个页面都有你的均衡',
  'tour.v27.pages.subtitle': '图表、你的均衡、预设和音色',
  'tour.v27.pages.kicker': '每个页面 · 图表',
  'tour.v27.pages.title': '你的均衡，在每个页面',
  'tour.v27.pages.lead':
    '页面下方的图表现在是一张带标签的卡片。移动频段、挑选预设或调音色，都不用离开 DSP、媒体库或其他页面，每个页面都记得自己的标签。',
  'tour.v27.pages.point1': '图表、你的均衡、预设和音色，就在卡片顶部。',
  'tour.v27.pages.point2':
    '所有通往预设的入口都会在 DSP 页打开这个标签：预设列表和滤波器同在一屏。',
  'tour.v27.pages.point3':
    'DSP 开关会关掉整套预设，曲线和滤波器一起，再按一下全部恢复。',
  'tour.v27.pages.open': '打开 DSP',

  'tour.v27.gaming.name': '分享游戏配置',
  'tour.v27.gaming.subtitle': '精选、社区和“分享”菜单',
  'tour.v27.gaming.kicker': '游戏实验室 · 分享',
  'tour.v27.gaming.title': '像预设一样分享游戏配置',
  'tour.v27.gaming.lead':
    '游戏实验室汇集了 FluidEQ 精选的配置和其他成员分享的配置。先在你的游戏里试听，再决定是否保留；你自己的配置可以用链接、论坛帖子或文件分享出去。',
  'tour.v27.gaming.point1':
    '正在你玩的游戏里试听一个配置：“用于”会保留它，“停止试听”让游戏恢复原样。',
  'tour.v27.gaming.point2':
    '精选：FluidEQ 挑选的配置，每个都有自己的曲线、游戏滤镜和适用的游戏。',
  'tour.v27.gaming.point3':
    '你的每个配置都有“分享”：在社区中展示、发布到论坛、复制链接或导出为文件。',
  'tour.v27.gaming.open': '打开游戏实验室',

  'tour.v27.output.name': '输出自带的效果',
  'tour.v27.output.subtitle': '关闭耳机厂商的效果',
  'tour.v27.output.kicker': '输出 · 自带效果',
  'tour.v27.output.title': '你的耳机上只留 FluidEQ，随你选',
  'tour.v27.output.lead':
    '很多耳机和声卡会在 FluidEQ 旁边运行厂商自己的效果。“输出”卡片会列出它们的名称，一个开关就能全部关闭，还会显示 Windows 空间音效的名称。',
  'tour.v27.output.point1':
    '一个开关关闭厂商的效果，只需一次 Windows 授权，并能原样恢复。',
  'tour.v27.output.point2':
    '设备内部或厂商应用里运行的处理也会说明，因为 Windows 的任何开关都管不到那里。',
  'tour.v27.output.point3':
    '此输出上的 Windows 空间音效及其名称，并可直接前往 Windows 的“声音”页面。',
  'tour.v27.output.open': '打开均衡器',

  'tour.v27.mic.name': '麦克风：在 Windows 中',
  'tour.v27.mic.subtitle': 'Windows 如何处理你的麦克风',
  'tour.v27.mic.kicker': '麦克风 · 在 WINDOWS 中',
  'tour.v27.mic.title': '看看 Windows 对你的麦克风做了什么',
  'tour.v27.mic.lead':
    '“麦克风”标签页现在会读取 Windows 自己对麦克风做的事，从驱动里的增益到正在录音的应用，并告诉你需要留意什么。',
  'tour.v27.mic.point1':
    '当 Windows 里有东西影响你的声音时，侧栏最后一行会亮起。',
  'tour.v27.mic.point2':
    'Windows 做的每件事各占一行：通话默认麦克风、增益、正在录音的应用、通话时压低其他声音。',
  'tour.v27.mic.point3':
    '只读取，从不更改：Windows 的声音设置一键可达，“重新查看”会重新读取。',
  'tour.v27.mic.open': '打开“麦克风”',

  'tour.v27.library.name': '媒体库菜单',
  'tour.v27.library.subtitle': '右键菜单和可调宽度的列',
  'tour.v27.library.kicker': '媒体库',
  'tour.v27.library.title': '右键点播放列表，拖动列宽',
  'tour.v27.library.lead':
    '“接下来播放”和每个播放列表都有右键菜单，完整窗口和迷你播放器里都有；列表的每一列都可以调宽或调窄。',
  'tour.v27.library.point1':
    '播放列表的菜单：播放、加入“接下来播放”、重命名或删除。',
  'tour.v27.library.point2':
    '拖动列标题的边缘，只有这一列会变宽；需要时表格可以横向滚动。',
  'tour.v27.library.point3':
    '“接下来播放”里的歌曲也有菜单：播放、加星标、在资源管理器中显示或移出。',
  'tour.v27.library.open': '打开媒体库',

  'tour.v27.more.name': '还有更多',
  'tour.v27.more.subtitle': '2.7 的其他一切',
  'tour.v27.more.title': '其他所有新功能',

  'tour.v27.also': '2.7 的其他新功能',
  'tour.v27.also.presetVolume':
    '切换预设会直接落在它自己的音量上：开启自动归一化时，音量只动一次，就到该在的位置。',
  'tour.v27.also.ownAi':
    '“用 AI 调音”里的“使用你自己的 AI”，让任何支持 MCP 的助手都能用上它的工具。',
  'tour.v27.also.screen':
    '在笔记本或较小的屏幕上，FluidEQ 能显示更多内容，文字依然一样大。',
  'tour.v27.also.songEnd':
    '一首歌结束后总会接着播下一首，交叉淡化也不再跳过专辑里的每第二首。',
  'tour.v27.also.surprise':
    '“给我惊喜”旁的箭头会带你回到刚才的列表，同一首歌、同一秒。',
  'tour.v27.also.camera':
    '窗口顶部的相机会给 FluidEQ 拍张照，可直接粘贴到论坛。',
  'tour.v27.also.curve':
    '统一的“曲线”滤镜：预设或游戏的音色在 DSP 页面和游戏实验室里都有自己的卡片，随时可以重新塑形。',
  'tour.v27.also.denoise':
    '降噪会去掉每个配置承诺去掉的嘶声，咔嗒声修复也不再自己制造咔嗒声。',
  'tour.v27.also.normalizer':
    '当歌曲借用自己的效果链时，标准化、交叉淡化和母带保持开启。',
  'tour.v27.also.library':
    '媒体库会回到你离开时的位置，正在播放的歌曲能立即写入新标签，进度条也不再卡住。',
  'tour.v27.also.shareSound':
    '通过“共享音频”播放的歌曲会带上它的声音；如果你有自己的，就播放你的，Auto EQ 会说明播放的是谁的。',
  'tour.v27.also.presetKept':
    '在歌曲的声音借用某个预设时编辑它，下一首歌要求同一预设时会继续播放你编辑后的版本。',

  'tour.v27.grid.name': '贴合网格的图表场景',
  'tour.v27.grid.subtitle': '每个频率都在它的线上',
  'tour.v27.grid.kicker': '场景 · 网格',
  'tour.v27.grid.title': '为你的音乐而做的可视化，立在均衡器网格上',
  'tour.v27.grid.lead':
    '场景现在侧重为你的音乐做可视化：波形、频谱、柱条和线条，每个频率都在它的网格线上，每个电平都在 dB 刻度上。发布前会先检查这一点。',
  'tour.v27.grid.point1': '图表上的场景，每个频率都落在图表为它画的那条线上。',
  'tour.v27.grid.point2':
    '网格与刻度：八个音和三个电平，各自标在场景画出它的位置。',
  'tour.v27.grid.point3': '检查发现的问题，用你的语言说明，之后场景才能发布。',
  'tour.v27.grid.open': '打开“场景”',

  'tour.v27.ideas.name': '看得见的点子',
  'tour.v27.ideas.subtitle': '四种频谱，在聊天里动起来',
  'tour.v27.ideas.kicker': '工作室 · 点子',
  'tour.v27.ideas.title': '先看它动起来，再决定',
  'tour.v27.ideas.lead':
    '向工作室的聊天要点子，它会给出四种频谱，各有各的材质和颜色。指向其中一个，它就随你的音乐动起来。做出来、再来几个类似的，或把两个混在一起。',
  'tour.v27.ideas.point1': '聊天里画出四个点子，没有一个和你已有的场景雷同。',
  'tour.v27.ideas.point2':
    '问得宽泛时，它会先问你想往哪个方向走，答案点一下就好。',
  'tour.v27.ideas.point3':
    '输入框的 + 里：图片、点子，或给这条消息用的技能，比如 LED 电平表、玻璃或每个节拍。',
  'tour.v27.ideas.open': '打开“场景”',
  'tour.v27.ideas.question': '它应该是什么样子？',

  'tour.v27.favourites.name': '收藏',
  'tour.v27.favourites.subtitle': '每个样式和场景都有星标',
  'tour.v27.favourites.kicker': '场景 · 外观',
  'tour.v27.favourites.title': '把喜爱的外观放进“收藏”',
  'tour.v27.favourites.lead':
    '外观选择器里的每个样式和场景，包括你自己的，都有一颗星。加星后，它就在“收藏”里等你，只保存在这台电脑上。',
  'tour.v27.favourites.point1': '“全部”下方的“收藏”汇集所有加了星的外观。',
  'tour.v27.favourites.point2': '外观的星标，加星后一直亮着。',
  'tour.v27.favourites.point3':
    '“新增和更新”现在用闪光图标，星标只代表一种意思。',
  'tour.v27.favourites.open': '打开图表',

  'tour.v27.studio.name': '更简单的工作室',
  'tour.v27.studio.subtitle': '为图表场景而生',
  'tour.v27.studio.kicker': '工作室',
  'tour.v27.studio.title': '更简单的工作室，为图表而生',
  'tour.v27.studio.lead':
    '编辑模式已移除：AI、“代码”标签和“调整”负责一切。工作室的 AI 专做为你的音乐服务的可视化，你要什么它仍然都会做。',
  'tour.v27.studio.point1': '你的项目，以及当前在其中的位置：“3 / 23”。',
  'tour.v27.studio.point2':
    '舞台的操作条，刻度从这里打开；Ctrl+G 显示或隐藏舞台的网格。',
  'tour.v27.studio.point3':
    '图表的频率范围和斜率，与图表“视图”菜单是同一个设置。',
  'tour.v27.studio.open': '打开“场景”',

  'tour.v27.alsoScenes': '2.7 的其他新功能',
  'tour.v27.alsoScenes.city':
    'Neon City 又是一座完整的城市，从一边到另一边，每座楼都随自己的频段在 dB 刻度上起落。',
  'tour.v27.alsoScenes.colours':
    '在工作室做的波形或柱状场景，可以选择颜色的走向：从低音到高音、从下到上，或从轻到响。',
  'tour.v27.alsoScenes.projects':
    '最近编辑的项目排在工作室列表最前，各带图片；新项目也可以从空白开始。',
  'tour.v27.alsoScenes.slope':
    '场景能听到图表绘制的完整频谱，从 10 Hz 直到输出的上限，还有它的斜率：“视图”菜单中的“分析器斜率”会倾斜每个场景听到的频谱。',
  'tour.v27.alsoScenes.edges':
    '图表场景会延伸到 20 Hz 和 20 kHz 之外的图表边缘，打开斜率时也保持在线上；空的工作室聊天会推荐音频可视化作为起点。',
  'tour.v27.alsoScenes.editor':
    '样式编辑器只显示样式用到的设置，声谱图也能使用纹理和图片。',
  'tour.v27.alsoScenes.undo':
    '在“调整”里刚点过“重置”时，“撤销”能放回原来的内容，包括 AI 做的修改。',
  'tour.v27.alsoScenes.wallpapers':
    '桌面背景、3D 壁纸和带文字的场景现在都在 FluidWallpapers 这个新应用里：“想把场景放到桌面上？”会在那里打开这个场景。',
  'tour.v27.alsoScenes.plus':
    '同一个 Plus 订阅和同一份积分余额在 FluidEQ 和 FluidWallpapers 中都可使用。',
} as const;

export default tour27;
