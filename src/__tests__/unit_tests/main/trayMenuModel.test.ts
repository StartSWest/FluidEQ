/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { loadLocale } from 'common/i18n';
import type { ITrayMenuState, TTrayMenuRow } from 'common/trayMenu';
import { trayMenuModel, type ITrayMenuFacts } from 'main/trayMenuModel';

/**
 * What the tray's menu offers (Ivan, 2026-12-13: "add nice options there
 * that make sense for users and the app"), as one list in the listener's
 * language. The rule that matters most: a switch or a page is offered only
 * while the app's window can answer it; what main does by itself (open,
 * recover, update, quit) is always there, because the tray is the surface
 * left when the window is the problem.
 */

const facts: ITrayMenuFacts = {
  locale: 'en',
  canInstall: false,
  canCheck: true,
  canRecover: true,
};

const state: ITrayMenuState = {
  power: { on: true, blocked: false },
  autoNormalize: { on: false, disabled: false },
  preset: 'Rock',
};

const model = (
  over: {
    facts?: Partial<ITrayMenuFacts>;
    state?: ITrayMenuState | undefined;
    mode?: 'app' | 'player';
  } = {},
) =>
  trayMenuModel({
    facts: { ...facts, ...over.facts },
    mode: over.mode ?? 'app',
    version: '2.7.0',
    state: 'state' in over ? over.state : state,
    look: { colours: {} },
  });

const acts = (rows: TTrayMenuRow[]) =>
  rows.map((row) => {
    if (row.kind === 'rule') {
      return '-';
    }
    return row.kind === 'transport' ? 'deck' : row.act;
  });

describe("the tray menu's rows", () => {
  it('offers the switches, the window, the pages and the app, in that order', () => {
    const drawn = model();
    expect(acts(drawn.rows)).toEqual([
      'power',
      'autoNormalize',
      '-',
      'open',
      'mode',
      'recover',
      '-',
      'store',
      'help',
      '-',
      'check',
      'quit',
    ]);
    expect(drawn.product).toBe('FluidEQ');
    expect(drawn.version).toBe('v2.7.0');
  });

  it('has no Store row while the Store part is switched off in the main menu', () => {
    const drawn = model({ facts: { hasStore: false } });
    expect(acts(drawn.rows)).not.toContain('store');
    // Help keeps its place, under the rule the Store shared with it.
    expect(acts(drawn.rows).slice(6, 8)).toEqual(['-', 'help']);
  });

  it('says the preset playing under the name, and what off means when off', () => {
    expect(model().status).toBe('Rock');
    expect(model().isOn).toBe(true);
    const off = model({
      state: { ...state, power: { on: false, blocked: false } },
    });
    expect(off.status).toBe('Nothing is processed');
    expect(off.isOn).toBe(false);
    expect(off.rows[0]).toMatchObject({
      kind: 'switch',
      act: 'power',
      label: 'FluidEQ off',
      on: false,
    });
  });

  it('shows what plays, with its three keys, only while something is loaded', () => {
    expect(acts(model().rows)).not.toContain('deck');
    const playing = model({
      state: {
        ...state,
        transport: {
          title: 'Midnight City',
          subtitle: 'M83',
          isPlaying: true,
          canToggle: true,
          canPrevious: false,
          canNext: true,
        },
      },
    });
    expect(acts(playing.rows).slice(0, 4)).toEqual([
      'power',
      'autoNormalize',
      'deck',
      '-',
    ]);
    expect(playing.rows[2]).toMatchObject({
      title: 'Midnight City',
      subtitle: 'M83',
      canPrevious: false,
      labels: {
        previous: 'Previous track',
        toggle: 'Play or pause',
        next: 'Next track',
      },
    });
  });

  it('puts a waiting update first, lit, and stops offering a check', () => {
    const drawn = model({ facts: { canInstall: true, canCheck: false } });
    expect(drawn.rows[0]).toMatchObject({
      kind: 'action',
      act: 'install',
      lit: true,
      label: 'Install update and restart',
    });
    expect(acts(drawn.rows).slice(0, 3)).toEqual(['install', '-', 'power']);
    expect(acts(drawn.rows)).not.toContain('check');
  });

  it('names the switch between the two windows by where it leads', () => {
    const find = (rows: TTrayMenuRow[]) =>
      rows.find((row) => row.kind === 'action' && row.act === 'mode');
    expect(find(model().rows)).toMatchObject({
      label: 'Switch to the compact player',
      icon: 'player',
    });
    expect(find(model({ mode: 'player' }).rows)).toMatchObject({
      label: 'Back to the full app',
      icon: 'app',
    });
  });

  // The window hung, crashed or not loaded yet: nothing that needs it.
  it('offers only what main does by itself while the window cannot answer', () => {
    const drawn = model({ state: undefined });
    expect(acts(drawn.rows)).toEqual([
      'open',
      'mode',
      'recover',
      '-',
      'check',
      'quit',
    ]);
    expect(drawn.status).toBe('');
  });

  it('leaves out what this build cannot do', () => {
    const drawn = model({
      state: undefined,
      facts: { canCheck: false, canRecover: false },
    });
    expect(acts(drawn.rows)).toEqual(['open', 'mode', '-', 'quit']);
  });

  it('speaks the language the window is in', async () => {
    // Main holds only English until a language is asked for.
    await loadLocale('es');
    const drawn = model({ facts: { locale: 'es' } });
    expect(drawn.lang).toBe('es');
    expect(drawn.rows[drawn.rows.length - 1]).toMatchObject({
      label: 'Salir de FluidEQ',
    });
  });
});
