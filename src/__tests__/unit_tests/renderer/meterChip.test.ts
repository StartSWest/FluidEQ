/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The meter's style name always stands inside its card (Ivan, 2026-12-16,
 * on Blueprint's name half off its plate: "fix this cannot happen put the
 * name always inside the card"): at every side bar height, in every
 * language and for a pack's longest name, inside the plate of a pack-drawn
 * meter and inside the box of the app's own, under the channel letters and
 * the scale, never wider than the card.
 */

import {
  ART_FOOT_BAND,
  artChipPlace,
  artPlateRect,
} from 'renderer/graph/meter/meterArt';
import { artLetterCentre } from 'renderer/graph/meter/meterArtScale';
import {
  meterObjectState,
  objectChipPlace,
  objectLetterLift,
} from 'renderer/graph/meter/meterObject';
import type { IMeterObjectBox } from 'renderer/graph/meter/meterObjectBox';
import { sheetKey } from 'renderer/graph/meter/meterObjectSheets';
import {
  METER_FOOT_BAND,
  fitChipName,
  layoutChip,
  type IChipPlace,
} from 'renderer/graph/meter/meterPrint';

/**
 * Bold system-ui capitals, as wide as they run: 0.68 of the size a letter,
 * wider than Segoe UI's own, so a fit here fits there, plus the tracking.
 */
const measure = (text: string, size: number, spacing: number) =>
  Array.from(text).reduce(
    (width, letter) => width + (letter === ' ' ? 0.3 : 0.68) * size + spacing,
    0,
  );

/** The longest names a meter is given: the app's own in its 12 languages, and the Store's. */
const NAMES = [
  'PLANO',
  'QUECKSILBER',
  'СЕГМЕНТЫ',
  'DÉSACTIVÉ',
  'セグメント',
  'ИНДИКАТОР «ТОПОГРАФИЧЕСКАЯ КАРТА»',
  'PEGELMESSER GEBÜRSTETES KUPFER',
  'INDICATORE GIARDINO DI MUSCHIO',
  'VUMÈTRE CARTE TOPOGRAPHIQUE',
  'MEDIDOR ESTUDIO DE HORMIGÓN',
  'समोच्च मानचित्र मीटर',
  'SUPERCALIFRAGILISTICEXPIALIDOCIOUS',
];

/** The side bar's well: 96 px wide; a 1K screen's short window, a normal one, a tall one. */
const WIDTH = 96;
const HEIGHTS = [160, 242, 430, 720];
const LABEL_BAND = 12;
/** The tallest a channel letter of a pack's is drawn (`meterArtScale.ts`). */
const LETTER = 9;

const inside = (
  chip: { x: number; y: number; width: number; height: number },
  card: { x: number; y: number; width: number; height: number },
) =>
  chip.x >= card.x &&
  chip.y >= card.y &&
  chip.x + chip.width <= card.x + card.width &&
  chip.y + chip.height <= card.y + card.height;

describe("the meter's style name", () => {
  it('keeps the chip as designed for a name that fits: one line, 8 px, tracked', () => {
    expect(fitChipName('PLANO', 88, measure)).toMatchObject({
      lines: ['PLANO'],
      size: 8,
      spacing: 1,
    });
  });

  it('tightens the tracking, then the size, then breaks at a space, before it cuts', () => {
    expect(fitChipName('QUECKSILBER', 78, measure)).toMatchObject({
      lines: ['QUECKSILBER'],
      size: 8,
      spacing: 0.5,
    });
    expect(fitChipName('QUECKSILBER', 70, measure)).toMatchObject({
      lines: ['QUECKSILBER'],
      spacing: 0,
    });
    const broken = fitChipName('PEGELMESSER GEBÜRSTETES KUPFER', 92, measure);
    expect(broken.lines).toEqual(['PEGELMESSER', 'GEBÜRSTETES KUPFER']);
    expect(broken.lines.join(' ')).not.toContain('…');
    // Two lines at the full size before one line at a smaller one.
    expect(
      fitChipName('MEDIDOR ESTUDIO DE HORMIGÓN', 92, measure),
    ).toMatchObject({
      lines: ['MEDIDOR ESTUDIO', 'DE HORMIGÓN'],
      size: 8,
      spacing: 0,
    });
    const cut = fitChipName('SUPERCALIFRAGILISTICEXPIALIDOCIOUS', 88, measure);
    expect(cut.lines).toHaveLength(1);
    expect(cut.lines[0]).toMatch(/^SUPER.*…$/);
  });

  it('is never wider than its card, on at most two lines', () => {
    NAMES.forEach((name) => {
      [WIDTH - 4, WIDTH - 8].forEach((maxWidth) => {
        const fit = fitChipName(name, maxWidth, measure);
        expect(fit.width).toBeLessThanOrEqual(maxWidth);
        expect(fit.lines.length).toBeLessThanOrEqual(2);
        fit.lines.forEach((line) => {
          expect(measure(line, fit.size, fit.spacing) + 12).toBeLessThanOrEqual(
            maxWidth,
          );
        });
      });
    });
  });

  it("stands inside a pack-drawn meter's plate, under its channel letters, at every height", () => {
    HEIGHTS.forEach((height) => {
      const plate = artPlateRect(WIDTH, height);
      const rectHeight = height - LABEL_BAND - ART_FOOT_BAND;
      const lettersFoot = artLetterCentre(LABEL_BAND, rectHeight) + LETTER / 2;
      const place = artChipPlace(WIDTH, height, '#e8f2ff');
      NAMES.forEach((name) => {
        const chip = layoutChip(name, place, WIDTH / 2, measure);
        expect(inside(chip, plate)).toBe(true);
        expect(chip.y).toBeGreaterThanOrEqual(lettersFoot);
        // Every line stands inside the chip.
        expect(chip.height).toBeGreaterThanOrEqual(
          chip.fit.lines.length * chip.fit.size + 2,
        );
      });
    });
  });

  it("stands inside the app's own meter, under the scale's -60, at every height", () => {
    HEIGHTS.forEach((height) => {
      const box = { x: 0, y: 0, width: WIDTH, height };
      const rectHeight = height - LABEL_BAND - METER_FOOT_BAND;
      // The -60 is printed at the strips' foot, 8 px type centred on it.
      const scaleFoot = LABEL_BAND + rectHeight + 4;
      const place: IChipPlace = {
        bottom: height - 3,
        maxWidth: WIDTH - 4,
        height: 14,
        ink: '#ffffff',
      };
      NAMES.forEach((name) => {
        const chip = layoutChip(name, place, WIDTH / 2, measure);
        expect(inside(chip, box)).toBe(true);
        expect(chip.y).toBeGreaterThanOrEqual(scaleFoot);
        // Every line stands inside the chip.
        expect(chip.height).toBeGreaterThanOrEqual(
          chip.fit.lines.length * chip.fit.size + 2,
        );
      });
    });
  });

  it('control: the place it had stood half off the plate, and a long name ran off the card', () => {
    // As it was: the plate stopped 14 px under the wells, the chip's foot 3 px
    // above the box's, 14 px tall, 8 px tracked capitals whatever the length.
    const height = 430;
    const rectHeight = height - LABEL_BAND - 28;
    const plateBefore = {
      x: 1,
      y: 1,
      width: WIDTH - 2,
      height: LABEL_BAND + rectHeight + 14,
    };
    const chipBefore = (name: string) => {
      const width = measure(name, 8, 1) + 14;
      return {
        x: WIDTH / 2 - width / 2,
        y: height - 3 - 14,
        width,
        height: 14,
      };
    };
    expect(inside(chipBefore('PLANO'), plateBefore)).toBe(false);
    expect(
      inside(chipBefore('PEGELMESSER GEBÜRSTETES KUPFER'), {
        x: 0,
        y: 0,
        width: WIDTH,
        height,
      }),
    ).toBe(false);
  });
});

/** Where every pack's object stands its letters: their middle, up from the box's foot. */
const OBJECT_LETTERS = 23;
/** Half a capital over its size: how far a line of the name reaches from its middle. */
const HALF_CAPITAL = 0.36;
/** And how far over the line's middle a capital's own stands. */
const LIFT = 0.1;
/** The lowest frame of a well, up from the box's foot: Walnut workshop's. */
const WELL_FRAME = 29.9;
/** The widest border along a case's foot: Gingerbread house's candy, 6.6 px. */
const CASE_BORDER = 7;

/** A canvas that measures as `measure` does, by the type set on it. */
const measuringContext = () => {
  const type = { font: '', letterSpacing: '0px' };
  const measureText = jest.fn((text: string) => ({
    width: measure(
      text,
      Number(/([\d.]+)px/.exec(type.font)?.[1]),
      parseFloat(type.letterSpacing),
    ),
  }));
  return Object.assign(type, {
    save: jest.fn(),
    restore: jest.fn(),
    measureText,
  });
};

describe("an object meter's name under its channel letters", () => {
  const object = { name: '#ffffff' } as Parameters<
    typeof objectChipPlace
  >[0]['object'];

  const boxHeight = 430;
  const box = { object, isLight: false, boxWidth: WIDTH, boxHeight };
  const liftFor = (
    name: string | undefined,
    context = measuringContext(),
    state = meterObjectState(),
  ) =>
    objectLetterLift(
      { ...box, context: context as unknown as CanvasRenderingContext2D },
      name,
      state,
    );

  it.each(NAMES)(
    "clears them and the border of the case's foot: %s",
    (name) => {
      const place = objectChipPlace(box);
      const chip = layoutChip(name, place, WIDTH / 2, measure);
      const { lines, size } = chip.fit;
      // The lines as `drawStyleChip` stands them, evenly about the middle.
      const spread = ((lines.length - 1) * (size + 1)) / 2;
      const middle = chip.y + chip.height / 2 + 0.5;
      const top = middle - spread - size * (HALF_CAPITAL + LIFT);
      const foot = middle + spread + size * (HALF_CAPITAL - LIFT);
      // Under the well's frame, and a pixel over the name: their relief takes
      // most of one.
      const letters = OBJECT_LETTERS + liftFor(name);
      expect(letters + LETTER / 2).toBeLessThan(WELL_FRAME);
      expect(top - (boxHeight - letters + LETTER / 2)).toBeGreaterThan(0.99);
      expect(foot).toBeLessThan(boxHeight - CASE_BORDER);
    },
  );

  it('raises the letters over two lines alone, and measures a name once', () => {
    expect(liftFor('PLANO')).toBe(0);
    expect(liftFor(undefined)).toBe(0);
    const context = measuringContext();
    const state = meterObjectState();
    expect(liftFor('GINGERBREAD HOUSE METER', context, state)).toBe(2);
    const measured = context.measureText.mock.calls.length;
    expect(measured).toBeGreaterThan(0);
    expect(liftFor('GINGERBREAD HOUSE METER', context, state)).toBe(2);
    expect(context.measureText).toHaveBeenCalledTimes(measured);
    // Another language, another name: measured again.
    expect(liftFor('PLANO', context, state)).toBe(0);
  });

  it('draws its sheets again when the letters rise', () => {
    const sheets = {
      ...box,
      worn: { pack: 'meter-x@1' },
      ratio: 1,
    } as unknown as IMeterObjectBox;
    expect(sheetKey({ ...sheets, letterLift: 2 })).not.toBe(sheetKey(sheets));
    expect(sheetKey({ ...sheets, letterLift: 0 })).toBe(sheetKey(sheets));
  });
});
