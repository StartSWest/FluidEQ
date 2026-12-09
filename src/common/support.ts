/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

/**
 * Optional "support the work" configuration.
 *
 * FluidEQ is GPLv3 and every feature is free. Contributing is a thank-you, not
 * a purchase: nothing in the app is gated behind it. The maker's note asks on
 * its own once a week until it is answered (`supportNote.ts`), and opens
 * whenever it is asked for; "I already support FluidEQ" there sets the flag
 * below.
 *
 * Deliberately nothing to do with the optional account in `accountConfig.ts`.
 * A contribution is a gift on the honour system: it buys no feature and
 * confers no status. If anything is ever sold on a subscription, it does not
 * belong on this flag - the whole reason this one can be self-declared is
 * that lying about it costs nobody anything.
 *
 * The Buy Me a Coffee page comes from a build-time environment variable (see
 * .env.example), never from a committed literal: a payment destination is
 * per-maintainer rather than per-project, so a fork that forgets to set its
 * own must offer no route for money rather than inherit somebody else's.
 * GitHub Sponsors is offered either way (`SponsorLink`).
 *
 * The card checkout and the crypto addresses the old support window could
 * show went with it (2026-12-08): no build ever set them, and the maker's
 * note that replaced it offers Buy Me a Coffee and GitHub Sponsors.
 */

/**
 * Where the "already contributed" flag lives.
 *
 * Spelled out rather than built from the product name: it is a key in a user's
 * existing localStorage, and a rebrand that renamed it would quietly forget who
 * had already contributed.
 *
 * A hosted page opens in the browser, so the app genuinely cannot tell whether
 * anyone paid. The flag is therefore self-declared and only thanks: nothing is
 * ever taken away, so there is no incentive to lie and no cost when someone
 * does.
 */
export const SUPPORT_CONTRIBUTED_KEY = 'fluideq.hasContributed';

export type SupportMethodId = 'coffee';

export interface ISupportConfig {
  /** A Buy Me a Coffee page (https://buymeacoffee.com/...) or Ko-fi. */
  coffeeUrl: string;
}

export interface ISupportEnv {
  FLUIDEQ_COFFEE_URL?: string;
}

/** Pure so the gating can be tested without touching the real environment. */
export const buildSupportConfig = (env: ISupportEnv): ISupportConfig => ({
  coffeeUrl: (env.FLUIDEQ_COFFEE_URL || '').trim(),
});

// Read as its own static member expression because that is what webpack's
// EnvironmentPlugin can substitute at build time. Passing `process.env`
// wholesale would leave nothing to replace and the renderer, which has no
// real process object, would come up empty.
export const SUPPORT_CONFIG: ISupportConfig = buildSupportConfig({
  FLUIDEQ_COFFEE_URL: process.env.FLUIDEQ_COFFEE_URL,
});

const isConfiguredUrl = (value: string, prefix: string): boolean => {
  const trimmed = value.trim();
  return trimmed.startsWith(prefix) && trimmed.length > prefix.length;
};

/**
 * The contribution methods this build actually has a destination for. https
 * only, so payment routing cannot be downgraded in transit.
 */
export const getSupportMethods = (
  config: ISupportConfig = SUPPORT_CONFIG,
): SupportMethodId[] =>
  isConfiguredUrl(config.coffeeUrl, 'https://') ? ['coffee'] : [];
