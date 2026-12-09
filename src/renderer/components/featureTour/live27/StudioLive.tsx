/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { GRAPH_TILTS, type TGraphTilt } from '../../../../common/graphAnalysis';
import type { IStudioState } from '../../../../main/ipc/memberScenes';
import {
  GRAPH_FREQUENCY_RANGES,
  type TGraphFrequencyRange,
} from '../../../graph/graphFrequencyRanges';
import { ScaleChoiceRows } from '../../../help/live/graphFigures';
import StudioProjects from '../../../studio/StudioProjects';
import StudioStageControls from '../../../studio/StudioStageControls';
import StudioStageReading from '../../../studio/StudioStageReading';
import { useTranslation } from '../../../utils/I18nContext';
import useTourFrames from '../useTourFrames';
import aurora from '../../../../../assets/tour/scene-aurora.jpg';
import '../../../styles/Studio.scss';
import '../../../styles/StudioStage.scss';

const nothing = () => undefined;

/**
 * Twenty-three made-up projects in a member's Studio folder, in the folder's
 * order, the third on the bench: "3 of 23" between the arrows.
 */
const NAMES = [
  'Amber Fields',
  'Blue Hour',
  'Northern Lake',
  'Night Market',
  'Glass Towers',
  'Harbour Lights',
  'Ice Caves',
  'Jade Garden',
  'Kite Festival',
  'Lantern Bay',
  'Midnight Rail',
  'Neon Rain',
  'Orchid',
  'Paper Moon',
  'Quiet Dunes',
  'Rooftops',
  'Salt Flats',
  'Tidal Pool',
  'Under the Pier',
  'Velvet Sky',
  'Wild Meadow',
  'Xylophone',
  'Zenith',
];
const folderOf = (name: string) => name.toLowerCase().replace(/\s+/g, '-');
const STATE: IStudioState = {
  mayAddProject: true,
  projectsRoot: 'FluidEQ Studio',
  projects: NAMES.map((name, at) => ({
    id: `tour-${folderOf(name)}`,
    folderName: folderOf(name),
    // The folder's order is the path's: numbered so it is the list's.
    path: `FluidEQ Studio/${String(at).padStart(2, '0')}-${folderOf(name)}`,
    names: { en: name },
  })),
  activeId: `tour-${folderOf(NAMES[2])}`,
  look: { version: 3, current: true },
};

/**
 * The scale a listener walks on the plate's list, one pick every few
 * seconds: the range first, then the slope, then both back.
 */
const PICKS: readonly [TGraphFrequencyRange, TGraphTilt][] = [
  [GRAPH_FREQUENCY_RANGES[0], GRAPH_TILTS[0]],
  [GRAPH_FREQUENCY_RANGES[1], GRAPH_TILTS[0]],
  [GRAPH_FREQUENCY_RANGES[1], GRAPH_TILTS[2]],
  [GRAPH_FREQUENCY_RANGES[3], GRAPH_TILTS[3]],
];
const PICK_SECONDS = 2.4;

/**
 * The Studio as 2.7 has it: the project picker with "3 of 23" between its
 * arrows, the stage on a made-up project with its plate, and the plate's
 * frequency range and slope open beside it, a pick walking the rows. The
 * picker and the plate are the Studio's own (`StudioProjects`,
 * `StudioStageControls`); the list is the graph's two rows as the guide
 * draws them (`ScaleChoiceRows`), because the real list reads and writes
 * the listener's graph settings.
 */
export default function StudioLive() {
  const { t } = useTranslation();
  const reading = useRef<HTMLSpanElement>(null);
  const [pick, setPick] = useState(0);
  useTourFrames(
    (seconds) => {
      const next = Math.floor(seconds / PICK_SECONDS) % PICKS.length;
      setPick((before) => (before === next ? before : next));
    },
    { fps: 4, still: PICK_SECONDS * 2 },
  );
  // Written where the stage writes it, as the guide's drawing does.
  useEffect(() => {
    if (reading.current) {
      reading.current.textContent = t('studio.cost.reading', {
        ms: '1.4',
        fps: '60',
        size: '100',
      });
    }
  }, [t]);
  const [range, tilt] = PICKS[pick];

  return (
    <div className="tour-live27-studio">
      <div className="tour-live27-studio__bench">
        <div className="studio-bench__top">
          <StudioProjects
            state={STATE}
            onNewProject={nothing}
            onLinkFolder={nothing}
            onOpenFile={nothing}
          />
        </div>
        <div className="studio-stage__well">
          <div className="studio-stage studio-stage--graph">
            <div className="studio-stage__screen">
              <div
                className="studio-stage__canvas"
                style={{ width: '100%', height: '100%' } as CSSProperties}
              >
                <img
                  src={aurora}
                  alt=""
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>
            </div>
            <div className="studio-stage__bar">
              <StudioStageReading
                cost="studio.cost.full"
                percent={100}
                readingRef={reading}
              />
              <StudioStageControls
                isFullscreen={false}
                onFullscreen={nothing}
                preview="stage"
                onPreview={nothing}
                hasPlayerParts={false}
                onPlayerParts={nothing}
              />
            </div>
          </div>
        </div>
      </div>
      <div className="graph-view-menu studio-scale-menu tour-live27-studio__menu">
        <div
          className="graph-view-menu__list studio-scale-menu__list"
          role="menu"
          aria-label={t('studio.scale.label')}
        >
          <ScaleChoiceRows range={range} tilt={tilt} />
          <p className="studio-scale-menu__note">{t('studio.scale.note')}</p>
        </div>
      </div>
    </div>
  );
}
