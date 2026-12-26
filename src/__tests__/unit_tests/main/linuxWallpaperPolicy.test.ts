/** @jest-environment node */
/* FluidEQ — GPL-3.0-or-later */

const mockReport = jest.fn();
const mockHelperPid = 900;
let mockHelperParent = 123;
const mockMonitor = { x: 0, y: 0, width: 1536, height: 960 };
const mockSession = {
  isLocked: false,
  connect: jest.fn(),
  disconnect: jest.fn(),
};
const mockOverviewListeners = new Map<string, () => void>();
const mockOverview = {
  visible: false,
  connect: jest.fn((signal: string, callback: () => void) => {
    mockOverviewListeners.set(signal, callback);
    return mockOverviewListeners.size;
  }),
  disconnect: jest.fn(),
};

jest.mock('gi://Clutter', () => ({}), { virtual: true });
jest.mock(
  'gi://Meta',
  () => ({
    TabList: { NORMAL_ALL: 0 },
    WindowType: { NORMAL: 0, DIALOG: 3, MODAL_DIALOG: 4, UTILITY: 7, DOCK: 2 },
  }),
  { virtual: true },
);
jest.mock(
  'gi://GLib',
  () => ({
    Variant: jest.fn((_type: string, value: unknown) => value),
    VariantType: jest.fn(),
  }),
  { virtual: true },
);
jest.mock(
  'gi://Gio',
  () => ({
    DBus: {
      session: {
        // Who a helper is: the process on the other end of its bus name.
        call_sync: () => ({ deep_unpack: () => [mockHelperPid] }),
      },
    },
    File: {
      new_for_path: () => ({
        load_contents: () => [
          true,
          new TextEncoder().encode(`Name:\tgjs\nPPid:\t${mockHelperParent}\n`),
        ],
      }),
    },
    BusNameWatcherFlags: { NONE: 0 },
    DBusCallFlags: { NONE: 0 },
    bus_watch_name_on_connection: jest.fn(() => 7),
    DBusExportedObject: {
      wrapJSObject: () => ({
        export: jest.fn(),
        unexport: jest.fn(),
        get_connection: () => ({ emit_signal: mockReport }),
      }),
    },
    BusNameOwnerFlags: { NONE: 0 },
    bus_own_name_on_connection: jest.fn(),
    bus_unown_name: jest.fn(),
    bus_unwatch_name: jest.fn(),
  }),
  { virtual: true },
);
jest.mock(
  'resource:///org/gnome/shell/extensions/extension.js',
  () => ({ Extension: jest.fn() }),
  { virtual: true },
);
jest.mock(
  'resource:///org/gnome/shell/ui/main.js',
  () => ({
    layoutManager: {
      monitors: [mockMonitor],
      connect: jest.fn(),
      disconnect: jest.fn(),
    },
    sessionMode: mockSession,
    overview: mockOverview,
  }),
  { virtual: true },
);

class Signals {
  private listeners = new Map<
    number,
    { signal: string; callback: () => void }
  >();

  private next = 0;

  connect(signal: string, callback: () => void) {
    this.next += 1;
    this.listeners.set(this.next, { signal, callback });
    return this.next;
  }

  disconnect(id: number) {
    this.listeners.delete(id);
  }

  emit(signal: string) {
    this.listeners.forEach((listener) => {
      if (listener.signal === signal) {
        listener.callback();
      }
    });
  }
}

const mockDisplay = Object.assign(new Signals(), {
  get_tab_list: () => mockWindows,
  // Lowest first, as Shell stacks them.
  list_all_windows: () => mockStack,
  sort_windows_by_stacking: (windows: unknown[]) => windows,
});
const mockWorkspace = Object.assign(new Signals(), {
  get_active_workspace: () => ({}),
});
let mockWindows: ReturnType<typeof coveringWindow>[] = [];
let mockStack: ReturnType<typeof coveringWindow>[] = [];
const coveringWindow = (pid = 456, x = 0) => ({
  minimized: false,
  workspaceVisible: true,
  get_pid: () => pid,
  get_window_type: () => 0,
  located_on_workspace: () => true,
  get_frame_rect: () => ({ ...mockMonitor, x }),
  showing_on_its_workspace() {
    return this.workspaceVisible;
  },
});

const { default: Desktop } = jest.requireActual<
  typeof import('../../../../native/linux/wallpaper/gnome-extension/extension')
>('../../../../native/linux/wallpaper/gnome-extension/extension');

const savedGlobals = new Map<string, PropertyDescriptor | undefined>();
beforeAll(() => {
  Object.entries({
    display: mockDisplay,
    window_manager: new Signals(),
    workspace_manager: mockWorkspace,
  }).forEach(([key, value]) => {
    savedGlobals.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { configurable: true, value });
  });
});
afterAll(() => {
  savedGlobals.forEach((descriptor, key) => {
    if (descriptor) {
      Object.defineProperty(globalThis, key, descriptor);
    } else {
      Reflect.deleteProperty(globalThis, key);
    }
  });
});

let desktop: InstanceType<typeof Desktop>;
const expectReport = (report: string, sender = ':wallpaper') =>
  expect(mockReport).toHaveBeenLastCalledWith(
    sender,
    expect.any(String),
    expect.any(String),
    'Report',
    [report],
  );

beforeEach(() => {
  jest.clearAllMocks();
  mockSession.isLocked = false;
  mockOverview.visible = false;
  mockHelperParent = 123;
  mockWindows = [];
  mockStack = [];
  desktop = new Desktop();
  desktop.enable();
  if (!desktop.entries) {
    throw new Error('The desktop adapter did not initialize its surfaces.');
  }
  desktop.entries.set(':wallpaper', {
    sender: ':wallpaper',
    pid: 123,
    actor: {},
    monitor: 0,
    visible: true,
    cover: null,
    signals: [],
    container: { visible: true, destroy: jest.fn() },
  });
  desktop.policy();
  expectReport('active');
  mockReport.mockClear();
});
afterEach(() => desktop.disable());

it('pauses for another app covering the monitor, then resumes on exit or minimize', () => {
  const window = coveringWindow();
  mockWindows = [window];
  mockDisplay.emit('in-fullscreen-changed');
  expectReport('paused');
  mockDisplay.emit('restacked');
  expect(mockReport).toHaveBeenCalledTimes(1);

  mockWindows = [];
  mockDisplay.emit('in-fullscreen-changed');
  expectReport('active');

  mockWindows = [window];
  mockDisplay.emit('in-fullscreen-changed');
  expectReport('paused');
  window.minimized = true;
  mockDisplay.emit('restacked');
  expectReport('active');
  expect(desktop.entries?.size).toBe(1);
});

it('keeps drawing for a partial window, another monitor or an inactive workspace', () => {
  mockWindows = [coveringWindow(456, 100)];
  mockDisplay.emit('restacked');
  mockWindows = [coveringWindow(456, 1536)];
  mockDisplay.emit('in-fullscreen-changed');
  const window = coveringWindow();
  window.workspaceVisible = false;
  mockWindows = [window];
  mockWorkspace.emit('active-workspace-changed');
  expect(mockReport).not.toHaveBeenCalled();
});

it('distinguishes FluidEQ covering the screen from another app covering it', () => {
  mockWindows = [coveringWindow(123)];
  mockDisplay.emit('in-fullscreen-changed');
  expectReport('paused-owner');
  mockWindows.push(coveringWindow());
  mockDisplay.emit('restacked');
  expectReport('paused');
  expect(mockReport).toHaveBeenCalledTimes(2);
});

describe('whether anybody can see FluidEQ', () => {
  const invocation = (sender = ':seen') => ({
    get_sender: () => sender,
    return_value: jest.fn(),
    return_dbus_error: jest.fn(),
  });
  const windowManager = () =>
    (globalThis as unknown as { window_manager: Signals }).window_manager;

  it('is told to its helper at once, and at every change', () => {
    const own = coveringWindow(123);
    mockStack = [own];
    const asked = invocation();
    desktop.WatchSeenAsync([123], asked);
    expect(asked.return_value).toHaveBeenCalledWith(null);
    expectReport('seen', ':seen');

    // A browser maximized over it.
    const browser = coveringWindow(456);
    mockStack = [own, browser];
    mockDisplay.emit('restacked');
    expectReport('unseen', ':seen');

    // The overview shows every window.
    mockOverview.visible = true;
    mockOverviewListeners.get('showing')?.();
    expectReport('seen', ':seen');
    mockOverview.visible = false;
    mockOverviewListeners.get('hidden')?.();
    expectReport('unseen', ':seen');

    // The browser made smaller where it stands: nothing is restacked.
    browser.get_frame_rect = () => ({ ...mockMonitor, x: 400 });
    windowManager().emit('size-changed');
    expectReport('seen', ':seen');
    browser.get_frame_rect = () => ({ ...mockMonitor, x: 0 });
    windowManager().emit('size-changed');
    expectReport('unseen', ':seen');

    // Moved by hand, it uncovers FluidEQ as it goes.
    mockDisplay.emit('grab-op-begin');
    expectReport('seen', ':seen');
    mockDisplay.emit('grab-op-end');
    expectReport('unseen', ':seen');

    browser.minimized = true;
    windowManager().emit('minimize');
    expectReport('seen', ':seen');

    mockSession.isLocked = true;
    mockSession.connect.mock.calls
      .filter(([signal]) => signal === 'updated')
      .forEach(([, callback]) => (callback as () => void)());
    expectReport('unseen', ':seen');
  });

  it('says nothing twice', () => {
    mockStack = [coveringWindow(123)];
    desktop.WatchSeenAsync([123], invocation());
    mockReport.mockClear();
    mockDisplay.emit('restacked');
    mockDisplay.emit('in-fullscreen-changed');
    windowManager().emit('unminimize');
    expect(mockReport).not.toHaveBeenCalled();
  });

  it('answers only a helper FluidEQ itself started', () => {
    mockHelperParent = 999;
    const asked = invocation();
    desktop.WatchSeenAsync([123], asked);
    expect(asked.return_dbus_error).toHaveBeenCalled();
    expect(asked.return_value).not.toHaveBeenCalled();
    mockStack = [coveringWindow(123)];
    mockDisplay.emit('restacked');
    expect(mockReport).not.toHaveBeenCalled();
  });

  it('leaves a covered window seen when it is switched off', () => {
    mockStack = [coveringWindow(123), coveringWindow(456)];
    desktop.WatchSeenAsync([123], invocation());
    expectReport('unseen', ':seen');
    desktop.disable();
    expect(mockReport).toHaveBeenCalledWith(
      ':seen',
      expect.any(String),
      expect.any(String),
      'Report',
      ['seen'],
    );
    desktop.enable();
  });
});
