// Which skill goes with what: the doorman's table. Data only.
//
// files    - a path Claude reads or edits. `edit: true` only counts edits.
// commands - a shell command, as [skill, test(program, rest, cwd), options]:
//            program is the first word's file name without its extension, lower
//            case. `hold: true` turns the command back once, until the skill is
//            loaded; without it the command runs and the skill is only
//            suggested. `after: 3` says it on the third time only (a search or
//            two is just a search).
// prompts  - words in what the user types (English and Spanish, typos and all),
//            kept narrow: a wrong suggestion costs tokens too.
// tools    - anything else a session does, as [skill, test(name, input), options]:
//            by what the call carries rather than by its exact name, because
//            tools get renamed.
// noTimers - the skill named when new app code holds a timer.
// `what` is the half-line that tells Claude what the skill saves it from.
'use strict';

const WORKTREE = /[\\/]\.claude[\\/]worktrees[\\/]/i;

module.exports = {
  noTimers: 'wait-on-events',

  what: {
    'app-map': 'where each feature lives, so nothing is searched from zero',
    'audio-trouble': 'the known causes of bad sound, your own saves first',
    'dsp-rack': 'the rack, presets, the wire, levels and the audit receipts',
    'edit-live': 'what each save does to the running app, and the shell traps',
    'engine-build': 'native builds and tests that never touch the audio',
    'engine-windows': 'the engine inside Windows, its helper and Equalizer APO',
    'eq-graph': 'the EQ layers and the graph scales',
    'heavy-jobs': 'memory, one heavy job at a time, low priority',
    help: "Help's figures, callouts and their traps",
    'house-style': 'the house classes, flat and still, typography',
    installer: 'the clean clone and what it must never sign',
    'look-at-ui': 'harnesses, the read-only probe, screenshots, the extremes',
    pictures: 'which stills are stale and how each kind is remade',
    'platform-branch':
      'main into macos or linux: the merge, what to adapt, the checks after',
    'prove-tests': 'a test that has never failed proves nothing',
    'quick-checks': 'the fast checks, read correctly',
    room: "the Room's heads, rooms, wire and page",
    'run-jest': 'tests that do not freeze the PC',
    'safe-delete': 'a delete that follows no link',
    'scenes-studio': "scene contracts, security, people's own scenes",
    strings: 'twelve languages, their register and names',
    'update-devtoolbox':
      'only if a rule was just stated, or this job taught something the next session would have to find out again: end your answer asking whether to record it, saying what, why and what for',
    'wait-on-events': 'what to wait on instead of a clock',
    'whats-new': 'sound and scenes apart, and what goes in',
    worktree: 'a worktree that cannot relink the main checkout',
  },

  files: [
    ['room', /\/(dsp|dsp-core)\/.*room|\/assets\/room\//i],
    ['platform-branch', /\/docs\/(macos|linux)-status\.md$/i],
    [
      'dsp-rack',
      /\/src\/(common|renderer)\/dsp\/|\/native\/dsp-core\/|\/soundChat\//,
    ],
    [
      'engine-windows',
      /\/native\/system-apo\/setup\/|\/src\/main\/(engine|apo|automaticSetup|equalizerApo)|\/assets\/nsis\//,
    ],
    ['engine-build', /\/native\//],
    [
      'pictures',
      /\/lookStills\/|\/scripts\/(look-stills|help-captures|gallery-ground)\//,
    ],
    [
      'eq-graph',
      /\/src\/renderer\/eq\/|\/src\/renderer\/graph\/(?!world\/|lookStills\/|LookPicker)|\/src\/main\/(flush|deviceProfiles)\.ts|\/src\/common\/(eq[A-Z]|tone\.|filterDesign|correctionRange)/,
    ],
    [
      'scenes-studio',
      /\/src\/renderer\/(studio|plus|graph\/world)\/|\/src\/main\/(studio|memberScenes|plus)|\/src\/common\/(scene|memberScene|graphScene|graphStyle)|\/assets\/studio\/|FluidEQ Studio\//,
    ],
    ['help', /\/helpChapters\/|\/src\/renderer\/help\/|\/docs\/help\//],
    ['whats-new', /\/featureTour\/|\/i18n\/[\w-]+\/tour\d|\/CHANGELOG\.md$/],
    ['strings', /\/src\/common\/i18n\/|engine-strings\.nsh$/],
    // Only where the app runs from: in a worktree a save reaches nobody.
    [
      'edit-live',
      /^(?!.*\/(worktrees|_claude-scratch)\/).*(\/src\/(main|renderer|common)\/|\/package\.json$)/i,
      { edit: true },
    ],
    ['house-style', /\/src\/renderer\/.*\.scss$/],
    ['house-style', /\/src\/renderer\/.*\.tsx$/, { edit: true }],
    ['prove-tests', /\/src\/__tests__\//, { edit: true }],
    [
      'update-devtoolbox',
      /\/CLAUDE(\.local)?\.md$|\/docs\/rules\/|\/devtoolbox\/(skills|hooks)\//,
      { edit: true },
    ],
  ],

  commands: [
    [
      'run-jest',
      (p, r) =>
        (p === 'node' &&
          /^\S*jest[\\/]bin[\\/]jest\.js|run-tests-one-worker/.test(r)) ||
        p === 'jest' ||
        (/^(pnpm|npx)$/.test(p) &&
          /^((exec|run)\s+)?(jest|test(:\S+)?)(\s|$)/.test(r)),
      { hold: true },
    ],
    [
      'engine-build',
      (p, r) =>
        /^(cmake|ctest|ninja|msbuild)$/.test(p) ||
        (p === 'pnpm' &&
          /^(run\s+)?((build|test|tone):native-dsp|build)(\s|$)/.test(r)) ||
        (/^(node|ts-node|npx|tsx)$/.test(p) && /build-native-dsp\.ts/.test(r)),
      { hold: true },
    ],
    [
      'installer',
      (p, r) =>
        p === 'electron-builder' ||
        (p === 'pnpm' && /^(run\s+)?package(:\w+)?(\s|$)/.test(r)),
      { hold: true },
    ],
    [
      'pictures',
      (p, r) =>
        p === 'pnpm' &&
        /^(run\s+)?(stills:looks|docs:(stills|captures|gallery-ground))(\s|$)/.test(
          r,
        ),
      { hold: true },
    ],
    [
      'worktree',
      (p, r, cwd) =>
        (p === 'git' && /worktree\s+add\b/.test(r)) ||
        (p === 'pnpm' &&
          WORKTREE.test(cwd) &&
          /^(install|i|add|exec)(\s|$)/.test(r)),
      { hold: true },
    ],
    [
      'update-devtoolbox',
      (p, r) =>
        (p === 'git' &&
          (/^(commit|format-patch)\b/.test(r) ||
            /\bdiff\b.*--binary/.test(r))) ||
        (p === 'gh' && /^pr\s+create\b/.test(r)),
    ],
    [
      'platform-branch',
      (p, r) => p === 'git' && /^merge(-tree)?\b.*\bmain\b/.test(r),
    ],
    [
      'safe-delete',
      (p, r) =>
        (/^(rm|rd|rmdir|remove-item|ri)$/.test(p) &&
          /(^|\s)(-[a-z]{0,3}r|-recurse|\/s)/i.test(r)) ||
        (p === 'git' && /^(worktree\s+prune|branch\s+-d)\b/i.test(r)),
    ],
    [
      'quick-checks',
      (p, r) =>
        /^(tsc|eslint)$/.test(p) ||
        (p === 'node' && /typescript[\\/]bin[\\/]tsc|[\\/]eslint[\\/]/.test(r)),
    ],
    [
      'heavy-jobs',
      (p, r) =>
        (p === 'node' && /webpack(-cli)?[\\/]bin/.test(r)) ||
        (p === 'pnpm' && /^(install|i)(\s|$)/.test(r)),
    ],
    [
      'app-map',
      (p, r) =>
        p === 'rg' ||
        (p === 'grep' && /(^|\s)-[a-z]*r/i.test(r)) ||
        (p === 'git' && /^grep\b/.test(r)),
      { after: 3 },
    ],
    [
      'look-at-ui',
      (p, r) =>
        /--headless/.test(r) || /127\.0\.0\.1:9222|localhost:9222/.test(r),
    ],
  ],

  tools: [
    ['look-at-ui', (name) => /preview_?start/i.test(name)],
    [
      'app-map',
      (name, input) =>
        typeof input.pattern === 'string' && !/^mcp__/.test(name),
      { after: 3 },
    ],
  ],

  prompts: [
    [
      'audio-trouble',
      /\bno (se )?(suena|oye|escucha)\b|\bno sound\b|\bsilen(t|ce|cio)\b|\bcrack(le|ling|les|s)?\b|\bcruj|\bstutter|\btartamud|se corta el (audio|sonido)|\beq (does ?n.?t|does nothing|no hace|not working)|no hace nada el eq/i,
    ],
    [
      'update-devtoolbox',
      /\bfrom now on\b|\ba partir de ahora\b|\bde ahora en adelante\b|\bnew rule\b|\bnueva regla\b|\b(remember|recuerda) (this|that|to|esto|que)\b|\b(update|actualiza\w*)\b.{0,20}\b(skills?|rules|reglas|claude\.md)\b/i,
    ],
    [
      'installer',
      /\binstal(l?er|ador)\b|\btest build\b|\bbuild (de prueba|r[aá]pido)\b|\bsigned build\b/i,
    ],
    [
      'whats-new',
      /\bwhat.?s new\b|\brelease notes\b|\bchangelog\b|\bnotas de (la )?(versi[oó]n|release)\b/i,
    ],
    [
      'strings',
      /\btranslat(e|ion|ions)\b|\btraduc|\bin all languages\b|\btodos los idiomas\b|\bi18n\b/i,
    ],
    [
      'safe-delete',
      /\b(delete|remove|clean ?up|borra|elimina|limpia)\w*\b.{0,40}\b(worktrees?|branches|ramas?|carpetas?|folders?|clones?)\b/i,
    ],
    [
      'run-jest',
      /\bfull suite\b|\bsuite completa\b|\brun (all )?(the )?tests\b|\bcorre(r)? (todas )?las pruebas\b/i,
    ],
    [
      'platform-branch',
      /\bmain\b.{0,40}\b(into|to|a|en)\b.{0,20}\b(the )?(mac(os)?|linux)\b|\b(mac(os)?|linux)\b.{0,30}\b(branch|rama)\b.{0,40}\bmain\b/i,
    ],
    ['room', /\b(the|la|el) room\b/i],
    ['scenes-studio', /\bscenes?\b|\bescenas?\b|\bthe studio\b|\bel studio\b/i],
    [
      'look-at-ui',
      /\bse ve (mal|feo|horrible)\b|\blooks? (bad|ugly|broken|wrong)\b|\boverlap|\bflicker|\bparpade|\bmisaligned\b|\bcut off\b/i,
    ],
    [
      'house-style',
      /\bbuttons?\b|\bbot[oó]n(es)?\b|\bfonts?\b|\btipograf|\bla letra\b|\blayout\b|\bspacing\b|\bpadding\b|\balign\b|\balinea|\btexto\b.*\b(grande|peque[ñn]o|chico)\b|\brestyle\b|\b(m[aá]s|muy|bien) (grande|chic[oa]|chiquit[oa]|peque[ñn][oa]|bonit[oa]|fe[oa])\b|\b(bigger|smaller|nicer|prettier)\b/i,
    ],
  ],
};
