/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The AI assistants FluidEQ adds its sound server to by itself, and where
 * each one stands, as the "Use your own AI" card lists them
 * (`main/soundChat/agentProviders/`).
 */

/**
 * What every assistant knows FluidEQ's sound server as, apart from the
 * Studio's `fluideq`: the name in its settings, and the start of its tools'
 * names (`mcp__fluideq-sound__read_sound`).
 */
export const SOUND_DOOR_SERVER = 'fluideq-sound';

export const AGENT_PROVIDERS = [
  'claude-code',
  'codex',
  'copilot',
  'cursor',
  'gemini',
  'antigravity',
  'windsurf',
] as const;
export type TAgentProviderId = (typeof AGENT_PROVIDERS)[number];

/** Why adding or taking out failed, for its line on the card. */
export const AGENT_PROVIDER_WHYS = [
  /** Another program had the settings file: Retry. */
  'busy',
  /** The settings file is written in a way FluidEQ will not rewrite. */
  'format',
  /** The settings file could not be read or written. */
  'unreadable',
  /** The assistant's own command did not do it. */
  'command',
] as const;
export type TAgentProviderWhy = (typeof AGENT_PROVIDER_WHYS)[number];

export type TAgentProviderState =
  | { state: 'missing' }
  | { state: 'working' }
  /**
   * `canOpen` where FluidEQ can start it on a new conversation the way its
   * maker documents (`main/soundChat/agentProviders/agentOpen.ts`);
   * `updated` where FluidEQ just rewrote an entry of an older setup
   * (`main/soundChat/agentProviders/agentSetup.ts`).
   */
  | { state: 'connected'; canOpen?: true; updated?: true }
  /** Its entry was changed by hand: left alone until the member's Update. */
  | { state: 'edited' }
  /** The door is shut: the server is not in it. */
  | { state: 'off' }
  | { state: 'failed'; why: TAgentProviderWhy };

export type TAgentProviderStates = Record<
  TAgentProviderId,
  TAgentProviderState
>;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const readState = (raw: unknown): TAgentProviderState => {
  if (!isRecord(raw)) {
    return { state: 'missing' };
  }
  if (raw.state === 'failed') {
    return {
      state: 'failed',
      why: (AGENT_PROVIDER_WHYS as readonly unknown[]).includes(raw.why)
        ? (raw.why as TAgentProviderWhy)
        : 'command',
    };
  }
  if (raw.state === 'connected') {
    return {
      state: 'connected',
      ...(raw.canOpen === true ? { canOpen: true } : {}),
      ...(raw.updated === true ? { updated: true } : {}),
    };
  }
  return raw.state === 'working' ||
    raw.state === 'off' ||
    raw.state === 'edited'
    ? { state: raw.state }
    : { state: 'missing' };
};

/** What main sent, read field by field. */
export const readAgentProviderStates = (raw: unknown): TAgentProviderStates =>
  Object.fromEntries(
    AGENT_PROVIDERS.map((id) => [
      id,
      readState(isRecord(raw) ? raw[id] : undefined),
    ]),
  ) as TAgentProviderStates;
