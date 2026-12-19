'use strict';
/* ===== The cameras: the local frame, the cinematic director and the isometric view =====
   The near scene (ships, 1 unit = 1 m) hangs in LOCAL, the task force's own frame: +X the way it goes (along its
   orbit's track; on a transfer the path's tangent), +Y up (away from the body it circles; between the planets the
   ecliptic's north), +Z = X × Y. There is no "down" in space, but the planet below gives the eye one.
   - 'cine' (default): a perspective camera that cuts between shots (CAM.shot). **A shot has a subject and a
     background.** The subject: one ship, or the whole group, or what stands at the place (a station, a rock) — the
     camera stands off it by its size. The background says which way the camera looks: the planet's limb low in the
     frame, the Sun over it, a neighbouring body, the stars. Each drifts slowly; a short fade between shots.
     The navigator's phases cut to shots of their own (`watch`): leaving, the planet falling away behind the ships;
     the flip, the whole group turning; the approach, the place ahead growing.
   - 'iso': the siblings' orthographic view of the whole group (static / orbit / drift round the local vertical).
   The far camera (SPACE.cam) always shares the near camera's turn, so the sky stands behind the ships as it should;
   in 'iso' it may tilt further down to keep a far-off planet in the frame (an orthographic view has no horizon).
   `CAM.focus` (a place in the near scene and a radius) is what the Sun's shadow map is fitted to (js/main.js). */
const LOCAL = new THREE.Group();
/* **The isometric view's camera: three's perspective one by its kind, orthographic by its matrix** (the user, 2026-12-16: "a great lag as it
   changes to isometric"). three keeps everything it draws apart by the camera's kind: at the first change every object was made ready anew,
   some ninety shaders written again — one frame of 3.2 s. The matrix is all the picture needs */
class IsoCamera extends THREE.PerspectiveCamera {
  constructor(near, far) {
    super(50, 1, near, far);
    Object.assign(this, { left: -1, right: 1, top: 1, bottom: -1 });
    this.updateProjectionMatrix();
  }
  updateProjectionMatrix() {
    if (this.left === undefined) return; // (called by three's own constructor)
    this.projectionMatrix.makeOrthographic(
      this.left,
      this.right,
      this.top,
      this.bottom,
      this.near,
      this.far,
      this.coordinateSystem,
      this.reversedDepth
    );
    this.projectionMatrixInverse.copy(this.projectionMatrix).invert();
  }
}
const CAM = {
  persp: null,
  ortho: null,
  view: null,
  fade: 1,
  shot: null,
  shotN: 0,
  force: null,
  forceSub: QS0.get('sub'), // force: a shot kind fixed by ?shot=; forceSub: its subject by ?sub= — scene | set | group | a class (tests, sheets)
  want: null,
  seen: '',
  near: false, // want: what the next shot should be (a cue from the navigator's phase)
  focus: { p: new V3(), R: 300 },
  isoAz: CFG.isoAngle * DEG,
  isoT: 0,
  init() {
    this.persp = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 1, 2e6); // far: a station of kilometres is seen from a thousand off (depth is spent near the near plane: `clip`)
    this.ortho = new IsoCamera(10, 60000);
    this.view = CFG.cam === 'iso' ? this.ortho : this.persp;
    if (QS0.get('shot') === 'board') this.force = 'board';
  },
  resize() {
    const a = innerWidth / Math.max(1, innerHeight);
    this.persp.aspect = a;
    this.persp.updateProjectionMatrix();
    const H = this.isoH() * Math.max(1, 1.5 / a);
    Object.assign(this.ortho, { left: (-H * a) / 2, right: (H * a) / 2, top: H / 2, bottom: -H / 2 });
    this.ortho.updateProjectionMatrix();
    SPACE.cam.aspect = a;
    SPACE.cam.updateProjectionMatrix();
  },
  up() {
    return (
      typeof document !== 'undefined' &&
      document.body.classList.contains('phone') &&
      document.body.classList.contains('sheet')
    );
  }, // the interface's sheet covers the lower half (js/ui.js)
  isoH() {
    return (this.all().R * 2.1 * 100) / CFG.zoom;
  }, // the isometric frame holds the whole group
  setMode(m) {
    CFG.cam = m === 'iso' ? 'iso' : 'cine';
    this.view = CFG.cam === 'iso' ? this.ortho : this.persp;
    this.shot = null;
  },
  /* the local frame from the group's own (js/nav.js NAV.at) */
  frame(ob) {
    _cx.set(...ob.fwd);
    _cy.set(...ob.up);
    _cz.set(...ob.right);
    _cm.makeBasis(_cx, _cy, _cz);
    LOCAL.quaternion.setFromRotationMatrix(_cm);
  },
  /* what a shot may be of: the ships and the group (js/fleet.js), what stands at the place (js/sets.js); with neither, a point */
  subjects() {
    const out =
      typeof FLEET !== 'undefined' && FLEET.ships.length ? FLEET.subjects() : [{ p: _c0, R: 150, w: 1, group: true }];
    if (typeof SETS !== 'undefined' && NAV.phase === 'orbit') for (const s of SETS.subjects()) out.push(s);
    if (typeof WORK !== 'undefined') for (const s of WORK.subjects(NAV.phase !== 'orbit')) out.push(s); // a boat on its way; under way, the haulers with the group
    if (typeof BATTLE !== 'undefined' && BATTLE.on && BATTLE.kind === 'sweep' && BATTLE.targets.length) {
      const t = BATTLE.targets.reduce((a, b) => (b.under > a.under ? b : a));
      out.push({ p: t.p, R: 60, w: 2, mine: true });
    } // clearing the approaches: the mine most under fire
    if (typeof BATTLE !== 'undefined' && BATTLE.on && BATTLE.kind === 'drill' && BATTLE.hulk)
      out.push({ p: BATTLE.hulk.p, R: BATTLE.hulk.R, w: 1.5, hulk: true }); // a drill's hulk, the shells coming in
    /* in a fight (the user, 2026-12-16: "a ship that does nothing in the frame"): what fires is the subject — a ship that fired these four seconds
       three times over, one that did not a quarter; the enemy's ships are subjects of their own */
    if (this.fight()) {
      const T = FLEET.T;
      for (const o of out)
        if (o.ship) o.w *= o.ship.busyT != null && T - o.ship.busyT < 4 && o.ship.dmg <= 70 ? 3 : 0.25;
        else if (o.group) o.w = 1;
      for (const c of BATTLE.foes()) out.push({ p: c.pos, R: Math.max(30, c.S.R), w: 2.5, foe: c });
    }
    return out;
  },
  /* a fight on where the camera should show it */
  fight() {
    return typeof BATTLE !== 'undefined' && BATTLE.on;
  },
  /* what a subject is shooting at (or, for one of theirs, the nearest of ours), a point in the group's frame */
  aimOf(sub) {
    if (sub.at) return sub.at; // a boat at work: at the hull she is at
    if (sub.ship && BATTLE.kind === 'drill') return BATTLE.hulk ? BATTLE.hulk.p : null; // (a drill: at the hulk only)
    if (sub.ship) {
      const t = sub.ship.tL || sub.ship.tS;
      if (t && t.p === BATTLE.aimP && SETS.list[0]) return SETS.list[0].p;
      if (t && !t.pos && t !== BATTLE.hulk) return null; // (a mine, a target drone: gone in a blink, the shot swung from one to the next — the user, 2026-12-19, of a minefield)
      return t ? t.pos || t.p : null;
    } // at a base: its middle (where her guns aim wanders over it)
    if (sub.foe) {
      let b = null,
        d = 1e9;
      for (const sh of FLEET.ships) {
        const x = sh.slot.distanceTo(sub.p);
        if (x < d) {
          d = x;
          b = sh.slot;
        }
      }
      return b;
    }
    const f = BATTLE.foes()[0],
      it = SETS.list[0];
    if (f) return f.pos;
    if (BATTLE.kind === 'strike' && it && sub.p !== it.p) return it.p;
    let b = null,
      d = 1e9;
    for (const sh of FLEET.ships) {
      const x = sh.slot.distanceTo(sub.p);
      if (x < d) {
        d = x;
        b = sh.slot;
      }
    }
    return b;
  }, // the base itself: at the nearest of ours (not at its own middle: no way to look)
  all() {
    const S = this.subjects();
    return S.find(s => s.scene) || S.find(s => s.group) || S[0];
  }, // the whole of what is here: the group, and what stands beside it
  update(dt) {
    if (CFG.cam === 'iso') this.iso(dt);
    else this.cine(dt);
    // the far camera: the same turn (and field of view), at the origin of the far scene
    const F = SPACE.cam;
    F.quaternion.copy(this.view.quaternion);
    if (CFG.cam === 'iso') {
      F.fov = 50;
      this.isoTilt(F);
    } else F.fov = this.persp.fov;
    F.near = SPACE.nearKm;
    F.far = FAR_PLANE;
    F.updateProjectionMatrix();
  },

  /* ---- cinematic ---- */
  cine(dt) {
    this.watch();
    if (!this.shot || this.shot.t >= this.shot.dur) this.next();
    const s = this.shot;
    s.t += dt;
    if (s.chase) {
      const m = s.chase,
        P = this.persp,
        alive = BATTLE.miss.includes(m) && this.rideD(m) > 0;
      if (!alive && !s.gone) {
        s.gone = true;
        s.dur = Math.min(s.dur, s.t + 1.2);
      } // riding a missile: behind her, a little above, the way she goes ahead; away before she strikes (the flash would fill the frame) or flies into a station
      _a.copy(m.v).normalize();
      s.vd.lerp(_a, Math.min(1, dt * 3)).normalize();
      _b.copy(m.p)
        .addScaledVector(s.vd, -s.back)
        .addScaledVector(_up.set(0, 1, 0), s.up);
      _c.copy(m.p).addScaledVector(s.vd, 300);
      P.position.copy(_b).applyQuaternion(LOCAL.quaternion);
      _c.applyQuaternion(LOCAL.quaternion);
      P.quaternion.setFromRotationMatrix(
        _cm.lookAt(P.position, _c, _up.set(0, 1, 0).applyQuaternion(LOCAL.quaternion))
      );
      P.fov = s.fov;
      P.near = 0.5;
      P.updateProjectionMatrix();
      this.focus.p.copy(m.p).applyQuaternion(LOCAL.quaternion);
      this.focus.R = 60;
      this.fade = Math.min(1, smoothstep(0, this.F, s.t), smoothstep(0, this.F, s.dur - s.t));
      return;
    }
    if (
      s.vls &&
      s.vls.first &&
      !s.cued &&
      s.vls.k >= s.vls.pick.length &&
      s.vls.t > (s.vls.wait || 1) + s.vls.pick.length * 0.4 + 0.6 &&
      BATTLE.miss.includes(s.vls.first)
    ) {
      s.cued = true;
      const m = s.vls.first;
      if (!this.hold && !this.want && !this.force) this.cue({ make: () => this.chaseShot(m) });
    } // the salvo seen, then one of its missiles ridden (never over a ship the player chose, nor a shot cued meanwhile)
    if (s.board) {
      const b = s.board,
        g = b.sh.S.group,
        P = this.persp; // a camera on a ship's own hull: it turns and burns with her
      P.position.copy(b.p).applyQuaternion(g.quaternion).add(g.position).applyQuaternion(LOCAL.quaternion);
      P.quaternion
        .copy(LOCAL.quaternion)
        .multiply(g.quaternion)
        .multiply(b.q)
        .multiply(_q2.setFromAxisAngle(_p.set(0, 1, 0), b.pan * Math.sin(s.t * 0.09)));
      P.fov = s.fov;
      P.near = 0.6;
      P.updateProjectionMatrix();
      this.focus.p.copy(b.sh.slot).applyQuaternion(LOCAL.quaternion);
      this.focus.R = b.sh.S.R;
      this.fade = Math.min(1, smoothstep(0, this.F, s.t), smoothstep(0, this.F, s.dur - s.t));
      return;
    }
    this.look(s, s.t, _l);
    const d = this.dist(s),
      pole = s.pole ? this.local(_pw.set(...SOL.axes[s.pole].pole), _pl).multiplyScalar(s.psign || 1) : null;
    this.place(this.persp, _l, s.roll + (s.droll * s.t) / s.dur, d, pole, s.sub.p, s.ox, s.oy, s.fov);
    this.persp.fov = s.fov;
    this.persp.near = this.clip(this.persp.position, s);
    this.persp.updateProjectionMatrix();
    this.focus.p.copy(s.sub.p).applyQuaternion(LOCAL.quaternion);
    this.focus.R = s.sub.R;
    const f = this.F;
    this.fade = Math.min(1, smoothstep(0, f, s.t), smoothstep(0, f, s.dur - s.t)); // into the dark and out of it, unhurried (the user, 2026-12-15: slower, smoother)
  },
  /* the navigator's phases cut to their own shots */
  watch() {
    const tr = NAV.trip,
      key = NAV.phase + (NAV.phase === 'burn2' && tr && tr.H2 - NAV.tp < 30 ? '+' : '') + NAV.seq;
    if (key === this.seen) return;
    const first = !this.seen;
    this.seen = key;
    if (first || this.force) return;
    if (NAV.phase === 'burn1')
      this.cue({
        kind: tr.A.free ? 'stars' : 'body',
        target: tr.A.free ? null : tr.A.body,
        dur: 30,
        wide: true,
        fov: 40
      });
    else if (NAV.phase === 'flip') this.cue({ kind: 'stars', dur: NAV.FLIP - 4, wide: true });
    else if (key.includes('+'))
      this.cue(tr.B.free ? { kind: 'ahead', dur: 36 } : { kind: 'body', target: tr.B.body, dur: 36, fov: 40 });
    else if (NAV.phase === 'orbit' && this.shot) this.cue(null);
  },
  F: 1.3,
  boards: QS0.get('board') !== '0',
  cue(w) {
    this.want = w;
    if (this.shot) this.shot.dur = Math.min(this.shot.dur, this.shot.t + this.F);
  },
  /* **an on-board camera** (the user, 2026-12-15): fixed to a ship's hull — on her back looking aft along her, at her stern looking forward, off either flank; on the flagship also over the flight deck. One shot in five; `?shot=board` always.
     **Where: clear of everything she carries** (the user, 2026-12-16: a camera inside the tanker's tanks and lattice): heights and offsets from the whole
     hull's extent (js/work.js `span` over her length, not a slab of it), each place tried twice as far out, and kept only if the hull leaves the
     view open (`clear`); none open — no on-board shot this time. */
  boardShot() {
    const S = FLEET.ships,
      pickW = (a, w) => {
        let r = Math.random() * a.reduce((x, k) => x + w(k), 0);
        return a.find(k => (r -= w(k)) < 0) || a[0];
      };
    const sh = this.forceSub ? S.find(s => s.key === this.forceSub) || S[0] : pickW(S, s => FLEET.busy(s)),
      H = sh.S, // a ship that is doing something, sooner
      L = H.len,
      E = WORK.span(H, H.cx - L, H.cx + L, 1e9),
      R = Math.max(H.R, 8),
      fov = rand(52, 64),
      V = [];
    const look = (p, t) => [p, [t[0] - p[0], t[1] - p[1], t[2] - p[2]]]; // from a place on her, at a point of her further along: she stands in the frame
    for (const k of [1, 2]) {
      const up = Math.max(4, 0.1 * R) * k,
        off = Math.max(6, 0.14 * R) * k;
      V.push(
        look([H.cx + 0.42 * L, E.y1 + up, 0], [H.cx - 0.25 * L, E.y1 * 0.3, 0]),
        look([H.cx - 0.45 * L, E.y1 + up, (k === 1 ? 1 : -1) * 0.25 * R], [H.cx + 0.2 * L, E.y1 * 0.3, 0]),
        look([H.cx + 0.38 * L, E.y1 * 0.3, E.z1 + off], [H.cx - 0.2 * L, 0, 0]),
        look([H.cx - 0.3 * L, E.y1 * 0.3, E.z0 - off], [H.cx + 0.25 * L, 0, 0])
      );
    } // (none under her keel: that side is nearly always in her own shadow)
    if (sh.key === 'flagship')
      V.push(
        [
          [131, 25, 13],
          [-1, -0.12, -0.1]
        ],
        [
          [20, 30, -12],
          [1, -0.16, 0.1]
        ]
      );
    const basis = d => this.basis(d);
    /* (of the views, one with the light behind the camera is the likelier; they are tried one by one in a drawn order till one is open) */
    const sun = this.local(SPACE.dirTo('sun', _w), _sl),
      wt = c => Math.max(0.12, 0.55 - _a.set(c[1][0], c[1][1], c[1][2]).normalize().applyQuaternion(sh.q).dot(sun));
    let got = null;
    while (V.length) {
      const c = pickW(V, wt);
      V.splice(V.indexOf(c), 1);
      if (this.clear(H, c[0], basis(c[1]), fov, L)) {
        got = c;
        break;
      }
    }
    if (!got) return null;
    const [p, d] = got,
      [x, y, z] = basis(d);
    return {
      kind: 'board',
      board: {
        sh,
        p: new V3(p[0], p[1], p[2]),
        q: new THREE.Quaternion().setFromRotationMatrix(_cm.makeBasis(x, y, z)),
        pan: rand(0.04, 0.12)
      },
      sub: { p: sh.slot, R: H.R, ship: sh },
      t: 0,
      dur:
        (this.want && this.want.dur) ||
        (this.fight() ? Math.max(12, CFG.shot * rand(0.45, 0.7)) : CFG.shot * rand(0.6, 1.1)), // quicker in a fight, as the rest
      fov
    };
  },
  /* **a camera on a gun** (the user, 2026-12-16): behind and above a mount that has just fired, looking along its line of fire at the target, fixed to
     the ship (it turns with her). The great mounts the likelier. Only where the hull leaves the view open */
  gunShot() {
    const T = FLEET.T,
      C = [];
    for (const sh of FLEET.ships) {
      if (!(sh.busyT != null && T - sh.busyT < 3) || sh.dmg > 70) continue;
      const tg = sh.tL || sh.tS;
      if (!tg) continue;
      for (const t of sh.S.turrets) if (t.on && t.mount) C.push([sh, t, tg]);
    }
    for (let k = 0; k < 6 && C.length; k++) {
      let w =
        Math.random() * C.reduce((a, c) => a + (c[1].mount.size === 'L' ? 4 : c[1].mount.size === 'M' ? 2 : 1), 0);
      const c = C.find(c => (w -= c[1].mount.size === 'L' ? 4 : c[1].mount.size === 'M' ? 2 : 1) < 0) || C[0];
      const [sh, t, tg] = c,
        H = sh.S,
        g = H.group,
        m = H.muzzle(t, new V3()),
        up = new V3().setFromMatrixColumn(t.mount.m, 1).normalize(),
        sz = ({ S: 1, M: 1.8, L: 3.2 }[t.mount.size] || 1) * (t.mount.big ? 1.7 : 1);
      const d = (tg.pos || tg.p)
          .clone()
          .sub(g.position)
          .applyQuaternion(_q.copy(g.quaternion).invert())
          .sub(m)
          .normalize(),
        p = m
          .clone()
          .addScaledVector(d, -9 * sz)
          .addScaledVector(up, 4.5 * sz),
        B = this.basis([d.x, d.y, d.z]),
        fov = rand(38, 50);
      if (!this.clear(H, [p.x, p.y, p.z], B, fov, Math.min(H.len, 120))) {
        C.splice(C.indexOf(c), 1);
        continue;
      }
      return {
        kind: 'board',
        gun: true,
        board: { sh, p, q: new THREE.Quaternion().setFromRotationMatrix(_cm.makeBasis(B[0], B[1], B[2])), pan: 0.015 },
        sub: { p: sh.slot, R: H.R, ship: sh },
        t: 0,
        dur: rand(11, 15),
        fov
      };
    }
    return null;
  },
  /* **the great guns as they fire** (the user, 2026-12-16): a camera fixed to her hull beside one of her great turrets — off its flank, a little
     ahead of its muzzles and above them — looking back at the house and the barrels, so each shot's flash is in the frame; a battleship's
     main battery three times as likely as another's great mount; the turret trained on a target, the ship firing; the view open (`clear`) */
  turretShot() {
    const C = [];
    for (const sh of FLEET.ships) {
      if (sh.dmg > 70 || !sh.tL) continue;
      for (const t of sh.S.turrets)
        if (t.on && t.mount && t.mount.size === 'L' && t.arm && t.arm.W.role === 'guns') C.push([sh, t]);
    }
    /* a mount on her sunlit side the likelier (a belly turret is in her shadow); a battleship's three times */
    const sunIn = sh =>
        this.local(SPACE.dirTo('sun', _w), new V3()).applyQuaternion(_q.copy(sh.S.group.quaternion).invert()),
      wt = c =>
        (c[0].key === 'battleship' ? 3 : 1) *
        (new V3().setFromMatrixColumn(c[1].mount.m, 1).normalize().dot(sunIn(c[0])) > -0.2 ? 3 : 0.3);
    for (let k = 0; k < 6 && C.length; k++) {
      let w = Math.random() * C.reduce((a, c) => a + wt(c), 0);
      const c = C.find(c => (w -= wt(c)) < 0) || C[0],
        [sh, t] = c,
        H = sh.S,
        sz = 3.2 * (t.mount.k || 1), // (a battleship's main battery is made larger with her: its mount's k)
        base = new V3().setFromMatrixPosition(t.mount.m),
        up = new V3().setFromMatrixColumn(t.mount.m, 1).normalize(),
        d = H.muzzle(t, new V3()).sub(base);
      d.addScaledVector(up, -d.dot(up));
      if (d.lengthSq() < 1e-6) {
        C.splice(C.indexOf(c), 1);
        continue;
      }
      d.normalize();
      const side0 = new V3().crossVectors(up, d),
        sn = side0.dot(sunIn(sh)),
        side = side0.multiplyScalar(Math.abs(sn) > 0.15 ? Math.sign(sn) : Math.random() < 0.5 ? -1 : 1), // (from her sunlit flank)
        p = base
          .clone()
          .addScaledVector(d, rand(7, 10) * sz)
          .addScaledVector(side, rand(6.5, 9) * sz)
          .addScaledVector(up, rand(3.5, 5) * sz),
        look = base
          .clone()
          .addScaledVector(d, 3.6 * sz)
          .addScaledVector(up, 0.8 * sz),
        f = look.clone().sub(p),
        B = this.basis([f.x, f.y, f.z]),
        fov = rand(46, 56); // (the muzzles in the frame: their flash at each shot)
      if (!this.clear(H, [p.x, p.y, p.z], B, fov, Math.min(f.length() * 1.6, H.len))) {
        C.splice(C.indexOf(c), 1);
        continue;
      }
      return {
        kind: 'board',
        gun: true,
        turret: true,
        board: { sh, p, q: new THREE.Quaternion().setFromRotationMatrix(_cm.makeBasis(B[0], B[1], B[2])), pan: 0.008 },
        sub: { p: sh.slot, R: H.R, ship: sh },
        t: 0,
        dur: rand(10, 14),
        fov
      };
    }
    return null;
  },
  /* a salvo begins (js/battle.js): now and then the director cuts to her cells — from off her side, above them, the lids and the way out in the frame.
     Not often (the user: at a station's defense a launch every forty seconds, each cutting the shot before short): once in a minute
     and a half at most, a third of the salvos, never into a shot younger than ten seconds */
  SALVO_GAP: 90,
  salvo(sh, V) {
    if (
      CFG.cam === 'iso' ||
      this.hold ||
      this.force ||
      !this.shot ||
      this.want ||
      this.shot.vls ||
      this.shot.chase ||
      this.shot.t < 10 ||
      FLEET.T - (this.salvoT == null ? -1e9 : this.salvoT) < this.SALVO_GAP ||
      Math.random() > 0.35
    )
      return;
    /* never over a salvo or a missile already being shown */ const H = sh.S,
      c = new V3(),
      n = new V3(),
      p = new V3(),
      q = new V3();
    const sun = this.local(SPACE.dirTo('sun', _w), new V3()).applyQuaternion(_q.copy(H.group.quaternion).invert());
    let m = 0;
    for (const i of V.pick) {
      H.cellAt(i, p, q);
      if (SPACE.seen > 0.3 && q.dot(sun) < 0.05) continue;
      c.add(p);
      n.add(q);
      m++;
    }
    if (!m) return; // only the cells on her lit side are framed; none lit: not this salvo
    c.multiplyScalar(1 / m);
    n.normalize();
    const side = new V3(0, 0, 1).addScaledVector(n, -n.z).normalize(),
      L = H.len;
    const ks = [1, -1].sort((a, b) => side.dot(sun) * b - side.dot(sun) * a); // the side the Sun is on first: the light behind the camera
    for (const k of ks) {
      const cam = c
          .clone()
          .addScaledVector(n, 22 + L * 0.06)
          .addScaledVector(side, k * (22 + L * 0.05))
          .add(p.set(L * 0.08, 0, 0)),
        look = c.clone().addScaledVector(n, 7),
        d = look.sub(cam),
        B = this.basis([d.x, d.y, d.z]),
        fov = 46;
      if (!this.clear(H, [cam.x, cam.y, cam.z], B, fov, Math.min(L, 90))) continue;
      this.salvoT = FLEET.T;
      V.wait = 2 * this.F + 0.5; // the launch waits for the shot (the user, 2026-12-17: some showed only the lids closing): the shot before fades out, this one in, then the first leaves
      this.cue({
        make: () => ({
          kind: 'board',
          vls: V,
          board: {
            sh,
            p: cam,
            q: new THREE.Quaternion().setFromRotationMatrix(_cm.makeBasis(B[0], B[1], B[2])),
            pan: 0
          },
          sub: { p: sh.slot, R: H.R, ship: sh },
          t: 0,
          dur: V.wait - this.F + V.pick.length * 0.4 + 3.2,
          fov
        })
      });
      return;
    }
  },
  /* riding a missile (the user, 2026-12-17): not for less than five seconds of her flight — the cuts would come too quick */
  chaseShot(m) {
    if (!BATTLE.miss.includes(m)) return null;
    const left = this.rideT(m);
    if (left < 5) return null;
    return {
      kind: 'chase',
      chase: m,
      vd: m.v.clone().normalize(),
      back: rand(48, 70),
      up: rand(7, 12),
      sub: { p: m.p, R: 20 },
      t: 0,
      dur: Math.min(rand(7, 10), left + 1),
      fov: rand(50, 60)
    };
  },
  /* how much of her way is left to ride: to 700 m off her target, and to 450 m off the hull of a station or base she flies at
     (the user, 2026-12-17: the camera went through the raiders' station with her) */
  rideD(m) {
    const tp = m.tgt && (m.tgt.slot || m.tgt.pos || m.tgt.p);
    let d = tp ? m.p.distanceTo(tp) - 700 : 1e9;
    const it = SETS.loc === NAV.loc && SETS.list[0];
    if (it && it.R) d = Math.min(d, m.p.distanceTo(it.p) - it.R - 450);
    return d;
  },
  rideT(m) {
    const D = this.rideD(m);
    if (D <= 0) return 0;
    const v = m.v.length(),
      a = 90,
      cap = 460,
      tc = Math.max(0, (cap - v) / a),
      dc = v * tc + (a * tc * tc) / 2; // her drive: +90 m/s² to 460 m/s (js/battle.js)
    return D <= dc ? (Math.sqrt(v * v + 2 * a * D) - v) / a : tc + (D - dc) / cap;
  },
  basis(d) {
    const z = new V3(-d[0], -d[1], -d[2]).normalize(),
      x = new V3().crossVectors(_up.set(0, 1, 0), z);
    if (x.lengthSq() < 1e-6) x.set(1, 0, 0);
    x.normalize();
    return [x, new V3().crossVectors(z, x), z];
  },
  /* the view from p (the ship's frame; basis x, y, z — the camera looks along −z) is open: nothing of the hull within 2 m of it, and of the frame cut in 8 × 6,
     no cell of the middle and no more than a few of the upper four rows with hull nearer than a quarter of her length (the lowest rows may hold her deck) */
  /* her hull's points for `clear`, thinned to some 6000 and kept on her (the review, 2026-12-17: every vertex of the flagship's, ten views a cut, cost a frame) */
  cloud(H) {
    let m = null;
    for (const o of H.group.children)
      if (
        o.isMesh &&
        !o.isInstancedMesh &&
        o.geometry &&
        o.geometry.attributes.position &&
        (!m || o.geometry.attributes.position.count > m.geometry.attributes.position.count)
      )
        m = o;
    if (!m) return null;
    if (H._cloud && H._cloud.g === m.geometry) return H._cloud.a;
    const s = m.geometry.attributes.position.array,
      n = s.length / 3,
      k = Math.max(1, Math.floor(n / 6000)),
      a = new Float32Array(Math.floor(n / k) * 3);
    for (let i = 0, j = 0; j < a.length; i += k * 3, j += 3) {
      a[j] = s[i];
      a[j + 1] = s[i + 1];
      a[j + 2] = s[i + 2];
    }
    H._cloud = { g: m.geometry, a };
    return a;
  },
  clear(H, p, [x, y, z], fov, L) {
    const a = this.cloud(H);
    if (!a) return true;
    const tv = Math.tan((fov * DEG) / 2) * 0.9,
      th = tv * Math.min(1.6, this.persp.aspect || 1.6),
      near = Math.max(30, 0.25 * L),
      cells = new Uint8Array(48);
    for (let i = 0; i < a.length; i += 3) {
      const rx = a[i] - p[0],
        ry = a[i + 1] - p[1],
        rz = a[i + 2] - p[2];
      if (rx * rx + ry * ry + rz * rz < 6.25) return false;
      const f = -(rx * z.x + ry * z.y + rz * z.z);
      if (f <= 0.5 || f > near) continue;
      const u = (rx * x.x + ry * x.y + rz * x.z) / f / th,
        v = (rx * y.x + ry * y.y + rz * y.z) / f / tv;
      if (u < -1 || u >= 1 || v < -1 || v >= 1) continue;
      const j = Math.floor((v + 1) * 3),
        k = Math.floor((u + 1) * 4);
      if ((j === 2 || j === 3) && (k === 3 || k === 4)) return false;
      cells[j * 8 + k] = 1;
    } // the middle of the frame: no need to look further
    let top = 0;
    for (let j = 2; j < 6; j++) for (let k = 0; k < 8; k++) top += cells[j * 8 + k];
    return !(cells[2 * 8 + 3] || cells[2 * 8 + 4] || cells[3 * 8 + 3] || cells[3 * 8 + 4]) && top <= 4;
  },

  /* how far off its subject a shot stands: the subject fills 1/fill of the frame's smaller half */
  dist(s) {
    const a = this.persp.aspect,
      t = Math.tan((s.fov * DEG) / 2) * Math.min(1, a);
    return (((s.sub.R * s.fill) / t) * 100) / CFG.zoom;
  },
  /* the way a shot looks (local, unit) t seconds in */
  look(s, t, out) {
    if (s.kind === 'sun' || s.kind === 'body' || s.kind === 'ahead' || s.kind === 'foe') return this.aim(s, t, out);
    // round the direction to the body nearby: th from it, az round it (in orbit the body is straight down and this is the vertical)
    const az = s.az + s.rate * t * DEG,
      th = s.th + (s.dth * t) / s.dur;
    if (SPACE.body !== 'sun' && SPACE.rho > 0.004) this.local(SPACE.dirTo(SPACE.body, _w), _a).negate();
    else _a.set(0, 1, 0); // _a: away from the body
    _b.set(1, 0, 0).addScaledVector(_a, -_a.x);
    if (_b.lengthSq() < 1e-4) _b.set(0, 0, 1).addScaledVector(_a, -_a.z);
    _b.normalize();
    _c.crossVectors(_b, _a);
    return out
      .set(0, 0, 0)
      .addScaledVector(_b, Math.sin(th) * Math.cos(az))
      .addScaledVector(_a, -Math.cos(th))
      .addScaledVector(_c, Math.sin(th) * Math.sin(az));
  },
  /* a new shot: the kind drawn by weight among those that make sense here and now; its subject; a place for the camera clear of every hull */
  next() {
    const fov = 40,
      rho = SPACE.rho / DEG,
      way = NAV.phase === 'burn1' || NAV.phase === 'flip' || NAV.phase === 'burn2',
      W = this.want || {};
    this.want = null;
    if (W.make) {
      const m = W.make();
      if (m) {
        this.shot = m;
        this.shotN++;
        return;
      }
    } // a shot made by whoever cued it (a salvo, a missile)
    const kinds = [['stars', way ? 3 : 1]];
    if (rho > 0.5) kinds.push(['planet', 5]);
    const sunUp = this.local(SPACE.dirTo('sun', _w), _sl),
      sunNadir = Math.acos(clamp(-sunUp.y, -1, 1)) / DEG,
      limb = !way && rho > 10;
    if (limb ? SPACE.seen > 0.2 && sunNadir > rho - 4 && sunNadir < rho + 40 : true)
      kinds.push(['sun', limb ? 0.9 : 0.4]); // into the Sun, a sunrise over the limb: now and then (its subjects are black shapes)
    const toSun = k => this.local(SPACE.dirTo(k, _w), _dz).dot(sunUp),
      others = BODY_KEYS.filter(
        k => k !== 'sun' && k !== SPACE.body && SPACE.bodies[k].ang > 0.15 * DEG && toSun(k) < 0.45
      ); // not a neighbour with the Sun behind it
    /* **where the group is bound, and the nearest body, whatever the light** (the user, 2026-12-18: flying sunwards to Mercury, it was never
       seen): a shot of a body is of the body, not of the ships — no lit side asked of it (`free` without the Sun), and these two are in
       the list even with the Sun behind them; on a flight the one bound for the likelier */
    const dest = way && !NAV.trip.B.free && NAV.trip.B.body !== SPACE.body ? NAV.trip.B.body : null,
      nearest = BODY_KEYS.filter(k => k !== 'sun' && k !== SPACE.body && SPACE.bodies[k].ang > 0.15 * DEG).sort(
        (a, b) => SPACE.bodies[b].ang - SPACE.bodies[a].ang
      )[0];
    for (const k of [dest, nearest]) if (k && !others.includes(k)) others.push(k); // a dot though it be
    if (others.length) kinds.push(['body', dest ? 4 : 2]);
    const fight = this.fight();
    if (
      fight &&
      (BATTLE.kind !== 'drill' || BATTLE.hulk) &&
      !((BATTLE.kind === 'field' || BATTLE.kind === 'sweep') && !BATTLE.foes().length)
    )
      kinds.push(['foe', 7]); // (a minefield, the approaches cleared: only with a ship of theirs there — its mines are a drill's targets) // (at a drill only at the hulk: its small targets go in a blink, and the shot over a ship's shoulder swung from one to the next — the user, 2026-12-17; the hulk is there for a minute — 2026-12-18)
    /* the great guns as they fire (the user, 2026-12-16): a battleship's main battery the likelier */
    if (
      (fight &&
        !W.kind &&
        !W.ship &&
        !this.hold &&
        !this.force &&
        !this.forceSub &&
        Math.random() < (FLEET.ships.some(s => s.key === 'battleship') ? 0.18 : 0.08)) ||
      this.force === 'turret'
    ) {
      const g = this.turretShot();
      if (g) {
        this.shot = g;
        this.shotN++;
        return;
      }
    }
    if (
      (fight && !W.kind && !W.ship && !this.hold && !this.force && !this.forceSub && Math.random() < 0.22) ||
      this.force === 'gun'
    ) {
      const g = this.gunShot();
      if (g) {
        this.shot = g;
        this.shotN++;
        return;
      }
    }
    if (
      (this.force === 'board' ||
        (this.boards &&
          !W.kind &&
          !W.ship &&
          !this.hold &&
          !this.force &&
          !this.forceSub &&
          Math.random() < (fight ? 0.08 : 0.2))) &&
      typeof FLEET !== 'undefined' &&
      FLEET.ships.length &&
      typeof WORK !== 'undefined'
    ) {
      const b = this.boardShot();
      if (b) {
        this.shot = b;
        this.shotN++;
        return;
      }
    }
    let kind = W.kind || this.force;
    if (
      !kind ||
      !(
        kinds.some(k => k[0] === kind) ||
        kind === 'ahead' ||
        (kind === 'body' && W.target) ||
        (kind === 'foe' && W.over)
      )
    ) {
      let w = Math.random() * kinds.reduce((a, k) => a + k[1], 0);
      kind = kinds.find(k => (w -= k[1]) < 0)[0];
      if (this.shot && kind === this.shot.kind && kind !== 'planet')
        kind = kinds.some(k => k[0] === 'planet') ? 'planet' : 'stars';
    }
    /* the whole disc of a planet with the Sun behind it is its night side and every subject black against the glare (the user, 2026-12-16: at the
       yard, high over the Earth, every shot was against the Sun — the lit test failed every try and the last was taken): the stars instead */
    if (
      !W.kind &&
      !this.force &&
      ((kind === 'planet' && rho <= 22 && SPACE.body !== 'sun' && toSun(SPACE.body) > 0.25) ||
        (kind === 'body' && !others.length))
    )
      kind = 'stars';
    /* **at a point of interest, it is what the shot is of** (the user, 2026-12-18: at the comet it was never filmed — a subject of a kilometre and
       more, the camera kilometres off, failed its lit side or had the ships between, and another subject was taken): half the shots are of
       it, from any side the light may be, the ships between welcome (the group in the foreground) */
    const subs0 = this.subjects(),
      pois = !W.kind && !this.hold && !this.force && !this.forceSub ? subs0.filter(k => k.poi) : [],
      toPoi = pois.length && Math.random() < 0.5,
      subs = subs0,
      wide = subs.find(s => s.group) || subs[0];
    let s = null;
    for (let tries = 0; tries < 12; tries++) {
      let sub = wide;
      if (!W.wide || tries > 8) {
        let w = Math.random() * subs.reduce((a, k) => a + k.w, 0);
        sub = subs.find(k => (w -= k.w) < 0) || wide;
      }
      if (this.forceSub) {
        const f = this.forceSub;
        sub =
          subs.find(k =>
            f === 'scene'
              ? k.scene
              : f === 'set'
                ? k.S || (k.w && !k.ship && !k.group)
                : f === 'group'
                  ? k.group && !k.scene
                  : k.ship && k.ship.key === f
          ) || sub;
      }
      /* one ship asked for: a cue's (`W.ship`: she who joins), or the one held (`CAM.hold`: picked in the interface, the user — "the camera flies to her, so the turrets are seen to change") */
      const one = W.ship || (!W.kind && this.hold);
      if (one) sub = subs.find(k => k.ship === one) || sub;
      else if (toPoi) sub = pois[Math.floor(Math.random() * pois.length)];
      s = {
        kind,
        sub,
        t: 0,
        dur: W.dur || (fight ? Math.max(12, CFG.shot * rand(0.45, 0.7)) : CFG.shot * rand(0.7, 1.3)), // in a fight the cuts come quicker (not too quick: the user, twice)
        fov: W.fov || fov,
        fill: sub.group ? rand(0.85, 1.15) : one ? rand(0.75, 1.0) : rand(1.35, 2.5),
        roll: rand(-6, 6) * DEG,
        droll: rand(-3, 3) * DEG,
        az: rand(0, TAU),
        rate: rand(0.25, 0.9) * (Math.random() < 0.5 ? -1 : 1),
        th: 0,
        dth: 0,
        ox: one && this.hold ? (this.up() ? rand(-0.05, 0.05) : rand(-0.34, -0.2)) : rand(-0.3, 0.3),
        oy: one && this.hold && this.up() ? rand(0.26, 0.32) : rand(-0.22, 0.22) * (one ? 0.4 : 1),
        limb
      }; // held: beside the board — on a telephone held upright, above its sheet
      if (kind === 'planet') {
        if (rho > 22) {
          s.th = clamp(rho + rand(-0.15, 0.42) * fov, 20, 120) * DEG;
          s.dth = rand(-2, 2) * DEG;
        } // close: the limb across the frame
        else {
          s.fov = clamp(rho * rand(3.2, 4.6), 18, 45);
          s.th = rand(0.08, 0.3) * s.fov * DEG;
          s.dth = rand(-0.03, 0.03) * s.fov * DEG;
          s.rate *= 0.5;
          s.pole = SPACE.body;
        } // far: the whole disc, off centre
        if (rho > 22 && sunNadir < 90 + rand(-10, 30)) {
          s.az = Math.atan2(sunUp.z, sunUp.x) + rand(-0.9, 0.9);
          s.rate *= 0.4;
        } // over the night side: look to the lit limb, where the Sun will rise
      } else if (kind === 'stars') {
        s.th = rand(way ? 40 : 115, 165) * DEG;
        s.rate *= 0.6;
      } else if (kind === 'sun') {
        s.th = clamp(rho + 6, 20, 120) * DEG;
        s.az = Math.atan2(sunUp.z, sunUp.x);
        s.rate = 0;
        s.off = rand(0.12, 0.24) * fov * DEG;
        s.spin = rand(0, TAU);
      } else if (kind === 'foe') {
        if (!this.aimOf(sub)) {
          s.kind = 'stars';
          s.th = rand(115, 165) * DEG;
        } else {
          s.rate = 0;
          s.off = rand(0.05, 0.12) * s.fov * DEG;
          s.spin = rand(0, TAU);
          s.fill = sub.group ? rand(0.9, 1.2) : rand(1.1, 1.7);
          s.ox = rand(0.12, 0.26) * (Math.random() < 0.5 ? -1 : 1);
          s.oy = rand(-0.18, -0.06);
        }
      } else if (kind === 'ahead') {
        s.rate = 0;
        s.off = rand(0.1, 0.2) * fov * DEG;
        s.spin = rand(0, TAU);
      } else {
        s.target = W.target || (dest && Math.random() < 0.6 ? dest : pick(others));
        s.pole = s.target === 'jupiter' || s.target === 'saturn' ? s.target : null; // (a giant's bands and rings lie level; any other neighbour's pole made the group lie on its side or upside down — the user, 2026-12-17, at Neptune)
        s.rate = 0;
        s.off = rand(0.1, 0.22) * s.fov * DEG;
        s.spin = rand(0, TAU);
        if (!W.fov) s.fov = clamp((SPACE.bodies[s.target].ang / DEG) * 8, 10, 40);
      }
      this.lit = tries < 5 ? -0.25 : tries < 8 ? 0.15 : 0.5; // the camera on the subject's sunlit side if a place can be found there (the user, 2026-12-15: a well-lit ship)
      if (this.free(s, subs, tries < 10 && s.kind !== 'body' && s.kind !== 'ahead' && !sub.poi ? sunUp : null)) break; // (a body or the way ahead: looked at whatever the light)
    }
    /* a pole for the frame's up is taken the way that is nearer the group's own up, and only if it is near it: the ships never upside down nor on their sides (the user, 2026-12-17) */
    if (s.pole) {
      this.look(s, 0, _l);
      const p = this.local(_pw.set(...SOL.axes[s.pole].pole), _pl).addScaledVector(_l, -_pl.dot(_l)),
        g = _up.set(0, 1, 0).addScaledVector(_l, -_l.y),
        c = p.dot(g) / Math.sqrt(p.lengthSq() * g.lengthSq() || 1);
      if (Math.abs(c) < 0.6) s.pole = null;
      else s.psign = c < 0 ? -1 : 1;
    } // (the pole across the group's up — the group lying on its side, at a moon in its planet's equator: the group's up instead)
    this.shot = s;
    this.shotN++;
  },
  /* is the camera's place a good one — in no hull, none between it and its subject, at the shot's start and end; and not looking
     into the Sun at a subject that would be a black shape against it (sun: where the Sun is, local; the `sun` shots mean to) */
  free(s, subs, sun) {
    for (const t of [0, s.dur]) {
      this.look(s, t, _l);
      _p.copy(s.sub.p).addScaledVector(_l, -this.dist(s));
      if (sun && s.kind !== 'sun' && SPACE.seen > 0.3 && _l.dot(sun) > (this.lit == null ? 0.5 : this.lit))
        return false; // lit: how far towards the Sun a shot may look (next: strict at first — the subject's lit side — then eased)
      for (const o of subs) {
        if (o === s.sub || o.group || o.p === s.sub.p) continue; // (the same thing listed twice: a rock being turned aside is a rock of the set too)
        if (_p.distanceTo(o.p) < o.R * 1.25 + 30) return false;
        if (!s.sub.group && !s.sub.poi) {
          _a.subVectors(o.p, _p);
          const u = clamp(_a.dot(_l) / this.dist(s), 0, 1);
          if (
            _b
              .copy(_p)
              .addScaledVector(_l, u * this.dist(s))
              .distanceTo(o.p) <
            o.R * 0.5
          )
            return false;
        }
      }
    }
    return true;
  },
  /* the near plane: as far out as the nearest hull lets it be (depth is spent between it and the far plane) */
  clip(pos, s) {
    let d = 1e9;
    _p.copy(pos).applyQuaternion(_q.copy(LOCAL.quaternion).invert());
    for (const o of this.subjects()) if (!o.group) d = Math.min(d, _p.distanceTo(o.p) - o.R);
    return clamp(d * 0.6, 1, 400);
  },
  /* sun / body / ahead shots look at their target, set off centre by s.off in a direction that turns slowly */
  aim(s, t, out) {
    if (s.kind === 'sun') {
      this.local(SPACE.dirTo('sun', _w), _sl);
      out.copy(_sl);
      if (s.limb) {
        const r = SPACE.rho;
        _a.set(Math.cos(s.az) * Math.sin(r), -Math.cos(r), Math.sin(s.az) * Math.sin(r));
        out.lerp(_a, 0.35).normalize();
      } // between the Sun and the limb beneath it: the sunrise over the planet
    } else if (s.kind === 'ahead') out.set(1, 0, 0);
    else if (s.kind === 'foe') {
      const a = this.aimOf(s.sub);
      if (a && a.distanceToSquared(s.sub.p) > 1) _fa.subVectors(a, s.sub.p).normalize();
      else _fa.set(1, 0, 0); // over her shoulder at what she fights: turned to a new target smoothly, not at a cut (the review, 2026-12-17)
      if (!s.fd) s.fd = _fa.clone();
      else s.fd.lerp(_fa, Math.min(1, Math.max(0, t - (s.ft || 0)) * 1.2)).normalize();
      s.ft = t;
      out.copy(s.fd);
    } else this.local(SPACE.dirTo(s.target, _w), out);
    _b.set(0, 1, 0);
    if (Math.abs(out.y) > 0.95) _b.set(1, 0, 0);
    _a.crossVectors(out, _b).normalize();
    _b.crossVectors(_a, out).normalize();
    const sp = s.spin + t * 0.01;
    return out
      .addScaledVector(_a, Math.cos(sp) * s.off)
      .addScaledVector(_b, Math.sin(sp) * s.off)
      .normalize();
  },
  /* a world direction into the local frame */
  local(w, out) {
    return out.copy(w).applyQuaternion(_q.copy(LOCAL.quaternion).invert());
  },
  /* a camera looking along l (local) from dist m off the point c (local), rolled; the point set off the frame's middle by (ox, oy) of its half */
  place(cam, l, roll, dist, up, c, ox, oy, fov) {
    // up: the frame's up (local) — the vertical, or a disc's pole (its bands lie level)
    _z.copy(l).negate();
    if (up) _up.copy(up);
    else _up.set(0, 1, 0);
    if (Math.abs(_z.dot(_up)) > 0.98) _up.set(1, 0, 0);
    _x.crossVectors(_up, _z).normalize();
    _y.crossVectors(_z, _x);
    _cm.makeBasis(_x, _y, _z);
    _q.setFromRotationMatrix(_cm);
    _q2.setFromAxisAngle(_p.set(0, 0, 1), roll);
    _q.multiply(_q2);
    cam.position.copy(l).multiplyScalar(-dist);
    if (c) cam.position.add(c);
    if (ox || oy) {
      const h = dist * Math.tan(((fov || 40) * DEG) / 2);
      _p.set(-ox * h * (cam.aspect || 1), -oy * h, 0).applyQuaternion(_q);
      cam.position.add(_p);
    }
    cam.position.applyQuaternion(LOCAL.quaternion);
    cam.quaternion.copy(LOCAL.quaternion).multiply(_q);
  },

  /* ---- isometric ---- */
  iso(dt) {
    if (CFG.isoMode === 'orbit') this.isoAz += CFG.isoSpeed * DEG * dt;
    else if (CFG.isoMode === 'drift') {
      this.isoT += dt;
      this.isoAz = (CFG.isoAngle + 20 * Math.sin((this.isoT * CFG.isoSpeed * DEG * 90) / 20)) * DEG;
    } else this.isoAz = CFG.isoAngle * DEG;
    const el = CFG.isoElev * DEG,
      G = this.all();
    _l.set(-Math.cos(el) * Math.cos(this.isoAz), -Math.sin(el), -Math.cos(el) * Math.sin(this.isoAz));
    const H = this.isoH() * Math.max(1, 1.5 / (innerWidth / Math.max(1, innerHeight)));
    if (Math.abs(this.ortho.top * 2 - H) > 1) this.resize();
    this.place(this.ortho, _l, 0, G.R * 3 + 2000, null, G.p);
    this.ortho.far = G.R * 6 + 44000;
    this.ortho.updateProjectionMatrix();
    this.fade = 1;
    this.focus.p.copy(G.p).applyQuaternion(LOCAL.quaternion);
    this.focus.R = G.R;
  },
  /* tilt the far camera towards the planet until its limb is a little inside the frame */
  isoTilt(F) {
    if (SPACE.body === 'sun') return;
    _l.set(0, 0, -1).applyQuaternion(F.quaternion);
    const view = Math.acos(clamp(_l.dot(SPACE.dirTo(SPACE.body, _w)), -1, 1)),
      want = SPACE.rho + 0.2 * F.fov * DEG,
      d = view - want;
    if (d <= 0) return;
    _b.crossVectors(_l, _w).normalize(); // the axis that turns the view towards the planet
    _q.setFromAxisAngle(_b, d);
    F.quaternion.premultiply(_q);
  }
};
const _cx = new V3(),
  _cy = new V3(),
  _cz = new V3(),
  _cm = new THREE.Matrix4(),
  _l = new V3(),
  _w = new V3(),
  _sl = new V3(),
  _fa = new V3(),
  _a = new V3(),
  _b = new V3(),
  _c = new V3(),
  _c0 = new V3(),
  _p = new V3();
const _dz = new V3(),
  _pw = new V3(),
  _pl = new V3(),
  _x = new V3(),
  _y = new V3(),
  _z = new V3(),
  _up = new V3(),
  _q = new THREE.Quaternion(),
  _q2 = new THREE.Quaternion();
