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

/** The Look Designer, the support panel, the creature and its game. */
const look = {
  'look.textureStyle': 'Texture',
  'look.texture.none': 'Plain',
  'look.texture.hatch': 'Hatch',
  'look.texture.crosshatch': 'Cross-hatch',
  'look.texture.rules': 'Rules',
  'look.texture.pinstripe': 'Pinstripe',
  'look.texture.dots': 'Dots',
  'look.texture.grid': 'Grid',
  'look.texture.weave': 'Weave',
  'look.texture.scales': 'Scales',
  'look.texture.chevron': 'Chevron',
  'look.texture.static': 'Grain',
  'look.texture.bricks': 'Bricks',
  'look.texture.honeycomb': 'Honeycomb',
  'look.texture.waves': 'Waves',
  'look.texture.speakers': 'Speakers',
  'look.texture.image': 'Picture',
  'look.texture.replace': 'Change picture',
  'look.texture.fit': 'Fit',
  'look.texture.fit.cover': 'Whole picture',
  'look.texture.fit.tile': 'Tiled',
  'look.texture.tileSize': 'Tile size',
  'look.texture.motion': 'Moves with the music',
  'look.texture.motionHint':
    'Drifts a little, faster as the music builds and on each beat. Still while motion is reduced.',
  'look.texture.tooBig':
    'That picture is too large to keep. Try a smaller one.',
  'look.texture.unreadable': 'That file could not be read as a picture.',
  'look.channels': 'Channels',
  'look.channels.joined': 'Joined',
  'look.channels.split': 'Left & right',
  'look.fineDetail': 'Fine detail',
  'look.fineDetailHint':
    'Every note and overtone on its own, with the loudest ones named.',
  'look.edit': 'Edit look',
  'look.close': 'Close the look designer',
  'look.closeHint': 'Close without saving (Esc)',
  'look.pickForm': 'Pick the form with the picker above, or press Space.',
  'look.colourBy': 'Colour by',
  'look.palette.cycle': 'Colouring',
  'look.palette.needsSecond':
    'Choose a second colour under Tint in the menu to colour the look by frequency, level or heat',
  'look.palette.flat': 'Flat',
  'look.palette.flatHint': 'One colour for the whole figure',
  'look.palette.frequency': 'Frequency',
  'look.palette.frequencyHint':
    'Colour runs across the axis and shows where a bar sits in the range.',
  'look.palette.level': 'Level',
  'look.palette.levelHint':
    'Colour runs up the axis and shows how loud a bar is.',
  'look.palette.heat': 'Heat',
  'look.palette.heatHint':
    'Colour follows how loud it is, from the first colour to the last.',
  'look.palette.auto': 'Auto',
  'look.palette.autoHint':
    'Each form in its own colouring — a road lit by loudness, bars by position.',
  'look.colours': 'Colours',
  'look.coloursFollowWindow':
    "Following the window's colours. Change one to make them this look's own.",
  'look.colourValue': 'Colour {number}: {colour}',
  'look.removeColour': 'Remove colour {number}',
  'look.custom': 'Custom',
  'look.customColour': 'Any other colour',
  'look.gradients': 'Gradients',
  'look.windowColours': "Window's colours",
  'look.gradientHint': 'Click the bar to add a colour. Drag one to move it.',
  'look.gradientFull': 'A gradient holds up to {count} colours.',
  'look.axis.bass': 'Bass',
  'look.axis.treble': 'Treble',
  'look.axis.quiet': 'Quiet',
  'look.axis.loud': 'Loud',
  'look.pieces': 'Pieces',
  'look.gap': 'Gap',
  'look.attack': 'Attack',
  'look.release': 'Release',
  'look.releaseHint': 'How long a peak hangs before it falls away',
  'look.drawnAs': 'Drawn as',
  'look.filled': 'Filled',
  'look.stroked': 'Stroked',
  'look.fill': 'Fill',
  'look.weight': 'Weight',
  'look.glow': 'Glow',
  'look.off': 'Off',
  'look.glowHint': 'How hard the figure swells and brightens on a beat.',
  'look.rainbowBorder': 'Colourful border',
  'look.rainbowBorderHint':
    'Rings the graph in a colour that travels through the window’s colours.',
  'look.borderWeight': 'Border weight',
  'look.litPeaks': 'Lit peaks',
  'look.cut': 'Body',
  'look.cut.none': 'Whole',
  'look.cut.segments': 'Segments',
  'look.cut.pixels': 'Pixels',
  'look.cut.lamps': 'Lamps',
  'look.cut.strata': 'Strata',
  'look.cutSize': 'Cell size',
  'look.finish': 'Light',
  'look.finish.flat': 'Flat',
  'look.finish.glass': 'Glass',
  'look.finish.satin': 'Satin',
  'look.finish.sheen': 'Sheen',
  'look.pulse': 'Beat pulse',
  'look.pulseHint':
    'How much the figure flares in its own colours on each beat.',
  'look.particles': 'Particles',
  'look.particles.none': 'None',
  'look.particles.sparks': 'Sparks',
  'look.particles.motes': 'Motes',
  'look.particles.flakes': 'Flakes',
  'look.particleAmount': 'Amount',
  'look.name': 'Name',
  'look.resetAll': 'Reset every setting',
  'look.resetAllHint': 'Put every setting back to how this form ships',
  'look.export': 'Export this look to a file',
  'look.exportHint': 'Write this look to a file you can share',
  'look.import': 'Import a look from a file',
  'look.delete': 'Delete this look',
  'look.save': 'Save',
  'look.saveHint': 'Keep these changes on this look',
  'look.saveCopy': 'Save as copy',
  'look.saveCopyHint': 'Keep these changes as a look of your own',
  'look.copyName': 'Name for a copy',
  'look.restore': 'Restore original',
  'look.restoreHint': 'Put this style back exactly as FluidEQ ships it',
  'look.full': 'The list is full — delete a look to make room',
  'look.error.emptyFile': 'No looks were found in that file.',
  'look.error.readFile': 'FluidEQ could not read that look file.',
  // The output meter's looks and its off state, printed on the meter in
  // small capitals and read out with it.
  'look.meter.bar': 'Bar',
  'look.meter.segments': 'Segments',
  'look.meter.leds': 'LEDs',
  'look.meter.fluid': 'Fluid',
  'look.meter.mercury': 'Mercury',
  'look.meter.needle': 'Needle',
  'look.meter.pulse': 'Pulse',
  'look.meter.stack': 'Stack',
  'look.meter.flow': 'Flow',
  'look.meter.center': 'Centre',
  'look.meter.off': 'Off',
  'share.save': 'Save card',
  'share.copyCard': 'Copy card',
  'share.post.x':
    '{name} is a free, open-source system-wide equaliser for Windows, macOS and Linux. Tune an output once and every app follows, with headphone correction and voicing curves.',
  'share.post.linkedin':
    '{name} is a free, open-source system-wide equaliser for Windows, macOS and Linux. Every setting belongs to the output it was made on, so the right tuning follows the right device with nothing to switch by hand: a published measurement for your exact headphones, curated voicing curves, and an Auto EQ that remembers the sound you gave each song, all drawn over the live response.',
  'share.post.facebook':
    'If your headphones sound wrong in half the apps you use, this fixes it once. {name} is a free, open-source system-wide equaliser for Windows, macOS and Linux. Tune each output once, with a correction for your exact headphone model, voicing curves and an Auto EQ that remembers each song’s sound, and it follows that device around by itself.',
  'share.post.copy':
    '{name} is a free, open-source system-wide equaliser for Windows, macOS and Linux. Tune each output once, with headphone correction, voicing curves and an Auto EQ that remembers each song’s sound, and the right tuning follows the right device by itself.',
  'share.cardCopied': 'Copied — paste it in',
  'share.copyText': 'Copy text',
  'share.copied': 'Copied',
  'share.linkOnly': 'Shares the link only — paste the text yourself',
  'support.close': 'Close',
  'support.coffee': 'Buy me a coffee',
  'support.github': 'Sponsor on GitHub',
  'support.coffee.hint':
    'A one-off tip, no account needed. Click to open it in your browser, or scan the code with your phone.',
  'support.pet.title': 'Support the work',
  'support.pet.thanks': 'Thank you for supporting FluidEQ',
  'support.qr.coffee': 'QR code for the Buy me a coffee page',
} as const;

export default look;
