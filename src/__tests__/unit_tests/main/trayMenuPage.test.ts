/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { createHash } from 'crypto';
import fs from 'fs';
import path from 'path';
import {
  TRAY_MENU_ACTS,
  TRAY_MENU_COLOURS,
  TRAY_MENU_PAGE,
  type TTrayMenuIcon,
} from 'common/trayMenu';

/**
 * The tray menu's page and its preload are plain files in `assets/`, with
 * no bundler and no types between them and the rest of the app. Everything
 * they must agree on with `common/trayMenu.ts` is held here, because each
 * disagreement is silent: a script the policy refuses leaves an empty
 * window, a channel spelled another way is a press that does nothing, a
 * glyph the page does not hold is a row with the wrong icon.
 */
const ASSETS = path.join(__dirname, '../../../../assets');
const page = fs.readFileSync(path.join(ASSETS, 'tray-menu.html'), 'utf8');
const preload = fs.readFileSync(
  path.join(ASSETS, 'tray-menu-preload.js'),
  'utf8',
);

const scriptText = (html: string): string => {
  const found = html.match(/<script>([\s\S]*?)<\/script>/);
  if (!found) {
    throw new Error('the page has no inline script');
  }
  return found[1];
};

const hashOf = (text: string): string =>
  `sha256-${createHash('sha256').update(text, 'utf8').digest('base64')}`;

const policy = (html: string): string => {
  const found = html.match(
    /http-equiv="Content-Security-Policy"\s*\n?\s*content="([^"]*)"/,
  );
  if (!found) {
    throw new Error('the page has no content policy');
  }
  return found[1];
};

describe("the tray menu's page", () => {
  it('admits its own script, so the menu draws anything at all', () => {
    expect(policy(page)).toContain(`'${hashOf(scriptText(page))}'`);
  });

  // The positive control: a page whose script changed without its policy
  // must not pass the check above.
  it('would notice a script the policy does not admit', () => {
    const edited = page.replace(
      '</script>',
      '  window.somethingElse = true;\n    </script>',
    );
    expect(edited).not.toEqual(page);
    expect(policy(edited)).not.toContain(`'${hashOf(scriptText(edited))}'`);
  });

  it('reaches nothing outside itself', () => {
    const rules = policy(page);
    expect(rules).toContain("default-src 'none'");
    expect(rules).toContain('img-src data:');
    expect(rules).not.toMatch(/https?:/);
    expect(rules).not.toContain("'unsafe-eval'");
    expect(rules.match(/script-src[^;]*/)?.[0]).not.toContain(
      "'unsafe-inline'",
    );
    expect(page).not.toMatch(/\b(?:setTimeout|setInterval)\b/);
  });

  it('holds a glyph for every icon a row can name', () => {
    const icons: Record<TTrayMenuIcon, true> = {
      power: true,
      level: true,
      open: true,
      app: true,
      player: true,
      recover: true,
      store: true,
      guide: true,
      download: true,
      restart: true,
      quit: true,
    };
    const held = scriptText(page).match(/const ICONS = \{([\s\S]*?)\n\s*\};/);
    expect(held).not.toBeNull();
    const names = [...(held?.[1] ?? '').matchAll(/^\s*(\w+):/gm)].map(
      (found) => found[1],
    );
    expect(names.sort()).toEqual(Object.keys(icons).sort());
  });

  it('declares every colour the window says, under the same names', () => {
    Object.keys(TRAY_MENU_COLOURS).forEach((name) => {
      expect(page).toContain(`--c-${name}:`);
      expect(scriptText(page)).toContain(`'${name}'`);
    });
  });
});

describe("the tray menu's preload", () => {
  it('speaks on the channels main listens on, and no others', () => {
    const named = [...preload.matchAll(/'(tray-menu-page-[a-z]+)'/g)].map(
      (found) => found[1],
    );
    expect(named.sort()).toEqual(Object.values(TRAY_MENU_PAGE).sort());
  });

  it('hands the page five calls and nothing else of Electron', () => {
    const exposed = preload.match(
      /exposeInMainWorld\('trayMenu', \{([\s\S]*)\}\);/,
    );
    const calls = [...(exposed?.[1] ?? '').matchAll(/^ {2}(\w+):/gm)].map(
      (found) => found[1],
    );
    expect(calls.sort()).toEqual(['act', 'close', 'drawn', 'onModel', 'ready']);
    expect(preload).not.toMatch(/ipcRenderer\.(invoke|sendSync)/);
  });

  // Every press the page can send is one main knows by name.
  it('has a row for nothing main would refuse', () => {
    expect(TRAY_MENU_ACTS).toContain('power');
    expect(new Set(TRAY_MENU_ACTS).size).toBe(TRAY_MENU_ACTS.length);
  });
});
