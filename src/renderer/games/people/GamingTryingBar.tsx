/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useState } from 'react';
import type { ErrorDescription } from '../../../common/errors';
import { useFluidEqContext } from '../../utils/FluidEqContext';
import { useTranslation } from '../../utils/I18nContext';
import { keepTrial, stopTrying, useGamingTrial } from './gamingTrial';

/**
 * The bar over the Gaming Lab while a Community profile is being tried
 * (frame 6 of the mockup Ivan approved on 2026-12-03): what is playing, on
 * which game, that nothing is kept yet, and the two ways out — Use, the
 * recommended one and so the loud one, and Stop trying, which puts the
 * game's own sound back exactly.
 *
 * On the page itself, never in a menu: a trial nobody can see is a sound
 * nobody chose.
 */
const GamingTryingBar = () => {
  const { t } = useTranslation();
  const { setGlobalError } = useFluidEqContext();
  const trial = useGamingTrial();
  const [busy, setBusy] = useState<'stop' | 'use' | undefined>();

  if (!trial) {
    return null;
  }
  const run = (which: 'stop' | 'use', work: () => Promise<void>) => {
    setBusy(which);
    work()
      .catch((error: unknown) => setGlobalError(error as ErrorDescription))
      .finally(() => setBusy(undefined));
  };
  return (
    <div className="gaming-trying" role="status">
      <span className="gaming-trying__mark">{t('gaming.trying.mark')}</span>
      <p className="gaming-trying__text">
        {t('gaming.trying.text', {
          name: trial.shared.profile.name,
          author: trial.shared.author,
          game: trial.gameName,
        })}
      </p>
      <span className="gaming-trying__actions">
        <button
          type="button"
          className={`button small subtle${busy === 'stop' ? ' is-running' : ''}`}
          disabled={busy !== undefined}
          onClick={() => run('stop', stopTrying)}
        >
          {t('gaming.trying.stop')}
        </button>
        <button
          type="button"
          className={`button small${busy === 'use' ? ' is-running' : ''}`}
          disabled={busy !== undefined}
          onClick={() => run('use', keepTrial)}
        >
          {t('gaming.trying.use', { game: trial.gameName })}
        </button>
      </span>
    </div>
  );
};

export default GamingTryingBar;
