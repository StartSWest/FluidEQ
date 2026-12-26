/*
<AQUA: System-wide parametric audio equalizer interface>
Copyright (C) <2023>  <AQUA Dev Team>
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

import { useCallback, useState } from 'react';
import { PRODUCT_VERSION } from 'common/branding';
import { errorText } from 'common/errors';
import { featureTourDismissal } from 'common/featureTour';
import { SUPPORT_CONTRIBUTED_KEY } from 'common/support';
import AccountDialog from '../account/AccountDialog';
import AboutDialog from '../components/AboutDialog';
import AudioEngineDialog from '../components/AudioEngineDialog';
import AudioTroubleshooter from '../components/AudioTroubleshooter';
import BugReportDialog from '../components/BugReportDialog';
import DisclaimerGate, {
  isDisclaimerAccepted,
} from '../components/DisclaimerGate';
import FeaturesWelcome, {
  isFeaturesChoiceDue,
} from '../components/FeaturesWelcome';
import EngineTroubleNotice from '../components/EngineTroubleNotice';
import EngineUpdateNotice from '../components/EngineUpdateNotice';
import {
  FEATURE_TOUR_DISMISSED_KEY,
  FeatureTourPage,
} from '../components/featureTour/featureTourPage';
import { featureTourFor } from '../components/featureTour/slides';
import MandatoryUpdateModal from '../components/MandatoryUpdateModal';
import MemberNotice from '../components/MemberNotice';
import DesktopMovedNotice from '../fluidWallpapers/DesktopMovedNotice';
import StarterWelcome from '../components/StarterWelcome';
import SuspensionScreen from '../account/SuspensionScreen';
import PlusTermsNotice from '../components/PlusTermsNotice';
import ProfileRecoveredNotice from '../components/ProfileRecoveredNotice';
import SceneAnnouncementDialog from '../components/SceneAnnouncementDialog';
import { AppNewsHost, AppNewsNotice } from '../components/AppNews';
import ProcessesDialog from '../components/ProcessesDialog';
import RestartAudioDialog from '../components/RestartAudioDialog';
import SceneReviewNotice from '../components/SceneReviewNotice';
import NewLookNotice from '../store/NewLookNotice';
import WornArrivalNotice from '../store/WornArrivalNotice';
import SongEqNotice from '../components/SongEqNotice';
import SongSoundNotice from '../components/SongSoundNotice';
import SongSoundHost from '../audio/SongSoundHost';
import SpeechMemoryNotice from '../components/SpeechMemoryNotice';
import UpdateNotice from '../components/UpdateNotice';
import WhatsNewDialog from '../components/WhatsNewDialog';
import PlusSheetHost from '../plus/PlusSheetHost';
import WeekKeeper from '../dress/WeekKeeper';
import ThemeShowKeeper from '../themeShow/ThemeShowKeeper';
import WeekOver from '../dress/WeekOver';
import SceneReportHost from '../plus/SceneReportHost';
import PrereqMissingModal from '../PrereqMissingModal';
import SupportNoteHost from '../support/SupportNoteHost';
import { prereqBannerEngine } from '../utils/audioEngineApi';
import { useFluidEqShell } from '../utils/FluidEqContext';
import { useTranslation } from '../utils/I18nContext';
import { runsOnLinux } from '../utils/platform';
import type { TWorkspaceTab } from '../workspaceTabs';
import { ImportNotice, RecoverableErrorNotice } from './ShellNotices';
import type { TShellDialogs } from './useShellDialogs';
import type useShellEngine from './useShellEngine';

/** What this version brought, then the standing slides. */
const TOUR_SLIDES = featureTourFor(PRODUCT_VERSION);

export interface IShellDialogsProps {
  dialogs: TShellDialogs;
  engine: ReturnType<typeof useShellEngine>;
  /**
   * No engine chosen yet. Its own name because it is answered by a dialog
   * rather than by the red banner every other blocking failure raises.
   */
  isEngineUnchosen: boolean;
  isNewsObscured?: boolean;
  /**
   * Karaoke or Online Media in front, or a page full screen: someone singing
   * or watching, whom the maker's note waits for.
   */
  isSupportNoteHeld?: boolean;
  selectTopWorkspaceTab: (tab: TWorkspaceTab) => void;
  /** The page open now: the way back from a worn look shows only on its page. */
  activeWorkspaceTab: TWorkspaceTab;
}

/**
 * Everything that arrives over the workspace: the dialogs, the engine's
 * notices and the corner notices, in the order they stack.
 */
const ShellDialogs = ({
  dialogs,
  engine,
  isEngineUnchosen,
  isNewsObscured = false,
  isSupportNoteHeld = false,
  selectTopWorkspaceTab,
  activeWorkspaceTab,
}: IShellDialogsProps) => {
  const { globalError, isBlockingError, isLoading, setGlobalError } =
    useFluidEqShell();
  const { t } = useTranslation();
  // The licence gate is in front of everything at a first launch: What's New
  // and the notices that open by themselves take their turn once it closes.
  const [gateOpen, setGateOpen] = useState(() => !isDisclaimerAccepted());
  const closeGate = useCallback(() => setGateOpen(false), []);
  // Then, on a first launch only, which parts of FluidEQ to run
  // (`FeaturesWelcome`): the rest waits for it as it waits for the gate.
  const [isChoosingFeatures, setChoosingFeatures] =
    useState(isFeaturesChoiceDue);
  const isFirstRunOpen = gateOpen || isChoosingFeatures;
  const { engineStatus } = engine;
  const {
    showBugReport,
    setShowBugReport,
    showAbout,
    setShowAbout,
    showTroubleshooter,
    setShowTroubleshooter,
    showFeatureTour,
    setShowFeatureTour,
    featureTourPart,
    whatsNewScope,
    setWhatsNewScope,
  } = dialogs;
  const markContributed = () => {
    localStorage.setItem(SUPPORT_CONTRIBUTED_KEY, 'true');
    dialogs.setHasContributed(true);
  };
  // Everything the shell knows of that the maker's note must not cover. It
  // asks again as each of these closes, so on a first launch it follows the
  // licence gate and the welcome tour rather than landing on top of them.
  const isSupportNoteBlocked =
    isSupportNoteHeld ||
    isFirstRunOpen ||
    isLoading ||
    isEngineUnchosen ||
    Boolean(globalError && isBlockingError) ||
    engine.showEngineDialog ||
    engine.audioRestart.isOpen ||
    showFeatureTour ||
    whatsNewScope !== null ||
    showBugReport ||
    showAbout ||
    showTroubleshooter ||
    dialogs.showSupportDialog ||
    dialogs.showProcessesDialog ||
    dialogs.accountDialogPage !== undefined;
  return (
    <>
      {/* Only a genuinely fatal condition takes the screen. Anything else is
          reported without touching the editor: a preset that failed to save
          is no reason to hide an equalizer that is still working. */}
      {showBugReport && (
        <BugReportDialog onClose={() => setShowBugReport(false)} />
      )}
      {showAbout && (
        <AboutDialog
          hasContributed={dialogs.hasContributed}
          onClose={() => setShowAbout(false)}
        />
      )}
      {/* The repairs are the same handlers the menu calls directly. Passed
          in rather than imported there, so there is one definition of what
          "reinstall Equalizer APO" does — including the confirmation and the
          restart advice that follows it. */}
      {/* No creature in the corner while the header is away. The bar comes
          back the moment the pointer reaches an edge — see the reveal in
          GraphTheme — and the creature comes back with it, in the bar where
          it lives. A second copy of it floating over the picture was a
          piece of chrome that the mode exists to get rid of. */}
      {showTroubleshooter && (
        <AudioTroubleshooter
          engine={engineStatus?.engine ?? null}
          onClose={() => setShowTroubleshooter(false)}
          onRestartAudio={engine.handleRestartWindowsAudio}
          onReconfigure={engine.handleConfigureEqualizerApo}
          onReinstallApo={engine.handleReinstallApo}
          onEnableEngine={engine.handleTroubleshootEnableEngine}
          onRemoveEngineFromOutput={engine.handleTroubleshootRemoveEngine}
        />
      )}
      {/* No engine chosen at all is a question, not a fault: the same dialog
          the menu opens, without a way out of it, because there is nothing
          behind it that works until it is answered. `engineStatus` is
          undefined only while main's first answer is in flight, and the
          loading screen covers that. */}
      {isEngineUnchosen
        ? engineStatus && (
            <AudioEngineDialog
              status={engineStatus}
              onApply={engine.handleApplyAudioEngine}
            />
          )
        : globalError &&
          isBlockingError && (
            <PrereqMissingModal
              key={dialogs.prereqNonce}
              engine={prereqBannerEngine(globalError.code, engineStatus)}
              isLoading={isLoading}
              onRetry={engine.handlePrereqRetry}
              onInstallFluid={engine.handleInstallFluidEngine}
              errorMsg={errorText(globalError, t).title}
              actionMsg={errorText(globalError, t).action}
            />
          )}
      {/* Never beside the blocking copy of itself: two identical dialogs
          stacked, one of which cannot be closed, is the worst possible way
          to ask a question once. */}
      {engine.showEngineDialog && !isEngineUnchosen && engineStatus && (
        <AudioEngineDialog
          status={engineStatus}
          onApply={engine.handleApplyAudioEngine}
          onCancel={engine.closeEngineDialog}
          onApoAction={engine.handleApoAction}
        />
      )}
      {engine.audioRestart.isOpen && !engine.suppressAudioNotices && (
        <RestartAudioDialog
          phase={engine.audioRestart.phase}
          outcome={engine.audioRestart.outcome}
          onRestart={engine.audioRestart.run}
          onClose={engine.audioRestart.close}
        />
      )}
      {/* Steps aside for the two dialogs its own buttons open, and for
          the ones that take the whole window: whatever it says can wait
          until they are answered, and it is still true afterwards. */}
      <EngineTroubleNotice
        trouble={engine.engineTrouble}
        isHidden={
          engine.suppressAudioNotices ||
          engine.isTryingSlots ||
          engine.audioRestart.isOpen ||
          engine.showEngineDialog ||
          isEngineUnchosen ||
          Boolean(globalError && isBlockingError)
        }
        onRestartAudio={engine.handleRestartWindowsAudio}
        onUseApo={engine.handleOpenEngineDialog}
        onTryAnotherSlot={engine.handleTryAnotherSlot}
        triedEverywhere={engine.triedEverywhere}
        onInstallEngine={engine.handleInstallEngineForTrouble}
        reopenCount={engine.engineAskCount}
      />
      {/* Waits for the same things, for the troubleshooter, and for the
          tour and the release notes that open on the first launch after an
          update — the launch this is most likely to have something to say
          on. Two panels arriving together on first run read as a
          malfunction. */}
      <EngineUpdateNotice
        update={engine.engineUpdate}
        isHidden={
          engine.audioRestart.isOpen ||
          engine.showEngineDialog ||
          isEngineUnchosen ||
          Boolean(globalError && isBlockingError) ||
          showTroubleshooter ||
          showFeatureTour ||
          whatsNewScope !== null
        }
      />
      {globalError && !isBlockingError && (
        <RecoverableErrorNotice
          error={globalError}
          onDismiss={() => setGlobalError(undefined)}
        />
      )}
      {dialogs.importNotice && (
        <ImportNotice
          summary={dialogs.importNotice}
          onDismiss={() => dialogs.setImportNotice('')}
        />
      )}
      {/* In the notices' stack with the rest (`NoticeDock`): two things
          arriving at once stand one above the other. */}
      <UpdateNotice />
      {/* Here rather than in the Karaoke tab that owns the model: the idle
          timer that raises it runs for as long as the model is loaded, and
          asking inside a tab nobody is looking at held the RAM until the
          user happened to come back. */}
      <SpeechMemoryNotice />
      {/* Here for the same reason: the song that was just matched can start
          playing while the user is on any tab, and the loaned curve is
          already audible before this ever draws. */}
      <SongEqNotice />
      {/* And the song's own sound: put on by whichever song settles, on
          whatever tab is open. Its host beside it, because it reads every
          band and every position a player reports, and redraws only itself. */}
      <SongSoundHost />
      <SongSoundNotice />
      {/* An output whose profile was gone at launch, and what it plays now:
          about the sound, so on whichever tab is open. */}
      <ProfileRecoveredNotice />
      {/* Here too: the terms promise that the app tells a member when they
          change, and a member need never open the Plus tab to use Plus. */}
      <PlusTermsNotice />
      {/* Here for the same reason: a maker's scene approved or not is news
          on whichever tab is open. */}
      <SceneReviewNotice />
      {/* What the server tells an account about its scenes: a scene gone
          and its credit back, a takedown, a restore, a refunded buy. */}
      <MemberNotice />
      {/* Desktop backgrounds moved to FluidWallpapers: said once, on
          whichever tab is open, to a listener who had one playing. Not on
          Linux, where there is no FluidWallpapers to send them to. */}
      {!runsOnLinux() && <DesktopMovedNotice />}
      {/* The window dressed in the free week, kept while it runs; and, the
          week over, the question whether to go on with it, on whichever tab
          FluidEQ opens on. */}
      <WeekKeeper />
      <WeekOver />
      {/* The window's themes taking turns, while their owner plays the show. */}
      <ThemeShowKeeper />
      {/* Get Plus, for every key in the window that offers it: those keys
          go once Plus is on, and the sheet stays to say so. */}
      <PlusSheetHost />
      {/* The starter credits, offered once a new member is in, then once
          more if put away (`StarterWelcome`). */}
      <StarterWelcome />
      {/* A scene reported from the looks: the menu it was asked from
          closes under the dialog, so the dialog lives here. */}
      <SceneReportHost />
      {/* New scenes announced, once, on whichever tab is open: the set's
          first scene plays on the graph from its button. */}
      <SceneAnnouncementDialog />
      <AppNewsNotice obscured={isNewsObscured} />
      <AppNewsHost />
      {/* A look new in the Store, once each, one a run, quietest of all. */}
      <NewLookNotice />
      {/* The way back to the Store from the page a look was worn for. */}
      <WornArrivalNotice activeTab={activeWorkspaceTab} />
      {showFeatureTour && !isFirstRunOpen && (
        <FeatureTourPage.Page
          // The other What's New starts afresh, on its first slide.
          key={featureTourPart}
          version={PRODUCT_VERSION}
          slides={TOUR_SLIDES}
          part={featureTourPart}
          onClose={(dontShowAgain) => {
            // The visualizers' What's New has no tick and no say over
            // whether the sound's opens at the next launch.
            if (featureTourPart === 'visuals') {
              setShowFeatureTour(false);
              return;
            }
            const dismissal = featureTourDismissal(
              PRODUCT_VERSION,
              dontShowAgain,
            );
            if (dismissal) {
              localStorage.setItem(FEATURE_TOUR_DISMISSED_KEY, dismissal);
            } else {
              localStorage.removeItem(FEATURE_TOUR_DISMISSED_KEY);
            }
            setShowFeatureTour(false);
          }}
          // The whole history, on top of the tour: someone who followed
          // the link asked to read, not to be told the headline again.
          onShowReleaseNotes={() => setWhatsNewScope('all')}
          isCovered={whatsNewScope !== null}
          onOpenTab={(tab) => {
            // Landing on the tab is not being done with the tour: the tick
            // was not offered a chance, so it counts as left unticked. The
            // visualizers' What's New leaves the sound's tick alone.
            if (featureTourPart === 'sound') {
              localStorage.removeItem(FEATURE_TOUR_DISMISSED_KEY);
            }
            setShowFeatureTour(false);
            selectTopWorkspaceTab(tab);
          }}
        />
      )}
      {whatsNewScope && !isFirstRunOpen && (
        <WhatsNewDialog
          scope={whatsNewScope}
          onClose={() => setWhatsNewScope(null)}
        />
      )}
      {dialogs.showProcessesDialog && (
        <ProcessesDialog
          onClose={() => dialogs.setShowProcessesDialog(false)}
        />
      )}

      {dialogs.accountDialogPage !== undefined && (
        <AccountDialog
          initialPage={dialogs.accountDialogPage}
          onClose={() => dialogs.setAccountDialogPage(undefined)}
        />
      )}

      {/* The maker's note, weekly by itself and on demand: the titlebar's
          pet and "Support the work" in the actions menu and in Help open it.
          It replaced the support window with the pet's beat game (Ivan,
          2026-12-08: "that window needs to replace the game window"). */}
      <SupportNoteHost
        blocked={isSupportNoteBlocked}
        hasContributed={dialogs.hasContributed}
        asked={dialogs.showSupportDialog}
        onAskedClose={() => dialogs.setShowSupportDialog(false)}
        onSupported={markContributed}
        // Development only: the button that calls this is compiled out of a
        // release build.
        onResetContribution={() => {
          localStorage.removeItem(SUPPORT_CONTRIBUTED_KEY);
          dialogs.setHasContributed(false);
        }}
      />

      {/* Last, and in this order, because these two are the only things that
          arrive over the top of the workspace on their own.

          The acknowledgement is second, and therefore in front. It is the
          only one of the pair that cannot be dismissed, and a gate drawn
          underneath a dialog it is holding focus away from is a window
          nobody can use: its focus lock would keep pulling focus out of the
          update notice, and its Escape handler would eat the key that
          notice closes on. Front-most is the only place a lock belongs. */}
      <MandatoryUpdateModal />
      {/* A suspended account, while it is signed in (premium 0105). */}
      <SuspensionScreen />
      {!gateOpen && isChoosingFeatures && (
        <FeaturesWelcome onDone={() => setChoosingFeatures(false)} />
      )}
      <DisclaimerGate onAccepted={closeGate} />
    </>
  );
};

export default ShellDialogs;
