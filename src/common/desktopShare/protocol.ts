/**
 * Desktop sharing between FluidWallpapers and FluidEQ, protocol version 2
 * (docs/superpowers/specs/2026-11-28-one-engine-design.md, §5): one app's
 * engine plays every screen at a time; the other reads and shows the same
 * desk, and takes the whole desktop over when the person sets a scene in it.
 * With `send` (engine priority: docs/superpowers/specs/
 * 2026-11-30-engine-priority.md), FluidWallpapers' engine plays whenever it
 * runs: FluidEQ sends it scenes, its own packs included, and never takes.
 * Here: the messages, their guards, the line framing and its limits, the
 * strings the handshake's proofs sign, the orders both apps settle things by,
 * and the rectangle rules that say which monitor a message means.
 *
 * SHARED WITH FLUIDEQ. This file is authored in FluidWallpapers and copied
 * byte for byte into FluidEQ at the same path (`src/common/desktopShare/`),
 * with `vectors.json` beside it. Change it here first, and keep both copies
 * equal: the conformance test in each repo reads the same vectors.
 *
 * Pure: no Electron, no Node built-ins, no imports. Nothing here keeps time:
 * no timer, timeout or rate window (both apps' rule); every bound is a count.
 */

// ─── Constants ──────────────────────────────────────────────────────────────

/** The protocol versions this copy speaks. v1 was never spoken by FluidEQ. */
export const PROTOCOL_VERSIONS: readonly number[] = [2];

/** The two apps. Any other `app` in an `auth` is a protocol error. */
export const APP_IDS = ['fluidwallpapers', 'fluideq'] as const;
export type TAppId = (typeof APP_IDS)[number];

/**
 * What a copy reads and answers, said in `auth` (spec §5.10): `show` reads
 * `state` and steps aside; `share` also takes, commands and carries on;
 * `send` (engine priority, 2026-11-30): while FluidWallpapers runs, its
 * engine plays every scene, FluidEQ's own included, and FluidEQ only sends
 * it scenes (`set`, `want`, `pack`, `unwanted`, `placed`). A peer is sent
 * only what it declared it reads.
 */
export const FEATURES = ['show', 'share', 'send'] as const;
export type TFeature = (typeof FEATURES)[number];

/** What both apps' HMAC transcripts start with. */
export const TRANSCRIPT_PREFIX = 'ivanco-desktop';

/** What the pipe's name is keyed from: HMAC-SHA256(key, this). */
export const PIPE_TAG_CONTEXT = 'ivanco-desktop|pipe';

/**
 * One line, its newline not counted. A longer line closes the connection.
 * The longest `state` the guards accept is 31,953 bytes (about 31.2 KiB):
 * 16 screens with the longest of every field, its text all characters JSON
 * writes as six bytes (text is cleaned on receipt). Senders clean their own
 * text first, so a real line is far shorter.
 */
export const MAX_LINE_BYTES = 32_768;

/** Monitors in one `state`, and screens in one `command` (`MAX_WALLPAPER_DISPLAYS`). */
export const MAX_MONITORS = 16;

/**
 * Known messages with a bad field before the connection is closed. A `state`
 * line equal to the peer's previous one counts: an app sends `state` only
 * when it changed.
 */
export const MAX_INVALID_MESSAGES = 5;

/** Connections the listener keeps waiting for a handshake; a further one closes the oldest. */
export const MAX_PENDING_HANDSHAKES = 4;

/** Connections in a row that close before authenticating, then no retry until the next trigger. */
export const MAX_EARLY_CLOSES = 3;

/** Listen, else connect: rounds tried when the listener leaves in between. */
export const CONNECT_ROUNDS = 3;

/** Features one `auth` may name. */
export const MAX_FEATURES = 8;

/**
 * A pack sent in pieces (`pack`): base64url characters in one piece, so its
 * line stays well under `MAX_LINE_BYTES`. Every piece but the last is a
 * whole number of base64 quads (a multiple of 4).
 */
export const PACK_PIECE_CHARS = 16_384;
/**
 * The longest pack, in UTF-8 bytes of its JSON: 24 MiB. FluidEQ's own
 * encrypted copy of a scene is capped at 32 MiB with its overhead.
 */
export const MAX_PACK_BYTES = 25_165_824;
/** The most pieces one pack is sent in: `MAX_PACK_BYTES` in base64url, cut in `PACK_PIECE_CHARS`. */
export const MAX_PACK_PIECES = Math.ceil(
  Math.ceil((MAX_PACK_BYTES * 4) / 3) / PACK_PIECE_CHARS,
);

/** The longest `scene.name` and `scene.author`, after cleaning. */
export const MAX_SCENE_TEXT = 80;
/**
 * A `scene.lookId`: a lowercase kind, a colon, then 1-150 of
 * `[A-Za-z0-9/_.:-]` (`premium:aurora`, `member:<id>:<pack>`). Never a
 * plain word like `__proto__` or `constructor`, so it is safe as a key.
 */
export const LOOK_ID = /^[a-z]+:[A-Za-z0-9/_.:-]{1,150}$/;
/** The longest `scene.lookId`, whatever its kind. */
export const MAX_LOOK_ID = 160;
/** The longest monitor `label`. */
export const MAX_LABEL = 64;

/**
 * FluidWallpapers' MSIX package family names, for FluidEQ's install check
 * (spec §5.2.4: `GetPackagesByPackageFamily`): the Store package's, and the
 * site's if it ships an MSIX of its own. Kept equal to `electron-builder.yml`'s
 * appx identity by FluidWallpapers' tests: the Store identity Partner Center
 * reserved for FluidWallpapers.
 */
export const FLUIDWALLPAPERS_PACKAGE_FAMILIES: readonly string[] = [
  'IvancoSoftware.FluidWallpapers_dpk554y3nhdzw',
];

/**
 * FluidWallpapers' uninstall registrations under
 * `HKCU\Software\Microsoft\Windows\CurrentVersion\Uninstall\`, for a build
 * installed without MSIX: the download from fluidwallpapers.com, whose
 * installer's key is electron-builder.yml's `nsis.guid` (FluidWallpapers'
 * tests keep the two equal), and whose installer writes `InstallLocation`
 * there (build/installer.nsh).
 */
export const FLUIDWALLPAPERS_UNINSTALL_KEYS: readonly string[] = [
  'c05ffc04-bb3c-5a87-93c2-ec033892fed7',
];

const INT32_MIN = -2_147_483_648;
const INT32_MAX = 2_147_483_647;
const MAX_SIDE = 65_535;
const MAX_PROTOCOL = 1000;
const MAX_PROTOCOLS = 8;
const MAX_DAYLIGHT = 100;

/** Where both apps' desktop-sharing code logs (console, electron-log). */
export interface IShareLogger {
  info(message: string): void;
  warn(message: string): void;
  error(message: string): void;
}

// ─── Messages ───────────────────────────────────────────────────────────────

/**
 * A monitor: physical pixels in Windows' own arrangement, as
 * `toWallpaperDisplays` gives them. The same monitor is an equal rectangle;
 * a conflict is any overlap.
 */
export interface IRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Where a scene's pack comes from. `local` exists only on that computer. */
export type TSceneOrigin = 'server' | 'local';

/** A scene as the peer names it: shown as plain text, looked up, nothing else. */
export interface IShareScene {
  /** A lookup key into the receiver's own library, never a path or a URL. */
  lookId: string;
  name: string;
  author?: string;
  /**
   * `local`: the pack exists only on the sender's computer (Studio projects
   * and copies, unpublished saves, kept scenes now unpublished). A look id
   * alone never makes two packs the same scene, so the receiver never plays
   * its own pack in its place.
   */
  origin: TSceneOrigin;
}

/** What moves a scene: nothing, the music, or a showcase. */
export type TPlayInput = 'calm' | 'music' | 'showcase';

/** How often a scene draws (both apps' `TSceneFrameRate`). */
export type TPlayFrameRate = 'display' | 'sixty' | 'thirty' | 'fifteen';
/** How fine a scene draws (both apps' `TSceneQuality`). */
export type TPlayQuality = 'auto' | 'balanced' | 'full';

/**
 * How the player draws a screen's scene, so the next engine draws it the
 * same (Ivan, 2026-11-30: the settings travel with the scenes). A value
 * this copy does not know is left out, never a reason to refuse the line.
 */
export interface IPlay {
  input: TPlayInput;
  /** 0 night to 100 day; absent: the hour the scene was made at. */
  daylight?: number;
  interactive: boolean;
  /** Absent: the receiver's own. */
  frameRate?: TPlayFrameRate;
  /** Absent: the receiver's own. */
  quality?: TPlayQuality;
  /** Absent: the receiver's own tuning of that scene, or none. */
  tuning?: IPlayTuning;
}

/**
 * How the person tuned this scene in the sender (both apps' per-look
 * listener tuning): its controls, how fast it answers the music, and the
 * band its wave is drawn in. Advisory: the receiver holds every value to the
 * scene's own ranges before drawing it. A tuning that breaks a rule here is
 * left out whole, never a reason to refuse the line.
 */
export interface IPlayTuning {
  /** By control id: a slider's value, or a choice's option index. */
  params?: Record<string, number>;
  /** Milliseconds, 0 to `MAX_TUNING_MS`. */
  response?: { attack?: number; release?: number };
  /** 0 to 1 each: the share of the panel, and where its floor stands. */
  wave?: { height: number; position: number };
}

/** At most this many controls in a tuning. */
export const MAX_TUNING_PARAMS = 32;
/** A control id: what the scene packs allow, with room. */
export const TUNING_PARAM_ID = /^[A-Za-z0-9_.-]{1,64}$/;
/** A control's value, either side of 0. */
export const MAX_TUNING_VALUE = 1_000_000;
/** A response timing's ceiling, in milliseconds. */
export const MAX_TUNING_MS = 60_000;

/** The player: what its helper there does. The reader: `saved`. */
export type TMonitorStatus = 'saved' | 'starting' | 'live' | 'paused';

/** One screen of the desk. */
export interface IDeskMonitor {
  rect: IRect;
  /** Electron's id, a hint for logs and the saved arrangement. Never a key. */
  displayId?: string;
  label?: string;
  status: TMonitorStatus;
  /** When the person chose it (ms since the epoch); 0 is unknown. */
  claimedAt: number;
  chosenIn: TAppId;
  /** Absent: nothing on this screen, by the person's choice (`saved` only). */
  scene?: IShareScene;
  /** Present only with a scene. */
  play?: IPlay;
}

/** On: this app plays the desktop (or is starting to). Off: it reads. */
export type TEngine = 'off' | 'starting' | 'on';

export type TTakeKind = 'person' | 'auto';

/** An ack's reason. A value this copy does not know reads as `other`. */
export type TAckReason = 'playing' | 'contested' | 'other';

export type TCommandKind = 'pause' | 'resume' | 'stop';

/** A bye's reason. A value this copy does not know reads as `other`. */
export type TByeReason =
  'quit' | 'busy' | 'same-app' | 'incompatible' | 'protocol-error' | 'other';

export interface IHelloMessage {
  type: 'hello';
  protocols: number[];
  nonce: string;
}

export interface IAuthMessage {
  type: 'auth';
  /** Checked against `APP_IDS` by the link (a value rule, not the schema). */
  app: string;
  appVersion: string;
  protocol: number;
  proof: string;
  /** As said; only `FEATURES` mean anything (`hasFeature`). */
  features: string[];
}

export interface IStateMessage {
  type: 'state';
  engine: TEngine;
  /** The player: what it plays or starts. The reader: its saved desk. */
  monitors: IDeskMonitor[];
}

/** The reader becoming the player: stop every screen, I play them now. */
export interface ITakeMessage {
  type: 'take';
  takeId: string;
  kind: TTakeKind;
  /** The newest `claimedAt` on the desk the taker is about to play. */
  claimedAt: number;
}

export interface IAckMessage {
  type: 'ack';
  takeId: string;
  granted: boolean;
  reason?: TAckReason;
}

/** Pause, resume or stop screens the receiver plays. */
export interface ICommandMessage {
  type: 'command';
  kind: TCommandKind;
  /** Absent: every screen (Pause all, Stop all). */
  rects?: IRect[];
}

export interface IByeMessage {
  type: 'bye';
  reason: TByeReason;
}

/** A placed reason. A value this copy does not know reads as `other`. */
export type TPlacedReason = 'not-playable' | 'not-playing' | 'other';

/**
 * The reader asks the player to play a scene on these screens (`send`): a
 * person's set, made in the reader while the player plays. A `local` scene's
 * pack is asked for with `want`.
 */
export interface ISetMessage {
  type: 'set';
  setId: string;
  /** The person's choice (`nextUserClaimedAt`). */
  claimedAt: number;
  /** 1 to `MAX_MONITORS` screens, no two overlapping. */
  rects: IRect[];
  scene: IShareScene;
  play?: IPlay;
}

/** The player's answer to a `set`. */
export interface IPlacedMessage {
  type: 'placed';
  setId: string;
  placed: boolean;
  reason?: TPlacedReason;
}

/** The player asks the reader for a `local` scene's pack. */
export interface IWantMessage {
  type: 'want';
  wantId: string;
  lookId: string;
}

/**
 * One piece of a pack, in order: its UTF-8 JSON as base64url without
 * padding. The first piece also says the whole pack's byte length and
 * SHA-256 (base64url), which the receiver checks once every piece came.
 */
export interface IPackMessage {
  type: 'pack';
  wantId: string;
  index: number;
  count: number;
  /** Piece 0 only. */
  bytes?: number;
  /** Piece 0 only. */
  sha256?: string;
  data: string;
}

/** The reader has no such scene of its own to give. */
export interface IUnwantedMessage {
  type: 'unwanted';
  wantId: string;
}

export type TShareMessage =
  | IHelloMessage
  | IAuthMessage
  | IStateMessage
  | ITakeMessage
  | IAckMessage
  | ICommandMessage
  | IByeMessage
  | ISetMessage
  | IPlacedMessage
  | IWantMessage
  | IPackMessage
  | IUnwantedMessage;

export type TMessageType = TShareMessage['type'];

export const MESSAGE_TYPES: readonly TMessageType[] = [
  'hello',
  'auth',
  'state',
  'take',
  'ack',
  'command',
  'bye',
  'set',
  'placed',
  'want',
  'pack',
  'unwanted',
];

/** Messages that may only come before authentication. */
export const HANDSHAKE_TYPES: readonly TMessageType[] = ['hello', 'auth'];

// ─── Guards ─────────────────────────────────────────────────────────────────

/**
 * What one line was:
 * - `message`: a known message, every field checked; unknown fields dropped;
 * - `ignored`: valid JSON with a `type` this copy does not know (a newer
 *   peer's, or v1's `claim` and `released`): ignored, never counted;
 * - `invalid`: not a JSON object with a string `type`, or a known type with
 *   a missing or out-of-range field: dropped and counted.
 */
export type TParsedLine =
  | { kind: 'message'; message: TShareMessage }
  | { kind: 'ignored'; type: string }
  | { kind: 'invalid'; type?: TMessageType; why: string };

type TRecord = Record<string, unknown>;

const isRecord = (raw: unknown): raw is TRecord =>
  typeof raw === 'object' && raw !== null && !Array.isArray(raw);

const isIntIn = (raw: unknown, min: number, max: number): raw is number =>
  typeof raw === 'number' &&
  Number.isSafeInteger(raw) &&
  raw >= min &&
  raw <= max;

const NONCE = /^[A-Za-z0-9_-]{43}$/;
const APP = /^[a-z][a-z0-9-]{1,31}$/;
const APP_VERSION = /^[0-9A-Za-z.+-]{1,32}$/;
const TAKE_ID = /^[A-Za-z0-9_-]{8,64}$/;
const DISPLAY_ID = /^-?[0-9]{1,20}$/;
const FEATURE = /^[a-z][a-z0-9-]{0,31}$/;

/**
 * Characters never shown from a peer, as code-point ranges: C0, DEL, C1, the
 * bidi controls (U+061C, U+200E/F, U+202A-E, U+2066-9), zero-width ones
 * (U+200B-D, U+FEFF) and the line and paragraph separators (U+2028/9).
 * Written as numbers: no invisible character in this source, and no escape
 * that an editor or a tool could turn into one (Trojan Source). The shared
 * character test scans these files for them.
 */
const UNSHOWN: readonly (readonly [number, number])[] = [
  [0x0000, 0x001f],
  [0x007f, 0x009f],
  [0x061c, 0x061c],
  [0x200b, 0x200f],
  [0x2028, 0x202e],
  [0x2066, 0x2069],
  [0xfeff, 0xfeff],
];

const shown = (character: string): boolean => {
  const codePoint = character.codePointAt(0) as number;
  return !UNSHOWN.some(([low, high]) => codePoint >= low && codePoint <= high);
};

/** Length in code points, as JSON Schema's `maxLength` counts. */
export const codePoints = (text: string): number => Array.from(text).length;

/**
 * Text from a peer made safe to show as plain text: control and bidi
 * characters removed, spaces trimmed, at most `max` code points.
 */
export function cleanText(text: string, max: number): string {
  const cleaned = Array.from(text).filter(shown).join('').trim();
  return codePoints(cleaned) <= max
    ? cleaned
    : Array.from(cleaned).slice(0, max).join('');
}

const isStringUpTo = (raw: unknown, max: number): raw is string =>
  typeof raw === 'string' && codePoints(raw) <= max;

export const isAppId = (raw: unknown): raw is TAppId =>
  typeof raw === 'string' && (APP_IDS as readonly string[]).includes(raw);

export const isNonce = (raw: unknown): raw is string =>
  typeof raw === 'string' && NONCE.test(raw);

const oneOf = <T extends string>(
  raw: unknown,
  known: readonly T[],
): raw is T => typeof raw === 'string' && (known as readonly string[]).includes(raw);

export function readRect(raw: unknown): IRect | undefined {
  if (
    !isRecord(raw) ||
    !isIntIn(raw.x, INT32_MIN, INT32_MAX) ||
    !isIntIn(raw.y, INT32_MIN, INT32_MAX) ||
    !isIntIn(raw.width, 1, MAX_SIDE) ||
    !isIntIn(raw.height, 1, MAX_SIDE)
  ) {
    return undefined;
  }
  return { x: raw.x, y: raw.y, width: raw.width, height: raw.height };
}

/** 1 to `MAX_MONITORS` rectangles, every one valid. */
function readRects(raw: unknown): IRect[] | undefined {
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > MAX_MONITORS) {
    return undefined;
  }
  const rects: IRect[] = [];
  for (const each of raw) {
    const rect = readRect(each);
    if (!rect) {
      return undefined;
    }
    rects.push(rect);
  }
  return rects;
}

const isClaimedAt = (raw: unknown): raw is number =>
  isIntIn(raw, 0, Number.MAX_SAFE_INTEGER);

const ORIGINS: readonly TSceneOrigin[] = ['server', 'local'];

function readScene(raw: unknown): IShareScene | undefined {
  if (
    !isRecord(raw) ||
    typeof raw.lookId !== 'string' ||
    !LOOK_ID.test(raw.lookId) ||
    !isStringUpTo(raw.lookId, MAX_LOOK_ID) ||
    !isStringUpTo(raw.name, MAX_SCENE_TEXT) ||
    (raw.author !== undefined && !isStringUpTo(raw.author, MAX_SCENE_TEXT)) ||
    !oneOf(raw.origin, ORIGINS)
  ) {
    return undefined;
  }
  const author =
    typeof raw.author === 'string' ? cleanText(raw.author, MAX_SCENE_TEXT) : '';
  return {
    lookId: raw.lookId,
    name: cleanText(raw.name, MAX_SCENE_TEXT),
    ...(author ? { author } : {}),
    origin: raw.origin,
  };
}

const INPUTS: readonly TPlayInput[] = ['calm', 'music', 'showcase'];
const FRAME_RATES: readonly TPlayFrameRate[] = ['display', 'sixty', 'thirty', 'fifteen'];
const QUALITIES: readonly TPlayQuality[] = ['auto', 'balanced', 'full'];

const isNumberIn = (raw: unknown, min: number, max: number): raw is number =>
  typeof raw === 'number' && Number.isFinite(raw) && raw >= min && raw <= max;

/** A tuning (`IPlayTuning`), or undefined for anything that breaks a rule. */
function readTuning(raw: unknown): IPlayTuning | undefined {
  if (!isRecord(raw)) {
    return undefined;
  }
  let params: Record<string, number> | undefined;
  if (raw.params !== undefined) {
    if (!isRecord(raw.params)) {
      return undefined;
    }
    const entries = Object.entries(raw.params);
    const valid: [string, number][] = [];
    for (const [id, value] of entries) {
      if (!TUNING_PARAM_ID.test(id) || !isNumberIn(value, -MAX_TUNING_VALUE, MAX_TUNING_VALUE)) {
        return undefined;
      }
      valid.push([id, value]);
    }
    if (valid.length > MAX_TUNING_PARAMS) {
      return undefined;
    }
    params = Object.fromEntries(valid);
  }
  let response: { attack?: number; release?: number } | undefined;
  if (raw.response !== undefined) {
    const timing = raw.response;
    if (
      !isRecord(timing) ||
      (timing.attack !== undefined && !isNumberIn(timing.attack, 0, MAX_TUNING_MS)) ||
      (timing.release !== undefined && !isNumberIn(timing.release, 0, MAX_TUNING_MS))
    ) {
      return undefined;
    }
    response = {
      ...(typeof timing.attack === 'number' ? { attack: timing.attack } : {}),
      ...(typeof timing.release === 'number' ? { release: timing.release } : {}),
    };
  }
  let wave: { height: number; position: number } | undefined;
  if (raw.wave !== undefined) {
    const band = raw.wave;
    if (!isRecord(band) || !isNumberIn(band.height, 0, 1) || !isNumberIn(band.position, 0, 1)) {
      return undefined;
    }
    wave = { height: band.height, position: band.position };
  }
  return {
    ...(params ? { params } : {}),
    ...(response ? { response } : {}),
    ...(wave ? { wave } : {}),
  };
}

function readPlay(raw: unknown): IPlay | undefined {
  if (
    !isRecord(raw) ||
    !oneOf(raw.input, INPUTS) ||
    typeof raw.interactive !== 'boolean' ||
    (raw.daylight !== undefined &&
      !(
        typeof raw.daylight === 'number' &&
        Number.isFinite(raw.daylight) &&
        raw.daylight >= 0 &&
        raw.daylight <= MAX_DAYLIGHT
      )) ||
    (raw.frameRate !== undefined && !isStringUpTo(raw.frameRate, 10)) ||
    (raw.quality !== undefined && !isStringUpTo(raw.quality, 10))
  ) {
    return undefined;
  }
  return {
    input: raw.input,
    ...(typeof raw.daylight === 'number' ? { daylight: raw.daylight } : {}),
    interactive: raw.interactive,
    // A rate or quality this copy does not know is left out.
    ...(oneOf(raw.frameRate, FRAME_RATES) ? { frameRate: raw.frameRate } : {}),
    ...(oneOf(raw.quality, QUALITIES) ? { quality: raw.quality } : {}),
    // A tuning that breaks a rule is left out whole.
    ...tuningPart(raw.tuning),
  };
}

/** `{ tuning }` for a tuning that keeps every rule, else nothing. */
function tuningPart(raw: unknown): { tuning?: IPlayTuning } {
  const tuning = raw === undefined ? undefined : readTuning(raw);
  return tuning ? { tuning } : {};
}

const STATUSES: readonly TMonitorStatus[] = [
  'saved',
  'starting',
  'live',
  'paused',
];

function readMonitor(raw: unknown): IDeskMonitor | undefined {
  if (!isRecord(raw)) {
    return undefined;
  }
  const rect = readRect(raw.rect);
  const scene = raw.scene === undefined ? undefined : readScene(raw.scene);
  const play = raw.play === undefined ? undefined : readPlay(raw.play);
  if (
    !rect ||
    !oneOf(raw.status, STATUSES) ||
    !isClaimedAt(raw.claimedAt) ||
    !isAppId(raw.chosenIn) ||
    (raw.scene !== undefined && !scene) ||
    (raw.play !== undefined && !play) ||
    // Nothing on a screen is a saved choice, and has no way to be drawn.
    (!scene && (raw.status !== 'saved' || play)) ||
    (raw.displayId !== undefined &&
      !(typeof raw.displayId === 'string' && DISPLAY_ID.test(raw.displayId))) ||
    (raw.label !== undefined && !isStringUpTo(raw.label, MAX_LABEL))
  ) {
    return undefined;
  }
  const label =
    typeof raw.label === 'string' ? cleanText(raw.label, MAX_LABEL) : undefined;
  return {
    rect,
    ...(typeof raw.displayId === 'string' ? { displayId: raw.displayId } : {}),
    ...(label !== undefined ? { label } : {}),
    status: raw.status,
    claimedAt: raw.claimedAt,
    chosenIn: raw.chosenIn,
    ...(scene ? { scene } : {}),
    ...(play ? { play } : {}),
  };
}

/** A known enum value, `other` for any other string, else undefined. */
function readOpenEnum<T extends string>(
  raw: unknown,
  known: readonly T[],
): T | 'other' | undefined {
  if (typeof raw !== 'string') {
    return undefined;
  }
  return known.includes(raw as T) ? (raw as T) : 'other';
}

const ENGINES: readonly TEngine[] = ['off', 'starting', 'on'];
const TAKE_KINDS: readonly TTakeKind[] = ['person', 'auto'];
const COMMAND_KINDS: readonly TCommandKind[] = ['pause', 'resume', 'stop'];
const ACK_REASONS: readonly TAckReason[] = ['playing', 'contested'];
const PLACED_REASONS: readonly TPlacedReason[] = ['not-playable', 'not-playing'];
const BASE64URL = /^[A-Za-z0-9_-]+$/;
/** A SHA-256 in base64url without padding: 43 characters. */
const SHA256 = /^[A-Za-z0-9_-]{43}$/;
const BYE_REASONS: readonly TByeReason[] = [
  'quit',
  'busy',
  'same-app',
  'incompatible',
  'protocol-error',
];

type TReader = (raw: TRecord) => TShareMessage | string;

const READERS: Record<TMessageType, TReader> = {
  hello: (raw) => {
    const { protocols, nonce } = raw;
    if (
      !Array.isArray(protocols) ||
      protocols.length < 1 ||
      protocols.length > MAX_PROTOCOLS ||
      !protocols.every((each) => isIntIn(each, 1, MAX_PROTOCOL)) ||
      new Set(protocols).size !== protocols.length
    ) {
      return 'protocols';
    }
    if (!isNonce(nonce)) {
      return 'nonce';
    }
    return { type: 'hello', protocols: [...(protocols as number[])], nonce };
  },
  auth: (raw) => {
    const { app, appVersion, protocol, proof, features } = raw;
    if (typeof app !== 'string' || !APP.test(app)) {
      return 'app';
    }
    if (typeof appVersion !== 'string' || !APP_VERSION.test(appVersion)) {
      return 'appVersion';
    }
    if (!isIntIn(protocol, 1, MAX_PROTOCOL)) {
      return 'protocol';
    }
    if (!isNonce(proof)) {
      return 'proof';
    }
    if (
      !Array.isArray(features) ||
      features.length > MAX_FEATURES ||
      !features.every((each) => typeof each === 'string' && FEATURE.test(each))
    ) {
      return 'features';
    }
    return {
      type: 'auth',
      app,
      appVersion,
      protocol,
      proof,
      features: [...(features as string[])],
    };
  },
  state: (raw) => {
    if (!oneOf(raw.engine, ENGINES)) {
      return 'engine';
    }
    if (!Array.isArray(raw.monitors) || raw.monitors.length > MAX_MONITORS) {
      return 'monitors';
    }
    const monitors: IDeskMonitor[] = [];
    for (const each of raw.monitors) {
      const monitor = readMonitor(each);
      if (!monitor) {
        return 'monitor';
      }
      // Each screen is listed once: no two rectangles overlap.
      if (monitors.some((other) => rectsIntersect(other.rect, monitor.rect))) {
        return 'monitors';
      }
      monitors.push(monitor);
    }
    return { type: 'state', engine: raw.engine, monitors };
  },
  take: (raw) => {
    if (typeof raw.takeId !== 'string' || !TAKE_ID.test(raw.takeId)) {
      return 'takeId';
    }
    if (!oneOf(raw.kind, TAKE_KINDS)) {
      return 'kind';
    }
    if (!isClaimedAt(raw.claimedAt)) {
      return 'claimedAt';
    }
    return {
      type: 'take',
      takeId: raw.takeId,
      kind: raw.kind,
      claimedAt: raw.claimedAt,
    };
  },
  ack: (raw) => {
    if (typeof raw.takeId !== 'string' || !TAKE_ID.test(raw.takeId)) {
      return 'takeId';
    }
    if (typeof raw.granted !== 'boolean') {
      return 'granted';
    }
    const reason =
      raw.reason === undefined
        ? undefined
        : readOpenEnum(raw.reason, ACK_REASONS);
    if (raw.reason !== undefined && reason === undefined) {
      return 'reason';
    }
    return {
      type: 'ack',
      takeId: raw.takeId,
      granted: raw.granted,
      ...(reason ? { reason } : {}),
    };
  },
  command: (raw) => {
    if (!oneOf(raw.kind, COMMAND_KINDS)) {
      return 'kind';
    }
    if (raw.rects === undefined) {
      return { type: 'command', kind: raw.kind };
    }
    const rects = readRects(raw.rects);
    if (!rects) {
      return 'rects';
    }
    return { type: 'command', kind: raw.kind, rects };
  },
  bye: (raw) => {
    const reason = readOpenEnum(raw.reason, BYE_REASONS);
    if (!reason) {
      return 'reason';
    }
    return { type: 'bye', reason };
  },
  set: (raw) => {
    if (typeof raw.setId !== 'string' || !TAKE_ID.test(raw.setId)) {
      return 'setId';
    }
    if (!isClaimedAt(raw.claimedAt)) {
      return 'claimedAt';
    }
    const rects = readRects(raw.rects);
    if (
      !rects ||
      rects.some((rect, at) =>
        rects.slice(at + 1).some((other) => rectsIntersect(rect, other)),
      )
    ) {
      return 'rects';
    }
    const scene = readScene(raw.scene);
    if (!scene) {
      return 'scene';
    }
    const play = raw.play === undefined ? undefined : readPlay(raw.play);
    if (raw.play !== undefined && !play) {
      return 'play';
    }
    return {
      type: 'set',
      setId: raw.setId,
      claimedAt: raw.claimedAt,
      rects,
      scene,
      ...(play ? { play } : {}),
    };
  },
  placed: (raw) => {
    if (typeof raw.setId !== 'string' || !TAKE_ID.test(raw.setId)) {
      return 'setId';
    }
    if (typeof raw.placed !== 'boolean') {
      return 'placed';
    }
    const reason =
      raw.reason === undefined
        ? undefined
        : readOpenEnum(raw.reason, PLACED_REASONS);
    if (raw.reason !== undefined && reason === undefined) {
      return 'reason';
    }
    return {
      type: 'placed',
      setId: raw.setId,
      placed: raw.placed,
      ...(reason ? { reason } : {}),
    };
  },
  want: (raw) => {
    if (typeof raw.wantId !== 'string' || !TAKE_ID.test(raw.wantId)) {
      return 'wantId';
    }
    if (
      typeof raw.lookId !== 'string' ||
      !LOOK_ID.test(raw.lookId) ||
      raw.lookId.length > MAX_LOOK_ID
    ) {
      return 'lookId';
    }
    return { type: 'want', wantId: raw.wantId, lookId: raw.lookId };
  },
  pack: (raw) => {
    if (typeof raw.wantId !== 'string' || !TAKE_ID.test(raw.wantId)) {
      return 'wantId';
    }
    if (!isIntIn(raw.count, 1, MAX_PACK_PIECES)) {
      return 'count';
    }
    if (!isIntIn(raw.index, 0, raw.count - 1)) {
      return 'index';
    }
    const { data } = raw;
    if (
      typeof data !== 'string' ||
      data.length < 1 ||
      data.length > PACK_PIECE_CHARS ||
      !BASE64URL.test(data) ||
      // Every piece before the last is whole base64 quads.
      (raw.index < raw.count - 1 && data.length % 4 !== 0) ||
      // A last piece of 1 character mod 4 is no base64 at all.
      data.length % 4 === 1
    ) {
      return 'data';
    }
    if (raw.index === 0) {
      if (!isIntIn(raw.bytes, 1, MAX_PACK_BYTES)) {
        return 'bytes';
      }
      if (typeof raw.sha256 !== 'string' || !SHA256.test(raw.sha256)) {
        return 'sha256';
      }
      return {
        type: 'pack',
        wantId: raw.wantId,
        index: 0,
        count: raw.count,
        bytes: raw.bytes,
        sha256: raw.sha256,
        data,
      };
    }
    if (raw.bytes !== undefined || raw.sha256 !== undefined) {
      return 'bytes';
    }
    return {
      type: 'pack',
      wantId: raw.wantId,
      index: raw.index,
      count: raw.count,
      data,
    };
  },
  unwanted: (raw) => {
    if (typeof raw.wantId !== 'string' || !TAKE_ID.test(raw.wantId)) {
      return 'wantId';
    }
    return { type: 'unwanted', wantId: raw.wantId };
  },
};

const isMessageType = (raw: string): raw is TMessageType =>
  (MESSAGE_TYPES as readonly string[]).includes(raw);

/** One message from an already parsed JSON value (see `TParsedLine`). */
export function readMessage(raw: unknown): TParsedLine {
  if (!isRecord(raw) || typeof raw.type !== 'string') {
    return { kind: 'invalid', why: 'not a message' };
  }
  if (!isMessageType(raw.type)) {
    return { kind: 'ignored', type: raw.type.slice(0, 32) };
  }
  const read = READERS[raw.type](raw);
  return typeof read === 'string'
    ? { kind: 'invalid', type: raw.type, why: read }
    : { kind: 'message', message: read };
}

/** One line of the stream, without its newline (see `TParsedLine`). */
export function parseLine(line: string): TParsedLine {
  let raw: unknown;
  try {
    raw = JSON.parse(line);
  } catch {
    return { kind: 'invalid', why: 'not JSON' };
  }
  return readMessage(raw);
}

/** Whether a peer declared `feature` in its `auth`. */
export const hasFeature = (
  peer: { features: readonly string[] } | undefined,
  feature: TFeature,
): boolean => peer?.features.includes(feature) === true;

/**
 * Whether a peer reads `type`, from what it declared (spec §5.10): `state`
 * needs `show`; `take`, `ack` and `command` need `share`, which counts only
 * beside `show` (a copy cannot take a desk it does not read); `set`,
 * `placed`, `want`, `pack` and `unwanted` need `send`, which counts only
 * beside both. The handshake's types and `bye` are never sent as messages.
 */
export function peerReads(
  peer: { features: readonly string[] } | undefined,
  type: TMessageType,
): boolean {
  const shares = hasFeature(peer, 'show') && hasFeature(peer, 'share');
  switch (type) {
    case 'state':
      return hasFeature(peer, 'show');
    case 'take':
    case 'ack':
    case 'command':
      return shares;
    case 'set':
    case 'placed':
    case 'want':
    case 'pack':
    case 'unwanted':
      return shares && hasFeature(peer, 'send');
    default:
      return false;
  }
}

/**
 * A pack's pieces put back together, in order (`IPackMessage`). `push`
 * answers `more` while pieces are to come, the whole base64url text once
 * the last one came, or `bad` for a piece of another pack, out of order, or
 * that says another count: then the pack is dropped. The receiver decodes
 * the text and checks its length and SHA-256 (`bytes`, `sha256`) itself:
 * nothing here hashes.
 */
export interface IPackAssembly {
  readonly wantId: string;
  readonly bytes: number;
  readonly sha256: string;
  push(piece: IPackMessage): 'more' | 'bad' | { data: string };
}

/**
 * A pack's assembly from its first piece (undefined for any other piece),
 * which is then pushed like every other.
 */
export function startPackAssembly(first: IPackMessage): IPackAssembly | undefined {
  if (first.index !== 0 || first.bytes === undefined || first.sha256 === undefined) {
    return undefined;
  }
  const { wantId, count, bytes, sha256 } = first;
  // At most what `bytes` needs in base64url, so a pack never grows past it.
  const maxChars = Math.ceil((bytes * 4) / 3);
  const pieces: string[] = [];
  let chars = 0;
  let done = false;
  const push = (piece: IPackMessage): 'more' | 'bad' | { data: string } => {
    if (
      done ||
      piece.wantId !== wantId ||
      piece.count !== count ||
      piece.index !== pieces.length ||
      chars + piece.data.length > maxChars
    ) {
      done = true;
      return 'bad';
    }
    pieces.push(piece.data);
    chars += piece.data.length;
    if (pieces.length < count) {
      return 'more';
    }
    done = true;
    return { data: pieces.join('') };
  };
  return { wantId, bytes, sha256, push };
}

// ─── Framing ────────────────────────────────────────────────────────────────

/** A line past `MAX_LINE_BYTES`: the connection is closed. */
export class LineTooLongError extends Error {
  constructor(bytes: number) {
    super(`A line of more than ${MAX_LINE_BYTES} bytes (${bytes})`);
    this.name = 'LineTooLongError';
  }
}

export interface ILineDecoder {
  /**
   * The whole lines this chunk completes, decoded as UTF-8, without their
   * newline (and a `\r` before it). Empty lines are skipped. Throws
   * `LineTooLongError` for a line, or a buffer with no newline yet, longer
   * than the limit.
   */
  push(chunk: Uint8Array): string[];
}

const NEWLINE = 0x0a;

export function createLineDecoder(
  maxBytes: number = MAX_LINE_BYTES,
): ILineDecoder {
  const decoder = new TextDecoder('utf-8');
  let pending: Uint8Array[] = [];
  let pendingBytes = 0;

  const join = (tail: Uint8Array): Uint8Array => {
    if (pending.length === 0) {
      return tail;
    }
    const whole = new Uint8Array(pendingBytes + tail.length);
    let at = 0;
    for (const part of pending) {
      whole.set(part, at);
      at += part.length;
    }
    whole.set(tail, at);
    pending = [];
    pendingBytes = 0;
    return whole;
  };

  return {
    push: (chunk) => {
      const lines: string[] = [];
      let start = 0;
      for (let index = 0; index < chunk.length; index += 1) {
        if (chunk[index] !== NEWLINE) {
          continue;
        }
        const bytes = join(chunk.subarray(start, index));
        start = index + 1;
        if (bytes.length > maxBytes) {
          throw new LineTooLongError(bytes.length);
        }
        let line = decoder.decode(bytes);
        if (line.endsWith('\r')) {
          line = line.slice(0, -1);
        }
        if (line.length > 0) {
          lines.push(line);
        }
      }
      if (start < chunk.length) {
        const rest = chunk.slice(start);
        pending.push(rest);
        pendingBytes += rest.length;
        if (pendingBytes > maxBytes) {
          throw new LineTooLongError(pendingBytes);
        }
      }
      return lines;
    },
  };
}

/** One message as a line: compact JSON and a newline. */
export function encodeLine(message: TShareMessage): string {
  const json = JSON.stringify(message);
  const bytes = new TextEncoder().encode(json).length;
  if (bytes > MAX_LINE_BYTES) {
    throw new LineTooLongError(bytes);
  }
  return `${json}\n`;
}

/**
 * A `state` whose line fits `MAX_LINE_BYTES`: tunings are advisory and the
 * only part that can grow past it, so they are left out from the last
 * monitor back until it fits. Every sender passes its state through this;
 * one that fits comes back as it was.
 */
export function stateThatFits(state: IStateMessage): IStateMessage {
  const fits = (message: IStateMessage) =>
    new TextEncoder().encode(JSON.stringify(message)).length <= MAX_LINE_BYTES;
  let { monitors } = state;
  for (let at = monitors.length - 1; at >= 0 && !fits({ ...state, monitors }); at -= 1) {
    const play = monitors[at]?.play;
    if (play?.tuning) {
      const { tuning: _left, ...rest } = play;
      monitors = monitors.map((each, index) => (index === at ? { ...each, play: rest } : each));
    }
  }
  return monitors === state.monitors ? state : { ...state, monitors };
}

// ─── Handshake ──────────────────────────────────────────────────────────────

/** The highest version both lists hold, or undefined (`bye incompatible`). */
export function agreeProtocol(
  ours: readonly number[],
  theirs: readonly number[],
): number | undefined {
  const common = ours.filter((version) => theirs.includes(version));
  return common.length > 0 ? Math.max(...common) : undefined;
}

export type TRole = 'server' | 'client';

/**
 * The UTF-8 string a side's proof is the HMAC-SHA256 of, keyed with the 32
 * raw bytes of `peer.key`, written base64url without padding. Each side's
 * string binds its role, the agreed protocol, its peer's nonce then its own,
 * and its app id:
 * - client: `ivanco-desktop|client|P|Ns|Nc|app`
 * - server: `ivanco-desktop|server|P|Nc|Ns|app`
 */
export function proofTranscript({
  role,
  protocol,
  serverNonce,
  clientNonce,
  app,
}: {
  role: TRole;
  protocol: number;
  serverNonce: string;
  clientNonce: string;
  app: string;
}): string {
  const [first, second] =
    role === 'client' ? [serverNonce, clientNonce] : [clientNonce, serverNonce];
  return [TRANSCRIPT_PREFIX, role, String(protocol), first, second, app].join(
    '|',
  );
}

/**
 * The pipe for one user's apps in one Windows session:
 * `\\.\pipe\ivancosoftware-desktop-<tag>-<session>`, where `<tag>` is the
 * first 16 hex characters of HMAC-SHA256(key, `PIPE_TAG_CONTEXT`): only a
 * process that can read the key can know the name.
 */
export function pipeNameOf(tag: string, sessionId: number): string {
  if (!/^[0-9a-f]{16}$/.test(tag)) {
    throw new Error('The pipe tag is 16 lowercase hex characters');
  }
  if (!Number.isSafeInteger(sessionId) || sessionId < 0) {
    throw new Error('The session id is a whole number');
  }
  return `\\\\.\\pipe\\ivancosoftware-desktop-${tag}-${sessionId}`;
}

// ─── Takes and the desk ─────────────────────────────────────────────────────

/** What decides between two takes made at once. */
export interface ITakeRank {
  kind: TTakeKind;
  claimedAt: number;
  app: TAppId;
}

/**
 * Which of two takes made at once wins, the same on both sides: a person's
 * take beats an automatic one, then the higher `claimedAt`, then `fluideq`
 * beats `fluidwallpapers`. Positive when `a` wins, negative when `b` does, 0
 * only for two equal takes of one app (which never meet).
 */
export function compareTakes(a: ITakeRank, b: ITakeRank): number {
  if (a.kind !== b.kind) {
    return a.kind === 'person' ? 1 : -1;
  }
  if (a.claimedAt !== b.claimedAt) {
    return a.claimedAt > b.claimedAt ? 1 : -1;
  }
  if (a.app !== b.app) {
    return a.app === 'fluideq' ? 1 : -1;
  }
  return 0;
}

/**
 * A person's choice's time: now, or one past the highest time seen (ours
 * and the peer's), whichever is later, so a clock set back still makes it
 * newer.
 */
export function nextUserClaimedAt(now: number, highestSeen: number): number {
  const next = Math.max(Math.floor(now), Math.floor(highestSeen) + 1);
  return Math.min(Math.max(next, 0), Number.MAX_SAFE_INTEGER);
}

const isPlaying = (status: TMonitorStatus): boolean => status !== 'saved';

/** The newest `claimedAt` among screens being played; 0 with none. */
export function newestPlayingClaimedAt(
  monitors: readonly Pick<IDeskMonitor, 'status' | 'claimedAt'>[],
): number {
  return monitors.reduce(
    (newest, each) =>
      isPlaying(each.status) && each.claimedAt > newest ? each.claimedAt : newest,
    0,
  );
}

/**
 * Both apps played while unlinked: the one that keeps playing, the same on
 * both sides. The app whose playing screens hold the newest `claimedAt`; on
 * a tie, `fluideq`.
 */
export function keeperOf(
  a: { app: TAppId; monitors: readonly Pick<IDeskMonitor, 'status' | 'claimedAt'>[] },
  b: { app: TAppId; monitors: readonly Pick<IDeskMonitor, 'status' | 'claimedAt'>[] },
): TAppId {
  const verdict = compareTakes(
    { kind: 'auto', claimedAt: newestPlayingClaimedAt(a.monitors), app: a.app },
    { kind: 'auto', claimedAt: newestPlayingClaimedAt(b.monitors), app: b.app },
  );
  return verdict > 0 ? a.app : b.app;
}

/**
 * What the app about to play puts on each of its screens: per screen, the
 * newer of its own saved choice and the peer's (a tie keeps its own), as a
 * saved choice on that screen's rectangle. A peer entry on no screen of ours
 * is ignored; a screen neither has a choice for gets nothing.
 */
export function mergeDesk(
  screens: readonly IRect[],
  ours: readonly IDeskMonitor[],
  theirs: readonly IDeskMonitor[],
): IDeskMonitor[] {
  const merged: IDeskMonitor[] = [];
  for (const screen of screens) {
    const own = onScreen(screens, ours, screen);
    const peer = onScreen(screens, theirs, screen);
    const newer = peer && (!own || peer.claimedAt > own.claimedAt) ? peer : own;
    if (newer) {
      merged.push({ ...newer, rect: { ...screen }, status: 'saved' });
    }
  }
  return merged;
}

/** The entry of a desk that `screen` is, among `screens` (`matchRect`). */
function onScreen<T extends { rect: IRect }>(
  screens: readonly IRect[],
  desk: readonly T[],
  screen: IRect,
): T | undefined {
  return desk.find((entry) => {
    const match = matchRect(entry.rect, screens.map((rect) => ({ rect })));
    return match !== undefined && sameRect(match.rect, screen);
  });
}

/**
 * Where a screen's scene comes from when an app plays the desk itself:
 * - `desk`: the desk's scene, which this app plays;
 * - `own`: the desk's scene cannot play here, or the desk says nothing of
 *   the screen: this app's own last choice there;
 * - `stopped`: the desk has nothing on it, by the person's choice;
 * - `none`: nothing this app can play.
 */
export type TCarriedFrom = 'desk' | 'own' | 'stopped' | 'none';

/** A screen as the app about to play the desk plays it. */
export interface ICarriedScreen {
  rect: IRect;
  /** The scene it plays; absent: nothing. */
  lookId?: string;
  from: TCarriedFrom;
}

/**
 * What the app about to play the desk itself puts on each of its screens (a
 * take granted, carry-on: spec §5.4, §5.6), the same in both apps. Per
 * screen, the desk's scene where `playable` says this app's library plays it
 * under its own account. A `local` one (a pack that exists only on one
 * computer, whatever its look id) only where `holdsLocal` says this app
 * holds that very pack: FluidEQ's own scene, or one FluidEQ sent whole
 * (`send`); never this app's own pack of the same look id in its place. Else
 * this app's own last choice there (`own`), where it plays that; else
 * nothing, silently (Ivan's decision 1). A screen the desk has nothing on,
 * by the person's choice, is stopped. Desk entries are found on the screens
 * as `mergeDesk` finds them.
 */
export function carryOnDesk(
  screens: readonly IRect[],
  desk: readonly IDeskMonitor[],
  own: readonly { rect: IRect; lookId: string }[],
  playable: (lookId: string) => boolean,
  holdsLocal: (lookId: string) => boolean = () => false,
): ICarriedScreen[] {
  return screens.map((screen) => {
    const rect = { ...screen };
    const entry = onScreen(screens, desk, screen);
    if (entry && !entry.scene) {
      return { rect, from: 'stopped' };
    }
    const scene = entry?.scene;
    if (
      scene &&
      (scene.origin === 'server'
        ? playable(scene.lookId)
        : holdsLocal(scene.lookId))
    ) {
      return { rect, lookId: scene.lookId, from: 'desk' };
    }
    const mine = onScreen(screens, own, screen)?.lookId;
    return mine !== undefined && playable(mine)
      ? { rect, lookId: mine, from: 'own' }
      : { rect, from: 'none' };
  });
}

// ─── Rectangles ─────────────────────────────────────────────────────────────

export const sameRect = (a: IRect, b: IRect): boolean =>
  a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;

/** A non-empty overlap; rectangles that only touch at an edge do not. */
export const rectsIntersect = (a: IRect, b: IRect): boolean =>
  a.x < b.x + b.width &&
  b.x < a.x + a.width &&
  a.y < b.y + b.height &&
  b.y < a.y + a.height;

/** The area two rectangles share (0 when they do not overlap). */
export function overlapArea(a: IRect, b: IRect): number {
  const width = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const height = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  return width > 0 && height > 0 ? width * height : 0;
}

/**
 * The monitor of ours a peer's rectangle means: the equal one, else the one
 * it overlaps most (a monitor that changed while the message was in
 * flight), else none, and then it is ignored.
 */
export function matchRect<T extends { rect: IRect }>(
  rect: IRect,
  ours: readonly T[],
): T | undefined {
  const equal = ours.find((each) => sameRect(each.rect, rect));
  if (equal) {
    return equal;
  }
  let best: T | undefined;
  let bestArea = 0;
  for (const each of ours) {
    const area = overlapArea(each.rect, rect);
    if (area > bestArea) {
      best = each;
      bestArea = area;
    }
  }
  return best;
}
