/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { TranslationKey } from '../../../common/i18n';
import type { TLookPackKind } from '../../../common/lookPack';
import hanami from '../../../../assets/plus/hanami.jpg';
import hyperdrive from '../../../../assets/plus/hyperdrive.jpg';
import jellyfish from '../../../../assets/plus/jellyfish.jpg';
import lanternLake from '../../../../assets/plus/lantern-lake.jpg';
import nebulaHeart from '../../../../assets/plus/nebula-heart.jpg';
import neonHorizon from '../../../../assets/plus/neon-horizon.jpg';
import prismBloom from '../../../../assets/plus/prism-bloom.jpg';
import reefLight from '../../../../assets/plus/reef-light.jpg';
import stainedGlass from '../../../../assets/plus/wall/graph-stained-glass.jpg';
import honeyGraph from '../../../../assets/plus/wall/graph-honeycomb.jpg';
import chipHandle from '../../../../assets/plus/wall/handle-card-table.jpg';
import chipKnob from '../../../../assets/plus/wall/knob-card-table.jpg';
import tatamiKnob from '../../../../assets/plus/wall/knob-tatami-room.jpg';
import bauhausMeter from '../../../../assets/plus/wall/meter-bauhaus.jpg';
import chipMeter from '../../../../assets/plus/wall/meter-card-table.jpg';
import bauhaus from '../../../../assets/plus/wall/theme-bauhaus.jpg';
import cardTable from '../../../../assets/plus/wall/theme-card-table.jpg';
import cathedral from '../../../../assets/plus/wall/theme-cathedral.jpg';
import honeycomb from '../../../../assets/plus/wall/theme-honeycomb.jpg';
import jadeTemple from '../../../../assets/plus/wall/theme-jade-temple.jpg';
import synthwave from '../../../../assets/plus/wall/theme-synthwave.jpg';
import walnutStudy from '../../../../assets/plus/wall/theme-walnut-study.jpg';
import washi from '../../../../assets/plus/wall/theme-washi.jpg';
import arcadeWave from '../../../../assets/plus/wall/wave-arcade.jpg';
import jadeHandle from '../../../../assets/store/handle-jade.jpg';
import chronograph from '../../../../assets/store/knob-chrono.jpg';

/**
 * WHAT THE GET PLUS PAGE'S WALL SHOWS, all of it pictures the app ships:
 * never fetched, so the page is whole offline and from its first frame.
 *
 * The scenes are FluidEQ's own as they play today, each drawn by its scene
 * engine on the GPU at full screen under the Studio's test music, at the
 * first kick after its warm-up (Ivan, 2026-12-16: "take pic of real scenes
 * and put there neon horizon and others too"). The themes are the EQ
 * page of the app's real window wearing them, and the pieces the Store's own pictures.
 */
export interface IWallScene {
  id: string;
  kind: 'scene';
  picture: string;
  /** Said on the large place; a small one shows only the picture. */
  name?: TranslationKey;
}

export interface IWallTheme {
  id: string;
  kind: 'theme';
  picture: string;
  names: Record<string, string>;
}

/** A piece the Store sells by itself, drawn by its card's own face. */
export interface IWallPiece {
  id: string;
  kind: Exclude<TLookPackKind, 'theme'>;
  picture: string;
  width: number;
  height: number;
}

const scene = (
  id: string,
  picture: string,
  name?: TranslationKey,
): IWallScene => ({ id, kind: 'scene', picture, name });

const NEON = scene(
  'neon-horizon',
  neonHorizon,
  'plus.welcome.scene.neonHorizon',
);
const NEBULA = scene(
  'nebula-heart',
  nebulaHeart,
  'plus.welcome.scene.nebulaHeart',
);
const REEF = scene('reef-light', reefLight, 'plus.welcome.scene.reefLight');
const HYPERDRIVE = scene(
  'hyperdrive',
  hyperdrive,
  'plus.welcome.scene.hyperdrive',
);
const LANTERNS = scene(
  'lantern-lake',
  lanternLake,
  'plus.welcome.scene.lanternLake',
);
const PRISM = scene('prism-bloom', prismBloom, 'plus.welcome.scene.prismBloom');
const HANAMI = scene('hanami', hanami);
const JELLYFISH = scene('jellyfish', jellyfish);

const theme = (
  id: string,
  picture: string,
  names: Record<string, string>,
): IWallTheme => ({ id, kind: 'theme', picture, names });

const CARD_TABLE = theme('card-table', cardTable, {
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
});
const SYNTHWAVE = theme('synthwave', synthwave, {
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
});
const CATHEDRAL = theme('cathedral', cathedral, {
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
});
const WASHI = theme('washi', washi, {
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
});
const JADE_TEMPLE = theme('jade-temple', jadeTemple, {
  en: 'Jade temple',
  es: 'Templo de jade',
  de: 'Jadetempel',
  fr: 'Temple de jade',
  it: 'Tempio di giada',
  pt: 'Templo de jade',
  ru: 'Нефритовый храм',
  ja: '翡翠の寺',
  ko: '비취 사원',
  zh: '翡翠殿',
  'zh-Hant': '翡翠殿',
  hi: 'जेड मंदिर',
});
const BAUHAUS = theme('bauhaus', bauhaus, {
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
});
const WALNUT_STUDY = theme('walnut-study', walnutStudy, {
  en: 'Walnut study',
  es: 'Estudio de nogal',
  de: 'Nussbaum-Studio',
  fr: 'Bureau en noyer',
  it: 'Studio in noce',
  pt: 'Escritório de nogueira',
  ru: 'Ореховый кабинет',
  ja: 'ウォールナットの書斎',
  ko: '월넛 서재',
  zh: '胡桃木书房',
  'zh-Hant': '胡桃木書房',
  hi: 'अखरोट स्टडी',
});
const HONEYCOMB = theme('honeycomb', honeycomb, {
  en: 'Honeycomb',
  es: 'Panal',
  de: 'Bienenwabe',
  fr: 'Nid d’abeille',
  it: 'Favo',
  pt: 'Favo de mel',
  ru: 'Соты',
  ja: 'ハニカム',
  ko: '벌집',
  zh: '蜂巢',
  'zh-Hant': '蜂巢',
  hi: 'मधुकोश',
});

const piece = (
  id: string,
  kind: IWallPiece['kind'],
  picture: string,
  [width, height]: readonly [number, number] = [640, 400],
): IWallPiece => ({ id, kind, picture, width, height });

/** The first picture of the large place, scenes and whole themes by turns. */
export const WALL_LEADS: readonly (IWallScene | IWallTheme)[] = [
  NEON,
  CARD_TABLE,
  NEBULA,
  SYNTHWAVE,
  REEF,
  CATHEDRAL,
  HYPERDRIVE,
  WASHI,
  LANTERNS,
  JADE_TEMPLE,
  PRISM,
  BAUHAUS,
];

export const WALL_THEMES: readonly IWallTheme[] = [
  JADE_TEMPLE,
  BAUHAUS,
  WALNUT_STUDY,
  CATHEDRAL,
  HONEYCOMB,
  WASHI,
  CARD_TABLE,
  SYNTHWAVE,
];

/** The two small places of scenes share one row of them. */
export const WALL_SCENES: readonly IWallScene[] = [
  HANAMI,
  JELLYFISH,
  LANTERNS,
  HYPERDRIVE,
  PRISM,
  REEF,
  NEBULA,
  NEON,
];

/** One of a kind after another, so the two small places are never two knobs. */
export const WALL_PIECES: readonly IWallPiece[] = [
  piece('knob-chrono', 'knob', chronograph),
  piece('handle-jade', 'slider', jadeHandle),
  piece('graph-stained-glass', 'graph', stainedGlass),
  piece('meter-card-table', 'meter', chipMeter, [240, 600]),
  piece('knob-card-table', 'knob', chipKnob),
  piece('wave-arcade', 'wave', arcadeWave, [960, 240]),
  piece('handle-card-table', 'slider', chipHandle),
  piece('graph-honeycomb', 'graph', honeyGraph),
  piece('knob-tatami-room', 'knob', tatamiKnob),
  piece('meter-bauhaus', 'meter', bauhausMeter, [240, 600]),
];
