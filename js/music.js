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
   A browser lets a page sound only after a click or a key: until then it waits.
   **The page hidden (a telephone's screen locked, another tab): silence** (the user, 2026-12-15) — the music and the voice paused where
   they are, the radio's context suspended; shown again, everything goes on from where it stopped. */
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
  CROSS: { calm: 6, tense: 5, fight: 4, grand: 4 }, // s, a track's end over the next one's beginning (the user, 2026-12-15: no silence between two, in a fight above all)
  LINGER: 18, // s the fight's music goes on after the fight
  DUCK: 0.45, // the music and the chatter under a voice that answers an order
  state: 'idle', // 'idle' → 'asking' → 'ready' | 'none' (nothing to play)
  set: { music: true, musicVol: 45, radio: true, radioVol: 25, voice: true }, // the settings' (js/settings.js keeps them)
  ctx: null,
  bad: new Set(), // files that were not there
  told: null, // the settings, told when there turns out to be nothing to play
  last: {}, // the file last played, by its list
  bags: {}, // what is left to play of each list before any is heard again
  mood: 'calm',
  /* **two strengths of a fight's music** (the user, 2026-12-15): `AUDIO_FILES.tense` while little goes on, `fight` when it is hot. By the heat
     smoothed over half a minute up and over a minute down, so one raider a minute does not swing it to and fro */
  press: 0,
  hot: false,
  swT: 0, // s since the last change of the two
  LULL: 6, // s with nobody to fight, and the radio is calm again
  lull: 99,
  calmT: 99,
  ch: { music: null, voice: null }, // what plays on each channel (the radio: js/radio.js)
  dying: [], // fading out
  wait: { music: 0 },
  then: [], // answers that wait for the one being said
  pre: { music: null }, // the next file, loaded while one ends: { f, mood, p }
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
  /* the next of a list: every file once, in an order shuffled anew, before any is heard again (and never the same twice running) */
  pick(k) {
    const l = this.list(k);
    if (!l.length) return null;
    const bag = (this.bags[k] = (this.bags[k] || []).filter(n => l.some(f => f.f === n)));
    if (!bag.length) {
      const o = l.map(f => f.f);
      for (let i = o.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [o[i], o[j]] = [o[j], o[i]];
      }
      if (o.length > 1 && o[o.length - 1] === this.last[k]) o.unshift(o.pop()); // the bag is used from its end
      bag.push(...o);
    }
    const n = bag.pop();
    this.last[k] = n;
    return l.find(f => f.f === n);
  },
  /* put a file on a channel: { el, gain, vol } fading in; `heard`: the guns listen to it */
  start(chan, f, { fade = 0, heard = false, loop = false, blob = null } = {}) {
    const c = { f, chan, vol: fade ? 0 : 1, to: 1, rate: fade ? 1 / fade : 99, heard };
    this.ch[chan] = c;
    (blob || this.load(f)).then(blob => {
      if (!blob) {
        if (this.ch[chan] === c) this.ch[chan] = null;
        return;
      }
      if (c.off) return; // not wanted any more by the time it came
      const url = URL.createObjectURL(blob);
      const el = (c.el = new Audio());
      c.url = url;
      el.loop = loop;
      el.volume = 1; // (the loudness is a gain of the context's: an element's volume is read-only on iOS and would weaken what the guns hear)
      el.onended = () => this.drop(c);
      el.onerror = () => {
        this.miss(f);
        this.drop(c);
      };
      if (this.ctx) {
        /* element → (the guns' analyser, before the loudness: Wallpaper Engine's levels are the track's own) → gain → out (the review, 2026-12-16) */
        c.src = this.ctx.createMediaElementSource(el);
        c.g = this.ctx.createGain();
        c.g.gain.value = 0;
        let at = c.src;
        if (heard) {
          c.an = analyserFor(this.ctx);
          c.bins = new Uint8Array(c.an.frequencyBinCount);
          at.connect(c.an);
          at = c.an;
        }
        at.connect(c.g);
        c.g.connect(this.ctx.destination);
      } else el.volume = 0;
      el.src = url;
      this.mix(c);
      if (!document.hidden) this.play(c);
    });
    return c;
  },
  /* an element set going; refused (`NotAllowedError`) it waits for a click, any other failure is no lock — an AbortError (paused before it
     began) is nothing, the next is taken as ever */
  play(c) {
    c.el.play().catch(e => {
      const n = e && e.name;
      if (n === 'AbortError' && document.hidden) return; // paused as the page was hidden: it goes on when shown
      if (n === 'NotAllowedError') this.locked = true;
      else if (n === 'NotSupportedError') this.miss(c.f);
      this.drop(c);
    });
  },
  /* the page hidden: paused where it is, the context asleep; shown: on from there */
  shown() {
    const all = [...Object.values(this.ch), ...this.dying].filter(c => c && c.el);
    if (document.hidden) {
      for (const c of all) c.el.pause();
      if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {});
    } else {
      if (this.ctx && this.ctx.state !== 'running' && !this.locked) this.ctx.resume().catch(() => {});
      for (const c of all) if (c.el.paused && !c.off) this.play(c);
    }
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
      if (c.g) c.g.disconnect();
      URL.revokeObjectURL(c.url);
      c.el = null;
    }
    if (this.ch[c.chan] === c) this.ch[c.chan] = null;
    this.dying = this.dying.filter(x => x !== c);
  },
  mix(c) {
    if (!c.el) return;
    const v = c.chan === 'music' ? this.set.musicVol : Math.max(40, this.set.radioVol * 2);
    // (the sine: two that cross are as loud together as one alone)
    const g = clamp((v / 100) * Math.sin((c.vol * Math.PI) / 2) * (c.chan === 'voice' ? 1 : this.duck), 0, 1);
    if (c.g) c.g.gain.value = g;
    else c.el.volume = g;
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
  heat() {
    return typeof BATTLE !== 'undefined' ? BATTLE.heat() : 0;
  },
  /* an order's answer, or a mission done: one of the voice's lines of that kind ('course', 'reroute', 'accept', 'drop', 'tanker', 'done', 'promoted', and
     since stage 28 'build' — an outpost or a module of one — and 'handover' — an outpost or a ship given back) */
  /* after: not over another answer — once it is said */
  say(kind, after) {
    if (after && this.ch.voice) {
      if (this.then.length < 2) this.then.push(kind);
      return;
    }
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
    if (document.hidden) return; // silent, everything where it stopped (`shown`)
    // a mission done: a voice says so (one done while the page was hidden is said when it is shown)
    const done = typeof SIM !== 'undefined' && SIM.S ? SIM.S.done : null;
    if (done != null && this.doneN != null && done > this.doneN) this.say('done', true);
    this.doneN = done;
    if (this.then.length && !this.ch.voice) this.say(this.then.shift());
    const hush = this.theirs || !this.wanted || !this.live;
    this.wake(dt);
    if (this.fighting()) this.calmT = 0;
    else this.calmT += dt;
    const mood = this.calmT < this.LINGER ? 'fight' : 'calm';
    if (hush) {
      for (const k in this.ch) if (this.ch[k]) this.stop(k, 1);
    } else {
      if (mood !== this.mood) {
        this.mood = mood;
        // a light fight begins with the tense music, a heavy one (●●●, ●●●●) with the full
        this.press = mood === 'fight' ? 0.35 + 0.15 * ((BATTLE.tier || 1) - 1) : 0;
        this.hot = false;
        this.swT = 0;
        this.stop('music', this.FADE);
        this.wait.music = mood === 'fight' ? 0 : this.FADE * 0.6;
      }
      if (mood === 'fight') this.strength(dt);
      const list = mood === 'fight' ? this.which() : mood;
      this.ahead(list);
      this.cross(list);
      this.channel('music', this.set.music, list, dt, 0.2, 0.8);
    }
    const under = this.ch.voice && this.ch.voice.el ? this.DUCK : 1;
    this.duck += clamp(under - this.duck, -dt * 3, dt * 1.2);
    // the radio goes by what there is to fight: a lull, and the talk is calm again (the music stays the fight's)
    const heat = mood === 'fight' ? this.heat() : 0;
    this.lull = heat ? 0 : this.lull + dt;
    RADIO.heat = heat || 0.5;
    const talk = mood === 'fight' && this.lull < this.LULL ? 'fight' : 'calm';
    RADIO.tick(dt, !hush && this.set.radio, talk, (this.set.radioVol / 100) * this.duck, !!this.ch.voice);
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
    const pre = this.pre[k];
    this.pre[k] = null;
    const f = pre && pre.mood === list ? pre.f : this.pick(list);
    if (list === 'fight' || list === 'grand') this.turn++;
    if (f)
      this.start(k, f, {
        fade: pre && pre.ready ? this.CROSS[list] : this.FADE,
        heard: list !== 'calm',
        blob: pre && pre.f === f ? pre.p : null
      });
  },
  /* the next file of the mood loaded while the one playing has its last half minute */
  ahead(mood) {
    const m = this.ch.music,
      p = this.pre.music;
    if (p && p.mood !== mood) this.pre.music = null;
    if (this.pre.music || !m || !m.el || !(m.el.duration > 0) || m.el.duration - m.el.currentTime > 30) return;
    const f = this.pick(mood);
    if (!f) return;
    const n = (this.pre.music = { f, mood, p: this.load(f) });
    n.p.then(b => (n.ready = !!b));
  },
  /* which of the fight's lists: tense while little goes on; hot, the full ones — in a great fight (●●● and over) the mighty ones with a
     choir (`grand`: the user, 2026-12-16 — a choir only for a great threat): all of ●●●●, every other track of ●●●; none of them: the full */
  which() {
    if (!this.hot && this.list('tense').length) return 'tense';
    const t = BATTLE.tier || 1;
    return this.list('grand').length && (t >= 4 || (t === 3 && this.turn % 2 === 0)) ? 'grand' : 'fight';
  },
  turn: 0, // fight tracks begun (which)
  /* how hard the fight's music is to drive: a change of the two cuts the track short, one dying away under the other */
  strength(dt) {
    const h = this.heat();
    this.press += (h - this.press) * (1 - Math.exp(-dt / (h > this.press ? 30 : 70)));
    this.swT += dt;
    // (a light fight comes to the full music later and leaves it sooner)
    const light = (BATTLE.tier || 1) < 2;
    const hot = this.hot ? this.press > (light ? 0.45 : 0.25) || this.swT < 30 : this.press > (light ? 0.75 : 0.55);
    if (hot === this.hot) return;
    this.hot = hot;
    this.swT = 0;
    if (!this.list('tense').length) return;
    this.stop('music', this.CROSS.tense);
    this.wait.music = 0;
  },
  /* the last seconds of a track: it dies away as the next comes in, once that one is here (else it plays to its end) */
  cross(mood) {
    const m = this.ch.music,
      p = this.pre.music;
    if (!m || !m.el || !p || !p.ready || !(m.el.duration > 20)) return;
    const left = m.el.duration - m.el.currentTime;
    if (left > this.CROSS[mood]) return;
    this.stop('music', Math.max(0.5, left));
    this.wait.music = 0;
  },
  /* the audio context put to sleep by the system (a call) is woken */
  wake(dt) {
    if (!this.ctx || this.locked || this.ctx.state === 'running' || this.ctx.state === 'closed') return;
    if ((this.wakeT = (this.wakeT || 0) - dt) > 0) return;
    this.wakeT = 2;
    this.ctx.resume().catch(() => {});
  },
  init() {
    if (!this.allowed) return;
    for (const e of ['pointerdown', 'keydown', 'touchend'])
      window.addEventListener(e, () => this.unlock(), { passive: true });
    document.addEventListener('visibilitychange', () => this.shown());
    let last = performance.now();
    setInterval(() => {
      const now = performance.now(),
        dt = Math.min(1, (now - last) / 1000);
      last = now;
      if (document.readyState === 'loading') return; // the scripts after this one (the radio, the settings kept) are still on their way
      this.tick(dt);
    }, 33);
  }
};
MUSIC.init();
