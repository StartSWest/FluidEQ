/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type {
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
  { ok: true } | { ok: false; why: TAgentProviderWhy };

export interface IAgentProvider {
  id: TAgentProviderId;
  /** Whether it is on this computer for this account. */
  installed(): boolean;
  /** The server added, or brought to this address and key. */
  put(at: { url: string; key: string }): Promise<TProviderDone>;
  /** The server taken out; nothing to take out is done too. */
  take(): Promise<TProviderDone>;
}
