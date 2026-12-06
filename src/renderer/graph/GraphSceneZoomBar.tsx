/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { CSSProperties } from 'react';
import ProfileActionIcon from '../icons/ProfileActionIcon';
import { useTranslation } from '../utils/I18nContext';
import frequencyText from '../utils/frequencyText';
import { setGraphSceneZoom, type TFrequencyWindow } from './graphSceneZoom';
import '../styles/SceneHands.scss';

/**
 * What the plot shows while it looks closer over a graph scene
 * (`graphSceneZoom.ts`), and the way back to every frequency: there only
 * while it is closer, so a plot showing everything carries nothing it does
 * not need. The stretch is read in three figures - "137 Hz - 2.48 kHz" - the
 * precision a glance at a scale wants, where the window itself moves by
 * fractions of a hertz with every notch.
 */

const threeFigures = (hz: number) => Number(hz.toPrecision(3));

interface IGraphSceneZoomBarProps {
  lookId: string;
  window: TFrequencyWindow | undefined;
  /** Offsets the plot can only know as it lays itself out. */
  style: CSSProperties;
}

export default function GraphSceneZoomBar({
  lookId,
  window,
  style,
}: IGraphSceneZoomBarProps) {
  const { t } = useTranslation();
  if (!window) {
    return null;
  }
  const from = frequencyText(threeFigures(window[0]));
  const to = frequencyText(threeFigures(window[1]));
  return (
    <span
      className="graph-scene-zoom"
      style={style}
      title={t('graph.scene.zoomHint')}
    >
      <span className="graph-scene-zoom__span">
        {from} – {to}
      </span>
      <button
        type="button"
        className="button small subtle"
        onClick={() => setGraphSceneZoom(lookId, undefined)}
      >
        <ProfileActionIcon action="restore" />
        {t('graph.scene.zoomAll')}
      </button>
    </span>
  );
}
