/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { IShowItem } from '../../../common/themeShow';
import arcade from '../../../../assets/tour31/theme-arcade.jpg';
import bauhaus from '../../../../assets/tour31/theme-bauhaus.jpg';
import cardTable from '../../../../assets/tour31/theme-card-table.jpg';
import mossGarden from '../../../../assets/tour31/theme-moss-garden.jpg';
import snowGlobe from '../../../../assets/tour31/theme-snow-globe.jpg';
import springGarden from '../../../../assets/tour31/theme-spring-garden.jpg';
import synthwave from '../../../../assets/tour31/theme-synthwave.jpg';
import washi from '../../../../assets/tour31/theme-washi.jpg';

export interface IShowDemoTheme extends IShowItem {
  /** The whole window under it, photographed on made-up music. */
  src: string;
  /** What the sweep's edge is lit in. */
  accent: string;
}

/**
 * The themes the show's demo goes through: whole windows of 3.1 under Plus's
 * themes, each named as its own pack names it. One is as unlike the next as
 * they come, so that a change is seen from across the room.
 */
const SHOW_DEMO_THEMES: readonly IShowDemoTheme[] = [
  {
    id: 'synthwave',
    names: {
      en: 'Synthwave',
      es: 'Synthwave',
      de: 'Synthwave',
      fr: 'Synthwave',
      it: 'Synthwave',
      pt: 'Synthwave',
      ru: 'Synthwave',
      ja: 'シンセウェーブ',
      ko: '신스웨이브',
      zh: '合成波',
      'zh-Hant': '合成波',
      hi: 'सिंथवेव',
    },
    src: synthwave,
    accent: '#ff4fa3',
  },
  {
    id: 'washi',
    names: {
      en: 'Washi',
      es: 'Washi',
      de: 'Washi',
      fr: 'Washi',
      it: 'Washi',
      pt: 'Washi',
      ru: 'Васи',
      ja: '和紙',
      ko: '화지',
      zh: '和纸',
      'zh-Hant': '和紙',
      hi: 'वाशी',
    },
    src: washi,
    accent: '#c8372d',
  },
  {
    id: 'snow-globe',
    names: {
      en: 'Snow globe',
      es: 'Bola de nieve',
      de: 'Schneekugel',
      fr: 'Boule à neige',
      it: 'Globo di neve',
      pt: 'Globo de neve',
      ru: 'Снежный шар',
      ja: 'スノードーム',
      ko: '스노 글로브',
      zh: '雪花水晶球',
      'zh-Hant': '雪景水晶球',
      hi: 'स्नो ग्लोब',
    },
    src: snowGlobe,
    accent: '#8fc0ff',
  },
  {
    id: 'card-table',
    names: {
      en: 'Card table',
      es: 'Mesa de juego',
      de: 'Spieltisch',
      fr: 'Table de jeu',
      it: 'Tavolo da gioco',
      pt: 'Mesa de jogo',
      ru: 'Игорный стол',
      ja: 'カードテーブル',
      ko: '카드 테이블',
      zh: '牌桌',
      'zh-Hant': '牌桌',
      hi: 'ताश की मेज़',
    },
    src: cardTable,
    accent: '#e9b84c',
  },
  {
    id: 'spring-garden',
    names: {
      en: 'Spring garden',
      es: 'Jardín de primavera',
      de: 'Frühlingsgarten',
      fr: 'Jardin de printemps',
      it: 'Giardino di primavera',
      pt: 'Jardim de primavera',
      ru: 'Весенний сад',
      ja: '春の庭',
      ko: '봄 정원',
      zh: '春日庭园',
      'zh-Hant': '春日庭園',
      hi: 'वसंत उद्यान',
    },
    src: springGarden,
    accent: '#e0609c',
  },
  {
    id: 'arcade',
    names: {
      en: 'Arcade',
      es: 'Arcade',
      de: 'Spielhalle',
      fr: 'Arcade',
      it: 'Sala giochi',
      pt: 'Fliperama',
      ru: 'Аркада',
      ja: 'ゲームセンター',
      ko: '오락실',
      zh: '街机厅',
      'zh-Hant': '街機廳',
      hi: 'आर्केड',
    },
    src: arcade,
    accent: '#3dffa2',
  },
  {
    id: 'moss-garden',
    names: {
      en: 'Moss garden',
      es: 'Jardín de musgo',
      de: 'Moosgarten',
      fr: 'Jardin de mousse',
      it: 'Giardino di muschio',
      pt: 'Jardim de musgo',
      ru: 'Моховой сад',
      ja: '苔庭',
      ko: '이끼 정원',
      zh: '苔园',
      'zh-Hant': '苔園',
      hi: 'काई का बगीचा',
    },
    src: mossGarden,
    accent: '#8fd35c',
  },
  {
    id: 'bauhaus',
    names: {
      en: 'Bauhaus',
      es: 'Bauhaus',
      de: 'Bauhaus',
      fr: 'Bauhaus',
      it: 'Bauhaus',
      pt: 'Bauhaus',
      ru: 'Баухаус',
      ja: 'バウハウス',
      ko: '바우하우스',
      zh: '包豪斯',
      'zh-Hant': '包浩斯',
      hi: 'बाउहाउस',
    },
    src: bauhaus,
    accent: '#d9362b',
  },
];

export default SHOW_DEMO_THEMES;
