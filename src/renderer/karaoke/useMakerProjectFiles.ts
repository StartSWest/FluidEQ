/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { ChangeEvent, Dispatch, SetStateAction } from 'react';
import {
  IKaraokeMakerProject,
  KARAOKE_ORIGINAL_LANGUAGE,
  importLyricsIntoKaraokeMakerProject,
  parseKaraokeMakerProject,
} from '../../common/karaoke/makerProject';
import {
  IKaraokeMakerExport,
  TKaraokeMakerExportFormat,
  exportKaraokeMaker,
  karaokeMakerExportFileName,
} from '../../common/karaoke/makerExport';
import { Translate } from '../../common/i18n';
import {
  karaokeFileExtension,
  parseKaraokeText,
  readKaraokeTextFile,
} from '../../common/karaoke/files';
import { useTranslation } from '../utils/I18nContext';
import useKaraokeMakerProject from './useKaraokeMakerProject';
import { TSelection } from './useKaraokeMakerSelection';
import {
  IKaraokeMakerEditorView,
  readKaraokeMakerEditorView,
} from './karaokeEditorPersistence';
import { plainLyrics } from './useKaraokeMakerLyricsDraft';
import {
  initialPreviewHeight,
  DEFAULT_VIEW_MS,
  initialPreviewOpen,
} from './useKaraokeMakerEditorView';

/**
 * Whole projects and whole files: out to disk, and back in.
 *
 * Exporting, opening a saved project, and picking a cleaner vocal stem to
 * analyse. All three are the same shape — a file crosses the boundary and
 * either the project or what we analyse is replaced wholesale — which is what
 * separates them from the edits, where something already open is changed.
 *
 * Opening restores the view as well as the project: where the editor was
 * looking, how tall the preview was, what the timing nudge applied to. A
 * project that reopened at the first bar with the preview shut would be
 * technically correct and feel like it had lost the session.
 */
export interface IMakerProjectFilesParams extends Pick<
  ReturnType<typeof useKaraokeMakerProject>,
  'project' | 'commit'
> {
  t: ReturnType<typeof useTranslation>['t'];
  setNotice: (message?: string) => void;
  localizeMakerError: (
    error: unknown,
    context: 'analysis' | 'export' | 'import' | 'whisper',
  ) => string;

  /**
   * Which lyric sheet the Maker is showing, which is the one an export writes.
   *
   * Taken from the toolbar's picker rather than asked a second time inside the
   * export menu: the user has already said which language they are working on,
   * and a per-format language prompt would be a second answer to a question
   * already on screen. The menu says which one it will use.
   */
  translationLanguage: string;

  /** The audio the models run against — the song, or a stem chosen for it. */
  setAnalysisFile: Dispatch<SetStateAction<File>>;
  setLyricsDraft: Dispatch<SetStateAction<string>>;
  setExportOpen: Dispatch<SetStateAction<boolean>>;
  setSelection: Dispatch<SetStateAction<TSelection>>;

  /**
   * Writes the open project's view before a file replaces it, so that one is
   * where it was left and a file of the same project reads it back as it is.
   */
  flushEditorView: () => void;
  /** The view a reopened project is restored into. */
  setViewStartMs: Dispatch<SetStateAction<number>>;
  setViewDurationMs: Dispatch<SetStateAction<number>>;
  setFollowViewport: Dispatch<SetStateAction<boolean>>;
  setPreviewOpen: Dispatch<SetStateAction<boolean>>;
  setPreviewHeight: Dispatch<SetStateAction<number>>;
  setPreviewTextSize: Dispatch<SetStateAction<number>>;
  setTimingScope: Dispatch<
    SetStateAction<IKaraokeMakerEditorView['timingScope']>
  >;
}

/**
 * The sentence an export ends on.
 *
 * `exportKaraokeMaker` has counted what the written file does not contain
 * since those counters were added, and nothing read them: a file missing half
 * its lyrics and a complete one both reported `Exported <path>`. The two
 * formats lose different things — LRC drops a line it cannot time at all,
 * UltraStar drops a word with no melody note — so each gets its own sentence
 * naming the unit it actually lost, rather than one shared line vague enough
 * to be true of both.
 */
export const karaokeExportNotice = (
  output: IKaraokeMakerExport,
  file: string,
  t: Translate,
): string => {
  if (output.droppedLines === 0 && output.droppedWords === 0) {
    return t('karaoke.maker.exported', { file });
  }
  if (output.format === 'ultrastar') {
    return t('karaoke.maker.exportedPartialUltraStar', {
      file,
      words: output.droppedWords,
    });
  }
  return t('karaoke.maker.exportedPartialLrc', {
    file,
    lines: output.droppedLines,
  });
};

export const useMakerProjectFiles = ({
  commit,
  flushEditorView,
  localizeMakerError,
  project,
  setAnalysisFile,
  setExportOpen,
  setFollowViewport,
  setLyricsDraft,
  setNotice,
  setPreviewHeight,
  setPreviewOpen,
  setPreviewTextSize,
  setSelection,
  setTimingScope,
  setViewDurationMs,
  setViewStartMs,
  t,
  translationLanguage,
}: IMakerProjectFilesParams) => {
  // The sentinel is only the fallback for a project that never declared a
  // language — UltraStar imports populate a real tag from `#LANGUAGE` — so
  // this mirrors `useMakerTranslations.ts` rather than comparing against the
  // bare constant. Undefined means "the original", which is what every writer
  // downstream already treats as no language at all.
  const exportLanguage =
    translationLanguage ===
    (project.lyrics.language ?? KARAOKE_ORIGINAL_LANGUAGE)
      ? undefined
      : translationLanguage;

  const exportProject = async (format: TKaraokeMakerExportFormat) => {
    setExportOpen(false);
    if (format !== 'project' && !project.meta.rightsConfirmed) {
      setNotice(t('karaoke.maker.rightsRequired'));
      return;
    }
    try {
      // A project file holds every language at once, so naming one would be
      // asking for a draft that reopens missing the others.
      const languageOptions =
        format === 'project' ? undefined : { language: exportLanguage };
      const output = exportKaraokeMaker(project, format, languageOptions);
      let formatName = t('karaoke.maker.exportLrc');
      if (format === 'project') {
        formatName = t('karaoke.maker.exportProject');
      } else if (format === 'ultrastar') {
        formatName = t('karaoke.maker.exportUltraStar');
      } else if (format === 'elrc') {
        formatName = t('karaoke.maker.exportElrc');
      }
      const result = await window.electron.ipcRenderer.exportKaraokeMakerFile({
        fileName: karaokeMakerExportFileName(project, format, languageOptions),
        contents: output.contents,
        formatName,
        extensions: [output.extension],
      });
      if (!result.canceled) {
        setNotice(
          karaokeExportNotice(
            output,
            result.filePath ?? t('karaoke.maker.exportFallback'),
            t,
          ),
        );
      }
    } catch (error) {
      setNotice(localizeMakerError(error, 'export'));
    }
  };

  const selectVocalStem = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }
    setAnalysisFile(file);
    setNotice(t('karaoke.maker.analysisSource', { file: file.name }));
  };

  const openProject = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }
    try {
      if (file.size > 16 * 1024 * 1024) {
        setNotice(t('karaoke.maker.projectTooLarge'));
        return;
      }
      const contents = await readKaraokeTextFile(file);
      const extension = karaokeFileExtension(file.name);
      const isProjectFile =
        extension === 'json' || contents.trimStart().startsWith('{');
      let imported: IKaraokeMakerProject;
      let viewId = project.id;
      if (isProjectFile) {
        const restored = parseKaraokeMakerProject(contents);
        viewId = restored.id;
        imported = {
          ...restored,
          // This song's draft from here on. Under the id it was exported with,
          // the work done on it was saved as another song's, over that one's
          // own, and was not there when this song was opened again.
          id: project.id,
          title:
            restored.title === 'Untitled karaoke'
              ? t('karaoke.maker.untitled')
              : restored.title,
          audio: { ...restored.audio, ...project.audio },
        };
      } else {
        imported = importLyricsIntoKaraokeMakerProject(
          project,
          parseKaraokeText(file.name, contents),
        );
      }
      flushEditorView();
      // One Undo away from what was open, as every edit is.
      commit(() => imported);
      const importedView = readKaraokeMakerEditorView(viewId);
      setSelection(importedView?.selection);
      setViewStartMs(importedView?.viewStartMs ?? 0);
      setViewDurationMs(importedView?.viewDurationMs ?? DEFAULT_VIEW_MS);
      setFollowViewport(importedView?.followViewport ?? true);
      setPreviewOpen(importedView?.previewOpen ?? initialPreviewOpen());
      setPreviewTextSize(importedView?.previewTextSize ?? 100);
      setPreviewHeight(initialPreviewHeight());
      setTimingScope(importedView?.timingScope ?? 'all');
      setLyricsDraft(plainLyrics(imported));
      setNotice(
        isProjectFile
          ? t('karaoke.maker.projectLoaded')
          : t('karaoke.maker.karaokeImported'),
      );
    } catch (error) {
      setNotice(localizeMakerError(error, 'import'));
    }
  };

  return { exportProject, openProject, selectVocalStem };
};
