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
const CAM = {
  persp: null, ortho: null, view: null, fade: 1,
  shot: null, shotN: 0, force: null, forceSub: QS0.get('sub'),   // force: a shot kind fixed by ?shot=; forceSub: its subject by ?sub= — scene | set | group | a class (tests, sheets)
  want: null, seen: '', near: false,   // want: what the next shot should be (a cue from the navigator's phase)
  focus: { p: new V3(), R: 300 },
  isoAz: CFG.isoAngle * DEG, isoT: 0,
  init() {
    this.persp = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 1, 2e6);   // far: a station of kilometres is seen from a thousand off (depth is spent near the near plane: `clip`)
    this.ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 10, 60000);
    this.view = CFG.cam === 'iso' ? this.ortho : this.persp; if (QS0.get('shot') === 'board') this.force = 'board';
  },
  resize() {
    const a = innerWidth / Math.max(1, innerHeight);
    this.persp.aspect = a; this.persp.updateProjectionMatrix();
    const H = this.isoH() * Math.max(1, 1.5 / a);
    Object.assign(this.ortho, { left: -H * a / 2, right: H * a / 2, top: H / 2, bottom: -H / 2 }); this.ortho.updateProjectionMatrix();
    SPACE.cam.aspect = a; SPACE.cam.updateProjectionMatrix();
  },
  up() { return typeof document !== 'undefined' && document.body.classList.contains('phone') && document.body.classList.contains('sheet'); },   // the interface's sheet covers the lower half (js/ui.js)
  isoH() { return this.all().R * 2.1 * 100 / CFG.zoom; },   // the isometric frame holds the whole group
  setMode(m) { CFG.cam = m === 'iso' ? 'iso' : 'cine'; this.view = CFG.cam === 'iso' ? this.ortho : this.persp; this.shot = null; },
  /* the local frame from the group's own (js/nav.js NAV.at) */
  frame(ob) { _cx.set(...ob.fwd); _cy.set(...ob.up); _cz.set(...ob.right); _cm.makeBasis(_cx, _cy, _cz); LOCAL.quaternion.setFromRotationMatrix(_cm); },
  /* what a shot may be of: the ships and the group (js/fleet.js), what stands at the place (js/sets.js); with neither, a point */
  subjects() {
    const out = typeof FLEET !== 'undefined' && FLEET.ships.length ? FLEET.subjects() : [{ p: _c0, R: 150, w: 1, group: true }];
    if (typeof SETS !== 'undefined' && NAV.phase === 'orbit') for (const s of SETS.subjects()) out.push(s);
    if (typeof WORK !== 'undefined' && NAV.phase === 'orbit') for (const s of WORK.subjects()) out.push(s);   // a boat on its way
    return out;
  },
  all() { const S = this.subjects(); return S.find(s => s.scene) || S.find(s => s.group) || S[0]; },   // the whole of what is here: the group, and what stands beside it
  update(dt) {
    if (CFG.cam === 'iso') this.iso(dt); else this.cine(dt);
    // the far camera: the same turn (and field of view), at the origin of the far scene
    const F = SPACE.cam; F.quaternion.copy(this.view.quaternion);
    if (CFG.cam === 'iso') { F.fov = 50; this.isoTilt(F); } else F.fov = this.persp.fov;
    F.near = SPACE.nearKm; F.far = FAR_PLANE; F.updateProjectionMatrix();
  },

  /* ---- cinematic ---- */
  cine(dt) {
    this.watch();
    if (!this.shot || this.shot.t >= this.shot.dur) this.next();
    const s = this.shot; s.t += dt;
    if (s.board) { const b = s.board, g = b.sh.S.group, P = this.persp;   // a camera on a ship's own hull: it turns and burns with her
      P.position.copy(b.p).applyQuaternion(g.quaternion).add(g.position).applyQuaternion(LOCAL.quaternion); P.quaternion.copy(LOCAL.quaternion).multiply(g.quaternion).multiply(b.q).multiply(_q2.setFromAxisAngle(_p.set(0, 1, 0), b.pan * Math.sin(s.t * 0.09)));
      P.fov = s.fov; P.near = 0.6; P.updateProjectionMatrix(); this.focus.p.copy(b.sh.slot).applyQuaternion(LOCAL.quaternion); this.focus.R = b.sh.S.R;
      this.fade = Math.min(1, smoothstep(0, this.F, s.t), smoothstep(0, this.F, s.dur - s.t)); return; }
    this.look(s, s.t, _l);
    const d = this.dist(s), pole = s.pole ? this.local(_pw.set(...SOL.axes[s.pole].pole), _pl) : null;
    this.place(this.persp, _l, s.roll + s.droll * s.t / s.dur, d, pole, s.sub.p, s.ox, s.oy, s.fov);
    this.persp.fov = s.fov; this.persp.near = this.clip(this.persp.position, s); this.persp.updateProjectionMatrix();
    this.focus.p.copy(s.sub.p).applyQuaternion(LOCAL.quaternion); this.focus.R = s.sub.R;
    const f = this.F; this.fade = Math.min(1, smoothstep(0, f, s.t), smoothstep(0, f, s.dur - s.t));   // into the dark and out of it, unhurried (the user, 2026-12-15: slower, smoother)
  },
  /* the navigator's phases cut to their own shots */
  watch() {
    const tr = NAV.trip, key = NAV.phase + (NAV.phase === 'burn2' && tr && tr.H2 - NAV.tp < 30 ? '+' : '') + NAV.seq; if (key === this.seen) return; const first = !this.seen; this.seen = key; if (first || this.force) return;
    if (NAV.phase === 'burn1') this.cue({ kind: tr.A.free ? 'stars' : 'body', target: tr.A.free ? null : tr.A.body, dur: 30, wide: true, fov: 40 });
    else if (NAV.phase === 'flip') this.cue({ kind: 'stars', dur: NAV.FLIP - 4, wide: true });
    else if (key.includes('+')) this.cue(tr.B.free ? { kind: 'ahead', dur: 36 } : { kind: 'body', target: tr.B.body, dur: 36, fov: 40 });
    else if (NAV.phase === 'orbit' && this.shot) this.cue(null);
  },
  F: 1.3, boards: QS0.get('board') !== '0',
  cue(w) { this.want = w; if (this.shot) this.shot.dur = Math.min(this.shot.dur, this.shot.t + this.F); },
  /* **an on-board camera** (the user, 2026-12-15): fixed to a ship's hull — on her back looking aft along her, at her stern looking forward, off her flank; on the flagship also
     over the flight deck. Where: measured from her hull (js/work.js `span`). One shot in five; `?shot=board` always. */
  boardShot() {
    const S = FLEET.ships, pickW = (a, w) => { let r = Math.random() * a.reduce((x, k) => x + w(k), 0); return a.find(k => (r -= w(k)) < 0) || a[0]; };
    const sh = this.forceSub ? S.find(s => s.key === this.forceSub) || S[0] : pickW(S, s => FLEET.busy(s)), H = sh.S,   // a ship that is doing something, sooner
      L = H.len, at = (u, w) => WORK.span(H, H.cx + u * L - w, H.cx + u * L + w, 1e9);
    const V = [() => { const a = at(0.28, 6); return [[H.cx + 0.28 * L, a.y1 + 5, 2], [-1, -0.1, -0.03]]; }, () => { const a = at(-0.3, 6); return [[H.cx - 0.3 * L, a.y1 + 6, -2], [1, -0.08, 0.03]]; }, () => { const a = at(0.1, 8); return [[H.cx + 0.1 * L, 3, a.z1 + 7], [-1, -0.02, -0.12]]; }, () => { const a = at(0.05, 8); return [[H.cx + 0.05 * L, -2, a.z0 - 7], [1, 0.03, 0.1]]; }];
    if (sh.key === 'flagship') V.push(() => [[131, 25, 13], [-1, -0.12, -0.1]], () => [[20, 30, -12], [1, -0.16, 0.1]]);
    /* (of the views, one with the light behind the camera is the likelier) */
    const sun = this.local(SPACE.dirTo('sun', _w), _sl), cand = V.map(f => f()), [p, d] = pickW(cand, c => Math.max(0.12, 0.55 - _a.set(c[1][0], c[1][1], c[1][2]).normalize().applyQuaternion(sh.q).dot(sun))), z = _z.set(-d[0], -d[1], -d[2]).normalize(), x = _x.crossVectors(_up.set(0, 1, 0), z).normalize(), y = _y.crossVectors(z, x);
    return { kind: 'board', board: { sh, p: new V3(p[0], p[1], p[2]), q: new THREE.Quaternion().setFromRotationMatrix(_cm.makeBasis(x, y, z)), pan: rand(0.04, 0.12) }, sub: { p: sh.slot, R: H.R, ship: sh }, t: 0, dur: (this.want && this.want.dur) || CFG.shot * rand(0.6, 1.1), fov: rand(52, 64) };
  },
  /* how far off its subject a shot stands: the subject fills 1/fill of the frame's smaller half */
  dist(s) { const a = this.persp.aspect, t = Math.tan(s.fov * DEG / 2) * Math.min(1, a); return s.sub.R * s.fill / t * 100 / CFG.zoom; },
  /* the way a shot looks (local, unit) t seconds in */
  look(s, t, out) {
    if (s.kind === 'sun' || s.kind === 'body' || s.kind === 'ahead') return this.aim(s, t, out);
    // round the direction to the body nearby: th from it, az round it (in orbit the body is straight down and this is the vertical)
    const az = s.az + s.rate * t * DEG, th = s.th + s.dth * t / s.dur;
    if (SPACE.body !== 'sun' && SPACE.rho > 0.004) this.local(SPACE.dirTo(SPACE.body, _w), _a).negate(); else _a.set(0, 1, 0);   // _a: away from the body
    _b.set(1, 0, 0).addScaledVector(_a, -_a.x); if (_b.lengthSq() < 1e-4) _b.set(0, 0, 1).addScaledVector(_a, -_a.z); _b.normalize(); _c.crossVectors(_b, _a);
    return out.set(0, 0, 0).addScaledVector(_b, Math.sin(th) * Math.cos(az)).addScaledVector(_a, -Math.cos(th)).addScaledVector(_c, Math.sin(th) * Math.sin(az));
  },
  /* a new shot: the kind drawn by weight among those that make sense here and now; its subject; a place for the camera clear of every hull */
  next() {
    const fov = 40, rho = SPACE.rho / DEG, way = NAV.phase === 'burn1' || NAV.phase === 'flip' || NAV.phase === 'burn2', W = this.want || {}; this.want = null;
    const kinds = [['stars', way ? 3 : 1]]; if (rho > 0.5) kinds.push(['planet', 5]);
    const sunUp = this.local(SPACE.dirTo('sun', _w), _sl), sunNadir = Math.acos(clamp(-sunUp.y, -1, 1)) / DEG, limb = !way && rho > 10;
    if (limb ? SPACE.seen > 0.2 && sunNadir > rho - 4 && sunNadir < rho + 40 : true) kinds.push(['sun', limb ? 3 : 1.2]);
    const others = BODY_KEYS.filter(k => k !== 'sun' && k !== SPACE.body && SPACE.bodies[k].ang > 0.15 * DEG);
    if (way && !NAV.trip.B.free && NAV.trip.B.body !== SPACE.body && !others.includes(NAV.trip.B.body)) others.push(NAV.trip.B.body);   // where the group is bound, a dot though it be
    if (others.length) kinds.push(['body', 2]);
    if ((this.force === 'board' || this.boards && !W.kind && !W.ship && !this.hold && !this.force && !this.forceSub && Math.random() < 0.2) && typeof FLEET !== 'undefined' && FLEET.ships.length && typeof WORK !== 'undefined') { this.shot = this.boardShot(); this.shotN++; return; }
    let kind = W.kind || this.force;
    if (!kind || !(kinds.some(k => k[0] === kind) || kind === 'ahead' || kind === 'body' && W.target)) { let w = Math.random() * kinds.reduce((a, k) => a + k[1], 0); kind = kinds.find(k => (w -= k[1]) < 0)[0]; if (this.shot && kind === this.shot.kind && kind !== 'planet') kind = kinds.some(k => k[0] === 'planet') ? 'planet' : 'stars'; }
    const subs = this.subjects(), wide = subs.find(s => s.group) || subs[0]; let s = null;
    for (let tries = 0; tries < 12; tries++) {
      let sub = wide; if (!W.wide || tries > 8) { let w = Math.random() * subs.reduce((a, k) => a + k.w, 0); sub = subs.find(k => (w -= k.w) < 0) || wide; }
      if (this.forceSub) { const f = this.forceSub; sub = subs.find(k => f === 'scene' ? k.scene : f === 'set' ? k.S || k.w && !k.ship && !k.group : f === 'group' ? k.group && !k.scene : k.ship && k.ship.key === f) || sub; }
      /* one ship asked for: a cue's (`W.ship`: she who joins), or the one held (`CAM.hold`: picked in the interface, the user — "the camera flies to her, so the turrets are seen to change") */
      const one = W.ship || !W.kind && this.hold; if (one) sub = subs.find(k => k.ship === one) || sub;
      s = { kind, sub, t: 0, dur: W.dur || CFG.shot * rand(0.7, 1.3), fov: W.fov || fov, fill: sub.group ? rand(0.85, 1.15) : one ? rand(0.75, 1.0) : rand(1.35, 2.5), roll: rand(-6, 6) * DEG, droll: rand(-3, 3) * DEG,
        az: rand(0, TAU), rate: rand(0.25, 0.9) * (Math.random() < 0.5 ? -1 : 1), th: 0, dth: 0, ox: one && this.hold ? (this.up() ? rand(-0.05, 0.05) : rand(-0.34, -0.2)) : rand(-0.3, 0.3), oy: one && this.hold && this.up() ? rand(0.26, 0.32) : rand(-0.22, 0.22) * (one ? 0.4 : 1), limb };   // held: beside the board — on a telephone held upright, above its sheet
      if (kind === 'planet') {
        if (rho > 22) { s.th = clamp(rho + rand(-0.15, 0.42) * fov, 20, 120) * DEG; s.dth = rand(-2, 2) * DEG; }   // close: the limb across the frame
        else { s.fov = clamp(rho * rand(3.2, 4.6), 18, 45); s.th = rand(0.08, 0.3) * s.fov * DEG; s.dth = rand(-0.03, 0.03) * s.fov * DEG; s.rate *= 0.5; s.pole = SPACE.body; }   // far: the whole disc, off centre
        if (rho > 22 && sunNadir < 90 + rand(-10, 30)) { s.az = Math.atan2(sunUp.z, sunUp.x) + rand(-0.9, 0.9); s.rate *= 0.4; }   // over the night side: look to the lit limb, where the Sun will rise
      }
      else if (kind === 'stars') { s.th = rand(way ? 40 : 115, 165) * DEG; s.rate *= 0.6; }
      else if (kind === 'sun') { s.th = clamp(rho + 6, 20, 120) * DEG; s.az = Math.atan2(sunUp.z, sunUp.x); s.rate = 0; s.off = rand(0.12, 0.24) * fov * DEG; s.spin = rand(0, TAU); }
      else if (kind === 'ahead') { s.rate = 0; s.off = rand(0.1, 0.2) * fov * DEG; s.spin = rand(0, TAU); }
      else { s.target = W.target || pick(others); s.pole = s.target; s.rate = 0; s.off = rand(0.1, 0.22) * s.fov * DEG; s.spin = rand(0, TAU); if (!W.fov) s.fov = clamp(SPACE.bodies[s.target].ang / DEG * 8, 10, 40); }
      this.lit = tries < 5 ? -0.25 : tries < 8 ? 0.15 : 0.5;   // the camera on the subject's sunlit side if a place can be found there (the user, 2026-12-15: a well-lit ship)
      if (this.free(s, subs, tries < 10 ? sunUp : null)) break;
    }
    this.shot = s; this.shotN++;
  },
  /* is the camera's place a good one — in no hull, none between it and its subject, at the shot's start and end; and not looking
     into the Sun at a subject that would be a black shape against it (sun: where the Sun is, local; the `sun` shots mean to) */
  free(s, subs, sun) {
    for (const t of [0, s.dur]) {
      this.look(s, t, _l); _p.copy(s.sub.p).addScaledVector(_l, -this.dist(s));
      if (sun && s.kind !== 'sun' && SPACE.seen > 0.3 && _l.dot(sun) > (this.lit == null ? 0.5 : this.lit)) return false;   // lit: how far towards the Sun a shot may look (next: strict at first — the subject's lit side — then eased)
      for (const o of subs) { if (o === s.sub || o.group) continue; if (_p.distanceTo(o.p) < o.R * 1.25 + 30) return false;
        if (!s.sub.group) { _a.subVectors(o.p, _p); const u = clamp(_a.dot(_l) / this.dist(s), 0, 1); if (_b.copy(_p).addScaledVector(_l, u * this.dist(s)).distanceTo(o.p) < o.R * 0.5) return false; } }
    }
    return true;
  },
  /* the near plane: as far out as the nearest hull lets it be (depth is spent between it and the far plane) */
  clip(pos, s) { let d = 1e9; _p.copy(pos).applyQuaternion(_q.copy(LOCAL.quaternion).invert()); for (const o of this.subjects()) if (!o.group) d = Math.min(d, _p.distanceTo(o.p) - o.R); return clamp(d * 0.6, 1, 400); },
  /* sun / body / ahead shots look at their target, set off centre by s.off in a direction that turns slowly */
  aim(s, t, out) {
    if (s.kind === 'sun') {
      this.local(SPACE.dirTo('sun', _w), _sl); out.copy(_sl);
      if (s.limb) { const r = SPACE.rho; _a.set(Math.cos(s.az) * Math.sin(r), -Math.cos(r), Math.sin(s.az) * Math.sin(r)); out.lerp(_a, 0.35).normalize(); }   // between the Sun and the limb beneath it: the sunrise over the planet
    } else if (s.kind === 'ahead') out.set(1, 0, 0);
    else this.local(SPACE.dirTo(s.target, _w), out);
    _b.set(0, 1, 0); if (Math.abs(out.y) > 0.95) _b.set(1, 0, 0);
    _a.crossVectors(out, _b).normalize(); _b.crossVectors(_a, out).normalize();
    const sp = s.spin + t * 0.01; return out.addScaledVector(_a, Math.cos(sp) * s.off).addScaledVector(_b, Math.sin(sp) * s.off).normalize();
  },
  /* a world direction into the local frame */
  local(w, out) { return out.copy(w).applyQuaternion(_q.copy(LOCAL.quaternion).invert()); },
  /* a camera looking along l (local) from dist m off the point c (local), rolled; the point set off the frame's middle by (ox, oy) of its half */
  place(cam, l, roll, dist, up, c, ox, oy, fov) {   // up: the frame's up (local) — the vertical, or a disc's pole (its bands lie level)
    _z.copy(l).negate(); if (up) _up.copy(up); else _up.set(0, 1, 0); if (Math.abs(_z.dot(_up)) > 0.98) _up.set(1, 0, 0);
    _x.crossVectors(_up, _z).normalize(); _y.crossVectors(_z, _x);
    _cm.makeBasis(_x, _y, _z); _q.setFromRotationMatrix(_cm); _q2.setFromAxisAngle(_p.set(0, 0, 1), roll); _q.multiply(_q2);
    cam.position.copy(l).multiplyScalar(-dist); if (c) cam.position.add(c);
    if (ox || oy) { const h = dist * Math.tan((fov || 40) * DEG / 2); _p.set(-ox * h * (cam.aspect || 1), -oy * h, 0).applyQuaternion(_q); cam.position.add(_p); }
    cam.position.applyQuaternion(LOCAL.quaternion); cam.quaternion.copy(LOCAL.quaternion).multiply(_q);
  },

  /* ---- isometric ---- */
  iso(dt) {
    if (CFG.isoMode === 'orbit') this.isoAz += CFG.isoSpeed * DEG * dt;
    else if (CFG.isoMode === 'drift') { this.isoT += dt; this.isoAz = (CFG.isoAngle + 20 * Math.sin(this.isoT * CFG.isoSpeed * DEG * 90 / 20)) * DEG; }
    else this.isoAz = CFG.isoAngle * DEG;
    const el = CFG.isoElev * DEG, G = this.all(); _l.set(-Math.cos(el) * Math.cos(this.isoAz), -Math.sin(el), -Math.cos(el) * Math.sin(this.isoAz));
    const H = this.isoH() * Math.max(1, 1.5 / (innerWidth / Math.max(1, innerHeight))); if (Math.abs(this.ortho.top * 2 - H) > 1) this.resize();
    this.place(this.ortho, _l, 0, G.R * 3 + 2000, null, G.p); this.ortho.far = G.R * 6 + 44000; this.ortho.updateProjectionMatrix(); this.fade = 1;
    this.focus.p.copy(G.p).applyQuaternion(LOCAL.quaternion); this.focus.R = G.R;
  },
  /* tilt the far camera towards the planet until its limb is a little inside the frame */
  isoTilt(F) {
    if (SPACE.body === 'sun') return;
    _l.set(0, 0, -1).applyQuaternion(F.quaternion); const view = Math.acos(clamp(_l.dot(SPACE.dirTo(SPACE.body, _w)), -1, 1)), want = SPACE.rho + 0.2 * F.fov * DEG, d = view - want;
    if (d <= 0) return;
    _b.crossVectors(_l, _w).normalize();   // the axis that turns the view towards the planet
    _q.setFromAxisAngle(_b, d); F.quaternion.premultiply(_q);
  }
};
const _cx = new V3(), _cy = new V3(), _cz = new V3(), _cm = new THREE.Matrix4(), _l = new V3(), _w = new V3(), _sl = new V3(), _a = new V3(), _b = new V3(), _c = new V3(), _c0 = new V3(), _p = new V3();
const _pw = new V3(), _pl = new V3(), _x = new V3(), _y = new V3(), _z = new V3(), _up = new V3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
