// node --test devtoolbox/hooks/devtoolbox.test.cjs
// The doorman names the right skill, once, and is silent the rest of the time;
// the guard refuses what it must and lets the closest safe command through.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const routes = require('./routes.cjs');
const guard = require('./guard.cjs');
const box = require('./devtoolbox.cjs');

const SETUP = { plugin: 'fluideq-devtoolbox', routes, rules: guard.rules };
const answer = (call, memory) => box.answer(SETUP, call, memory);
const forFile = (file, editing) => box.forFile(routes, file, editing);
const forCommand = (command, cwd) => box.forCommand(routes, command, cwd);
const forPrompt = (prompt) => box.forPrompt(routes, prompt);
const forTool = (name, input) => box.forTool(routes, name, input);

const MAIN = 'C:\\dev\\FluidEQ';
const WT = `${MAIN}\\.claude\\worktrees\\task`;
const names = (found) => found.map((f) => f.skill);

// [skill, what happens]; every skill needs at least one, checked below.
const FILES_READ = [
  ['room', `${WT}\\src\\common\\dsp\\roomPresets.ts`],
  ['room', `${MAIN}/native/dsp-core/src/room_kernels.cpp`],
  ['dsp-rack', '/home/x/FluidEQ/src/common/dsp/presets.ts'],
  ['engine-windows', `${WT}\\src\\main\\engineSetup.ts`],
  ['engine-windows', `${WT}\\assets\\nsis\\installer.nsh`],
  ['engine-build', `${WT}\\native\\system-apo\\src\\graph.cpp`],
  ['pictures', `${WT}\\src\\renderer\\graph\\lookStills\\shippedStillFiles.ts`],
  ['eq-graph', `${WT}\\src\\renderer\\eq\\EqPageView.tsx`],
  ['eq-graph', `${WT}\\src\\renderer\\graph\\FrequencyResponseChart.tsx`],
  ['scenes-studio', `${WT}\\src\\renderer\\studio\\StudioWork.tsx`],
  ['help', `${WT}\\src\\common\\helpChapters\\dsp.ts`],
  ['whats-new', `${WT}\\CHANGELOG.md`],
  ['platform-branch', `${MAIN}\\docs\\macos-status.md`],
  ['whats-new', `${WT}\\src\\common\\i18n\\de\\tour27.ts`],
  ['strings', `${WT}\\src\\common\\i18n\\ja\\eq.ts`],
  ['house-style', `${WT}\\src\\renderer\\styles\\Knob.scss`],
];
const FILES_EDIT_ONLY = [
  ['edit-live', `${MAIN}\\src\\main\\main.ts`],
  ['house-style', `${WT}\\src\\renderer\\widgets\\Knob.tsx`],
  ['prove-tests', `${WT}\\src\\__tests__\\unit_tests\\common\\x.test.ts`],
  ['update-devtoolbox', `${WT}\\docs\\rules\\ui-work.md`],
  ['update-devtoolbox', `${WT}\\docs\\rules\\room-engine.md`],
  ['update-devtoolbox', `${WT}\\devtoolbox\\skills\\room\\SKILL.md`],
];
const FILES_SILENT = [
  `${WT}\\README.md`,
  `${WT}\\docs\\rules\\room-engine.md`,
  'C:\\Users\\x\\notes.txt',
  `${WT}\\src\\renderer\\library\\LibraryListView.tsx`,
];
const HELD = [
  [
    'run-jest',
    'node C:/dev/FluidEQ/node_modules/jest/bin/jest.js --maxWorkers=1 a.test.ts',
    MAIN,
  ],
  ['run-jest', 'pnpm test', MAIN],
  [
    'run-jest',
    'cmd //c "start /belownormal /wait /b node node_modules/jest/bin/jest.js --silent"',
    MAIN,
  ],
  [
    'engine-build',
    'cmake --build native/.build --target fluideq-room-test',
    WT,
  ],
  ['engine-build', 'cd C:/x && pnpm build:native-dsp', MAIN],
  ['engine-build', '"C:/Program Files/VS/cmake.exe" -S native', WT],
  ['installer', 'pnpm package', 'C:\\dev\\FluidEQ-build'],
  ['pictures', 'pnpm stills:looks', WT],
  ['worktree', 'git worktree add --detach .claude/worktrees/x HEAD', MAIN],
  ['worktree', 'FOO=1 pnpm install --frozen-lockfile', WT],
];
const SUGGESTED = [
  ['safe-delete', 'git branch -D old', MAIN],
  [
    'quick-checks',
    'node C:/x/node_modules/typescript/bin/tsc --noEmit -p .',
    WT,
  ],
  ['heavy-jobs', 'node node_modules/webpack-cli/bin/cli.js serve', MAIN],
  ['look-at-ui', 'chrome.exe --headless=new --screenshot=a.png http://x', MAIN],
  ['update-devtoolbox', 'git commit -F msg.txt', MAIN],
  [
    'update-devtoolbox',
    'git -C C:/x diff --cached --binary HEAD > x.patch',
    WT,
  ],
  ['update-devtoolbox', 'gh pr create --fill', WT],
  ['platform-branch', 'git merge --no-ff origin/main', MAIN],
  ['platform-branch', 'git merge-tree --write-tree HEAD origin/main', MAIN],
];
const COMMANDS_SILENT = [
  ['grep -n jest package.json', MAIN],
  ['echo "pnpm test"', MAIN],
  ['git status', MAIN],
  ['git log -3', WT],
  ['cat .erb/scripts/build-native-dsp.ts', MAIN],
  ['git diff --stat', WT],
  ['git merge --no-ff task/knob-face', MAIN],
  ['ls native', WT],
  ["cat > m.txt <<'EOF'\npnpm test\ngit commit\nEOF", MAIN],
  ['rm notes.txt', WT],
];
const PROMPTS = [
  ['audio-trouble', 'no se oye nada en mis cascos'],
  ['audio-trouble', 'dude it crackles again'],
  ['audio-trouble', "the EQ doesn't work on my headset"],
  ['installer', 'make a test build for my friend'],
  ['whats-new', "update what's new for 2.7"],
  ['strings', 'translate that label'],
  ['safe-delete', 'delete all the old worktrees'],
  ['run-jest', 'corre todas las pruebas'],
  ['room', 'the room sounds wet'],
  ['platform-branch', 'take all the changes from main into the macos branch'],
  ['scenes-studio', 'the studio chat stops'],
  ['look-at-ui', 'that panel looks broken'],
  ['house-style', 'quiero el texto de los knobs mas grande'],
  ['house-style', 'se ve muy chiquito'],
  ['house-style', 'make it nicer'],
  ['update-devtoolbox', 'from now on always ask me first'],
  ['update-devtoolbox', 'actualiza las skills con eso'],
];
const PROMPTS_SILENT = [
  'ok',
  'continue',
  'is all done?',
  'make it faster please',
  'why is the knob blue',
  'the main window is too big on this mac',
  'sure go',
];
const TOOLS = [
  ['look-at-ui', 'mcp__Claude_Browser__preview_start', {}],
  ['app-map', 'Grep', { pattern: 'x' }],
];

test('every skill has a moment, and every moment a skill that exists', () => {
  const skills = fs.readdirSync(path.join(__dirname, '../skills'));
  const covered = new Set(
    [
      ...FILES_READ,
      ...FILES_EDIT_ONLY,
      ...HELD,
      ...SUGGESTED,
      ...PROMPTS,
      ...TOOLS,
    ].map(([s]) => s),
  );
  covered.add(routes.noTimers); // new code holding a timer, below
  assert.deepStrictEqual(
    skills.filter((s) => !covered.has(s)),
    [],
  );
  assert.deepStrictEqual(Object.keys(routes.what).sort(), skills.sort());
});
test('a file names its skill, on a read or only on an edit', () => {
  for (const [skill, file] of FILES_READ)
    assert.ok(names(forFile(file, false)).includes(skill), `${skill}: ${file}`);
  for (const [skill, file] of FILES_EDIT_ONLY) {
    assert.ok(names(forFile(file, true)).includes(skill), `${skill}: ${file}`);
    assert.ok(
      !names(forFile(file, false)).includes(skill),
      `read already says ${skill}: ${file}`,
    );
  }
  for (const file of FILES_SILENT)
    assert.deepStrictEqual(names(forFile(file, false)), [], file);
  assert.ok(
    !names(forFile(`${WT}\\src\\main\\main.ts`, true)).includes('edit-live'),
    'a worktree reaches no window',
  );
});
test('a command is held for its skill, suggested, or left alone', () => {
  for (const [skill, command, cwd] of HELD)
    assert.ok(
      forCommand(command, cwd).some((f) => f.skill === skill && f.hold),
      `${skill}: ${command}`,
    );
  for (const [skill, command, cwd] of SUGGESTED)
    assert.ok(
      forCommand(command, cwd).some((f) => f.skill === skill && !f.hold),
      `${skill}: ${command}`,
    );
  for (const [command, cwd] of COMMANDS_SILENT)
    assert.deepStrictEqual(names(forCommand(command, cwd)), [], command);
});
test('what the user types names at most two skills, and small talk none', () => {
  for (const [skill, prompt] of PROMPTS)
    assert.ok(names(forPrompt(prompt)).includes(skill), `${skill}: ${prompt}`);
  for (const prompt of PROMPTS_SILENT)
    assert.deepStrictEqual(names(forPrompt(prompt)), [], prompt);
  assert.ok(forPrompt(PROMPTS.map(([, p]) => p).join('. ')).length <= 2);
  for (const [skill, tool, input] of TOOLS)
    assert.ok(names(forTool(tool, input)).includes(skill), tool);
  assert.deepStrictEqual(
    names(forTool('mcp__x__read_console', { pattern: 'x' })),
    [],
  );
});

// A memory that lives only here, the shape memoryOf gives.
const memory = () => {
  const set = new Set();
  return {
    has: (n) => set.has(n),
    claim: (n) => !set.has(n) && Boolean(set.add(n)),
    forget: () => set.clear(),
    prune: () => {},
  };
};
const use = (tool, input, cwd = WT) => ({
  hook_event_name: 'PreToolUse',
  tool_name: tool,
  tool_input: input,
  cwd,
});
const jest = use('Bash', { command: 'pnpm test' }, MAIN);

test('says a skill once, and never one already loaded', () => {
  const m = memory();
  const read = use('Read', { file_path: FILES_READ[0][1] });
  assert.match(answer(read, m).say, /fluideq-devtoolbox:room/);
  assert.strictEqual(answer(read, m), null);
  const n = memory();
  answer(use('Skill', { skill: 'fluideq-devtoolbox:room' }), n);
  answer(use('Skill', { skill: 'fluideq-devtoolbox:dsp-rack' }), n);
  assert.strictEqual(answer(read, n), null);
});
test('a search names the map on the third try, however it is made', () => {
  const m = memory();
  const grep = use('Grep', { pattern: 'x' });
  assert.strictEqual(answer(grep, m), null);
  assert.strictEqual(
    answer(use('Bash', { command: 'grep -rn x src' }), m),
    null,
  );
  assert.match(answer(grep, m).say, /app-map/);
  assert.strictEqual(answer(grep, m), null);
  const n = memory();
  for (const command of ['rg x', 'git grep x', 'ls src | grep x'])
    assert.strictEqual(answer(use('Bash', { command }), n), null);
  assert.match(answer(use('Bash', { command: 'rg y' }), n).say, /app-map/);
});
test('holds a command once, and not at all when its skill is loaded', () => {
  const m = memory();
  assert.match(answer(jest, m).deny, /fluideq-devtoolbox:run-jest/);
  assert.strictEqual(answer(jest, m), null);
  const n = memory();
  answer(
    {
      hook_event_name: 'UserPromptSubmit',
      prompt: '/fluideq-devtoolbox:run-jest',
    },
    n,
  );
  assert.strictEqual(answer(jest, n), null);
});
test('the guard refuses, every time', () => {
  const m = memory();
  const bad = use('Bash', { command: 'git worktree remove x' }, MAIN);
  assert.match(answer(bad, m).deny, /guard \(worktree-remove\)/);
  assert.match(answer(bad, m).deny, /guard \(worktree-remove\)/);
});
test('new app code with a timer is turned back once; a test file or a comment word is not', () => {
  const m = memory();
  const timer = use('Edit', {
    file_path: `${WT}\\src\\renderer\\a.ts`,
    new_string: 'setTimeout(() => go(), 50);',
  });
  assert.match(answer(timer, m).deny, /wait-on-events/);
  assert.ok(!(answer(timer, m) || {}).deny);
  assert.ok(
    !(
      answer(
        use('Write', {
          file_path: `${WT}\\src\\__tests__\\a.test.ts`,
          content: 'setTimeout(x, 1)',
        }),
        memory(),
      ) || {}
    ).deny,
  );
  assert.ok(
    !(
      answer(
        use('Edit', {
          file_path: `${WT}\\src\\main\\b.ts`,
          new_string: '// never a setTimeout here',
        }),
        memory(),
      ) || {}
    ).deny,
  );
});
test('it goes by what a call carries: a tool renamed tomorrow changes nothing', () => {
  const command = { command: 'pnpm test' };
  assert.match(
    answer(use('NewShell', command, MAIN), memory()).deny,
    /run-jest/,
  );
  assert.match(
    answer(use('NewShell', { command: 'git worktree remove x' }), memory())
      .deny,
    /guard/,
  );
  const n = memory();
  answer(use('NewLoader', { skill: 'fluideq-devtoolbox:run-jest' }), n);
  assert.strictEqual(answer(use('NewShell', command, MAIN), n), null);

  const file = `${WT}\\src\\renderer\\a.ts`;
  const timer = { new_string: 'setTimeout(go, 50)', old_string: 'go()' };
  for (const input of [
    { file_path: file, ...timer },
    { file_path: file, changes: [timer] },
    { file_path: file, text: timer.new_string },
  ])
    assert.match(answer(use('NewEditor', input), memory()).deny, /wait-on/);
  // Taking a timer out, and only looking at the file, are not writing one.
  for (const input of [
    { file_path: file, old_string: 'setTimeout(go, 50)', new_string: 'go()' },
    { file_path: file, offset: 1, limit: 50, pages: '1-5' },
  ])
    assert.ok(!(answer(use('NewEditor', input), memory()) || {}).deny);
  const prove = `${WT}\\src\\__tests__\\a.test.ts`;
  assert.strictEqual(
    answer(use('NewViewer', { file_path: prove, limit: 5 }), memory()),
    null,
  );
  assert.match(
    answer(use('NewEditor', { file_path: prove, text: 'x' }), memory()).say,
    /prove-tests/,
  );
});
test('a session that has the skills is told so, so it never offers them', () => {
  for (const source of ['startup', 'resume', 'clear', 'compact']) {
    const hook = spawnSync(
      process.execPath,
      [path.join(__dirname, 'devtoolbox.cjs')],
      {
        input: JSON.stringify({ hook_event_name: 'SessionStart', source }),
        encoding: 'utf8',
      },
    );
    assert.match(
      JSON.parse(hook.stdout).hookSpecificOutput.additionalContext,
      /fluideq-devtoolbox is installed/,
    );
  }
  assert.strictEqual(
    answer({ hook_event_name: 'SessionStart', source: 'startup' }, memory()),
    null,
  );
});
test('a cleared session forgets', () => {
  const m = memory();
  answer(jest, m);
  answer({ hook_event_name: 'SessionStart', source: 'clear' }, m);
  assert.match(answer(jest, m).deny, /run-jest/);
});

const REFUSED = [
  ['worktree-remove', 'git worktree remove .claude/worktrees/x', MAIN],
  [
    'worktree-remove',
    'git -C C:/dev/FluidEQ worktree remove --force .claude/worktrees/x',
    MAIN,
  ],
  [
    'worktree-remove',
    "cat > msg <<'EOF'\ngit worktree remove x\nEOF\ngit worktree remove y",
    MAIN,
  ],
  ['recursive-delete', 'rm -rf C:/dev/FluidEQ/.claude/worktrees/x', MAIN],
  ['recursive-delete', 'rm -rf node_modules', WT],
  [
    'recursive-delete',
    'Remove-Item -Recurse -Force "C:\\dev\\FluidEQ\\.claude\\worktrees\\x"',
    MAIN,
  ],
  [
    'recursive-delete',
    'cmd /c rd /s /q C:\\dev\\FluidEQ\\.claude\\worktrees\\x',
    MAIN,
  ],
  [
    'recursive-delete',
    "[IO.Directory]::Delete('C:\\dev\\FluidEQ\\.claude\\worktrees\\x', $true)",
    MAIN,
  ],
  [
    'recursive-delete',
    "node -e \"require('fs').rmSync('.claude/worktrees/x', { recursive: true })\"",
    MAIN,
  ],
  ['recursive-delete', 'rm -rf C:/.pnpm-store-old', MAIN],
  ['robocopy-purge', 'robocopy C:\\empty C:\\x /MIR /XJ', MAIN],
  ['robocopy-purge', 'robocopy a b /E /PURGE', MAIN],
  ['skip-hook', 'git commit --no-verify -m x', MAIN],
  ['skip-hook', 'git commit -n -F msg.txt', MAIN],
  ['skip-hook', 'git push --no-verify origin main', MAIN],
];
const ALLOWED = [
  [
    'git commit -m "never git worktree remove, never rm -rf .claude/worktrees/x"',
    MAIN,
  ],
  [
    "cat > msg <<'EOF'\nDo not git worktree remove; git commit --no-verify is wrong\nEOF",
    MAIN,
  ],
  ['rm -rf dist', WT],
  ['rm -rf node_modules', MAIN],
  ['rm -f node_modules/.cache/thing', WT],
  ['echo "rm -rf .claude/worktrees/x"', MAIN],
  ['robocopy a b /E', MAIN],
  ['node safe-delete.cjs C:/dev/FluidEQ/.claude/worktrees/x', MAIN],
  ['git worktree prune', MAIN],
  ['git push', WT],
  ['git stash', MAIN],
  ['git log --grep=--no-verify --oneline', WT],
];
test('the guard refuses each dangerous command, and lets the closest safe ones through', () => {
  for (const [rule, command, cwd] of REFUSED) {
    const got = guard.decide(guard.rules, command, cwd);
    assert.ok(got, `not refused: ${command}`);
    assert.strictEqual(got.id, rule, command);
  }
  for (const [command, cwd] of ALLOWED)
    assert.strictEqual(
      guard.decide(guard.rules, command, cwd),
      null,
      `wrongly refused: ${command}`,
    );
  assert.deepStrictEqual(
    [...new Set(REFUSED.map(([id]) => id))].sort(),
    guard.rules.map((r) => r.id).sort(),
  );
});

test('as a hook: one line of JSON, silence, and silence on anything it cannot read', () => {
  const session = `doorman-test-${process.pid}`;
  const hook = (payload) =>
    spawnSync(process.execPath, [path.join(__dirname, 'devtoolbox.cjs')], {
      input: payload,
      encoding: 'utf8',
    });
  try {
    const first = hook(JSON.stringify({ ...jest, session_id: session }));
    assert.strictEqual(
      JSON.parse(first.stdout).hookSpecificOutput.permissionDecision,
      'deny',
    );
    assert.strictEqual(
      hook(JSON.stringify({ ...jest, session_id: session })).stdout,
      '',
    );
    const said = JSON.parse(
      hook(
        JSON.stringify({
          hook_event_name: 'UserPromptSubmit',
          prompt: 'no sound',
          session_id: session,
        }),
      ).stdout,
    );
    assert.match(said.hookSpecificOutput.additionalContext, /audio-trouble/);
    for (const bad of [
      'not json',
      '{}',
      JSON.stringify({ hook_event_name: 'PreToolUse' }),
    ]) {
      const r = hook(bad);
      assert.strictEqual(r.status, 0);
      assert.strictEqual(r.stdout, '');
    }
  } finally {
    const dir = path.join(os.tmpdir(), 'fluideq-devtoolbox', session);
    for (const f of fs.existsSync(dir) ? fs.readdirSync(dir) : [])
      fs.unlinkSync(path.join(dir, f));
    if (fs.existsSync(dir)) fs.rmdirSync(dir);
  }
});
