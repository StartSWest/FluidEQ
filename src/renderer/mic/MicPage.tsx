/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Mic tab (Ivan, 2026-11-20): each microphone's own sound, played by the
 * FluidEQ Engine on the microphone itself so every app hears it. The mic on
 * the tab is Windows' mic for apps and calls (`common/windowsMic.ts`): the
 * effects are only in what an app records when it records this one.
 *
 * The header says only three things — which mic and whether it is live, a
 * picture of the voice, and the profile — and the stages sit on the DSP
 * page's own rail and cards below. The mic is always low lag, like game
 * mode, so the line under its name says what it adds.
 */

import { useEffect, useRef, useState } from 'react';
import { DevicePageProvider } from '../device/aheadDevices';
import {
  isMicProfileId,
  micProfileGroup,
  MIC_PROFILE_IDS,
  TMicProfileGroup,
  TMicProfileId,
} from '../../common/mic/micProfiles';
import type { TranslationKey } from '../../common/i18n';
import MenuIcon from '../icons/MenuIcon';
import { attachFluidEngine } from '../utils/audioEngineApi';
import { useTranslation } from '../utils/I18nContext';
import useWindowShown from '../utils/useWindowShown';
import { reportError } from '../utils/logger';
import { openWindowsSoundSettings } from '../utils/soundSettings';
import {
  useAudioEngineStatus,
  refreshAudioEngineStatus,
} from '../utils/useAudioEngineStatus';
import { useRailWidth } from '../library/LibraryRailSplitter';
import RichPick from '../widgets/RichPick';
import StudioRail, { useRailPinned } from '../widgets/StudioRail';
import {
  MIC_RAIL_INITIAL_WIDTH,
  MIC_RAIL_PINNED_KEY,
  MIC_RAIL_WIDTH_KEY,
} from './micRail';
import { useMicOpenStage } from './micOpenStage';
import MicStage from './MicStage';
import MicStageRail, { micStageOn, TMicStage } from './MicStageRail';
import MicDelayReadout from './MicDelayReadout';
import MicMonitor from './MicMonitor';
import micStageSwitch from './micStageSwitch';
import useMicEngineHealth from './useMicEngineHealth';
import { DspPresetScopeProvider } from '../dsp/presetScope';
import { ArrangedStages } from '../dsp/stageLayout';
import MicVoicePicture from './MicVoicePicture';
import MicLiveBar from './MicLiveBar';
import { micNotes } from '../../common/micFacts';
import useMicEffects from './useMicEffects';
import useMicFacts from './useMicFacts';
import useMicLevels, { TMicListen } from './useMicLevels';
import useMicSound from './useMicSound';
import MicOwnEffectsCard from './MicOwnEffectsCard';
import useMicOwnEffects from './useMicOwnEffects';
import useWindowSeesMic from './useWindowSeesMic';
import {
  IWindowsMic,
  windowsMicPlace,
  windowsMicToFollow,
} from '../../common/windowsMic';
import { LIVE_WORDS, PROFILE_GROUP_WORDS, PROFILE_WORDS } from './micWords';
import MicWindowsNotice from './MicWindowsNotice';
import useWindowsMic from './useWindowsMic';

const MicGlyph = () => (
  <MenuIcon name="microphoneSettings" className="rich-pick__glyph" />
);

type TSetup = 'idle' | 'working' | 'declined' | 'failed';

/** The live line while the tab's own recording is not yet heard. */
const LISTEN_WORDS: Record<Exclude<TMicListen, 'live'>, TranslationKey> = {
  idle: 'mic.state.opening',
  opening: 'mic.state.opening',
  'no-input': 'mic.state.noInput',
  blocked: 'mic.state.blocked',
  waiting: 'mic.state.waiting',
};

/** What the set-up notice says under its title, after each press. */
const SETUP_WORDS: Record<TSetup, TranslationKey> = {
  idle: 'mic.setup.body',
  working: 'mic.setup.body',
  declined: 'mic.setup.declined',
  failed: 'mic.setup.failed',
};

const MicPage = () => {
  const { t } = useTranslation();
  // Asked again on every visit: the list it carries is Windows' at the
  // moment the helper ran, and one read mid-restart listed no mics at all.
  const { status } = useAudioEngineStatus();
  const sound = useMicSound();
  const windowSeesMic = useWindowSeesMic();
  const isWindowShown = useWindowShown();
  const own = useMicOwnEffects(sound.mic);
  const { mic, microphones, entry } = sound;
  const [stage, setStage] = useMicOpenStage();
  const [setup, setSetup] = useState<TSetup>('idle');
  const railWidth = useRailWidth(MIC_RAIL_WIDTH_KEY, MIC_RAIL_INITIAL_WIDTH);
  const [isRailPinned, setRailPinned] = useRailPinned(MIC_RAIL_PINNED_KEY);
  const isFluid = status?.engine === 'fluid';
  const attached = isFluid && mic?.attached === true;
  const effects = useMicEffects(attached ? mic?.guid : undefined, status);
  // Windows' own settings around the mic: true of it under either engine,
  // attached or not, so asked for any mic on the tab.
  const around = useMicFacts(mic?.guid);
  // What stops or spoils the voice is said on the rail too: the card that
  // lists it is one stage of eleven, and a muted mic must not wait there.
  const aroundWarnings = around.facts
    ? micNotes(around.facts).filter((note) => note.tone === 'warn').length
    : 0;
  // The tab records the mic only where the engine can be on it: attached,
  // and Windows' enhancements not known to be off.
  const listening = attached && effects !== 'off';
  // Recorded for as long as the tab shows the mic, not for as long as each
  // status read agrees it is attached: a read that disagreed for a moment
  // closed the recording and opened it again, and every reopen is Windows
  // building the mic's effect again. Not attached, nothing is processed and
  // the line says why; the recording itself harms nothing.
  const levels = useMicLevels(
    mic?.guid,
    mic?.name ?? '',
    // Closed to the tray or minimised, nobody is looking at the mic: left
    // open, Windows went on showing it in use for as long as FluidEQ ran.
    mic !== undefined && isWindowShown,
    status,
  );
  const live = listening && levels.state === 'live';
  // The engine's own word on the mic: its delay stage by stage, Windows'
  // block, how often the cleaner fell behind.
  const health = useMicEngineHealth(attached ? mic?.guid : undefined);
  const { settings } = entry;
  const { voice } = settings;
  const gateDb =
    voice?.enabled && voice.gateEnabled ? voice.gateThresholdDb : undefined;

  // The tab's mic IS Windows' mic (`common/windowsMic.ts`): picking one makes
  // it Windows' for apps and calls, and a change made in Windows moves the tab.
  const windowsMic = useWindowsMic();
  const place = windowsMicPlace(mic?.guid, windowsMic.windows);
  const seenWindows = useRef<IWindowsMic | null | undefined>(undefined);
  const { select } = sound;
  useEffect(() => {
    // Weighed only once the helper has listed the mics: before that, the
    // answer is kept unread rather than spent on an empty list.
    if (windowsMic.windows === undefined || microphones.length === 0) {
      return;
    }
    const follow = windowsMicToFollow(
      seenWindows.current,
      windowsMic.windows,
      mic?.guid,
      microphones.map((each) => each.guid),
    );
    seenWindows.current = windowsMic.windows;
    if (follow) {
      select(follow);
    }
  }, [windowsMic.windows, microphones, mic?.guid, select]);

  if (!mic) {
    return (
      <div className="mic-page mic-page--empty">
        {/* Unseen until the window has asked Windows for its devices, so
            neither sentence flashes before the right one. */}
        <div
          className="mic-empty"
          style={
            windowSeesMic === undefined ? { visibility: 'hidden' } : undefined
          }
        >
          <MenuIcon name="microphoneSettings" className="mic-empty__icon" />
          {windowSeesMic ? (
            <>
              <h2 className="mic-empty__title">{t('mic.empty.backTitle')}</h2>
              <p className="mic-empty__body">{t('mic.empty.backBody')}</p>
              <button
                type="button"
                className="button small subtle"
                onClick={() => {
                  refreshAudioEngineStatus().catch((error: unknown) =>
                    reportError('looking for the microphones again', error),
                  );
                }}
              >
                {t('mic.empty.lookAgain')}
              </button>
            </>
          ) : (
            <>
              <h2 className="mic-empty__title">{t('mic.empty.title')}</h2>
              <p className="mic-empty__body">{t('mic.empty.body')}</p>
            </>
          )}
        </div>
      </div>
    );
  }

  const profileId = isMicProfileId(entry.profileId)
    ? entry.profileId
    : undefined;
  const profileName = (id: TMicProfileId) => t(PROFILE_WORDS[id].name);
  const liveLine = (() => {
    if (!isFluid) {
      return t('mic.notFluid.title');
    }
    if (!attached) {
      return t('mic.notSetUp');
    }
    if (effects === 'off') {
      return t('mic.effectsOff.short');
    }
    if (levels.state === 'live') {
      return t(LIVE_WORDS[place]);
    }
    return t(LISTEN_WORDS[levels.state]);
  })();
  const lineTone = (() => {
    // Live, and no app records it: heard here alone, which is not fine.
    if (live && (place === 'none' || place === 'calls')) {
      return ' is-warn';
    }
    if (live) {
      return ' is-live';
    }
    if (
      effects === 'off' ||
      levels.state === 'no-input' ||
      levels.state === 'blocked'
    ) {
      return ' is-warn';
    }
    return '';
  })();

  // Each delay-adding stage's share, as the engine measures it.
  const delayOf = (stage: string) => {
    const latency = health?.latency;
    const part = latency?.parts.find((each) => each.stage === stage);
    return latency && part && latency.rate > 0
      ? (part.frames * 1000) / latency.rate
      : undefined;
  };
  const measured = (health?.latency?.rate ?? 0) > 0;
  const delays: Partial<Record<TMicStage, number>> | undefined = measured
    ? {
        denoise: delayOf('restoration'),
        deEsser: delayOf('deEsser'),
        maximizer: delayOf('maximizer'),
      }
    : undefined;
  const toggleStage = (id: TMicStage) => {
    if (id === 'own') {
      own.switchTo(!own.state.on);
      return;
    }
    if (id === 'lowCut') {
      sound.switchLowCut(!micStageOn(settings, 'lowCut'));
      return;
    }
    sound.patch(micStageSwitch(id, settings));
    sound.commit();
  };
  const toggleMaster = () => {
    sound.patch({ enabled: !settings.enabled });
    sound.commit();
  };

  const setUp = () => {
    setSetup('working');
    attachFluidEngine(mic.guid)
      .then((result) => {
        if (result.ok) {
          setSetup('idle');
          return refreshAudioEngineStatus();
        }
        setSetup(result.declined ? 'declined' : 'failed');
        return undefined;
      })
      .catch((error: unknown) => {
        reportError('setting the engine up on a microphone', error);
        setSetup('failed');
      });
  };

  return (
    // The DSP page's and the Gaming Lab's frame: the stages down the studio
    // rail every such page shares, and the page beside it on the card,
    // scrolling inside itself (Ivan, 2026-11-22: "the mic page doesn't have
    // the card bg").
    <div className="mic-page">
      <StudioRail
        rail={railWidth}
        isPinned={isRailPinned}
        onPinnedChange={setRailPinned}
        heading={t('mic.tab')}
      >
        <MicStageRail
          heading={mic.name}
          active={stage}
          settings={settings}
          onSelect={setStage}
          onToggle={toggleStage}
          onMaster={toggleMaster}
          delays={delays}
          latest={levels.latest}
          live={live}
          ownEffects={{ on: own.state.on, available: own.available }}
          onOwnToggle={() => own.switchTo(!own.state.on)}
          ownWarnings={aroundWarnings}
        />
      </StudioRail>
      <div className="mic-page__main">
        <header className="mic-head">
          <div className="mic-head__who">
            <RichPick
              className="mic-head__pick"
              entries={microphones.map((each) => ({
                id: each.guid,
                name: each.name || each.guid,
                hint: each.attached ? t('mic.list.on') : t('mic.list.off'),
                group: 'mics',
                icon: <MicGlyph />,
              }))}
              groupLabel={() => t('mic.list.heading')}
              activeId={mic.guid}
              onPick={(guid) => {
                sound.select(guid);
                windowsMic.use(guid);
              }}
              placeholder={mic.name}
              placeholderIcon={<MicGlyph />}
              triggerAriaLabel={t('mic.label')}
              triggerTitle={t('mic.pickHint')}
            />
            <span className={`mic-head__live${lineTone}`} role="status">
              <span className="mic-head__lamp" aria-hidden="true" />
              {liveLine}
            </span>
          </div>
          <MicVoicePicture history={levels.history} gateDb={gateDb} />
          <div className="mic-head__sound">
            <RichPick
              className="mic-head__profile"
              entries={MIC_PROFILE_IDS.map((id) => ({
                id,
                name: profileName(id),
                hint: t(PROFILE_WORDS[id].hint),
                group: micProfileGroup(id),
                icon: <MicGlyph />,
              }))}
              groupLabel={(group) =>
                t(
                  PROFILE_GROUP_WORDS[group as TMicProfileGroup] ??
                    'mic.profile.group.use',
                )
              }
              activeId={profileId ?? ''}
              onPick={(id) => {
                if (isMicProfileId(id)) {
                  sound.pickProfile(id);
                }
              }}
              placeholder={
                profileId ? profileName(profileId) : t('mic.profile.label')
              }
              placeholderIcon={<MicGlyph />}
              triggerAriaLabel={t('mic.profile.label')}
              triggerTitle={t('mic.profile.pickHint')}
              triggerExtra={
                entry.tuned ? (
                  <span className="mic-head__tuned">
                    {t('mic.profile.tuned')}
                  </span>
                ) : undefined
              }
            />
            {entry.tuned && profileId && (
              <button
                type="button"
                className="button small subtle"
                onClick={() => sound.pickProfile(profileId)}
              >
                {t('mic.reset', { profile: profileName(profileId) })}
              </button>
            )}
          </div>
          <MicDelayReadout health={health} />
        </header>
        <div className="mic-page__body">
          {listening && (
            <MicLiveBar
              key={mic.guid}
              latest={levels.latest}
              live={live}
              gateRangeDb={
                gateDb === undefined ? undefined : voice?.gateRangeDb
              }
              cleanerOn={micStageOn(settings, 'denoise')}
              makeupDb={
                settings.dynamics.enabled
                  ? settings.dynamics.makeupDb
                  : undefined
              }
              limiterOn={settings.maximizer.enabled}
            >
              <MicMonitor key={mic.guid} stream={levels.stream} />
            </MicLiveBar>
          )}
          {isFluid && (
            <MicWindowsNotice
              mic={mic}
              place={place}
              windows={windowsMic.windows}
              microphones={microphones}
              setting={windowsMic.setting}
              onUse={windowsMic.use}
            />
          )}
          {attached && effects === 'off' && (
            <div className="mic-notice" role="status">
              <p className="mic-notice__text">
                <strong>{t('mic.effectsOff.title', { mic: mic.name })}</strong>
                <span>{t('mic.effectsOff.body')}</span>
              </p>
              <button
                type="button"
                className="button small"
                onClick={openWindowsSoundSettings}
              >
                {t('mic.effectsOff.button')}
              </button>
            </div>
          )}
          {isFluid && !mic.attached && (
            <div className="mic-notice" role="status">
              <p className="mic-notice__text">
                <strong>{t('mic.setup.title', { mic: mic.name })}</strong>
                <span>{t(SETUP_WORDS[setup])}</span>
              </p>
              <button
                type="button"
                className="button small"
                disabled={setup === 'working'}
                onClick={setUp}
              >
                {setup === 'working'
                  ? t('mic.setup.working')
                  : t('mic.setup.button')}
              </button>
            </div>
          )}
          {!isFluid && (
            <div className="mic-notice" role="status">
              <p className="mic-notice__text">
                <strong>{t('mic.notFluid.title')}</strong>
                <span>{t('mic.notFluid.body')}</span>
              </p>
            </div>
          )}

          {/* The borrowed DSP cards offer the Mic tab's own presets. */}
          <ArrangedStages>
            <DevicePageProvider value="mic">
              {stage === 'own' && (
                <div className="mic-stage dsp-stage">
                  <MicOwnEffectsCard
                    mic={mic}
                    press={own.press}
                    onSwitch={own.switchTo}
                    around={around}
                  />
                </div>
              )}
              {stage !== 'own' && (
                <DspPresetScopeProvider scope="mic">
                  <MicStage
                    stage={stage}
                    settings={settings}
                    isSystemWide={isFluid}
                    lowCutKept={sound.entry.lowCutKept}
                    onPatch={sound.patch}
                    onCommit={sound.commit}
                    onSwitchLowCut={sound.switchLowCut}
                    latest={levels.latest}
                    live={live}
                  />
                </DspPresetScopeProvider>
              )}
            </DevicePageProvider>
          </ArrangedStages>
        </div>
      </div>
    </div>
  );
};

export default MicPage;
