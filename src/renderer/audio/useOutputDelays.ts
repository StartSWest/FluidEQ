/* FluidEQ — GPL-3.0-or-later */
import { useCallback, useMemo, useRef, useState } from 'react';
import type { TOutputDelayKind } from '../../common/outputDelay';
import {
  createSteadyReadout,
  type ISteadyReadout,
} from '../remoteAudio/steadyReadout';

/**
 * How far behind each second output plays, as the card shows it.
 *
 * Three kinds of report, each read its own way. A copy's buffer swings with
 * every block, so it is shown as an average that moves only when the delay
 * really does (`steadyReadout.ts`): the panel redraws a few times a minute,
 * not with every report. The engine's is its configured processing, like
 * the main output's delay: a change of effects must show at once, never
 * averaged with the graph before it. And an output with no current report
 * from its engine has no number to show.
 */
export interface IOutputDelays {
  /** Milliseconds, by endpoint GUID; absent until the first report. */
  delays: Readonly<Record<string, number>>;
  delayKinds: Readonly<Record<string, TOutputDelayKind>>;
  /** One report from the output `guid`; a copy's buffer when no kind is said. */
  report: (guid: string, milliseconds: number, kind?: TOutputDelayKind) => void;
  /**
   * What stopped has no delay to show, and the next one on the same output
   * starts its average afresh: one still opening keeps what it has.
   */
  keepOnly: (
    isRunning: (guid: string) => boolean,
    isOpening: (guid: string) => boolean,
  ) => void;
  /** Everything forgotten at once. */
  clear: () => void;
}

export const useOutputDelays = (): IOutputDelays => {
  const [delays, setDelays] = useState<Readonly<Record<string, number>>>({});
  const [delayKinds, setDelayKinds] = useState<
    Readonly<Record<string, TOutputDelayKind>>
  >({});
  const kinds = useRef(new Map<string, TOutputDelayKind>());
  const readouts = useRef(new Map<string, ISteadyReadout>());

  const report = useCallback(
    (guid: string, milliseconds: number, kind: TOutputDelayKind = 'buffer') => {
      if (kinds.current.get(guid) !== kind) {
        readouts.current.delete(guid);
        kinds.current.set(guid, kind);
        setDelayKinds((previous) => ({ ...previous, [guid]: kind }));
      }
      if (kind === 'unavailable') {
        // A route without a current engine report has no number to show.
        setDelays((previous) => {
          if (!(guid in previous)) {
            return previous;
          }
          const next = { ...previous };
          delete next[guid];
          return next;
        });
        return;
      }
      if (kind === 'engine') {
        // These are the configured processing buffers, like main's delay.
        // An effects change must appear immediately, not be averaged with
        // the previous graph's delay.
        setDelays((previous) =>
          previous[guid] === milliseconds
            ? previous
            : { ...previous, [guid]: milliseconds },
        );
        return;
      }
      let readout = readouts.current.get(guid);
      if (!readout) {
        readout = createSteadyReadout();
        readouts.current.set(guid, readout);
      }
      const shown = readout.next(milliseconds, performance.now());
      if (shown !== undefined) {
        setDelays((previous) => ({ ...previous, [guid]: shown }));
      }
    },
    [],
  );

  const keepOnly = useCallback(
    (
      isRunning: (guid: string) => boolean,
      isOpening: (guid: string) => boolean,
    ) => {
      [...readouts.current.keys()].forEach((guid) => {
        if (!isRunning(guid) && !isOpening(guid)) {
          readouts.current.delete(guid);
          kinds.current.delete(guid);
        }
      });
      setDelays((previous) =>
        Object.keys(previous).every(isRunning)
          ? previous
          : Object.fromEntries(
              Object.entries(previous).filter(([guid]) => isRunning(guid)),
            ),
      );
    },
    [],
  );

  const clear = useCallback(() => {
    readouts.current.clear();
    kinds.current.clear();
    setDelayKinds({});
    setDelays({});
  }, []);

  return useMemo(
    () => ({ delays, delayKinds, report, keepOnly, clear }),
    [delays, delayKinds, report, keepOnly, clear],
  );
};
