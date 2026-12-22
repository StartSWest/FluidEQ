/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

// Cuts one of a theme's faces (`src/renderer/themeHand/faces/`) from its
// author's own TrueType file:
//
//   node scripts/theme-faces/cut-face.mjs <in.ttf> <out.ttf> "<new name>" figures|latin [narrow the signs to, in ems]
//
// It keeps the characters a theme writes with, and gives every digit one
// width. Two of the faces have digits of different widths and no `tnum`, and
// a gain counting from 1.1 to 8.8 shook its neighbours at every step
// (`docs/rules/typography.md`).
//
// What comes out is a modified version under the SIL Open Font License: it
// stays under that licence, its author's copyright line goes in it, and it
// never carries the author's own name for the face, which Caudex reserves.

import { readFileSync, writeFileSync } from 'node:fs';

const [source, target, name, set, signs] = process.argv.slice(2);
const font = readFileSync(source);

const range = (from, to) =>
  Array.from({ length: to - from + 1 }, (_, index) => from + index);
const DIGITS = range(0x30, 0x39);
const SIGNS = [0x2b, 0x2212];
const SETS = {
  // The digits, the signs, the point, the comma, and the k of a frequency,
  // which a slider's panel may print as a capital.
  figures: [...DIGITS, ...SIGNS, 0x2c, 0x2d, 0x2e, 0x4b, 0x6b],
  // What the window's six languages in Latin letters are written with.
  latin: [
    ...range(0x20, 0x7e),
    ...range(0xa0, 0xff),
    ...[0x131, 0x152, 0x153, 0x2013, 0x2014, 0x2018, 0x2019, 0x201a, 0x201c],
    ...[0x201d, 0x201e, 0x2022, 0x2026, 0x2039, 0x203a, 0x20ac, 0x2212],
  ],
};
if (!SETS[set] || !name) {
  throw new Error('Say the new name, and figures or latin');
}

const tables = {};
for (let index = 0; index < font.readUInt16BE(4); index += 1) {
  const at = 12 + index * 16;
  const from = font.readUInt32BE(at + 8);
  tables[font.toString('latin1', at, at + 4)] = font.subarray(
    from,
    from + font.readUInt32BE(at + 12),
  );
}
const { head, hhea, maxp, hmtx, loca, glyf, cmap, kern } = tables;
const em = head.readUInt16BE(18);
const isLongLoca = head.readInt16BE(50) === 1;
const metricsCount = hhea.readUInt16BE(34);

/** The glyph a character is drawn with, from the font's own map. */
const glyphOf = (() => {
  const maps = [];
  for (let index = 0; index < cmap.readUInt16BE(2); index += 1) {
    const at = cmap.readUInt32BE(4 + index * 8 + 4);
    maps.push({ at, format: cmap.readUInt16BE(at) });
  }
  const wide = maps.find(({ format }) => format === 12);
  const plain = maps.find(({ format }) => format === 4);
  if (wide) {
    return (code) => {
      for (let i = 0; i < cmap.readUInt32BE(wide.at + 12); i += 1) {
        const at = wide.at + 16 + i * 12;
        const first = cmap.readUInt32BE(at);
        if (code >= first && code <= cmap.readUInt32BE(at + 4)) {
          return cmap.readUInt32BE(at + 8) + code - first;
        }
      }
      return 0;
    };
  }
  const segments = cmap.readUInt16BE(plain.at + 6);
  return (code) => {
    for (let at = plain.at + 14; at < plain.at + 14 + segments; at += 2) {
      if (code <= cmap.readUInt16BE(at)) {
        const start = cmap.readUInt16BE(at + segments + 2);
        const delta = cmap.readUInt16BE(at + segments * 2 + 2);
        const offsetAt = at + segments * 3 + 2;
        const offset = cmap.readUInt16BE(offsetAt);
        if (code < start) {
          return 0;
        }
        if (offset === 0) {
          return (code + delta) % 65536;
        }
        const glyph = cmap.readUInt16BE(offsetAt + offset + (code - start) * 2);
        return glyph === 0 ? 0 : (glyph + delta) % 65536;
      }
    }
    return 0;
  };
})();

const offsetOf = (glyph) =>
  isLongLoca ? loca.readUInt32BE(glyph * 4) : loca.readUInt16BE(glyph * 2) * 2;
const outlineOf = (glyph) =>
  glyf.subarray(offsetOf(glyph), offsetOf(glyph + 1));
const metricOf = (glyph) => {
  const last = metricsCount - 1;
  return {
    advance: hmtx.readUInt16BE(Math.min(glyph, last) * 4),
    side:
      glyph <= last
        ? hmtx.readInt16BE(glyph * 4 + 2)
        : hmtx.readInt16BE(metricsCount * 4 + (glyph - metricsCount) * 2),
  };
};

/** Where each part of a glyph made of others names the other. */
const partsOf = (outline) => {
  const parts = [];
  if (outline.length > 0 && outline.readInt16BE(0) < 0) {
    let at = 10;
    let flags;
    do {
      flags = outline.readUInt16BE(at);
      parts.push(at + 2);
      at += 4 + (flags & 1 ? 4 : 2);
      if (flags & 8) at += 2;
      else if (flags & 0x40) at += 4;
      else if (flags & 0x80) at += 8;
    } while (flags & 0x20);
  }
  return parts;
};

const codes = SETS[set].filter((code) => {
  const isThere = glyphOf(code) > 0;
  if (!isThere) console.log(`not in the face: U+${code.toString(16)}`);
  return isThere;
});
const glyphs = [{ outline: outlineOf(0), ...metricOf(0) }];
const places = new Map([[0, 0]]);
const take = (glyph) => {
  if (!places.has(glyph)) {
    const place = glyphs.length;
    places.set(glyph, place);
    const outline = Buffer.from(outlineOf(glyph));
    glyphs.push({ outline, ...metricOf(glyph) });
    partsOf(outline).forEach((at) =>
      outline.writeUInt16BE(take(outline.readUInt16BE(at)), at),
    );
  }
  return places.get(glyph);
};
const written = new Map(codes.map((code) => [code, take(glyphOf(code))]));

/** A character given another width: its drawing moved to the middle of it. */
const setWidth = (code, advance) => {
  const place = written.get(code);
  const { outline, advance: was, side } = glyphs[place];
  const move = Math.round((advance - was) / 2);
  if (advance === was) {
    return;
  }
  const moved = Buffer.alloc(18);
  moved.writeInt16BE(-1, 0);
  moved.writeInt16BE(outline.readInt16BE(2) + move, 2);
  moved.writeInt16BE(outline.readInt16BE(4), 4);
  moved.writeInt16BE(outline.readInt16BE(6) + move, 6);
  moved.writeInt16BE(outline.readInt16BE(8), 8);
  // One part, moved by whole units, its own metrics left alone.
  moved.writeUInt16BE(0x0003, 10);
  moved.writeUInt16BE(place, 12);
  moved.writeInt16BE(move, 14);
  written.set(code, glyphs.length);
  glyphs.push({ outline: moved, advance, side: side + move });
};
const widest = Math.max(
  ...DIGITS.map((code) => glyphs[written.get(code)].advance),
);
DIGITS.forEach((code) => setWidth(code, widest));
if (signs) {
  SIGNS.filter((code) => written.has(code)).forEach((code) =>
    setWidth(code, Math.round(Number(signs) * em)),
  );
}

const pad = (buffer) =>
  buffer.length % 4 === 0
    ? buffer
    : Buffer.concat([buffer, Buffer.alloc(4 - (buffer.length % 4))]);
const words = (...values) => {
  const out = Buffer.alloc(values.length * 2);
  values.forEach((value, index) =>
    out.writeUInt16BE(value & 0xffff, index * 2),
  );
  return out;
};

const newLoca = Buffer.alloc((glyphs.length + 1) * 4);
const outlines = glyphs.map(({ outline }) => pad(outline));
outlines.reduce((at, outline, index) => {
  newLoca.writeUInt32BE(at + outline.length, (index + 1) * 4);
  return at + outline.length;
}, 0);
const newHmtx = Buffer.concat(
  glyphs.map(({ advance, side }) => words(advance, side)),
);

const newCmap = (() => {
  const runs = [];
  [...written.entries()]
    .sort(([a], [b]) => a - b)
    .forEach(([code, glyph]) => {
      const run = runs.at(-1);
      if (run && run.last + 1 === code && glyph - code === run.delta) {
        run.last = code;
      } else {
        runs.push({ first: code, last: code, delta: glyph - code });
      }
    });
  runs.push({ first: 0xffff, last: 0xffff, delta: 1 });
  const power = 2 ** Math.floor(Math.log2(runs.length));
  const body = Buffer.concat([
    words(runs.length * 2, power * 2, Math.log2(power)),
    words(runs.length * 2 - power * 2),
    words(...runs.map(({ last }) => last), 0),
    words(...runs.map(({ first }) => first)),
    words(...runs.map(({ delta }) => delta)),
    words(...runs.map(() => 0)),
  ]);
  return Buffer.concat([
    words(0, 1, 3, 1, 0, 12),
    words(4, body.length + 6, 0),
    body,
  ]);
})();

/** The pairs the author spaced by hand, among the characters kept. */
const newKern = (() => {
  if (!kern || set === 'figures') return undefined;
  const pairs = [];
  let at = 4;
  for (let index = 0; index < kern.readUInt16BE(2); index += 1) {
    if (kern.readUInt16BE(at + 4) >> 8 === 0) {
      const count = kern.readUInt16BE(at + 6);
      for (let pair = 0; pair < count; pair += 1) {
        const from = at + 14 + pair * 6;
        const left = places.get(kern.readUInt16BE(from));
        const right = places.get(kern.readUInt16BE(from + 2));
        if (left && right) {
          pairs.push([left, right, kern.readInt16BE(from + 4)]);
        }
      }
    }
    at += kern.readUInt16BE(at + 2);
  }
  pairs.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const power = 2 ** Math.floor(Math.log2(pairs.length));
  return Buffer.concat([
    words(0, 1),
    words(0, 14 + pairs.length * 6, 1),
    words(pairs.length, power * 6, Math.log2(power)),
    words((pairs.length - power) * 6),
    words(...pairs.flat()),
  ]);
})();

const newName = (() => {
  const old = tables.name;
  const strings = old.readUInt16BE(4);
  const oldText = (id) => {
    for (let index = 0; index < old.readUInt16BE(2); index += 1) {
      const at = 6 + index * 12;
      if (old.readUInt16BE(at) === 3 && old.readUInt16BE(at + 6) === id) {
        const from = strings + old.readUInt16BE(at + 10);
        const text = Buffer.from(
          old.subarray(from, from + old.readUInt16BE(at + 8)),
        );
        return text.swap16().toString('utf16le');
      }
    }
    return '';
  };
  const said = [
    [0, `${oldText(0)}. Modified for FluidEQ: digits of one width.`],
    [1, name],
    [2, 'Regular'],
    [3, `${name}; FluidEQ`],
    [4, name],
    [5, 'Version 1.000'],
    [6, name.replace(/[^A-Za-z0-9]/g, '')],
    [
      13,
      'This Font Software is licensed under the SIL Open Font License, Version 1.1.',
    ],
    [14, 'https://openfontlicense.org'],
  ].map(([id, text]) => [id, Buffer.from(text, 'utf16le').swap16()]);
  let at = 0;
  const records = said.map(([id, text]) => {
    const record = words(3, 1, 0x409, id, text.length, at);
    at += text.length;
    return record;
  });
  return Buffer.concat([
    words(0, said.length, 6 + said.length * 12),
    ...records,
    ...said.map(([, text]) => text),
  ]);
})();

const newHead = Buffer.from(head);
newHead.writeUInt32BE(0, 8);
newHead.writeInt16BE(1, 50);
const newHhea = Buffer.from(hhea);
newHhea.writeUInt16BE(glyphs.length, 34);
const newMaxp = Buffer.from(maxp);
newMaxp.writeUInt16BE(glyphs.length, 4);
newMaxp.writeUInt16BE(Math.max(1, maxp.readUInt16BE(28)), 28);
newMaxp.writeUInt16BE(maxp.readUInt16BE(30) + 1, 30);
const newPost = Buffer.alloc(32);
tables.post.copy(newPost, 0, 0, 16);
newPost.writeUInt32BE(0x00030000, 0);

const out = Object.entries({
  'OS/2': tables['OS/2'],
  cmap: newCmap,
  'cvt ': tables['cvt '],
  fpgm: tables.fpgm,
  gasp: tables.gasp,
  glyf: Buffer.concat(outlines),
  head: newHead,
  hhea: newHhea,
  hmtx: newHmtx,
  kern: newKern,
  loca: newLoca,
  maxp: newMaxp,
  name: newName,
  post: newPost,
  prep: tables.prep,
}).filter(([, table]) => table !== undefined);

const sumOf = (buffer) => {
  const whole = pad(buffer);
  let sum = 0;
  for (let at = 0; at < whole.length; at += 4) {
    sum = (sum + whole.readUInt32BE(at)) >>> 0;
  }
  return sum;
};
const power = 2 ** Math.floor(Math.log2(out.length));
const directory = Buffer.alloc(12 + out.length * 16);
directory.writeUInt32BE(0x00010000, 0);
directory.writeUInt16BE(out.length, 4);
directory.writeUInt16BE(power * 16, 6);
directory.writeUInt16BE(Math.log2(power), 8);
directory.writeUInt16BE((out.length - power) * 16, 10);
out.reduce((at, [tag, table], index) => {
  const entry = 12 + index * 16;
  directory.write(tag, entry, 'latin1');
  directory.writeUInt32BE(sumOf(table), entry + 4);
  directory.writeUInt32BE(at, entry + 8);
  directory.writeUInt32BE(table.length, entry + 12);
  return at + pad(table).length;
}, directory.length);
const whole = Buffer.concat([directory, ...out.map(([, table]) => pad(table))]);
const headAt = whole.readUInt32BE(
  12 + out.findIndex(([tag]) => tag === 'head') * 16 + 8,
);
whole.writeUInt32BE((0xb1b0afba - sumOf(whole)) >>> 0, headAt + 8);
writeFileSync(target, whole);
console.log(
  `${target}: ${glyphs.length} glyphs, ${whole.length} bytes, digits ${(widest / em).toFixed(3)} em`,
);
