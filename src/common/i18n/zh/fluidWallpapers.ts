/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const fluidWallpapers = {
  'fluidWallpapers.open': '打开 FluidWallpapers',
  'fluidWallpapers.get': '获取 FluidWallpapers',
  'fluidWallpapers.menu.ask': '想把场景放到桌面上？',
  'fluidWallpapers.card.title': '壁纸在 FluidWallpapers 里',
  'fluidWallpapers.card.line':
    '把场景放到桌面上，每块显示器都行。同一个 Plus，同一个账户。',
  'fluidWallpapers.moved.title': '桌面背景已移到 FluidWallpapers',
  'fluidWallpapers.moved.line':
    'FluidEQ 现在只在图表、播放器和工作室中绘制场景，所以你的桌面已恢复为 Windows 背景。FluidWallpapers 可以用同一个账户和同一个 Plus 把场景重新放回桌面。',
  'fluidWallpapers.moved.notNow': '以后再说',
} satisfies Partial<Dictionary>;

export default fluidWallpapers;
