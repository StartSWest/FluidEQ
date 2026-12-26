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

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  IKaraokeMakerLicenseRecord,
  IKaraokeMakerProject,
  createKaraokeMakerProject,
  touchKaraokeMakerProject,
} from '../../common/karaoke/makerProject';
import { karaokeFileBaseName } from '../../common/karaoke/files';
import { IKaraokeSong } from '../../common/karaoke/types';
import { Translate } from '../../common/i18n';
import { extractKaraokeMakerWaveform } from './makerAnalysis';
import { upsertProvenance } from './makerAi/audio';
import { publishKaraokeMakerTranslations } from './songTranslationsStore';

interface IUseKaraokeMakerProject {
  song: IKaraokeSong;
  audioFile: File;
  /**
   * Whether to adopt a saved draft, or keep the player's timing and leave the
   * draft one Undo away. Decided by the workspace before the editor mounts.
   */
  restoreSavedDraft: boolean;
  /**
   * Opened from the Library's Lyrics tab, which says for itself whether a
   * draft was kept (`useMakerLibraryEntry`): the plain "draft restored" toast
   * beside that sentence would be two notices for one fact.
   */
  fromLibrary?: boolean;
  t: Translate;
  /**
   * A whole project arrived from disk rather than from an edit.
   *
   * The view state that is derived from the project text — the lyric editor's
   * draft — has to be re-seeded, and that belongs to the component. This hook
   * says when it happened rather than reaching into state it does not own.
   */
  onProjectAdopted: (project: IKaraokeMakerProject) => void;
}

/** How many steps of history Undo keeps. */
const HISTORY_LIMIT = 80;

/**
 * The project, its history, and the draft on disk — one owner for all three.
 *
 * These were spread through a 7,500-line component: the project state near the
 * top, `commit` a thousand lines below it, undo and redo three hundred lines
 * after that, and the autosave, the restore-on-open and the flush-on-close
 * scattered among twenty unrelated effects. Nothing about that arrangement was
 * wrong line by line, and that is the problem with it — the invariants only
 * exist between the pieces, and the pieces were nowhere near each other.
 *
 * The three that matter, now visible together:
 *
 *  - Every edit goes through `commit`, which stamps `updatedAt` and pushes the
 *    previous project onto the undo stack. Anything calling `setProject`
 *    directly is deliberately skipping history, and there is only one such
 *    place: the waveform decode, which is not an edit. Provenance is the other
 *    thing that is not one, and has its own door (`recordProvenance`).
 *  - Autosave fires on `updatedAt` changing and nothing else, so a render that
 *    did not edit anything cannot write to disk. One save is on the wire at a
 *    time and the newest project waits behind it (`saveDraft`).
 *  - `HISTORY_LIMIT` used to be the number 79 written out at six call sites,
 *    each as `slice(-79)` on a stack capped at 80. It is one constant now.
 */
const useKaraokeMakerProject = ({
  song,
  audioFile,
  restoreSavedDraft,
  fromLibrary = false,
  onProjectAdopted,
  t,
}: IUseKaraokeMakerProject) => {
  const [project, setProject] = useState(() => createKaraokeMakerProject(song));
  const [past, setPast] = useState<IKaraokeMakerProject[]>([]);
  const [future, setFuture] = useState<IKaraokeMakerProject[]>([]);
  const [restoreToast, setRestoreToast] = useState<string>();
  const [draftReady, setDraftReady] = useState(false);
  // A saved draft became the project, rather than the song's own timing.
  const [adoptedDraft, setAdoptedDraft] = useState(false);
  const projectRef = useRef(project);
  const draftDecisionReadyRef = useRef(false);
  const persistedDraftUpdatedAtRef = useRef<string | undefined>(undefined);
  const draftWriterRef = useRef<{
    isSaving: boolean;
    next?: IKaraokeMakerProject;
  }>({ isSaving: false });

  // Read by the unmount flush, which cannot see the current render's state.
  projectRef.current = project;

  const commit = useCallback(
    (edit: (current: IKaraokeMakerProject) => IKaraokeMakerProject) => {
      setProject((current) => {
        const next = touchKaraokeMakerProject(edit(current));
        setPast((history) => [...history.slice(-(HISTORY_LIMIT - 1)), current]);
        setFuture([]);
        return next;
      });
    },
    [],
  );

  const undo = useCallback(() => {
    setPast((history) => {
      const previous = history[history.length - 1];
      if (!previous) {
        return history;
      }
      setProject((current) => {
        setFuture((redoHistory) =>
          [current, ...redoHistory].slice(0, HISTORY_LIMIT),
        );
        return previous;
      });
      return history.slice(0, -1);
    });
  }, []);

  const redo = useCallback(() => {
    setFuture((history) => {
      const next = history[0];
      if (!next) {
        return history;
      }
      setProject((current) => {
        setPast((undoHistory) => [
          ...undoHistory.slice(-(HISTORY_LIMIT - 1)),
          current,
        ]);
        return next;
      });
      return history.slice(1);
    });
  }, []);

  /**
   * Which models and data made the song's material, and under what licence.
   *
   * A fact about what was done to the audio, not an edit: Undo must not take
   * it away while the stems it describes are still in use, so it is written
   * into every project Undo and Redo can bring back as well as the current
   * one. And stamped, because autosave follows `updatedAt` alone: set without
   * it, a separation's records reached the draft on disk only if some later
   * edit happened to carry them, and a Maker closed straight after separating
   * lost them.
   */
  const recordProvenance = useCallback(
    (records: readonly IKaraokeMakerLicenseRecord[]) => {
      const withRecords = (
        target: IKaraokeMakerProject,
      ): IKaraokeMakerProject => ({
        ...target,
        provenance: records.reduce(upsertProvenance, target.provenance),
      });
      setPast((history) => history.map(withRecords));
      setFuture((history) => history.map(withRecords));
      setProject((current) => touchKaraokeMakerProject(withRecords(current)));
    },
    [],
  );

  /**
   * Write `snapshot` as the draft: now, or once the save on the wire lands.
   *
   * It was a 450 ms debounce, which guessed at when an edit was finished: a
   * slider dragged for longer than that saved nothing until it stopped, and
   * the Maker closing inside the wait left the last edit to a second write on
   * the way out. Now one save is in flight at a time and only the newest
   * project waits behind it: a slider drag is saved as often as the disk
   * keeps up, never as a queue of stale projects, and the draft on disk
   * always ends as the last edit.
   */
  const saveDraft = useCallback((snapshot: IKaraokeMakerProject) => {
    const writer = draftWriterRef.current;
    if (writer.isSaving) {
      writer.next = snapshot;
      return;
    }
    writer.isSaving = true;
    window.electron.ipcRenderer
      .saveKaraokeMakerDraft(snapshot)
      .then(() => {
        persistedDraftUpdatedAtRef.current = snapshot.updatedAt;
        // The stage and the Library's Lyrics tab show the languages kept
        // here; they take the newest as it is kept, not when the song is
        // next opened.
        publishKaraokeMakerTranslations(snapshot);
        return undefined;
      })
      .catch(() => undefined)
      .finally(() => {
        writer.isSaving = false;
        const { next } = writer;
        writer.next = undefined;
        // By identity, not by `updatedAt`: two edits inside one millisecond
        // carry the same stamp, and the second is still news.
        if (next && next !== snapshot) {
          saveDraft(next);
        }
      });
  }, []);

  // Flush a genuine edit that has not been written yet.
  //
  // A playlist can advance while a save is still on the wire. Flush real
  // edits, but never overwrite a recoverable draft merely because the user
  // opened the current player source — which is what `draftDecisionReadyRef`
  // guards. Through the writer, so it follows a save in flight rather than
  // racing it to the file.
  useEffect(
    () => () => {
      const latest = projectRef.current;
      if (
        draftDecisionReadyRef.current &&
        latest.updatedAt !== persistedDraftUpdatedAtRef.current
      ) {
        saveDraft(latest);
      }
    },
    [saveDraft],
  );

  useEffect(() => {
    if (project.analysis.waveform?.length) {
      return undefined;
    }
    let active = true;
    extractKaraokeMakerWaveform(audioFile)
      .then(({ waveform, durationMs: decodedDurationMs }) => {
        if (!active) {
          return undefined;
        }
        setProject((current) => {
          if (current.analysis.waveform?.length) {
            return current;
          }
          return {
            ...current,
            audio: { ...current.audio, durationMs: decodedDurationMs },
            analysis: { ...current.analysis, waveform },
          };
        });
        return waveform;
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [audioFile, project.analysis.waveform?.length]);

  useEffect(() => {
    let active = true;
    window.electron.ipcRenderer
      .loadKaraokeMakerDraft(project.id)
      .then((saved) => {
        if (!active || !saved) {
          return undefined;
        }
        const sameAudio =
          saved.id === project.id &&
          // As the song's own key has it: a rename of a space or a dash is
          // the same song to that, and to this it was another, whose fresh
          // project was then saved over the draft.
          karaokeFileBaseName(saved.audio.name) ===
            karaokeFileBaseName(audioFile.name) &&
          (!saved.audio.size ||
            !audioFile.size ||
            saved.audio.size === audioFile.size) &&
          (!saved.audio.lastModified ||
            !audioFile.lastModified ||
            saved.audio.lastModified === audioFile.lastModified);
        if (!sameAudio) {
          return undefined;
        }
        if (restoreSavedDraft) {
          // A DRAFT WITH NO WORDS NEVER TAKES THE SONG'S. A draft of
          // "Aquí Voy" saved in August, before the song had its .lrc, held
          // no lyrics at all, and adopting it whole replaced the 273 timed
          // words the song had just brought, 22 ms after the Maker opened
          // with them (Ivan, 2026-11-15: "import lyric in the Maker is
          // failing, however I go back to the list and it is there"). The
          // draft's own work - notes, stems, analysis - is kept, under the
          // song's words, and stamped so the draft on disk takes them too.
          const songLyrics = projectRef.current.lyrics;
          const draftHasWords = saved.lyrics.lines.some(
            (line) => line.tokens.length > 0,
          );
          const songHasWords = songLyrics.lines.some(
            (line) => line.tokens.length > 0,
          );
          const adopted =
            !draftHasWords && songHasWords
              ? touchKaraokeMakerProject({ ...saved, lyrics: songLyrics })
              : saved;
          persistedDraftUpdatedAtRef.current = saved.updatedAt;
          setProject(adopted);
          onProjectAdopted(adopted);
          setAdoptedDraft(true);
          if (!fromLibrary) {
            setRestoreToast(t('karaoke.maker.draftRestored'));
          }
        } else {
          // Keep the saved work one Undo away, but use the player's normalized
          // timing now. This prevents a stale shifted draft from making an
          // existing karaoke look out of sync only inside the Maker.
          //
          // The other languages come along: they are not timing, and the
          // draft is the only place they live. Left behind the Undo, the
          // Maker of a song with timing of its own offered "As recorded"
          // alone (Ivan, 2026-11-29: "fix maker sometimes not showing the
          // languages"), and the first edit then saved a draft without them.
          // Each sheet finds its lines by the original line ids, which the
          // player's song carries too (its file's parser makes the same ids
          // every time, and an applied song is the Maker's own).
          const languages = saved.lyrics.translations;
          if (languages?.length && !projectRef.current.lyrics.translations) {
            const withLanguages: IKaraokeMakerProject = {
              ...projectRef.current,
              lyrics: { ...projectRef.current.lyrics, translations: languages },
            };
            projectRef.current = withLanguages;
            setProject(withLanguages);
          }
          persistedDraftUpdatedAtRef.current = projectRef.current.updatedAt;
          setPast([saved]);
          setRestoreToast(t('karaoke.maker.playerTimingLoaded'));
        }
        return saved;
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) {
          draftDecisionReadyRef.current = true;
          setDraftReady(true);
        }
      });
    return () => {
      active = false;
    };
    // The project identity and entry mode are immutable for this keyed editor.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The toast's own animation says when it has been read: the Maker clears it
  // on `animationend` (`dismissRestoreToast`). It was a 2.6 s timer beside an
  // animation of the same length, two clocks agreeing by coincidence.
  const dismissRestoreToast = useCallback(() => setRestoreToast(undefined), []);

  useEffect(() => {
    if (
      draftReady &&
      project.updatedAt !== persistedDraftUpdatedAtRef.current
    ) {
      saveDraft(project);
    }
  }, [draftReady, project, saveDraft]);

  /**
   * Push a snapshot onto the undo stack without going through `commit`.
   *
   * For edits that build their "before" picture earlier than the moment they
   * apply it — a drag, which snapshots when the pointer goes down, or a
   * transcription, which snapshots before a long asynchronous run. Redo is
   * dropped for the same reason `commit` drops it: a new edit invalidates any
   * future that was branching off the old one.
   */
  const pushHistory = useCallback((snapshot: IKaraokeMakerProject) => {
    setPast((history) => [...history.slice(-(HISTORY_LIMIT - 1)), snapshot]);
    setFuture([]);
  }, []);

  /**
   * Throw the editing away and rebuild the project the import produced.
   *
   * Undoable like the other destructive actions: `commit` leaves the discarded
   * work one Undo away, which is what the confirmation promises.
   *
   * The saved draft is deleted rather than left for autosave to overwrite.
   * Autosave does write the pristine project a moment later, but a user who
   * closes the Maker inside that moment would otherwise reopen onto the very
   * work they just discarded.
   *
   * Returns the rebuilt project so the caller can reset its own view state from
   * it — the lyric draft text, the selection — without this hook needing to
   * know those exist.
   */
  const restoreOriginal = useCallback(() => {
    const original = createKaraokeMakerProject(song);
    commit((current) => ({
      ...original,
      // The waveform describes the audio file, not the editing being thrown
      // away. Carrying it over keeps Restore instant instead of blanking the
      // timeline while the same track is decoded a second time.
      audio: { ...original.audio, durationMs: current.audio.durationMs },
      analysis: { ...original.analysis, waveform: current.analysis.waveform },
    }));
    window.electron.ipcRenderer
      .deleteKaraokeMakerDraft(original.id)
      .catch(() => undefined);
    return original;
  }, [commit, song]);

  return {
    project,
    /** Bypasses history on purpose. See the note on this hook. */
    setProject,
    projectRef,
    commit,
    recordProvenance,
    undo,
    redo,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    pushHistory,
    restoreOriginal,
    draftReady,
    adoptedDraft,
    restoreToast,
    dismissRestoreToast,
  };
};

export default useKaraokeMakerProject;
