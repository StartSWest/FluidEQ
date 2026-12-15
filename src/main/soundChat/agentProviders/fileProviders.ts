/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import fs from 'fs';
import os from 'os';
import path from 'path';
import type { TAgentProviderId } from '../../../common/soundChat/agentProviders';
import type { IAgentProvider, TProviderDone } from './agentProvider';
import { editConfigFile, type TConfigWritten } from './configFile';
import { withJsonServer, withoutJsonServer } from './jsonSection';
import { withTomlServer, withoutTomlServer } from './tomlSection';

/**
 * The assistants whose documentation gives a settings file for a server at
 * user level, each written the way its own documentation shows, checked
 * 2026-12-15 (the sources are beside each). Only the assistant's own folder
 * on this computer says it is installed: their install places are not
 * documented, and the folder is what each reads its settings from.
 *
 * Claude Code is not here: it has commands of its own for this
 * (`claudeCodeProvider.ts`) and locks its file while it writes. Claude's
 * desktop app is not either: its file takes only programs it starts, and
 * its connectors reach a server from Anthropic's cloud, never this
 * computer.
 */

export interface IFilePlaces {
  home: string;
  env: NodeJS.ProcessEnv;
  isDir(target: string): boolean;
}

const isDir = (target: string) => {
  try {
    return fs.statSync(target).isDirectory();
  } catch {
    return false;
  }
};

export const systemPlaces = (): IFilePlaces => ({
  home: os.homedir(),
  env: process.env,
  isDir,
});

type TAt = { url: string; key: string };

const done = (written: TConfigWritten<string>): TProviderDone => {
  if (written.ok) {
    return { ok: true };
  }
  return {
    ok: false,
    why:
      written.reason === 'busy' || written.reason === 'unreadable'
        ? written.reason
        : 'format',
  };
};

/** Each file in turn, the first failure the answer. */
const each = (
  files: readonly string[],
  write: (file: string) => TConfigWritten<string>,
): TProviderDone =>
  files.reduce<TProviderDone>(
    (answer, file) => (answer.ok ? done(write(file)) : answer),
    { ok: true },
  );

const bearer = (key: string) => `Bearer ${key}`;

interface IJsonKind {
  id: TAgentProviderId;
  /** Every settings file this assistant reads, of those whose folder is here. */
  files(places: IFilePlaces): string[];
  /** The list servers are kept in. */
  list: string;
  entry(at: TAt): Record<string, unknown>;
  /** The keys of the server FluidEQ owns; any other the member set stays. */
  owned: readonly string[];
}

const jsonProvider = (
  kind: IJsonKind,
  name: string,
  where: () => IFilePlaces,
): IAgentProvider => ({
  id: kind.id,
  installed: () => kind.files(where()).length > 0,
  put: async (at) =>
    each(kind.files(where()), (file) =>
      editConfigFile(
        file,
        (text) =>
          withJsonServer(text, kind.list, name, kind.entry(at), kind.owned),
        name,
      ),
    ),
  take: async () =>
    each(kind.files(where()), (file) =>
      editConfigFile(
        file,
        (text) => withoutJsonServer(text, kind.list, name),
        name,
      ),
    ),
});

/** A settings file whose folder is there, so the assistant is. */
const inFolder =
  (...parts: string[]) =>
  (places: IFilePlaces, base = places.home): string[] => {
    const file = path.join(base, ...parts);
    return places.isDir(path.dirname(file)) ? [file] : [];
  };

const JSON_KINDS: readonly IJsonKind[] = [
  {
    // VS Code's Copilot and the Copilot CLI read one file since VS Code's
    // own per-profile file was deprecated (code.visualstudio.com/docs/
    // agent-customization/migrate-customizations; docs.github.com, Copilot
    // CLI's add-mcp-servers).
    id: 'copilot',
    files: (places) =>
      inFolder('mcp-config.json')(
        places,
        places.env.COPILOT_HOME ?? path.join(places.home, '.copilot'),
      ),
    list: 'mcpServers',
    entry: ({ url, key }) => ({
      type: 'http',
      url,
      headers: { Authorization: bearer(key) },
      tools: ['*'],
    }),
    owned: ['type', 'url', 'headers'],
  },
  {
    // docs.grok.com/build/agents-window/mcp, where cursor.com's docs go.
    id: 'cursor',
    files: inFolder('.cursor', 'mcp.json'),
    list: 'mcpServers',
    entry: ({ url, key }) => ({ url, headers: { Authorization: bearer(key) } }),
    owned: ['url', 'headers'],
  },
  {
    // geminicli.com/docs/tools/mcp-server: httpUrl is streamable HTTP.
    id: 'gemini',
    files: (places) =>
      places.isDir(path.join(places.home, '.gemini')) &&
      fs.existsSync(path.join(places.home, '.gemini', 'settings.json'))
        ? [path.join(places.home, '.gemini', 'settings.json')]
        : [],
    list: 'mcpServers',
    entry: ({ url, key }) => ({
      httpUrl: url,
      headers: { Authorization: bearer(key) },
    }),
    owned: ['httpUrl', 'url', 'headers'],
  },
  {
    // antigravity.google/docs/cli/mcp: the CLI and the IDE share it.
    id: 'antigravity',
    files: inFolder('.gemini', 'config', 'mcp_config.json'),
    list: 'mcpServers',
    entry: ({ url, key }) => ({
      serverUrl: url,
      headers: { Authorization: bearer(key) },
    }),
    owned: ['serverUrl', 'url', 'headers'],
  },
  {
    // docs.devin.ai/windsurf/plugins/cascade/mcp names two files, the
    // editor's and the one its "Open MCP config" opens: both, where there.
    id: 'windsurf',
    files: (places) => [
      ...inFolder('.codeium', 'windsurf', 'mcp_config.json')(places),
      ...(places.env.APPDATA
        ? inFolder('devin', 'mcp_config.json')(places, places.env.APPDATA)
        : []),
    ],
    list: 'mcpServers',
    entry: ({ url, key }) => ({
      serverUrl: url,
      headers: { Authorization: bearer(key) },
    }),
    owned: ['serverUrl', 'url', 'headers'],
  },
];

/**
 * Codex, whose app, command line and editor extension share one file
 * (learn.chatgpt.com/docs/extend/mcp, config-reference): its `codex mcp
 * add` cannot set a header, so the table is written as the reference
 * gives it.
 */
const codexProvider = (
  name: string,
  where: () => IFilePlaces,
): IAgentProvider => {
  const files = () => {
    const places = where();
    const home = places.env.CODEX_HOME ?? path.join(places.home, '.codex');
    return places.isDir(home) ? [path.join(home, 'config.toml')] : [];
  };
  return {
    id: 'codex',
    installed: () => files().length > 0,
    put: async ({ url, key }) =>
      each(files(), (file) =>
        editConfigFile(
          file,
          (text) =>
            withTomlServer(text, name, [
              `[mcp_servers.${name}]`,
              `url = ${JSON.stringify(url)}`,
              `http_headers = { "Authorization" = ${JSON.stringify(bearer(key))} }`,
            ]),
          name,
        ),
      ),
    take: async () =>
      each(files(), (file) =>
        editConfigFile(file, (text) => withoutTomlServer(text, name), name),
      ),
  };
};

export const createFileProviders = (
  name: string,
  where: () => IFilePlaces = systemPlaces,
): IAgentProvider[] => [
  codexProvider(name, where),
  ...JSON_KINDS.map((kind) => jsonProvider(kind, name, where)),
];
