/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import SLIDE_BODIES from 'renderer/components/featureTour/slideBodies';
import { featureTourFor } from 'renderer/components/featureTour/slides';

const idsOf = (version: string, release?: string) =>
  featureTourFor(version)
    .filter((slide) => slide.release === release)
    .map((slide) => slide.id);

describe("What's new in 3.0", () => {
  it('opens on Plus and Punch, then keeps 2.6 as new under its number', () => {
    expect(idsOf('3.0.0', '3.0')).toEqual([
      'get-plus-27',
      'store-27',
      'auto-normalize-27',
      'themes-27',
      'tune-27',
      'record-27',
      'smart-eq-27',
      'pages-27',
      'knob-eq-27',
      'saturation-27',
      'edit-look-27',
      'favourites-27',
      'gaming-share-27',
      'output-27',
      'mic-27',
      'library-27',
      'features-27',
      'more-27',
      'grid-27',
      'ideas-27',
      'studio-27',
      'more-scenes-27',
    ]);
    // Plus first (Ivan, 2026-12-16: "number 1 is plus"), Punch second.
    expect(featureTourFor('3.0.0')[0].id).toBe('get-plus-27');
    expect(idsOf('3.0.0', '2.6')).toEqual(idsOf('2.6.0', '2.6'));
    // 2.5 is no longer announced once 3.0 is out, as 2.4 was not in 2.6.
    expect(idsOf('3.0.0', '2.5')).toEqual([]);
    expect(idsOf('2.6.0', '3.0')).toEqual([]);
  });

  it('keeps every earlier feature once, in three groups', () => {
    const slides = featureTourFor('3.0.0');
    const ids = slides.map((slide) => slide.id);
    expect(new Set(ids).size).toBe(ids.length);
    featureTourFor('2.6.0').forEach((slide) => expect(ids).toContain(slide.id));
    const groups = slides.map((slide) => slide.release ?? 'always');
    expect(
      groups.filter(
        (group, index) => index === 0 || group !== groups[index - 1],
      ),
    ).toEqual(['3.0', '2.6', 'always']);
  });

  it('keeps the same content on a 3.0 patch', () => {
    expect(featureTourFor('3.0.3')).toEqual(featureTourFor('3.0.0'));
  });
});

describe("What's new in 2.4", () => {
  it('opens on the Studio, then keeps the Gaming Lab as new under 2.3', () => {
    expect(idsOf('2.4.0', '2.4')).toEqual([
      'studio-animations',
      'studio-pictures',
      'studio-stage',
      'studio-ai',
      'scene-controls',
    ]);
    expect(featureTourFor('2.4.0')[0].id).toBe('studio-animations');
    expect(idsOf('2.4.0', '2.3')).toEqual(idsOf('2.3.0', '2.3'));
    expect(idsOf('2.3.0', '2.4')).toEqual([]);
  });

  it('keeps every earlier feature once, and 2.2 no longer marked new', () => {
    const slides = featureTourFor('2.4.0');
    const ids = slides.map((slide) => slide.id);
    expect(new Set(ids).size).toBe(ids.length);
    featureTourFor('2.3.0').forEach((slide) => expect(ids).toContain(slide.id));
    const groups = slides.map((slide) => slide.release ?? 'always');
    expect(
      groups.filter(
        (group, index) => index === 0 || group !== groups[index - 1],
      ),
    ).toEqual(['2.4', '2.3', 'always']);
  });

  it('keeps the same content on a 2.4 patch', () => {
    expect(featureTourFor('2.4.2')).toEqual(featureTourFor('2.4.0'));
  });
});

describe("What's new in 2.3", () => {
  it('opens on the Gaming Lab, then keeps 2.2 as new under its own number', () => {
    expect(featureTourFor('2.3.0')[0].id).toBe('game-presets');
    expect(idsOf('2.3.0', '2.3')).toEqual(['game-presets']);
    expect(idsOf('2.3.0', '2.2')).toEqual(idsOf('2.2.0', '2.2'));
    expect(idsOf('2.2.0', '2.3')).toEqual([]);
  });

  it('shows the games slide once, as 2.3’s, and keeps every earlier feature', () => {
    const slides = featureTourFor('2.3.0');
    const ids = slides.map((slide) => slide.id);
    expect(new Set(ids).size).toBe(ids.length);
    featureTourFor('2.2.0').forEach((slide) => expect(ids).toContain(slide.id));
    const groups = slides.map((slide) => slide.release ?? 'always');
    expect(
      groups.filter(
        (group, index) => index === 0 || group !== groups[index - 1],
      ),
    ).toEqual(['2.3', '2.2', 'always']);
  });

  it('keeps the same content on a 2.3 patch', () => {
    expect(featureTourFor('2.3.4')).toEqual(featureTourFor('2.3.0'));
  });
});

describe("What's new in 2.2", () => {
  it('opens on the walkthrough, then Karaoke backgrounds, the tray and the two languages, without changing 2.1', () => {
    expect(featureTourFor('2.2.0')[0].id).toBe('walkthrough');
    expect(idsOf('2.2.0', '2.2')).toEqual([
      'walkthrough',
      'karaoke-background',
      'tray-start',
      'languages',
    ]);
    expect(idsOf('2.1.0', '2.2')).toEqual([]);
    expect(idsOf('2.2.0', '2.1')).toEqual(idsOf('2.1.0', '2.1'));
  });

  it('keeps every earlier feature once, without relabeling it as new in 2.2', () => {
    const slides = featureTourFor('2.2.0');
    const ids = slides.map((slide) => slide.id);
    expect(new Set(ids).size).toBe(ids.length);
    featureTourFor('2.1.0').forEach((slide) => expect(ids).toContain(slide.id));
    const groups = slides.map((slide) => slide.release ?? 'always');
    expect(
      groups.filter(
        (group, index) => index === 0 || group !== groups[index - 1],
      ),
    ).toEqual(['2.2', '2.1', 'always']);
  });

  it('keeps the same content on a 2.2 patch', () => {
    expect(featureTourFor('2.2.8')).toEqual(featureTourFor('2.2.0'));
  });
});

describe("What's new in 2.1", () => {
  it('opens on what 2.1 brought, every output first', () => {
    expect(idsOf('2.1.0', '2.1')).toEqual([
      'every-output',
      'each-ear',
      'share-audio',
      'compact-player',
      'band-labels',
      'my-curves',
      'song-sound',
      'de-esser',
      'studio-chat',
    ]);
  });

  it('keeps showing 2.0 as new under its own number, and 1.7 no longer', () => {
    // All of it but the Compact player, whose slide 2.1 moved up: the one
    // player replaced 2.0's two (Ivan, 2026-10-25).
    expect(idsOf('2.1.0', '2.0')).toEqual(
      idsOf('2.0.0', '2.0').filter((id) => id !== 'compact-player'),
    );
    expect(idsOf('2.0.0', '2.0')).toContain('compact-player');
    expect(idsOf('2.1.0', '1.7')).toEqual([]);
  });

  it('stands 1.7’s slides first among the rest, ahead of the tabs', () => {
    expect(idsOf('2.1.0').slice(0, 4)).toEqual(idsOf('2.0.0', '1.7'));
  });

  it('shows every slide once and loses nothing 2.0 showed', () => {
    const ids = featureTourFor('2.1.0').map((slide) => slide.id);
    expect(new Set(ids).size).toBe(ids.length);
    featureTourFor('2.0.0').forEach((slide) => expect(ids).toContain(slide.id));
    // Share Audio is announced again, both ways now, and not repeated
    // among the standing slides.
    expect(idsOf('2.1.0')).not.toContain('share-audio');
    expect(idsOf('2.1.0')).toContain('second-output');
  });

  it('groups 2.1, then 2.0, then the standing slides', () => {
    const releases = featureTourFor('2.1.0').map(
      (slide) => slide.release ?? 'always',
    );
    const groups = releases.filter(
      (release, index) => index === 0 || release !== releases[index - 1],
    );
    expect(groups).toEqual(['2.1', '2.0', 'always']);
  });
});

describe("What's new, slide by slide", () => {
  it('opens 2.0 on what 2.0 brought, in the order Ivan named it', () => {
    expect(idsOf('2.0.0', '2.0')).toEqual([
      'new-look',
      'visualizer-engine',
      'pointer-sparks',
      'presets',
      'engine-sound',
      'room',
      'game-presets',
      'compact-player',
      'graph-views',
      'tone',
      'studio',
      'guide-search',
    ]);
  });

  it('keeps showing 1.7 as new under its own number (Ivan, 2026-09-22)', () => {
    expect(idsOf('2.0.0', '1.7')).toEqual([
      'fluideq-engine',
      'fluideq-plus',
      'visualizers',
      'dynamic-lighting',
    ]);
  });

  it('shows every slide once: the Room moved up, nothing announced is lost', () => {
    const slides = featureTourFor('2.0.0');
    const ids = slides.map((slide) => slide.id);
    expect(new Set(ids).size).toBe(ids.length);
    // Everything 1.7's own tour showed is still in 2.0's, but the Dark
    // theme's slide: the two themes became one slider, which the new look's
    // slide shows.
    featureTourFor('1.7.4').forEach((slide) => expect(ids).toContain(slide.id));
    expect(ids).not.toContain('black-theme');
  });

  it('lists each release together, newest first, and the standing slides last', () => {
    const releases = featureTourFor('2.0.0').map(
      (slide) => slide.release ?? 'always',
    );
    const groups = releases.filter(
      (release, index) => index === 0 || release !== releases[index - 1],
    );
    expect(groups).toEqual(['2.0', '1.7', 'always']);
  });

  it('gives a patch release the tour of the release it patches', () => {
    expect(featureTourFor('2.0.3').map((slide) => slide.id)).toEqual(
      featureTourFor('2.0.0').map((slide) => slide.id),
    );
    // 1.7's own tour is unchanged: the Room is still in it, as new.
    expect(idsOf('1.7.4', '1.7')).toContain('room');
  });
});

describe("What's new's drawings", () => {
  // The list names a slide and its drawing is found by that name, apart from
  // the list so the window does not load every drawing at launch. A slide
  // with none would take the panel down on the press that reaches it.
  const versions = [
    '1.6.0',
    '1.7.0',
    '2.0.0',
    '2.1.0',
    '2.2.0',
    '2.3.0',
    '2.4.0',
    '2.5.0',
    '2.6.0',
    '3.0.0',
    '3.1.0',
    '3.2.0',
    '9.9.0',
  ];
  const listed = new Set(
    versions.flatMap((version) => featureTourFor(version).map(({ id }) => id)),
  );

  it('has one for every slide of every release, and none left over', () => {
    expect([...listed].filter((id) => !SLIDE_BODIES[id])).toEqual([]);
    expect(Object.keys(SLIDE_BODIES).filter((id) => !listed.has(id))).toEqual(
      [],
    );
    // The control: the releases' slides are really being read.
    expect(listed.size).toBeGreaterThan(60);
  });
});
