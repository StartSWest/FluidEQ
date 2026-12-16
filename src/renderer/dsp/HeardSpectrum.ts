/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, type MutableRefObject } from 'react';
import { useAnalysisTap, useLiveAudioControl } from '../audio/LiveAudioContext';
import {
  connectDrawAnalyser,
  disconnectReader,
} from '../graph/liveFrameReader';
import type { IDspAnalyser } from './store';

/** A spectrum to draw behind a curve, and the rate its bins are spaced at. */
export interface ISpectrumTap {
  analyser: IDspAnalyser;
  sampleRate: number;
}

interface IHeardSpectrumProps {
  /** Where the tap is put while there is one, for the graph's frame loop. */
  into: MutableRefObject<ISpectrumTap | undefined>;
  /**
   * The tap arrived. The graph's loop stops while there is nothing to draw
   * and is re-armed by a render, so the holder has to make this one.
   */
  onArrive: () => void;
}

/**
 * The sound as it is heard, for the graph of a curve that plays outside the
 * rack.
 *
 * The Curve filter is a layer of the main EQ: it plays after the rack and
 * whether or not the rack runs. Its graph drew the rack's EQ tap all the
 * same, which the engine sends only while the rack is on, so with no preset
 * picked (the rack off) a curve begun with Start from played over a dead
 * graph (Ivan, 2026-12-14: "why it doesn't show the waveform when No preset
 * is set even if I start from something"). And where the tap was drawn it
 * was the sound before the curve, which a cut in the curve never moved.
 *
 * This is the window's own capture of the output, the one the main graph
 * draws: taken after the engine, so it is there whatever the rack does and a
 * cut in the curve pulls the shape under it down. An analyser of its own on
 * the capture's source, because an `AnalyserNode` averages per read and a
 * second reader would change the averaging under the first
 * (`liveFrameReader.ts`). The capture is held while this is mounted, as any
 * drawing of it holds it.
 *
 * A component, not a hook, so its holder mounts it only where there is a
 * capture at all (`useIsLiveAudioProvided`): Help's figures and a page tested
 * alone have none, and `useLiveAudioControl` throws there.
 */
const HeardSpectrum = ({ into, onArrive }: IHeardSpectrumProps) => {
  const { claim } = useLiveAudioControl();
  const tap = useAnalysisTap();
  // Assigned through a local, which is what a ref handed down as a prop is for.
  const target = into;

  useEffect(() => claim('display'), [claim]);

  useEffect(() => {
    if (!tap) {
      return undefined;
    }
    const analyser = connectDrawAnalyser(tap.context, tap.source);
    target.current = { analyser, sampleRate: tap.context.sampleRate };
    onArrive();
    return () => {
      target.current = undefined;
      // The capture may have stopped first (`disconnectReader`).
      disconnectReader(tap.source, analyser);
    };
  }, [tap, target, onArrive]);

  return null;
};

export default HeardSpectrum;
