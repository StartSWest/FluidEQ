/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { createHash } from 'crypto';
import fs from 'fs';
import path from 'path';
import { isVisualsNewsUnseen } from 'common/featureTour';
import {
  featureTourFor,
  newInPart,
  slidesOfPart,
} from 'renderer/components/featureTour/slides';

/**
 * What's New in two that never meet (Ivan, 2026-11-11: "for EQ only, and
 * nothing to do with the visualizer, never"), narrowed on 2026-12-16 to the
 * Studio alone: Plus, window themes, looks, scenes on the graph and lighting
 * are all in the What's New that opens after an update, and the Scenes tab's
 * own keeps what is made in the Studio ("move all those other whats new
 * that are inside the gallery to main whats new, only studio stuffs stay
 * there").
 */

/** Every slide about the Studio: making, publishing and checking scenes. */
const VISUALS = [
  'studio',
  'studio-chat',
  'studio-animations',
  'studio-pictures',
  'studio-stage',
  'studio-ai',
  'studio-fullscreen',
  'studio-watch',
  'studio-makers',
  'studio-code',
  // 2.6's and 3.0's, in the Scenes tab's own.
  'publish-26',
  'grid-27',
  'ideas-27',
  'studio-27',
  'more-scenes-27',
  'more-scenes-31',
  // The maker's note at the end of the Visualizers' own; the sound's has a
  // copy of its own, 'support-the-work' (Ivan, 2026-12-08).
  'support-the-work-visuals',
];

const VERSIONS = [
  '1.6.0',
  '1.7.0',
  '2.0.0',
  '2.1.0',
  '2.2.0',
  '2.3.0',
  '2.4.0',
  '2.5.0',
  '2.6.0',
  '3.0.0',
  '3.1.0',
  '3.2.0',
];

describe("What's New: the sound's and the visualizers'", () => {
  it.each(VERSIONS)(
    'keeps every visualizer, Studio and lighting slide out of the sound’s in %s',
    (version) => {
      const sound = slidesOfPart(featureTourFor(version), 'sound').map(
        (slide) => slide.id,
      );
      expect(sound.filter((id) => VISUALS.includes(id))).toEqual([]);
      // The control: the same slides are there, in the other one.
      const visuals = slidesOfPart(featureTourFor(version), 'visuals').map(
        (slide) => slide.id,
      );
      expect(visuals.length).toBeGreaterThan(0);
      expect(visuals.every((id) => VISUALS.includes(id))).toBe(true);
    },
  );

  it('splits the tour without losing or doubling a slide', () => {
    const all = featureTourFor('2.5.0');
    const parts = [
      ...slidesOfPart(all, 'sound'),
      ...slidesOfPart(all, 'visuals'),
    ].map((slide) => slide.id);
    expect([...parts].sort()).toEqual(all.map((slide) => slide.id).sort());
  });

  it('opens 2.5 on its signing, then 2.4’s, then the standing slides', () => {
    const sound = slidesOfPart(featureTourFor('2.5.0'), 'sound');
    // A scene's own controls left the Studio's What's New for this one on
    // 2026-12-16 ("only studio stuffs stay there").
    expect(
      sound
        .filter((slide) => slide.release !== undefined)
        .map((slide) => [slide.id, slide.release]),
    ).toEqual([
      ['signed', '2.5'],
      ['song-level', '2.4'],
      ['scene-controls', '2.4'],
    ]);
    expect(sound.slice(3).every((slide) => slide.release === undefined)).toBe(
      true,
    );
    expect(featureTourFor('2.5.3')).toEqual(featureTourFor('2.5.0'));
  });

  it('opens the Visualizers’ own on 2.5’s, in the order of the release', () => {
    const visuals = slidesOfPart(featureTourFor('2.5.0'), 'visuals');
    expect(
      visuals.filter((slide) => slide.release === '2.5').map((s) => s.id),
    ).toEqual([
      'studio-fullscreen',
      'studio-watch',
      'studio-makers',
      'studio-code',
    ]);
    // Edit mode's slide stood first until the Studio let it go (2026-12-08).
    expect(visuals[0].id).toBe('studio-fullscreen');
  });

  it('keeps 2.4’s Studio as new in the Visualizers’ own', () => {
    const visuals = slidesOfPart(featureTourFor('2.5.0'), 'visuals');
    expect(
      visuals.filter((slide) => slide.release === '2.4').map((s) => s.id),
    ).toEqual([
      'studio-animations',
      'studio-pictures',
      'studio-stage',
      'studio-ai',
    ]);
  });

  it('marks the Visualizers’ news only for a release that brought some', () => {
    expect(newInPart(featureTourFor('2.4.0'), 'visuals', '2.4.0')).toHaveLength(
      4,
    );
    expect(
      newInPart(featureTourFor('2.5.0'), 'visuals', '2.5.0').map((s) => s.id),
    ).toEqual([
      'studio-fullscreen',
      'studio-watch',
      'studio-makers',
      'studio-code',
    ]);
    // The sound's 2.5 brings the signing, and nothing about scenes.
    expect(
      newInPart(featureTourFor('2.5.0'), 'sound', '2.5.0').map((s) => s.id),
    ).toEqual(['signed']);
    expect(isVisualsNewsUnseen('2.4.0', true, null)).toBe(true);
    expect(isVisualsNewsUnseen('2.4.2', true, '2.4')).toBe(false);
    expect(isVisualsNewsUnseen('2.5.0', true, '2.4')).toBe(true);
    expect(isVisualsNewsUnseen('2.5.0', false, null)).toBe(false);
  });
});

const root = path.join(__dirname, '../../../..');
const LOCALES = fs
  .readdirSync(path.join(root, 'src/common/i18n'), { withFileTypes: true })
  // `linux` holds the Linux words for shared keys, not a language.
  .filter((entry) => entry.isDirectory() && entry.name !== 'linux')
  .map((entry) => entry.name);
const notes = fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8');
const sections = notes.split(/^## /m).slice(1);
const release = (version: string): string =>
  sections.find((section) => section.split(/\r?\n/)[0] === version) ?? '';

/** Each `prefix` key of a locale's 2.4/2.5 tour file, with the line after it. */
const tourLines = (locale: string, prefix: RegExp): string[] =>
  fs
    .readFileSync(
      path.join(root, 'src/common/i18n', locale, 'tour24.ts'),
      'utf8',
    )
    .split(/\r?\n/)
    .map((line, index, lines) =>
      prefix.test(line) ? `${line} ${lines[index + 1] ?? ''}` : '',
    )
    .filter(Boolean);

describe('2.5’s opening page', () => {
  it('folds the walkthrough into it, so the film is not shown twice', () => {
    const ids = featureTourFor('2.5.0').map((slide) => slide.id);
    expect(ids).not.toContain('walkthrough');
    // The control: 2.4's tour still lists the walkthrough on its own.
    expect(featureTourFor('2.4.0').map((slide) => slide.id)).toContain(
      'walkthrough',
    );
  });

  it.each(LOCALES)('names its publisher and no price, in %s', (locale) => {
    const lines = tourLines(locale, /^\s*'tour\.signed\./);
    // Fifteen sentences and labels, and four plural forms of four units.
    expect(lines).toHaveLength(31);
    // FluidEQ is free for everyone (Ivan, 2026-11-11): nothing to buy.
    lines.forEach((line) => {
      expect(line).not.toMatch(/[$€£¥]|\{price\}|\b19\b|\b29\b/);
    });
    expect(lines.join(' ')).toContain('{publisher}');
    expect(lines.join(' ')).toContain('{date}');
    // Where FluidEQ came from is the licence's and About's to say, never
    // this page's (Ivan, 2026-11-11), and nothing false stands in for it.
    expect(lines.join(' ')).not.toMatch(/aqua|fork|from scratch|from nothing/i);
  });

  it('says it is signed and free, and promises nothing of Windows warnings', () => {
    const english = tourLines('en', /^\s*'tour\.signed\./).join(' ');
    expect(english).toContain('Now signed, and still free!');
    expect(english).toContain('Thank you');
    expect(english).not.toMatch(/edition|account|paddle|credit/i);
    expect(english).not.toMatch(/warning|smartscreen/i);
  });

  // Ivan, 2026-11-11: "not true and fixed month on text dont put that on
  // text". A length of time goes stale the day after the release (the live
  // count says how long), and the gallery's scenes are bought, so nothing may
  // claim there is nothing to buy. Ivan, 2026-11-12: "keep saying nothing to
  // unlock when the viz are for sell": nothing to unlock is the same claim.
  const STALE =
    /\bmonths?\b|\bweeks?\b|\bmeses\b|\bsemanas?\b|\bmois\b|\bsemaines?\b|\bMonate?n?\b|\bWochen?\b|\bmesi\b|\bsettimane?\b|месяц|недел|महीन|हफ़्त|か月|週間|개월|석 달|个月|個月/i;
  const NOTHING_TO_BUY =
    /nothing to buy|nothing to activate|no purchase|unlock|nada que comprar|nada para comprar|desbloquear|rien à acheter|débloquer|nichts zu kaufen|freizuschalten|freischalten|niente da comprare|sbloccare|ничего не нужно покупать|разблокир|न कुछ ख़रीदना|अनलॉक|購入も|解除する|구매할 것도|잠금 해제|无需购买|解锁|不必購買|解鎖/i;

  it.each(LOCALES)(
    'names no length of time and no "nothing to buy", in %s',
    (locale) => {
      const page = tourLines(locale, /^\s*'tour\.signed\./).join(' ');
      expect(page).not.toMatch(STALE);
      expect(page).not.toMatch(NOTHING_TO_BUY);
    },
  );

  it('catches what it is there to catch', () => {
    expect('A little over three months on, it has').toMatch(STALE);
    expect('Pouco mais de três meses depois').toMatch(STALE);
    expect('Чуть больше трёх месяцев спустя').toMatch(STALE);
    expect('with nothing to buy and nothing to activate').toMatch(
      NOTHING_TO_BUY,
    );
    expect('The app costs nothing, and there is nothing to unlock.').toMatch(
      NOTHING_TO_BUY,
    );
    expect('Die App kostet nichts, und es gibt nichts freizuschalten.').toMatch(
      NOTHING_TO_BUY,
    );
    expect('The app costs nothing and needs no activation.').not.toMatch(
      NOTHING_TO_BUY,
    );
  });

  // What is free is FluidEQ itself; the gallery's scenes are sold, and the
  // page says so beside the word "free".
  // Ivan, 2026-11-12: "now signed for free is not right, they will think it
  // cost me nothing". The app stays free; the signing was never free. Each
  // locale's first headline is named, so none of them can come back.
  const SIGNED_FOR_FREE =
    /signed,? for free|firmado, gratis|assinado, de graça|signé, et gratuit|signiert – kostenlos!|firmato, gratis!|с подписью — бесплатно|हस्ताक्षरित, मुफ़्त में|しかも無料|서명까지, 무료로|签名，免费|簽署，免費/i;

  it.each(LOCALES)('never says the signing was free, in %s', (locale) => {
    expect(tourLines(locale, /^\s*'tour\.signed\./).join(' ')).not.toMatch(
      SIGNED_FOR_FREE,
    );
  });

  it('nor do the notes, and the pattern knows the old headline', () => {
    expect(release('2.5.1')).not.toMatch(SIGNED_FOR_FREE);
    expect('Now signed, for free!').toMatch(SIGNED_FOR_FREE);
    expect('signed for free').toMatch(SIGNED_FOR_FREE);
    expect('Jetzt signiert – kostenlos!').toMatch(SIGNED_FOR_FREE);
    expect('現已簽署，免費！').toMatch(SIGNED_FOR_FREE);
    expect('Now signed, and still free!').not.toMatch(SIGNED_FOR_FREE);
    expect('Jetzt signiert – und weiterhin kostenlos!').not.toMatch(
      SIGNED_FOR_FREE,
    );
  });

  it('says what is free and that the gallery’s scenes are sold', () => {
    const page = tourLines('en', /^\s*'tour\.signed\./).join(' ');
    expect(page).toContain('FluidEQ itself costs nothing');
    expect(page).toContain('sold separately');
  });

  // A maker is given credits and never paid: no language may say that makers
  // sell their scenes, as each of them did until 3.2.
  const SOLD_BY_MAKERS =
    /sold by|las venden|von denen verkauft|vendues par|продают их|vendidas por|vendute da|बनाने वाले बेचते|作った人が販売|만든 사람이 판매|作者出售|製作者販售/i;

  it.each(LOCALES)('never says makers sell scenes, in %s', (locale) => {
    const page = tourLines(locale, /^\s*'tour\.signed\./).join(' ');
    expect(page).not.toMatch(SOLD_BY_MAKERS);
  });

  it('and the pattern knows what each language said', () => {
    [
      'Scenes in the gallery are sold by their makers.',
      'Las escenas de la Galería las venden quienes las crean.',
      'Die Szenen in der Galerie werden von denen verkauft, die sie gemacht haben.',
      'Les scènes de la Galerie sont vendues par leurs créateurs.',
      'Сцены в Галерее продают их авторы.',
      'As cenas da Galeria são vendidas por quem as cria.',
      'Le scene della Galleria sono vendute da chi le crea.',
      'गैलरी के सीन उन्हें बनाने वाले बेचते हैं।',
      'ギャラリーのシーンは、作った人が販売しています。',
      '갤러리의 장면은 만든 사람이 판매합니다.',
      '图库里的场景由它们的作者出售。',
      '畫廊裡的場景由它們的製作者販售。',
    ].forEach((said) => expect(said).toMatch(SOLD_BY_MAKERS));
  });

  it('keeps the notes’ opening to what is true of the app', () => {
    const app = release('2.5.1').split(/^### /m)[1] ?? '';
    expect(app).not.toMatch(STALE);
    expect(app).not.toMatch(NOTHING_TO_BUY);
    expect(app).toContain('FluidEQ itself costs nothing');
    expect(app).toContain('sold separately');
    expect(app).not.toMatch(SOLD_BY_MAKERS);
  });
});

/**
 * Words of the paid edition and of GPT, which 2.5 no longer has (Ivan,
 * 2026-11-11: "make sure you update all, release notes and What's New"),
 * in English and as the locales spelled the editions (Spanish, Portuguese and
 * French say "editing" with the same word, so only the editions' names count).
 */
const OLD_DIRECTION =
  /edition|édition (gratuite|signée)|edición (gratuita|firmada)|edizione|edição (gratuita|assinada)|издани|エディション|에디션|paddle|\$\s?19|19\s?\$|another email|gpt|codex/i;

/** Every key 2.5's slides read, in both What's News. */
const SLIDES_25 = /^\s*'tour\.(signed|edit|fullscreen|watch|makers|code|v25)\./;

describe('2.5 says nothing of a paid edition or GPT', () => {
  it.each(LOCALES)('in its slides, in %s', (locale) => {
    const lines = tourLines(locale, SLIDES_25);
    // The control: the pattern reads the slides, all of them.
    expect(lines.length).toBeGreaterThan(40);
    expect(lines.filter((line) => OLD_DIRECTION.test(line))).toEqual([]);
  });

  it('in its release notes', () => {
    expect(release('2.5.1')).not.toMatch(OLD_DIRECTION);
    // The control: the pattern finds what it looks for.
    expect('the Signed Edition – $19').toMatch(OLD_DIRECTION);
    expect('I bought it with another email').toMatch(OLD_DIRECTION);
  });

  // The site's licence guard refuses a licence-key vocabulary (GPL section
  // 10's "activation" among it), and 2.5's notes reach the site's changelog.
  const LICENCE_WORDS = /activation|licen[cs]e key|per-seat/i;

  it.each(LOCALES)('nor in a licence-key word, in %s', (locale) => {
    expect(
      tourLines(locale, SLIDES_25).filter((line) => LICENCE_WORDS.test(line)),
    ).toEqual([]);
  });

  it('nor in a licence-key word in its release notes', () => {
    expect(release('2.5.1')).not.toMatch(LICENCE_WORDS);
    expect('The app costs nothing and needs no activation.').toMatch(
      LICENCE_WORDS,
    );
    expect('a per-seat licence key').toMatch(LICENCE_WORDS);
  });

  // Only what FluidEQ itself includes. A member's own assistant is named
  // where FluidEQ connects to it (Ivan, 2026-11-12: "gpt not in image gen or
  // any included thing but for other yes"): 2.7's "Use your own AI" lists
  // the assistants FluidEQ adds itself to, Codex among them.
  const OWN_AI = /^- \*\*Use your own AI\.\*\*[\s\S]*?(?=^- \*\*)/m;

  it('nor any release’s notes, of FluidEQ’s own features', () => {
    // The control: the one place a member's own assistant is named is found.
    expect(notes.match(OWN_AI)?.[0]).toMatch(/Codex/);
    expect(notes.replace(OWN_AI, '')).not.toMatch(/\bGPT\b|ChatGPT|Codex/);
  });
});

/**
 * What only the admin add-on reaches (Ivan, 2026-11-12: "make sure you
 * don't put admin things on release notes"): a member's scene opened by
 * somebody else (nothing in the shipped app opens one, e9a4396f5), the
 * review queue and Inspect, suspensions and publishing blocks. A maker's
 * own view of a decision ("a scene that was not approved says why") and a
 * buyer's credit after a takedown are members' and stay.
 */
const ADMIN_ONLY =
  /another member['’]s scene|locked copy|review queue|\binspect\b|suspen|blocked from publishing|\badmin/i;

describe('2.5 tells members only what members can reach', () => {
  it('in its release notes', () => {
    const notes25 = release('2.5.1');
    expect(notes25).not.toMatch(ADMIN_ONLY);
    // The controls: the maker's and the buyer's lines are still there, and
    // the pattern knows the line that came out.
    expect(notes25).toContain('A scene that was not approved says why');
    expect(notes25).toContain('their credit back');
    expect(
      'Another member’s scene opened in the Studio is a locked copy',
    ).toMatch(ADMIN_ONLY);
    expect('An account suspended from publishing').toMatch(ADMIN_ONLY);
  });

  it('in its slides', () => {
    const lines = tourLines('en', SLIDES_25);
    expect(lines.length).toBeGreaterThan(40);
    expect(lines.filter((line) => ADMIN_ONLY.test(line))).toEqual([]);
  });

  it.each(LOCALES)('with no locked-copy line left, in %s', (locale) => {
    expect(tourLines(locale, /^\s*'tour\.v25\.copy'/)).toEqual([]);
    // The control: the same reader finds its neighbour.
    expect(tourLines(locale, /^\s*'tour\.v25\.review'/)).toHaveLength(1);
  });
});

describe('Higgsfield, the Studio’s one maker', () => {
  // GPT left the Studio (2026-11-11): no slide or note may still offer it.
  it.each(LOCALES)('leaves GPT out of the makers slide, in %s', (locale) => {
    const makers = tourLines(locale, /^\s*'tour\.makers\./).join('\n');
    expect(makers).toContain('Higgsfield');
    expect(makers).not.toMatch(/GPT/);
  });

  it('is in 2.5’s notes in Ivan’s words', () => {
    expect(release('2.5.1')).toContain('Now integrated with Higgsfield');
  });
});

describe('the release notes and the version', () => {
  const version = (file: string): string =>
    (
      JSON.parse(fs.readFileSync(path.join(root, file), 'utf8')) as {
        version: string;
      }
    ).version;

  it('opens the notes on the version the app ships as', () => {
    const first = notes.split(/\r?\n/).find((line) => /^## \S/.test(line));
    expect(first).toBe(`## ${version('release/app/package.json')}`);
    expect(version('package.json')).toBe(version('release/app/package.json'));
  });

  const partsOf = (section: string): string[] =>
    section.split(/\r?\n/).filter((line) => /^### /.test(line));

  /** Every release from 2.4 on, 3.x and later included. */
  const fromTwoFour = (section: string) => /^(2\.[4-9]|[3-9])\./.test(section);

  // Two parts and only two (Ivan, 2026-11-11: "one for the FluidEQ app, for
  // all related to sound etc., and the other section only for the
  // visualizers").
  // The second part is named as the tab was when the release went out:
  // Visualizers until 2.5.1, Scenes from 2.5.2 (Ivan, 2026-11-13: "we use
  // visualizers and scenes terms, it gets users confused"). Past releases
  // keep their own words.
  const scenesFrom = (section: string) =>
    /^(2\.(5\.([2-9]|\d{2,})|[6-9]\.)|[3-9]\.)/.test(section);
  it('has the app and the visualizers apart, from 2.4 on', () => {
    const later = sections.filter(fromTwoFour);
    expect(later.length).toBeGreaterThan(1);
    // 3.0 is read too: the pattern once stopped at 2.x and let it through.
    expect(later.map((section) => section.split(/\r?\n/)[0])).toContain(
      '3.0.0',
    );
    later.forEach((section) => {
      expect(partsOf(section)).toEqual([
        '### FluidEQ',
        scenesFrom(section) ? '### Scenes' : '### Visualizers',
      ]);
    });
    // Both names are in the notes: the rename did not rewrite history.
    expect(later.some(scenesFrom)).toBe(true);
    expect(later.some((section) => !scenesFrom(section))).toBe(true);
  });

  // Regrouping 2.4.0 into two parts once replaced a line of its prose with a
  // heading, cutting the Visualizers' introduction off mid-sentence. The
  // text under the headings is pinned: retitling stays free, losing a word
  // does not. A real change to 2.4.0's words moves the pin in its commit.
  it('keeps 2.4.0’s words whatever its headings are called', () => {
    const words = release('2.4.0')
      .split(/\r?\n/)
      .filter((line) => !/^#{2,4} /.test(line))
      .join('\n');
    expect(createHash('sha256').update(words).digest('hex')).toBe(
      '84dd062d7e1cd1ff13397691bd2d3d32c6a580e48bc7d80d15303d2b12311986',
    );
  });

  it('names no heading twice within a release, from 2.4 on', () => {
    sections.filter(fromTwoFour).forEach((section) => {
      const headings = section
        .split(/\r?\n/)
        .filter((line) => /^#{3,4} /.test(line));
      expect(new Set(headings).size).toBe(headings.length);
    });
  });

  it('opens 2.5 on its signing, at the top of the app’s part', () => {
    const app = release('2.5.1').split(/^### /m)[1] ?? '';
    expect(app).toMatch(/^FluidEQ\s+\*\*Now signed, and still free!\*\*/);
    expect(app).toContain('Ivan Carmenates');
    // Free for everyone, no paid edition: the app's part names no price,
    // edition, seller or account. The refund line under the visualizers
    // still speaks of credits, as its control.
    expect(app).not.toMatch(/credit|edition|paddle|account|\$/i);
    expect(release('2.5.1').split(/^### /m)[2]).toMatch(/credit back/);
  });
});

/**
 * From 3.0 on, the notes say only what a member reaches in this release (Ivan,
 * 2026-11-12: "make sure you don't put admin things on release notes"), no
 * price and no licence-key word (the site's licence guard refuses them), and
 * the place where looks and scenes are got named Plus, as its tab is (Ivan,
 * 2026-12-15: "1 is the store dude the plus").
 */
describe.each([
  ['3.0.0', '#### Tune with AI', 'Plus: scenes and looks'],
  ['3.1.0', 'Dialogue: the voices', 'Themes that dress the window'],
  ['3.2.0', 'Far less memory', 'Plus is called Plus'],
])('%s’s notes', (version, app, scenes) => {
  const words = release(version);
  const PRICE_OR_LICENCE =
    /[$€£¥]|\bprices?\b|activation|licen[cs]e key|per-seat/i;
  const STORE = /\bStore\b/;

  it('are there to read', () => {
    // The control for every check below: an empty section passes them all.
    expect(words).toContain(app);
    expect(words).toContain(scenes);
  });

  it('say nothing only the admin add-on reaches', () => {
    expect(words).not.toMatch(ADMIN_ONLY);
    expect('The review queue lists the new scenes').toMatch(ADMIN_ONLY);
  });

  it('name no price and no licence-key word', () => {
    expect(words).not.toMatch(PRICE_OR_LICENCE);
    expect('A look costs $2').toMatch(PRICE_OR_LICENCE);
    expect('the price of a pack').toMatch(PRICE_OR_LICENCE);
  });

  it('call the place Plus, never the Store', () => {
    expect(words).not.toMatch(STORE);
    expect('Open the Store and wear it').toMatch(STORE);
    // A verb is not the place.
    expect('FluidEQ stores it nowhere').not.toMatch(STORE);
  });
});
