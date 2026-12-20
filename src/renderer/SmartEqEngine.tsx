/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import { startTransition, useEffect, useRef, useState } from 'react';
import type { ISmartEqSettings } from 'common/constants';
import {
  SMART_EQ_MAX_FREQUENCY,
  SMART_EQ_MIN_FREQUENCY,
  describeSmartEqLayer,
  getSmartEqBands,
  hasSmartEqLayer,
} from 'common/smartEq';
import { describeCorrectionNeed } from './utils/autoBalanceNarration';
import { useFluidEqContext } from './utils/FluidEqContext';
import { useFluidEqSmartEq } from './utils/fluidEqSmartEq';
import { useTranslation } from './utils/I18nContext';
import { setSmartEq as setSmartEqApi } from './utils/equalizerApi';
import {
  isSongSoundLent,
  noteSmartEqHeld,
  noteSmartEqWrite,
} from './audio/songEqSession';
import { createSmartEqLive } from './audio/smartEqLive';
import { useCurrentEngine } from './utils/audioEngineContext';
import { useNowPlayingIdentity } from './audio/nowPlayingIdentity';
import { usePlaybackOwner } from './audio/playbackOwner';
import { useLastPlayingOwner } from './audio/transportSource';
import {
  IMeasurement,
  ISmartEqPreviewReport,
  measureSource,
} from './audio/smartEqMeasurement';
import type { TRawSourceKind } from './audio/rawSource';
import { useContinuousEq } from './utils/continuousEq';
import {
  CONTINUOUS_HALF_LIFE_MS,
  IBalanceReport,
} from './utils/autoBalanceCapture';
import {
  gainsOf,
  movedRanges,
  smartEqLayerOf,
  solveSmartEq,
} from './utils/smartEqSolve';
import { flashCorrection } from './utils/correctionFlash';
import { setSmartEqStatus } from './utils/smartEqRun';
import {
  TSmartEqHeldOutcome,
  departSmartEqPreview,
  endSmartEqPreview,
  getSmartEqPreview,
  publishSmartEqPreview,
  startSmartEqPreview,
  useSmartEqRemeasures,
} from './utils/smartEqPreview';
import { THeldSongs, createHeldSongs } from './utils/heldSongs';
import {
  SONG_LISTEN_BOUNDS,
  atStrength,
  isReadyToHold,
  missingRangesOf,
  phaseOf,
  previewRegionsOf,
} from './utils/smartEqHold';

/**
 * Every Smart EQ measurement there is, hosted where no tab can end one.
 *
 * Renders nothing. It is mounted once, above the workspace tabs, and the EQ
 * page talks to it through `utils/smartEqRun` — which is the whole point:
 * both measurements used to live inside the EQ page's component, so switching
 * to the Voicing tab unmounted them mid-capture. A continuous mode meant to run
 * all evening stopped because somebody looked at something else, and came back
 * having forgotten every region it had heard.
 *
 * WHAT IT MEASURES IS THE SOURCE, and everything about how it corrects
 * follows from that. The measurement is of the sound before FluidEQ touches
 * it (`audio/rawSource.ts`): the record, with none of the bands, no voicing,
 * no rack and no Smart EQ layer in it. A solve is therefore a pure function
 * of the record, and a solve REPLACES the layer rather than adding to it.
 * The same record gives the same layer whatever was applied before and
 * whatever was played before — and
 * the listener's own bands, voicing and rack sit on top of it as the taste
 * they are, never measured and never corrected.
 *
 * It used to measure the endpoint's loopback — the record with every layer
 * and the whole rack already on it — subtract a model of four of those
 * layers, and add each solve onto the last as a residual. The rack was never
 * in the model, so a compressor, an exciter or the room reshaping the output
 * by several decibels read as faults in the record and were corrected; and
 * the residual loop meant the answer depended on where it started. Both were
 * heard, and both are gone with the loop.
 *
 * It measures in one way: running, a song at a time, each held once heard.
 * There was a second, a single measurement on a press ("Measure once"),
 * with a tap, a status and a write path of its own beside this one; Ivan
 * took it out on 2026-12-10 ("remove measure once and its feature").
 */
const SmartEqEngine = () => {
  const { setSmartEq, bypassed } = useFluidEqContext();
  const smartEq = useFluidEqSmartEq();
  /**
   * The language, on a ref, and the ref is the point.
   *
   * Everything that writes a status here does it from inside a measurement
   * that runs for tens of seconds or, in a continuous mode, all evening — so
   * reading `t` from the closure would freeze the readout in whatever language
   * was selected when the measurement started. Worse, putting it in the
   * effect's dependencies would tear the measurement down and start it again
   * on a language change, taking every region's accumulated evidence with it.
   * A ref is the only version that is both current and free.
   */
  const { t } = useTranslation();
  const tRef = useRef(t);
  tRef.current = t;
  const isContinuousOn = useContinuousEq();
  const isSmartBypassed = bypassed.includes('smart');
  /**
   * Which tap hears the source. The Library plays through FluidEQ's own host,
   * whose input tap is the decoded file; everything else is heard through the
   * process loopback, which Windows delivers ahead of the endpoint's effects.
   *
   * Asked of whoever last played, not of who owns playback this instant: the
   * Library gives up ownership the moment it pauses, so a pause flipped the
   * tap to the process loopback and a resume flipped it back — each flip a
   * new session, the song heard again from nothing and written again
   * mid-song.
   */
  const owner = usePlaybackOwner();
  const lastPlayingOwner = useLastPlayingOwner();
  const sourceKind: TRawSourceKind =
    (owner ?? lastPlayingOwner) === 'library' ? 'host' : 'process';
  /**
   * Which song is playing, and whether anything is.
   *
   * The song is what a running mode measures ONE OF: its session restarts
   * when the song changes, so the layer written for a song is a function of
   * that song alone and the next song is met with an empty accumulator rather
   * than the tail of the last one. Where nothing names the song — a game, a
   * page with no media session — the session runs on a half-life instead and
   * follows the content by forgetting.
   *
   * Whether anything is playing is what tells the measurement it has gone
   * silent: a tap with nothing to hear sends nothing, and nothing is not an
   * event.
   */
  const { identity, isPlaying } = useNowPlayingIdentity();
  const songKey = identity?.key;
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;
  /**
   * The measurement in flight, whichever kind, so silence and a change of
   * song can reach it.
   */
  const measurementRef = useRef<IMeasurement | undefined>(undefined);
  useEffect(() => {
    const measurement = measurementRef.current;
    measurement?.setSilent(!isPlaying);
    if (measurement && getSmartEqPreview().phase !== 'held') {
      publishSmartEqPreview({ isSilent: !isPlaying });
    }
  }, [isPlaying]);
  /**
   * The running mode's song has been heard and written, and its tap closed
   * (`smartEqHold.ts`). Until the next song or a press of Measure again
   * nothing measures; a session counted up opens a new tap.
   */
  const isHeldRef = useRef(false);
  /**
   * The songs that are done, kept apart from the session that heard them
   * (`heldSongs.ts`).
   *
   * The hold used to live and die with the measuring effect, so anything
   * that re-ran that effect — the Smart chip switched off and on, the tap
   * changing, the running mode toggled — forgot the song was done and heard
   * it again from nothing, writing a second curve from a different stretch
   * of it. And a player whose title flickered (an ad, a media session
   * dropping for a moment) counted as two song changes, so the same song
   * came back as a new one. A song now stays done until Measure again is
   * pressed on it: coming back to it resumes its hold and measures nothing.
   */
  const heldSongsRef = useRef<THeldSongs>(createHeldSongs());
  const [session, setSession] = useState(0);
  const remeasures = useSmartEqRemeasures();
  /** The Measure again count the held songs were last checked against. */
  const remeasuredRef = useRef(remeasures);
  /**
   * A new song is a different record: the accumulator starts again, on the
   * same tap while it is still listening. Not a restart of the whole session
   * — that would close the tap and reopen it, which for the process loopback
   * is the capture helper spawned afresh at every track change. A held song
   * has closed its tap already, so the next one opens a new session.
   */
  const songHalfLife = (key: string | undefined) =>
    key === undefined ? CONTINUOUS_HALF_LIFE_MS : undefined;
  const previousSongRef = useRef(songKey);
  /**
   * The Smart layer as it plays: what the window holds, or a step shown a
   * moment ago that the window has not drawn yet (`show` below). Taken from
   * the window only when the window's layer moves, so a render for anything
   * else while a step waits to be drawn does not put the layer before it back
   * — the walk would then measure its next step from a layer no longer
   * playing, and step twice as far.
   */
  const smartEqRef = useRef(smartEq);
  const windowSmartEqRef = useRef(smartEq);
  if (windowSmartEqRef.current !== smartEq) {
    windowSmartEqRef.current = smartEq;
    smartEqRef.current = smartEq;
  }
  const setSmartEqRef = useRef(setSmartEq);
  setSmartEqRef.current = setSmartEq;
  const engine = useCurrentEngine();
  const engineRef = useRef(engine);
  engineRef.current = engine;
  /** `ISmartEqLiveDeps.canWalk`, read through refs so it is always current. */
  const canWalk = () => engineRef.current === 'fluid' && !isSongSoundLent();
  /**
   * The correction put on while it is measured, not only at the end (Ivan,
   * 2026-11-27) — `audio/smartEqLive.ts`, and the reasoning in
   * `utils/smartEqLiveApply.ts`. Every write a measurement makes goes through
   * it. The ref mirrors what is shown at once, so a step half a second later
   * steps from it whether or not the window has drawn since.
   *
   * Shown as a transition. The engine has the step already (`smartEqLive`
   * writes it first); what is left is the graph drawing its Smart line and the
   * output curve 0.5 dB nearer, and drawn urgently that was one block of the
   * main thread a step — about once a second while a song is measured — that
   * every frame of the graph waited behind (measured 2026-11-27 in the app
   * harness: a long task at every step). As a transition React draws it in
   * slices between frames; a newer step simply replaces it.
   */
  const [live] = useState(() =>
    createSmartEqLive({
      playing: () => smartEqRef.current,
      show: (layer) => {
        smartEqRef.current = layer;
        startTransition(() => setSmartEqRef.current(layer));
      },
      canWalk,
      songKey: () => previousSongRef.current,
    }),
  );
  useEffect(() => {
    if (previousSongRef.current === songKey) {
      return;
    }
    heldSongsRef.current.leave(previousSongRef.current);
    previousSongRef.current = songKey;
    // The last song's walk, if one was still landing, ends with it: its
    // curve goes with the song (`closeSession`), and the new song forms
    // from what plays now.
    live.begin();
    // Held, a new session opens a tap for the new song or resumes it if it
    // was held before; on a held song, it closes whatever was measuring
    // meanwhile. The session effect decides which.
    if (isHeldRef.current || heldSongsRef.current.get(songKey)) {
      setSession((count) => count + 1);
      return;
    }
    if (measurementRef.current) {
      measurementRef.current.restart(songHalfLife(songKey));
      startSmartEqPreview();
    }
    // `live` is made once and never changes; named so the rule can see it.
  }, [songKey, live]);
  /**
   * Which tap the loop should open, read from a ref: the callbacks inside a
   * measurement are held for as long as it runs, so reading it through state
   * would give them whatever was current when it started.
   */
  const sourceKindRef = useRef(sourceKind);
  sourceKindRef.current = sourceKind;

  /** The whole answer for a report. */
  const solve = (report: Pick<IBalanceReport, 'samples' | 'regions'>) =>
    solveSmartEq(report);

  /** The solved gains as the layer to write, keeping the listener's strength. */
  const layerOf = (
    gains: Record<string, number>,
    measurement: Parameters<typeof smartEqLayerOf>[1],
  ) => smartEqLayerOf(gains, measurement, smartEqRef.current?.intensity);

  /** What a report measured, as the layer records it. */
  const measuredOf = (report: Pick<IBalanceReport, 'regions' | 'status'>) => {
    const covered = report.regions.filter((region) => region.isCovered);
    return {
      status:
        report.status === 'ready' ? ('ready' as const) : ('partial' as const),
      lowFrequency: covered[0]?.lowFrequency ?? SMART_EQ_MIN_FREQUENCY,
      highFrequency:
        covered[covered.length - 1]?.highFrequency ?? SMART_EQ_MAX_FREQUENCY,
    };
  };

  /** Gains to the layer a report writes, for a step or for the take. */
  const builderOf =
    (measurement: Parameters<typeof smartEqLayerOf>[1]) =>
    (gains: Record<string, number>) =>
      layerOf(gains, measurement);

  /**
   * A measurement that ends with no curve to land — too little heard to
   * correct, cancelled, its tap gone — leaves the sound as it found it: what
   * the walk put on comes off again, walked off on `tap`'s music where the
   * tap is still open and put back at once where it is not. Left on, a
   * half-formed curve played on under "the sound stays as it was".
   */
  const unform = (tap?: AbortController) => {
    const formed = live.endForming();
    if (formed) {
      live.land(
        formed.layer,
        builderOf({
          status: 'partial',
          lowFrequency: SMART_EQ_MIN_FREQUENCY,
          highFrequency: SMART_EQ_MAX_FREQUENCY,
        }),
        () => undefined,
        tap,
      );
    }
  };

  /**
   * The curve forming on the graph, from a checkpoint: solved exactly as the
   * hold will write it, at the layer's strength — and what plays one step
   * nearer it (`live.form`).
   */
  const showPreview = ({
    report,
    measured,
    heardMs,
    isSilent,
  }: ISmartEqPreviewReport) => {
    if (isHeldRef.current) {
      return;
    }
    const gains = solve(report);
    publishSmartEqPreview({
      phase: phaseOf(measured),
      heardMs,
      isSilent,
      gains: gains && atStrength(gains, smartEqRef.current?.intensity),
      regions: previewRegionsOf(report),
      meanCoverage: report.meanCoverage,
      isHeardForming: canWalk(),
    });
    // And heard, a step at a time: the same solve, so what plays walks
    // toward exactly the curve drawn forming.
    if (gains) {
      live.form(gains, builderOf(measuredOf(report)));
    }
  };
  const showPreviewRef = useRef(showPreview);
  showPreviewRef.current = showPreview;

  /** The graph's arrival: the dust settles onto what was decided. */
  const showHeld = (
    report: Pick<IBalanceReport, 'regions'>,
    outcome: TSmartEqHeldOutcome,
    gains: Record<string, number> | undefined,
  ) =>
    publishSmartEqPreview({
      phase: 'held',
      holdId: getSmartEqPreview().holdId + 1,
      outcome,
      isSilent: false,
      missing: missingRangesOf(report),
      regions: previewRegionsOf(report),
      gains: gains && atStrength(gains, smartEqRef.current?.intensity),
    });

  /**
   * Write what a held song was measured to, once — see `smartEqHold.ts`.
   *
   * Written whenever it is not exactly what plays. It also had to differ by
   * a decibel somewhere on the curve, which kept a song on the LAST song's
   * curve whenever the two were close, so what a song played under depended
   * on what played before it. That rule was for a loop rewriting one song
   * all evening; a hold writes once per song, and the same song played again
   * resumes its own hold (`heldSongs.ts`), which describes the same layer and
   * writes nothing. The tilt fit still needs a wide trusted span.
   *
   * Judged against what played before the song's curve started coming in
   * (`endForming`), so "written" and what the remark names are the change
   * the song got, not the last step of it. Written through `smartEqLive`:
   * given the tap, a curve more than a step from what plays walks in on it.
   * It used to refuse while a write was in flight, which once kept two
   * checkpoints of an older loop from both writing; every write now goes out
   * in the order it was decided and the last one wins, and the refusal could
   * only drop a newer answer.
   */
  const writeHeld = (
    report: IBalanceReport,
    tap?: AbortController,
  ): {
    outcome: TSmartEqHeldOutcome;
    gains?: Record<string, number>;
    /** What the song measures to, written now or already playing. */
    layer?: ISmartEqSettings;
  } => {
    const ready = report.regions.filter((region) => region.isCovered);
    const gains = ready.length > 0 ? solve(report) : undefined;
    if (!gains) {
      unform(tap);
      return { outcome: 'short' };
    }
    const playing = smartEqRef.current;
    const formed = live.endForming();
    const before = formed ? formed.layer : playing;
    const build = builderOf(measuredOf(report));
    const measured = build(gains);
    const isNew =
      describeSmartEqLayer(measured) !== describeSmartEqLayer(before);
    const isInPlace =
      describeSmartEqLayer(measured) === describeSmartEqLayer(playing);
    if (!isNew && isInPlace) {
      live.keep();
      return { outcome: 'unchanged', gains, layer: measured };
    }
    // The ranges that actually moved, for the graph to light and the remark
    // to name — not every range the write happened to carry.
    const moved = isNew
      ? movedRanges(report.regions, gains, gainsOf(before))
      : [];
    if (isInPlace) {
      // The walk has already brought it here: kept, as a landing would be.
      live.keep();
      flashCorrection(moved);
    } else {
      // Ours, so the song recorder keeps its loan through it. Marked when it
      // lands and nowhere earlier: that is the moment the chain on disk
      // reaches the song's curve, so it is the moment the sound does.
      live.land(measured, build, () => flashCorrection(moved), tap);
    }
    if (!isNew) {
      return { outcome: 'unchanged', gains, layer: measured };
    }
    // What just moved, phrased as a need — "Needs more deep bass" — so it is
    // the same voice the measurement underneath it speaks in.
    setSmartEqStatus(
      describeCorrectionNeed(
        getSmartEqBands(before),
        gains,
        tRef.current,
        moved,
      ),
    );
    return { outcome: 'written', gains, layer: measured };
  };

  /**
   * A running mode's checkpoint: nothing until the measurement is done with
   * the song, then the take held, its curve landed and the tap closed (Ivan,
   * 2026-11-20: "not sure if measuring all the time is good"). Until then the
   * curve comes in a step at a time as it forms, under the FluidEQ Engine
   * (Ivan, 2026-11-27: "continue to apply the EQ while measuring"); the
   * last song's correction no longer plays on, it went with the last song.
   */
  const applyReport = (
    report: IBalanceReport,
    controller: AbortController,
    measurement: IMeasurement,
  ) => {
    if (isHeldRef.current || controller.signal.aborted) {
      return;
    }
    if (!isReadyToHold(report)) {
      return;
    }
    isHeldRef.current = true;
    // A held song is measured no further: the take is this report, the
    // moment it was ready, exactly as when nothing was put on before it.
    measurement.hold();
    const { outcome, gains, layer } = writeHeld(report, controller);
    heldSongsRef.current.set(previousSongRef.current, {
      report,
      outcome,
      gains,
    });
    // Done with this song: saved for it now, and its alone.
    if (layer) {
      noteSmartEqHeld(layer);
    }
    showHeld(report, outcome, gains);
    // Closes the tap, unless the song's curve is walking in on its music.
    if (!live.isWalkingOn(controller)) {
      controller.abort();
    }
  };

  // Held on a ref so the measurement is not torn down and restarted on every
  // render. Restarting is the one thing this must not do casually: it would
  // take every region's accumulated evidence with it.
  const applyReportRef = useRef(applyReport);
  applyReportRef.current = applyReport;
  const writeHeldRef = useRef(writeHeld);
  writeHeldRef.current = writeHeld;
  const unformRef = useRef(unform);
  unformRef.current = unform;

  useEffect(() => {
    // Switching the Smart EQ layer off stops it: a loop writing a layer that
    // is not in the chain is work nobody can hear. The chip is the switch,
    // and it is one press away.
    if (!isContinuousOn || isSmartBypassed) {
      return undefined;
    }

    // A session of its own forms afresh, and a walk left from the last one
    // ended with it.
    live.begin();
    const songs = heldSongsRef.current;
    if (remeasuredRef.current !== remeasures) {
      // Measure again: this song is heard afresh.
      remeasuredRef.current = remeasures;
      songs.forget(previousSongRef.current);
    }
    const held = songs.get(previousSongRef.current);
    if (held) {
      // Done with this song already: nothing to hear. Written again only if
      // the layer playing is not this song's curve (another song's, or one
      // put on while the mode was off) — the same solve of the same report,
      // so the same curve every time. The same holdId, so the graph does not
      // play the arrival again.
      isHeldRef.current = true;
      const again = writeHeldRef.current(held.report);
      const outcome = again.outcome === 'written' ? 'written' : held.outcome;
      songs.set(previousSongRef.current, {
        ...held,
        outcome,
        gains: again.gains,
      });
      publishSmartEqPreview({
        phase: 'held',
        outcome,
        isSilent: false,
        missing: missingRangesOf(held.report),
        regions: previewRegionsOf(held.report),
        gains:
          again.gains && atStrength(again.gains, smartEqRef.current?.intensity),
      });
      return () => {
        isHeldRef.current = false;
        endSmartEqPreview();
      };
    }

    const controller = new AbortController();
    isHeldRef.current = false;
    startSmartEqPreview();

    const measurement = measureSource(
      {
        source: sourceKind,
        signal: controller.signal,
        isContinuous: true,
        ...SONG_LISTEN_BOUNDS,
        // One song where something names the song; a forgetting window
        // where nothing does. See `songKey` above. Read here for the first
        // song; a later one still listening arrives by `restart`.
        halfLifeMs: songHalfLife(previousSongRef.current),
        onReport: (report) =>
          applyReportRef.current(report, controller, measurement),
        onPreview: (preview) => showPreviewRef.current(preview),
        // After the hold the tap is only the walk's cadence (`applyReport`).
        onAfterTake: (isLast) => live.afterTake(controller, isLast),
      },
      tRef.current,
    );
    measurementRef.current = measurement;
    measurement.setSilent(!isPlayingRef.current);
    measurement.done.catch((error: unknown) => {
      // Aborting is how this ends, and an abort rejects: nothing to report.
      // Anything else is the tap on the source going away, which is worth a
      // sentence — the mode is still switched on and now hears nothing —
      // unless the song was already held, when the tap was only carrying
      // the last of its curve in and that has landed whole (`onAfterTake`).
      if (
        (error instanceof DOMException && error.name === 'AbortError') ||
        isHeldRef.current
      ) {
        return;
      }
      // Nothing is measuring any more, so nothing may say it is: the graph's
      // chip and the panel went on reading "Listening" over a tap that had
      // failed, which looked exactly like a measurement that never ends.
      if (measurementRef.current === measurement) {
        measurementRef.current = undefined;
      }
      // And what its curve put on comes off with it.
      unformRef.current();
      endSmartEqPreview();
      setSmartEqStatus(
        error instanceof Error
          ? error.message
          : tRef.current('eq.smart.status.failed'),
      );
    });
    return () => {
      controller.abort();
      if (measurementRef.current === measurement) {
        measurementRef.current = undefined;
      }
      isHeldRef.current = false;
      endSmartEqPreview();
    };
    // The tap restarts the measurement, because a different tap is a
    // different sound and everything heard through the old one is of a
    // source no longer playing. So does a new song after a hold, whose tap is
    // closed (`session`), and Measure again (`remeasures`). A song already
    // held is never measured again by any of these but Measure again: see
    // `heldSongsRef`. `live` is made once and never changes.
  }, [live, isContinuousOn, isSmartBypassed, sourceKind, session, remeasures]);

  /**
   * Smart correction switched off takes its correction off: out of what is
   * heard and off the graph (Ivan, 2026-11-20: "when smart correction is
   * turned off, the curves need to disappear too"). Switching off used to
   * stop the measuring and leave the last curve written, playing and drawn.
   * Switched on again, the song playing resumes its hold (`heldSongs.ts`) and
   * its curve comes back without being measured again.
   *
   * Only on the switch going from on to off: a window opening with the mode
   * off leaves a correction it finds there (one a Measure once of an older
   * version wrote; its chip's x takes it off). The graph is handed the
   * curve that leaves, to fade out where the layer's line just was.
   */
  const wasContinuousOnRef = useRef(isContinuousOn);
  useEffect(() => {
    const wasOn = wasContinuousOnRef.current;
    wasContinuousOnRef.current = isContinuousOn;
    const layer = smartEqRef.current;
    if (!wasOn || isContinuousOn || !hasSmartEqLayer(layer)) {
      return;
    }
    departSmartEqPreview(atStrength(gainsOf(layer), layer?.intensity));
    noteSmartEqWrite(undefined);
    setSmartEq(undefined);
    setSmartEqApi(undefined).catch(() => {
      // Reported nowhere, like every background Smart EQ write here; the
      // next song or a press of the switch writes again.
    });
    // Only the switch: the layer and the setters are read through refs or
    // are stable, and this must not run when they change.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- see above
  }, [isContinuousOn]);

  return null;
};

export default SmartEqEngine;
