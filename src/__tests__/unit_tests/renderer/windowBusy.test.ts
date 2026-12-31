/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * What of the listener's the page alone holds (`shell/windowBusy.ts`): a
 * dialog open, text half written, a line being typed. Each stands beside the
 * same page with that thing done, closed or never theirs, which is not busy:
 * a rule that called every page busy would keep every window whole for good.
 */

import { isWindowBusy, watchWrittenText } from 'renderer/shell/windowBusy';

/** A hand writing in a field: its text, and the event the page hears. */
const write = (
  field: HTMLTextAreaElement | HTMLInputElement | HTMLElement,
  text: string,
) => {
  if (
    field instanceof HTMLTextAreaElement ||
    field instanceof HTMLInputElement
  ) {
    field.value = text;
  } else {
    field.textContent = text;
  }
  field.dispatchEvent(new Event('input', { bubbles: true }));
};
const add = <T extends HTMLElement>(
  tag: string,
  set?: (made: T) => void,
): T => {
  const made = document.createElement(tag) as T;
  set?.(made);
  document.body.append(made);
  return made;
};

beforeAll(() => {
  watchWrittenText();
});

afterEach(() => {
  document.body.replaceChildren();
});

it('is not busy with nothing open and nothing written', () => {
  add('textarea');
  add<HTMLInputElement>('input', (line) => {
    line.type = 'search';
  });
  expect(isWindowBusy()).toBe(false);
});

describe('a question or a dialog', () => {
  it('is something open while it is on the page', () => {
    const dialog = add('div', (made) => {
      made.setAttribute('role', 'dialog');
      made.setAttribute('aria-modal', 'true');
    });
    expect(isWindowBusy()).toBe(true);
    dialog.remove();
    expect(isWindowBusy()).toBe(false);
  });

  it('is not what floats over a page without blocking it', () => {
    add('div', (made) => {
      made.setAttribute('role', 'dialog');
      made.setAttribute('aria-modal', 'false');
    });
    add('div', (made) => made.setAttribute('role', 'status'));
    expect(isWindowBusy()).toBe(false);
  });

  it('is not one kept in the page and not drawn', () => {
    const dialog = add('div', (made) =>
      made.setAttribute('aria-modal', 'true'),
    );
    Object.assign(dialog, { checkVisibility: () => false });
    expect(isWindowBusy()).toBe(false);
    // Control: the same one once it is drawn.
    Object.assign(dialog, { checkVisibility: () => true });
    expect(isWindowBusy()).toBe(true);
  });
});

describe('text of several lines', () => {
  it('is half written once a hand has written in it, wherever the caret is', () => {
    const reply = add<HTMLTextAreaElement>('textarea');
    write(reply, 'I think the bass is');
    expect(document.activeElement).not.toBe(reply);
    expect(isWindowBusy()).toBe(true);
  });

  it('is nothing once it is sent, or emptied', () => {
    const reply = add<HTMLTextAreaElement>('textarea');
    write(reply, 'I think the bass is');
    // Sent: the app empties the field itself, with no hand in it.
    reply.value = '';
    expect(isWindowBusy()).toBe(false);
    write(reply, '   ');
    expect(isWindowBusy()).toBe(false);
  });

  it('is not what the app put there itself', () => {
    add<HTMLTextAreaElement>('textarea', (notes) => {
      notes.value = 'Notes read from the scene.';
    });
    expect(isWindowBusy()).toBe(false);
  });

  it('is a field written in place too', () => {
    const note = add('div', (made) =>
      made.setAttribute('contenteditable', 'true'),
    );
    write(note, 'A line of the brief');
    expect(isWindowBusy()).toBe(true);
  });
});

describe('a single line', () => {
  it('is being written while the caret is in it, and taken once it is left', () => {
    const search = add<HTMLInputElement>('input', (line) => {
      line.type = 'search';
    });
    search.focus();
    write(search, 'beat');
    expect(isWindowBusy()).toBe(true);
    // Left behind, the search has already filtered what it was typed for.
    search.blur();
    expect(isWindowBusy()).toBe(false);
  });

  it('is not a figure being set, nor a line the app filled', () => {
    const level = add<HTMLInputElement>('input', (line) => {
      line.type = 'number';
    });
    level.focus();
    write(level, '12');
    expect(isWindowBusy()).toBe(false);
    const address = add<HTMLInputElement>('input', (line) => {
      line.type = 'url';
      line.value = 'https://example.com/a-video';
    });
    address.focus();
    expect(isWindowBusy()).toBe(false);
  });
});
