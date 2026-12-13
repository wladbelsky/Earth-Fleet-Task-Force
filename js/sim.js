'use strict';
/* ===== The game: the task force's books, the mission board, the executive officer, the save =====
   No drawing here and nothing of the screen: `SIM` is rules over a plain state (`SIM.S`, what `SAVE` writes), so the
   time away can be played through in a blink and the tests can run it without a frame.
   **The budget is allotted, never earned** (the user: a part of a fleet has no money of its own): the command grants
   so much an hour, and adds to it for every mission done. It is spent where the group resupplies — reaction mass,
   munitions, spares — and, from stage 7, on requests for ships and refits.
   **The board** holds a handful of offers from the command, each to a place of the kind its work wants (mining where
   there is rock, resupply at a friendly station, a strike at a raiders' den…), with what it grants, how risky it is
   and how long the offer stands. The player takes one — or leaves it to **the XO** (on by default: this is a
   wallpaper), who waits a little and takes the one that grants most for its time, resupplying first when the tanks
   or the magazines run low. Taken: the navigator flies the group there (js/nav.js), the work takes its minutes on
   station (stage 5 shows it), the grant is booked, the next is chosen.
   **Away**: when the wallpaper starts, the hours since it was last seen are played through at the XO's pace
   (`away`), capped, and what happened is shown once.
   State: { v, seed, n, budget, fuel, ammo, spares, ore, rating, done, standing: { consortium, covenant }, board, job,
   xo, loc, ms (the game's date), seen (the clock when last saved), log, tally }. */
const SIM = {
  S: null, on: true, wait: 0, summary: null, dirty: 0,
  V: 1, GRANT: 60,            // budget an hour from the command
  XO_WAIT: 22, BOARD: 8, AWAY_CAP: 12 * 3600, AWAY_PACE: 9 * 60,   // s the XO lets an offer lie; offers on the board; the most time away played through; a mission's time at the XO's pace
  /* what kinds of work there are, where each is done, what it grants and costs. where: by the place's set (or 'orbit': a bare orbit) */
  KINDS: {
    mining: { name: 'Mining run', where: ['rocks', 'mine'], pay: 1.0, stay: [170, 240], risk: [0, 1], ore: [20, 45], text: 'Cut ore at the claim and bring it in.' },
    resupply: { name: 'Resupply', where: ['yard', 'anchorage', 'ring', 'port', 'depot', 'outpost'], pay: 0.15, stay: [120, 170], risk: [0, 0], text: 'Take on reaction mass, munitions and spares.' },
    patrol: { name: 'Patrol', where: ['orbit', 'relay', 'outpost', 'yard', 'anchorage', 'ring', 'port', 'depot', 'works', 'rocks'], pay: 0.8, stay: [130, 200], risk: [0, 1], text: 'Show the flag and watch the lanes.' },
    survey: { name: 'Survey', where: ['orbit', 'rocks', 'relay', 'den', 'lair', 'hold', 'vigil', 'watch'], pay: 0.7, stay: [120, 180], risk: [0, 0], text: 'Chart the ground below for the command.' },
    drill: { name: 'Live-fire drill', where: ['orbit', 'yard', 'anchorage', 'outpost', 'relay', 'rocks'], pay: 0.6, stay: [110, 160], risk: [0, 0], ammo: [8, 16], text: 'Targets out, guns free. The crews need the practice.' },
    convoy: { name: 'Convoy escort', where: ['port', 'works', 'depot', 'yard', 'ring', 'anchorage'], pay: 1.1, stay: [140, 200], risk: [1, 2], who: 'consortium', text: 'Bring the haulers through.' },
    inspect: { name: 'Inspection', where: ['relay', 'orbit', 'rocks', 'port', 'depot', 'works', 'den', 'lair'], pay: 0.7, stay: [110, 160], risk: [0, 1], text: 'A contact that does not answer. Go and look.' },
    blockade: { name: 'Blockade', where: ['den', 'lair', 'hold', 'vigil', 'watch'], pay: 1.0, stay: [150, 220], risk: [1, 2], text: 'Nothing goes in or out while the group stands here.' },
    strike: { name: 'Strike', where: ['den', 'lair'], pay: 1.7, stay: [170, 240], risk: [2, 3], ammo: [18, 34], text: 'Raiders are working from this rock. Stop them.' },
    watch: { name: 'Border watch', where: ['hold', 'vigil', 'watch'], pay: 1.2, stay: [150, 210], risk: [1, 2], who: 'covenant', text: 'Stand off the Covenant\'s zone and be seen.' }
  },
  LOCAL_DAYS: 3, DISTANT: 2,   // an offer is local when the flight takes under three days (the same planet's family, or here); how many distant offers the board holds — the rest are local (the user, 2026-12-14: about 70–80 % local)
  isLocal(m) { return this.far(m.to).days < this.LOCAL_DAYS; },
  fresh(seed) { return { v: this.V, seed: seed || (Date.now() >>> 0), n: 0, budget: 400, fuel: 100, ammo: 100, spares: 100, ore: 0, rating: 0, done: 0, standing: { consortium: 0, covenant: 0 }, board: [], job: null, xo: true, loc: null, ms: 0, seen: Date.now(), log: [], tally: {} }; },
  rnd() { const S = this.S; S.n = (S.n + 1) >>> 0; let s = (S.seed + Math.imul(S.n, 0x9E3779B1)) >>> 0; s = Math.imul(s ^ (s >>> 15), 1 | s); s = (s + Math.imul(s ^ (s >>> 7), 61 | s)) ^ s; return ((s ^ (s >>> 14)) >>> 0) / 4294967296; },   // the game's own stream: a save carries it on
  ri(a, b) { return a + Math.floor(this.rnd() * (b - a + 1)); },
  /* how far a place is from where the group is, AU, and the days the flight takes */
  far(to, from) { const ms = this.S.ms || NAV.ms, d = vlen(vsub(SOL.orbit(to, ms).pos, SOL.orbit(from || this.S.loc || NAV.loc, ms).pos)); return { au: d / AU, days: 2 * Math.sqrt(d * 1000 / NAV.accel) / 86400 }; },
  burn(au) { return au <= 0 ? 0 : Math.round(3 + 5.5 * Math.log10(1 + au * 12)); },   // reaction mass a transfer takes, % of the tanks
  places(kind) { const K = this.KINDS[kind]; return Object.keys(LOCATIONS).filter(k => K.where.includes(LOCATIONS[k].set || 'orbit')); },
  /* one offer: local (a place under three days away, or here) or distant; of a kind if one is named, else drawn among the kinds that have such a place */
  offer(kind, now, local) {
    const S = this.S, near = p => this.far(p).days < this.LOCAL_DAYS, fit = k => this.places(k).filter(p => local == null || near(p) === local);
    const kinds = Object.keys(this.KINDS).filter(k => k !== 'resupply' && fit(k).length); kind = kind || kinds[Math.floor(this.rnd() * kinds.length)] || 'patrol';
    const K = this.KINDS[kind], P = fit(kind).length ? fit(kind) : this.places(kind), to = kind === 'resupply' ? P.slice().sort((a, b) => this.far(a).au - this.far(b).au)[0] : P[Math.floor(this.rnd() * P.length)], f = this.far(to), risk = this.ri(K.risk[0], K.risk[1]);
    const pay = Math.round((70 + 55 * Math.log10(1 + f.au * 12) + 60 * risk) * K.pay * (0.85 + this.rnd() * 0.3) / 5) * 5;
    return { id: ++S.n, kind, to, risk, pay, stay: this.ri(K.stay[0], K.stay[1]), ore: K.ore ? this.ri(K.ore[0], K.ore[1]) : 0, ammo: K.ammo ? this.ri(K.ammo[0], K.ammo[1]) : risk * this.ri(2, 6), until: (now == null ? Date.now() : now) + this.ri(8, 24) * 60000 };
  },
  /* keep the board full: expired offers go; always one resupply (the nearest station); DISTANT offers of days away, the rest local; never two of a kind to one place */
  fill(now) {
    const S = this.S; now = now == null ? Date.now() : now; S.board = S.board.filter(m => m.until > now);
    if (!S.board.some(m => m.kind === 'resupply')) S.board.push(this.offer('resupply', now));
    const work = () => S.board.filter(m => m.kind !== 'resupply'), far = () => work().filter(m => !this.isLocal(m));
    while (far().length > this.DISTANT) { const old = far().sort((a, b) => a.until - b.until)[0]; S.board = S.board.filter(m => m !== old); }   // the group has moved: what is now far beyond the board's share goes, the oldest first
    for (let i = 0; S.board.length < this.BOARD && i < 60; i++) { const m = this.offer(null, now, far().length >= this.DISTANT || i > 40 ? true : work().filter(o => this.isLocal(o)).length >= this.BOARD - 1 - this.DISTANT ? false : true);
      if (!S.board.some(o => o.kind === m.kind && o.to === m.to) && S.board.filter(o => o.kind === m.kind).length < 3) S.board.push(m); }
  },
  /* what the group must pay to fill up at a station */
  bill() { const S = this.S; return Math.round((100 - S.fuel) * 1.6 + (100 - S.ammo) * 1.2 + (100 - S.spares) * 1.0); },
  can(m) { return this.S.fuel >= this.burn(this.far(m.to).au) + (m.kind === 'resupply' ? 0 : 6); },   // enough in the tanks to get there (and, but for a resupply, a little over)
  /* take an offer: off the board, the group under way */
  take(id) { const S = this.S, m = S.board.find(o => o.id === id); if (!m || S.job || !this.can(m)) return false; S.board = S.board.filter(o => o !== m); const f = this.far(m.to); S.job = Object.assign({ state: 'transit', left: m.stay, au: f.au, days: f.days, from: S.loc }, m); S.fuel = Math.max(0, S.fuel - this.burn(f.au)); this.note(`${this.KINDS[m.kind].name}: bound for ${LOCATIONS[m.to].name}`); this.dirty = 1; return true; },
  /* the XO's choice: fill up when low (or when nothing else can be reached), else the offer that grants most for its time */
  choose() {
    const S = this.S, ok = S.board.filter(m => this.can(m)), sup = ok.filter(m => m.kind === 'resupply').sort((a, b) => this.far(a.to).au - this.far(b.to).au)[0];
    if (sup && (S.fuel < 38 || S.ammo < 30 || S.spares < 30)) return sup;
    const work = ok.filter(m => m.kind !== 'resupply' && (m.ammo || 0) <= S.ammo).map(m => ({ m, v: m.pay / (4 + this.far(m.to).days * 0.12 + m.stay / 60) })).sort((a, b) => b.v - a.v)[0];
    return work ? work.m : sup || null;
  },
  /* the work is done: book it */
  finish() {
    const S = this.S, j = S.job, K = this.KINDS[j.kind]; S.loc = j.to; S.job = null; S.done++; S.tally[j.kind] = (S.tally[j.kind] || 0) + 1;
    if (j.kind === 'resupply') { const want = this.bill(), paid = Math.floor(Math.min(S.budget, want)), k = want ? paid / want : 1; S.budget -= paid; S.fuel += (100 - S.fuel) * k; S.ammo += (100 - S.ammo) * k; S.spares += (100 - S.spares) * k; this.note(`Resupplied at ${LOCATIONS[j.to].name}: ${paid} of the budget spent`); }
    else { S.budget += j.pay; S.ore += j.ore; S.ammo = Math.max(0, S.ammo - j.ammo); S.spares = Math.max(0, S.spares - j.risk * this.ri(1, 4)); S.rating += 1 + j.risk; if (K.who) S.standing[K.who] = clamp(S.standing[K.who] + (K.who === 'covenant' ? -1 : 3), -100, 100);
      this.note(`${K.name} done at ${LOCATIONS[j.to].name}: +${j.pay} to the budget` + (j.ore ? `, ${j.ore} t of ore` : '')); }
    this.fill(); this.dirty = 1; return j;
  },
  note(s) { const L = this.S.log; L.unshift({ t: Date.now(), s }); if (L.length > 30) L.length = 30; },
  /* a new game, or the saved one; the time away played through */
  init(saved) {
    this.S = saved && saved.v === this.V ? saved : this.fresh(); const S = this.S; if (!LOCATIONS[S.loc]) S.loc = NAV.loc; else if (S.loc !== NAV.loc) jumpTo(S.loc);
    if (S.ms > 0) NAV.ms = S.ms; else S.ms = NAV.ms;
    if (S.job) { S.loc = S.job.to; jumpTo(S.loc); S.job.state = 'work'; }   // saved on the way: found at the place, the work beginning
    this.summary = saved ? this.away((Date.now() - S.seen) / 1000) : null; S.seen = Date.now(); this.fill(); NAV.tour = false; this.wait = 0;
  },
  /* sec of absence at the XO's pace: missions done, the grant accrued. Returns what to tell (null: too short to tell) */
  away(sec) {
    const S = this.S; if (!(sec > 90)) return null; const t = Math.min(sec, this.AWAY_CAP), b0 = S.budget, d0 = S.done, o0 = S.ore, now = Date.now(); let left = t;
    S.budget += Math.round(this.GRANT * t / 3600);
    if (S.job) { left -= Math.min(left, 120); this.finish(); }
    while (S.xo && left >= this.AWAY_PACE) { this.fill(now); const m = this.choose(); if (!m || !this.take(m.id)) break; left -= this.AWAY_PACE; S.ms += S.job.days * 864e5; this.finish(); }
    if (S.ms > NAV.ms) NAV.ms = S.ms; if (S.loc !== NAV.loc) jumpTo(S.loc);
    return { hours: sec / 3600, capped: sec > this.AWAY_CAP, missions: S.done - d0, budget: S.budget - b0, ore: S.ore - o0, at: S.loc };
  },
  update(dt) {
    const S = this.S; if (!S || !this.on) return; S.ms = NAV.ms; S.budget += this.GRANT * dt / 3600; const j = S.job;
    if (!j) { if (S.loc !== NAV.loc && NAV.phase === 'orbit') S.loc = NAV.loc; this.fill(); if (S.xo && (this.wait += dt) > this.XO_WAIT) { this.wait = 0; const m = this.choose(); if (m) this.take(m.id); } }
    if (S.job && S.job.state === 'transit') { const g = S.job; if (NAV.loc === g.to && NAV.phase === 'orbit') { g.state = 'work'; S.loc = g.to; this.note(`On station at ${LOCATIONS[g.to].name}`); this.dirty = 1; } else if (NAV.phase === 'orbit' && !NAV.trip) NAV.go(g.to); }
    else if (S.job && S.job.state === 'work') { if ((S.job.left -= dt) <= 0) { this.finish(); this.wait = this.XO_WAIT * 0.6; } }
    SAVE.tick(dt);
  }
};
/* ===== The save: one slot in the browser's storage, written every half minute and on every event; a code to carry it elsewhere ===== */
const SAVE = { KEY: 'eftf.save', t: 0, off: false,
  read() { try { const s = JSON.parse(localStorage.getItem(this.KEY) || 'null'); return s && typeof s === 'object' && s.v === SIM.V && Number.isFinite(s.budget) ? s : null; } catch (e) { return null; } },
  write() { if (this.off || !SIM.S) return false; SIM.S.seen = Date.now(); SIM.S.ms = NAV.ms; try { localStorage.setItem(this.KEY, JSON.stringify(SIM.S)); return true; } catch (e) { return false; } },
  tick(dt) { if ((this.t += dt) > 30 || SIM.dirty) { this.t = 0; SIM.dirty = 0; this.write(); } },
  code() { return btoa(unescape(encodeURIComponent(JSON.stringify(SIM.S)))); },
  load(code) { try { const s = JSON.parse(decodeURIComponent(escape(atob(code)))); if (!s || s.v !== SIM.V) return false; localStorage.setItem(this.KEY, JSON.stringify(s)); return true; } catch (e) { return false; } },
  wipe() { try { localStorage.removeItem(this.KEY); } catch (e) { /* no storage */ } }
};
