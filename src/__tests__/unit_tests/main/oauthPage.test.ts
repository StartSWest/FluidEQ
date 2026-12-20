/**
 * @jest-environment node
 */
import { BRAND_MARK, PRODUCT_NAME } from '../../../common/branding';
import { oauthPage } from '../../../main/account/oauthPage';
import BRAND_SQUIRCLE from '../../../renderer/components/brandSquircle';
import { buildWordmark } from '../../../renderer/shell/wordmark/wordmarkPen';

const done = () =>
  oauthPage('en', 'done', 'You are signed in', 'Close this tab.', {
    count: 1,
    line: 'New accounts start with 1 free credit.',
  });

/** The rules inside one at-rule, braces matched, for a page's style. */
const blockOf = (page: string, opener: string): string => {
  const start = page.indexOf(opener);
  if (start < 0) {
    return '';
  }
  let depth = 0;
  for (let i = start + opener.length - 1; i < page.length; i += 1) {
    if (page[i] === '{') {
      depth += 1;
    } else if (page[i] === '}') {
      depth -= 1;
      if (depth === 0) {
        return page.slice(start + opener.length, i);
      }
    }
  }
  return '';
};

const MOTION = '@media (prefers-reduced-motion:no-preference){';

describe('the page the browser shows after signing in', () => {
  it('writes what it is given as text, never as markup', () => {
    const page = oauthPage(
      'en"><x',
      'done',
      '<b>title</b>',
      'body & "quotes"',
      { count: 1, line: 'One <credit>.' },
    );
    expect(page).toContain('&lt;b&gt;title&lt;/b&gt;');
    expect(page).toContain('body &amp; &quot;quotes&quot;');
    expect(page).toContain('One &lt;credit&gt;.');
    expect(page).toContain('lang="en&quot;&gt;&lt;x"');
    expect(page).not.toContain('<b>title');
  });

  // Ivan, 2026-11-28: "match the app and handwritten title". The name is the
  // header's own broad pen, swept by the app's code, never a font.
  it('carries the header logo and the name in the broad pen', () => {
    const page = done();
    expect(page).toContain(`d="${buildWordmark().path}"`);
    expect(page).toMatch(
      new RegExp(
        `<svg class="word"[^>]*role="img" aria-label="${PRODUCT_NAME}"`,
      ),
    );
    expect(page).toContain(`d="${BRAND_SQUIRCLE}"`);
    expect(page).toContain(`d="${BRAND_MARK.path}"`);
    // The name in ordinary type, as the page used to set it, is gone.
    expect(page).not.toContain('<span class="eq">');
  });

  // Both loopback servers answer with a policy that refuses every load, and
  // the address can carry a sign-in code until this page replaces it.
  it('loads nothing, and leaves for fluideq.com alone without a referrer', () => {
    const page = done();
    expect(page).toContain(
      `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">`,
    );
    expect(page).toContain('<meta name="referrer" content="no-referrer">');
    expect(page).not.toMatch(/\bsrc=|@import|url\(\s*['"]?(https?:|\/\/)/i);
    expect(page.match(/\bhref="[^"]*"/g)).toEqual([
      'href="https://fluideq.com"',
    ]);
    expect(page).toMatch(/href="https:\/\/fluideq.com" rel="noreferrer"/);
  });

  it('says each outcome with its own mark', () => {
    const failed = oauthPage('en', 'failed', 'Did not finish', 'Try again.');
    const cancelled = oauthPage('en', 'cancelled', 'Cancelled', 'Nothing.');
    const page = done();
    expect(page).toContain('<div class="card done">');
    expect(failed).toContain('<div class="card failed">');
    expect(cancelled).toContain('<div class="card cancelled">');
    const marks = [page, failed, cancelled].map(
      (html) => /<svg class="glyph"[\s\S]*?<\/svg>/.exec(html)?.[0],
    );
    expect(new Set(marks).size).toBe(3);
    expect(marks[0]).toContain('M8 12.4');
    expect(marks[1]).toContain('M12 7.6');
    expect(marks[2]).toContain('M8.2 12h7.6');
  });

  it('invites with the coin and its count only when asked to', () => {
    const invite = /<div class="invite">([\s\S]*?)<\/div>/.exec(done())?.[1];
    expect(invite).toContain('<span class="coin"><svg');
    expect(invite).toContain('<b>1</b>');
    expect(invite).toContain('New accounts start with 1 free credit.');
    const failed = oauthPage('en', 'failed', 'Did not finish', 'Try again.');
    expect(failed).not.toContain('class="invite"');
    expect(failed).not.toContain('class="coin"');
  });

  // Ivan, 2026-11-19: "no dropshadow always clean". The logo's wave keeps
  // its glow inside the tile, as the header draws it; nothing casts one.
  it('casts no shadow anywhere', () => {
    const page = done();
    expect(page).not.toMatch(/box-shadow|text-shadow|filter:\s*drop-shadow/);
  });

  it('follows the browser between dark and light', () => {
    const page = done();
    expect(page).toContain(':root{color-scheme:dark light;');
    const light = blockOf(page, '@media (prefers-color-scheme:light){');
    ['--page', '--card', '--title', '--body', '--ink-to'].forEach((name) =>
      expect(light).toContain(`${name}:`),
    );
  });

  // A reader who asked for less motion must still see the name: the word is
  // hidden only by the animation that writes it in, which only plays where
  // motion is welcome. Before 2026-11-28 the page had one animation (the
  // coin); every one now lives in the same place.
  it('moves only where motion is welcome, and never hides anything otherwise', () => {
    const page = done();
    const motion = blockOf(page, MOTION);
    const outside = page.replace(motion, '');
    expect(motion).toMatch(/\.word\{clip-path:inset\(0 100% 0 0\);animation:/);
    expect(motion).toMatch(/\.wave\{[^}]*animation:/);
    expect(motion).toMatch(/\.coin\{animation:/);
    // Keyframes outside are inert until an animation names them; what must
    // never stand outside is an animation, or a start state that hides.
    expect(outside).not.toMatch(
      /animation:|clip-path:inset\(0 100%|stroke-dashoffset:(1|60)\b|opacity:0\b/,
    );
  });
});
