/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import fs from 'fs';
import { SourceMap, type SourceMapPayload } from 'module';
import path from 'path';

/**
 * Which of the app's functions the page's time went to, from a profile that
 * `measure.ts --profile` kept and the source map of the script it ran.
 *
 *   ts-node scripts/window-cost/spentBy.ts <x.cpuprofile> <folder of the maps>
 *
 * The first list is by the time spent in the function itself, the second by
 * the time spent in it and in all it called. Without a map (a shipped build
 * has none) the script's own short names are printed.
 */

interface INode {
  id: number;
  callFrame: {
    functionName: string;
    url: string;
    lineNumber: number;
    columnNumber: number;
  };
  children?: number[];
}

interface IProfile {
  nodes: INode[];
  samples: number[];
  timeDeltas: number[];
  startTime: number;
  endTime: number;
}

const [profileFile, mapsFolder] = process.argv.slice(2);
if (!profileFile) {
  throw new Error('usage: spentBy.ts <x.cpuprofile> [folder of the maps]');
}
const profile = JSON.parse(fs.readFileSync(profileFile, 'utf8')) as IProfile;

const maps = new Map<string, SourceMap | undefined>();
const mapOf = (url: string): SourceMap | undefined => {
  const name = url.split('/').pop() ?? '';
  if (!maps.has(name)) {
    const file = path.join(mapsFolder ?? '', `${name}.map`);
    maps.set(
      name,
      mapsFolder && name && fs.existsSync(file)
        ? new SourceMap(
            JSON.parse(fs.readFileSync(file, 'utf8')) as SourceMapPayload,
          )
        : undefined,
    );
  }
  return maps.get(name);
};

const nameOf = ({ callFrame }: INode): string => {
  const { functionName, url, lineNumber, columnNumber } = callFrame;
  const found = mapOf(url)?.findEntry(lineNumber, columnNumber);
  if (found && 'originalSource' in found) {
    const file = found.originalSource
      .replace(/^webpack:\/\/[^/]*\//, '')
      .replace(/^.*node_modules\/(?:\.pnpm\/[^/]+\/node_modules\/)?/, '');
    // The name the map gives it, which Node hands back and its types leave out.
    const named = 'name' in found ? String(found.name ?? '') : '';
    return `${named || functionName || '(no name)'}  ${file}:${found.originalLine + 1}`;
  }
  return `${functionName || '(no name)'}  ${url.split('/').pop()}:${lineNumber + 1}:${columnNumber + 1}`;
};

const names = new Map(profile.nodes.map((node) => [node.id, nameOf(node)]));
const parents = new Map<number, number>();
profile.nodes.forEach(({ id, children }) =>
  children?.forEach((child) => parents.set(child, id)),
);
const own = new Map<string, number>();
const whole = new Map<string, number>();
const add = (to: Map<string, number>, name: string, us: number) =>
  to.set(name, (to.get(name) ?? 0) + us);

profile.samples.forEach((sample, at) => {
  const us = profile.timeDeltas[at + 1] ?? 0;
  add(own, names.get(sample) ?? '?', us);
  const above = new Set<string>();
  for (
    let id: number | undefined = sample;
    id !== undefined;
    id = parents.get(id)
  ) {
    above.add(names.get(id) ?? '?');
  }
  above.forEach((name) => add(whole, name, us));
});

const total = profile.endTime - profile.startTime;
const print = (title: string, spent: Map<string, number>) => {
  process.stdout.write(`\n${title}, percent of the time\n`);
  [...spent]
    .sort(([, a], [, b]) => b - a)
    .slice(0, 45)
    .forEach(([name, us]) =>
      process.stdout.write(
        `${((100 * us) / total).toFixed(2).padStart(7)}  ${name}\n`,
      ),
    );
};
print('In the function itself', own);
print('In it and all it called', whole);
