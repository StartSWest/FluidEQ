// The guides a new project's starter scene comes with: its parts labelled
// on the Studio's stage, and "Start here" at the top of the chat. The ideas
// are sent to the member's AI as written, so each is one plain request.
const studioStarter = {
  'studioStarter.labels': 'Labels',
  'studioStarter.labelsHint': 'What each part of the scene listens to',
  'studioStarter.spectrum': 'Spectrum',
  'studioStarter.label.mids': 'The sky warms',
  'studioStarter.label.treble': 'Sparks twinkle',
  'studioStarter.label.bass': 'The orb swells and glows',
  'studioStarter.label.spectrum': 'The ring: bass at the bottom, treble on top',
  'studioStarter.label.beat': 'A ripple crosses the floor',
  'studioStarter.label.drop': 'The ring opens, its colours turn',
  'studioStarter.label.bars': 'Bars on their frequencies, bass on the left',
  'studioStarter.label.barsDrop': 'The bars flare, their colours turn',
  'studioStarter.title': 'Start here',
  'studioStarter.count': '{done} of {total}',
  'studioStarter.close': 'Close the guide',
  'studioStarter.step.heard': 'Play a song',
  'studioStarter.step.heardHint': 'In any player. The stage answers by itself.',
  'studioStarter.step.dial': 'Move a dial',
  'studioStarter.step.dialHint':
    'Under Tune. Dials are what people get to change on your scene.',
  'studioStarter.step.asked': 'Ask your AI for one change',
  'studioStarter.step.askedHint': 'Pick an idea, or say it your own way.',
  'studioStarter.step.publish': 'Publish',
  'studioStarter.step.publishHint':
    'When it is done and tested on your graph: others find it in the gallery.',
  'studioStarter.ideas': 'Ideas to ask',
  'studioStarter.idea.line': 'Turn the bars into a glowing line',
  'studioStarter.idea.peaks': 'Give the bars caps that hold and fall slowly',
  'studioStarter.idea.led': 'Make the bars LED meter segments',
  'studioStarter.idea.mirror': 'Mirror the bars into a wave',
  'studioStarter.idea.sunset': 'Give the sky sunset colours',
  'studioStarter.idea.calm': 'Make it calmer for slow songs',
} as const;

export default studioStarter;
