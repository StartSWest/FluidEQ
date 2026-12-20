/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useLayoutEffect, useRef } from 'react';
import DialogFrame from '../../../DialogFrame';
import MenuIcon from '../../../../icons/MenuIcon';
import StudioPublishCategories from '../../../../studio/StudioPublishCategories';
import StudioPublishGrid from '../../../../studio/StudioPublishGrid';
import StudioPublishTicks from '../../../../studio/StudioPublishTicks';
import type { TPublishGridState } from '../../../../studio/usePublishGridCheck';
import { useTranslation } from '../../../../utils/I18nContext';
import '../../../../styles/StudioDialogs.scss';
import '../../../../styles/StudioPublish.scss';

const nothing = () => undefined;

/**
 * Publish, over the window, as `StudioPublishDialog` lays it out: the scene
 * at the left, and at the right what goes out, its categories and the
 * check of where it stands on the grid. The real one plays the member's
 * scene, records it and sends it.
 */
export default function TourPublishDialog({
  name,
  still,
  grid,
  isAtFoot,
}: {
  name: string;
  still: string;
  /** How far the check is, or what it found. */
  grid: TPublishGridState;
  /** Scrolled to its foot, where the check is. */
  isAtFoot: boolean;
}) {
  const { t } = useTranslation();
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const body = ref.current?.querySelector('.dialog-frame__body');
    if (body) {
      body.scrollTop = isAtFoot ? body.scrollHeight : 0;
    }
  });
  return (
    <div ref={ref} className="tour-window__dialog">
      <DialogFrame
        className="studio-publish"
        icon={<MenuIcon name="upload" />}
        title={t('studio.publish.title', { name })}
        titleId="tour-27-publish"
        badge={
          <span className="dialog-frame__badge">
            {t('studio.publish.version', { version: '4' })}
          </span>
        }
        closeLabel={t('support.close')}
        onClose={nothing}
        rail={<StudioPublishTicks update={false} />}
        footer={
          <div className="dialog-frame__actions">
            <button type="button" className="button small subtle">
              {t('studio.publish.cancel')}
            </button>
            <button
              type="button"
              className="button small"
              disabled={grid.phase !== 'passed'}
            >
              {t('studio.action.publish')}
            </button>
          </div>
        }
      >
        <div className="studio-publish__body">
          <div className="studio-publish__camera">
            <div className="studio-publish__stage">
              <div className="studio-publish__viewfinder studio-publish__viewfinder--normal">
                <img src={still} alt="" />
              </div>
            </div>
          </div>
          <div className="studio-publish__side">
            <StudioPublishCategories
              chosen={['cities']}
              locked={false}
              onPick={nothing}
            />
            <StudioPublishGrid
              identity="tour-grid"
              grid={{
                state: grid,
                holds: grid.phase !== 'passed',
                again: nothing,
                stop: nothing,
              }}
              locked={false}
            />
          </div>
        </div>
      </DialogFrame>
    </div>
  );
}
