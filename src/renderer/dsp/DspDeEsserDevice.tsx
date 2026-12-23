/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { DE_ESSER_RANGES, IDeEsserSettings } from '../../common/dsp/deEsser';
import { useDeviceControl, useDeviceDrag } from '../device/deviceStage';

/**
 * What the De-esser's page tells a theme's device beside its dials: the two
 * choices, whether the engine is too old to be heard, and the pictures a hand
 * works directly. Nothing on a page with no device.
 */

/**
 * The pictures some theme lets a hand work. The range is one everywhere: From
 * and To are pulled along the treble itself (at the sides too, where it is
 * bent round); how far a cut goes is pulled where it is drawn; and Terrazzo's
 * three arches hold two hands each, one inside the other.
 */
const PICTURES = [
  'find.range',
  'find.range.left',
  'find.range.right',
  'reduce.range',
  'arch.0',
  'arch.1',
  'arch.2',
] as const;

interface IDeEsserPullsProps {
  isLive: boolean;
  /** From and To keep a third of an octave between them, as their dials do. */
  onLow: (lowHz: number) => void;
  onHigh: (highHz: number) => void;
  onEdit: (next: Partial<IDeEsserSettings>) => void;
  onEnd: () => void;
}

const within = (
  { min, max }: { min: number; max: number },
  value: number,
): number => Math.max(min, Math.min(max, value));

const DeEsserPull = ({
  picture,
  isLive,
  onLow,
  onHigh,
  onEdit,
  onEnd,
}: IDeEsserPullsProps & { picture: (typeof PICTURES)[number] }) => {
  useDeviceDrag(picture, {
    onDrag: (value, part) => {
      if (!isLive || typeof value !== 'number' || !Number.isFinite(value)) {
        return;
      }
      // The device answers in the dials' own units, and says which of them
      // the hand took hold of.
      switch ((part as { id?: unknown } | null)?.id) {
        case 'find.low':
          onLow(within(DE_ESSER_RANGES.lowHz, value * 1000));
          break;
        case 'find.high':
          onHigh(within(DE_ESSER_RANGES.highHz, value * 1000));
          break;
        case 'find.sensitivity':
          onEdit({
            sensitivity: within(DE_ESSER_RANGES.sensitivity, value / 100),
          });
          break;
        case 'reduce.range':
          onEdit({ rangeDb: within(DE_ESSER_RANGES.rangeDb, value) });
          break;
        case 'reduce.width':
          onEdit({ widthOct: within(DE_ESSER_RANGES.widthOct, value) });
          break;
        case 'timing.attack':
          onEdit({ attackMs: within(DE_ESSER_RANGES.attackMs, value) });
          break;
        case 'timing.release':
          onEdit({ releaseMs: within(DE_ESSER_RANGES.releaseMs, value) });
          break;
        case 'where.keep':
          onEdit({
            keepCymbals: within(DE_ESSER_RANGES.keepCymbals, value / 100),
          });
          break;
        default:
      }
    },
    onEnd,
  });
  return undefined;
};

export const DeEsserPulls = (props: IDeEsserPullsProps) =>
  PICTURES.map((picture) => (
    // eslint-disable-next-line react/jsx-props-no-spreading -- the same hands on each picture
    <DeEsserPull key={picture} picture={picture} {...props} />
  ));

interface IDeEsserSaidProps {
  deEsser: Pick<IDeEsserSettings, 'mode' | 'centreOnly'>;
  isEngineBehind: boolean;
}

export const DeEsserSaid = ({ deEsser, isEngineBehind }: IDeEsserSaidProps) => {
  useDeviceControl('reduce.mode', { value: deEsser.mode });
  useDeviceControl('where.part', {
    value: deEsser.centreOnly ? 'centre' : 'all',
  });
  useDeviceControl('engine.behind', { value: isEngineBehind });
  return undefined;
};
