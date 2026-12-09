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

import {
  SHARE_NETWORKS,
  buildAppShareText,
  carriesShareText,
  getShareUrl,
} from 'common/sharePost';
import { LOCALES, loadLocale, translate, type Translate } from 'common/i18n';

const REPO = 'https://github.com/StartSWest/FluidEQ';

const AUDIENCES = ['x', 'linkedin', 'facebook', 'copy'] as const;

/**
 * A post's length as X counts it: these code points count one, every other
 * (Chinese, Japanese and Korean among them) two, per X's own text library.
 */
const X_SINGLE = [
  [0, 4351],
  [8192, 8205],
  [8208, 8223],
  [8242, 8247],
];
const xLength = (text: string) =>
  [...text].reduce((total, character) => {
    const point = character.codePointAt(0) ?? 0;
    return (
      total +
      (X_SINGLE.some(([from, to]) => point >= from && point <= to) ? 1 : 2)
    );
  }, 0);

describe('the posts in every language', () => {
  // Every language but English is its own chunk; load them all first.
  beforeAll(() => Promise.all(LOCALES.map(({ code }) => loadLocale(code))));

  const postsIn = (code: (typeof LOCALES)[number]['code']) => {
    const t: Translate = (key, vars) => translate(code, key, vars);
    return AUDIENCES.map((audience) => buildAppShareText(t, audience));
  };

  it('says FluidEQ runs on Windows, macOS and Linux, never Windows alone', () => {
    LOCALES.forEach(({ code }) => {
      postsIn(code).forEach((post) => {
        expect(post).toContain('Windows');
        expect(post).toContain('macOS');
        expect(post).toContain('Linux');
        expect(post).not.toMatch(/for Windows(?! *,)|Windows 10 and 11/);
      });
    });
  });

  it('is written in the reader’s language, not English', () => {
    // Control: English carries its own sentence, and German does not.
    expect(postsIn('en')[0]).toContain('equaliser');
    expect(postsIn('de').join(' ')).not.toContain('equaliser');
    expect(postsIn('de')[0]).toContain('Equalizer');
  });

  it('fits X with the link attached, as X counts characters', () => {
    LOCALES.forEach(({ code }) => {
      const t: Translate = (key, vars) => translate(code, key, vars);
      const post = buildAppShareText(t, 'x');
      // The language rides along so a failure names it.
      expect([code, xLength(post) + 1 + 23 <= 280]).toEqual([code, true]);
    });
    // Control: a CJK character counts two, as X has it.
    expect(xLength('均衡器')).toBe(6);
  });

  it('leaves no placeholder unfilled, ends on its own words and names no feature the app renamed', () => {
    LOCALES.forEach(({ code }) => {
      postsIn(code).forEach((post) => {
        expect(post).not.toMatch(/\{\w+\}/);
        // The beat game's clause used to end every post; nothing trails now.
        expect(post).toBe(post.trim());
        expect(post).not.toContain('Smart EQ');
        expect(post).toContain('FluidEQ');
      });
    });
  });

  it('uses no em or en dash in any language', () => {
    LOCALES.forEach(({ code }) => {
      postsIn(code).forEach((post) => {
        expect(post).not.toMatch(/[–—]/);
      });
    });
  });
});

describe('getShareUrl', () => {
  it('gives X both the text and the link', () => {
    const url = getShareUrl('x', 'hello world', REPO);
    expect(url).toContain('text=hello%20world');
    expect(url).toContain(encodeURIComponent(REPO));
  });

  it('sends LinkedIn and Facebook the link only', () => {
    // Neither renders passed-in text any more. Including it would be writing
    // something on the user's behalf that they never get to see.
    (['linkedin', 'facebook'] as const).forEach((network) => {
      const url = getShareUrl(network, 'hello world', REPO);
      expect(url).toContain(encodeURIComponent(REPO));
      expect(url).not.toContain('hello');
    });
  });

  it('escapes text that would otherwise break the query', () => {
    const url = getShareUrl('x', 'a&b=c #tag', REPO);
    expect(url).toContain('%26');
    expect(url).not.toMatch(/text=[^&]*&b=/);
  });

  it('has a url for every network offered', () => {
    SHARE_NETWORKS.forEach((network) => {
      expect(getShareUrl(network.id, 'text', REPO)).toMatch(/^https:\/\//);
    });
  });
});

describe('carriesShareText', () => {
  it('is honest about which networks show the words', () => {
    // The UI puts a note on the ones that do not, so this is what decides
    // whether someone is told to paste it themselves.
    expect(carriesShareText('x')).toBe(true);
    expect(carriesShareText('linkedin')).toBe(false);
    expect(carriesShareText('facebook')).toBe(false);
  });
});
