import type { TProjectStart } from 'common/studioProjectStart';
import { useSyncExternalStore } from 'react';
import type { IScenePack } from 'common/scenePacks';
import type {
  ILinkFolderResult,
  IRescanProjectsResult,
  IStudioState,
  TAddOutcome,
  TNewProjectResult,
} from 'main/ipc/memberScenes';
import type { TExportOutcome, TImportOutcome } from 'main/ipc/memberSharing';
import type { TPublishOutcome } from 'main/ipc/plusPublishing';
import type { TInspectOutcome } from 'main/ipc/studioInspect';
import type { TPlusCategory } from 'common/plusGallery';
import type { IProjectSource, TProjectBuild } from 'main/memberScenes/project';
import type { IProjectCodeFile } from 'main/memberScenes/projectCode';
import type {
  TCodeCheck,
  TCodeWrite,
} from 'main/memberScenes/projectCodeDraft';
import { forgetChatDraft } from './chat/chatDraftStore';
import { forgetUnsavedCode } from './codeUnsaved';

/**
 * The Studio, as the renderer sees it: the member's projects, the latest
 * build of the open one, and the last build of it that worked.
 *
 * The last working pack is kept here because it is what the stage shows while
 * the member is between a broken save and a fixed one. It changes only when a
 * build succeeds — `serial` counts those — so a save that breaks a rule never
 * makes the stage recompile the version it is already playing.
 *
 * The session is opened when the Studio appears and closed when it leaves,
 * which is what starts and stops the open project's watcher in the main
 * process.
 */

export interface IStudioView {
  /**
   * The main process has answered at least once. Until then nothing is known
   * — not even whether this account has Plus — and the Studio shows nothing
   * rather than a guess: guessing "no Plus" flashed the Plus offer at every
   * member who had it.
   */
  loaded: boolean;
  state: IStudioState;
  /** The newest build that became a pack. */
  pack?: IScenePack;
  /** Increments with every build that became a pack. */
  serial: number;
  /** Which build `pack` came from (`IStudioState.buildId`). */
  buildId?: string;
  /** The newest build, when it did not become a pack. */
  problems?: Extract<TProjectBuild, { ok: false }>['problems'];
  /**
   * The open project's scene source as it is on disk now, for the code pane:
   * sent on every save, whether or not that save changed the build.
   */
  source?: IProjectSource;
}

const INITIAL: IStudioView = {
  loaded: false,
  state: {
    mayAddProject: false,
    projectsRoot: '',
    projects: [],
  },
  serial: 0,
};

let view: IStudioView = INITIAL;
const listeners = new Set<() => void>();

const bridge = () => window.electron?.ipcRenderer;

const publish = (next: IStudioView) => {
  view = next;
  listeners.forEach((listener) => listener());
};

const adopt = (state: IStudioState) => {
  const { build } = state;
  const sameProject = state.activeId === view.state.activeId;
  // Another project's source is not this one's: the new project's arrives
  // from its own watcher.
  const source = sameProject ? view.source : undefined;
  // EVERY ANNOUNCEMENT CARRIES THE LATEST BUILD (a name read, a mark moved,
  // the looks' copy kept), and each was taken here as a new version: the
  // stage compiled the same scene again, and a Publish window still being
  // prepared closed without a word (a tester's 3.0, 2026-12-20). The same
  // build, named by its id, keeps the pack and the count it already has.
  if (
    build?.ok &&
    sameProject &&
    view.pack &&
    state.buildId !== undefined &&
    state.buildId === view.buildId
  ) {
    publish({
      loaded: true,
      state,
      pack: view.pack,
      serial: view.serial,
      buildId: state.buildId,
      ...(source ? { source } : {}),
    });
    return;
  }
  if (build?.ok) {
    // A build named by another id, or by none (a main from before ids), is a
    // new version to put on the stage.
    publish({
      loaded: true,
      state,
      pack: build.pack,
      serial: view.serial + 1,
      ...(state.buildId ? { buildId: state.buildId } : {}),
      ...(source ? { source } : {}),
    });
    return;
  }
  publish({
    loaded: true,
    state,
    // Another project on the bench leaves nothing of this one worth keeping
    // on stage: the next build of the new one is what plays.
    pack: sameProject ? view.pack : undefined,
    serial: view.serial,
    ...(sameProject && view.buildId ? { buildId: view.buildId } : {}),
    ...(build && !build.ok ? { problems: build.problems } : {}),
    ...(source ? { source } : {}),
  });
};

const adoptSource = (source: IProjectSource | null) =>
  publish({ ...view, source: source ?? undefined });

/** Opens the Studio session; the returned function closes it. */
export const openStudioSession = (): (() => void) => {
  const api = bridge();
  const stop = api?.onStudioChanged?.(adopt) ?? (() => {});
  const stopSource = api?.onStudioSourceChanged?.(adoptSource) ?? (() => {});
  // No backend: the Studio shows its locked state, which is right.
  const locked = () => publish({ ...view, loaded: true });
  const opened = api?.openStudio?.();
  if (opened) {
    opened.then(adopt).catch(locked);
  } else {
    locked();
  }
  return () => {
    stop();
    stopSource();
    api?.closeStudio?.().catch(() => undefined);
  };
};

/** Every code file of the open project, for the Code tab; none when it may not be read. */
export const readStudioProjectCode = async (): Promise<IProjectCodeFile[]> =>
  (await bridge()?.readStudioProjectCode?.()) ?? [];

/** A Code tab file's unsaved text, checked; refused where nothing answers. */
export const checkStudioCode = async (
  file: string,
  text: string,
): Promise<TCodeCheck> =>
  (await bridge()?.checkStudioCode?.(file, text)) ?? {
    ok: false,
    refused: 'not-editable',
  };

/** A Code tab file written, once it passes its check. */
export const writeStudioCode = async (
  file: string,
  text: string,
): Promise<TCodeWrite> =>
  (await bridge()?.writeStudioCode?.(file, text)) ?? 'failed';

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useStudio = (): IStudioView =>
  useSyncExternalStore(
    subscribe,
    () => view,
    () => INITIAL,
  );

/** Opens the system's folder dialog; says how that went. */
export const linkStudioFolder = async (): Promise<
  ILinkFolderResult['outcome']
> => {
  const result = await bridge()?.linkStudioFolder?.();
  if (!result) {
    return 'cancelled';
  }
  adopt(result.state);
  return result.outcome;
};

/**
 * The open project as last heard from main. Read outside React by the
 * member's AI's answers (`useStudioAgent.ts`); between Studio sessions it is
 * the last one known, and selecting it again changes nothing.
 */
export const studioActiveId = () => view.state.activeId;

const adoptScanned = (result: IRescanProjectsResult) => {
  // A folder of projects that was open as one hands the bench to its first
  // project: that is another project on the stage, taken as any switch is.
  if (result.state.activeId !== view.state.activeId) {
    adopt(result.state);
    return result.added;
  }
  // Otherwise the list alone: the state main answers with carries the open
  // project's build, and `adopt` takes every build that arrives as a new
  // version to put on the stage - a scan on every opening of the picker
  // recompiled the scene that was already playing. Nothing changed changes
  // nothing.
  if (result.changed) {
    publish({
      ...view,
      state: { ...view.state, projects: result.state.projects },
    });
  }
  return result.added;
};

/**
 * Looks through the projects folder again for scenes not on the list yet,
 * which main puts on it (`projectScan.ts`). How many it found; no scan at
 * all, and nothing to wait on, where no main answers.
 */
export const rescanStudioProjects = (): Promise<number> | undefined => {
  const api = bridge();
  return api?.rescanStudioProjects
    ? api.rescanStudioProjects().then(adoptScanned)
    : undefined;
};

/** Puts another project on the bench; the one there stops being watched. */
export const selectStudioProject = async (id: string) => {
  const state = await bridge()?.selectStudioProject?.(id);
  if (state) {
    adopt(state);
  }
};

/**
 * The member says a scene that came from outside FluidEQ is theirs: its chat
 * then follows their own Claude Code rules, as their own scenes' do.
 */
export const trustStudioProject = async (id: string) => {
  const state = await bridge()?.trustStudioProject?.(id);
  if (state) {
    adopt(state);
  }
};

/**
 * Takes a project off the list. Its folder stays exactly as it is; the
 * message being written to Claude about it goes.
 */
export const forgetStudioProject = async (id: string) => {
  const state = await bridge()?.forgetStudioProject?.(id);
  if (state) {
    adopt(state);
    forgetChatDraft(id);
  }
};

/**
 * Renames a project's scene and its folder, where it is, and opens it again;
 * the new state arrives through the session like every other change.
 */
export const renameStudioProject = async (id: string, name: string) =>
  (await bridge()?.renameStudioProject?.(id, name)) ?? ('failed' as const);

export const publishStudioScene = async (
  termsVersion: number,
  category: TPlusCategory,
  picture: Uint8Array,
  category2?: TPlusCategory,
  note?: import('common/sceneVersionNote').TVersionNotes,
  preview?: import('common/scenePreviewMedia').IScenePreviewUpload,
): Promise<TPublishOutcome> =>
  // The second category and the note only when there are some, so a publish
  // under one category with nothing to say is the same call it always was.
  (await bridge()?.publishStudioScene?.(
    termsVersion,
    category,
    picture,
    ...(category2 || note || preview ? [category2] : []),
    ...(note || preview ? [note] : []),
    ...(preview ? [preview] : []),
  )) ?? {
    ok: false,
    reason: 'offline',
  };

/**
 * Makes a project called `name` in the projects folder and opens it; the
 * new state arrives the way every change does, through the session.
 */
export const createStudioProject = async (
  name: string,
  start: TProjectStart,
): Promise<TNewProjectResult> =>
  (await bridge()?.createStudioProject?.(name, start)) ?? 'failed';

/** Asks, in the system dialog, where new projects should go from now on. */
export const chooseStudioProjectsRoot = async () => {
  const state = await bridge()?.chooseStudioProjectsRoot?.();
  if (state) {
    adopt(state);
  }
};

export const addStudioSceneToLooks = async (): Promise<TAddOutcome> =>
  (await bridge()?.addStudioSceneToLooks?.()) ?? {
    ok: false,
    reason: 'not-entitled',
  };

export const showStudioFolder = async () => {
  await bridge()?.showStudioFolder?.();
};

/**
 * One of FluidEQ's own scenes, opened in the Studio as a project to look
 * inside and take ideas from. It becomes the open project; the Studio shows
 * it when it next opens.
 */
export const inspectOfficialScene = async (
  sceneId: string,
): Promise<TInspectOutcome> =>
  (await bridge()?.inspectOfficialScene?.(sceneId)) ?? 'not-entitled';

/** The terms version this computer last shared a scene under; 0 for never. */
export const studioTermsAgreed = async (): Promise<number> =>
  (await bridge()?.studioTermsAgreed?.()) ?? 0;

export const exportStudioScene = async (
  termsVersion: number,
): Promise<TExportOutcome> =>
  (await bridge()?.exportStudioScene?.(termsVersion)) ?? {
    ok: false,
    reason: 'offline',
  };

export const importMemberScene = async (): Promise<TImportOutcome> =>
  (await bridge()?.importMemberScene?.()) ?? {
    ok: false,
    reason: 'cancelled',
  };

/** For tests: a clean module between runs. */
export const resetStudioStore = () => {
  view = INITIAL;
  listeners.clear();
  forgetUnsavedCode();
};

/** For tests: hand the store a state without an IPC bridge. */
export const adoptStudioStateForTesting = (state: IStudioState) => adopt(state);
