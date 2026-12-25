/* FluidEQ — GPL-3.0-or-later. Throwaway: never merged. */
// The engine this tree builds, on a real output of sixteen channels: a tone on
// one channel at a time, and what each channel of that output then plays.
const { spawn, spawnSync } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');

const [probe, engine] = process.argv.slice(2).map((one) => path.resolve(one));
const DEVICE = 'BlackHole 16ch';
const ask = (file, ...args) => {
  const ran = spawnSync(file, args, { encoding: 'utf8', timeout: 30000 });
  return `${ran.stdout ?? ''}${ran.stderr ?? ''}${ran.error ? ` [${ran.error.code}]` : ''}`.trimEnd();
};
const say = (title, text = '') => console.log(`\n== ${title}\n${text}`);
let failed = 0;
const check = (what, ok) => {
  failed += ok ? 0 : 1;
  console.log(`${ok ? 'ok   ' : 'FAIL '} ${what}`);
};

say('outputs', ask(probe, 'list'));
say('which number a tap knows a stream by', ask(probe, 'taps', DEVICE));
const outputs = JSON.parse(ask(engine, '--list-outputs'));
console.log(JSON.stringify(outputs));
const { uid } = outputs.find((one) => one.name === DEVICE);
const before = outputs.find((one) => one.isDefault);
const digest = crypto.createHash('sha256').update(uid).digest('hex').toUpperCase();
const guid = [digest.slice(0, 8), digest.slice(8, 12), digest.slice(12, 16), digest.slice(16, 20), digest.slice(20, 32)].join('-');
say('permission', ask(engine, '--audio-permission'));
say('default output', ask(engine, '--set-default-output', uid) || 'set');

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'feq-'));
const config = path.join(root, 'config');
fs.mkdirSync(config);
const put = (name, text) => {
  fs.writeFileSync(path.join(root, 'aside'), text);
  fs.renameSync(path.join(root, 'aside'), path.join(config, name));
};
const status = () => {
  try {
    return JSON.parse(fs.readFileSync(path.join(root, `status-{${guid}}.json`), 'utf8'));
  } catch {
    return {};
  }
};
const brief = () => {
  const { carried, processing, channels, room, reason } = status();
  return JSON.stringify({ carried, processing, channels, room, reason });
};

let log = '';
const news = new EventTarget();
const tell = () => news.dispatchEvent(new Event('news'));
/** Until it holds, looked at whenever the engine says or writes something. */
const until = (what, holds, limit = 20000) =>
  new Promise((resolve) => {
    const began = Date.now();
    let settled = false;
    const settle = (ok) => {
      if (settled) return;
      settled = true;
      news.removeEventListener('news', look);
      check(ok ? `${what} (${Date.now() - began} ms)` : `${what} (never; ${brief()})`, ok);
      resolve(ok);
    };
    const look = () => holds() && settle(true);
    AbortSignal.timeout(limit).addEventListener('abort', () => settle(holds()));
    news.addEventListener('news', look);
    look();
  });
const heard = () => {
  const text = ask(probe, 'record', DEVICE, '16');
  const levels = text.trim().split(/\s+/).map(Number);
  return { text, levels };
};
/** The engine says it is playing, and nothing since that it rests. */
const engaged = () => log.lastIndexOf('processing every app') > Math.max(log.lastIndexOf('nothing is playing'), log.lastIndexOf('the output changed'), log.lastIndexOf('nothing to process'));
let engineRuns = false;
const tones = async (channels, during) => {
  const child = spawn(probe, ['play', DEVICE, channels.join(',')], { stdio: ['pipe', 'pipe', 'inherit'] });
  const said = () => new Promise((resolve) => child.stdout.once('data', resolve));
  await said();
  if (engineRuns) await until('at rest while an app is only open', () => !engaged());
  child.stdin.write('\n');
  await said();
  try {
    if (engineRuns) await until('an app that was open starts to play, and the engine takes it', engaged);
    return await during();
  } finally {
    child.stdin.end();
    await new Promise((resolve) => child.once('exit', resolve));
  }
};
const near = (one, wanted, by = 1) => Math.abs(one - wanted) <= by;

(async () => {
  const bare = await tones([0, 1], async () => heard());
  say('no engine, a tone on 1 and 2', bare.text);
  check('the tone is heard as it is played', near(bare.levels[0], 0) && near(bare.levels[1], 0));

  put('config.txt', 'Device: all\nFilter: ON PK Fc 1000 Hz Gain -6 dB Q 1\n');
  const running = spawn(engine, ['--config', config], { stdio: ['pipe', 'inherit', 'pipe'] });
  running.stderr.on('data', (chunk) => {
    log += chunk;
    process.stdout.write(chunk);
    tell();
  });
  fs.watch(root, tell);
  await until('the engine is up', () => /work to do/.test(log));
  engineRuns = true;

  /** One tone at a time: 6 dB down on its own channel, nothing on the rest. */
  const each = async (channels, title) => {
    for (const channel of channels) {
      await tones([channel], async () => {
        heard();
        const { text, levels } = heard();
        console.log(`${title}, tone on ${channel + 1}: ${text}   ${brief()}`);
        check(`${title}: channel ${channel + 1} alone, 6 dB down`,
          near(levels[channel], -6) && levels.every((one, at) => at === channel || one < -60));
      });
    }
  };

  say('as the output comes, sixteen named channels');
  await each([0, 1, 2, 3, 4, 5], 'as it comes');

  say('set up as 5.1 while the engine runs', ask(probe, 'speakers', DEVICE, '1,2,3,4,5,6', '16'));
  await until('the engine follows', () => /is set up as 5\.1/.test(log));
  await each([0, 1, 2, 3, 4, 5], '5.1');
  await tones([8], async () => {
    heard();
    const { text, levels } = heard();
    console.log(`tone on 9, which is nobody's: ${text}   ${brief()}`);
    check('a channel that is nobody\'s plays as it came',
      near(levels[8], 0) && levels.every((one, at) => at === 8 || one < -60));
  });

  say('the Room on');
  const line = [...fs.readFileSync('native/system-apo/tests/dsp_reference_line.h', 'utf8').matchAll(/"([-0-9. ]+)"/g)].map((m) => m[1]).join('').trim().split(/\s+/);
  const lead = Number(/FEQ_CHAIN_PARAM_LEAD (\d+)/.exec(fs.readFileSync('native/dsp-core/include/fluideq/chain.h', 'utf8'))[1]);
  line[2] = '0';
  line[lead - 45] = '1';
  put('config.txt', 'Device: all\nPreamp: 0 dB\n');
  put(`fluideq-room-head-${guid.toLowerCase()}.txt`, fs.readFileSync('assets/room/heads/medium.txt', 'utf8'));
  put(`fluideq-dsp-${guid.toLowerCase()}.txt`, `# FluidEQ Engine DSP chain v1\r\n${line.join(' ')}\r\n`);
  await tones([0, 1], async () => {
    await until('a song on 5.1 is stereo in front', () => status().room === 'front-stage');
    console.log(`Room, tone on 1 and 2: ${heard().text}   ${brief()}`);
  });
  for (const [channel, side] of [[2, 'centre'], [4, 'left'], [5, 'right']]) {
    await tones([channel], async () => {
      await until(`a tone on ${channel + 1} is 5.1`, () => status().room === '5.1');
      heard();
      const { text, levels } = heard();
      console.log(`Room, tone on ${channel + 1}: ${text}   ${brief()}`);
      const lean = levels[0] - levels[1];
      check(`heard ${side}, on the two ears alone`,
        (side === 'centre' ? Math.abs(lean) < 1 : side === 'left' ? lean > 3 : lean < -3) &&
          levels[0] > -40 && levels.slice(2).every((one) => one < -60));
    });
  }
  await tones([0, 1], () => until('a song after the film is stereo again', () => status().room === 'front-stage', 30000));

  say('set up as stereo while the engine runs', ask(probe, 'speakers', DEVICE, '1,2', '16'));
  fs.unlinkSync(path.join(config, `fluideq-dsp-${guid.toLowerCase()}.txt`));
  put('config.txt', 'Device: all\nFilter: ON PK Fc 1000 Hz Gain -6 dB Q 1\n');
  const pair = async (left, right) =>
    tones([left, right], async () => {
      await until('two channels again', () => status().channels === 2 && status().carried === true);
      heard();
      const { text, levels } = heard();
      console.log(`stereo on sixteen, tone on ${left + 1} and ${right + 1}: ${text}   ${brief()}`);
      check('a song at its own level, 6 dB down by the EQ alone',
        near(levels[left], -6) && near(levels[right], -6) &&
          levels.every((one, at) => at === left || at === right || one < -60));
    });
  await pair(0, 1);
  say('stereo on 3 and 4', ask(probe, 'pair', DEVICE, '3', '4'));
  await pair(2, 3);
  ask(probe, 'pair', DEVICE, '1', '2');

  say('an output of two channels, as Macs have');
  const narrow = outputs.find((one) => one.name === 'Null Audio Device');
  if (narrow) {
    const twoGuid = crypto.createHash('sha256').update(narrow.uid).digest('hex').toUpperCase();
    ask(engine, '--set-default-output', narrow.uid);
    await until('the engine follows the default output', () => log.lastIndexOf('Null Audio Device') > log.lastIndexOf('BlackHole 16ch'));
    const child = spawn(probe, ['play', 'Null Audio Device', '0,1'], { stdio: ['pipe', 'pipe', 'inherit'] });
    await new Promise((resolve) => child.stdout.once('data', resolve));
    child.stdin.write('\n');
    const file = fs.readdirSync(root).find((one) => one.startsWith(`status-{${twoGuid.slice(0, 8)}`));
    await until('its stereo mix carries the song', () => {
      try {
        const now = JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
        return now.carried === true && now.channels === 2;
      } catch {
        return false;
      }
    });
    child.stdin.end();
    await new Promise((resolve) => child.once('exit', resolve));
    ask(engine, '--set-default-output', uid);
  }

  engineRuns = false;
  running.stdin.end();
  await new Promise((resolve) => running.once('exit', resolve));
  const after = await tones([0, 1], async () => heard());
  say('the engine gone, a tone on 1 and 2', after.text);
  check('the sound is itself again', near(after.levels[0], 0));
  console.log(`\n${failed === 0 ? 'EVERY CHECK PASSED' : `${failed} FAILED`}`);
})()
  .catch((error) => {
    failed += 1;
    console.error(error);
  })
  .finally(() => {
    // The tests after this one play on the output this Mac came with.
    if (before) ask(engine, '--set-default-output', before.uid);
    process.exit(failed === 0 ? 0 : 1);
  });
