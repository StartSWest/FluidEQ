const wallpaper = {
  'wallpaper.action': 'Set as desktop background',
  'wallpaper.scene.onDesktop': 'On your desktop',
  'wallpaper.scene.another': 'Set on another monitor',
  'wallpaper.title': 'Desktop background',
  'wallpaper.description':
    'Keep this scene behind your desktop icons, moving with your music or calmly on its own.',
  'wallpaper.manage.description':
    'What each monitor shows behind your desktop icons.',
  'wallpaper.manage.empty':
    'Every monitor is showing its ordinary Windows background.',
  'wallpaper.monitors': 'Monitors',
  'wallpaper.monitors.hint':
    'Pick where it plays. Each monitor can show a scene of its own.',
  'wallpaper.monitors.all': 'All monitors',
  'wallpaper.monitor.name': 'Monitor {number}',
  'wallpaper.monitor.primary': 'Primary',
  'wallpaper.monitor.size': '{width} × {height}',
  'wallpaper.monitor.ordinary': 'Windows background',
  'wallpaper.monitor.disconnected': 'Disconnected monitor',
  'wallpaper.visualizer.unknown': 'Scene',
  'wallpaper.pauseOnBattery': 'Pause on battery power',
  'wallpaper.pauseOnBattery.hint':
    'Saves power when this computer is unplugged.',
  'wallpaper.frameRate': 'Frame rate',
  'wallpaper.frameRate.hint':
    'How often your desktop scenes are drawn. 30 is smooth and light on your PC.',
  'wallpaper.frameRate.thirty': '30 fps',
  'wallpaper.frameRate.sixty': '60 fps',
  'wallpaper.frameRate.display': 'Display',
  'wallpaper.frameRate.thirty.hint': 'Smooth, and light on your PC',
  'wallpaper.frameRate.sixty.hint': 'Smoother, for twice the work',
  'wallpaper.frameRate.display.hint':
    'Every frame your monitor shows; 60 on battery',
  'wallpaper.motion': 'Motion',
  'wallpaper.motion.music': 'With the music',
  'wallpaper.motion.music.hint': 'Moves to whatever is playing.',
  'wallpaper.motion.calm': 'Calm',
  'wallpaper.motion.calm.hint':
    'A slow, quiet animation that ignores the music.',
  'wallpaper.follow': 'Follow graph',
  'wallpaper.follow.hint':
    'Shows the scene the graph is showing and changes with it, whether you pick it or automatic switching does. While the graph shows a style instead, this screen keeps the last scene.',
  'wallpaper.follow.choice':
    'The chosen monitors change with the graph’s scene, whether you pick it or automatic switching does, and keep the last one while the graph shows a style.',
  'wallpaper.daylight': 'Time of day',
  'wallpaper.daylight.hint':
    'For a monitor that doesn’t follow the graph: a time of day you set, the app’s Brightness, or the computer’s clock.',
  'wallpaper.daylight.following':
    'This monitor follows the graph, so it takes the graph’s time of day.',
  'wallpaper.interactive': 'Interactive',
  'wallpaper.interactive.hint':
    'Answers your mouse on the empty desktop, as on the graph.',
  'wallpaper.cancel': 'Cancel',
  'wallpaper.done': 'Done',
  'wallpaper.start': 'Set background',
  'wallpaper.start.many': 'Set on {count} monitors',
  'wallpaper.retry': 'Try again',
  'wallpaper.stop': 'Stop',
  'wallpaper.stopAll': 'Stop all',
  'wallpaper.pause': 'Pause',
  'wallpaper.resume': 'Resume',
  'wallpaper.pauseAll': 'Pause all',
  'wallpaper.resumeAll': 'Resume all',
  'wallpaper.manage': 'Manage',
  'wallpaper.phase.playing': 'Playing',
  'wallpaper.phase.starting': 'Starting',
  'wallpaper.phase.paused': 'Paused',
  'wallpaper.phase.stopped': 'Stopped',
  'wallpaper.status.starting': 'Starting desktop background…',
  'wallpaper.status.running': 'Desktop background is playing',
  'wallpaper.status.runningMany': 'Playing on {count} monitors',
  'wallpaper.status.paused': 'Desktop background is paused',
  'wallpaper.status.pausedMany': 'Paused on {count} monitors',
  'wallpaper.status.failedMany': 'Stopped on {count} monitors',
  'wallpaper.status.stopping': 'Stopping desktop background…',
  'wallpaper.pause.locked': 'Paused while Windows is locked',
  'wallpaper.pause.suspended': 'Paused while the computer sleeps',
  'wallpaper.pause.battery': 'Paused to save battery',
  'wallpaper.pause.game': 'Paused while a game is in front',
  'wallpaper.pause.covered': 'Paused while windows cover this monitor',
  'wallpaper.error.unsupported':
    'Desktop backgrounds are available on Windows.',
  'wallpaper.error.unavailable':
    'The desktop background could not be reached. Try again.',
  'wallpaper.error.notEntitled':
    'This scene isn’t yours yet. Get it in the Gallery to put it on your desktop.',
  'wallpaper.error.missingScene':
    'This scene is no longer installed. Add it again and retry.',
  'wallpaper.error.refused':
    "This scene failed on this computer's graphics. Set it again to try it once more.",
  'wallpaper.error.missingDisplay':
    'That monitor is disconnected. Its background returns when it is plugged back in.',
  'wallpaper.error.host':
    'Windows could not place the scene on the desktop. Try again.',
  'wallpaper.error.renderer':
    'The scene could not draw on the desktop. Try again.',
  'wallpaper.error.audio':
    'The desktop scene lost its music signal. Try again.',
  'wallpaper.error.peerNotPlayable':
    'FluidWallpapers is playing your desktop and can’t play this scene. That screen keeps what it was showing.',
  'wallpaper.error.peerFailed':
    'FluidWallpapers is playing your desktop and couldn’t put this scene on that screen. Try again.',
  'wallpaper.peer.notice':
    'FluidWallpapers is playing your desktop. Scenes you set here play there; how they play (time of day, calm, the wave, the mouse) is set in FluidWallpapers.',
  'wallpaper.peer.open': 'Open in FluidWallpapers',
  'wallpaper.status.inPeer': 'Playing in FluidWallpapers',
} as const;

export default wallpaper;
