import type { TranslationKey } from '../../common/i18n';
import type {
  IWallpaperScreen,
  TWallpaperError,
  TWallpaperMotion,
  TWallpaperPause,
} from '../../common/wallpaper';
import type { TWallpaperFrameRate } from '../../common/wallpaperFrameRate';
import type { TCommunityGlyph } from '../community/Glyph';

export const MOTION_COPY: Record<
  TWallpaperMotion,
  { glyph: TCommunityGlyph; name: TranslationKey; hint: TranslationKey }
> = {
  music: {
    glyph: 'music',
    name: 'wallpaper.motion.music',
    hint: 'wallpaper.motion.music.hint',
  },
  calm: {
    glyph: 'calm',
    name: 'wallpaper.motion.calm',
    hint: 'wallpaper.motion.calm.hint',
  },
};

/** Each desktop frame rate's name on its segment, and what it costs. */
export const FRAME_RATE_COPY: Record<
  TWallpaperFrameRate,
  { name: TranslationKey; hint: TranslationKey }
> = {
  thirty: {
    name: 'wallpaper.frameRate.thirty',
    hint: 'wallpaper.frameRate.thirty.hint',
  },
  sixty: {
    name: 'wallpaper.frameRate.sixty',
    hint: 'wallpaper.frameRate.sixty.hint',
  },
  display: {
    name: 'wallpaper.frameRate.display',
    hint: 'wallpaper.frameRate.display.hint',
  },
};

export const ERROR_KEYS: Record<TWallpaperError, TranslationKey> = {
  unsupported: 'wallpaper.error.unsupported',
  unavailable: 'wallpaper.error.unavailable',
  'not-entitled': 'wallpaper.error.notEntitled',
  'missing-scene': 'wallpaper.error.missingScene',
  refused: 'wallpaper.error.refused',
  'missing-display': 'wallpaper.error.missingDisplay',
  host: 'wallpaper.error.host',
  renderer: 'wallpaper.error.renderer',
  audio: 'wallpaper.error.audio',
  'peer-not-playable': 'wallpaper.error.peerNotPlayable',
  'peer-failed': 'wallpaper.error.peerFailed',
};

export const PAUSE_KEYS: Record<TWallpaperPause, TranslationKey> = {
  locked: 'wallpaper.pause.locked',
  suspended: 'wallpaper.pause.suspended',
  battery: 'wallpaper.pause.battery',
  game: 'wallpaper.pause.game',
  covered: 'wallpaper.pause.covered',
  // FluidEQ's own window covering it is windows covering it, to the listener.
  window: 'wallpaper.pause.covered',
  // The person's own pause: what they did, said plainly.
  user: 'wallpaper.status.paused',
};

/**
 * FluidEQ's Pause and Stop act on this monitor: it plays FluidEQ's scene, or
 * waits for one, or another app plays it and takes FluidEQ's word. A monitor
 * of an app that does not is shown, and left to it.
 */
export const playsHere = (screen: IWallpaperScreen): boolean =>
  screen.peer === undefined || screen.peer.reached === true;

/**
 * The person paused this monitor, so its button says Resume. Another app's
 * monitor says only that it is paused, by whoever paused it.
 */
export const pausedByPerson = (screen: IWallpaperScreen): boolean =>
  screen.peer === undefined
    ? screen.paused === true
    : screen.phase === 'paused';

/** One monitor's status as a sentence, where nothing else says what it is. */
export const screenStatusKey = (screen: IWallpaperScreen): TranslationKey => {
  if (screen.phase === 'error') {
    return ERROR_KEYS[screen.error ?? 'unavailable'];
  }
  if (screen.phase === 'paused') {
    return screen.pauseReason
      ? PAUSE_KEYS[screen.pauseReason]
      : 'wallpaper.status.paused';
  }
  return screen.phase === 'running'
    ? 'wallpaper.status.running'
    : 'wallpaper.status.starting';
};

/**
 * The one word a monitor tile has room for. A calm background playing says
 * Calm: that it plays is the dot beside the word, and how is what differs.
 */
export const screenPhaseKey = (screen: IWallpaperScreen): TranslationKey => {
  switch (screen.phase) {
    case 'running':
      return screen.motion === 'calm'
        ? 'wallpaper.motion.calm'
        : 'wallpaper.phase.playing';
    case 'paused':
      return 'wallpaper.phase.paused';
    case 'error':
      return 'wallpaper.phase.stopped';
    default:
      return 'wallpaper.phase.starting';
  }
};

/**
 * A monitor's line in a list already titled "Desktop background": a word
 * while it plays, and the reason whenever it does not. Whether it is calm is
 * the row's own switch, so the word does not say it twice.
 */
export const screenDetailKey = (screen: IWallpaperScreen): TranslationKey => {
  if (screen.phase === 'error') {
    return ERROR_KEYS[screen.error ?? 'unavailable'];
  }
  if (screen.phase === 'paused' && screen.pauseReason === 'user') {
    return 'wallpaper.phase.paused';
  }
  if (screen.phase === 'paused' && screen.pauseReason) {
    return PAUSE_KEYS[screen.pauseReason];
  }
  return screen.phase === 'running'
    ? 'wallpaper.phase.playing'
    : screenPhaseKey(screen);
};
