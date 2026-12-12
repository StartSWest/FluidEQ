/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A draft as the sound chat's assistant asks for it: what it may change,
 * what it is told when it asks for something else, and what the member's
 * card says changed - read off the two profiles, never off its words.
 */
import { DSP_DEFAULTS } from 'common/dsp/chain';
import { FilterTypeEnum } from 'common/constants';
import {
  SOUND_DRAFT_ID,
  readSoundCard,
  soundCardOfText,
  SOUND_BAND_HZ,
} from 'common/soundChat/soundChat';
import {
  makeSoundDraft,
  type ISoundDraftWords,
} from 'common/soundChat/soundDraft';

const words: ISoundDraftWords = {
  on: 'On',
  off: 'Off',
  none: '-',
  band: (index) => `Band ${index}`,
  bandType: (type) => type,
  filter: (filter) => filter,
};

const start = { settings: DSP_DEFAULTS };
const nothing = { measured: false, heard: false };

const draft = (raw: unknown, has = nothing, from = start) =>
  makeSoundDraft(raw, from, has, words);

describe('what a draft may change', () => {
  it('lays the values named over the sound it starts from', () => {
    const made = draft({
      name: 'Warm',
      basis: 'notes',
      curve: [{ type: 'low_shelf', hz: 90, db: 2, why: 'round bass' }],
      filters: { maximizer: { enabled: true } },
      why: { maximizer: 'holds the peak' },
    });
    if (!made.ok) {
      throw new Error(made.reason);
    }
    expect(made.profile.settings.maximizer.enabled).toBe(true);
    // Everything not named is the sound it started from.
    expect(made.profile.settings.exciter).toEqual(DSP_DEFAULTS.exciter);
    expect(made.profile.settings.presetId).toBe(SOUND_DRAFT_ID);
    expect(made.profile.curve?.bands[0]).toMatchObject({
      type: FilterTypeEnum.LSC,
      frequency: 90,
      gainDb: 2,
    });
    expect(made.rows).toEqual([
      {
        what: 'Band 1',
        detail: 'low_shelf · 90 Hz',
        from: '-',
        to: '+2.0',
        down: false,
        why: 'round bass',
      },
      {
        what: 'maximizer',
        from: 'Off',
        to: 'On',
        down: false,
        why: 'holds the peak',
      },
    ]);
  });

  it('says what a filter does hold when asked for a setting it has not', () => {
    const made = draft({
      name: 'X',
      basis: 'notes',
      filters: { maximizer: { loudnessPlease: 9 } },
    });
    expect(made).toMatchObject({ ok: false });
    expect(made.ok ? '' : made.reason).toContain('driveDb');
  });

  it('sets the Knob EQ: a range, the texture and its voice, and says each', () => {
    const made = draft({
      name: 'Tape',
      basis: 'knowledge',
      filters: {
        knobEq: {
          enabled: true,
          voice: 'tape',
          texture: 0.4,
          bass: { gainDb: 2 },
        },
      },
      why: { knobEq: 'the record was cut to tape' },
    });
    if (!made.ok) {
      throw new Error(made.reason);
    }
    expect(made.profile.settings.knobEq).toEqual({
      ...DSP_DEFAULTS.knobEq,
      enabled: true,
      voice: 'tape',
      texture: 0.4,
      bass: { ...DSP_DEFAULTS.knobEq.bass, gainDb: 2 },
    });
    expect(made.rows).toEqual([
      {
        what: 'knobEq',
        from: 'Off',
        to: 'On',
        down: false,
        why: 'the record was cut to tape',
      },
      {
        what: 'knobEq',
        detail: 'Bass · Gain',
        from: '0.0',
        to: '2.0',
        down: false,
      },
      {
        what: 'knobEq',
        detail: 'Texture',
        from: '0.0',
        to: '0.4',
        down: false,
      },
      {
        what: 'knobEq',
        detail: 'Voice',
        from: 'valve',
        to: 'tape',
        down: false,
      },
    ]);
  });

  it('refuses a Knob EQ voice there is not, by name, and its Isolate', () => {
    const voice = draft({
      name: 'X',
      basis: 'notes',
      filters: { knobEq: { enabled: true, voice: 'plasma' } },
    });
    expect(voice).toEqual({
      ok: false,
      reason:
        'knobEq.voice is one of: valve, tape, iron, transistor, silk. It was given "plasma".',
    });
    // Control: one of the five is taken.
    expect(
      draft({
        name: 'X',
        basis: 'notes',
        filters: { knobEq: { enabled: true, voice: 'silk' } },
      }).ok,
    ).toBe(true);
    const isolate = draft({
      name: 'X',
      basis: 'notes',
      filters: { knobEq: { isolate: true } },
    });
    expect(isolate.ok).toBe(false);
  });

  it('holds a Knob EQ value to the knob it is on', () => {
    const made = draft({
      name: 'X',
      basis: 'notes',
      filters: {
        knobEq: { enabled: true, texture: 4, treble: { frequencyHz: 90 } },
      },
    });
    if (!made.ok) {
      throw new Error(made.reason);
    }
    expect(made.profile.settings.knobEq.texture).toBe(1);
    expect(made.profile.settings.knobEq.treble.frequencyHz).toBe(2000);
  });

  it.each(['room', 'normalizer', 'crossfade', 'surround', 'footsteps'])(
    "refuses %s, which is the listener's",
    (filter) => {
      const made = draft({
        name: 'X',
        basis: 'notes',
        filters: { [filter]: { enabled: true } },
      });
      expect(made.ok).toBe(false);
    },
  );

  it('refuses a value of the wrong kind rather than guessing at it', () => {
    const made = draft({
      name: 'X',
      basis: 'notes',
      filters: { maximizer: { enabled: 'yes' } },
    });
    expect(made.ok).toBe(false);
  });

  it("holds a band to the page's own reach", () => {
    const made = draft({
      name: 'X',
      basis: 'notes',
      curve: [{ type: 'peak', hz: 1000, db: 18 }],
    });
    expect(made.ok).toBe(false);
  });

  it("clamps what it takes through the rack's own clamp", () => {
    const made = draft({
      name: 'X',
      basis: 'notes',
      filters: { maximizer: { enabled: true, ceilingDb: 12 } },
    });
    if (!made.ok) {
      throw new Error(made.reason);
    }
    expect(made.profile.settings.maximizer.ceilingDb).toBeLessThanOrEqual(0);
  });

  it('refuses a draft that changes nothing', () => {
    expect(draft({ name: 'Same', basis: 'notes' }).ok).toBe(false);
  });
});

describe('where a draft says it comes from', () => {
  const asked = (basis: string) => ({
    name: 'X',
    basis,
    filters: { maximizer: { enabled: true } },
  });

  it('is not taken at its word for a measurement nobody made', () => {
    expect(draft(asked('measured')).ok).toBe(false);
    expect(draft(asked('heard')).ok).toBe(false);
  });

  it('may say measured once the chat has measured, heard once it has heard', () => {
    expect(draft(asked('measured'), { measured: true, heard: false }).ok).toBe(
      true,
    );
    expect(draft(asked('heard'), { measured: false, heard: true }).ok).toBe(
      true,
    );
  });

  it('may always say notes or knowledge', () => {
    expect(draft(asked('notes')).ok).toBe(true);
    expect(draft(asked('knowledge')).ok).toBe(true);
  });

  it('has to say one', () => {
    expect(draft(asked('certain')).ok).toBe(false);
  });
});

describe('the card a tool answer draws', () => {
  const figures = {
    seconds: 60,
    spectrumDb: SOUND_BAND_HZ.map(() => -30),
    integratedLufs: -16.9,
  };

  it('is read from the very words the assistant was handed', () => {
    const card = soundCardOfText(
      JSON.stringify({
        card: 'measure',
        basis: 'measured',
        title: 'Peg',
        figures,
        note: 'for the assistant alone',
      }),
    );
    expect(card).toEqual({
      card: 'measure',
      basis: 'measured',
      title: 'Peg',
      figures,
    });
  });

  it('draws nothing from words that are no card', () => {
    expect(soundCardOfText('The song could not be opened.')).toBeUndefined();
    expect(soundCardOfText('{"tracks":[]}')).toBeUndefined();
    expect(soundCardOfText('{not json')).toBeUndefined();
  });

  it('draws no spectrum that is not thirty-one levels', () => {
    expect(
      readSoundCard({
        card: 'measure',
        basis: 'measured',
        title: 'Peg',
        figures: { seconds: 60, spectrumDb: [1, 2, 3] },
      }),
    ).toBeUndefined();
  });

  it("keeps a draft's rows and leaves out what is not one", () => {
    const card = readSoundCard({
      card: 'draft',
      name: 'Warm',
      basis: 'knowledge',
      rows: [
        { what: 'Band 1', from: '-3.2', to: '-1.0', down: false },
        { what: 'no from or to' },
        'not a row',
      ],
    });
    expect(card).toMatchObject({ card: 'draft', basis: 'knowledge' });
    expect(card?.card === 'draft' ? card.rows : []).toHaveLength(1);
  });
});

describe('which way a row went', () => {
  it('reads a new band that cuts as down, one that lifts as up', () => {
    // A band that was not there came from 0 dB: a new cut was drawn as a lift.
    const made = draft({
      name: 'X',
      basis: 'notes',
      curve: [
        { type: 'low_shelf', hz: 90, db: 2 },
        { type: 'peak', hz: 3400, db: -2 },
      ],
    });
    expect(made.ok ? made.rows.map((row) => row.down) : []).toEqual([
      false,
      true,
    ]);
  });
});

describe('which bands a draft changed', () => {
  const curve = (bands: [string, number, number][]) => ({
    ...DSP_DEFAULTS.eq,
    enabled: true,
    bands: bands.map(([type, frequency, gainDb]) => ({
      enabled: true,
      type,
      frequency,
      gainDb,
      quality: 0.7,
      dynamic: false,
      thresholdDb: -24,
    })),
  });

  it('knows a band by its shape and frequency, wherever it stands', () => {
    // Read by place, a shorter list made every band after the first gap a
    // change: nine bands over fifteen listed sixteen rows for five moves.
    const from = {
      settings: DSP_DEFAULTS,
      curve: curve([
        [FilterTypeEnum.LSC, 32, -3.2],
        [FilterTypeEnum.PK, 200, 0.6],
        [FilterTypeEnum.PK, 3100, -1],
      ]),
    };
    const made = draft(
      {
        name: 'X',
        basis: 'notes',
        curve: [
          { type: 'low_shelf', hz: 32, db: -1, q: 0.7 },
          { type: 'peak', hz: 3100, db: -1, q: 0.7 },
        ],
      },
      nothing,
      from,
    );
    if (!made.ok) {
      throw new Error(made.reason);
    }
    // The shelf moved, the 3.1 kHz bell did not, and the 200 Hz bell went.
    expect(made.rows.map(({ what, from: was, to }) => [what, was, to])).toEqual(
      [
        ['Band 1', '−3.2', '−1.0'],
        ['Band 2', '+0.6', '-'],
      ],
    );
  });
});
