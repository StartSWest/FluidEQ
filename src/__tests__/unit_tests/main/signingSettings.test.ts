/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import {
  pnpmLauncher,
  readSigningAccount,
  readSigningSettings,
  toBuilderArgs,
  verifyUpdateConfig,
} from '../../../../.erb/scripts/package-signed';
import manifest from '../../../../package.json';
import { SIGNED_UPDATE_FEED_URL } from '../../../common/updateChannel';

const COMPLETE = {
  FLUIDEQ_SIGN_ENDPOINT: 'https://eus.codesigning.azure.net',
  FLUIDEQ_SIGN_ACCOUNT: 'fluideq-signing',
  FLUIDEQ_SIGN_PROFILE: 'fluideq-profile',
  FLUIDEQ_SIGN_PUBLISHER: 'Ivan Carmenates Garcia',
  FLUIDEQ_SIGN_SUBJECT:
    'CN=Ivan Carmenates Garcia, O=Ivan Carmenates Garcia, L=Miami, S=Florida, C=US',
  AZURE_TENANT_ID: 'tenant',
  AZURE_CLIENT_ID: 'client',
  AZURE_CLIENT_SECRET: 'secret',
};

const SETTINGS = readSigningSettings(COMPLETE)!;

describe('reading the signing configuration', () => {
  it('says nothing is configured when nothing is', () => {
    // The ordinary case. An unsigned build must always work, on a fresh clone
    // and in CI, so an empty environment is not an error.
    expect(readSigningSettings({})).toBeUndefined();
  });

  it('reads a complete configuration', () => {
    expect(readSigningSettings(COMPLETE)).toEqual({
      signing: {
        endpoint: 'https://eus.codesigning.azure.net',
        codeSigningAccountName: 'fluideq-signing',
        certificateProfileName: 'fluideq-profile',
        publisherName: 'Ivan Carmenates Garcia',
      },
      updateUrl: SIGNED_UPDATE_FEED_URL,
    });
  });

  it('takes a test feed in place of the public one', () => {
    expect(
      readSigningSettings({
        ...COMPLETE,
        FLUIDEQ_UPDATE_URL: 'https://updates.example.com/fluideq/',
      })?.updateUrl,
    ).toBe('https://updates.example.com/fluideq/');
  });

  it('refuses to build a signed release with the bridge pin set', () => {
    expect(() =>
      readSigningSettings({ ...COMPLETE, FLUIDEQ_UPDATE_BRIDGE: '1' }),
    ).toThrow(/bridge/);
  });

  it.each(Object.keys(COMPLETE))('refuses when %s is missing', (name) => {
    // Half a configuration is the dangerous state: it looks set up, and
    // whichever piece is absent fails somewhere far from here — a missing
    // credential during the build, a missing publisher months later when the
    // updater silently rejects every download it verifies.
    const partial = { ...COMPLETE };
    delete (partial as Record<string, string>)[name];
    expect(() => readSigningSettings(partial)).toThrow(/partly configured/);
  });

  it('names what is missing, rather than only complaining', () => {
    expect(() =>
      readSigningSettings({ FLUIDEQ_SIGN_ENDPOINT: 'https://x' }),
    ).toThrow(/AZURE_CLIENT_SECRET/);
  });

  it.each([
    // A publisher name instead of the full subject.
    'Ivan Carmenates Garcia',
    // Another certificate's subject.
    'CN=Ivan Carmenates, O=Ivan Carmenates, C=US',
  ])('refuses the certificate subject %s', (subject) => {
    // The subject is compiled into the Dynamic Lighting helper before anything
    // is signed; a wrong one would only fail at the end of the build.
    expect(() =>
      readSigningSettings({ ...COMPLETE, FLUIDEQ_SIGN_SUBJECT: subject }),
    ).toThrow(/full subject/);
  });

  it('accepts a quoted common name in the subject', () => {
    // How Windows writes a name with a comma in it.
    const publisher = 'Carmenates, Inc.';
    expect(() =>
      readSigningSettings({
        ...COMPLETE,
        FLUIDEQ_SIGN_PUBLISHER: publisher,
        FLUIDEQ_SIGN_SUBJECT: `CN="${publisher}", O="${publisher}", C=US`,
      }),
    ).not.toThrow();
  });

  it.each([
    'http://updates.example.com/fluideq/',
    'https://user:password@updates.example.com/fluideq/',
    'not a URL',
  ])('refuses the unsafe update URL %s', (updateUrl) => {
    expect(() =>
      readSigningSettings({ ...COMPLETE, FLUIDEQ_UPDATE_URL: updateUrl }),
    ).toThrow(/HTTPS URL/);
  });

  it('builds the overrides electron-builder expects', () => {
    // Passed on the command line rather than written into package.json,
    // because config sitting in the manifest would make every unsigned build
    // attempt to sign and fail.
    const args = toBuilderArgs(SETTINGS);
    expect(args).toContain(
      '--config.win.azureSignOptions.publisherName=Ivan Carmenates Garcia',
    );
    expect(
      args.filter((arg) => arg.startsWith('--config.win.azureSignOptions.')),
    ).toHaveLength(4);
  });

  it('adds the generic feed only for the signed build', () => {
    // The base manifest has no provider at all. The signing script must add the
    // generic feed explicitly rather than letting an ordinary package inherit
    // any update capability.
    const args = toBuilderArgs(SETTINGS);
    expect(args).toContain('--config.publish.provider=generic');
    expect(args).toContain(`--config.publish.url=${SIGNED_UPDATE_FEED_URL}`);
    // signed.yml: latest.yml carries the bridge for 2.4.x copies.
    expect(args).toContain('--config.publish.channel=signed');
  });
});

describe('reading the signing account for the bridge', () => {
  // The bridge ships unsigned but signs its NSIS plug-ins when the account is
  // here. It always has the publisher it hands over to, so that alone is no
  // account, and the certificate's subject is no part of signing a file.
  it('reads the account without the subject or a feed', () => {
    const { FLUIDEQ_SIGN_SUBJECT: _subject, ...account } = COMPLETE;
    expect(readSigningAccount(account)).toEqual(SETTINGS.signing);
  });

  it('says there is none with only the publisher, or nothing at all', () => {
    expect(
      readSigningAccount({ FLUIDEQ_SIGN_PUBLISHER: 'Ivan Carmenates Garcia' }),
    ).toBeUndefined();
    expect(readSigningAccount({})).toBeUndefined();
  });

  it('refuses part of the account, naming what is missing', () => {
    const { AZURE_CLIENT_SECRET: _secret, ...partial } = COMPLETE;
    expect(() => readSigningAccount(partial)).toThrow(
      /partly configured[\s\S]*Missing: AZURE_CLIENT_SECRET$/m,
    );
    expect(() =>
      readSigningAccount({
        FLUIDEQ_SIGN_ENDPOINT: COMPLETE.FLUIDEQ_SIGN_ENDPOINT,
      }),
    ).toThrow(
      /Missing: FLUIDEQ_SIGN_ACCOUNT, FLUIDEQ_SIGN_PROFILE, FLUIDEQ_SIGN_PUBLISHER/,
    );
  });
});

describe('checking what the built app will do when it updates', () => {
  const good = [
    'provider: generic',
    `url: ${SIGNED_UPDATE_FEED_URL}`,
    'channel: signed',
    'publisherName: Ivan Carmenates Garcia',
    'updaterCacheDirName: fluideq-app-updater',
  ].join('\n');

  it('passes a correctly configured build', () => {
    expect(verifyUpdateConfig(good, SETTINGS)).toEqual([]);
  });

  it('fails a build whose updater verifies nothing', () => {
    // No publisherName means NsisUpdater.verifySignature returns early without
    // checking anything, and an unsigned installer would be accepted. The
    // installer looks perfect; only a user finds out, much later.
    const yaml = good.replace(/^publisherName:.*$/m, '');
    expect(verifyUpdateConfig(yaml, SETTINGS)).toEqual([
      expect.stringContaining('no publisherName'),
    ]);
  });

  it('fails a build signed as somebody else', () => {
    const yaml = good.replace(
      'publisherName: Ivan Carmenates Garcia',
      'publisherName: Ivan Carmenates',
    );
    expect(verifyUpdateConfig(yaml, SETTINGS)).toEqual([
      expect.stringContaining('would be rejected'),
    ]);
  });

  it('fails a signed build still pointed at GitHub', () => {
    const yaml = good.replace('provider: generic', 'provider: github');
    expect(verifyUpdateConfig(yaml, SETTINGS)).toEqual([
      expect.stringContaining('must'),
    ]);
  });

  it('reads a publisher name the writer quoted', () => {
    // electron-builder quotes values that need it, and a name with a comma in
    // it — which a certificate subject may well have — comes back quoted.
    const yaml = good.replace(
      'publisherName: Ivan Carmenates Garcia',
      'publisherName: "Ivan Carmenates Garcia"',
    );
    expect(verifyUpdateConfig(yaml, SETTINGS)).toEqual([]);
  });

  it('reads the publisher list electron-builder actually writes', () => {
    // Copied from the first signed build's app-update.yml (2026-11-11), which
    // the old `key: value` reading refused as "- Ivan Carmenates Garcia".
    const written = [
      'provider: generic',
      `url: ${SIGNED_UPDATE_FEED_URL}`,
      'channel: signed',
      'updaterCacheDirName: fluideq-app-updater',
      'publisherName:',
      '  - Ivan Carmenates Garcia',
    ].join('\r\n');
    expect(verifyUpdateConfig(written, SETTINGS)).toEqual([]);
  });

  it('fails a publisher list that names somebody else too', () => {
    // The updater accepts an installer signed by any name on the list.
    const yaml = good.replace(
      'publisherName: Ivan Carmenates Garcia',
      'publisherName:\n  - Ivan Carmenates Garcia\n  - Someone Else',
    );
    expect(verifyUpdateConfig(yaml, SETTINGS)).toEqual([
      expect.stringContaining('"Someone Else"'),
    ]);
  });

  it('fails a publisher key with nothing under it', () => {
    // Without the line-bound reading, the next key became the "name".
    const yaml = good.replace(
      'publisherName: Ivan Carmenates Garcia',
      'publisherName:',
    );
    expect(verifyUpdateConfig(yaml, SETTINGS)).toEqual([
      expect.stringContaining('no publisherName'),
    ]);
  });

  it('fails a build that would read latest.yml', () => {
    const yaml = good.replace(/^channel: signed$/m, '');
    expect(verifyUpdateConfig(yaml, SETTINGS)).toEqual([
      expect.stringContaining('latest.yml belongs to the bridge'),
    ]);
  });

  it('fails a build pointed at a different generic feed', () => {
    const yaml = good.replace(
      `url: ${SIGNED_UPDATE_FEED_URL}`,
      'url: https://somewhere-else.example.com/',
    );
    expect(verifyUpdateConfig(yaml, SETTINGS)).toEqual([
      expect.stringContaining('somewhere-else.example.com'),
    ]);
  });
});

describe('starting pnpm again for the build', () => {
  const NODE = 'C:\\node\\node.exe';

  it('runs a pnpm script under Node, as pnpm 10 and older are', () => {
    expect(pnpmLauncher('C:\\pnpm\\bin\\pnpm.cjs', NODE)).toEqual({
      command: NODE,
      prefix: ['C:\\pnpm\\bin\\pnpm.cjs'],
    });
  });

  it("runs pnpm 11's native program directly", () => {
    const exe = 'C:\\pnpm\\node_modules\\@pnpm\\exe\\pnpm.exe';
    expect(pnpmLauncher(exe, NODE)).toEqual({ command: exe, prefix: [] });
    expect(pnpmLauncher('/usr/local/bin/pnpm', NODE)).toEqual({
      command: '/usr/local/bin/pnpm',
      prefix: [],
    });
  });

  it('refuses a shim that would need a command shell, or nothing at all', () => {
    expect(pnpmLauncher('C:\\pnpm\\bin\\pnpm.CMD', NODE)).toBeUndefined();
    expect(pnpmLauncher('C:\\pnpm\\bin\\pnpm.ps1', NODE)).toBeUndefined();
    expect(pnpmLauncher(undefined, NODE)).toBeUndefined();
  });
});

describe('the unsigned package manifest', () => {
  it('contains no GitHub or other update provider', () => {
    const build = manifest.build as typeof manifest.build & {
      publish?: { provider?: string };
    };
    expect(build.publish).toBeUndefined();
    expect(JSON.stringify(build)).not.toContain('"provider":"github"');
  });
});
