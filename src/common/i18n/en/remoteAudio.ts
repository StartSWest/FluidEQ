/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License version 3 or later.
*/

const remoteAudio = {
  'remoteAudio.lag.in': 'In lag',
  'remoteAudio.lag.out': 'Out lag',
  'remoteAudio.lag.value': '≈{milliseconds} ms',
  'remoteAudio.lag.hint':
    'Estimated delay in each direction: half the measured network round trip plus the receiving computer’s playback buffer, reported output delay and known EQ/DSP delay. Capture and unreported hardware delays cannot be measured here. — means off, unavailable or awaiting a fresh report. No extra audio buffering is added.',
  'remoteAudio.group.add': 'Add computer',
  'remoteAudio.group.title': 'The whole group',
  'remoteAudio.group.mix': 'Your mix',
  'remoteAudio.group.thisPC': 'This PC',
  'remoteAudio.group.receive': 'Receive',
  'remoteAudio.group.send': 'Send',
  'remoteAudio.group.share': 'Share',
  'remoteAudio.group.smooth': 'Fluid',
  'remoteAudio.group.smoothHint':
    'For music: never cuts out, plays about half a second later',
  'remoteAudio.group.options': 'Options for {name}',
  'remoteAudio.group.count.one': '{count} computer',
  'remoteAudio.group.count.few': '{count} computers',
  'remoteAudio.group.count.many': '{count} computers',
  'remoteAudio.group.count.other': '{count} computers',
  'remoteAudio.group.sourceOff': 'Sharing switched off',
  'remoteAudio.group.offline': 'Offline',
  'remoteAudio.group.unavailable': 'System volume unavailable',
  'remoteAudio.group.mute': 'Mute this PC',
  'remoteAudio.group.unmute': 'Unmute this PC',
  'remoteAudio.group.output': 'Output',
  'remoteAudio.group.hint':
    'Link a computer to join its group. Each computer sends its own sound directly to the others; adjust what you hear in your mix.',
  'tabs.share': 'Share Audio',
  'remoteAudio.title': 'Share audio between your computers',
  'remoteAudio.security': 'Connection properties',
  'remoteAudio.badge.local': 'Private LAN only',
  'remoteAudio.badge.lossless': 'Lossless Float32 PCM transport',
  'remoteAudio.badge.encrypted': 'AES-256-GCM encrypted',
  'remoteAudio.link.thisComputer': 'This computer',
  'remoteAudio.link.thisHint':
    'Paste this code on the other computer, or paste that computer’s code here. Either way works.',
  'remoteAudio.link.or': 'or',
  'remoteAudio.link.otherComputer': 'The other computer’s code',
  'remoteAudio.link.codeLabel': 'Connection code',
  'remoteAudio.link.placeholder': 'Paste FLUIDEQ-LAN-2…',
  'remoteAudio.link.start': 'Link',
  'remoteAudio.link.otherHint':
    'Both computers play each other right away. Switch either direction off later if you only want one.',
  'remoteAudio.link.once':
    'Do it once. Linked computers find each other again after a restart, from either side.',
  'remoteAudio.link.many':
    'The same code links any number of computers, and unlinking one leaves the rest linked.',
  'remoteAudio.rule.echoTitle': 'Both ways, no echo',
  'remoteAudio.rule.echo':
    'Each computer sends only what it plays itself — never the sound it is receiving — so nothing comes back around.',
  'remoteAudio.rule.eqTitle': 'Your EQ where you listen',
  'remoteAudio.rule.eq':
    'Sound leaves untouched. The computer you hear it on applies its EQ, headphone curve and DSP — once.',
  'remoteAudio.rule.steadyTitle': 'Steady, never drifting',
  'remoteAudio.rule.steady':
    'About 30 ms behind and held there: the two clocks are kept in step, so there are no dropouts and no slow drift.',
  'remoteAudio.linked.cardLabel': 'Link with {name}',
  'remoteAudio.linked.bothWays': 'Both ways',
  'remoteAudio.linked.incomingOnly': 'Incoming only',
  'remoteAudio.linked.outgoingOnly': 'Outgoing only',
  'remoteAudio.linked.paused': 'Paused',
  'remoteAudio.linked.lossless': 'Lossless',
  'remoteAudio.linked.unlink': 'Unlink',
  'remoteAudio.linked.reconnect': 'Reconnect',
  'remoteAudio.linked.pause': 'Pause',
  'remoteAudio.linked.resume': 'Resume',
  'remoteAudio.lane.inPaused': 'Paused. Nothing plays here until you resume.',
  'remoteAudio.lane.outPaused': 'Paused. Nothing is sent until you resume.',
  'remoteAudio.lane.volume': 'Volume of {name}’s sound',
  'remoteAudio.lane.pausedThere': '{name} paused the link.',
  'remoteAudio.linked.noEcho':
    'No echo: {name}’s sound is never sent back to it.',
  'remoteAudio.linked.untouched':
    'Leaves untouched both ways — each computer applies its own EQ and DSP.',
  'remoteAudio.lane.from': 'From {name}',
  'remoteAudio.lane.to': 'To {name}',
  'remoteAudio.lane.playsHere': 'Plays here',
  'remoteAudio.lane.yourSound': 'Your sound',
  'remoteAudio.lane.playItHere': 'Play it here',
  'remoteAudio.lane.sendMySound': 'Send my sound',
  'remoteAudio.lane.delay': 'delay',
  'remoteAudio.lane.sent': 'sent',
  'remoteAudio.lane.received': 'received',
  'remoteAudio.lane.milliseconds': '{milliseconds} ms',
  'remoteAudio.lane.megabits': '{megabits} Mb/s',
  'remoteAudio.lane.receiving': 'Receiving',
  'remoteAudio.lane.paused': 'Paused',
  'remoteAudio.lane.inQuiet': 'Nothing playing on {name}',
  'remoteAudio.lane.reconnecting': 'Reconnecting…',
  'remoteAudio.lane.unreachable': '{name} not found on this network',
  'remoteAudio.lane.inOff':
    'Switched off: {name}’s sound doesn’t play on this computer.',
  'remoteAudio.lane.inNotSent': '{name} has “Send my sound” off.',
  'remoteAudio.lane.inOld':
    '{name} needs the latest FluidEQ to send its sound here.',
  'remoteAudio.lane.inOneWay':
    'Playing both ways needs Windows, or the FluidEQ Engine on Linux.',
  'remoteAudio.lane.outQuiet': 'Nothing playing on this computer',
  'remoteAudio.lane.outSounding': 'Sound playing on this computer',
  'remoteAudio.lane.outOff': 'Not sending. {name} doesn’t hear this computer.',
  'remoteAudio.lane.outNotPlayed': '{name} has “Play it here” off.',
  'remoteAudio.lane.outOld':
    '{name} needs the latest FluidEQ to play this computer’s sound.',
  'remoteAudio.lane.outOneWay':
    'Sending both ways needs Windows, or the FluidEQ Engine on Linux.',
  'remoteAudio.lane.outFailed':
    'This computer’s sound could not be captured. Switch “Send my sound” off and on to try again.',
  'remoteAudio.singlePlayer.title': 'One player at a time',
  'remoteAudio.singlePlayer.body':
    'covers linked computers too: starting something on either one pauses what was playing on the other.',
  'remoteAudio.code.copy': 'Copy code',
  'remoteAudio.code.copied': 'Copied',
  'remoteAudio.code.label': 'This computer’s code',
  'remoteAudio.status.preparing': 'Preparing…',
  'remoteAudio.status.noNetwork':
    'Connect this computer to a network to get its code.',
  'remoteAudio.status.playbackBlocked': 'Press Resume to hear audio',
  'remoteAudio.resume': 'Resume audio',
  'remoteAudio.retry': 'Try again',
  'remoteAudio.monitor.networkHealthy': 'Network clear',
  'remoteAudio.monitor.networkQueued': '{milliseconds} ms queued',
  'remoteAudio.note.title': 'Start quietly.',
  'remoteAudio.note.body':
    'Two computers playing at once add up. Lower your volume before the first link.',
  'remoteAudio.error.lan':
    'FluidEQ could not open that local connection. Make sure both computers are on the same private network and FluidEQ is allowed through the firewall.',
  'remoteAudio.error.code':
    'That isn’t a FluidEQ code, or it is this computer’s own. Copy the code from the other computer’s Share Audio page.',
  'remoteAudio.error.capture':
    'FluidEQ could not capture this computer’s system audio. Check the current output device, then try again.',
  'remoteAudio.error.playback':
    'FluidEQ could not start the lossless audio engine. Restart FluidEQ and try again.',
  'remoteAudio.error.connection':
    'The encrypted audio connection stopped. FluidEQ keeps looking for the other computer; it reconnects by itself when that computer is back.',
  'remoteAudio.sound.inSong': 'With its song sound',
  'remoteAudio.sound.inAlbum': 'With its album sound',
  'remoteAudio.sound.outSong': 'Sent with its song sound',
  'remoteAudio.sound.outAlbum': 'Sent with its album sound',
  'remoteAudio.sound.playsHere': 'Plays here',
  'remoteAudio.sound.ownPlays': 'Your own sound plays',
  'remoteAudio.sound.eqOnly': 'EQ only',
  'remoteAudio.sound.inHint':
    'The sound its Auto EQ plays for this song. It plays here only where you keep no sound of your own for the song or its album.',
  'remoteAudio.sound.outHint':
    'The sound your Auto EQ plays for this song goes with it, so a computer without it can play it too.',
} as const;

export default remoteAudio;
