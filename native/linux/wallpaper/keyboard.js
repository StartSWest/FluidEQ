#!/usr/bin/gjs -m
/* FluidEQ — GPL-3.0-or-later */
// Asks Shell's companion extension for its on-screen keyboard, or to put it
// away: `1` or `0` on a line of stdin, from FluidEQ's main process
// (`src/main/linux/linuxTouchKeyboard.ts`). stdin closing puts it away and
// ends this, including when the owning app crashes.
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import GioUnix from 'gi://GioUnix';
import {
  BUS_NAME,
  INTERFACE,
  OBJECT_PATH,
} from './gnome-extension/protocol.js';

const loop = new GLib.MainLoop(null, false);
const cancel = new Gio.Cancellable();
const Proxy = Gio.DBusProxy.makeProxyWrapper(INTERFACE);
let proxy;
let shown = false;
let stopped = false;
const finish = () => {
  if (stopped) {
    return;
  }
  stopped = true;
  cancel.cancel();
  // Leaving the bus is what closes the keyboard: Shell watches this name.
  loop.quit();
};
const publish = () => {
  // Without the extension there is nobody to ask, and nothing is said.
  if (stopped || !proxy.g_name_owner) {
    return;
  }
  proxy.SetKeyboardRemote(Number(ARGV[0]), shown, (_reply, error) => {
    if (error && !stopped) {
      // An extension from before this method answers UnknownMethod: FluidEQ
      // is told once, in its log, and stops asking.
      printerr(`FluidEQ touch keyboard: ${error}`);
      finish();
    }
  });
};
const input = new Gio.DataInputStream({
  base_stream: new GioUnix.InputStream({ fd: 0 }),
});
const read = () => {
  input.read_line_async(GLib.PRIORITY_DEFAULT, cancel, (stream, result) => {
    if (stopped) {
      return;
    }
    try {
      const [line] = stream.read_line_finish_utf8(result);
      if (line === null) {
        finish();
        return;
      }
      if (line !== '0' && line !== '1') {
        throw new Error('invalid-request');
      }
      shown = line === '1';
      publish();
      read();
    } catch (error) {
      printerr(`FluidEQ touch keyboard: ${error}`);
      finish();
    }
  });
};

try {
  if (
    ARGV.length !== 1 ||
    !/^[1-9]\d{0,9}$/.test(ARGV[0]) ||
    Number(ARGV[0]) > 0xffffffff
  ) {
    throw new Error('invalid-owner');
  }
  proxy = new Proxy(Gio.DBus.session, BUS_NAME, OBJECT_PATH);
  // The extension arriving later (a Shell restart) is asked what stands.
  proxy.connect('notify::g-name-owner', publish);
  read();
  loop.run();
} catch (error) {
  printerr(`FluidEQ touch keyboard: ${error}`);
  finish();
}
