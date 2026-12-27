/* FluidEQ — GPL-3.0-or-later */
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ISecondOutputsState } from '../../common/secondOutputs';
import { reportError } from '../utils/logger';
import { useTranslation } from '../utils/I18nContext';
import { clampMirrorVolume } from './outputMirror';
import {
  forgetPageMirrorChoice,
  type IMirrorSource,
  loadPageMirrorChoice,
} from './pageMirrorChoice';
import { useOutputDelays } from './useOutputDelays';

type TBridge = typeof window.electron.ipcRenderer;

/**
 * The bridge as a page may find it: a page newer than its preload has none
 * of these, and then shows nothing as chosen and throws nothing.
 */
const bridge = ():
  | Partial<
      Pick<
        TBridge,
        | 'getSecondOutputs'
        | 'onSecondOutputs'
        | 'onSecondOutputDelay'
        | 'adoptSecondOutputs'
        | 'toggleSecondOutput'
        | 'setSecondOutputVolume'
      >
    >
  | undefined => window.electron?.ipcRenderer;

/**
 * The second outputs as main keeps and plays them, on Windows
 * (`main/secondOutputKeeper.ts`): the page asks what is chosen and what
 * plays, is told when that changes, and sends what a hand changed. Nothing
 * here starts or stops an output, so they play on with this page reloaded,
 * asleep behind the compact player, or gone.
 *
 * The page kept the choice itself before main did. The first page to find a
 * main that has never kept one hands its own over, once, and lets its copy
 * go.
 *
 * Does nothing while `isOn` is false: elsewhere the page keeps and plays
 * them itself (`usePageMirrors`).
 */
const useKeptSecondOutputs = (isOn: boolean): IMirrorSource => {
  const { t } = useTranslation();
  const [kept, setKept] = useState<ISecondOutputsState>();
  // The level under the hand, shown at once: main is told each move, and
  // what it says back arrives a moment behind the pointer.
  const [moved, setMoved] = useState<Readonly<Record<string, number>>>({});
  const { delays, delayKinds, report, keepOnly } = useOutputDelays();

  useEffect(() => {
    const api = isOn ? bridge() : undefined;
    const { getSecondOutputs, onSecondOutputs } = api ?? {};
    if (!api || !getSecondOutputs || !onSecondOutputs) {
      return undefined;
    }
    let isGone = false;
    const offState = onSecondOutputs((next) => {
      if (!isGone) {
        setKept(next);
      }
    });
    const offDelay = api.onSecondOutputDelay?.(report);
    const read = async () => {
      const first = await getSecondOutputs();
      if (isGone || !first) {
        return;
      }
      setKept((current) => current ?? first);
      // What each was last said to be behind by: a page built while they
      // play shows it without waiting for the next report.
      Object.entries(first.delays).forEach(([guid, delay]) =>
        report(guid, delay.milliseconds, delay.kind),
      );
      if (first.isKept || !api.adoptSecondOutputs) {
        return;
      }
      // Let go of here only once main has it: a copy dropped before that
      // would be a choice nobody holds.
      await api.adoptSecondOutputs(loadPageMirrorChoice());
      forgetPageMirrorChoice();
    };
    read().catch((error: unknown) =>
      reportError('Could not read the second outputs', error),
    );
    return () => {
      isGone = true;
      offState();
      offDelay?.();
    };
  }, [isOn, report]);

  // An output that stopped has no delay to show.
  const running = kept?.running;
  useEffect(() => {
    const isRunning = (guid: string) => running?.includes(guid) === true;
    keepOnly(isRunning, () => false);
  }, [running, keepOnly]);

  const toggle = useCallback((guid: string) => {
    bridge()
      ?.toggleSecondOutput?.(guid)
      .catch((error: unknown) =>
        reportError('Could not change the second outputs', error),
      );
  }, []);

  const setVolume = useCallback((guid: string, value: number) => {
    const volume = clampMirrorVolume(value);
    setMoved((current) => ({ ...current, [guid]: volume }));
    bridge()
      ?.setSecondOutputVolume?.(guid, volume)
      .catch((error: unknown) =>
        reportError('Could not change second output volume', error),
      );
  }, []);

  return useMemo(
    () => ({
      selectedGuids: kept?.guids ?? [],
      volumes: { ...kept?.volumes, ...moved },
      runningGuids: kept?.running ?? [],
      delays,
      delayKinds,
      error:
        kept !== undefined && kept.failed.length > 0
          ? t('extraOutput.unmatched')
          : '',
      toggle,
      setVolume,
    }),
    [kept, moved, delays, delayKinds, t, toggle, setVolume],
  );
};

export default useKeptSecondOutputs;
