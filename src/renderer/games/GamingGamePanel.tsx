/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useState } from 'react';
import type { ErrorDescription } from '../../common/errors';
import { GAME_SOUND_PARTS } from '../../common/gameSoundParts';
import { gamingProfileOf, IGameProfile, TGameSource } from '../../common/games';
import {
  gamingProfileRef,
  IYoursGamingProfile,
  yoursGamingProfileId,
} from '../../common/gaming';
import type { TranslationKey } from '../../common/i18n/en';
import { turnDspStage } from '../dsp/dspStageSwitch';
import useCurveSwitch from '../dsp/useCurveSwitch';
import useHeadsetSwitch from '../dsp/useHeadsetSwitch';
import {
  persistDspSettings,
  readDspSettings,
  useDspSettings,
} from '../dsp/store';
import {
  readPresetEditSession,
  usePresetEditSession,
} from '../eq/ownPresets/presetEditSession';
import useOutputName from '../player/useOutputName';
import { useFluidEqContext } from '../utils/FluidEqContext';
import {
  deleteGameSound,
  renameGamingProfile,
  resetGameSound,
  saveGamingProfile,
  updateGamingProfile,
} from '../utils/gamingApi';
import { useTranslation } from '../utils/I18nContext';
import {
  GamingGameHead,
  GamingGameStatus,
  GamingProfilePick,
} from './GamingGameHead';
import GamingProfileEditStrip from './GamingProfileEditStrip';
import GamingSaveMenu from './GamingSaveMenu';
import GamingStageEditor, { patchPlayingRack } from './GamingStageEditor';
import GamingStageRail from './GamingStageRail';
import GamingStageWaiting from './GamingStageWaiting';
import { gamingProfileEntry } from './gamingCatalog';
import gameSeedFor from './gameSeed';
import { removeGameProfile, updateGameProfile } from './gameProfiles';
import {
  gamingStageIsOn,
  gamingStageSection,
  TGamingStage,
} from './gamingStages';
import {
  ensureGamingPeople,
  findGamingPeople,
  isGamingPeopleId,
  useGamingPeople,
  yoursOfPost,
} from './people/gamingPeople';
import {
  forgetTrialFor,
  tryOnGame,
  useGamingTrial,
} from './people/gamingTrial';
import { putGameSoundOn, putMusicSoundBack } from './useGameSound';
import {
  sayGameCopyChanged,
  sayGamingProfilesChanged,
  useGameCopySound,
  useGameTuned,
} from './useGamingData';
import useGamingProfileEdit from './useGamingProfileEdit';

const sourceKey = (source: TGameSource): TranslationKey =>
  `games.source.${source}` as TranslationKey;

interface IGamingGamePanelProps {
  game: IGameProfile;
  yours: readonly IYoursGamingProfile[];
  /** Whether this game's copy is the sound on now. */
  isLoaded: boolean;
  isPlaying: boolean;
}

/**
 * One game's own sound: where it came from, what has been tuned away from
 * that, and every part of it to tune, on one page (Ivan, 2026-11-02).
 */
const GamingGamePanel = ({
  game,
  yours,
  isLoaded,
  isPlaying,
}: IGamingGamePanelProps) => {
  const { t } = useTranslation();
  const { setGlobalError, filters } = useFluidEqContext();
  const rack = useDspSettings();
  const outputName = useOutputName();
  const tuned = useGameTuned(game.id, isLoaded);
  // The Curve part is the game's curve and its switch is the layer's.
  const curveSwitch = useCurveSwitch();
  const headsetSwitch = useHeadsetSwitch();
  const profileId = gamingProfileOf(game);
  const profile = gamingProfileEntry(profileId, yours, t);
  const yoursId = gamingProfileRef(profileId);
  // One of Yours this game started from, deleted since: nothing can be
  // updated, edited, reset to or compared with, so nothing offers to.
  const isGone = profile.kind === 'gone';
  /** The saved one of Yours the game plays from, while it is still there. */
  const own =
    yoursId?.kind === 'yours'
      ? yours.find((one) => one.id === yoursId.id)
      : undefined;
  const [stage, setStage] = useState<TGamingStage>('footsteps');
  const [busy, setBusy] = useState(false);
  const copySound = useGameCopySound(game.id, profileId, isLoaded);
  const people = useGamingPeople();
  const trial = useGamingTrial();
  const trying = trial?.gameId === game.id ? trial.shared : undefined;
  const profileEdit = useGamingProfileEdit();
  const isEditing = usePresetEditSession()?.gaming?.gameId === game.id;

  /*
   * A pick, a reset or the sound taken off while a copy of a profile is open
   * throws the copy away first, and its bar closes, as a pick does over a
   * preset's copy ("One Curve filter", frame 5). The work then reads the
   * rack from the store, never from this render: the draft's rack is gone.
   */
  const run = (work: () => Promise<void>) => {
    setBusy(true);
    const leaveDraft = readPresetEditSession()?.gaming
      ? profileEdit.throwAway()
      : Promise.resolve(undefined);
    leaveDraft
      .then(work)
      .catch((error: unknown) => setGlobalError(error as ErrorDescription))
      .finally(() => setBusy(false));
  };

  const seedOf = (id: string) => {
    const seed = gameSeedFor(id, readDspSettings());
    if (!seed) {
      throw new Error(`No Gaming profile to start ${game.name} from.`);
    }
    return seed;
  };

  /** The copy made again from a profile, heard at once if it is on. */
  const startFrom = (id: string) =>
    run(async () => {
      await resetGameSound(game.id, seedOf(id));
      sayGameCopyChanged();
    });

  const pickProfile = (picked: string) => {
    const shared = isGamingPeopleId(picked)
      ? findGamingPeople(picked)
      : undefined;
    // A post that is one of Yours already is that profile, picked as Yours
    // is: no trial over a profile that is the listener's own.
    const inYours = shared ? yoursOfPost(yours, shared.post) : undefined;
    const id = inYours ? yoursGamingProfileId(inYours.id) : picked;
    // A Community profile is tried first, never made the game's at once
    // (Ivan accepted the call on 2026-12-03); the bar over the Lab keeps it.
    if (isGamingPeopleId(id)) {
      if (shared && shared.id !== trying?.id) {
        run(() => tryOnGame(game, shared, readDspSettings(), isLoaded));
      }
      return;
    }
    if (id === profileId && !trying) {
      return;
    }
    // Another profile picked over a trial: the copy is made from it again,
    // and main lets the trial's backup go with the reset.
    forgetTrialFor(game.id);
    updateGameProfile(game.id, { profileId: id });
    startFrom(id);
  };

  /**
   * A part asked for while the game's sound is off: the sound put on, and
   * that part opened - from its Tune in the summary, or its row in the rail.
   */
  const tune = (part: TGamingStage) => {
    setStage(part);
    run(() => putGameSoundOn(game, readDspSettings()));
  };

  const playing = isLoaded
    ? {
        lamps: Object.fromEntries(
          GAME_SOUND_PARTS.map((part) => [
            part,
            gamingStageIsOn(part, rack, {
              hasBands: Object.values(filters).some((band) => band.gain !== 0),
              isCurveOn: curveSwitch.isOn,
              isHeadsetOn: headsetSwitch.isOn,
            }),
          ]),
        ),
        // The edit the part's own card switch makes: the rack's stages on the
        // rack playing now, which is this game's copy (`GamingRackStage`),
        // and the Curve on its layer.
        onToggle: (part: TGamingStage) => {
          const section = gamingStageSection(part);
          if (section) {
            turnDspStage(
              section,
              readDspSettings(),
              patchPlayingRack,
              persistDspSettings,
            );
          } else if (part === 'curve') {
            curveSwitch.toggle();
          } else if (part === 'headset') {
            headsetSwitch.toggle();
          }
        },
        hasSwitch: (part: TGamingStage) => {
          if (part === 'curve') {
            return curveSwitch.hasCurve;
          }
          // A correction to switch: none chosen yet has nothing to turn on.
          if (part === 'headset') {
            return headsetSwitch.hasCorrection;
          }
          return gamingStageSection(part) !== undefined;
        },
      }
    : undefined;

  return (
    <section className="gaming-panel" aria-label={game.name}>
      <GamingGameHead
        game={game}
        where={
          outputName
            ? t('gaming.game.where', {
                source: t(sourceKey(game.source)),
                output: outputName,
              })
            : t(sourceKey(game.source))
        }
        isPlaying={isPlaying}
        pick={
          <GamingProfilePick
            profileId={profileId}
            yours={yours}
            onPick={pickProfile}
            disabled={busy}
            isModified={!isGone && tuned.length > 0}
            onRevert={isGone ? undefined : () => startFrom(profileId)}
            community={{
              gameName: game.name,
              people: people.profiles,
              trying,
              onOpen: () => {
                ensureGamingPeople().catch(() => undefined);
              },
            }}
          />
        }
        actions={
          <>
            <GamingSaveMenu
              gameName={game.name}
              profileName={profile.name}
              isYours={own !== undefined}
              // While a copy is open its bar is the way to keep it or not.
              isBusy={busy || isEditing}
              onSaveNew={(name) =>
                run(async () => {
                  const saved = await saveGamingProfile(
                    game.id,
                    name,
                    game.name,
                  );
                  updateGameProfile(game.id, {
                    profileId: yoursGamingProfileId(saved.id),
                  });
                  sayGamingProfilesChanged();
                  sayGameCopyChanged();
                })
              }
              onUpdate={() =>
                run(async () => {
                  if (yoursId?.kind === 'yours') {
                    await updateGamingProfile(yoursId.id, game.id);
                    sayGamingProfilesChanged();
                    sayGameCopyChanged();
                  }
                })
              }
              onEdit={
                isLoaded && !trying && !isGone
                  ? () =>
                      run(async () => {
                        // One of Yours in place; a ready-made one, which
                        // cannot change, as a copy that becomes one of Yours.
                        await profileEdit.begin({
                          gameId: game.id,
                          gameName: game.name,
                          name: own
                            ? own.name
                            : t('eq.own.copyName', { name: profile.name }),
                          ...(own ? { yoursId: own.id } : {}),
                        });
                        setStage('curve');
                      })
                  : undefined
              }
              onReset={isGone ? undefined : () => startFrom(profileId)}
              rename={
                own
                  ? {
                      target: 'profile',
                      current: own.name,
                      // The game's copy loses a name of its own with it:
                      // two names for one sound is what made a rename look
                      // like it did nothing (Ivan, 2026-12-08).
                      onRename: (name) =>
                        run(async () => {
                          await renameGamingProfile(own.id, name);
                          updateGameProfile(game.id, { copyName: undefined });
                          sayGamingProfilesChanged();
                        }),
                    }
                  : {
                      target: 'copy',
                      current: game.copyName ?? profile.name,
                      onRename: (name) =>
                        updateGameProfile(game.id, { copyName: name }),
                    }
              }
              // Not while somebody's profile is tried: the head names that
              // one, and Share would send the game's own.
              share={
                own && !trying
                  ? { profile: own, isTuned: tuned.length > 0 }
                  : undefined
              }
              onDelete={() =>
                run(async () => {
                  await deleteGameSound(game.id);
                  removeGameProfile(game.id);
                })
              }
            />
            {isLoaded ? (
              <button
                type="button"
                className="button small"
                title={t('gaming.action.unloadHint')}
                disabled={busy}
                onClick={() => run(putMusicSoundBack)}
              >
                {t('gaming.action.unload')}
              </button>
            ) : (
              <button
                type="button"
                className="button small"
                title={t('gaming.action.tryHint', { game: game.name })}
                disabled={busy}
                onClick={() =>
                  run(() => putGameSoundOn(game, readDspSettings()))
                }
              >
                {t('gaming.action.try')}
              </button>
            )}
          </>
        }
      />

      <GamingGameStatus
        tuned={tuned}
        profileName={profile.name}
        copyName={game.copyName}
        isGone={isGone}
      />

      <GamingProfileEditStrip gameId={game.id} />

      <div className="dsp-body gaming-panel__body">
        <GamingStageRail
          active={isLoaded ? stage : undefined}
          onSelect={isLoaded ? setStage : tune}
          playing={playing}
          tuned={tuned}
        />
        {isLoaded ? (
          <GamingStageEditor stage={stage} gameName={game.name} />
        ) : (
          <GamingStageWaiting
            game={game}
            sound={copySound}
            tuned={tuned}
            isBusy={busy}
            onTune={tune}
          />
        )}
      </div>
    </section>
  );
};

export default GamingGamePanel;
