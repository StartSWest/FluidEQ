const airbnbRestrictedProperties =
  require('eslint-config-airbnb-base/rules/best-practices').rules[
    'no-restricted-properties'
  ];
const airbnbRestrictedGlobals =
  require('eslint-config-airbnb-base/rules/variables').rules[
    'no-restricted-globals'
  ];
const airbnbRestrictedSyntax = require('eslint-config-airbnb-base/rules/style')
  .rules['no-restricted-syntax'];

// The no-clock rule's words (its override is below; both copied from
// FluidWallpapers' .eslintrc.cjs with the shared desktop-sharing files).
const NO_CLOCK =
  'Desktop sharing never waits on a clock: wait on the event, the promise or the state that says it is ready.';
const UNREADABLE_MODULE =
  'Desktop sharing names every module with a plain string, so the no-clock rule can check it.';
const CLOCK_CALLS = ['setTimeout', 'setInterval', 'setImmediate'];
const TIMER_MODULES = [
  'timers',
  'node:timers',
  'timers/promises',
  'node:timers/promises',
];

// src/main's own restricted properties: airbnb's, and ipcMain's (below).
const mainRestrictedProperties = [
  ...airbnbRestrictedProperties,
  {
    object: 'ipcMain',
    property: 'on',
    message:
      'Register through onWindowMessage (src/main/ipc/windowMessages.ts): it hands the request id back with every reply, and without it the window drops the reply and times out.',
  },
  ...['removeListener', 'off'].map((property) => ({
    object: 'ipcMain',
    property,
    message:
      'Stop listening through the function onWindowMessage returned: Electron holds its wrapper, not your handler, so removing the handler removes nothing.',
  })),
];

// The timer modules loaded any other way than `import`, and module names the
// rule cannot read (so cannot check).
const clockSyntax = [
  ...TIMER_MODULES.flatMap((name) => [
    { selector: `ImportExpression[source.value='${name}']`, message: NO_CLOCK },
    {
      selector: `CallExpression[callee.name='require'][arguments.0.value='${name}']`,
      message: NO_CLOCK,
    },
  ]),
  {
    selector: "ImportExpression[source.type!='Literal']",
    message: UNREADABLE_MODULE,
  },
  {
    selector:
      "CallExpression[callee.name='require'][arguments.0.type!='Literal']",
    message: UNREADABLE_MODULE,
  },
];

// The files FluidEQ keeps byte for byte as FluidWallpapers wrote them
// (src/__tests__/unit_tests/common/desktopShareUpstream.test.ts pins them).
const DESKTOP_SHARE_COPIES = [
  'src/common/desktopShare/protocol.ts',
  'src/main/desktopShare/peerCrypto.ts',
  'src/main/desktopShare/peerKey.ts',
  'src/main/desktopShare/pipeName.ts',
  'src/main/desktopShare/peerLink.ts',
  'src/main/desktopShare/listenerAccount.ts',
];

module.exports = {
  // Stop here. This is the project root, and there is no configuration above
  // it that should ever apply — but a git worktree lives inside the checkout,
  // at .claude/worktrees/<name>, so eslint walks up out of it and finds the
  // main checkout's copy of this same file. Both extend `erb`, which registers
  // the `compat` plugin, and it then resolves out of two different node_modules
  // trees: "ESLint couldn't determine the plugin 'compat' uniquely", and the
  // pre-commit hook refuses every commit made from a worktree.
  root: true,
  extends: 'erb',
  // `erb` wires up `@typescript-eslint/parser` but never registers the
  // plugin of the same name, so any `@typescript-eslint/*` rule added below
  // fails to resolve without this. Confirmed with
  // `pnpm exec eslint --print-config`, whose `plugins` array was missing it.
  plugins: ['@typescript-eslint'],
  rules: {
    // A temporary hack related to IDE not resolving correct package.json
    'import/no-extraneous-dependencies': 'off',
    'import/no-unresolved': 'error',
    // The current TypeScript resolver handles these extensions. The inherited
    // ERB rules still expect JavaScript-only filenames.
    'import/extensions': 'off',
    // Since React 17 and typescript 4.1 you can safely disable the rule
    'react/react-in-jsx-scope': 'off',
    // According to this:
    // https://stackoverflow.com/questions/47774695/react-functional-component-default-props-vs-default-parameters
    // defaultProps is going to be deprecated and we should turn off this rule.
    'react/require-default-props': 'off',
    'react/function-component-definition': 'off',
    'react/jsx-filename-extension': ['error', { extensions: ['.jsx', '.tsx'] }],
    // Type-only function signatures are incorrectly reported by the base rule.
    'no-unused-vars': 'off',
    // Promise chains in effects explicitly handle errors before finally().
    'promise/catch-or-return': 'off',
    'no-await-in-loop': 'off',
    'import/prefer-default-export': 'warn',
    curly: ['error', 'all'],
  },
  parserOptions: {
    ecmaVersion: 2020,
    sourceType: 'module',
    // Both, because the end-to-end suite is deliberately outside the app's
    // tsconfig — it drives a real browser and pulls in webdriver types the app
    // has no business seeing. Listing only the app's config means eslint
    // cannot parse those files at all and refuses the commit.
    project: ['./tsconfig.json', './tsconfig.e2e.json'],
    tsconfigRootDir: __dirname,
    createDefaultProgram: true,
  },
  env: {
    'jest/globals': true,
  },
  overrides: [
    {
      files: ['*.js'],
      parserOptions: { project: null },
    },
    {
      files: ['*.ts', '*.tsx'],
      rules: {
        'no-shadow': 'off',
        'no-use-before-define': 'off',
        'no-undef': 'off',
      },
    },
    {
      // A value import from src/main drags Node built-ins and Electron into
      // this bundle — see src/common/library/mediaUrl.ts's own comment for
      // the concrete incident. `allowTypeImports` leaves `import type`
      // alone: it is erased before webpack ever sees it, so it cannot pull
      // anything in. Scoped to the renderer only — main imports from main/
      // constantly and legitimately.
      files: ['src/renderer/**'],
      rules: {
        '@typescript-eslint/no-restricted-imports': [
          'error',
          {
            patterns: [
              {
                group: ['**/main/**', 'main/*'],
                allowTypeImports: true,
                message:
                  'A value import from src/main pulls Node built-ins (fs, path, crypto) and Electron itself into the renderer bundle, and pnpm build:renderer fails with "Can\'t resolve" errors. Move the shared code to src/common/ instead, or use `import type` if only a type is needed.',
              },
            ],
          },
        ],
      },
    },
    {
      // A handler registered with `ipcMain.on` directly replies without the
      // request id its window sent, and the window drops a reply that names no
      // request it is waiting on. This replaces the inherited rule's options
      // rather than adding to them, so airbnb's own entries are carried over.
      files: ['src/main/**'],
      rules: {
        'no-restricted-properties': mainRestrictedProperties,
      },
    },
    {
      // Desktop sharing keeps no time (FluidWallpapers'
      // docs/superpowers/specs/2026-11-28-one-engine-design.md §2.5, and this
      // project's own rule): every step waits on an event, never on a clock.
      // FluidWallpapers' override, copied with the shared files. It stands
      // after the src/main one because a later override replaces a rule's
      // options instead of adding to them, so each rule here carries the
      // entries it replaces (airbnb's, and src/main's ipcMain ones, which
      // src/common never meets) before the clock's.
      files: ['src/common/desktopShare/**', 'src/main/desktopShare/**'],
      rules: {
        'no-restricted-globals': [
          ...airbnbRestrictedGlobals,
          ...CLOCK_CALLS.map((name) => ({ name, message: NO_CLOCK })),
        ],
        // By name alone, whatever it is called on: a socket's own idle timer
        // (`socket.setTimeout`), a cast `globalThis`, any other receiver.
        // Nothing in these folders has a method of these names.
        'no-restricted-properties': [
          ...mainRestrictedProperties,
          ...CLOCK_CALLS.map((property) => ({ property, message: NO_CLOCK })),
          { object: 'AbortSignal', property: 'timeout', message: NO_CLOCK },
        ],
        'no-restricted-imports': [
          'error',
          { paths: TIMER_MODULES.map((name) => ({ name, message: NO_CLOCK })) },
        ],
        'no-restricted-syntax': [...airbnbRestrictedSyntax, ...clockSyntax],
      },
    },
    {
      // The copies are FluidWallpapers' code in FluidWallpapers' style: its
      // Prettier width, `for...of` and `continue`, a lazy `require` that its
      // own rules allow. Reformatting one breaks the pin, so FluidEQ's style
      // rules stand aside for those files alone; every other rule, the
      // no-clock rule included, still applies.
      files: DESKTOP_SHARE_COPIES,
      rules: {
        'prettier/prettier': 'off',
        'no-continue': 'off',
        'global-require': 'off',
        'import/prefer-default-export': 'off',
        'no-restricted-syntax': [
          'error',
          ...airbnbRestrictedSyntax
            .slice(1)
            .filter((entry) => entry.selector !== 'ForOfStatement'),
          ...clockSyntax,
        ],
      },
    },
    {
      // The app's core: everything that keeps the sound working, written so it
      // can run without a window and, later, without Electron at all. It may
      // not reach into Electron, the main process or the renderer, and only
      // `src/core/platform/` may ask which operating system it is on — every
      // difference between Windows, macOS and Linux lives behind a seam there.
      files: ['src/core/**'],
      rules: {
        '@typescript-eslint/no-restricted-imports': [
          'error',
          {
            paths: [
              {
                name: 'electron',
                message:
                  'The core runs without Electron. Take what it needs as an argument from src/main, which hosts it.',
              },
              {
                name: 'electron-log',
                message:
                  'The core writes through the ICoreLog it is handed (src/core/coreLog.ts).',
              },
            ],
            patterns: [
              {
                group: ['**/main/**', 'main/*', '**/renderer/**', 'renderer/*'],
                message:
                  'The core may use src/common and itself only. The main process and the window are its hosts, never its dependencies.',
              },
            ],
          },
        ],
        // Added to airbnb's own list, which a rule set here replaces.
        'no-restricted-syntax': [
          ...airbnbRestrictedSyntax,
          {
            selector:
              "MemberExpression[object.name='process'][property.name='platform']",
            message:
              'Only src/core/platform/ may know which operating system it is on. Put the difference behind a seam there.',
          },
        ],
      },
    },
    {
      files: ['src/core/platform/**'],
      rules: {
        'no-restricted-syntax': airbnbRestrictedSyntax,
      },
    },
    {
      // Ambient declaration files (preload.d.ts's `import api from
      // 'main/api'`) are never emitted to JavaScript, so a value import here
      // is erased at compile time same as `import type` and cannot reach the
      // renderer bundle.
      files: ['**/*.d.ts'],
      rules: {
        '@typescript-eslint/no-restricted-imports': 'off',
      },
    },
  ],
  settings: {
    'import/resolver': {
      // See https://github.com/benmosher/eslint-plugin-import/issues/1396#issuecomment-575727774 for line below
      node: {},
      webpack: {
        config: require.resolve('./.erb/configs/webpack.config.eslint.ts'),
      },
      typescript: {},
    },
    'import/parsers': {
      '@typescript-eslint/parser': ['.ts', '.tsx'],
    },
  },
};
