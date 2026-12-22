/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { createHash } from 'crypto';
import fs from 'fs';
import path from 'path';
import log from 'electron-log';
import {
  IKaraokeMakerProject,
  parseKaraokeMakerProject,
  serializeKaraokeMakerProject,
} from '../common/karaoke/makerProject';
import { replaceFileNow, scheduleWriteOperation } from './asyncWriter';
import {
  type IKaraokeAudioFacts,
  karaokeAudioOfId,
  karaokeSongKeyOfFacts,
  makerDraftIdsOf,
} from './karaokeSongMoves';
import { karaokeMakerDraftIdOf } from '../common/karaoke/songTranslations';

const MAX_PROJECT_BYTES = 16 * 1024 * 1024;
const DRAFT_DIRECTORY = 'karaoke-maker';

const safeProject = (value: unknown): IKaraokeMakerProject => {
  const contents = JSON.stringify(value);
  if (Buffer.byteLength(contents, 'utf8') > MAX_PROJECT_BYTES) {
    throw new Error('The Karaoke Maker project is too large.');
  }
  return parseKaraokeMakerProject(contents);
};

const draftName = (projectId: string): string =>
  `${createHash('sha256').update(projectId).digest('hex')}.json`;

/** Where drafts live; swept of abandoned temporaries at launch (`main.ts`). */
export const karaokeMakerDraftDir = (userDataDir: string): string =>
  path.join(userDataDir, DRAFT_DIRECTORY);

const draftPath = (userDataDir: string, projectId: string): string =>
  path.join(karaokeMakerDraftDir(userDataDir), draftName(projectId));

/** The draft in a file, or nothing where it cannot be read as one. */
const draftIn = (file: string): IKaraokeMakerProject | undefined => {
  try {
    return parseKaraokeMakerProject(fs.readFileSync(file, 'utf8'));
  } catch {
    return undefined;
  }
};

/** The Maker writes a draft as it opens: one nobody has worked in. */
const isUntouched = (draft: IKaraokeMakerProject): boolean =>
  draft.createdAt === draft.updatedAt;

/** Which of two drafts of one song was found to be the one worked in. */
const settledDrafts = new Map<string, string>();

/**
 * The id this song's draft is kept under now (`karaokeSongMoves.ts`).
 *
 * There can be two. An older FluidEQ kept a song sent from the Library under
 * a time one millisecond on, did not find it after a restart, and saved an
 * empty draft under the right one as the Maker opened. The one worked in is
 * the song's, and of two worked in, the newer.
 */
const keptDraftId = (userDataDir: string, projectId: string): string => {
  const ids = makerDraftIdsOf(projectId);
  const kept = ids.filter((id) => fs.existsSync(draftPath(userDataDir, id)));
  if (kept.length < 2) {
    return kept[0] ?? ids[0];
  }
  const settled = settledDrafts.get(ids[0]);
  if (settled !== undefined && kept.includes(settled)) {
    return settled;
  }
  const ranked = kept
    .map((id) => ({ id, draft: draftIn(draftPath(userDataDir, id)) }))
    .sort(({ draft: one }, { draft: other }) => {
      if (!one || !other) {
        return Number(!one) - Number(!other);
      }
      return (
        Number(isUntouched(one)) - Number(isUntouched(other)) ||
        other.updatedAt.localeCompare(one.updatedAt)
      );
    });
  settledDrafts.set(ids[0], ranked[0].id);
  return ranked[0].id;
};

/** Where a song's draft is and where a write of its file takes it. */
const draftMove = (
  userDataDir: string,
  from: IKaraokeAudioFacts,
  to: IKaraokeAudioFacts,
) => {
  const toId = karaokeMakerDraftIdOf(karaokeSongKeyOfFacts(to));
  return {
    source: draftPath(
      userDataDir,
      keptDraftId(
        userDataDir,
        karaokeMakerDraftIdOf(karaokeSongKeyOfFacts(from)),
      ),
    ),
    target: draftPath(userDataDir, toId),
    toId,
  };
};

/**
 * Whether another song's work stands where a file is being written to. Two
 * drafts that began at the same moment are one song's, which Undo and a
 * second copy of a file both leave behind.
 */
export const isAnotherSongsDraft = (
  userDataDir: string,
  from: IKaraokeAudioFacts,
  to: IKaraokeAudioFacts,
): boolean => {
  const { source, target } = draftMove(userDataDir, from, to);
  const standing = source === target ? undefined : draftIn(target);
  const own = standing && draftIn(source);
  return (
    standing !== undefined &&
    own !== undefined &&
    !isUntouched(standing) &&
    own.createdAt !== standing.createdAt
  );
};

/**
 * Drafts follow their song to its file's new name, size and time.
 *
 * Behind any save of the draft still on its way, and written whole under the
 * new id. The old one stays: two copies of a file have one key, and tagging
 * one took the work away from the other. A draft already at the new id is
 * written over only when it is an older one of the same song's, or empty.
 */
export const moveKaraokeMakerDraft = async (
  userDataDir: string,
  from: IKaraokeAudioFacts,
  to: IKaraokeAudioFacts,
): Promise<void> => {
  const { source, target, toId } = draftMove(userDataDir, from, to);
  if (source === target) {
    return;
  }
  await scheduleWriteOperation(target, () =>
    scheduleWriteOperation(source, async () => {
      if (!fs.existsSync(source)) {
        return;
      }
      const draft = parseKaraokeMakerProject(
        await fs.promises.readFile(source, 'utf8'),
      );
      const standing = fs.existsSync(target) ? draftIn(target) : undefined;
      if (
        fs.existsSync(target) &&
        !(
          standing &&
          (isUntouched(standing) ||
            (standing.createdAt === draft.createdAt &&
              standing.updatedAt < draft.updatedAt))
        )
      ) {
        return;
      }
      await replaceFileNow(
        target,
        serializeKaraokeMakerProject({
          ...draft,
          id: toId,
          audio: {
            ...draft.audio,
            name: path.basename(to.path),
            size: to.size,
            lastModified: Math.floor(to.mtimeMs),
          },
        }),
      );
    }),
  );
};

/**
 * Save a draft, whole or not at all, off the main process's thread.
 *
 * It was `writeFileSync` of up to 16 MB, which held every other message to
 * main — a fader, a tab's page — for as long as the disk took. Through the
 * write queue, keyed by the draft's own file, so a save and a delete of the
 * same project land in the order they were asked, the newest of either
 * superseding one still waiting, and quit waits for them.
 */
export const saveKaraokeMakerDraft = async (
  userDataDir: string,
  value: unknown,
): Promise<IKaraokeMakerProject> => {
  const project = safeProject(value);
  const keptId = keptDraftId(userDataDir, project.id);
  const contents = serializeKaraokeMakerProject(
    keptId === project.id
      ? project
      : {
          ...project,
          id: keptId,
          audio: { ...project.audio, ...karaokeAudioOfId(keptId) },
        },
  );
  const target = draftPath(userDataDir, keptId);
  await scheduleWriteOperation(target, async () => {
    await fs.promises.mkdir(karaokeMakerDraftDir(userDataDir), {
      recursive: true,
    });
    if (
      unreadDrafts.has(target) &&
      !setDraftAside(target, 'held by another program')
    ) {
      throw new Error('The draft already there could not be read.');
    }
    await replaceFileNow(target, contents);
  });
  return project;
};

const isMissingFile = (error: unknown): boolean =>
  error instanceof Error && 'code' in error && error.code === 'ENOENT';

/** The drafts that could not be read and still stand where a save would go. */
const unreadDrafts = new Set<string>();

/**
 * A draft that cannot be read, damaged or from a newer FluidEQ, moved out of
 * the way under a name of its own. The editor opens on nothing and saves that
 * at once, which was written over whatever the file still held.
 */
const setDraftAside = (target: string, why: unknown): boolean => {
  try {
    const { mtimeMs } = fs.statSync(target);
    fs.renameSync(target, `${target}.${Math.floor(mtimeMs)}.unreadable`);
    unreadDrafts.delete(target);
    log.warn(`A Karaoke Maker draft could not be read: ${target}`, why);
    return true;
  } catch (error) {
    if (isMissingFile(error)) {
      unreadDrafts.delete(target);
      return true;
    }
    unreadDrafts.add(target);
    log.error(`An unreadable Karaoke Maker draft was left: ${target}`, error);
    return false;
  }
};

export const loadKaraokeMakerDraft = (
  userDataDir: string,
  projectId: unknown,
): IKaraokeMakerProject | undefined => {
  if (typeof projectId !== 'string' || !projectId || projectId.length > 2_048) {
    return undefined;
  }
  const keptId = keptDraftId(userDataDir, projectId);
  const target = draftPath(userDataDir, keptId);
  try {
    const stats = fs.statSync(target);
    if (!stats.isFile() || stats.size > MAX_PROJECT_BYTES) {
      throw new Error('Not a draft FluidEQ keeps.');
    }
    const draft = parseKaraokeMakerProject(fs.readFileSync(target, 'utf8'));
    // Handed back as the song it was asked for: the editor adopts a draft
    // only when its id and its file are the ones open.
    return keptId === projectId
      ? draft
      : {
          ...draft,
          id: projectId,
          audio: { ...draft.audio, ...karaokeAudioOfId(projectId) },
        };
  } catch (error) {
    if (!isMissingFile(error)) {
      setDraftAside(target, error);
    }
    return undefined;
  }
};

export const deleteKaraokeMakerDraft = async (
  userDataDir: string,
  projectId: unknown,
): Promise<void> => {
  if (typeof projectId !== 'string' || !projectId || projectId.length > 2_048) {
    return;
  }
  // Behind any save of the same draft still on its way, which would otherwise
  // land after the delete and bring the draft back. Every one kept for the
  // song: with one left, it is the one found next.
  await Promise.all(
    makerDraftIdsOf(projectId).map((id) => {
      const target = draftPath(userDataDir, id);
      return scheduleWriteOperation(target, () =>
        fs.promises.rm(target, { force: true }),
      ).catch(() => {
        // A locked profile must not make closing the editor fail.
      });
    }),
  );
};

export const normalizeKaraokeMakerExport = (
  value: unknown,
): {
  fileName: string;
  contents: string;
  formatName: string;
  extensions: string[];
} => {
  const candidate = value as {
    fileName?: unknown;
    contents?: unknown;
    formatName?: unknown;
    extensions?: unknown;
  };
  if (
    typeof candidate?.fileName !== 'string' ||
    typeof candidate.contents !== 'string' ||
    typeof candidate.formatName !== 'string' ||
    !Array.isArray(candidate.extensions)
  ) {
    throw new Error('Invalid Karaoke Maker export request.');
  }
  if (Buffer.byteLength(candidate.contents, 'utf8') > MAX_PROJECT_BYTES) {
    throw new Error('The Karaoke Maker export is too large.');
  }
  const fileName = path.basename(candidate.fileName).slice(0, 240);
  const extensions = candidate.extensions
    .filter(
      (extension): extension is string =>
        typeof extension === 'string' && /^[a-z0-9.-]+$/i.test(extension),
    )
    .slice(0, 8);
  if (!fileName || !extensions.length) {
    throw new Error('Invalid Karaoke Maker export filename.');
  }
  return {
    fileName,
    contents: candidate.contents,
    formatName: candidate.formatName.slice(0, 80),
    extensions,
  };
};
