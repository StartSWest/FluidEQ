/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The sound chat's Claude Code is closed: the tools it is started with, and
 * nothing of the member's own - where a scene's chat is the member's whole
 * Claude Code. And a scene's chat is started exactly as it was.
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import { SOUND_TOOLS } from '../../../common/soundChat/soundChat';
import {
  chatTools,
  claudeCodeCommand,
} from '../../../main/studioChat/chatLaunch';
import { stepOf } from '../../../main/studioChat/chatStream';
import type { TChatAsks } from '../../../main/studioChat/chatAsks';
import {
  answerPermission,
  keptRules,
} from '../../../main/studioChat/chatPermission';
import type { IChatProcess } from '../../../main/studioChat/chatProcess';
import { soundCardOf, soundStepOf } from '../../../main/soundChat/soundSteps';

let root: string;

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'sound-chat-'));
});
afterEach(() => {
  fs.rmSync(root, { recursive: true, force: true });
});

const closed = {
  tools: 'WebSearch,WebFetch',
  allowed: SOUND_TOOLS.map((tool) => `mcp__fluideq__${tool}`),
};

const launch = (own?: typeof closed, skills?: string) =>
  claudeCodeCommand({
    own: root,
    folder: root,
    executable: 'claude',
    brief: 'brief',
    tools: { url: 'http://127.0.0.1:1/mcp', key: 'key' },
    model: 'default',
    effort: 'default',
    sessionId: undefined,
    ...(skills ? { skills } : {}),
    ...(own ? { closed: own } : {}),
  });

const after = (args: readonly string[], flag: string) =>
  args[args.indexOf(flag) + 1];

describe("the sound chat's Claude Code", () => {
  it('has the tools it is given and no others', () => {
    const { args } = launch(closed);
    expect(after(args, '--tools')).toBe('WebSearch,WebFetch');
    const from = args.indexOf('--allowedTools') + 1;
    expect(args.slice(from, from + closed.allowed.length)).toEqual(
      closed.allowed,
    );
    // No file tool and no shell is among them, allowed or offered.
    expect(args.join(' ')).not.toMatch(/\b(Read|Edit|Write|Bash|PowerShell)\b/);
  });

  it("loads none of the member's tool servers, settings, plugins or skills", () => {
    const { args } = launch(closed, path.join(root, 'skills'));
    expect(args).toContain('--strict-mcp-config');
    expect(after(args, '--setting-sources')).toBe('project');
    expect(args).not.toContain('--plugin-dir');
  });

  it('still asks the member before anything not allowed', () => {
    const { args } = launch(closed);
    expect(after(args, '--permission-mode')).toBe('manual');
    expect(after(args, '--permission-prompt-tool')).toBe('stdio');
  });
});

describe("a scene's chat, beside it", () => {
  it("is still the member's whole Claude Code", () => {
    const { args } = launch(undefined, path.join(root, 'skills'));
    expect(after(args, '--tools')).toBe(chatTools());
    expect(after(args, '--setting-sources')).toBe('user');
    expect(args).not.toContain('--strict-mcp-config');
    expect(args).toContain('--plugin-dir');
  });
});

describe("the sound chat's tools in a reply", () => {
  it('are each a step of their own, by name', () => {
    expect(stepOf('1', 'mcp__fluideq__measure_track', {})).toEqual({
      id: '1',
      kind: 'sound',
      sound: { tool: 'measure_track' },
      state: 'running',
    });
    // A scene tool on the same door is not one of them.
    expect(stepOf('2', 'mcp__fluideq__look_at_scene', {}).kind).toBe('look');
    expect(soundStepOf('3', 'mcp__other__measure_track', 'fluideq')).toBe(
      undefined,
    );
  });

  it('carry the card their answer holds, as text or as blocks', () => {
    const card = { card: 'kept', name: 'Warm' };
    expect(soundCardOf(JSON.stringify(card))).toEqual(card);
    expect(soundCardOf([{ type: 'text', text: JSON.stringify(card) }])).toEqual(
      card,
    );
    expect(soundCardOf([{ type: 'text', text: 'no card here' }])).toBe(
      undefined,
    );
  });
});

describe('Always allow', () => {
  const answered = async (keepsRules: boolean) => {
    const lines: string[] = [];
    await answerPermission(
      { tool: async () => 'chat' } as unknown as TChatAsks,
      'chat',
      { write: (line: string) => lines.push(line) } as unknown as IChatProcess,
      {
        type: 'permission',
        requestId: 'r1',
        name: 'WebSearch',
        tool: 'WebSearch',
        detail: 'Steely Dan Aja',
        input: { query: 'Steely Dan Aja' },
        suggestions: [{ type: 'addRules', rules: [] }],
      },
      new AbortController().signal,
      undefined,
      keepsRules,
    );
    return JSON.parse(lines[0]).response.response as {
      behavior: string;
      updatedPermissions?: unknown[];
    };
  };

  it("writes no rule into the member's settings from the sound chat", async () => {
    // Its Claude Code reads none of them: the chat's own memory of an
    // Always is all there is, and a rule written there would be one the
    // member finds in their own Claude Code and never made.
    const answer = await answered(false);
    expect(answer.behavior).toBe('allow');
    expect(answer.updatedPermissions).toBeUndefined();
  });

  it("still does from a scene's chat, where it is the member's rule", async () => {
    expect((await answered(true)).updatedPermissions).toEqual(
      keptRules([{ type: 'addRules', rules: [] }]),
    );
  });
});
