/** @jest-environment node */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The default theme kept up to date (`main/plus/defaultLook.ts`; Ivan,
 * 2026-12-21: "siempre descarga el default y actualiza su base"): what an
 * account brought is this computer's base with nobody signed in, and a
 * computer no account was ever used on has the app's own.
 */

import {
  createDefaultLook,
  type IDefaultLookRecord,
} from '../../../main/plus/defaultLook';
import type { ILookPack } from '../../../common/lookPack';

const themeText = (id: string, version: number, change = {}) =>
  JSON.stringify({
    format: 'fluideq-look-pack',
    schema: 1,
    id,
    kind: 'theme',
    version,
    names: { en: id },
    pictures: {},
    theme: { shade: 20 },
    ...change,
  });
const own = (version: number): ILookPack => ({
  id: 'blued-steel',
  kind: 'theme',
  version,
  names: { en: 'Blued Steel' },
  pictures: {},
});

const make = (value?: IDefaultLookRecord, bundled = [own(7)]) => {
  const box = { value };
  const store = {
    available: () => true,
    clear: () => {
      box.value = undefined;
    },
    read: () => box.value,
    write: (next: IDefaultLookRecord) => {
      box.value = next;
    },
  };
  return { box, look: createDefaultLook(store, async () => bundled) };
};
const named = async (looks: Promise<ILookPack[]>) =>
  (await looks).map(({ id, version }) => `${id}@${version}`);

describe('the default theme on this computer', () => {
  it('is the app’s own until an account brings one', async () => {
    const { look } = make();
    expect(look.id()).toBeUndefined();
    expect(await named(look.looks())).toEqual(['blued-steel@7']);
    expect(await look.has('blued-steel', 7)).toBe(true);
    expect(await look.has('blued-steel', 8)).toBe(false);
  });

  it('is the one brought, from then on and at the next launch', async () => {
    const { look, box } = make();
    look.keep({
      id: 'blued-steel',
      version: 8,
      text: themeText('blued-steel', 8),
    });
    expect(await named(look.looks())).toEqual(['blued-steel@8']);
    const { look: later } = make(box.value);
    expect(later.id()).toBe('blued-steel');
    expect(await named(later.looks())).toEqual(['blued-steel@8']);
    expect(await later.has('blued-steel', 8)).toBe(true);
  });

  it('may be another theme, with the app’s own still beside it', async () => {
    const { look } = make({
      id: 'jade',
      version: 2,
      text: themeText('jade', 2),
    });
    expect(look.id()).toBe('jade');
    expect(await named(look.looks())).toEqual(['jade@2', 'blued-steel@7']);
    // Made the default again, the app's own is brought like any other.
    expect(await look.has('blued-steel', 7)).toBe(false);
  });

  it('gives way to a newer one that came with an update of FluidEQ', async () => {
    const { look } = make(
      { id: 'blued-steel', version: 8, text: themeText('blued-steel', 8) },
      [own(9)],
    );
    expect(await named(look.looks())).toEqual(['blued-steel@9']);
  });

  it.each([
    ['another look’s file', themeText('somebody-else', 8)],
    ['a look that is no theme', themeText('jade', 8, { kind: 'rack' })],
    ['no pack at all', 'x'],
  ])('is the app’s own when what is kept is %s', async (_what, text) => {
    const { look } = make({ id: 'jade', version: 8, text });
    expect(look.id()).toBeUndefined();
    expect(await named(look.looks())).toEqual(['blued-steel@7']);
  });
});
