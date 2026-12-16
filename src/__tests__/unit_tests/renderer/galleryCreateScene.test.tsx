/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import CreateSceneButton from 'renderer/plus/CreateSceneButton';
import GalleryToolbar from 'renderer/plus/GalleryToolbar';
import { I18nProvider } from 'renderer/utils/I18nContext';

/**
 * Create scene at the right end of the gallery's search row (Ivan,
 * 2026-12-16: "move to top right inside galery"), with Tune with AI's light
 * round its edge, once each time the gallery opens ("a animated border like
 * in dps create with ai thing").
 */

/** Undone after the case that asked for it, passed or failed. */
const undo: (() => void)[] = [];
const afterThis = (step: () => void) => undo.push(step);
afterEach(() => {
  undo.splice(0).forEach((step) => step());
});

/** An animation's end, named, as the button's own. */
const animationEnd = (element: Element, animationName: string) => {
  const event = new Event('animationend', { bubbles: true });
  Object.defineProperty(event, 'animationName', { value: animationName });
  act(() => {
    element.dispatchEvent(event);
  });
};

const show = () => {
  const onCreate = jest.fn();
  render(
    <I18nProvider>
      <GalleryToolbar
        filters={{ sort: 'liked', text: '' }}
        onFilters={jest.fn()}
        onMine={jest.fn()}
        action={<CreateSceneButton onCreate={onCreate} />}
      />
    </I18nProvider>,
  );
  return {
    onCreate,
    button: screen.getByRole('button', { name: /Create scene/ }),
  };
};

it('stands in the search’s row, after the orders, and opens the Studio', () => {
  const { onCreate, button } = show();
  const row = screen.getByRole('searchbox').closest('.gallery-toolbar');
  expect(row).not.toBeNull();
  expect(button.parentElement).toBe(row);
  // Last in the row, so the free room before it puts it at the right.
  expect(row?.lastElementChild).toBe(button);
  expect(button.closest('.gallery-filters')).toBeNull();
  fireEvent.click(button);
  expect(onCreate).toHaveBeenCalledTimes(1);
});

it('wears the light once, and puts it out on the light’s own end', () => {
  const { button } = show();
  expect(button).toHaveClass('is-beckoning', 'is-beckoning-once');
  // Another animation of the button's (its rise into the row) leaves it lit.
  animationEnd(button, 'rise-in');
  expect(button).toHaveClass('is-beckoning');
  animationEnd(button, 'button-beckon-once');
  expect(button).not.toHaveClass('is-beckoning');
  expect(button).not.toHaveClass('is-beckoning-once');
});

it('puts the light out as well when reduced motion only fades it', () => {
  const { button } = show();
  animationEnd(button, 'button-beckon-fade');
  expect(button).not.toHaveClass('is-beckoning');
});

it('does not light while the window cannot be seen', () => {
  const hidden = Object.getOwnPropertyDescriptor(Document.prototype, 'hidden');
  Object.defineProperty(document, 'hidden', {
    configurable: true,
    get: () => true,
  });
  afterThis(() => {
    delete (document as { hidden?: boolean }).hidden;
    if (hidden) {
      Object.defineProperty(Document.prototype, 'hidden', hidden);
    }
  });
  const { button } = show();
  expect(button).not.toHaveClass('is-beckoning');
});
