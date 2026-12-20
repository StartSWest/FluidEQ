/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useId, useState } from 'react';
import { createPortal } from 'react-dom';
import type { ErrorDescription } from '../../../common/errors';
import type { TranslationKey } from '../../../common/i18n/en';
import DialogFrame from '../../components/DialogFrame';
import MenuIcon from '../../icons/MenuIcon';
import { useFluidEqLayers } from '../../utils/FluidEqContext';
import { addGamingProfile } from '../../utils/gamingShareApi';
import { useTranslation } from '../../utils/I18nContext';
import { sayGamingProfilesChanged } from '../useGamingData';
import GamingShareCard from './GamingShareCard';
import { readGamingLink, type TGamingLinkRead } from './gamingLink';

const PROBLEM_KEY: Record<
  Extract<TGamingLinkRead, { ok: false }>['problem'],
  TranslationKey
> = {
  gone: 'gamingShare.link.gone',
  offline: 'presetShare.import.offline',
  newer: 'gamingShare.import.newer',
  damaged: 'gamingShare.import.damaged',
};

interface IGamingLinkQuestionProps {
  id: string;
  onClose: () => void;
}

/**
 * "Add this Gaming profile?" for one short link: the profile as its code
 * draws it and the two answers. Nothing is kept or played until Add, so a
 * page that opens a link on its own costs a card, nothing more.
 */
const GamingLinkQuestion = ({ id, onClose }: IGamingLinkQuestionProps) => {
  const { t } = useTranslation();
  const { setGlobalError } = useFluidEqLayers();
  const titleId = useId();
  const [read, setRead] = useState<TGamingLinkRead | undefined>(undefined);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    readGamingLink(id)
      .then((answer) => {
        if (isCurrent) {
          setRead(answer);
        }
        return answer;
      })
      .catch(() => {
        if (isCurrent) {
          setRead({ ok: false, problem: 'offline' });
        }
      });
    return () => {
      isCurrent = false;
    };
  }, [id]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const found = read?.ok ? read : undefined;
  const keep = () => {
    if (!found || adding) {
      return;
    }
    setAdding(true);
    addGamingProfile(found.code)
      .then(() => {
        sayGamingProfilesChanged();
        onClose();
        return true;
      })
      .catch((error: unknown) => {
        setAdding(false);
        setGlobalError(error as ErrorDescription);
      });
  };

  let byline: string | undefined;
  if (found) {
    byline = found.author
      ? t('presetShare.card.sharedBy', { author: found.author })
      : t('presetShare.card.sharedByMember');
  }

  return createPortal(
    <div
      className="dsp-import-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <DialogFrame
        className="dsp-import-dialog preset-share-dialog is-question"
        icon={<MenuIcon name="download" />}
        title={t('gamingShare.link.title')}
        titleId={titleId}
        description={t('presetShare.link.hint')}
        onClose={onClose}
        closeLabel={t('support.close')}
        footer={
          <div className="dialog-frame__actions">
            <button
              type="button"
              className="button small subtle"
              onClick={onClose}
            >
              {t('presetShare.link.notNow')}
            </button>
            <button
              type="button"
              className={`button small${adding ? ' is-running' : ''}`}
              disabled={!found || adding}
              onClick={keep}
            >
              {t('gamingShare.card.add')}
            </button>
          </div>
        }
      >
        {found && (
          <div className="preset-share-dialog__found">
            <GamingShareCard profile={found.profile} byline={byline} />
          </div>
        )}
        {read === undefined && (
          <p className="preset-share-dialog__fetching" role="status">
            {t('gamingShare.link.fetching')}
          </p>
        )}
        {read && !read.ok && (
          <p className="dsp-import__error" role="status">
            {t(PROBLEM_KEY[read.problem])}
          </p>
        )}
      </DialogFrame>
    </div>,
    document.body,
  );
};

/**
 * A shared Gaming profile opened from fluideq.com's page for it
 * (`fluideq.com/g/<id>`): the window takes the id main kept
 * (`main/presetLinks.ts`) when it starts — FluidEQ may have been started by
 * the link — and again each time main says one came, and asks over whichever
 * page is open. A second link while the question is up replaces the first.
 */
const GamingLinkReceiver = () => {
  const [id, setId] = useState<string | undefined>(undefined);
  // Keyed by arrival, so a new link opens a fresh question.
  const [arrival, setArrival] = useState(0);

  useEffect(() => {
    const bridge = window.electron?.ipcRenderer;
    if (!bridge?.takeGamingLink) {
      return undefined;
    }
    const take = () => {
      bridge
        .takeGamingLink()
        .then((next) => {
          if (next) {
            setId(next);
            setArrival((count) => count + 1);
          }
          return next;
        })
        .catch(() => undefined);
    };
    take();
    return bridge.onGamingLink(take);
  }, []);

  if (!id) {
    return null;
  }
  return (
    <GamingLinkQuestion
      key={arrival}
      id={id}
      onClose={() => setId(undefined)}
    />
  );
};

export default GamingLinkReceiver;
