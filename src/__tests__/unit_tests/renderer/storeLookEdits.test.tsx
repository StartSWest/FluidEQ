/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A Store graph style, a theme's included, is edited over its pack (Ivan,
 * 2026-12-14: "why I cannot edit graph styles that comes with themes?"):
 * Edit look opens on it, Save keeps the change on this computer, Restore
 * original forgets it, and it is never copied or exported, because a look
 * of the member's own is a file they may share and a pack is the Store's.
 */

import { act, fireEvent, render, screen } from '@testing-library/react';
import en from 'common/i18n/en';
import type { ILookPack } from 'common/lookPack';
import LookDesigner from 'renderer/components/LookDesigner';
import { refreshLookStore } from 'renderer/store/lookStoreState';
import { setGraphLook, getGraphLookId } from 'renderer/utils/graphStyle';
import {
  getOriginalStoreGraphLook,
  getStoreGraphLook,
  storeLookId,
} from 'renderer/utils/storeGraphLooks';
import {
  clearStoreLookEdit,
  getStoreLookEdits,
  saveStoreLookEdit,
} from 'renderer/utils/storeLookEdits';
import { ownPacks } from '../../utils/controlsPackKit';

jest.mock('../../../renderer/graph/textureUpload', () => {
  class TextureError extends Error {
    readonly reason = 'unreadable';
  }
  return { TextureError, tileFromFile: jest.fn() };
});

const PICTURE = `data:image/webp;base64,${'UklGR'.padEnd(64, 'A')}`;
const ID = storeLookId('liquid-gold');

const pack: ILookPack = {
  id: 'liquid-gold',
  kind: 'graph',
  version: 1,
  names: { en: 'Liquid gold' },
  pictures: { gold: PICTURE },
  graph: {
    style: 'mirrorbars',
    palette: 'level',
    stops: [
      { colour: '#5a3500', at: 0 },
      { colour: '#ffe08a', at: 1 },
    ],
    tuning: { glow: 0.55 },
    picture: 'gold',
  },
};

const original = () => {
  const look = getOriginalStoreGraphLook(ID);
  if (!look) {
    throw new Error('the pack is not owned');
  }
  return look;
};

beforeEach(async () => {
  window.localStorage.clear();
  await act(() => ownPacks([pack], refreshLookStore));
  clearStoreLookEdit(ID);
});

describe('a Store graph style edited over its pack', () => {
  it('is drawn with the change, and the pack stays as it came', () => {
    saveStoreLookEdit(
      ID,
      { ...original(), tuning: { ...original().tuning, glow: 0.2 } },
      original(),
    );
    expect(getStoreGraphLook(ID)?.tuning.glow).toBe(0.2);
    expect(original().tuning.glow).toBe(0.55);
    // Its picture is still the pack's, and was not copied into storage.
    expect(getStoreGraphLook(ID)?.tuning.textureImage).toBe(PICTURE);
    expect(window.localStorage.getItem('fluideq.storeLookEdits')).not.toContain(
      'UklGR',
    );
  });

  it('keeps no edit when saved as the pack has it (the control)', () => {
    saveStoreLookEdit(ID, original(), original());
    expect(getStoreLookEdits()[ID]).toBeUndefined();
  });

  it('opens Edit look on it with Save and Restore original, and no copy, export or import', () => {
    setGraphLook(ID);
    render(<LookDesigner onClose={jest.fn()} />);
    expect(screen.getByRole('button', { name: en['look.save'] })).toBeTruthy();
    const restore = screen.getByRole('button', { name: en['look.restore'] });
    expect(restore).toHaveProperty('disabled', true);
    expect(
      screen.queryByRole('button', { name: en['look.saveCopy'] }),
    ).toBeNull();
    expect(
      screen.queryByRole('button', { name: en['look.export'] }),
    ).toBeNull();
    expect(screen.queryByLabelText(en['look.import'])).toBeNull();
  });

  it('saves the change over the pack and Restore original takes it back', () => {
    saveStoreLookEdit(
      ID,
      { ...original(), tuning: { ...original().tuning, glow: 0.2 } },
      original(),
    );
    setGraphLook(ID);
    const onClose = jest.fn();
    render(<LookDesigner onClose={onClose} />);
    const restore = screen.getByRole('button', { name: en['look.restore'] });
    expect(restore).toHaveProperty('disabled', false);
    fireEvent.click(restore);
    expect(getStoreLookEdits()[ID]).toBeUndefined();
    expect(getStoreGraphLook(ID)?.tuning.glow).toBe(0.55);
    fireEvent.click(screen.getByRole('button', { name: en['look.save'] }));
    expect(onClose).toHaveBeenCalled();
    // Still the pack on the graph, never a copy of the member's own.
    expect(getGraphLookId()).toBe(ID);
  });
});
