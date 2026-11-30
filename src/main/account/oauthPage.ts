/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { BRAND_MARK, PRODUCT_NAME } from '../../common/branding';
import brandLockup from './oauthPageBrand';

const escapeHtml = (text: string) =>
  text.replace(
    /[&<>"']/g,
    (character) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[character] ?? character,
  );

/**
 * What the page says happened. Each is a ring with a mark that draws itself
 * in, in the colour the app gives that outcome.
 */
const GLYPHS = {
  // A tick: done.
  done: '<path class="mark-in" pathLength="1" d="M8 12.4l2.7 2.7L16.2 9.4"/>',
  // A bar and a dot: something went wrong, and there is something to read.
  failed:
    '<path class="mark-in" pathLength="1" d="M12 7.6v5.2"/><path d="M12 16.3v.1"/>',
  // A level bar: stopped, nothing changed.
  cancelled: '<path class="mark-in" pathLength="1" d="M8.2 12h7.6"/>',
} as const;

export type TOAuthPageTone = keyof typeof GLYPHS;

/**
 * The credit as the app draws it (`CoinGlyph`, `CreditCoin`): the struck
 * disc with its edge under it, the polished band, the deep field and the
 * app icon's wave, in the shipped teal.
 */
const coinSvg = `<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
<defs>
<linearGradient id="cb" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff"/><stop offset=".3" stop-color="#a1fcff"/><stop offset=".7" stop-color="#1bdee7"/><stop offset="1" stop-color="#a1fcff"/></linearGradient>
<linearGradient id="ce" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#0e6a6e"/><stop offset="1" stop-color="#062a2c"/></linearGradient>
<radialGradient id="cf" cx=".4" cy=".35" r=".75"><stop stop-color="#11414a"/><stop offset="1" stop-color="#07141c"/></radialGradient>
</defs>
<circle cx="10" cy="11.1" r="8" fill="url(#ce)"/>
<circle cx="10" cy="9.4" r="8" fill="url(#cb)"/>
<circle cx="10" cy="9.4" r="6.1" fill="url(#cf)"/>
<circle cx="10" cy="9.4" r="6.1" fill="none" stroke="rgba(161,252,255,.45)" stroke-width=".5"/>
<path d="${BRAND_MARK.path}" transform="translate(5.2 4.6) scale(.2)" fill="none" stroke="#a1fcff" stroke-width="5.2" stroke-linecap="round"/>
<ellipse cx="7" cy="5.4" rx="2.6" ry="1.3" transform="rotate(-30 7 5.4)" fill="#fff" opacity=".45"/>
</svg>`;

/**
 * Under "You are signed in": the coin with its count, and what a new account
 * starts with (Ivan, 2026-11-13: "put the 3D coin and the enjoy-your-3-free-
 * credits thing, we need to invite the user"). Worded as true for everyone:
 * the page is served on this computer with no account data, so it cannot know
 * whether this account is new or its credits already claimed.
 */
export interface IOAuthInvite {
  count: number;
  line: string;
}

/**
 * Two schemes, following the browser's, one set of properties each. The
 * card, its edge and the text are the account emails'
 * (`fluideq-premium/supabase/templates`), so the mail that brought somebody
 * here and the page they land on are one family. The invite is a step of
 * light on the card with no edge of its own and nothing casts a shadow
 * (Ivan, 2026-11-19: "no dropshadow always clean"). On a light page the
 * name's run, the rule and the outcome colours are deepened to read on white
 * (contrast measured: body 7.5:1, muted 4.8:1, every outcome over 4.5:1).
 */
const STYLE = `
:root{color-scheme:dark light;
--page:#070d14;--light:rgba(0,229,207,.10);--card:#0d1d2c;--card-light:rgba(0,229,207,.07);--edge:#1e3a52;--panel:#13293b;
--title:#ecf6fb;--body:#bdd2e1;--muted:#7d97ab;
--ink-from:#67f1b7;--ink-mid:#00e5cf;--ink-to:#54ff8a;
--done:#00e5cf;--failed:#ffb86b;--cancelled:#9db1c0}
@media (prefers-color-scheme:light){:root{
--page:#f2f6f9;--light:rgba(0,190,172,.12);--card:#fff;--card-light:rgba(0,190,172,.07);--edge:#d6e2ea;--panel:#eaf5f4;
--title:#0b1a24;--body:#3f5868;--muted:#5d7686;
--ink-from:#049164;--ink-mid:#009181;--ink-to:#009639;
--done:#007f73;--failed:#a65a00;--cancelled:#5d7686}}
*{box-sizing:border-box}
html,body{margin:0;min-height:100%}
body{display:grid;place-items:center;min-height:100vh;padding:32px 20px;color:var(--title);
background:radial-gradient(70% 55% at 50% 0%,var(--light),transparent 70%),var(--page);
font:15px/1.55 -apple-system,"Segoe UI",Ubuntu,Cantarell,"Noto Sans","DejaVu Sans",sans-serif;
font-variant-numeric:tabular-nums;-webkit-font-smoothing:antialiased}
main{width:min(440px,100%);text-align:center}
.card{padding:40px 32px 34px;border-radius:18px;border:1px solid var(--edge);
background:radial-gradient(90% 45% at 50% 0%,var(--card-light),transparent 70%),var(--card)}
.brand{display:flex;align-items:center;justify-content:center;gap:9px;height:50px}
.mark{flex:none;width:50px;height:50px}
.word{flex:none;height:41px;width:auto}
.ink-from{stop-color:var(--ink-from)}.ink-mid{stop-color:var(--ink-mid)}.ink-to{stop-color:var(--ink-to)}
.logo-1{stop-color:#67f1b7}.logo-2{stop-color:#61f0ba}.logo-3{stop-color:#5aefbd}.logo-4{stop-color:#53edbf}.logo-5{stop-color:#4cecc2}
.glow{flood-color:#5aefbd;flood-opacity:.7}
.rule{width:72px;height:2px;margin:26px auto 30px;border-radius:2px;
background:linear-gradient(90deg,transparent,var(--ink-mid) 30%,var(--ink-to) 70%,transparent)}
.glyph{display:block;width:44px;height:44px;margin:0 auto 14px;fill:none;stroke:var(--tone);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.glyph circle{stroke-width:1.5;fill:color-mix(in srgb,var(--tone) 12%,transparent)}
.done{--tone:var(--done)}.failed{--tone:var(--failed)}.cancelled{--tone:var(--cancelled)}
h1{margin:0 0 8px;font-size:23px;font-weight:700;line-height:1.3;letter-spacing:-.005em;text-wrap:balance}
p{margin:0 auto;max-width:40ch;color:var(--body);text-wrap:pretty}
.invite{display:flex;align-items:center;gap:16px;margin-top:28px;padding:16px 18px;border-radius:14px;text-align:left;
background:var(--panel)}
.coin{position:relative;flex:none;width:52px;height:52px}
.coin svg{display:block;width:100%;height:100%}
.coin b{position:absolute;right:-6px;bottom:-4px;display:grid;place-items:center;min-width:24px;height:24px;padding:0 5px;border-radius:999px;
border:3px solid var(--panel);background:linear-gradient(160deg,#fff -40%,#a1fcff 45%,#1bdee7);color:#04211d;font-size:13px;font-weight:700;line-height:1}
.invite p{margin:0;max-width:none;color:var(--title);font-weight:600;font-size:14.5px;line-height:1.5}
.site{display:inline-block;margin-top:18px;padding:6px 10px;color:var(--muted);font-size:12.5px;text-decoration:none;border-radius:8px}
.site:hover,.site:focus-visible{color:var(--body)}
.site:focus-visible{outline:2px solid var(--done);outline-offset:1px}
@media (max-width:420px){body{padding:20px 14px}.card{padding:32px 20px 28px}
.brand{height:44px;gap:8px}.mark{width:44px;height:44px}.word{height:36px}h1{font-size:21px}.invite{gap:14px;padding:14px}}
@media (prefers-reduced-motion:no-preference){
.wave{stroke-dasharray:60;stroke-dashoffset:60;animation:draw .9s cubic-bezier(.3,.7,0,1) .15s forwards}
.glint{opacity:0;animation:show .4s ease 1s forwards}
.word{clip-path:inset(0 100% 0 0);animation:write 1.1s cubic-bezier(.45,.05,.2,1) .35s forwards}
.mark-in{stroke-dasharray:1;stroke-dashoffset:1;animation:draw .5s cubic-bezier(.3,.7,0,1) .9s forwards}
.coin{animation:float 6s ease-in-out 1.4s infinite}}
@keyframes draw{to{stroke-dashoffset:0}}
@keyframes show{to{opacity:1}}
@keyframes write{to{clip-path:inset(0)}}
@keyframes float{50%{transform:translateY(-3px) rotate(3deg)}}
`;

/**
 * The browser tab's last page after signing in, with Google for the account
 * or with GitHub for the forum: FluidEQ's handwritten name, what happened and
 * what to do, in the reader's language. Served by the app's own loopback
 * servers (`oauthLoopback.ts`, `githubOAuth.ts`), never by a sign-in service,
 * in one file with nothing to fetch, so the page's own policy can refuse
 * everything; the address can carry a code until this page replaces it, so
 * it sends no referrer anywhere, the one link out included.
 *
 * Ivan, 2026-11-28: "improve all screens when login in like this one to
 * match the app and handwritten title".
 */
export const oauthPage = (
  lang: string,
  tone: TOAuthPageTone,
  title: string,
  body: string,
  invite?: IOAuthInvite,
): string => `<!doctype html>
<html lang="${escapeHtml(lang)}"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<meta name="referrer" content="no-referrer">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)} · ${escapeHtml(PRODUCT_NAME)}</title>
<style>${STYLE}</style></head>
<body><main>
<div class="card ${tone}">
${brandLockup()}
<div class="rule"></div>
<svg class="glyph" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="10.25"/>${GLYPHS[tone]}</svg>
<h1>${escapeHtml(title)}</h1>
<p>${escapeHtml(body)}</p>
${invite ? `<div class="invite"><span class="coin">${coinSvg}<b>${invite.count}</b></span><p>${escapeHtml(invite.line)}</p></div>` : ''}
</div>
<a class="site" href="https://fluideq.com" rel="noreferrer">fluideq.com</a>
</main></body></html>`;
