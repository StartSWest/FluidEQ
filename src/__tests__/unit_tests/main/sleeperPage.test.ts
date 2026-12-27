/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The page a window sleeps on (`main/sleeperPage.ts`): all of it in its
 * address, so that it is a page of no site and gets a process of its own;
 * and what its few lines do, run here as the page runs them.
 */

import { createHash } from 'crypto';
import { REST_PICTURE_ID } from 'common/restPicture';
import {
  WINDOW_REST_PICTURE_CHANNEL,
  WINDOW_REST_READY_CHANNEL,
  WINDOW_REST_SHOWN_CHANNEL,
  WINDOW_WOKE_CHANNEL,
} from 'common/windowMode';
import { isSleeperPage, sleeperPageUrl } from 'main/sleeperPage';

const PICTURE = 'data:image/jpeg;base64,AAAA';

/** The page written in a sleeper's address. */
const pageOf = (url: string) =>
  decodeURIComponent(url.slice(url.indexOf(',') + 1));
const scriptOf = (page: string) =>
  /<script>([\s\S]*)<\/script>/.exec(page)?.[1] ?? '';
const policyOf = (page: string) =>
  /http-equiv="Content-Security-Policy" content="([^"]*)"/.exec(page)?.[1] ??
  '';

const turns = async () => {
  for (let turn = 0; turn < 6; turn += 1) {
    await Promise.resolve();
  }
};

type THeard = (...args: unknown[]) => void;

/**
 * The sleeper's own script, run in this document as its page runs it, with
 * a bridge to main that keeps what is said over it.
 */
const sleeper = ({ bridge = true } = {}) => {
  const said: string[] = [];
  const heard = new Map<string, THeard>();
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: bridge
      ? {
          ipcRenderer: {
            sendMessage: (channel: string) => {
              said.push(channel);
            },
            on: (channel: string, listener: THeard) => {
              heard.set(channel, listener);
            },
          },
        }
      : undefined,
  });
  const element = document.createElement('script');
  element.textContent = scriptOf(pageOf(sleeperPageUrl('#101820')));
  document.body.append(element);
  return {
    said,
    /** Main's word to the sleeper. */
    tell: (channel: string, ...args: unknown[]) =>
      heard.get(channel)?.(...args),
    picture: () => document.getElementById(REST_PICTURE_ID),
  };
};

let isHidden = false;

beforeEach(() => {
  document.body.replaceChildren();
  isHidden = false;
  Object.defineProperty(document, 'hidden', {
    configurable: true,
    get: () => isHidden,
  });
});

describe('the sleeper’s address', () => {
  it('is a page of no site, which is what gets it a process of its own', () => {
    const url = sleeperPageUrl('#101820');
    expect(url.startsWith('data:text/html;charset=utf-8,')).toBe(true);
    expect(isSleeperPage(url)).toBe(true);
    // The app's own addresses, packaged and in development, are not.
    expect(isSleeperPage('file:///C:/app/index.html?windowMode=player')).toBe(
      false,
    );
    expect(isSleeperPage('http://localhost:1212/index.html')).toBe(false);
  });

  it('stands on the window’s ground, and on black for anything that is no colour', () => {
    expect(pageOf(sleeperPageUrl('#101820'))).toContain('background:#101820');
    expect(pageOf(sleeperPageUrl('#10182080'))).toContain(
      'background:#10182080',
    );
    const forged = pageOf(
      sleeperPageUrl('red}</style><script>alert(1)</script>'),
    );
    expect(forged).toContain('background:#000000');
    expect(forged).not.toContain('alert(1)');
  });

  it('lets its own script run, by its exact letters, and nothing else', () => {
    const page = pageOf(sleeperPageUrl('#101820'));
    const letters = createHash('sha256')
      .update(scriptOf(page))
      .digest('base64');
    const policy = policyOf(page).split('; ');
    expect(policy).toContain(`script-src 'sha256-${letters}'`);
    expect(policy).toContain("default-src 'none'");
    // A picture handed to it over the bridge is all it may show.
    expect(policy).toContain('img-src data:');
    expect(scriptOf(page)).not.toBe('');
  });
});

describe('what the sleeper does', () => {
  it('asks for its picture as soon as it listens', () => {
    const { said } = sleeper();
    expect(said).toEqual([WINDOW_REST_READY_CHANNEL]);
  });

  it('shows the picture it is handed, and says it is in place once it has loaded', async () => {
    const { said, tell, picture } = sleeper();
    tell(WINDOW_REST_PICTURE_CHANNEL, PICTURE);
    expect(picture()?.getAttribute('src')).toBe(PICTURE);
    // Not before: main has a frame drawn on this word, and it would be an
    // empty one. And not on anything a page out of sight never gets to: no
    // picture is decoded in this document, as in one nobody sees.
    await turns();
    expect(said).toEqual([WINDOW_REST_READY_CHANNEL]);
    picture()?.dispatchEvent(new Event('load'));
    expect(said).toEqual([
      WINDOW_REST_READY_CHANNEL,
      WINDOW_REST_SHOWN_CHANNEL,
    ]);
    // Handed again, it is the same picture: not a second one over it.
    tell(WINDOW_REST_PICTURE_CHANNEL, PICTURE);
    expect(document.querySelectorAll('img')).toHaveLength(1);
  });

  it('stays on its ground where there is no picture, or one that cannot be drawn', async () => {
    const none = sleeper();
    none.tell(WINDOW_REST_PICTURE_CHANNEL, '');
    none.tell(WINDOW_REST_PICTURE_CHANNEL, 7);
    await turns();
    expect(none.picture()).toBeNull();
    expect(none.said).toEqual([WINDOW_REST_READY_CHANNEL]);

    document.body.replaceChildren();
    const broken = sleeper();
    broken.tell(WINDOW_REST_PICTURE_CHANNEL, PICTURE);
    broken.picture()?.dispatchEvent(new Event('error'));
    expect(broken.picture()).toBeNull();
    expect(broken.said).toEqual([WINDOW_REST_READY_CHANNEL]);
  });

  it('says so when it comes into sight, or a pointer or a key reaches it', () => {
    const { said } = sleeper();
    const woke = () =>
      said.filter((channel) => channel === WINDOW_WOKE_CHANNEL).length;
    // Going out of sight is no waking.
    isHidden = true;
    document.dispatchEvent(new Event('visibilitychange'));
    expect(woke()).toBe(0);
    isHidden = false;
    document.dispatchEvent(new Event('visibilitychange'));
    expect(woke()).toBe(1);
    window.dispatchEvent(new Event('pointerdown'));
    expect(woke()).toBe(2);
    window.dispatchEvent(new Event('keydown'));
    expect(woke()).toBe(3);
  });

  it('does nothing, and breaks nothing, with no bridge to main', () => {
    const { said, picture } = sleeper({ bridge: false });
    expect(said).toEqual([]);
    expect(picture()).toBeNull();
  });
});
