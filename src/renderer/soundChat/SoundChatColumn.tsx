/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type AnimationEvent,
} from 'react';
import { createPortal } from 'react-dom';
import ColumnResizer from '../components/ColumnResizer';
import useColumnWidth from '../studio/useColumnWidth';
import { useTranslation } from '../utils/I18nContext';
import useExitAnimation from '../utils/useExitAnimation';
import {
  holdSoundPaneForSoundChat,
  releaseSoundPaneFromSoundChat,
} from '../utils/soundPane';
import Glyph from '../community/Glyph';
import SmartEqPane from './SmartEqPane';
import SoundChat from './SoundChat';
import { SoundDraftLine } from './SoundChatParts';
import { closeSoundChat, useSoundChat } from './soundChatStore';
import { setSmartMode, useSmartEq } from './smartEqStore';

/** The least the chat is dragged to: the Studio chat's own. */
const CHAT_MIN = 320;
/** The least the page keeps beside it, with the hairline between. */
const PAGE_MIN = 560;

/** What the centre column is told of the pane: where it stands, how wide. */
const PLACE = [
  '--sound-chat-left',
  '--sound-chat-top',
  '--sound-chat-bottom',
  '--sound-chat-width-now',
  '--sound-chat-room',
] as const;

/**
 * Where the pane stands in the centre column, written onto that column from
 * the room its page keeps for it: on the DSP page under the chain's bar and
 * down to the graph's foot, beside the page AND the graph under it; on the
 * Library from its card's top, past Up next. Followed through a
 * resize observer on both, so a window resize, a drag of the divider, the
 * bar growing a row or the page going out of view all land in the same
 * frame, and nothing here renders.
 *
 * `over` is the narrow card, where the pane takes the page's place alone
 * (the sheet says so on the room, `--sound-chat-over`) and the graph keeps
 * its width.
 */
/**
 * The width the graph under the page gives up to the pane beside it: from
 * the pane's left edge to the column's content box's right edge, the box
 * the graph's width is a share of. Counted from the column's outer edge it
 * was the column's own side padding wider, and the graph stopped 3px short
 * of the pane, a grey seam between the two halves of one card (Ivan,
 * 2026-12-16: "is that gray line to the right of the graph").
 */
export const soundChatRoom = (
  columnRight: number,
  columnPaddingRight: number,
  paneLeft: number,
): number => columnRight - columnPaddingRight - paneLeft;

const followRoom = (room: HTMLElement, column: HTMLElement) => {
  const place = () => {
    const at = room.getBoundingClientRect();
    const within = column.getBoundingClientRect();
    if (at.width === 0 || at.height === 0) {
      // The page is out of view: so is the pane.
      column.removeAttribute('data-sound-chat');
      return;
    }
    const isOver =
      getComputedStyle(room).getPropertyValue('--sound-chat-over').trim() ===
      '1';
    const px = (value: number) => `${Math.max(0, Math.round(value))}px`;
    // The card's foot: the graph's, which stands under the page and off the
    // column's own foot, or the page's where there is no graph.
    const graph = column
      .querySelector(':scope > .graph-wrapper')
      ?.getBoundingClientRect();
    const foot = graph && graph.height > 0 && !isOver ? graph : at;
    column.style.setProperty('--sound-chat-left', px(at.left - within.left));
    column.style.setProperty('--sound-chat-top', px(at.top - within.top));
    column.style.setProperty('--sound-chat-width-now', px(at.width));
    column.style.setProperty(
      '--sound-chat-bottom',
      px(within.bottom - foot.bottom),
    );
    column.style.setProperty(
      '--sound-chat-room',
      isOver
        ? '0px'
        : px(
            soundChatRoom(
              within.right,
              Number.parseFloat(getComputedStyle(column).paddingRight) || 0,
              at.left,
            ),
          ),
    );
    column.setAttribute('data-sound-chat', isOver ? 'over' : 'beside');
  };
  const observer = new ResizeObserver(place);
  observer.observe(room);
  observer.observe(column);
  place();
  return () => {
    observer.disconnect();
    column.removeAttribute('data-sound-chat');
    PLACE.forEach((property) => column.style.removeProperty(property));
  };
};

/**
 * Tune with AI's pane, beside the DSP page and the Library: a column of its
 * own with a divider to drag, as the Studio's chat stands beside its stage (Ivan,
 * 2026-12-09: "put the side chat in a separate pane like we do on studio
 * and when user opens it it auto hides the right pane ... and the chat pane
 * will have splitter to resize it same as studio").
 *
 * The page keeps a room for it in its own layout, which is what narrows the
 * page and takes the drag; the pane itself hangs from the centre column, so
 * it runs the column's whole height under the bar, past the graph that
 * stands under the page (the next day: "the chat needs to go full height").
 * Inside the page's grid it stopped where the page did, with the graph
 * running under it to the window's edge.
 *
 * On the Library since the day after ("I want the chat to show on lib too
 * while is tunning ... to the right of up next"): one pane, on whichever of
 * the two is in front, so its conversation goes with the listener.
 *
 * While it is up the sound panel is folded to its rail, and comes back as
 * the member left it when the pane closes or the page is left. Its width is
 * the member's drag, remembered apart from the Studio's.
 */
interface ISoundChatPaneProps {
  /** Leaving: the pane plays its way out (`sound-chat-out`, `SoundChat.scss`). */
  isClosing: boolean;
  paneRef: (element: HTMLElement | null) => void;
  onAnimationEnd: (event: AnimationEvent) => void;
}

function SoundChatPane({
  isClosing,
  paneRef,
  onAnimationEnd,
}: ISoundChatPaneProps) {
  const { t } = useTranslation();
  const { mode, run } = useSmartEq();
  const { kept } = useSoundChat();
  // Over Smart EQ as over the chat, for its Bring back: the draft's own keys
  // at the pane's foot have none. Once kept, that foot says so itself.
  const hasDraftLine = !run || kept?.kind === 'draft';
  const room = useRef<HTMLDivElement>(null);
  // The centre column the page stands in; null in a view that has no such
  // column, where the pane stays in its room; undefined until the room is on
  // the page and can be asked. The pane waits for the answer: drawn in the
  // room first, the whole chat mounted there and then again in the column.
  const [column, setColumn] = useState<HTMLElement | null>();
  const keepRoom = useCallback((element: HTMLDivElement | null) => {
    room.current = element;
    if (element) {
      setColumn(element.closest<HTMLElement>('.center-workspace'));
    }
  }, []);
  const { style, resizer } = useColumnWidth(room, {
    storageKey: 'fluideq.soundChat.width',
    property: '--sound-chat-width',
    least: CHAT_MIN,
    besideLeast: PAGE_MIN,
  });
  useEffect(() => {
    holdSoundPaneForSoundChat();
    return releaseSoundPaneFromSoundChat;
  }, []);
  useEffect(
    () =>
      room.current && column ? followRoom(room.current, column) : undefined,
    [column],
  );

  const pane = (
    <aside
      ref={paneRef}
      className={`sound-chat-column${isClosing ? ' is-closing' : ''}`}
      onAnimationEnd={onAnimationEnd}
    >
      <ColumnResizer
        ariaLabel={t('studioChat.resize')}
        valuePercent={resizer.valuePercent}
        onStart={resizer.onStart}
        onDrag={resizer.onDrag}
        onEnd={resizer.onEnd}
        onReset={resizer.onReset}
      />
      {/* Who tunes: FluidEQ by its own rules, or the member's assistant
          (Ivan, 2026-12-10: "either use claude or any external AI or use
          FluidEQ own smart EQ"). The chat is mounted only on its side, so
          main's chat is the sound chat only while it is the one in front. */}
      <div className="sound-chat__sides">
        <div
          className="segmented"
          role="group"
          aria-label={t('smartPreset.sides')}
        >
          {(['smart', 'ai'] as const).map((side) => (
            <button
              key={side}
              type="button"
              className={`segmented__option${mode === side ? ' is-selected' : ''}`}
              aria-pressed={mode === side}
              onClick={() => setSmartMode(side)}
            >
              {t(side === 'smart' ? 'smartPreset.title' : 'soundChat.title')}
            </button>
          ))}
        </div>
      </div>
      {mode === 'smart' ? (
        <section
          className="studio-chat sound-chat"
          aria-label={t('smartPreset.label')}
        >
          <header className="sound-chat__head">
            <span className="sound-chat__plan">{t('smartPreset.where')}</span>
            <button
              type="button"
              className="studio-chat__icon"
              title={t('engine.close')}
              aria-label={t('engine.close')}
              onClick={closeSoundChat}
            >
              <Glyph name="close" />
            </button>
          </header>
          {/* A draft left playing from before this window started has no
              run to show: the chat's own line keeps Keep and Bring back. */}
          {hasDraftLine && <SoundDraftLine />}
          <SmartEqPane />
        </section>
      ) : (
        <SoundChat />
      )}
    </aside>
  );
  return (
    <div ref={keepRoom} className="sound-chat-room" style={style}>
      {column ? createPortal(pane, column) : column === null && pane}
    </div>
  );
}

/**
 * The pane while it is up, and for as long as its way out takes once it is
 * put away (Ivan, 2026-12-17: "add some discreet animation to the pane open
 * and closing too"): it arrives and leaves with a short slide and fade,
 * and is unmounted by its own `animationend` (`useExitAnimation`), never a
 * timer. With reduced motion nothing plays and it goes at once.
 */
export default function SoundChatColumn({ isOpen }: { isOpen: boolean }) {
  const [pane, setPane] = useState<HTMLElement | null>(null);
  const exit = useExitAnimation(isOpen, 'sound-chat-out', pane);
  if (!exit.present) {
    return null;
  }
  return (
    <SoundChatPane
      isClosing={exit.closing}
      paneRef={setPane}
      onAnimationEnd={exit.onAnimationEnd}
    />
  );
}
