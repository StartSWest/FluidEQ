/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useRef, type ReactNode } from 'react';
import type { FilterTypeEnum } from '../../common/constants';
import {
  DSP_DEFAULTS,
  type IEqBandSettings,
  type IEqSettings,
} from '../../common/dsp/chain';
import modelledQuality from '../../common/dsp/eqModel';
import {
  DeviceHand,
  useDeviceControl,
  useDevicePlace,
} from '../device/deviceStage';
import {
  heldQuality,
  qualityKeyed,
  qualityWheeled,
} from '../graph/qualityWheel';
import { cookbookRateOf } from '../graph/utils';
import {
  hertzOnAxis,
  NEAREST_GRIP,
  placeOnAxis,
  takeWidthGrip,
  widthGrips,
  type IWidthAxis,
  type TWidthSide,
} from '../graph/widthGrips';
import { useTranslation } from '../utils/I18nContext';
import { FINE_DRAG_FACTOR } from '../widgets/dialGesture';
import { rackDesignRate } from './dspEqResponses';
import { MAX_HZ, MIN_HZ } from './dspEqGraphScale';

/** The device's place for it: its picture's frequency axis, end to end. */
const WIDTH = 'curve.width';

/** The Width dial's own range. */
const NARROWEST = 18;
const WIDEST = 0.1;

const SIDES: Partial<Record<string, TWidthSide>> = {
  'width.low': 'low',
  'width.high': 'high',
};

interface IDspEqWidth {
  eq: IEqSettings;
  sampleRate: number;
  matched: boolean;
  /** The band in hand, -1 for none. */
  active: number;
  onPatch: (index: number, next: Partial<IEqBandSettings>) => void;
  onCommit: () => void;
}

export interface IDspEqWidthHand {
  /** Whether this part of the picture is a grip, and takes hold of it. */
  take: (name: string | undefined) => boolean;
  /** Where the held grip has been pulled to, in hertz. */
  pull: (hz: number | undefined, isFine: boolean) => void;
  letGo: () => void;
  home: (name: string | undefined) => void;
  notch: (name: string | undefined, direction: number) => boolean;
  /** The same Q for the keyboard and a screen reader. */
  keys: ReactNode;
}

/**
 * The width of the band in hand, for a theme that draws its two grips on the
 * Equaliser's picture. The drawing says where its frequency axis runs
 * (`curve.width`) and which grip is under the hand; where the grips stand
 * (`band.edges`, in hertz, 0 for one with no room) and what a pull makes of
 * the Q are the main graph's own sums (`graph/widthGrips.ts`).
 */
const useDspEqWidth = ({
  eq,
  sampleRate,
  matched,
  active,
  onPatch,
  onCommit,
}: IDspEqWidth): IDspEqWidthHand => {
  const { t } = useTranslation();
  const place = useDevicePlace(WIDTH);
  const held = useRef<{ x: number; turn: (moved: number) => number }>(
    undefined,
  );
  const band = eq.bands[active];
  const axis: IWidthAxis | undefined = place && {
    hz: MIN_HZ,
    x: place.x,
    octave: place.w / Math.log2(MAX_HZ / MIN_HZ),
    left: place.x,
    right: place.x + place.w,
    least: place.least ?? NEAREST_GRIP,
  };
  // What the EQ's character makes of a Q that is set, by the law it plays: a
  // multiple of it, held at the character's own ends.
  const type = band?.type as FilterTypeEnum;
  const playedQuality = (set: number) =>
    modelledQuality(
      { type, gainDb: band?.gainDb ?? 0, quality: set },
      eq.model,
      eq.modelAmount,
    );
  const factor = playedQuality(1);
  const quality = (band?.quality ?? 1) * factor;
  const played = band && {
    frequency: band.frequency,
    quality,
    sampleRate: cookbookRateOf(
      { type, quality },
      matched,
      rackDesignRate(eq, sampleRate),
    ),
  };
  const grips =
    axis && played
      ? widthGrips({ ...played, quality: playedQuality(band.quality) }, axis)
      : undefined;
  const hertzOf = (side: TWidthSide): number => {
    const at = grips?.[side];
    return axis === undefined || at === undefined ? 0 : hertzOnAxis(axis, at);
  };
  useDeviceControl('band.edges', {
    value: grips ? [hertzOf('low'), hertzOf('high')] : undefined,
  });

  const isResting = !band?.enabled;
  // A held key asks again before the page is drawn with what it last gave.
  const latest = useRef(1);
  latest.current = band?.quality ?? 1;
  const change = (asked: number) => {
    const next = heldQuality(asked, WIDEST, NARROWEST);
    if (!isResting && next !== latest.current) {
      latest.current = next;
      onPatch(active, { quality: next });
    }
  };
  const isGrip = (name: string | undefined) =>
    name !== undefined && SIDES[name] !== undefined;

  return {
    take: (name) => {
      const side = name === undefined ? undefined : SIDES[name];
      const x = side && grips?.[side];
      if (side === undefined) {
        return false;
      }
      if (axis && played && x !== undefined && !isResting) {
        held.current = { x, turn: takeWidthGrip(played, axis, side) };
      }
      return true;
    },
    pull: (hz, isFine) => {
      if (!held.current || !axis || hz === undefined) {
        return;
      }
      const x = placeOnAxis(axis, hz);
      const moved = x - held.current.x;
      held.current.x = x;
      change(
        held.current.turn(isFine ? moved / FINE_DRAG_FACTOR : moved) / factor,
      );
    },
    letGo: () => {
      held.current = undefined;
    },
    home: (name) => {
      if (isGrip(name) && band) {
        change(DSP_DEFAULTS.eq.bands[active]?.quality ?? band.quality);
        onCommit();
      }
    },
    // Ctrl+scroll on a grip or on its node, as on the main graph.
    notch: (name, direction) => {
      if (!place || isResting || !(isGrip(name) || name === `band.${active}`)) {
        return false;
      }
      change(qualityWheeled(latest.current, direction));
      onCommit();
      return true;
    },
    keys: place && band && (
      <DeviceHand id={WIDTH}>
        <div
          className="device-width"
          role="slider"
          tabIndex={isResting ? -1 : 0}
          aria-disabled={isResting || undefined}
          aria-label={t('eq.quality')}
          aria-orientation="horizontal"
          aria-valuemin={WIDEST}
          aria-valuemax={NARROWEST}
          aria-valuenow={band.quality}
          aria-valuetext={`Q ${band.quality}`}
          onKeyDown={(event) => {
            if (event.ctrlKey || event.altKey || event.metaKey) {
              return;
            }
            const next = qualityKeyed(latest.current, event);
            if (next !== undefined) {
              event.preventDefault();
              event.stopPropagation();
              change(next);
            }
          }}
          onKeyUp={onCommit}
        />
      </DeviceHand>
    ),
  };
};

export default useDspEqWidth;
