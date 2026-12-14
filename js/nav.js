'use strict';
/* ===== The navigator: where the task force is, the game's date, and the transfer between two places =====
   No drawing here. `NAV.update(dt)` moves the date on and gives `NAV.at` — the group's position (heliocentric km), its
   own frame (fwd, up, right) and `head`, the way the ships' bows should point — to the far scene, the cameras and the
   fleet (js/fleet.js, which also reads `NAV.phase` for what the ships do).

   **The transfer** is a torch ship's: a burn all the way, a flip at the midpoint, a burn the other way (a brachistochrone).
   At `accel` m/s² over d metres it takes Tg = 2·√(d/a) — days to weeks, the date the route map shows. **On the screen it
   takes minutes**: the date runs faster the farther the group is from both ends (leaving a planet is seen at a pace the
   eye follows, the weeks of empty space in between are passed in a minute or two, the arrival is slow again). The
   distance flown is x = d/2·ξⁿ in the first half (ξ: the share of the first burn's screen time) and its mirror in the
   second; the date follows from the physics, t = √(2x/a) — so what the map says is true to the flight.

   **The path** hangs between the two places as they move (each end rides with its own body, so the group leaves at rest
   beside one and arrives at rest beside the other): a straight line from one to the other, with two corrections.
   - At a body the group never flies through it: if where it is bound lies below its horizon, it leaves level — along
     the horizon, towards the target — and pitches over to the line once clear (`E.f`, bent in over `E.x0`); the same,
     mirrored, when it arrives from behind the planet it is going to.
   - Wherever the line would pass through the Sun, a planet or its rings, it is pushed aside (`clear`, `bumps`).
   **The group's frame** is its orbit's while it circles a body (fwd along the track, up away from the body), and on a
   transfer turns slowly from the one orbit's to the other's — the formation never swings; **the ships turn, each about
   her own middle**: before the burn to where the path leaves (`align`), at the midpoint end for end (`flip`), after the
   braking burn back along the track (`arrive`). `head` is the path's tangent on the way and the track in orbit.

   Phases: `orbit` · `align` (the plan is made for the moment the burn starts; the ships turn to it) · `burn1` · `flip`
   (drives out; waits for the fleet) · `burn2` (astern first: braking) · `arrive` · `orbit`. */
const NAV = {
  ms: 0,
  loc: 'earth',
  phase: 'orbit',
  tp: 0,
  trip: null,
  at: null,
  x: 0,
  speed: 0,
  accel: 4.9, // m/s²: half a g, held all the way (the user, 2026-12-15: "a little faster, still within reason — Saturn should not be 49 days"; it was 0.3). Saturn: twelve days, at most 1 % of light
  pace: 1, // the screen time of a transfer, × (?pace=0.3: the tests)
  boost: 1, // how many times shorter TIME makes a flight (js/sim.js `drive`: accel holds it squared); the map shows the drive without it
  rate: 0, // the game's seconds a real second on a flight (the game: 1 by default — the user, 2026-12-14: "one to one, perhaps with a switch"); 0: the tour's time-lapse, minutes on the screen
  tour: true,
  stay: 150,
  stayT: 0,
  next: null,
  seq: 0, // stage 3: with no game yet the group goes from place to place by itself
  FLIP: 54, // s on the screen the flip is given in the plan (the flagship turns end for end in about 45)
  init(loc, ms) {
    this.ms = ms;
    this.loc = LOCATIONS[loc] ? loc : 'earth';
    this.phase = 'orbit';
    this.trip = null;
    this.tp = 0;
    this.stayT = 0;
    this.next = null;
    this.at = this.here();
  },
  here() {
    const o = SOL.orbit(this.loc, this.ms);
    o.loc = this.loc;
    o.x = 0;
    o.s = 0;
    o.head = o.fwd;
    return o;
  },
  /* put the group at a place at once (the property; the tests) */
  jump(loc) {
    if (!LOCATIONS[loc]) loc = 'earth';
    this.loc = loc;
    this.phase = 'orbit';
    this.trip = null;
    this.tp = 0;
    this.stayT = 0;
    this.next = null;
    this.seq++;
    this.at = this.here();
  },

  /* ---- one end of a trip: the place as it is on the date ms; e: the way to the other end (unit); out: leaving (else arriving).
     f: the way the path leaves (or comes in) there — e itself, unless that would take it through the body: then along the horizon ---- */
  end(loc, ms, e, out) {
    const o = SOL.orbit(loc, ms),
      E = { loc, body: o.body, free: !!o.free, up: o.up, fwd: o.fwd, r: o.free ? 600 : o.r, f: e };
    E.off = o.free ? [0, 0, 0] : vsub(o.pos, o.c);
    E.x0 = E.r * 4;
    const h = vdot(e, o.up) * (out ? 1 : -1); // how far above its horizon the other end is (leaving), or the group comes from (arriving)
    if (!o.free && h < 0) {
      const lv = vsub(e, vmul(o.up, vdot(e, o.up)));
      E.f = vlen(lv) > 0.05 ? vnorm(lv) : o.fwd;
    }
    _nm.makeBasis(_n1.set(...o.fwd), _n2.set(...o.up), _n3.set(...o.right));
    E.q = new THREE.Quaternion().setFromRotationMatrix(_nm);
    return E;
  },
  anchor(E, ms) {
    return E.free ? SOL.orbit(E.loc, ms).pos : vadd(SOL.posAt(E.body, ms), E.off);
  },
  /* ---- the plan of a trip that starts its burn on the date t0 ---- */
  plan(from, to, t0) {
    const a0 = SOL.orbit(from, t0).pos,
      b0 = SOL.orbit(to, t0).pos,
      d = Math.max(50, vlen(vsub(b0, a0)));
    const Tg = 2 * Math.sqrt((d * 1000) / this.accel),
      uni = this.rate > 0,
      k = uni ? 0 : 1,
      dur = clamp(70 + 40 * Math.log10(d / 1e5), 80, 300) * this.pace,
      H = uni ? Math.max(8, Tg / 2 / this.rate) : dur / 2; // at a rate: the date runs evenly, x = a·t²/2 as it is flown
    const t1 = t0 + (Tg + (H + H) * k + this.FLIP) * 1000,
      b1 = SOL.orbit(to, t1).pos,
      a1 = this.anchor(this.end(from, t0, [1, 0, 0], true), t1);
    const A = this.end(from, t0, vnorm(vsub(b0, a0)), true),
      B = this.end(to, t1, vnorm(vsub(b1, a1)), false);
    const n = E => (uni ? 2 : clamp(4 + 0.8 * Math.log10(d / 2 / (40 * E.r)), 4.5, 6.5));
    const tr = { from, to, t0, t1, Tg, d, k, H1: H, H2: H, n1: n(A), n2: n(B), A, B, bumps: [] };
    A.x0 = Math.min(A.x0, d / 3);
    B.x0 = Math.min(B.x0, d / 3);
    tr.ok = this.clear(tr);
    return tr;
  },
  /* where the path is, x km along it, on the date ms */
  pathAt(tr, x, ms) {
    const A = tr.A,
      B = tr.B,
      a = this.anchor(A, ms),
      b = this.anchor(B, ms),
      D = vsub(b, a),
      s = clamp(x / tr.d, 0, 1),
      e = vmul(D, 1 / tr.d);
    const gA = A.x0 * (1 - Math.exp(-x / A.x0)) * (1 - s) * (1 - s),
      gB = B.x0 * (1 - Math.exp(-(tr.d - x) / B.x0)) * s * s;
    const p = [0, 0, 0];
    for (let i = 0; i < 3; i++) p[i] = a[i] + D[i] * s + (A.f[i] - e[i]) * gA + (e[i] - B.f[i]) * gB;
    if (tr.bumps.length) {
      const wa = x / (2 * A.x0),
        wb = (tr.d - x) / (2 * B.x0),
        win = (1 - Math.exp(-wa * wa)) * (1 - Math.exp(-wb * wb)); // nothing of a push is left at either end
      for (const k of tr.bumps) {
        const u = (s - k.s) / k.w,
          g = Math.exp(-u * u) * win;
        p[0] += k.v[0] * g;
        p[1] += k.v[1] * g;
        p[2] += k.v[2] * g;
      }
    }
    return p;
  },
  /* the date the group is x km along (the plan's flip) */
  when(tr, x) {
    const h = tr.d / 2;
    if (x <= h) {
      const xi = Math.pow(x / h, 1 / tr.n1);
      return tr.t0 + ((tr.Tg / 2) * Math.pow(xi, tr.n1 / 2) + xi * tr.H1 * tr.k) * 1000;
    }
    const q = Math.pow((tr.d - x) / h, 1 / tr.n2);
    return tr.t1 - ((tr.Tg / 2) * Math.pow(q, tr.n2 / 2) + q * tr.H2 * tr.k) * 1000;
  },
  /* how near the path comes to what it must not cross: the worst of each body — [{ k, miss, need, bad, x, s, m: from the body to
     the path }]. The path is walked in short legs (shortest near its ends) and each leg's nearest point to the body taken, so a
     planet passed between two samples is not missed. Beside its own body at either end the group is as near as its orbit, so
     there only the surface counts. */
  near(tr, N) {
    const K = ['sun'];
    for (const E of [tr.A, tr.B])
      if (!E.free) for (const k of [E.body, BODIES[E.body].parent]) if (k && !K.includes(k)) K.push(k);
    const out = {},
      h = tr.d / 2;
    N = N || 72;
    let px = 0,
      pp = null,
      pc = null;
    for (let i = 0; i <= 2 * N; i++) {
      const u = i <= N ? i / N : (2 * N - i) / N,
        x = i <= N ? h * u * u * u : tr.d - h * u * u * u,
        ms = this.when(tr, x),
        p = this.pathAt(tr, x, ms),
        C = K.map(k => SOL.posAt(k, ms));
      if (pp)
        K.forEach((k, j) => {
          const b = BODIES[k],
            r0 = vsub(pp, pc[j]),
            seg = vsub(vsub(p, C[j]), r0),
            L2 = vdot(seg, seg),
            t = L2 > 0 ? clamp(-vdot(r0, seg) / L2, 0, 1) : 0,
            m = vadd(r0, vmul(seg, t)),
            miss = vlen(m),
            xq = px + (x - px) * t; // the leg as the body sees it (it moves too)
          const own =
            (k === tr.A.body && !tr.A.free && xq < 3 * tr.A.x0) ||
            (k === tr.B.body && !tr.B.free && tr.d - xq < 3 * tr.B.x0);
          const need = own ? b.R * 1.012 : k === 'sun' ? 1.2e7 : b.rings ? b.rings[1] * 1.08 : b.R * 1.3,
            bad = need - miss;
          if (!out[k] || bad > out[k].bad) out[k] = { k, miss, need, bad, own, x: xq, s: xq / tr.d, m };
        });
      px = x;
      pp = p;
      pc = C;
    }
    return Object.values(out);
  },
  /* push the path aside from what is in its way (each body's worst place, a few rounds) */
  clear(tr) {
    for (let it = 0; it < 10; it++) {
      const W = this.near(tr).filter(o => o.bad > 0);
      if (!W.length) return true;
      for (const w of W) {
        const dir = w.miss > w.need * 1e-3 ? vnorm(w.m) : [0, 1, 0],
          wa = w.x / (2 * tr.A.x0),
          wb = (tr.d - w.x) / (2 * tr.B.x0),
          win = (1 - Math.exp(-wa * wa)) * (1 - Math.exp(-wb * wb));
        let v = vmul(dir, (w.bad * 1.25 + w.need * 0.12) / Math.max(0.15, win));
        const wid = clamp((2.5 * w.need) / tr.d, 0.004, 0.3);
        for (const E of [tr.A, tr.B]) {
          if (E.free) continue;
          const reach = Math.abs(w.s - (E === tr.A ? 0 : 1)) * tr.d,
            dn = vdot(v, E.up);
          if (reach < 8 * E.x0 + 3 * wid * tr.d && dn < 0) v = vsub(v, vmul(E.up, dn));
        } // near an end the push has no part towards the body there: it would press the path into it
        tr.bumps.push({ s: w.s, w: wid, v });
      }
    }
    return !this.near(tr).some(o => o.bad > 0);
  },

  /* ---- go: the plan is made for the moment the ships have turned to where the path leaves ---- */
  go(to) {
    if (this.phase !== 'orbit' || !LOCATIONS[to] || to === this.loc) return false;
    let wait = 20,
      tr = null;
    for (let i = 0; i < 2; i++) {
      tr = this.plan(this.loc, to, this.ms + wait * 1000);
      wait = 5 + this.turn(Math.acos(clamp(vdot(tr.A.f, tr.A.fwd), -1, 1)));
    }
    tr = this.plan(this.loc, to, this.ms + wait * 1000);
    this.trip = tr;
    this.phase = 'align';
    this.tp = 0;
    this.x = 0;
    this.next = null;
    this.seq++;
    return true;
  },
  /* the game's rate changed: a flight under way goes on from where it is, at the new one */
  setRate(r) {
    this.rate = r;
    const tr = this.trip;
    if (!tr || tr.k || !(r > 0)) return;
    const H = Math.max(8, tr.Tg / 2 / r);
    if (this.phase === 'burn1') this.tp *= H / tr.H1;
    else if (this.phase === 'burn2') this.tp *= H / tr.H2;
    tr.H1 = tr.H2 = H;
  },
  /* a flight that began its burn on t0, taken up again on the date ms (a save; the time away). False: it is over by then */
  resume(from, to, t0, ms) {
    if (!(this.rate > 0) || !LOCATIONS[from] || !LOCATIONS[to] || from === to) return false;
    const tr = this.plan(from, to, t0),
      tg = (ms - t0) / 1000;
    if (ms >= tr.t1 - 1000) return false;
    this.loc = from;
    this.trip = tr;
    this.next = null;
    this.seq++;
    this.x = 0;
    this.ms = ms;
    if (tg <= 0) {
      this.phase = 'align';
      this.tp = 0;
    } else if (tg < tr.Tg / 2) {
      this.phase = 'burn1';
      this.tp = (tg / (tr.Tg / 2)) * tr.H1;
    } else {
      this.phase = 'burn2';
      this.tp = (1 - clamp((tr.t1 - ms) / 1000 / (tr.Tg / 2), 0, 1)) * tr.H2;
    }
    this.update(0);
    return true;
  },
  /* **a new course on the way** (the user, 2026-12-15: "not a button to turn back — the other places' buttons re-route, with an 'are you sure', and the group goes there").
     As the physics has it: before the midpoint she has flown t and x and is going at a·t — the bows go round and a burn of t stops her, at 2x (`halt`, `back`); there the game
     makes a place of the point (`LOCATIONS.way`: fixed, the group's frame kept) and she sets out from it like from any other. Past the midpoint she is braking for where she
     is bound already, and goes on from there. While she is only turning to leave: the order is simply withdrawn. Returns { T: seconds to the stop, stop: where } or null. */
  halt() {
    const tr = this.trip;
    if (!tr || tr.ret) return null;
    if (this.phase === 'align') {
      this.phase = 'orbit';
      this.trip = null;
      this.tp = 0;
      return { T: 0 };
    }
    if (this.phase !== 'burn1' || tr.k) return null;
    const xc = Math.max(this.x, 1e-3),
      tc = Math.sqrt((2 * xc * 1000) / this.accel),
      t1 = this.ms + (tc + this.FLIP) * 1000;
    tr.ret = {
      xc,
      tc,
      tau: 0,
      st: 0,
      u0: (Math.min(1, this.tp / tr.H1) * tr.H1) / (tr.H1 + this.FLIP + tr.H2),
      ms0: this.ms
    };
    tr.to = 'way';
    tr.t1 = t1;
    this.phase = 'flip';
    this.tp = 0;
    return { T: tc + this.FLIP, stop: this.pathAt(tr, Math.min(2 * xc, tr.d), t1) };
  },
  back(dt) {
    const tr = this.trip,
      r = tr.ret,
      a = this.accel / 1000,
      vc = a * r.tc,
      rate = this.rate || 1;
    let x = r.xc;
    if (r.st === 0) {
      this.ms += dt * 1000;
      this.speed = vc;
      if ((this.tp > 5 && this.ready()) || this.tp > 120) {
        r.st = 1;
        r.tau = 0;
        this.phase = 'burn2';
        this.tp = 0;
      }
    } else {
      r.tau = Math.min(r.tc, r.tau + dt * rate);
      this.ms += dt * rate * 1000;
      x = r.xc + vc * r.tau - (a * r.tau * r.tau) / 2;
      this.speed = Math.abs(vc - a * r.tau);
    }
    this.x = Math.max(0, x);
    this.at = this.frame(tr, this.x, this.ms, r.u0 * Math.sqrt(clamp(this.x / r.xc, 0, 2)), -1);
    if (r.st === 1 && r.tau >= r.tc) {
      const L = LOCATIONS.way,
        A = this.at;
      if (L) {
        L.fix = A.pos.slice();
        L.q = [A.fwd.slice(), A.up.slice(), A.right.slice()];
      } // stopped: the point is a place now, in the frame the group has
      this.loc = LOCATIONS.way ? 'way' : tr.from;
      this.phase = 'orbit';
      this.trip = null;
      this.tp = 0;
      this.stayT = 0;
      this.at = this.here();
    }
  },
  /* the tour's next place: any but this one */
  pick() {
    const K = Object.keys(LOCATIONS).filter(k => k !== this.loc);
    return K[Math.floor(Math.random() * K.length)];
  },
  /* the fleet's word (js/fleet.js): every ship points where the phase wants her; how long the slowest takes to turn through an angle. With no fleet: at once */
  ready() {
    return typeof FLEET === 'undefined' || !FLEET.ships.length || FLEET.aligned();
  },
  turn(a) {
    return typeof FLEET === 'undefined' || !FLEET.ships.length ? 0 : FLEET.turnTime(a);
  },

  update(dt) {
    const tr = this.trip;
    this.tp += dt;
    if (this.phase === 'orbit' || this.phase === 'arrive' || this.phase === 'align') {
      this.ms += dt * 1000;
      this.speed = 0;
      if (this.phase === 'align') {
        if (this.ms >= tr.t0) {
          this.ms = tr.t0;
          this.phase = 'burn1';
          this.tp = 0;
        }
        this.at = this.here();
        this.at.head = tr.A.f;
        return;
      }
      this.at = this.here();
      if (this.phase === 'arrive') {
        if ((this.tp > 4 && this.ready()) || this.tp > 120) {
          this.phase = 'orbit';
          this.trip = null;
          this.tp = 0;
          this.stayT = 0;
        }
        return;
      }
      if (!this.tour || (typeof SIM !== 'undefined' && SIM.on)) return; // the tour is for when there is no game: with one, only the player (or the XO) sends the group anywhere
      this.stayT += dt;
      if (!this.next && this.stayT > this.stay * 0.5) this.next = this.pick(); // known half a stay ahead: the map shows where to, and what is there is built meanwhile
      if (this.stayT > this.stay && this.next) {
        if (typeof WORK !== 'undefined' && WORK.busy() && this.stayT < this.stay + 420) WORK.callIn();
        else this.go(this.next);
      } // the ships away on errands come back first
      return;
    }
    if (tr.ret) return this.back(dt);
    const h = tr.d / 2,
      tot = tr.H1 + this.FLIP + tr.H2;
    let u = 0,
      sign = 1;
    if (this.phase === 'burn1') {
      const xi = Math.min(1, this.tp / tr.H1),
        tg = (tr.Tg / 2) * Math.pow(xi, tr.n1 / 2);
      u = (xi * tr.H1) / tot;
      this.x = h * Math.pow(xi, tr.n1);
      this.ms = tr.t0 + (tg + xi * tr.H1 * tr.k) * 1000;
      this.speed = (this.accel * tg) / 1000;
      if (xi >= 1) {
        this.phase = 'flip';
        this.tp = 0;
      }
    } else if (this.phase === 'flip') {
      this.x = h;
      this.ms = tr.t0 + (tr.Tg / 2 + tr.H1 * tr.k + Math.min(this.tp, this.FLIP)) * 1000;
      u = (tr.H1 + Math.min(this.tp, this.FLIP)) / tot;
      sign = -1;
      if ((this.tp > 5 && this.ready()) || this.tp > 120) {
        this.phase = 'burn2';
        this.tp = 0;
      }
    } else if (this.phase === 'burn2') {
      const xi = Math.min(1, this.tp / tr.H2),
        q = 1 - xi,
        tg = (tr.Tg / 2) * Math.pow(q, tr.n2 / 2);
      u = (tr.H1 + this.FLIP + xi * tr.H2) / tot;
      sign = -1;
      this.x = tr.d - h * Math.pow(q, tr.n2);
      this.ms = tr.t1 - (tg + q * tr.H2 * tr.k) * 1000;
      this.speed = (this.accel * tg) / 1000;
      if (xi >= 1) {
        this.loc = tr.to;
        this.phase = 'arrive';
        this.tp = 0;
        this.ms = tr.t1;
        this.at = this.here();
        return;
      }
    }
    this.at = this.frame(tr, this.x, this.ms, u, sign);
  },
  /* the group's place, its frame and where the bows point on the way; u: the share of the transfer's screen time gone */
  frame(tr, x, ms, u, sign) {
    const A = tr.A,
      B = tr.B,
      p = this.pathAt(tr, x, ms),
      dx = Math.max(0.05, Math.min(tr.d * 1e-6, Math.min(A.x0, B.x0) * 0.002)),
      x0 = clamp(x - dx, 0, tr.d - 2 * dx);
    const tan = vnorm(vsub(this.pathAt(tr, x0 + 2 * dx, ms), this.pathAt(tr, x0, ms)));
    _nq.copy(A.q).slerp(B.q, smoothstep(0.02, 0.98, u || 0));
    _n1.set(1, 0, 0).applyQuaternion(_nq);
    _n2.set(0, 1, 0).applyQuaternion(_nq);
    _n3.set(0, 0, 1).applyQuaternion(_nq);
    const E = x < tr.d / 2 ? A : B,
      body = E.free ? 'sun' : E.body,
      c = SOL.posAt(body, ms);
    return {
      pos: p,
      fwd: _n1.toArray(),
      up: _n2.toArray(),
      right: _n3.toArray(),
      head: vmul(tan, sign || 1),
      r: vlen(vsub(p, c)),
      body,
      loc: E.loc,
      x,
      s: x / tr.d,
      c
    };
  }
};
const _nm = new THREE.Matrix4(),
  _n1 = new V3(),
  _n2 = new V3(),
  _n3 = new V3(),
  _nq = new THREE.Quaternion();
