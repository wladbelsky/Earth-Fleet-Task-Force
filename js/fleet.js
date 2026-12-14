'use strict';
/* ===== The task force: its ships in formation, how each turns and burns =====
   Every ship hangs in LOCAL (the group's frame, js/nav.js) at her slot; the formation itself never swings. **Newtonian,
   and seen to be**: a ship turns about her own middle on her reaction jets — they fire to start the turn and again, the
   other way, to stop it; between the two she coasts round. How fast she may turn is set by her length (the crew at her
   ends must bear it: ω²·L/2 ≤ ¼ g), so a corvette goes end for end in 20 s and the flagship in 45. Her bow follows the
   navigator's `head` (the path's tangent; astern first while braking). The drive lights only when she points where the
   burn wants her, a moment after her neighbours, and is out before she turns. What the navigator's phase asks:
   `align` turn to where the path leaves; `burn1` burning; `flip` drives out, then end for end; `burn2` burning
   (braking); `arrive` drives out, then back along the track; `orbit` holding, with now and then a slow roll (an even
   heat on her skin).
   The jets are one instanced mesh for the whole group: a cone of cold gas at every nozzle that fires. Which nozzles —
   those whose push turns her the way she is being turned (`tq`: the torque of each about her middle). */
const FLEET = {
  T: 0,
  ships: [],
  R: 400,
  phase: 'orbit',
  seq: -1,
  jets: null,
  cap: 0,
  U: null,
  force: false,
  SLOTS: [
    [0, 0, 0],
    [170, 120, -330],
    [90, -90, 320],
    [-130, 160, 520],
    [320, -150, -560],
    [-150, -230, -300],
    [-170, 150, 780],
    [220, 60, 700],
    [-280, -40, -620],
    [400, 140, 300]
  ], // her middle, m (the group's frame)
  NOZ: [
    [1.45, 0.5, 0, 1, 0, 0],
    [-1.45, 0.5, 0, -1, 0, 0],
    [0, 0.5, 1.45, 0, 0, 1],
    [0, 0.5, -1.45, 0, 0, -1],
    [0, 1.6, 0, 0, 1, 0]
  ], // a block's five nozzles: where each ends and the way it blows (the block's frame, rcsBlock in js/ships.js)
  init(keys) {
    keys.forEach((k, i) => this.add(k, i));
    this.R = this.ships.reduce((m, s) => Math.max(m, s.slot.length() + s.S.R), 100);
    this.cap =
      Math.max(
        1,
        this.ships.reduce((n, s) => n + s.jets.length, 0)
      ) + 1600;
    const {
      Fn,
      vec3,
      vec4,
      float,
      pow,
      max,
      dot,
      normalize,
      smoothstep,
      positionGeometry,
      cameraPosition,
      positionWorld,
      normalWorld,
      uniform
    } = THREE.TSL;
    const geo = new THREE.CylinderGeometry(0.2, 0.012, 1, 10, 3, true);
    geo.rotateZ(-Math.PI / 2);
    geo.translate(0.5, 0, 0); // from the nozzle (x = 0) out along +x, widening: gas into a vacuum
    const m = glowBlend(
      new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide })
    );
    this.U = uniform(1);
    m.colorNode = Fn(() => {
      const t = positionGeometry.x,
        V = normalize(cameraPosition.sub(positionWorld)),
        edge = pow(max(dot(normalize(normalWorld), V).abs(), 0), 1.3);
      return vec4(
        vec3(0.78, 0.88, 1.0)
          .mul(pow(float(1).sub(t).max(0), 2.0))
          .mul(smoothstep(0, 0.05, t))
          .mul(edge)
          .mul(this.U)
          .mul(0.85),
        1
      );
    })();
    this.jets = new THREE.InstancedMesh(geo, m, this.cap);
    this.jets.count = 0;
    this.jets.frustumCulled = false;
    this.jets.renderOrder = 9;
    this.jets.name = 'jets';
    LOCAL.add(this.jets);
  },
  add(key, i) {
    const S = buildShip(key),
      half = Math.max(8, S.len / 2),
      wMax = Math.sqrt(2.5 / half),
      sl = this.SLOTS[i] || [(((i * 37) % 9) - 4) * 110, (((i * 53) % 7) - 3) * 70, (i % 2 ? 1 : -1) * (380 + i * 80)];
    const sh = {
      key,
      S,
      i,
      slot: new V3(sl[0], sl[1], sl[2]),
      q: new THREE.Quaternion(),
      w: new V3(),
      acc: new V3(),
      jet: new V3(),
      wMax,
      aMax: wMax / (4 + S.len / 55),
      tgt: new V3(1, 0, 0),
      pend: false,
      hold: 0,
      lit: 0,
      err: 0,
      flip: new V3(0, i % 3 === 1 ? 0 : 1, i % 3 === 1 ? 1 : 0).multiplyScalar(i % 2 ? -1 : 1),
      roll: 0,
      rollWait: 30 + i * 37 + Math.random() * 90,
      jets: []
    };
    let top = 1e-6;
    const c = new V3(S.cx, 0, 0);
    for (const M of S.rcs) {
      const k = M.getMaxScaleOnAxis();
      for (const n of this.NOZ) {
        const p = new V3(n[0], n[1], n[2]).applyMatrix4(M),
          d = new V3(n[3], n[4], n[5]).transformDirection(M),
          tq = new V3().subVectors(p, c).cross(d).negate();
        top = Math.max(top, tq.length());
        sh.jets.push({ p: p.sub(c), d, k, tq, lvl: 0 });
      }
    }
    for (const j of sh.jets) j.tq.multiplyScalar(1 / top); // 1: the nozzle with the longest arm
    LOCAL.add(S.group);
    this.ships.push(sh);
    this.pose(sh);
    return sh;
  },
  /* her middle at her slot, turned by q */
  pose(sh) {
    const g = sh.S.group;
    g.quaternion.copy(sh.q);
    g.position.set(-sh.S.cx, 0, 0).applyQuaternion(sh.q).add(sh.slot);
  },
  /* a new phase: what every ship is told, each acting on it a moment apart. pend: she has not begun the turn yet (her drive must be out first) */
  order(ph) {
    for (const sh of this.ships) {
      if (ph === 'align' || ph === 'flip' || ph === 'arrive') {
        sh.pend = true;
        sh.hold = (ph === 'align' ? 0.4 : 1.8) + Math.random() * 3.4;
        sh.roll = 0;
      } else if (ph === 'burn1' || ph === 'burn2') sh.lit = sh.i ? 0.4 + Math.random() * 2.2 : 0.2;
    }
  },
  /* put straight at once (the group was moved to another place: nothing carries over) */
  reset() {
    for (const sh of this.ships) {
      sh.q.identity();
      sh.w.set(0, 0, 0);
      sh.acc.set(0, 0, 0);
      sh.jet.set(0, 0, 0);
      sh.tgt.set(1, 0, 0);
      sh.pend = false;
      sh.hold = sh.roll = 0;
      for (const j of sh.jets) j.lvl = 0;
      this.pose(sh);
    }
    this.phase = NAV.phase;
  },
  /* every ship points where the phase wants her, and is still */
  aligned() {
    return this.ships.every(sh => !sh.pend && sh.err < 0.03 && sh.w.lengthSq() < 1e-4);
  },
  /* how long the slowest ship takes to turn through the angle a (and the moment each waits before she starts) */
  turnTime(a) {
    let t = 0;
    for (const sh of this.ships) {
      const w = sh.wMax,
        al = sh.aMax;
      t = Math.max(t, a <= (w * w) / al ? 2 * Math.sqrt(a / al) : a / w + w / al);
    }
    return t / 0.88 + 4.5;
  },
  /* how much a ship is doing, for the cameras (the user, 2026-12-15: "choose the ships that are doing something — firing, mining — more often"): away on an errand, or fired within the last seconds */
  busy(sh) {
    return (sh.work ? 3 : 1) * (sh.busyT != null && this.T - sh.busyT < 5 ? 3.5 : 1);
  },
  update(dt, T) {
    this.T = T;
    if (NAV.seq !== this.seq) {
      this.seq = NAV.seq;
      if (NAV.phase === 'orbit') this.reset();
      else if (NAV.phase === 'burn1' || NAV.phase === 'burn2') this.snap = true;
    } // moved to another place at once; or a flight taken up again (a save, the page started anew)
    if (NAV.phase !== this.phase) {
      this.phase = NAV.phase;
      this.order(this.phase);
    }
    const ph = this.phase,
      burn = ph === 'burn1' || ph === 'burn2';
    _fH.set(NAV.at.head[0], NAV.at.head[1], NAV.at.head[2]).applyQuaternion(_fq.copy(LOCAL.quaternion).invert()); // where the bows should point, in the group's frame
    /* a flight taken up mid-burn (the user, 2026-12-16: after a reload on the way to Mars the escorts were at full thrust while the flagship
       was still turning): every ship already on her course, her drive lit, nothing to turn — as she was when the page went */
    if (this.snap) {
      this.snap = false;
      this.reset();
      _fq.setFromUnitVectors(_fX, _fA.copy(_fH).normalize());
      for (const sh of this.ships) {
        sh.q.copy(_fq);
        sh.tgt.copy(_fH);
        sh.lit = 0.05;
        sh.S.drive = 1;
        this.pose(sh);
      }
    }
    let n = 0;
    for (const sh of this.ships) {
      const S = sh.S;
      if (sh.pend && (sh.hold -= dt) <= 0 && S.drive < 0.05) sh.pend = false; // she turns once her drive is out
      const wk = sh.work; // on an errand (js/work.js): she points where it wants her, and burns when it says
      if (!sh.pend) sh.tgt.copy(wk && wk.tgt ? wk.tgt : ph === 'orbit' && sh.aim ? sh.aim : _fH); // in a fight (js/battle.js) a ship with a gun in her hull points it
      /* where her bow should point, in her own frame; the turn that takes it there (the shortest; end for end: about her own axis) */
      _fh.copy(sh.tgt).applyQuaternion(_fq.copy(sh.q).invert());
      const sn = Math.hypot(_fh.y, _fh.z),
        th = Math.atan2(sn, _fh.x);
      sh.err = th;
      if (th > Math.PI - 0.02 || sn < 1e-7) _fx.copy(sh.flip);
      else _fx.set(0, -_fh.z / sn, _fh.y / sn);
      _fv.copy(_fx).multiplyScalar(Math.min(sh.wMax, Math.sqrt(2 * sh.aMax * th) * 0.9, th / 1.5)); // as fast as she can still stop from; gently over the last of it (no hunting about the mark)
      if (ph === 'orbit' && sh.i && !wk && !sh.alert) {
        // now and then a slow roll
        if (sh.roll === 0 && (sh.rollWait -= dt) <= 0) {
          sh.roll = (Math.random() < 0.5 ? -1 : 1) * (0.8 + Math.random() * 2.2);
          sh.rollWait = 70 + Math.random() * 200;
        }
        if (sh.roll !== 0) {
          _fv.x = Math.sign(sh.roll) * Math.min(sh.wMax * 0.35, Math.sqrt(sh.aMax * Math.abs(sh.roll)) * 0.9);
          const was = sh.roll;
          sh.roll -= sh.w.x * dt;
          if (Math.abs(sh.roll) < 0.004 || sh.roll * was < 0) {
            sh.roll = 0;
            _fv.x = 0;
          }
        }
      }
      _fv.sub(sh.w);
      const lim = sh.aMax * dt,
        l = _fv.length();
      if (l > lim) _fv.multiplyScalar(lim / l);
      sh.w.add(_fv);
      if (dt > 0) sh.acc.copy(_fv).multiplyScalar(1 / dt / sh.aMax); // −1…1: how hard the jets work, and which way
      const wl = sh.w.length();
      if (wl > 1e-7) {
        sh.q.multiply(_fq.setFromAxisAngle(_fx.copy(sh.w).multiplyScalar(1 / wl), wl * dt)).normalize();
      }
      this.pose(sh);
      const on =
        (burn && !sh.pend && th < (S.drive > 0.5 ? 0.5 : 0.05) && (sh.lit -= dt) <= 0) ||
        this.force ||
        (!!wk && wk.drive > 0 && th < 0.12); // lit when she points along the burn; kept while the path bends under her
      const g = S.group,
        inS = (P, o) => (P ? o.copy(P).sub(g.position).applyQuaternion(_fq.copy(sh.q).invert()) : null); // what her guns train on, in her own frame
      S.tick(dt, { drive: on ? 1 : 0, alert: !!sh.alert, T, aimS: inS(sh.aimS, _fA), aimL: inS(sh.aimL, _fB) });
      /* the jets: those that turn her as she is being turned (her own turn and the frame's) */
      sh.jet.lerp(sh.acc, Math.min(1, dt / 0.15));
      _fh.copy(sh.jet);
      const hard = _fh.length();
      for (const j of sh.jets) {
        const want = hard > 0.25 && j.tq.dot(_fh) > 0.32 * hard ? 1 : 0;
        j.lvl += (want - j.lvl) * Math.min(1, dt / (want ? 0.05 : 0.2));
        if (j.lvl > 0.03) n++;
      }
    }
    this.draw(n);
  },
  draw(n) {
    const J = this.jets;
    if (!J) return;
    J.count = Math.min(n, this.cap);
    if (!n) return;
    let i = 0;
    for (const sh of this.ships)
      for (const j of sh.jets) {
        if (j.lvl <= 0.03 || i >= this.cap) continue;
        const L = 15 * j.k * (0.5 + 0.5 * j.lvl) * (0.86 + 0.28 * Math.random());
        _fx.copy(j.d).applyQuaternion(sh.q);
        _fq.setFromUnitVectors(_fX, _fx);
        _fv.copy(j.p).applyQuaternion(sh.q).add(sh.slot);
        J.setMatrixAt(i++, _fm.compose(_fv, _fq, _fh.set(L, L * Math.sqrt(j.lvl), L * Math.sqrt(j.lvl))));
      }
    J.instanceMatrix.needsUpdate = true;
  },
  /* what the cameras may look at: every ship (her middle, her radius), and the whole group */
  subjects() {
    const out = this.ships.map(sh => ({ p: sh.slot, R: sh.S.R, w: (sh.i ? 1 : 2) * this.busy(sh), ship: sh }));
    if (out.length > 1) out.push({ p: _f0, R: this.R, w: 3, group: true });
    return out;
  }
};
const _fA = new V3(),
  _fB = new V3(),
  _fq = new THREE.Quaternion(),
  _fH = new V3(),
  _fh = new V3(),
  _fx = new V3(),
  _fv = new V3(),
  _fX = new V3(1, 0, 0),
  _f0 = new V3(),
  _fm = new THREE.Matrix4();
