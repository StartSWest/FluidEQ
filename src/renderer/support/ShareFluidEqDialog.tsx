/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { OFFICIAL_SITE_URL } from 'common/branding';
import {
  buildAppShareText,
  carriesShareText,
  getShareUrl,
  SHARE_NETWORKS,
} from 'common/shareScore';
import windowCapture from '../../../assets/tour/window-dark.jpg';
import DialogFrame from '../components/DialogFrame';
import MenuIcon from '../icons/MenuIcon';
import { useTranslation } from '../utils/I18nContext';
import holdFocusReturn from '../utils/focusReturn';
import isOwnAnimationEnd from '../utils/ownAnimationEnd';
import { useLiveSurface } from '../utils/theme';
import { moveTabStop } from '../utils/useModalKeys';
import { drawFluidShareCard } from './fluidShareCardArt';
import '../styles/Support.scss';
import '../styles/SupportNote.scss';
import '../styles/ShareFluidEq.scss';

/** Where it runs, by name: the same in every language. */
const PLATFORMS = 'Windows · macOS · Linux';

const CARD_FILE_NAME = 'FluidEQ.png';

/**
 * The window capture, decoded once for every opening. Fetched and decoded
 * from its bytes rather than drawn from an `<img>`: a bitmap made from a
 * blob never marks the canvas as holding another origin's pixels, which
 * under the packaged build's `file://` page would leave Copy card and Save
 * card refused. The tour's swallow is read the same way (`useTourSwallow`).
 */
let capture: Promise<ImageBitmap> | undefined;
const windowPicture = (): Promise<ImageBitmap> => {
  capture ??= fetch(windowCapture)
    .then((response) => response.blob())
    .then((blob) => createImageBitmap(blob))
    .catch((error: unknown) => {
      capture = undefined;
      throw error;
    });
  return capture;
};

type TCopied = 'card' | 'text' | '';

interface IShareFluidEqDialogProps {
  onClose: () => void;
}

/**
 * FluidEQ shared on a social network, for whoever cannot give money (Ivan,
 * 2026-12-08: "this way we can enable an ez feature to make fluideq expand
 * itself via user sharing"), with a card of its own (`fluidShareCardArt.ts`).
 *
 * The score card's window in its shape: where it can go down the rail, the
 * card on the right, and the three ways to take it in the foot, Copy card
 * the loud one because none of the networks will take an image from a link
 * and a card already on the clipboard is one paste into the composer.
 *
 * It opens over the support note and over the last page of What's New. The
 * tour answers the keyboard from its own listener on the document, so this
 * window takes the keys before anything else does, in the capture phase,
 * and keeps them while it is open: Escape closes it alone, Tab stays in it
 * and the arrows do not turn the tour's pages behind it.
 */
export default function ShareFluidEqDialog({
  onClose,
}: IShareFluidEqDialogProps) {
  const { t } = useTranslation();
  const surfaceRef = useRef<HTMLDivElement>(null);
  const copyCardRef = useRef<HTMLButtonElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [picture, setPicture] = useState<ImageBitmap>();
  const [isDrawn, setIsDrawn] = useState(false);
  // Which button was pressed, so the right one says it worked.
  const [copied, setCopied] = useState<TCopied>('');
  // Bumped per copy, so copying again while confirmed holds the word for its
  // own full moment.
  const [copySeq, setCopySeq] = useState(0);

  useEffect(() => {
    let live = true;
    windowPicture()
      .then((decoded) => {
        if (live) {
          setPicture(decoded);
        }
        return undefined;
      })
      .catch((error: unknown) => {
        // eslint-disable-next-line no-console -- the one trace of a card that could not be drawn; the networks and Copy text still work
        console.error('The share card could not decode its window', error);
      });
    return () => {
      live = false;
    };
  }, []);

  // Every colour on the card is the window's accent, and the words are the
  // reader's: drawn again when either changes.
  const accent = useLiveSurface('--accent', '');
  const tagline = t('app.tagline');
  const free = t('supportNote.card.free');
  const openSource = t('supportNote.card.openSource');
  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas && picture) {
      drawFluidShareCard(
        canvas,
        picture,
        { tagline, chips: [free, openSource, PLATFORMS] },
        OFFICIAL_SITE_URL,
      );
      setIsDrawn(true);
    }
  }, [picture, accent, tagline, free, openSource]);

  // Read at the key: an opener may hand a new `onClose` on every render.
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    // Enter and Space still press the focused button: stopping the event
    // here keeps it from other listeners, not from its default action.
    event.stopPropagation();
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
    } else if (event.key === 'Tab') {
      moveTabStop(surfaceRef.current, event);
    }
  });
  useEffect(() => {
    const giveFocusBack = holdFocusReturn();
    copyCardRef.current?.focus();
    const listener = (event: KeyboardEvent) => onKeyDown(event);
    document.addEventListener('keydown', listener, true);
    return () => {
      document.removeEventListener('keydown', listener, true);
      giveFocusBack();
    };
  }, []);

  const confirm = useCallback((which: TCopied) => {
    setCopied(which);
    setCopySeq((seq) => seq + 1);
  }, []);

  const copyCard = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !isDrawn) {
      return;
    }
    canvas.toBlob((blob) => {
      if (!blob) {
        return;
      }
      navigator.clipboard
        .write([new ClipboardItem({ 'image/png': blob })])
        .then(() => confirm('card'))
        .catch(() => {
          // A refused clipboard is not a dead end: the card is on screen and
          // Save card is beside it.
        });
    }, 'image/png');
  }, [confirm, isDrawn]);

  const copyText = useCallback(() => {
    navigator.clipboard
      .writeText(`${buildAppShareText(t)} ${OFFICIAL_SITE_URL}`)
      .then(() => confirm('text'))
      .catch(() => {
        // Nothing to recover: the networks' buttons carry the words too.
      });
  }, [confirm, t]);

  const save = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !isDrawn) {
      return;
    }
    // A download link, as the score card saves: Chromium knows where this
    // user's downloads go and asks if they have said to ask.
    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = CARD_FILE_NAME;
    link.click();
  }, [isDrawn]);

  /**
   * A label and the word that says it worked, in one cell with the other
   * hidden, so the button keeps the wider one's width and nothing beside it
   * moves. The word stays for its own hold (`support-copied`), whose end
   * puts the label back.
   */
  const swap = (which: TCopied, label: string, done: string) => (
    <span className="support-share__swap">
      <span className={copied === which ? 'is-hidden' : undefined}>
        {label}
      </span>
      <span
        key={copied === which ? copySeq : undefined}
        className={copied === which ? 'support-method__confirmed' : 'is-hidden'}
        aria-hidden={copied !== which}
        onAnimationEnd={(event) => {
          if (isOwnAnimationEnd(event, 'support-copied')) {
            setCopied('');
          }
        }}
      >
        {done}
      </span>
    </span>
  );

  return createPortal(
    <div
      className="share-fluid-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <DialogFrame
        ref={surfaceRef}
        className="share-fluid"
        icon={<MenuIcon name="share" />}
        eyebrow={t('supportNote.shareWindow.eyebrow')}
        title={t('supportNote.shareOpen')}
        titleId="share-fluid-title"
        description={t('supportNote.shareWindow.description')}
        closeLabel={t('support.close')}
        onClose={onClose}
        rail={
          <div className="share-fluid__networks">
            {SHARE_NETWORKS.map((network) => (
              <button
                key={network.id}
                type="button"
                className="button small subtle"
                // Through the window handler the shell installs, which hands
                // the address to the real browser, as the score card's do.
                onClick={() =>
                  window.open(
                    getShareUrl(
                      network.id,
                      buildAppShareText(t, network.id),
                      OFFICIAL_SITE_URL,
                    ),
                    '_blank',
                  )
                }
                title={
                  carriesShareText(network.id)
                    ? undefined
                    : t('support.game.shareLinkOnly')
                }
              >
                {network.label}
              </button>
            ))}
          </div>
        }
        footer={
          <>
            <p className="dialog-frame__note">
              {t('supportNote.shareWindow.hint')}
            </p>
            <div className="dialog-frame__actions">
              <button
                type="button"
                className="button small subtle"
                onClick={save}
              >
                {t('support.game.shareSave')}
              </button>
              <button
                type="button"
                className="button small subtle"
                onClick={copyText}
              >
                {swap(
                  'text',
                  t('support.game.shareCopy'),
                  t('support.game.shareCopied'),
                )}
              </button>
              <button
                ref={copyCardRef}
                type="button"
                className="button small"
                onClick={copyCard}
              >
                {swap(
                  'card',
                  t('support.game.shareCopyCard'),
                  t('support.game.shareCardCopied'),
                )}
              </button>
            </div>
          </>
        }
      >
        {/* At whatever width the window gives it; the canvas keeps its own
            1200 x 630, so what is copied and saved is the full card. Hidden
            from assistive technology: what it says is the app's own line,
            which the window around it already reads out. */}
        <canvas ref={canvasRef} className="share-fluid__canvas" aria-hidden />
        <p className="share-fluid__note">{t('supportNote.shareWindow.note')}</p>
      </DialogFrame>
    </div>,
    document.body,
  );
}
