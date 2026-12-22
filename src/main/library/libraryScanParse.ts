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

/**
 * Phase two of `scanLibraryRoot`: parses every candidate
 * `libraryScanDiscovery.ts` collected, in the order they were found.
 * `IDiscoverState.seen` never changes here -- it is already a real total --
 * so `parsed / seen` grows monotonically and reaches exactly 100% on the
 * final candidate, with no clamp needed to keep it from moving backwards.
 */

import fs from 'fs';
import path from 'path';
import { ILibraryTrack } from '../../common/library/types';
import {
  isLibraryPlayable,
  libraryTitleFromFileName,
} from '../../common/library/files';
import { findFolderArt, readLibraryTags } from './libraryMetadata';
import {
  ICandidateFile,
  IDiscoverState,
  IWalkContext,
  reportProgress,
  trackIdForPath,
} from './libraryScanDiscovery';

// Defined in `libraryScanDiscovery.ts`, re-exported from here so nothing
// downstream (`libraryScanner.ts`'s own re-export, every test that imports
// it) has to know it moved -- see that module's own comment for why a
// track's id lives with phase one rather than with parsing.
export { trackIdForPath };

/**
 * The whole of the incremental rescan: a file is re-read only when its size
 * or modified time moved, or it has no known track at all. Getting this
 * wrong toward re-parsing too much makes a rescan of an unchanged folder as
 * slow as the first scan; getting it wrong toward too little leaves an
 * edited file showing stale tags forever.
 *
 * A pending row is a file listed and never read, and the walk now asks the
 * live store, where discovery's own pending rows land moments before parsing
 * reaches them: it must be read whatever its size and time say.
 */
export const shouldReparse = (
  existing: ILibraryTrack | undefined,
  stat: { size: number; mtimeMs: number },
): boolean =>
  existing === undefined ||
  existing.isPending === true ||
  (existing.artId === undefined && existing.artworkChecked !== true) ||
  existing.sizeBytes !== stat.size ||
  existing.mtimeMs !== stat.mtimeMs;

interface IFolderArtCache {
  computed: boolean;
  id: string | undefined;
}

/** Everything about the directory a single file is being read out of. */
interface IDirectoryContext {
  rootId: string;
  dir: string;
  fileNames: readonly string[];
  folderArt: IFolderArtCache;
  storeArtwork?: (bytes: Uint8Array) => Promise<string | undefined>;
}

/**
 * Resolves the one cover image a directory contributes to every track in it,
 * reading and caching it at most once no matter how many tracks share it.
 */
const resolveFolderArt = async (
  ctx: IDirectoryContext,
): Promise<string | undefined> => {
  if (ctx.folderArt.computed) {
    return ctx.folderArt.id;
  }
  ctx.folderArt.computed = true;
  const artName = findFolderArt(ctx.fileNames);
  if (artName === undefined) {
    return undefined;
  }
  const artPath = path.join(ctx.dir, artName);
  try {
    const bytes = await fs.promises.readFile(artPath);
    ctx.folderArt.id = await ctx.storeArtwork?.(bytes);
  } catch (error) {
    // A folder image that will not read must not fail every track beside it
    // -- the tracks still play with the generated tile Task 4 falls back to.
    // eslint-disable-next-line no-console -- this project's one sanctioned console sink; see libraryIndex.ts
    console.error(`Could not read folder art ${artPath}`, error);
  }
  return ctx.folderArt.id;
};

const buildTrack = async (
  filePath: string,
  name: string,
  kind: 'audio' | 'video',
  addedAt: number,
  stat: { size: number; mtimeMs: number },
  ctx: IDirectoryContext,
): Promise<ILibraryTrack> => {
  const facts = await readLibraryTags(filePath);
  const artId = facts.picture
    ? await ctx.storeArtwork?.(facts.picture.data)
    : await resolveFolderArt(ctx);
  const title =
    facts.title !== undefined && facts.title.trim().length > 0
      ? facts.title
      : libraryTitleFromFileName(name);
  return {
    id: trackIdForPath(filePath),
    rootId: ctx.rootId,
    path: filePath,
    kind,
    isPlayable: isLibraryPlayable(name),
    title,
    artist: facts.artist,
    albumArtist: facts.albumArtist,
    album: facts.album,
    trackNo: facts.trackNo,
    discNo: facts.discNo,
    year: facts.year,
    genre: facts.genre,
    durationMs: facts.durationMs,
    bitrate: facts.bitrate,
    sampleRate: facts.sampleRate,
    channels: facts.channels,
    codec: facts.codec,
    artId,
    artworkChecked: ctx.storeArtwork !== undefined,
    sizeBytes: stat.size,
    mtimeMs: stat.mtimeMs,
    addedAt,
    // Only a real thrown failure in readLibraryTags sets this -- never
    // guessed from an empty tag set, which a plain untagged file has too.
    hasMetadataError: facts.readFailed,
  };
};

export interface IParseState {
  parsed: number;
  /** Files read and still there — unchanged or built — the root's count. */
  found: number;
}

/** What one candidate came to. */
type TParseOutcome =
  | { kind: 'unchanged'; id: string }
  | { kind: 'built'; track: ILibraryTrack }
  | { kind: 'missing' };

// Trade-off, not a measurement: a smaller batch shows a new track to the
// renderer sooner and re-renders the view more often; a larger one cuts the
// number of store writes and `library-changed` sends at the cost of a longer wait
// before the first tracks appear. Emitted on whichever limit is hit first,
// so a folder with very slow tag reads (a handful of large videos) still
// publishes on the timer instead of waiting for 25 files that may take
// minutes to arrive.
const TRACK_PUBLISH_BATCH_SIZE = 25;
const TRACK_PUBLISH_INTERVAL_MS = 400;

/**
 * Unchanged files are ids, a few bytes each, and confirming them is one
 * indexed update apiece: many to a message, so a rescan of an unchanged
 * library is a few dozen messages rather than one per file.
 */
const UNCHANGED_PUBLISH_BATCH_SIZE = 500;

/**
 * Resolves one already-discovered candidate: either confirming a known track
 * unchanged, or reading it fresh. No karaoke check here -- that question was
 * already answered in phase one, which is why this list never contains a
 * karaoke song to begin with.
 */
const parseCandidate = async (
  candidate: ICandidateFile,
  context: IWalkContext,
  folderArtByDir: Map<string, IFolderArtCache>,
  state: IParseState,
): Promise<TParseOutcome> => {
  let folderArt = folderArtByDir.get(candidate.dir);
  if (!folderArt) {
    folderArt = { computed: false, id: undefined };
    folderArtByDir.set(candidate.dir, folderArt);
  }
  const dirCtx: IDirectoryContext = {
    rootId: context.rootId,
    dir: candidate.dir,
    fileNames: candidate.dirFileNames,
    folderArt,
    storeArtwork: context.storeArtwork,
  };
  let stats: fs.Stats;
  try {
    stats = await fs.promises.stat(candidate.filePath);
  } catch (error) {
    // Discovery and parsing are two separate passes over the tree (see the
    // module comment), and anything can happen to a file in between: a
    // download folder tidying itself, a share dropping, a permissions
    // change. Every other read in the scan chain already tolerates this --
    // `readdir`, the karaoke sibling read, `readLibraryTags`, `storeArtwork`
    // -- this was the one unguarded await left, and letting it reject would
    // abort `scanLibraryRoot` for every other file the root still has.
    // `state.parsed` still advances so `parsed / seen` keeps climbing toward
    // 100% on the last candidate exactly as the module comment promises --
    // one vanished file must not also stall the progress bar.
    // eslint-disable-next-line no-console -- this project's one sanctioned console sink; see libraryIndex.ts
    console.error(`Could not stat ${candidate.filePath}`, error);
    state.parsed += 1;
    return { kind: 'missing' };
  }
  const statInfo = { size: stats.size, mtimeMs: stats.mtimeMs };
  const existing = context.lookupKnown(candidate.filePath);
  state.parsed += 1;
  state.found += 1;
  if (
    existing !== undefined &&
    !context.force &&
    !shouldReparse(existing, statInfo)
  ) {
    // A known file unchanged is confirmed by id, never re-read and never sent
    // again: one stat per file is the whole cost of a rescan of an unchanged
    // folder.
    return { kind: 'unchanged', id: existing.id };
  }
  const addedAt = existing?.addedAt ?? Date.now();
  const track = await buildTrack(
    candidate.filePath,
    candidate.name,
    candidate.kind,
    addedAt,
    statInfo,
    dirCtx,
  );
  return { kind: 'built', track };
};

export interface IParseOutcome {
  wasCancelled: boolean;
  /** How many of `discovered.candidates`, in order, this call actually got
   * to -- "got to" meaning `parseCandidate` ran for it, successfully or not,
   * never that every one of them produced a track (a stat failure reaches a
   * candidate and still adds nothing; see `parseCandidate`'s own comment).
   * Equal to `discovered.candidates.length` on a normal finish. `scanLibraryRoot`
   * uses this to know which trailing candidates a cancel left completely
   * untouched -- see its own comment on why that matters for a provisional
   * row. */
  reachedCount: number;
}

/**
 * Parses every candidate discovery collected, in the order they were found.
 *
 * Publishes newly-resolved tracks to `context.onTracks`, and the ids of the
 * unchanged ones to `context.onUnchanged`, in batches rather than one call
 * per file -- one IPC message per track would flood the channel. A batch goes
 * out once it reaches its size or once `TRACK_PUBLISH_INTERVAL_MS` has
 * elapsed since the last one, whichever comes first, and whatever remains
 * unpublished is flushed once more before this returns -- on a normal
 * finish, on cancellation, or if a scan turns out to have no candidates.
 * Nothing is kept: the root's songs live in the store, not in this walk.
 */
export const parseCandidates = async (
  context: IWalkContext,
  discovered: IDiscoverState,
  state: IParseState,
): Promise<IParseOutcome> => {
  const folderArtByDir = new Map<string, IFolderArtCache>();
  let pendingBatch: ILibraryTrack[] = [];
  let pendingUnchanged: string[] = [];
  let batchStartedAt = Date.now();
  const flushBatch = (): void => {
    if (pendingBatch.length > 0) {
      context.onTracks?.(pendingBatch, true);
      pendingBatch = [];
    }
    if (pendingUnchanged.length > 0) {
      context.onUnchanged?.(pendingUnchanged);
      pendingUnchanged = [];
    }
    batchStartedAt = Date.now();
  };
  for (let index = 0; index < discovered.candidates.length; index += 1) {
    if (context.isCancelled()) {
      flushBatch();
      return { wasCancelled: true, reachedCount: index };
    }
    const candidate = discovered.candidates[index];
    // eslint-disable-next-line no-await-in-loop -- one file at a time by design; see the module comment.
    const outcome = await parseCandidate(
      candidate,
      context,
      folderArtByDir,
      state,
    );
    // A candidate that failed its stat (see parseCandidate's own comment)
    // advances `state.parsed` without a track -- nothing to publish.
    if (outcome.kind === 'built') {
      pendingBatch.push(outcome.track);
    } else if (outcome.kind === 'unchanged') {
      pendingUnchanged.push(outcome.id);
    } else {
      // Listed a moment ago and silent now: not read, which is not gone.
      discovered.unread.push(candidate.filePath);
    }
    if (
      pendingBatch.length >= TRACK_PUBLISH_BATCH_SIZE ||
      pendingUnchanged.length >= UNCHANGED_PUBLISH_BATCH_SIZE ||
      Date.now() - batchStartedAt >= TRACK_PUBLISH_INTERVAL_MS
    ) {
      flushBatch();
    }
    reportProgress(
      context,
      {
        seen: discovered.seen,
        parsed: state.parsed,
        karaokeSkipped: discovered.karaokeSkipped,
      },
      candidate.name,
    );
  }
  flushBatch();
  return { wasCancelled: false, reachedCount: discovered.candidates.length };
};
