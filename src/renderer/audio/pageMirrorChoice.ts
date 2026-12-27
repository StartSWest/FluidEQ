/* FluidEQ — GPL-3.0-or-later */
import type { ISecondOutputChoice } from '../../common/secondOutputs';
import type { TOutputDelayKind } from '../../common/outputDelay';
import { clampMirrorVolume } from './outputMirror';

/**
 * Which second outputs are chosen, what plays and how to change it, as the
 * card needs it, from whoever keeps them: main on Windows
 * (`useKeptSecondOutputs`), the page itself elsewhere (`usePageMirrors`).
 */
export interface IMirrorSource {
  selectedGuids: string[];
  /** How loud each plays, 0 to 1, by endpoint GUID; full for one not here. */
  volumes: Readonly<Record<string, number>>;
  runningGuids: string[];
  /** Milliseconds behind, by endpoint GUID; absent until the first report. */
  delays: Readonly<Record<string, number>>;
  delayKinds: Readonly<Record<string, TOutputDelayKind>>;
  /** What to say when a chosen output could not be played; '' for nothing. */
  error: string;
  toggle: (guid: string) => void;
  setVolume: (guid: string, value: number) => void;
}

/**
 * Where the page keeps the chosen mirrors between runs, where it is the
 * page that keeps them.
 *
 * GUIDs, never sink ids. Chromium salts sink ids per origin and drops them
 * with site data, so a stored one can come back meaning a different speaker;
 * the GUID is what Windows and APO already agree on.
 */
const MIRROR_TARGETS_KEY = 'fluideq-mirror-target-guids';
/** Levels, keyed by the same GUIDs and for the same reason. */
const MIRROR_VOLUMES_KEY = 'fluideq-mirror-volumes';

export const loadMirrorSelection = (): string[] => {
  try {
    const stored = JSON.parse(localStorage.getItem(MIRROR_TARGETS_KEY) ?? '[]');
    return Array.isArray(stored)
      ? stored.filter((guid): guid is string => typeof guid === 'string')
      : [];
  } catch {
    return [];
  }
};

export const loadMirrorVolumes = (): Record<string, number> => {
  try {
    const stored = JSON.parse(localStorage.getItem(MIRROR_VOLUMES_KEY) ?? '{}');
    if (!stored || typeof stored !== 'object' || Array.isArray(stored)) {
      return {};
    }
    return Object.fromEntries(
      Object.entries(stored as Record<string, unknown>)
        .filter(([, value]) => typeof value === 'number')
        .map(([guid, value]) => [guid, clampMirrorVolume(value as number)]),
    );
  } catch {
    return {};
  }
};

export const saveMirrorSelection = (guids: string[]): void =>
  localStorage.setItem(MIRROR_TARGETS_KEY, JSON.stringify(guids));

export const saveMirrorVolumes = (volumes: Record<string, number>): void =>
  localStorage.setItem(MIRROR_VOLUMES_KEY, JSON.stringify(volumes));

/** The page's whole choice, as main takes it over once on Windows. */
export const loadPageMirrorChoice = (): ISecondOutputChoice => ({
  guids: loadMirrorSelection(),
  volumes: loadMirrorVolumes(),
});

/**
 * The page's own copy let go, once main keeps the choice: two copies of it
 * would be two answers to which outputs are chosen.
 */
export const forgetPageMirrorChoice = (): void => {
  localStorage.removeItem(MIRROR_TARGETS_KEY);
  localStorage.removeItem(MIRROR_VOLUMES_KEY);
};
