/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

/** The Look Designer, the support panel, the creature and its game. */
import { Dictionary } from '../en';

const look: Partial<Dictionary> = {
  'look.textureStyle': '纹理',
  'look.texture.none': '无',
  'look.texture.hatch': '斜纹',
  'look.texture.crosshatch': '交叉斜纹',
  'look.texture.rules': '横线',
  'look.texture.pinstripe': '细竖纹',
  'look.texture.dots': '圆点',
  'look.texture.grid': '网格',
  'look.texture.weave': '编织',
  'look.texture.scales': '鱼鳞',
  'look.texture.chevron': '人字纹',
  'look.texture.static': '颗粒',
  'look.texture.bricks': '砖墙',
  'look.texture.honeycomb': '蜂巢',
  'look.texture.waves': '波浪',
  'look.texture.speakers': '扬声器',
  'look.texture.image': '图片',
  'look.texture.replace': '更换图片',
  'look.texture.fit': '适应',
  'look.texture.fit.cover': '整张图片',
  'look.texture.fit.tile': '平铺',
  'look.texture.tileSize': '平铺大小',
  'look.texture.motion': '随音乐而动',
  'look.texture.motionHint':
    '随音乐渐强和每个节拍轻轻流动。减少动态效果时保持静止。',
  'look.texture.tooBig': '这张图片太大，无法保存。请换一张小一些的。',
  'look.texture.unreadable': '无法将该文件读取为图片。',
  'look.channels': '声道',
  'look.channels.joined': '合并',
  'look.channels.split': '左右分开',
  'look.edit': '编辑外观',
  'look.close': '关闭外观编辑器',
  'look.closeHint': '关闭且不保存（Esc）',
  'look.pickForm': '请从上方选择形状，或按空格键。',
  'look.colourBy': '着色依据',
  'look.palette.cycle': '配色',
  'look.palette.needsSecond':
    '在菜单的“色调”中选择第二种颜色，即可按频率、电平或热度着色',
  'look.palette.flat': '纯色',
  'look.palette.flatHint': '整个图形使用一种颜色',
  'look.palette.frequency': '频率',
  'look.palette.frequencyHint': '颜色沿坐标轴变化，显示每个条柱所在的频段。',
  'look.palette.level': '电平',
  'look.palette.levelHint': '颜色沿坐标轴向上变化，显示每个条柱的响度。',
  'look.palette.heat': '热度',
  'look.palette.heatHint': '颜色随音量变化，从第一种颜色到最后一种。',
  'look.palette.auto': '自动',
  'look.palette.autoHint':
    '每种形态使用自己的配色：道路按音量着色，条形按位置着色。',
  'look.colours': '颜色',
  'look.coloursFollowWindow':
    '跟随窗口的颜色。更改其中一种，即成为此样式自己的颜色。',
  'look.colourValue': '颜色 {number}：{colour}',
  'look.removeColour': '移除颜色 {number}',
  'look.custom': '自定义',
  'look.customColour': '选择其他颜色',
  'look.gradients': '渐变',
  'look.windowColours': '窗口的颜色',
  'look.gradientHint': '点击色条可添加颜色，拖动颜色可移动它。',
  'look.gradientFull': '一个渐变最多可有 {count} 种颜色。',
  'look.axis.bass': '低音',
  'look.axis.treble': '高音',
  'look.axis.quiet': '轻',
  'look.axis.loud': '响',
  'look.pieces': '分段',
  'look.gap': '间隔',
  'look.attack': '起音',
  'look.release': '释放',
  'look.releaseHint': '峰值在回落前保持的时间',
  'look.drawnAs': '绘制方式',
  'look.filled': '填充',
  'look.stroked': '描边',
  'look.fill': '填充度',
  'look.weight': '粗细',
  'look.glow': '辉光',
  'look.off': '关闭',
  'look.glowHint': '图形随节拍扩张和变亮的强度。',
  'look.rainbowBorder': '多彩边框',
  'look.rainbowBorderHint': '用在窗口的各个颜色间流转的颜色环绕图表。',
  'look.borderWeight': '边框粗细',
  'look.litPeaks': '峰值高亮',
  'look.name': '名称',
  'look.resetAll': '重置所有设置',
  'look.resetAllHint': '恢复此形状的默认设置',
  'look.export': '将此外观导出到文件',
  'look.exportHint': '将此外观保存为可分享的文件',
  'look.import': '从文件导入外观',
  'look.delete': '删除此外观',
  'look.save': '保存',
  'look.saveHint': '将这些更改保存到此外观',
  'look.saveCopy': '另存为副本',
  'look.saveCopyHint': '将这些更改保存为您自己的外观',
  'look.copyName': '副本名称',
  'look.restore': '恢复原样',
  'look.restoreHint': '将此样式完全恢复为 FluidEQ 自带的样子',
  'look.full': '列表已满 — 请删除一个外观以腾出空间',
  'look.error.emptyFile': '该文件中未找到外观。',
  'look.error.readFile': 'FluidEQ 无法读取该外观文件。',
  'look.meter.bar': '条形',
  'look.meter.segments': '分段',
  'look.meter.leds': 'LED',
  'look.meter.fluid': '流体',
  'look.meter.mercury': '水银',
  'look.meter.needle': '指针',
  'look.meter.pulse': '脉冲',
  'look.meter.stack': '堆叠',
  'look.meter.flow': '流动',
  'look.meter.center': '居中',
  'look.meter.off': '关闭',
  'share.save': '保存卡片',
  'share.copyCard': '复制卡片',
  'share.post.x':
    '{name} 是免费开源的全系统均衡器，支持 Windows、macOS 和 Linux。一个输出只需调一次，上面的所有应用都会跟随。',
  'share.post.linkedin':
    '{name} 是免费开源的全系统均衡器，支持 Windows、macOS 和 Linux。每项设置都属于创建它的输出，所以正确的调音会自动跟随正确的设备，无需手动切换：为你的耳机型号发布的测量数据、精选的声音曲线，以及记住每首歌声音的 Auto EQ，全部绘制在实时响应之上。',
  'share.post.facebook':
    '如果你的耳机在一半的应用里听起来不对，这个能一次解决。{name} 是免费开源的全系统均衡器，支持 Windows、macOS 和 Linux。每个输出只需调一次，带有针对你耳机型号的校正、声音曲线和记住每首歌声音的 Auto EQ，它会自动跟随那个设备。',
  'share.post.copy':
    '{name} 是免费开源的全系统均衡器，支持 Windows、macOS 和 Linux。每个输出只需调一次，带有耳机校正、声音曲线和记住每首歌声音的 Auto EQ，正确的调音会自动跟随正确的设备。',
  'share.cardCopied': '已复制 — 直接粘贴',
  'share.copyText': '复制文字',
  'share.copied': '已复制',
  'share.linkOnly': '只会分享链接，文字请自行粘贴',
  'support.close': '关闭',
  'support.coffee': '请我喝杯咖啡',
  'support.github': '在 GitHub 上赞助',
  'support.coffee.hint':
    '一次性的小费，不需要注册账号。点击可在浏览器中打开，也可以用手机扫码。',
  'support.pet.title': '支持这份工作',
  'support.pet.thanks': '感谢你支持 FluidEQ',
  'support.qr.coffee': 'Buy me a coffee 页面的二维码',
};

export default look;
