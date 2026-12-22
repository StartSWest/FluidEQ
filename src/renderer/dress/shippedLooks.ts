/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { TLookPackKind } from '../../common/lookPack';
import cathedral from '../../../assets/store/dress/window-cathedral.jpg';
import springGarden from '../../../assets/store/dress/window-spring-garden.jpg';
import synthwave from '../../../assets/store/dress/window-synthwave.jpg';
import walnutStudy from '../../../assets/store/dress/window-walnut-study.jpg';
import sakura from '../../../assets/store/graph-sakura.jpg';
import chronograph from '../../../assets/store/knob-chrono.jpg';

/**
 * LOOKS SHOWN TO SOMEBODY WITH NO ACCOUNT, as pictures that come with the app
 * (Ivan, 2026-12-21: "el que no tiene cuenta no sabe lo que se está
 * perdiendo"). Without an account the Store answers nothing, so its listing,
 * its pictures and its names cannot be asked for: these are whole windows
 * first, then a graph and a knob, each named as its own pack names it.
 *
 * Each keeps its look's id, so once somebody signs in on one of them the
 * Store's own listing takes its place (`useDressSubject`).
 */
export interface IShippedLook {
  id: string;
  kind: TLookPackKind;
  names: Record<string, string>;
  src: string;
}

const SHIPPED_LOOKS: readonly IShippedLook[] = [
  {
    id: 'cathedral',
    kind: 'theme',
    names: {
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
    src: cathedral,
  },
  {
    id: 'synthwave',
    kind: 'theme',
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
  },
  {
    id: 'spring-garden',
    kind: 'theme',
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
  },
  {
    id: 'walnut-study',
    kind: 'theme',
    names: {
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
    },
    src: walnutStudy,
  },
  {
    id: 'graph-sakura',
    kind: 'graph',
    names: {
      en: 'Cherry blossom',
      es: 'Sakura',
      de: 'Kirschblüte',
      fr: 'Fleurs de cerisier',
      it: 'Fiori di ciliegio',
      pt: 'Flor de cerejeira',
      ru: 'Сакура',
      ja: '桜',
      ko: '벚꽃',
      zh: '樱花',
      'zh-Hant': '櫻花',
      hi: 'चेरी ब्लॉसम',
    },
    src: sakura,
  },
  {
    id: 'knob-chrono',
    kind: 'knob',
    names: {
      en: 'Chronograph knob',
      de: 'Drehknopf Chronograph',
      es: 'Perilla Cronógrafo',
      fr: 'Bouton Chronographe',
      hi: 'क्रोनोग्राफ़ नॉब',
      it: 'Manopola Cronografo',
      ja: 'クロノグラフノブ',
      ko: '크로노그래프 노브',
      pt: 'Botão Cronógrafo',
      ru: 'Регулятор «Хронограф»',
      zh: '计时码表旋钮',
      'zh-Hant': '計時碼錶旋鈕',
    },
    src: chronograph,
  },
];

export default SHIPPED_LOOKS;
