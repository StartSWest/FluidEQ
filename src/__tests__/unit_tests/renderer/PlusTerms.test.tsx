/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import '@testing-library/jest-dom';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { IAccountState } from '../../../main/account/session';
import {
  CREATOR_MINIMUM_CENTS,
  CREATOR_SHARE_PERCENT,
  CREDIT_REFUND_DAYS,
  PLUS_MINIMUM_AGE,
  PLUS_OFFLINE_GRACE_DAYS,
  PLUS_TERMS_EDITION,
  PLUS_TERMS_VERSION,
} from '../../../common/plusTerms';
import { LOCALES, loadLocale, translate } from '../../../common/i18n';
import { CREATOR_PAYOUTS_OPEN } from '../../../common/creatorPayouts';
import AccountDialog from '../../../renderer/account/AccountDialog';
import { termsValues } from '../../../renderer/account/PlusTermsDocument';
import {
  TERMS_HIGHLIGHTS,
  termsLayout,
} from '../../../renderer/account/plusTermsContent';

/** The document this build shows, and both its forms. */
const SHOWN = termsLayout(CREATOR_PAYOUTS_OPEN);
const OPEN = termsLayout(true);
const CLOSED = termsLayout(false);
const keysOf = (layout: ReturnType<typeof termsLayout>) => [
  layout.intro,
  ...layout.sections.flatMap((section) => [section.title, ...section.lines]),
  ...layout.sentRows.flatMap((row) => [row.what, row.when, row.who]),
];

let mockAccountState: IAccountState = {
  status: 'signed-in',
  identity: { id: 'u-1', name: 'Ada', email: 'ada@example.com' },
};
let mockEntitlement: { state: 'none' | 'active' } = { state: 'none' };

// The credits card loads the account's store on its own (`plus/sceneStore.ts`)
// and has its own tests; what is held here is the panel around it.
jest.mock('../../../renderer/account/CreditsCard', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('../../../renderer/utils/I18nContext', () => ({
  useTranslation: () => ({
    locale: 'en',
    t: (key: string, vars?: Record<string, string | number>) =>
      vars ? `${key}:${Object.values(vars).join(',')}` : key,
  }),
}));

jest.mock('../../../common/accountConfig', () => ({
  ACCOUNT_CONFIG: {},
  isAccountConfigured: () => true,
}));

jest.mock('../../../renderer/account/accountStore', () => ({
  useAccount: () => mockAccountState,
  getAccountSnapshot: () => mockAccountState,
  subscribeAccount: () => () => undefined,
  signOutAccount: () => Promise.resolve(),
  signUpAccount: () => Promise.resolve(),
  signInAccount: () => Promise.resolve(),
  confirmAccountCode: () => Promise.resolve(),
  resendAccountCode: () => Promise.resolve(),
  forgotAccountPassword: () => Promise.resolve(),
  resetAccountPassword: () => Promise.resolve(),
  abandonAccountPending: () => Promise.resolve(),
}));

jest.mock('../../../renderer/account/entitlementStore', () => ({
  useEntitlement: () => mockEntitlement,
  getEntitlementSnapshot: () => mockEntitlement,
  subscribeEntitlement: () => () => undefined,
  refreshEntitlement: () => Promise.resolve(),
}));

describe('the Plus terms', () => {
  // Every language but English is a chunk of its own, loaded when it is
  // first chosen; these read every locale, so all are loaded first.
  beforeAll(() => Promise.all(LOCALES.map(({ code }) => loadLocale(code))));

  beforeEach(() => {
    jest.clearAllMocks();
    mockEntitlement = { state: 'none' };
    mockAccountState = {
      status: 'signed-in',
      identity: { id: 'u-1', name: 'Ada', email: 'ada@example.com' },
    };
  });

  /**
   * Plus lives only inside Scenes (Ivan, 2026-11-28: "no plus elsewere in
   * the app"): the account panel has no Plus at all, and its terms are only
   * ever read here. Getting Plus agrees beside its plans in the Get Plus
   * sheet, as paying for credits agrees beside the packs.
   */
  it('offer no Plus in the account panel, and open read-only with the published edition', async () => {
    render(<AccountDialog onClose={jest.fn()} />);
    expect(screen.queryByText(/^account\.plus\./)).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'terms.link' }));

    expect(
      screen.getByRole('heading', { name: 'terms.title' }),
    ).toBeInTheDocument();
    // The published edition, from the constant, so raising one does not send
    // somebody hunting for a hard-coded number in a test.
    expect(screen.getByText(`v${PLUS_TERMS_EDITION}`)).toBeInTheDocument();
    expect(
      screen.getByText(new RegExp(`^terms\\.meta:${PLUS_TERMS_EDITION},`)),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(`v${PLUS_TERMS_VERSION}`),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(screen.getByRole('button', { name: 'terms.back' })).toHaveClass(
      'subtle',
    );
  });

  it('go back to the person', async () => {
    render(<AccountDialog onClose={jest.fn()} initialPage="terms" />);
    await userEvent.click(screen.getByRole('button', { name: 'terms.back' }));
    // Back to the person: signed in, the panel's front page is their profile
    // and its heading is their name, where it used to be a dialog header
    // saying "Account".
    expect(screen.getByRole('heading', { name: 'Ada' })).toBeInTheDocument();
  });

  /**
   * Revision 15: Plus is the scene subscription (premium 0122), where the
   * old membership of that name stood, with what it sends: whether the
   * account has it, its checkout and Stripe's page for it, and a Plus
   * member's first add of a member's scene. Nobody holds the old membership,
   * so none of its section or rows are left. Its offline grace is the number
   * the entitlement check keeps, in every language, and its price is the
   * one the server and Stripe quote, never typed into the text.
   */
  it('describe Plus, the scene subscription, with what it sends, in every language', () => {
    [OPEN, CLOSED].forEach((layout) => {
      const plus = layout.sections.find(
        (section) => section.id === 'subscription',
      );
      expect(plus?.title).toBe('terms.subscription.title');
      expect(plus?.lines).toEqual([
        'terms.subscription.p1',
        'terms.subscription.p2',
        'terms.subscription.p3',
        'terms.subscription.p4',
        'terms.subscription.p5',
        'terms.subscription.p6',
      ]);
      const rows = layout.sentRows.map((row) => row.id);
      expect(rows).toEqual(
        expect.arrayContaining([
          'subscription',
          'subscription-payment',
          'subscription-claim',
        ]),
      );
      expect(rows).not.toContain('membership');
      expect(rows).not.toContain('payment');
      expect(keysOf(layout).filter((key) => /membership/.test(key))).toEqual(
        [],
      );
    });
    const values = termsValues();
    const graceless = LOCALES.filter(
      ({ code }) =>
        !translate(code, 'terms.subscription.p6', values).includes(
          String(PLUS_OFFLINE_GRACE_DAYS),
        ),
    ).map(({ code }) => code);
    expect(graceless).toEqual([]);
    // The positive control: the number is there because the value filled
    // it, not because the text carries it by hand.
    expect(translate('en', 'terms.subscription.p6', {})).toContain(
      '{graceDays}',
    );
    const priced = LOCALES.flatMap(({ code }) =>
      keysOf(SHOWN)
        .filter((key) =>
          /[$€£¥₹]|\bUSD\b|\bEUR\b|\d+[.,]\d\d\b/.test(
            translate(code, key, values),
          ),
        )
        .map((key) => `${code} ${key}`),
    );
    expect(priced).toEqual([]);
  });

  /** Every section, and every thing the app sends with when and who sees it. */
  it('list every section and everything the app sends, from the link on the account', async () => {
    const { container } = render(<AccountDialog onClose={jest.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: 'terms.link' }));

    // Read-only: a way back, and no agreement.
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(
      screen.getByRole('button', { name: 'terms.back' }),
    ).toBeInTheDocument();

    const sections = container.querySelectorAll('.plus-terms__section');
    expect(sections).toHaveLength(SHOWN.sections.length);
    const rows = container.querySelectorAll('.plus-terms__sent-row');
    expect(rows).toHaveLength(SHOWN.sentRows.length);
    SHOWN.sentRows.forEach((row, index) => {
      const item = within(rows[index] as HTMLElement);
      expect(item.getByText(new RegExp(`^${row.what}`))).toBeInTheDocument();
      expect(item.getByText(new RegExp(`^${row.when}`))).toBeInTheDocument();
      expect(item.getByText(new RegExp(`^${row.who}`))).toBeInTheDocument();
    });
    // The numbers are filled from the code that keeps them, not typed in.
    // The membership's fourteen-day refund went in revision 8 and stays gone;
    // what is refunded now is unspent credits (terms.credits.p7).
    expect(screen.queryByText(/^terms\.membership\.p3/)).toBeNull();
    expect(
      screen.getByText(
        new RegExp(`^terms\\.account\\.p1:.*\\b${PLUS_MINIMUM_AGE}\\b`),
      ),
    ).toBeInTheDocument();
  });

  /**
   * Unspent credits are refunded within a number of days the code keeps
   * (Ivan, 2026-10-21), and a creator is promised the share and the minimum
   * the server pays: each is filled from its constant in every language,
   * and the payouts section says the sign-up dialog's own sentences, so the
   * two can never promise different things.
   */
  it('quote the refund and the creator terms from the code that keeps them, in every language', () => {
    // Once creators can be paid, what payouts send has its row, and the
    // creator terms their section.
    expect(OPEN.sentRows.map((row) => row.what)).toContain(
      'terms.sent.payouts.what',
    );
    const lines = OPEN.sections.flatMap((section) => section.lines);
    expect(lines).toEqual(
      expect.arrayContaining([
        'terms.credits.p7',
        'creator.terms.share',
        'creator.terms.minimum',
      ]),
    );
    const wrong = LOCALES.flatMap(({ code }) => {
      const values = termsValues(code);
      const said = (
        key:
          'terms.credits.p7' | 'creator.terms.share' | 'creator.terms.minimum',
      ) => translate(code, key, values);
      return [
        said('terms.credits.p7').includes(String(CREDIT_REFUND_DAYS))
          ? []
          : [`${code} refund`],
        said('creator.terms.share').includes(String(CREATOR_SHARE_PERCENT))
          ? []
          : [`${code} share`],
        said('creator.terms.minimum').includes(
          String(CREATOR_MINIMUM_CENTS / 100),
        )
          ? []
          : [`${code} minimum`],
      ].flat();
    });
    expect(wrong).toEqual([]);
    // The positive control: the numbers are placeholders, not typed by hand.
    expect(translate('en', 'terms.credits.p7', {})).toContain('{refundDays}');
    expect(translate('en', 'creator.terms.share', {})).toContain('{share}');
  });

  /**
   * Nothing about how anybody uses FluidEQ is sent (Ivan, 2026-10-24; premium
   * 0068 and 0071): no row for listening time, time on screen or the engine,
   * and the one sentence that says so is true because of it.
   */
  // Revision 13 (Ivan, 2026-11-13: "solo totales"): nothing about listening
  // or what is on screen, and the engine only as the one anonymous daily
  // count, said as exactly that. Revision 20 (2026-12-21): the Store's
  // counts beside it, on the same terms.
  it('list nothing sent about how FluidEQ is used but the two anonymous counts', () => {
    [OPEN, CLOSED].forEach((layout) => {
      const rows = layout.sentRows;
      expect(rows.filter((row) => /listening|scene-time/.test(row.id))).toEqual(
        [],
      );
      const told = rows.map((row) => translate('en', row.what));
      expect(
        told.filter((what) => /on your screen|how long music/i.test(what)),
      ).toEqual([]);
      // The engine: one row, and it promises totals and nothing tied to you.
      const engine = rows.filter((row) => /engine/.test(row.id));
      expect(engine.map((row) => row.id)).toEqual(['engine-count']);
      expect(translate('en', engine[0].who)).toMatch(/only daily totals/i);
      expect(translate('en', engine[0].who)).toMatch(
        /nothing ties it to you, your account or your computer/i,
      );
      const store = rows.filter((row) => row.id === 'store-steps');
      expect(store).toHaveLength(1);
      expect(translate('en', store[0].who)).toMatch(/only daily totals/i);
      expect(translate('en', store[0].who)).toMatch(
        /nothing ties them to you, your account or your computer/i,
      );
    });
    // The privacy paragraph names the counts, and what is never kept rather
    // than a "no tracking" nobody could hold it to.
    const p4 = translate('en', 'terms.protect.p4');
    expect(p4).toMatch(/both kept only as anonymous totals/);
    expect(p4).toMatch(
      /never keeps what you play, what you search for or how long you use FluidEQ/,
    );
    expect(p4).not.toMatch(/tracking/);
  });

  /**
   * FluidEQ cannot pay creators yet (Ivan, 2026-10-24), so the terms this
   * build shows must not promise it: no payouts section, no row of what
   * payouts send, and every sentence that mentioned payouts in its twin
   * without them — each twin a real rewrite in every language, so opening
   * payouts later brings the full text back.
   */
  it('say nothing about paying creators while payouts are closed, and keep it ready for when they open', () => {
    expect(CREATOR_PAYOUTS_OPEN).toBe(false);
    const closed = keysOf(CLOSED);
    expect(closed.filter((key) => /payout|creator\./i.test(key))).toEqual([]);
    expect(
      CLOSED.sections.find((section) => section.id === 'payouts'),
    ).toBeUndefined();
    expect(CLOSED.sentRows.find((row) => row.id === 'payouts')).toBeUndefined();
    const values = termsValues();
    // A Plus renewal that "cannot be paid" (revision 15) is a payment by the
    // member, not to a creator, and so is the money a deleted account's record
    // of payments accounts for (revision 23).
    const paysCreators =
      /payout|(?<!cannot )be paid|getting paid|(?<!payments stays, to account for the )money/i;
    const mentions = closed.filter((key) =>
      paysCreators.test(translate('en', key, values)),
    );
    expect(mentions).toEqual([]);
    // The positive control: the open form says all of it, and each twin
    // differs from the sentence it stands in for, in every language.
    const opened = keysOf(OPEN);
    expect(opened).toEqual(
      expect.arrayContaining([
        'terms.introPayouts',
        'terms.payouts.p1',
        'terms.keep.p8',
        'terms.sent.payouts.what',
      ]),
    );
    expect(
      opened.filter((key) => paysCreators.test(translate('en', key, values)))
        .length,
    ).toBeGreaterThan(0);
    // And the exceptions are only the member's own payments: a creator who
    // can be paid still counts, and so does the money of a sale.
    expect(paysCreators.test('can be paid for them through Stripe')).toBe(true);
    expect(paysCreators.test('If a renewal cannot be paid')).toBe(false);
    expect(paysCreators.test('each sale stays, to account for the money')).toBe(
      true,
    );
    const twins = opened.filter((key) => key.endsWith('Payouts'));
    // The sixth is a suspension's (premium 0105): its held creator money.
    expect(twins).toHaveLength(6);
    const same = LOCALES.flatMap(({ code }) =>
      twins
        .filter(
          (twin) =>
            translate(code, twin) ===
            translate(code, twin.replace(/Payouts$/, '') as typeof twin),
        )
        .map((twin) => `${code} ${twin}`),
    );
    expect(same).toEqual([]);
  });

  /**
   * A placeholder the document does not fill reaches the reader as
   * "{computers}" in the middle of a promise. Every language, every line the
   * document says, filled from the same values the page uses.
   */
  it('fill every number they quote, in every language', () => {
    const said = [
      ...TERMS_HIGHLIGHTS.flatMap((item) => [item.title, item.body]),
      ...keysOf(OPEN),
      ...keysOf(CLOSED),
    ];
    const values = termsValues();
    const unfilled = LOCALES.flatMap(({ code }) =>
      said
        .map((key) => `${code} ${key}: ${translate(code, key, values)}`)
        .filter((line) => /\{\w+\}/.test(line)),
    );
    expect(unfilled).toEqual([]);
    // The positive control: an unknown placeholder is left as written, so the
    // check above can see one.
    expect(translate('en', 'terms.account.p4', {})).toMatch(/\{computers\}/);
  });

  /**
   * The terms tell a reader which switch lets an AI tool look at the Studio,
   * by the name the Studio's card wears. A card renamed in one place and not
   * the other sends the reader looking for a switch that is not there.
   */
  it('name the Studio’s AI link by its card’s own title, in every language', () => {
    expect(SHOWN.sections.flatMap((section) => section.lines)).toContain(
      'terms.elsewhere.p9',
    );
    const namesTheCard = (
      code: (typeof LOCALES)[number]['code'],
      key: 'terms.elsewhere.p9' | 'terms.elsewhere.p3',
    ) => translate(code, key).includes(translate(code, 'studio.agent.title'));
    const unnamed = LOCALES.filter(
      ({ code }) => !namesTheCard(code, 'terms.elsewhere.p9'),
    ).map(({ code }) => code);
    expect(unnamed).toEqual([]);
    // The positive control: a line that does not name the card is seen as
    // not naming it.
    expect(namesTheCard('en', 'terms.elsewhere.p3')).toBe(false);
  });

  /**
   * Help and What's New fetch films only after a press. Their disclosure
   * names the guide and its retry action, which remains available when
   * neither the introduction nor the film standing in for it can be reached.
   */
  it('name the Help video and its button as the guide shows them, in every language', () => {
    expect(SHOWN.sections.flatMap((section) => section.lines)).toContain(
      'terms.elsewhere.p10',
    );
    const namesTheVideo = (
      code: (typeof LOCALES)[number]['code'],
      key: 'terms.elsewhere.p10' | 'terms.elsewhere.p2',
    ) =>
      translate(code, key).includes(translate(code, 'help.title')) &&
      translate(code, key).includes(translate(code, 'help.video.retry'));
    const unnamed = LOCALES.filter(
      ({ code }) => !namesTheVideo(code, 'terms.elsewhere.p10'),
    ).map(({ code }) => code);
    expect(unnamed).toEqual([]);
    // The positive control: a line about another download is not read as
    // naming the video.
    expect(namesTheVideo('en', 'terms.elsewhere.p2')).toBe(false);
  });

  /**
   * A scene can carry 3D models, which an export and a publish send and the
   * Studio keeps. Every line that lists what a scene is made of has to name
   * them, in every language: a reader who is told "code, settings and
   * pictures" has not been told that a model of theirs leaves the computer.
   */
  it('name the 3D models a scene can carry, wherever a scene is listed', () => {
    // Per language, what that language calls them, as the terms say it.
    const models: Record<string, string> = {
      en: '3D models',
      es: 'modelos 3D',
      pt: 'modelos 3D',
      fr: 'modèles 3D',
      de: '3D-Modelle',
      it: 'modelli 3D',
      ru: '3D-модел',
      ko: '3D 모델',
      'zh-Hant': '3D 模型',
      zh: '3D 模型',
      ja: '3D モデル',
      hi: '3D मॉडल',
    };
    const listsAScene = [
      'terms.sent.sceneExport.what',
      'terms.never.p4',
      'terms.scenes.p6',
    ] as const;
    const silent = LOCALES.flatMap(({ code }) =>
      listsAScene
        .filter((key) => !translate(code, key).includes(models[code]))
        .map((key) => `${code} ${key}`),
    );
    expect(silent).toEqual([]);
    // The positive control: a line that lists nothing of a scene's contents
    // does not name them, so the check above can see a line that stops doing
    // so.
    expect(translate('en', 'terms.never.p2')).not.toContain(models.en);
  });

  /**
   * Eighteen since Buy Me a Coffee took the old membership's payments and
   * required it, and kept for the Plus subscription: terms that let a
   * younger person join would be a change of their own.
   */
  it('never admit anyone younger than the payment side allows', () => {
    expect(PLUS_MINIMUM_AGE).toBeGreaterThanOrEqual(18);
  });

  it('ask for an account before showing the terms page', () => {
    mockAccountState = { status: 'signed-out' };
    render(<AccountDialog onClose={jest.fn()} />);
    // Signed out, the panel is the sign-in (`AccountWelcome`), not the terms.
    expect(
      screen.getByRole('heading', { name: 'account.welcome.backTitle' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).toBeNull();
  });
});
