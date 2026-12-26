/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import fs from 'fs';
import type { IResult } from './measure';
import { said, spreadOf, type ISpread } from './spread';

/**
 * Two results of `measure.ts` side by side, and whether they differ: a
 * change counts only when the two spreads do not touch, so what the PC was
 * doing that minute is never read as something the window gave back.
 *
 *   ts-node scripts/window-cost/compare.ts before.json after.json
 */

type TNumbers = Record<string, number[]>;

const numbersOf = (result: IResult): TNumbers => {
  const numbers: TNumbers = {
    'script, MB': [result.files.scriptMb],
    'styles, MB': [result.files.styleMb],
    'opening: painted, ms': result.opening.map(({ readyMs }) => readyMs),
    'opening: script, ms': result.opening.map(({ scriptMs }) => scriptMs),
  };
  Object.entries(result.states).forEach(([state, rows]) => {
    const memoryOf = (role: string) =>
      rows.map(
        ({ memory }) =>
          memory.find((each) => each.role === role)?.privateMb ?? 0,
      );
    numbers[`${state}: window, MB`] = memoryOf('window');
    numbers[`${state}: graphics, MB`] = memoryOf('graphics');
    numbers[`${state}: JS heap, MB`] = rows.map(({ page }) => page.heapMb);
    numbers[`${state}: window, % of a core`] = rows.map(
      ({ work }) => work.cpu.renderer ?? 0,
    );
    numbers[`${state}: graphics, % of a core`] = rows.map(
      ({ work }) => work.cpu.GPU ?? 0,
    );
    numbers[`${state}: commits a second`] = rows.map(
      ({ work }) => work.perSecond.commits,
    );
  });
  Object.entries(result.felt).forEach(([action, rows]) => {
    numbers[`${action}: answer, ms`] = rows.map(({ answerMs }) => answerMs);
    numbers[`${action}: longest gap, ms`] = rows.map(
      ({ longestGapMs }) => longestGapMs,
    );
    numbers[`${action}: work, ms`] = rows.map(({ workMs }) => workMs);
  });
  return numbers;
};

const verdict = (before: ISpread, after: ISpread): string => {
  if (after.most < before.least) {
    return 'less';
  }
  return after.least > before.most ? 'MORE' : 'same';
};

const [beforeFile, afterFile] = process.argv.slice(2);
if (!beforeFile || !afterFile) {
  throw new Error('usage: compare.ts <before.json> <after.json>');
}
const read = (file: string) =>
  numbersOf(JSON.parse(fs.readFileSync(file, 'utf8')) as IResult);
const before = read(beforeFile);
const after = read(afterFile);
const out = [
  '| what | before | after | difference | |',
  '| --- | --- | --- | --- | --- |',
  ...Object.keys(before)
    .filter((name) => before[name].length > 0 && after[name]?.length > 0)
    .map((name) => {
      const was = spreadOf(before[name]);
      const is = spreadOf(after[name]);
      const moved = is.middle - was.middle;
      return `| ${name} | ${said(was)} | ${said(is)} | ${moved > 0 ? '+' : ''}${moved.toFixed(1)} | ${verdict(was, is)} |`;
    }),
];
process.stdout.write(`${out.join('\n')}\n`);
