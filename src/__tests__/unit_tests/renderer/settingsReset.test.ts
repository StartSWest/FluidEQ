/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import fs from 'fs';
import path from 'path';
import ts from 'typescript';
import {
  forgetSettings,
  isSettingKey,
  resetSettings,
} from '../../../renderer/utils/settingsReset';

/**
 * "Reset all settings" forgets exactly the settings.
 *
 * The window keeps settings and the listener's own things side by side in
 * one storage, under names of one shape. A reset that missed a setting would
 * leave it showing the old answer after the app said it was new; one that
 * took a name it should not would delete somebody's presets, rooms or
 * Library. So every stored name the source writes out is either a setting
 * (`settingsReset.ts`), kept (below, with why), or not a stored name at all —
 * and a new one fails here until somebody decides which.
 */

const REPO = path.resolve(__dirname, '../../../..');
const ROOTS = ['src/renderer', 'src/common'];

/** Stored, and not a setting: the sound, the listener's things, where they were. */
const KEPT = [
  // The themes somebody chose for the theme show: made, not a setting.
  'fluideq.themeShow',
  // The sound: the rack, Smart EQ and what it trusts.
  'fluideq.dsp.v1',
  'fluideq.correctionLimitDb',
  'fluideq.smartEqMode',
  'fluideq.presenceOffsets',
  // The engine and the outputs.
  'fluideq.apoRestartRecommended',
  'fluideq.dsp.rackHeldForApo.v1',
  'fluideq.engineNeverRanRepairs',
  'fluideq-mirror-target-guids',
  'fluideq-mirror-volumes',
  'fluideq.karaoke.microphoneId',
  // Each microphone's delay as measured from the singing
  // (`karaokeSingerLag.ts`): a measurement of the device, not a choice.
  'fluideq.karaoke.microphoneLag',
  // When the maker's note was last shown (`supportNote.ts`): its weekly
  // schedule, not a choice. Cleared by a reset, the note would come back at
  // the next launch, which reads as a reset that asks for money.
  'fluideq.supportNote.lastShown',
  // What the listener made or saved.
  // The looks starred in the look picker (`lookFavorites.ts`).
  'fluideq.lookFavorites',
  // The language each song's words are shown in (`songLanguageChoice.ts`):
  // kept per song, like a song's own sound.
  'fluideq.karaoke.songLanguage.v1',
  'fluideq-custom-looks',
  // The shipped styles as the listener changed them (`styleEdits.ts`): work,
  // like a look of their own, with Restore original on each.
  'fluideq-style-edits',
  // The Store's graph styles as the listener changed them (`storeLookEdits.ts`):
  // work, like an edited shipped style, with Restore original on each.
  'fluideq.storeLookEdits',
  'fluideq.lookDraft',
  // A preset's curve being edited and not yet saved (`presetDraftKept.ts`):
  // unsaved work, like the look's draft, kept across closing the app.
  'fluideq.presetDraft.v1',
  // The records being tuned at once in Tune with AI, one tab each
  // (`soundChatStore.ts`): conversations, not a choice of how anything is set.
  'fluideq.soundChat.tabs',
  // A Forum reply or topic left half-written (`forumDrafts.ts`), one name
  // per place it was written, as the look's and the Studio's drafts.
  'fluideq.forum.draft.v1:',
  'fluideq.dsp.crossfadeCurves.v1',
  'fluideq.dsp.favouritePresets.v1',
  'fluideq.dsp.lastUsedPresets.v1',
  // The Studio's pinned projects and chats, one name per account
  // (`studioPins.ts`): the member's own arrangement, like favourites.
  'fluideq.studio.pins.v1:',
  'fluideq.dsp.savedRooms.v1',
  'fluideq.myCurves.v1',
  'fluideq.dsp.stagePresets.v1',
  'fluideq.dsp.userChainPresets.v1',
  'fluideq.dsp.userPresets.v1',
  'fluideq.games.profiles.v1',
  'fluideq.karaoke.current-progress.v1',
  // Which Library song each karaoke came from, so the Maker can save its
  // timing back to that song: a fact about the songs, not a setting.
  'fluideq.karaoke.libraryOrigins.v1',
  // What a Library song's karaoke is called and how long it is, for a
  // playlist restored after a restart (`karaokeLibraryFacts.ts`): the same.
  'fluideq.karaoke.libraryFacts',
  // Fix tags' rules: the spellings and the text to take out are lists the
  // reader typed, and the page they were typed on is gone (2026-11-16), so a
  // reset would take them with nowhere to type them again.
  'fluideq.library.tagFixRules',
  'fluideq.squiglink-import.text',
  'fluideq.studio.idea',
  // A new project's guide: the steps done, and closed for good once
  // published or closed - a reset must not hand a member step one again.
  'fluideq.studio.starterGuide',
  // When the starter-credits welcome was shown and put off, one name per
  // account (`starterWelcome.ts`): reset away, a member who pressed Later
  // would be offered the dialog again as if it were their first sign-in.
  'fluideq.starterWelcome.',
  // That the Store already opened on Featured once, at a first sign-in
  // (`plusNavigation.ts`): reset away, the next sign-in would move the tab
  // off the place the member chose, as if they had never been in.
  'fluideq.storeFrontShown',
  // That the first launch's Features step was answered, or is not owed
  // (`FeaturesWelcome.tsx`): a reset turns every part on, and asking the
  // first-run question again would treat a long-time user as new.
  'fluideq.featuresChosen',
  // The beat game's best run: the launch forgets it since the game went
  // (`euphoriaMode.ts`), so a reset has nothing of its own to do with it.
  'fluideq-rhythm-best-multiplier',
  'fluideq-rhythm-high-score',
  // Each song's sung scores, the best and the last six: won, and kept.
  'fluideq-karaoke-score-history',
  // What is playing and where in it, and where Online Media was left — not
  // where each page was, which a reset puts back (Ivan, 2026-10-26).
  // Which forum topics have been read: a reset is not a reason to call
  // every topic new again.
  'fluideq.forum.read.v1',
  'fluideq.transport.lastOwner',
  'fluideq.transport.lastShown',
  'fluideq.library.playback',
  'fluideq.library.videoPositions',
  // What Surprise me handed out lately (`playbackMemory.ts`): what was
  // played, not how anything is set, so a reset is no reason to repeat it.
  'fluideq.library.surprises',
  'fluideq.videoLastUrl',
  'fluideq.videoResume',
  // The language: put back to Windows' own, somebody who chose another one
  // would face a language they may not read (Ivan, 2026-10-26).
  'fluideq.locale',
  // The reading text's size, shared by the Forum and Help (`readingSize.ts`),
  // for the same reason: put back to 100%, a reader who needs large text
  // could not read the page that would tell them where to set it again. The
  // second is where the Forum kept it first, read once and cleared.
  'fluideq.readingSize.v1',
  'fluideq.forum.textSize.v1',
  // What they searched for.
  'fluideq.autoEqModelSearchHistory',
  'fluideq.convolutionSearchHistory',
  'fluideq.library.filterHistory',
  'fluideq.librarySearchHistory',
  'fluideq.videoSearchHistory',
  // What they agreed to, saw, won or gave.
  'fluideq.disclaimerAccepted',
  'fluideq.featureTourDismissed',
  // The Visualizers' own What's New, opened or put aside for this release.
  'fluideq.visualsNewsSeen',
  'fluideq.seenSceneVersions',
  // The Store's looks already told as new (`NewLookNotice.tsx`), and whether
  // this run told one: a reset is no reason to announce every look again.
  'fluideq.store.looksTold',
  // What the window wore in the free week (`dress/weekOutfit.ts`), to put it
  // back on if they go on with Plus: theirs, not a setting.
  'fluideq.weekOutfit',
  // The window as it was before that week (`dress/beforeWeek.ts`): a window
  // reset in the week wears nothing of Plus at its end, so nothing goes back.
  'fluideq.beforeWeek',
  // And the themes worn in it, for its end to show (`dress/weekThemes.ts`).
  'fluideq.weekThemes',
  'fluideq.store.lookToldThisRun',
  // When the gallery was last opened, which the look picker counts new
  // scenes from: a reset is not a reason to call the whole gallery new.
  'fluideq.gallery.seenAt',
  'fluideq.hasContributed',
  // The Studio's door for an AI: a member who shut it keeps it shut.
  'fluideq.studio.agentAssistant',
  // Downloads and caches: fetched or measured again, at a cost.
  'fluideq.karaoke.separationDownloaded.v1.melband-roformer',
  'fluideq.karaoke.whisperDownloaded.v4.large-v3-turbo',
  'fluideq.scene.prebuilt',
  'fluideq.sceneTint.skies',
  // Left by a page that sleeps for the one that wakes: the song playing on,
  // the game being held, and the picture it comes back behind. Gone with the
  // window, and where they were rather than a choice.
  'fluideq.songLeftPlaying',
  'fluideq.gameHeld',
  'fluideq.windowRestPicture',
];

/** Written out in the source, and never a stored name. */
const NOT_STORED = [
  // A style element's id.
  'fluideq-stage-sides',
  // A file beside the rack's, not a stored name (`outputConfigFiles.ts`).
  'fluideq-room-recording.txt',
  // Events.
  'fluideq-band-menu',
  'fluideq-clear-autoeq-selection',
  'fluideq-dsp-presets-changed',
  'fluideq-editor-changed',
  'fluideq-engine-update-request',
  'fluideq-game-copy-changed',
  'fluideq-game-profiles-changed',
  'fluideq-game-sound-changed',
  'fluideq-gaming-profiles-changed',
  'fluideq-open-auto-eq',
  'fluideq-open-dsp-section',
  'fluideq:open-forum-compose',
  // Tune with AI's conversation, named as the Studio's chats are by their
  // project (`SOUND_CHAT_KEY`): kept in main, with the Studio's.
  'fluideq:sound',
  // The Studio's skills, by the names its chat knows them (`studioSkillPicks.ts`).
  'fluideq-analyzers',
  'fluideq-materials',
  'fluideq-patterns',
  'fluideq-colours',
  'fluideq-graph-check',
  'fluideq-lighter',
  // What an assistant of the member's own knows its door as.
  'fluideq-sound',
  'fluideq:open-forum-topic',
  'fluideq-open-gaming-lab',
  'fluideq-open-headphone-corrections',
  'fluideq-open-preset-edit-page',
  'fluideq-open-sound-chat',
  'fluideq-opra-updated',
  'fluideq-sounding-game-tuned',
  'fluideq-output-changed',
  'fluideq-output-signal',
  'fluideq-presets-changed',
  // The scene canvas's picture settled into its box (`sceneCanvasHold.ts`).
  'fluideq-scene-settled',
  'fluideq-video-ad-block-changed',
  'fluideq-video-ad-block-request',
  'fluideq-video-graph-fullscreen-request',
  'fluideq-video-guest-volume-changed',
  // Audio worklets.
  'fluideq-audio-clock',
  'fluideq-dsp',
  'fluideq-headroom-meter',
  'fluideq-karaoke-pitch',
  'fluideq-remote-audio',
  'fluideq-remote-audio-capture',
  // Files, formats and a scheme.
  'fluideq-curve-phase.txt',
  'fluideq-curve-treble.txt',
  'fluideq-cuts.txt',
  'fluideq-dsp.txt',
  'fluideq-eq-phase.txt',
  'fluideq-eq-treble.txt',
  'fluideq-programme.txt',
  'fluideq-room-head.txt',
  'fluideq-source-analysis.txt',
  'fluideq-split.txt',
  'fluideq-karaoke.json',
  'fluideq-curves',
  'fluideq-dsp-chain',
  'fluideq-preset',
  'fluideq-look-pack',
  'fluideq-maker',
  'fluideq-maker-editor',
  'fluideq-media',
  // Skills the Studio ships, named where the brief points to them
  // (`aiPromptReference.ts`).
  'fluideq-hands',
  'fluideq-artwork',
  'fluideq-world-format',
  'fluideq-ambient',
  // The feature tour's slide ids.
  'fluideq-engine',
  'fluideq-plus',
];

/** A name, not a sentence: "fluideq.com im Browser öffnen" is German. */
const NAME = /^fluideq[.:-][\w.:-]+$/;

const sourceFiles = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      return entry.name === '__tests__' ? [] : sourceFiles(full);
    }
    return /\.tsx?$/.test(entry.name) && !entry.name.endsWith('.d.ts')
      ? [full]
      : [];
  });

/** Every string the source writes out whole that looks like a stored name. */
const namesInSource = (): Map<string, string> => {
  const names = new Map<string, string>();
  ROOTS.flatMap((root) => sourceFiles(path.join(REPO, root))).forEach(
    (file) => {
      const source = ts.createSourceFile(
        file,
        fs.readFileSync(file, 'utf8'),
        ts.ScriptTarget.Latest,
        false,
      );
      const visit = (node: ts.Node) => {
        if (
          (ts.isStringLiteral(node) ||
            ts.isNoSubstitutionTemplateLiteral(node)) &&
          NAME.test(node.text) &&
          !names.has(node.text)
        ) {
          names.set(node.text, path.relative(REPO, file));
        }
        ts.forEachChild(node, visit);
      };
      visit(source);
    },
  );
  return names;
};

describe('Reset all settings', () => {
  const names = namesInSource();

  it('finds the stored names it is meant to judge', () => {
    // The positive control: a scan that read nothing would pass the rest.
    expect(names.get('fluideq.pointerSparks')).toBe(
      path.join('src', 'renderer', 'utils', 'pointerSparksStore.ts'),
    );
    expect(names.has('fluideq.dsp.userPresets.v1')).toBe(true);
  });

  it('knows whether every stored name in the source is a setting', () => {
    const undecided = [...names.keys()].filter(
      (name) =>
        !isSettingKey(name) &&
        !KEPT.includes(name) &&
        !NOT_STORED.includes(name),
    );
    expect(undecided.map((name) => `${name} (${names.get(name)})`)).toEqual([]);
  });

  it('never counts what is kept as a setting', () => {
    expect(
      [...KEPT, ...NOT_STORED].filter((name) => isSettingKey(name)),
    ).toEqual([]);
  });

  it('lists nothing the source no longer names', () => {
    expect([...KEPT, ...NOT_STORED].filter((name) => !names.has(name))).toEqual(
      [],
    );
  });

  it('forgets every setting in storage and nothing else', () => {
    window.localStorage.clear();
    const settings = [
      'fluideq.pointerSparks',
      'fluideq.graphGridHidden.fullscreen',
      'fluideq.graphGridHidden.expanded',
      'fluideq.theme',
      'fluideq.theme.player',
      'fluideq.studioGroupFold.song',
      'fluideq.sceneTint',
      'fluideq.scenePerformance',
      'fluideq.standardPerformance',
      'fluideq.songSound',
      'fluideq.singlePlayer',
      'fluideq.gaming.gamesLayout',
      'fluideq.gaming.railWidth',
      'fluideq.gaming.railPinned',
      'fluideq.video.railWidth',
      'fluideq.video.railPinned',
      'fluideq-rainbow',
      'fluideq.windowTintColour',
      'fluideq.windowTintSecondary',
      'fluideq.themeScale',
      'fluideq.plusRailWidth',
      'fluideq.graphLegendHidden.fullscreen',
      'fluideq.waveRecorderIntroduced',
    ];
    const kept = [
      'fluideq.sceneTint.skies',
      'fluideq.dsp.userPresets.v1',
      'fluideq.disclaimerAccepted',
      'fluideq.games.profiles.v1',
      'fluideq.karaoke.libraryFacts',
      'fluideq-karaoke-score-history',
      'fluideq.library.tagFixRules',
      'fluideq.library.sortDirectionless',
      'somebody-else',
    ];
    [...settings, ...kept].forEach((key) =>
      window.localStorage.setItem(key, 'stored'),
    );

    forgetSettings(window.localStorage);

    expect(settings.filter((key) => window.localStorage.getItem(key))).toEqual(
      [],
    );
    expect(kept.filter((key) => !window.localStorage.getItem(key))).toEqual([]);
    window.localStorage.clear();
  });

  // From the checklist Ivan chose on 2026-10-26: each page opens at its
  // start, and the language stays.
  it('forgets where each page was left, and not what was playing', () => {
    window.localStorage.clear();
    const places = [
      'fluideq.workspaceTab',
      'fluideq.dsp.openSection',
      'fluideq.eqLayerTab',
      'fluideq.plusPlace',
      'fluideq.studio.workTab',
      'fluideq.library.openAlbum',
      'fluideq.library.openArtist',
      'fluideq.library.openFolder',
      'fluideq.library.openGenre',
      'fluideq.library.openPlaylist',
      'fluideq.library.folderTree',
      'fluideq.karaoke.maker-open',
      'fluideq.karaoke.maker-preview-open',
      'fluideq.karaoke.maker-preview-height',
      'fluideq.karaoke.maker-editor-views.v1',
    ];
    const playing = [
      'fluideq.library.playback',
      'fluideq.library.videoPositions',
      'fluideq.videoResume',
    ];
    [...places, ...playing].forEach((key) =>
      window.localStorage.setItem(key, 'stored'),
    );

    resetSettings(window.localStorage);

    expect(places.filter((key) => window.localStorage.getItem(key))).toEqual(
      [],
    );
    expect(
      playing.filter((key) => window.localStorage.getItem(key) === null),
    ).toEqual([]);
    window.localStorage.clear();
  });

  it('keeps the language the listener chose', () => {
    window.localStorage.clear();
    window.localStorage.setItem('fluideq.locale', 'de');
    // POSITIVE CONTROL: a setting beside it is forgotten.
    window.localStorage.setItem('fluideq.theme', 'stored');

    resetSettings(window.localStorage);

    expect(window.localStorage.getItem('fluideq.locale')).toBe('de');
    expect(window.localStorage.getItem('fluideq.theme')).toBeNull();
    window.localStorage.clear();
  });

  // Ivan, 2026-10-25: "on reset setting auto change viz off by default".
  // Rainbow mode was set off beside it until Colourful mode became always on
  // with no switch (2026-11-18): a reset now forgets the old switch instead
  // of writing it back for the next launch to sweep away.
  it('leaves automatic switching off after a reset, and no Colourful switch behind', () => {
    window.localStorage.clear();
    window.localStorage.setItem('fluideq-graph-auto-cycle-seconds', '120');
    window.localStorage.setItem('fluideq-rainbow', 'on');
    window.localStorage.setItem('fluideq-euphoria-reached', 'true');
    window.localStorage.setItem('fluideq.pointerSparks', 'stored');

    resetSettings(window.localStorage);

    // POSITIVE CONTROL: every other setting is still forgotten.
    expect(window.localStorage.getItem('fluideq.pointerSparks')).toBeNull();
    expect(window.localStorage.getItem('fluideq-rainbow')).toBeNull();
    expect(window.localStorage.getItem('fluideq-euphoria-reached')).toBeNull();
    let autoCycle: number | undefined;
    jest.isolateModules(() => {
      /* eslint-disable global-require */
      autoCycle =
        require('../../../renderer/utils/graphAutoCycle').readGraphAutoCycle();
      /* eslint-enable global-require */
    });
    expect(autoCycle).toBe(0);
    window.localStorage.clear();
  });

  // The Tint's second colour is kept as a choice - a colour, or one colour
  // asked for - and its default violet is never written (2026-11-24). A
  // reset forgets the choice, so the next launch wears the default again.
  it('brings the default second colour back, from a colour and from one colour', () => {
    const secondAfterReset = (stored: string) => {
      window.localStorage.clear();
      window.localStorage.setItem('fluideq.windowTintSecondary', stored);
      resetSettings(window.localStorage);
      let second: string | undefined = 'unread';
      jest.isolateModules(() => {
        /* eslint-disable global-require */
        second =
          require('../../../renderer/utils/windowTint').getWindowTintSecondary();
        /* eslint-enable global-require */
      });
      window.localStorage.clear();
      return second;
    };
    expect(secondAfterReset('none')).toBe('#8b6cff');
    expect(secondAfterReset('#ae00ff')).toBe('#8b6cff');
    // CONTROL: without the reset, each choice is read back as it was kept.
    window.localStorage.setItem('fluideq.windowTintSecondary', 'none');
    let kept: string | undefined = 'unread';
    jest.isolateModules(() => {
      /* eslint-disable global-require */
      kept =
        require('../../../renderer/utils/windowTint').getWindowTintSecondary();
      /* eslint-enable global-require */
    });
    expect(kept).toBeUndefined();
    window.localStorage.clear();
  });
});
