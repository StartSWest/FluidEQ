/* FluidEQ — GPL-3.0-or-later */
import { useEffect, useRef, useState } from 'react';
import type { TOutputDelayKind } from '../../common/outputDelay';
import type { ICaptureGraph } from '../graph/useLiveOutputSpectrum';
import {
  startOutputMirror,
  MAX_MIRROR_VOLUME,
  type IOutputMirror,
} from './outputMirror';
import { useOutputDelays } from './useOutputDelays';

export interface IDesiredMirror {
  guid: string;
  sinkId: string;
}
interface IRunningMirror extends IDesiredMirror {
  mirror: IOutputMirror;
}
const same = (a: IDesiredMirror, b: IDesiredMirror) => a.sinkId === b.sinkId;

/** The running mirrors, and how far behind each plays (`useOutputDelays`). */
export interface IMirrorPlayback {
  runningGuids: string[];
  /** Milliseconds, by endpoint GUID; absent until the first report. */
  delays: Readonly<Record<string, number>>;
  delayKinds: Readonly<Record<string, TOutputDelayKind>>;
}

/**
 * The mirrors the page plays itself, through Web Audio: where FluidEQ does
 * not run on Windows. There main keeps and plays the second outputs, and no
 * page starts one (`useKeptSecondOutputs`).
 *
 * Starts belong to one capture/device generation. Late promises can only
 * dispose themselves; they cannot resurrect a mirror after a switch/unmount.
 */
export const useMirrorPlayback = (
  desired: IDesiredMirror[],
  volumes: Record<string, number>,
  capture: ICaptureGraph | undefined,
  sourceGuid: string | undefined,
  onError: (error: unknown) => void,
): IMirrorPlayback => {
  const [runningGuids, setRunningGuids] = useState<string[]>([]);
  const { delays, delayKinds, report, keepOnly, clear } = useOutputDelays();
  const [revision, setRevision] = useState(0);
  const running = useRef(new Map<string, IRunningMirror>());
  const pending = useRef(
    new Map<string, { wanted: IDesiredMirror; controller: AbortController }>(),
  );
  const failures = useRef(new Map<string, IDesiredMirror>());
  const generation = useRef(0);
  const current = useRef({ desired, volumes, onError });
  current.current = { desired, volumes, onError };

  // Web Audio recreates a graph when its captured endpoint changes, and
  // what failed against one endpoint may play against the next.
  useEffect(() => {
    const started = running.current;
    const starting = pending.current;
    generation.current += 1;
    failures.current.clear();
    clear();
    setRunningGuids([]);
    return () => {
      generation.current += 1;
      started.forEach((entry) => entry.mirror.stop());
      started.clear();
      starting.forEach((entry) => entry.controller.abort());
      starting.clear();
    };
  }, [capture, sourceGuid, clear]);

  useEffect(() => {
    const epoch = generation.current;
    const publish = () => {
      const next = [...running.current.keys()];
      setRunningGuids((previous) =>
        previous.length === next.length &&
        previous.every((guid, i) => guid === next[i])
          ? previous
          : next,
      );
      keepOnly(
        (guid) => running.current.has(guid),
        (guid) => pending.current.has(guid),
      );
    };
    running.current.forEach((entry, guid) => {
      const wanted = desired.find((candidate) => candidate.guid === guid);
      if (!wanted || !same(entry, wanted)) {
        entry.mirror.stop();
        running.current.delete(guid);
      }
    });
    failures.current.forEach((entry, guid) => {
      const wanted = desired.find((candidate) => candidate.guid === guid);
      if (!wanted || !same(entry, wanted)) {
        failures.current.delete(guid);
      }
    });
    pending.current.forEach((entry, guid) => {
      const wanted = desired.find((candidate) => candidate.guid === guid);
      if (!wanted || !same(entry.wanted, wanted)) {
        entry.controller.abort();
      }
    });
    if (!capture || !sourceGuid) {
      publish();
      return;
    }
    desired.forEach((wanted) => {
      if (
        running.current.has(wanted.guid) ||
        pending.current.has(wanted.guid) ||
        failures.current.has(wanted.guid)
      ) {
        return;
      }
      const token = { wanted, controller: new AbortController() };
      pending.current.set(wanted.guid, token);
      // A start that fails is said once and not tried again until what is
      // wanted moves: nothing here had opened, so there is nothing to stop.
      const reportFailure = (error: unknown) => {
        if (generation.current !== epoch || token.controller.signal.aborted) {
          return;
        }
        failures.current.set(wanted.guid, wanted);
        current.current.onError(error);
        publish();
      };
      startOutputMirror({
        capture,
        sinkId: wanted.sinkId,
        volume: current.current.volumes[wanted.guid] ?? MAX_MIRROR_VOLUME,
        onDelay: (milliseconds, kind) => {
          if (generation.current !== epoch || token.controller.signal.aborted) {
            return;
          }
          report(wanted.guid, milliseconds, kind);
        },
      })
        .then((mirror) => {
          const latest = current.current.desired.find(
            (candidate) => candidate.guid === wanted.guid,
          );
          if (
            generation.current !== epoch ||
            token.controller.signal.aborted ||
            !latest ||
            !same(wanted, latest)
          ) {
            mirror.stop();
            return undefined;
          }
          mirror.setVolume(
            current.current.volumes[wanted.guid] ?? MAX_MIRROR_VOLUME,
          );
          running.current.set(wanted.guid, { ...wanted, mirror });
          publish();
          return undefined;
        })
        .catch(reportFailure)
        .finally(() => {
          if (pending.current.get(wanted.guid) === token) {
            pending.current.delete(wanted.guid);
            // A change of output may have arrived while the previous start was
            // in flight. Settling that promise, rather than a timer, retries
            // it.
            if (generation.current === epoch) {
              setRevision((value) => value + 1);
            }
          }
        });
    });
    publish();
  }, [capture, desired, revision, sourceGuid, report, keepOnly]);

  useEffect(() => {
    running.current.forEach((entry, guid) =>
      entry.mirror.setVolume(volumes[guid] ?? MAX_MIRROR_VOLUME),
    );
  }, [runningGuids, volumes]);
  return { runningGuids, delays, delayKinds };
};
