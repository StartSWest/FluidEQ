/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { CSSProperties } from 'react';
import KaraokeMakerTimingSliders from './KaraokeMakerTimingSliders';
import makerNoticeLingerSeconds from './makerNoticeLinger';
import KaraokeMakerWordInspector from './KaraokeMakerWordInspector';
import KaraokeMakerSelectionInfo from './KaraokeMakerSelectionInfo';
import { KARAOKE_AUTOMATIC_DETECTOR_UI_ENABLED } from './makerAi';
import makerProgressView from './makerProgressView';
import KaraokeMakerWizard from './KaraokeMakerWizard';
import {
  karaokeMakerLyricSyncKind,
  karaokeMakerLyricSyncPlan,
} from '../../common/karaoke/makerProject';
import KaraokeMakerViewHeader from './KaraokeMakerViewHeader';
import KaraokeMakerNavigator from './KaraokeMakerNavigator';
import KaraokeMakerPitchScroller from './KaraokeMakerPitchScroller';
import KaraokeMakerCaptureCoach from './KaraokeMakerCaptureCoach';
import KaraokeMakerFloatingPanel from './KaraokeMakerFloatingPanel';
import KaraokeMakerPreview from './KaraokeMakerPreview';
import KaraokeMakerInspector from './KaraokeMakerInspector';
import KaraokeMakerAnalysisPanels from './KaraokeMakerAnalysisPanels';
import CompactFrame from '../components/CompactFrame';
import { DockedNotice } from '../components/NoticeDock';
import MenuIcon from '../icons/MenuIcon';
import KaraokeMakerConfirmDialog from './KaraokeMakerConfirmDialog';
import KaraokeMakerLyricsDialog from './KaraokeMakerLyricsDialog';
import KaraokeMakerWhisperConsent from './KaraokeMakerWhisperConsent';
import { type IKaraokeMakerProps } from './KaraokeMaker';
import { type TKaraokeMakerEditor } from './useKaraokeMakerEditor';
import { type TKaraokeMakerTools } from './useKaraokeMakerTools';
import { type useMakerSongSave } from './useMakerLibrarySong';
import KaraokeMakerSongReplaceDialog from './KaraokeMakerSongReplaceDialog';
import { KaraokeLiveValue } from './karaokeLiveValue';

interface IKaraokeMakerViewProps extends Pick<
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
 * The Maker's markup: toolbar and its popovers, the canvas and navigator,
 * the capture coach, selection panel, live preview, command dock, progress
 * panels, notices and dialogs. Holds no state and runs no hooks; everything
 * it shows comes from the editor and the tools.
 *
 * It is rendered on every step of a scroll or a zoom, because where the
 * editor is looking is the Maker's state. So what a scroll does not change
 * is kept out of that render: the header and its toolbar keep their elements
 * (`KaraokeMakerViewHeader`), and the pitch strip, the capture coach, the
 * preview and the inspector are memoised, so each takes only props that
 * stay the same function or value between two renders.
 */
const KaraokeMakerView = ({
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
}: IKaraokeMakerViewProps) => {
  const {
    t,
    noteAudition,
    controlId,
    project,
    commit,
    undo,
    canUndo,
    restoreToast,
    dismissRestoreToast,
    translationLanguage,
    addTranslation,
    translationMismatch,
    tokens,
    selection,
    setSelection,
    selectedNoteIds,
    setSelectedNoteIds,
    viewStartMs,
    followViewport,
    previewOpen,
    togglePreviewOpen,
    previewTextSize,
    setPreviewTextSize,
    previewHeight,
    setPreviewHeight,
    lyricsOpen,
    setLyricsOpen,
    lyricsDraft,
    setLyricsDraft,
    lyricsFileName,
    lyricsWorkflowActive,
    setLyricsWorkflowActive,
    draftLyricsWordCount,
    lyricsDraftChanged,
    lyricsDraftTarget,
    lyricFollowRequestKey,
    destructiveAction,
    setDestructiveAction,
    lineEntryMode,
    syllableSplitDraft,
    setSyllableSplitDraft,
    lineEntrySession,
    lineEntryCountdown,
    handPanMode,
    noteEditMode,
    hoveredEditHandle,
    setHoveredEditHandle,
    isPitchPanReady,
    setIsPitchPanReady,
    isCanvasPanning,
    isCanvasScrubbing,
    scrubAuditionAnchorMs,
    lineEntryIndex,
    lineEntryCapture,
    setLineEntryCapture,
    analysisProgress,
    analysisMessage,
    whisperStage,
    whisperRunProfile,
    downloadProgress,
    analysisError,
    analysisRetry,
    noticeEntry,
    setNoticeEntry,
    whisperConsentOpen,
    setWhisperConsentOpen,
    canvasRef,
    canvasHostRef,
    vocalStemInputRef,
    projectInputRef,
    lyricsInputRef,
    gesture,
    prepareAfterWhisperRef,
    lyricsWorkflowActiveRef,
    startLineEntryCountdown,
    activeLyricFocus,
    effectiveDurationMs,
    lyricLines,
    maximumViewDurationMs,
    minimumViewDurationMs,
    selectedLyricLineId,
    userTouchedWordCount,
    visibleViewDurationMs,
    issues,
    selectedToken,
    selectedNote,
    selectedNoteToken,
    selectedTokenTimingControls,
    previewSong,
    followPlayhead,
    moveViewport,
    onCanvasPointerDown,
    onCanvasPointerMove,
    onCanvasPointerUp,
    resetLyricZoom,
    resizeViewport,
    headerHeight,
    pitchWindow,
    zoomPitch,
    panPitch,
    showPitchWindow,
    fitPitch,
  } = editor;
  const {
    clearLyrics,
    clearNotes,
    restoreOriginal,
    selectLyricsFile,
    ignoreGuidedLine,
    markNextGuidedWord,
    recordLineEntry,
    selectGuidedLine,
    applySyllableSplit,
    deleteSelection,
    detachSelectedNotes,
    splitSelectedLyricsWord,
    toggleSyllableCutPoint,
    wizardOpen,
    setWizardOpen,
    wizardStep,
    wizardDone,
    openProject,
    selectVocalStem,
    auditionLyricsToken,
    moveLyricsEditorSelection,
    moveLyricsEditorWord,
    noteKindLabel,
    selectLyricsEditorToken,
    updateSelectedTokenTiming,
    startLineEntrySync,
    stopLineEntryRecording,
    toggleHandPanMode,
    runWhisper,
    runWizard,
    replaceLyrics,
    cancelCurrentWork,
    dismissAnalysisError,
    retryAnalysis,
    lineCaptureState,
    captureGuideLine,
    captureGuideNextLine,
    captureGuidePhase,
    captureGuideVisualState,
    captureGuideInstruction,
  } = tools;
  const renderSelectedWordTimingSliders = (idPrefix: string) => (
    <KaraokeMakerTimingSliders
      idPrefix={idPrefix}
      selectedTokenTimingControls={selectedTokenTimingControls}
      updateSelectedTokenTiming={updateSelectedTokenTiming}
    />
  );

  const renderLyricsModalWordInspector = () => (
    <KaraokeMakerWordInspector
      selectedToken={selectedToken}
      tokens={tokens}
      playhead={playhead}
      isProcessing={lyricsProcessing}
      controlId={controlId}
      onMoveSelection={moveLyricsEditorSelection}
      onAudition={auditionLyricsToken}
      onStartLineEntry={startLineEntrySync}
      onTimingChange={updateSelectedTokenTiming}
      renderTimingSliders={renderSelectedWordTimingSliders}
    />
  );

  const selectionInfo = (
    <KaraokeMakerSelectionInfo
      applySyllableSplit={applySyllableSplit}
      auditionLyricsToken={auditionLyricsToken}
      commit={commit}
      controlId={controlId}
      deleteSelection={deleteSelection}
      detachSelectedNotes={detachSelectedNotes}
      noteAudition={noteAudition}
      noteKindLabel={noteKindLabel}
      playhead={playhead}
      project={project}
      renderTimingSliders={renderSelectedWordTimingSliders}
      selectedNote={selectedNote}
      selectedNoteIds={selectedNoteIds}
      selectedNoteToken={selectedNoteToken}
      selectedToken={selectedToken}
      setSyllableSplitDraft={setSyllableSplitDraft}
      splitSelectedLyricsWord={splitSelectedLyricsWord}
      syllableSplitDraft={syllableSplitDraft}
      toggleSyllableCutPoint={toggleSyllableCutPoint}
      updateSelectedTokenTiming={updateSelectedTokenTiming}
    />
  );

  const renderEditStatus = () => {
    if (handPanMode) {
      return (
        <div className="karaoke-maker__tap-status is-live">
          <span>{t('karaoke.maker.panHint')}</span>
          <button type="button" onClick={toggleHandPanMode}>
            × {t('karaoke.maker.cancel')}
          </button>
        </div>
      );
    }
    if (lineEntryMode) {
      return <span>{captureGuideInstruction}</span>;
    }
    // Nothing in the default state. A permanent three-line manual under the
    // toolbar was chrome pretending to be help — and once the status row
    // overlaid the toolbar's flanks it ran straight through the buttons. The
    // gestures live in tooltips now; this row speaks only when a mode needs
    // guiding.
    return null;
  };

  const {
    displayedAnalysisProgress,
    analysisProgressIsIndeterminate,
    visibleWhisperStages,
    lyricsProcessing,
    renderWhisperDownloadDetails,
    canvasInteractionHint,
  } = makerProgressView({
    analysisProgress,
    whisperStage,
    downloadProgress,
    whisperRunProfile,
    lyricsWorkflowActive,
    t,
    handPanMode,
    noteEditMode,
  });

  return (
    <div
      className={`karaoke-maker${isFullScreen ? ' is-fullscreen' : ''}`}
      role="dialog"
      aria-label={t('karaoke.maker.dialog')}
    >
      {KARAOKE_AUTOMATIC_DETECTOR_UI_ENABLED && wizardOpen && (
        <KaraokeMakerWizard
          activeStep={wizardStep}
          doneSteps={wizardDone}
          progress={analysisProgress}
          message={analysisMessage}
          onStart={() => {
            runWizard().catch(() => undefined);
          }}
          onSkip={() => setWizardOpen(false)}
          onHide={() => setWizardOpen(false)}
          lyricSync={karaokeMakerLyricSyncKind(
            karaokeMakerLyricSyncPlan(project),
          )}
          language={project.lyrics.language}
          onLanguage={(language) =>
            commit((current) => ({
              ...current,
              lyrics: { ...current.lyrics, language },
            }))
          }
          onCancel={cancelCurrentWork}
        />
      )}
      <input
        ref={vocalStemInputRef}
        hidden
        type="file"
        accept="audio/*,.mp3,.wav,.ogg,.flac,.m4a"
        onChange={selectVocalStem}
      />
      <input
        ref={projectInputRef}
        hidden
        type="file"
        accept=".json,.fluideq-karaoke.json,.lrc,.elrc,.txt,application/json,text/plain"
        onChange={openProject}
      />
      <input
        ref={lyricsInputRef}
        hidden
        type="file"
        accept=".lrc,.elrc,.txt,text/plain"
        onChange={selectLyricsFile}
      />
      <KaraokeMakerViewHeader
        editor={editor}
        tools={tools}
        audioFile={audioFile}
        backingBlend={backingBlend}
        isFullScreen={isFullScreen}
        isPlaying={isPlaying}
        onApply={onApply}
        onBackingBlend={onBackingBlend}
        onClose={onClose}
        onFocusStem={onFocusStem}
        onPause={onPause}
        onPlay={onPlay}
        onSeek={onSeek}
        onToggleFullScreen={onToggleFullScreen}
        onVocalLevel={onVocalLevel}
        playhead={playhead}
        songSave={songSave}
        stemFocus={stemFocus}
        vocalLevel={vocalLevel}
      />

      <div ref={canvasHostRef} className="karaoke-maker__canvas-host">
        <div className="karaoke-maker__canvas-stage">
          <canvas
            ref={canvasRef}
            id={`${controlId}-canvas`}
            className={`karaoke-maker__canvas${
              handPanMode ? ' is-hand-pan' : ''
            }${
              isPitchPanReady ? ' is-pitch-pan-ready' : ''
            }${isCanvasPanning ? ' is-panning' : ''}${
              isCanvasScrubbing ? ' is-scrubbing' : ''
            }${noteEditMode === 'select' ? ' is-note-selecting' : ''}${
              noteEditMode === 'paint' ? ' is-note-painting' : ''
            }${
              hoveredEditHandle?.behavior === 'move'
                ? ' is-note-move-ready'
                : ''
            }${
              hoveredEditHandle?.behavior === 'resize-start' ||
              hoveredEditHandle?.behavior === 'resize-end'
                ? ' is-note-resize-ready'
                : ''
            }`}
            // NO NATIVE TOOLTIP ON THE EDITING SURFACE.
            //
            // A `title` on the canvas means the browser pops a yellow box under
            // the pointer after a second of stillness — over the one element
            // somebody rests the pointer on constantly while deciding where to
            // drag a note. It covered the notes it was describing, and it could
            // not be styled or placed. The instruction is still on screen: it is
            // rendered as the status line under the canvas, which is where the
            // mode already says what the current tool does.
            aria-label={canvasInteractionHint}
            onPointerDown={onCanvasPointerDown}
            onPointerMove={onCanvasPointerMove}
            onPointerUp={onCanvasPointerUp}
            onPointerCancel={onCanvasPointerUp}
            onPointerLeave={() => {
              if (!gesture.drag.current) {
                setHoveredEditHandle(undefined);
                setIsPitchPanReady(false);
              }
            }}
          />
          <KaraokeMakerPitchScroller
            pitchWindow={pitchWindow}
            notes={project.melody.notes}
            durationMs={effectiveDurationMs}
            gridTop={headerHeight}
            controls={`${controlId}-canvas`}
            label={t('karaoke.maker.pitchRange')}
            hint={t('karaoke.maker.pitchHint')}
            onPan={panPitch}
            onZoom={zoomPitch}
            onShow={showPitchWindow}
            onFit={fitPitch}
          />
        </div>
        <KaraokeMakerNavigator
          durationMs={effectiveDurationMs}
          viewportStartMs={viewStartMs}
          viewportDurationMs={visibleViewDurationMs}
          playhead={playhead}
          heldPlayheadMs={scrubAuditionAnchorMs}
          waveform={project.analysis.waveform}
          notes={project.melody.notes}
          minimumViewportMs={minimumViewDurationMs}
          maximumViewportMs={maximumViewDurationMs}
          follow={followViewport}
          positionLabel={t('karaoke.maker.songPosition')}
          followLabel={t('karaoke.lyrics.follow')}
          resetZoomLabel={t('karaoke.maker.resetZoom')}
          onMove={moveViewport}
          onResize={resizeViewport}
          onFollow={followPlayhead}
          onResetZoom={resetLyricZoom}
        />
      </div>

      <KaraokeMakerCaptureCoach
        anchorRef={canvasHostRef}
        moveLabel={t('karaoke.maker.captureMoveGuide')}
        setup={
          lineEntryMode && lineEntrySession === 'setup' && captureGuideLine
            ? {
                eyebrow: t('karaoke.maker.captureGuideTitle'),
                title: t('karaoke.maker.captureSetupTitle'),
                description: t('karaoke.maker.captureSetupBody'),
                currentLine: captureGuideLine.tokens
                  .map((token) => token.text)
                  .join(' '),
                startLabel: t('karaoke.maker.captureStartRecording'),
              }
            : undefined
        }
        countdown={
          lineEntryMode && lineEntryCountdown
            ? {
                cue: lineEntryCountdown,
                label: t('karaoke.maker.captureCountdownReady'),
              }
            : undefined
        }
        help={
          lineEntryMode
            ? {
                audioLabel: t('karaoke.maker.captureGuideAudio'),
                lyricLabel: t('karaoke.maker.captureGuideLyrics'),
                playbackLabel: t('karaoke.maker.captureGuidePlayback'),
                wordLabel: t('karaoke.maker.captureGuideWords'),
                undoLabel: t('karaoke.maker.captureGuideUndo'),
              }
            : undefined
        }
        guide={
          lineEntryMode && lineEntrySession === 'active' && captureGuideLine
            ? {
                title: t('karaoke.maker.captureGuideTitle'),
                instruction: captureGuideInstruction,
                currentLine: captureGuideLine.tokens
                  .map((token) => token.text)
                  .join(' '),
                nextLine: captureGuideNextLine?.tokens
                  .map((token) => token.text)
                  .join(' '),
                nextLabel: t('karaoke.maker.captureGuideNext'),
                phase: captureGuidePhase,
                startLabel: t('karaoke.maker.captureStartPoint'),
                endLabel: t('karaoke.maker.captureEndPoint'),
              }
            : undefined
        }
        actions={
          lineEntryMode
            ? {
                isPlaying,
                playLabel: t('karaoke.transport.play'),
                pauseLabel: t('karaoke.transport.pause'),
                markLabel: t(
                  captureGuidePhase === 'start'
                    ? 'karaoke.maker.markLine'
                    : 'karaoke.maker.markLineEnd',
                ),
                markWordLabel: t('karaoke.maker.markNextWord'),
                undoLabel: t('karaoke.maker.undo'),
                ignoreLabel: t('karaoke.maker.ignoreLine'),
                stopLabel: t('karaoke.maker.stopRecording'),
                cancelLabel: t('karaoke.maker.cancel'),
                canUndo,
                canMarkWord:
                  captureGuidePhase === 'end' &&
                  (lineEntryCapture?.wordBoundariesMs?.length ?? 0) <
                    Math.max(0, (captureGuideLine?.tokens.length ?? 0) - 1),
                onTogglePlayback: () => {
                  if (isPlaying) {
                    onPause();
                  } else {
                    Promise.resolve(onPlay()).catch(() => undefined);
                  }
                },
                onMark: recordLineEntry,
                onMarkWord: markNextGuidedWord,
                onUndo: () => {
                  undo();
                  setLineEntryCapture(undefined);
                  selectGuidedLine(lineEntryIndex - 1);
                },
                onIgnore: ignoreGuidedLine,
                onStop: stopLineEntryRecording,
                onCancel: stopLineEntryRecording,
              }
            : undefined
        }
        onStart={startLineEntryCountdown}
      />

      {!lineEntryMode && (selectedNoteIds.size > 0 || selectedToken) && (
        <KaraokeMakerFloatingPanel
          anchorRef={canvasHostRef}
          className={`karaoke-maker__selection-coach${
            selectedToken && !syllableSplitDraft ? ' is-word-selection' : ''
          }`}
          ariaLabel={t('karaoke.maker.selectionPanel')}
          moveLabel={t('karaoke.maker.selectionMoveGuide')}
          closeLabel={t('karaoke.maker.dismissSelection')}
          onClose={() => {
            noteAudition.stop();
            setSyllableSplitDraft(undefined);
            setSelection(undefined);
            setSelectedNoteIds(new Set());
          }}
        >
          <div className="karaoke-maker__selection-coach-content">
            {selectionInfo}
          </div>
        </KaraokeMakerFloatingPanel>
      )}

      <KaraokeLiveValue value={playhead}>
        {(playheadMs) => (
          <KaraokeMakerPreview
            song={previewSong}
            playheadMs={scrubAuditionAnchorMs ?? playheadMs}
            textSize={previewTextSize}
            height={previewHeight}
            open={previewOpen}
            followRequestKey={lyricFollowRequestKey}
            title={t('karaoke.maker.livePreview')}
            showLabel={t('karaoke.maker.showPreview')}
            hideLabel={t('karaoke.maker.hidePreview')}
            resizeLabel={t('karaoke.maker.previewResize')}
            textSizeLabel={t('karaoke.lyrics.textSize')}
            centerLineId={
              lineEntryMode
                ? lyricLines[lineEntryIndex]?.id
                : selectedLyricLineId
            }
            activeLineId={
              lineEntryMode
                ? lyricLines[lineEntryIndex]?.id
                : selectedLyricLineId
            }
            captureState={
              lineEntrySession === 'active' ? lineCaptureState : undefined
            }
            captureLineState={
              lineEntryMode && lineEntrySession === 'active' && captureGuideLine
                ? captureGuideVisualState
                : undefined
            }
            // The toolbar's own translation picker, so the preview's row shows
            // exactly the sheet the toolbar has selected -- see
            // KaraokeMakerPreview.tsx's own doc comment.
            translationLanguage={translationLanguage}
            onSeek={onSeek}
            onTextSize={setPreviewTextSize}
            onHeight={setPreviewHeight}
            onToggle={togglePreviewOpen}
          />
        )}
      </KaraokeLiveValue>

      <div className="karaoke-maker__command-dock">
        <div className="karaoke-maker__command-primary">
          <div
            className={`karaoke-maker__status-row${
              lineEntryMode ? ' is-guided' : ''
            }${handPanMode || lineEntryMode ? ' has-message' : ''}`}
          >
            {renderEditStatus()}
            <div className="karaoke-maker__status-end">
              <div
                className="karaoke-maker__word-state-legend"
                aria-label={t('karaoke.maker.wordStateLegend')}
              >
                <span className="is-touched" data-count={userTouchedWordCount}>
                  <i aria-hidden="true" />
                  {t('karaoke.maker.userAdjustedWords', {
                    count: userTouchedWordCount,
                  })}
                </span>
                <span
                  className="is-pending"
                  data-count={Math.max(0, tokens.length - userTouchedWordCount)}
                >
                  <i aria-hidden="true" />
                  {t('karaoke.maker.pendingWords', {
                    count: Math.max(0, tokens.length - userTouchedWordCount),
                  })}
                </span>
              </div>
              <span>
                {t('karaoke.maker.stats', {
                  notes: project.melody.notes.length,
                  words: tokens.length,
                  checks: issues.length,
                })}
              </span>
            </div>
          </div>
        </div>

        <KaraokeMakerInspector
          commit={commit}
          controlId={controlId}
          project={project}
        />

        {/* No transport here. The bar at the foot of the window carries the
            karaoke controls now — the same buttons, the same faders — and a
            second copy inside the editor was two sets of controls for one
            song, twenty pixels apart. See `KaraokeWorkspace`, which hands its
            transport to that bar. */}
      </div>

      {/*
        On the editor surface, not in the Repair-tools popover. It lived there
        first, and the wizard's finale was invisible: separation completed,
        the dialog closed, and the stems it produced sat behind a closed menu —
        which read as "it did nothing", the exact impression the whole panel
        exists to prevent. It floats where the analysis progress does, so the
        work and its result appear in the same place.
      */}
      {/*
        The guide-vocal fader, on the editor surface whenever a split exists.
        It lived only inside the Repair-tools popover first — the same
        discoverability mistake the stems panel made: the one control that
        makes the orange wave audible was behind a closed menu.
      */}
      <KaraokeMakerAnalysisPanels
        analysisError={analysisError}
        analysisMessage={analysisMessage}
        analysisProgress={analysisProgress}
        analysisProgressIsIndeterminate={analysisProgressIsIndeterminate}
        analysisRetry={analysisRetry}
        // Both jobs report through this panel, so its button has to stop both.
        cancelAnalysis={cancelCurrentWork}
        displayedAnalysisProgress={displayedAnalysisProgress}
        dismissAnalysisError={dismissAnalysisError}
        lyricsOpen={lyricsOpen}
        renderWhisperDownloadDetails={renderWhisperDownloadDetails}
        retryAnalysis={retryAnalysis}
        visibleWhisperStages={visibleWhisperStages}
        whisperStage={whisperStage}
      />
      {/* Up for five seconds of its own animation, and gone on its end. It
          was a five-second timer, restarted whenever the analysis panel came
          and went; the element is mounted and unmounted with that panel, so
          the animation restarts with it all the same, and a new notice is a
          new element (`key`) with its five seconds from the start. A long
          one stays longer (`makerNoticeLingerSeconds`): what a detection
          kept and what it found is three sentences, and five seconds reads
          one. */}
      {analysisProgress === undefined && !analysisError && noticeEntry && (
        <div
          key={noticeEntry.id}
          className="karaoke-maker__notice"
          role="status"
          aria-live="polite"
          style={
            {
              '--karaoke-maker-notice-linger': `${makerNoticeLingerSeconds(
                noticeEntry.message,
              )}s`,
            } as CSSProperties
          }
          onAnimationEnd={(event) => {
            if (
              event.target !== event.currentTarget ||
              event.animationName !== 'karaoke-maker-notice-linger'
            ) {
              return;
            }
            const noticeId = noticeEntry.id;
            setNoticeEntry((current) =>
              current?.id === noticeId ? undefined : current,
            );
          }}
        >
          <span>{noticeEntry.message}</span>
        </div>
      )}
      {restoreToast && (
        // A notice in the window's stack, not a question: it passes clicks
        // through to what is under it and goes by itself, so it carries no ×.
        <DockedNotice key={restoreToast}>
          <CompactFrame
            className="karaoke-maker__toast"
            role="status"
            aria-modal={undefined}
            aria-live="polite"
            icon={<MenuIcon name="check" />}
            title={restoreToast}
            titleId="karaoke-maker-toast-title"
            onAnimationEnd={(event) => {
              // The linger that is its lifetime, not the rise beside it (which
              // reduced motion ends at once) nor anything inside it.
              if (
                event.target === event.currentTarget &&
                event.animationName === 'karaoke-maker-toast'
              ) {
                dismissRestoreToast();
              }
            }}
          />
        </DockedNotice>
      )}

      <KaraokeMakerConfirmDialog
        action={destructiveAction}
        onCancel={() => setDestructiveAction(undefined)}
        onConfirm={() => {
          if (destructiveAction === 'notes') {
            clearNotes();
          } else if (destructiveAction === 'lyrics') {
            clearLyrics();
          } else {
            restoreOriginal();
          }
        }}
      />

      {songSave && (
        <KaraokeMakerSongReplaceDialog
          save={songSave.save}
          onReplace={songSave.replace}
          onKeep={songSave.keep}
        />
      )}

      {lyricsOpen && (
        <KaraokeMakerLyricsDialog
          activeLyricFocus={activeLyricFocus}
          addTranslation={addTranslation}
          analysisError={analysisError}
          analysisMessage={analysisMessage}
          analysisProgress={analysisProgress}
          analysisProgressIsIndeterminate={analysisProgressIsIndeterminate}
          analysisRetry={analysisRetry}
          // The lyrics workflow can run a split before it transcribes, so the
          // dialog's cancel reaches the same pair as the panel's.
          cancelAnalysis={cancelCurrentWork}
          destructiveAction={destructiveAction}
          displayedAnalysisProgress={displayedAnalysisProgress}
          dismissAnalysisError={dismissAnalysisError}
          draftLyricsWordCount={draftLyricsWordCount}
          initialTranslationTarget={lyricsDraftTarget}
          lyricsDraft={lyricsDraft}
          lyricsDraftChanged={lyricsDraftChanged}
          lyricsFileName={lyricsFileName}
          lyricsInputRef={lyricsInputRef}
          lyricsProcessing={lyricsProcessing}
          mismatch={translationMismatch}
          moveLyricsEditorWord={moveLyricsEditorWord}
          project={project}
          renderLyricsModalWordInspector={renderLyricsModalWordInspector}
          renderWhisperDownloadDetails={renderWhisperDownloadDetails}
          replaceLyrics={replaceLyrics}
          retryAnalysis={retryAnalysis}
          selectLyricsEditorToken={selectLyricsEditorToken}
          selection={selection}
          setLyricsDraft={setLyricsDraft}
          setLyricsOpen={setLyricsOpen}
        />
      )}
      {KARAOKE_AUTOMATIC_DETECTOR_UI_ENABLED && whisperConsentOpen && (
        <KaraokeMakerWhisperConsent
          lyricsWorkflowActiveRef={lyricsWorkflowActiveRef}
          prepareAfterWhisperRef={prepareAfterWhisperRef}
          runWhisper={runWhisper}
          setLyricsWorkflowActive={setLyricsWorkflowActive}
          setWhisperConsentOpen={setWhisperConsentOpen}
        />
      )}
    </div>
  );
};

export default KaraokeMakerView;
