/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The tray's menu on Linux (`main/linux/linuxTrayMenu.ts`): the rows of the
 * menu FluidEQ draws itself on Windows, as the list a Linux panel draws.
 * Linux had Open and Quit only (Ivan, 2026-12-20: "¿por qué no traes el sys
 * tray menu que trae Windows también para aquí?"). What is held here is that
 * every row of the model arrives, in its order, and presses what it names.
 */
import type { ITrayMenuState, TTrayMenuAct } from 'common/trayMenu';
import { linuxTrayShown, linuxTrayTemplate } from 'main/linux/linuxTrayMenu';
import { trayMenuModel } from 'main/trayMenuModel';

const playing: ITrayMenuState = {
  power: { on: true, blocked: false },
  autoNormalize: { on: false, disabled: false },
  preset: 'Rock & Roll',
  transport: {
    title: 'Mrs. Robinson',
    subtitle: 'Simon & Garfunkel',
    isPlaying: true,
    canToggle: true,
    canPrevious: false,
    canNext: true,
  },
};

const modelOf = (
  state: ITrayMenuState | undefined,
  facts: { canInstall?: boolean; canCheck?: boolean } = {},
) =>
  trayMenuModel({
    facts: {
      locale: 'en',
      canInstall: facts.canInstall ?? false,
      canCheck: facts.canCheck ?? true,
      canRecover: true,
    },
    mode: 'app',
    version: '3.0.0',
    state,
    look: { colours: {} },
  });

const labels = (state: ITrayMenuState | undefined) =>
  linuxTrayTemplate(modelOf(state), () => undefined).map((row) =>
    row.type === 'separator' ? '---' : row.label,
  );

describe('the tray menu a Linux panel draws', () => {
  it('holds everything the Windows menu does, in its order', () => {
    expect(labels(playing)).toEqual([
      'FluidEQ v3.0.0 · Rock && Roll',
      '---',
      'FluidEQ on',
      'Auto normalize',
      'Mrs. Robinson · Simon && Garfunkel',
      'Previous track',
      'Play or pause',
      'Next track',
      '---',
      'Open FluidEQ',
      'Switch to the compact player',
      'Recover the window',
      '---',
      'Plus',
      'Help',
      '---',
      'Check for updates',
      'Quit FluidEQ',
    ]);
  });

  it('offers only what main does by itself while the window has not spoken', () => {
    expect(labels(undefined)).toEqual([
      'FluidEQ v3.0.0',
      '---',
      'Open FluidEQ',
      'Switch to the compact player',
      'Recover the window',
      '---',
      'Check for updates',
      'Quit FluidEQ',
    ]);
  });

  it('shows the switches as check marks, and a blocked one as unpressable', () => {
    const rows = linuxTrayTemplate(
      modelOf({
        ...playing,
        power: { on: false, blocked: true },
        autoNormalize: { on: true, disabled: false },
      }),
      () => undefined,
    );
    const power = rows.find((row) => row.label === 'FluidEQ off');
    const auto = rows.find((row) => row.label === 'Auto normalize');
    expect(power).toMatchObject({
      type: 'checkbox',
      checked: false,
      enabled: false,
    });
    expect(auto).toMatchObject({
      type: 'checkbox',
      checked: true,
      enabled: true,
    });
  });

  it('greys the deck keys that have nowhere to go, and the heading', () => {
    const rows = linuxTrayTemplate(modelOf(playing), () => undefined);
    const enabled = (label: string) =>
      rows.find((row) => row.label === label)?.enabled;
    expect(enabled('Previous track')).toBe(false);
    expect(enabled('Play or pause')).toBe(true);
    expect(enabled('Next track')).toBe(true);
    expect(enabled('Mrs. Robinson · Simon && Garfunkel')).toBe(false);
    expect(rows[0].enabled).toBe(false);
    expect(rows[0].click).toBeUndefined();
  });

  it('presses what each row names', () => {
    const pressed: TTrayMenuAct[] = [];
    const rows = linuxTrayTemplate(
      modelOf(playing, { canInstall: true, canCheck: false }),
      (act) => pressed.push(act),
    );
    rows.forEach((row) => row.click?.());
    expect(pressed).toEqual([
      'install',
      'power',
      'autoNormalize',
      'previous',
      'toggle',
      'next',
      'open',
      'mode',
      'recover',
      'store',
      'help',
      'quit',
    ]);
  });

  it('puts the mark beside Open and the badged one beside a waiting update', () => {
    const rows = linuxTrayTemplate(
      modelOf(playing, { canInstall: true }),
      () => undefined,
      { open: 'MARK', install: 'BADGED' },
    );
    const withIcons = rows.filter((row) => row.icon !== undefined);
    expect(withIcons.map((row) => [row.label, row.icon])).toEqual([
      ['Install update and restart', 'BADGED'],
      ['Open FluidEQ', 'MARK'],
    ]);
  });

  it('cuts a title a panel would stretch its menu for', () => {
    const rows = linuxTrayTemplate(
      modelOf({
        ...playing,
        transport: {
          title: 'A'.repeat(200),
          isPlaying: true,
          canToggle: true,
          canPrevious: true,
          canNext: true,
        },
      }),
      () => undefined,
    );
    const title = rows.find((row) => row.label?.startsWith('AAA'));
    expect(title?.label).toHaveLength(56);
    expect(title?.label?.endsWith('…')).toBe(true);
  });

  it('reads the same for the same menu and differently once a switch moves', () => {
    const before = linuxTrayShown(modelOf(playing));
    expect(linuxTrayShown(modelOf({ ...playing }))).toBe(before);
    expect(
      linuxTrayShown(
        modelOf({ ...playing, power: { on: false, blocked: false } }),
      ),
    ).not.toBe(before);
    // The window's colours are not in a panel's menu: saying them again
    // must not hand the panel the menu again.
    expect(
      linuxTrayShown({
        ...modelOf(playing),
        look: { colours: { base: '#102030' } },
        mark: 'data:image/png;base64,AAAA',
      }),
    ).toBe(before);
  });
});
