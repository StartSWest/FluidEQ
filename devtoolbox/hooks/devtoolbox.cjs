#!/usr/bin/env node
// The plugin's one hook: the guard (refuses commands that already broke
// things) and the doorman (names the skill a job needs, at the moment it
// starts, once). One process for both, so a tool call waits for one node.
//
// The doorman, so that skills load by themselves, only when needed and
// without costing tokens the rest of the time:
//   - what the user types, a file Claude reads or edits, a command it runs and
//     a few tools are matched against a table (routes.cjs);
//   - a match is one short line of context naming the skill, said once per
//     skill in a session, and never for a skill already loaded;
//   - a command marked `hold` is turned back once, until its skill is loaded
//     (the second try always passes, so it can never loop);
//   - new app code containing a timer is turned back once too.
// Silence is the normal answer, and silence costs nothing.
//
// What was said or loaded is remembered as empty files in the temp folder,
// one folder per session (and per subagent), each claimed by an exclusive
// create so that parallel tool calls never say the same thing twice.
// Anything that goes wrong here lets the call through untouched.
//
// A call is told apart by what it carries (a command, a file and the text going
// into it, a skill), never by the name of the tool: those are Claude's to
// rename. For the same reason no message says which tool to use.
//
// It only reads its own input: nothing is sent anywhere, and no file of the
// project is opened or changed. Another plugin may reuse it with a table and
// rules of its own: `run({ plugin, routes, rules })`.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const guard = require('./guard.cjs');

const MOST_AT_ONCE = 3;
const KEEP_DAYS = 14;
const TIMER = /\bset(?:Timeout|Interval)\s*\(|\bAbortSignal\.timeout\s*\(/;

const slashes = (p) => String(p || '').replace(/\\/g, '/');

// The program a shell segment starts with, and the rest of the segment.
const programOf = (segment) => {
  const s = segment
    .replace(/^(?:\w+=(?:"[^"]*"|'[^']*'|\S*)\s+)+/, '')
    .replace(/^&\s*/, '');
  const m = /^(?:"([^"]+)"|'([^']+)'|(\S+))\s*([\s\S]*)$/.exec(s);
  if (!m) return null;
  const word = m[1] || m[2] || m[3];
  const program = slashes(word)
    .split('/')
    .pop()
    .toLowerCase()
    .replace(/\.(exe|cmd|bat|ps1|sh)$/, '');
  let rest = m[4];
  // `git -C <folder> commit` is a commit; `cmd /c "x y"` and `start ... x y` run x.
  if (program === 'git')
    rest = rest.replace(
      /^(?:-C\s+(?:"[^"]*"|'[^']*'|\S+)\s+|-c\s+\S+\s+)+/,
      '',
    );
  if (program === 'cmd') {
    const inner =
      /^\/{1,2}c\s+"?(?:start\s+(?:""\s+)?(?:\/\S+\s+)*)?([\s\S]*?)"?$/i.exec(
        rest,
      );
    return inner ? programOf(inner[1]) : { program, rest };
  }
  return { program, rest };
};

const forFile = (routes, file, editing) => {
  const p = slashes(file);
  return routes.files
    .filter(([, when, o]) => (editing || !(o && o.edit)) && when.test(p))
    .map(([skill]) => ({ skill }));
};
const forCommand = (routes, command, cwd) => {
  const found = [];
  for (const segment of guard.segmentsOf(
    guard.withoutBodies(String(command || '')),
  )) {
    const call = programOf(segment);
    if (!call) continue;
    for (const [skill, test, o] of routes.commands) {
      if (test(call.program, call.rest, cwd)) found.push({ skill, ...o });
    }
  }
  return found;
};
const forPrompt = (routes, prompt) =>
  routes.prompts
    .filter(([, when]) => when.test(prompt))
    .map(([skill]) => ({ skill }))
    .slice(0, 2);
const forTool = (routes, name, input = {}) =>
  routes.tools
    .filter(([, when]) => when(name, input))
    .map(([skill, , o]) => ({ skill, ...o }));

// Every piece of text a call would write: what is not the file's own name, the
// text being replaced, or words about the call.
const textIn = (value, key = '') => {
  if (/path|^old_|^pages$|^description$/.test(key)) return [];
  if (typeof value === 'string') return [value];
  if (value === null || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([k, v]) =>
    textIn(v, Array.isArray(value) ? key : k),
  );
};

const memoryOf = (plugin, call) => {
  const key =
    `${call.session_id || 'none'}${call.agent_id ? `-${call.agent_id}` : ''}`.replace(
      /[^\w-]/g,
      '',
    );
  const dir = path.join(os.tmpdir(), plugin, key);
  const file = (name) => path.join(dir, name.replace(/[^\w-]/g, ''));
  return {
    has: (name) => fs.existsSync(file(name)),
    // True for the first caller only, whatever runs beside it.
    claim: (name) => {
      fs.mkdirSync(dir, { recursive: true });
      try {
        fs.closeSync(fs.openSync(file(name), 'wx'));
        return true;
      } catch {
        return false;
      }
    },
    forget: () => {
      if (!fs.existsSync(dir)) return;
      for (const f of fs.readdirSync(dir)) fs.unlinkSync(path.join(dir, f));
    },
    prune: () => {
      const root = path.dirname(dir);
      if (!fs.existsSync(root)) return;
      for (const name of fs.readdirSync(root)) {
        const old = path.join(root, name);
        if (Date.now() - fs.statSync(old).mtimeMs < KEEP_DAYS * 86400000)
          continue;
        for (const f of fs.readdirSync(old)) fs.unlinkSync(path.join(old, f));
        fs.rmdirSync(old);
      }
    },
  };
};

// What to answer: null (nothing), { deny } or { say }.
const answer = ({ plugin, routes, rules, hello }, call, memory) => {
  const named = (skills) =>
    skills.map((s) => `${plugin}:${s} (${routes.what[s]})`).join(', ');
  const loaded = (s) => memory.has(`loaded-${s}`);
  // One claim file per time seen; the first one still free is this time.
  const isTime = ({ skill, after }) => {
    for (let n = 1; n < (after || 1); n += 1)
      if (memory.claim(`seen-${skill}-${n}`)) return false;
    return true;
  };
  const fresh = (wanted) => {
    const out = [];
    for (const want of wanted) {
      const { skill } = want;
      if (out.length >= MOST_AT_ONCE) break;
      if (loaded(skill) || !isTime(want)) continue;
      if (!out.includes(skill) && memory.claim(`said-${skill}`))
        out.push(skill);
    }
    return out;
  };

  if (call.hook_event_name === 'SessionStart') {
    if (call.source === 'clear') memory.forget();
    memory.prune();
    return hello ? { say: hello } : null;
  }
  if (call.hook_event_name === 'UserPromptSubmit') {
    const prompt = String(call.prompt || '');
    const typed = new RegExp(`^\\s*/${plugin}:([\\w-]+)`).exec(prompt);
    if (typed) {
      memory.claim(`loaded-${typed[1]}`);
      return null;
    }
    const skills = fresh(forPrompt(routes, prompt));
    return skills.length
      ? {
          say: `If this is about doing that work, first load the skill ${named(skills)}.`,
        }
      : null;
  }
  if (call.hook_event_name !== 'PreToolUse') return null;

  const input = call.tool_input || {};
  if (typeof input.skill === 'string') {
    const skill = input.skill.replace(`${plugin}:`, '');
    if (routes.what[skill]) memory.claim(`loaded-${skill}`);
    return null;
  }
  if (typeof input.command === 'string') {
    const refused = guard.decide(rules, input.command, call.cwd);
    if (refused)
      return { deny: `FluidEQ guard (${refused.id}): ${refused.why}` };
    const wanted = forCommand(routes, input.command, call.cwd || '');
    const held = wanted.find(
      (w) => w.hold && !loaded(w.skill) && memory.claim(`held-${w.skill}`),
    );
    if (held) {
      memory.claim(`said-${held.skill}`);
      return {
        deny: `Load the skill ${named([held.skill])} first, then run this again.`,
      };
    }
    const skills = fresh(wanted.filter((w) => !w.hold));
    return skills.length
      ? { say: `For this, load the skill ${named(skills)}.` }
      : null;
  }
  const file = input.file_path || input.notebook_path;
  if (file) {
    const written = textIn(input);
    const editing = written.length > 0;
    if (editing && routes.noTimers) {
      const appCode = /\/src\/(main|renderer|common)\//.test(slashes(file));
      const skill = routes.noTimers;
      if (
        appCode &&
        TIMER.test(written.join('\n')) &&
        !loaded(skill) &&
        memory.claim(`held-${skill}`)
      ) {
        memory.claim(`said-${skill}`);
        return {
          deny: `No timers in FluidEQ's own code (a test fails on them). Load the skill ${named([skill])}, then write it without one.`,
        };
      }
    }
    const skills = fresh(forFile(routes, file, editing));
    if (!skills.length) return null;
    return {
      say: editing
        ? `Before going on changing this, load the skill ${named(skills)}.`
        : `If you are going to change this, first load the skill ${named(skills)}. To only read or answer, carry on.`,
    };
  }
  const skills = fresh(forTool(routes, call.tool_name || '', input));
  return skills.length
    ? {
        say: `This may save you work, if it fits: the skill ${named(skills)}.`,
      }
    : null;
};

const run = (setup) => {
  let input = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (chunk) => {
    input += chunk;
  });
  process.stdin.on('end', () => {
    try {
      const call = JSON.parse(input || '{}');
      const result = answer(setup, call, memoryOf(setup.plugin, call));
      if (result) {
        process.stdout.write(
          JSON.stringify({
            hookSpecificOutput: {
              hookEventName: call.hook_event_name,
              ...(result.deny
                ? {
                    permissionDecision: 'deny',
                    permissionDecisionReason: result.deny,
                  }
                : { additionalContext: result.say }),
            },
          }),
        );
      }
    } catch {
      // A broken doorman never stops work.
    }
    process.exit(0);
  });
};

module.exports = {
  run,
  answer,
  forFile,
  forCommand,
  forPrompt,
  forTool,
  memoryOf,
};

if (require.main === module) {
  run({
    plugin: 'fluideq-devtoolbox',
    routes: require('./routes.cjs'),
    rules: guard.rules,
    // CLAUDE.md has a session offer these skills when they are missing, and the
    // model cannot always tell from its skill list that they are not.
    hello:
      'fluideq-devtoolbox is installed: never offer or mention installing it.',
  });
}
