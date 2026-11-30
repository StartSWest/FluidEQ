/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { type KeyboardEvent, useEffect, useId, useRef } from 'react';
import { hasTone } from 'common/tone';
import BandLayoutMenu from '../components/BandLayoutMenu';
import ClearEqButton from '../components/ClearEqButton';
import VoicingQuickPick from '../components/VoicingQuickPick';
import { OPEN_AUTO_EQ_EVENT } from '../eq/autoEq/autoEqOpen';
import SavedEqKeys from '../eq/autoEq/SavedEqKeys';
import EqToolGroup from '../eq/EqToolGroup';
import { cutCorners, isToneInUse } from '../eq/toneCuts';
import MenuIcon from '../icons/MenuIcon';
import { useFluidEqContext, useFluidEqLayers } from '../utils/FluidEqContext';
import { useTranslation } from '../utils/I18nContext';
import useEqualizerPower from '../utils/useEqualizerPower';
import MiniBands from './MiniBands';
import PlayerAddBand from './PlayerAddBand';
import PlayerIcon from './PlayerIcon';
import PlayerTone from './PlayerTone';
import PlayerToolRow from './PlayerToolRow';
import PlayerViewTools from './PlayerViewTools';
import type { TPlayerPage } from './PlayerMarkMenu';
import { type TPlayerSoundFace, usePlayerSound } from './playerLayout';
import useAmpTouchReport, { useAmpPresetReport } from './useAmpTouchReport';
import useRowNeed from './useRowNeed';

/** Your EQ first and the Tone after it, as the EQ page's tabs stand. */
const FACES: readonly TPlayerSoundFace[] = ['bands', 'tone'];

const FACE_ICON: Record<TPlayerSoundFace, 'eqBars' | 'waveform'> = {
  bands: 'eqBars',
  tone: 'waveform',
};

/**
 * Under the faders, the EQ page's Your EQ tools in the page's order (Ivan,
 * 2026-11-27: "same order as in the full app"): BANDS — how many, Add,
 * Clear, the saved EQs — and then the row's right half (`PlayerViewTools`).
 * Each one its glyph and its tooltip (Ivan, 2026-11-28: "on the bottom we do
 * all others as icons"; `PlayerToolRow`).
 */
const BandsTools = ({
  onOpenPage,
}: {
  onOpenPage: (page: TPlayerPage) => void;
}) => {
  const { t } = useTranslation();
  return (
    <PlayerToolRow>
      <EqToolGroup caption={t('eq.tools.bands')}>
        <BandLayoutMenu formatLabel={String} />
        <PlayerAddBand />
        <ClearEqButton label={t('eq.tools.clear')} />
        <SavedEqKeys />
      </EqToolGroup>
      <PlayerViewTools onOpenPage={onOpenPage} />
    </PlayerToolRow>
  );
};

/**
 * SOUND (Ivan, 2026-10-25): the one amp's equalizer, as a section that folds
 * to its head. The head reads as the EQ page's row, on one line: Your EQ with
 * its band count, the preset, the Tone with whether it is on (Ivan,
 * 2026-11-28: "your eq, presets, and tone like in the app on one line") —
 * after FluidEQ's own switch, and the fold at its right end, as Up next's
 * is. The preset is the flat preset menu and not a third face: "no es una
 * page, solo una option there, a flat option dropdown menu". Open: the
 * faders or the tone dials, and under them that tab's tools.
 *
 * No curve screen above the faders: the picture at the top of the amp is
 * already one (Ivan: "dont show double graph").
 */
const PlayerSound = ({
  onOpenPage,
}: {
  onOpenPage: (page: TPlayerPage) => void;
}) => {
  const { t } = useTranslation();
  const { filters, voicing } = useFluidEqContext();
  const { tone, eqCuts } = useFluidEqLayers();
  const power = useEqualizerPower();
  const { sound, setSound } = usePlayerSound();
  const headRef = useRef<HTMLDivElement>(null);
  // A touch of a fader or a dial shows the curves over the top panel
  // (`PlayerTuneCurves`).
  const bodyRef = useRef<HTMLDivElement>(null);
  useAmpTouchReport(bodyRef);
  useAmpPresetReport(voicing?.profileId ?? '');
  const tabRefs = useRef<Partial<Record<TPlayerSoundFace, HTMLButtonElement>>>(
    {},
  );
  const bodyId = useId();
  // The tabs give up what they hold, then their words, before the amp's
  // width has to rise for the head (`_miniPlayerEqRows.scss`).
  useRowNeed(headRef, 'soundHead', 2);

  // Asked for Auto EQ — the sound on the song's card, over the picture: the
  // section unfolds, and its Auto EQ button opens its panel over the amp
  // (`autoEqOpen.ts` asks every mounted button). Either face holds the
  // button, so the face stays as it is.
  useEffect(() => {
    const unfold = () => setSound({ isOpen: true });
    window.addEventListener(OPEN_AUTO_EQ_EVENT, unfold);
    return () => window.removeEventListener(OPEN_AUTO_EQ_EVENT, unfold);
  }, [setSound]);

  const isToneOn = isToneInUse(tone, eqCuts);
  const label: Record<TPlayerSoundFace, string> = {
    bands: t('eq.tabs.bands'),
    tone: t('eq.tone'),
  };
  // What each tab holds, as the page's tabs say it: every band, and On, Off
  // or where the cuts stand when they are all the Tone is doing.
  const meta: Record<TPlayerSoundFace, string> = {
    bands: String(Object.keys(filters).length),
    tone: isToneOn
      ? ((hasTone(tone) ? undefined : cutCorners(eqCuts)) ??
        t('eq.tabs.toneOn'))
      : t('eq.tabs.toneOff'),
  };

  // A tab opens the drawer too: picking what to see is asking to see it.
  const open = (face: TPlayerSoundFace) => {
    setSound({ face, isOpen: true });
    tabRefs.current[face]?.focus();
  };
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const at = FACES.indexOf(sound.face);
    const step: Record<string, number> = {
      ArrowRight: (at + 1) % FACES.length,
      ArrowLeft: (at + FACES.length - 1) % FACES.length,
      Home: 0,
      End: FACES.length - 1,
    };
    const next = step[event.key];
    if (next === undefined) {
      return;
    }
    event.preventDefault();
    open(FACES[next]);
  };

  return (
    <section
      className={`player-eq player-sound${sound.isOpen ? '' : ' is-folded'}`}
      aria-label={t('player.eq.aria')}
    >
      <div className="player-eq__keys player-sound__head" ref={headRef}>
        {/* FluidEQ's own switch leads the row, ahead of what it switches
            (Ivan, 2026-11-27: "put the EQ power button to the left"). */}
        <button
          type="button"
          className="player-sound__power"
          aria-pressed={power.isEnabled}
          aria-label={t('sidebar.systemEq')}
          title={t('player.eq.onHint')}
          disabled={power.isBlockingError}
          onClick={() => {
            power.toggle().catch(() => undefined);
          }}
        >
          <PlayerIcon name="power" />
        </button>
        <div
          className="eq-layer-tabs__list player-sound__tabs"
          role="tablist"
          aria-label={t('eq.tabs.aria')}
        >
          {FACES.map((face) => (
            <button
              key={face}
              ref={(element) => {
                tabRefs.current[face] = element ?? undefined;
              }}
              type="button"
              role="tab"
              className="eq-layer-tabs__tab"
              aria-selected={sound.isOpen && sound.face === face}
              aria-controls={bodyId}
              tabIndex={sound.face === face ? 0 : -1}
              title={label[face]}
              onClick={() => open(face)}
              onKeyDown={onKeyDown}
            >
              <MenuIcon name={FACE_ICON[face]} className="eq-toolbar__icon" />
              <span className="eq-layer-tabs__word">{label[face]}</span>
              <span
                className={`eq-layer-tabs__meta${
                  face === 'tone' && !isToneOn ? ' is-off' : ''
                }`}
              >
                {meta[face]}
              </span>
            </button>
          ))}
        </div>
        {/* Drawn between the two tabs, where the page has its Preset tab
            (`_miniPlayerSound.scss` orders the row): kept out of the tab
            list itself, which holds tabs and nothing else. */}
        <VoicingQuickPick />
        <button
          type="button"
          className="player-shelf__key player-sound__fold"
          aria-expanded={sound.isOpen}
          aria-controls={bodyId}
          aria-label={
            sound.isOpen ? t('player.sound.fold') : t('player.sound.unfold')
          }
          title={
            sound.isOpen ? t('player.sound.fold') : t('player.sound.unfold')
          }
          onClick={() => setSound({ isOpen: !sound.isOpen })}
        >
          <PlayerIcon
            name="fold"
            className="player-icon player-sound__chevron"
          />
        </button>
      </div>
      {/* A drawer that slides shut on the head and open again (Ivan,
          2026-10-25: "add nice animation on collapse expand"): the body stays
          laid out so it has a height to slide from, and is inert while shut,
          so nothing in it can be reached by the keyboard. */}
      <div
        className="player-sound__drawer"
        id={bodyId}
        role="tabpanel"
        inert={!sound.isOpen}
      >
        <div className="player-sound__body" ref={bodyRef}>
          {sound.face === 'bands' && (
            <>
              <MiniBands />
              <BandsTools onOpenPage={onOpenPage} />
            </>
          )}
          {sound.face === 'tone' && <PlayerTone onOpenPage={onOpenPage} />}
        </div>
      </div>
    </section>
  );
};

export default PlayerSound;
