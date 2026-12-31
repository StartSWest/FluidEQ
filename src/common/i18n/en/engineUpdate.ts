/**
 * The notice that offers this app's FluidEQ Engine in place of the one
 * installed, which an app update never replaces. See
 * `src/renderer/components/EngineUpdateNotice.tsx`.
 *
 * Its buttons reuse `output.notNow`, `output.gotIt`, `restart.tryAgain` and
 * `restart.close`: the same action should read the same everywhere.
 */
const engineUpdate = {
  'engineUpdate.title': 'Update FluidEQ’s audio engine',
  'engineUpdate.body':
    'The audio engine is the part of FluidEQ that changes your sound, and the one on this PC is not this version’s. Until you update it, some sound features may not work. Windows will ask for permission, and the sound stops for a few seconds.',
  'engineUpdate.action': 'Update audio engine',
  'engineUpdate.running': 'Updating the audio engine…',
  'engineUpdate.doneTitle': 'FluidEQ’s audio engine is up to date',
  'engineUpdate.doneBody':
    'Windows audio restarted onto the new engine, with your outputs and your EQ as they were. Reopen any app that is still silent.',
  'engineUpdate.declined':
    'Windows permission was declined, so the audio engine was not updated. Until it is, some sound features may not work.',
  'engineUpdate.failed':
    'The audio engine couldn’t be updated. Until it is, some sound features may not work.',
} as const;

export default engineUpdate;
