'use strict';
/* ===== The radio's chatter in the background (stage 18) =====
   **No long recording is played: the net is put together here, phrase by phrase** (the user, 2026-12-14). What is kept in assets/audio is
   packs of separate phrases, already sounding like a radio: real voices (air traffic control, flight controllers and test pilots) and
   **ours** (synthetic, `ours: true`: the game's own lines by a cast of voices made with Ming-3.0-tts, D:\ace_step\tts_cast).
   `AUDIO_FILES.radioCalm` / `radioFight` = [{ f, ours, runs: [[[start ms, length ms], …], …] }, …] — a run is phrases that belong together
   (a question and its answer). Runs are drawn from the pack without repeating, then another pack is taken, the packs in turn too.
   **The two are mixed run by run** (the user, 2026-12-15): a pack of each is held (`slot`: 'calm' / 'calm+' for ours), each run is ours
   `OURS` of the time, and **ours are the louder** (the real ones at `THEIRS`). **A second voice often steps on the first** (`OVER`).
   **How lively it is changes** (`pace`): it swells and dies away over minutes, never the same twice; in a fight the missiles in the air and
   a hit on one of ours make it livelier; with the enemy far off it is sparse (`heat`), with nobody there js/music.js asks for the calm talk. The hiss under a voice, a beep, a far second net, jamming are made here too.
   **What is seen is spoken of** (the user, 2026-12-15: ours not only by chance but to the point): the game and the director tell the radio what
   happens (`note`: a salvo, a hit, a raider down, the burn, a boat at a wreck…) and it answers with a run of ours kept for that (`NOTES`;
   packs of their own, `AUDIO_FILES.radioOnCalm` / `radioOnFight`, each run with what it is for in `on`; slots 'calm!' and 'fight!').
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
  runK: null, // the slot the run is read from
  over: null, // a second voice to step on this one: { t, k }
  OURS: 0.4, // a run is ours this often, where a pack of ours is to be had (0.55 at first; the user: more of the real ones between)
  THEIRS: 0.65, // the real voices this loud against ours (the user: ours louder)
  OVER: { calm: 0.2, fight: 0.35 }, // a phrase has another voice over it this often (the user: more of it than at first)
  heat: 1, // how hot the fight is (BATTLE.heat, given by js/music.js)
  was: 1,
  /* what can be spoken of: the voices' mood, s between two of a kind, how often when it is not on the screen, how much it matters */
  NOTES: {
    launch: ['fight', 22, 0.45, 3],
    contact: ['fight', 40, 0.6, 3],
    close: ['fight', 30, 0.6, 3],
    inbound: ['fight', 35, 0.3, 2],
    intercept: ['fight', 30, 0.35, 2],
    hit: ['fight', 22, 0.85, 4],
    splash: ['fight', 4, 0.9, 4],
    rail: ['fight', 110, 0.15, 2],
    guns: ['fight', 60, 0, 2],
    base: ['fight', 5, 1, 7],
    clear: ['fight', 40, 1, 3],
    warn: ['fight', 10, 1, 5],
    rogue: ['fight', 30, 1, 6],
    disabled: ['fight', 5, 1, 5],
    ambush: ['fight', 60, 1, 6],
    heavy: ['fight', 30, 1, 6],
    bigkill: ['fight', 5, 1, 5],
    plat: ['fight', 5, 1, 5],
    bat: ['fight', 5, 1, 6],
    ally: ['fight', 90, 0.9, 4],
    broken: ['fight', 60, 1, 7],
    caught: ['fight', 60, 1, 6],
    turn: ['calm', 60, 1, 4],
    burn: ['calm', 30, 1, 4],
    flip: ['calm', 60, 1, 4],
    brake: ['calm', 30, 1, 4],
    arrive: ['calm', 30, 1, 4],
    dock: ['calm', 60, 1, 4],
    docked: ['calm', 60, 1, 4],
    fuel: ['calm', 120, 0.7, 3],
    mine: ['calm', 120, 0.7, 3],
    drone: ['calm', 120, 0, 2],
    pod: ['calm', 120, 0, 2],
    shuttle: ['calm', 120, 0, 2],
    escort: ['calm', 120, 0.6, 3],
    patrol: ['calm', 120, 0.8, 3],
    wreck: ['calm', 80, 0.7, 3],
    hulk: ['calm', 120, 0, 2],
    board: ['calm', 80, 0.7, 3],
    hauler: ['calm', 100, 0.4, 2],
    runner: ['calm', 20, 1, 6],
    stopped: ['calm', 20, 1, 5],
    found: ['calm', 20, 1, 4],
    cleared: ['calm', 60, 0.7, 3],
    survey: ['calm', 120, 0.4, 2],
    covenant: ['calm', 60, 1, 4],
    push: ['calm', 100, 0.4, 3],
    tow: ['calm', 60, 1, 4],
    convoy: ['calm', 150, 0, 2],
    evac: ['calm', 80, 0.4, 3],
    passengers: ['calm', 80, 0.4, 3],
    join: ['calm', 5, 1, 5],
    drill: ['calm', 60, 1, 3],
    sweep: ['calm', 45, 0.5, 2],
    station: ['calm', 400, 0, 1],
    called: ['calm', 60, 1, 4],
    calledin: ['calm', 60, 1, 4],
    calledoff: ['calm', 60, 1, 4],
    hulkout: ['calm', 120, 0.7, 3],
    hulkend: ['calm', 30, 1, 4],
    war: ['calm', 10, 1, 6],
    peace: ['calm', 10, 1, 6],
    trust: ['calm', 10, 1, 5],
    talks: ['calm', 100, 0.7, 3],
    pilgrim: ['calm', 150, 0, 2],
    // stage 28: what the second plan added (docs/stage28.md) — the game's own events come through `SIM.evq`, the screen's through `note`
    postraid: ['fight', 30, 1, 6],
    decoy: ['fight', 40, 0.5, 3],
    lured: ['fight', 30, 0.6, 3],
    mines: ['fight', 60, 1, 5],
    minelay: ['fight', 60, 0.6, 4],
    secdown: ['calm', 600, 1, 4],
    secup: ['calm', 600, 1, 4],
    postsite: ['calm', 30, 1, 5],
    postup: ['calm', 30, 1, 6],
    postmod: ['calm', 60, 1, 4],
    postheld: ['calm', 60, 1, 4],
    postdmg: ['calm', 60, 1, 5],
    postsafe: ['calm', 60, 1, 5],
    postfixed: ['calm', 60, 1, 4],
    unpaid: ['calm', 600, 1, 4],
    paid: ['calm', 600, 1, 4],
    trade: ['calm', 150, 0.3, 1],
    pass: ['calm', 200, 0.3, 1],
    liftup: ['calm', 120, 0.6, 3],
    liftburn: ['calm', 120, 0.6, 3],
    exercise: ['calm', 30, 1, 4],
    ruledout: ['calm', 25, 0.7, 3],
    courier: ['calm', 60, 1, 3],
    dive: ['calm', 60, 1, 4],
    recorder: ['calm', 60, 1, 5],
    silent: ['calm', 60, 1, 4]
  },
  call: null, // what is to be spoken of next: { kind, sub, t: s till then, r }
  callT: -99,
  noted: {}, // by kind: when it was last spoken of
  said1: [], // the last of them (the tests)
  busy: 0, // s left of the phrase being spoken
  see: {}, // what the watch saw last
  seeT: 0,
  moodT: 0,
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
  /* a slot of a mood: the real voices' packs or ours */
  slot(mood, ours) {
    return ours ? mood + '+' : mood;
  },
  files(k) {
    if (k.endsWith('!')) return MUSIC.list(k === 'fight!' ? 'radioOnFight' : 'radioOnCalm');
    const ours = k.endsWith('+');
    return MUSIC.list(k.startsWith('fight') ? 'radioFight' : 'radioCalm').filter(f => !!f.ours === ours);
  },
  /* the next pack of a slot: fetched, decoded, kept till the one being read is at its end */
  fetch(mood) {
    if (this.asked[mood] || this.next[mood]) return;
    const all = this.files(mood);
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
        if (buf) this.next[mood] = { f, buf, bag: f.runs.slice(), left: new Set(f.runs.keys()) };
      })
      .catch(() => MUSIC.miss(f))
      .finally(() => (this.asked[mood] = false));
  },
  /* one phrase of slot `k`'s pack, `g` as loud; → how long it lasts, s */
  say([at, len], g, key, k) {
    const c = this.ctx,
      s = c.createBufferSource(),
      v = c.createGain(),
      t = c.currentTime + 0.03,
      fight = this.mood === 'fight',
      rate = fight ? 1 + Math.random() * 0.07 : 0.98 + Math.random() * 0.04,
      d = len / 1000 / rate;
    s.buffer = this.pack[k].buf;
    s.playbackRate.value = rate;
    v.gain.value = g * (this.pack[k].f.ours ? 1 : this.THEIRS) * (0.8 + Math.random() * 0.35);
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
      this.busy = d;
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
  /* something happened: to be spoken of, if it is its turn. wait: s till then; see: the thing itself — on the screen it is spoken of far more
     often (true: it is); sub: which one ('hit' → 'frigate', 'rail' → 'base'), beside what fits any */
  note(kind, { wait = 0, see = null, sub = '' } = {}) {
    if (kind === 'covenant' && WORK.scene('talks')) kind = 'talks';
    const N = this.NOTES[kind];
    if (!N || !this.bus || this.off || !this.pack[N[0] + '!']) return false;
    const s = typeof CAM !== 'undefined' && CAM.shot && CAM.shot.sub,
      seen = see === true || (!!see && !!s && s.ship === see),
      r = N[3] + (seen ? 1 : 0),
      last = this.noted[kind];
    if (last != null && this.T - last < N[1] * (seen ? 0.6 : 1)) return false;
    if (!seen && Math.random() > N[2]) return false;
    if (this.call ? this.call.r >= r : r < 5 && this.T - this.callT < 4) return false;
    this.call = { kind, sub, t: wait, r };
    return true;
  },
  /* the one called for is spoken now: a run of its kind, one not heard yet if there is one */
  answer({ kind, sub }) {
    const k = this.NOTES[kind][0] + '!',
      p = this.pack[k];
    this.call = null;
    if (!p) return;
    const fit = [...p.f.on.keys()].filter(i => {
        const [tag, only] = p.f.on[i].split('@');
        return (tag === kind || (sub && tag === kind + ':' + sub)) && this.holds(only);
      }),
      fresh = fit.filter(i => p.left.has(i)),
      from = fresh.length ? fresh : fit;
    if (fresh.length < 2) p.stale = true; // the next pack, for the time after
    if (!from.length) return;
    const i = from[Math.floor(Math.random() * from.length)];
    p.left.delete(i);
    this.run = p.f.runs[i].slice();
    this.runK = k;
    this.over = null;
    this.at = 0;
    this.noted[kind] = this.callT = this.T;
    this.said1.push(p.f.on[i]);
    if (this.said1.length > 50) this.said1.shift();
  },
  /* a line that is true only of some: '@raiders' — the enemy is the raiders, '@skiff' — and only their skiffs, '@rock' — a base on a rock,
     '@post' — the group at an outpost of its own */
  holds(only) {
    if (!only) return true;
    if (only === 'post') return !!(LOCATIONS[NAV.loc] && LOCATIONS[NAV.loc].own); // (stage 28: at an outpost of ours)
    if (only === 'rock') return !!(SETS.list[0] && SETS.list[0].S && SETS.list[0].S.rock);
    const raiders = !BATTLE.on || BATTLE.faction() === 'raiders';
    return raiders && (only !== 'skiff' || !BATTLE.foes().some(c => c.heavy));
  },
  /* a run out of a slot's bag, by chance — none that names the raiders while the enemy is somebody else (`rd`: those that do) */
  draw(k) {
    const p = this.pack[k],
      ok =
        p.f.rd && p.f.rd.length && !this.holds('raiders')
          ? p.bag.filter(r => !p.f.rd.includes(p.f.runs.indexOf(r)))
          : p.bag;
    if (!ok.length) {
      p.bag = [];
      return null;
    }
    const r = ok[Math.floor(Math.random() * ok.length)];
    p.bag.splice(p.bag.indexOf(r), 1);
    return r;
  },
  /* what can be seen to happen without being told: the flight's phases, a dock, a tow, the last raider gone, what the director has cut to */
  watch() {
    const W = this.see,
      first = !W.on,
      F = FLEET.ships[0],
      now = {
        on: true,
        phase: NAV.phase,
        berth: !!(F && F.work && F.work.berth),
        docked: !!(F && F.work && F.work.berth && F.work.docked),
        kind: BATTLE.on ? BATTLE.kind : null,
        kills: BATTLE.kills,
        foes: BATTLE.on ? BATTLE.foes().length : 0,
        near: BATTLE.on ? BATTLE.near() : Infinity,
        tow: !!(WORK.towed && WORK.towed.role === 'towing'),
        call: WORK.callSay(),
        broken: !!(SIM.on && SIM.S && SIM.broken()),
        shot: CAM.shot
      };
    for (const f of ['covenant', 'consortium']) {
      now['war ' + f] = !!(SIM.on && SIM.S && SIM.atWar(f));
      now['trust ' + f] = !!(SIM.on && SIM.S && SIM.S.standing[f] >= 15);
    }
    for (const key of ['tanker', 'miner']) {
      const sh = FLEET.ships.find(s => s.key === key);
      now[key] = !!(sh && sh.work && sh.work.stage === 'hold' && !sh.work.called);
    }
    this.see = now;
    if (first) return;
    const up = k => now[k] && !W[k];
    if (now.phase !== W.phase) {
      const k = { align: 'turn', burn1: 'burn', flip: 'flip', burn2: 'brake', arrive: 'arrive' }[now.phase];
      if (k) this.note(k, { wait: 1.5 });
    }
    if (up('berth')) this.note('dock', { wait: 2 });
    if (up('docked')) this.note('docked', { wait: 1 });
    if (up('tanker') && WORK.op === 'supply') this.note('fuel', { wait: 1 });
    if (up('miner') && WORK.op === 'mine') this.note('mine', { wait: 1 });
    if (up('tow')) this.note('tow', { wait: 1 });
    if (now.call !== W.call) {
      const k = { 'ON HER WAY IN': 'called', ALONGSIDE: 'calledin', 'CASTING OFF': 'calledoff' }[now.call];
      if (k) this.note(k, { wait: 3 });
    }
    if (up('broken') && W.kind) this.note('broken', { wait: 1 });
    for (const f of ['covenant', 'consortium'])
      if (up('war ' + f)) this.note('war', { wait: 2, sub: f });
      else if (W['war ' + f] && !now['war ' + f]) this.note('peace', { wait: 2, sub: f });
      else if (up('trust ' + f)) this.note('trust', { wait: 2, sub: f });
    if (now.kind === 'drill' && W.kind !== 'drill') this.note('drill', { wait: 1 });
    if (now.kind === 'exercise' && W.kind !== 'exercise') this.note('exercise', { wait: 1 });
    if (now.kind === 'field' && W.kind !== 'field') this.note('mines', { wait: 1.5 });
    // the game's own (stage 28): what SIM did live — an outpost, a region's security, the courier's case, what a boarding party found
    for (const [k, sub] of SIM.events()) this.note(k, { wait: 1.5, sub });
    if (now.kind === 'sweep' && now.kills > W.kills) this.note('sweep', { wait: 0.6 });
    if (now.near < 2500 && W.near >= 2500) this.note('close', { wait: 0.2 });
    // the last raider gone: said a little after the word that he is down, if nobody else has come — and one was put down in this fight
    // (`BATTLE.kills` is the session's: the review, 2026-12-16)
    if (now.kind && !W.kind) this.k0 = now.kills;
    if (W.foes && !now.foes && now.kills > (this.k0 || 0) && now.kind !== 'strike') this.clearT = this.T + 6;
    if (now.foes) this.clearT = null;
    else if (this.clearT && this.T > this.clearT) {
      this.clearT = null;
      this.note('clear');
    }
    if (now.shot && now.shot !== W.shot) this.shown(now.shot);
  },
  /* the director has cut to something: what it is at */
  shown(shot) {
    const s = shot.sub || {},
      x = s.ship,
      w = x && x.work,
      o = { wait: 1.8, see: true };
    if (shot.vls || shot.chase) return; // (the salvo is told of by itself)
    if (BATTLE.real()) {
      if ((shot.gun || shot.turret) && x)
        this.note('guns', { ...o, sub: BATTLE.kind === 'strike' ? BATTLE.what(x.tL) : 'skiff' });
      return;
    }
    if (!x) {
      if (s.S && NAV.phase === 'orbit' && SIM.op(NAV.loc) === 'supply') this.note('station', o);
      return;
    }
    const k =
      x === WORK.defRock
        ? WORK.scene('deflect') && 'push'
        : x.key === 'drifter' || x.role === 'towed'
          ? 'hulk'
          : x.role === 'insp'
            ? !x.rogue && 'hauler'
            : x.role === 'shadow'
              ? 'covenant'
              : x.role === 'escort'
                ? WORK.job('pilgrim')
                  ? 'pilgrim'
                  : 'convoy'
                : x.role === 'towing'
                  ? 'tow'
                  : x.atW
                    ? 'wreck'
                    : x.atB
                      ? 'board'
                      : x.atS
                        ? 'survey'
                        : x.cut
                          ? 'drone'
                          : x.key === 'tug' && x.load
                            ? 'pod'
                            : x.key === 'shuttle' && x.out
                              ? WORK.scene('evac')
                                ? 'evac'
                                : WORK.scene('ferry')
                                  ? 'passengers'
                                  : 'shuttle'
                              : w && w.berth
                                ? !w.docked && 'dock'
                                : w && w.dock
                                  ? 'escort'
                                  : w && x.key === 'miner'
                                    ? w.stage === 'hold' && 'mine'
                                    : w && x.key === 'tanker'
                                      ? WORK.op === 'supply' && w.stage === 'hold' && 'fuel'
                                      : w && WORK.scene('patrol') && 'patrol';
    if (k) this.note(k, o);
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
    this.busy = Math.max(0, this.busy - dt);
    if (mood !== this.mood) {
      this.mood = mood;
      this.moodT = this.T;
      this.run = [];
      this.over = null;
      this.at = Math.min(Math.max(this.at, 0), 1) + (mood === 'fight' ? 0.5 : 5);
    }
    const fight = mood === 'fight',
      R = (a, b) => a + Math.random() * (b - a),
      ready = [];
    for (const k of [this.slot(mood, false), this.slot(mood, true)]) {
      let p = this.pack[k];
      if ((!p || (!p.bag.length && !(this.run.length && this.runK === k))) && this.next[k]) {
        p = this.pack[k] = this.next[k];
        this.next[k] = null;
      }
      if (!p || p.bag.length < 4) this.fetch(k);
      if (p && p.bag.length) ready.push(k);
    }
    for (const k of ['fight!', 'calm!']) {
      const p = this.pack[k];
      if ((!p || p.stale) && this.next[k] && !(this.run.length && this.runK === k)) {
        this.pack[k] = this.next[k];
        this.next[k] = null;
      } else if (!p || p.stale) this.fetch(k);
    }
    if (this.T - this.moodT > 60)
      for (const o of [fight ? 'calm' : 'fight', fight ? 'calm+' : 'fight+'])
        if (this.runK !== o || !this.run.length) this.pack[o] = this.next[o] = null; // the other mood's packs are not kept
    if ((this.seeT -= dt) <= 0 && this.watching) {
      this.seeT = 0.2;
      this.watch();
    }
    if (this.call && (this.call.t -= dt) <= 0) {
      // the phrase being spoken is let finish, a second or so at most; too late, and it is let go
      if (!hold && this.playing.size < 2 && (this.busy < 0.25 || this.call.t < -1.2)) this.answer(this.call);
      else if (this.call.t < -4) this.call = null;
    }
    if (!ready.length && !this.run.length) return;
    if (fight && !this.pack['fight!'] && BATTLE.hitsOnUs !== this.hits) {
      this.hits = BATTLE.hitsOnUs;
      this.at = Math.min(this.at, R(0.2, 0.7)); // one of ours is hit: somebody says so at once
    }
    if (fight && this.heat > this.was) this.at = Math.min(this.at, R(0.3, 1.5)); // they have come close: somebody says so
    this.was = this.heat;
    this.at -= dt;
    this.far -= dt;
    this.jam -= dt;
    if (fight && this.far < 0 && this.at > 2.5 && !this.playing.size && ready.length) {
      // another net, far off, in this one's gaps
      const k = ready[Math.floor(Math.random() * ready.length)],
        bag = this.pack[k].bag,
        r = bag[Math.floor(Math.random() * bag.length)];
      this.say(r[0], 0.3, false, k);
      this.far = R(10, 30);
    }
    if (fight && this.jam < 0) {
      this.tone(this.ctx.currentTime + 0.05, R(0.3, 1.2), R(1400, 2600), R(500, 1100), 0.03);
      this.jam = R(30, 80);
    }
    if (this.over && !hold && (this.over.t -= dt) <= 0) {
      // the second voice, a little under the first: a phrase that stands alone if there is one, so no answer is lost
      const k = this.over.k,
        bag = this.pack[k] && this.pack[k].bag;
      this.over = null;
      if (bag && bag.length) {
        const one = bag.findIndex(r => r.length === 1),
          i = one < 0 ? Math.floor(Math.random() * bag.length) : one,
          d = this.say(bag.splice(i, 1)[0][0], 0.8, false, k);
        this.at = Math.max(this.at, d + R(0.2, 0.6)); // the next one waits for both: two voices at once, never three
      }
    }
    if (this.at > 0 || hold) return;
    if (!this.run.length) {
      if (!ready.length) return; // all read, the next pack still on its way
      const ours = ready.filter(k => k.endsWith('+')),
        k = ours.length && (ours.length === ready.length || Math.random() < this.OURS) ? ours[0] : ready[0],
        r = this.draw(k);
      if (!r) return;
      this.runK = k;
      this.run = r.slice();
    }
    const d = this.say(this.run.shift(), 1, true, this.runK);
    this.at = d;
    if (!this.runK.endsWith('!') && Math.random() < this.OVER[mood]) {
      // somebody steps on it: another voice, of the other kind where there is one
      const other =
        ready.find(k => k !== this.runK && this.pack[k].bag.length) || (this.pack[this.runK].bag.length && this.runK);
      if (other) this.over = { t: R(0.35, Math.max(0.5, d * 0.6)), k: other };
    }
    if (this.run.length) this.at += fight ? R(0.2, 0.9) : R(0.5, 2.6);
    else {
      const q = 1 - this.pace();
      this.at += fight
        ? R(0.2, 1.4) + q * q * R(3, 8) + (1 - this.heat) * R(6, 16)
        : R(1, 4) + Math.pow(q, 1.6) * R(12, 48);
    }
  },
  /* silent, and the packs let go */
  hush() {
    for (const s of this.playing) s.stop();
    this.run = [];
    this.over = null;
    this.pack = {};
    this.next = {};
    this.mood = null;
    this.at = 0;
    this.call = null;
    this.see = {};
  },
  get watching() {
    return typeof CAM !== 'undefined' && typeof NAV !== 'undefined' && !!this.ctx.resume; // (not under a test's own clock)
  }
};
