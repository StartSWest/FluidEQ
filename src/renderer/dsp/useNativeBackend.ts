/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The switch, bound to the store.
 *
 * Four lines of effect around `nativeBackend.ts`, which holds everything worth
 * testing. The split is deliberate: an ordering bug — the device opened before
 * the chain arrived — is a real defect with a real symptom, and it belongs
 * somewhere a test can reach without a renderer.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { IDspSettings } from '../../common/dsp/chain';
import { setPlayerProcessingLatency } from './processingLatency';
import {
  playerRunsRack,
  readRackGate,
  rackFor,
  useRackGate,
} from './rackPlacement';
import {
  INativeBackendController,
  createNativeBackendController,
} from './nativeBackend';
import createNativeMirror from './nativeMirror';
import {
  INativeMirror,
  INativeMirrorOptions,
  INativeMirrorState,
} from './nativeMirrorTypes';
import { THostClient, useHostClient } from './hostLease';
import {
  holdHost,
  hostWantedAfter,
  quietenFor,
  takesHostOver,
  wantHost,
} from './hostResidency';
import {
  INativeTransportFrame,
  quantizeTransportPosition,
} from '../../common/dsp/nativeTransport';
import {
  setDspNativeNoiseProfileSink,
  setDspNativeTrackGainSink,
} from './useDspEngine';
import { DECK_EMPTY, DECK_ENDED } from '../../common/dsp/deckState';
import {
  clearDspNativeTransport,
  setDspNativeDeviceGeneration,
  setDspNativeTransport,
  useDspNativeDeviceGeneration,
  setDspNativeState,
  setDspRackGate,
  useDspNativeState,
  readPlaybackDspSettings,
  readPlaybackPresetTone,
  usePlaybackPresetTone,
} from './store';
import {
  prepareDspSourceStart,
  releaseDspSourcePlayback,
} from './sourceAnalysis';
import { onDspPlacementLetGo } from './placementLetGo';

/**
 * The preload bridge, read through a widening rather than declared present.
 *
 * This module is imported by tests that never load a preload, and asserting a
 * global that is genuinely absent there is a lie the type system would repeat.
 */
const bridgeOf = ():
  Parameters<typeof createNativeBackendController>[0] | undefined => {
  const found = (
    window as unknown as {
      electron?: {
        ipcRenderer?: Record<string, unknown>;
      };
    }
  ).electron?.ipcRenderer;
  return typeof found?.startDspHost === 'function'
    ? (found as unknown as Parameters<typeof createNativeBackendController>[0])
    : undefined;
};

/** A window with no preload (the harness) has no host to wait for. */
export const hasNativeHostBridge = (): boolean => bridgeOf() !== undefined;

/** Follows the host process's own state, where the preload offers it. */
const watchHostState = (listener: (state: string) => void): (() => void) => {
  const bridge = bridgeOf() as unknown as
    | {
        onDspHostState?: (listener: (state: string) => void) => () => void;
      }
    | undefined;
  return typeof bridge?.onDspHostState === 'function'
    ? bridge.onDspHostState(listener)
    : () => undefined;
};

/**
 * Returns the controller while the native backend is the selected one.
 *
 * `undefined` when it is not, which is what makes the caller's fallback a
 * branch rather than a flag it has to remember to check — there is nothing to
 * call, so nothing can be called by mistake.
 *
 * `wantsHost` is whether `client` has something for the host to play; it
 * engages only while it also holds the host (`hostLease.ts`). The two are
 * kept apart because the want alone is what decides whether a host the
 * other player lets go of stays running for this one (`hostResidency.ts`).
 * Only the Library's is handed the Library's track gains and noise floor,
 * its analysis of its own tracks.
 */
export const useNativeBackend = (
  settings: IDspSettings,
  wantsHost = true,
  client: THostClient = 'library',
): INativeBackendController | undefined => {
  const holdsHost = useHostClient() === client;
  const drivesHost = wantsHost && holdsHost;
  useEffect(
    () => (wantsHost && bridgeOf() ? wantHost(client) : undefined),
    [wantsHost, client],
  );
  const nativeState = useDspNativeState();
  // The rack as this player may run it: switched off at the root while the
  // FluidEQ Engine is off, the one case the player's copy stands aside for
  // (`rackPlacement.ts`). The same identity as `settings` otherwise, so the
  // update below does not run for a gate change that leaves it alone.
  const gate = useRackGate();
  const hostSettings = useMemo(
    () => rackFor(settings, playerRunsRack(gate)),
    [settings, gate],
  );
  // The curve the Preset layer plays after this copy of the rack, for its
  // Maximizer to limit through (`presetTone.ts`).
  const tone = usePlaybackPresetTone();
  const controllerRef = useRef<INativeBackendController | undefined>(undefined);
  const settingsRef = useRef(hostSettings);
  const toneRef = useRef(tone);
  // Assigned at render rather than in an effect: an effect below may read it
  // in the same commit, and child effects run before a parent's.
  settingsRef.current = hostSettings;
  toneRef.current = tone;

  useEffect(() => {
    if (!drivesHost) {
      /**
       * Having a track, not playing one. See `usePlayerEngine`.
       *
       * This was `isPlaying` and it made pause a lifecycle event: engine down,
       * mirror torn down, elements handed the audio back, engine up again on
       * the next press. Video library items and an empty deck still have
       * nothing for an audio-only engine to do, and those are the stable facts
       * this now turns on.
       *
       * The state is the other player's engine's too (`hostLease.ts`), and a
       * Library mounting idle mid-karaoke wrote `idle` over its `engaged`:
       * an engaged engine says `idle` in its own teardown, below.
       */
      controllerRef.current = undefined;
      return undefined;
    }
    const bridge = bridgeOf();
    if (!bridge) {
      /**
       * No preload, so no host and no way to get one. Browser playback has to
       * stay audible; saying so is what stops its media elements being muted.
       *
       * `idle` rather than `failed` because nothing was attempted and there is
       * nothing for a user to act on. A packaged app always has its preload —
       * this is the harness, a test renderer, or a window still coming up.
       */
      setDspNativeState('idle');
      return undefined;
    }
    const controller = createNativeBackendController(bridge);
    controller.preparePlayback = async () => {
      await prepareDspSourceStart((ready) =>
        setDspRackGate({
          librarySourceReady: ready,
          libraryAudible: true,
        }),
      );
      // Gate subscribers update React on its next render. This start needs
      // the main output's actual rack acknowledged before Play, including
      // when preparation refused the native path and restores the host.
      await controller.update(
        rackFor(readPlaybackDspSettings(), playerRunsRack(readRackGate())),
        readPlaybackPresetTone(),
      );
    };
    controller.finishPlayback = async (stopped) => {
      if (await releaseDspSourcePlayback(stopped)) {
        setDspRackGate({ librarySourceReady: false, libraryAudible: false });
      }
    };
    controller.watchLetGo = (listener) => onDspPlacementLetGo(client, listener);
    let isCurrent = true;
    controllerRef.current = controller;
    // Taking a running host over from the other player, the player's media
    // element stays quiet until the host has the track, and for as long as
    // the engine holds it (`useMuteWhileEngaging`). Ended in one commit with
    // the state below.
    const endQuiet = takesHostOver(client)
      ? quietenFor(client)
      : () => undefined;
    let endHold = (): void => undefined;
    // Who holds the host next is asked from inside the queue, once the
    // commit that let go of it has run every effect (`disengage`).
    const handOver = () => hostWantedAfter(client);
    controller
      .engage(settingsRef.current, toneRef.current)
      .then(async (ready) => {
        if (!isCurrent) {
          // The player paused or unmounted while the host was negotiating its
          // endpoint. The old continuation must not overwrite `idle` with a
          // stale failure or leave a late-ready process running unowned.
          if (ready) {
            await controller.disengage(handOver);
          }
          return ready;
        }
        if (ready) {
          endHold = holdHost(client);
        } else {
          // The supervisor has already reported why. Dropping the controller
          // rather than retrying keeps a host that cannot start from being
          // asked again on every settings change.
          controllerRef.current = undefined;
          endQuiet();
        }
        // Both outcomes reported, and the failure is the one that matters: it
        // keeps browser playback audible instead of muting it for an engine
        // that never started.
        setDspNativeState(ready ? 'engaged' : 'failed');
        return ready;
      })
      .catch(() => {
        if (!isCurrent) {
          return;
        }
        controllerRef.current = undefined;
        endQuiet();
        // `failed`, not `idle`: a rejected start is a host that was asked for
        // and did not arrive, which is exactly what the notice is for. Idle
        // means nothing has been attempted.
        setDspNativeState('failed');
      });

    /**
     * A host that kept dying until main stopped starting it again. Said as a
     * start that failed is: the mirror goes, and the song carries on from the
     * media element, where it was left playing to a process that is not there.
     */
    const stopWatching = watchHostState((state) => {
      if (state === 'failed' && controllerRef.current === controller) {
        controllerRef.current = undefined;
        endQuiet();
        setDspNativeState('failed');
      }
    });

    return () => {
      isCurrent = false;
      stopWatching();
      controller
        .finishPlayback?.(controller.transport.pause())
        .catch(() => undefined);
      controllerRef.current = undefined;
      endQuiet();
      setDspNativeState('idle');
      // Held until the let-go has run: the player taking over meanwhile
      // knows it is taking a running host (`takesHostOver`).
      const letGo = endHold;
      controller
        .disengage(handOver)
        .catch(() => undefined)
        .finally(letGo);
    };
  }, [drivesHost, client]);

  useEffect(() => {
    controllerRef.current?.update(hostSettings, tone).catch(() => undefined);
  }, [hostSettings, tone]);

  /**
   * The track-level gains, routed to the host for as long as it is audible.
   *
   * `setDspTrackLevelGains` is the single funnel every one of them passes
   * through, and it reached the worklet and nothing else — so auto-normalize
   * and the LUFS makeup were both silently inert on the native engine. Loud
   * tracks stayed loud and quiet ones stayed quiet, with the panel showing the
   * gain it had calculated and no engine applying it.
   *
   * Registered against the controller so it lives exactly as long as the engine
   * does, and cleared on release rather than left pointing at a host that has
   * gone.
   */
  const controller = controllerRef.current;
  useEffect(() => {
    if (!controller || client !== 'library') {
      return undefined;
    }
    setDspNativeTrackGainSink((inputGainDb, masterLoudnessGainDb) => {
      controller.transport
        .setTrackGains(inputGainDb, masterLoudnessGainDb)
        .catch(() => undefined);
    });
    // The measured floor travels the same way and for the same reason: it is
    // analysis rather than a control, so nothing else in the settings path
    // would ever carry it to the host.
    setDspNativeNoiseProfileSink((profile) => {
      controller.transport.setNoiseProfile(profile).catch(() => undefined);
    });
    return () => {
      setDspNativeTrackGainSink(undefined);
      setDspNativeNoiseProfileSink(undefined);
    };
  }, [client, controller]);

  /**
   * Handed over only once the host has FINISHED engaging, never before.
   *
   * `controllerRef` is assigned synchronously, the moment the effect runs, but
   * `engage` is asynchronous: it spawns the process, waits for the handshake,
   * pushes the chain and only then opens the device. Returning the controller
   * on the strength of the ref alone published it while all of that was still
   * in flight, and the mirror would immediately mute the elements and start
   * issuing load, select and play at a host with no open endpoint.
   *
   * The audible result was silence, and only on the FIRST switch — because
   * `disengage` leaves the process running, so every later engage resolves fast
   * enough to hide it. That is what made it look intermittent: it was a race,
   * and the second attempt always won.
   *
   * Gating on the state means the mirror cannot exist before the engine is
   * ready to be mirrored, which is the same rule as the chain going in before
   * the device.
   */
  return nativeState === 'engaged' ? controllerRef.current : undefined;
};

/**
 * Notice when the host has moved to a different endpoint.
 *
 * A reopen — following the default output to new headphones, or recovering a
 * device that went away — rebuilds the chain and the player, and a rebuilt
 * player has no decks. The endpoint is then correct and every deck is empty, so
 * changing the output was handled and the music still stopped.
 *
 * Only this side knows what was playing and where, so the generation counter in
 * telemetry is the host asking for it back.
 */
export const useNativeDeviceGeneration = (
  controller: INativeBackendController | undefined,
): void => {
  useEffect(() => {
    if (!controller) {
      return undefined;
    }
    const bridge = bridgeOf() as unknown as
      | {
          onDspHostTelemetry?: (
            listener: (frame: { deviceGeneration: number }) => void,
          ) => () => void;
        }
      | undefined;
    if (typeof bridge?.onDspHostTelemetry !== 'function') {
      return undefined;
    }
    return bridge.onDspHostTelemetry((frame) =>
      setDspNativeDeviceGeneration(frame.deviceGeneration),
    );
  }, [controller]);
};

/**
 * The seek bar and end-of-track, from the engine that is making the sound.
 *
 * Every consumer of this used to read a muted `<audio>` element that decoded
 * the same file a second time purely to be a clock. Two clocks that could
 * disagree — and did, for an evening: a deck cued at the position the previous
 * track had reached played from the middle while the bar read zero, each side
 * telling the truth about a different player.
 *
 * Cleared when the engine lets go, for the reason `useNativeMeters` gives
 * about the analysers: anything else leaves the bar frozen on the last frame
 * of a transport that has stopped.
 *
 * The playhead is rounded to a quarter second, by the rule main also uses to
 * decide which frames a minimised window still needs — see `nativeTransport`.
 */
export const useNativeTransport = (
  controller: INativeBackendController | undefined,
): void => {
  useEffect(() => {
    if (!controller) {
      clearDspNativeTransport();
      setPlayerProcessingLatency(undefined);
      return undefined;
    }
    const bridge = bridgeOf() as unknown as
      | {
          onDspHostTelemetry?: (
            listener: (frame: INativeTransportFrame) => void,
          ) => () => void;
        }
      | undefined;
    if (typeof bridge?.onDspHostTelemetry !== 'function') {
      return undefined;
    }
    const stop = bridge.onDspHostTelemetry((frame) => {
      setPlayerProcessingLatency(
        frame.processingLatency && frame.processingEndpoint
          ? {
              endpoint: frame.processingEndpoint,
              latency: frame.processingLatency,
            }
          : undefined,
      );
      setDspNativeTransport({
        hasSource: frame.deckState !== DECK_EMPTY,
        positionSeconds: quantizeTransportPosition(frame.deckPositionSeconds),
        durationSeconds: frame.deckDurationSeconds,
        ended: frame.deckState === DECK_ENDED,
      });
    });
    return () => {
      stop();
      clearDspNativeTransport();
      setPlayerProcessingLatency(undefined);
    };
  }, [controller]);
};

/**
 * Keep the native engine in step with the player, and mute the elements.
 *
 * The element keeps every job it has — position, events, the queue's advance,
 * the crossfade's cue — and only the sound moves. That is what makes this an
 * A/B rather than two players: everything except the audio path is identical,
 * so the difference being listened for is not buried under a dozen others.
 */
export const useNativeMirror = (
  controller: INativeBackendController | undefined,
  elements: readonly HTMLMediaElement[],
  state: INativeMirrorState,
  /** The Karaoke's (`INativeMirrorOptions`); read when the mirror is built. */
  options?: INativeMirrorOptions & {
    onOwnership?: (hostOwnsTransport: boolean) => void;
  },
): ((positionMs: number) => Promise<boolean>) => {
  const mirrorRef = useRef<INativeMirror | undefined>(undefined);
  const stateRef = useRef(state);
  stateRef.current = state;
  const optionsRef = useRef(options);
  optionsRef.current = options;
  // Whether the host has the track rather than the media elements, as the
  // mirror reports it. See `isAudible` below.
  const [hostOwns, setHostOwns] = useState(false);
  // Whether the rack's placement is held for that track, through a pause
  // too (`mirrorPlacement.ts`). See `isAudible` below.
  const [placementHeld, setPlacementHeld] = useState(false);
  /**
   * Rebuilt when the host moves to a different endpoint.
   *
   * A reopen leaves every deck empty, and building a mirror is exactly the work
   * of putting a track back: it mutes the elements, loads the current file,
   * seeks to where the element already is and plays if the element is playing.
   * Depending on the generation therefore re-cues without a second code path
   * that would have to be kept in step with .
   */
  const deviceGeneration = useDspNativeDeviceGeneration();
  /**
   * Where the mirror before this one left a song, until the element says so
   * itself: it is told as that mirror goes, and answers a moment after the
   * next one has cued the song where the element stood, minutes back.
   */
  const leftAtRef = useRef<
    { mediaPath?: string; staleMs: number; positionMs: number } | undefined
  >(undefined);
  const whereItIs = (now: INativeMirrorState): INativeMirrorState => {
    const left = leftAtRef.current;
    if (!left) {
      return now;
    }
    if (now.mediaPath !== left.mediaPath || now.positionMs !== left.staleMs) {
      leftAtRef.current = undefined;
      return now;
    }
    return { ...now, positionMs: left.positionMs };
  };

  useEffect(() => {
    if (!controller) {
      return undefined;
    }
    const built = optionsRef.current;
    const mirror = createNativeMirror(
      controller,
      elements,
      (owns) => {
        setHostOwns(owns);
        optionsRef.current?.onOwnership?.(owns);
      },
      {
        claimSource: built?.claimSource,
        readHostPosition: built?.readHostPosition,
        onTrackRefused: () => optionsRef.current?.onTrackRefused?.(),
        takeOver: built?.takeOver,
        onTaken: built?.onTaken,
        onPlacement: setPlacementHeld,
        onClockTrack: (path) => optionsRef.current?.onClockTrack?.(path),
      },
    );
    mirrorRef.current = mirror;
    // Immediately, not on the next tick: the switch can be flipped mid-track
    // and the host should pick up where the element already is.
    mirror.sync(whereItIs(stateRef.current));
    return () => {
      mirrorRef.current = undefined;
      /**
       * Whether the listener still wants sound, read at the moment of teardown.
       *
       * `stateRef` and not a captured value: this cleanup closes over the
       * render that created the mirror, and the thing that usually tears it
       * down is precisely a change to `isPlaying`. A captured `true` would hand
       * the elements back running every time somebody pressed Pause.
       *
       * Two opposite reasons reach this line. The DSP switch going off
       * mid-track has to leave the music playing on the elements; the listener
       * pressing Stop or Pause disengages the engine too — see the effect above,
       * keyed on whether library audio is playing — and must leave them alone.
       * Only the player knows which, so it is asked.
       */
      const leftAt = mirror.release(stateRef.current.isPlaying);
      leftAtRef.current =
        leftAt === undefined
          ? undefined
          : {
              mediaPath: stateRef.current.mediaPath,
              staleMs: stateRef.current.positionMs,
              positionMs: leftAt * 1_000,
            };
    };
  }, [controller, elements, deviceGeneration]);

  useEffect(() => {
    mirrorRef.current?.sync(whereItIs(state));
  }, [state.mediaPath, state.isPlaying, state.positionMs, state]);

  /**
   * Whether the Library player is the sound — its own engine engaged and the
   * track it started still held, playing or paused. While it is, the
   * FluidEQ Engine's copy of the rack stands aside, or every track the
   * Library plays would go through the rack twice (`rackPlacement.ts`) —
   * unless the engine has taken the Library's source itself
   * (`librarySourceReady`). A player whose host failed — or
   * could not open this one file, and handed it back to the media elements —
   * plays with no rack of its own, so the engine keeps its copy and the
   * Library still gets one. Asked of the mirror rather than inferred from
   * the controller existing: a host that is up but refused a file still
   * existed, and the track played with no rack anywhere.
   *
   * Held through a pause rather than following `isPlaying`: a pause that
   * handed the rack back to the engine rebuilt the engine's graph, and the
   * resume rebuilt it again with a delay 96 frames shorter, crossing over
   * as the music came back (`mirrorPlacement.ts`).
   */
  const isAudible = hostOwns && placementHeld;
  useEffect(() => {
    if (!isAudible) {
      return undefined;
    }
    setDspRackGate({ libraryAudible: true });
    return () => setDspRackGate({ libraryAudible: false });
  }, [isAudible]);

  /**
   * The scrubber's way through to the deck that is audible.
   *
   * Stable for the life of the player and reads the mirror through the ref, so
   * it does not change identity when the engine is rebuilt around a new
   * endpoint — every callback that takes it downstream would otherwise be
   * rebuilt with it, on a path where the seek and the rebuild race.
   *
   * Answered "not taken" while there is no mirror rather than an optional:
   * the caller already knows whether the host owns the transport, from
   * telemetry, and that is a different question from whether the mirror
   * exists.
   */
  // A seek continues the same passage: the engine is not told of it, or it
  // would start its graph empty mid-song (`sourceAnalysis.ts`, `latest`).
  return useCallback(
    (positionMs: number) =>
      mirrorRef.current?.seek(positionMs) ?? Promise.resolve(false),
    [],
  );
};
