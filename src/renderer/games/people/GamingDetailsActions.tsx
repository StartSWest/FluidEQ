/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useState } from 'react';
import type { ErrorDescription } from '../../../common/errors';
import type { IGameProfile } from '../../../common/games';
import type { IYoursGamingProfile } from '../../../common/gaming';
import { useDspSettings } from '../../dsp/store';
import { useFluidEqContext } from '../../utils/FluidEqContext';
import { addGamingProfile } from '../../utils/gamingShareApi';
import { useTranslation } from '../../utils/I18nContext';
import { sayGamingProfilesChanged } from '../useGamingData';
import type { TGamingDetailsSubject } from './GamingProfileDetails';
import type { IGamingPeopleProfile } from './gamingPeople';
import GamingShareMenu from './GamingShareMenu';
import { tryOnGame, useGamingTrial } from './gamingTrial';

/** The game a shared profile can be tried on now: the one being played. */
export interface IGamingTryTarget {
  game: IGameProfile;
  /** Its sound is the one loaded now. */
  isLoaded: boolean;
}

interface IGamingDetailsActionsProps {
  subject: TGamingDetailsSubject;
  yours: readonly IYoursGamingProfile[];
  tryTarget?: IGamingTryTarget;
  onUse: (profileId: string) => void;
  onUseShared: (shared: IGamingPeopleProfile) => void;
}

/**
 * The details panel's presses (frame 2 of the mockup): Use for a game is the
 * recommended one everywhere and wears the loud style; beside it a shared
 * profile offers Add to Yours and Try on the game being played, and one of
 * the listener's own offers Share.
 */
const GamingDetailsActions = ({
  subject,
  yours,
  tryTarget,
  onUse,
  onUseShared,
}: IGamingDetailsActionsProps) => {
  const { t } = useTranslation();
  const { setGlobalError } = useFluidEqContext();
  const rack = useDspSettings();
  const trial = useGamingTrial();
  const [busy, setBusy] = useState<'add' | 'try' | undefined>();

  const run = (which: 'add' | 'try', work: () => Promise<void>) => {
    setBusy(which);
    work()
      .catch((error: unknown) => setGlobalError(error as ErrorDescription))
      .finally(() => setBusy(undefined));
  };

  if (subject.kind === 'catalog') {
    return (
      <>
        <button
          type="button"
          className="button small"
          onClick={() => onUse(subject.entry.id)}
        >
          {t('gaming.profiles.use')}
        </button>
        {subject.own && (
          <GamingShareMenu profile={subject.own} usedBy={subject.users} />
        )}
      </>
    );
  }

  const { shared } = subject;
  // In Yours already when a listed profile of the listener's came from this
  // very post: a second Add would only make a second copy of one sound.
  const isInYours = yours.some(
    (one) => one.listed !== false && one.people?.post === shared.post,
  );
  const isTrying =
    trial !== undefined &&
    trial.shared.post === shared.post &&
    trial.gameId === tryTarget?.game.id;

  return (
    <>
      <button
        type="button"
        className="button small"
        onClick={() => onUseShared(shared)}
      >
        {t('gaming.profiles.use')}
      </button>
      <button
        type="button"
        className={`button small subtle${busy === 'add' ? ' is-running' : ''}`}
        disabled={isInYours || busy !== undefined}
        onClick={() =>
          run('add', async () => {
            await addGamingProfile(shared.code, {
              post: shared.post,
              author: shared.author,
            });
            sayGamingProfilesChanged();
          })
        }
      >
        {isInYours ? t('gaming.details.inYours') : t('gaming.details.add')}
      </button>
      {tryTarget && (
        <button
          type="button"
          className={`button small subtle${busy === 'try' ? ' is-running' : ''}`}
          disabled={isTrying || busy !== undefined}
          onClick={() =>
            run('try', () =>
              tryOnGame(tryTarget.game, shared, rack, tryTarget.isLoaded),
            )
          }
        >
          {isTrying
            ? t('gaming.details.tryingOn', { game: tryTarget.game.name })
            : t('gaming.details.tryOn', { game: tryTarget.game.name })}
        </button>
      )}
    </>
  );
};

export default GamingDetailsActions;
