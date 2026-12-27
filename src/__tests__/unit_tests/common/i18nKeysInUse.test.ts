/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import fs from 'fs';
import path from 'path';
import ts from 'typescript';
import en from '../../../common/i18n/en';

/**
 * Every English key is read by something, or it is deleted.
 *
 * On 2026-09-21, 143 of 4,496 keys were read by nothing, each with nine
 * translations: the Voicing page, the Plus welcome, the EQ's old trim and
 * adaptive switches, a favourites panel, and fifty-one strings that had never
 * been wired to anything at all. Three more were the translations of refusals
 * the profile list was still printing in English in every language. Nothing
 * failed. The coverage test compares each language with English, and English
 * had them all.
 *
 * A key counts as read when the app, a build script or the guide's exporter
 * writes it out as a string anywhere (a call, a table, a type, a prop), or
 * when one of the builders below makes it at runtime. The sources are PARSED,
 * not searched, so a key named only in a comment is not read, and a test that
 * names a key does not keep it alive either.
 */

const REPO = path.resolve(__dirname, '../../../..');
const ROOTS = ['src', '.erb/scripts', 'scripts'];
const SKIPPED = [
  path.join(REPO, 'src', 'common', 'i18n'),
  path.join(REPO, 'src', '__tests__'),
];

/**
 * What a file builds: the keys, and the template in it that builds them with
 * every `${…}` written as `*`. A plain string is both. In the keys, `*` is one
 * dotted segment or the rest of one, and `{a,b}` lists the values filled in.
 */
type TBuilt = string | readonly [keys: string, template: string];

/**
 * Where keys are made at runtime rather than written out.
 *
 * A `*` excuses every key under its prefix, so it is used only where the
 * prefix holds nothing but what that builder fills in: presets, chapters,
 * categories. A builder in a namespace shared with ordinary labels — the bug
 * report's, the rhythm game's, the EQ mode menu's — lists its values instead,
 * or one template would excuse all of that feature's strings.
 */
const BUILDERS: Record<string, readonly TBuilt[]> = {
  'src/common/dsp/presetOrder.ts': ['dsp.eqPreset.*'],
  'src/renderer/themeShow/ThemeShowInterval.tsx': ['themeShow.unit.*'],
  // The Studio's stock palettes (`PALETTE_PRESET_IDS`), named in its menu.
  'src/renderer/studio/StudioPalette.tsx': ['studioPalette.preset.*'],
  'src/renderer/components/BugReportDialog.tsx': [
    [
      'bugReport.{copied,issuePaste,emailOpening,emailOpened,emailOpenedPartial,emailNotOpened}',
      'bugReport.*',
    ],
  ],
  'src/renderer/components/eqMode/EqModeRows.tsx': [
    // The EQ mode rows, in the menu and in the card it pins as: the rows,
    // their band shapes and the smoothing steps.
    [
      'eq.mode.{phase,q,strength,smoothing,treble,constant,proportional,asymmetric,off,twelfth,third}',
      'eq.mode.*',
    ],
    ['eq.mode.{constant,proportional,asymmetric}Hint', 'eq.mode.*Hint'],
  ],
  // The eighteen peak marks went with the rows that chose them (2026-09-23).
  'src/renderer/components/LookDesigner.tsx': [
    ['look.channels.{joined,split}', 'look.channels.*'],
  ],
  // The measuring views' own key, and what a split names its two figures.
  'src/renderer/graph/LiveTraceCanvas.tsx': [
    [
      'graph.legend.{live,peak,average,max,before,after,phase,width}',
      'graph.legend.*',
    ],
  ],
  // A figure's cut, light and particles (`graphFinish.ts`).
  'src/renderer/components/LookFinishRows.tsx': [
    ['look.cut.{none,segments,pixels,lamps,strata}', 'look.cut.*'],
    ['look.finish.{flat,glass,satin,sheen}', 'look.finish.*'],
    ['look.particles.{none,sparks,motes,flakes}', 'look.particles.*'],
  ],
  'src/renderer/components/LookTextureRow.tsx': [
    [
      'look.texture.{none,hatch,crosshatch,rules,pinstripe,dots,grid,weave,scales,chevron,static,bricks,honeycomb,waves,speakers,image,tooBig,unreadable}',
      'look.texture.*',
    ],
  ],
  'src/renderer/components/ProcessesScenes.tsx': ['app.processes.place.*'],
  // The starter credits' titles, in the language's own plural forms.
  'src/renderer/components/StarterWelcome.tsx': [
    [
      'store.welcome.{title,claimedTitle}.{one,few,many,other}',
      'store.welcome.*.*',
    ],
  ],
  // Each slide is a prefix and a fixed set of suffixes, both typed unions in
  // the slide's own file; these are them.
  'src/renderer/components/featureTour/FeatureSlide.tsx': [
    [
      'tour.{library,dsp,output,looks,karaoke,maker,media}.{kicker,title,lead,how,open,point1,point2,point3,point4}',
      '*.*',
    ],
  ],
  // 2.2's slides whose "How to start" is the menu's own control.
  'src/renderer/components/featureTour/release22.tsx': [
    [
      'tour.{tray,languages}.{kicker,title,lead,how,point1,point2,point3}',
      '*.*',
    ],
  ],
  // 2.5's live count names each unit with the plural its number takes.
  'src/renderer/components/featureTour/SignedCounter.tsx': [
    [
      'tour.signed.unit.{day,hour,minute,second}.{one,few,many,other}',
      'tour.signed.unit.*.*',
    ],
  ],
  'src/renderer/components/featureTour/ShowcaseSlide.tsx': [
    [
      'tour.{engine,room,plus,visualizers,desktop,lighting,look,gpu,sparks,sound,graph,player,games,presets,tone,studio,help,outputs,bands,ears,myCurves,songs,deesser,chat,animations,pictures,stage,ai,controls,camera,level,edit,watch,makers,code,fullscreen}.{kicker,title,lead,how,open,point1,point2,point3}',
      '*.*',
    ],
  ],
  // 2.6's slides, look A: each a prefix and the suffixes `LitSlide` reads.
  'src/renderer/components/featureTour/LitSlide.tsx': [
    [
      'tour.v26.{autoEq,mic,eq,dynamics,library,karaoke,plus,looks,colours,publish}.{kicker,title,lead,open,point1,point2,point3}',
      '*.*',
    ],
    // 3.2's, the window put away.
    ['tour.v32.away.{kicker,title,lead,open,point1,point2,point3}', '*.*'],
  ],
  // 2.7's, which walk their features.
  'src/renderer/components/featureTour/walk/WalkSlide.tsx': [
    [
      'tour.v27.{autoNormalize,tune,record,smart,pages,knobEq,saturation,gaming,output,mic,library,features,store,themes,grid,editLook,ideas,favourites,studio}.{kicker,title,lead,open,point1,point2,point3}',
      '*.*',
    ],
    [
      'tour.v31.{themes,dialogue,rooms,show}.{kicker,title,lead,open,point1,point2,point3}',
      '*.*',
    ],
  ],
  // The four ideas in 2.7's ideas walk.
  'src/renderer/components/featureTour/live27/IdeasLive.tsx': [
    ['tour.v27.ideas.{string,aurora,organ,ferro}', 'tour.v27.ideas.*'],
  ],
  // The weather choice's three chips.
  'src/renderer/components/featureTour/SceneControlsVisual.tsx': [
    ['tour.controls.{clear,rain,snow}', 'tour.controls.*'],
  ],
  // `fact1`, `fact1Title`, `step1`, `step1Title`, …
  'src/renderer/components/featureTour/ShareAudioSlide.tsx': [
    'tour.share.fact*',
    'tour.share.step*',
  ],
  'src/renderer/dsp/DspEqBar.tsx': [
    'dsp.eqEngine.*',
    'dsp.eqModel.*',
    'dsp.eqPhase.*',
    'dsp.eqStereo.*',
  ],
  'src/renderer/dsp/DspMasterBar.tsx': ['dsp.masterPresetGroup.*'],
  'src/renderer/dsp/DspMasterCard.tsx': ['dsp.master.limit.*'],
  'src/renderer/dsp/DspRoomFit.tsx': ['dsp.room.head.*'],
  // A genre's notes, by the genre's id and the part (`genreNoteKey`): its
  // hook, story and off line, a what and a why for each pin, a line for each
  // stage its rack plays. `genre.notes.*` is the dialog's own, written out.
  'src/renderer/dsp/genreNotesModel.ts': [
    ['genre.*.{hook,story,off}', 'genre.*.*'],
    ['genre.*.pin.*', 'genre.*.*'],
    ['genre.*.pin.*.why', 'genre.*.*'],
    [
      'genre.*.stage.{deEsser,exciter,bassForge,bassPunch,dimension,maximizer}',
      'genre.*.*',
    ],
  ],
  'src/renderer/dsp/presetPickEntries.tsx': ['dsp.eqPresetGroup.*'],
  'src/renderer/games/GamingAddDialog.tsx': ['games.source.*'],
  'src/renderer/games/GamingGamePanel.tsx': ['games.source.*'],
  'src/renderer/graph/lookPickerRows.ts': ['graph.styleName.*'],
  'src/renderer/help/HelpGuide.tsx': [
    'help.*.title',
    'help.*.intro',
    'help.*.steps',
    'help.*.tip',
    'help.group.*',
  ],
  'src/renderer/help/helpSearch.ts': ['help.*.keywords'],
  'src/renderer/karaoke/KaraokeMakerSpeechMemoryPanel.tsx': [
    'karaoke.maker.memoryPolicy.*',
  ],
  // The days a suspended account has left, in the language's plural forms.
  'src/renderer/account/SuspensionScreen.tsx': [
    [
      'account.suspended.daysLeft.{one,few,many,other}',
      'account.suspended.daysLeft.*',
    ],
  ],
  // A creator's sales, in the language's own plural forms.
  // The browser tab after a Google sign-in: what a new account starts with.
  'src/main/account/oauthInvite.ts': [
    [
      'account.google.doneInvite.{one,few,many,other}',
      'account.google.doneInvite.*',
    ],
  ],
  'src/renderer/account/CreatorPayoutsCard.tsx': [
    ['creator.sales.{one,few,many,other}', 'creator.sales.*'],
  ],
  // The days left until a look joins Plus, in the language's own plural forms.
  'src/renderer/store/LookParts.tsx': [
    ['lookStore.plus.joinsIn.{one,few,many,other}', 'lookStore.plus.joinsIn.*'],
    ['lookStore.plus.soonIn.{one,few,many,other}', 'lookStore.plus.soonIn.*'],
  ],
  // What joined Plus, counted in the language's own plural forms.
  'src/renderer/store/PlusNewsNotice.tsx': [
    ['plusNews.{themes,looks}.{one,few,many,other}', 'plusNews.*.*'],
    ['plusNews.since.{one,few,many,other}', 'plusNews.since.*'],
  ],
  'src/renderer/plus/GalleryParts.tsx': ['plus.category.*'],
  // The sign-in rail's counts, in each language's own plural forms.
  'src/renderer/account/AccountWelcome.tsx': [
    [
      'account.welcome.createTitle.{one,few,many,other}',
      'account.welcome.createTitle.*',
    ],
    [
      'account.welcome.createLine.{one,few,many,other}',
      'account.welcome.createLine.*',
    ],
    [
      'account.welcome.step.pick.{one,few,many,other}',
      'account.welcome.step.pick.*',
    ],
  ],
  'src/renderer/plus/VisualizersSignedOut.tsx': [
    [
      'plus.signedOut.createSub.{one,few,many,other}',
      'plus.signedOut.createSub.*',
    ],
    [
      'plus.signedOut.offerTitle.{one,few,many,other}',
      'plus.signedOut.offerTitle.*',
    ],
  ],
  'src/renderer/plus/StarterCard.tsx': [
    [
      'store.welcome.{cardTitle,cardClaimedTitle}.{one,few,many,other}',
      'store.welcome.*.*',
    ],
  ],
  // A count of credits in each language's own plural forms, picked at run
  // time through Intl.PluralRules.
  'src/renderer/plus/credits.ts': [
    ['store.credit.{one,few,many,other}', 'store.credit.*'],
    ['store.credits.unit.{one,few,many,other}', 'store.credits.unit.*'],
  ],
  'src/renderer/plus/lighting/LightingDevices.tsx': [
    'lighting.effect.*',
    'lighting.form.*',
  ],
  'src/renderer/plus/lighting/LightingPanel.tsx': ['lighting.pulse.*'],
  'src/renderer/plus/lighting/LightingProfileTuning.tsx': [
    'lighting.focus.*',
    'lighting.idle.*',
  ],
  // How many computers the group holds, in the language's own plural forms.
  'src/renderer/remoteAudio/RemoteAudioGroup.tsx': [
    [
      'remoteAudio.group.count.{one,few,many,other}',
      'remoteAudio.group.count.*',
    ],
  ],
  'src/renderer/remoteAudio/RemoteAudioPanel.tsx': ['remoteAudio.error.*'],
  'src/renderer/studio/StudioListen.tsx': [
    'studio.signal.*',
    'studio.signalHint.*',
  ],
  'src/renderer/studio/StudioCompileNotes.tsx': ['studio.compileNote.*'],
  'src/renderer/studio/StudioProblems.tsx': ['studio.problem.*'],
};

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const toPattern = (keys: string) =>
  new RegExp(
    `^${keys
      .split(/(\*|\{[^}]*\})/)
      .map((part) => {
        if (part === '*') {
          return '[^.]+';
        }
        if (part.startsWith('{')) {
          return `(?:${part.slice(1, -1).split(',').map(escape).join('|')})`;
        }
        return escape(part);
      })
      .join('')}$`,
  );

const BUILT = Object.entries(BUILDERS).flatMap(([file, built]) =>
  built.map((entry) => {
    const [keys, template] = typeof entry === 'string' ? [entry, entry] : entry;
    return { file, keys, template, pattern: toPattern(keys) };
  }),
);

interface ISources {
  files: string[];
  /** Every string written out anywhere in them. */
  strings: Set<string>;
  /** Per file, the shape of every template with a `${…}` in it. */
  templates: Map<string, Set<string>>;
}

const sourceFiles = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      return SKIPPED.includes(full) ? [] : sourceFiles(full);
    }
    return /\.(ts|tsx|js|jsx|cjs|mjs)$/.test(entry.name) &&
      !/\.test\.[jt]sx?$/.test(entry.name)
      ? [full]
      : [];
  });

const scriptKind = (file: string) => {
  if (file.endsWith('.tsx')) {
    return ts.ScriptKind.TSX;
  }
  if (file.endsWith('.jsx')) {
    return ts.ScriptKind.JSX;
  }
  return /\.[cm]?js$/.test(file) ? ts.ScriptKind.JS : ts.ScriptKind.TS;
};

let parsed: ISources | undefined;

/** Parsed once for the whole file: about 1,400 sources, a second or so. */
const readSources = (): ISources => {
  if (parsed) {
    return parsed;
  }
  const files = ROOTS.map((root) => path.join(REPO, root))
    .filter((root) => fs.existsSync(root))
    .flatMap(sourceFiles);
  const strings = new Set<string>();
  const templates = new Map<string, Set<string>>();
  files.forEach((file) => {
    const shapes = new Set<string>();
    const visit = (node: ts.Node) => {
      if (
        ts.isStringLiteral(node) ||
        ts.isNoSubstitutionTemplateLiteral(node)
      ) {
        strings.add(node.text);
      } else if (
        ts.isTemplateExpression(node) ||
        ts.isTemplateLiteralTypeNode(node)
      ) {
        shapes.add(
          [
            node.head.text,
            ...node.templateSpans.map((span) => span.literal.text),
          ].join('*'),
        );
      }
      ts.forEachChild(node, visit);
    };
    visit(
      ts.createSourceFile(
        file,
        fs.readFileSync(file, 'utf8'),
        ts.ScriptTarget.Latest,
        false,
        scriptKind(file),
      ),
    );
    templates.set(path.relative(REPO, file).split(path.sep).join('/'), shapes);
  });
  parsed = { files, strings, templates };
  return parsed;
};

/** The keys neither written out nor built. */
const unread = (keys: string[], strings: Set<string>) =>
  keys.filter(
    (key) =>
      !strings.has(key) && !BUILT.some(({ pattern }) => pattern.test(key)),
  );

describe('the dictionaries', () => {
  it('hold no key that nothing reads', () => {
    // Delete what this lists from every registered locale in one change — or, if
    // the key is made at runtime, add the place that makes it to BUILDERS.
    expect(unread(Object.keys(en), readSources().strings)).toEqual([]);
  });

  it('would notice a key that nothing reads', () => {
    // The control for the test above: a scan that found no sources, or a
    // builder that excused everything, would pass that one just the same.
    const { files, strings } = readSources();
    expect(files.length).toBeGreaterThan(1000);
    expect(strings.has('tour.title')).toBe(true);
    // Read only through its slide's builder.
    expect(strings.has('tour.library.kicker')).toBe(false);
    expect(
      unread(
        [
          'tour.library.kicker',
          'tour.library.point5',
          'bugReport.title',
          'bugReport.nobodyReadsThis',
          'graph.sceneTint.brightness',
        ],
        strings,
      ),
    ).toEqual(['tour.library.point5', 'bugReport.nobodyReadsThis']);
  });

  it('list only builders that are still there, and only keys that exist', () => {
    // A builder taken out of the app would leave its keys excused here for
    // good, unless its entry has to go with it.
    const { templates } = readSources();
    const keys = Object.keys(en);
    const stale = BUILT.flatMap(({ file, keys: built, template, pattern }) => {
      const found = templates.get(file);
      if (!found) {
        return [`${built}: ${file} is not a source any more`];
      }
      if (!found.has(template)) {
        return [`${built}: ${file} has no \`${template}\``];
      }
      return keys.some((key) => pattern.test(key))
        ? []
        : [`${built}: matches no key in the dictionary`];
    });
    expect(stale).toEqual([]);
  });
});
