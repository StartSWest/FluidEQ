/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useMemo } from 'react';
import KaraokeMakerAnalysisTools from './KaraokeMakerAnalysisTools';
import KaraokeMakerEditTools from './KaraokeMakerEditTools';
import KaraokeMakerHeader from './KaraokeMakerHeader';
import KaraokeMakerSpeechMemoryPanel from './KaraokeMakerSpeechMemoryPanel';
import KaraokeMakerStems from './KaraokeMakerStems';
import KaraokeMakerToolbar from './KaraokeMakerToolbar';
import { writeKaraokeWhisperMemorySettings } from './makerAi';
import { type IKaraokeMakerProps } from './KaraokeMaker';
import { type TKaraokeMakerEditor } from './useKaraokeMakerEditor';
import { type TKaraokeMakerTools } from './useKaraokeMakerTools';
import { type useMakerSongSave } from './useMakerLibrarySong';
import useStableHandlers from '../utils/useStableHandlers';

export interface IKaraokeMakerViewHeaderProps extends Pick<
  IKaraokeMakerProps,
  | 'audioFile'
  | 'backingBlend'
  | 'isFullScreen'
  | 'isPlaying'
  | 'onApply'
  | 'onBackingBlend'
  | 'onClose'
  | 'onFocusStem'
  | 'onPause'
  | 'onPlay'
  | 'onSeek'
  | 'onToggleFullScreen'
  | 'onVocalLevel'
  | 'playhead'
  | 'stemFocus'
  | 'vocalLevel'
> {
  editor: TKaraokeMakerEditor;
  tools: TKaraokeMakerTools;
  /** "Save to song", only for a karaoke that came from the Library. */
  songSave?: ReturnType<typeof useMakerSongSave>;
}

/**
 * The Maker's header with its whole toolbar, put together from the editor
 * and the tools - and left exactly as it is while nothing it shows changes.
 *
 * WHY IT IS KEPT. The Maker holds where the editor is looking as its own
 * state, so every step of a scroll, a zoom or a pitch scroll renders the
 * Maker. The header was built again inside each of those renders: sixty-five
 * components for one wheel step, forty-eight of them this toolbar's buttons
 * and icons, none of which a scroll changes (measured 2026-12-20, 14.5 ms of
 * script a step in the development build, on a song of 480 notes). They were
 * rendered because six of the toolbar's handlers are new functions on every
 * render and its two tool groups were new elements.
 *
 * Here the handlers go through `useStableHandlers`, and each piece is made
 * again only when a value it reads changes; React leaves an element that is
 * the same one as last time alone, with everything under it.
 */
const KaraokeMakerViewHeader = ({
  editor,
  tools,
  audioFile,
  backingBlend,
  isFullScreen,
  isPlaying,
  onApply,
  onBackingBlend,
  onClose,
  onFocusStem,
  onPause,
  onPlay,
  onSeek,
  onToggleFullScreen,
  onVocalLevel,
  playhead,
  stemFocus,
  vocalLevel,
  songSave,
}: IKaraokeMakerViewHeaderProps) => {
  const {
    project,
    commit,
    undo,
    redo,
    canUndo,
    canRedo,
    translationLanguage,
    setTranslationLanguage,
    translationLanguages,
    removeTranslation,
    tokens,
    selection,
    copiedNotes,
    timingScope,
    setTimingScope,
    wordShiftMs,
    setDestructiveAction,
    lineEntryMode,
    handPanMode,
    noteEditMode,
    analysisProgress,
    analysisFile,
    exportOpen,
    setExportOpen,
    toolPanel,
    setToolPanel,
    setNotice,
    whisperSession,
    vocalStemInputRef,
    projectInputRef,
    toolsRef,
    effectiveDurationMs,
    issues,
    selectedToken,
    selectedNote,
    canShiftFromWord,
    shiftTimeline,
  } = editor;
  const {
    isSeparating,
    effectiveInstrumental,
    stemVocalsFile,
    saveStem,
    isModelWorking,
  } = tools;

  // Rebuilt on every render of the Maker, and all of them run on a press.
  const handlers = useStableHandlers({
    copySelectedNotes: tools.copySelectedNotes,
    deleteSelection: tools.deleteSelection,
    exportProject: tools.exportProject,
    openLyricsEditor: tools.openLyricsEditor,
    pasteCopiedNotes: tools.pasteCopiedNotes,
    releaseWhisperNow: tools.releaseWhisperNow,
    removeBackground: tools.removeBackground,
    requestWhisper: tools.requestWhisper,
    runBasicPitch: tools.runBasicPitch,
    splitNote: tools.splitNote,
    toggleHandPanMode: tools.toggleHandPanMode,
    toggleLineEntryMode: tools.toggleLineEntryMode,
    toggleNoteEditMode: tools.toggleNoteEditMode,
    toggleToolPanel: tools.toggleToolPanel,
  });

  const canCopyNotes = selection?.kind === 'note';
  const canPasteNotes = copiedNotes.length > 0;
  const canSplitNote = Boolean(selectedNote);
  const canDelete = Boolean(selection);
  const editTools = useMemo(
    () => (
      <KaraokeMakerEditTools
        isRecordingLines={lineEntryMode}
        onToggleRecordLines={handlers.toggleLineEntryMode}
        noteEditMode={noteEditMode}
        onToggleNoteEditMode={handlers.toggleNoteEditMode}
        canCopyNotes={canCopyNotes}
        onCopyNotes={handlers.copySelectedNotes}
        canPasteNotes={canPasteNotes}
        onPasteNotes={handlers.pasteCopiedNotes}
        canSplitNote={canSplitNote}
        onSplitNote={handlers.splitNote}
        canDelete={canDelete}
        onDelete={handlers.deleteSelection}
      />
    ),
    [
      canCopyNotes,
      canDelete,
      canPasteNotes,
      canSplitNote,
      handlers,
      lineEntryMode,
      noteEditMode,
    ],
  );

  const speechMemoryStatusKey = (() => {
    if (whisperSession.inMemory) {
      return 'karaoke.maker.speechMemoryReady';
    }
    return whisperSession.downloaded
      ? 'karaoke.maker.speechMemoryCached'
      : 'karaoke.maker.speechMemoryMissing';
  })();
  const isAnalysing = analysisProgress !== undefined || isSeparating;
  const isUsingSongAudio = analysisFile === audioFile;
  const advancedAnalysisTools = useMemo(
    () => (
      <>
        {/*
          The waves themselves live in the editor's timeline, on the shared
          time axis; this popover keeps the housekeeping — saving a stem to
          disk and the guide-vocal level.
        */}
        <KaraokeMakerStems
          instrumental={effectiveInstrumental}
          vocals={stemVocalsFile}
          playhead={playhead}
          durationMs={effectiveDurationMs}
          onSeek={onSeek}
          isPlaying={isPlaying}
          onPlay={onPlay}
          onPause={onPause}
          stemFocus={stemFocus}
          onFocusStem={onFocusStem}
          backingBlend={backingBlend}
          onBackingBlend={onBackingBlend}
          vocalLevel={vocalLevel}
          onVocalLevel={onVocalLevel}
          onSave={saveStem}
        />
        <KaraokeMakerAnalysisTools
          isAnalysing={isAnalysing}
          onDetectLyrics={() =>
            handlers.requestWhisper(false, true).catch(() => undefined)
          }
          onDetectMelody={() => handlers.runBasicPitch().catch(() => undefined)}
          onRebuild={() => handlers.requestWhisper(true).catch(() => undefined)}
          isUsingSongAudio={isUsingSongAudio}
          onChooseVocalStem={() => vocalStemInputRef.current?.click()}
          onRemoveBackground={() => {
            handlers.removeBackground().catch(() => undefined);
          }}
        />
        <KaraokeMakerSpeechMemoryPanel
          session={whisperSession}
          statusKey={speechMemoryStatusKey}
          isModelWorking={isModelWorking}
          onRelease={() => handlers.releaseWhisperNow().catch(() => undefined)}
          onSettingsChange={writeKaraokeWhisperMemorySettings}
        />
      </>
    ),
    [
      backingBlend,
      effectiveDurationMs,
      effectiveInstrumental,
      handlers,
      isAnalysing,
      isModelWorking,
      isPlaying,
      isUsingSongAudio,
      onBackingBlend,
      onFocusStem,
      onPause,
      onPlay,
      onSeek,
      onVocalLevel,
      playhead,
      saveStem,
      speechMemoryStatusKey,
      stemFocus,
      stemVocalsFile,
      vocalLevel,
      vocalStemInputRef,
      whisperSession,
    ],
  );

  const makerToolbar = useMemo(
    () => (
      <KaraokeMakerToolbar
        advancedAnalysisTools={advancedAnalysisTools}
        canShiftFromWord={canShiftFromWord}
        editTools={editTools}
        exportOpen={exportOpen}
        exportProject={handlers.exportProject}
        onSaveInstrumental={
          effectiveInstrumental
            ? () => {
                // A plain object-URL download. The stem is already a File in
                // memory, so there is nothing to re-encode or ask the main
                // process for.
                const url = URL.createObjectURL(effectiveInstrumental);
                const link = document.createElement('a');
                link.href = url;
                link.download = effectiveInstrumental.name;
                link.click();
                URL.revokeObjectURL(url);
              }
            : undefined
        }
        handPanMode={handPanMode}
        openLyricsEditor={handlers.openLyricsEditor}
        project={project}
        projectInputRef={projectInputRef}
        removeTranslation={removeTranslation}
        selectedToken={selectedToken}
        setDestructiveAction={setDestructiveAction}
        setExportOpen={setExportOpen}
        setTimingScope={setTimingScope}
        setToolPanel={setToolPanel}
        setTranslationLanguage={setTranslationLanguage}
        shiftTimeline={shiftTimeline}
        timingScope={timingScope}
        toggleHandPanMode={handlers.toggleHandPanMode}
        toggleToolPanel={handlers.toggleToolPanel}
        tokens={tokens}
        toolPanel={toolPanel}
        toolsRef={toolsRef}
        translationLanguage={translationLanguage}
        translationLanguages={translationLanguages}
        wordShiftMs={wordShiftMs}
      />
    ),
    [
      advancedAnalysisTools,
      canShiftFromWord,
      editTools,
      effectiveInstrumental,
      exportOpen,
      handPanMode,
      handlers,
      project,
      projectInputRef,
      removeTranslation,
      selectedToken,
      setDestructiveAction,
      setExportOpen,
      setTimingScope,
      setToolPanel,
      setTranslationLanguage,
      shiftTimeline,
      timingScope,
      tokens,
      toolPanel,
      toolsRef,
      translationLanguage,
      translationLanguages,
      wordShiftMs,
    ],
  );

  const onSaveToSong = songSave?.saveToSong;
  const isSavingToSong = songSave?.save.state === 'busy';
  return useMemo(
    () => (
      <KaraokeMakerHeader
        canRedo={canRedo}
        canUndo={canUndo}
        commit={commit}
        isFullScreen={isFullScreen}
        isModelWorking={isModelWorking}
        issues={issues}
        onApply={onApply}
        onClose={onClose}
        onSaveToSong={onSaveToSong}
        isSavingToSong={isSavingToSong}
        onToggleFullScreen={onToggleFullScreen}
        project={project}
        redo={redo}
        setDestructiveAction={setDestructiveAction}
        setNotice={setNotice}
        tools={makerToolbar}
        undo={undo}
      />
    ),
    [
      canRedo,
      canUndo,
      commit,
      isFullScreen,
      isModelWorking,
      isSavingToSong,
      issues,
      makerToolbar,
      onApply,
      onClose,
      onSaveToSong,
      onToggleFullScreen,
      project,
      redo,
      setDestructiveAction,
      setNotice,
      undo,
    ],
  );
};

export default KaraokeMakerViewHeader;
