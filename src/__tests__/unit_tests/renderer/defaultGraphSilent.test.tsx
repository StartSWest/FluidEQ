/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The default theme's graph on a computer that cannot draw it. The theme goes
 * on by itself, at a first launch or with an update, so the analyzer comes in
 * its place without a word; whoever chooses that graph by hand has it tried
 * again, and is told why not. Any other graph style is always somebody's
 * choice, and always says so.
 */

import { act, renderHook } from '@testing-library/react';
import type { IScenePack } from 'common/scenePacks';
import { refuseLook, resetLookRefusal } from 'renderer/graph/lookRefusal';
import { useSceneTrouble } from 'renderer/graph/sceneTrouble';
import { DEFAULT_THEME } from 'renderer/store/defaultThemeKeys';
import { noteLookChosen } from 'renderer/utils/chosenGraphLook';
import {
  allowDrawnStyle,
  refuseDrawnStyle,
  useIsDrawnStyleRefused,
  type IDrawnStyle,
} from 'renderer/utils/drawnStyles';
import { resetSettings } from 'renderer/utils/settingsReset';
import { storeLookId } from 'renderer/utils/storeGraphLooks';

const styleOf = (id: string): IDrawnStyle => ({
  lookId: storeLookId(id),
  name: id,
  pack: { names: { en: id }, swatch: ['#123456'] } as IScenePack,
});
const standing = styleOf(DEFAULT_THEME);
const other = styleOf('honeycomb');
let mockWorn = standing;

jest.mock('renderer/utils/graphStyle', () => ({
  setGraphLook: jest.fn(),
  useDrawnStyleLook: () => mockWorn,
  useSceneLook: () => null,
  useSelectedSceneLookId: () => undefined,
}));

/** The engine gives up on it, as `DrawnStyleLayer` says so. */
const cannotDraw = ({ lookId, pack }: IDrawnStyle) =>
  act(() => {
    refuseLook(lookId, pack.names, 'heavy');
    refuseDrawnStyle(lookId);
  });

const watch = () =>
  renderHook(() => ({
    trouble: useSceneTrouble(),
    isSetAside: useIsDrawnStyleRefused(mockWorn.lookId),
  })).result;

beforeEach(() => {
  window.localStorage.clear();
  resetLookRefusal();
  [standing, other].forEach(({ lookId }) => allowDrawnStyle(lookId));
  mockWorn = standing;
});

describe('a graph this computer cannot draw', () => {
  it('goes without a word when the app put it on by itself', () => {
    const graph = watch();
    cannotDraw(standing);
    expect(graph.current).toEqual({ trouble: undefined, isSetAside: true });
  });

  it('is said when it is a style somebody chose', () => {
    mockWorn = other;
    const graph = watch();
    cannotDraw(other);
    expect(graph.current.trouble).toMatchObject({
      lookId: other.lookId,
      reason: 'heavy',
      hasStandIn: true,
    });
  });

  it('is tried again once chosen by hand, and then said', () => {
    const graph = watch();
    cannotDraw(standing);
    act(() => noteLookChosen(standing.lookId));
    expect(graph.current).toEqual({ trouble: undefined, isSetAside: false });
    cannotDraw(standing);
    expect(graph.current.trouble).toMatchObject({ reason: 'heavy' });
  });

  it('is the app’s again after a reset, which puts the theme on by itself', () => {
    noteLookChosen(standing.lookId);
    resetSettings(window.localStorage);
    const graph = watch();
    cannotDraw(standing);
    expect(graph.current.trouble).toBeUndefined();
  });
});
