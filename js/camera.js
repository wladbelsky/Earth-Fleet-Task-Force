'use strict';
/* ===== The cameras: the local frame, the cinematic director and the isometric view =====
   The near scene (ships, 1 unit = 1 m) hangs in LOCAL, the task force's own frame: +Y up (away from the body it
   orbits), +X along its track, +Z = X × Y. There is no "down" in space, but the planet below gives the eye one.
   - 'cine' (default): a perspective camera that cuts between shots (CAM.shot) — the planet's limb low in the frame,
     the Sun rising over it, a neighbouring body, the stars — each drifting slowly, a short fade between them.
   - 'iso': the siblings' orthographic view (static / orbit / drift round the local vertical).
   The far camera (SPACE.cam) always shares the near camera's turn, so the sky stands behind the ships as it should;
   in 'iso' it may tilt further down to keep a far-off planet in the frame (an orthographic view has no horizon). */
const LOCAL = new THREE.Group();
const CAM = {
  persp: null, ortho: null, view: null, fade: 1,
  shot: null, shotN: 0, force: null,   // force: a shot kind fixed by ?shot= (tests, sheets)
  isoAz: CFG.isoAngle * DEG, isoT: 0,
  init() {
    this.persp = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 1, 40000);
    this.ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, -6000, 12000);
    this.view = CFG.cam === 'iso' ? this.ortho : this.persp;
  },
  resize() {
    const a = innerWidth / Math.max(1, innerHeight);
    this.persp.aspect = a; this.persp.updateProjectionMatrix();
    const H = 700 * 100 / CFG.zoom * Math.max(1, 1.5 / a);
    Object.assign(this.ortho, { left: -H * a / 2, right: H * a / 2, top: H / 2, bottom: -H / 2 }); this.ortho.updateProjectionMatrix();
    SPACE.cam.aspect = a; SPACE.cam.updateProjectionMatrix();
  },
  setMode(m) { CFG.cam = m === 'iso' ? 'iso' : 'cine'; this.view = CFG.cam === 'iso' ? this.ortho : this.persp; this.shot = null; },
  /* the local frame from the orbit (js/sol.js SOL.orbit) */
  frame(ob) { _cx.set(...ob.fwd); _cy.set(...ob.up); _cz.set(...ob.right); _cm.makeBasis(_cx, _cy, _cz); LOCAL.quaternion.setFromRotationMatrix(_cm); },
  update(dt) {
    this.frame(SPACE.orbit);
    if (CFG.cam === 'iso') this.iso(dt); else this.cine(dt);
    // the far camera: the same turn (and field of view), at the origin of the far scene
    const F = SPACE.cam; F.quaternion.copy(this.view.quaternion);
    if (CFG.cam === 'iso') { F.fov = 50; this.isoTilt(F); } else F.fov = this.persp.fov;
    F.near = SPACE.nearKm; F.far = FAR_PLANE; F.updateProjectionMatrix();
  },

  /* ---- cinematic ---- */
  cine(dt) {
    if (!this.shot || this.shot.t >= this.shot.dur) this.next();
    const s = this.shot; s.t += dt;
    const u = s.t / s.dur, az = s.az + s.rate * s.t * DEG, th = s.th + s.dth * u;
    _l.set(Math.sin(th) * Math.cos(az), -Math.cos(th), Math.sin(th) * Math.sin(az));   // th from the nadir, az round the vertical
    if (s.kind === 'sun' || s.kind === 'body') { this.aim(s, _l); }
    this.place(this.persp, _l, s.roll + s.droll * u, s.dist, s.pole ? this.local(_pw.set(...SOL.axes[s.pole].pole), _pl) : null);
    this.persp.fov = s.fov; this.persp.updateProjectionMatrix();
    const f = 0.45; this.fade = Math.min(1, smoothstep(0, f, s.t), smoothstep(0, f, s.dur - s.t));
  },
  /* a new shot: the kind drawn by weight among those that make sense here and now */
  next() {
    const fov = 40, rho = SPACE.rho / DEG, kinds = [['planet', 5], ['stars', 1]];
    const sunUp = this.local(SPACE.dirTo('sun', _w), _sl), sunNadir = Math.acos(clamp(-sunUp.y, -1, 1)) / DEG;
    if (SPACE.seen > 0.2 && sunNadir > rho - 4 && sunNadir < rho + 40) kinds.push(['sun', 3]);
    const others = BODY_KEYS.filter(k => k !== 'sun' && k !== LOCATIONS[SPACE.loc].body && SPACE.bodies[k].ang > 0.15 * DEG);
    if (others.length) kinds.push(['body', 2]);
    let kind = this.force;
    if (!kind || !kinds.some(k => k[0] === kind)) { let w = Math.random() * kinds.reduce((a, k) => a + k[1], 0); kind = kinds.find(k => (w -= k[1]) < 0)[0]; if (this.shot && kind === this.shot.kind && kind !== 'planet') kind = 'planet'; }
    const s = { kind, t: 0, dur: CFG.shot * rand(0.7, 1.3), fov, dist: 900 * 100 / CFG.zoom, roll: rand(-6, 6) * DEG, droll: rand(-3, 3) * DEG,
      az: rand(0, TAU), rate: rand(0.25, 0.9) * (Math.random() < 0.5 ? -1 : 1), th: 0, dth: 0 };
    if (kind === 'planet') {
      if (rho > 22) { s.th = clamp(rho + rand(-0.15, 0.42) * fov, 20, 120) * DEG; s.dth = rand(-2, 2) * DEG; }   // close: the limb across the frame
      else { s.fov = clamp(rho * rand(3.2, 4.6), 18, 45); s.th = rand(0.08, 0.3) * s.fov * DEG; s.dth = rand(-0.03, 0.03) * s.fov * DEG; s.rate *= 0.5; s.pole = LOCATIONS[SPACE.loc].body; }   // far: the whole disc, off centre
      if (sunNadir < 90 + rand(-10, 30)) { s.az = Math.atan2(sunUp.z, sunUp.x) + rand(-0.9, 0.9); s.rate *= 0.4; }   // over the night side: look to the lit limb, where the Sun will rise
    }
    else if (kind === 'stars') { s.th = rand(115, 165) * DEG; s.rate *= 0.6; }
    else if (kind === 'sun') { s.th = clamp(rho + 6, 20, 120) * DEG; s.az = Math.atan2(sunUp.z, sunUp.x); s.rate = 0; s.off = rand(0.12, 0.24) * fov * DEG; s.spin = rand(0, TAU); }
    else { s.target = s.pole = pick(others); s.rate = 0; s.off = rand(0.1, 0.22) * fov * DEG; s.spin = rand(0, TAU); s.fov = clamp(SPACE.bodies[s.target].ang / DEG * 8, 6, 40); }
    this.shot = s; this.shotN++;
  },
  /* sun / body shots look at their target, set off centre by s.off in a direction that turns slowly */
  aim(s, out) {
    if (s.kind === 'sun') {   // between the Sun and the limb beneath it: the sunrise over the planet
      this.local(SPACE.dirTo('sun', _w), _sl); const r = SPACE.rho;
      _a.set(Math.cos(s.az) * Math.sin(r), -Math.cos(r), Math.sin(s.az) * Math.sin(r)); out.copy(_sl).lerp(_a, 0.35).normalize();
    } else this.local(SPACE.dirTo(s.target, _w), out);
    _b.set(0, 1, 0); if (Math.abs(out.y) > 0.95) _b.set(1, 0, 0);
    _a.crossVectors(out, _b).normalize(); _b.crossVectors(_a, out).normalize();
    const sp = s.spin + s.t * 0.01; out.addScaledVector(_a, Math.cos(sp) * s.off).addScaledVector(_b, Math.sin(sp) * s.off).normalize();
  },
  /* a world direction into the local frame */
  local(w, out) { return out.copy(w).applyQuaternion(_q.copy(LOCAL.quaternion).invert()); },
  /* a camera looking along l (local) at the middle of the task force from dist m, rolled */
  place(cam, l, roll, dist, up) {   // up: the frame's up (local) — the vertical, or a disc's pole (its bands lie level)
    _z.copy(l).negate(); if (up) _up.copy(up); else _up.set(0, 1, 0); if (Math.abs(_z.dot(_up)) > 0.98) _up.set(1, 0, 0);
    _x.crossVectors(_up, _z).normalize(); _y.crossVectors(_z, _x);
    _cm.makeBasis(_x, _y, _z); _q.setFromRotationMatrix(_cm); _q2.setFromAxisAngle(_z.set(0, 0, 1), roll); _q.multiply(_q2);
    cam.quaternion.copy(LOCAL.quaternion).multiply(_q);
    cam.position.copy(l).multiplyScalar(-dist).applyQuaternion(LOCAL.quaternion);
  },

  /* ---- isometric ---- */
  iso(dt) {
    if (CFG.isoMode === 'orbit') this.isoAz += CFG.isoSpeed * DEG * dt;
    else if (CFG.isoMode === 'drift') { this.isoT += dt; this.isoAz = (CFG.isoAngle + 20 * Math.sin(this.isoT * CFG.isoSpeed * DEG * 90 / 20)) * DEG; }
    else this.isoAz = CFG.isoAngle * DEG;
    const el = CFG.isoElev * DEG; _l.set(-Math.cos(el) * Math.cos(this.isoAz), -Math.sin(el), -Math.cos(el) * Math.sin(this.isoAz));
    this.place(this.ortho, _l, 0, 3000); this.fade = 1;
  },
  /* tilt the far camera towards the planet until its limb is a little inside the frame */
  isoTilt(F) {
    _l.set(0, 0, -1).applyQuaternion(F.quaternion); this.local(_l, _sl);
    const view = Math.acos(clamp(-_sl.y, -1, 1)), want = SPACE.rho + 0.2 * F.fov * DEG, d = view - want;
    if (d <= 0) return;
    _a.set(0, -1, 0).applyQuaternion(LOCAL.quaternion); _b.crossVectors(_l, _a).normalize();   // the axis that turns the view towards the planet
    _q.setFromAxisAngle(_b, d); F.quaternion.premultiply(_q);
  }
};
const _cx = new V3(), _cy = new V3(), _cz = new V3(), _cm = new THREE.Matrix4(), _l = new V3(), _w = new V3(), _sl = new V3(), _a = new V3(), _b = new V3();
const _pw = new V3(), _pl = new V3(), _x = new V3(), _y = new V3(), _z = new V3(), _up = new V3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
