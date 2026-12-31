/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * What a video and a Karaoke song do when the window is put away
 * (`common/outOfSight.ts`): the main menu's "Out of sight" and the question on
 * the desktop. `{name}` is the tab's own name, `{mb}` the megabytes main fills
 * in, `{product}` the app's.
 */
const outOfSight = {
  'outOfSight.menu': 'Out of sight',
  'outOfSight.title': 'When {product} is out of sight',
  'outOfSight.system.name': 'System sound and the Library',
  'outOfSight.system.why':
    'The whole EQ, every curve and the DSP rack, exactly as with the window open.',
  'outOfSight.always': 'Always playing',
  'outOfSight.video.why': 'A video needs the window.',
  'outOfSight.karaoke.why': 'Lyrics and pitch need the window.',
  'outOfSight.ask': 'Ask me',
  'outOfSight.keep': 'Keep playing',
  'outOfSight.free': 'Stop and free memory',
  'outOfSight.foot':
    'Minimised or in the tray, {product} gives its window’s memory back and has it again when you open it.',
  'outOfSight.card.what': '{name} · {product} is out of sight',
  'outOfSight.card.video.title': 'The video keeps playing',
  'outOfSight.card.video.detail':
    'A video needs {product}’s window, so the window stays in memory: {mb} MB. Stop the video to free it. It will be where you left it.',
  'outOfSight.card.karaoke.title': 'The song keeps playing',
  'outOfSight.card.karaoke.detail':
    'The lyrics and your pitch need {product}’s window, so the window stays in memory: {mb} MB. Stop the song to free it. It will be where you left it.',
  'outOfSight.card.free': 'Stop and free {mb} MB',
  'outOfSight.card.always': 'Don’t ask me again',
  'outOfSight.card.foot': 'Change it any time in the menu, under Out of sight.',
};

export default outOfSight;
