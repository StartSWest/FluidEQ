/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  useCallback,
  useEffect,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import Glyph from '../community/Glyph';
import { useTranslation } from '../utils/I18nContext';
import Curtain from './Curtain';
import type { TDressCase } from './dressCase';
import DressLooks, {
  shelfOfKind,
  subjectOf,
  type IDressLooks,
  type IDressSubject,
} from './dressLooks';
import { useDressTint } from './dressTint';
import {
  putAwayDressPicture,
  sameDressItem,
  showInDress,
  useDressView,
  type IDressView,
} from './dressView';
import StageGround, { SubjectGround, useSubjectSource } from './StageGround';
import SubjectPicture from './SubjectPicture';
import useDressCase from './useDressCase';
import { useUsualWindow } from './usualWindow';
import { useWindowNow } from './windowNow';

/** Brought and decoded before it is asked for, so an arrow finds it here. */
function Beside({ subject }: { subject: IDressSubject }) {
  const src = useSubjectSource(subject);
  useEffect(() => {
    if (src) {
      const picture = new Image();
      picture.src = src;
      picture.decode().catch(() => undefined);
    }
  }, [src]);
  return null;
}

interface ITurn {
  key: number;
  subject: IDressSubject;
  /** Where it stands on its shelf. */
  at: number;
  /** From the left: the one before. */
  isBack: boolean;
}

/**
 * One look coming over another, as the theme show does it in the window: a
 * slanted edge crosses, and both stand still. The one it came over stays under
 * it until the next, so nothing waits on the end of a movement that a window
 * without them never has.
 */
function Turns({
  subject,
  at,
  isBack,
}: {
  subject: IDressSubject;
  at: number;
  /** Which way an arrow asked; a press in the panel goes by where the two stand. */
  isBack: boolean | undefined;
}) {
  const [turns, setTurns] = useState<ITurn[]>([
    { key: 0, subject, at, isBack: false },
  ]);
  const last = turns[turns.length - 1];
  if (!sameDressItem(last.subject.item, subject.item)) {
    setTurns([
      last,
      { key: last.key + 1, subject, at, isBack: isBack ?? at < last.at },
    ]);
  }
  return turns.map((turn) => (
    <div
      key={turn.key}
      className={`dress-turn${turn.key === 0 ? ' is-first' : ''}${turn.isBack ? ' is-back' : ''}`}
      aria-hidden={turn !== last}
    >
      <div className="dress-turn__still">
        {/* The last as the Store lists it now, and not as it was when shown. */}
        <SubjectPicture
          subject={turn === last ? subject : turn.subject}
          isLarge
        />
      </div>
    </div>
  ));
}

/** Where a key is somebody else's: something being written, chosen or moved. */
const KEEPS_ITS_KEYS =
  'input, textarea, select, [contenteditable="true"], [role="slider"], [role="tab"], [role="radio"], [role="menu"], [role="listbox"], [role="tree"], [role="grid"]';

const isTheirs = (event: KeyboardEvent): boolean =>
  event.target instanceof Element &&
  event.target.closest(KEEPS_ITS_KEYS) !== null;

/** Left and Right turn it, and Escape puts it away, wherever the focus is. */
const useStageKeys = (step: ((by: 1 | -1) => void) | undefined) => {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      // A dialog over it answers its own keys.
      if (
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        document.querySelector('[aria-modal="true"]') !== null
      ) {
        return;
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        putAwayDressPicture();
      } else if (
        step &&
        (event.key === 'ArrowLeft' || event.key === 'ArrowRight') &&
        !isTheirs(event)
      ) {
        event.preventDefault();
        event.stopPropagation();
        step(event.key === 'ArrowLeft' ? -1 : 1);
      }
    };
    // Before the page's own, which move through songs with the same two.
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [step]);
};

/** The large view itself, over the page and the side pane. */
function Stage({
  title,
  kind,
  under,
  ground,
  arrows,
  children,
}: {
  title: string;
  kind?: string;
  under: string;
  ground: ReactNode;
  arrows?: { before: ReactNode; after: ReactNode };
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const tint = useDressTint();
  // On the body: the panel's own column holds a fixed box to itself, and this
  // stands over the page beside it.
  return createPortal(
    <section
      className="dress-stage"
      aria-label={title}
      style={tint ? ({ '--dress-tint': tint } as CSSProperties) : undefined}
    >
      <button
        type="button"
        className="dress-stage__veil"
        aria-label={t('dress.putAway')}
        tabIndex={-1}
        onClick={putAwayDressPicture}
      />
      {ground}
      <div className="dress-stage__room">
        <figure className="dress-stage__figure">
          <figcaption>
            <h3 aria-live="polite">{title}</h3>
            {kind && <span>{kind}</span>}
          </figcaption>
          {arrows?.before}
          <div className="dress-stage__shot">{children}</div>
          {arrows?.after}
          <p>{under}</p>
        </figure>
      </div>
    </section>,
    document.body,
  );
}

function Arrow({
  way,
  subject,
  onStep,
}: {
  way: 1 | -1;
  subject: IDressSubject;
  onStep: (by: 1 | -1) => void;
}) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      className="dress-stage__arrow"
      aria-label={t(way < 0 ? 'dress.previous' : 'dress.next', {
        name: subject.name,
      })}
      onClick={() => onStep(way)}
    >
      <Glyph name={way < 0 ? 'chevron-left' : 'chevron-right'} />
    </button>
  );
}

/** Any look or scene, with the one before and the one after it at its sides. */
function Browsing({ looks, view }: { looks: IDressLooks; view: IDressView }) {
  const { t } = useTranslation();
  const theirs = useWindowNow();
  const subject = subjectOf(looks, view.item);
  const shelf = subject ? looks.shelves[shelfOfKind(subject.kind)] : [];
  const at = subject ? shelf.indexOf(subject) : -1;
  const before = shelf[(at + shelf.length - 1) % shelf.length];
  const after = shelf[(at + 1) % shelf.length];
  const step = useCallback(
    (by: 1 | -1) => {
      const next = by < 0 ? before : after;
      if (next) {
        showInDress(next.item, by < 0);
      }
    },
    [before, after],
  );
  useStageKeys(shelf.length > 1 ? step : undefined);
  if (!subject) {
    return null;
  }
  const turns = <Turns subject={subject} at={at} isBack={view.isBack} />;
  const isWindow = subject.kind === 'theme';
  return (
    <Stage
      title={t('dress.preview', { name: subject.name })}
      kind={t(subject.kindKey)}
      under={t(isWindow && theirs ? 'dress.drag' : subject.what)}
      ground={<SubjectGround subject={subject} />}
      arrows={
        shelf.length > 1
          ? {
              before: <Arrow way={-1} subject={before} onStep={step} />,
              after: <Arrow way={1} subject={after} onStep={step} />,
            }
          : undefined
      }
    >
      {isWindow && theirs ? (
        <Curtain
          key="window"
          under={theirs.picture}
          underLabel={t('dress.now')}
          overLabel={t('dress.with', { name: subject.name })}
        >
          {turns}
        </Curtain>
      ) : (
        <div key={isWindow ? 'window' : 'piece'} className="dress-stage__alone">
          {turns}
        </div>
      )}
      {shelf.length > 1 && (
        <>
          <Beside subject={before} />
          <Beside subject={after} />
        </>
      )}
    </Stage>
  );
}

/** Their window as they dressed it, beside the one it stands over. */
function TheirTwo({
  under,
  underLabel,
  yours,
}: {
  under: string;
  underLabel: string;
  yours: string;
}) {
  const { t } = useTranslation();
  useStageKeys(undefined);
  return (
    <Stage
      title={t('dress.yourWindow')}
      under={t('dress.drag')}
      ground={<StageGround src={yours} tint="read" />}
    >
      <Curtain
        under={under}
        underLabel={underLabel}
        overLabel={t('dress.over.yours')}
      >
        <img
          className="worn-picture__whole is-window"
          src={yours}
          alt={t('dress.over.yours')}
          draggable={false}
        />
      </Curtain>
    </Stage>
  );
}

/** Whoever has something to be shown before they have it. */
const BROWSES: ReadonlySet<TDressCase> = new Set([
  'signed-out',
  'asking',
  'offline',
  'free',
  'over',
  'kept',
  'left',
  'spent',
  'plus',
]);

function OpenStage({ looks, view }: { looks: IDressLooks; view: IDressView }) {
  const { t } = useTranslation();
  const { dressCase, kept, account } = useDressCase(looks);
  const now = useWindowNow();
  const isLast = dressCase === 'last-days';
  const usual = useUsualWindow(isLast ? account : undefined);
  if (isLast) {
    return usual && now ? (
      <TheirTwo
        under={usual.picture}
        underLabel={t('dress.usual')}
        yours={now.picture}
      />
    ) : null;
  }
  const isTheirs = dressCase === 'over' || dressCase === 'kept';
  if (isTheirs && kept && now && !view.item) {
    return (
      <TheirTwo
        under={now.picture}
        underLabel={t('dress.over.now')}
        yours={kept.picture.picture}
      />
    );
  }
  return BROWSES.has(dressCase) ? <Browsing looks={looks} view={view} /> : null;
}

/**
 * THE LARGE VIEW BESIDE THE PANEL. It opens with it: their own window, and the
 * first theme coming across it (`Curtain.tsx`); an arrow at each side goes to
 * the next one and round again from the end (Ivan, 2026-12-26: "also add
 * arrows to change themes there in all cases").
 */
export default function DressStage() {
  const view = useDressView();
  if (!view || view.isAway) {
    return null;
  }
  return (
    <DressLooks>
      {(looks) => <OpenStage looks={looks} view={view} />}
    </DressLooks>
  );
}
