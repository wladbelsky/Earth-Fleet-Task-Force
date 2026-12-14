'use strict';
/* ===== The group as the game has it, seen (stage 7) =====
   The game (js/sim.js) keeps who is in the group (`S.ships`: class, crew, experience, how she is armed, her mark), what
   was asked of the command (`S.orders`) and the flagship's modules (`S.mods`). Here that is put on the screen:
   - **a ship that joins** is added to the formation at the next free slot (js/fleet.js `add`: a ship made later makes no shader) and flies there from the yard (`join`);
   - **a refit** — a group of her mounts (bow, midships, stern) to guns, missiles or point defence — is the model's own (`ship.fitGroup`);
   - **the flagship's modules** hang under her dock hull, three in a row: while one is being built it is a frame of
     girders with welding sparks about it, then the thing itself — two tanks (the bunker), a ribbed hold with a hot
     vent (the ore works), a block with rows of lit windows (the quarters). Where: measured from her hull. */
const GROW = {
  mods: {},
  X: { tanks: 40, works: 76, quarters: 112 },
  init() {
    DECAL.init();
    for (const sh of FLEET.ships) DECAL.place(sh);
  },
  gone: [],
  /* a ship handed back (SIM.retire): she leaves the formation for the yard on her drive and is let go there (or a minute on, anywhere);
     those after her in the list close up, each flying to her new slot as on an errand. FLEET.ships stays in step with S.ships */
  part(S) {
    const out = FLEET.ships.filter(sh => !S.ships.includes(sh.rec));
    if (!out.length) return;
    for (const sh of out) {
      FLEET.ships.splice(FLEET.ships.indexOf(sh), 1);
      if (sh.work) sh.work = null;
      DECAL.drop(sh);
      const at = NAV.phase === 'orbit' && typeof WORK !== 'undefined' && WORK.craft.length && WORK.station(70, 0.88),
        to = at ? at.p.clone() : sh.slot.clone().add(_ga.set(0, 0, 6000));
      sh.leave = { from: sh.slot.clone(), to, t: 0, T: 70 };
      this.gone.push(sh);
    }
    FLEET.ships.forEach((sh, i) => {
      if (sh.i === i) return;
      sh.i = i;
      const s = FLEET.SLOTS[i];
      if (s) sh.slot0 = new V3(s[0], s[1], s[2]);
      DECAL.drop(sh);
      DECAL.place(sh);
      if (!sh.work && NAV.phase === 'orbit' && typeof WORK !== 'undefined')
        WORK.send(sh, [{ to: sh.slot0.clone(), a: 0.4, hold: 0, ret: true }]);
      else if (!sh.work) sh.slot.copy(sh.slot0);
    });
    DECAL.key = '';
  },
  /* the ships leaving: along a straight way, bows to it, the drive lit in the middle of it */
  leaving(dt, T) {
    for (const sh of this.gone.slice()) {
      const L = sh.leave;
      L.t += dt;
      const u = smoothstep(0, 1, L.t / L.T);
      sh.slot.lerpVectors(L.from, L.to, u);
      _gq.setFromUnitVectors(_gx, _ga.subVectors(L.to, L.from).normalize());
      sh.q.slerp(_gq, Math.min(1, dt * 0.4));
      FLEET.pose(sh);
      sh.S.tick(dt, { drive: L.t > 12 && u < 0.8 ? 1 : 0, alert: false, T });
      if (L.t >= L.T) {
        this.gone.splice(this.gone.indexOf(sh), 1);
        sh.S.dispose();
      }
    }
  },
  /* a scheme's colours into a hull's uniforms (js/hull.js) */
  paint(U, p) {
    const Sc = SIM.SCHEMES[p.scheme] || SIM.SCHEMES.grey,
      St = SIM.STRIPES[p.stripe] || SIM.STRIPES.blue;
    U.c1.value.set(Sc.c[0]);
    U.c2.value.set(Sc.c[1]);
    U.c3.value.set(Sc.c[2]);
    U.c4.value.set(St.c);
    U.cc.value.set(Sc.camo[0]);
    U.cd.value.set(Sc.camo[1]);
    U.pat.value = Math.max(0, ['none', 'splinter', 'dazzle', 'blotch'].indexOf(p.camo));
  },
  update(dt, T) {
    const S = SIM.on && SIM.S;
    if (this.gone.length) this.leaving(dt, T);
    if (!S || !S.ships || !FLEET.ships.length) return;
    {
      const R = FLEET.ships.filter(sh => sh.rec);
      if (R.length && !R.some(sh => S.ships.includes(sh.rec))) for (const sh of R) sh.rec = null;
      /* a new list (a game begun again): matched afresh by place */ FLEET.ships.forEach((sh, i) => {
        if (!sh.rec && S.ships[i]) sh.rec = S.ships[i];
      });
      if (FLEET.ships.some(sh => !S.ships.includes(sh.rec))) this.part(S);
    }
    while (
      FLEET.ships.length < S.ships.length &&
      FLEET.ships.length < FLEET.SLOTS.length &&
      SHIPS[S.ships[FLEET.ships.length].key]
    ) {
      const i = FLEET.ships.length,
        sh = FLEET.add(S.ships[i].key, i);
      sh.rec = S.ships[i];
      sh.slot0 = sh.slot.clone();
      sh.work = null;
      FLEET.R = Math.max(FLEET.R, sh.slot.length() + sh.S.R);
      DECAL.place(sh);
      if (this.live) this.join(sh);
    }
    this.live = true;
    FLEET.ships.forEach((sh, i) => {
      const fit = S.ships[i] && S.ships[i].fit;
      if (!fit) return;
      const now = sh.fit || (sh.fit = []);
      for (let g = 0; g < sh.S.groups.length; g++)
        if (fit[g] && now[g] !== fit[g]) {
          sh.S.fitGroup(g, fit[g]);
          now[g] = fit[g];
        }
    });
    /* paint: each ship's own, or the group's; the flagship's boats wear the group's. Numbers, names and ribbons on the hulls */
    if (S.paint) {
      const key = p => p.scheme + p.camo + p.stripe;
      FLEET.ships.forEach((sh, i) => {
        const p = SIM.paintOf(i),
          k = key(p);
        if (sh.pk !== k) {
          sh.pk = k;
          this.paint(sh.S.U, p);
        }
      });
      if (typeof WORK !== 'undefined')
        for (const c of WORK.craft)
          if (!c.guest && c.pk !== key(S.paint)) {
            c.pk = key(S.paint);
            this.paint(c.S.U, S.paint);
          }
      DECAL.sync(S);
    }
    const F = FLEET.ships[0];
    if (F.key !== 'flagship') return;
    for (const k in SIM.MODS) {
      const p = S.mods[k] || 0,
        st = p >= 1 ? 2 : p > 0 ? 1 : 0,
        M = this.mods[k] || (this.mods[k] = { st: 0, mesh: null });
      if (M.st !== st) this.make(k, st);
      /* the welders at the frame */
      if (st === 1 && typeof BATTLE !== 'undefined' && BATTLE.bolts && Math.random() < dt * 3) {
        const g = F.S.group;
        BATTLE.flash(
          _ga
            .set(
              M.x + (Math.random() - 0.5) * 32,
              M.y + (Math.random() < 0.5 ? -6.5 : 6.5),
              Math.random() < 0.5 ? -9 : 9
            )
            .applyQuaternion(g.quaternion)
            .add(g.position),
          4 + Math.random() * 4,
          [2.4, 2.8, 4.4],
          0.1 + Math.random() * 0.1
        );
      }
    }
  },
  /* **a ship that joins while the group lies at the yard is seen to** (the user, 2026-12-15): she comes off the yard beside its building dock and flies to her place
     in the formation as a ship on an errand does (js/work.js). One that joined while nobody watched is simply there. */
  join(sh) {
    const at = NAV.phase === 'orbit' && typeof WORK !== 'undefined' && WORK.craft.length && WORK.station(70, 0.88);
    if (!at) return;
    sh.slot.copy(at.p);
    FLEET.pose(sh);
    WORK.send(sh, [{ to: sh.slot0.clone(), a: 0.4, hold: 0, ret: true }]);
    sh.work.join = true;
    if (typeof CAM !== 'undefined' && CAM.shot) CAM.cue({ ship: sh, dur: 45 });
  },
  /* the module k in the state st (0 none, 1 a frame, 2 built): its mesh under the flagship's hull */
  make(k, st) {
    const F = FLEET.ships[0],
      g = F.S.group,
      M = this.mods[k],
      P = FLEET_PAL,
      x = this.X[k],
      a = WORK.span(F.S, x - 18, x + 18, 1e9),
      y = a.y0 - 7.5;
    if (M.mesh) {
      g.remove(M.mesh);
      M.mesh.geometry.dispose();
      M.mesh.material.dispose();
      M.mesh = null;
    }
    M.st = st;
    M.x = x;
    M.y = y;
    if (!st) return;
    HULL.open(300 + st + x);
    for (const sx of [-10, 10]) HULL.box(x + sx, a.y0 - 0.4, 0, 3.2, 2.6, 7, P.dark, HK.dark);
    if (st === 1) {
      const X = [x - 16, x + 16],
        Y = [y - 6.5, y + 6.5],
        Z = [-9, 9],
        b = (p, q) => HULL.beam(p, q, 0.8, P.warn, HK.mark);
      for (const yy of Y) for (const zz of Z) b([X[0], yy, zz], [X[1], yy, zz]);
      for (const xx of X) for (const zz of Z) b([xx, Y[0], zz], [xx, Y[1], zz]);
      for (const xx of X) for (const yy of Y) b([xx, yy, Z[0]], [xx, yy, Z[1]]);
      for (const zz of Z) {
        b([X[0], Y[0], zz], [x, Y[1], zz]);
        b([x, Y[1], zz], [X[1], Y[0], zz]);
      }
      HULL.box(x, y + 6.9, 0, 12, 0.5, 6, P.plate);
    } else if (k === 'tanks') {
      for (const z of [-4.8, 4.8])
        HULL.at(HULL.m4(0, y, z), () => {
          HULL.tank(x - 15, x + 15, 4.5, 18, P.foil);
          for (const sx of [-9, 0, 9]) HULL.cyl(x + sx - 0.5, x + sx + 0.5, 4.65, 4.65, 18, P.dark, HK.dark);
        });
      HULL.box(x, y, 0, 26, 1.2, 1.6, P.metal, HK.metal);
    } else if (k === 'works') {
      HULL.box(x, y, 0, 32, 12, 18, P.hull);
      for (let sx = -12; sx <= 12; sx += 6) HULL.box(x + sx, y, 0, 0.8, 12.5, 18.5, P.hull2);
      HULL.box(x, y - 6.1, 0, 20, 0.3, 10, P.warn, HK.mark);
      HULL.box(x + 14, y, 9.1, 3, 5, 0.3, P.hot, HK.glow);
      HULL.box(x + 14, y, -9.1, 3, 5, 0.3, P.hot, HK.glow);
    } else {
      HULL.box(x, y, 0, 30, 11, 16, P.hull2);
      HULL.box(x, y, 0, 30.4, 1.4, 16.4, P.accent, HK.mark);
      for (const z of [-8.1, 8.1])
        for (const yy of [-3, 3])
          for (let sx = -12; sx <= 12; sx += 3) HULL.box(x + sx, y + yy, z, 1.3, 0.8, 0.2, P.lamp, HK.glow);
      HULL.box(x, y - 5.7, 0, 26, 0.3, 12, P.plate);
    }
    const m = (M.mesh = HULL.mesh(hullMaterial(F.S.U)));
    m.castShadow = m.receiveShadow = true;
    m.name = 'module ' + k;
    g.add(m);
  }
};
const _ga = new V3(),
  _gx = new V3(1, 0, 0),
  _gq = new THREE.Quaternion();
/* ===== Hull numbers, names and ribbons (stage 8) =====
   **One picture and one material for the whole group** (so a ship that joins later makes no shader): a canvas of ten rows, a row a ship — her number, her name, the
   group's ribbons — and on each flank of each ship a quad that shows her row. Where the quad lies is found on the hull itself: rays from the side onto her forward
   part until a place flat enough for the whole of it is met (`place`). */
const DECAL = {
  ROWS: 10,
  W: 1024,
  RH: 96,
  key: '',
  init() {
    const c = (this.cv = document.createElement('canvas'));
    c.width = this.W;
    c.height = 1024;
    this.g = c.getContext('2d');
    const t = (this.tex = new THREE.CanvasTexture(c));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    const m = (this.mat = new THREE.MeshStandardNodeMaterial({
      map: t,
      transparent: true,
      depthWrite: false,
      roughness: 0.7,
      metalness: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    }));
    m.userData.keep = true; // shared by every ship: one let go (S.dispose) leaves it
    /* laid over the hull without touching the picture's alpha (the near pass is laid over the far one by it) */
    m.blending = THREE.CustomBlending;
    m.blendSrc = THREE.SrcAlphaFactor;
    m.blendDst = THREE.OneMinusSrcAlphaFactor;
    m.blendSrcAlpha = THREE.ZeroFactor;
    m.blendDstAlpha = THREE.OneFactor;
  },
  /* the nearest face under a ray along z (dz ±1) from (ox, oy, oz), over the hull's triangles P: { z, n } */
  ray(P, ox, oy, oz, dz) {
    let best = 1e9,
      n = null;
    for (let i = 0; i < P.length; i += 9) {
      const ax = P[i],
        ay = P[i + 1],
        az = P[i + 2],
        bx = P[i + 3],
        by = P[i + 4],
        bz = P[i + 5],
        cx = P[i + 6],
        cy = P[i + 7],
        cz = P[i + 8];
      if (
        (ax < ox && bx < ox && cx < ox) ||
        (ax > ox && bx > ox && cx > ox) ||
        (ay < oy && by < oy && cy < oy) ||
        (ay > oy && by > oy && cy > oy)
      )
        continue;
      const d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
      if (Math.abs(d) < 1e-9) continue;
      const u = ((by - cy) * (ox - cx) + (cx - bx) * (oy - cy)) / d,
        v = ((cy - ay) * (ox - cx) + (ax - cx) * (oy - cy)) / d,
        w = 1 - u - v;
      if (u < 0 || v < 0 || w < 0) continue;
      const t = (u * az + v * bz + w * cz - oz) * dz;
      if (t > 0 && t < best) {
        best = t;
        n = [
          (by - ay) * (cz - az) - (bz - az) * (cy - ay),
          (bz - az) * (cx - ax) - (bx - ax) * (cz - az),
          (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)
        ];
      }
    }
    if (!n) return null;
    const l = Math.hypot(n[0], n[1], n[2]) || 1,
      s = n[2] * dz > 0 ? -1 / l : 1 / l;
    return { z: oz + dz * best, n: [n[0] * s, n[1] * s, n[2] * s] };
  },
  place(sh) {
    if (!this.mat || sh.decals || sh.i >= this.ROWS) return;
    sh.decals = []; /* (a row is the ship's place in the list) */
    const H = sh.S,
      hull = H.group.children.find(o => o.name === 'hull');
    if (!hull) return;
    const P = hull.geometry.attributes.position.array,
      far = H.R + 50;
    /* as large as her flank has a flat place for: three sizes tried */
    for (const side of [1, -1])
      for (const k of [1, 0.72, 0.5]) {
        let best = null;
        const h = clamp(H.len * 0.026, 2.6, 11) * k,
          w = (h * this.W) / this.RH;
        for (const u of [0.3, 0.36, 0.24, 0.18, 0.4, 0.1, 0.02, -0.08, -0.2])
          for (const y of [0, h * 1.2, -h * 1.2, h * 2.6, -h * 2.6]) {
            if (best && best.dev < 0.25) break;
            const x = H.cx + u * H.len,
              c = this.ray(P, x, y, side * far, -side);
            if (!c || Math.abs(c.n[2]) < 0.75) continue;
            let dev = 0;
            for (const [dx, dy] of [
              [-0.5, -0.5],
              [0.5, -0.5],
              [-0.5, 0.5],
              [0.5, 0.5],
              [-0.25, 0],
              [0.25, 0]
            ]) {
              const r = this.ray(P, x + dx * w, y + dy * h, side * far, -side),
                want = c.z - (c.n[0] * dx * w + c.n[1] * dy * h) / c.n[2];
              dev = Math.max(dev, r ? Math.abs(r.z - want) : 99);
            }
            if (!best || dev < best.dev) best = { x, y, c, dev };
          }
        if (!best || best.dev > 1.2) continue;
        const N = new V3(...best.c.n),
          X = new V3(side, 0, 0).addScaledVector(N, -N.x * side).normalize(),
          Y = new V3().crossVectors(N, X),
          g = new THREE.PlaneGeometry(w, h),
          uv = g.attributes.uv,
          v0 = 1 - ((sh.i + 1) * this.RH) / 1024,
          v1 = 1 - (sh.i * this.RH) / 1024;
        for (let k = 0; k < uv.count; k++) uv.setY(k, uv.getY(k) > 0.5 ? v1 : v0);
        const m = new THREE.Mesh(g, this.mat);
        m.matrixAutoUpdate = false;
        m.matrix.makeBasis(X, Y, N).setPosition(best.x + N.x * 0.1, best.y + N.y * 0.1, best.c.z + N.z * 0.1);
        m.receiveShadow = true;
        m.renderOrder = 2;
        m.name = 'decal';
        H.group.add(m);
        sh.decals.push(m);
        break;
      }
    this.key = '';
  },
  /* a ship's quads taken off (she leaves, or her row changed) */
  drop(sh) {
    for (const m of sh.decals || []) {
      m.parent && m.parent.remove(m);
      m.geometry.dispose();
    }
    sh.decals = null;
  },
  /* the rows drawn again when a name, a number, a scheme or the ribbons change */
  sync(S) {
    const key = S.ships.map((s, i) => [s.no, s.name, SIM.paintOf(i).scheme]).join('|') + Object.keys(S.awards);
    if (key === this.key || !this.g) return;
    this.key = key;
    const g = this.g,
      R = Object.keys(S.awards);
    g.clearRect(0, 0, this.W, 1024);
    g.textBaseline = 'middle';
    S.ships.slice(0, this.ROWS).forEach((s, i) => {
      if (!s.no) return;
      const y = i * this.RH,
        dark = (SIM.SCHEMES[SIM.paintOf(i).scheme] || {}).dark,
        txt = `${s.no}  ${(s.name || '').toUpperCase()}`;
      let f = 66;
      g.font = `bold ${f}px Arial, Helvetica, sans-serif`;
      const tw = g.measureText(txt).width,
        room = this.W - 24 - (R.length ? Math.ceil(R.length / 2) * 34 + 24 : 0);
      if (tw > room) {
        f = Math.floor((f * room) / tw);
        g.font = `bold ${f}px Arial, Helvetica, sans-serif`;
      }
      g.fillStyle = dark ? 'rgba(232,235,238,0.94)' : 'rgba(22,26,32,0.94)';
      g.fillText(txt, 12, y + this.RH / 2 + 2);
      const x0 = 12 + Math.min(tw, room) + 24;
      R.forEach((k, j) => {
        const A = SIM.AWARDS[k];
        if (!A) return;
        const x = x0 + Math.floor(j / 2) * 34,
          yy = y + 22 + (j % 2) * 28;
        g.fillStyle = A.col[0];
        g.fillRect(x, yy, 28, 22);
        g.fillStyle = A.col[1];
        g.fillRect(x + 10, yy, 8, 22);
      });
    });
    this.tex.needsUpdate = true;
  }
};
