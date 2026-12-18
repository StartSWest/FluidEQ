/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import CreateSceneButton from 'renderer/plus/CreateSceneButton';
import GalleryToolbar from 'renderer/plus/GalleryToolbar';
import { I18nProvider } from 'renderer/utils/I18nContext';

/**
 * Create scene at the right end of the gallery's search row (Ivan,
 * 2026-12-16: "move to top right inside galery"), with Tune with AI's light
 * round its edge, once each time the gallery opens ("a animated border like
 * in dps create with ai thing"). Its arrow holds the scenes the member made
 * (Ivan, 2026-12-17: "ese botón solamente va a mostrar la que ha creado el
 * usuario"), which left the bar's own button.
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

const show = (mine?: { count: number | null }) => {
  const onCreate = jest.fn();
  const onMine = jest.fn();
  render(
    <I18nProvider>
      <GalleryToolbar
        filters={{ sort: 'liked', text: '' }}
        onFilters={jest.fn()}
        action={
          <CreateSceneButton
            onCreate={onCreate}
            onMine={mine ? onMine : undefined}
            mineCount={mine?.count}
          />
        }
      />
    </I18nProvider>,
  );
  return {
    onCreate,
    onMine,
    button: screen.getByRole('button', { name: /Create scene/ }),
  };
};

it('stands last in the bar’s one row, with the categories, and opens the Studio', () => {
  const { onCreate, button } = show();
  const row = screen.getByRole('searchbox').closest('.gallery-toolbar');
  expect(row).not.toBeNull();
  // Last in the row, so the free room before it puts it at the right.
  expect(row?.lastElementChild).toContainElement(button);
  // The whole bar is one row: the categories' key stands in it too.
  expect(
    within(row as HTMLElement).getByRole('button', { name: /All categories/ }),
  ).toBeInTheDocument();
  fireEvent.click(button);
  expect(onCreate).toHaveBeenCalledTimes(1);
});

it('opens the member’s own scenes from its arrow’s menu, with how many', () => {
  const { onCreate, onMine } = show({ count: 4 });
  fireEvent.click(screen.getByRole('button', { name: 'Your scenes' }));
  const menu = screen.getByRole('menu', { name: 'Your scenes' });
  expect(
    within(menu).getByRole('menuitem', { name: 'Your scenes 4' }),
  ).toBeInTheDocument();
  fireEvent.click(
    within(menu).getByRole('menuitem', { name: 'Your scenes 4' }),
  );
  expect(onMine).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole('menu')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Your scenes' }));
  fireEvent.click(
    within(screen.getByRole('menu')).getByRole('menuitem', {
      name: 'Create scene',
    }),
  );
  expect(onCreate).toHaveBeenCalledTimes(1);
});

it('keeps the count’s room while it is asked', () => {
  show({ count: null });
  fireEvent.click(screen.getByRole('button', { name: 'Your scenes' }));
  const item = within(screen.getByRole('menu')).getByRole('menuitem', {
    name: 'Your scenes',
  });
  const room = item.querySelector('.gallery-create__count');
  expect(room).toHaveTextContent('');
  expect(room).toHaveAttribute('aria-hidden', 'true');
});

it('has no arrow when nobody is signed in', () => {
  show();
  expect(screen.queryByRole('button', { name: 'Your scenes' })).toBeNull();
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
