/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * WHAT A `:has()` MAY NOT GO ON TO: "everything in it".
 *
 * `.box:has(.a) > :not(.b)` is two lines on a card's foot, and it had the
 * browser dress the whole window again and again as a page opened. Chromium
 * keeps one list for the whole document of what any `:has()` can dress, by
 * class, tag, id and attribute. A subject that names none of those puts
 * "everything" on it; from then on, each time something enters or leaves a box
 * that any `:has()` looks into, every element under that box is dressed anew.
 * The window's outer boxes are such boxes. Two rules of this kind, for a look's
 * card and a profile's name, took the way back to the equaliser from three
 * passes over the whole window to eight, and a DSP knob's drag to twice its
 * layout (measured 2026-12-23).
 *
 * So the subject says what it dresses: `> .price`, or `> :is(.a, .b)`.
 */

/** Cuts `text` where `isCut` stands outside every bracket. */
const cut = (text: string, isCut: (letter: string) => boolean): string[] => {
  const parts: string[] = [];
  let depth = 0;
  let from = 0;
  Array.from(text).forEach((letter, at) => {
    if ('(['.includes(letter)) {
      depth += 1;
    } else if (')]'.includes(letter)) {
      depth -= 1;
    } else if (depth === 0 && isCut(letter)) {
      parts.push(text.slice(from, at));
      from = at + 1;
    }
  });
  parts.push(text.slice(from));
  return parts.map((part) => part.trim()).filter((part) => part !== '');
};

const selectorsIn = (list: string) => cut(list, (letter) => letter === ',');
const compoundsIn = (selector: string) =>
  cut(selector, (letter) => ' >+~\n\t'.includes(letter));

/** Each `:name(…)` of a compound, brackets within it included. */
const functionsIn = (compound: string) => {
  const found: { name: string; inside: string }[] = [];
  let bare = '';
  let at = 0;
  while (at < compound.length) {
    const open = /^::?([\w-]+)\(/.exec(compound.slice(at));
    if (open) {
      let end = at + open[0].length;
      for (let depth = 1; depth > 0 && end < compound.length; end += 1) {
        if (compound[end] === '(') {
          depth += 1;
        } else if (compound[end] === ')') {
          depth -= 1;
        }
      }
      found.push({
        name: open[1],
        inside: compound.slice(at + open[0].length, end - 1),
      });
      at = end;
    } else {
      bare += compound[at];
      at += 1;
    }
  }
  return { bare, functions: found };
};

/** Whether a compound says a class, a tag, an id or an attribute it needs. */
const names = (compound: string): boolean => {
  const { bare, functions } = functionsIn(compound);
  const written = bare.replace(/::?[\w-]+/g, '');
  return (
    /[.#[]/.test(written) ||
    /^[a-z]/i.test(written) ||
    functions.some(
      ({ name, inside }) =>
        (name === 'is' || name === 'where') &&
        selectorsIn(inside).every((each) => {
          const last = compoundsIn(each).pop();
          return last !== undefined && names(last);
        }),
    )
  );
};

/** The selectors of a rule that go on from a `:has()` to everything. */
export const unnamedSubjects = (list: string): string[] =>
  selectorsIn(list).filter((selector) => {
    const compounds = compoundsIn(selector);
    const looksIn = compounds.findIndex((each) => each.includes(':has('));
    const subject = compounds[compounds.length - 1];
    return looksIn >= 0 && looksIn < compounds.length - 1 && !names(subject);
  });
