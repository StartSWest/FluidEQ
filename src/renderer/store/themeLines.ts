/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { TranslationKey } from 'common/i18n/en';

/**
 * The line each window theme has of its own, by the look's id (Ivan,
 * 2026-12-22, of a theme's page: "put something better in the description,
 * something cooler"). The Store's listing carries a look's name and pictures
 * and no words, so they are the app's: a theme newer than the app has none
 * and says what every theme is.
 */
const THEME_LINE: Readonly<Partial<Record<string, TranslationKey>>> = {
  arcade: 'themeLine.arcade',
  bauhaus: 'themeLine.bauhaus',
  'blued-steel': 'themeLine.blued-steel',
  blueprint: 'themeLine.blueprint',
  'brushed-aluminium': 'themeLine.brushed-aluminium',
  'brushed-copper': 'themeLine.brushed-copper',
  'carbon-racing': 'themeLine.carbon-racing',
  'card-table': 'themeLine.card-table',
  cathedral: 'themeLine.cathedral',
  christmas: 'themeLine.christmas',
  chronograph: 'themeLine.chronograph',
  'concrete-studio': 'themeLine.concrete-studio',
  'contour-map': 'themeLine.contour-map',
  'cork-board': 'themeLine.cork-board',
  'damascus-forge': 'themeLine.damascus-forge',
  'deep-sea-theme': 'themeLine.deep-sea-theme',
  'deep-space': 'themeLine.deep-space',
  denim: 'themeLine.denim',
  herringbone: 'themeLine.herringbone',
  hoarfrost: 'themeLine.hoarfrost',
  honeycomb: 'themeLine.honeycomb',
  'jade-temple': 'themeLine.jade-temple',
  'lapis-gold': 'themeLine.lapis-gold',
  'marble-gold': 'themeLine.marble-gold',
  'moss-garden': 'themeLine.moss-garden',
  'nero-marble': 'themeLine.nero-marble',
  'night-glass': 'themeLine.night-glass',
  obsidian: 'themeLine.obsidian',
  'paper-studio': 'themeLine.paper-studio',
  'porcelain-theme': 'themeLine.porcelain-theme',
  'saddle-leather': 'themeLine.saddle-leather',
  sandstone: 'themeLine.sandstone',
  'slate-studio': 'themeLine.slate-studio',
  'spring-garden': 'themeLine.spring-garden',
  synthwave: 'themeLine.synthwave',
  'tatami-room': 'themeLine.tatami-room',
  terrazzo: 'themeLine.terrazzo',
  vellum: 'themeLine.vellum',
  'velvet-lounge': 'themeLine.velvet-lounge',
  'walnut-study': 'themeLine.walnut-study',
  'walnut-workshop': 'themeLine.walnut-workshop',
  washi: 'themeLine.washi',
};

export default THEME_LINE;
