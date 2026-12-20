/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { followTouchKeyboard, takesText } from 'renderer/utils/touchKeyboard';

const press = (target: Element, pointerType: string, type = 'pointerdown') => {
  const event = new MouseEvent(type, { bubbles: true });
  Object.defineProperty(event, 'pointerType', { value: pointerType });
  target.dispatchEvent(event);
};

describe('the on-screen keyboard a finger asks for', () => {
  let asked: boolean[];
  let stop: () => void;
  let search: HTMLInputElement;
  let name: HTMLTextAreaElement;
  let button: HTMLButtonElement;

  beforeEach(() => {
    document.body.innerHTML =
      '<input type="search" id="search" /><textarea id="name"></textarea>' +
      '<button id="go">Go</button><input type="range" id="level" />' +
      '<input type="text" id="fixed" readonly />';
    search = document.getElementById('search') as HTMLInputElement;
    name = document.getElementById('name') as HTMLTextAreaElement;
    button = document.getElementById('go') as HTMLButtonElement;
    asked = [];
    stop = followTouchKeyboard(window, (shown) => asked.push(shown));
  });

  afterEach(() => stop());

  it('knows where typing goes', () => {
    expect(takesText(search)).toBe(true);
    expect(takesText(name)).toBe(true);
    expect(takesText(button)).toBe(false);
    expect(takesText(document.getElementById('level'))).toBe(false);
    expect(takesText(document.getElementById('fixed'))).toBe(false);
    expect(takesText(null)).toBe(false);
  });

  it('comes up for a field a finger focused, and goes when it is left', () => {
    press(search, 'touch');
    search.focus();
    expect(asked).toEqual([true]);
    // From one field to the next it stays: nothing is asked twice.
    press(name, 'touch');
    name.focus();
    expect(asked).toEqual([true]);
    press(button, 'touch');
    button.focus();
    expect(asked).toEqual([true, false]);
  });

  it('stays down for a field focused with a mouse or the keys', () => {
    // The control: the same focus, with a keyboard already in front of it.
    press(search, 'mouse');
    search.focus();
    name.focus();
    expect(asked).toEqual([]);
  });

  it('comes up for a pen as for a finger', () => {
    press(name, 'pen');
    name.focus();
    expect(asked).toEqual([true]);
  });

  it('comes back when the field the caret is in is touched again', () => {
    press(search, 'touch');
    search.focus();
    // Put away with the keyboard's own key: focus never moved.
    press(search, 'touch', 'pointerup');
    expect(asked).toEqual([true, true]);
    // A finger elsewhere on the page does not bring it back.
    press(button, 'touch', 'pointerup');
    expect(asked).toEqual([true, true]);
  });

  it('goes when another window comes in front', () => {
    press(search, 'touch');
    search.focus();
    window.dispatchEvent(new Event('blur'));
    expect(asked).toEqual([true, false]);
  });

  it('asks nothing once it is taken off', () => {
    stop();
    press(search, 'touch');
    search.focus();
    expect(asked).toEqual([]);
  });
});
