/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** The Store's looks; see `../en/lookStore.ts`. */
const lookStore = {
  'lookStore.place.featured': '精选',
  'lookStore.place.featured.blurb': '商店新品',
  'lookStore.place.scenes': '场景',
  'lookStore.place.graphs':
    '图表样式',
  'lookStore.place.graphs.blurb':
    '图表的绘制样式',
  'lookStore.place.knobs':
    '旋钮',
  'lookStore.place.knobs.blurb':
    '用于均衡器、功放和 DSP 的旋钮',
  'lookStore.place.sliders':
    '滑块',
  'lookStore.place.sliders.blurb':
    '每个滑块的手柄',
  'lookStore.place.rack': 'DSP 皮肤',
  'lookStore.place.rack.blurb': '每张 DSP 卡片的边框和材质',
  'lookStore.place.theme': '窗口主题',
  'lookStore.place.theme.blurb': '一次换掉整个窗口',
  'lookStore.place.yours': '你的',
  'lookStore.place.yours.blurb': '你的外观，在每台电脑上',
  'lookStore.kind.rack': 'DSP 皮肤',
  'lookStore.kind.theme': '窗口主题',
  'lookStore.kind.newer':
    '更新的外观',
  'lookStore.newer.chip':
    '需要更新的 FluidEQ',
  'lookStore.newer.note':
    '这个外观要用更新的 FluidEQ 才能显示。更新应用后即可换上；它仍然归你。',
  'lookStore.brings':
    '包含内容',
  'lookStore.part.colours':
    '窗口颜色',
  'lookStore.part.surfaces': '窗口纹理',
  'lookStore.part.rack':
    'DSP 皮肤',
  'lookStore.part.knob':
    '旋钮',
  'lookStore.part.slider':
    '滑块',
  'lookStore.featured.title': '精选',
  'lookStore.featured.lead': 'FluidEQ 的新外观',
  'lookStore.graphs.lead':
    '随音乐变化的图表样式',
  'lookStore.knobs.lead':
    '用于旋钮均衡器、功放和每张 DSP 卡片的旋钮',
  'lookStore.sliders.lead':
    '用于均衡器滑块和其他所有滑块的手柄',
  'lookStore.rack.lead': 'DSP 页面上每张旋钮卡片的边框和材质',
  'lookStore.theme.lead': '颜色、DSP 皮肤和控件，一起穿上',
  'lookStore.owned': '永久归你',
  'lookStore.open': '查看 {name}',
  'lookStore.coming.title': '外观即将到来',
  'lookStore.coming.body':
    '商店一开放，这个货架就会摆满。场景现在就有。',
  'lookStore.coming.scenes': '查看场景',
  'lookStore.failed': '无法连接商店。请检查网络后重试。',
  'lookStore.retry': '重试',
  'lookStore.page.back': '返回',
  'lookStore.page.photos':
    'FluidEQ 自己的窗口穿上它的图片。外观在归你之后才会来到你的电脑。',
  'lookStore.page.photo': '图片 {number}/{count}',
  'lookStore.page.buy': '购买 · {credits}',
  'lookStore.page.wear': '换上',
  'lookStore.page.worn': '正在使用',
  'lookStore.page.takeOff': '取下',
  'lookStore.page.downloading': '正在下载到这台电脑…',
  'lookStore.page.offSale': '已停售。你的仍然是你的。',
  'lookStore.buy.title': '购买 {name}',
  'lookStore.buy.lead': 'FluidEQ 的外观，在你登录的每台电脑上永久归你。',
  'lookStore.buy.keep': '永久归你，在每台电脑上',
  'lookStore.buy.notPlus': '这不是 Plus：买一次，就是你的。',
  'lookStore.buy.use': '购买 · {credits}',
  'lookStore.buy.buying': '正在购买…',
  'lookStore.buy.priceChanged': '价格刚刚变了。购买前请再看一眼。',
  'lookStore.buy.gone': '这个外观已停售。',
  'lookStore.yours.title': '你的',
  'lookStore.yours.lead': '你拥有的每个外观，在你登录的每台电脑上都可用',
  'lookStore.yours.none': '你获得的外观会显示在这里。',
  'lookStore.scenes.create': '创建场景',
  'lookStore.scenes.createHint': '在 Studio 中创建你自己的场景',
};

export default lookStore;
