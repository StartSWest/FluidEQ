/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The tray's menu, drawn by FluidEQ instead of by Windows (Ivan, 2026-12-13:
 * "make sure the context menu on systray also gets the theme cos is too
 * basic and ugly", "add icons and make that window same style as fluideq",
 * "also add nice options there that make sense for users and the app").
 *
 * A Windows menu takes no colour, no texture and no switch, so the menu is a
 * small window of its own (`main/trayMenu.ts`, `assets/tray-menu.html`). It
 * has none of the app's stylesheets behind it and must open with the app's
 * window hidden, minimised or hung, so main keeps what the window last said
 * and never waits on it:
 *
 *  - the look: the window's colours and, wearing a Store theme, its panes;
 *  - the quick state: the power switch, Auto normalize, what plays.
 *
 * The window says each again whenever it changes, and once more when asked
 * as the menu opens (a scene's tint moves the colours with nothing here to
 * hear it). Commands travel the other way, by name.
 */

/** Window → main: the colours. Only when they change; a theme's panes are pictures. */
export const TRAY_MENU_LOOK = 'tray-menu-look';
/** Window → main: the switches and what plays. */
export const TRAY_MENU_STATE = 'tray-menu-state';
/** Main → window: the menu is opening, say both again. */
export const TRAY_MENU_ASK = 'tray-menu-ask';
/** Main → window: something pressed in the menu that only the window can do. */
export const TRAY_MENU_COMMAND = 'tray-menu-command';

/**
 * The menu's own page and main, by name (`assets/tray-menu-preload.js`
 * holds the same five as plain text; `trayMenuPage.test.ts` keeps the two
 * the same).
 */
export const TRAY_MENU_PAGE = {
  model: 'tray-menu-page-model',
  ready: 'tray-menu-page-ready',
  drawn: 'tray-menu-page-drawn',
  act: 'tray-menu-page-act',
  close: 'tray-menu-page-close',
} as const;

export const TRAY_MENU_COMMANDS = [
  'autoNormalize',
  'previous',
  'toggle',
  'next',
  'store',
  'help',
] as const;
export type TTrayMenuCommand = (typeof TRAY_MENU_COMMANDS)[number];

export const isTrayMenuCommand = (value: unknown): value is TTrayMenuCommand =>
  TRAY_MENU_COMMANDS.some((command) => command === value);

/** The colours the menu's page declares, each read off the window's own token. */
export const TRAY_MENU_COLOURS = {
  base: '--surface-base',
  panel: '--surface-panel',
  text: '--text-primary',
  muted: '--text-muted',
  faint: '--text-faint',
  ink: '--ink',
  accent: '--accent',
  accentLight: '--accent-light',
  edge: '--edge-tint',
  active: '--active',
  onActive: '--on-active',
  // Where the handwritten name's ink starts (`SignalBrand.scss`).
  wordFrom: '--accent-start',
} as const;
export type TTrayMenuColour = keyof typeof TRAY_MENU_COLOURS;
const COLOUR_NAMES = Object.keys(TRAY_MENU_COLOURS) as TTrayMenuColour[];

/** A Store theme's panes, as the window's own stylesheet takes them (`lookPackCss.ts`). */
export interface ITrayMenuSurface {
  /** Background layers: gradients and pictures held as data URLs. */
  layers: string;
  /** How much of the pane's own colour lies over them, as a percentage. */
  veil: string;
  blend: string;
}

/**
 * The app's name as the window writes it: "FluidEQ" in the broad pen
 * (`shell/wordmark/wordmarkPen.ts`), one outline and the box it fills.
 * The menu's page draws it in the window's own ink; without it the name is
 * set in type.
 */
export interface ITrayMenuWord {
  path: string;
  box: [number, number, number, number];
}

export interface ITrayMenuLook {
  colours: Partial<Record<TTrayMenuColour, string>>;
  surface?: ITrayMenuSurface;
  word?: ITrayMenuWord;
}

export interface ITrayMenuTransport {
  title: string;
  subtitle?: string;
  isPlaying: boolean;
  canToggle: boolean;
  canPrevious: boolean;
  canNext: boolean;
}

export interface ITrayMenuState {
  power: { on: boolean; blocked: boolean };
  autoNormalize: { on: boolean; disabled: boolean };
  /** The preset playing, by the name the window shows. */
  preset?: string;
  /** Absent while nothing is loaded in any player. */
  transport?: ITrayMenuTransport;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Plainly a colour, as the window's tokens hold one: a hex, or a colour
 * function with numbers in it. These are written into a stylesheet at the
 * other end, where a value that does not parse silently unsets whatever
 * used it, so anything else does not travel.
 */
const COLOUR =
  /^(#[0-9a-fA-F]{3,8}|(?:rgba?|hsla?|oklch|oklab|color|color-mix)\([a-zA-Z0-9\s.,%/#()-]{1,160}\))$/;

export const isTrayMenuColour = (value: unknown): value is string =>
  typeof value === 'string' && COLOUR.test(value.trim());

/** A theme with every picture it may hold is a few megabytes of text. */
const MAX_LAYERS = 8_000_000;
const PICTURE = /url\("data:image\/(?:webp|png);base64,[A-Za-z0-9+/=]+"\)/g;
/** What is left of a layer list once its pictures are taken out: gradients. */
const GRADIENTS = /^[a-zA-Z0-9\s.,%/#()-]*$/;
const VEIL = /^\d{1,3}(?:\.\d+)?%$/;
const BLEND = /^[a-z-]{1,24}(?:\s*,\s*[a-z-]{1,24}){0,7}$/;

/**
 * A theme's layers hold pictures only as data and never an address: the
 * menu's page allows no other kind, and nothing here should hand it one.
 */
export const isTrayMenuSurface = (value: unknown): value is ITrayMenuSurface =>
  isRecord(value) &&
  typeof value.layers === 'string' &&
  value.layers.length > 0 &&
  value.layers.length <= MAX_LAYERS &&
  GRADIENTS.test(value.layers.replace(PICTURE, '')) &&
  typeof value.veil === 'string' &&
  VEIL.test(value.veil) &&
  typeof value.blend === 'string' &&
  BLEND.test(value.blend);

/** An outline as a pen writes one: move, line and curve commands over numbers. */
const OUTLINE = /^[MLHVCSQTAZmlhvcsqtaz0-9eE\s.,+-]{1,60000}$/;

export const isTrayMenuWord = (value: unknown): value is ITrayMenuWord =>
  isRecord(value) &&
  typeof value.path === 'string' &&
  OUTLINE.test(value.path) &&
  Array.isArray(value.box) &&
  value.box.length === 4 &&
  value.box.every(
    (side) => typeof side === 'number' && Number.isFinite(side),
  ) &&
  value.box[2] > 0 &&
  value.box[3] > 0;

/** What is usable of a look: a colour that is not one is left to the page's own. */
export const readTrayMenuLook = (value: unknown): ITrayMenuLook | undefined => {
  if (!isRecord(value) || !isRecord(value.colours)) {
    return undefined;
  }
  const said = value.colours;
  const colours: ITrayMenuLook['colours'] = {};
  COLOUR_NAMES.forEach((name) => {
    const colour = said[name];
    if (isTrayMenuColour(colour)) {
      colours[name] = colour.trim();
    }
  });
  return {
    colours,
    ...(isTrayMenuSurface(value.surface) ? { surface: value.surface } : {}),
    ...(isTrayMenuWord(value.word) ? { word: value.word } : {}),
  };
};

const MAX_WORDS = 240;
const words = (value: unknown): value is string =>
  typeof value === 'string' && value.length <= MAX_WORDS;

const isTransport = (value: unknown): value is ITrayMenuTransport =>
  isRecord(value) &&
  words(value.title) &&
  (value.subtitle === undefined || words(value.subtitle)) &&
  typeof value.isPlaying === 'boolean' &&
  typeof value.canToggle === 'boolean' &&
  typeof value.canPrevious === 'boolean' &&
  typeof value.canNext === 'boolean';

export const isTrayMenuState = (value: unknown): value is ITrayMenuState =>
  isRecord(value) &&
  isRecord(value.power) &&
  typeof value.power.on === 'boolean' &&
  typeof value.power.blocked === 'boolean' &&
  isRecord(value.autoNormalize) &&
  typeof value.autoNormalize.on === 'boolean' &&
  typeof value.autoNormalize.disabled === 'boolean' &&
  (value.preset === undefined || words(value.preset)) &&
  (value.transport === undefined || isTransport(value.transport));

/* ------------------------------------------------------------------ */
/* What main hands the menu's page: every word already in its language */
/* ------------------------------------------------------------------ */

/** The glyphs the page holds, by the names the app's own menus use. */
export type TTrayMenuIcon =
  | 'power'
  | 'level'
  | 'open'
  | 'app'
  | 'player'
  | 'recover'
  | 'plus'
  | 'guide'
  | 'download'
  | 'restart'
  | 'quit';

/** What a press in the menu asks for: the window's commands, and main's own. */
export const TRAY_MENU_ACTS = [
  ...TRAY_MENU_COMMANDS,
  // Main's own since the position is main's (`main/powerSwitch.ts`): it was
  // a command for the window, and did nothing while the window could not
  // answer.
  'power',
  'open',
  'mode',
  'recover',
  'install',
  'check',
  'quit',
] as const;
export type TTrayMenuAct = (typeof TRAY_MENU_ACTS)[number];

export const isTrayMenuAct = (value: unknown): value is TTrayMenuAct =>
  TRAY_MENU_ACTS.some((act) => act === value);

export type TTrayMenuRow =
  | { kind: 'rule' }
  | {
      kind: 'action';
      act: TTrayMenuAct;
      label: string;
      icon: TTrayMenuIcon;
      /** The one thing to press: an update waiting to be installed. */
      lit?: boolean;
    }
  | {
      kind: 'switch';
      act: TTrayMenuAct;
      label: string;
      /** The line under it: what the switch's position means right now. */
      detail?: string;
      icon: TTrayMenuIcon;
      on: boolean;
      disabled: boolean;
    }
  | {
      kind: 'transport';
      title: string;
      subtitle?: string;
      isPlaying: boolean;
      canToggle: boolean;
      canPrevious: boolean;
      canNext: boolean;
      labels: { previous: string; toggle: string; next: string };
    };

export interface ITrayMenuModel {
  lang: string;
  product: string;
  version: string;
  /** Under the name: on or off, and the preset playing. */
  status: string;
  isOn: boolean;
  /** The app's mark as the tray wears it, a PNG data URL. */
  mark?: string;
  look: ITrayMenuLook;
  rows: TTrayMenuRow[];
}

export interface ITrayMenuSize {
  width: number;
  height: number;
}

export const isTrayMenuSize = (value: unknown): value is ITrayMenuSize =>
  isRecord(value) &&
  typeof value.width === 'number' &&
  typeof value.height === 'number' &&
  Number.isFinite(value.width) &&
  Number.isFinite(value.height) &&
  value.width >= 120 &&
  value.width <= 640 &&
  value.height >= 40 &&
  value.height <= 1200;

interface IPoint {
  x: number;
  y: number;
}
interface IArea extends IPoint {
  width: number;
  height: number;
}

/** Kept off the screen's edge, as Windows keeps its own menus. */
const EDGE = 8;

/**
 * Where the menu opens: a corner on the pointer, growing away from the
 * nearest edges of the screen it is on, as a Windows menu does. The pointer
 * is over the tray, so with the taskbar along the bottom that is up and to
 * the left; along the top or a side it opens the other way by the same rule.
 * Then held inside the screen's working area, whole.
 */
export const placeTrayMenu = (
  pointer: IPoint,
  size: ITrayMenuSize,
  area: IArea,
): IPoint => {
  const opensLeft = pointer.x > area.x + area.width / 2;
  const opensUp = pointer.y > area.y + area.height / 2;
  const x = opensLeft ? pointer.x - size.width : pointer.x;
  const y = opensUp ? pointer.y - size.height : pointer.y;
  const hold = (at: number, from: number, room: number, length: number) =>
    Math.round(
      Math.max(from + EDGE, Math.min(at, from + room - length - EDGE)),
    );
  return {
    x: hold(x, area.x, area.width, size.width),
    y: hold(y, area.y, area.height, size.height),
  };
};
