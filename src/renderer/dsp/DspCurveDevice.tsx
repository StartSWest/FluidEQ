/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useMemo, useRef, type ReactNode } from 'react';
import type { IEqBandSettings, IEqSettings } from '../../common/dsp/chain';
import { useLiveAudioFrameSelector } from '../audio/LiveAudioContext';
import DevicePanel from '../device/DevicePanel';
import type { IDevicePiece } from '../device/devicePiece';
import { useDeviceControl, useDeviceDrag } from '../device/deviceStage';
import { leaveDevice } from '../device/wornDevices';
import { useTranslation } from '../utils/I18nContext';
import { CURVE_SHAPES, curveShapeAt } from './curveShapes';
import { curveLine, curveNumbers, NO_TONE, type ICurveTone } from './curveTone';
import {
  genreNoteKey,
  genreNotesFor,
  pinFrequencyLabel,
  signedTenth,
} from './genreNotesModel';
import { openGenreNotes } from './genreNotesStore';

/** The Curve's name among a theme's devices. */
export const CURVE_DEVICE = 'curve';

interface ICardProps {
  id: string;
  piece: IDevicePiece;
  isOn: boolean;
  /** The card's own controls, each laid where the device drew it. */
  children: ReactNode;
}

/**
 * The Curve's page as the worn theme's device. Its own card and not
 * `ProcessorCard`'s: this curve plays after the rack and whether or not the
 * rack runs, so its picture moves by the capture (`HeardSpectrum.ts`).
 */
export const DspCurveDeviceCard = ({
  id,
  piece,
  isOn,
  children,
}: ICardProps) => {
  const { t } = useTranslation();
  const isSounding = useLiveAudioFrameSelector(
    ({ graphPoints }) => graphPoints.length > 0,
  );
  return (
    <section
      id={id}
      className={`device-card${isOn ? ' is-active' : ''}`}
      aria-labelledby={`${id}-title`}
    >
      <h3 className="device-title" id={`${id}-title`}>
        {t('dsp.curve.title')}
      </h3>
      <DevicePanel
        piece={piece}
        isOn={isOn}
        isSounding={isSounding}
        onFailed={(why) => leaveDevice('rack', CURVE_DEVICE, why)}
      >
        {children}
      </DevicePanel>
    </section>
  );
};

/** A dot, or a genre's number, by the name a device answers a hand with. */
const partOf = (name: unknown): { kind: string; index: number } | undefined => {
  const [, kind, index] =
    typeof name === 'string' ? (/(band|pin)\.(\d+)$/.exec(name) ?? []) : [];
  return kind === undefined ? undefined : { kind, index: Number(index) };
};

/** Where a dot was put down: a frequency, and the gain to write for it. */
const placeOf = (value: unknown): Partial<IEqBandSettings> => {
  const { hz, db } = (value ?? {}) as { hz?: unknown; db?: unknown };
  return {
    // To the hertz, as a dot dragged on FluidEQ's own graph.
    ...(typeof hz === 'number' ? { frequency: Math.round(hz) } : {}),
    ...(typeof db === 'number' ? { gainDb: db } : {}),
  };
};

interface IProps {
  /** The curve as it is written, or undefined while none plays. */
  curve: IEqSettings | undefined;
  /** The same at its strength, and what it was changed from at it. */
  heard: IEqSettings;
  original: IEqSettings | undefined;
  sampleRate: number;
  matched: boolean;
  presetId: string | undefined;
  selected: number;
  description: string;
  onSelect: (index: number) => void;
  onPatch: (index: number, patch: Partial<IEqBandSettings>) => void;
  onCommit: () => void;
}

/**
 * What no control of the Curve's card says of itself to a theme's device (the
 * curve, its bands, the genre's notes, the card's sentence), and its dots
 * worked on the device's own picture. Nothing on a page with no device.
 */
const DspCurveDevice = ({
  curve,
  heard,
  original,
  sampleRate,
  matched,
  presetId,
  selected,
  description,
  onSelect,
  onPatch,
  onCommit,
}: IProps) => {
  const { t } = useTranslation();
  /** What the hand went down on, until it is let go. */
  const taken = useRef<ReturnType<typeof partOf>>(undefined);
  const hasCurve = curve !== undefined;
  // Made anew each time it is asked for, and the pins' words are not.
  const notes = useMemo(
    () => (hasCurve ? genreNotesFor(presetId) : undefined),
    [hasCurve, presetId],
  );

  const tone = useMemo<ICurveTone>(
    () =>
      curve
        ? {
            bands: curveNumbers(curve),
            heard: curveLine(heard, sampleRate, matched),
            chosen: curveLine(curve, sampleRate, matched),
            original: original ? curveLine(original, sampleRate, matched) : [],
            pins: notes?.note.pins ?? [],
          }
        : NO_TONE,
    [curve, heard, matched, notes, original, sampleRate],
  );
  useDeviceControl('curve.tone', { value: tone });
  useDeviceControl('curve.says', { text: { text: description } });
  useDeviceControl('band.pick', { value: Math.max(0, selected) });

  const band = curve?.bands[selected];
  useDeviceControl('band.shape', {
    value: band ? CURVE_SHAPES[curveShapeAt(band.type)].id : undefined,
    text: { off: !band },
  });

  // What is at each number and why, for the device to write while one is
  // pointed at: on FluidEQ's own graph it is the pin's tip.
  const said = useMemo(() => {
    if (!notes) {
      return {};
    }
    const steps = tone.heard.length - 1;
    return Object.fromEntries(
      notes.note.pins.map((hz, index) => {
        const point = Math.round((Math.log10(hz / 20) / 3) * steps);
        const db = tone.heard[Math.min(steps, Math.max(0, point))];
        const what = t(genreNoteKey(notes.id, `pin.${hz}`));
        return [
          String(index),
          `${index + 1} · ${pinFrequencyLabel(hz)} · ${signedTenth(db)} dB: ${what}`,
        ];
      }),
    );
  }, [notes, t, tone]);
  useDeviceControl('curve.pins', { text: { options: said } });

  useDeviceDrag('curve', {
    takes: 'id',
    onTake: (part) => {
      taken.current = partOf((part as { id?: unknown } | null)?.id);
      if (taken.current?.kind === 'band') {
        onSelect(taken.current.index);
      }
    },
    onDrag: (value, part) => {
      const held = partOf((part as { id?: unknown } | null)?.id);
      if (held?.kind === 'band') {
        onPatch(held.index, placeOf(value));
      }
    },
    onEnd: () => {
      const pressed = taken.current;
      taken.current = undefined;
      if (pressed?.kind === 'pin' && presetId !== undefined) {
        openGenreNotes(presetId);
      }
      onCommit();
    },
  });
  return undefined;
};

export default DspCurveDevice;
