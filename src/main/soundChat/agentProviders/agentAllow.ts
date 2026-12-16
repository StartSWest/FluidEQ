/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import fs from 'fs';
import path from 'path';
import type { TAgentAllow } from '../../../common/soundChat/agentProviders';
import type { IAgentProvider, TProviderDone } from './agentProvider';
import { editConfigFile, type TConfigWritten } from './configFile';
import { withJsonListItem, withoutJsonListItem } from './jsonSection';

/**
 * FluidEQ's sound tools allowed in an assistant, so it runs them without
 * asking the member each time (Ivan, 2026-12-16, for both apps: "this needs
 * to be done properly and the app needs to ship it"): one rule for
 * FluidEQ's own server, in the list that assistant's own documentation
 * gives for that, put in with its server entry and taken out with it. The
 * same rules as FluidWallpapers' (its `ownAiAllow.ts`, researched there
 * with each assistant's documentation and tried with Claude Code and Codex).
 *
 * Only that rule. The member's other rules, lists and keys stay as they
 * are, and so do their deny and ask rules, which every one of these
 * assistants weighs before an allow: a member who wants to be asked about
 * one of FluidEQ's tools says so there, and FluidEQ never touches that. The
 * tools are limited by the door itself - a draft is played for the member
 * to keep or bring back, nothing is deleted, no account or credits - which
 * is why allowing them is safe.
 *
 * A server under FluidEQ's name that it did not write is never allowed: the
 * rule names the server, so it would allow that one's tools.
 */

export interface IAllowRule {
  /**
   * The settings file the rule goes in, or none where the part of the
   * assistant that reads it is not on this computer.
   */
  file(): string | undefined;
  /** Where its list is in the file: `['permissions', 'allow']`. */
  keys: readonly string[];
  /** The rule, in the assistant's own form for every tool of the server. */
  rule: string;
  /**
   * A missing list is made, its folder too where `makeFolder`. Not where
   * the file's list replaces one the member keeps in the app (Cursor).
   */
  make: boolean;
  makeFolder?: boolean;
  /** An emptied list goes again: where an empty list and none say the same. */
  prune: boolean;
}

/** What the member is told when the rule is in, or its file is not here. */
export interface IAllowHow {
  rule?: IAllowRule;
  /** With the rule in, or put in at all where there is no rule. */
  allowed: TAgentAllow;
  /** Where the rule's file is not here, or its list is kept elsewhere. */
  absent: TAgentAllow;
}

/** Where an assistant has no setting that allows one server: it asks. */
export const ASKS: IAllowHow = { allowed: 'asks', absent: 'asks' };

const allow = (rule: IAllowRule): 'set' | 'absent' | 'refused' => {
  const file = rule.file();
  if (!file) {
    return 'absent';
  }
  try {
    if (rule.makeFolder) {
      fs.mkdirSync(path.dirname(file), { recursive: true });
    }
  } catch {
    return 'refused';
  }
  // Set by the edit, which runs inside the write.
  const found = { absent: false };
  const written = editConfigFile(
    file,
    (text) => {
      const edit = withJsonListItem(text, rule.keys, rule.rule, rule.make);
      found.absent = edit.ok && 'absent' in edit;
      return edit;
    },
    // A file that holds the rule already is not the member's own copy.
    rule.rule,
  );
  if (!written.ok) {
    return 'refused';
  }
  return found.absent ? 'absent' : 'set';
};

const revoke = (rule: IAllowRule): TConfigWritten<string> => {
  const file = rule.file();
  if (!file || !fs.existsSync(file)) {
    return { ok: true, changed: false };
  }
  return editConfigFile(
    file,
    (text) => withoutJsonListItem(text, rule.keys, rule.rule, rule.prune),
    rule.rule,
  );
};

/** `provider`, its tools allowed as `how` says. */
export const allowingProvider = (
  provider: IAgentProvider,
  how: IAllowHow,
): IAgentProvider => ({
  id: provider.id,
  installed: () => provider.installed(),
  put: async (at, options): Promise<TProviderDone> => {
    const put = await provider.put(at, options);
    const { rule } = how;
    if (!put.ok) {
      // Another program's server under the name keeps no rule of ours.
      if (put.why === 'edited' && rule) {
        revoke(rule);
      }
      return put;
    }
    if (!rule) {
      return { ...put, allow: how.allowed };
    }
    const done = allow(rule);
    if (done === 'refused') {
      return { ...put, allow: 'not-set' };
    }
    return { ...put, allow: done === 'set' ? how.allowed : how.absent };
  },
  take: async (): Promise<TProviderDone> => {
    const taken = await provider.take();
    if (!how.rule) {
      return taken;
    }
    const gone = revoke(how.rule);
    if (taken.ok && !gone.ok) {
      // Its file's own reasons, Retry-able, as the entry's are.
      return {
        ok: false,
        why:
          gone.reason === 'busy' || gone.reason === 'unreadable'
            ? gone.reason
            : 'format',
      };
    }
    return taken;
  },
});
