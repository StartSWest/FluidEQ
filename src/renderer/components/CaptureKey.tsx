/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { REPOSITORY_URL } from '../../common/branding';
import type { IWindowCapture } from '../../common/windowCapture';
import MenuIcon from '../icons/MenuIcon';
import { useTranslation } from '../utils/I18nContext';
import { reportError } from '../utils/logger';
import runsOnMac from '../utils/platform';
import { playShutter } from '../utils/shutterSound';
import useModalKeys from '../utils/useModalKeys';
import CompactFrame from './CompactFrame';
import '../styles/Button.scss';
import '../styles/RestartAudioDialog.scss';
import '../styles/CaptureKey.scss';

/**
 * The picture asked for from the actions menu, while the key's place on the
 * bar is the theme show's (`useTitlebarRoom`). The key stays mounted: what
 * takes the picture and shows it is one thing, wherever it is asked from.
 */
const asks = new Set<() => void>();
export const askForCapture = () => asks.forEach((ask) => ask());

/** The forum's board for showing something off. */
const SHOW_BOARD = 'show-and-tell';

/**
 * The picture, shown before anything is posted: it is public once it is.
 * A component of its own so that its keys (Escape, the Tab ring) are held
 * only while it stands.
 */
const CaptureShareDialog = ({
  taken,
  onClose,
}: {
  taken: IWindowCapture | 'failed';
  onClose: () => void;
}) => {
  const { t } = useTranslation();
  const surface = useRef<HTMLDivElement>(null);
  const post = useRef<HTMLButtonElement>(null);
  const shut = useRef<HTMLButtonElement>(null);
  useModalKeys(surface, taken === 'failed' ? shut : post, {
    busy: false,
    onCancel: onClose,
  });

  // On the clipboard again first: the member may have copied something else
  // while the dialog stood open.
  const openTopic = () => {
    const address = new URL(`${REPOSITORY_URL}/discussions/new`);
    address.searchParams.set('category', SHOW_BOARD);
    (
      window.electron?.ipcRenderer?.copyWindowCapture?.() ??
      Promise.resolve(false)
    )
      .catch(() => false)
      .finally(() => {
        window.open(address.toString(), '_blank', 'noopener');
        onClose();
      });
  };

  return createPortal(
    <div
      className="restart-dialog-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <CompactFrame
        ref={surface}
        className="capture-share"
        icon={<MenuIcon name="camera" />}
        title={t('forum.capture.title')}
        titleId="capture-share-title"
        aria-describedby="capture-share-body"
        closeLabel={t('restart.close')}
        onClose={onClose}
        actions={
          <>
            <button
              type="button"
              className="button small subtle"
              ref={shut}
              onClick={onClose}
            >
              {t('restart.close')}
            </button>
            {taken !== 'failed' && (
              <button
                ref={post}
                type="button"
                className="button small capture-share__post"
                onClick={openTopic}
              >
                <MenuIcon name="external" />
                {t('forum.capture.post')}
              </button>
            )}
          </>
        }
      >
        {taken === 'failed' ? (
          <p id="capture-share-body" role="alert">
            {t('forum.capture.failed')}
          </p>
        ) : (
          <>
            <img
              className="capture-share__picture"
              src={taken.preview}
              width={taken.width}
              height={taken.height}
              alt={t('forum.capture.alt')}
            />
            <p id="capture-share-body">
              {t('forum.capture.body', {
                paste: runsOnMac() ? '⌘V' : 'Ctrl+V',
              })}
            </p>
            <p className="capture-share__public">{t('forum.capture.public')}</p>
          </>
        )}
      </CompactFrame>
    </div>,
    document.body,
  );
};

/**
 * The titlebar's camera, beside the main menu (Ivan, 2026-12-10: "a capture
 * icon after the hamburger button on the header to take a capture of the app
 * and share it in the forum", "no server"). A press takes FluidEQ's own
 * window as it stands, puts the picture on the clipboard and shows it; the
 * loud key opens a new topic on the forum in the browser, where the member
 * pastes it. GitHub takes a picture from the person's own browser and from
 * nowhere else, which is why it is pasted and not sent.
 *
 * The picture is taken before the flash and the dialog are drawn, so neither
 * is ever in it, and shown before anything is posted: it is public once it is.
 * As with a camera, the shutter is heard and the flash seen as it is taken
 * (Ivan, 2026-12-25), and the picture comes after.
 */
const CaptureKey = () => {
  const { t } = useTranslation();
  const [isTaking, setIsTaking] = useState(false);
  const [isFlashing, setIsFlashing] = useState(false);
  const [taken, setTaken] = useState<IWindowCapture | 'failed'>();
  const bridge = window.electron?.ipcRenderer;

  const close = () => {
    setTaken(undefined);
    bridge?.dropWindowCapture?.().catch(() => undefined);
  };

  const take = () => {
    if (isTaking || !bridge?.takeWindowCapture) {
      return;
    }
    setIsTaking(true);
    bridge
      .takeWindowCapture()
      .then((isTaken) => {
        if (!isTaken) {
          return false;
        }
        playShutter();
        setIsFlashing(true);
        return bridge.previewWindowCapture();
      })
      .then((capture) => {
        setTaken(capture === false ? 'failed' : capture);
        return undefined;
      })
      .catch((error: unknown) => {
        reportError("Could not take the window's picture", error);
        setTaken('failed');
      })
      .finally(() => setIsTaking(false));
  };

  useEffect(() => {
    asks.add(take);
    return () => {
      asks.delete(take);
    };
  });

  const name = t('forum.capture.key');
  return (
    <>
      <button
        type="button"
        className="workspace-header__tools-trigger capture-key"
        aria-label={name}
        title={name}
        aria-busy={isTaking}
        onClick={take}
      >
        <MenuIcon name="camera" />
      </button>
      {isFlashing &&
        createPortal(
          <div
            className="capture-flash"
            aria-hidden="true"
            onAnimationEnd={() => setIsFlashing(false)}
          />,
          document.body,
        )}
      {taken !== undefined && !isFlashing && (
        <CaptureShareDialog taken={taken} onClose={close} />
      )}
    </>
  );
};

export default CaptureKey;
