/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { IEqBandSettings, IEqSettings } from '../../common/dsp/chain';
import BandWidthGrips from '../graph/BandWidthGrips';
import { heldQuality, qualityWheeled } from '../graph/qualityWheel';
import { widthGrips } from '../graph/widthGrips';
import { subscribeRoot } from '../utils/theme';
import {
  dbToY,
  HANDLE_R,
  hzToX,
  MAX_HZ,
  MIN_HZ,
  PAD_L,
  plotW,
} from './dspEqGraphScale';
import {
  RACK_NARROWEST,
  RACK_WIDEST,
  rackBandWidth,
  rackHomeQuality,
} from './rackBandWidth';
import { scaleEndInk, scaleInkAt } from './scaleInk';

/** From a handle to the nearest a grip comes: a hand between. */
const APART = 8;
/** Half a grip, and a pixel to the plot's edge. */
const GRIP = 3;

/** The graph's canvas under the grips hears a press meant for its handles. */
const canvasUnder = (_: string, grip: Element) =>
  grip.closest('.dsp-eq-plot')?.querySelector('.dsp-eq-graph');

interface IDspEqWidthProps {
  eq: IEqSettings;
  sampleRate: number;
  matched: boolean;
  /** The band in hand, -1 for none. */
  active: number;
  onSelect: (index: number) => void;
  onPatch: (index: number, next: Partial<IEqBandSettings>) => void;
  onCommit: () => void;
  onMenu: (index: number, x: number, y: number) => void;
}

/**
 * The width of the band in hand on the Equaliser's own graph, over its canvas:
 * the main graph's grips (`BandWidthGrips`), on this graph's scales. A sheet of
 * its own and not more of the canvas' drawing, so that they are a real control,
 * with the keys and a name.
 */
const DspEqWidth = ({
  eq,
  sampleRate,
  matched,
  active,
  onSelect,
  onPatch,
  onCommit,
  onMenu,
}: IDspEqWidthProps) => {
  const sheet = useRef<SVGSVGElement>(null);
  const [box, setBox] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const element = sheet.current;
    if (!element || typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    const observer = new ResizeObserver(([{ contentRect }]) =>
      setBox({ width: contentRect.width, height: contentRect.height }),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const band = eq.bands[active];
  const { width, height } = box;
  // Where the window colours a line along the scale, the band's own place on
  // it, as the canvas colours its handle (`DspEqGraph`); the accent elsewhere.
  const far = useSyncExternalStore(subscribeRoot, scaleEndInk);
  const grips = () => {
    if (!band || width < 1) {
      return undefined;
    }
    const { factor, played, shown } = rackBandWidth(
      eq,
      band,
      sampleRate,
      matched,
    );
    // The dashed ring of a band that reacts stands outside its handle.
    const reach = HANDLE_R + (band.dynamic ? 5 : 2);
    const axis = {
      hz: MIN_HZ,
      x: PAD_L,
      octave: plotW(width) / Math.log2(MAX_HZ / MIN_HZ),
      left: PAD_L + GRIP,
      right: PAD_L + plotW(width) - GRIP,
      least: reach + APART,
    };
    const placeOf = ({ frequency, gainDb }: IEqBandSettings) => ({
      x: hzToX(frequency, width),
      y: dbToY(gainDb, height),
    });
    const { x, y } = placeOf(band);
    const set = (quality: number) => {
      onPatch(active, { quality });
      onCommit();
    };
    return (
      <BandWidthGrips
        key={active}
        width={{
          id: String(active),
          color: far && scaleInkAt('var(--accent)', (x - PAD_L) / plotW(width)),
          quality: band.quality,
          factor,
          min: RACK_WIDEST,
          max: RACK_NARROWEST,
          played,
          axis,
          grips: widthGrips(shown, axis, x),
          x,
          y,
          reach,
          others: eq.bands.flatMap((one, index) =>
            index === active
              ? []
              : [
                  {
                    id: String(index),
                    ...placeOf(one),
                    onPick: () => onSelect(index),
                  },
                ],
          ),
          isResting: !band.enabled,
          isOff: !band.enabled,
          isDrawn: true,
          touch: undefined,
          onTouch: () => {},
          onChange: (quality) => onPatch(active, { quality }),
          onHome: () => set(rackHomeQuality(active, band)),
          onNotch: (direction) =>
            set(
              heldQuality(
                qualityWheeled(band.quality, direction),
                RACK_WIDEST,
                RACK_NARROWEST,
              ),
            ),
          onCommit,
          onMenu: (atX, atY) => onMenu(active, atX, atY),
          nodeUnder: canvasUnder,
        }}
      />
    );
  };

  return (
    <svg ref={sheet} className="dsp-eq-width">
      {grips()}
    </svg>
  );
};

export default DspEqWidth;
