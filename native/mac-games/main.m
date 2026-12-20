/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/*
 * Which program is in front on a Mac, and which are open: what
 * `foreground-watch` is on Windows, speaking its protocol, so the app's side
 * (`gameWatch.ts`) is one and the same.
 *
 *   out: front <tab> pid <tab> name <tab> path   what came to the front
 *   in:  list
 *   out: open <tab> pid <tab> name <tab> path    one each, then:
 *   out: listed
 *   in:  hold <space> pid                        tell me when this ends
 *   out: gone <tab> pid                          it ended
 *
 * `path` is the application bundle where there is one, which is what a person
 * would point at, and the program itself where there is not. Where its window
 * sits is left out, as the protocol allows: macOS keeps what other programs'
 * windows are behind Screen Recording, and the card has FluidEQ's own window
 * to follow.
 *
 * macOS announces each of these itself — NSWorkspace for the front, a process
 * source for the end — so nothing here polls. It ends when its input closes.
 *
 * Run as `--installed` it prints the games in the Applications folders, one
 * `game <tab> name <tab> path` a line, and ends: an app says it is a game in
 * its own property list, whichever store it came from.
 */

#import <AppKit/AppKit.h>
#import <errno.h>
#import <signal.h>
#import <unistd.h>

static pid_t reported;
static dispatch_source_t input;
static dispatch_source_t held;
static NSMutableData *received;

/** Tabs and newlines would end the field early; a name may hold both. */
static NSString *oneField(NSString *value) {
  NSCharacterSet *separators =
      [NSCharacterSet characterSetWithCharactersInString:@"\t\r\n"];
  return [[(value ?: @"") componentsSeparatedByCharactersInSet:separators]
      componentsJoinedByString:@" "];
}

static void say(NSString *line) {
  fputs(line.UTF8String, stdout);
  fputc('\n', stdout);
  fflush(stdout);
}

static void report(NSString *kind, NSRunningApplication *app) {
  NSString *path = app.bundleURL.path ?: app.executableURL.path;
  if (path.length == 0 || app.processIdentifier <= 0) {
    return;
  }
  say([NSString stringWithFormat:@"%@\t%d\t%@\t%@", kind,
                                 app.processIdentifier,
                                 oneField(app.localizedName), oneField(path)]);
}

static void reportFront(NSRunningApplication *app) {
  // One program raises several of its windows in a row; the sound follows the
  // program, not the window.
  if (app == nil || app.processIdentifier == reported) {
    return;
  }
  reported = app.processIdentifier;
  report(@"front", app);
}

static void answerList(void) {
  for (NSRunningApplication *app in NSWorkspace.sharedWorkspace
           .runningApplications) {
    // What has a place in the Dock: what somebody would call a program.
    if (app.activationPolicy == NSApplicationActivationPolicyRegular &&
        !app.terminated) {
      report(@"open", app);
    }
  }
  say(@"listed");
}

/** Waits on the end of `pid`, in place of whatever was held; 0 waits on none. */
static void hold(pid_t pid) {
  if (held != nil) {
    dispatch_source_cancel(held);
    held = nil;
  }
  if (pid <= 0) {
    return;
  }
  void (^gone)(void) = ^{
    say([NSString stringWithFormat:@"gone\t%d", pid]);
  };
  dispatch_source_t source = dispatch_source_create(
      DISPATCH_SOURCE_TYPE_PROC, (uintptr_t)pid, DISPATCH_PROC_EXIT,
      dispatch_get_main_queue());
  if (source == nil) {
    gone();
    return;
  }
  held = source;
  dispatch_source_set_event_handler(source, ^{
    if (held == source) {
      dispatch_source_cancel(source);
      held = nil;
      gone();
    }
  });
  dispatch_resume(source);
  // Already over before it was asked about: a source made too late never
  // fires, and the app is waiting to hear it either way.
  if (kill(pid, 0) != 0 && errno == ESRCH && held == source) {
    dispatch_source_cancel(source);
    held = nil;
    gone();
  }
}

/** One whole command; one this does not know ends the helper. */
static void takeCommand(NSString *command) {
  if ([command isEqualToString:@"list"]) {
    answerList();
    return;
  }
  NSString *pid =
      [command hasPrefix:@"hold "] ? [command substringFromIndex:5] : @"";
  NSCharacterSet *other =
      [NSCharacterSet characterSetWithCharactersInString:@"0123456789"]
          .invertedSet;
  if (pid.length == 0 || pid.length > 10 ||
      [pid rangeOfCharacterFromSet:other].location != NSNotFound) {
    exit(1);
  }
  hold((pid_t)pid.longLongValue);
}

static void takeInput(void) {
  char buffer[256];
  const ssize_t count = read(STDIN_FILENO, buffer, sizeof(buffer));
  if (count <= 0) {
    if (count < 0 && (errno == EINTR || errno == EAGAIN)) {
      return;
    }
    exit(0);
  }
  [received appendBytes:buffer length:(NSUInteger)count];
  for (;;) {
    NSRange end = [received
        rangeOfData:[NSData dataWithBytes:"\n" length:1]
            options:0
              range:NSMakeRange(0, received.length)];
    if (end.location == NSNotFound) {
      if (received.length > 64) {
        exit(1);
      }
      return;
    }
    NSString *line = [[NSString alloc]
        initWithData:[received subdataWithRange:NSMakeRange(0, end.location)]
            encoding:NSUTF8StringEncoding];
    [received replaceBytesInRange:NSMakeRange(0, NSMaxRange(end))
                        withBytes:NULL
                           length:0];
    takeCommand([line stringByReplacingOccurrencesOfString:@"\r"
                                                withString:@""]
                    ?: @"");
  }
}

/** Whether an application says it is a game: its category, or Game Mode. */
static BOOL isGame(NSDictionary *info) {
  id category = info[@"LSApplicationCategoryType"];
  if ([category isKindOfClass:NSString.class] &&
      [[category lowercaseString] hasSuffix:@"games"]) {
    return YES;
  }
  for (NSString *key in @[ @"GCSupportsGameMode", @"LSSupportsGameMode" ]) {
    id value = info[key];
    if ([value isKindOfClass:NSNumber.class] && [value boolValue]) {
      return YES;
    }
  }
  return NO;
}

static void listInstalled(NSURL *folder, int depth) {
  NSArray<NSURL *> *found = [NSFileManager.defaultManager
        contentsOfDirectoryAtURL:folder
      includingPropertiesForKeys:@[ NSURLIsDirectoryKey ]
                         options:NSDirectoryEnumerationSkipsHiddenFiles
                           error:nil];
  for (NSURL *entry in found) {
    if ([entry.pathExtension.lowercaseString isEqualToString:@"app"]) {
      NSBundle *bundle = [NSBundle bundleWithURL:entry];
      if (bundle != nil && isGame(bundle.infoDictionary)) {
        say([NSString
            stringWithFormat:@"game\t%@\t%@",
                             oneField(entry.lastPathComponent
                                          .stringByDeletingPathExtension),
                             oneField(entry.path)]);
      }
      continue;
    }
    NSNumber *isDirectory = nil;
    [entry getResourceValue:&isDirectory forKey:NSURLIsDirectoryKey error:nil];
    // A store's or a publisher's own folder, one level down.
    if (depth > 0 && isDirectory.boolValue) {
      listInstalled(entry, depth - 1);
    }
  }
}

int main(int argc, const char *argv[]) {
  @autoreleasepool {
    if (argc == 2 && strcmp(argv[1], "--installed") == 0) {
      listInstalled([NSURL fileURLWithPath:@"/Applications"], 1);
      listInstalled(
          [NSURL fileURLWithPath:[NSHomeDirectory()
                                     stringByAppendingPathComponent:
                                         @"Applications"]],
          1);
      return 0;
    }
    if (argc != 1) {
      return 1;
    }
    signal(SIGPIPE, SIG_IGN);
    received = [NSMutableData data];
    input = dispatch_source_create(DISPATCH_SOURCE_TYPE_READ, STDIN_FILENO, 0,
                                   dispatch_get_main_queue());
    dispatch_source_set_event_handler(input, ^{
      takeInput();
    });
    NSWorkspace *workspace = NSWorkspace.sharedWorkspace;
    [workspace.notificationCenter
        addObserverForName:NSWorkspaceDidActivateApplicationNotification
                    object:nil
                     queue:NSOperationQueue.mainQueue
                usingBlock:^(NSNotification *note) {
                  reportFront(note.userInfo[NSWorkspaceApplicationKey]);
                }];
    // What is already in front: the game may be running now.
    reportFront(workspace.frontmostApplication);
    dispatch_resume(input);
    [NSRunLoop.mainRunLoop run];
  }
  return 0;
}
