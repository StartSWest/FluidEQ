/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import CoinGlyph from '../plus/CoinGlyph';
import { SceneMarkPaths } from './SceneMark';

/**
 * Glyphs for the actions menu and the panel buttons.
 *
 * One drawing language with the profile and voicing icons: stroked, on a 24
 * unit grid, few enough strokes to survive being drawn at 14px. A menu of
 * five same-length sentences is a wall of text to scan; a glyph gives each row
 * something to recognise before reading it.
 */
const PATHS: Record<string, string> = {
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7M14 10v7',
  // Circular arrow around a dot: restart the thing that is running.
  restart: 'M20 12a8 8 0 1 1-2.3-5.6M20 3v4h-4',
  // The same arrow with a second one closing the loop the other way: not
  // "run it again" but "run it again from nothing", which is what separates a
  // forced rescan from the cheap incremental one it sits beside.
  restartAll:
    'M20 12a8 8 0 0 1-13.7 5.6M20 4v4h-4M4 12a8 8 0 0 1 13.7-5.6M4 20v-4h4',
  // Sliders: the configurator is where the wiring is set.
  configure: 'M5 7h9M17 7h2M5 12h2M10 12h9M5 17h11M19 17h0M14 4.5v5M7 9.5v5',
  // Cog, drawn as an octagon rather than a toothed wheel — teeth vanish at
  // this size and leave a grey blob.
  settings:
    'M9.5 3.8h5l.7 2.1 2 1.2 2.2-.4 2.1 3.6M12 9.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6',
  // A band's bell with its handle at the peak: how the EQ's bands are shaped
  // and applied, which is what EQ mode sets (Ivan, 2026-11-28: "find a nice
  // icon"). It wore `settings`, a broken cog nobody could read at 14px.
  eqMode:
    'M2.5 18.5c3.6 0 5.3-6.6 7.7-9.2M13.8 9.3c2.4 2.6 4.1 9.2 7.7 9.2M14.3 7.6a2.3 2.3 0 1 1-4.6 0 2.3 2.3 0 0 1 4.6 0',
  // Arrow coming up out of a tray: bring a file in.
  import:
    'M12 15V5m0 0L8.5 8.5M12 5l3.5 3.5M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3',
  // The same tray with the arrow going down into it: fetch the installer.
  // Shorter than `import`'s, so the two read as opposite directions rather
  // than as one glyph drawn twice.
  download:
    'M12 4v9m0 0l-3.5-3.5M12 13l3.5-3.5M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3',
  // An open-ended spanner: put something right. A ring with the jaw cut out
  // of its upper right and a round-ended handle to the lower left.
  wrench:
    'M17.44 4.44L15.29 6.59l2.12 2.12 2.15-2.15A4.5 4.5 0 0 1 13.66 12.61L7.13 19.13A1.6 1.6 0 0 1 4.87 16.87L11.4 10.35A4.5 4.5 0 0 1 17.44 4.44z',
  // An eye struck through: the window out of sight, and what plays then.
  away: 'M3 12s3.3-6 9-6 9 6 9 6-3.3 6-9 6-9-6-9-6zM14.6 12a2.6 2.6 0 1 1-5.2 0 2.6 2.6 0 0 1 5.2 0zM4.5 19.5l15-15',
  // A chip with its pins: what the computer is spending on the app.
  chip: 'M8 7h8a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1zM10 4v3M14 4v3M10 17v3M14 17v3M4 10h3M4 14h3M17 10h3M17 14h3',
  // A keyboard, its keys as dots over the space bar: the list of keys.
  keyboard:
    'M4.9 6h14.2a2.4 2.4 0 0 1 2.4 2.4v7.2a2.4 2.4 0 0 1-2.4 2.4H4.9a2.4 2.4 0 0 1-2.4-2.4V8.4A2.4 2.4 0 0 1 4.9 6zM6 9.6h.01M9 9.6h.01M12 9.6h.01M15 9.6h.01M18 9.6h.01M6 12h.01M9 12h.01M12 12h.01M15 12h.01M18 12h.01M8.5 14.8h7',
  // An open book: the user guide. The Help menu drew the circled i on five of
  // its six rows, which left nothing to recognise any of them by.
  guide:
    'M12 7c-2-1.5-5-2-8-1.5V18c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5.5c-3-.5-6 0-8 1.5zM12 7v12.5',
  // A page with its lines: the release notes, every change written down.
  notes: 'M6 3.5h8l4 4V20H6V3.5zM14 3.5v4h4M9 11.5h6M9 15h6M9 8h2.5',
  // A wrapped present: what is new in this version.
  gift: 'M4.5 9.5h15V13h-15zM6 13h12v7H6zM12 9.5V20M12 9.5C11 7 7.5 6 7.5 8c0 1.5 3 1.5 4.5 1.5zM12 9.5c1-2.5 4.5-3.5 4.5-1.5 0 1.5-3 1.5-4.5 1.5z',
  // A flag on its pole: raise a problem with us.
  flag: 'M6 20.5V4M6 4.5h10.5l-2.2 3.75L16.5 12H6',
  // Speaker with one wave: an impulse response is still just sound.
  waveform: 'M4 9v6h3l4 3.5V5.5L7 9H4M15.5 9.5a4 4 0 0 1 0 5',
  // Heart.
  support: 'M12 20s-7-4.4-7-9a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 4.6-7 9-7 9z',
  // Two overlapping waves: something else is shaping the sound.
  convolution: 'M3 14c3 0 3-6 6-6s3 6 6 6 3-6 6-6',
  // Headphones: a band over two cups. Reads at 13px where a detailed pair
  // would not.
  model:
    'M5 14v-2a7 7 0 0 1 14 0v2M5 13h1.6a1 1 0 0 1 1 1v3.5a1 1 0 0 1-1 1H5.6A1.6 1.6 0 0 1 4 16.9v-2.3a1.6 1.6 0 0 1 1-1.6zM19 13h-1.6a1 1 0 0 0-1 1v3.5a1 1 0 0 0 1 1h1a1.6 1.6 0 0 0 1.6-1.6v-2.3a1.6 1.6 0 0 0-1-1.6z',
  // Sparkle: the one control here that decides something for you.
  smart:
    'M12 4l1.6 4.4L18 10l-4.4 1.6L12 16l-1.6-4.4L6 10l4.4-1.6L12 4zM18.5 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7.7-1.8z',
  // Anticlockwise arrow: put the bands back where they started.
  reset: 'M5 11a7 7 0 1 1 2 5M5 6v5h5',
  // The IEC power mark — a ring broken at the top with a stroke through the
  // gap. Deliberately the standard one rather than something invented: it is
  // the single glyph everybody already reads as "in or out", which is what a
  // band being switched off means here.
  power: 'M12 4v7M17.2 7.3a7 7 0 1 1-10.4 0',
  // The listener and the speakers round them: all of them, and the front two.
  surround:
    'M12 9.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6zM4 4h3.4v3.4H4zM16.6 4H20v3.4h-3.4zM4 16.6h3.4V20H4zM16.6 16.6H20V20h-3.4z',
  frontPair:
    'M12 11.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6zM4 5h3.4v3.4H4zM16.6 5H20v3.4h-3.4z',
  // Plus in a circle.
  plus: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8.5v7M8.5 12h7',
  // Four rails of different heights: a band layout in miniature.
  layout: 'M6 6v12M10 9v9M14 5v13M18 8v10',
  // A gamepad, the Gaming Lab's: the same pad the game rows fall back to.
  gamepad:
    'M8 7.5h8a5 5 0 0 1 5 5v1a3.6 3.6 0 0 1-6.3 2.4l-.7-.8h-4l-.7.8A3.6 3.6 0 0 1 3 13.5v-1a5 5 0 0 1 5-5zM7.4 11.4v2.4M6.2 12.6h2.4M15.8 11.6h.01M18 13.4h.01',
  // Circled i.
  info: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 11v5M12 8h0',
  // Clock face, hands short of noon: a file found but not yet read, distinct
  // from the circled-i `info` glyph so "still being read" never looks like
  // "something went wrong reading it".
  pending: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 7.5V12l3 2',
  // A ball with two fading echoes trailing it: the window's motion. Spans
  // 2.5-21.5 so it weighs the same as the theme and globe rows around it.
  motion:
    'M15.5 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM9 6.8a6 6 0 0 0 0 10.4M5.5 6.8a6 6 0 0 0 0 10.4',
  // A circle half filled: light and dark in one glyph. The theme row.
  theme: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 4v16a8 8 0 0 0 0-16z',
  // A globe: meridians and one parallel. Enough at 16px to read as 'world'.
  language:
    'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM4 12h16M12 4c2.2 2.2 3.3 5 3.3 8s-1.1 5.8-3.3 8c-2.2-2.2-3.3-5-3.3-8s1.1-5.8 3.3-8z',
  // X in a circle: take it off.
  clear: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM9.5 9.5l5 5M14.5 9.5l-5 5',
  // Arrow leaving a small window: visit the source in the browser.
  external:
    'M14 4h6v6M20 4l-9 9M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5',
  // A response curve over two axes: preview an imported correction.
  graph: 'M4 19V5M4 19h16M7 15l3-4 3 2 5-7',
  folder:
    'M3.5 7.5h6l2-2h3l2 2h4v10.5a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 18V7.5z',
  folderTree:
    'M3.5 5.5h5l1.8 2H20v9H9.5M6 7.5v11M6 12h3.5M6 18.5h3.5M11.5 10h7v4h-7zM11.5 16.5h7v4h-7z',
  // A sight on its mark: go to where something is (the Library's folder of
  // the song playing), as a map's "show where I am" draws it.
  locate:
    'M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M18.5 12a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0zM13.5 12a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0z',
  filePlus: 'M6 3.5h8l4 4V20H6V3.5zM14 3.5v4h4M12 11v6M9 14h6',
  menu: 'M5 7h14M5 12h14M5 17h14',
  microphone:
    'M12 15a4 4 0 0 0 4-4V6a4 4 0 0 0-8 0v5a4 4 0 0 0 4 4zM5 11a7 7 0 0 0 14 0M12 18v3M9 21h6',
  // Compact microphone plus adjustment rails: specifically mic settings,
  // rather than the generic application settings cog.
  microphoneSettings:
    'M9.5 14a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v5a3 3 0 0 0 3 3zM4.5 11a5 5 0 0 0 8.5 3.6M9.5 16v4M7 20h5M17 5v3M17 11v7M14.5 8h5M20.5 5v7M20.5 15v3M18 12h5',
  previous: 'M15.5 6L9 12l6.5 6M7 6v12',
  next: 'M8.5 6L15 12l-6.5 6M17 6v12',
  // A five-pointed star: the favourite mark, and the one glyph here that is
  // also drawn filled — see `.library-list__badge--favorite`, which fills it
  // so a favourited row can be picked out of a hundred at a glance rather
  // than compared stroke by stroke against its neighbours.
  star: 'M12 4l2.3 4.7 5.2.8-3.75 3.65.9 5.15L12 15.9l-4.65 2.4.9-5.15L4.5 9.5l5.2-.8L12 4z',
  // A four-pointed sparkle and a small one beside it: something new. The
  // look picker's New and updated wore the star until Favorites took it, so
  // the star means one thing only (Ivan, 2026-12-07).
  sparkle:
    'M11 4c.6 4 2.9 6.4 7 7-4.1.6-6.4 3-7 7-.6-4-2.9-6.4-7-7 4.1-.6 6.4-3 7-7zM18.5 15c.2 1.4 1.1 2.3 2.5 2.5-1.4.2-2.3 1.1-2.5 2.5-.2-1.4-1.1-2.3-2.5-2.5 1.4-.2 2.3-1.1 2.5-2.5z',
  // Rails with a note hanging off the end: a named run of songs, distinct
  // from the plain `menu` rails which mean "more actions".
  playlist:
    'M4 6h11M4 11h11M4 16h7M20.5 16.5a2 2 0 1 1-4 0 2 2 0 0 1 4 0M20.5 16.5V7',
  // The same rails with a plus: put this song into one of them.
  playlistAdd: 'M4 6h12M4 11h12M4 16h6M16 18.5h6M19 15.5v6',
  // Rails with a play head at the end: not "file it somewhere" but "play it
  // after this one". Deliberately not `playlistAdd` — a playlist and the
  // queue are different places, and one glyph for both would say they are
  // the same, which is exactly the confusion these two menu entries sit next
  // to each other risking.
  queueAdd: 'M4 7h9M4 12h9M4 17h6M16 8.5l5 3.5-5 3.5V8.5z',
  // Chevron pointing back: the menu's second page returning to its first.
  back: 'M14.5 6L8.5 12l6 6',
  // `back` turned round: an answer that moves on (Room fit's pairs). Not
  // `next`, whose bar makes it a transport's skip.
  forward: 'M9.5 6l6 6-6 6',
  play: 'M9 6l8 6-8 6V6z',
  // Play at a size a loud button carries it: the triangle filling its grid,
  // its corners rounded. `play` above is a transport's, drawn small and
  // sharp; at 13px in the record's Play it read as a speck (Ivan, 2026-11-15:
  // "that icon is too small and ugly"). Drawn to be filled, not stroked.
  playSolid:
    'M7.5 5.2v13.6a1.2 1.2 0 0 0 1.8 1l11-6.8a1.2 1.2 0 0 0 0-2l-11-6.8a1.2 1.2 0 0 0-1.8 1z',
  // Two crossing paths with their arrowheads: play in another order. The set
  // had none; the Surprise draw's own glyph carries a spark and is its own.
  shuffle:
    'M4 7h3c2 0 3 1 4.3 3l1.4 2c1.3 2 2.3 3 4.3 3h3M4 17h3c2 0 3-1 4-2.5M13.7 9.5C15 7.8 16 7 18 7h2M17.5 4.5L20 7l-2.5 2.5M17.5 12.5L20 15l-2.5 2.5',
  pause: 'M9 6v12M15 6v12',
  stop: 'M6 6h12v12H6V6z',
  volume: 'M5 10v4h3l4 3V7l-4 3H5M15 9a4 4 0 0 1 0 6',
  // The library's shelves, each drawn as the thing it lists rather than as a
  // generic list glyph: a record, a person, a note, a screen. Folders and
  // playlists already had theirs above.
  album:
    'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 10.4a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2z',
  artist: 'M12 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM5.5 19.5a6.5 6.5 0 0 1 13 0',
  // The forum: a bubble with a second behind it, GitHub's own picture for
  // Discussions. The back one is only its right and lower edges, set clear of
  // the front one — a full overlapping pair reads as a blot at 13px.
  forum:
    'M4.5 4h10a1 1 0 0 1 1 1v6.5a1 1 0 0 1-1 1H9l-3.5 3v-3h-1a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM18.5 8h1a1 1 0 0 1 1 1v6.5a1 1 0 0 1-1 1h-1v3l-3.5-3H11',
  // A luggage tag with its eyelet: what a genre actually is — a label stuck
  // on the record by whoever tagged it, not a property of the music. The
  // other shelf glyphs draw the thing they list; this one draws the tag,
  // because there is nothing a genre looks like.
  genre:
    'M4 11.5V5.5A1.5 1.5 0 0 1 5.5 4h6l8.5 8.5-7.5 7.5L4 11.5zM8.4 7.9a.9.9 0 1 1-1.8 0 .9.9 0 0 1 1.8 0',
  song: 'M9 16.5V5.5l9-2v11M9 16.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM18 14.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z',
  video: 'M3.5 6.5h17v11h-17zM10 9.75l4.5 2.25L10 14.25z',
  // The video's frame with two caption lines across its foot: a video's
  // Subtitles tab, where a song's has the microphone.
  subtitles:
    'M3.5 5.5h17v13h-17zM7 12.5h3M12.5 12.5h4.5M7 15.5h6M15.5 15.5h1.5',
  // The library's three shelves, for when the tab is too narrow to name them.
  // Rows with a leading mark for the table, four panes for the grid, and a
  // sleeve standing between two turned neighbours for cover flow — which is
  // the one thing that view looks like and nothing else does.
  viewList: 'M4 7h2M9 7h11M4 12h2M9 12h11M4 17h2M9 17h11',
  viewGrid: 'M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z',
  viewCoverFlow: 'M9.5 6.5h5v11h-5zM6.5 8.5v7M17.5 8.5v7',
  // The dialogs' own glyphs (2026-09-27): each dialog's rail shows the one its
  // subject is recognised by, drawn in the same language as the rows above.
  // A shield with a tick: terms, warranty, anything agreed to.
  shield:
    'M12 3.5l7 2.8V12c0 4.3-2.9 7.3-7 8.5-4.1-1.2-7-4.2-7-8.5V6.3l7-2.8zM9 12l2 2 4-4',
  // A disk with its label and shutter: keep this as a named thing.
  save: 'M5 4.5h11l3 3V19a.5.5 0 0 1-.5.5h-13A.5.5 0 0 1 5 19V4.5zM8 4.5v4.5h7V4.5M8 19.5v-6h8v6',
  // The same disk with a curve where its label goes: keep an EQ (the bands
  // toolbar's Save EQ), told apart from the song's plain Save beside Auto EQ
  // when the row is down to glyphs.
  saveEq:
    'M5 4.5h11l3 3V19a.5.5 0 0 1-.5.5h-13A.5.5 0 0 1 5 19V4.5zM8 4.5v4.5h7V4.5M7.5 16c1.5-3 3-3 4.5 0s3 3 4.5 0',
  // The folder with the same curve in it: open a saved EQ (the name of the
  // one on, beside the disk), told apart from the disk when the row is down
  // to glyphs.
  openEq:
    'M3.5 7.5h6l2-2h3l2 2h4v10.5a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 18V7.5zM7.5 14.5c1.5-3 3-3 4.5 0s3 3 4.5 0',
  // A screen on its stand: the desktop.
  monitor: 'M3.5 5h17v11h-17zM9 20h6M12 16v4',
  // An arrow coming in from the right: sound arriving from another computer.
  arrowIn: 'M19 12H5M11 6l-6 6 6 6',
  // An arrow leaving to the right: this computer's sound going out.
  arrowOut: 'M5 12h14M13 6l6 6-6 6',
  // Two arrows passing each other: both ways, and nothing sent back.
  bothWays: 'M7 8h11l-3-3M17 16H6l3 3',
  // Four bars of different heights: an equalizer, the sound being shaped.
  eqBars: 'M5 18V9M10 18v-7M15 18V5M20 18v-9',
  // A clock face: held steady in time.
  steady: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v4l3 2',
  // A camera body with its lens: frame a photo.
  camera:
    'M4 8h3.5l1.5-2.5h6L16.5 8H20v10.5H4zM12 10.5a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  // An arrow rising out of a tray: send it up, publish it.
  upload:
    'M12 15V5m0 0L8.5 8.5M12 5l3.5 3.5M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3',
  // A door with an arrow leaving it: sign out.
  logout: 'M10 4.5H6a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h4M14.5 8l4 4-4 4M18.5 12H9',
  // A triangle with a bar and a dot: something is wrong.
  alert: 'M12 4.5l8.5 15h-17L12 4.5zM12 10v4.5M12 17h0',
  // A frame with a hill and a sun: a picture.
  image: 'M4 5h16v14H4zM4 16l4.5-4.5 3.5 3.5 2.5-2.5L20 17.5M15.5 8.5h0',
  // A lit bulb: an idea offered, never a problem to fix.
  idea: 'M9.5 17.5h5M10.5 20.5h3M12 3.5a5.75 5.75 0 0 0-3.4 10.4c.6.45.9 1.05.9 1.75v.35h5v-.35c0-.7.3-1.3.9-1.75A5.75 5.75 0 0 0 12 3.5z',
  // A tick: done, agreed.
  check: 'M5 12.5l4.5 4.5L19 7.5',
  // A padlock: held until something is done.
  lock: 'M6.5 10.5h11v9h-11zM8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5',
  // A pencil: change what this is called.
  pencil: 'M15.5 5l3.5 3.5L9 18.5l-4 1 1-4L15.5 5zM13.5 7l3.5 3.5',
  // Two sheets, one over the other: a second copy of this thing.
  duplicate: 'M9 9h10.5v10.5H9zM15 9V4.5H4.5V15H9',
  // A clipboard with lines on it: the text, ready to paste elsewhere.
  copyText:
    'M8.5 5H6.5a1 1 0 0 0-1 1v13.5a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-2M9 3.5h6V7H9zM9 11.5h6M9 15h4',
  // A pushpin: kept on screen, beside what it is about.
  pin: 'M8 3.5h8M9.5 3.5V10L6 13.5h12L14.5 10V3.5M12 13.5V21',
  // The pin struck through: release the panel kept on screen.
  pinOff: 'M8 3.5h8M9.5 3.5V10L6 13.5h12L14.5 10V3.5M12 13.5V21M4 4l16 16',
  // A bell: a count that asks for attention.
  bell: 'M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.5H5l1.5-1.5zM10 20.5h4',
  // The bell struck through: that count switched off.
  bellOff:
    'M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.5H5l1.5-1.5zM10 20.5h4M4 4l16 16',
  // Two ticks: everything read.
  checkAll: 'M2.5 12.5l4.5 4.5 9.5-9.5M11 17l9.5-9.5',
  // One node linked to two: pass it on. The game's share button's glyph,
  // drawn as rings so it stands at this table's stroke weight.
  // Plus's mark, the pass with the plus on it (`plus/PlusMark.tsx`), on
  // this table's 24 grid: its 16-unit drawing scaled by one and a half. The
  // Plus tab wears it (Ivan, 2026-12-13: "put the cross that we use on the
  // side, the nice cross logo that we use for plus").
  plusPass:
    'M3.75 7.8a1.35 1.35 0 0 1 1.35-1.35h13.8a1.35 1.35 0 0 1 1.35 1.35v1.8a2.4 2.4 0 0 0 0 4.8v1.8a1.35 1.35 0 0 1-1.35 1.35H5.1a1.35 1.35 0 0 1-1.35-1.35V14.4a2.4 2.4 0 0 0 0-4.8zM12 9.75v4.5M9.75 12h4.5',
  share:
    'M18 2.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM6 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM18 16.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM8.2 10.8l7.6-4.1M8.2 13.2l7.6 4.1',
};

/**
 * 'scene' is the scene mark (`SceneMark.tsx`), drawn on its own 20-unit grid
 * at its own 1.5 stroke - the same weight as these, scaled - from the one
 * source the Gallery row draws it from. The Scenes tab wore a sparkle here
 * while the row under it wore the mark (Ivan, 2026-11-13: "put the graph
 * one, the same as in the gallery").
 */
export type MenuIconName = keyof typeof PATHS | 'scene';

interface IMenuIconProps {
  name: MenuIconName;
  className?: string;
}

export default function MenuIcon({
  name,
  className = 'menu-icon',
}: IMenuIconProps) {
  // A credit is the 3D coin everywhere it appears, a returned credit's
  // notice included (Ivan, 2026-11-13).
  if (name === 'credit') {
    return <CoinGlyph className={className} />;
  }
  if (name === 'scene') {
    return (
      <svg
        className={className}
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        <SceneMarkPaths />
      </svg>
    );
  }
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
