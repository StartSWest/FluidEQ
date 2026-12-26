/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import ts from 'typescript';

/**
 * WHICH OF THE WINDOW'S STYLES CAN WAIT FOR A PAGE, AND WHERE TO CUT THEM.
 *
 * The window opens on one page and used to read the styles of all of them:
 * 17,052 rules in 3.1, of which the equaliser used 837. Moving a sheet into
 * the page that owns it would move its rules to the end of the cascade, where
 * they win ties they lose today (`styles/cascade.ts`). So nothing moves: the
 * one sheet is cut into pieces that stay in their order, and a piece whose
 * rules can match nothing yet is written switched off, until the script that
 * can draw what it dresses arrives (`webpack.pageStyles.ts`).
 *
 * A rule may wait only when every selector in it asks for a class that
 * nothing the window runs at its launch can write. What a script can write is
 * read from the script itself, as built: the words in its texts, and the
 * beginnings and endings it joins (`couldWrite`). Anything this cannot tell
 * stays where it was, in what is read at the launch.
 */

/** A stretch of the sheet, and the chunks any of which needs it. */
export interface IStylePiece {
  css: string;
  /** Empty: read when the window opens. */
  chunks: readonly string[];
}

/** The words a chunk's script holds in its texts, by the chunk's id. */
export type TChunkWords = ReadonlyMap<string, ReadonlySet<string>>;

/** Read when the window opens. */
const LAUNCH = 'launch';
type TOwner = ReadonlySet<string> | typeof LAUNCH;

/**
 * Every word in a script's texts, and the names of its objects' members
 * (`{ 'is-on': lit, hidden: closed }`). Comments and its own variables are
 * neither.
 */
export const wordsIn = (script: string): Set<string> => {
  const words = new Set<string>();
  const read = (text: string) => {
    for (const [word] of text.matchAll(/[\w-]+/g)) {
      words.add(word);
    }
  };
  const waiting: ts.Node[] = [
    ts.createSourceFile(
      'chunk.js',
      script,
      ts.ScriptTarget.ESNext,
      false,
      ts.ScriptKind.JS,
    ),
  ];
  // A list and not a function that calls itself: a built script nests deeper
  // than the stack goes.
  for (let node = waiting.pop(); node; node = waiting.pop()) {
    if (
      ts.isStringLiteralLike(node) ||
      ts.isTemplateHead(node) ||
      ts.isTemplateMiddle(node) ||
      ts.isTemplateTail(node)
    ) {
      read(node.text);
    } else if (
      (ts.isPropertyAssignment(node) ||
        ts.isShorthandPropertyAssignment(node)) &&
      ts.isIdentifier(node.name)
    ) {
      read(node.name.text);
    }
    ts.forEachChild(node, (child) => {
      waiting.push(child);
    });
  }
  return words;
};

/** A beginning left open for the script to finish: `tab--` + the tab's name. */
const isOpen = (word: string): boolean => /[a-z\d][\w-]*[-_]$/i.test(word);

/**
 * Whether a script holding `words` could write the class `name`: whole; from a
 * beginning it finishes as it runs (`tab--${tab}`, `step${n}`); or from a
 * block and an ending of its own (`${block}__row`, `${block}--${state}`). A
 * block joined to a name by one dash (`${block}-${name}`) is the one way it
 * cannot see, and `pageStyles.test.ts` holds the window's code to not using
 * it for a class.
 */
export const couldWrite = (
  words: ReadonlySet<string>,
  name: string,
): boolean => {
  if (words.has(name)) {
    return true;
  }
  for (let end = 1; end < name.length; end += 1) {
    const start = name.slice(0, end);
    if (words.has(start)) {
      const rest = name.slice(end);
      if (isOpen(start) || /^\d+$/.test(rest)) {
        return true;
      }
      if (
        /^[-_]/.test(rest) &&
        (couldWrite(words, rest) ||
          (/^(?:--|__)/.test(rest) && words.has(rest.slice(0, 2))))
      ) {
        return true;
      }
    }
  }
  return false;
};

/** Where the text or comment that begins at `at` ends, or `at` if none does. */
const pastText = (css: string, at: number): number => {
  const first = css[at];
  if (first === '\\') {
    return at + 2;
  }
  if (first === '/' && css[at + 1] === '*') {
    const end = css.indexOf('*/', at + 2);
    return end < 0 ? css.length : end + 2;
  }
  if (first === '"' || first === "'") {
    let end = at + 1;
    while (end < css.length && css[end] !== first) {
      end += css[end] === '\\' ? 2 : 1;
    }
    return end + 1;
  }
  return at;
};

/**
 * `css` cut after every `end` that stands outside texts, comments, brackets
 * and blocks. Joined, the parts are `css` again.
 */
const cutAt = (css: string, isEnd: (letter: string) => boolean): string[] => {
  const parts: string[] = [];
  let from = 0;
  let depth = 0;
  let at = 0;
  while (at < css.length) {
    const past = pastText(css, at);
    if (past !== at) {
      at = past;
    } else {
      const letter = css[at];
      if ('([{'.includes(letter)) {
        depth += 1;
      } else if (')]}'.includes(letter)) {
        depth -= 1;
      }
      at += 1;
      if (depth === 0 && isEnd(letter)) {
        parts.push(css.slice(from, at));
        from = at;
      }
    }
  }
  if (from < css.length) {
    parts.push(css.slice(from));
  }
  return parts;
};

const statementsOf = (css: string): string[] =>
  cutAt(css, (letter) => letter === '}' || letter === ';');

/** What stands before a statement's block, and what is in it. */
const partsOf = (statement: string): { head: string; body: string } => {
  const text = statement.trimStart();
  let at = 0;
  while (at < text.length && text[at] !== '{') {
    const past = pastText(text, at);
    at = past === at ? at + 1 : past;
  }
  return {
    head: text.slice(0, at).replace(/\/\*[\s\S]*?\*\//g, ''),
    body: text.slice(at + 1, text.lastIndexOf('}')),
  };
};

/**
 * The classes a selector cannot match without. What a bracket holds is not
 * among them: `:not(.on)` asks for the class to be missing, and `:is(.a, .b)`
 * for either.
 */
const classesOf = (selector: string): string[] => {
  let bare = selector.replace(/"[^"]*"|'[^']*'/g, '');
  for (let before = ''; before !== bare;) {
    before = bare;
    bare = bare.replace(/\([^()]*\)|\[[^[\]]*\]/g, '');
  }
  return Array.from(bare.matchAll(/\.(-?[a-z_][\w-]*)/gi), ([, name]) => name);
};

const together = (owners: readonly TOwner[]): TOwner => {
  const chunks = new Set<string>();
  for (const owner of owners) {
    if (owner === LAUNCH) {
      return LAUNCH;
    }
    owner.forEach((chunk) => chunks.add(chunk));
  }
  return chunks.size > 0 ? chunks : LAUNCH;
};

const KEYFRAMES = /^@(?:-webkit-)?keyframes\s+([\w-]+)/;
const HOLDS_RULES = /^@(?:media|supports|container|starting-style)\b/;

const ownersOf = (
  statements: readonly string[],
  launch: ReadonlySet<string>,
  chunks: TChunkWords,
): TOwner[] => {
  const known = new Map<string, TOwner>();
  /** Who can write `name`: a name nobody can is left at the launch. */
  const writers = (name: string): TOwner => {
    let owner = known.get(name);
    if (!owner) {
      owner = couldWrite(launch, name)
        ? LAUNCH
        : together([
            new Set(
              [...chunks]
                .filter(([, words]) => couldWrite(words, name))
                .map(([chunk]) => chunk),
            ),
          ]);
      known.set(name, owner);
    }
    return owner;
  };
  /** A selector waits for the class of its own that the fewest can write. */
  const ofSelector = (selector: string): TOwner =>
    selector.includes('\\')
      ? LAUNCH
      : classesOf(selector)
          .map(writers)
          .reduce<TOwner>((least, owner) => {
            if (owner === LAUNCH) {
              return least;
            }
            return least === LAUNCH || owner.size < least.size ? owner : least;
          }, LAUNCH);
  const ofStatement = (statement: string): TOwner => {
    const { head, body } = partsOf(statement);
    if (HOLDS_RULES.test(head)) {
      return together(
        statementsOf(body)
          .filter((inner) => inner.trim() !== '')
          .map(ofStatement),
      );
    }
    return head.startsWith('@')
      ? LAUNCH
      : together(cutAt(head, (letter) => letter === ',').map(ofSelector));
  };
  const owners = statements.map(ofStatement);

  // A motion is needed wherever its name is said: by a rule, or by a script.
  const motions = new Map<string, TOwner[]>();
  const names = statements.map(
    (statement) => KEYFRAMES.exec(partsOf(statement).head)?.[1],
  );
  for (const name of names) {
    if (name) {
      motions.set(name, couldWrite(launch, name) ? [LAUNCH] : []);
    }
  }
  statements.forEach((statement, index) => {
    if (!names[index]) {
      for (const [word] of statement.matchAll(/[\w-]+/g)) {
        motions.get(word)?.push(owners[index]);
      }
    }
  });
  return owners.map((owner, index) => {
    const name = names[index];
    if (!name) {
      return owner;
    }
    const written = [...chunks]
      .filter(([, words]) => couldWrite(words, name))
      .map(([chunk]) => new Set([chunk]));
    return together([...(motions.get(name) ?? []), ...written]);
  });
};

interface IRun {
  css: string;
  owner: TOwner;
}

const isSame = (one: TOwner, other: TOwner): boolean =>
  one === other ||
  (one !== LAUNCH &&
    other !== LAUNCH &&
    one.size === other.size &&
    [...one].every((chunk) => other.has(chunk)));

/** Neighbours with one owner, as one. */
const joined = (runs: readonly IRun[]): IRun[] => {
  const all: IRun[] = [];
  for (const run of runs) {
    const last = all[all.length - 1] as IRun | undefined;
    if (last && isSame(last.owner, run.owner)) {
      last.css += run.css;
    } else {
      all.push({ ...run });
    }
  }
  return all;
};

/**
 * The runs, with none under `least` letters left waiting on its own: each
 * piece is a file. A small one is read with the neighbour that has the fewest
 * letters read in vain for it, or with the launch where that costs less:
 * read early is what every rule is today, so either is always right.
 */
const wholePieces = (
  runs: readonly IRun[],
  allChunks: number,
  least: number,
): IRun[] => {
  let pieces = joined(runs);
  for (;;) {
    const small = pieces
      .filter(({ css, owner }) => owner !== LAUNCH && css.length < least)
      .reduce<IRun | undefined>(
        (one, other) =>
          one && one.css.length <= other.css.length ? one : other,
        undefined,
      );
    if (!small) {
      return pieces;
    }
    const at = pieces.indexOf(small);
    const inVain = (run: IRun, owner: TOwner): number =>
      run.owner === LAUNCH
        ? 0
        : run.css.length *
          ((owner === LAUNCH ? allChunks + 1 : owner.size) - run.owner.size);
    let best = { cost: inVain(small, LAUNCH), owner: LAUNCH as TOwner, by: at };
    for (const by of [at - 1, at + 1]) {
      const neighbour = pieces[by];
      if (neighbour && neighbour.owner !== LAUNCH) {
        const owner = together([small.owner, neighbour.owner]);
        const cost = inVain(small, owner) + inVain(neighbour, owner);
        if (cost < best.cost) {
          best = { cost, owner, by };
        }
      }
    }
    const { owner, by } = best;
    pieces = joined(
      pieces.map((piece, index) =>
        index === at || index === by ? { css: piece.css, owner } : piece,
      ),
    );
  }
};

/**
 * The statements without the motions said before: a partial with the window's
 * shared ones is written out by each of the 49 sheets that use it, and every
 * copy stood in the middle of a stretch that could wait whole. Only one said
 * the same way every time: told apart, the last is the one that counts.
 */
const withoutRepeats = (statements: readonly string[]): string[] => {
  const said = new Map<string, Set<string>>();
  const nameOf = (statement: string) =>
    /^\s*(@(?:-webkit-)?(?:keyframes|property)\s+[\w-]+)/.exec(statement)?.[1];
  statements.forEach((statement) => {
    const name = nameOf(statement);
    if (name) {
      said.set(name, (said.get(name) ?? new Set()).add(statement.trim()));
    }
  });
  const kept = new Set<string>();
  return statements.filter((statement) => {
    const name = nameOf(statement);
    if (!name || said.get(name)?.size !== 1) {
      return true;
    }
    const isFirst = !kept.has(name);
    kept.add(name);
    return isFirst;
  });
};

/**
 * `css` in pieces, in its own order: joined, they are `css` again but for
 * the repeats (`withoutRepeats`).
 */
export const cutPageStyles = (
  css: string,
  launch: ReadonlySet<string>,
  chunks: TChunkWords,
  least: number,
): IStylePiece[] => {
  const statements = withoutRepeats(statementsOf(css));
  const owners = ownersOf(statements, launch, chunks);
  return wholePieces(
    statements.map((statement, index) => ({
      css: statement,
      owner: owners[index],
    })),
    chunks.size,
    least,
  ).map(({ css: piece, owner }) => ({
    css: piece,
    chunks: owner === LAUNCH ? [] : [...owner].sort(),
  }));
};
