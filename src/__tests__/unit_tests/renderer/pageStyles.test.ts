/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { readdirSync, readFileSync } from 'fs';
import { join, resolve } from 'path';
import ts from 'typescript';
import {
  couldWrite,
  cutPageStyles,
  wordsIn,
} from '../../../../.erb/scripts/pageStyles';

const LAUNCH = new Set(['app', 'bar', 'bar--', 'step', 'pulse']);
const CHUNKS = new Map([
  ['library', new Set(['shelf', 'shelf__row', 'shared'])],
  ['karaoke', new Set(['lyrics', 'shared', 'sung'])],
]);

/** Each stretch of `css`, by who reads it. Every rule may be its own piece. */
const cut = (css: string, least = 1) =>
  cutPageStyles(css, LAUNCH, CHUNKS, least).map(
    ({ css: piece, chunks }) => `${chunks.join('+') || 'launch'}: ${piece}`,
  );

describe('the styles a page brings with it', () => {
  it('waits for the page a class belongs to, in the place it had', () => {
    expect(
      cut('.app{top:0}.shelf{top:1px}.lyrics{top:2px}.bar{top:3px}'),
    ).toEqual([
      'launch: .app{top:0}',
      'library: .shelf{top:1px}',
      'karaoke: .lyrics{top:2px}',
      'launch: .bar{top:3px}',
    ]);
  });

  it('gives back every letter it was given, in its order', () => {
    const css =
      '@charset "UTF-8";\n.app::after{content:"};\\"{"}/* } */.shelf{background:url(data:image/png;base64,AA==)}\n@media (min-width:1px){.shelf{top:0}.app{top:0}}\n.lyrics{top:0}\n';
    [1, 40, 1_000].forEach((least) => {
      const pieces = cutPageStyles(css, LAUNCH, CHUNKS, least);
      expect(pieces.map((piece) => piece.css).join('')).toBe(css);
    });
    // The control: it was cut, and not handed back whole.
    expect(cutPageStyles(css, LAUNCH, CHUNKS, 1).length).toBeGreaterThan(2);
  });

  it.each([
    ['one of its selectors is the launch’s', '.shelf,.app{top:0}'],
    ['the page’s class has to be missing', '.app:not(.shelf){top:0}'],
    ['the page’s class is one of two', '.app :is(.shelf,.bar){top:0}'],
    ['it asks for no class', ':root{--gap:4px}'],
    ['nobody is known to write its class', '.nowhere{top:0}'],
    [
      'only some of what a query holds waits',
      '@media all{.shelf{top:0}.app{top:0}}',
    ],
    ['its class is written as an escape', '.shelf\\:on{top:0}'],
  ])('stays at the launch when %s', (_, css) => {
    expect(cut(css)).toEqual([`launch: ${css}`]);
  });

  it('is read by every page that could use it', () => {
    expect(cut('.shared{top:0}')).toEqual(['karaoke+library: .shared{top:0}']);
    expect(cut('.shelf,.lyrics{top:0}')).toEqual([
      'karaoke+library: .shelf,.lyrics{top:0}',
    ]);
    // The narrower of two classes it cannot match without.
    expect(cut('.shared .shelf{top:0}')).toEqual([
      'library: .shared .shelf{top:0}',
    ]);
    expect(cut('@media all{.shelf{top:0}}')).toEqual([
      'library: @media all{.shelf{top:0}}',
    ]);
  });

  it('keeps a motion wherever its name is said', () => {
    const motion = (name: string) => `@keyframes ${name}{to{top:0}}`;
    // A rule of the launch moves by it.
    expect(cut(`${motion('sway')}.app{animation:sway 1s}`)).toEqual([
      `launch: ${motion('sway')}.app{animation:sway 1s}`,
    ]);
    // Only a page's rule does.
    expect(cut(`${motion('sway')}.shelf{animation:sway 1s}`)).toEqual([
      `library: ${motion('sway')}.shelf{animation:sway 1s}`,
    ]);
    // A script of the launch names it, or a page's script does.
    expect(cut(motion('pulse'))).toEqual([`launch: ${motion('pulse')}`]);
    expect(cut(motion('sung'))).toEqual([`karaoke: ${motion('sung')}`]);
  });

  it('says a motion once, unless it is not the same one', () => {
    const motion = (to: string) => `@keyframes sway{to{top:${to}}}`;
    const pages = '.shelf{animation:sway 1s}';
    expect(cut(`${motion('0')}${pages}${motion('0')}${pages}`)).toEqual([
      `library: ${motion('0')}${pages}${pages}`,
    ]);
    // Two that differ: the last wins, so both keep their places.
    expect(cut(`${motion('0')}${pages}${motion('1px')}`)).toEqual([
      `library: ${motion('0')}${pages}${motion('1px')}`,
    ]);
    // A rule said twice is two rules: the second beats what stands between.
    expect(cut('.app{top:0}.bar{top:0}.app{top:0}')).toEqual([
      'launch: .app{top:0}.bar{top:0}.app{top:0}',
    ]);
  });

  it('leaves no small file of its own', () => {
    // Beside a stretch its own page reads as well, it is read with it.
    const shared = '.shared{top:0}'.repeat(20);
    expect(cut(`${shared}.shelf{top:0}`, 100)).toEqual([
      `karaoke+library: ${shared}.shelf{top:0}`,
    ]);
    // Beside one that a second page would then read in vain, or alone, it is
    // read at the launch.
    const shelf = '.shelf{top:0}'.repeat(20);
    expect(cut(`${shelf}.shelf,.lyrics{top:0}`, 100)).toEqual([
      `library: ${shelf}`,
      'launch: .shelf,.lyrics{top:0}',
    ]);
    expect(cut('.app{top:0}.shelf{top:0}.bar{top:0}', 100)).toEqual([
      'launch: .app{top:0}.shelf{top:0}.bar{top:0}',
    ]);
  });
});

describe('what a script could write', () => {
  const words = wordsIn(`
    // A comment names .hinted and writes nothing.
    const own = 'card card--lit';
    el(own, \`tab--\${tab}\`, { 'is-on': lit, dimmed }, 'step' + n);
    part('library-rail', \`\${block}__row\`, \`\${block}--\${state}\`);
  `);

  it.each([
    'card',
    'card--lit',
    'tab--eq',
    'is-on',
    'dimmed',
    'step3',
    'library-rail__row',
    'library-rail--open',
  ])('sees %s', (name) => expect(couldWrite(words, name)).toBe(true));

  it.each([
    'hinted',
    'own',
    'card__row-end',
    'tabs',
    'stepper',
    'karaoke--open',
  ])('does not see %s', (name) => expect(couldWrite(words, name)).toBe(false));
});

/**
 * Classes written as `${block}-${name}`: the one way `couldWrite` cannot see,
 * because a dash alone joins every other text of the window too.
 */
const dashedClasses = (file: string, text: string): string[] => {
  const found: string[] = [];
  const inClass = (node: ts.Node): boolean => {
    for (let at: ts.Node | undefined = node; at; at = at.parent) {
      if (ts.isJsxAttribute(at)) {
        return /class(?:name)?$/i.test(at.name.getText());
      }
      if (ts.isCallExpression(at)) {
        return /classList\.\w+$/.test(at.expression.getText());
      }
    }
    return false;
  };
  const visit = (node: ts.Node): void => {
    if (ts.isTemplateExpression(node) && inClass(node)) {
      let before = node.head.text;
      node.templateSpans.forEach(({ literal }) => {
        if (/(?:^|\s)$/.test(before) && /^[-_](?![-_])/.test(literal.text)) {
          found.push(node.getText());
        }
        before = literal.text;
      });
    }
    ts.forEachChild(node, visit);
  };
  visit(
    ts.createSourceFile(
      file,
      text,
      ts.ScriptTarget.ESNext,
      true,
      ts.ScriptKind.TSX,
    ),
  );
  return found;
};

it('is given no class it cannot see', () => {
  // The control: it finds one, and tells it from an id and from an ending.
  expect(
    dashedClasses(
      'control.tsx',
      `const a = <i className={\`on \${block}-\${name}\`} id={\`\${id}-title\`} />;
       const b = <i className={\`tab-\${name} \${block}--lit\`} />;`,
    ),
  ).toEqual([`\`on \${block}-\${name}\``]);

  const renderer = resolve(__dirname, '../../../renderer');
  const files = readdirSync(renderer, { recursive: true, encoding: 'utf8' })
    .filter((file) => /\.tsx?$/.test(file))
    .map((file) => join(renderer, file));
  expect(files.length).toBeGreaterThan(1_000);
  const found = files.flatMap((file) => {
    const text = readFileSync(file, 'utf8');
    return /\}-(?!-)/.test(text) && /class/i.test(text)
      ? dashedClasses(file, text)
      : [];
  });
  expect(found).toEqual([]);
});
