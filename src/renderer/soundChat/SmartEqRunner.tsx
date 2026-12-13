/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useEffectEvent } from 'react';
import log from 'electron-log/renderer';
import { clampDspSettings, type IEqSettings } from '../../common/dsp/chain';
import { DSP_PRESETS } from '../../common/dsp/presets';
import type { Translate } from '../../common/i18n';
import type { TranslationKey } from '../../common/i18n/en';
import {
  playsSoundDraft,
  type ISoundDraftCard,
  type ISoundDraftCheck,
  type ISoundMeasureCard,
  type TSoundKept,
} from '../../common/soundChat/soundChat';
import { soundDraftRows } from '../../common/soundChat/soundDraft';
import { genreOfTags } from '../../common/smartPreset/smartGenre';
import {
  SMART_CHECK_ROUNDS,
  buildSmartPreset,
  smartNeutralStart,
  smartProfile,
  smartTrimAfter,
  type ISmartPreset,
  type ISmartTrim,
} from '../../common/smartPreset/smartPreset';
import type { TSmartWhy } from '../../common/smartPreset/smartRack';
import type { ISmartSound } from '../../common/smartPreset/smartRun';
import {
  NONE_CHAIN_ID,
  dspPresetName,
  resolveDspPreset,
  resolveDspPresetCurve,
} from '../dsp/dspPresetCatalog';
import { curveGainDb, genreNotesFor } from '../dsp/genreNotesModel';
import type { TDustCurve } from '../graph/dustSource';
import { readDspSettings } from '../dsp/store';
import { ensureUserDspPresetsLoaded } from '../dsp/userDspPresets';
import { useFluidEqLayers } from '../utils/FluidEqContext';
import { useTranslation } from '../utils/I18nContext';
import { useKnownAudioEngineStatus } from '../utils/useAudioEngineStatus';
import {
  forgetSoundSaved,
  keepSoundPlaying,
  readSoundChat,
  setSoundKeepFor,
} from './soundChatStore';
import { keepForOf } from './soundKeepFor';
import soundDraftWords from './soundDraftWords';
import { heardCurve, playSoundDraft, soundBefore } from './soundSound';
import {
  patchSmartRun,
  readSmartEq,
  setSmartRun,
  useSmartEq,
  type ISmartRun,
  type TSmartStyleFrom,
} from './smartEqStore';
import {
  beginTuneDust,
  endTuneDust,
  heardTuneDust,
  holdTuneDust,
  isTuneDustDrawn,
  settleTuneDust,
  whenTuneDustArrived,
} from './tuneDust';
import { openSmartEq } from './smartEqOpen';

/** A draft's curve as the graph's points gather onto it (`tuneDust.ts`). */
const dustCurveOf =
  (curve: IEqSettings | undefined): TDustCurve =>
  (frequencies, into) => {
    for (let index = 0; index < frequencies.length; index += 1) {
      // eslint-disable-next-line no-param-reassign -- the dust's scratch buffer is the point
      into[index] = curve?.enabled ? curveGainDb(curve, frequencies[index]) : 0;
    }
  };

/**
 * Smart EQ making a preset, wherever the member is: main measures the
 * record, the rules decide (`common/smartPreset`), the preset is checked on
 * a song against the sound from before, and it is put on as the sound
 * chat's draft - the same draft, through the same doors
 * (`soundSound.ts`), so Before / Draft, Keep, Bring back and the DSP
 * page's list are the ones Tune with AI has. Mounted with the app, it draws
 * nothing: its pane is `SmartEqPane.tsx`.
 */

const MINUS = String.fromCharCode(0x2212);
const said = (value: number): string =>
  value < 0 ? `${MINUS}${Math.abs(value).toFixed(1)}` : value.toFixed(1);

const RETOUCH_WORDS = {
  warmer: 'smartPreset.retouch.warmer',
  brighter: 'smartPreset.retouch.brighter',
  moreBass: 'smartPreset.retouch.moreBass',
  lessBass: 'smartPreset.retouch.lessBass',
  gentler: 'smartPreset.retouch.gentler',
  stronger: 'smartPreset.retouch.stronger',
} as const satisfies Record<string, TranslationKey>;

/** A rule's reason, in the member's language, with its measured figure. */
const whyInWords = (why: TSmartWhy, t: Translate): string => {
  switch (why.code) {
    case 'excess':
      return t('smartPreset.why.excess', { db: said(why.db) });
    case 'lack':
      return t('smartPreset.why.lack', { db: said(why.db) });
    case 'retouch':
      return t('smartPreset.why.retouch', {
        name: t(RETOUCH_WORDS[why.which]),
      });
    case 'style':
      return t(
        why.halved ? 'smartPreset.why.styleHalved' : 'smartPreset.why.style',
      );
    case 'wide':
      return t('smartPreset.why.wide', { db: said(why.db) });
    case 'bright':
      return t('smartPreset.why.bright', { db: said(why.db) });
    case 'deep':
      return t('smartPreset.why.deep', { db: said(why.db) });
    case 'sibilant':
      return t('smartPreset.why.sibilant', { db: said(why.db) });
    case 'level':
      return t(
        why.lu > 0 ? 'smartPreset.why.louder' : 'smartPreset.why.quieter',
        {
          lu: said(Math.abs(why.lu)),
        },
      );
    default:
      return t('smartPreset.why.peak', { dbtp: said(why.dbtp) });
  }
};

/** Two songs' checks as the one a card shows: the worse of each figure. */
const worstOf = (
  checks: readonly ISoundDraftCheck[],
): ISoundDraftCheck | undefined => {
  const [first] = checks;
  if (!first) {
    return undefined;
  }
  return checks.slice(1).reduce(
    (worst, check) => ({
      title: `${worst.title} · ${check.title}`,
      truePeakDbtp: Math.max(worst.truePeakDbtp, check.truePeakDbtp),
      crestDb: Math.min(worst.crestDb, check.crestDb),
      againstBeforeLu:
        Math.abs(check.againstBeforeLu) > Math.abs(worst.againstBeforeLu)
          ? check.againstBeforeLu
          : worst.againstBeforeLu,
    }),
    first,
  );
};

const bridge = () => window.electron?.ipcRenderer;

const SmartEqRunner = () => {
  const { t } = useTranslation();
  const layers = useFluidEqLayers();
  const status = useKnownAudioEngineStatus();
  const { asked } = useSmartEq();

  const make = useEffectEvent(async (token: number) => {
    const isMine = () => readSmartEq().asked === token;
    const { ask, run: was } = readSmartEq();
    if (!ask) {
      return;
    }
    // The record, measured - or the one already measured, made again.
    let run: ISmartRun;
    if (ask.what === 'new') {
      // Said before anything is waited for: the press shows from its first
      // moment, and a failure on the way has a run to be told on. Set after
      // the presets were read, a failed read left the pane as if nothing had
      // been pressed.
      run = {
        subject: ask.subject,
        phase: 'measuring',
        retouch: {},
        ...(ask.land ? { land: true } : {}),
      };
      setSmartRun(run);
      forgetSoundSaved();
      beginTuneDust('smart');
      await ensureUserDspPresetsLoaded();
      if (!isMine()) {
        return;
      }
      const measured = await bridge()?.smartEqMeasure?.(ask.subject.reference);
      if (!isMine()) {
        return;
      }
      if (!measured?.ok) {
        setSmartRun({
          subject: ask.subject,
          phase: 'failed',
          retouch: {},
          failure: measured?.reason ?? 'failed',
        });
        return;
      }
      const style = genreOfTags(measured.genres) ?? '';
      const styleFrom: TSmartStyleFrom = style ? 'tags' : 'none';
      const measureCard: ISoundMeasureCard = {
        card: 'measure',
        basis: 'measured',
        title: measured.title,
        ...(measured.artist ? { artist: measured.artist } : {}),
        ...(measured.total > 1
          ? {
              album: t('smartPreset.measured.songs', {
                count: String(measured.songs.length),
                total: String(measured.total),
              }),
            }
          : {}),
        figures: measured.figures,
      };
      run = { ...run, measured, style, styleFrom, measureCard };
    } else {
      if (!was?.measured) {
        return;
      }
      await ensureUserDspPresetsLoaded();
      // The draft made before stays on its card until the next one plays.
      const { failure: _failure, ...kept } = was;
      run = {
        ...kept,
        ...(ask.style !== undefined
          ? { style: ask.style, styleFrom: ask.style ? 'member' : 'none' }
          : {}),
        ...(ask.retouch ? { retouch: ask.retouch } : {}),
      };
    }
    const { measured } = run;
    if (!measured) {
      return;
    }
    setSmartRun({ ...run, phase: 'building' });

    // The sound to come back to: the one from before the first draft, kept
    // for as long as a draft of it is playing (as the chat keeps it).
    const { kept } = readSoundChat();
    const isDraftPlaying = playsSoundDraft(readDspSettings());
    const before = kept && isDraftPlaying ? kept.before : soundBefore(layers);
    const beforeCurve =
      kept && isDraftPlaying ? before.layer.curve : heardCurve(layers);
    const beforeSound: ISmartSound = {
      settings: before.settings,
      ...(beforeCurve ? { curve: beforeCurve } : {}),
    };

    const styleSettings = run.style
      ? resolveDspPreset(run.style, before.settings)
      : undefined;
    const none = resolveDspPreset(NONE_CHAIN_ID, before.settings);
    const startSettings =
      styleSettings ?? (none ? smartNeutralStart(none) : undefined);
    if (!startSettings) {
      setSmartRun({ ...run, phase: 'failed', failure: 'failed' });
      return;
    }
    const start = {
      settings: startSettings,
      curve:
        styleSettings && run.style
          ? resolveDspPresetCurve(run.style)
          : undefined,
    };
    const factory = DSP_PRESETS.find((preset) => preset.id === run.style);
    const from =
      styleSettings && factory
        ? dspPresetName(factory, t)
        : t('smartPreset.style.none');

    const built = (trim: ISmartTrim | undefined): ISmartPreset =>
      buildSmartPreset({
        figures: measured.figures,
        ...(measured.songs.length > 1
          ? { songs: measured.songs.map((song) => song.figures) }
          : {}),
        current: before.settings,
        start,
        retouch: run.retouch,
        ...(trim ? { trim } : {}),
        gainAt: curveGainDb,
        genre: styleSettings ? genreNotesFor(run.style)?.id : undefined,
      });

    // Made, checked on the record's quietest and loudest song, and made
    // again while the check asks for it.
    let trim: ISmartTrim | undefined;
    let preset = built(trim);
    let profile = smartProfile(preset, measured.title);
    let check: ISoundDraftCheck | undefined;
    setSmartRun({ ...run, phase: 'checking' });
    settleTuneDust('smart', dustCurveOf(profile.curve));
    for (let round = 0; round < SMART_CHECK_ROUNDS; round += 1) {
      // eslint-disable-next-line no-await-in-loop -- each round checks the preset the round before made
      const checked = await bridge()?.smartEqCheck?.({
        songs: measured.checkOn,
        before: beforeSound,
        draft: {
          settings: profile.settings,
          ...(profile.curve ? { curve: profile.curve } : {}),
        },
      });
      if (!isMine()) {
        return;
      }
      if (!checked?.ok) {
        if (checked?.reason === 'cancelled') {
          setSmartRun({ ...run, phase: 'failed', failure: 'cancelled' });
          return;
        }
        // Not checked: put on all the same, and its card says so.
        check = undefined;
        break;
      }
      check = worstOf(checked.checks);
      const next = smartTrimAfter(trim, checked.checks);
      if (!next) {
        break;
      }
      trim = next;
      preset = built(trim);
      profile = smartProfile(preset, measured.title);
      settleTuneDust('smart', dustCurveOf(profile.curve));
    }

    const rows = soundDraftRows(
      {
        settings: clampDspSettings(preset.from.settings),
        ...(preset.from.curve ? { curve: preset.from.curve } : {}),
      },
      profile,
      soundDraftWords(t),
      {
        bands: preset.bandWhys.map((why) =>
          why ? whyInWords(why, t) : undefined,
        ),
        filters: Object.fromEntries(
          Object.entries(preset.filterWhys).map(([filter, why]) => [
            filter,
            whyInWords(why, t),
          ]),
        ),
      },
    );
    const draftCard: ISoundDraftCard = {
      card: 'draft',
      name: profile.name,
      basis: 'measured',
      from,
      rows: rows.slice(0, 40),
      curveOnly: status?.engine === 'apo',
      ...(check ? { check } : {}),
      profile,
    };
    const next: TSoundKept = { kind: 'draft', profile, before };
    await playSoundDraft(profile, layers);
    if (!isMine()) {
      return;
    }
    keepSoundPlaying(next);
    // Keep is for the record this run was made for, whatever the chat's box
    // has pinned (`soundChatStore`, `keepFor`).
    setSoundKeepFor(keepForOf(run.subject));
    holdTuneDust('smart', dustCurveOf(profile.curve));
    if (run.land) {
      // Watched on the graph: the pane comes out once the points have
      // closed into the draft's line there, and not over them.
      whenTuneDustArrived(() => {
        if (isMine()) {
          openSmartEq();
        }
      });
    }
    const { compromiseDb: _was, ...rest } = run;
    setSmartRun({
      ...rest,
      phase: 'done',
      draftCard,
      asItIs: rows.length === 0,
      unjudged: preset.unjudged,
      ...(preset.compromiseDb !== undefined
        ? { compromiseDb: preset.compromiseDb }
        : {}),
    });
  });

  useEffect(() => {
    if (asked === 0) {
      return;
    }
    make(asked)
      .catch((error: unknown) => {
        log.error('Smart EQ could not make a preset', error);
        if (readSmartEq().asked === asked) {
          patchSmartRun({ phase: 'failed', failure: 'failed' });
        }
      })
      .finally(() => {
        // The last run asked for is over: its measuring player may go, and
        // one that made no draft leaves no points on the graph.
        if (readSmartEq().asked === asked) {
          const over = readSmartEq().run;
          if (over?.phase !== 'done') {
            // Watched on the graph and nothing more to watch there: why is
            // said in the pane. Not for a member who left the graph's page.
            const wasWatched = over?.land === true && isTuneDustDrawn();
            endTuneDust();
            if (wasWatched) {
              openSmartEq();
            }
          }
          bridge()
            ?.smartEqEnd?.()
            .catch(() => undefined);
        }
      });
  }, [asked]);

  useEffect(
    () =>
      bridge()?.onSmartEqProgress?.((progress) => {
        const { run } = readSmartEq();
        if (!run) {
          return;
        }
        if (
          progress.phase === 'measure' &&
          progress.spectrumDb &&
          progress.total > 0
        ) {
          heardTuneDust(progress.spectrumDb, progress.done / progress.total);
        }
        const { progress: _was, ...rest } = run;
        setSmartRun(progress.total > 0 ? { ...rest, progress } : rest);
      }) ?? (() => undefined),
    [],
  );

  return null;
};

export default SmartEqRunner;
