/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { CSSProperties, ReactNode } from 'react';
import { IFilter, MIN_NUM_FILTERS } from 'common/constants';
import FrequencyBand from '../components/FrequencyBand';
import { type TEqPageBands } from './useEqPageBands';
import { type TEqPageActions } from './useEqPageActions';

/**
 * The EQ page's band row, and one band of it: what the page lays out itself
 * (`EqPageView`) and what is laid over a theme's drawing of the same row
 * (`EqDeviceRow`) are these, so a press, a drag over several bands, a scroll
 * and the menu are one thing whoever draws the sliders.
 */

interface IEqBandRowProps {
  bands: TEqPageBands;
  actions: TEqPageActions;
  className: string;
  /** The bands, low to high. */
  children: ReactNode;
}

/** The row: a drag that begins between its bands selects those it crosses. */
export const EqBandRow = ({
  bands,
  actions,
  className,
  children,
}: IEqBandRowProps) => {
  const { attachBands, frequencySortedFilters, selectionBox } = bands;
  const {
    handleBandsPointerDown,
    handleBandsPointerMove,
    finishBandSelection,
  } = actions;
  return (
    <div
      ref={attachBands}
      className={className}
      onPointerDown={handleBandsPointerDown}
      onPointerMove={handleBandsPointerMove}
      onPointerUp={finishBandSelection}
      onPointerCancel={finishBandSelection}
      style={{ '--band-count': frequencySortedFilters.length } as CSSProperties}
    >
      {selectionBox && (
        <div
          className="bands__selection-box"
          style={{
            left: Math.min(selectionBox.startX, selectionBox.currentX),
            top: Math.min(selectionBox.startY, selectionBox.currentY),
            width: Math.abs(selectionBox.currentX - selectionBox.startX),
            height: Math.abs(selectionBox.currentY - selectionBox.startY),
          }}
        />
      )}
      {children}
    </div>
  );
};

interface IEqBandColumnProps {
  bands: TEqPageBands;
  actions: TEqPageActions;
  filter: IFilter;
  /** Its place in the row, low to high. */
  index: number;
  /** @see IFrequencyBandProps.tools */
  tools?: ReactNode;
  /** @see IFrequencyBandProps.isRolled */
  isRolled?: boolean;
}

/** One band as the page knows it: its settings, its selection, its gestures. */
export const EqBandColumn = ({
  bands,
  actions,
  filter,
  index,
  tools,
  isRolled,
}: IEqBandColumnProps) => {
  const {
    frequencySortedFilters,
    density,
    selectedFilterIds,
    hoveredFilterId,
    handleBandGainChange,
    handleBandGainPreview,
    handleBandSelect,
    handleBandQualityWheel,
    handleBandHover,
  } = bands;
  const count = frequencySortedFilters.length;
  return (
    <FrequencyBand
      filter={filter}
      colorProgress={count > 1 ? index / (count - 1) : 0}
      density={density}
      flatLayout
      isSelected={selectedFilterIds.includes(filter.id)}
      ear={filter.channel}
      onSelect={handleBandSelect}
      onQualityWheel={handleBandQualityWheel}
      isHovered={hoveredFilterId === filter.id}
      onHover={handleBandHover}
      isMinSliderCount={count <= MIN_NUM_FILTERS}
      onGainChange={handleBandGainChange}
      onGainPreview={handleBandGainPreview}
      onResetFrequency={actions.handleBandFrequencyReset}
      tools={tools}
      isRolled={isRolled}
    />
  );
};
