/* FluidEQ — GPL-3.0-or-later */
import { spawn, type ChildProcessWithoutNullStreams } from 'child_process';
import { existsSync } from 'fs';
import path from 'path';
import { app } from 'electron';
import log from 'electron-log';

/**
 * GNOME'S ON-SCREEN KEYBOARD, ASKED FOR. Shell brings its keyboard up by
 * itself only for a window that speaks Wayland's text-input protocol.
 * FluidEQ's is an XWayland window (`linuxWindowBackend.ts`: X11 is where a
 * window can be placed), so a finger on a search field put the caret in it
 * and no keyboard under it (Ivan, 2026-12-19: "cuando hago foco en un search
 * input, no sale teclado").
 *
 * Nothing but Shell can open Shell's keyboard, so the request goes to the
 * companion extension that already paints the top bar (`SetKeyboard`),
 * through a helper of this process the extension can check the parent of.
 * Without the extension, or with one from before this method, nothing
 * happens and the bottom-edge swipe is still GNOME's own way to it.
 */

let helper: ChildProcessWithoutNullStreams | undefined;
let quitting = false;
let failed = false;
let followsQuit = false;

const setLinuxTouchKeyboard = (shown: unknown) => {
  if (
    process.platform !== 'linux' ||
    quitting ||
    failed ||
    typeof shown !== 'boolean' ||
    !(process.env.XDG_CURRENT_DESKTOP ?? '').split(':').includes('GNOME')
  ) {
    return;
  }
  if (!helper) {
    // Putting away a keyboard nobody asked for needs no helper.
    if (!shown) {
      return;
    }
    const script = [
      path.join(
        process.resourcesPath ?? '',
        'native/linux-wallpaper/keyboard.js',
      ),
      path.join(app.getAppPath(), 'native/linux/wallpaper/keyboard.js'),
      path.join(__dirname, '../../../native/linux/wallpaper/keyboard.js'),
    ].find((candidate) => existsSync(candidate));
    if (!script) {
      return;
    }
    const child = spawn('gjs', ['-m', script, String(process.pid)], {
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    helper = child;
    child.stdout.resume();
    child.stderr.on('data', (chunk: Buffer) =>
      log.warn(`Touch keyboard: ${chunk.toString('utf8').slice(0, 2048)}`),
    );
    child.on('error', (error) => {
      failed = true;
      log.warn(`Touch keyboard: ${error.message}`);
    });
    child.stdin.on('error', (error) =>
      log.warn(`Touch keyboard: ${error.message}`),
    );
    child.once('close', () => {
      if (helper === child) {
        helper = undefined;
        // It ends by itself only when Shell refused it: asking again on
        // every tap would start a process a tap for the same answer.
        failed = !quitting;
      }
    });
    if (!followsQuit) {
      followsQuit = true;
      app.once('will-quit', () => {
        quitting = true;
        // Its leaving the bus is what puts the keyboard away.
        helper?.stdin.end();
      });
    }
  }
  helper.stdin.write(shown ? '1\n' : '0\n');
};

export default setLinuxTouchKeyboard;
