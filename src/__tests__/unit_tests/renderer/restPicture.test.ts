/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The picture a window comes back behind (`common/restPicture.ts`,
 * `renderer/shell/restPicture.ts`): kept by the page that is taken away,
 * shown by the page loaded later before the app's script has been read, and
 * taken off once the app has drawn itself. And the three places that have to
 * agree for the script written into the page to run at all: its letters, the
 * window's policy, and the page it is written into.
 */

import { createHash } from 'crypto';
import fs from 'fs';
import path from 'path';
import {
  REST_PICTURE_ID,
  REST_PICTURE_KEY,
  REST_PICTURE_SCRIPT,
} from 'common/restPicture';
import contentSecurityPolicy from 'main/contentSecurityPolicy';
import { dropRestPicture, keepRestPicture } from 'renderer/shell/restPicture';

const PICTURE = 'data:image/jpeg;base64,AAAA';

/** The script, run in this document as the page runs it: written into it. */
const pageLoads = () => {
  const element = document.createElement('script');
  element.textContent = REST_PICTURE_SCRIPT;
  document.body.append(element);
};
const shown = () => document.getElementById(REST_PICTURE_ID);
const source = (file: string) =>
  fs.readFileSync(path.join(process.cwd(), file), 'utf8');

beforeEach(() => {
  document.body.replaceChildren();
  window.sessionStorage.clear();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('the page that is taken away', () => {
  it('keeps the picture for the page that is loaded in its place', () => {
    expect(keepRestPicture(PICTURE)).toBe(true);
    expect(window.sessionStorage.getItem(REST_PICTURE_KEY)).toBe(PICTURE);
  });

  it('forgets the one it kept when given none, or anything that is no picture', () => {
    keepRestPicture(PICTURE);
    expect(keepRestPicture('')).toBe(true);
    expect(window.sessionStorage.getItem(REST_PICTURE_KEY)).toBeNull();
    keepRestPicture(PICTURE);
    keepRestPicture({ not: 'a picture' });
    expect(window.sessionStorage.getItem(REST_PICTURE_KEY)).toBeNull();
  });

  it('says so when it could not be kept, and breaks nothing', () => {
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    expect(keepRestPicture(PICTURE)).toBe(false);
  });
});

describe('the page loaded when the window is wanted', () => {
  it('shows the picture that was kept, over everything and out of the hand’s way', () => {
    keepRestPicture(PICTURE);
    pageLoads();
    const picture = shown();
    expect(picture?.getAttribute('src')).toBe(PICTURE);
    expect(picture?.style.position).toBe('fixed');
    expect(picture?.style.zIndex).toBe('2147483647');
    expect(picture?.style.pointerEvents).toBe('none');
    // Nothing for a screen reader: what is under it is the app, a moment later.
    expect(picture?.getAttribute('aria-hidden')).toBe('true');
  });

  it('shows it once: a page loaded again for any other reason comes up as itself', () => {
    keepRestPicture(PICTURE);
    pageLoads();
    expect(window.sessionStorage.getItem(REST_PICTURE_KEY)).toBeNull();
    dropRestPicture();
    pageLoads();
    expect(shown()).toBeNull();
  });

  it('shows nothing where nothing was kept, or where its storage is refused', () => {
    pageLoads();
    expect(shown()).toBeNull();

    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    expect(pageLoads).not.toThrow();
    expect(shown()).toBeNull();
  });

  it('has the picture taken off once the app has drawn itself', () => {
    keepRestPicture(PICTURE);
    pageLoads();
    expect(shown()).not.toBeNull();
    dropRestPicture();
    expect(shown()).toBeNull();
    // With none over it, there is nothing to take off.
    expect(dropRestPicture).not.toThrow();
  });
});

describe('the script written into the page', () => {
  const letters = `'sha256-${createHash('sha256')
    .update(REST_PICTURE_SCRIPT)
    .digest('base64')}'`;
  const scripts = (isDebug: boolean) =>
    contentSecurityPolicy(isDebug)
      .split('; ')
      .find((directive) => directive.startsWith('script-src '))
      ?.split(' ') ?? [];

  it('is let run by the window’s policy, by its exact letters, in both builds', () => {
    // Refused, the window comes back empty for a second and nothing says why.
    expect(scripts(false)).toContain(letters);
    expect(scripts(true)).toContain(letters);
    // And only that one: every other script written into a page stays refused.
    expect(scripts(false)).not.toContain("'unsafe-inline'");
    expect(
      scripts(false).filter((each) => each.startsWith("'sha256-")),
    ).toEqual([letters]);
  });

  it('is written into the page ahead of the app, letter for letter', () => {
    const page = source('src/renderer/index.ejs');
    // No space inside the tag: a policy names a script by all its letters.
    const hole =
      '<script><%= htmlWebpackPlugin.options.restPictureScript %></script>';
    expect(page).toContain(hole);
    expect(page.indexOf(hole)).toBeLessThan(page.indexOf('<div id="root">'));
  });

  it.each([
    '.erb/configs/webpack.config.renderer.prod.ts',
    '.erb/configs/webpack.config.renderer.dev.ts',
  ])('is handed to the page by %s, and left as it is written', (config) => {
    const build = source(config);
    expect(build).toContain('restPictureScript: REST_PICTURE_SCRIPT');
    // Pressed smaller by the build, its letters would no longer be the ones
    // the policy names.
    expect(build).not.toMatch(/minifyJS/);
  });
});
