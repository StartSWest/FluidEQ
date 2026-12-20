/**
 * @jest-environment node
 */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Claude Code skills in `devtoolbox/`: they install under the name
 * CLAUDE.md asks for, every file they point at exists, a session can afford
 * them, and, since this repository is public, none of them carries one
 * person's computer, conversations or address.
 */

import { spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const ROOT = path.join(__dirname, '..', '..', '..', '..');
const BOX = path.join(ROOT, 'devtoolbox');
const MOST_DESCRIPTION = 110;

const read = (...parts: string[]) =>
  fs.readFileSync(path.join(...parts), 'utf8');

const filesUnder = (folder: string): string[] =>
  fs
    .readdirSync(folder, { withFileTypes: true })
    .flatMap((entry) =>
      entry.isDirectory()
        ? filesUnder(path.join(folder, entry.name))
        : [path.join(folder, entry.name)],
    );

const files = filesUnder(BOX);
const skills = fs.readdirSync(path.join(BOX, 'skills')).sort();

describe('the skills', () => {
  it.each(skills)('%s says what it is in one affordable line', (name) => {
    const head =
      /^---\nname: ([a-z-]+)\ndescription: "([^"\n]+)"\n---\n\n# /.exec(
        read(BOX, 'skills', name, 'SKILL.md'),
      );
    expect(head?.[1]).toBe(name);
    expect(head?.[2].length).toBeLessThanOrEqual(MOST_DESCRIPTION);
  });

  it('point only at rules, scripts, references and skills that exist', () => {
    const missing: string[] = [];
    let found = 0;
    skills.forEach((name) => {
      const folder = path.join(BOX, 'skills', name);
      const text = read(folder, 'SKILL.md');
      const pointers = [
        ...[...text.matchAll(/docs\/rules\/[a-z-]+\.md/g)].map(([file]) =>
          path.join(ROOT, file),
        ),
        ...[
          ...text.matchAll(
            /<this skill's folder>[\\/]((?:scripts|references)[\\/][\w.-]+)/g,
          ),
          // A skill may write its own folder's path the Windows way; the file
          // it names is the same one on Linux, where `\\` is not a separator.
        ].map(([, file]) => path.join(folder, ...file.split(/[\\/]/))),
        ...[...text.matchAll(/`(references\/[\w-]+\.md)`/g)].map(([, file]) =>
          path.join(folder, file),
        ),
      ];
      found += pointers.length;
      pointers
        .filter((file) => !fs.existsSync(file))
        .forEach((file) => missing.push(`${name}: ${file}`));
    });
    expect(found).toBeGreaterThan(20);
    expect(missing).toEqual([]);
  });

  it('leave the choice of tool to the assistant, whose tools change', () => {
    // A tool of Claude's by its name, and never a word of plain English: they
    // are told apart by the capital and by "tool" or the backticks beside it.
    const tool =
      /\b(?:Edit|Write|Read|Bash|Grep|Glob|Skill|Agent|Task|MultiEdit|NotebookEdit|WebFetch|WebSearch)(?: (?:and|or) [A-Z]\w+)? tools?\b|`(?:Edit|Write|Read|Bash|Grep|Glob|Skill|Agent|Task)`|\bmcp__\w+/g;
    const guides = [
      path.join(ROOT, 'CLAUDE.md'),
      ...filesUnder(path.join(ROOT, 'docs', 'rules')),
      ...files.filter((file) => /\.md$/.test(file)),
    ];
    const named = guides.flatMap((file) =>
      (read(file).replace(/\s+/g, ' ').match(tool) ?? []).map(
        (found) => `${path.relative(ROOT, file)}: ${found}`,
      ),
    );
    expect(named).toEqual([]);
    [
      'the Write and Edit tools',
      'with the Edit tool',
      'never `Read` it',
    ].forEach((example) => expect(example.match(tool)).not.toBeNull());
  });

  it('hold nothing of one person: no path, conversation or address', () => {
    const personal: [string, RegExp][] = [
      ['a folder of one computer', /[a-z]:[\\/]+(?:users|dev|home)[\\/]+_?\w/i],
      ['a conversation', /local_[0-9a-f]{8}/],
      ['an address', /[\w.+-]+@(?!\d)[\w-]+\.(?:com|net|org|dev|io)\b/],
    ];
    const told = files.flatMap((file) =>
      personal
        .filter(([, pattern]) =>
          pattern.test(
            // Made-up folders the doorman's own tests and examples use.
            read(file).replace(/c:[\\/]+(?:dev|users[\\/]+x)\b/gi, ''),
          ),
        )
        .map(([what]) => `${what}: ${path.relative(ROOT, file)}`),
    );
    expect(told).toEqual([]);
    // What each pattern is there to catch.
    const examples = [
      'D:\\DEV\\somebody\\FluidEQ',
      'local_0123abcd-0000-4000-8000-000000000000',
      'somebody@example.com',
    ];
    personal.forEach(([, pattern], i) =>
      expect(pattern.test(examples[i])).toBe(true),
    );
  });
});

describe('the plugin', () => {
  it('is the one CLAUDE.md offers to install', () => {
    const marketplace = JSON.parse(
      read(ROOT, '.claude-plugin', 'marketplace.json'),
    );
    const plugin = JSON.parse(read(BOX, '.claude-plugin', 'plugin.json'));
    const [entry] = marketplace.plugins;
    expect(entry.name).toBe(plugin.name);
    expect(path.join(ROOT, entry.source)).toBe(BOX);

    const id = `${plugin.name}@${marketplace.name}`;
    expect(read(ROOT, 'CLAUDE.md')).toContain(`"${id}": false`);
    expect(read(ROOT, 'CLAUDE.md')).toContain('node devtoolbox/install.cjs');
    expect(read(BOX, 'install.cjs')).toContain(`'${id}'`);
  });

  it('names the right skill at the right moment (its own tests)', () => {
    const { status, stdout, stderr } = spawnSync(
      process.execPath,
      ['--test', path.join(BOX, 'hooks', 'devtoolbox.test.cjs')],
      { encoding: 'utf8' },
    );
    expect({ status, output: status === 0 ? '' : stdout + stderr }).toEqual({
      status: 0,
      output: '',
    });
  });

  it('starts every headless browser of its scripts muted (its own test)', () => {
    const { status, stdout, stderr } = spawnSync(
      process.execPath,
      ['--test', path.join(BOX, 'hooks', 'headless-muted.test.cjs')],
      { encoding: 'utf8' },
    );
    expect({ status, output: status === 0 ? '' : stdout + stderr }).toEqual({
      status: 0,
      output: '',
    });
  });
});
