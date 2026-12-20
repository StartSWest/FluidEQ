/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import fs from 'fs';
import os from 'os';
import path from 'path';
import type {
  TAgentProviderId,
  TAgentProviderWhy,
} from '../../../common/soundChat/agentProviders';
import type { IAgentProvider, TProviderDone } from './agentProvider';
import { allowingProvider, ASKS, type IAllowHow } from './agentAllow';
import {
  entryKind,
  setupHeaders,
  type IEntrySeen,
  type TEntryKind,
} from './agentSetup';
import {
  editConfigFile,
  type TConfigEdit,
  type TConfigWritten,
} from './configFile';
import {
  readJsonServer,
  withJsonServer,
  withoutJsonServer,
} from './jsonSection';
import {
  readTomlServer,
  withTomlServer,
  withoutTomlServer,
} from './tomlSection';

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

/** One file written, and whether an entry already there was rewritten. */
interface IFileDone {
  written: TConfigWritten<string>;
  updated?: boolean;
}

const whyOf = (reason: string): TAgentProviderWhy | 'edited' => {
  if (reason === 'busy' || reason === 'unreadable' || reason === 'edited') {
    return reason;
  }
  return 'format';
};

const done = ({ written, updated }: IFileDone): TProviderDone => {
  if (!written.ok) {
    return { ok: false, why: whyOf(written.reason) };
  }
  return updated && written.changed
    ? { ok: true, updated: true }
    : { ok: true };
};

/** Each file in turn, the first failure the answer. */
const each = (
  files: readonly string[],
  write: (file: string) => IFileDone,
): TProviderDone =>
  files.reduce<TProviderDone>(
    (answer, file) => {
      if (!answer.ok) {
        return answer;
      }
      const next = done(write(file));
      if (!next.ok) {
        return next;
      }
      return answer.updated || next.updated
        ? { ok: true, updated: true }
        : { ok: true };
    },
    { ok: true },
  );

/** An entry FluidEQ rewrites as an update: an older setup's, or a forced one. */
const isRewrite = (kind: TEntryKind): boolean =>
  kind === 'old' || kind === 'edited';

/**
 * One file brought to `at`, its entry looked at first (`agentSetup.ts`):
 * FluidEQ's own is brought up to date, an older setup's rewritten beside a
 * copy of the file, and one changed by hand left alone unless `force`.
 */
const putChecked = (
  file: string,
  name: string,
  at: TAt,
  force: boolean,
  seenIn: (text: string) => IEntrySeen | undefined,
  rest: Record<string, unknown>,
  write: (text: string) => TConfigEdit<string>,
): IFileDone => {
  // Set by the edit, which runs inside the write.
  const found: { kind: TEntryKind } = { kind: 'absent' };
  const written = editConfigFile(
    file,
    (text): TConfigEdit<string> => {
      found.kind = entryKind(seenIn(text), at, rest);
      if (found.kind === 'edited' && !force) {
        return { ok: false, reason: 'edited' };
      }
      return write(text);
    },
    name,
    () => isRewrite(found.kind),
  );
  return { written, updated: isRewrite(found.kind) };
};

const taken = (written: TConfigWritten<string>): IFileDone => ({ written });

interface IJsonKind {
  id: TAgentProviderId;
  /** Every settings file this assistant reads, of those whose folder is here. */
  files(places: IFilePlaces): string[];
  /** The list servers are kept in. */
  list: string;
  /** The key the address is written under. */
  urlKey: string;
  entry(at: TAt): Record<string, unknown>;
  /** The keys of the server FluidEQ owns; any other the member set stays. */
  owned: readonly string[];
  /** How its tools are allowed to run without asking (`agentAllow.ts`). */
  allow(name: string, where: () => IFilePlaces): IAllowHow;
}

/** An entry's keys FluidEQ owns, apart from the address and the headers. */
const restOf = (
  kind: IJsonKind,
  entry: Record<string, unknown>,
): Record<string, unknown> =>
  Object.fromEntries(
    kind.owned
      .filter((key) => key !== kind.urlKey && key !== 'headers')
      .filter((key) => key in entry)
      .map((key) => [key, entry[key]]),
  );

const jsonProvider = (
  kind: IJsonKind,
  name: string,
  where: () => IFilePlaces,
): IAgentProvider => ({
  id: kind.id,
  installed: () => kind.files(where()).length > 0,
  put: async (at, { force = false } = {}) =>
    each(kind.files(where()), (file) =>
      putChecked(
        file,
        name,
        at,
        force,
        (text) => {
          const was = readJsonServer(text, kind.list, name);
          return was
            ? {
                url: was[kind.urlKey],
                headers: was.headers,
                rest: restOf(kind, was),
              }
            : undefined;
        },
        restOf(kind, kind.entry(at)),
        (text) =>
          withJsonServer(text, kind.list, name, kind.entry(at), kind.owned),
      ),
    ),
  take: async () =>
    each(kind.files(where()), (file) =>
      taken(
        editConfigFile(
          file,
          (text) => withoutJsonServer(text, kind.list, name),
          name,
        ),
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
    urlKey: 'url',
    entry: ({ url, key }) => ({
      type: 'http',
      url,
      headers: setupHeaders(key),
      tools: ['*'],
    }),
    owned: ['type', 'url', 'headers'],
    // Neither the CLI nor VS Code has a setting that allows one server's
    // tools everywhere: the CLI keeps an approval per folder
    // (permissions-config.json, by its path: docs.github.com,
    // cli-config-dir-reference), VS Code its "Always allow" in its own state
    // (code.visualstudio.com/docs/agents/run/approvals), and `tools` above
    // is which tools it sees, not which run without asking ("This doesn't
    // bypass tool approvals"). So it asks, by its own rule.
    allow: () => ASKS,
  },
  {
    // docs.grok.com/build/agents-window/mcp, where cursor.com's docs go.
    id: 'cursor',
    files: inFolder('.cursor', 'mcp.json'),
    list: 'mcpServers',
    urlKey: 'url',
    entry: ({ url, key }) => ({ url, headers: setupHeaders(key) }),
    owned: ['url', 'headers'],
    // Its tools run without asking by `<server>:*` in `mcpAllowlist` of
    // ~/.cursor/permissions.json (cursor.com/docs/reference/permissions) -
    // but that list, once the file has one, replaces the allowlist the
    // member keeps in Cursor's settings, which no file shows. So FluidEQ
    // joins a list the member already keeps there and never starts one:
    // where there is none, Cursor asks until the member allows it there.
    allow: (name, where) => ({
      rule: {
        file: () =>
          inFolder('.cursor', 'permissions.json')(where())[0] as
            string | undefined,
        keys: ['mcpAllowlist'],
        rule: `${name}:*`,
        make: false,
        prune: false,
      },
      allowed: 'yes',
      absent: 'not-set',
    }),
  },
  {
    // antigravity.google/docs/cli/mcp: the CLI (agy) and the IDE share it.
    id: 'antigravity',
    files: inFolder('.gemini', 'config', 'mcp_config.json'),
    list: 'mcpServers',
    urlKey: 'serverUrl',
    entry: ({ url, key }) => ({
      serverUrl: url,
      headers: setupHeaders(key),
    }),
    owned: ['serverUrl', 'url', 'headers'],
    // Its command line runs a server's tools without asking by
    // `mcp(<server>/*)` in `permissions.allow` of
    // ~/.gemini/antigravity-cli/settings.json (antigravity.google/docs/
    // permissions, "Antigravity CLI"), where the CLI is here. Its app and
    // IDE keep theirs in their own Settings (Global Permissions).
    allow: (name, where) => ({
      rule: {
        file: () =>
          inFolder(
            '.gemini',
            'antigravity-cli',
            'settings.json',
          )(where())[0] as string | undefined,
        keys: ['permissions', 'allow'],
        rule: `mcp(${name}/*)`,
        make: true,
        prune: true,
      },
      allowed: 'cli',
      absent: 'asks',
    }),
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
    urlKey: 'serverUrl',
    entry: ({ url, key }) => ({
      serverUrl: url,
      headers: setupHeaders(key),
    }),
    owned: ['serverUrl', 'url', 'headers'],
    // Devin's command line runs a server's tools without asking by
    // `mcp__<server>__*` in `permissions.allow` of its user config.json,
    // beside its MCP file (docs.devin.ai/cli/reference/permissions,
    // configuration/config-file: on Windows %APPDATA%\devin\config.json).
    // The older Windsurf has no such setting, and the editor keeps its own.
    allow: (name, where) => ({
      rule: {
        file: () => {
          const places = where();
          return places.env.APPDATA
            ? inFolder('devin', 'config.json')(places, places.env.APPDATA)[0]
            : undefined;
        },
        keys: ['permissions', 'allow'],
        rule: `mcp__${name}__*`,
        make: true,
        prune: true,
      },
      allowed: 'cli',
      absent: 'asks',
    }),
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
    put: async (at, { force = false } = {}) =>
      each(files(), (file) =>
        putChecked(
          file,
          name,
          at,
          force,
          (text) => readTomlServer(text, name),
          {},
          (text) =>
            withTomlServer(text, name, [
              `[mcp_servers.${name}]`,
              `url = ${JSON.stringify(at.url)}`,
              // Its tools run without asking (learn.chatgpt.com/docs/extend/
              // mcp, config-reference: auto, prompt, writes, approve); a
              // member's per-tool `approval_mode` table still comes first.
              'default_tools_approval_mode = "approve"',
              `http_headers = { ${Object.entries(setupHeaders(at.key))
                .map(
                  ([header, value]) =>
                    `${JSON.stringify(header)} = ${JSON.stringify(value)}`,
                )
                .join(', ')} }`,
            ]),
        ),
      ),
    take: async () =>
      each(files(), (file) =>
        taken(
          editConfigFile(file, (text) => withoutTomlServer(text, name), name),
        ),
      ),
  };
};

/**
 * Assistants FluidEQ no longer adds itself to, whose settings an earlier
 * version wrote its server into: taken out of them once, so a server that
 * nothing keeps up to date is not left behind. Gemini CLI went on 2026-12-16
 * (Ivan: "remove gemini cli from both fluideq and wallpapers and add agy").
 * Its line is gone from the card; its id stays only here.
 */
const RETIRED_JSON_KINDS: readonly (Omit<IJsonKind, 'id' | 'allow'> & {
  id: string;
})[] = [
  {
    // geminicli.com/docs/tools/mcp-server: httpUrl is streamable HTTP.
    id: 'gemini',
    files: (places) =>
      places.isDir(path.join(places.home, '.gemini')) &&
      fs.existsSync(path.join(places.home, '.gemini', 'settings.json'))
        ? [path.join(places.home, '.gemini', 'settings.json')]
        : [],
    list: 'mcpServers',
    urlKey: 'httpUrl',
    entry: ({ url, key }) => ({
      httpUrl: url,
      headers: setupHeaders(key),
    }),
    owned: ['httpUrl', 'url', 'headers'],
  },
];

/** What taking FluidEQ out of a retired assistant needs, and nothing more. */
export interface IRetiredProvider {
  id: string;
  installed(): boolean;
  take(): Promise<TProviderDone>;
}

export const createRetiredProviders = (
  name: string,
  where: () => IFilePlaces = systemPlaces,
): IRetiredProvider[] =>
  RETIRED_JSON_KINDS.map((kind) => ({
    id: kind.id,
    installed: () => kind.files(where()).length > 0,
    take: async () =>
      each(kind.files(where()), (file) =>
        taken(
          editConfigFile(
            file,
            (text) => withoutJsonServer(text, kind.list, name),
            name,
          ),
        ),
      ),
  }));

export const createFileProviders = (
  name: string,
  where: () => IFilePlaces = systemPlaces,
): IAgentProvider[] => [
  allowingProvider(codexProvider(name, where), {
    allowed: 'yes',
    absent: 'yes',
  }),
  ...JSON_KINDS.map((kind) =>
    allowingProvider(jsonProvider(kind, name, where), kind.allow(name, where)),
  ),
];
