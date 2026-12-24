/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useMemo, useRef } from 'react';
import { clampDspSettings, type IEqSettings } from '../../common/dsp/chain';
import {
  editableCurve,
  originCurve,
  sameCurve,
} from '../../common/dsp/curveOrigin';
import { clampPresetCurve } from '../../common/dsp/presetCurveClamp';
import {
  dspPresetVoicing,
  dspVoicingPresetId,
} from '../../common/dsp/presetVoicing';
import { editedRack } from '../../common/dsp/rackEdited';
import type { ErrorDescription } from '../../common/errors';
import { useFluidEqLayers } from '../utils/FluidEqContext';
import { setVoicing as setVoicingApi } from '../utils/equalizerApi';
import { useTranslation } from '../utils/I18nContext';
import { useLatestCall } from '../utils/utils';
import DspCurveCard from './DspCurveCard';
import { presetLayerNameOf, resolveDspPresetCurve } from './dspPresetCatalog';
import {
  applyDspSettings,
  persistDspSettings,
  readDspSettings,
  useDspSettings,
} from './store';
import type { ICurveStart } from './useCurveStartFrom';
import useCurveSwitch from './useCurveSwitch';
import { useUserDspPresetsState } from './userDspPresets';
import { isSoundDraftId } from '../../common/soundChat/soundChat';
import { useSoundChat } from '../soundChat/soundChatStore';

/** The id a curve is written under when nothing names one. */
const CUSTOM_CURVE_ID = 'custom';

/**
 * The curve playing now as the Curve filter: the Preset layer a preset's or a
 * game's pick put on, edited in place (Ivan, 2026-12-02, "One Curve filter").
 *
 * An edit goes out as the layer it is — `dsp:<the same id>` with the new
 * bands at the strength it plays at — so it plays exactly where a pick's
 * curve plays; one write in flight and the newest waiting (`useLatestCall`),
 * never a clock. Once a gesture ends the rack is marked as changed from its
 * preset, as an edit of any other filter marks it ("Pop (modified)"), and
 * the bar's way back puts the whole preset back, this curve with it.
 *
 * In the Gaming Lab the sound playing is the game's own copy, so the same
 * card edits the game's curve and the edit stays with the game; `game` is
 * only what the line under the header says.
 */
const PlayingCurveCard = ({ id, game }: { id: string; game?: string }) => {
  const { t } = useTranslation();
  const { voicing, setVoicing, setGlobalError } = useFluidEqLayers();
  const power = useCurveSwitch();
  // Subscribed so a saved chain's name and curve are drawn once main has
  // sent them, and again on a rename.
  useUserDspPresetsState();
  const rack = useDspSettings();
  const layerId = dspVoicingPresetId(voicing);
  const intensity = layerId === undefined ? 1 : (voicing?.intensity ?? 1);
  const curve = useMemo(
    () => (layerId === undefined ? undefined : editableCurve(voicing)),
    [layerId, voicing],
  );
  const origin = useMemo(
    () => originCurve(voicing, resolveDspPresetCurve),
    [voicing],
  );
  // Tune with AI's draft, while it plays: what is drawn behind it is the
  // curve from before the chat, so what the draft moved is in view. The way
  // back is the chat's Bring back, which returns the filters with it; a
  // revert of the curve alone would leave half a draft playing.
  const { kept } = useSoundChat();
  const draft =
    isSoundDraftId(layerId) && kept?.kind === 'draft' ? kept : undefined;
  const before = draft?.before.layer.curve;
  const originOrBefore = draft ? before : origin;
  const original =
    curve && originOrBefore && !sameCurve(curve, originOrBefore)
      ? originOrBefore
      : undefined;
  const name = layerId === undefined ? '' : presetLayerNameOf(layerId, t);

  const send = useLatestCall(
    (profileId: string, strength: number, next: IEqSettings) =>
      setVoicingApi(profileId, strength, next).catch((error: unknown) =>
        setGlobalError(error as ErrorDescription),
      ),
  );

  /** The id an edit is written under: the layer's own, else the rack's. */
  const writeId = (start?: ICurveStart): string =>
    layerId ??
    (rack.presetId || rack.modifiedFrom || start?.presetId || CUSTOM_CURVE_ID);

  const play = (next: IEqSettings, strength = intensity, at = writeId()) => {
    const bounded = clampPresetCurve(next);
    const layer = { ...dspPresetVoicing(at, bounded), intensity: strength };
    setVoicing(layer);
    send(layer.profileId, strength, bounded).catch(() => undefined);
    // A curve begun where none played would be written under a switch left
    // off by the layer before it, and heard by nobody.
    if (layerId === undefined && power.isBypassed) {
      power.setBypassed(false).catch(() => undefined);
    }
  };

  // What the gesture changed is known only by its end; a gesture that left
  // the curve where it was marks nothing.
  const changed = useRef(false);
  const commit = () => {
    if (!changed.current) {
      return;
    }
    changed.current = false;
    const now = readDspSettings();
    if (now.presetId !== '') {
      applyDspSettings(clampDspSettings({ ...now, ...editedRack(now) }));
    }
    persistDspSettings();
  };

  const change = (next: IEqSettings) => {
    changed.current = true;
    play(next);
  };

  const startFrom = (start: ICurveStart) => {
    changed.current = true;
    play(start.curve, intensity, writeId(start));
    commit();
  };

  const revert = () => {
    if (origin) {
      play(origin);
    }
  };

  /*
   * How much of the curve plays, not what it is: like the strength of the EQ
   * mode menu's groups, it leaves the preset's name alone. Arriving at zero
   * switches the layer off and leaving zero switches it on, as the layer
   * chips keep the two (`useCurveSwitch`).
   */
  const setStrength = (value: number) => {
    if (!curve) {
      return;
    }
    play(curve, value);
    const shouldBypass = value <= 0;
    if (shouldBypass !== power.isBypassed) {
      power.setBypassed(shouldBypass).catch(() => undefined);
    }
  };

  let description = t('dsp.curve.descNone');
  if (curve && draft) {
    description = t('soundChat.curve.draft', { name: draft.profile.name });
  } else if (curve && game !== undefined) {
    description = t('dsp.curve.descGame', { name, game });
  } else if (curve && original) {
    description = t('dsp.curve.descChanged', { name });
  } else if (curve) {
    description = t('dsp.curve.descPlaying', { name });
  }

  return (
    <DspCurveCard
      id={id}
      curve={curve}
      name={name}
      original={original}
      originName={original && !draft ? name : undefined}
      onRevert={revert}
      description={description}
      isDraft={draft !== undefined}
      onChange={change}
      onCommit={commit}
      onStart={startFrom}
      strength={curve ? { value: intensity, onChange: setStrength } : undefined}
      power={curve ? { isOn: power.isOn, onToggle: power.toggle } : undefined}
      presetId={layerId}
    />
  );
};

export default PlayingCurveCard;
