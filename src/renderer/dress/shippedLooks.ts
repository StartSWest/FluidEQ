/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { premiumLookId } from 'common/scenePacks';
import type { TDressItem } from './dressView';
import type { TDressKind } from './wornPlaces';
import windowCathedral from '../../../assets/store/dress/window-cathedral.webp';
import windowGingerbreadHouse from '../../../assets/store/dress/window-gingerbread-house.webp';
import windowJukebox from '../../../assets/store/dress/window-jukebox.webp';
import windowSpringGarden from '../../../assets/store/dress/window-spring-garden.webp';
import windowSynthwave from '../../../assets/store/dress/window-synthwave.webp';
import windowTurntable from '../../../assets/store/dress/window-turntable.webp';
import wornGraphJukebox from '../../../assets/store/dress/worn-graph-jukebox.webp';
import wornGraphKintsugi from '../../../assets/store/dress/worn-graph-kintsugi.webp';
import wornKnobGingerbreadHouse from '../../../assets/store/dress/worn-knob-gingerbread-house.webp';
import wornKnobJukebox from '../../../assets/store/dress/worn-knob-jukebox.webp';
import wornKnobOrrery from '../../../assets/store/dress/worn-knob-orrery.webp';
import wornMeterAccordion from '../../../assets/store/dress/worn-meter-accordion.webp';
import wornMeterCathedral from '../../../assets/store/dress/worn-meter-cathedral.webp';
import wornMeterGingerbreadHouse from '../../../assets/store/dress/worn-meter-gingerbread-house.webp';
import wornSceneHanami from '../../../assets/store/dress/worn-scene-hanami.webp';
import wornSceneNeon from '../../../assets/store/dress/worn-scene-neon.webp';
import wornSkinCathedral from '../../../assets/store/dress/worn-skin-cathedral.webp';
import wornSkinJukebox from '../../../assets/store/dress/worn-skin-jukebox.webp';
import wornSliderCardTable from '../../../assets/store/dress/worn-slider-card-table.webp';
import wornSliderSpringGarden from '../../../assets/store/dress/worn-slider-spring-garden.webp';
import wornWaveJukebox from '../../../assets/store/dress/worn-wave-jukebox.webp';
import wornWaveOrrery from '../../../assets/store/dress/worn-wave-orrery.webp';

/**
 * LOOKS SHOWN WITH NOTHING ASKED OF ANYBODY, as pictures that come with the
 * app: to somebody with no account, for whom the Store is never asked for a
 * thing (Ivan, 2026-12-26: "I dont want them to access server without an
 * account just put some captures"), and in the shelves' own places while the
 * Store has not answered or cannot be reached.
 *
 * Six whole windows, as far from one another as they come, and two or three
 * pieces of each kind, worn (`wornPlaces.ts`). Each piece is called as its
 * theme is: the kind is said under it.
 *
 * Each keeps its look's id, so once somebody signs in on one of them the
 * Store's own listing takes its place.
 */
export interface IShippedLook {
  item: TDressItem;
  kind: TDressKind;
  names: Readonly<Record<string, string>>;
  src: string;
  /** The theme's own colour, light enough for dark words on it. */
  accent?: string;
}

const NAMES = {
  jukebox: {
    en: 'Jukebox',
    es: 'Rocola',
    de: 'Jukebox',
    fr: 'Juke-box',
    it: 'Juke-box',
    pt: 'Jukebox',
    ru: 'Музыкальный автомат',
    ja: 'ジュークボックス',
    ko: '주크박스',
    zh: '点唱机',
    'zh-Hant': '點唱機',
    hi: 'ज्यूकबॉक्स',
  },
  'gingerbread-house': {
    en: 'Gingerbread house',
    es: 'Casa de jengibre',
    de: 'Lebkuchenhaus',
    fr: 'Maison en pain d’épices',
    it: 'Casa di pan di zenzero',
    pt: 'Casa de gengibre',
    ru: 'Пряничный домик',
    ja: 'お菓子の家',
    ko: '진저브레드 하우스',
    zh: '姜饼屋',
    'zh-Hant': '薑餅屋',
    hi: 'जिंजरब्रेड हाउस',
  },
  turntable: {
    en: 'Turntable',
    es: 'Tocadiscos',
    de: 'Plattenspieler',
    fr: 'Platine vinyle',
    it: 'Giradischi',
    pt: 'Toca-discos',
    ru: 'Проигрыватель пластинок',
    ja: 'ターンテーブル',
    ko: '턴테이블',
    zh: '黑胶唱机',
    'zh-Hant': '黑膠唱機',
    hi: 'टर्नटेबल',
  },
  cathedral: {
    en: 'Cathedral',
    es: 'Catedral',
    de: 'Kathedrale',
    fr: 'Cathédrale',
    it: 'Cattedrale',
    pt: 'Catedral',
    ru: 'Собор',
    ja: '大聖堂',
    ko: '대성당',
    zh: '大教堂',
    'zh-Hant': '大教堂',
    hi: 'गिरजाघर',
  },
  synthwave: {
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
  'spring-garden': {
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
  orrery: {
    en: 'Orrery',
    es: 'Planetario de latón',
    de: 'Planetarium',
    fr: 'Planétaire',
    it: 'Planetario',
    pt: 'Planetário de latão',
    ru: 'Планетарий',
    ja: '太陽系儀',
    ko: '태양계의',
    zh: '太阳系仪',
    'zh-Hant': '太陽系儀',
    hi: 'ऑरेरी',
  },
  kintsugi: {
    en: 'Kintsugi',
    es: 'Kintsugi',
    de: 'Kintsugi',
    fr: 'Kintsugi',
    it: 'Kintsugi',
    pt: 'Kintsugi',
    ru: 'Кинцуги',
    ja: '金継ぎ',
    ko: '긴쓰기',
    zh: '金缮',
    'zh-Hant': '金繕',
    hi: 'किंत्सुगी',
  },
  'card-table': {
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
  accordion: {
    en: 'Accordion',
    es: 'Acordeón',
    de: 'Akkordeon',
    fr: 'Accordéon',
    it: 'Fisarmonica',
    pt: 'Acordeão',
    ru: 'Аккордеон',
    ja: 'アコーディオン',
    ko: '아코디언',
    zh: '手风琴',
    'zh-Hant': '手風琴',
    hi: 'अकॉर्डियन',
  },
  'neon-horizon': {
    en: 'Neon Horizon',
    es: 'Horizonte de neón',
    de: 'Neon-Horizont',
    fr: 'Horizon néon',
    it: 'Orizzonte al neon',
    pt: 'Horizonte de néon',
    ru: 'Неоновый горизонт',
    ja: 'ネオンの地平線',
    ko: '네온 호라이즌',
    zh: '霓虹地平线',
    'zh-Hant': '霓虹地平線',
    hi: 'नियॉन क्षितिज',
  },
  hanami: {
    en: 'Hanami',
    es: 'Hanami',
    de: 'Hanami',
    fr: 'Hanami',
    it: 'Hanami',
    pt: 'Hanami',
    ru: 'Ханами',
    ja: '花見',
    ko: '하나미',
    zh: '花见',
    'zh-Hant': '花見',
    hi: 'हनामी',
  },
} as const;

const look = (
  kind: Exclude<TDressKind, 'scene'>,
  id: string,
  name: keyof typeof NAMES,
  src: string,
  accent?: string,
): IShippedLook => ({
  item: { kind: 'look', id },
  kind,
  names: NAMES[name],
  src,
  ...(accent ? { accent } : {}),
});

const scene = (pack: keyof typeof NAMES, src: string): IShippedLook => ({
  item: { kind: 'scene', lookId: premiumLookId(pack) },
  kind: 'scene',
  names: NAMES[pack],
  src,
});

const SHIPPED_LOOKS: readonly IShippedLook[] = [
  look('theme', 'jukebox', 'jukebox', windowJukebox, '#fbb851'),
  look(
    'theme',
    'gingerbread-house',
    'gingerbread-house',
    windowGingerbreadHouse,
    '#e47e8a',
  ),
  look('theme', 'turntable', 'turntable', windowTurntable, '#e7e1d8'),
  look('theme', 'cathedral', 'cathedral', windowCathedral, '#dea247'),
  look('theme', 'synthwave', 'synthwave', windowSynthwave, '#ff5eb3'),
  look(
    'theme',
    'spring-garden',
    'spring-garden',
    windowSpringGarden,
    '#e97ca2',
  ),
  look('graph', 'graph-jukebox', 'jukebox', wornGraphJukebox, '#fbb851'),
  scene('neon-horizon', wornSceneNeon),
  look('graph', 'graph-kintsugi', 'kintsugi', wornGraphKintsugi, '#33e0eb'),
  scene('hanami', wornSceneHanami),
  look(
    'knob',
    'knob-gingerbread-house',
    'gingerbread-house',
    wornKnobGingerbreadHouse,
    '#e47e8a',
  ),
  look('knob', 'knob-orrery', 'orrery', wornKnobOrrery, '#edc773'),
  look('knob', 'knob-jukebox', 'jukebox', wornKnobJukebox, '#fbb851'),
  look(
    'slider',
    'slider-card-table',
    'card-table',
    wornSliderCardTable,
    '#e07f7b',
  ),
  look(
    'slider',
    'slider-spring-garden',
    'spring-garden',
    wornSliderSpringGarden,
    '#e97ca2',
  ),
  look('wave', 'wave-jukebox', 'jukebox', wornWaveJukebox, '#fbb851'),
  look('wave', 'wave-orrery', 'orrery', wornWaveOrrery, '#edc773'),
  look('meter', 'meter-cathedral', 'cathedral', wornMeterCathedral, '#dea247'),
  look('meter', 'meter-accordion', 'accordion', wornMeterAccordion, '#fb7e8d'),
  look(
    'meter',
    'meter-gingerbread-house',
    'gingerbread-house',
    wornMeterGingerbreadHouse,
    '#e47e8a',
  ),
  look('rack', 'skin-cathedral', 'cathedral', wornSkinCathedral, '#dea247'),
  look('rack', 'skin-jukebox', 'jukebox', wornSkinJukebox, '#fbb851'),
];

export default SHIPPED_LOOKS;
