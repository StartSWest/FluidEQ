/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import * as d3 from 'd3';
import { type RefObject, useEffect, useMemo, useRef, useState } from 'react';
import { frequencyScale } from '../graph/ChartController';
import SmartEqDust from '../graph/SmartEqDust';
import { PLAYER_PLOT_SPAN } from './playerTrace';

/**
 * The decibels the band above the song spans, each way. Smart correction
 * moves a band at most 6 dB up and 9 down (`smartEqContinuous.ts`), and its
 * spray a few more while a range is unsure; the EQ's own ±20 dB, compressed
 * past that, left a whole correction a few pixels tall in a band this short.
 */
const BAND_DB = 12;
/** Room over and under the band, so a point at its limit stays whole. */
const BAND_INSET = 6;
/** Air between the drawing's foot and the song's first line. */
const SONG_GAP = 4;

/**
 * SMART CORRECTION'S CURVE FORMING, OVER THE AMP'S TOP PANEL (Ivan,
 * 2026-12-06: "show the smart eq building up curve fx in the amp ui same as
 * we do for full app"). The graph's own drawing (`SmartEqDust`), fed by the
 * same store, so the amp shows the points gathering while the song is heard,
 * closing into the line once it is held, the light running along it and the
 * line fading out — the graph sleeps behind the amp and could not show it.
 *
 * In the band of picture above the song, never over it. Across the whole
 * panel its 0 dB fell on the song's source line and the title under it
 * (Ivan, same day: "we need to make library text visible ... that curve is
 * too popped out"), so the drawing ends at the song's first line and fades
 * at both edges (`_miniPlayerHero.scss`). No word over it: the amp's Auto EQ
 * button already says Measuring.
 */
const PlayerSmartEqDust = ({
  songRef,
}: {
  /** The song's row, whose top is the drawing's floor. */
  songRef: RefObject<HTMLElement | null>;
}) => {
  const layerRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ width: 0, height: 0 });

  // A passive effect, not a layout one: the song's row comes after this in
  // the panel, and React attaches refs in the same pass as it runs layout
  // effects, in tree order, so a layout effect here found the row's ref
  // still empty and never measured — the band had no size and nothing was
  // drawn. The drawing lies over the picture and moves nothing, so a first
  // frame without it shifts nothing either.
  useEffect(() => {
    const layer = layerRef.current;
    const song = songRef.current;
    if (!layer || !song || typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    // The panel's size moves the song's row, and the row's own size moves
    // its top (a chip that wraps, a longer title): either one re-measures.
    const measure = () => {
      const width = Math.round(layer.clientWidth);
      const height = Math.max(0, Math.round(song.offsetTop - SONG_GAP));
      setBox((was) =>
        was.width === width && was.height === height ? was : { width, height },
      );
    };
    const observer = new ResizeObserver(measure);
    observer.observe(layer);
    observer.observe(song);
    measure();
    return () => observer.disconnect();
  }, [songRef]);

  const x = useMemo(
    () => frequencyScale(box.width, 0, 0, PLAYER_PLOT_SPAN),
    [box.width],
  );
  const y = useMemo(
    () =>
      d3
        .scaleLinear()
        .domain([-BAND_DB, BAND_DB])
        .range([box.height - BAND_INSET, BAND_INSET]),
    [box.height],
  );

  return (
    <div ref={layerRef} className="player-smart-dust" aria-hidden="true">
      {box.width > 0 && box.height > 0 && (
        <div className="player-smart-dust__band" style={{ height: box.height }}>
          <SmartEqDust
            xScale={x}
            yScale={y}
            width={box.width}
            height={box.height}
            offsetLeft={0}
            offsetTop={0}
            plotLeft={0}
            plotRight={box.width}
            plotBottom={box.height}
          />
        </div>
      )}
    </div>
  );
};

export default PlayerSmartEqDust;
