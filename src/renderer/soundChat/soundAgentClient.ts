/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { TAgentProviderId } from '../../common/soundChat/agentProviders';

/**
 * The AI assistants by the names their makers give them, never translated.
 */
export const AGENT_PROVIDER_NAMES: Record<TAgentProviderId, string> = {
  'claude-code': 'Claude Code',
  codex: 'Codex',
  copilot: 'VS Code · Copilot',
  cursor: 'Cursor',
  gemini: 'Gemini CLI',
  antigravity: 'Antigravity',
  windsurf: 'Windsurf',
};

/**
 * The name an assistant's program says hello with, as the member knows it:
 * Codex introduces itself as "codex-mcp-client", Claude Code as
 * "claude-code" (both seen 2026-12-15). Anything else is shown as it came;
 * nothing at all is undefined, and the card says "your AI".
 */
const KNOWN: readonly [RegExp, string][] = [
  [/^codex/i, 'Codex'],
  [/^claude-code/i, 'Claude Code'],
  [/copilot|visual studio code|vscode/i, 'VS Code · Copilot'],
  [/cursor/i, 'Cursor'],
  [/antigravity/i, 'Antigravity'],
  [/gemini/i, 'Gemini CLI'],
  [/windsurf|devin/i, 'Windsurf'],
];

const soundAgentClientName = (raw: string): string | undefined => {
  const name = raw.trim();
  if (!name) {
    return undefined;
  }
  return KNOWN.find(([pattern]) => pattern.test(name))?.[1] ?? name;
};

export default soundAgentClientName;
