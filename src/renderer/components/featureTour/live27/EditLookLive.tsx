/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useMemo } from 'react';
import {
  createDraftLook,
  resolveCustomLook,
  withLookStops,
} from '../../../../common/customLooks';
import { lookStopsFromColours } from '../../../../common/lookGradient';
import {
  PALETTE_PRESET_IDS,
  PALETTE_PRESETS,
} from '../../../../common/scenePalette';
import {
  LookEditorPanel,
  SceneLookPanel,
} from '../../../help/live/editLookFigures';
import { SceneReel, StyleReel } from '../../../help/live/graphReels';
import type { IWalkDrawingProps } from '../walk/WalkFigure';
import type { IWalkShot } from '../walk/walkShots';
import TourEqPage from './window/TourEqPage';
import TourMenuAt from './window/TourMenuAt';
import aurora from '../../../../../assets/tour/scene-aurora.jpg';

/**
 * Edit look, walked on the graph: its button on the look's own bar; on a
 * scene, the scene's panel, with its colours changed; and on a style, the
 * style's editor, with its gradient changed, saved or put back as it
 * ships.
 */
const EDIT = '[data-tour="edit-look"]';
const BAR = '.graph-gallery-credit';
const PANEL = '.scene-look-menu';
const EDITOR = '.look-designer';
/** Step 3's three keys, in its words' order: Save, Save as copy, Restore. */
const SAVE = `${EDITOR} .look-designer__save`;
const SAVE_COPY = `${EDITOR} [data-tour="copy"]`;
const RESTORE = `${EDITOR} [data-tour="restore"]`;
const STYLE = 'neonbars';
const PICKED = 'vaporwave';
/** The gradient's place among the chips, the window's own colours first. */
const CHIP = `.look-gradient-chips__chip:nth-child(${PALETTE_PRESET_IDS.indexOf(PICKED) + 2})`;
export const EDIT_LOOK_SHOTS: readonly IWalkShot[] = [
  { point: 1, seconds: 2.2, spot: BAR },
  { point: 1, seconds: 2.6, focus: BAR, spot: EDIT, press: 'left' },
  {
    point: 2,
    seconds: 2.8,
    focus: `${PANEL}, ${BAR}`,
    spot: PANEL,
  },
  {
    point: 2,
    seconds: 2.8,
    focus: `${PANEL}, ${BAR}`,
    spot: `${PANEL} .studio-palette`,
    press: 'left',
  },
  { point: 2, seconds: 2.6, spot: PANEL },
  { point: 3, seconds: 2.2, spot: EDITOR },
  {
    point: 3,
    seconds: 2.6,
    focus: `${EDITOR}, ${EDIT}`,
    spot: CHIP,
    press: 'left',
  },
  {
    point: 3,
    seconds: 2.8,
    focus: `${EDITOR}, ${EDIT}`,
    spot: SAVE,
    press: 'left',
  },
  { point: 3, seconds: 2.6, focus: `${EDITOR}, ${EDIT}`, spot: SAVE_COPY },
  { point: 3, seconds: 2.8, focus: `${EDITOR}, ${EDIT}`, spot: RESTORE },
];
const PANEL_OPEN = 2;
const RECOLOURED = 4;
const ON_STYLE = 5;
const PICKED_AT = 7;
/** A style changed in its editor, its Save lit. */
export const EDIT_LOOK_STILL = 7;

/** The scene's colours as it was made, and as the listener makes them. */
const OWN = { stops: ['#0d3b2e', '#1fbf74', '#8f3f8f'] };
const CHOSEN = { stops: ['#1c1550', '#6a5cff', '#27d8ff'] };

/** The gradient the style is given. */
const STOPS = lookStopsFromColours(PALETTE_PRESETS[PICKED]);

export default function EditLookLive({ shot }: IWalkDrawingProps) {
  const isPicked = shot >= PICKED_AT;
  const look = useMemo(() => {
    const asItShips = createDraftLook(STYLE, 'rainbow');
    return isPicked ? withLookStops(asItShips, STOPS) : asItShips;
  }, [isPicked]);
  const drawn = useMemo(() => resolveCustomLook(look), [look]);

  if (shot >= ON_STYLE) {
    return (
      <TourEqPage
        editor={230}
        graph={{
          look: drawn,
          panel: <LookEditorPanel look={look} />,
          children: <StyleReel look={STYLE} isEditing />,
        }}
      />
    );
  }
  const isOpen = shot >= PANEL_OPEN;
  const isRecoloured = shot >= RECOLOURED;
  return (
    <TourEqPage
      editor={230}
      graph={{
        still: {
          src: aurora,
          style: { filter: isRecoloured ? 'hue-rotate(95deg)' : 'none' },
        },
        children: <SceneReel isEditing={isOpen} />,
      }}
      over={
        isOpen && (
          <TourMenuAt target={EDIT} at="over">
            <SceneLookPanel
              glow={isRecoloured ? 0.72 : 0.4}
              palette={isRecoloured ? CHOSEN : OWN}
            />
          </TourMenuAt>
        )
      }
    />
  );
}
