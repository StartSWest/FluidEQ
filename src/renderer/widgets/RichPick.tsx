/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  Fragment,
  ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useTranslation } from '../utils/I18nContext';
import { searchMatcher } from '../../common/searchText';
import Glyph from '../community/Glyph';
import Chevron from '../icons/Chevron';
import MenuIcon from '../icons/MenuIcon';
import AnchoredMenu, { isInsideAnchoredMenu } from './AnchoredMenu';
import '../styles/RichPick.scss';

/** One row: what it is called, what it does, and what it looks like. */
export interface IRichPickEntry {
  id: string;
  name: string;
  /** The line under the name. Searched as well as shown. */
  hint: string;
  /**
   * Which heading it files under. The empty string files under none, which is
   * how an entry that belongs above the list — "None", "Default" — gets there
   * without a section of its own.
   */
  group: string;
  icon: ReactNode;
  /**
   * Why the row is there to be seen but not chosen yet — shown as its title,
   * with a lock at the row's end. Still picked: the caller answers a locked
   * pick with whatever unlocks it, rather than the row doing nothing.
   */
  locked?: string;
  /** Something the row says about itself at its end: a state, never an action. */
  trailing?: ReactNode;
}

interface IRichPickProps {
  entries: readonly IRichPickEntry[];
  /** The heading for a group key, or `''` for a group that gets no heading. */
  groupLabel: (group: string) => string;
  /**
   * Each heading also says how many rows it heads, counted from what the list
   * shows: a search counts only what still matches, so the number is never one
   * the reader cannot find under it.
   */
  countGroups?: boolean;
  activeId: string;
  onPick: (id: string) => void;
  /** What the trigger says when `activeId` matches nothing. */
  placeholder: string;
  triggerAriaLabel: string;
  triggerTitle: string;
  /** Shown when nothing is chosen, since there is no entry to take one from. */
  placeholderIcon: ReactNode;
  disabled?: boolean;
  /** Extra classes on the root, for a caller with styling of its own. */
  className?: string;
  /** Scope a caller's sizing to this portalled menu only. */
  menuClassName?: string;
  menuMaxHeight?: number;
  /** Extra classes on the trigger — a bypassed state, for instance. */
  triggerClassName?: string;
  /** Rendered inside the trigger's label, after the name. */
  triggerExtra?: ReactNode;
  /** Rendered in the root under the trigger, for a caller's own messages. */
  children?: ReactNode;
  /**
   * Actions under the list — "New project…" rather than another project.
   * Handed the menu's own close, so an action can shut it before it opens a
   * dialog of its own. They stay at the foot of the menu while the list
   * scrolls above them.
   */
  renderFooter?: (close: () => void) => ReactNode;
  /**
   * A star at the end of every row, for a caller that keeps favourites: which
   * rows wear it lit, and what a press does. The caller does the rest — files
   * its favourites first, under a heading of their own — because the order of
   * the entries is the caller's, and the arrows beside the pill walk it too.
   */
  favourites?: IRichPickFavourites;
  /**
   * A column beside the list about the row being pointed at — the chosen one
   * until the pointer or the arrows reach another — handed the menu's own
   * close, as `renderFooter` is, for an action that opens something of its
   * own. The genre notes are what it was made for (`GenreNotesPreview`): a
   * preset is valued before it is picked, or never.
   *
   * The caller answers for every row, including one it has nothing to say
   * about, so the column keeps its place instead of the menu changing width
   * under the pointer.
   */
  renderPreview?: (id: string | undefined, close: () => void) => ReactNode;
  /**
   * Where the list stands as it opens: on the chosen row, or at its top for
   * a list whose first rows are the ones most wanted (the Studio's, which
   * leads with the projects being worked on).
   */
  opensAt?: 'chosen' | 'top';
  /** Told each time the menu opens, for a caller that refreshes its rows. */
  onOpen?: () => void;
  /**
   * The menu's own frame, for a caller whose menu is more than a menu - the
   * Studio's projects, a window its reader sizes (`ResizableMenu`). Handed
   * what `AnchoredMenu` would have been; the default is `AnchoredMenu`.
   */
  renderMenu?: (menu: IRichPickMenu) => ReactNode;
}

/** What frames the open menu: where it hangs, and what it holds. */
export interface IRichPickMenu {
  anchor: HTMLElement | null;
  isOpen: boolean;
  className: string;
  maxHeight: number | undefined;
  children: ReactNode;
}

export interface IRichPickFavourites {
  ids: readonly string[];
  onToggle: (id: string) => void;
  addLabel: string;
  removeLabel: string;
  /**
   * The mark at the row's end: the star for favourites, the pin where rows
   * are pinned to the top (the Studio's projects). The same toggle either way.
   */
  icon?: 'star' | 'pin';
  /**
   * Rows that take no star, drawn as plain full-width rows — a "None", which
   * is the absence of a choice rather than one worth keeping.
   */
  exclude?: readonly string[];
}

/**
 * Up and down walk an open menu, through the search, every row it left and
 * then the caller's actions, and wrap at either end.
 *
 * Tab reaches the same places, but "New project" past forty rows is forty
 * presses away; and in the field the arrows would only move the caret.
 */
const walkMenu = (event: KeyboardEvent, menu: Element) => {
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') {
    return;
  }
  const stops = Array.from(
    menu.querySelectorAll<HTMLElement>(
      '.rich-pick__search input, .rich-pick__item, .rich-pick__footer button:not(:disabled)',
    ),
  );
  if (stops.length === 0) {
    return;
  }
  event.preventDefault();
  const at = stops.findIndex((stop) => stop === document.activeElement);
  const down = event.key === 'ArrowDown';
  const from = at === -1 && !down ? 0 : at;
  const next = stops[(from + (down ? 1 : -1) + stops.length) % stops.length];
  // Nearest, not the centre `focus()` scrolls to: stepping a row past the edge
  // should move the list by a row, not jump it by half its height. The heading
  // over the first row of a group comes into view with it, or arriving at the
  // top of the list left "Your projects" scrolled away.
  next.focus({ preventScroll: true });
  // jsdom has no scrollIntoView, and the tests that open this menu are not
  // about scrolling.
  if (typeof next.scrollIntoView !== 'function') {
    return;
  }
  // A row with a star is the item and the star in a holder of their own.
  const heading = (next.closest('.rich-pick__row') ?? next)
    .previousElementSibling;
  if (heading?.classList.contains('rich-pick__group')) {
    heading.scrollIntoView({ block: 'nearest' });
  }
  next.scrollIntoView({ block: 'nearest' });
};

/**
 * A pill that names what is chosen, over a searchable list of what else there
 * is.
 *
 * Written for the voicing quick pick and now worn by the DSP preset picker as
 * well, which is the whole point of it being here: the two lists have nothing
 * in common except that both are long, both need a line saying what each entry
 * does, and both are used the same way — open, look, choose, listen. Keeping
 * them as one component is what stops them drifting into two similar menus that
 * behave differently, which is what they were.
 *
 * What an entry MEANS stays with the caller. This renders names and hints and
 * reports an id; applying it is the caller's, because applying a preset to the
 * DSP rack and applying a voicing to the APO config have nothing to share.
 */
const RichPick = ({
  entries,
  groupLabel,
  countGroups,
  activeId,
  onPick,
  placeholder,
  triggerAriaLabel,
  triggerTitle,
  placeholderIcon,
  disabled,
  className,
  menuClassName,
  menuMaxHeight,
  triggerClassName,
  triggerExtra,
  children,
  renderFooter,
  favourites,
  renderPreview,
  opensAt = 'chosen',
  onOpen,
  renderMenu = (menu) => (
    <AnchoredMenu
      anchor={menu.anchor}
      isOpen={menu.isOpen}
      className={menu.className}
      maxHeight={menu.maxHeight}
    >
      {menu.children}
    </AnchoredMenu>
  ),
}: IRichPickProps) => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  // The row the preview describes: the chosen one on opening, then whichever
  // the pointer or the arrows last reached.
  const [previewId, setPreviewId] = useState<string>();
  // A DSP source change can disable the trigger while its portaled menu is
  // open. The menu must stop accepting selections in that same render.
  if (disabled && isOpen) {
    setIsOpen(false);
  }
  const [query, setQuery] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const activeRef = useRef<HTMLButtonElement>(null);

  /**
   * What the trigger names, which the empty id is deliberately never.
   *
   * Both callers use `''` for "nothing applied" — no voicing, or a hand-made
   * curve that is nobody's preset — and both want the pill to say that in
   * their own words rather than name a row. Voicing has a "None" row too, and
   * it stays pickable; it just is not something the pill reports, because a
   * pill lit up reading "None" claims a voicing is applied.
   */
  const active = activeId
    ? entries.find((entry) => entry.id === activeId)
    : undefined;

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }
    const close = (event: Event) => {
      // The menu is portalled out of the panel that clips, so it is no longer
      // inside the trigger and has to be asked about separately.
      if (
        !rootRef.current?.contains(event.target as Node) &&
        !isInsideAnchoredMenu(event.target)
      ) {
        setIsOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        // The menu unmounts with the caret inside it, which leaves focus on
        // the body and the next Tab starting from the top of the window.
        if (isInsideAnchoredMenu(document.activeElement)) {
          triggerRef.current?.focus();
        }
        setIsOpen(false);
        return;
      }
      // Only while focus is inside this menu: the arrows belong to whatever
      // else has focus, a slider or a number field, the rest of the time.
      const menu = searchRef.current?.closest('[data-anchored-menu]');
      if (menu?.contains(document.activeElement)) {
        walkMenu(event, menu);
      }
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', onKey);
    };
  }, [isOpen]);

  /**
   * Opening starts a fresh search, at the entry that is already chosen.
   *
   * Both halves matter. A menu that reopens still filtered hides the entry you
   * came back for, and the filter is at the top of a list you may have scrolled
   * — so the list looks short rather than filtered. And with forty-six entries
   * the chosen one is usually off screen, which made the menu open looking like
   * nothing was selected at all.
   */
  useEffect(() => {
    if (!isOpen) {
      setQuery('');
    }
  }, [isOpen]);

  /**
   * The other half — the caret in the search and the chosen row in view — is
   * done when the list arrives, not when `isOpen` changes.
   *
   * AnchoredMenu draws nothing until it has placed the menu, which it does in
   * a layout effect of its own, so on the render that opens it neither the
   * field nor the row exists yet. An effect on `isOpen` ran against empty
   * refs: the field never took the caret, typing straight after opening went
   * nowhere, and the keyboard could not get into the menu at all. React
   * attaches this ref after the search row before the list and after every
   * row inside it, so both are there by then. Stable, so it runs once per
   * opening rather than on every render.
   */
  const arrive = useCallback(
    (list: HTMLDivElement | null) => {
      if (!list) {
        return;
      }
      // jsdom implements neither, and the tests that open this menu are not
      // about either one.
      if (
        opensAt === 'chosen' &&
        typeof activeRef.current?.scrollIntoView === 'function'
      ) {
        activeRef.current.scrollIntoView({ block: 'center' });
      }
      searchRef.current?.focus();
    },
    [opensAt],
  );

  const matches = useMemo(() => {
    if (!query.trim()) {
      return entries;
    }
    // The group heading counts as part of every entry under it, so typing
    // "genre" brings back the genres — the heading is on screen next to the
    // names and reads as something you can search for.
    const matchesQuery = searchMatcher(query);
    return entries.filter((entry) =>
      matchesQuery(
        `${entry.name} ${entry.hint} ${entry.id} ${groupLabel(entry.group)}`,
      ),
    );
  }, [entries, groupLabel, query]);

  const groupSizes = useMemo(() => {
    const sizes = new Map<string, number>();
    if (countGroups) {
      matches.forEach((entry) => {
        sizes.set(entry.group, (sizes.get(entry.group) ?? 0) + 1);
      });
    }
    return sizes;
  }, [countGroups, matches]);

  const pick = (id: string) => {
    setIsOpen(false);
    onPick(id);
  };

  // The search, the list and the actions: the whole menu, or its first column
  // when there is a preview beside it.
  const menuBody = (
    <>
      <div className="rich-pick__search">
        <svg viewBox="0 0 16 16" aria-hidden>
          <circle cx="7" cy="7" r="4.5" />
          <path d="M10.5 10.5L14 14" />
        </svg>
        <input
          ref={searchRef}
          type="text"
          value={query}
          placeholder={t('common.search')}
          aria-label={t('common.search')}
          onChange={(event) => setQuery(event.target.value)}
          // Enter picks the only thing left, which is how a search that has
          // narrowed to one entry is expected to end. Without it the last
          // step of every search was reaching for the mouse.
          onKeyDown={(event) => {
            if (event.key === 'Enter' && matches.length === 1) {
              pick(matches[0].id);
            }
          }}
        />
        {query.length > 0 && (
          <button
            type="button"
            className="menu-search__clear"
            aria-label={t('common.clearSearch')}
            title={t('common.clearSearch')}
            // Pressing a button focuses it, and this one unmounts on the
            // very next render, so without this the caret would land on
            // the body and the next keystroke would go nowhere.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              setQuery('');
              searchRef.current?.focus();
            }}
          >
            <svg viewBox="0 0 12 12" aria-hidden="true" focusable="false">
              <path d="M3 3l6 6M9 3l-6 6" />
            </svg>
          </button>
        )}
      </div>

      {/* The only part that scrolls. The search above and the actions below
          stay where they are, so neither has to be scrolled back to — which
          with forty projects was most of the way down a list to reach "New
          project…". Marked so AnchoredMenu can still measure how tall the
          menu wants to be, which the menu itself no longer overflows to
          report. */}
      <div className="rich-pick__list" ref={arrive} data-anchored-menu-scroll>
        {matches.length === 0 && (
          <p className="rich-pick__empty">{t('common.noMatches')}</p>
        )}

        {matches.map((entry, index) => {
          const heading = groupLabel(entry.group);
          const item = (
            <button
              ref={entry.id === activeId ? activeRef : undefined}
              type="button"
              role="menuitemradio"
              aria-checked={entry.id === activeId}
              className={`rich-pick__item${
                entry.id === activeId ? ' is-active' : ''
              }${entry.locked ? ' is-locked' : ''}${
                entry.trailing ? ' has-trailing' : ''
              }`}
              title={entry.locked}
              onClick={() => pick(entry.id)}
              onPointerEnter={
                renderPreview ? () => setPreviewId(entry.id) : undefined
              }
              onFocus={renderPreview ? () => setPreviewId(entry.id) : undefined}
            >
              {entry.icon}
              <span>
                <strong>{entry.name}</strong>
                <small>{entry.hint}</small>
              </span>
              {entry.trailing}
              {entry.locked && (
                <Glyph name="lock" className="rich-pick__item-lock" />
              )}
            </button>
          );
          const isFavourite = favourites?.ids.includes(entry.id) === true;
          return (
            <Fragment key={entry.id}>
              {/* A heading at each change of group, rather than a fixed set
                  of sections, so adding an entry to any of them cannot leave
                  it filed under the wrong header — and so a filtered list
                  shows headings only for the groups that still have
                  something in them. */}
              {heading && entry.group !== matches[index - 1]?.group && (
                <span className="rich-pick__group" role="presentation">
                  {heading}
                  {countGroups && (
                    <span className="rich-pick__group-count">
                      {groupSizes.get(entry.group)}
                    </span>
                  )}
                </span>
              )}
              {favourites && !favourites.exclude?.includes(entry.id) ? (
                // Beside the row, never inside it: a button cannot hold a
                // button, and a press on the star must not choose the row.
                // The menu stays open — starring is a thing done to several
                // rows in one visit.
                <div className="rich-pick__row">
                  {item}
                  <button
                    type="button"
                    className={`rich-pick__star${isFavourite ? ' is-on' : ''}${
                      favourites.icon === 'pin' ? ' is-pin' : ''
                    }`}
                    aria-pressed={isFavourite}
                    aria-label={`${
                      isFavourite ? favourites.removeLabel : favourites.addLabel
                    }: ${entry.name}`}
                    title={
                      isFavourite ? favourites.removeLabel : favourites.addLabel
                    }
                    onClick={() => favourites.onToggle(entry.id)}
                  >
                    <MenuIcon name={favourites.icon ?? 'star'} />
                  </button>
                </div>
              ) : (
                item
              )}
            </Fragment>
          );
        })}
      </div>

      {renderFooter && (
        <div className="rich-pick__footer">
          {renderFooter(() => setIsOpen(false))}
        </div>
      )}
    </>
  );

  return (
    <div
      className={`rich-pick${className ? ` ${className}` : ''}`}
      ref={rootRef}
    >
      <button
        ref={triggerRef}
        type="button"
        className={`rich-pick__trigger${active ? ' is-active' : ''}${
          triggerClassName ? ` ${triggerClassName}` : ''
        }`}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={triggerAriaLabel}
        title={triggerTitle}
        disabled={disabled}
        onClick={() => {
          // Opening, the preview starts at the chosen row.
          if (!isOpen) {
            setPreviewId(activeId || undefined);
            onOpen?.();
          }
          setIsOpen(!isOpen);
        }}
      >
        {active ? active.icon : placeholderIcon}
        <span className="rich-pick__label">
          {active ? active.name : placeholder}
          {triggerExtra}
        </span>
        {/* It opens a menu, and nothing on it said so — it read as a button
            that does something, in a row of buttons that do. The same chevron
            the mode picker carries, turning over when it is open. */}
        <Chevron className="rich-pick__caret" />
      </button>

      {children}

      {/* Out of the panel, because the panel clips — see AnchoredMenu. This one
          is as tall as the list, so near the bottom of a scrolled editor it was
          losing its last entries entirely. */}
      {renderMenu({
        anchor: rootRef.current,
        isOpen,
        className: `rich-pick__menu${renderPreview ? ' has-preview' : ''}${
          menuClassName ? ` ${menuClassName}` : ''
        }`,
        maxHeight: menuMaxHeight,
        children: renderPreview ? (
          // The list keeps its own column and its width, so a picker with a
          // preview reads the same as one without, and the column beside it
          // scrolls on its own when a short window cuts it.
          <>
            <div className="rich-pick__main">{menuBody}</div>
            <aside className="rich-pick__preview">
              {renderPreview(previewId, () => setIsOpen(false))}
            </aside>
          </>
        ) : (
          menuBody
        ),
      })}
    </div>
  );
};

export default RichPick;
