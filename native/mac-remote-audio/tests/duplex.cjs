/* FluidEQ — GPL-3.0-or-later */
const assert = require('node:assert/strict');
const { spawn, spawnSync } = require('node:child_process');
const readline = require('node:readline');
const [helperPath, sourcePath, enginePath, volumePath] = process.argv.slice(2);
const volumeClient = require('../../mac-volume/tests/client.cjs');
const probe = require('./probe.cjs');
// A larger but still quiet probe provides headroom over unrelated video/music
// in the explicit volume sweep. The original no-feedback check is unchanged.
const probeAmplitude = volumePath ? 0.01 : 0.002;
const ask = (executable, question) => {
  const answer = spawnSync(executable, [question], { encoding: 'utf8' });
  assert.equal(answer.status, 0, answer.stderr);
  return answer.stdout.trim();
};
const skip = (reason) => {
  console.log(`SKIP: ${reason}`);
  process.exit(77);
};
// A headless runner cannot answer a first-use permission prompt. The app's
// permission flow is verified interactively; this regression requires a grant.
if (ask(enginePath, '--audio-permission') !== 'granted') {
  skip(
    'System Audio Recording permission is not granted to this test launcher',
  );
}
// The engine's word counts the screen's list as well, and with that one alone
// macOS still asks. GitHub's Mac allows its agent the screen and not the sound:
// the question stood on a screen with nobody at it, and Core Audio held the
// helper's capture behind it for 90 seconds. Where somebody can answer, this
// test still runs.
const sound = ask(sourcePath, '--sound-permission');
if (sound === 'denied') {
  skip('macOS was told not to let this test launcher record the sound');
}
if (sound !== 'granted' && process.env.CI) {
  skip(
    'macOS would ask whether this test launcher may record the sound, and nobody can answer on a CI machine',
  );
}
const outputs = JSON.parse(ask(enginePath, '--list-outputs'));
if (!outputs.some((device) => device.isDefault)) {
  skip('no default Core Audio output');
}

const children = [];
// A high, very quiet probe stays clear of the music already playing on the
// machine; the external-process positive control uses this exact probe too.
const probeHz = 9173;
const start = (executable, args = []) => {
  const child = spawn(executable, args, { stdio: ['pipe', 'pipe', 'pipe'] });
  children.push(child);
  child.stdin.on('error', () => undefined);
  child.stderr.on('data', (bytes) => {
    child.errorText = ((child.errorText ?? '') + bytes.toString()).slice(-8192);
  });
  child.finished = new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('close', (code) => resolve(code));
  });
  return child;
};
const packet = (
  kind,
  id = 0,
  payload = Buffer.alloc(0),
  rate = 0,
  channels = 0,
  frames = 0,
) => {
  const header = Buffer.alloc(24);
  header.writeUInt32LE(0x31504c46);
  header.writeUInt32LE(kind, 4);
  header.writeUInt32LE(id, 8);
  header.writeUInt32LE(rate, 12);
  header.writeUInt16LE(channels, 16);
  header.writeUInt16LE(frames, 18);
  header.writeUInt32LE(payload.length, 20);
  return Buffer.concat([header, payload]);
};

async function run() {
  const volume = volumePath ? await volumeClient(volumePath) : undefined;
  const original = volume?.current();
  const sweeps = [];
  const receivedSweeps = [];
  try {
    const helper = start(helperPath, ['--parent-pid', String(process.pid)]);
    let buffered = Buffer.alloc(0),
      nextId = 0,
      ready,
      refuseReady;
    let measure,
      feed = false,
      sequence = 0,
      sampleAt = 0,
      meterPeak = 0;
    const requests = new Map();
    const readyPromise = new Promise((resolve, reject) => {
      ready = resolve;
      refuseReady = reject;
    });
    const fail = (error) => {
      refuseReady(error);
      requests.forEach((waiter) => waiter.reject(error));
      requests.clear();
      measure?.reject(error);
    };
    const audio = (header, pcm) => {
      const frames = header.readUInt16LE(18),
        rate = header.readUInt32LE(12);
      if (measure) {
        measure.probe ??= probe(rate, measure.seconds, probeHz);
        if (measure.probe.push(pcm, frames)) {
          const result = measure.probe.result();
          const done = measure.resolve;
          measure = undefined;
          done(result);
        }
      }
      if (feed) pushTone(Math.round((frames * 48000) / rate));
    };
    const pushTone = (frames) => {
      const body = Buffer.alloc(4 + frames * 8);
      body.writeUInt32LE(sequence++);
      for (let f = 0; f < frames; ++f) {
        const value =
          probeAmplitude *
          Math.sin((2 * Math.PI * probeHz * sampleAt++) / 48000);
        body.writeFloatLE(value, 4 + f * 8);
        body.writeFloatLE(-value, 8 + f * 8);
      }
      helper.stdin.write(packet(2, 1, body, 48000, 2, frames));
    };
    helper.stdout.on('data', (bytes) => {
      try {
        buffered = Buffer.concat([buffered, bytes]);
        while (buffered.length >= 24) {
          assert.equal(buffered.readUInt32LE(0), 0x31504c46);
          const size = buffered.readUInt32LE(20);
          assert.ok(size <= 8192 * 8 * 4);
          if (buffered.length < 24 + size) return;
          const h = buffered.subarray(0, 24),
            payload = buffered.subarray(24, 24 + size);
          buffered = buffered.subarray(24 + size);
          const kind = h.readUInt32LE(4),
            id = h.readUInt32LE(8);
          if (kind === 1) ready();
          if (kind === 3) {
            const waiter = requests.get(id);
            requests.delete(id);
            if (h.readUInt32LE(12) >= 0x80000000)
              waiter?.reject(
                new Error(`Native request failed: ${helper.errorText ?? ''}`),
              );
            else waiter?.resolve();
          }
          if (kind === 10) audio(h, payload);
          if (kind === 5)
            meterPeak = Math.max(meterPeak, payload.readDoubleLE(8));
          if (kind === 9 || kind === 4)
            throw new Error(`Native audio failed: ${helper.errorText ?? ''}`);
        }
      } catch (error) {
        fail(error);
        helper.kill();
      }
    });
    helper.finished.then((code) => {
      fail(
        new Error(`Native helper exited ${code}: ${helper.errorText ?? ''}`),
      );
    }, fail);
    const request = (kind, body) =>
      new Promise((resolve, reject) => {
        const id = ++nextId;
        requests.set(id, { resolve, reject });
        helper.stdin.write(packet(kind, id, body));
      });
    const level = (seconds) =>
      new Promise((resolve, reject) => {
        assert.equal(measure, undefined);
        measure = { seconds, resolve, reject };
      });
    await readyPromise;
    const source = start(
      sourcePath,
      volumePath ? [String(probeAmplitude)] : [],
    );
    const lines = readline.createInterface({ input: source.stdout });
    const seen = [],
      waiters = [];
    lines.on('line', (line) => {
      const waiter = waiters.shift();
      if (waiter) waiter(line);
      else seen.push(line);
    });
    const line = () =>
      Promise.race([
        seen.length
          ? Promise.resolve(seen.shift())
          : new Promise((resolve) => waiters.push(resolve)),
        source.finished.then((code) => {
          throw new Error(
            `Positive control exited ${code}: ${source.errorText ?? ''}`,
          );
        }),
      ]);
    assert.equal(await line(), 'ready');
    source.stdin.write('start\n');
    assert.match(await line(), /^playing /);
    // The capture is opened with Core Audio's auto start, which by Apple's header
    // waits for the first sound of another process. This test measured silence
    // first, and on GitHub's Mac, where nothing plays, it never ended (every run
    // from 2026-10 to 2026-12, the last with the permission there). So the
    // control's own tone comes before the capture, and stops before the silence
    // is measured.
    await request(8, Buffer.from('lan'));
    await level(0.15);
    source.stdin.write('stop\n');
    assert.equal(await line(), 'stopped');
    await level(0.2);
    const baseline = await level(3);
    await request(1);
    for (let n = 0; n < 8; ++n) pushTone(240);
    feed = true;
    await level(0.2);
    const receivedLeak = await level(3);
    assert.ok(
      meterPeak > 0.001,
      `Positive playback control never rendered: ${meterPeak}`,
    );
    feed = false;
    await request(7);
    await level(0.15);

    source.stdin.write('start\n');
    assert.match(await line(), /^playing /);
    await level(0.2);
    const ownSource = await level(3);
    if (volume) {
      assert.ok(
        original?.canSet && original.canMute,
        'Default output cannot support the requested volume/mute sweep',
      );
      const external = await volumeClient(volumePath);
      try {
        for (const [requested, muted] of [
          [1, false],
          [0.5, false],
          [0, false],
          [0.5, true],
          [0.5, false],
        ]) {
          const applied = await external.command('set', requested);
          await external.command('mute', muted ? 1 : 0);
          await volume.wait(
            (state) =>
              state?.device === applied.device &&
              Math.abs(state.level - applied.level) < 0.0002 &&
              state.muted === muted,
          );
          await level(0.2);
          const sent = await level(3);
          sweeps.push({ requested, applied: applied.level, muted, sent });
          assert.ok(
            Math.abs(sent / ownSource - 1) < 0.02,
            `Local output changed outgoing PCM: ${JSON.stringify({ ownSource, sweeps })}`,
          );
        }
        source.stdin.write('stop\n');
        assert.equal(await line(), 'stopped');
        await level(0.2);
        for (const [requested, muted] of [
          [1, false],
          [0.5, false],
          [0, false],
          [0.5, true],
          [0.5, false],
        ]) {
          await external.command('set', requested);
          await external.command('mute', muted ? 1 : 0);
          meterPeak = 0;
          await request(1);
          for (let n = 0; n < 8; ++n) pushTone(240);
          feed = true;
          await level(0.2);
          const leaked = await level(3);
          feed = false;
          await request(7);
          receivedSweeps.push({
            requested,
            muted,
            leaked,
            playbackPeak: meterPeak,
          });
          assert.ok(
            meterPeak > probeAmplitude / 2,
            'Received positive playback control did not render',
          );
          assert.ok(
            leaked < ownSource * 0.01,
            `Received sound leaked at a local volume setting: ${JSON.stringify({ ownSource, receivedSweeps })}`,
          );
          await level(0.2);
        }
      } finally {
        await external.close();
      }
    }
    source.stdin.end('quit\n');
    assert.equal(await source.finished, 0, source.errorText);
    assert.ok(
      ownSource > 0.001,
      `Capture heard no external positive control: ${ownSource}`,
    );
    assert.ok(
      baseline < ownSource * 0.1,
      `Background sound prevents a reliable no-feedback verdict: ${JSON.stringify({ baseline, receivedLeak, ownSource })}`,
    );
    assert.ok(
      receivedLeak < ownSource * 0.01,
      `Received-audio isolation failed: ${JSON.stringify({ baseline, receivedLeak, ownSource, meterPeak })}`,
    );
    await request(9);
    helper.stdin.end(packet(6));
    assert.equal(await helper.finished, 0, helper.errorText);
    console.log(
      JSON.stringify({
        test: 'mac-share-audio',
        baseline,
        receivedLeak,
        ownSource,
        playbackPeak: meterPeak,
        ...(volume ? { volumeSweep: sweeps } : {}),
        ...(volume
          ? { receivedSweep: receivedSweeps, restoredFrom: original }
          : {}),
        result: 'PASS',
      }),
    );
  } finally {
    if (volume) {
      // Restore the original device's actual settings, even after a failed
      // measurement. A user-switched output never receives the old values.
      try {
        if (original?.level !== undefined)
          await volume.command('set', original.level, original.device);
        if (original?.muted !== undefined)
          await volume.command('mute', original.muted ? 1 : 0, original.device);
      } finally {
        await volume.close();
      }
    }
  }
}
run()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => {
    children.forEach((child) => {
      if (child.exitCode === null) child.kill();
    });
  });
