'use strict';
/* ===== The page's own sound (stage 18): music, radio chatter in the background, a voice that answers an order =====
   A browser only: in Wallpaper Engine the music is the user's own (`MUSIC.allowed`), unless the address says ?sound=1.
   What there is to play is listed in assets/audio/tracks.js (`AUDIO_FILES`); every sound is kept twice: <name>.mp3 (to listen to, to
   edit; the page never asks for it) and <name>.mp3.js = AUDIODATA(name, mime, base64) — a page opened from a file may load a script
   but may not read a sound file (tools/pack_audio.js; the planets' maps are packed the same way).
   **Nothing is asked for until it is to be played**: with the sound off not even the list is loaded by this file beyond the one small
   script that says what exists. **A file that is not there is no error**: it is crossed off and the next one taken; with the list or every
   file gone `MUSIC.state` is 'none', and the settings do not let the sound be switched on (a copy of the wallpaper without assets/audio).
   Two moods, 'calm' and 'fight' (a real fight on the screen, a little while after it too). **Only the fight's music is heard by the guns**
   (`AUD.feed`): under the calm one the group would hold a live-fire drill all day long.
   **The user's own file, or the demo beat, silences all of it** (`FILE_AUDIO`, js/settings.js).
   A browser lets a page sound only after a click or a key: until then it waits. */
const AUDIO_WAIT = {},
  SOUND_V = (/[?&]v=(\d+)/.exec((document.currentScript && document.currentScript.src) || '') || [0, 1])[1]; // the page's own version: the list is asked for under it
function AUDIODATA(name, mime, b64) {
  const w = AUDIO_WAIT[name];
  if (!w) return;
  delete AUDIO_WAIT[name];
  const s = atob(b64),
    u = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  w.res(new Blob([u], { type: mime }));
}
/* An audio element's sound as the 128 values Wallpaper Engine gives (64 bands a channel, spaced by the logarithm, 0..1) */
function bandsOf(an, bins, rate) {
  an.getByteFrequencyData(bins);
  const bw = rate / an.fftSize,
    arr = new Array(128);
  for (let i = 0; i < 64; i++) {
    const f0 = 40 * Math.pow(14000 / 40, i / 64),
      f1 = 40 * Math.pow(14000 / 40, (i + 1) / 64),
      b0 = Math.floor(f0 / bw),
      b1 = Math.max(b0 + 1, Math.ceil(f1 / bw));
    let m = 0;
    for (let b = b0; b < b1 && b < bins.length; b++) m = Math.max(m, bins[b]);
    arr[i] = arr[64 + i] = Math.pow(m / 255, 2.2);
  }
  return arr;
}
function analyserFor(ctx) {
  const an = ctx.createAnalyser();
  an.fftSize = 2048;
  an.smoothingTimeConstant = 0.3;
  an.minDecibels = -90;
  an.maxDecibels = -10;
  return an;
}
const MUSIC = {
  DIR: 'assets/audio/',
  FADE: 4, // s, from one mood's music to the other's
  LINGER: 18, // s the fight's music goes on after the fight
  DUCK: 0.45, // the music and the chatter under a voice that answers an order
  state: 'idle', // 'idle' → 'asking' → 'ready' | 'none' (nothing to play)
  set: { music: true, musicVol: 45, radio: true, radioVol: 25, voice: true }, // the settings' (js/settings.js keeps them)
  ctx: null,
  bad: new Set(), // files that were not there
  told: null, // the settings, told when there turns out to be nothing to play
  last: {}, // the file last played, by its list
  mood: 'calm',
  calmT: 99,
  ch: { music: null, voice: null }, // what plays on each channel (the radio: js/radio.js)
  dying: [], // fading out
  wait: { music: 0 },
  duck: 1,
  get allowed() {
    if (QS0.has('sound')) return QS0.get('sound') !== '0';
    return !CFG.we && !window.wallpaperRegisterAudioListener && !navigator.webdriver;
  },
  get wanted() {
    return this.set.music || this.set.radio || this.set.voice;
  },
  /* the user's own music, or the demo beat: ours is silent */
  get theirs() {
    return (typeof FILE_AUDIO !== 'undefined' && FILE_AUDIO.playing) || !!AUD.demo;
  },
  /* a script of the sound's folder → a promise; never a thrown error */
  script(src) {
    return new Promise(done => {
      const s = document.createElement('script');
      s.onload = () => {
        s.remove();
        done(true);
      };
      s.onerror = () => {
        s.remove();
        done(false);
      };
      s.src = src;
      document.head.append(s);
    });
  },
  /* what there is to play: the list, asked for once */
  ask() {
    if (this.asked) return this.asked;
    this.state = 'asking';
    return (this.asked = this.script(this.DIR + 'tracks.js?v=' + SOUND_V).then(() => {
      const ok =
        typeof AUDIO_FILES === 'object' && Object.values(AUDIO_FILES).some(l => Array.isArray(l) && l.length > 0);
      this.state = ok ? 'ready' : 'none';
      if (this.told) this.told();
      return ok;
    }));
  },
  list(k) {
    return ((typeof AUDIO_FILES === 'object' && AUDIO_FILES[k]) || []).filter(f => !this.bad.has(f.f));
  },
  /* one file's sound as a blob of the page's own, or null */
  load(f) {
    const name = f.f;
    return new Promise(res => {
      AUDIO_WAIT[name] = { res };
      this.script(this.DIR + name + '.js?v=' + (typeof AUDIO_V === 'number' ? AUDIO_V : 1)).then(() => {
        if (!AUDIO_WAIT[name]) return; // it came
        delete AUDIO_WAIT[name];
        this.miss(f);
        res(null);
      });
    });
  },
  /* a file that is not there, or cannot be played: crossed off; when none is left there is nothing to switch on */
  miss(f) {
    this.bad.add(f.f);
    if (!Object.keys(AUDIO_FILES).some(k => this.list(k).length)) {
      this.state = 'none';
      if (this.told) this.told();
    }
  },
  pick(k) {
    const l = this.list(k);
    if (!l.length) return null;
    const o = l.filter(f => f.f !== this.last[k]),
      f = (o.length ? o : l)[Math.floor(Math.random() * (o.length || l.length))];
    this.last[k] = f.f;
    return f;
  },
  /* put a file on a channel: { el, gain, vol } fading in; `heard`: the guns listen to it */
  start(chan, f, { fade = 0, heard = false, loop = false } = {}) {
    const c = { f, chan, vol: fade ? 0 : 1, to: 1, rate: fade ? 1 / fade : 99, heard };
    this.ch[chan] = c;
    this.load(f).then(blob => {
      if (!blob) {
        if (this.ch[chan] === c) this.ch[chan] = null;
        return;
      }
      if (c.off) return; // not wanted any more by the time it came
      const url = URL.createObjectURL(blob);
      const el = (c.el = new Audio());
      c.url = url;
      el.loop = loop;
      el.volume = 0;
      el.onended = () => this.drop(c);
      el.onerror = () => {
        this.miss(f);
        this.drop(c);
      };
      if (heard) {
        c.an = analyserFor(this.ctx);
        c.bins = new Uint8Array(c.an.frequencyBinCount);
        c.src = this.ctx.createMediaElementSource(el);
        c.src.connect(c.an);
        c.an.connect(this.ctx.destination);
      }
      el.src = url;
      this.mix(c);
      el.play().catch(() => {
        this.locked = true; // not allowed yet: at the next click
        this.drop(c);
      });
    });
    return c;
  },
  /* out with it, over `fade` s */
  stop(chan, fade = 0) {
    const c = this.ch[chan];
    if (!c) return;
    this.ch[chan] = null;
    c.off = true;
    if (!c.el || !fade) return this.drop(c);
    c.to = 0;
    c.rate = 1 / fade;
    this.dying.push(c);
  },
  drop(c) {
    c.off = true;
    if (c.el) {
      c.el.onended = c.el.onerror = null;
      c.el.pause();
      c.el.removeAttribute('src');
      if (c.src) c.src.disconnect();
      if (c.an) c.an.disconnect();
      URL.revokeObjectURL(c.url);
      c.el = null;
    }
    if (this.ch[c.chan] === c) this.ch[c.chan] = null;
    this.dying = this.dying.filter(x => x !== c);
  },
  mix(c) {
    if (!c.el) return;
    const v = c.chan === 'music' ? this.set.musicVol : Math.max(40, this.set.radioVol * 2);
    c.el.volume = clamp((v / 100) * c.vol * (c.chan === 'voice' ? 1 : this.duck), 0, 1);
  },
  silence(fade = 0) {
    for (const k in this.ch) this.stop(k, fade);
  },
  /* a real fight on the screen (not a drill) */
  fighting() {
    return (
      typeof BATTLE !== 'undefined' && BATTLE.on && BATTLE.kind && BATTLE.kind !== 'drill' && BATTLE.kind !== 'sweep'
    );
  },
  /* an order's answer: one of the voice's lines of that kind ('course', 'reroute', …) */
  say(kind) {
    if (!this.live || !this.set.voice || this.theirs || document.hidden) return;
    const l = this.list('voice').filter(f => f.on === kind);
    if (!l.length) return;
    const o = l.filter(f => f.f !== this.last['v' + kind]),
      f = (o.length ? o : l)[Math.floor(Math.random() * (o.length || l.length))];
    this.last['v' + kind] = f.f;
    this.stop('voice');
    this.start('voice', f);
  },
  /* the page may sound: the list is there, a click has been made, something is switched on */
  get live() {
    return this.allowed && this.wanted && this.state === 'ready' && !!this.ctx && !this.locked;
  },
  unlock() {
    if (!this.allowed) return;
    this.locked = false;
    if (!this.ctx) {
      const A = window.AudioContext || window.webkitAudioContext;
      if (!A) return;
      this.ctx = new A();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  },
  tick(dt) {
    if (!this.allowed) return;
    if (this.state === 'idle' && this.wanted) this.ask();
    const hush = this.theirs || !this.wanted || !this.live;
    if (this.fighting()) this.calmT = 0;
    else this.calmT += dt;
    const mood = this.calmT < this.LINGER ? 'fight' : 'calm';
    if (hush) {
      for (const k in this.ch) if (this.ch[k]) this.stop(k, 1);
    } else {
      if (mood !== this.mood) {
        this.mood = mood;
        this.stop('music', this.FADE);
        this.wait.music = mood === 'fight' ? 0 : this.FADE * 0.6;
      }
      this.channel('music', this.set.music, mood, dt, 6, 20);
    }
    const under = this.ch.voice && this.ch.voice.el ? this.DUCK : 1;
    this.duck += clamp(under - this.duck, -dt * 3, dt * 1.2);
    RADIO.tick(dt, !hush && this.set.radio, mood, (this.set.radioVol / 100) * this.duck, !!this.ch.voice);
    for (const c of [...Object.values(this.ch), ...this.dying]) {
      if (!c) continue;
      c.vol += clamp(c.to - c.vol, -dt * c.rate, dt * c.rate);
      if (c.el) this.mix(c);
      if (c.to === 0 && c.vol <= 0) this.drop(c);
    }
    const m = this.ch.music;
    if (m && m.heard && m.el && m.an && !m.el.paused) AUD.feed(bandsOf(m.an, m.bins, this.ctx.sampleRate));
  },
  /* keep a channel going: the next file a little while after the last */
  channel(k, on, list, dt, w0, w1) {
    if (!on) {
      if (this.ch[k]) this.stop(k, 1);
      return;
    }
    if (this.ch[k]) return;
    if ((this.wait[k] -= dt) > 0) return;
    this.wait[k] = w0 + Math.random() * (w1 - w0); // for the one after
    const f = this.pick(list);
    if (f) this.start(k, f, { fade: this.FADE, heard: list === 'fight' });
  },
  init() {
    if (!this.allowed) return;
    for (const e of ['pointerdown', 'keydown', 'touchend'])
      window.addEventListener(e, () => this.unlock(), { passive: true });
    let last = performance.now();
    setInterval(() => {
      const now = performance.now(),
        dt = Math.min(1, (now - last) / 1000);
      last = now;
      this.tick(dt);
    }, 33);
  }
};
MUSIC.init();
