/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  createContext,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from 'react';
import type { IMenuPlaced, TMenuSide } from '../widgets/menuFrame';

/**
 * THE GRAPH'S BAR AND ITS TWO MENUS ARE ONE PANEL (Ivan, 2026-12-11: "make
 * this menu to actually animate, expand and show things below it centered",
 * then of the two corners where they met "fix that is a single ui", and of
 * Edit look "needs to be wide as the option bar"). The looks' gallery hung
 * from the credit's right end and Edit look from its button, windows beside
 * the bar they came from. Now the bar widens to the menu's width and the menu
 * unrolls out of it, centred, with no line where they meet.
 *
 * A menu says where it was drawn (`AnchoredMenu`'s `onPlace`) and the bar
 * follows it: how wide, and above or below. It in turn unrolls from the width
 * the bar had shut, so the sides of both travel together. Both menus may be
 * open at once, one on each side of the bar.
 */

type TSlot = 'gallery' | 'editor';

/** What a menu of the bar's takes (`AnchoredMenu`). */
export interface ILookBarMenu {
  /** The bar it hangs from, centred, in place of its button. */
  anchor: HTMLElement | null;
  onPlace: (placed: IMenuPlaced | undefined) => void;
  /** Its own classes and custom properties while it is one with the bar. */
  className: string;
  style: CSSProperties;
}

/** Over the bar's own edge, so no line is left between the two. */
export const LOOK_BAR_GAP = -1;

/**
 * WHICH MENU HOLDS THE BAR'S EDITOR SIDE: Edit look (a style's or a scene's)
 * and View unroll from the same side of the bar (Ivan, 2026-12-17: "this menu
 * to also come from the pane like edit look"), so one opening shuts the other
 * rather than both drawing there at once. A menu claims the side as it opens
 * and shuts itself when another one claims it.
 */
export type TLookBarEditor = 'style' | 'scene' | 'view';

let editorOwner: TLookBarEditor | undefined;
const editorListeners = new Set<() => void>();

export const claimLookBarEditor = (owner: TLookBarEditor) => {
  if (editorOwner === owner) {
    return;
  }
  editorOwner = owner;
  editorListeners.forEach((listener) => listener());
};

const subscribeEditor = (listener: () => void) => {
  editorListeners.add(listener);
  return () => {
    editorListeners.delete(listener);
  };
};

/** The menu that last claimed the editor side, if any has. */
export const useLookBarEditorOwner = () =>
  useSyncExternalStore(
    subscribeEditor,
    () => editorOwner,
    () => undefined,
  );

/** The keyframes a menu of the bar's leaves by (`GraphGallery.scss`). */
export const LOOK_BAR_EXIT = 'look-bar-fold';

interface IJoined {
  side: TMenuSide;
  width: number;
  /** The bar's width while it is open. */
  bar: number;
  /** Shut, and still folding back into the bar. */
  closing: boolean;
}

interface IBarState {
  joined: Readonly<Partial<Record<TSlot, IJoined>>>;
  /** The bar's width before anything opened, kept while it shuts. */
  shut: number;
}

const NOTHING: IBarState = { joined: {}, shut: 0 };

const isSame = (one: IJoined | undefined, other: IJoined) =>
  one !== undefined &&
  one.side === other.side &&
  one.width === other.width &&
  one.bar === other.bar &&
  one.closing === other.closing;

const menuOf = (
  slot: TSlot,
  other: TSlot,
  bar: HTMLElement | null,
  onPlace: ILookBarMenu['onPlace'],
  { joined, shut }: IBarState,
): ILookBarMenu => {
  const own = joined[slot];
  const isFlush = own !== undefined && own.bar === own.width;
  return {
    anchor: bar,
    onPlace,
    className: `look-bar-menu${isFlush ? ' look-bar-menu--flush' : ''}`,
    style: {
      // Out of a bar the other menu already holds wide, it only drops.
      '--look-bar-shut': joined[other] ? '100%' : `${shut}px`,
      '--look-bar-open': own ? `${own.bar}px` : '100%',
    } as CSSProperties,
  };
};

interface ILookBar {
  editor: ILookBarMenu;
  /** Where the gallery stands, while it is open. */
  gallery: IJoined | undefined;
}

const LookBarContext = createContext<ILookBar | undefined>(undefined);

export const LookBarProvider = LookBarContext.Provider;

/** The bar a control stands on, or nothing where it stands on none. */
export const useLookBar = (): ILookBar | undefined =>
  useContext(LookBarContext);

/** The bar's own end of it: its element, and what it wears while open. */
const useLookBarHost = () => {
  const [bar, setBar] = useState<HTMLElement | null>(null);
  const [state, setState] = useState<IBarState>(NOTHING);
  // Once it has grown, it follows a menu's grips at once: a bar still
  // easing to each new width would trail the hand.
  const [isSettled, setSettled] = useState(false);

  const place = useMemo(() => {
    const placeIn = (slot: TSlot) => (placed: IMenuPlaced | undefined) => {
      if (!placed || !bar) {
        setState((current) => {
          const { [slot]: gone, ...joined } = current.joined;
          return gone ? { ...current, joined } : current;
        });
        return;
      }
      const { width } = bar.getBoundingClientRect();
      const room = bar.parentElement?.clientWidth ?? 0;
      const next: IJoined = {
        side: placed.side,
        width: placed.width,
        bar: Math.min(placed.width, room),
        closing: placed.closing === true,
      };
      setState((current) => {
        if (isSame(current.joined[slot], next)) {
          return current;
        }
        const isShut = Object.keys(current.joined).length === 0;
        return {
          joined: { ...current.joined, [slot]: next },
          shut: isShut ? width : current.shut,
        };
      });
    };
    return { gallery: placeIn('gallery'), editor: placeIn('editor') };
  }, [bar]);

  const { gallery, editor } = state.joined;
  const isOpen = gallery !== undefined || editor !== undefined;
  if (!isOpen && isSettled) {
    setSettled(false);
  }

  const galleryMenu = useMemo(
    () => menuOf('gallery', 'editor', bar, place.gallery, state),
    [bar, place, state],
  );
  const lookBar = useMemo<ILookBar>(
    () => ({
      editor: menuOf('editor', 'gallery', bar, place.editor, state),
      gallery: state.joined.gallery,
    }),
    [bar, place, state],
  );

  const sides = [gallery?.side, editor?.side];
  // Every menu it holds folding back into it: the bar contracts with them,
  // at their pace, and keeps their face until they are gone - shutting, it
  // turned back to its glass at the press while the menu under it was still
  // folding (Ivan, 2026-12-11: "when it closes it glitches, make it contract
  // properly with no blinking").
  const staying = [gallery, editor].find((one) => one && !one.closing);
  const isClosing = isOpen && staying === undefined;
  const barClass = isOpen
    ? ` is-open${sides.includes('down') ? ' is-open--down' : ''}${
        sides.includes('up') ? ' is-open--up' : ''
      }${isClosing ? ' is-closing' : ''}${
        isSettled && !isClosing ? ' is-settled' : ''
      }`
    : '';
  const barStyle = isOpen
    ? ({
        '--look-bar-width': `${isClosing ? state.shut : staying?.width}px`,
      } as CSSProperties)
    : undefined;

  return {
    setBar,
    galleryMenu,
    lookBar,
    barClass,
    barStyle,
    isOpen,
    setSettled,
  };
};

export default useLookBarHost;
