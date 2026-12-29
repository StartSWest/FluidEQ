/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import type { TranslationKey } from 'common/i18n';
import Glyph from '../community/Glyph';
import { TrialExitQuestion } from '../plus/PlusTrial';
import { dismissPlusTrial, usePlusTrial } from '../plus/plusTrialStore';
import { useTranslation } from '../utils/I18nContext';
import { isDressing } from './dressCase';
import DressFoot from './DressFoot';
import DressLooks, {
  subjectOf,
  type IDressLooks,
  type IDressSubject,
} from './dressLooks';
import DressShelves, { SHELF_NAME, WholeShelf } from './DressShelves';
import { useDressTint } from './dressTint';
import {
  leaveDress,
  showShelf,
  stayInDress,
  useDressView,
  type IDressView,
} from './dressView';
import PutOnOnceTheirs from './PutOnOnceTheirs';
import SubjectPicture from './SubjectPicture';
import useDressCase, { type IDressNow } from './useDressCase';
import useWornChoices from './useWornChoices';
import { endsOn, hourOf } from './weekClock';
import { themesOfWeek } from './weekThemes';
import { closeDressHere } from './windowNow';
import '../styles/FluidWallpapersPointers.scss';

/** What the panel says first, for whoever is looking (`dressCase.ts`). */
const SAID: Partial<
  Record<
    IDressNow['dressCase'],
    { title: TranslationKey; lead: TranslationKey }
  >
> = {
  offline: { title: 'dress.offline.title', lead: 'dress.offline.body' },
  // Where the week starts, so what it brings, and up to how many, is said.
  free: { title: 'dress.pitch.title', lead: 'subscription.trial.lead' },
  over: { title: 'dress.over.title', lead: 'dress.over.body' },
  kept: { title: 'dress.kept.title', lead: 'dress.kept.body' },
  left: { title: 'dress.left.title', lead: 'dress.left.body' },
  spent: { title: 'dress.plus.title', lead: 'dress.had.body' },
  plus: { title: 'dress.plus.title', lead: 'dress.plus.body' },
};

/** "Wearing Jukebox", when the window wears a theme that is on the shelves. */
const useWearing = ({ shelves }: IDressLooks): string | undefined => {
  const { theme } = useWornChoices();
  return shelves.theme.find(
    ({ item }) => item.kind === 'look' && item.id === theme,
  )?.name;
};

function Lead({
  now,
  looks,
  hadWindow,
}: {
  now: IDressNow;
  looks: IDressLooks;
  hadWindow: boolean;
}) {
  const { t, locale } = useTranslation();
  const wearing = useWearing(looks);
  const { dressCase, trial, daysLeft, kept } = now;
  let title = t('dress.pitch.title');
  let lead: ReactNode = t('dress.pitch.many');
  const said = SAID[dressCase];
  if (dressCase === 'week') {
    title =
      daysLeft >= (trial?.days ?? 0)
        ? t('subscription.trial.startedTitle')
        : t('dress.week.left', { count: daysLeft });
    lead = `${wearing ? `${t('dress.wearing', { name: wearing })} ` : ''}${t('dress.week.touch')}`;
  } else if (dressCase === 'last-days' && trial?.active) {
    const { endsAt } = trial.active;
    const time = hourOf(endsAt, locale);
    const day = endsOn(endsAt, now.now);
    title = t('dress.ending.title', { count: daysLeft });
    if (daysLeft <= 1) {
      title = t(
        day === 'today' ? 'dress.ending.today' : 'dress.ending.tomorrow',
        { time },
      );
    }
    lead = t('dress.ending.ask');
  } else if (dressCase === 'theirs') {
    title = t('subscription.sheet.done.title');
    lead = t(hadWindow ? 'dress.over.back' : 'subscription.sheet.done.body');
  } else if (dressCase === 'over' && !kept) {
    title = t('subscription.trial.endedTitle');
    lead = t('subscription.trial.endedBody');
  } else if (said) {
    title = t(said.title);
    lead = t(said.lead);
  }
  return (
    <div className="dress-said">
      <h4>{title}</h4>
      <p>{lead}</p>
    </div>
  );
}

/** What staying with Plus is, once they have had it. */
function Gains() {
  const { t } = useTranslation();
  const gains: TranslationKey[] = [
    'dress.gain.window',
    'dress.gain.looks',
    'dress.gain.scenes',
  ];
  return (
    <ul className="dress-gains">
      {gains.map((key) => (
        <li key={key}>
          <Glyph name="check" />
          <span>{t(key)}</span>
        </li>
      ))}
    </ul>
  );
}

const lookId = ({ item }: IDressSubject): string | undefined =>
  item.kind === 'look' ? item.id : undefined;

/** The themes they wore while it lasted: two rows, the last ones worn. */
function Worn({ subjects }: { subjects: readonly IDressSubject[] }) {
  const { t } = useTranslation();
  return (
    <section className="dress-shelf">
      <div className="dress-shelf__head">
        <h4>{t('dress.had.week')}</h4>
      </div>
      <ul className="dress-had">
        {subjects.map((subject) => (
          <li key={subject.store} title={subject.name}>
            <SubjectPicture subject={subject} />
            <span>{subject.name}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

const WORN_SHOWN = 6;

/** The body under what is said: what there is to see, or what they had. */
function Shown({
  now,
  looks,
  onView,
}: {
  now: IDressNow;
  looks: IDressLooks;
  onView: IDressSubject | undefined;
}) {
  const { t } = useTranslation();
  const { dressCase, account, kept } = now;
  const { theme: wornNow } = useWornChoices();
  const themes = looks.shelves.theme;
  const had = themesOfWeek(account);
  if (dressCase === 'over') {
    const worn = had
      .slice(-WORN_SHOWN)
      .map((id) => themes.find((each) => lookId(each) === id))
      .filter((each) => each !== undefined);
    return (
      <>
        <Gains />
        {worn.length > 1 && <Worn subjects={worn} />}
        {!kept && <DressShelves looks={looks} onView={onView} />}
      </>
    );
  }
  if (dressCase === 'last-days') {
    const untried = themes.filter((each) => {
      const id = lookId(each);
      return id !== undefined && id !== wornNow && !had.includes(id);
    });
    return (
      <>
        <Gains />
        <DressShelves
          looks={looks}
          onView={onView}
          themes={
            untried.length > 0
              ? { title: t('dress.untried'), subjects: untried }
              : undefined
          }
        />
      </>
    );
  }
  if (dressCase === 'kept' && kept) {
    const since = Date.parse(kept.outfit.endsAt);
    const fresh = themes.filter(
      ({ look }) => look?.plusFrom !== undefined && look.plusFrom > since,
    );
    return (
      <DressShelves
        looks={looks}
        onView={onView}
        themes={
          fresh.length > 0
            ? { title: t('dress.new'), subjects: fresh }
            : undefined
        }
      />
    );
  }
  return <DressShelves looks={looks} onView={onView} />;
}

/** The answer was no: what kept them from it, one press, if they care to say. */
function Leaving() {
  const { t } = useTranslation();
  const close = useCloseDress();
  return (
    <>
      <div className="dress-said">
        <h4>{t('dress.over.kept')}</h4>
      </div>
      <TrialExitQuestion answered={false} />
      <div className="dress-ways">
        <button
          type="button"
          className="button small subtle"
          onClick={stayInDress}
        >
          {t('dress.over.again')}
        </button>
        <button type="button" className="button small" onClick={close}>
          {t('dress.done')}
        </button>
      </div>
    </>
  );
}

/**
 * Closing it, which answers the question the week's end asked: put away here,
 * it does not open by itself again (`WeekOver.tsx`).
 */
function useCloseDress() {
  const trial = usePlusTrial();
  const isAsking = trial?.ended !== undefined;
  return useCallback(() => {
    closeDressHere();
    if (isAsking) {
      dismissPlusTrial('ended').catch(() => undefined);
    }
  }, [isAsking]);
}

function OpenPanel({
  view,
  looks,
  isShown,
}: {
  view: IDressView;
  looks: IDressLooks;
  isShown: boolean;
}) {
  const { t } = useTranslation();
  const now = useDressCase(looks);
  const tint = useDressTint();
  const { dressCase, kept } = now;
  // What was on view when the week was started, or the look bought: it goes on
  // the window the moment it is theirs, whatever the panel says by then.
  const [wanted, setWanted] = useState<IDressSubject>();
  const [hasFailed, setHasFailed] = useState(false);
  // The window kept is let go once it is back on, while this still says so.
  const [hadWindow] = useState(kept !== undefined);
  // The large view opens on their own window while it is kept, until a look is
  // chosen: nothing on the shelves is on view, nor to be bought alone.
  const isTheirs =
    (dressCase === 'over' || dressCase === 'kept') &&
    kept !== undefined &&
    view.item === undefined;
  const subject = isTheirs ? undefined : subjectOf(looks, view.item);
  const isWorn = isDressing(dressCase);
  const onWorn = useCallback(() => setWanted(undefined), []);
  // Large only for whoever is looking at it: in the week the window is it.
  const onView = isWorn || view.isAway ? undefined : subject;
  const isLeaving = view.isLeaving === true && dressCase === 'over';
  return (
    <section
      // Each part opens at its top, not where the last one was scrolled to.
      key={`${view.shelf ?? ''} ${dressCase}`}
      className={`dress-panel${tint ? ' has-tint' : ''}`}
      aria-label={t('dress.title')}
      inert={!isShown}
      style={tint ? ({ '--dress-tint': tint } as CSSProperties) : undefined}
    >
      <div className="dress-panel__scroll">
        {isLeaving && <Leaving />}
        {!isLeaving && view.shelf && (
          <WholeShelf shelf={view.shelf} looks={looks} onView={onView} />
        )}
        {!isLeaving && !view.shelf && (
          <>
            <Lead now={now} looks={looks} hadWindow={hadWindow} />
            <Shown now={now} looks={looks} onView={onView} />
          </>
        )}
      </div>
      {!isLeaving && (
        <div className="dress-foot">
          {hasFailed && (
            <p className="gallery-dialog__error" role="alert">
              {t('lookStore.page.fetchFailed')}
            </p>
          )}
          <DressFoot
            now={now}
            view={view}
            subject={subject}
            onWanted={setWanted}
          />
        </div>
      )}
      {wanted && (
        <PutOnOnceTheirs
          subject={wanted}
          onWorn={onWorn}
          onFailure={setHasFailed}
        />
      )}
    </section>
  );
}

/** The title and the way out, in the panel's own head beside its fold key. */
export function DressHead({ view }: { view: IDressView }) {
  const { t } = useTranslation();
  const trial = usePlusTrial();
  const close = useCloseDress();
  const titleRef = useRef<HTMLHeadingElement>(null);
  // The key that opened it is gone by now, and the focus with it: to the title,
  // from where Tab goes on into the panel. Never out of somebody's hands.
  useEffect(() => {
    if (document.activeElement === document.body) {
      titleRef.current?.focus({ preventScroll: true });
    }
  }, []);
  const title = t(view.shelf ? SHELF_NAME[view.shelf] : 'dress.title');
  // The question of the week's end is asked why once, on the way out.
  const asksWhy =
    trial?.ended !== undefined && !trial.ended.answered && !view.isLeaving;
  return (
    <div className="dress-head">
      {view.shelf && (
        <button
          type="button"
          className="dress-head__key"
          aria-label={t('dress.others')}
          title={t('dress.others')}
          onClick={() => showShelf(undefined)}
        >
          <Glyph name="chevron-left" />
        </button>
      )}
      <h3
        ref={titleRef}
        className="dress-head__title"
        title={title}
        tabIndex={-1}
      >
        {title}
      </h3>
      <button
        type="button"
        className="dress-head__key"
        aria-label={t('support.close')}
        title={t('support.close')}
        onClick={asksWhy ? leaveDress : close}
      >
        <Glyph name="close" />
      </button>
    </div>
  );
}

/**
 * "Dress your FluidEQ", in the sound panel (`dressView.ts`): over the panel's
 * own content, which stays mounted and awake under it.
 */
export default function DressPanel({ isShown }: { isShown: boolean }) {
  const view = useDressView();
  return view ? (
    <DressLooks>
      {(looks) => <OpenPanel view={view} looks={looks} isShown={isShown} />}
    </DressLooks>
  ) : null;
}
