/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import '@testing-library/jest-dom';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { ANALYSIS_STYLES, isAnalysisStyle } from 'common/graphAnalysis';
import { SELECTABLE_GRAPH_STYLES } from 'common/graphStyles';
import FeatureTour from 'renderer/components/featureTour/FeatureTour';
import { featureTourFor } from 'renderer/components/featureTour/slides';
import { requestHelpGuide } from 'renderer/help/helpGuideRequests';
import { setWindowMode } from 'renderer/player/windowModeStore';
import {
  readKaraokeBackground,
  writeKaraokeBackground,
} from 'renderer/karaoke/karaokeWorkspacePrefs';

jest.mock('renderer/player/windowModeStore', () => ({
  setWindowMode: jest.fn(() => Promise.resolve()),
}));
jest.mock('renderer/help/helpGuideRequests', () => ({
  requestHelpGuide: jest.fn(),
}));

afterEach(() => {
  cleanup();
  jest.clearAllMocks();
});

// The What's New that opens after an update: every slide here is in it,
// the Scenes tab's own keeping only the Studio's (27ce758f0).
const showTour = (version = '2.0.0') => {
  const onClose = jest.fn();
  const onOpenTab = jest.fn();
  render(
    <FeatureTour
      version={version}
      slides={featureTourFor(version)}
      part="sound"
      onClose={onClose}
      onShowReleaseNotes={jest.fn()}
      onOpenTab={onOpenTab}
      isCovered={false}
    />,
  );
  return { onClose, onOpenTab };
};

/** The rail entry whose title is `title` (its name also holds its number). */
const goTo = (title: string) =>
  fireEvent.click(screen.getByRole('button', { name: new RegExp(title) }));

describe('the 2.2 Karaoke background entry', () => {
  afterEach(() => {
    window.localStorage.removeItem('fluideq-karaoke-stage-background');
  });

  // In the What's New that opens after an update since every slide not about
  // the Studio left the Scenes tab's (27ce758f0), reached by its rail entry.
  const showKaraokeBackground = () => {
    const shown = showTour('2.2.0');
    goTo('Scenes behind your lyrics');
    return shown;
  };

  it('shows the real lyric renderer and selected background control as an inert picture', () => {
    showKaraokeBackground();
    expect(
      screen.getByRole('heading', { name: 'Scenes behind your lyrics' }),
    ).toBeInTheDocument();
    const picture = screen.getByRole('img', {
      name: 'The Karaoke background control with a scene behind the lyrics.',
    });
    expect(
      picture.querySelector('.karaoke-lyrics__canvas'),
    ).toBeInTheDocument();
    expect(picture.querySelector('[inert]')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
    expect(
      picture.querySelector('.karaoke-workspace__graph-background-toggle'),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(
      screen.queryByRole('button', { name: 'Turn off the scene background' }),
    ).not.toBeInTheDocument();
  });

  it('opens Karaoke by the existing action without silently changing the background', () => {
    writeKaraokeBackground('cover');
    const { onOpenTab } = showKaraokeBackground();
    expect(
      screen.getByText(
        "Choose a look in Styles and scenes on EQ, then press Use the graph's scene or style as background in Karaoke.",
      ),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Open Karaoke' }));
    expect(onOpenTab).toHaveBeenCalledTimes(1);
    expect(onOpenTab).toHaveBeenCalledWith('karaoke');
    expect(readKaraokeBackground()).toBe('cover');
  });
});

it('heads each release it shows as new with its own number, then the rest', () => {
  showTour();
  const headings = Array.from(
    document.querySelectorAll('.feature-tour__rail-heading'),
    (heading) => heading.textContent,
  );
  expect(headings).toEqual(['NEW IN 2.0', 'NEW IN 1.7', 'ALSO IN FLUIDEQ']);
  expect(
    screen.getByRole('heading', { name: 'A new window, in new colours' }),
  ).toBeInTheDocument();
});

it('opens 2.1 on every output keeping its own sound, with 2.0 still new', () => {
  showTour('2.1.0');
  const headings = Array.from(
    document.querySelectorAll('.feature-tour__rail-heading'),
    (heading) => heading.textContent,
  );
  expect(headings).toEqual(['NEW IN 2.1', 'NEW IN 2.0', 'ALSO IN FLUIDEQ']);
  expect(
    screen.getByRole('heading', { name: 'Every output keeps its own sound' }),
  ).toBeInTheDocument();
});

it('names 2.1’s controls by the labels the window gives them', () => {
  const { onOpenTab } = showTour('2.1.0');
  expect(
    screen.getByText(
      'Open EQ and pick an output under Output on the right: whatever you set from then on stays with it. For a second one, switch it on under Second output and press Edit sound.',
    ),
  ).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Open EQ' }));
  expect(onOpenTab).toHaveBeenCalledWith('eq');

  goTo('Every band’s numbers, right on the graph');
  expect(
    screen.getByText(
      'Open EQ, choose View → Everything above the graph (or press Ctrl+W) and move a band: its numbers follow it. EQ mode waits at the top of the panel on the right.',
    ),
  ).toBeInTheDocument();
  expect(
    screen.getByText(
      'EQ mode is the first card of the side panel, with Your EQ and Corrections a tab each. Its button above the graph brings the card into view.',
    ),
  ).toBeInTheDocument();

  goTo('Songs that remember how you like them');
  expect(
    screen.getByText(
      'Open EQ and switch on Remember each song’s sound in Output on the right. Play a song, pick a preset or turn the Tone, then let it finish or skip it.',
    ),
  ).toBeInTheDocument();
  expect(
    screen.getByText(
      'It comes back with a notice that names the song and what it brought, with Undo and Forget this song right there.',
    ),
  ).toBeInTheDocument();
});

it('sends the reader to each ear’s split by the band menu’s own words', () => {
  const { onOpenTab } = showTour('2.1.0');
  goTo('Tune each ear on its own');
  expect(
    screen.getByText(
      'Open EQ, right-click a band on the graph and choose Left + right. The DSP rack’s EQ has the same menu while it applies to Stereo.',
    ),
  ).toBeInTheDocument();
  expect(
    screen.getByText(
      'Both ears joins the two again in their middle, halfway in frequency and gain. Reset band and Clear EQ join them too.',
    ),
  ).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Open EQ' }));
  expect(onOpenTab).toHaveBeenCalledWith('eq');
});

it('shows My curves with the page’s own parts and lands on Headphone corrections', () => {
  const { onOpenTab } = showTour('2.1.0');
  goTo('Your own list of curves, beside OPRA’s');
  expect(
    screen.getByText(
      'Open Headphone corrections under EQ, choose My curves and press Add curve.',
    ),
  ).toBeInTheDocument();
  expect(
    screen.getByText(
      'Apply as curve plays a curve as the headphone correction, with its own strength and switch; Apply as EQ puts its bands in your EQ instead.',
    ),
  ).toBeInTheDocument();
  expect(
    screen.getByText(
      'The Squiglink shortcut in My curves opens the import preview; Save to My curves keeps your curve for later.',
    ),
  ).toBeInTheDocument();
  // The picture is the page's own rows, each drawing its own curve: the
  // list before and the list after a curve is saved from Squiglink.
  const picture = screen.getByRole('img', {
    name: /The Headphone corrections page on My curves/,
  });
  expect(picture).toHaveAttribute('inert');
  const turns = Array.from(picture.querySelectorAll('.my-curves-visual__turn'));
  // Each row draws its own curve, and one of them is playing.
  expect(
    turns.map((turn) => [
      turn.querySelectorAll('.my-curve').length,
      turn.querySelectorAll('.my-curve__line').length,
      turn.querySelectorAll('.my-curve.is-playing').length,
      turn.querySelector('.autoeq-panel__tab-count')?.textContent,
    ]),
  ).toEqual([
    [4, 4, 1, '4'],
    [5, 5, 1, '5'],
  ]);
  // After: the curve just saved is at the head of the list, and playing.
  const after = turns[1].querySelector('.my-curve');
  expect(after).toHaveClass('is-playing');
  expect(after).toHaveTextContent(/^Squiglink curve, /);
  fireEvent.click(
    screen.getByRole('button', { name: 'Open Headphone corrections' }),
  );
  expect(onOpenTab).toHaveBeenCalledWith('presets');
});

it('names the De-esser and the chains that switch it on as the rack does', () => {
  const { onOpenTab } = showTour('2.1.0');
  goTo('A De-esser in the DSP rack');
  expect(
    screen.getByText(
      'Speech, Podcast and Audiobook switch it on. Every filter of the rack can now save profiles of your own.',
    ),
  ).toBeInTheDocument();
  expect(
    screen.getByText(
      'Open DSP and choose De-esser in the list on the left, or pick Podcast. Start from a profile, then raise Sensitivity until each S is caught.',
    ),
  ).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Open DSP' }));
  expect(onOpenTab).toHaveBeenCalledWith('dsp');
});

it('reads each band out as the graph does, a cut with a real minus', () => {
  showTour('2.1.0');
  goTo('Every band’s numbers, right on the graph');
  // The 250 Hz band is a cut, and its label hangs below its point.
  const cut = screen.getByText('250 Hz').closest('.bands-visual__band');
  expect(cut).toHaveClass('is-below');
  expect(cut).toHaveTextContent('250 HzQ 1.2−2.0 dB');
});

it('sends a second output’s sound to the button that changes it', () => {
  showTour('2.1.0');
  goTo('Second-output profiles');
  expect(
    screen.getByText(
      'Choose one of its saved profiles under the device, or press Edit sound beside it to change its sound without switching the main output. The main output keeps its tuning.',
    ),
  ).toBeInTheDocument();
});

it('names the new look’s controls by the labels the window gives them', () => {
  const { onOpenTab } = showTour();
  // Read from the app's own labels, so a renamed slider renames the slide.
  expect(
    screen.getByText(
      'Brightness sits in the menu behind the pulse icon, and beside Transparency under Window colours.',
    ),
  ).toBeInTheDocument();
  expect(
    screen.getByText(
      /open Window colours from the graph’s bar and choose Backdrop\.$/,
    ),
  ).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Open EQ' }));
  expect(onOpenTab).toHaveBeenCalledWith('eq');
});

it('lists every view the look picker has under Analysis, by the picker’s names', () => {
  showTour();
  goTo('A graph that reads sound like a studio');
  expect(
    screen.getByText(
      /^Analyzer, Spectrogram, Third-octave RTA, Waterfall, Oscilloscope and seven more, under Analysis/,
    ),
  ).toBeInTheDocument();
  // The words say "twelve" and "seven more", and the slide's photograph shows
  // the picker listing twelve, so a thirteenth view has to change the words
  // and retake the picture too.
  expect(ANALYSIS_STYLES).toHaveLength(12);
  expect(
    screen.getByRole('img', {
      name: /^The graph’s Analyzer on a playing song/,
    }),
  ).toBeInTheDocument();
});

it('turns the window into the Compact player from its slide, closing the tour as not done', () => {
  const { onClose } = showTour();
  goTo('The whole app in one column');
  fireEvent.click(
    screen.getByRole('button', { name: 'Try the Compact player' }),
  );
  expect(onClose).toHaveBeenCalledWith(false);
  expect(setWindowMode).toHaveBeenCalledWith('player');
});

// One player since 2.1 (Ivan, 2026-10-25), shown twice: over a scene and
// with a standard visualizer, its parts named as the player names them.
it('shows the one player the switch opens, over a scene and over a standard visualizer', () => {
  showTour();
  goTo('The whole app in one column');
  // The Backdrop is named as Window colours names it.
  expect(screen.getByText('With a scene, on Backdrop')).toBeInTheDocument();
  expect(screen.getByText('With a standard look')).toBeInTheDocument();
  expect(
    screen.getByRole('img', { name: /and the Compact player twice:/ }),
  ).toBeInTheDocument();
  expect(
    screen.getByText(/^Sound holds the Bass, Mid and Treble knobs/),
  ).toBeInTheDocument();
  expect(
    screen.getByText(/^Up next and Playlists wait at the foot\./),
  ).toBeInTheDocument();
  // No film: the one it had shows the two players this one replaced.
  expect(screen.queryByRole('button', { name: 'Watch the video' })).toBeNull();
  // The switch it is made with, ringed where the title bar has it.
  expect(
    document.querySelector('.titlebar-corner__switch.is-ringed'),
  ).not.toBeNull();
});

// Drawn by the player's own parts, not photographed (Ivan, 2026-10-26:
// "make help use the app code for UI instead of pictures so it's easy to
// update"): its words are the reader's language and its levels its own
// faders' and knobs', and nothing in it can be reached.
it('draws the player from its own parts, out of reach of the keyboard and of screen readers', () => {
  showTour();
  goTo('The whole app in one column');
  const amps = document.querySelector('.player-pair__amps') as HTMLElement;
  expect(amps).toHaveAttribute('inert');
  expect(amps).toHaveAttribute('aria-hidden', 'true');
  const players = amps.querySelectorAll('.player-picture > .mini-player');
  expect(players).toHaveLength(2);
  // Over a scene on the Backdrop, and with a standard look in its panel.
  expect(players[0]).toHaveClass('is-backdrop');
  expect(players[1]).not.toHaveClass('is-backdrop');
  const scene = within(players[0] as HTMLElement);
  const look = within(players[1] as HTMLElement);
  // The player's own words, as the player reads them out.
  // The sound section's head is the EQ page's tabs, Your EQ then Tone.
  expect(scene.getByText('Your EQ')).toBeInTheDocument();
  expect(scene.getByText('Tone')).toBeInTheDocument();
  expect(scene.getByText('Auto EQ')).toBeInTheDocument();
  expect(scene.getByText('Up next')).toBeInTheDocument();
  expect(scene.getByText('FluidEQ Engine on')).toBeInTheDocument();
  // Its faders, printing their own levels, and its Tone knobs.
  expect(scene.getByText('+3.5')).toBeInTheDocument();
  expect(
    scene.getByRole('slider', { hidden: true, name: '32 Hz' }),
  ).toHaveAttribute('aria-valuenow', '3.5');
  expect(look.getByText('Bass')).toBeInTheDocument();
  expect(look.getByText('Treble')).toBeInTheDocument();
  // The made-up song playing, in both.
  expect(scene.getAllByText('Afterglow Avenue').length).toBeGreaterThan(0);
  expect(look.getAllByText('Afterglow Avenue').length).toBeGreaterThan(0);
});

it('names the new looks on the visualizer engine slide as the picker does', () => {
  const { onOpenTab } = showTour('2.0.0');
  goTo('Every scene on your graphics card');
  expect(
    screen.getByText(
      /^New looks under Scenes, among them Halo, Horizon, Glass towers and LED wall;/,
    ),
  ).toBeInTheDocument();
  // The count is the picker's own, never a number typed into the words.
  expect(
    screen.getByText(
      new RegExp(`^The graph's ${SELECTABLE_GRAPH_STYLES.length} looks now`),
    ),
  ).toBeInTheDocument();
  expect(
    screen.getByText(/turn from night to day with Brightness;/),
  ).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Open EQ' }));
  expect(onOpenTab).toHaveBeenCalledWith('eq');
});

it('sends the reader to the Pointer sparks switch by its own label', () => {
  showTour('2.0.0');
  goTo('Scenes that answer your mouse');
  expect(
    screen.getByText(
      'One switch for every scene: Pointer sparks, in Window colours.',
    ),
  ).toBeInTheDocument();
  expect(
    document.querySelector('.sparks-visual__row.is-ringed'),
  ).toHaveTextContent('Pointer sparks');
});

it('shows the engine’s treble choice where the EQ mode menu has it, with its measurements', () => {
  showTour();
  goTo('Sound exactly as you drew it');
  expect(
    screen.getByText(
      'Open EQ and press EQ mode. Under Treble, choose Precise or Classic, for your EQ and for corrections separately.',
    ),
  ).toBeInTheDocument();
  // The numbers the engine was measured at, in the reader's own decimals.
  expect(screen.getByText('−3.8 dB')).toBeInTheDocument();
  expect(screen.getByText('−26 dBFS')).toBeInTheDocument();
  expect(screen.getByText('−80 dBFS')).toBeInTheDocument();
});

it('draws the Gaming Lab with the music, then with the game in front, and offers its film', () => {
  showTour('2.3.0');
  goTo('Every game, its own sound');
  const picture = screen.getByRole('img', {
    name: /^The Gaming Lab with Counter-Strike 2/,
  });
  // Both turns, from the page's own parts: the music's Try it now, then the
  // game's own sound on, with Unload in its place.
  expect(within(picture).getByText('Try it now')).toBeInTheDocument();
  expect(within(picture).getByText('Unload')).toBeInTheDocument();
  // The game's turn names the preset its sound plays, as its chip names it.
  expect(within(picture).getByText('Competitive')).toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: 'Watch the video' }),
  ).toBeInTheDocument();
});

it('opens the guide from the Help slide', () => {
  const { onClose } = showTour();
  goTo('Ask the guide in your own words');
  fireEvent.click(screen.getByRole('button', { name: 'Open Help' }));
  expect(onClose).toHaveBeenCalledWith(false);
  expect(requestHelpGuide).toHaveBeenCalledTimes(1);
});

it('opens 2.5’s sound on its milestone page: the road, the count, the film and the signing', () => {
  showTour('2.5.0');
  expect(
    screen.getByRole('heading', { name: 'Now signed, and still free!' }),
  ).toBeInTheDocument();
  // The publisher is the developer's own name, the one on the certificate.
  expect(
    screen.getByText(/Windows names the publisher: Ivan Carmenates Garcia/),
  ).toBeVisible();
  expect(screen.getByText(/^FluidEQ began on 2 August 2026/)).toBeVisible();
  expect(screen.getByText(/^Thank you to everyone/)).toBeVisible();
  // The live count, every unit named.
  const count = screen.getByRole('group', {
    name: 'FluidEQ has been live for',
  });
  ['days', 'hours', 'minutes', 'seconds'].forEach((unit) => {
    expect(within(count).getByText(new RegExp(`^${unit}?$`))).toBeVisible();
  });
  // The introduction plays from here, as large as the window.
  fireEvent.click(screen.getByRole('button', { name: 'Watch the video' }));
  expect(
    screen.getByRole('dialog', { name: 'How FluidEQ works, in one video' }),
  ).toBeInTheDocument();
  // Nothing to buy and nowhere to go: no price, no account.
  expect(document.querySelector('.signed-page')?.textContent).not.toMatch(
    /\$|€/,
  );
  expect(screen.queryByRole('button', { name: 'Open account' })).toBeNull();
});

it('lands on the Gaming Lab from its slide', () => {
  const { onOpenTab } = showTour();
  goTo('Every game, its own sound');
  fireEvent.click(screen.getByRole('button', { name: 'Open the Gaming Lab' }));
  expect(onOpenTab).toHaveBeenCalledWith('games');
});

it('quotes the catalogue’s own counts on the presets slide', () => {
  showTour();
  goTo('Presets that sound like the music');
  // Counted from the catalogue, never typed: a number in a sentence is how
  // "nine stages" outlived the tenth.
  expect(
    screen.getByText(/^\d+ chains, \d+ of them music styles/),
  ).toBeInTheDocument();
});

it('counts the graph picker’s own looks on the visualizer and Custom looks slides', () => {
  // Counted here from the picker's list rather than read from the slides'
  // helper, so a helper that counted the wrong thing would fail. The words
  // said 28 until nineteen drawn scenes joined the list.
  const free = SELECTABLE_GRAPH_STYLES.length;
  const drawn = SELECTABLE_GRAPH_STYLES.filter(
    (style) => !isAnalysisStyle(style),
  ).length;
  expect(drawn).toBeLessThan(free);

  showTour('2.0.0');
  goTo('Scenes that move with your music');
  expect(
    screen.getByText(new RegExp(`: ${free} free styles to shape and colour`)),
  ).toBeInTheDocument();

  goTo('Custom looks for the graph');
  expect(
    screen.getByText(new RegExp(`^${drawn} forms, each with its own controls`)),
  ).toBeInTheDocument();
  expect(
    screen.getByText(new RegExp(`Pick one of ${drawn} forms, from LED`)),
  ).toBeInTheDocument();
});
