/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Edit look on a style FluidEQ ships (Ivan, 2026-12-11): Save changes that
 * style itself, Save as copy makes a look of the member's own, and Restore
 * original puts the style back as it ships.
 */

import { act, fireEvent, render, screen } from '@testing-library/react';
import en from 'common/i18n/en';
import { GRAPH_FORM_LOOKS, graphLookId } from 'common/graphStyles';
import { getDefaultTuning } from 'common/customLooks';
import LookDesigner from 'renderer/components/LookDesigner';
import { shippedStillOf } from 'renderer/graph/lookStills/shippedStill';
import {
  deleteCustomLook,
  getCustomLooks,
  readLookDraft,
} from 'renderer/utils/customLooks';
import {
  getGraphLookId,
  getResolvedLook,
  getSelectableLooks,
  setGraphLook,
} from 'renderer/utils/graphStyle';
import { clearStyleEdit, getStyleEdits } from 'renderer/utils/styleEdits';

jest.mock('renderer/graph/textureUpload', () => {
  class TextureError extends Error {
    readonly reason = 'unreadable';
  }
  return { TextureError, tileFromFile: jest.fn() };
});

const STYLE = 'analyzer' as const;
const original = getDefaultTuning(STYLE);
const id = graphLookId(STYLE, 'auto');

const open = () => {
  const onClose = jest.fn();
  return { onClose, ...render(<LookDesigner onClose={onClose} />) };
};
const button = (name: string) => screen.getByRole('button', { name });
const setFill = (value: number) =>
  fireEvent.change(screen.getByLabelText(new RegExp(`^${en['look.fill']}`)), {
    target: { value: String(value) },
  });
const inList = () =>
  getSelectableLooks().find((look) => look.style === STYLE && !look.isCustom);

beforeEach(() => {
  window.localStorage.clear();
  clearStyleEdit(STYLE);
  getCustomLooks().forEach((look) => deleteCustomLook(look.id));
  setGraphLook(id);
});

it('is a style the test can tune', () => {
  expect(GRAPH_FORM_LOOKS.some((look) => look.style === STYLE)).toBe(true);
  expect(getResolvedLook().tuning.fillOpacity).toBe(original.fillOpacity);
});

it('saves over the style itself, on the graph and in the list', () => {
  const { onClose, unmount } = open();
  setFill(0.3);
  fireEvent.click(button(en['look.save']));
  expect(onClose).toHaveBeenCalled();
  unmount();

  expect(getGraphLookId()).toBe(id);
  expect(getCustomLooks()).toEqual([]);
  expect(getResolvedLook()).toMatchObject({ id, isCustom: false });
  expect(getResolvedLook().tuning.fillOpacity).toBeCloseTo(0.3);
  expect(inList()?.tuning.fillOpacity).toBeCloseTo(0.3);
  // Its own picture, not the one that ships with the style.
  expect(
    shippedStillOf(getResolvedLook(), { side: 'dark', colours: 'one' }),
  ).toBeUndefined();
  // And it is still there for the next launch.
  expect(window.localStorage.getItem('fluideq-style-edits')).toContain(
    '"fillOpacity":0.3',
  );
});

it('leaves the style as it was when it is closed without saving', () => {
  const { unmount } = open();
  setFill(0.3);
  expect(getResolvedLook().tuning.fillOpacity).toBeCloseTo(0.3);
  unmount();
  expect(getResolvedLook().tuning.fillOpacity).toBe(original.fillOpacity);
  expect(getStyleEdits()[STYLE]).toBeUndefined();
  // Let go of, so the next opening shows the style and not what was dropped.
  expect(readLookDraft()).toBeNull();
});

it('saves a copy of its own, and the style stays as it was', () => {
  open();
  setFill(0.3);
  fireEvent.click(button(en['look.saveCopy']));
  const [copy] = getCustomLooks();
  expect(copy.style).toBe(STYLE);
  expect(copy.tuning.fillOpacity).toBeCloseTo(0.3);
  // Told from the style it came from, whose name it would otherwise share.
  expect(copy.name).toBe(`${en['graph.styleName.analyzer']} 2`);
  expect(getGraphLookId()).toBe(copy.id);
  expect(getStyleEdits()[STYLE]).toBeUndefined();
  expect(inList()?.tuning.fillOpacity).toBe(original.fillOpacity);
});

it('restores the style exactly as it ships', () => {
  const first = open();
  expect(button(en['look.restore'])).toHaveProperty('disabled', true);
  setFill(0.3);
  fireEvent.click(button(en['look.save']));
  first.unmount();

  open();
  fireEvent.click(button(en['look.restore']));
  expect(getStyleEdits()[STYLE]).toBeUndefined();
  expect(getResolvedLook().tuning).toEqual(original);
  expect(inList()).toMatchObject({ tuning: original, colours: [] });
  expect(button(en['look.restore'])).toHaveProperty('disabled', true);
  act(() => setGraphLook(id));
});
