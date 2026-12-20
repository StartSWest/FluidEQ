/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type {
  ITrayMenuModel,
  TTrayMenuAct,
  TTrayMenuRow,
} from '../../common/trayMenu';

/**
 * The tray's menu on Linux: every row of the menu FluidEQ draws itself on
 * Windows (`trayMenuModel.ts`), handed to the system as a list.
 *
 * WHY A LIST AND NOT THAT WINDOW. A Linux tray icon is a StatusNotifierItem:
 * the panel owns the click. GNOME's indicator extension, Plasma and Xfce
 * each open the menu the app published and draw it themselves; the app
 * hears "activate" (on GNOME a double click) and nothing else, never the
 * click that opens the menu, and a finger opens that published menu only.
 * A window of FluidEQ's own would have no click to open on. So Linux had
 * been left with Open and Quit (Ivan, 2026-12-20: "¿por qué no traes el
 * sys tray menu que trae Windows también para aquí?"); now what the menu
 * does is the same on both, and how it is drawn is the panel's.
 *
 * Pure, so the order and the wording are a test's to hold
 * (`linuxTrayMenu.test.ts`).
 */

/** One row of the system's menu, as Electron's template takes it. */
export interface ILinuxTrayRow<TIcon> {
  label?: string;
  type?: 'separator' | 'checkbox';
  checked?: boolean;
  enabled?: boolean;
  icon?: TIcon;
  click?: () => void;
}

/** The app's mark beside Open, and the badged one beside a waiting update. */
export interface ILinuxTrayIcons<TIcon> {
  open?: TIcon;
  install?: TIcon;
}

/** A panel's menu is as wide as its longest row: a long title is cut. */
const MAX_PLAYING = 56;

/**
 * A label as the menu takes it. Electron reads `&` as "the next letter is
 * the shortcut" and drops it, so a title like "Simon & Garfunkel" lost its
 * ampersand; doubled, it is the character.
 */
const worded = (text: string): string => text.replace(/&/g, '&&');

const cut = (text: string): string =>
  text.length > MAX_PLAYING ? `${text.slice(0, MAX_PLAYING - 1)}…` : text;

const rowsOf = <TIcon>(
  row: TTrayMenuRow,
  press: (act: TTrayMenuAct) => void,
  icons: ILinuxTrayIcons<TIcon>,
): ILinuxTrayRow<TIcon>[] => {
  switch (row.kind) {
    case 'rule':
      return [{ type: 'separator' }];
    case 'switch':
      return [
        {
          type: 'checkbox',
          label: worded(row.label),
          checked: row.on,
          enabled: !row.disabled,
          click: () => press(row.act),
        },
      ];
    case 'transport':
      // What plays, then the deck's three keys, each a row: a panel's menu
      // has no row that holds three buttons.
      return [
        {
          label: worded(
            cut(row.subtitle ? `${row.title} · ${row.subtitle}` : row.title),
          ),
          enabled: false,
        },
        {
          label: worded(row.labels.previous),
          enabled: row.canPrevious,
          click: () => press('previous'),
        },
        {
          label: worded(row.labels.toggle),
          enabled: row.canToggle,
          click: () => press('toggle'),
        },
        {
          label: worded(row.labels.next),
          enabled: row.canNext,
          click: () => press('next'),
        },
      ];
    default: {
      const icon = row.act === 'open' ? icons.open : icons.install;
      const marked = row.act === 'open' || row.act === 'install';
      return [
        {
          label: worded(row.label),
          ...(marked && icon ? { icon } : {}),
          click: () => press(row.act),
        },
      ];
    }
  }
};

/**
 * The whole menu: the app's name, its version and what it is doing as a
 * heading nobody can press, then the rows.
 */
export const linuxTrayTemplate = <TIcon>(
  model: ITrayMenuModel,
  press: (act: TTrayMenuAct) => void,
  icons: ILinuxTrayIcons<TIcon> = {},
): ILinuxTrayRow<TIcon>[] => {
  const name = [model.product, model.version].filter(Boolean).join(' ');
  const heading = [name, model.status].filter(Boolean).join(' · ');
  return [
    { label: worded(heading), enabled: false },
    { type: 'separator' },
    ...model.rows.flatMap((row) => rowsOf(row, press, icons)),
  ];
};

/**
 * What of a menu is on screen, as text: two menus that read the same are
 * the same menu, and the panel is not handed it twice (a menu handed again
 * while it is open is redrawn under the finger).
 */
export const linuxTrayShown = (model: ITrayMenuModel): string =>
  JSON.stringify(linuxTrayTemplate(model, () => undefined));
