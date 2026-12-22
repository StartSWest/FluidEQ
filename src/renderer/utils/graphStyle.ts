/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import { useSyncExternalStore } from 'react';
import {
  DEFAULT_GRAPH_LOOK,
  DEFAULT_GRAPH_LOOK_ID,
  GRAPH_FORM_LOOKS,
  GRAPH_LOOKS,
  GRAPH_PALETTES,
  GraphPalette,
  GraphStyle,
  getGraphLook,
  graphLookId,
  canonicalGraphStyle,
} from 'common/graphStyles';
import {
  ICustomLook,
  IResolvedLook,
  MAX_LOOK_COLOURS,
  isCustomLookId,
  resolveBuiltInLook,
  resolveCustomLook,
} from 'common/customLooks';
import type { LocaleCode } from 'common/i18n';
import { isMemberLookId } from 'common/memberScenes';
import type { IGalleryScene } from 'common/plusGallery';
import { isPremiumLookId, lockedLookId, packIdOfLook } from 'common/scenePacks';
import {
  getCustomLook,
  getCustomLooks,
  subscribeCustomLooks,
} from './customLooks';
import {
  getStoreGraphLook,
  getStoreGraphLooks,
  isStoreLookId,
  subscribeStoreGraphLooks,
} from './storeGraphLooks';
import { isLookStoreSettled } from '../store/lookStoreState';
import {
  getStyleEdits,
  resolveStandardLook,
  subscribeStyleEdits,
  type TStyleEdits,
} from './styleEdits';
import {
  getLockedMemberScenes,
  getUsableMemberScene,
  getUsableMemberScenes,
  isMemberSceneBlocked,
  isMemberSceneListingLoaded,
  listedLookOf,
  subscribeMemberScenes,
  withoutOfficialCopies,
  withoutStoodInFor,
  type IUsableMemberScene,
} from './memberScenes';
import {
  getAwayScenes,
  getLockedScenes,
  getUsableScene,
  getUsableScenes,
  isSceneBlocked,
  isScenePackListingLoaded,
  subscribeScenePacks,
  type IAwayScene,
  type IUsableScene,
} from './scenePacks';
import type { TDrawableScene } from '../graph/SceneCanvas';
import {
  getDrawnStyle,
  getDrawnStyles,
  onePerDrawing,
  type IDrawnStyle,
} from './drawnStyles';
import { isSceneRenderingAvailable } from '../graph/sceneHealth';
import { findGalleryScene } from '../plus/galleryStore';
import { forgetLooks, noteLookChange, takeLookToReturnTo } from './lookHistory';
import {
  getLookSorts,
  orderLooks,
  sceneOrderFacts,
  stepAlong,
  type ISceneOrderFacts,
  type TLookSort,
} from './lookOrder';
import { noteLookChosen } from './chosenGraphLook';
import { getWindowLocale } from './windowLocale';

import {
  lookFamilyOf,
  readStored,
  setGraphLookFamily,
  STORAGE_KEY,
  writeStored,
} from './graphStorage';
import { showGraphWave } from './graphViewSettings';

const listeners = new Set<() => void>();

/**
 * The palette each form was last shown in, from the toolbar toggle.
 *
 * The toggle used to be one setting for every form, so choosing Level for
 * the bridge repainted the bars in Level too the moment they came round.
 * A colouring suits a form, not a session: the choice is kept per form,
 * and a form nobody has chosen for takes `auto`, its own colouring.
 */
const PALETTE_BY_FORM_KEY = 'fluideq-graph-palette-by-form';

const isGraphPalette = (value: unknown): value is GraphPalette =>
  typeof value === 'string' &&
  GRAPH_PALETTES.some((palette) => palette === value);

const readPalettesByForm = (): Partial<Record<GraphStyle, GraphPalette>> => {
  const stored = readStored(PALETTE_BY_FORM_KEY);
  if (!stored) {
    return {};
  }
  try {
    const parsed: unknown = JSON.parse(stored);
    if (typeof parsed !== 'object' || parsed === null) {
      return {};
    }
    const map: Partial<Record<GraphStyle, GraphPalette>> = {};
    Object.entries(parsed).forEach(([style, palette]) => {
      if (isGraphPalette(palette)) {
        map[style as GraphStyle] = palette;
      }
    });
    return map;
  } catch {
    // A mangled entry is nobody's choice; every form falls back to auto.
    return {};
  }
};

let palettesByForm = readPalettesByForm();

/** The palette a form comes back in: what was chosen for it, else auto. */
export const getFormPalette = (style: GraphStyle): GraphPalette =>
  palettesByForm[style] ?? 'auto';

const rememberFormPalette = (style: GraphStyle, palette: GraphPalette) => {
  palettesByForm = { ...palettesByForm, [style]: palette };
  writeStored(PALETTE_BY_FORM_KEY, JSON.stringify(palettesByForm));
};

/**
 * What the picker points at.
 *
 * The id rather than the look itself, because a look is no longer always one of
 * a fixed list — a custom one can be edited or deleted while it is selected, and
 * an id survives that where a held object would go stale.
 */
let selectedId = DEFAULT_GRAPH_LOOK_ID;

/** A Plus look or a member's scene: drawn on the GPU, with no palette. */
const isSceneLookId = (id: string) => isPremiumLookId(id) || isMemberLookId(id);

const canonicalLookId = (id: string) => {
  // Every prefixed kind is kept as it is. This is the quiet one for the scene
  // prefixes: an unrecognised id falls through to `getGraphLook`, which answers
  // the default for anything it does not know — so without this line every
  // scene selection was silently rewritten to Fluid on the next launch and
  // nothing failed anywhere.
  if (isCustomLookId(id) || isSceneLookId(id) || isStoreLookId(id)) {
    return id;
  }
  const look = getGraphLook(id);
  return graphLookId(canonicalGraphStyle(look.style), look.palette);
};

/**
 * The tuning a scene selection carries for everything that reads a look's
 * numbers. Never drawn: a scene is only ever drawn as itself, and while it
 * cannot be the graph shows the scene's own state (`sceneTrouble.ts`), never
 * a standard look in its place (Ivan, 2026-11-14: "we cannot have fallbacks
 * ... code it so only the full scene can show, always").
 */
const SCENE_TUNING = resolveBuiltInLook(DEFAULT_GRAPH_LOOK);

/** A scene's row in the picker: the scene's own id and name. */
const resolveSceneRow = (
  scene: IUsableScene | IUsableMemberScene,
): IResolvedLook => ({
  ...SCENE_TUNING,
  id: scene.lookId,
  label: scene.names.en,
});

/**
 * The row of a graph style with its own drawing (`drawnStyles.ts`). Its
 * numbers are a scene's, there for what reads a look's and never drawn: the
 * style is only ever drawn as itself (`GraphTrace`). Its colours are its own,
 * for its small picture in the menus (`LookIcon`).
 */
export const resolveDrawnRow = (style: IDrawnStyle): IResolvedLook => ({
  ...SCENE_TUNING,
  id: style.lookId,
  label: style.name,
  palette: 'level',
  colours: style.pack.swatch.slice(0, MAX_LOOK_COLOURS),
  isCustom: true,
});
try {
  selectedId = canonicalLookId(
    window.localStorage.getItem(STORAGE_KEY) || selectedId,
  );
} catch {
  // Storage can be unavailable; the default is a perfectly good curve.
}

/**
 * The look being edited right now, which the chart draws instead of the
 * selection while the designer is open.
 *
 * This is the whole preview mechanism. Rather than build a second chart with a
 * second analyser to show what a tuning looks like, the real graph — which is
 * already drawing the real audio a few inches away — is asked to draw the draft.
 * So what the user is judging is the actual figure at actual size, and closing
 * the panel without saving simply drops this and the selection reappears.
 *
 * Never persisted: an unsaved draft that outlived a restart would be a look the
 * user cannot find in the picker and cannot get rid of.
 */
let draft: ICustomLook | null = null;

/** The member's own looks and the graph style packs they have, walked together. */
const getWearableLooks = (): readonly ICustomLook[] => [
  ...getCustomLooks(),
  ...getStoreGraphLooks(),
];

/** Whether the account has the graph style a `store-look:` id names, of either kind. */
const isStoreLookHere = (id: string): boolean =>
  getStoreGraphLook(id) !== undefined || getDrawnStyle(id) !== undefined;

/** What the selection draws, whatever the designer is showing over it. */
const computeSelected = (): IResolvedLook => {
  // A graph style pack is drawn as a look the member made is (`storeGraphLooks.ts`).
  const custom = getCustomLook(selectedId) ?? getStoreGraphLook(selectedId);
  if (custom) {
    return resolveCustomLook(custom);
  }
  // A scene selection is never drawn by the 2D canvas, playing or not: the
  // chart mounts the scene, or the scene's own state while it cannot play
  // (`useSelectedSceneLookId`). These numbers are only what a look's readers
  // ask for.
  if (isSceneLookId(selectedId)) {
    return SCENE_TUNING;
  }
  // `getGraphLook` answers with the first look for anything it does not know,
  // which is what a stale id from an older version or a deleted custom look
  // lands on.
  return resolveStandardLook(getGraphLook(selectedId));
};

const computeResolved = (): IResolvedLook =>
  draft ? resolveCustomLook(draft) : computeSelected();

/**
 * The resolved look, built once per change rather than per read.
 *
 * `useSyncExternalStore` compares snapshots by identity, so resolving inside
 * the getter would hand React a new object every time it looked and re-render
 * the chart forever.
 */
let resolved: IResolvedLook = computeResolved();
setGraphLookFamily(lookFamilyOf(selectedId));

const refresh = () => {
  // A style with its own drawing is known only once the account's packs are
  // here, and their coming always ends in this.
  const drawn = draft ? undefined : getDrawnStyle(selectedId);
  resolved = drawn ? resolveDrawnRow(drawn) : computeResolved();
  // Every change of selection comes through here, so the grid, the wave and
  // the rest follow the family of look now on the plot (`setGraphLookFamily`).
  setGraphLookFamily(lookFamilyOf(selectedId));
  listeners.forEach((listener) => listener());
};

const persistSelection = () => {
  try {
    window.localStorage.setItem(STORAGE_KEY, selectedId);
  } catch {
    // Not worth failing a choice over.
  }
};

/**
 * Put `next` on the graph. Every change of selection comes through here, so
 * the look it leaves is always the newest one played before
 * (`lookHistory.ts`), which is where a delete of `next` goes back to.
 */
const select = (next: string) => {
  noteLookChange(selectedId, next);
  selectedId = next;
  persistSelection();
  refresh();
};

/**
 * Every saved variation directly under the view it was made from.
 *
 * A look somebody tunes and saves is a version of one of these drawings, and
 * filed by its own name it ends up at the bottom of the list nowhere near the
 * thing it varies (Ivan, 2026-09-23: "I want to show all preset modifed for a
 * viz under it so tghey are grouped even if differnt name is same viz").
 *
 * THIS IS THE CYCLE ORDER TOO, which is the half that matters: the picker
 * lays the standard looks out in this order and the next and previous arrows
 * walk them in it (`getLookWalk`), so stepping past a view walks its own
 * variations before moving on rather than leaving them twenty presses away.
 *
 * A variation of a form that is no longer offered keeps its place at the end:
 * it still draws, and it has no root to sit under.
 */
const nestCustomLooks = (
  forms: readonly IResolvedLook[],
  custom: readonly IResolvedLook[],
): IResolvedLook[] => {
  const placed = new Set<string>();
  const nested = forms.flatMap((form) => {
    const mine = custom.filter((look) => look.style === form.style);
    mine.forEach((look) => placed.add(look.id));
    return [form, ...mine];
  });
  return [...nested, ...custom.filter((look) => !placed.has(look.id))];
};

/**
 * Every look that can be selected: the standard looks in their fixed order,
 * then the scenes as their listings came. What the arrows walk and in what
 * order is `getLookWalk`, which puts the scenes in the picker's order.
 *
 * Rebuilt per call rather than cached because it changes whenever a look is
 * saved or deleted, and the two things that ask for it — the picker and the
 * click-to-cycle — are both user actions rather than frames.
 *
 * The user's own looks are a parameter, defaulted to the store, because the two
 * callers reach them differently: the cycle reads the store as it stands, and
 * React has to pass what it subscribed to. Reading the store here in both cases
 * would leave the component's memo depending on a value it never mentions,
 * which is a stale list waiting to happen and a lint error besides.
 */
export const getSelectableLooks = (
  customLooks: readonly ICustomLook[] = getWearableLooks(),
  /**
   * Which palette to show the rows in, defaulted to the live one for the
   * same reason `customLooks` is — the two callers reach it differently.
   *
   * The cycle reads the store as it stands. React has to PASS it, and not
   * merely because of the memo lint: a memo whose body reads module state
   * it never mentions is a stale list waiting to happen, and this one went
   * stale the first time somebody pressed the palette toggle. Taking it as
   * an argument is what makes the dependency real rather than remembered.
   */
  palette: GraphPalette = getGraphPalette(),
  /**
   * The premium scenes that can actually run right now, for the same reason
   * the other two are parameters. Everything in this list draws; a scene that
   * cannot — no subscription, no GPU, a shader that failed here — is not in it,
   * so the auto-cycle can never land on a row that would show nothing.
   */
  scenes: readonly IUsableScene[] = getUsableScenes(),
  /** Scenes the member made, on the same terms: only ones that can draw. */
  memberScenes: readonly IUsableMemberScene[] = getUsableMemberScenes(),
  /**
   * FluidEQ's scenes off this computer, whose publisher's copies stay out
   * with them (`withoutOfficialCopies`).
   */
  away: readonly IAwayScene[] = getAwayScenes(),
  /** The listener's changes to the standard looks, for the same reason. */
  edits: TStyleEdits = getStyleEdits(),
  /** The account's graph styles that bring their own drawing. */
  drawn: readonly IDrawnStyle[] = [],
): IResolvedLook[] => {
  const selected = getGraphLook(selectedId).style;
  return [
    // One row per form, each in the palette last chosen for it — the
    // selected one in the palette that is on right now, which is the same
    // thing once the toggle has written it down. The palette is a toggle
    // rather than rows per palette, so the list is forty-odd entries rather
    // than two hundred — and the click-on-the-plot cycle walks forms rather
    // than repainting the same form five times before reaching the next.
    ...nestCustomLooks(
      GRAPH_FORM_LOOKS.map((form) =>
        resolveStandardLook(
          getGraphLook(
            graphLookId(
              form.style,
              form.style === selected ? palette : getFormPalette(form.style),
            ),
          ),
          edits,
        ),
      ),
      customLooks.map(resolveCustomLook),
    ),
    ...drawn.map(resolveDrawnRow),
    // A publisher's own copy of one of those is the same scene again, walked
    // once: as FluidEQ's, or as the copy when it was kept from the Studio.
    ...withoutStoodInFor(scenes, memberScenes).map(resolveSceneRow),
    ...withoutOfficialCopies(memberScenes, [...scenes, ...away]).map(
      resolveSceneRow,
    ),
  ];
};

/**
 * Which palette is on, read back out of the selection itself.
 *
 * Deliberately not stored separately. The saved id already carries both
 * halves — `bars-rainbow` is the bars form under the rainbow palette — so a
 * second stored value would be a second source of truth for something
 * already written down, with all the drift that invites and a migration to
 * write for nothing.
 *
 * A look the user built keeps whatever palette they gave it in the designer,
 * and the toggle does not reach into one.
 */
export const getGraphPalette = (): GraphPalette => {
  // A scene has no palette; the toggle is disabled for it, and `auto` keeps the
  // rows around it drawn the ordinary way.
  if (isSceneLookId(selectedId)) {
    return 'auto';
  }
  const custom = getCustomLook(selectedId) ?? getStoreGraphLook(selectedId);
  return custom ? custom.palette : getGraphLook(selectedId).palette;
};

/**
 * Repaint the selected form in another palette, and remember it for that
 * form: the next time it comes round, by picker or by cycle, it comes back
 * in this palette. The palette is part of the look's identity, so the
 * selection itself is just the form's other id.
 */
export const setGraphPalette = (palette: GraphPalette) => {
  if (
    getCustomLook(selectedId) ||
    isStoreLookId(selectedId) ||
    isSceneLookId(selectedId)
  ) {
    return;
  }
  const { style } = getGraphLook(selectedId);
  rememberFormPalette(style, palette);
  setGraphLook(graphLookId(style, palette));
};

export const getGraphLookId = () => selectedId;

/**
 * What is on the graph right now, with every setting already worked out.
 *
 * For the designer, which starts a new look from what is being looked at rather
 * than from the form's own defaults. Those are two different things the moment
 * anything has been tuned — and starting from the defaults meant opening the
 * panel visibly changed the drawing before a single control had been touched.
 */
export const getResolvedLook = (): IResolvedLook => resolved;

/**
 * A look the app may put on by itself, with nobody having pressed anything.
 *
 * FluidEQ's own forms and looks, the member's own scenes, and the Plus looks
 * FluidEQ publishes — all of them reviewed or theirs. NOT a scene somebody
 * else made: that is a stranger's program, and the difference between a
 * program you chose to watch and one that starts while you are not looking is
 * the whole of the difference. Installed scenes stay in the picker and on the
 * arrows, which are a press; only the unattended cycle skips them.
 */
const playsUnattended = (id: string) => {
  if (!isMemberLookId(id)) {
    return true;
  }
  return getUsableMemberScenes().some(
    (scene) => scene.lookId === id && scene.own,
  );
};

/** Everything the walk is made from, each as `getSelectableLooks` takes it. */
export interface ILookWalkSources {
  customLooks: readonly ICustomLook[];
  palette: GraphPalette;
  scenes: readonly IUsableScene[];
  memberScenes: readonly IUsableMemberScene[];
  /** FluidEQ's scenes off this computer; none where left out (tests). */
  away?: readonly IAwayScene[];
  /** The listener's changes to the standard looks; the store's if left out. */
  edits?: TStyleEdits;
  /** The graph styles with their own drawing; none where left out (tests). */
  drawn?: readonly IDrawnStyle[];
  /** The catalogue's order, from the picker's Sort menu (`lookOrder.ts`). */
  sort: TLookSort;
  /** The window's language: scenes go by their names in it. */
  locale: LocaleCode;
  /** The gallery's word on a scene, for the orders by date and by adds. */
  findInGallery: (lookId: string) => IGalleryScene | undefined;
}

/** The walk's sources as the stores hold them right now. */
const liveWalkSources = (): ILookWalkSources => ({
  customLooks: getWearableLooks(),
  palette: getGraphPalette(),
  scenes: getUsableScenes(),
  memberScenes: getUsableMemberScenes(),
  away: getAwayScenes(),
  drawn: onePerDrawing(getDrawnStyles(), selectedId),
  sort: getLookSorts().catalogue,
  locale: getWindowLocale(),
  findInGallery: findGalleryScene,
});

/**
 * Every look that can be put on, in the order the arrows walk them: the
 * picker's Everything as it shows, scenes in the chosen order and then the
 * standard looks (`orderLooks`, where the whole rule is written down).
 *
 * What is in it is `getSelectableLooks`; only the order is added here. The
 * pictures at the graph's edges pass what React subscribed to (`lookGallery`),
 * the step reads the stores as they stand.
 */
export const getLookWalk = (
  sources: ILookWalkSources = liveWalkSources(),
): IResolvedLook[] => {
  const looks = getSelectableLooks(
    sources.customLooks,
    sources.palette,
    sources.scenes,
    sources.memberScenes,
    sources.away ?? [],
    sources.edits,
    sources.drawn,
  );
  const sceneOf = new Map<string, IUsableScene | IUsableMemberScene>(
    [...sources.scenes, ...sources.memberScenes].map((scene) => [
      scene.lookId,
      scene,
    ]),
  );
  const styles: { look: IResolvedLook }[] = [];
  const scenes: (ISceneOrderFacts & { look: IResolvedLook })[] = [];
  looks.forEach((look) => {
    const scene = sceneOf.get(look.id);
    if (scene) {
      scenes.push({
        ...sceneOrderFacts(
          look.id,
          scene,
          sources.findInGallery(look.id),
          sources.locale,
        ),
        look,
      });
    } else {
      styles.push({ look });
    }
  });
  return orderLooks(styles, scenes, sources.sort, sources.locale).all.map(
    (entry) => entry.look,
  );
};

/**
 * The next look along from the selection, skipping any `allowed` refuses, or
 * undefined when nothing in the walk qualifies. Changes nothing: the step
 * below and the look prepared ahead of it (`scenePreload.ts`) both ask this,
 * so what is prepared is exactly what the step will put on.
 */
const nextLookId = (
  direction: 1 | -1,
  allowed: (id: string) => boolean,
): string | undefined =>
  stepAlong(
    getLookWalk().map((look) => look.id),
    // Found as the look the lists show for it: a publisher's own copy of one
    // of FluidEQ's scenes is that scene's row (`listedLookOf`). Found
    // nowhere, the walk used to start again from the first look.
    listedLookOf(selectedId, getUsableMemberScenes(), getUsableScenes()),
    direction,
    allowed,
  );

/** The selection moved one look along the walk above. */
const stepLook = (direction: 1 | -1, allowed: (id: string) => boolean) => {
  const next = nextLookId(direction, allowed);
  if (next === undefined) {
    return;
  }
  select(next);
};

/**
 * The cycle the app runs on its own, every so often, with nobody watching
 * (`graphAutoCycle.ts`). It passes over scenes other people made; the arrows
 * and the picker do not, because those are somebody choosing.
 */
export const cycleGraphLookUnattended = (direction: 1 | -1 = 1) =>
  stepLook(direction, playsUnattended);

/**
 * The look `cycleGraphLookUnattended` would put on next, without putting it
 * on: what Auto prepares while the current look plays (`scenePreload.ts`).
 */
export const peekGraphLookUnattended = (
  direction: 1 | -1 = 1,
): string | undefined => nextLookId(direction, playsUnattended);

/**
 * The next look along: the arrows at the graph's edges, the view menu's
 * Next and Previous, Space and Ctrl+Space.
 *
 * The picker is for reaching a particular one out of ninety-odd; this is for
 * flicking through them while listening, without moving the pointer off the
 * graph. Backwards with a modifier held, because with a list this long
 * overshooting by one otherwise means going all the way round again.
 *
 * Walks the user's own looks too, each under the look it was made from, so
 * a look somebody made is reachable the same way as one that shipped, and
 * every look in the order the picker shows it (`getLookWalk`).
 */
export const cycleGraphLook = (direction: 1 | -1 = 1) => {
  // Deliberately live while the designer is open.
  //
  // This used to refuse, on the reasoning that the draft covers the selection
  // so nothing would appear to happen. That was the wrong end to fix: the
  // designer now follows the selection instead, so the arrows, Space and the
  // click on the plot are how the form is chosen while building a look — which
  // is one control doing one job rather than a second form picker inside the
  // panel duplicating the one already in the header.
  stepLook(direction, () => true);
  noteLookChosen(selectedId);
  // A step by hand is a choice, and a choice is seen (`chooseGraphLook`).
  showGraphWave();
};

export const setGraphLook = (id: string) => {
  const next = canonicalLookId(id);
  if (next === selectedId) {
    return;
  }
  select(next);
};

/**
 * A look on the graph and seen there, whoever put it on: the default theme's
 * at a first launch, as if it had been chosen.
 */
export const showGraphLook = (id: string) => {
  setGraphLook(id);
  // After the look is on: the wave is hidden or shown per family of look
  // (`lookFamilyOf`), and it is the look's own family that has to show it.
  showGraphWave();
};

/**
 * A look the listener chose, on the graph and seen there: a row of the
 * graph's picker or the Karaoke stage's, a window theme or a Store graph
 * style put on, a scene played from the Account panel. A step by hand
 * (`cycleGraphLook`) is one too.
 *
 * Every look IS its wave: with the wave off (the Ctrl+W stop "curves
 * only", Clean, the legend's Live output) a look went on without one pixel
 * of it showing. Ivan wore four themes in a row on 2026-12-15 (Marble gold,
 * Saddle leather, Deep sea, Carbon racing) over a wave hidden before the
 * first, and saw the grid and the curves each time: "not working the
 * graph". A choice shows what it chose, as Play does (`showGalleryGraph`).
 * What the app puts on by itself (a look coming back, a pack's update, the
 * Auto walk) leaves the wave as it was.
 */
export const chooseGraphLook = (id: string) => {
  noteLookChosen(canonicalLookId(id));
  showGraphLook(id);
};

/**
 * A graph style from the Store taken off by hand (`WornLooksSection`): the
 * graph goes back to the look played before it that is not one, as it does
 * when such a pack is gone, and to the first launch's look when there is
 * none.
 */
export const takeOffStoreGraphLook = () => {
  if (!isStoreLookId(selectedId)) {
    return;
  }
  select(
    canonicalLookId(
      takeLookToReturnTo((id) => !isStoreLookId(id) && canReturnTo(id)) ??
        DEFAULT_GRAPH_LOOK_ID,
    ),
  );
};

/**
 * Show this tuning on the graph until told otherwise.
 *
 * Passing `null` puts the selection back, which is what closing the designer
 * without saving does.
 */
export const setLookDraft = (next: ICustomLook | null) => {
  draft = next;
  refresh();
};

/**
 * Whether a look played before can go back on: one of the listener's own
 * still saved, a scene that can play right now (not removed, unpublished,
 * locked or set aside this session), or a standard look this version still
 * has. A scene that cannot play would put its trouble card on the graph in
 * place of a look, which is not going back to anything.
 */
const canReturnTo = (id: string): boolean => {
  if (isCustomLookId(id)) {
    return getCustomLook(id) !== undefined;
  }
  if (isStoreLookId(id)) {
    return isStoreLookHere(id);
  }
  if (isPremiumLookId(id)) {
    return getUsableScene(packIdOfLook(id)) !== undefined;
  }
  if (isMemberLookId(id)) {
    return getUsableMemberScene(id) !== undefined;
  }
  return GRAPH_LOOKS.some((look) => look.id === id);
};

const isDeletedCustomLook = (id: string) =>
  isCustomLookId(id) && !getCustomLook(id);

// A look can change or vanish underneath the selection while it is being
// drawn, so the drawing has to be rebuilt when the list does. A deleted look
// also has to give the selection somewhere to land: leaving it pointing at
// nothing works — the resolver falls back — but it would silently re-point at
// the first look the next time somebody cycled, from an id that no longer
// means anything.
//
// It lands on the look played before it (Ivan, 2026-11-27: "jump back to the
// previous one instead of jumping to Analyzer always"), straight there and in
// one change, so nothing is drawn on the way. The Analyzer, the look a first
// launch draws, only when nothing played before can go back on.
subscribeCustomLooks(() => {
  forgetLooks(isDeletedCustomLook);
  if (isDeletedCustomLook(selectedId)) {
    selectedId = canonicalLookId(
      takeLookToReturnTo(canReturnTo) ?? DEFAULT_GRAPH_LOOK_ID,
    );
    persistSelection();
  }
  refresh();
});

// A graph style pack worn and then gone (Plus ended, a pack taken back)
// leaves the selection as a deleted look does: on the look played before.
// Only once the listing has really been read: before it, or while the
// server cannot be reached, a pack is not gone, only not known yet.
subscribeStoreGraphLooks(() => {
  if (
    isStoreLookId(selectedId) &&
    isLookStoreSettled() &&
    !isStoreLookHere(selectedId)
  ) {
    selectedId = canonicalLookId(
      takeLookToReturnTo(canReturnTo) ?? DEFAULT_GRAPH_LOOK_ID,
    );
    persistSelection();
  }
  refresh();
});

// A standard look changed or put back is drawn as it now is, at once.
subscribeStyleEdits(refresh);

/**
 * Whether the selection names a scene no list on this computer has any more:
 * its list has answered, graphics can draw scenes here, and it is neither
 * drawable nor set aside this session. Removed from the looks, no longer the
 * account's, or the account signed out.
 */
const selectionIsGone = (): boolean => {
  if (draft || !isSceneLookId(selectedId) || drawableSceneOf(selectedId)) {
    return false;
  }
  if (!isSceneRenderingAvailable()) {
    return false;
  }
  // A scene locked by a lapse (Plus ended, or a scene that needs it) is still
  // listed, as a locked row: renewing brings it straight back, so it is not
  // gone and keeps its card in its place (Ivan, 2026-11-14). Only a scene in
  // no list at all is gone.
  if (isMemberLookId(selectedId)) {
    const locked = lockedLookId(selectedId);
    return (
      isMemberSceneListingLoaded() &&
      !isMemberSceneBlocked(selectedId) &&
      !getLockedMemberScenes().some((scene) => scene.lookId === locked)
    );
  }
  const packId = packIdOfLook(selectedId);
  return (
    isScenePackListingLoaded() &&
    !isSceneBlocked(packId) &&
    !getLockedScenes().some((scene) => scene.id === packId)
  );
};

// A scene can stop being playable underneath the selection. Set aside this
// session after it failed, the selection stays the scene and the graph says
// why in its place (`sceneTrouble.ts`): it may come back, and no standard look
// stands in for it (Ivan, 2026-11-14: "only the full scene can show,
// always"). Gone from every list, it cannot come back by itself, and the
// graph goes to the Analyzer at once instead of a card saying it is gone
// (Ivan, 2026-11-28: "jump to analizer instead of snhowing that error"). In
// one change, straight there, as a deleted look of the member's lands.
const leaveGoneScene = () => {
  if (selectionIsGone()) {
    const gone = selectedId;
    forgetLooks((id) => id === gone);
    selectedId = canonicalLookId(DEFAULT_GRAPH_LOOK_ID);
    persistSelection();
  }
  refresh();
};
subscribeScenePacks(leaveGoneScene);
subscribeMemberScenes(leaveGoneScene);

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/**
 * Told of every change to the selection, the draft or the lists behind
 * them, outside React: what Auto prepares next follows them
 * (`scenePreload.ts`).
 */
export const subscribeGraphLook = subscribe;

const DEFAULT_RESOLVED = resolveBuiltInLook(DEFAULT_GRAPH_LOOK);

/**
 * The whole look, as one stable object: which form, which palette, and every
 * number needed to draw it.
 *
 * Draft-aware, so this is what the chart should draw — not necessarily what the
 * picker is pointing at. Anything that needs the selection itself wants
 * `useSelectedLookId`.
 */
export const useGraphLook = () =>
  useSyncExternalStore(
    subscribe,
    () => resolved,
    () => DEFAULT_RESOLVED,
  );

/**
 * What the picker shows.
 *
 * Separate from the look above because a draft deliberately shadows the
 * selection: while the designer is open the chart draws an unsaved look whose
 * id is in no list, and a picker fed that id would go blank.
 */
export const useSelectedLookId = () =>
  useSyncExternalStore(
    subscribe,
    () => selectedId,
    () => DEFAULT_GRAPH_LOOK_ID,
  );

/**
 * Which palette the toggle should show as pressed.
 *
 * A primitive, so `useSyncExternalStore` compares it by value and the
 * toggle does not re-render on every unrelated look change.
 */
export const useGraphPalette = () =>
  useSyncExternalStore(subscribe, getGraphPalette, () => 'signal' as const);

/**
 * Whether the palette toggle applies to what is selected.
 *
 * False for a look the user built, which carries the palette it was designed
 * with. Surfaced so the control can be disabled rather than silently doing
 * nothing when it is pressed.
 */
export const useIsPaletteSelectable = () =>
  useSyncExternalStore(
    subscribe,
    () =>
      !isCustomLookId(selectedId) &&
      !isStoreLookId(selectedId) &&
      !isSceneLookId(selectedId),
    () => true,
  );

/**
 * The premium scene to draw, or null to draw the ordinary look.
 *
 * Separate from `useGraphLook` on purpose: that one keeps returning a plain
 * look so the 2D canvas and everything else never learn a scene exists. This
 * is the one question the chart asks to decide which canvas to mount, and it
 * answers null the moment a scene stops being usable — which is every failure
 * path collapsing to the same place.
 *
 * Null while a draft is open as well: the designer edits a look's tuning, and
 * a scene has none to edit.
 */
/**
 * The scene a look id names, while it can be drawn; undefined for a
 * standard look or a scene that cannot play right now.
 */
export const drawableSceneOf = (id: string): TDrawableScene | undefined => {
  if (isPremiumLookId(id)) {
    return getUsableScene(packIdOfLook(id));
  }
  if (isMemberLookId(id)) {
    return getUsableMemberScene(id);
  }
  return undefined;
};

const selectedScene = (): TDrawableScene | null =>
  draft ? null : (drawableSceneOf(selectedId) ?? null);

/**
 * The scene the graph's selection names, whether or not it can be drawn
 * right now, or undefined for a standard look or a draft. What decides that
 * the 2D canvas is not mounted at all: a scene is drawn as itself or its own
 * state is shown (`sceneTrouble.ts`), never a standard look in its place.
 */
const selectedSceneLookId = (): string | undefined =>
  !draft && isSceneLookId(selectedId) ? selectedId : undefined;

export const useSelectedSceneLookId = () =>
  useSyncExternalStore(subscribe, selectedSceneLookId, () => undefined);

export const useSceneLook = () =>
  useSyncExternalStore(subscribe, selectedScene, () => null);

/**
 * The graph style with its own drawing the graph wears, or undefined for any
 * other look. Apart from the scenes on purpose: it is drawn in the plot where
 * a standard look is (`GraphTrace`), and nothing that a scene does to the
 * window, the lamps or the pages follows it.
 */
const selectedDrawnStyle = (): IDrawnStyle | undefined =>
  draft ? undefined : getDrawnStyle(selectedId);

export const useDrawnStyleLook = () =>
  useSyncExternalStore(subscribe, selectedDrawnStyle, () => undefined);

// The layers beneath this one. Re-exported so every caller keeps one address
// for the graph store: the split is how the code is organised, not something
// forty import lines should have to know about.
export * from './graphStorage';
export * from './graphViewSettings';
export * from './graphOverlaySettings';
export * from './graphModeAnnouncement';
export * from './graphWaveOrientation';
