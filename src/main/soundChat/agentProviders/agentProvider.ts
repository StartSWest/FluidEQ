/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type {
  TAgentAllow,
  TAgentProviderId,
  TAgentProviderWhy,
} from '../../../common/soundChat/agentProviders';

/**
 * One AI assistant FluidEQ adds its sound server to by itself (Ivan,
 * 2026-12-15: "it needs to register always its own on each AI provider ...
 * never pending on any other ai"), in the way that assistant's own
 * documentation gives, never by asking an AI to do it.
 */

export type TProviderDone =
  /**
   * `updated`: an entry of an older FluidEQ setup was rewritten; `allow`:
   * whether it now runs FluidEQ's tools without asking (`agentAllow.ts`).
   */
  | { ok: true; updated?: true; allow?: TAgentAllow }
  /** `edited`: an entry changed by hand, left as it is. */
  | { ok: false; why: TAgentProviderWhy | 'edited' };

export interface IPutOptions {
  /** The member's Update: an entry changed by hand is written over too. */
  force?: boolean;
}

export interface IAgentProvider {
  id: TAgentProviderId;
  /** Whether it is on this computer for this account. */
  installed(): boolean;
  /** The server added, or brought to this address and key. */
  put(
    at: { url: string; key: string },
    options?: IPutOptions,
  ): Promise<TProviderDone>;
  /** The server taken out; nothing to take out is done too. */
  take(): Promise<TProviderDone>;
}
