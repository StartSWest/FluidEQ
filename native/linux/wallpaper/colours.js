#!/usr/bin/gjs -m
/* FluidEQ — GPL-3.0-or-later */
// FluidEQ's word with Shell's companion extension, both ways, from a helper
// of the main process the extension can check the parent of.
//
// In: the window's colour for the top bar, a line of stdin at a time
// (`src/main/linux/linuxDesktopColour.ts`). Out: whether anybody can see
// FluidEQ's windows, `seen` or `unseen` on a line of stdout, now and at every
// change (`gnome-extension/seen.js` says why; `linuxWindowCovered.ts` reads
// them). One helper for both: each is a whole JavaScript runtime, some
// fifteen megabytes kept for as long as FluidEQ is open. stdin closing ends
// this, including when the owning app crashes.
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
// Written through, a line at a time: `print` keeps its lines until a pipe's
// buffer is full, and one word every few minutes never fills it.
const output = new GioUnix.OutputStream({ fd: 1, close_fd: false });
let proxy;
let colour;
let stopped = false;
let watchRefused = false;
const finish = () => {
  if (stopped) {
    return;
  }
  stopped = true;
  cancel.cancel();
  if (proxy?.g_name_owner) {
    proxy.DetachRemote();
  }
  loop.quit();
};
const publish = () => {
  if (!stopped && colour && proxy.g_name_owner) {
    proxy.SetColourRemote(Number(ARGV[0]), colour, (_reply, error) => {
      if (error && !stopped) {
        printerr(`FluidEQ desktop colours: ${error}`);
        finish();
      }
    });
  }
};
const say = (word) => {
  if (stopped) {
    return;
  }
  try {
    output.write_all(new TextEncoder().encode(`${word}\n`), null);
    output.flush(null);
  } catch (error) {
    // Nobody is reading: the app is gone.
    finish();
  }
};
const watch = () => {
  if (stopped || watchRefused || !proxy.g_name_owner) {
    return;
  }
  proxy.WatchSeenRemote(Number(ARGV[0]), (_reply, error) => {
    if (error && !stopped) {
      // An extension from before this method answers UnknownMethod: FluidEQ
      // is told once, in its log, and goes on as a window that is seen. The
      // colours are another matter and go on.
      watchRefused = true;
      printerr(`FluidEQ window seen: ${error}`);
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
      if (!/^#[0-9a-f]{6}$/i.test(line)) {
        throw new Error('invalid-colour');
      }
      colour = line;
      publish();
      read();
    } catch (error) {
      printerr(`FluidEQ desktop colours: ${error}`);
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
  proxy.connectSignal('Report', (_proxy, _sender, [value]) => {
    if (value === 'seen' || value === 'unseen') {
      say(value);
    }
  });
  // The extension arriving later (a Shell restart, a sign-in) is told the
  // colour and asked again. One that is gone can say nothing more, so the
  // window is seen from then on: left at `unseen`, it would stand still for
  // good.
  proxy.connect('notify::g-name-owner', () => {
    publish();
    if (proxy.g_name_owner) {
      watchRefused = false;
      watch();
    } else {
      say('seen');
    }
  });
  watch();
  read();
  loop.run();
} catch (error) {
  printerr(`FluidEQ desktop colours: ${error}`);
  finish();
}
