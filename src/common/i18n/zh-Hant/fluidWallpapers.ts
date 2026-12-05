/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const fluidWallpapers = {
  'fluidWallpapers.open': '開啟 FluidWallpapers',
  'fluidWallpapers.get': '取得 FluidWallpapers',
  'fluidWallpapers.menu.ask': '想把場景放到桌面上？',
  'fluidWallpapers.card.title': '桌布在 FluidWallpapers 裡',
  'fluidWallpapers.card.line':
    '把場景放到桌面上，每個螢幕都行。同一個 Plus，同一個帳戶。',
  'fluidWallpapers.moved.title': '桌面背景已移到 FluidWallpapers',
  'fluidWallpapers.moved.line':
    'FluidEQ 現在只在圖表、播放器和工作室中繪製場景，所以您的桌面已恢復為 Windows 背景。FluidWallpapers 可以用同一個帳戶和同一個 Plus 把場景重新放回桌面。',
  'fluidWallpapers.moved.notNow': '以後再說',
} satisfies Partial<Dictionary>;

export default fluidWallpapers;
