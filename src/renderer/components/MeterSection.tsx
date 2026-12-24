/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useCallback, useRef, type ReactNode, type RefObject } from 'react';
import { useTranslation } from '../utils/I18nContext';
import writeLiveText, { writePacedLiveText } from '../utils/liveText';
import type { IMeterReading } from '../graph/OutputLevelMeter';
import LiveFigure from './LiveFigure';

/** What a figure prints while nothing is captured. */
const NO_READING = '–';

/** A figure at its widest: the meter's floor is -60 dB. */
const READING_WIDEST = ['-00.0', NO_READING];

interface IFigureProps {
  name: string;
  textRef: RefObject<HTMLSpanElement | null>;
}

const Figure = ({ name, textRef }: IFigureProps) => (
  <span className="side-bar__figure">
    <span className="side-bar__figure-name">{name}</span>
    <LiveFigure
      className="side-bar__reading"
      widest={READING_WIDEST}
      textRef={textRef}
    >
      {NO_READING}
    </LiveFigure>
  </span>
);

interface IMeterSectionProps {
  /** The meter, given where to say what it reads. */
  children: (onReading: (reading: IMeterReading | null) => void) => ReactNode;
}

/**
 * The output meter in the left column, over its two figures: how high the
 * sound reaches and how loud it is heard (Ivan, 2026-12-24).
 *
 * They are written straight into their text. The meter reports from its draw
 * loop, and a state here would render the column at the frame rate for two
 * numbers.
 */
const MeterSection = ({ children }: IMeterSectionProps) => {
  const { t } = useTranslation();
  const figuresRef = useRef<HTMLDivElement>(null);
  const peakRef = useRef<HTMLSpanElement>(null);
  const rmsRef = useRef<HTMLSpanElement>(null);
  const handleReading = useCallback((reading: IMeterReading | null) => {
    // The music's numbers at a readout's pace; no reading at once, with the
    // look that goes with it (`writePacedLiveText` has why).
    if (reading === null) {
      writeLiveText(peakRef.current, NO_READING);
      writeLiveText(rmsRef.current, NO_READING);
    } else {
      writePacedLiveText(peakRef.current, reading.peakDb.toFixed(1));
      writePacedLiveText(rmsRef.current, reading.rmsDb.toFixed(1));
    }
    figuresRef.current?.classList.toggle('is-idle', reading === null);
  }, []);
  return (
    <section className="side-bar__meter">
      <h4 className="side-bar__head">
        <span>{t('sidebar.output')}</span>
      </h4>
      <div className="side-bar__well">{children(handleReading)}</div>
      <div ref={figuresRef} className="side-bar__figures is-idle">
        <Figure name={t('graph.legend.peak')} textRef={peakRef} />
        <Figure name={t('graph.legend.rms')} textRef={rmsRef} />
      </div>
    </section>
  );
};

export default MeterSection;
