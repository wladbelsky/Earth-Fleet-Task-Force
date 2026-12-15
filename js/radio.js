'use strict';
/* ===== The radio's chatter in the background (stage 18) =====
   **No long recording is played: the net is put together here, phrase by phrase** (the user, 2026-12-14). What is kept in assets/audio is
   packs of separate phrases, already sounding like a radio (real voices only: air traffic control, flight controllers and test pilots):
   `AUDIO_FILES.radioCalm` / `radioFight` = [{ f, runs: [[[start ms, length ms], …], …] }, …] — a run is phrases that belong together (a
   question and its answer). Runs are drawn from the pack without repeating, then another pack is taken, the packs in turn too.
   **How lively it is changes** (`pace`): it swells and dies away over minutes, never the same twice; in a fight the missiles in the air and
   a hit on one of ours make it livelier. The hiss under a voice, a beep, a far second net, jamming are made here too.
   Everything goes through one gain (`bus`) in js/music.js's audio context; js/music.js says when it plays, how loud and which mood. */
const RADIO = {
  RATE: 22050, // the packs' own: decoded at it, a pack is some 9 MB of memory and not 20
  bus: null,
  mood: null,
  pack: {}, // by mood: { f, buf, bag } — the pack being read
  next: {}, // by mood: the one after it, ready
  asked: {}, // by mood: a pack on its way
  used: {}, // by mood: the packs already read in this turn
  run: [],
  at: 0, // s till the next phrase
  far: 20,
  jam: 30,
  T: 0,
  ph: 0,
  hits: 0,
  playing: new Set(),
  said: 0, // phrases spoken so far (the tests)
  start(ctx) {
    this.ctx = ctx;
    this.ph = Math.random() * 100;
    const out = (this.bus = ctx.createGain());
    out.gain.value = 0;
    out.connect(ctx.destination);
    // the hiss: two seconds of noise in the radio's band, over and over, its gain opened with the key
    const n = ctx.sampleRate * 2,
      b = ctx.createBuffer(1, n, ctx.sampleRate),
      d = b.getChannelData(0),
      s = ctx.createBufferSource(),
      f = ctx.createBiquadFilter();
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    f.type = 'bandpass';
    f.frequency.value = 1500;
    f.Q.value = 0.6;
    s.buffer = b;
    s.loop = true;
    this.hiss = ctx.createGain();
    this.hiss.gain.value = 0;
    s.connect(f);
    f.connect(this.hiss);
    this.hiss.connect(out);
    s.start();
  },
  /* how lively the net is now, 0..1 */
  pace() {
    const t = this.T,
      p = this.ph;
    let v = 0.5 + 0.5 * Math.sin(t / 47 + p) * Math.sin(t / 113 + p * 1.7) + 0.22 * Math.sin(t / 19 + p * 2.3);
    if (this.mood === 'fight') v = v * 0.65 + Math.min(0.5, BATTLE.miss.length * 0.07);
    return clamp(v, 0, 1);
  },
  /* the next pack of a mood: fetched, decoded, kept till the one being read is at its end */
  fetch(mood) {
    if (this.asked[mood] || this.next[mood]) return;
    const key = mood === 'fight' ? 'radioFight' : 'radioCalm',
      all = MUSIC.list(key);
    if (!all.length) return;
    let left = all.filter(f => !(this.used[mood] || (this.used[mood] = new Set())).has(f.f));
    if (!left.length) {
      this.used[mood] = new Set(all.length > 1 && this.pack[mood] ? [this.pack[mood].f.f] : []);
      left = all.filter(f => !this.used[mood].has(f.f));
    }
    const f = left[Math.floor(Math.random() * left.length)];
    this.used[mood].add(f.f);
    this.asked[mood] = true;
    MUSIC.load(f)
      .then(blob => blob && blob.arrayBuffer())
      .then(a => a && new OfflineAudioContext(1, 1, this.RATE).decodeAudioData(a))
      .then(buf => {
        if (buf) this.next[mood] = { f, buf, bag: f.runs.slice() };
      })
      .catch(() => MUSIC.miss(f))
      .finally(() => (this.asked[mood] = false));
  },
  /* one phrase, `g` as loud; → how long it lasts, s */
  say([at, len], g, key) {
    const c = this.ctx,
      s = c.createBufferSource(),
      v = c.createGain(),
      t = c.currentTime + 0.03,
      fight = this.mood === 'fight',
      rate = fight ? 1 + Math.random() * 0.07 : 0.98 + Math.random() * 0.04,
      d = len / 1000 / rate;
    s.buffer = this.pack[this.mood].buf;
    s.playbackRate.value = rate;
    v.gain.value = g * (0.8 + Math.random() * 0.35);
    s.connect(v);
    v.connect(this.bus);
    s.start(t, at / 1000, len / 1000);
    s.onended = () => {
      this.playing.delete(s);
      v.disconnect();
    };
    this.playing.add(s);
    this.said++;
    if (key) {
      // the hiss under the voice swells before it and dies away after it: no click of the key (the user: the crack at both ends was harsh)
      const h = this.hiss.gain,
        low = fight ? 0.035 : 0.02;
      h.cancelScheduledValues(t - 0.03);
      h.setTargetAtTime(low, t - 0.03, 0.06);
      h.setTargetAtTime(0, t + d, 0.12);
      if (!fight && Math.random() < 0.1)
        this.tone(t + d + 0.16, 0.11, [1180, 1320, 1760][Math.floor(Math.random() * 3)], 0, 0.02);
    }
    return d;
  },
  /* a beep, or a whistle that falls */
  tone(t, d, f0, f1, g) {
    const c = this.ctx,
      o = c.createOscillator(),
      v = c.createGain();
    o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.linearRampToValueAtTime(f1, t + d);
    v.gain.setValueAtTime(0, t);
    v.gain.linearRampToValueAtTime(g, t + 0.02);
    v.gain.setValueAtTime(g, t + d - 0.02);
    v.gain.linearRampToValueAtTime(0, t + d);
    o.connect(v);
    v.connect(this.bus);
    o.start(t);
    o.stop(t + d + 0.02);
    o.onended = () => v.disconnect();
  },
  /* on: it is to be heard; vol 0..1; hold: somebody answers an order, no new phrase now */
  tick(dt, on, mood, vol, hold) {
    if (!this.ctx) {
      if (!on) return;
      this.start(MUSIC.ctx);
    }
    this.bus.gain.setTargetAtTime(on ? vol : 0, this.ctx.currentTime, on ? 0.25 : 0.35);
    if (!on) {
      this.off = (this.off || 0) + dt;
      if (this.off > 2.5) this.hush();
      return;
    }
    this.off = 0;
    this.T += dt;
    if (mood !== this.mood) {
      this.mood = mood;
      this.run = [];
      this.at = Math.min(Math.max(this.at, 0), 1) + (mood === 'fight' ? 0.5 : 5);
    }
    let p = this.pack[mood];
    if ((!p || (!p.bag.length && !this.run.length)) && this.next[mood]) {
      p = this.pack[mood] = this.next[mood];
      this.next[mood] = null;
    }
    const fight = mood === 'fight',
      R = (a, b) => a + Math.random() * (b - a);
    if (!p) return this.fetch(mood);
    if (p.bag.length < 4) this.fetch(mood);
    if (fight && BATTLE.hitsOnUs !== this.hits) {
      this.hits = BATTLE.hitsOnUs;
      this.at = Math.min(this.at, R(0.2, 0.7)); // one of ours is hit: somebody says so at once
    }
    this.at -= dt;
    this.far -= dt;
    this.jam -= dt;
    if (fight && this.far < 0 && this.at > 2.5 && !this.playing.size && p.bag.length) {
      // another net, far off, in this one's gaps
      const r = p.bag[Math.floor(Math.random() * p.bag.length)];
      this.say(r[0], 0.3, false);
      this.far = R(10, 30);
    }
    if (fight && this.jam < 0) {
      this.tone(this.ctx.currentTime + 0.05, R(0.3, 1.2), R(1400, 2600), R(500, 1100), 0.03);
      this.jam = R(30, 80);
    }
    if (this.at > 0 || hold) return;
    if (!this.run.length) {
      if (!p.bag.length) return; // all read, the next pack still on its way
      this.run = p.bag.splice(Math.floor(Math.random() * p.bag.length), 1)[0].slice();
    }
    this.at = this.say(this.run.shift(), 1, true);
    if (this.run.length) this.at += fight ? R(0.2, 0.9) : R(0.5, 2.6);
    else {
      const q = 1 - this.pace();
      this.at += fight ? R(0.2, 1.4) + q * q * R(3, 8) : R(1, 4) + Math.pow(q, 1.6) * R(12, 48);
    }
  },
  /* silent, and the packs let go */
  hush() {
    for (const s of this.playing) s.stop();
    this.run = [];
    this.pack = {};
    this.next = {};
    this.mood = null;
    this.at = 0;
  }
};
