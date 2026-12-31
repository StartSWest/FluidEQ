/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import deTerms from 'common/i18n/de/terms';
import deNotice from 'common/i18n/de/termsNotice';
import enTerms from 'common/i18n/en/terms';
import enNotice from 'common/i18n/en/termsNotice';
import esTerms from 'common/i18n/es/terms';
import esNotice from 'common/i18n/es/termsNotice';
import frTerms from 'common/i18n/fr/terms';
import frNotice from 'common/i18n/fr/termsNotice';
import hiTerms from 'common/i18n/hi/terms';
import hiNotice from 'common/i18n/hi/termsNotice';
import itTerms from 'common/i18n/it/terms';
import itNotice from 'common/i18n/it/termsNotice';
import jaTerms from 'common/i18n/ja/terms';
import jaNotice from 'common/i18n/ja/termsNotice';
import koTerms from 'common/i18n/ko/terms';
import koNotice from 'common/i18n/ko/termsNotice';
import ptTerms from 'common/i18n/pt/terms';
import ptNotice from 'common/i18n/pt/termsNotice';
import ruTerms from 'common/i18n/ru/terms';
import ruNotice from 'common/i18n/ru/termsNotice';
import zhTerms from 'common/i18n/zh/terms';
import zhNotice from 'common/i18n/zh/termsNotice';
import zhHantTerms from 'common/i18n/zh-Hant/terms';
import zhHantNotice from 'common/i18n/zh-Hant/termsNotice';
import { PLUS_TERMS_EDITION, PLUS_TERMS_VERSION } from 'common/plusTerms';

/**
 * The terms, and the notice that they changed, in every language FluidEQ
 * ships them in, read straight from each language's own dictionaries.
 *
 * The words are a promise, so a sentence left in English, a placeholder a
 * translation dropped, or a passage of an older revision a language kept
 * after English took it out is a promise that language's reader was never
 * made. The coverage test cannot see any of those: it counts English's keys
 * in each language, so a key kept after English removed it passes, and so
 * does an English sentence pasted in as the translation.
 */

type TDictionary = Readonly<Record<string, string>>;
type TCode =
  | 'en'
  | 'es'
  | 'pt'
  | 'fr'
  | 'de'
  | 'it'
  | 'ru'
  | 'ja'
  | 'ko'
  | 'zh'
  | 'zh-Hant'
  | 'hi';

const TERMS: Readonly<Record<TCode, TDictionary>> = {
  en: enTerms,
  es: esTerms,
  pt: ptTerms,
  fr: frTerms,
  de: deTerms,
  it: itTerms,
  ru: ruTerms,
  ja: jaTerms,
  ko: koTerms,
  zh: zhTerms,
  'zh-Hant': zhHantTerms,
  hi: hiTerms,
};
const NOTICE: Readonly<Record<TCode, TDictionary>> = {
  en: enNotice,
  es: esNotice,
  pt: ptNotice,
  fr: frNotice,
  de: deNotice,
  it: itNotice,
  ru: ruNotice,
  ja: jaNotice,
  ko: koNotice,
  zh: zhNotice,
  'zh-Hant': zhHantNotice,
  hi: hiNotice,
};
const TRANSLATIONS = (Object.keys(TERMS) as TCode[]).filter(
  (code) => code !== 'en',
);
const ENGLISH: TDictionary = { ...enTerms, ...enNotice };
const both = (code: TCode): TDictionary => ({
  ...TERMS[code],
  ...NOTICE[code],
});

const placeholders = (text: string): string[] =>
  (text.match(/\{\w+\}/g) ?? []).sort();

/**
 * English phrases inside a translated sentence: four or more Latin words in
 * a row, one of them a word only English has. The words are chosen so a
 * language's own never match — German "was" and "will", Italian "in" and
 * "account", the "Credits" German keeps — and product names (Buy Me a
 * Coffee, GitHub Discussions, Razer Chroma) carry none of them.
 */
const ENGLISH_ONLY =
  /(?<!\p{L})(?:the|your|you|this|that|each|every|when|then|which|while|from|only|after|before|with|are|were|could|would|should)(?!\p{L})/iu;
const englishIn = (text: string): string[] =>
  (
    text.match(/(?<!\p{L})[A-Za-z]+(?:[\s,;:]+[A-Za-z]+){3,}(?!\p{L})/gu) ?? []
  ).filter((phrase) => ENGLISH_ONLY.test(phrase));

/**
 * What each language called the old membership and what came with it
 * (gifts, free trials, earned months), in the words its own revision 14
 * used. Revision 15 gives the name Plus to the scene subscription, and
 * nobody holds the old membership (Ivan, 2026-11-27), so none of these
 * belong in the terms any more. Portuguese and Hindi have no word for the
 * membership itself to look for: their "assinatura" and Hindi's own terms
 * now name the subscription, so only what came with it is looked for there.
 */
const OLD_MEMBERSHIP: Readonly<Record<TCode, RegExp>> = {
  en: /membership|gift|earned month|free trials/i,
  es: /membresía|regalo|mes ganado|pruebas gratuitas/i,
  pt: /(?<!\p{L})presentes?(?!\p{L})|mês ganho|meses ganhos|testes gratuitos/iu,
  fr: /cadeau|mois gagné|essais gratuits/i,
  de: /Mitgliedschaft|Geschenk|verdiente[nr]? Monat/i,
  it: /regalo|mese guadagnato|mesi guadagnati|prove gratuite/i,
  ru: /подар|заработанн\S* месяц/i,
  ja: /メンバーシップ|ギフト|獲得した1か月/,
  ko: /멤버십|선물|회원권/,
  zh: /礼物|赢得的月份|会员资格/,
  'zh-Hant': /禮物|賺取的月份|會員資格/,
  hi: /उपहार|सदस्यता/,
};

/**
 * How each language says "Plus members", the accounts that have Plus, kept
 * apart from "members", which is every account. A sentence that lets
 * members play a scene grants it to every account; the ones that grant it
 * through Plus have to say Plus members.
 */
const PLUS_MEMBERS: Readonly<Record<TCode, RegExp>> = {
  en: /Plus members/,
  es: /miembros de Plus/,
  pt: /membros do Plus/,
  fr: /membres Plus/,
  de: /Plus-Mitglieder/,
  it: /membri Plus/,
  ru: /участник\p{L}* Plus/u,
  ja: /Plus メンバー/,
  ko: /Plus 회원/,
  zh: /Plus 会员/,
  'zh-Hant': /Plus 會員/,
  hi: /Plus सदस्य/,
};

describe('the terms in every language', () => {
  it('have exactly English’s sentences, no more and no fewer', () => {
    const english = Object.keys(ENGLISH).sort();
    const differ = TRANSLATIONS.filter(
      (code) => Object.keys(both(code)).sort().join() !== english.join(),
    );
    expect(differ).toEqual([]);
    // The positive control: a dictionary that kept one removed sentence is
    // seen as different.
    expect(
      Object.keys({ ...both('es'), 'terms.membership.p1': '' })
        .sort()
        .join(),
    ).not.toBe(english.join());
  });

  it('keep every placeholder English has, in every sentence', () => {
    const dropped = TRANSLATIONS.flatMap((code) => {
      const own = both(code);
      return Object.keys(ENGLISH)
        .filter(
          (key) =>
            placeholders(own[key] ?? '').join() !==
            placeholders(ENGLISH[key]).join(),
        )
        .map((key) => `${code} ${key}`);
    });
    expect(dropped).toEqual([]);
  });

  it('leave no sentence, and no phrase inside one, in English', () => {
    const left = TRANSLATIONS.flatMap((code) => {
      const own = both(code);
      return Object.keys(ENGLISH).flatMap((key) => {
        const text = own[key] ?? '';
        const copied = text === ENGLISH[key] && englishIn(text).length > 0;
        return [
          ...(copied ? [`${code} ${key}: copied`] : []),
          ...englishIn(text).map((phrase) => `${code} ${key}: ${phrase}`),
        ];
      });
    });
    expect(left).toEqual([]);
    // The positive controls: an English sentence inside a translated one is
    // found, and a product name alone is not.
    expect(
      englishIn('この文は Plus plays every scene while it lasts のままです'),
    ).toEqual(['Plus plays every scene while it lasts']);
    expect(englishIn('payé via Buy Me a Coffee et GitHub Discussions')).toEqual(
      [],
    );
  });

  it('say in every language what the current revision changed', () => {
    const key = `termsNotice.change.${PLUS_TERMS_VERSION}`;
    expect(key in ENGLISH).toBe(true);
    expect(ENGLISH[key].trim()).not.toBe('');
    const untold = TRANSLATIONS.filter((code) => {
      const text = NOTICE[code][key];
      return text === undefined || text.trim() === '' || text === ENGLISH[key];
    });
    expect(untold).toEqual([]);
  });
});

describe('terms revision 17: FluidEQ keeps no desktop backgrounds', () => {
  it('is in this build, or under the revision it carries', () => {
    expect(PLUS_TERMS_VERSION).toBeGreaterThanOrEqual(17);
  });

  it('name no desktop backgrounds in what FluidEQ remembers, or beside the lighting, in any language', () => {
    const KEYS = ['terms.never.p5', 'terms.elsewhere.p7'] as const;
    // Each language's own word for them, as revision 16 printed it.
    const BACKGROUNDS =
      /desktop backgrounds|fondos de escritorio|Desktophintergr|arrière-plans du Bureau|डेस्कटॉप बैकग्राउंड|sfondi del desktop|デスクトップの背景|바탕 화면 배경|fundos da área de trabalho|фоны рабочего стола|桌面背景/;
    const still = (Object.keys(TERMS) as TCode[]).flatMap((code) =>
      KEYS.filter((key) => BACKGROUNDS.test(TERMS[code][key])).map(
        (key) => `${code} ${key}`,
      ),
    );
    expect(still).toEqual([]);
    // The control: the lighting is still named in both, in every language,
    // so an emptied sentence cannot pass.
    const LIGHTING =
      /lighting|iluminación|beleuchtung|éclairage|लाइटिंग|illuminazione|ライティング|조명|iluminação|подсветк|燈光|灯光/i;
    const unlit = (Object.keys(TERMS) as TCode[]).flatMap((code) =>
      KEYS.filter((key) => !LIGHTING.test(TERMS[code][key])).map(
        (key) => `${code} ${key}`,
      ),
    );
    expect(unlit).toEqual([]);
    expect(BACKGROUNDS.test(NOTICE.es['termsNotice.change.17'] ?? '')).toBe(
      true,
    );
  });
});

describe('terms revision 16: a free trial of Plus, once, seven days, no card', () => {
  it('say in every language that the trial is once, seven days, with no card, and ends by itself', () => {
    expect(enTerms['terms.subscription.p2']).toContain(
      // Revision 23 says whose once it is: a person's, not an account's.
      'may be offered one free trial of Plus, once, whatever account or spelling of their email address they use: seven days, with no card.',
    );
    expect(enTerms['terms.subscription.p2']).toContain(
      'it simply ends, unless you get Plus.',
    );
    expect(enTerms['terms.subscription.p2']).not.toContain(
      'There is no free trial',
    );
    expect(esTerms['terms.subscription.p2']).not.toContain(
      'No hay prueba gratuita',
    );
    // Every language says it in seven days, as its own number or word.
    const unsaid = (Object.keys(TERMS) as TCode[]).filter(
      (code) =>
        !/7|seven|siete|sieben|sept|sette|sete|семь|सात|七|7일/.test(
          TERMS[code]['terms.subscription.p2'],
        ),
    );
    expect(unsaid).toEqual([]);
  });
});

describe('terms revision 15: Plus is the scene subscription', () => {
  /**
   * Nobody holds the old Plus membership (Ivan, 2026-11-27: "No hay nadie
   * con plus viejo"), so the terms say nothing of it, of Buy Me a Coffee
   * that took its payments, or of the gifts, trials and earned months that
   * came with it, in any language.
   */
  it('say nothing more of the old membership, Buy Me a Coffee, gifts, trials or earned months', () => {
    const kept = (Object.keys(TERMS) as TCode[]).flatMap((code) =>
      Object.entries(TERMS[code])
        .filter(
          ([key, text]) =>
            /^terms\.(?:membership|sent\.membership|sent\.payment)\./.test(
              key,
            ) ||
            text.includes('Buy Me a Coffee') ||
            text.includes('{moveCredits}') ||
            OLD_MEMBERSHIP[code].test(text),
        )
        .map(([key]) => `${code} ${key}`),
    );
    expect(kept).toEqual([]);
    // The positive control: the notices of what earlier revisions changed
    // still speak of the old membership, and in every language the words
    // looked for above are the ones found there.
    const unseen = (Object.keys(NOTICE) as TCode[]).filter(
      (code) =>
        ![5, 6, 9, 11].some((version) =>
          OLD_MEMBERSHIP[code].test(
            NOTICE[code][`termsNotice.change.${version}`],
          ),
        ),
    );
    expect(unseen).toEqual([]);
  });

  it('keep Plus members apart from members, in every language', () => {
    const grantsThroughPlus = [
      'terms.sent.scenePublish.who',
      'terms.scenes.p9',
    ] as const;
    const unnamed = (Object.keys(TERMS) as TCode[]).flatMap((code) =>
      grantsThroughPlus
        .filter((key) => !PLUS_MEMBERS[code].test(TERMS[code][key]))
        .map((key) => `${code} ${key}`),
    );
    expect(unnamed).toEqual([]);
    // The positive control: a sentence about every account's members, which
    // says nothing of Plus, is not read as naming Plus members.
    const misread = (Object.keys(TERMS) as TCode[]).filter((code) =>
      PLUS_MEMBERS[code].test(TERMS[code]['terms.credits.p1']),
    );
    expect(misread).toEqual([]);
  });

  it('name the section Plus and say in its first line what Plus is', () => {
    const titles = (Object.keys(TERMS) as TCode[]).filter(
      (code) => TERMS[code]['terms.subscription.title'] !== 'Plus',
    );
    expect(titles).toEqual([]);
    expect(enTerms['terms.subscription.p1']).toMatch(
      /^Plus is the subscription that plays every scene, by the month or by the year\. /,
    );
    expect(esTerms['terms.subscription.p1']).toMatch(
      /^Plus es la suscripción que reproduce todas las escenas, por meses o por años\. /,
    );
  });

  /**
   * Plus covers scenes and nothing else: the terms never sell a preset, a
   * dial, the Room or the EQ as part of it. Every sentence that names Plus
   * in English is about scenes, prices, payments or the account.
   */
  it('cover scenes only, never sound', () => {
    // "the presets you share(d) as links" is a free feature of every account
    // that the intro and the deletion list name beside Plus (2.6, terms 15
    // amended 2026-11-29); naming it there sells nothing with Plus. "Rack
    // skins" are looks the Plus tab sells for credits, which the sentence that
    // names them says are not part of Plus (revision 18): a look, not sound.
    // "The Plus tab" is the place, not the subscription.
    const sellsSound = (text: string) => {
      const said = text
        .replace(/\b[Tt]he Plus tab\b/g, '')
        .replace(/\bthe presets you shared? as links\b/g, '')
        .replace(/\brack skins\b/g, '');
      return (
        /\bPlus\b/.test(said) &&
        /\b(?:presets?|dials?|Room|EQ|equali[sz]er|rack|sound)\b/.test(said)
      );
    };
    const sound = Object.entries(enTerms).filter(([, text]) =>
      sellsSound(text),
    );
    expect(sound.map(([key]) => key)).toEqual([]);
    // The positive controls: a sentence that names both is found, and the
    // sentence about the free equaliser, which names no Plus, is not.
    expect(sellsSound('Plus unlocks every preset')).toBe(true);
    expect(sellsSound('From the Plus tab, Plus unlocks every preset')).toBe(
      true,
    );
    expect(
      sellsSound('Plus, and the presets you share as links, unlock every EQ'),
    ).toBe(true);
    expect(sellsSound(enTerms['terms.short.free.title'])).toBe(false);
  });

  /**
   * Spanish: Plus is masculine ("Hazte Plus", "Plus, una vez cancelado").
   * Words left over from "la suscripción" read as a slip, and FluidWallpapers'
   * review caught one ("hasta que la canceles").
   */
  it('speak of Plus as masculine in Spanish', () => {
    const slips = Object.entries(esTerms).filter(
      ([, text]) =>
        /\bPlus\b/.test(text) &&
        /hasta que la canceles|cancelarla|\b(?:la|una|esta) Plus\b|Plus,? (?:una vez )?cancelada/.test(
          text,
        ),
    );
    expect(slips.map(([key]) => key)).toEqual([]);
    expect(esTerms['terms.short.credits.body']).toContain(
      'se renueva hasta que lo canceles',
    );
    expect(esTerms['terms.subscription.p3']).toContain(
      'Plus, una vez cancelado',
    );
  });
});

/**
 * Revision 18: the Store (Ivan, 2026-12-11/12, "Approved"). Every language
 * has the section, says a look never changes what is heard, names the place
 * by its tab's own word where the terms named the Scenes tab, and has the
 * notice's sentence. The tab is Plus since 3.2 (Ivan, 2026-12-26: "cambia Store
 * por Plus en todos los idiomas"), and is called a tab here: in the terms Plus
 * alone is the subscription.
 */
describe('terms revision 18: looks from the Store', () => {
  // The tab's name in each language, as the terms quote it.
  const PLACE: Readonly<Record<TCode, string>> = {
    en: 'the Plus tab',
    es: 'la pestaña Plus',
    pt: 'a aba Plus',
    fr: 'l’onglet Plus',
    de: 'Tab „Plus“',
    it: 'la scheda Plus',
    ru: 'вкладке «Plus»',
    ja: '「Plus」タブ',
    ko: '‘Plus’ 탭',
    zh: '“Plus”标签页',
    'zh-Hant': '「Plus」分頁',
    hi: 'Plus टैब',
  };
  /** What it was called, in each language: no text names it so any more. */
  const STORE: Readonly<Record<TCode, RegExp>> = {
    en: /\bStore\b/,
    es: /\bTienda\b/,
    pt: /\bLoja\b/,
    fr: /\bBoutique\b/,
    de: /\bShops?\b/,
    it: /\bNegozio\b/,
    ru: /Магазин/,
    ja: /ストア/,
    ko: /스토어/,
    zh: /商店/,
    'zh-Hant': /商店/,
    hi: /स्टोर/,
  };
  const CODES = Object.keys(TERMS) as TCode[];

  it('has the section, in every language, each its own words', () => {
    const KEYS = [1, 2, 3, 4, 5, 6, 7].map((n) => `terms.store.p${n}`);
    const missing = CODES.flatMap((code) =>
      ['terms.store.title', ...KEYS]
        .filter((key) => !TERMS[code][key])
        .map((key) => `${code} ${key}`),
    );
    expect(missing).toEqual([]);
    // Translated, not copied: no other language repeats the English.
    const copied = CODES.filter(
      (code) =>
        code !== 'en' &&
        TERMS[code]['terms.store.p1'] === enTerms['terms.store.p1'],
    );
    expect(copied).toEqual([]);
    expect(enTerms['terms.store.p1']).toMatch(
      /never what you hear: no sound, preset, chain, EQ or room is ever sold or locked/,
    );
  });

  it('names the Plus tab where the intro named the Scenes tab', () => {
    const unnamed = CODES.flatMap((code) =>
      (['terms.intro', 'terms.introPayouts'] as const)
        .filter((key) => !TERMS[code][key].includes(PLACE[code]))
        .map((key) => `${code} ${key}`),
    );
    expect(unnamed).toEqual([]);
    // The control: the old tab's word is gone from the English intro.
    expect(enTerms['terms.intro']).not.toMatch(/Plus subscription, Scenes,/);
  });

  it('never calls it a store, in any language', () => {
    const still = CODES.flatMap((code) =>
      Object.entries({ ...TERMS[code], ...NOTICE[code] })
        .filter(([, text]) => STORE[code].test(text))
        .map(([key]) => `${code} ${key}`),
    );
    expect(still).toEqual([]);
    // The control: each word is found in what the terms used to say.
    expect('Looks from the Store').toMatch(STORE.en);
    expect('Los looks de la Tienda').toMatch(STORE.es);
  });

  it('says what changed, in every language', () => {
    const silent = CODES.filter(
      (code) => !NOTICE[code]['termsNotice.change.18'],
    );
    expect(silent).toEqual([]);
  });
});

describe('terms revision 19: what Tune with AI sends', () => {
  const CODES = Object.keys(TERMS) as TCode[];

  it('lists Tune with AI among what leaves, in every language, each its own words', () => {
    const missing = CODES.filter((code) => !TERMS[code]['terms.elsewhere.p11']);
    expect(missing).toEqual([]);
    const copied = CODES.filter(
      (code) =>
        code !== 'en' &&
        TERMS[code]['terms.elsewhere.p11'] === enTerms['terms.elsewhere.p11'],
    );
    expect(copied).toEqual([]);
    expect(enTerms['terms.elsewhere.p11']).toMatch(/Never the audio/);
  });

  it('makes the exception where it says what never leaves', () => {
    expect(enTerms['terms.never.p1']).toMatch(
      /except what Tune with AI receives when you use it/,
    );
    // The control: the line still says the audio and the names never leave.
    expect(enTerms['terms.never.p1']).toMatch(
      /^Your audio, and anything about what you play/,
    );
  });

  it('says what changed, in every language', () => {
    const silent = CODES.filter(
      (code) => !NOTICE[code]['termsNotice.change.19'],
    );
    expect(silent).toEqual([]);
  });
});

/*
 * Revision 20: the looks a signed-in member wears, kept with the account as
 * a scene added is (Ivan, 2026-12-20, premium 0179). Every language has the
 * row, in its own words, names the looks worn among what goes with the
 * account, and has the notice's sentence; English says how long a look is
 * worn is not kept, and counts the times each was put on among the only
 * counts.
 */
describe('terms revision 20: the looks you wear', () => {
  const CODES = Object.keys(TERMS) as TCode[];
  // The looks worn, as each language's account deletion line names them.
  const WORN: Readonly<Record<TCode, string>> = {
    en: 'the looks you wore',
    es: 'los looks que llevaste',
    pt: 'os looks que você usou',
    fr: 'les looks que vous avez portés',
    de: 'den Looks, die Sie getragen haben',
    it: 'ai look che hai indossato',
    ru: 'стилями, которые вы использовали',
    ja: '使ったルック',
    ko: '사용한 룩',
    zh: '你用过的外观',
    'zh-Hant': '你用過的外觀',
    hi: 'आपके इस्तेमाल किए लुक',
  };

  it('lists the looks worn and the Store’s counts among what the app sends, in every language, each its own words', () => {
    const KEYS = ['lookWorn', 'storeSteps'].flatMap((row) =>
      ['what', 'when', 'who'].map((part) => `terms.sent.${row}.${part}`),
    );
    const missing = CODES.flatMap((code) =>
      KEYS.filter((key) => !TERMS[code][key]).map((key) => `${code} ${key}`),
    );
    expect(missing).toEqual([]);
    const copied = CODES.flatMap((code) =>
      code === 'en'
        ? []
        : KEYS.filter((key) => TERMS[code][key] === TERMS.en[key]).map(
            (key) => `${code} ${key}`,
          ),
    );
    expect(copied).toEqual([]);
    expect(enTerms['terms.sent.lookWorn.who']).toMatch(
      /Only FluidEQ’s maker sees it\. How long you wear a look is not kept\./,
    );
  });

  it('names the looks worn among what goes with a deleted account', () => {
    const unnamed = CODES.filter(
      (code) => !TERMS[code]['terms.keep.p4'].includes(WORN[code]),
    );
    expect(unnamed).toEqual([]);
  });

  it('counts the times each look was put on among the only counts', () => {
    expect(enTerms['terms.protect.p4']).toMatch(
      /how many times each account has put on each of its looks/,
    );
    expect(enTerms['terms.protect.p4']).toMatch(
      /how many times each look and scene in the Plus tab was opened, previewed or taken to Buy or Get Plus each day, both kept only as anonymous totals/,
    );
    // The control: what is never kept is still said, in place of "there is
    // no tracking", which the counts made too broad to be true.
    expect(enTerms['terms.protect.p4']).toMatch(
      /never keeps what you play, what you search for or how long you use FluidEQ/,
    );
    expect(enTerms['terms.protect.p4']).not.toMatch(/tracking/);
    // Where a language numbered the counts, it numbers five now: the accounts seen each day too.
    expect(TERMS.ru['terms.protect.p4']).toMatch(/Подсчётов только пять/);
    expect(TERMS.zh['terms.protect.p4']).toMatch(/统计只有五项/);
    expect(TERMS['zh-Hant']['terms.protect.p4']).toMatch(/統計只有五項/);
  });

  // The lines the counts and the places a sale starts from would have made
  // false had they stayed as they were (premium 0194).
  it('says the same where it speaks of the Plus tab, of a payment and of a deleted account', () => {
    expect(enTerms['terms.sent.gallery.who']).toMatch(
      /^Searches are not kept\. What you open is kept only in the Plus tab’s daily totals/,
    );
    expect(enTerms['terms.sent.lookStore.who']).toMatch(
      /Which looks you look at is kept only in the Plus tab’s daily totals/,
    );
    expect(enTerms['terms.sent.subscriptionPayment.what']).toMatch(
      /where in it you pressed Get Plus and on which look or scene/,
    );
    expect(enTerms['terms.sent.credits.what']).toMatch(
      /where in the app you pressed it and for which look or scene/,
    );
    expect(enTerms['terms.keep.p4']).toMatch(
      /where in the app you started each purchase or trial/,
    );
  });

  it('says what changed, in every language', () => {
    const silent = CODES.filter(
      (code) => !NOTICE[code]['termsNotice.change.20'],
    );
    expect(silent).toEqual([]);
  });
});

/**
 * Revision 21 (Ivan, 2026-12-25; premium 0216): a like on a look of the Store
 * is kept with the account.
 */
describe('terms revision 21: likes on looks', () => {
  const CODES = Object.keys(TERMS) as TCode[];

  it('says what is sent, when and who sees it, in every language in its own words', () => {
    const KEYS = ['what', 'when', 'who'].map(
      (part) => `terms.sent.lookLike.${part}`,
    );
    const wrong = CODES.flatMap((code) =>
      KEYS.filter(
        (key) =>
          !TERMS[code][key] ||
          (code !== 'en' && TERMS[code][key] === TERMS.en[key]),
      ).map((key) => `${code} ${key}`),
    );
    expect(wrong).toEqual([]);
    expect(enTerms['terms.sent.lookLike.who']).toMatch(
      /kept with your account\..*never who gave them/,
    );
    // Likes were already among what goes with a deleted account.
    expect(enTerms['terms.keep.p4']).toMatch(/likes/);
  });

  it('says what changed, in every language', () => {
    expect(
      CODES.filter((code) => !NOTICE[code]['termsNotice.change.21']),
    ).toEqual([]);
  });
});

/**
 * Revision 23 (Ivan, 2026-12-25; premium 0215): the emails about Plus that
 * somebody asks for after their free week, and the two limits of the payments
 * review (2026-12-22; premium 0209 and 0210). 22 is FluidWallpapers' own.
 */
describe('terms revision 23: the emails about Plus, and two limits', () => {
  const CODES = Object.keys(TERMS) as TCode[];

  it('is the revision this build carries', () => {
    expect(PLUS_TERMS_VERSION).toBe(23);
  });

  it('says they exist, what is kept and who sees it, in every language in its own words', () => {
    const KEYS = [
      'terms.account.plusNews',
      ...['what', 'when', 'who'].map((part) => `terms.sent.plusNews.${part}`),
    ];
    const wrong = CODES.flatMap((code) =>
      KEYS.filter(
        (key) =>
          !TERMS[code][key] ||
          (code !== 'en' && TERMS[code][key] === TERMS.en[key]),
      ).map((key) => `${code} ${key}`),
    );
    expect(wrong).toEqual([]);
    expect(enTerms['terms.account.plusNews']).toMatch(
      /up to three.*without that tick.*a link that stops them/,
    );
    // The promise beside it no longer says that nothing at all is.
    expect(enTerms['terms.protect.p4']).toMatch(
      /used for advertising, beyond the emails about Plus you ask for/,
    );
  });

  it('says what one member earns a maker at most, wherever a maker reads what they earn', () => {
    const silent = CODES.flatMap((code) =>
      ['terms.scenes.p4', 'terms.scenes.p4Payouts']
        .filter(
          (key) =>
            !/(?<!\d)5(?!\d).*30|30.*(?<!\d)5(?!\d)/.test(TERMS[code][key]),
        )
        .map((key) => `${code} ${key}`),
    );
    expect(silent).toEqual([]);
    expect(enTerms['terms.scenes.p4']).toMatch(
      /at most 5 credits this way in any 30 days/,
    );
  });

  it('offers the free week once for a person, whatever account they use', () => {
    expect(enTerms['terms.subscription.p2']).toMatch(
      /Somebody who has never had Plus .* once, whatever account or spelling/,
    );
  });

  it('names every other thing the app sends, in every language in its own words', () => {
    const KEYS = [
      ...['gamingLink', 'trialExit'].flatMap((row) =>
        ['what', 'when', 'who'].map((part) => `terms.sent.${row}.${part}`),
      ),
      'terms.elsewhere.p12',
      'terms.elsewhere.p13',
    ];
    const wrong = CODES.flatMap((code) =>
      KEYS.filter(
        (key) =>
          !TERMS[code][key] ||
          (code !== 'en' && TERMS[code][key] === TERMS.en[key]),
      ).map((key) => `${code} ${key}`),
    );
    expect(wrong).toEqual([]);
    // The services are named the same in every language.
    expect(
      CODES.filter(
        (code) =>
          !/Claude Code.*Higgsfield/.test(TERMS[code]['terms.elsewhere.p12']) ||
          !/Google.*MusicBrainz/.test(TERMS[code]['terms.elsewhere.p13']),
      ),
    ).toEqual([]);
  });

  it('says that Tune with AI reads the sound that is on, not only the music', () => {
    expect(enTerms['terms.elsewhere.p11']).toMatch(
      /its output, its curve and its filters.*presets.*your Library/,
    );
  });

  // Read in the code 2026-12-29: `read_sound` names the output device and the
  // headphones, `find_tracks` each song's genre and year, a `@songs` pin a
  // folder or a playlist, and the box takes a picture. A song from outside the
  // Library goes by the title and artist its player gives and by a note in
  // place of its id (`soundSongNotes.ts`), and `read_sound` says whether the
  // Karaoke or another program plays it (`soundMusic.ts`).
  it('names all that Tune with AI sends', () => {
    [
      /any picture you add/,
      /the names of the output device and of your headphones/,
      /title, artist, album, genre and year/,
      /a genre, a playlist, a folder, a preset/,
      /not in your Library, its title and artist are those its player gives.*title of a page or the name of a file.*whether the Karaoke or another program plays it/,
    ].forEach((said) => {
      expect(enTerms['terms.elsewhere.p11']).toMatch(said);
    });
    // What the note took the place of is no longer sent.
    expect(enTerms['terms.elsewhere.p11']).not.toMatch(
      /address of the page|computer it comes from/,
    );
  });

  it('makes the exception for a shared Gaming profile where it says the EQ is never received', () => {
    expect(enTerms['terms.never.p2']).toMatch(/a preset or a Gaming profile/);
    expect(enTerms['terms.short.music.body']).toMatch(
      /a preset or a Gaming profile/,
    );
  });

  it('says what changed, in every language', () => {
    expect(
      CODES.filter((code) => !NOTICE[code]['termsNotice.change.23']),
    ).toEqual([]);
  });

  /**
   * Premium 0206, 0227, 0228 and 0229, with their numbers in every language:
   * 40 and 40, 7 days, and the version the packs count from.
   */
  it('says the free week’s total, the 7 days and what a refund takes back, in every language', () => {
    const NUMBERS: Readonly<Record<string, RegExp>> = {
      'terms.subscription.p2': /(?<!\d)40(?!\d).*(?<!\d)40(?!\d)/,
      'terms.subscription.p3': /(?<!\d)7(?!\d)/,
      'terms.credits.p3': new RegExp(`(?<!\\d)${PLUS_TERMS_EDITION}(?!\\d)`),
    };
    const silent = CODES.flatMap((code) =>
      Object.entries(NUMBERS)
        .filter(([key, numbers]) => !numbers.test(TERMS[code][key]))
        .map(([key]) => `${code} ${key}`),
    );
    expect(silent).toEqual([]);
    expect(
      CODES.filter(
        (code) =>
          !/40.*40.*(?<!\d)7(?!\d)/.test(NOTICE[code]['termsNotice.change.23']),
      ),
    ).toEqual([]);
    expect(enTerms['terms.subscription.p2']).toMatch(
      /up to 40 different scenes and 40 different looks, until your first payment/,
    );
    expect(enTerms['terms.subscription.p3']).toMatch(
      /keeps working for 7 days.*first one after a free trial, there are no such days/,
    );
    expect(enTerms['terms.credits.p3']).toMatch(
      /the newest first, each one whole, and every credit it cost returns/,
    );
    (['terms.scenes.p4', 'terms.scenes.p4Payouts'] as const).forEach((key) => {
      expect(enTerms[key]).toMatch(
        /payment for the credits it was made with is refunded or disputed.*come off the next ones you earn/,
      );
    });
    // What limits sign-ups and code emails is named, and still no address kept.
    expect(enTerms['terms.protect.p6']).toMatch(
      /keeps no IP addresses.*a fingerprint nobody can read back.*about two days.*about a day/,
    );
    // The old promises are gone: no text keeps what a refund now takes back.
    expect(enTerms['terms.credits.p3']).not.toMatch(/already have stay yours/);
    expect(enTerms['terms.store.p6']).not.toMatch(/the looks stay yours/);
    expect(enTerms['terms.subscription.p3']).not.toMatch(
      /two weeks while Plus keeps working/,
    );
  });

  // The record of the money and the free trial's fingerprint outlive the
  // account, and the text said "All of it is deleted with your account"
  // (2026-12-29).
  it('says in every language what stays after an account is deleted', () => {
    expect(enTerms['terms.keep.p7']).toMatch(
      /When your account is deleted, a record of its payments stays.*without your email or your name/,
    );
    expect(enTerms['terms.keep.p7']).not.toMatch(/All of it is deleted/);
    expect(enTerms['terms.keep.p3']).toMatch(
      /a fingerprint made from your email address.*Both stay after your account is deleted/,
    );
    expect(enTerms['terms.keep.p8']).not.toMatch(
      /are deleted with your account/,
    );
    // 30 days is the least a seen notice is kept, never the most, and a
    // refund's record holds the account's number beside the payment.
    expect(enTerms['terms.keep.p9']).toMatch(
      /for at least 30 days after.*the amount and the account’s number, without its email or name/,
    );
    expect(enTerms['terms.protect.p4']).toMatch(
      /how many accounts were seen each day.*totals that name nobody/,
    );
    Object.values(TERMS).forEach((words) => {
      // Stripe's ids for each payment, and the record that stays with them.
      expect(words['terms.keep.p7'].split('Stripe').length).toBeGreaterThan(2);
    });
  });

  it('tells an account that agreed to an earlier revision so, in every language', () => {
    expect(NOTICE.en['termsNotice.change.23']).toMatch(
      /what stays after an account is deleted: a record of its payments, without email or name, and a fingerprint of the email/,
    );
    // The last thing each notice says, in its own word for the fingerprint.
    const FINGERPRINT: Readonly<Record<string, RegExp>> = {
      en: /fingerprint/,
      de: /Fingerabdruck/,
      es: /huella/,
      fr: /empreinte/,
      hi: /फ़िंगरप्रिंट/,
      it: /impronta/,
      ja: /フィンガープリント/,
      ko: /지문/,
      pt: /impressão digital/,
      ru: /отпечаток/,
      zh: /指纹/,
      'zh-Hant': /指紋/,
    };
    expect(
      CODES.filter(
        (code) =>
          !FINGERPRINT[code].test(NOTICE[code]['termsNotice.change.23']) ||
          !FINGERPRINT[code].test(TERMS[code]['terms.keep.p3']),
      ),
    ).toEqual([]);
  });
});
