/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useMemo, useRef, useState } from 'react';
import { AUTHOR_NAME, MAKER_SITE_URL } from 'common/branding';
import { LOCALES, type TranslationKey } from 'common/i18n';
import { getSupportMethods, SUPPORT_CONFIG } from 'common/support';
import { isAdBlockRevealChord } from 'common/videoAdBlock';
import makerPortrait from '../../../assets/support/maker.jpg';
import supportQrImage from '../../../assets/support-qr.png';
import DialogFrame from '../components/DialogFrame';
import { FLUIDEQ_BEGAN_AT } from '../components/featureTour/liveFor';
import MemoryTraceButton from '../components/MemoryTraceButton';
import QrCode from '../components/QrCode';
import { GITHUB_SPONSORS_URL } from '../components/SponsorLink';
import MenuIcon from '../icons/MenuIcon';
import {
  toggleAdBlockRevealed,
  useIsAdBlockRevealed,
} from '../utils/adBlockReveal';
import { useTranslation } from '../utils/I18nContext';
import useModalKeys from '../utils/useModalKeys';
import ShareFluidEq from './ShareFluidEq';
import '../styles/Support.scss';
import '../styles/SupportNote.scss';

/**
 * His history, oldest first, each step's two keys - written out, not built:
 * the dictionaries' check reads the keys in use from the source, and a key
 * spelled from a template read as one nothing used.
 */
const STORY: ReadonlyArray<{ when: TranslationKey; what: TranslationKey }> = [
  {
    when: 'supportNote.story.1.when',
    what: 'supportNote.story.1.what',
  },
  {
    when: 'supportNote.story.2.when',
    what: 'supportNote.story.2.what',
  },
  {
    when: 'supportNote.story.3.when',
    what: 'supportNote.story.3.what',
  },
  {
    when: 'supportNote.story.4.when',
    what: 'supportNote.story.4.what',
  },
  {
    when: 'supportNote.story.5.when',
    what: 'supportNote.story.5.what',
  },
  {
    when: 'supportNote.story.6.when',
    what: 'supportNote.story.6.what',
  },
  {
    when: 'supportNote.story.7.when',
    what: 'supportNote.story.7.what',
  },
];

const DAY_MS = 24 * 60 * 60 * 1000;

// Webpack substitutes NODE_ENV, so a release build drops the controls below.
const IS_DEV = process.env.NODE_ENV !== 'production';

interface ISupportNoteDialogProps {
  /** Already answered "I already support": thanked instead of asked. */
  hasContributed: boolean;
  /** Put away until next week: the ×, Escape, "Not yet". */
  onClose: () => void;
  /** "I already support FluidEQ", or "Done" after pressing Support. */
  onSupported: () => void;
  /** Development only: forgets the supporter flag. */
  onResetContribution: () => void;
}

/**
 * The maker's note asking for support (Ivan picked layout A, "Carta", on
 * 2026-12-08): his photo across the top of the rail with three facts at its
 * foot; on the right his words, why FluidEQ exists, his history, the ways to
 * support and a word to companies that could hire him. The foot asks the one
 * question - Support, the loud answer, or "I already support", the quiet one.
 *
 * Pressing Support opens the page in the browser and turns the note into a
 * thank-you that asks whether it went through, because the app cannot know.
 */
export default function SupportNoteDialog({
  hasContributed,
  onClose,
  onSupported,
  onResetContribution,
}: ISupportNoteDialogProps) {
  const { t, locale } = useTranslation();
  const surfaceRef = useRef<HTMLDivElement>(null);
  const supportRef = useRef<HTMLAnchorElement>(null);
  const [stage, setStage] = useState<'ask' | 'thanks'>('ask');
  useModalKeys(surfaceRef, supportRef, { busy: false, onCancel: onClose });
  // Only the development button reads this, so its label says which way it
  // is about to go. The chord itself says nothing at all.
  const isAdBlockShown = useIsAdBlockRevealed();

  // Ctrl+Shift+Alt+B, and only while this note is open: puts the ad
  // blocker's switch into the video tab's bar, or takes it away, silently -
  // a switch announced would stop being something somebody went looking for,
  // which is the whole reason it is not in the interface. Here because the
  // note is reachable from anywhere and the player is not: the answer lives
  // in a root-level flag the player reads when it mounts. It moved here with
  // the support window the note replaced.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isAdBlockRevealChord(event)) {
        event.preventDefault();
        toggleAdBlockRevealed();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  const hasCoffee = getSupportMethods().includes('coffee');
  // A build with no Buy Me a Coffee page (a fork) still has GitHub Sponsors.
  const supportUrl = hasCoffee ? SUPPORT_CONFIG.coffeeUrl : GITHUB_SPONSORS_URL;
  const languages = LOCALES.length;
  const facts = useMemo(() => {
    const number = new Intl.NumberFormat(locale);
    // Counted from the day the repository was created, read once as the
    // note opens: a figure typed into the strings would be wrong next week.
    const days = Math.max(
      0,
      Math.floor((Date.now() - FLUIDEQ_BEGAN_AT) / DAY_MS),
    );
    return [
      { value: '28+', label: t('supportNote.fact.years') },
      { value: number.format(days), label: t('supportNote.fact.days') },
      {
        value: number.format(languages),
        label: t('supportNote.fact.languages'),
      },
    ];
  }, [locale, languages, t]);

  const signature = (
    <p className="support-note__sign">
      <img src={makerPortrait} alt="" width={30} height={30} />
      <span>{AUTHOR_NAME}</span>
    </p>
  );

  return (
    <div
      className="support-note-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <DialogFrame
        ref={surfaceRef}
        className="support-note"
        icon={<MenuIcon name="support" />}
        eyebrow={t('supportNote.eyebrow')}
        title={t('supportNote.title')}
        titleId="support-note-title"
        description={t('supportNote.from', { author: AUTHOR_NAME })}
        cover={
          <img
            className="support-note__portrait"
            src={makerPortrait}
            alt={t('supportNote.portrait', { author: AUTHOR_NAME })}
          />
        }
        rail={
          <dl className="support-note__facts">
            {facts.map(({ value, label }) => (
              <div key={label}>
                <dt>{value}</dt>
                <dd>{label}</dd>
              </div>
            ))}
          </dl>
        }
        closeLabel={t('supportNote.later')}
        onClose={onClose}
        footer={
          <>
            {/* "Comes back once a week until you answer it" is not true of
                somebody who has answered: the note never comes by itself
                to a supporter, only when they open it. */}
            {!hasContributed && (
              <p className="dialog-frame__note">{t('supportNote.note')}</p>
            )}
            <div className="dialog-frame__actions">
              {stage === 'ask' ? (
                <>
                  {/* Somebody who already said they support FluidEQ, and
                      opened the note by hand, is thanked rather than asked
                      the same question again. */}
                  {hasContributed ? (
                    <p className="support-note__supported">
                      {t('support.pet.thanks')}
                    </p>
                  ) : (
                    <button
                      type="button"
                      className="button small subtle"
                      onClick={onSupported}
                    >
                      {t('supportNote.already')}
                    </button>
                  )}
                  <a
                    ref={supportRef}
                    className="button small support-dialog__action"
                    href={supportUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    onClick={() => setStage('thanks')}
                  >
                    <MenuIcon name="support" />
                    {t('supportNote.support')}
                  </a>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="button small subtle"
                    onClick={onClose}
                  >
                    {t('supportNote.thanks.notYet')}
                  </button>
                  <button
                    type="button"
                    className="button small"
                    onClick={onSupported}
                  >
                    {t('supportNote.thanks.done')}
                  </button>
                </>
              )}
            </div>
          </>
        }
      >
        {stage === 'thanks' ? (
          <section className="support-note__thanks" aria-live="polite">
            <h3>{t('supportNote.thanks.title')}</h3>
            <p>{t('supportNote.thanks.body')}</p>
            {signature}
          </section>
        ) : (
          <>
            <p className="support-note__pitch">{t('supportNote.pitch')}</p>
            <p className="support-note__why">{t('supportNote.why')}</p>
            {signature}

            <section className="dialog-frame__section support-note__section">
              <h3 className="dialog-frame__section-title">
                {t('supportNote.story')}
              </h3>
              <ol className="support-note__story">
                {STORY.map(({ when, what }) => (
                  <li key={when}>
                    <b>{t(when)}</b>
                    <span>{t(what, { languages })}</span>
                  </li>
                ))}
              </ol>
            </section>

            <section className="dialog-frame__section support-note__section">
              <h3 className="dialog-frame__section-title">
                {t('supportNote.ways')}
              </h3>
              <div className="support-note__ways">
                {/* The two codes stand at opposite edges, Buy Me a Coffee's
                    on the left of its card and GitHub's on the right of
                    its own, so a phone's camera never frames both and locks
                    onto the wrong one (Ivan, 2026-12-09: "iphone not
                    detecting it and goes to detect the top one").
                    `SupportNote.scss`, support-method--code-left. */}
                {hasCoffee && (
                  <div className="dialog-frame__group support-method support-method--qr support-method--code-left">
                    <div className="support-method__text">
                      <h4 className="support-method__label">
                        {t('support.coffee')}
                      </h4>
                      <p className="support-method__hint">
                        {t('support.coffee.hint')}
                      </p>
                      <a
                        className="button small subtle support-dialog__action"
                        href={SUPPORT_CONFIG.coffeeUrl}
                        target="_blank"
                        rel="noreferrer noopener"
                      >
                        {t('support.coffee')}
                        <MenuIcon name="external" />
                      </a>
                    </div>
                    {/* Buy Me a Coffee's own branded code, the one the
                        support window shows, so the same scan lands on the
                        same page. */}
                    <img
                      className="qr-code"
                      src={supportQrImage}
                      alt={t('support.qr.coffee')}
                      width={124}
                      height={124}
                    />
                  </div>
                )}
                <div className="dialog-frame__group support-method support-method--qr">
                  <div className="support-method__text">
                    <h4 className="support-method__label">
                      {t('support.github')}
                    </h4>
                    <p className="support-method__hint">
                      {t('supportNote.github.hint')}
                    </p>
                    <a
                      className="button small subtle support-dialog__action"
                      href={GITHUB_SPONSORS_URL}
                      target="_blank"
                      rel="noreferrer noopener"
                    >
                      {t('support.github')}
                      <MenuIcon name="external" />
                    </a>
                  </div>
                  <QrCode
                    value={GITHUB_SPONSORS_URL}
                    label={t('supportNote.qr.github')}
                    size={124}
                  />
                </div>
              </div>
            </section>

            <section className="dialog-frame__section support-note__section">
              <h3 className="dialog-frame__section-title">
                {t('supportNote.share')}
              </h3>
              <div className="support-note__share">
                <p>{t('supportNote.share.hint')}</p>
                <ShareFluidEq />
              </div>
            </section>

            <section className="dialog-frame__section support-note__section">
              <h3 className="dialog-frame__section-title">
                {t('supportNote.hire')}
              </h3>
              <p>{t('supportNote.hire.body')}</p>
              <a
                className="button small subtle support-dialog__action support-note__site"
                href={MAKER_SITE_URL}
                target="_blank"
                rel="noreferrer noopener"
              >
                {new URL(MAKER_SITE_URL).host}
                <MenuIcon name="external" />
              </a>
            </section>

            {/* A Mac keyboard cannot type Ctrl+Shift+Alt+B, so development
                gets a button for it, and the memory trace stays out of the
                crowded titlebar. Debug labels, deliberately untranslated. */}
            {IS_DEV && (
              <div className="support-dialog__dev-row">
                <button
                  type="button"
                  className="support-dialog__dev-reset"
                  title="Development build only — clears the contributed flag"
                  onClick={onResetContribution}
                >
                  dev: remove badge
                </button>
                <button
                  type="button"
                  className="support-dialog__dev-reset"
                  title="Development build only — shows or hides the ad blocker's switch in the Video tab. Same as Ctrl+Shift+Alt+B."
                  onClick={toggleAdBlockRevealed}
                >
                  {isAdBlockShown
                    ? 'dev: hide ad blocker switch'
                    : 'dev: show ad blocker switch'}
                </button>
                <MemoryTraceButton />
              </div>
            )}
          </>
        )}
      </DialogFrame>
    </div>
  );
}
