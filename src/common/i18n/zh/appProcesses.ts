/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import type en from '../en/appProcesses';

const appProcesses: Record<keyof typeof en, string> = {
  'app.processes.menu': '进程…',
  'app.processes.eyebrow': '进程',
  'app.processes.hint':
    'Windows 把它们全部显示为应用名称，因为它们是同一个程序。这里显示每个进程实际为 FluidEQ 做什么。',
  'app.processes.hintSplit':
    '拆开是故意的：界面、绘制和声音各自独立运行，忙碌的窗口不会拖慢音乐，某一部分出错也不会把其余部分一起带走。',
  'app.processes.process': '进程',
  'app.processes.pid': 'PID',
  'app.processes.memory': '内存',
  'app.processes.cpu': 'CPU',
  'app.processes.thisWindow': '此窗口',
  'app.processes.unmeasured': '短横线表示该数值尚未被测量。',
  'app.processes.scene':
    '{place}：{name}，每帧 {ms} ms，{fps} fps，以 {drawn} 绘制、按 {shown} 显示',
  'app.processes.sceneRate':
    '{place}：{name}，{fps} fps，以 {drawn} 绘制、按 {shown} 显示',
  'app.processes.place.graph': '图表场景',
  'app.processes.place.studio': '工作室舞台',
  'app.processes.name.window': '界面',
  'app.processes.what.window':
    '你正在看的这个窗口：曲线、媒体库、播放器和所有控件。每个窗口一个进程，因此繁重的重绘不会拖慢声音。场景在其中的独立线程上运行，因此繁重的场景不会卡住控件。',
  'app.processes.name.core': '应用核心',
  'app.processes.what.core':
    '没有窗口的那一部分。保存你的设置，与音频设备和系统均衡器通信，检查更新，并启动此列表中的其他一切。',
  'app.processes.name.engine': '音频引擎 (C++)',
  'app.processes.what.engine':
    'FluidEQ 自己的引擎。解码你播放的内容，并顺带应用均衡器。它是独立的程序，所以 Windows 把它与其余进程分开归类。',
  'app.processes.name.graphics': '图形',
  'app.processes.what.graphics':
    '在显卡上绘制屏幕上的一切：频谱、曲线、每一个动画，以及场景。只要有东西在动它就忙碌；这里不运行任何模型。',
  'app.processes.name.shareCapture': '音频采集',
  'app.processes.what.shareCapture':
    '在均衡器之前采集这台电脑播放的声音，供“共享音频”标签页、第二路输出和智能校正使用。只在其中之一使用时运行。',
  'app.processes.name.sharePlayback': '共享音频播放',
  'app.processes.what.sharePlayback':
    '播放另一个 FluidEQ 共享给这台电脑的声音，并启动音频采集，确保这台电脑发出的声音中绝不会带回那个声音。只在其中之一使用时运行。',
  'app.processes.name.volume': '系统音量',
  'app.processes.what.volume':
    '为 FluidEQ 的音量滑块跟随 Windows 的音量和静音，并在你拖动滑块时设置音量。只在屏幕上有音量滑块时运行。',
  'app.processes.name.games': '游戏检测',
  'app.processes.what.games':
    '告诉 FluidEQ 哪个程序在最前面，让游戏在你切换过去的那一刻就用上它自己的声音。只在某个游戏有自己的声音或“游戏预设”页面打开时运行。',
  'app.processes.name.gameCard': '游戏通知',
  'app.processes.what.gameCard':
    '桌面上的通知：游戏启动时告诉你它的声音已启用，关闭游戏时告诉你音乐的声音已恢复。显示几秒后自动关闭。',
  'app.processes.name.awayCard': '不在眼前时的询问',
  'app.processes.what.awayCard':
    '桌面上的通知：视频或卡拉OK歌曲正在播放而 FluidEQ 不在眼前时，询问是继续播放，还是停止并释放内存。在你回答或让窗口回到眼前之前，它一直显示。',
  'app.processes.name.ornaments': '窗口装饰',
  'app.processes.what.ornaments': '窗口主题挂在窗口外面的彩灯和图片。',
  'app.processes.name.trayMenu': '托盘菜单',
  'app.processes.what.trayMenu':
    '任务栏托盘中 FluidEQ 图标的菜单。指针停在图标上或菜单打开时它才存在，之后就会消失。',
  'app.processes.name.outputs': '输出监视',
  'app.processes.what.outputs':
    '在 Windows 报告有输出设备接入、拔出或更改时收到通知，让 FluidEQ 即使窗口隐藏也会切换到该输出的配置。FluidEQ 运行期间一直运行。',
  'app.processes.name.soundCore': '声音核心',
  'app.processes.what.soundCore':
    '在 FluidEQ 运行期间，无论窗口处于什么状态，都让音频引擎持续应用你的声音；如果 FluidEQ 没有取消声音就结束了，它会取消所有输出上的声音。FluidEQ 运行期间一直运行。',
  'app.processes.name.mediaWatch': '其他应用的媒体',
  'app.processes.what.mediaWatch':
    '读取 Spotify、浏览器或其他播放器正在播放的内容，让播放栏可以显示并控制它。FluidEQ 不再需要时就会关闭。',
  'app.processes.name.models': '卡拉OK模型',
  'app.processes.what.models':
    '为卡拉OK准备歌曲时，把人声从音乐中分离，并跟踪演唱的音高。第一次需要时启动，并单独运行，因此模型出错也不会拖垮应用。',
  'app.processes.name.libraryScan': '媒体库扫描',
  'app.processes.what.libraryScan':
    '媒体库扫描你的音乐文件夹时，读取其中的标签、时长和封面。每次扫描时启动，扫描结束后关闭。',
  'app.processes.name.sound': '浏览器声音',
  'app.processes.what.sound':
    'Chromium 自己的音频，用于“在线媒体”标签页和网页发出的声音。你的音乐不经过它。',
  'app.processes.name.network': '网络',
  'app.processes.what.network':
    '检查更新、封面图片，以及“在线媒体”标签页加载的一切。此列表中的其他进程都不联网。',
  'app.processes.name.devices': '设备列表',
  'app.processes.what.devices':
    '当应用向 Windows 询问有哪些音频设备时由 Chromium 启动；同一个请求也会列出视频设备。它不会打开任何摄像头，也不会录制任何内容。',
  'app.processes.name.page': '网页',
  'app.processes.what.page':
    '在“在线媒体”标签页中打开的网页。它运行在自己的进程里，与界面分开。',
  'app.processes.name.systemEngine': 'FluidEQ 引擎（Windows 音频）',
  'app.processes.what.systemEngine':
    '在 Windows 自己的音频服务中运行的均衡器，作用于你听到的一切声音。Windows 与声卡的音效共用这个服务，因此显示其内存和 CPU，但不计入总计。',
  'app.processes.name.meter': '进程测量器',
  'app.processes.what.meter':
    '以与任务管理器相同的方式测量此列表中的数值，使总计准确无误。只在此列表打开时运行。',
  'app.processes.name.lighting': '动态灯效',
  'app.processes.what.lighting':
    '把场景的颜色传给支持 Windows Dynamic Lighting 的设备。仅在灯效开启或其页面打开时运行。',
  'app.processes.name.helper': '辅助服务',
  'app.processes.what.helper':
    '按需启动的 Chromium 服务。FluidEQ 从不按名称请求它。',
  'app.processes.gpu': 'GPU',
  'app.processes.gpuMemory': 'GPU 内存',
  'app.processes.io': 'I/O',
  'app.processes.memoryHelp':
    '每个进程单独占用的内存，与任务管理器的“内存”列相同。多个进程共享的内存不计入任何一个数值，两边都是如此。',
  'app.processes.cpuHelp':
    '最近两秒内占全部处理器的比例，算法与任务管理器的“详细信息”选项卡相同。',
  'app.processes.gpuHelp':
    '最近两秒内最忙的图形引擎的占用率，与任务管理器的 GPU 列相同。下方是哪个引擎。FluidEQ 被遮住或最小化时不绘制任何内容，所以任务管理器盖在上面时，该列会降到 0%。',
  'app.processes.gpuMemoryHelp': '显卡自身的内存。下方是显卡借用的电脑内存。',
  'app.processes.ioHelp':
    '每秒的全部读写：不仅是文件，也包括 FluidEQ 各进程之间传递工作，例如界面把绘制交给图形进程，这会在双方各算一次。任务管理器“磁盘”列中仅限磁盘的数值，Windows 只提供给以管理员身份运行的程序。',
  'app.processes.megabytes': '{value} MB',
  'app.processes.megabytesPerSecond': '{value} MB/s',
  'app.processes.gpuShared': '共享 +{value} MB',
  'app.processes.started': '也计入此行，由此进程启动：{names}',
  'app.processes.totalLabel': 'FluidEQ 合计',
  'app.processes.totalWhat':
    '上面所有行，但不含与其他程序共用的 Windows 音频服务。FluidEQ 只是为你打开的程序（比如浏览器）不属于 FluidEQ，不会列出。',
  'app.processes.resize': '拖动以调整“{column}”的宽度。双击可恢复原来的宽度。',
  'app.processes.counted': '每个数值统计什么',
  'app.processes.ended': '已结束',
  'app.processes.noScene': '没有正在播放的场景。',
  'app.processes.sharedTag': '不计入合计',
  'app.processes.name.crashReporter': '崩溃报告',
  'app.processes.what.crashReporter':
    'Chromium 的崩溃报告程序。它几乎不占资源地等待，只有在这些进程之一崩溃时才写报告。',
  'app.processes.name.chatRelay': 'Studio 聊天中继（开发）',
  'app.processes.what.chatRelay':
    '在开发版重启时让 Studio 的聊天继续运行。安装版 FluidEQ 没有它。',
  'app.processes.name.studioChat': 'Studio 聊天',
  'app.processes.what.studioChat':
    '为 Studio 聊天工作的你自己的 Claude Code，它为该聊天运行的每个程序都计入此行。',
};

export default appProcesses;
