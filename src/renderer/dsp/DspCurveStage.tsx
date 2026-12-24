/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useMemo } from 'react';
import { sameCurve } from '../../common/dsp/curveOrigin';
import type { Translate } from '../../common/i18n';
import {
  sessionCurve,
  setDraftCurve,
  useLivePresetEditSession,
  type IPresetEditSession,
} from '../eq/ownPresets/presetEditSession';
import { useTranslation } from '../utils/I18nContext';
import DspCurveCard from './DspCurveCard';
import PlayingCurveCard from './PlayingCurveCard';

/**
 * A preset of the listener's own being made or changed: its curve is the
 * draft's, in the preset's violet, and an edit is the draft's alone until
 * Save (`PresetEditLive` makes it heard). No strength and no switch: the
 * draft is what the preset will be, not how much of it plays. The same card
 * for a Gaming profile's copy in the Lab, with that copy's own line.
 */
const DraftCurveCard = ({
  id,
  session,
  description,
}: {
  id: string;
  session: IPresetEditSession;
  description: string;
}) => {
  const curve = useMemo(() => sessionCurve(session), [session]);
  const original = sameCurve(curve, session.base) ? undefined : session.base;
  return (
    <DspCurveCard
      id={id}
      curve={curve}
      name={session.name}
      original={original}
      originName={original ? session.name : undefined}
      onRevert={() => setDraftCurve(session.base)}
      description={description}
      isDraft
      onChange={setDraftCurve}
      // The draft is kept by Save, never by the end of a gesture.
      onCommit={() => undefined}
      onStart={(start) => setDraftCurve(start.curve)}
    />
  );
};

/**
 * The line under a draft's header: a preset's copy, or a Gaming profile's —
 * a copy to keep as a new profile, or one of the listener's own.
 */
const draftLine = (session: IPresetEditSession, t: Translate): string => {
  if (!session.gaming) {
    return t('dsp.curve.descDraft');
  }
  return session.gaming.yoursId === undefined
    ? t('gaming.edit.descCopy')
    : t('gaming.edit.descOwn');
};

/**
 * The Curve filter's page: the draft while a copy is open where this page
 * edits it, the curve playing otherwise (Ivan, 2026-12-02, "One Curve
 * filter"). `game` names the game whose copy is the sound on, in the Gaming
 * Lab: there a Gaming profile's draft is drawn, and on the DSP page a
 * preset's, never the other's — a copy left open on one page used to show
 * on the other.
 */
const DspCurveStage = ({ id, game }: { id: string; game?: string }) => {
  const { t } = useTranslation();
  const session = useLivePresetEditSession();
  const isHere = session && (game === undefined) === !session.gaming;
  return session && isHere ? (
    <DraftCurveCard
      id={id}
      session={session}
      description={draftLine(session, t)}
    />
  ) : (
    <PlayingCurveCard id={id} game={game} />
  );
};

export default DspCurveStage;
