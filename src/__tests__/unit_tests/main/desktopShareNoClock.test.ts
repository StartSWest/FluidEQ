/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { join } from 'node:path';

// Desktop sharing keeps no time (spec §2.5, FluidEQ's rule in both repos):
// the lint refuses every way of scheduling by the clock in its folders, and
// FluidEQ copies the same rule with the shared files. FluidWallpapers'
// tests/scripts/noClockRule.test.ts, against FluidEQ's own config: its
// overrides replace a rule's options rather than add to them, so the order of
// the src/main override and this one is part of what is tested.
//
// The config's parser normally builds the whole project's TypeScript program
// (minutes and gigabytes on this tree). No rule FluidEQ turns on needs type
// information, so the probes parse without one; every rule still runs.

/** The part of ESLint 8's Node API used here (it ships no types). */
interface ILintResult {
  messages: { ruleId: string | null; message: string }[];
}
interface IESLint {
  lintText(code: string, options: { filePath: string }): Promise<ILintResult[]>;
}
interface IESLintOptions {
  cwd: string;
  overrideConfig: { parserOptions: Record<string, unknown> };
}

/** The checkout's root, from src/__tests__/unit_tests/main. */
const root = join(__dirname, '..', '..', '..', '..');
// eslint-disable-next-line global-require, @typescript-eslint/no-require-imports
const { ESLint } = require('eslint') as {
  ESLint: new (options: IESLintOptions) => IESLint;
};

const eslint = new ESLint({
  cwd: root,
  overrideConfig: {
    parserOptions: { project: null, createDefaultProgram: false },
  },
});

async function ruleIds(code: string, filePath: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).map((message) => message.ruleId ?? 'parse');
}

const CLOCKS: [string, string][] = [
  ['setTimeout', 'setTimeout(() => undefined, 5);\n'],
  ['setInterval', 'setInterval(() => undefined, 5);\n'],
  ['setImmediate', 'setImmediate(() => undefined);\n'],
  ['globalThis.setTimeout', 'globalThis.setTimeout(() => undefined, 5);\n'],
  ['global.setInterval', 'global.setInterval(() => undefined, 5);\n'],
  ['window.setInterval', 'window.setInterval(() => undefined, 5);\n'],
  [
    "globalThis['setTimeout']",
    "globalThis['setTimeout'](() => undefined, 5);\n",
  ],
  [
    'a cast globalThis',
    '(globalThis as typeof globalThis).setTimeout(() => undefined, 5);\n',
  ],
  [
    "a socket's own idle timer",
    'declare const socket: { setTimeout(ms: number, then: () => void): void };\nsocket.setTimeout(3000, () => undefined);\n',
  ],
  [
    'setTimeout destructured from globalThis',
    'const { setTimeout: later } = globalThis;\nlater(() => undefined, 5);\n',
  ],
  ['AbortSignal.timeout', 'export const signal = AbortSignal.timeout(3000);\n'],
  [
    'node:timers',
    "import { setTimeout as later } from 'node:timers';\nlater(() => undefined, 5);\n",
  ],
  [
    'timers/promises',
    "import { setTimeout as sleep } from 'timers/promises';\nvoid sleep(5);\n",
  ],
  ["import('node:timers/promises')", "void import('node:timers/promises');\n"],
  ["import('timers')", "void import('timers');\n"],
  [
    'import() of a name the rule cannot read',
    // Source text for the probe: the template is what the rule must refuse.
    // eslint-disable-next-line no-template-curly-in-string
    'void import(`node:${"timers"}`);\n',
  ],
  ["require('node:timers')", "require('node:timers');\n"],
  ["require('timers')", "require('timers');\n"],
  ["require('timers/promises')", "require('timers/promises');\n"],
  ["require('node:timers/promises')", "require('node:timers/promises');\n"],
  [
    'require() of a name the rule cannot read',
    'declare const name: string;\nrequire(name);\n',
  ],
];

/**
 * Where a probe is linted: the two folders (a new file in each), and one of
 * the copies, which has an override of its own for FluidEQ's style rules.
 */
const PLACES: [string, string][] = [
  ['the shared protocol', 'src/common/desktopShare/clock-probe.ts'],
  ['the main side', 'src/main/desktopShare/clock-probe.ts'],
  ['a copied file', 'src/main/desktopShare/peerLink.ts'],
];

const PROBES = PLACES.flatMap(([place, filePath]) =>
  CLOCKS.map(([name, code]): [string, string, string] => [
    `${name} in ${place}`,
    code,
    filePath,
  ]),
);

/** The rules that speak for the no-clock rule. */
const restricted = (ids: string[]) =>
  ids.filter((id) => id.startsWith('no-restricted-'));

describe('the no-clock lint rule', () => {
  // ESLint's first call loads its config and plugins (the webpack import
  // resolver among them): seconds alone, far more on a busy machine; every
  // later call takes milliseconds. Paid once here, with its own budget, so
  // each test below times only the rule.
  beforeAll(async () => {
    await eslint.lintText('', {
      filePath: 'src/common/desktopShare/warm-up.ts',
    });
  }, 120_000);

  it.each(PROBES)('refuses %s', async (_name, code, filePath) => {
    const ids = await ruleIds(code, filePath);
    expect(ids).not.toContain('parse');
    expect(restricted(ids)).not.toEqual([]);
  });

  it('leaves the rest of the app to its own rules', async () => {
    expect(
      restricted(
        await ruleIds(
          'setTimeout(() => undefined, 5);\n',
          'src/main/wallpaper/clock-probe.ts',
        ),
      ),
    ).toEqual([]);
  });

  it('passes code that waits on events', async () => {
    const ids = await ruleIds(
      "export const ready = (emitter: {\n  once(event: string, listener: () => void): void;\n}) => new Promise<void>((resolve) => emitter.once('ready', resolve));\n",
      'src/main/desktopShare/clock-probe.ts',
    );
    expect(ids).not.toContain('parse');
    expect(restricted(ids)).toEqual([]);
  });

  it('passes a native binding loaded on first use', async () => {
    // The way windowsSession.ts loads koffi: a plain module name.
    const ids = await ruleIds(
      "// eslint-disable-next-line global-require, @typescript-eslint/no-require-imports\nexport const load = () => require('koffi') as unknown;\n",
      'src/main/desktopShare/clock-probe.ts',
    );
    expect(ids).not.toContain('parse');
    expect(restricted(ids)).toEqual([]);
  });

  it("keeps src/main's own restrictions in its desktop-sharing folder", async () => {
    // The override replaces src/main's options; it must carry them over.
    const ids = await ruleIds(
      "declare const ipcMain: { on(channel: string, listener: () => void): void };\nipcMain.on('x', () => undefined);\n",
      'src/main/desktopShare/clock-probe.ts',
    );
    expect(restricted(ids)).toEqual(['no-restricted-properties']);
  });

  it("keeps FluidEQ's own loops rule for FluidEQ's files there", async () => {
    const ids = await ruleIds(
      'export const sum = (values: number[]) => {\n  let total = 0;\n  for (const value of values) {\n    total += value;\n  }\n  return total;\n};\n',
      'src/main/desktopShare/clock-probe.ts',
    );
    expect(restricted(ids)).toEqual(['no-restricted-syntax']);
  });
});
