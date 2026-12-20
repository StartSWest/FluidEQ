/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ReactNode } from 'react';
import { GRID_CHECK_TONES, type IGridCaseVerdict } from 'common/sceneGridCheck';
import { GRID_CHECK_LEVELS } from 'common/sceneGridHeights';
import type { TranslationKey } from 'common/i18n';
import MenuIcon, { type MenuIconName } from '../icons/MenuIcon';
import { useTranslation } from '../utils/I18nContext';
import { sendToStudioChat, useStudioChat } from './chat/studioChatStore';
import StudioPublishGridRuler from './StudioPublishGridRuler';
import {
  checkingHeightRuler,
  checkingRuler,
  checkingStatus,
  heightRulerOf,
  problemOf,
  rulerOf,
  shownCase,
  whereOf,
} from './publishGridWords';
import type { IPublishGrid, TPublishGridState } from './usePublishGridCheck';
import '../styles/StudioPublishGrid.scss';

const STATUS: Record<
  TPublishGridState['phase'],
  { key: TranslationKey; icon: MenuIconName }
> = {
  checking: { key: 'studio.publish.gridChecking', icon: 'pending' },
  passed: { key: 'studio.publish.gridPassed', icon: 'check' },
  failed: { key: 'studio.publish.gridFailed', icon: 'alert' },
  stopped: { key: 'studio.publish.gridStopped', icon: 'info' },
  unchecked: { key: 'studio.publish.gridUnchecked', icon: 'info' },
};

interface IStudioPublishGridProps {
  /** The project, whose chat is asked to fix it. */
  identity: string;
  grid: IPublishGrid;
  /** The publication is being sent: nothing here changes now. */
  locked: boolean;
}

/**
 * A graph scene's place on the EQ's grid, on the publish screen
 * (`usePublishGridCheck.ts`): the check running from the dialog's first
 * second with how far it is, then whether every tone landed on its line, the
 * scene carried on past the spectrum to the plot's ends and every level
 * stood on the dB scale — drawn on a strip of the grid and one of the scale,
 * and said in a sentence — and, when one did not, the scene's chat to
 * fix it, which runs the same check. A scene off the grid is held back like
 * any part still missing (`publishMissing.ts`), and so is one whose check
 * was stopped.
 */
export default function StudioPublishGrid({
  identity,
  grid,
  locked,
}: IStudioPublishGridProps) {
  const { t, locale } = useTranslation();
  const chat = useStudioChat();
  const { state } = grid;
  const status = STATUS[state.phase];
  const checking = checkingStatus(
    GRID_CHECK_TONES,
    GRID_CHECK_LEVELS,
    state.phase === 'checking' ? state.done : 0,
  );
  const shown: IGridCaseVerdict | undefined =
    state.phase === 'passed' || state.phase === 'failed'
      ? shownCase(state.verdict)
      : undefined;

  let ruler: ReactNode = null;
  let scale: ReactNode = null;
  if (state.phase === 'checking') {
    const { tones, ...lines } = checkingRuler(
      GRID_CHECK_TONES,
      GRID_CHECK_LEVELS,
      state.done,
    );
    ruler = <StudioPublishGridRuler lines={lines} tones={tones} />;
    const { tones: levels, ...ticks } = checkingHeightRuler(
      GRID_CHECK_LEVELS,
      GRID_CHECK_TONES,
      state.done,
    );
    scale = <StudioPublishGridRuler lines={ticks} tones={levels} />;
  } else if (shown) {
    const { tones, strips, ...lines } = rulerOf(shown);
    ruler = (
      <StudioPublishGridRuler lines={lines} tones={tones} strips={strips} />
    );
    if (shown.heights) {
      const { tones: levels, ...ticks } = heightRulerOf(shown.heights);
      scale = <StudioPublishGridRuler lines={ticks} tones={levels} />;
    }
  }

  let line: string;
  if (state.phase === 'checking') {
    line = t('studio.publish.gridCheckingLine');
  } else if (state.phase === 'stopped') {
    line = t('studio.publish.gridStoppedLine');
  } else if (state.phase === 'unchecked') {
    line = t('studio.publish.gridUncheckedLine');
  } else if (shown && state.phase === 'failed') {
    const problem = problemOf(shown, locale);
    line = t(problem.key, problem.values);
  } else {
    line = t('studio.publish.gridPassedLine');
  }

  const chatReady = chat.availability.state === 'ready';
  const chatWorking =
    chat.work[identity] === 'working' || chat.work[identity] === 'waiting';
  const askChat = () => {
    if (!shown) {
      return;
    }
    const problem = problemOf(shown, locale);
    sendToStudioChat(
      t('studio.publish.gridRequest', {
        problem: t(problem.key, problem.values),
        where: whereOf(shown.case, t, locale),
      }),
    ).catch(() => undefined);
  };

  const hasActions =
    state.phase === 'checking' ||
    state.phase === 'stopped' ||
    state.phase === 'failed';

  return (
    <section
      className={`studio-publish-grid is-${state.phase}`}
      aria-labelledby="studio-publish-grid-label"
      data-publish-part="grid"
      // A press on Send with the scene off the grid is sent here.
      tabIndex={-1}
    >
      <div className="studio-publish-grid__head">
        <span
          className="dialog-frame__section-title"
          id="studio-publish-grid-label"
        >
          {t('studio.publish.grid')}
        </span>
        <span className="studio-publish-grid__status" role="status">
          <MenuIcon name={status.icon} className="studio-publish-grid__icon" />
          {state.phase === 'checking'
            ? t(checking.key, checking.values)
            : t(status.key)}
        </span>
      </div>
      {shown && state.phase === 'failed' && (
        <span className="studio-publish-grid__where">
          {whereOf(shown.case, t, locale)}
        </span>
      )}
      {ruler}
      {scale}
      <p className="studio-publish-grid__line">{line}</p>
      {state.phase === 'failed' && (
        <p className="studio-publish-grid__hint">
          {t('studio.publish.gridFixHint')}
        </p>
      )}
      {!locked && hasActions && (
        <div className="studio-publish-grid__actions">
          {state.phase === 'checking' && (
            <button
              type="button"
              className="button small subtle"
              onClick={grid.stop}
            >
              {t('studio.publish.gridStop')}
            </button>
          )}
          {state.phase === 'stopped' && (
            <button type="button" className="button small" onClick={grid.again}>
              {t('studio.publish.gridCheck')}
            </button>
          )}
          {state.phase === 'failed' && chatReady && (
            <button
              type="button"
              className={`button small${chatWorking ? ' is-running' : ''}`}
              aria-busy={chatWorking}
              disabled={chatWorking}
              onClick={askChat}
            >
              {chatWorking
                ? t('studio.publish.gridChatWorking')
                : t('studio.publish.gridAskChat')}
            </button>
          )}
          {state.phase === 'failed' && (
            <button
              type="button"
              className="button small subtle"
              onClick={grid.again}
            >
              {t('studio.publish.gridAgain')}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
