// The page's own sound (stage 18; js/music.js, js/radio.js): a browser only; nothing is asked for while it is off or before a click; files that are not
// there are no error and nothing can be switched on without them; the user's own music silences it; the fight has its own.
const { test, expect } = require('./support/harness');
const fs = require('fs');

const asked = wp => {
  const l = [];
  wp.page.on('request', r => {
    const m = /assets\/audio\/([^?]+)/.exec(r.url());
    if (m) l.push(m[1]);
  });
  return l;
};
/* MUSIC's own clock (its interval runs on the real one) */
const until = (wp, fn, ms = 20000, arg = null) => wp.page.waitForFunction(fn, arg, { timeout: ms, polling: 50 });

test('every sound of the list is there, as an mp3 and as a script', () => {
  const src = fs.readFileSync('assets/audio/tracks.js', 'utf8'),
    { AUDIO_FILES, AUDIO_V } = new Function(src + ';return { AUDIO_FILES, AUDIO_V };')();
  expect(AUDIO_V).toBeGreaterThan(0);
  for (const k of ['calm', 'fight', 'radioCalm', 'radioFight', 'voice'])
    expect(AUDIO_FILES[k].length, k).toBeGreaterThan(2);
  const named = new Set();
  for (const f of Object.values(AUDIO_FILES).flat()) {
    named.add(f.f);
    const mp3 = fs.readFileSync('assets/audio/' + f.f),
      js = fs.readFileSync('assets/audio/' + f.f + '.js', 'latin1');
    expect(js.startsWith(`AUDIODATA('${f.f}','audio/mpeg','`), f.f).toBe(true);
    expect(js.length, f.f + ': the script is the mp3').toBe(
      `AUDIODATA('${f.f}','audio/mpeg','');\n`.length + Math.ceil(mp3.length / 3) * 4
    );
  }
  for (const f of fs.readdirSync('assets/audio'))
    if (f !== 'tracks.js') expect(named.has(f.replace(/\.js$/, '')), f + ' is in the list').toBe(true);
  for (const on of ['course', 'reroute', 'accept'])
    expect(
      AUDIO_FILES.voice.some(f => f.on === on),
      on
    ).toBe(true);
  for (const f of [...AUDIO_FILES.radioCalm, ...AUDIO_FILES.radioFight])
    for (const r of f.runs) for (const [at, len] of r) expect(at >= 0 && len > 200 && len < 18000, f.f).toBe(true);
  const readme = fs.readFileSync('README.md', 'utf8');
  for (const f of [...AUDIO_FILES.calm, ...AUDIO_FILES.fight])
    if (f.lic !== 'ours') expect(readme, f.title + ' credited').toContain(f.title);
});

test('in Wallpaper Engine, or with the sound off, not a file is asked for', async ({ wp }) => {
  const l = asked(wp);
  await wp.boot({ query: '?sim=1' });
  await wp.page.mouse.click(400, 300);
  await wp.page.waitForTimeout(1500);
  expect(await wp.run(() => [MUSIC.allowed, MUSIC.state])).toEqual([false, 'idle']);
  expect(l).toEqual([]);
});

test('with the sound off in the settings not a file is asked for', async ({ wp }) => {
  const l = asked(wp);
  await wp.page.addInitScript(() => {
    sessionStorage.setItem('__t_boot', '1'); // the harness clears nothing
    localStorage.setItem('eftf.settings', JSON.stringify({ sound: { music: false, radio: false, voice: false } }));
  });
  await wp.boot({ query: '?sim=1&sound=1&cfg=1', we: false });
  await wp.page.mouse.click(400, 300);
  await wp.page.waitForTimeout(1500);
  expect(await wp.run(() => MUSIC.set.music)).toBe(false);
  expect(l, 'not even the list').toEqual([]);
});

test('after a click: calm music and chatter, the fight its own, an order answered, silent under music of the user’s', async ({
  wp
}) => {
  const l = asked(wp);
  await wp.boot({ query: '?sim=1&sound=1&cfg=1', we: false });
  await wp.page.waitForTimeout(800);
  expect(
    l.filter(f => f !== 'tracks.js'),
    'before a click: the list alone'
  ).toEqual([]);
  await wp.page.mouse.click(400, 300);
  await until(wp, () => MUSIC.ch.music && MUSIC.ch.music.el && MUSIC.ch.music.el.currentTime > 0.3 && RADIO.said > 0);
  expect(await wp.run(() => [MUSIC.ch.music.f.f.startsWith('calm_'), RADIO.mood, MUSIC.ch.music.heard])).toEqual([
    true,
    'calm',
    false
  ]);
  await wp.run(() => MUSIC.say('course'));
  await until(wp, () => MUSIC.ch.voice && MUSIC.ch.voice.el && MUSIC.ch.voice.el.currentTime > 0.1);
  expect(await wp.run(() => MUSIC.duck)).toBeLessThan(1);
  // a mission done: a voice says so
  await wp.run(() => SIM.S.done++);
  await until(
    wp,
    () => MUSIC.ch.voice && MUSIC.ch.voice.f.on === 'done' && MUSIC.ch.voice.el && MUSIC.ch.voice.el.currentTime > 0.1
  );
  // a fight: its music, and the guns hear it
  await wp.run(() => {
    MUSIC.fighting = () => true;
    window.fed = 0;
    const f = AUD.feed;
    AUD.feed = function (a) {
      window.fed++;
      return f.call(this, a);
    };
  });
  await until(
    wp,
    () =>
      MUSIC.ch.music &&
      MUSIC.ch.music.f.f.startsWith('fight_') &&
      window.fed > 3 &&
      RADIO.mood === 'fight' &&
      RADIO.pack.fight
  );
  // the user's own music: ours dies away
  await wp.run(() => (AUD.demo = 124));
  await until(wp, () => !MUSIC.ch.music && !MUSIC.dying.length && RADIO.bus.gain.value < 0.01);
  await wp.run(() => (AUD.demo = 0));
  await until(wp, () => MUSIC.ch.music && MUSIC.ch.music.el && RADIO.bus.gain.value > 0.05);
  // switched off: silent
  await wp.run(() => Object.assign(MUSIC.set, { music: false, radio: false, voice: false }));
  await until(wp, () => !MUSIC.ch.music && !MUSIC.dying.length && RADIO.bus.gain.value < 0.01);
});

test('the net is livelier at times, quiet at others; every run of a pack once before another pack', async ({ wp }) => {
  await wp.boot({ query: '?sim=1&sound=1&cfg=1', we: false });
  const r = await wp.run(() => {
    // its own clock, nothing sounding: an hour in a blink
    const R = RADIO,
      at = [];
    let t = 0;
    R.ctx = { currentTime: 0 };
    R.bus = { gain: { setTargetAtTime() {} } };
    R.tone = () => {};
    const seen = new Set();
    let twice = 0;
    R.say = p => {
      at.push(t);
      const k = R.pack[R.mood].f.f + p[0];
      if (seen.has(k)) twice++;
      seen.add(k);
      return p[1] / 1000;
    };
    R.fetch = function (m) {
      if (this.next[m]) return;
      const all = AUDIO_FILES[m === 'fight' ? 'radioFight' : 'radioCalm'];
      this.n = (this.n || 0) + 1;
      const f = all[this.n % all.length];
      this.next[m] = { f, bag: f.runs.slice() };
    };
    return MUSIC.ask().then(() => {
      const out = {};
      for (const m of ['calm', 'fight']) {
        at.length = 0;
        seen.clear();
        twice = 0;
        R.far = 1e9; // the far net says phrases over again on purpose
        for (let i = 0; i < 36000; i++) (R.tick(0.1, true, m, 1, false), (t += 0.1));
        const min = new Array(60).fill(0);
        for (const x of at) min[Math.min(59, Math.floor((x - at[0]) / 60))]++;
        min.sort((a, b) => a - b);
        out[m] = { n: at.length, lo: min[6], hi: min[53], twice };
      }
      return out;
    });
  });
  console.log(JSON.stringify(r));
  expect(r.calm.hi, 'calm: a busy minute against a quiet one').toBeGreaterThan(r.calm.lo * 2);
  expect(r.fight.n, 'a fight talks more').toBeGreaterThan(r.calm.n * 1.5);
  expect([r.calm.twice, r.fight.twice], 'an hour without a repeat').toEqual([0, 0]);
});

test('a copy without the sounds: no error, nothing to switch on', async ({ wp, errors }) => {
  await wp.page.route(/assets\/audio\//, r => r.abort());
  await wp.boot({ query: '?sim=1&sound=1&cfg=1', we: false });
  await wp.page.mouse.click(400, 300);
  await wp.run(() => document.getElementById('cfgGear').click());
  await until(wp, () => MUSIC.state === 'none');
  expect(
    await wp.run(() => [...document.querySelectorAll('.cfg-ctl[data-s]')].map(c => [c.disabled, c.checked]))
  ).toEqual([
    [true, false],
    [true, false],
    [true, false]
  ]);
  await wp.run(() => MUSIC.say('course')); // and an order is no error
  // the browser's own line about the list it did not find is all there is
  const own = errors.filter(e => !/Failed to load resource/.test(e));
  errors.length = 0;
  expect(own).toEqual([]);
});

test('one track after another: each once before any again; silent while the page is hidden (a telephone locked), on from there when shown', async ({
  wp
}) => {
  await wp.boot({ query: '?sim=1&sound=1&cfg=1', we: false });
  await wp.page.mouse.click(400, 300);
  await until(wp, () => MUSIC.ch.music && MUSIC.ch.music.el && MUSIC.ch.music.el.currentTime > 0.3);
  // the order: a shuffled bag
  const order = await wp.run(() => {
    const n = MUSIC.list('calm').length,
      a = [];
    MUSIC.bags.calm = []; // a round begins
    for (let i = 0; i < n * 3; i++) a.push(MUSIC.pick('calm').f);
    return { n, a };
  });
  for (let r = 0; r < 3; r++) expect(new Set(order.a.slice(r * order.n, (r + 1) * order.n)).size).toBe(order.n);
  for (let i = 1; i < order.a.length; i++) expect(order.a[i]).not.toBe(order.a[i - 1]);
  // a play() stopped before it began is no lock
  await wp.run(() => {
    const p = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      HTMLMediaElement.prototype.play = p;
      return Promise.reject(new DOMException('interrupted', 'AbortError'));
    };
    MUSIC.stop('music');
  });
  await until(wp, () => MUSIC.ch.music && MUSIC.ch.music.el && MUSIC.ch.music.el.currentTime > 0.1);
  expect(await wp.run(() => MUSIC.locked)).toBeFalsy();
  // hidden (a telephone locked): silent, paused where it was, nothing new begun; shown: on from there
  const hide = h =>
    wp.run(h => {
      Object.defineProperty(document, 'hidden', { get: () => h, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    }, h);
  await hide(true);
  await wp.page.waitForTimeout(400);
  const was = await wp.run(() => [
    MUSIC.ch.music.f.f,
    MUSIC.ch.music.el.paused,
    MUSIC.ch.music.el.currentTime,
    MUSIC.ctx.state
  ]);
  expect(was[1], 'the music paused').toBe(true);
  expect(was[3], 'the radio asleep').toBe('suspended');
  await wp.page.waitForTimeout(2500);
  expect(await wp.run(() => [MUSIC.ch.music.f.f, MUSIC.ch.music.el.paused, MUSIC.ch.music.el.currentTime])).toEqual([
    was[0],
    true,
    was[2]
  ]);
  await wp.run(() => MUSIC.say('course'));
  expect(await wp.run(() => !!MUSIC.ch.voice), 'no voice while hidden').toBe(false);
  await hide(false);
  await until(
    wp,
    a => MUSIC.ch.music && MUSIC.ch.music.f.f === a && !MUSIC.ch.music.el.paused && MUSIC.ctx.state === 'running',
    5000,
    was[0]
  );
  expect(await wp.run(() => MUSIC.ch.music.el.currentTime)).toBeGreaterThanOrEqual(was[2]);
});
