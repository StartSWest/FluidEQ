/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useRef, useState } from 'react';
import { IDspSettings, clampDspSettings } from '../../common/dsp/chain';
import DspStageCards from './DspStageCards';
import { useDspPageRoomLive } from './useRoomLive';
import DspChainPresetBar from './DspChainPresetBar';
import SoundChatColumn from '../soundChat/SoundChatColumn';
import { useSoundChat } from '../soundChat/soundChatStore';
import DspRackSwitches from './DspRackSwitches';
import DspScopeNotice from './DspScopeNotice';
import TitleRate from '../components/TitleRate';
import DspSideTabs from './DspSideTabs';
import { useRailWidth } from '../library/LibraryRailSplitter';
import {
  StudioRailPin,
  StudioRailUnderBar,
  useRailPinned,
} from '../widgets/StudioRail';
import OutputEditingNotice from '../OutputEditingNotice';
import { mainEqSilent, rackSuspension, useRackGate } from './rackPlacement';
import { TDspSection } from './sections';
import { useDspRail, useOpenSectionRequests } from './useDspRail';
import useRackPower from './useRackPower';
import { useTranslation } from '../utils/I18nContext';
import { useOutputEditor } from '../utils/outputEditor';
import {
  refreshAudioEngineStatus,
  useKnownAudioEngineStatus,
} from '../utils/useAudioEngineStatus';
import {
  useListenedDelay,
  useListenedOutput,
} from '../utils/useListenedOutput';
import {
  TDspEngineState,
  publishSystemDspChain,
  useDspNativeState,
  useDspSampleRate,
} from './store';
import '../styles/Dsp.scss';
import {
  DSP_RAIL_PINNED_KEY,
  DSP_RAIL_WIDTH_KEY,
  readOpenDspSection,
  writeOpenDspSection,
} from './openSection';
import useNativeMeters from './useNativeMeters';
import useBarWords from './useBarWords';
import { usePlaybackOwner } from '../audio/playbackOwner';
import { useTransportIdentitySources } from '../audio/transportSource';
import { useRemoteAudioReceiving } from '../remoteAudio/remoteAudioValueContext';
import { editedRack } from '../../common/dsp/rackEdited';

interface IDspPanelProps {
  settings: IDspSettings;
  /** Applied immediately, so a drag is audible while it happens. */
  onChange: (next: IDspSettings) => void;
  /** Called when a knob is released — this is where the value is saved. */
  onCommit: () => void;
  /**
   * What the engine is doing, in three states rather than two.
   *
   * `idle` is not a failure and must not read as one: the engine lives in
   * `LibraryPlayerProvider`, which does not mount until the Library has been
   * opened, so opening this tab first leaves it genuinely unstarted.
   */
  engineState: TDspEngineState;
  /**
   * Open the engine dialog from the scope notice.
   *
   * Optional because the dialog does not exist yet: the link renders only
   * once something can answer it, so the page never offers a control that
   * does nothing.
   */
  onOpenEngineDialog?: () => void;
}

/**
 * The sections that own an isolate switch. Each id IS its settings key.
 *
 * One list rather than a branch per stage, because a branch per stage is what
 * shipped broken: the two clearing paths below named denoise, EQ and the
 * Exciter, and neither was extended when Bass Forge and Bass Punch grew
 * isolate switches of their own. Leaving either page with the monitor on left
 * the whole rack playing that stage's contribution and nothing else, with the
 * switch that did it out of sight.
 *
 * `readStored` in `store.ts` already drops all six on load, which is the
 * evidence this list is the one that fell behind rather than the other.
 */
const ISOLATING_SECTIONS = [
  'denoise',
  'deEsser',
  'eq',
  'knobEq',
  'footsteps',
  'exciter',
  'bassForge',
  'bassPunch',
] as const;

type TIsolatingSection = (typeof ISOLATING_SECTIONS)[number];

const isIsolatingSection = (id: TDspSection): id is TIsolatingSection =>
  (ISOLATING_SECTIONS as readonly TDspSection[]).includes(id);

const isSoloing = (of: IDspSettings) =>
  ISOLATING_SECTIONS.some((section) => of[section].isolate);

const withoutIsolate = (from: IDspSettings): IDspSettings => ({
  ...from,
  denoise: { ...from.denoise, isolate: false },
  deEsser: { ...from.deEsser, isolate: false },
  eq: { ...from.eq, isolate: false },
  knobEq: { ...from.knobEq, isolate: false },
  footsteps: { ...from.footsteps, isolate: false },
  exciter: { ...from.exciter, isolate: false },
  bassForge: { ...from.bassForge, isolate: false },
  bassPunch: { ...from.bassPunch, isolate: false },
});

/**
 * The DSP chain's controls.
 *
 * The scope notice is visible text in the header rather than a tooltip, and
 * that is not decoration. Every other pill in the EQ group configures
 * Equalizer APO and therefore all system audio; this one processes only what
 * FluidEQ itself plays. A user who assumes otherwise does not report a
 * misunderstanding — they report the feature as broken.
 */
const DspPanel = ({
  settings,
  onChange,
  onCommit,
  engineState,
  onOpenEngineDialog,
}: IDspPanelProps) => {
  const { t } = useTranslation();
  const { open: isTuning } = useSoundChat();
  // Which engine is carrying the audio, which decides whether the rack this
  // page edits runs on everything or only on the Library player. Read from
  // what the window holds rather than asked on every opening of the tab: each
  // ask ran the engine helper, a registry probe and a hash of the engine files
  // for the answer `AppContent` keeps current, and every action that changes
  // the engine re-reads it there.
  const audioEngine = useKnownAudioEngineStatus();
  const isSystemWide = audioEngine?.engine === 'fluid';
  useEffect(() => {
    // Opening this page under the engine is the moment to make sure the rack
    // on disk is the rack in this window. Everything else only sends when a
    // control moves, which is no help to a machine whose rack file was never
    // written or was written by a different installation.
    if (isSystemWide) {
      publishSystemDspChain();
    }
  }, [isSystemWide]);
  useEffect(() => {
    // `DeviceProfiles` raises this whenever Windows moves the default output,
    // and a reattach is also how this window finds out the engine itself
    // changed — main can switch engines while this tab is open, and nothing
    // else here would notice. Re-fetching is what lets `isSystemWide` above
    // flip and republish the rack.
    const onOutputChanged = () => {
      refreshAudioEngineStatus();
    };
    window.addEventListener('fluideq-output-changed', onOutputChanged);
    return () => {
      window.removeEventListener('fluideq-output-changed', onOutputChanged);
    };
  }, []);
  /**
   * Native analysis belongs to the surface that draws it.
   *
   * Keeping this beside the player left three FFTs, a scope capture, large
   * host frames and every meter-store write running while the DSP tab was not
   * mounted. This panel is mounted only while its tab is visible, so its
   * lifetime is the exact demand signal the host needs.
   */
  useNativeMeters();
  const { room } = settings;
  /**
   * Which channels the rack is actually on, which is not always the switch.
   *
   * The Room folds every channel of the output around the listener's head, so
   * it takes all of them however the switch is set — see `encodeChainSettings`,
   * which is where the rack itself is told. The header shows what is
   * happening rather than what was asked for.
   */
  const allChannels = settings.surround.allChannels || room.enabled;
  const listened = useListenedOutput(isSystemWide, 'editor');
  const roomLive = useDspPageRoomLive(listened, settings);
  const delay = useListenedDelay(listened);
  /**
   * The rate the filters will actually run at, from the engine.
   *
   * Not a nominal 48 kHz: the same shelf placed at 16 kHz behaves differently
   * at 44.1 than at 48, and that difference is precisely what a curve drawn
   * from coefficients exists to show. Drawing at a rate the audio is not using
   * would hide the one error the display is for.
   */
  const sampleRate = useDspSampleRate();
  const nativeState = useDspNativeState();
  const playingOwner = usePlaybackOwner();
  const sources = useTransportIdentitySources();
  // One flag and not the whole Share Audio value, which changes with every
  // network sample and redrew this entire page four times a second while a
  // connection was up.
  const remoteAudioReceiving = useRemoteAudioReceiving();
  /**
   * Library playback wins even while another computer's sound plays here:
   * a link describes a connection, not the source feeding the native rack.
   * Requiring an ownership claim also locked out a paused/cued Library deck
   * and the gap before native playback publishes its claim. Keep that deck
   * editable unless another source has actually taken over. The Library's
   * published play state covers the native handoff without relying on DOM
   * events from its deliberately paused fallback element.
   */
  const hasLibraryPlayback =
    playingOwner === 'library' ||
    (playingOwner === undefined &&
      (sources.library?.isPlaying === true ||
        (sources.library !== undefined &&
          sources.system?.isPlaying !== true &&
          !remoteAudioReceiving)));
  /**
   * Whether the rack a listener can actually turn on and off right now.
   *
   * Under FluidEQ Engine the chain runs inside audiodg.exe, independent of
   * whatever this window's Library deck is doing — the whole point of the
   * system-wide rack is that it keeps running with nothing playing. Gating it
   * on `hasLibraryPlayback` regardless of engine left every control on this
   * page — the preset bar, the master switch, the "Enabled" readout, every
   * stage — dimmed on a fresh window under the engine, while the pill above
   * them was already saying the rack ran on everything. Equalizer APO keeps
   * the original rule: that rack only exists inside the Library player's own
   * host, so it is live only while that host is actually engaged.
   */
  // And under the FluidEQ Engine, not while it is off: FluidEQ switched off
  // or the engine not running leaves the rack running nowhere, and a page
  // whose every control still answered would say otherwise.
  const gate = useRackGate();
  const { editor, main } = useOutputEditor();
  const editingAnotherOutput = isSystemWide && editor?.device.id !== main?.id;
  // The main output's engine warning must not lock a healthy secondary rack.
  const suspension = rackSuspension(
    editingAnotherOutput
      ? {
          ...gate,
          engineOff: listened.known && !listened.output?.processing,
        }
      : gate,
  );
  const isRackEngaged =
    suspension === undefined &&
    (isSystemWide || (hasLibraryPlayback && nativeState === 'engaged'));
  const isRackLive = settings.enabled && isRackEngaged;
  /**
   * Availability only gates the controls. The saved sound and host lifetime
   * survive a source change; tearing the engine down around a pause caused
   * multiplying processes and doubled audio.
   */
  const areControlsUsable = isRackLive;
  // No headroom meter here: it is published with every host frame, a hundred
  // times a second, and subscribing to it at this level re-rendered the
  // header, the rail and whichever processor was open on every one of them —
  // measured at 90–100 renders a second on every page, Master or not. The
  // Master page's graph, the one thing that shows it, reads it itself.
  // Which processor has the page. Local state: it is where the user is
  // looking, not part of the chain, and nothing outside this panel needs it.
  // Where it was left, not where the rack starts: see `openSection.ts`.
  const [section, setSection] = useState<TDspSection>(() =>
    readOpenDspSection('normalizer'),
  );
  // The Curve and the headset correction are the main EQ's, with switches that
  // work with the rack off and under Equalizer APO (`presetCurve.ts`): in
  // reach unless the main EQ plays nowhere either.
  const isEqSilent = mainEqSilent(suspension);
  let isStageDisabled = !areControlsUsable;
  if (section === 'curve' || section === 'headset') {
    isStageDisabled = isEqSilent;
  } else if (section === 'crossfade') {
    isStageDisabled = !hasLibraryPlayback;
  }
  // The chain's rail: its dragged width and its pin, each remembered.
  const rail = useRailWidth(DSP_RAIL_WIDTH_KEY);
  const [isRailPinned, setRailPinned] = useRailPinned(DSP_RAIL_PINNED_KEY);
  // The chain's actions say their words while the bar's line has the room;
  // short of room with glyphs alone, its caption goes too (`is-tight`).
  const bar = useBarWords(t, undefined, 2);

  /**
   * Isolate is an audition state owned by the page that exposes its switch.
   *
   * Keep the latest external-store snapshot for the panel-unmount cleanup. A
   * user can leave the whole DSP workspace without first changing the local
   * section, and ordinary playback must be restored in that path too.
   */
  const latest = useRef({ settings, onChange, onCommit });
  latest.current = { settings, onChange, onCommit };
  useEffect(
    () => () => {
      const {
        settings: last,
        onChange: change,
        onCommit: commit,
      } = latest.current;
      if (!isSoloing(last)) {
        return;
      }
      change(withoutIsolate(last));
      commit();
    },
    [],
  );

  /** Every change passes through the shared settings trust boundary. */
  const patch = (next: Partial<IDspSettings>, preservePreset = false) =>
    onChange(
      clampDspSettings({
        ...settings,
        ...next,
        ...(preservePreset ? {} : editedRack(settings)),
      }),
    );

  /**
   * Clear the monitor before its control disappears behind another page.
   *
   * Gated on the section being LEFT owning the solo, not on any stage having
   * one: a solo can only be switched on from its own page, so the two are
   * almost always the same thing — but firing on the wider condition also
   * fires when a page is ENTERED, which puts a settings write in front of the
   * user's next click and changes what that click reports back.
   *
   * `preservePreset` is set, because leaving a page is not editing it. Without
   * it `patch` blanks the CHAIN's `presetId` — so switching tabs with a
   * monitor on marked the whole rack Custom. Each card's own Isolate switch
   * already bypasses `patch` for exactly this reason.
   */
  const selectSection = (next: TDspSection) => {
    if (next === section) {
      return;
    }
    if (isIsolatingSection(section) && settings[section].isolate) {
      patch(withoutIsolate(settings), true);
      onCommit();
    }
    setSection(next);
    writeOpenDspSection(next);
  };

  // Through `selectSection`, so a solo is let go on the way past as a
  // click on the rail lets it go.
  useOpenSectionRequests(selectSection);
  const rows = useDspRail(settings, patch, onCommit);
  const togglePower = useRackPower(settings, patch, onCommit);

  return (
    // THE LIBRARY'S LAYOUT (Ivan, 2026-11-19: "que luzca como la librería
    // ... limpias, clear y sin tantas líneas ni borders"): the chain down a
    // rail on the card's own tone, parted by its hairline, resizable and
    // folding to its glyphs, and the page beside it with no card inside the
    // card.
    //
    // THE WHOLE CHAIN'S BAR CROSSES THE CARD over the rail and the page
    // (Ivan, the same day: "we need to separate the two, which is root from
    // each filter"). It used to be the page's first row with the stage's
    // head under it, two rows of the same field, arrows and buttons; now the
    // pin, the page's name and rate, the chain's preset and the rack's
    // switches stand over everything they govern, parted from it by one
    // hairline, and under that line everything is the open filter's.
    <div className="dsp-studio">
      <header
        className={`dsp-header dsp-studio__bar${
          bar.showWords ? ' has-words' : ''
        }${bar.tight ? ' is-tight' : ''}`}
      >
        <div className="dsp-header-line" ref={bar.lineRef}>
          <div className="dsp-studio__bar-lead">
            <StudioRailPin
              isPinned={isRailPinned}
              onPinnedChange={setRailPinned}
            />
            <h2 className="dsp-title">
              {t('dsp.title')}
              {engineState === 'running' && isRackEngaged ? (
                <TitleRate rate={sampleRate} />
              ) : undefined}
            </h2>
          </div>
          <DspChainPresetBar
            settings={settings}
            disabled={!isRackEngaged}
            onChange={onChange}
            onCommit={onCommit}
          />
          <DspRackSwitches
            isSystemWide={isSystemWide}
            engineVersion={audioEngine?.fluid.dllVersion}
            reportedGameMode={listened.output?.gameMode}
            delay={delay}
            allChannels={allChannels}
            isRoomOn={room.enabled}
            isRackEngaged={isRackEngaged}
            isRackLive={isRackLive}
            onToggleSurround={() => {
              patch({
                surround: { allChannels: !settings.surround.allChannels },
              });
              onCommit();
            }}
            onTogglePower={togglePower}
          />
        </div>
      </header>
      <StudioRailUnderBar
        rail={rail}
        isPinned={isRailPinned}
        onPinnedChange={setRailPinned}
      >
        <DspSideTabs
          active={section}
          onSelect={selectSection}
          filtersDisabled={!areControlsUsable}
          eqLayersDisabled={isEqSilent}
          playbackDisabled={!hasLibraryPlayback}
          onToggle={rows.onToggle}
          enabled={rows.enabled}
          changed={rows.changed}
        />
      </StudioRailUnderBar>
      <div className="dsp-panel dsp-studio__main">
        <div className="dsp-header-notices">
          <OutputEditingNotice />
          <DspScopeNotice
            status={audioEngine}
            suspension={suspension}
            isRackEngaged={isRackEngaged}
            onOpenEngineDialog={onOpenEngineDialog}
          />
          {engineState === 'failed' ? (
            <p className="dsp-unavailable">{t('dsp.unavailable')}</p>
          ) : undefined}
          {/* At the page's head rather than in the Master card, where it used to be.
              The card is one of eight side-tab sections, so the notice was only
              ever seen by a user who happened to open Master — and a failure the
              listener cannot see is the failure being silent.

              `alert`, not `status`, and red rather than amber, because it is an
              error: every stage is off. It said the EQ, dynamics and limiter
              "still apply" long after `useDspEngine` made the worklet a permanent
              passthrough, so the one line whose whole job is to tell the listener
              what is happening to their music was the last thing still claiming
              there was a fallback.

              Suppressed when the browser audio graph has failed too, because
              then `dsp.unavailable` directly above says the same thing and two
              red paragraphs saying it twice is worse than one saying it once.

              And not under the FluidEQ Engine. There the rack runs in the engine
              and its controls stay live; a Library player whose own engine failed
              plays through its media elements while the engine keeps the rack
              running on that sound (see `rackPlacement.ts`). A line saying every
              stage is off and the controls are disabled was false twice over. */}
          {nativeState === 'failed' &&
          engineState !== 'failed' &&
          !isSystemWide ? (
            <p className="dsp-engine-down" role="alert">
              {t('dsp.engineDown')}
            </p>
          ) : undefined}
        </div>

        <div
          className={`dsp-stage${isStageDisabled ? ' is-disabled' : ''}`}
          inert={isStageDisabled ? true : undefined}
          aria-disabled={isStageDisabled}
        >
          <DspStageCards
            section={section}
            settings={settings}
            onPatch={patch}
            onCommit={onCommit}
            isSystemWide={isSystemWide}
            roomLive={roomLive}
          />
        </div>
      </div>
      {/* Tune with AI, in a pane of its own beside the page. */}
      <SoundChatColumn isOpen={isTuning} />
    </div>
  );
};

export default DspPanel;
