'use strict';
/* ===== Audio: what the music is doing (the siblings' analysis, as Motherbase has it; no sound is ever played) =====
   Wallpaper Engine hands over a spectrum some 30 times a second (128 values: 64 left, 64 right; registered at the end
   of this file). From it: AUD.level, beats per band (BANDS low / mid / high → AUD.beat(band, strength), for whoever
   listens: js/battle.js), AUD.pulse (a kick's afterglow, 0..1) and the latch AUD.armed: ARM s of sound → armed (a
   notification's ping never does it); when it stops, HOLD s more, then no longer; sound coming back within the hold
   keeps it. Timed on the scene's own clock (dt of step), so the tests drive it. ?demo=124 plays a synthetic beat of
   that tempo (a browser has no audio listener). `CFG.music` (the property `music`) off: never armed.
   **The model the user chose (2026-12-15): with music a fight's guns fire on the beat; with music and no enemy the
   group holds a live-fire drill on the beat; in silence everything goes at its own pace.** */
const ARM = 5,
  HOLD = 5,
  AUD_ON = 0.012;
const BANDS = {
  low: { from: 0, to: 4, thr: 0.1, ratio: 1.35, gap: 0.2, hist: [], prev: 0, last: -9, fh: [] },
  mid: { from: 6, to: 22, thr: 0.05, ratio: 1.3, gap: 0.12, hist: [], prev: 0, last: -9, fh: [] },
  high: { from: 26, to: 56, thr: 0.03, ratio: 1.3, gap: 0.1, hist: [], prev: 0, last: -9, fh: [] }
};
const AUD = {
  level: 0,
  pulse: 0,
  t: 0,
  heard: -99,
  since: -1,
  armed: false,
  hold: 0,
  raw: new Float32Array(128),
  prev: new Float32Array(128),
  demo: 0,
  listeners: [],
  get active() {
    return this.t - this.heard < 1.6;
  },
  /* one spectrum in */
  feed(arr) {
    const raw = this.raw,
      sens = Math.max(0.1, CFG.sens / 100);
    let tot = 0;
    for (let i = 0; i < 128; i++) raw[i] = Math.min(1, arr[i] || 0);
    for (const key in BANDS) {
      const b = BANDS[key];
      let e = 0,
        n = 0,
        flux = 0;
      for (let i = b.from; i <= b.to; i++) {
        e += raw[i] + raw[64 + i];
        n += 2;
        flux += Math.max(0, raw[i] - this.prev[i]) + Math.max(0, raw[64 + i] - this.prev[64 + i]);
      }
      e /= n;
      flux /= n;
      let avg = e;
      if (b.hist.length) {
        avg = 0;
        for (const h of b.hist) avg += h;
        avg /= b.hist.length;
      }
      b.hist.push(e);
      if (b.hist.length > 40) b.hist.shift();
      let fm = 0,
        fs = 0;
      for (const f of b.fh) fm += f;
      fm /= Math.max(1, b.fh.length);
      for (const f of b.fh) fs += (f - fm) * (f - fm);
      fs = Math.sqrt(fs / Math.max(1, b.fh.length));
      b.fh.push(flux);
      if (b.fh.length > 30) b.fh.shift();
      const thr = b.thr / sens,
        ratio = 1 + (b.ratio - 1) / sens;
      const hit =
        (e > thr && e > avg * ratio && e > b.prev * 1.04) ||
        (e > thr * 0.6 && flux > fm + fs * (1.6 / sens) && flux > 0.02 / sens); // energy over its average, or a jump in the bins (a dense mix)
      if (hit && this.t - b.last > b.gap) {
        b.last = this.t;
        this.beat(key, clamp(Math.max(e / Math.max(avg, 0.01), 1 + (flux / Math.max(fm, 0.005)) * 0.15), 1, 3));
      }
      b.prev = e;
      tot += e;
    }
    this.prev.set(raw);
    this.level = tot / 3;
    // the sensitivity also sets how loud a sound must be to count at all (to arm the base), not only what is a beat
    if (this.level > AUD_ON / sens) {
      if (this.since < 0 || !this.active) this.since = this.t;
      this.heard = this.t;
    } else if (!this.active) this.since = -1;
  },
  beat(band, k) {
    if (band === 'low') this.pulse = Math.min(1, 0.5 + 0.25 * k);
    for (const f of this.listeners) f(band, k);
  },
  update(dt) {
    this.t += dt;
    this.pulse = Math.max(0, this.pulse - dt * 3.5);
    if (this.demo) this.feed(this.demoFrame(this.t));
    const hot = CFG.music !== false && this.since >= 0 && this.active && this.t - this.since >= ARM;
    if (!this.armed) {
      this.armed = hot;
      this.hold = 0;
    } else if (this.active) this.hold = 0;
    else if ((this.hold += dt) >= HOLD) {
      this.armed = false;
      this.hold = 0;
    }
    if (CFG.music === false) this.armed = false; // turned off: the guns keep their own pace
  },
  /* The wallpaper stood still (paused under a full-screen window, the PC asleep): the scene's clock stopped with
     it, so the last sound still counted as just heard and the latch held for seconds after — the user, 2026-12-03:
     music switched off during the pause, the raid went on. Nothing is known to be playing; music still on is fed
     again within a moment and keeps the latch, otherwise it lets go in a second. */
  stood() {
    this.heard = -99;
    this.since = -1;
    if (this.armed) this.hold = HOLD - 1;
  },
  /* a synthetic beat: kick, snare on the off beats, hats */
  demoFrame(t) {
    const arr = new Array(128).fill(0),
      beat = 60 / this.demo,
      ph = t % beat,
      bi = Math.floor(t / beat);
    const kick = Math.exp(-ph * 14),
      snare = bi % 2 === 1 ? Math.exp(-ph * 12) : 0,
      hat = Math.exp(-(t % (beat / 2)) * 30);
    for (let i = 0; i < 64; i++) {
      let v = 0.02;
      if (i < 6) v += 0.8 * kick;
      if (i >= 6 && i < 24) v += 0.55 * snare + 0.08;
      if (i >= 26) v += 0.35 * hat * (1 - i / 80);
      arr[i] = arr[64 + i] = v;
    }
    return arr;
  }
};
if (window.wallpaperRegisterAudioListener) window.wallpaperRegisterAudioListener(a => AUD.feed(a));
