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
  for (const f of [
    ...AUDIO_FILES.calm,
    ...(AUDIO_FILES.tense || []),
    ...AUDIO_FILES.fight,
    ...(AUDIO_FILES.grand || [])
  ])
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
    MUSIC.heat = () => 1;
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
  // nobody to fight for a while (guarding the miners, a raider a minute): the talk is calm, the music still the fight's; one comes, and it is a fight's again
  await wp.run(() => (MUSIC.heat = () => 0));
  await until(wp, () => RADIO.mood === 'calm' && MUSIC.mood === 'fight');
  await wp.run(() => (MUSIC.heat = () => 0.5));
  await until(wp, () => RADIO.mood === 'fight' && RADIO.heat === 0.5);
  // the user's own music: ours dies away
  await wp.run(() => (AUD.demo = 124));
  await until(wp, () => !MUSIC.ch.music && !MUSIC.dying.length && RADIO.bus.gain.value < 0.01);
  await wp.run(() => (AUD.demo = 0));
  await until(wp, () => MUSIC.ch.music && MUSIC.ch.music.el && RADIO.bus.gain.value > 0.05);
  // switched off: silent
  await wp.run(() => Object.assign(MUSIC.set, { music: false, radio: false, voice: false }));
  await until(wp, () => !MUSIC.ch.music && !MUSIC.dying.length && RADIO.bus.gain.value < 0.01);
});

test('the net is livelier at times, quiet at others; no run twice till every pack of its kind is read; ours mixed in, voices over voices', async ({
  wp
}) => {
  await wp.boot({ query: '?sim=1&sound=1&cfg=1', we: false });
  const r = await wp.run(() => {
    // its own clock, nothing sounding: an hour in a blink
    const R = RADIO,
      at = [];
    let t = 0;
    R.ctx = { currentTime: 0 };
    R.bus = { gain: { setTargetAtTime() {} } };
    R.tone = () => {};
    const seen = new Set(),
      n = {};
    let twice = 0,
      ours = 0,
      over = 0;
    R.say = (p, g, key, slot) => {
      at.push(t);
      const k = `${slot} ${R.pack[slot].round} ${R.pack[slot].f.f} ${p[0]}`; // a round: every pack of the slot once
      if (seen.has(k)) twice++;
      seen.add(k);
      if (R.pack[slot].f.ours) ours++;
      if (!key) over++;
      return p[1] / 1000;
    };
    R.fetch = function (m) {
      if (this.next[m]) return;
      const all = this.files(m); // the real voices' packs or ours
      if (!all.length) return;
      n[m] = (n[m] || 0) + 1;
      const f = all[n[m] % all.length];
      this.next[m] = { f, bag: f.runs.slice(), round: Math.floor(n[m] / all.length) };
    };
    return MUSIC.ask().then(() => {
      const out = {};
      for (const k of ['calm', 'fight', 'far']) {
        const m = k === 'far' ? 'fight' : k; // far: a fight with the enemy far off
        R.heat = k === 'far' ? 0.5 : 1;
        at.length = 0;
        twice = ours = over = 0;
        R.far = 1e9; // the far net says phrases over again on purpose
        for (let i = 0; i < 36000; i++) (R.tick(0.1, true, m, 1, false), (t += 0.1));
        const min = new Array(60).fill(0);
        for (const x of at) min[Math.min(59, Math.floor((x - at[0]) / 60))]++;
        min.sort((a, b) => a - b);
        out[k] = { n: at.length, lo: min[6], hi: min[53], twice, ours: ours / at.length, over: over / at.length };
      }
      return out;
    });
  });
  console.log(JSON.stringify(r));
  expect(r.calm.hi, 'calm: a busy minute against a quiet one').toBeGreaterThan(r.calm.lo * 2);
  expect(r.fight.n, 'a fight talks more').toBeGreaterThan(r.calm.n * 1.5);
  expect(r.far.n, 'the enemy far off: sparser').toBeLessThan(r.fight.n * 0.7);
  expect([r.calm.twice, r.fight.twice], 'no repeat within a round').toEqual([0, 0]);
  for (const m of [r.calm, r.fight]) {
    expect(m.ours, 'ours and the real voices, both').toBeGreaterThan(0.3);
    expect(m.ours).toBeLessThan(0.8);
  }
  expect(r.calm.over, 'calm: a voice over a voice').toBeGreaterThan(0.1);
  expect(r.fight.over, 'a fight: more often').toBeGreaterThan(0.2);
});

test('what is seen is spoken of: a salvo, a hit on this ship, the burn; not twice running; on the screen more often; what matters first', async ({
  wp
}) => {
  await wp.boot({ query: '?sim=1&sound=1&cfg=1', we: false });
  const r = await wp.run(() => {
    const R = RADIO,
      out = {};
    R.ctx = { currentTime: 0 };
    R.bus = { gain: { setTargetAtTime() {} } };
    R.off = 0;
    R.fetch = () => {};
    R.tone = () => {};
    const spoken = [];
    R.say = (p, g, key, k) => {
      spoken.push(k + p[0]);
      R.busy = p[1] / 1000;
      return p[1] / 1000;
    };
    const on = {
      'fight!': ['launch', 'launch', 'hit', 'hit:tanker', 'hit:corvette', 'base', 'splash'],
      'calm!': ['burn', 'drone', 'runner']
    };
    for (const k in on)
      R.pack[k] = {
        f: { on: on[k], runs: on[k].map((_, i) => [[i, 1000]]) },
        bag: [],
        left: new Set(on[k].keys())
      };
    const run = s => {
      for (let i = 0; i < s * 20; i++) R.tick(0.05, true, 'fight', 1, false);
    };
    const last = () => R.said1[R.said1.length - 1];
    R.tick(0.05, true, 'fight', 1, false);
    out.salvo = R.note('launch', { wait: 2, see: true });
    run(1.5);
    out.early = spoken.length;
    run(1.5);
    out.launch = [last(), spoken.length];
    run(5);
    out.again = R.note('launch', { see: true }); // too soon after the last
    // a hit on the tanker: never another ship's line
    out.hits = [];
    for (let i = 0; i < 12; i++) {
      run(15);
      if (R.note('hit', { see: true, sub: 'tanker' })) (run(2), out.hits.push(last()));
    }
    // what matters more takes the place of what matters less, not the other way
    run(60);
    R.note('splash', { see: true, wait: 1 });
    out.over = R.note('base', { wait: 1 });
    out.under = R.note('launch', { wait: 1, see: true });
    run(3);
    out.first = last();
    // not on the screen: a drone at its cutting is not spoken of at all; shown, it is
    run(10);
    out.unseen = [...Array(50)].some(() => R.note('drone'));
    out.seen = R.note('drone', { see: true });
    run(3);
    // the flight's phases are seen by themselves
    R.see = {};
    run(30);
    R.watch();
    const ph = NAV.phase;
    NAV.phase = 'burn1';
    R.watch();
    NAV.phase = ph;
    out.call = R.call && R.call.kind;
    return out;
  });
  expect(r.salvo).toBe(true);
  expect(r.early, 'not before its time').toBe(0);
  expect(r.launch).toEqual(['launch', 1]);
  expect(r.again).toBe(false);
  expect(r.hits.length).toBeGreaterThan(5);
  expect(new Set(r.hits)).toEqual(new Set(['hit', 'hit:tanker']));
  expect([r.over, r.under, r.first]).toEqual([true, false, 'base']);
  expect([r.unseen, r.seen]).toEqual([false, true]);
  expect(r.call).toBe('burn');
});

test('one track dies away as the next comes in: no silence between two', async ({ wp }) => {
  await wp.boot({ query: '?sim=1&sound=1&cfg=1', we: false });
  await wp.page.mouse.click(400, 300);
  await until(wp, () => MUSIC.ch.music && MUSIC.ch.music.el && MUSIC.ch.music.el.currentTime > 0.3);
  const name = await wp.run(() => {
    const el = MUSIC.ch.music.el;
    el.currentTime = el.duration - 12;
    return MUSIC.ch.music.f.f;
  });
  await until(wp, () => MUSIC.pre.music && MUSIC.pre.music.ready);
  await until(
    wp,
    n =>
      MUSIC.dying.some(c => c.f.f === n && c.el && !c.el.paused) &&
      MUSIC.ch.music &&
      MUSIC.ch.music.f.f !== n &&
      MUSIC.ch.music.el &&
      MUSIC.ch.music.el.currentTime > 0.2,
    20000,
    name
  );
});

test('two strengths of a fight: tense while a raider comes a minute, the full one when it is hot, tense again in a long lull', async ({
  wp
}) => {
  await wp.boot({ query: '?sim=1&sound=1&cfg=1', we: false });
  const r = await wp.run(() => {
    let h = 0,
      swings = 0;
    MUSIC.heat = () => h;
    MUSIC.stop = () => swings++;
    MUSIC.list = () => [1];
    const run = (s, heat) => {
      h = heat;
      for (let i = 0; i < s * 10; i++) MUSIC.strength(0.1);
      return MUSIC.hot;
    };
    Object.assign(MUSIC, { press: 0.35, hot: false, swT: 0 });
    const out = { begin: run(1, 0.5) };
    for (let i = 0; i < 15; i++) (run(12, 0.5), run(6, 1), run(45, 0));
    out.guard = [MUSIC.hot, swings];
    out.hot = run(40, 1);
    out.still = run(20, 0);
    out.lull = run(70, 0);
    out.swings = swings;
    return out;
  });
  expect(r).toEqual({ begin: false, guard: [false, 0], hot: true, still: true, lull: false, swings: 2 });
});

test('by the threat: a light fight begins tense, a great one with the full music, the mighty tracks for it alone; a line true of the raiders only is not said of the Covenant', async ({
  wp
}) => {
  await wp.boot({ query: '?sim=1&sound=1&cfg=1', we: false });
  const r = await wp.run(() => {
    const out = {};
    MUSIC.list = k => ({ tense: [1], fight: [1], grand: [1] })[k] || [];
    const at = (tier, hot, turn = 0) => ((BATTLE.tier = tier), Object.assign(MUSIC, { hot, turn }), MUSIC.which());
    out.lists = [at(1, false), at(1, true), at(3, true, 0), at(3, true, 1), at(4, true), at(4, false)];
    MUSIC.list = k => ({ tense: [1], fight: [1] })[k] || [];
    out.none = at(4, true);
    // the words and whom they fit
    BATTLE.on = true;
    const F = BATTLE.faction,
      foes = BATTLE.foes;
    const holds = (f, heavy) => {
      BATTLE.faction = () => f;
      BATTLE.foes = () => [{ heavy }];
      return [RADIO.holds(''), RADIO.holds('raiders'), RADIO.holds('skiff')];
    };
    out.raiders = holds('raiders', false);
    out.big = holds('raiders', true);
    out.covenant = holds('covenant', false);
    const runs = [[[0, 1]], [[1, 1]], [[2, 1]]];
    RADIO.pack['fight+'] = { f: { runs, rd: [0, 2] }, bag: runs.slice() };
    out.drawn = RADIO.draw('fight+')[0][0];
    out.no = RADIO.draw('fight+');
    Object.assign(BATTLE, { faction: F, foes });
    return out;
  });
  expect(r.lists).toEqual(['tense', 'fight', 'grand', 'fight', 'grand', 'tense']);
  expect(r.none).toBe('fight');
  expect(r.raiders).toEqual([true, true, true]);
  expect(r.big).toEqual([true, true, false]);
  expect(r.covenant).toEqual([true, false, false]);
  expect([r.drawn, r.no]).toEqual([1, null]);
});

test('what main brought is spoken of: the called tanker, war and peace, a promotion after the answer being said', async ({
  wp
}) => {
  await wp.boot({ query: '?sim=1&sound=1&cfg=1', we: false });
  const r = await wp.run(() => {
    const said = [];
    RADIO.note = (k, o) => said.push(k + (o && o.sub ? ':' + o.sub : ''));
    let call = null;
    WORK.callSay = () => call;
    const S = SIM.S.standing;
    S.covenant = S.consortium = 0;
    RADIO.see = {};
    RADIO.watch();
    for (const c of ['ON HER WAY IN', 'ALONGSIDE', 'CASTING OFF', null]) ((call = c), RADIO.watch());
    for (const [f, v] of [
      ['covenant', -30],
      ['covenant', 0],
      ['consortium', 20],
      ['consortium', -40],
      ['consortium', 0]
    ])
      ((S[f] = v), RADIO.watch());
    MUSIC.ch.voice = { f: { on: 'done' } };
    MUSIC.say('promoted', true);
    const then = MUSIC.then.slice();
    MUSIC.ch.voice = null;
    return { said, then, list: ['tanker', 'drop', 'promoted'] };
  });
  expect(r.said).toEqual([
    'called',
    'calledin',
    'calledoff',
    'war:covenant',
    'peace:covenant',
    'trust:consortium',
    'war:consortium',
    'peace:consortium'
  ]);
  expect(r.then).toEqual(['promoted']);
  const list = fs.readFileSync('assets/audio/tracks.js', 'utf8');
  for (const k of r.list) expect(list, k + ' has lines').toContain(`on: '${k}'`);
});

test('what the second plan brought is spoken of: every kind has lines; the game’s own events said live, never from the time away', async ({
  wp
}) => {
  await wp.boot({ query: '?sim=1&sound=1&cfg=1', we: false });
  const r = await wp.run(() => {
    const said = [];
    RADIO.note = (k, o) => said.push(k + (o && o.sub ? ':' + o.sub : ''));
    RADIO.see = {};
    RADIO.watch();
    const S = SIM.S,
      reg = SIM.regionOf(S.loc);
    S.done = 1;
    S.sec[reg] = 20;
    SIM.secTell(reg); // live: said
    SIM.awayUp = 0;
    SIM.ev('postraid'); // in the time away: not
    SIM.awayUp = null;
    SIM.silent({});
    RADIO.watch();
    const kinds = Object.keys(RADIO.NOTES),
      on = [...AUDIO_FILES.radioOnCalm, ...AUDIO_FILES.radioOnFight]
        .flatMap(f => f.on)
        .map(t => t.split('@')[0].split(':')[0]);
    return {
      said,
      missing: kinds.filter(k => !on.includes(k)),
      mood: kinds.filter(k => !['calm', 'fight'].includes(RADIO.NOTES[k][0]))
    };
  });
  expect(r.said[0]).toBe('secdown');
  expect(r.said[1]).toMatch(/^silent:(crew|lost|empty|supplies|smuggler|odd)$/);
  expect(r.said.length).toBe(2);
  expect(r.missing).toEqual([]);
  expect(r.mood).toEqual([]);
  const list = fs.readFileSync('assets/audio/tracks.js', 'utf8');
  for (const k of ['build', 'handover']) expect(list, k + ' has lines').toContain(`on: '${k}'`);
});

test('the fight’s own music is no call to a drill: after a fight at an inspection none is held; under the user’s music one is', async ({
  wp
}) => {
  await wp.boot({ query: '?sim=1&sound=1&cfg=1', we: false });
  const r = await wp.run(() => {
    Object.defineProperty(AUD, 'armed', { value: true, configurable: true, writable: true });
    const out = { allowed: MUSIC.allowed, ours: BATTLE.kindAt() };
    AUD.demo = 124;
    out.theirs = BATTLE.kindAt();
    AUD.demo = 0;
    out.after = BATTLE.kindAt();
    return out;
  });
  expect(r).toEqual({ allowed: true, ours: null, theirs: 'drill', after: null });
});

test('how hot a fight is: nothing with nobody there, a half far off, whole close in or under missiles', async ({
  wp
}) => {
  await wp.boot({ query: '?loc=belt&scene=raid' });
  await wp.sim(2);
  const r = await wp.run(() => {
    const foes = d => (BATTLE.foes = () => d.map(x => ({ pos: new THREE.Vector3(x, 0, 0) }))),
      out = { on: BATTLE.on, kind: BATTLE.kind };
    BATTLE.on = true;
    BATTLE.kind = 'raid';
    BATTLE.over = 0;
    BATTLE.miss = [];
    foes([]);
    out.none = BATTLE.heat();
    foes([5000]);
    out.far = BATTLE.heat();
    foes([5000, 2000]);
    out.near = BATTLE.heat();
    foes([]);
    BATTLE.miss = [{ side: 1 }];
    out.missile = BATTLE.heat();
    BATTLE.miss = [];
    BATTLE.kind = 'strike';
    out.base = BATTLE.heat();
    BATTLE.tier = 4;
    out.baseBig = BATTLE.heat();
    BATTLE.kind = 'raid';
    BATTLE.foes = () => [{ pos: new THREE.Vector3(6200, 0, 0), heavy: true }];
    out.heavy = BATTLE.heat();
    BATTLE.foes = () => [{ pos: new THREE.Vector3(6200, 0, 0) }];
    out.skiff = BATTLE.heat();
    BATTLE.tier = 1;
    return out;
  });
  expect(r).toMatchObject({ none: 0, far: 0.5, near: 1, missile: 1, base: 0.5, skiff: 0.5 });
  expect(r.baseBig, 'a great threat is hot from afar').toBeGreaterThan(0.8);
  expect(r.heavy).toBeGreaterThan(0.8);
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
