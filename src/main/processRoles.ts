/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What each of FluidEQ's processes is, in the app's words rather than
 * Chromium's, and how a row's figures are made to add up.
 *
 * Pure, so the classification can be tested without Electron; the IPC that
 * gathers the processes is `ipc/processes.ts`.
 */
import {
  LIBRARY_SCAN_PROCESS_NAME,
  MODEL_PROCESS_NAME,
  SHARE_AUDIO_PROCESS_NAME,
} from './utilityProcessNames';

/**
 * What a process does for FluidEQ, which is the only thing worth showing.
 *
 * A closed set on purpose: each one has a name and an explanation written for
 * it in every locale, so a role that arrives without one would render as a
 * missing string. Anything Chromium starts that is not on this list is a
 * `helper` carrying its own service name.
 */
export type TProcessRole =
  /** The process that owns everything: settings, devices, the system EQ. */
  | 'core'
  /** The app's own window — the one drawing the interface being looked at. */
  | 'window'
  /** Another renderer: a web page inside the Video tab, not our interface. */
  | 'page'
  /**
   * Chromium's GPU process. Draws every window, and is where the Plus
   * visualizers' WebGL actually executes; runs no models.
   */
  | 'graphics'
  /** Our karaoke models (voice separation, pitch), forked on first use. */
  | 'models'
  /** Our library scan, forked for one scan and closed when it finishes. */
  | 'libraryScan'
  /** `FluidEQ-LAN-Capture.exe`: captures this PC's sound while it is shared. */
  | 'shareCapture'
  /**
   * `FluidEQ-LAN-Playback.exe`: plays what another FluidEQ shares with this
   * PC, while it is being listened to.
   */
  | 'sharePlayback'
  /**
   * `FluidEQ-Volume.exe`: follows and sets Windows' volume for the app's
   * volume sliders, while one of them is on screen.
   */
  | 'volume'
  /**
   * `FluidEQ-Outputs.exe`: hears Windows say an output was plugged in,
   * removed, made the default or had its effects changed, so main follows it
   * with the window hidden. Runs for as long as the app does.
   */
  | 'outputs'
  /**
   * `FluidEQ-Core.exe`: holds the audio engine's line to FluidEQ, whatever
   * the window is doing, and takes the sound off every output if FluidEQ ends
   * without doing so itself (`soundCore/`). Runs for as long as the app does.
   */
  | 'soundCore'
  /**
   * `FluidEQ-Games.exe`: says which program is in front, for Game presets,
   * while a game has a sound of its own or the Game presets page is open.
   */
  | 'games'
  /**
   * The card that says a game got a sound of its own, a window of its own on
   * the desktop for a few seconds (`gameToast.ts`).
   */
  | 'gameCard'
  | 'awayCard'
  /**
   * The tray's menu, a small window of its own while the pointer is on the
   * tray's icon or the menu is open (`trayMenu.ts`).
   */
  | 'trayMenu'
  /**
   * What a worn theme hangs outside the window, in see-through strips of its
   * own while the window stands free (`outsideOrnaments.ts`).
   */
  | 'ornaments'
  /**
   * `FluidEQ-Media.exe`, which is told what other apps are playing for the
   * transport bar (`systemMedia.ts`).
   */
  | 'mediaWatch'
  /** Chromium's audio service, which is what the browser-side player uses. */
  | 'sound'
  /** Update checks, artwork, the Video tab. */
  | 'network'
  /**
   * Chromium's video-capture service, started by device enumeration.
   *
   * Not called the camera service in the window: it is running because the
   * app listed audio devices, it holds no camera, and a row named "camera"
   * read as the app watching somebody.
   */
  | 'devices'
  /** Our own DSP host: a separate executable, not one of Electron's. */
  | 'engine'
  /**
   * The FluidEQ Engine: our DLL, running inside Windows' audiodg.exe.
   *
   * The process is Windows' own and is shared — sound card effects load into
   * it too — so its figures are shown for what they are and kept out of the
   * total (`isShared`).
   */
  | 'systemEngine'
  /** `FluidEQ-Meter.exe`, which measures this list and runs only while it is open. */
  | 'meter'
  /** Dynamic lighting's helper, which reaches Windows Dynamic Lighting. */
  | 'lighting'
  /**
   * Chromium's crash reporter (crashpad), a copy of the app's own executable
   * started beside it that `getAppMetrics` does not list. It sleeps until a
   * process crashes and then writes the report.
   */
  | 'crashReporter'
  /**
   * In development only: the helper that keeps the Studio's chats running
   * while the app restarts on a change to its own code
   * (`studioChat/chatRelayClient.ts`). Started through the shell, so it is
   * nobody's child and is found by the id it reported.
   */
  | 'chatRelay'
  /**
   * A Studio chat: the member's own Claude Code, with every program it runs
   * for the chat (its tools, its servers) counted in its row.
   */
  | 'studioChat'
  /** Something Chromium started that we have no app-level sentence for. */
  | 'helper';

export interface IAppProcess {
  pid: number;
  role: TProcessRole;
  /**
   * Chromium's own words, kept only where they are the whole answer.
   *
   * A `helper` row is a service this app never asked for by name, and its
   * service string is more informative than any label we could invent.
   */
  detail?: string;
  /**
   * Memory in megabytes: the private working set where the meter can read it
   * (`rowsFromReadings`), the working set otherwise. Undefined when nothing has
   * measured it — which is a dash in the window, never a zero, because a zero
   * reads as a process that costs nothing rather than one nobody has asked.
   */
  memoryMb?: number;
  /**
   * Share of one core since the previous look, as Chromium or the host counts
   * it. For an Electron row that window is whatever elapsed since anybody last
   * called `getAppMetrics`, which is why the list prefers `cpuSeconds` below.
   */
  cpuPercent?: number;
  /**
   * CPU time used since the process started, in seconds.
   *
   * The list asks once per painted frame, and a percentage over sixteen
   * milliseconds is quantised by the Windows scheduler tick into 0 or 100. A
   * running total lets the window average over whatever span it chooses, and
   * no other caller of `getAppMetrics` can shorten that span. The DSP host
   * reports its own, which the meter's replaces where it runs.
   */
  cpuSeconds?: number;
  /**
   * A process FluidEQ runs in but does not own, whose memory is therefore not
   * FluidEQ's to add up. Only the Windows audio service hosting the engine.
   */
  isShared?: boolean;
  /**
   * The running totals of every process this row stands for: its own first,
   * then each process it started that has no row of its own — the console
   * host Windows gives every console helper, the tools a chat runs. The
   * window works each one's rates out on its own and adds the rates, so a
   * tool that ends mid-span takes only its own share with it instead of
   * making the row's total go backwards. Absent where the meter is not.
   */
  parts?: IProcessPart[];
  /** GPU memory in megabytes: Task Manager's "Dedicated GPU memory". */
  gpuMemoryMb?: number;
  /** And its "Shared GPU memory", which lives in the PC's own RAM. */
  gpuSharedMb?: number;
  /**
   * Filled in by the window from `parts`: the share of its busiest GPU
   * engine, which is Task Manager's GPU column, and that engine's type.
   */
  gpuPercent?: number;
  gpuEngine?: string;
  /** Filled in by the window from `parts`: megabytes read and written a second. */
  ioMbPerSecond?: number;
}

/** One process's running totals inside a row (`IAppProcess.parts`). */
export interface IProcessPart {
  pid: number;
  executable?: string;
  cpuSeconds?: number;
  /** Bytes read plus bytes written since the process started. */
  ioBytes?: number;
  /** Seconds each GPU engine has run its work, by the counters' engine name. */
  gpuEngines?: Readonly<Record<string, number>>;
}

/**
 * Chromium's utility services, in the order they answer "what is this for".
 *
 * Matched on the service name rather than on a substring of the label, so a
 * new service arrives as a `helper` with its own name showing instead of
 * silently matching a rule written for a different one.
 */
const UTILITY_ROLES: Record<string, TProcessRole> = {
  'audio.mojom.AudioService': 'sound',
  'network.mojom.NetworkService': 'network',
  'video_capture.mojom.VideoCaptureService': 'devices',
};

/**
 * The utility processes this app forks itself, by the name it gave them.
 *
 * Matched on `name` rather than `serviceName`: every `utilityProcess.fork`
 * reports the same service, `node.mojom.NodeService`, and the `serviceName`
 * option passed to the fork lands in `name`. Matching on the service is what
 * listed the karaoke models and a library scan as two identical helpers.
 */
const OWN_UTILITY_ROLES: Record<string, TProcessRole> = {
  [SHARE_AUDIO_PROCESS_NAME]: 'sharePlayback',
  [MODEL_PROCESS_NAME]: 'models',
  [LIBRARY_SCAN_PROCESS_NAME]: 'libraryScan',
};

export interface IElectronProcess {
  type: string;
  serviceName?: string;
  name?: string;
  pid: number;
}

export interface IRoleContext {
  /** The renderer of the app's own window. */
  appWindowPid: number;
  /** The renderer of the game card, while one is on the desktop. */
  gameCardPids?: ReadonlySet<number>;
  /** The renderer of the out-of-sight question, while it is on the desktop. */
  awayCardPids?: ReadonlySet<number>;
  /** The renderer of the tray's menu, while its window exists. */
  trayMenuPids?: ReadonlySet<number>;
  /** The renderers of a theme's ornaments outside the window. */
  ornamentPids?: ReadonlySet<number>;
}

/**
 * Whether a page is the game card's, by the document it loads
 * (`gameToast.ts`). Its renderer is an Electron tab like an Online Media page,
 * and was listed as one: "A page open in the Online Media tab".
 */
export const isGameCardPage = (url: string): boolean => {
  try {
    return new URL(url).pathname.endsWith('/game-toast.html');
  } catch {
    return false;
  }
};

/**
 * Whether a page is the tray menu's, by the document it loads
 * (`trayMenu.ts`): one more renderer of the app's own that is no page of
 * the Online Media tab.
 */
export const isTrayMenuPage = (url: string): boolean => {
  try {
    return new URL(url).pathname.endsWith('/tray-menu.html');
  } catch {
    return false;
  }
};

/**
 * Whether a page is the out-of-sight question's, by the document it loads
 * (`awayCard.ts`): a card of the app's own, and no page of the Online Media
 * tab, which is exactly what it asks about.
 */
export const isAwayCardPage = (url: string): boolean => {
  try {
    return new URL(url).pathname.endsWith('/away-card.html');
  } catch {
    return false;
  }
};

/** Whether a page is a strip of ornaments' (`outsideOrnaments.ts`). */
export const isOrnamentsPage = (url: string): boolean => {
  try {
    return new URL(url).pathname.endsWith('/outside-ornaments.html');
  } catch {
    return false;
  }
};

export const roleFor = (
  metric: IElectronProcess,
  {
    appWindowPid,
    gameCardPids,
    awayCardPids,
    trayMenuPids,
    ornamentPids,
  }: IRoleContext,
): TProcessRole => {
  if (metric.type === 'Browser') {
    return 'core';
  }
  if (metric.type === 'Tab') {
    if (metric.pid === appWindowPid) {
      return 'window';
    }
    if (trayMenuPids?.has(metric.pid)) {
      return 'trayMenu';
    }
    if (ornamentPids?.has(metric.pid)) {
      return 'ornaments';
    }
    if (awayCardPids?.has(metric.pid)) {
      return 'awayCard';
    }
    return gameCardPids?.has(metric.pid) ? 'gameCard' : 'page';
  }
  if (metric.type === 'GPU') {
    return 'graphics';
  }
  if (metric.type !== 'Utility') {
    return 'helper';
  }
  const own =
    metric.name === undefined ? undefined : OWN_UTILITY_ROLES[metric.name];
  if (own) {
    return own;
  }
  return (metric.serviceName && UTILITY_ROLES[metric.serviceName]) || 'helper';
};

/**
 * The programs the app starts itself, by executable name, lower-cased.
 *
 * Found by asking which processes the app started (`FluidEQ-Meter.exe`,
 * `c<pid>`), not by each feature registering its own: the list otherwise shows
 * only what somebody remembered to add, and three helpers and a PowerShell
 * were running unlisted, their memory missing from the total.
 * The setup helper is left out on purpose — it runs for a moment at a time,
 * and a row that blinks in and out says nothing anybody can read.
 */
export const EXECUTABLE_ROLES: Readonly<Record<string, TProcessRole>> = {
  'fluideq-lan-capture.exe': 'shareCapture',
  'fluideq-lan-playback.exe': 'sharePlayback',
  'fluideq-volume.exe': 'volume',
  'fluideq-core.exe': 'soundCore',
  'fluideq-outputs.exe': 'outputs',
  'fluideq-games.exe': 'games',
  'fluideq-media.exe': 'mediaWatch',
  'fluideq-dsp.exe': 'engine',
  'fluideq-lighting.exe': 'lighting',
  'fluideq-meter.exe': 'meter',
  // Not ours, but started by the Studio for a chat and run on the member's
  // own account (`studioChat/claudeCode.ts`).
  'claude.exe': 'studioChat',
};

/**
 * The programs the app runs for a moment of work and gives no row: Windows'
 * own tools (the PowerShell scripts that read the audio devices and the
 * microphone, send a media command or check an update's signature; the
 * console host Windows starts beside every console program; `tar`, `fsutil`,
 * `taskkill`) and the engine's setup helper. Each is part of what the process
 * that started it costs, and is counted in its row.
 *
 * Anything else the app started that has no role is a program it only
 * opened for the listener — the browser for a link, FluidWallpapers,
 * Equalizer APO's editor or installer, Razer's app — and is that program's,
 * never FluidEQ's: counted, one browser started by a link put a whole
 * browser in FluidEQ's total. PowerShell used to be the media watcher's row
 * by its name alone, so every device scan appeared as "Other apps' media".
 */
const OWN_TOOLS: ReadonlySet<string> = new Set([
  'powershell.exe',
  'cmd.exe',
  'conhost.exe',
  'openconsole.exe',
  'taskkill.exe',
  'tar.exe',
  'fsutil.exe',
  'fluideq-engine-setup.exe',
]);

export const isOwnTool = (executable: string | undefined): boolean =>
  executable !== undefined && OWN_TOOLS.has(executable.toLowerCase());

/**
 * The role of a process the app started that Electron did not list.
 *
 * A copy of the app's own executable that Electron did not list is Chromium's
 * crash reporter: it is the one process Chromium starts that way and keeps
 * out of `getAppMetrics`. (The Studio's chat relay is a copy too, but is
 * found by its id, before this is asked.) Anything else unknown has no row of
 * its own: one of the app's tools joins the row of the process that started
 * it, and any other program is left out (`processRows.ts`).
 */
export const roleForExecutable = (
  executable: string | undefined,
  appExecutable: string,
): TProcessRole | undefined => {
  if (executable === undefined) {
    return undefined;
  }
  const known = EXECUTABLE_ROLES[executable.toLowerCase()];
  if (known) {
    return known;
  }
  return executable.toLowerCase() === appExecutable.toLowerCase()
    ? 'crashReporter'
    : undefined;
};

/**
 * A fixed reading order, rather than sorting by whichever row is largest.
 *
 * This table used to sort by memory, which reordered itself under the cursor:
 * the GPU process and the window trade places whenever a spectrum redraws, so
 * a row being read moves as it is read and the column somebody is comparing
 * against is a different process a second later. The total is on the last
 * line, so nothing is gained by ranking them; what is gained by a fixed order
 * is that the row found once is in the same place next time.
 */
const ROLE_ORDER: readonly TProcessRole[] = [
  'window',
  'core',
  'soundCore',
  'engine',
  'systemEngine',
  'lighting',
  'graphics',
  'models',
  'libraryScan',
  'shareCapture',
  'sharePlayback',
  'volume',
  'outputs',
  'games',
  'gameCard',
  'awayCard',
  'trayMenu',
  'ornaments',
  'mediaWatch',
  'chatRelay',
  'studioChat',
  'sound',
  'network',
  'devices',
  'page',
  'helper',
  'crashReporter',
  'meter',
];

export const byRole = (a: IAppProcess, b: IAppProcess): number =>
  ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role);

/**
 * Not rounded: the list writes one decimal and adds the rows up as they are.
 * Rounded here, a helper of half a megabyte was one or none, and the total
 * was off by every row's rounding together.
 */
export const megabytes = (bytes: number): number => bytes / (1024 * 1024);
