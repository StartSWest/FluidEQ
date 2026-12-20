/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { IForumFailure } from 'common/forum/forumTypes';
import CompactFrame from '../components/CompactFrame';
import MenuIcon from '../icons/MenuIcon';
import { useTranslation } from '../utils/I18nContext';
import useModalKeys from '../utils/useModalKeys';
import failureMessage from './forumFailure';
import { deleteOwnPreset } from './forumStore';
import '../styles/Button.scss';
import '../styles/RestartAudioDialog.scss';

interface IDeletePresetPostDialogProps {
  /** The topic's number on GitHub. */
  number: number;
  /** The post's title, which is the preset's name. */
  title: string;
  onClose: () => void;
}

/**
 * "Delete this preset from the forum?", asked from the member's own preset
 * post (Ivan, 2026-12-01). Red, like every confirmation that takes something
 * away for good, and it says what goes with it: the likes and replies are
 * part of the post, and the preset's link stops opening it. It also says what
 * stays — the copies people already added are theirs — because that is the
 * first thing somebody deleting a shared preset wonders.
 *
 * The press waits on the delete in place, the button running, and a refusal
 * is said under the question with the question still standing; nothing
 * closes until the post is gone.
 */
export default function DeletePresetPostDialog({
  number,
  title,
  onClose,
}: IDeletePresetPostDialogProps) {
  const { t, locale } = useTranslation();
  const surface = useRef<HTMLDivElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<IForumFailure | undefined>();
  useModalKeys(surface, cancel, { busy, onCancel: onClose });

  const close = () => {
    if (!busy) {
      onClose();
    }
  };

  const confirm = async () => {
    if (busy) {
      return;
    }
    setBusy(true);
    setFailure(undefined);
    // A bridge that throws (a broken preload) reads as unreachable, never as
    // a button left running.
    const result = await deleteOwnPreset(number).catch(
      (): IForumFailure & { ok: false } => ({ ok: false, failure: 'network' }),
    );
    if (result.ok) {
      onClose();
      return;
    }
    setFailure(result);
    setBusy(false);
  };

  return createPortal(
    <div
      className="restart-dialog-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          close();
        }
      }}
    >
      <CompactFrame
        ref={surface}
        tone="danger"
        icon={<MenuIcon name="trash" />}
        title={t('forum.presetDelete.title')}
        titleId="forum-preset-delete-title"
        aria-describedby="forum-preset-delete-body forum-preset-delete-kept"
        aria-busy={busy}
        closeLabel={t('forum.cancel')}
        onClose={close}
        actions={
          <>
            <button
              ref={cancel}
              type="button"
              className="button small subtle"
              disabled={busy}
              onClick={close}
            >
              {t('forum.cancel')}
            </button>
            <button
              type="button"
              className={`button small danger${busy ? ' is-running' : ''}`}
              aria-busy={busy}
              onClick={() => confirm()}
            >
              {busy
                ? t('forum.presetDelete.deleting')
                : t('forum.presetDelete.action')}
            </button>
          </>
        }
      >
        <p id="forum-preset-delete-body">
          {t('forum.presetDelete.body', { name: title })}
        </p>
        <p id="forum-preset-delete-kept">{t('forum.presetDelete.kept')}</p>
        {failure && (
          <p className="settings-reset__failed" role="alert">
            {failureMessage(failure, t, locale)}
          </p>
        )}
      </CompactFrame>
    </div>,
    document.body,
  );
}
