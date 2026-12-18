'use strict';
/* **Points of interest on the screen** (the user, 2026-12-17; the game's side: js/sim.js `POI`): nothing to do there but look. Each is
   built of what exists — rocks, ships, stations, the kit, glow sprites — into `SETS` (js/sets.js `at`, kind 'poi'); its motion is
   `SETS.ptick`. The one thing of their own is the comet's two tails: two meshes and two materials made at the start (`init`, warmed
   with the rest), kept, shown when a comet is the place. */
const OLD_PAL = { hull: 0xd6cfbf, hull2: 0xa89e8a, plate: 0xc4b9a5, accent: 0x6e5c44, lamp: 0xffe0aa }; // sun-bleached, a century in the open
const TRIAL_PAL = { hull: 0xeef0f2, hull2: 0xc9cdd2, plate: 0xdde0e4, accent: 0xd8641e }; // a trial ship: white, the orange of a test range
const POIS = {
  tails: null,
  tailG: null,
  init() {
    const {
      Fn,
      vec4,
      vec3,
      float,
      pow,
      max,
      dot,
      normalize,
      positionLocal,
      cameraPosition,
      positionWorld,
      normalWorld,
      mx_noise_float,
      uniform
    } = THREE.TSL;
    /* a tail: an open cone from the nucleus (x = 0) out along +x to 1, its far end wide; faint, bluish (the gas) or warm (the dust),
       streaked along its length, soft at its silhouette, gone towards its end */
    const tail = (col, w, kk) => {
      const geo = new THREE.CylinderGeometry(w, 0.004, 1, 32, 24, true);
      geo.rotateZ(-Math.PI / 2); // (its narrow end at the nucleus, x = 0; wide far out)
      geo.translate(0.5, 0, 0);
      const m = glowBlend(
          new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide })
        ),
        k = uniform(kk);
      m.colorNode = Fn(() => {
        const s = positionLocal.x.clamp(0, 1),
          V = normalize(cameraPosition.sub(positionWorld)),
          edge = pow(max(dot(normalize(normalWorld), V).abs(), 0), 2.2),
          streak = mx_noise_float(vec3(s.mul(3), positionLocal.y.mul(40), positionLocal.z.mul(40)))
            .mul(0.35)
            .add(0.75),
          fall = pow(float(1).sub(s), 1.6).mul(s.mul(40).min(1));
        return vec4(vec3(col[0], col[1], col[2]).mul(fall.mul(edge).mul(streak).mul(k)), 1);
      })();
      const me = new THREE.Mesh(geo, m);
      me.frustumCulled = false;
      me.visible = false;
      me.userData.k = k;
      return me;
    };
    this.tailG = new THREE.Group();
    this.tailG.name = 'tails';
    this.tails = [tail([0.38, 0.62, 1.0], 0.05, 0.55), tail([0.85, 0.78, 0.62], 0.14, 0.3)];
    for (const t of this.tails) this.tailG.add(t);
    nearScene.add(this.tailG);
  },
  /* the place's things, by its kind (`make`: `build` is a kind, the construction site) */
  make(set, loc) {
    const L = LOCATIONS[loc],
      f = this[L.poi];
    set.ptick = null;
    if (f) f.call(this, set, L, seeded((L.seed || 1) * 7919 + (L.born % 9973 || 1)));
  },
  fr() {
    return typeof FLEET !== 'undefined' && FLEET.ships.length ? FLEET.R : 300;
  },
  at(d, dist) {
    return new V3(d[0], d[1], d[2]).normalize().multiplyScalar(dist);
  },
  /* a great rock, as a claim's (its material the rocks' own: kept) */
  rock(set, seed, R, p, w, icy) {
    const geo = rockGeo(rockShape(seed, { craters: 8 }), 64, 36);
    if (icy) {
      /* a comet's nucleus (the user, 2026-12-17: it read as stone): frost bright and bluish over most of it, a dark crust in patches */
      const C = geo.attributes.color,
        P = geo.attributes.position;
      for (let i = 0; i < C.count; i++) {
        const n = vnoise(P.getX(i) * 3.1, P.getY(i) * 3.1, P.getZ(i) * 3.1),
          k = clamp((n + 0.35) * 1.8, 0, 1); // (vnoise: −1…1)
        C.setXYZ(i, 1.1 + 2.3 * k, 1.15 + 2.6 * k, 1.25 + 3.3 * k);
      }
    }
    const m = new THREE.Mesh(geo, rockMaterial(0x6b6259, true));
    m.scale.setScalar(R);
    m.position.copy(p);
    m.castShadow = m.receiveShadow = true;
    set.root.add(m);
    set.obst.push({ p: m.position, R, w: 0 });
    set.tumble.push({ o: m, ax: new V3(0.3, 1, 0.2).normalize(), w: w || 0.01 });
    return m;
  },
  /* a ship laid up: her lights out, her guns still */
  dead(S) {
    S.U.lights.value = 0;
    if (S.U.heat) S.U.heat.value = 0;
    return S;
  },
  /* a glow, as a lamp's */
  glow(set, p, size, col, k) {
    const s = new THREE.Sprite(
      glowBlend(
        new THREE.SpriteMaterial({
          map: TEX.glow,
          color: new THREE.Color(col).multiplyScalar(k || 1),
          depthWrite: false,
          transparent: true
        })
      )
    );
    s.position.copy(p);
    s.scale.setScalar(size);
    set.root.add(s);
    return s;
  },
  /* a hull broken across into pieces drifting a little apart, each turning (js/battle.js `splitGeo`) */
  broken(set, S, rnd) {
    const hull = S.group.children.find(o => o.name === 'hull');
    if (!hull) return;
    if (!hull.geometry.boundingBox) hull.geometry.computeBoundingBox();
    const b = hull.geometry.boundingBox,
      L = b.max.x - b.min.x,
      parts = BATTLE.splitGeo(hull, [b.min.x + L * (0.3 + rnd() * 0.1), b.min.x + L * (0.6 + rnd() * 0.1)]),
      mid = (b.min.x + b.max.x) / 2;
    for (const o of S.group.children) o.visible = false;
    for (const { m, mx } of parts) {
      m.position.x += Math.sign(mx - mid) * (20 + rnd() * 60);
      m.position.y += (rnd() - 0.5) * 40;
      S.group.add(m);
      set.tumble.push({ o: m, ax: new V3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(), w: 0.004 + rnd() * 0.01 });
    }
  },
  /* ---- the kinds ---- */
  /* a comet near the Sun: a nucleus of a few kilometres in a glowing coma, its gas tail straight away from the Sun, its dust tail broader and
     curving back along its way */
  comet(set, L, rnd) {
    const R = 1800 + rnd() * 1200,
      c = this.at([0.4, 0.12, 0.91], this.fr() + 24000);
    this.rock(set, 11 + L.seed, R, c, 0.02, true);
    for (const [k, s, a] of [
      [3.2, 1, 0.9],
      [7, 0.5, 0.5],
      [15, 0.25, 0.3]
    ])
      this.glow(set, c, R * k, 0xbcd8ff, a * s);
    set.list.push({ p: c, R: R * 4, w: 3, poi: true });
    const [gas, dust] = this.tails,
      sl = new V3(),
      q = new THREE.Quaternion(),
      X = new V3(1, 0, 0);
    gas.visible = dust.visible = true;
    gas.scale.set(260000, 260000, 260000);
    dust.scale.set(140000, 140000, 140000);
    gas.position.copy(c);
    dust.position.copy(c);
    set.ptick = () => {
      this.tailG.position.copy(set.root.position);
      this.tailG.quaternion.copy(set.root.quaternion);
      this.tailG.visible = set.root.visible;
      sl.copy(SKY.sun.value).applyQuaternion(q.copy(set.root.quaternion).invert()).negate().normalize(); // away from the Sun, in the place's frame
      gas.quaternion.setFromUnitVectors(X, sl);
      dust.quaternion.setFromUnitVectors(
        X,
        sl
          .clone()
          .addScaledVector(new V3(-1, 0, 0), 0.35)
          .normalize()
      ); // (the dust lags behind on its way)
    };
  },
  /* two rocks in each other's grip, going round their middle in ten minutes, each a face to the other */
  binary(set, L, rnd) {
    const cc = this.at([0.3, 0.05, 0.95], this.fr() + 2600),
      A = this.rock(set, 21 + L.seed, 380 + rnd() * 120, cc.clone(), 0),
      B = this.rock(set, 37 + L.seed, 200 + rnd() * 80, cc.clone(), 0),
      sep = 1250,
      ax = new V3(0.15, 1, 0.1).normalize(),
      u = new V3(1, 0, 0).cross(ax).normalize(),
      v = new V3().crossVectors(ax, u),
      kA = (B.scale.x ** 3 / (A.scale.x ** 3 + B.scale.x ** 3)) * sep,
      kB = sep - kA;
    set.tumble = set.tumble.filter(t => t.o !== A && t.o !== B);
    set.list.push({ p: cc, R: sep, w: 3, poi: true });
    set.ptick = (dt, T) => {
      const a = (T * TAU) / 600,
        d = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a));
      A.position.copy(cc).addScaledVector(d, -kA);
      B.position.copy(cc).addScaledVector(d, kB);
      A.lookAt(B.position.clone().applyMatrix4(set.root.matrixWorld)); // (tidally locked: a face to each other)
      B.lookAt(A.position.clone().applyMatrix4(set.root.matrixWorld));
    };
  },
  /* above Saturn's pole: nothing here but the view (the director's planet shots do the rest) */
  pole() {},
  /* a ship of the first wave, a century adrift: bleached, dark, turning slowly end over end */
  derelict(set, L, rnd) {
    const S = this.dead(buildShip(['tanker', 'lighter', 'tender', 'freighter'][Math.floor(rnd() * 4)], OLD_PAL)),
      c = this.at([0.35, 0.1, 0.93], this.fr() + S.R + 650);
    set.add(S, c, 3);
    set.tumble.push({ o: S.group, ax: new V3(0.2, 0.3, 1).normalize(), w: 0.012 });
  },
  /* an old fight's wreckage: three ships broken in pieces, and the small stuff of it all round */
  debris(set, L, rnd) {
    const keys = ['frigate', 'hulk', 'destroyer', 'skiff'],
      base = this.at([0.25, -0.05, 0.97], this.fr() + 1500);
    for (let i = 0; i < 3; i++) {
      const k = keys[(i + Math.floor(rnd() * 4)) % 4],
        S = this.dead(buildShip(k, k === 'hulk' || k === 'skiff' ? RAIDER_PAL : OLD_PAL)),
        c = base.clone().add(new V3((i - 1) * 700, (rnd() - 0.5) * 300, (rnd() - 0.5) * 500));
      set.add(S, c, 2);
      S.group.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
      this.broken(set, S, rnd);
    }
    this.junk(set, base, 1300, 48, rnd);
    set.list.push({ p: base, R: 1200, w: 3, poi: true });
  },
  /* small wreckage strewn round p (the mines' wreckage mesh, made large: js/battle.js) */
  junk(set, p, spread, n, rnd) {
    const geo = BATTLE.mines[1].geometry;
    geo.userData.keep = true;
    BATTLE.bodyMat.userData.keep = true;
    const im = new THREE.InstancedMesh(geo, BATTLE.bodyMat, n),
      m = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      s = new V3();
    for (let i = 0; i < n; i++) {
      const r = 4 + rnd() * 10;
      q.setFromEuler(new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6));
      im.setMatrixAt(
        i,
        m.compose(
          p.clone().add(new V3((rnd() - 0.5) * spread * 2, (rnd() - 0.5) * spread * 0.7, (rnd() - 0.5) * spread * 2)),
          q,
          s.set(r, r, r)
        )
      );
    }
    im.frustumCulled = false;
    im.castShadow = im.receiveShadow = true;
    set.root.add(im);
  },
  /* hulls laid up in a row for the breakers, dark */
  graveyard(set, L, rnd) {
    const keys = ['freighter', 'corvette', 'lighter', 'frigate', 'tanker', 'hulk'];
    let x = -1400;
    const z = this.fr() + 900;
    for (const k of keys) {
      const S = this.dead(buildShip(k, k === 'hulk' ? RAIDER_PAL : rnd() < 0.5 ? OLD_PAL : CIVIL_PAL));
      x += S.R;
      set.add(S, new V3(x, (rnd() - 0.5) * 60, z + (rnd() - 0.5) * 120), 1.5);
      S.group.rotation.y = Math.PI / 2 + (rnd() - 0.5) * 0.2;
      x += S.R + 90;
    }
    set.list.push({ p: new V3(0, 0, z), R: 1500, w: 3, poi: true });
  },
  /* a beacon for the first crew to come here: a tall plain obelisk, a gold band, a ring, its lamps turning slowly round it */
  memorial(set) {
    const B = shipBegin('beacon', 'Memorial beacon', FLEET_PAL, 3),
      P = B.P;
    /* a plinth, a tall column of sixteen faces with a gold band and a plaque, a spire; its power and its voice on the plinth: two solar
       wings and a dish that answers a hail (the user, 2026-12-17: whom it keeps the memory of — on the radio, js/sim.js `work`) */
    HULL.cyl(-27, -23, 9, 9, 24, P.hull2, HK.paint);
    HULL.cyl(-23, -21.5, 9, 7, 24, P.metal, HK.metal);
    HULL.cyl(-21.5, 17, 4.4, 2.3, 16, P.hull, HK.paint);
    HULL.cyl(-4, -2.5, 4.02, 3.94, 16, P.foil, HK.foil);
    HULL.cyl(9, 10, 3.0, 2.97, 16, P.metal, HK.metal);
    HULL.cyl(17, 18.5, 2.6, 2.6, 16, P.metal, HK.metal);
    HULL.cyl(18.5, 27, 1.1, 0.08, 12, P.metal, HK.metal);
    HULL.box(-12, 4.05, 0, 8, 0.35, 3.6, P.foil, HK.foil); // the plaque
    HULL.ring(-12, 11, 0.45, 64, 8, P.metal, HK.metal);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + Math.PI / 4;
      HULL.at(HULL.m4(-12, 0, 0, a, 0, 0), () => HULL.box(0, 7.6, 0, 0.7, 6.8, 0.7, P.metal, HK.metal));
      B.lamp(-12, Math.cos(a) * 11, Math.sin(a) * 11, P.white, 1.6, [2.4, 0.12, i / 4]);
    }
    for (const s of [1, -1]) HULL.at(HULL.m4(-25, s * 9, 0, s > 0 ? 0 : Math.PI, 0, 0), () => solarWing(P, 26, 7, 3));
    HULL.at(HULL.m4(-25, 0, 9, Math.PI / 2, 0, 0), () => {
      HULL.box(0, 1.5, 0, 1.2, 3, 1.2, P.metal, HK.metal);
      B.dishAt(HULL.m4(0, 3, 0, 0, 0, 0.4));
    });
    HULL.at(HULL.m4(-25, 0, -9, -Math.PI / 2, 0, 0), () => HULL.box(0, 6, 0, 0.25, 12, 0.25, P.metal, HK.metal)); // a whip aerial
    B.lamp(27.2, 0, 0, P.port, 2.2, [1.6, 0.06, 0]);
    /* floodlights on the plinth's rim, turned up at the column (the user, 2026-12-17: to be made out in the dark): their housings and their
       glow; the light itself is the hull's own, from below (js/hull.js `flood`) */
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU;
      HULL.at(HULL.m4(-21.4, Math.cos(a) * 6.4, Math.sin(a) * 6.4, a, 0, 0), () => {
        HULL.box(0.5, 0, 0, 1.2, 1.4, 1.4, P.dark, HK.metal);
        HULL.box(1.15, -0.25, 0, 0.12, 1.0, 1.1, P.white, HK.glow);
      });
      B.lamp(-20, Math.cos(a) * 6.1, Math.sin(a) * 6.1, 0xfff0d8, 2.4);
    }
    const S = shipEnd(B, { lids: false });
    S.U.flood.value = 0.32;
    S.U.floodX.value.set(-21.5, 52);
    S.group.rotation.z = Math.PI / 2; // (stood up: its length along the place's up)
    set.add(S, this.at([0.4, 0.05, 0.9], this.fr() + 260), 4);
  },
  /* a frame the size of a town: a hub and an unfinished ring of girders on spokes, lamps along it, welding at its two open ends */
  build(set, L, rnd) {
    const B = shipBegin('frame', 'Construction', FLEET_PAL, 5),
      P = B.P,
      R = 620,
      n = 36,
      done = 24 + Math.floor(rnd() * 6),
      ends = [];
    HULL.cyl(-120, 120, 46, 46, 24, P.hull, HK.paint);
    HULL.cyl(-140, -120, 30, 46, 24, P.metal, HK.metal);
    HULL.cyl(120, 140, 46, 30, 24, P.metal, HK.metal);
    const pt = i => new V3(0, Math.cos((i / n) * TAU) * R, Math.sin((i / n) * TAU) * R);
    /* the ring done so far: a smooth girder of eight faces (the kit's ring, part way round — it was straight boxes, a staircase at every
       joint: the user, 2026-12-17), bands of the stripe on it; open frames along the chords at its two ends */
    HULL.ring(0, R, 16, n * 4, 8, P.hull, HK.paint, 0, (done - 3) * 4, 12);
    for (let i = 3; i < done - 3; i += 4) HULL.ring(0, R, 16.7, n * 32, 8, P.accent, HK.mark, 0, i * 32 + 2, i * 32);
    /* (fine round it, as fine as the bands: coarser, the girder's straight lengths cut inside the bands' curve — the user, 2026-12-17) */
    for (const i of [0, 1, 2, done - 3, done - 2, done - 1]) {
      const a = pt(i),
        b = pt(i + 1),
        t = b.clone().sub(a),
        len = t.length(),
        r = a.clone().add(b).normalize();
      t.normalize();
      HULL.at(new THREE.Matrix4().makeBasis(t, r, new V3().crossVectors(t, r)).setPosition(a), () =>
        HULL.truss(0, len, 30, 30, 3, 2.4, P.metal)
      );
    }
    for (let i = 0; i < done; i += 3) {
      const a = (i / n) * TAU;
      B.lamp(0, Math.cos(a) * (R + 20), Math.sin(a) * (R + 20), P.white, 3.2);
    }
    ends.push(pt(0), pt(done));
    for (let i = 0; i < 4; i++) {
      if ((i / 4) * n > done) continue;
      const a = (i / 4) * TAU,
        r = new V3(0, Math.cos(a), Math.sin(a)),
        z = new V3(0, Math.sin(a), -Math.cos(a));
      HULL.at(new THREE.Matrix4().makeBasis(r, new V3(1, 0, 0), z).setPosition(r.clone().multiplyScalar(46)), () =>
        HULL.box((R - 46) / 2, 0, 0, R - 46, 14, 14, P.hull2, HK.paint)
      );
    }
    const S = shipEnd(B, { lids: false }),
      c = this.at([0.3, 0.06, 0.95], this.fr() + R + 900);
    set.add(S, c, 2.5);
    S.group.rotation.y = 0.6;
    const D = [];
    for (const e of ends) {
      const d = this.dead(buildShip('drone')),
        p = e
          .clone()
          .applyEuler(S.group.rotation)
          .add(c)
          .add(new V3(0, 18, 12));
      d.U.lights.value = 1;
      set.add(d, p, 0.5);
      D.push(p);
    }
    let w = 0;
    set.ptick = dt => {
      if ((w -= dt) > 0 || !set.root.visible || typeof BATTLE === 'undefined' || !BATTLE.flashes) return;
      w = 0.15 + Math.random() * 0.5;
      const p = D[Math.floor(Math.random() * D.length)];
      if (p)
        BATTLE.flash(
          p.clone().add(new V3((Math.random() - 0.5) * 14, -14, (Math.random() - 0.5) * 14)),
          9,
          [2.2, 2.0, 1.6],
          0.12
        );
    }; // the welders at the open ends
  },
  /* **a city going up** (the user, 2026-12-18): a drum a few hundred meters across, turning one day for its weight — not yet. One section
     sealed and lit, its fore end open on the spokes and the town inside; the next still bare ribs half plated; the whole in a cage of
     scaffold in red primer, the welders at the open plating */
  city(set, L, rnd) {
    const B = shipBegin('frame', 'City under construction', FLEET_PAL, 6),
      P = B.P,
      Rc = 230,
      x0 = -540,
      xm = -10,
      x1 = 470,
      RUST = 0x8c4130,
      seg = 40,
      D = [];
    /* the sealed section: its shell, plated in bands, rows of windows, and inside — seen through its open end — the streets' lights */
    HULL.cyl(xm, x1, Rc, Rc, seg, P.hull, HK.paint, 0, 0);
    HULL.cyl(xm + 6, x1 - 4, Rc - 7, Rc - 7, seg, P.hull2, HK.paint, 0, 0, true);
    for (let x = xm + 40; x < x1 - 10; x += 60) HULL.ring(x, Rc + 0.4, 1.6, seg * 2, 5, P.metal, HK.metal);
    HULL.ring(xm + 20, Rc + 0.6, 2.4, seg * 2, 5, P.accent, HK.mark);
    for (let j = 0; j < 16; j++)
      HULL.at(HULL.m4(0, 0, 0, (j * TAU) / 16 + 0.1, 0, 0), () => {
        HULL.box((xm + x1) / 2, Rc + 0.5, 0, x1 - xm - 60, 0.6, 7, j % 2 ? P.plate : P.hull2);
        if (j % 4 === 1)
          for (let x = xm + 50; x < x1 - 30; x += 9) HULL.box(x, Rc + 0.9, 0, 4, 0.3, 1.4, P.lamp, HK.glow);
      });
    for (let i = 0; i < 70; i++) {
      const a = rnd() * TAU,
        x = xm + 30 + rnd() * (x1 - xm - 60),
        n = 6 + Math.floor(rnd() * 12),
        col = rnd() < 0.75 ? P.lamp : P.white;
      for (let k = 0; k < n; k++) {
        const w = 0.7 + rnd() * 1.4;
        HULL.at(HULL.m4(0, 0, 0, a + (rnd() - 0.5) * 0.12, 0, 0), () =>
          HULL.box(x + (rnd() - 0.5) * 34, Rc - 7.6, 0, w, 0.3, w * (0.6 + rnd() * 0.8), col, HK.glow)
        );
      }
    } // (the town inside, on the floor that will be "down": its quarters, small lights in clusters — the user, 2026-12-18: they were too big)
    /* its fore end: a rim, the spokes to the hub, a bulkhead far in behind them */
    HULL.cyl(x1, x1 + 14, Rc + 4, Rc + 4, seg, P.hull2, HK.paint, 0, 0);
    HULL.ring(x1 + 14, Rc - 2, 6, seg * 2, 6, P.hull, HK.paint);
    for (let k = 0; k < 6; k++)
      HULL.at(HULL.m4(0, 0, 0, (k * TAU) / 6, 0, 0), () => {
        HULL.box(x1 + 6, (Rc + 24) / 2, 0, 12, Rc - 24, 16, P.hull2, HK.paint);
        HULL.box(x1 + 6, (Rc + 30) / 2, 8.2, 12.4, Rc - 34, 0.6, P.accent, HK.mark);
        for (let y = 60; y < Rc - 20; y += 26) HULL.box(x1 + 12, y, 0, 0.4, 2, 6, P.lamp, HK.glow);
      });
    HULL.cyl(x1 - 8, x1 + 20, 46, 46, 28, P.hull2, HK.paint, 0, 3); // the hub the spokes meet (they stopped short of it: the user, 2026-12-18)
    HULL.ring(x1 + 20, 40, 2.4, 28, 5, P.accent, HK.mark);
    HULL.cyl(xm + 4, xm + 6, Rc - 7, Rc - 7, seg, P.dark, HK.dark, 0, 2); // (the far bulkhead)
    /* the spindle along the axis, the hub and its port, a mast beyond */
    HULL.cyl(x0 - 60, x1 + 40, 30, 30, 20, P.metal, HK.metal, 0, 0);
    HULL.cyl(x1 + 40, x1 + 90, 40, 26, 24, P.hull2, HK.paint, 0, 2);
    HULL.cyl(x1 + 90, x1 + 260, 5, 1.5, 8, P.metal, HK.metal, 0, 2);
    HULL.cyl(x0 - 110, x0 - 60, 26, 40, 24, P.hull2, HK.paint, 1, 0);
    /* the section going up: rings of rib, stringers between them, its plates on in patches — fewer the further aft */
    const bays = 8,
      bl = (xm - x0) / bays,
      ns = 28;
    for (let i = 0; i <= bays; i++) HULL.ring(x0 + i * bl, Rc - 3, i % 4 ? 2.4 : 4, seg * 2, 6, P.hull2, HK.paint);
    for (let j = 0; j < ns; j++)
      HULL.at(HULL.m4(0, 0, 0, (j * TAU) / ns, 0, 0), () => {
        HULL.box((x0 + xm) / 2, Rc - 3, 0, xm - x0, 3, 3, P.metal, HK.metal);
        for (let i = 0; i < bays; i++)
          if (rnd() < 0.15 + (0.8 * i) / bays)
            HULL.box(
              x0 + (i + 0.5) * bl,
              Rc - 0.5,
              (0.5 * (TAU * Rc)) / ns,
              bl - 3,
              1.4,
              (TAU * Rc) / ns - 2,
              P.hull,
              HK.paint
            );
      });
    for (let j = 0; j < 8; j++)
      HULL.at(HULL.m4(0, 0, 0, (j * TAU) / 8 + 0.2, 0, 0), () =>
        HULL.box(x0 + 2, (Rc + 30) / 2, 0, 6, Rc - 30, 8, P.hull2, HK.paint)
      );
    /* the scaffold: a cage of trusses in red primer — its four edges, square frames of truss at seven stations, short struts square to the
       drum from the middle of each side (the user, 2026-12-18: beams and long stays read poorly) */
    const H = Rc + 46,
      cx0 = x0 - 30,
      cx1 = x1 + 20,
      v = (x, y, z) => new V3(x, y, z),
      trussAB = (a, b, w, n, t, col) => {
        const T = v().subVectors(b, a),
          len = T.length();
        T.normalize();
        const z = v()
            .crossVectors(T, Math.abs(T.y) < 0.9 ? v(0, 1, 0) : v(0, 0, 1))
            .normalize(),
          y = v().crossVectors(z, T);
        HULL.at(new THREE.Matrix4().makeBasis(T, y, z).setPosition(a), () => HULL.truss(0, len, w, w, n, t, col));
      },
      CN = [
        [-H, -H],
        [H, -H],
        [H, H],
        [-H, H]
      ];
    for (const [y, z] of CN) HULL.at(HULL.m4(0, y, z), () => HULL.truss(cx0, cx1, 12, 12, 30, 1.1, RUST));
    for (let i = 0; i <= 6; i++) {
      const x = cx0 + ((cx1 - cx0) * i) / 6;
      for (let k = 0; k < 4; k++) {
        const [ya, za] = CN[k],
          [yb, zb] = CN[(k + 1) % 4];
        trussAB(v(x, ya * 0.97, za * 0.97), v(x, yb * 0.97, zb * 0.97), 8, 14, 0.9, RUST);
        const ym = (ya + yb) / 2,
          zm = (za + zb) / 2;
        HULL.beam([x, ym * 0.97, zm * 0.97], [x, (ym / H) * (Rc + 1), (zm / H) * (Rc + 1)], 2.6, RUST, HK.paint); // a strut to the drum
      }
    }
    /* **the machines at the work** (the user, 2026-12-18): arms on the cage's edges each holding a plate to the open drum, and gantries across
       two faces, a plate hung from each trolley */
    const ARM = 0xc9a23a;
    for (const [i, k] of [
      [1.5, 2],
      [3.5, 0],
      [5.2, 1],
      [2.6, 3]
    ]) {
      const [cy, cz] = CN[k],
        x = x0 + bl * i,
        an = Math.atan2(cz, cy),
        sh = v(x, cy * 0.95, cz * 0.95),
        tip = v(x + 34, Math.cos(an) * (Rc + 20), Math.sin(an) * (Rc + 20)),
        el = sh
          .clone()
          .add(tip)
          .multiplyScalar(0.5)
          .add(v(-46, 0, 0))
          .addScaledVector(v(0, Math.cos(an), Math.sin(an)), 34);
      HULL.box(sh.x, sh.y, sh.z, 22, 22, 22, ARM, HK.paint);
      HULL.beam(sh.toArray(), el.toArray(), 8, ARM, HK.paint);
      HULL.beam(el.toArray(), tip.toArray(), 6, ARM, HK.paint);
      HULL.box(el.x, el.y, el.z, 12, 12, 12, P.metal, HK.metal);
      HULL.at(HULL.m4(x + 34, 0, 0, an, 0, 0), () => {
        HULL.box(0, Rc + 22, 0, 10, 5, 10, P.metal, HK.metal);
        HULL.box(0, Rc + 18, 0, 34, 1.4, 26, P.hull, HK.paint); // the plate in its grip
      });
      B.lamp(tip.x, tip.y, tip.z, P.white, 3);
    }
    for (const [i, s] of [
      [2.4, 1],
      [6.1, -1]
    ]) {
      const x = x0 + bl * i,
        zt = (rnd() - 0.5) * Rc;
      trussAB(v(x, s * H, -H), v(x, s * H, H), 14, 16, 1.2, ARM); // the bridge from edge to edge
      HULL.box(x, s * (H - 9), zt, 18, 8, 16, P.metal, HK.metal); // its trolley
      HULL.beam([x - 3, s * (H - 12), zt], [x - 3, s * (Rc + 44), zt], 0.6, P.dark, HK.dark);
      HULL.beam([x + 3, s * (H - 12), zt], [x + 3, s * (Rc + 44), zt], 0.6, P.dark, HK.dark);
      HULL.box(x, s * (Rc + 42), zt, 40, 1.4, 30, P.hull, HK.paint); // a plate going down to the drum
      B.lamp(x, s * (H - 14), zt, 0xffb050, 3, true);
    }
    for (const [y, z] of [
      [-H, -H],
      [H, -H],
      [H, H],
      [-H, H]
    ])
      for (const x of [cx0, cx1, (cx0 + cx1) / 2]) B.lamp(x, y, z, x === cx1 ? 0xff3020 : P.white, 4, x === cx1); // (the fore corners' red, blinking)
    for (let i = 0; i < 10; i++) {
      const a = rnd() * TAU,
        x = x0 + bl * (rnd() * 3);
      B.lamp(x, Math.cos(a) * (Rc + 4), Math.sin(a) * (Rc + 4), P.white, 3);
      D.push(new V3(x, Math.cos(a) * (Rc + 14), Math.sin(a) * (Rc + 14)));
    } // the work lights at the open plating, where the welders are
    const S = shipEnd(B, { lids: false }),
      c = this.at([0.3, 0.05, 0.95], this.fr() + S.R + 700);
    set.add(S, c, 2.5);
    S.group.rotation.set(0.15, 0.7, 0.05);
    const W = D.map(p => p.applyEuler(S.group.rotation).add(c));
    for (let i = 0; i < 3; i++) {
      const d = this.dead(buildShip('drone'));
      d.U.lights.value = 1;
      set.add(d, W[i].clone().add(new V3(0, 16, 10)), 0.5);
    }
    /* the materials brought: freighters lying off it, tugs at the open end with plates and girders (the user, 2026-12-18) */
    const put = (key, p, k) => {
      const F = buildShip(key);
      set.add(F, p.applyEuler(S.group.rotation).add(c), k);
      F.group.rotation.copy(S.group.rotation);
      return F;
    };
    put('freighter', v(x0 + 60, H + 300, 160), 1);
    put('freighter', v(-120, -H - 340, -220), 1);
    put('tug', v(x0 - 140, 80, H + 60), 0.5);
    put('tug', v(x0 - 120, -150, -H - 50), 0.5);
    let w = 0;
    set.ptick = dt => {
      if ((w -= dt) > 0 || !set.root.visible || typeof BATTLE === 'undefined' || !BATTLE.flashes) return;
      w = 0.12 + Math.random() * 0.4;
      const p = W[Math.floor(Math.random() * W.length)];
      if (p)
        BATTLE.flash(
          p.clone().add(new V3((Math.random() - 0.5) * 16, (Math.random() - 0.5) * 16, (Math.random() - 0.5) * 16)),
          9,
          [2.2, 2.0, 1.6],
          0.12
        );
    }; // the welders
  },
  /* a Covenant shrine: one of its vigils, warm lamps hung all round it */
  shrine(set, L) {
    const S = STATIONS.vigil.build(null, (L.seed % 5) + 2),
      c = this.at([0.2, 0.08, -0.97], this.fr() + S.R + 500);
    set.add(S, c, 2.5);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU;
      this.glow(set, c.clone().add(new V3(Math.cos(a) * S.R * 0.9, Math.sin(a) * S.R * 0.9, 0)), 14, 0xffc070, 2);
    }
  },
  /* the Consortium's works left in a hurry: its rock base, every light out */
  hvworks(set, L) {
    const S = this.dead(STATIONS.mine.build(null, (L.seed % 4) + 1)),
      c = this.at([0.3, -0.08, 0.95], this.fr() + S.R + 600);
    for (const k of S.kids || []) if (k.U) this.dead(k);
    set.add(S, c, 2.5);
  },
  /* where the raiders leave what they cannot fly: a rock, and hulks and skiffs dark round it, one broken */
  hulks(set, L, rnd) {
    const c = this.at([0.25, 0.1, 0.96], this.fr() + 1600);
    this.rock(set, 53 + L.seed, 260, c.clone(), 0.006);
    for (let i = 0; i < 5; i++) {
      const k = i < 2 ? 'hulk' : 'skiff',
        S = this.dead(buildShip(k, RAIDER_PAL)),
        a = (i / 5) * TAU + rnd(),
        d = 420 + S.R + rnd() * 250;
      set.add(S, c.clone().add(new V3(Math.cos(a) * d, (rnd() - 0.5) * 200, Math.sin(a) * d)), 1.2);
      S.group.rotation.set(rnd() * 0.6, rnd() * 6, rnd() * 0.6);
      if (i === 0) this.broken(set, S, rnd);
    }
    set.list.push({ p: c, R: 900, w: 3, poi: true });
  },
  /* another task force on the same business: a flagship's escorts in a paint of their own, lying a few kilometres off */
  meet(set, L, rnd) {
    const keys = ['destroyer', 'frigate', 'frigate', 'corvette', 'tanker'],
      paint = [
        { scheme: 'white', camo: 'none', stripe: 'red' },
        { scheme: 'navy', camo: 'none', stripe: 'white' },
        { scheme: 'grey', camo: 'splinter', stripe: 'yellow' }
      ][L.tf % 3],
      c = this.at([0.1, 0.12, -0.99], this.fr() + 3600);
    keys.forEach((k, i) => {
      const S = buildShip(k);
      GROW.paint(S.U, paint);
      set.add(S, c.clone().add(new V3((i - 2) * 520, (i % 2 ? 1 : -1) * 120, (i % 3) * 260)), 1.5);
    });
    set.list.push({ p: c, R: 1300, w: 3, poi: true });
  },
  /* **an old station scuttled** (the user, 2026-12-17: does she really fall?): the place is a low orbit over a giant's clouds; two tugs on her
     upper end push her down for two minutes and let go, and she falls the whole way — fifteen minutes, quicker and quicker — glowing as she
     goes into the air, a last bloom of light far below, then nothing. From the moment the place is built (the group come, or the page
     started): `t` */
  scuttle(set, L, rnd) {
    const S = this.dead(STATIONS.outpost.build(null, (L.seed % 4) + 1)),
      c = this.at([0.25, -1, 0.35], this.fr() + S.R + 1800),
      c0 = c.clone(),
      top = new V3(0, 1, 0),
      X = new V3(1, 0, 0),
      D = Math.max(20000, (L.alt || 400) * 1000 - c0.length()), // how far down the clouds are (m)
      TF = 900,
      PUSH = 120;
    /* **abandoned and broken** (the user, 2026-12-17: a boat still moored and her wheel turning): what was moored gone, nothing turns, no
       light, her guns taken off; her hull broken across, the far part a few metres off and bent, what stood on it gone with it */
    for (const K of S.kids) {
      const h = K.group.parent;
      if (h && h.parent) h.parent.remove(h);
      K.dispose();
    }
    S.kids.length = 0;
    S.still = true;
    {
      const hull0 = S.group.children.find(o => o.name === 'hull');
      if (hull0) {
        if (!hull0.geometry.boundingBox) hull0.geometry.computeBoundingBox();
        const b = hull0.geometry.boundingBox,
          xc = b.min.x + (b.max.x - b.min.x) * (0.55 + rnd() * 0.15),
          a = (rnd() < 0.5 ? -1 : 1) * (0.1 + rnd() * 0.1),
          gap = 6 + rnd() * 8,
          parts = BATTLE.splitGeo(hull0, [xc]);
        for (const o of S.group.children.slice())
          if (o !== hull0 && !(o.isMesh && !o.isInstancedMesh && o.position.x < xc)) o.visible = false;
        hull0.visible = false;
        for (const { m, mx } of parts) {
          if (mx > xc) {
            m.rotation.z = a;
            m.position.set(xc - xc * Math.cos(a) + gap, -xc * Math.sin(a), 0);
          }
          S.group.add(m);
        }
      }
    }
    const it = set.add(S, c, 3);
    S.group.quaternion.setFromUnitVectors(X, top.clone().negate()); // stood on end, going in head first
    const hull = S.group.children.find(o => o.name === 'hull'),
      bb = hull ? hull.geometry.boundingBox || (hull.geometry.computeBoundingBox(), hull.geometry.boundingBox) : null,
      up = bb ? -bb.min.x : S.R; // (her end that was aft is uppermost now)
    const tugs = [-1, 1].map(s => {
      const T = buildShip('tug'),
        o = new V3(s * 34, up + 30, s * 12),
        t = set.add(T, c.clone().add(o), 0.5);
      T.group.quaternion.setFromUnitVectors(X, top.clone().negate()); // bow down on her, pushing
      Object.assign(t, { drive: 1, o, v: 0 });
      return t;
    });
    const glow = this.glow(set, c.clone(), 1, 0xffa060, 3);
    glow.visible = false;
    let t = 0,
      w = 0;
    set.ptick = dt => {
      if (NAV.trip && NAV.trip.to === set.loc) dt = 0; // (built at the flip: her end begins once the group is there — the review, 2026-12-17)
      t += dt;
      const f = Math.min(1, t / TF),
        depth = D * f * f; // falling quicker and quicker
      c.copy(c0).y -= depth;
      S.group.position.copy(c);
      S.group.visible = t < TF;
      for (const g of tugs) {
        if (t < PUSH) g.p.copy(c).add(g.o);
        else {
          if (g.drive && t >= PUSH) g.S.group.quaternion.setFromUnitVectors(X, top); // let go: round and up, away from her
          g.v = g.p.y > c0.y + 2200 ? 0 : Math.min(60, g.v + 4 * dt); // (back up to about where they set out, and there they lie)
          g.p.y += g.v * dt;
        }
        g.drive = t < PUSH + 15 && g.v < 59 ? 1 : 0;
        g.S.group.position.copy(g.p);
      }
      /* the air: a glow at her lower end that grows as she goes in (seen from far above: never smaller than a point of light), then a bloom */
      const air = clamp((f - 0.72) / 0.28, 0, 1),
        far = c.length();
      glow.visible = air > 0 && t < TF + 25;
      if (glow.visible) {
        const end = t >= TF ? 1 - (t - TF) / 25 : 1;
        glow.position.copy(c).y -= S.R * 0.6;
        glow.scale.setScalar(
          Math.max(S.R * (1 + 3 * air), far * 0.012 * (0.4 + air)) * (t >= TF ? 1 + 2 * (1 - end) : 1)
        );
        glow.material.opacity = (0.3 + 0.7 * air) * end;
      }
      if ((w -= dt) > 0 || !set.root.visible || t >= TF || air <= 0 || typeof BATTLE === 'undefined' || !BATTLE.flashes)
        return;
      w = 0.3 + Math.random() * 0.8;
      BATTLE.flash(
        c.clone().add(new V3((Math.random() - 0.5) * S.R * 0.5, -S.R * 0.5, (Math.random() - 0.5) * S.R * 0.5)),
        S.R * (0.3 + air),
        [1.6, 0.7, 0.25],
        0.7
      ); // her lower end burning
    };
    it.p = c;
  },
  /* a trial of a new drive: a ship in test paint runs past on a long burn, again and again; two corvettes of the range keep watch */
  drive(set, L, rnd) {
    const S = buildShip('scout', TRIAL_PAL),
      z = this.fr() + 2200,
      it = set.add(S, new V3(-12000, 400, z), 1.5);
    for (const s of [-1, 1]) set.add(buildShip('corvette'), new V3(s * 1800, 250 + s * 80, z - 600), 1);
    const V = 300,
      run = 24000 / V;
    let t = run * 0.42; // (found mid-run)
    set.ptick = dt => {
      t += dt;
      const x = -12000 + V * (t % (run + 30));
      it.p.set(Math.min(x, 12000), 400, z);
      S.group.position.copy(it.p);
      it.drive = x < 12000 ? 1 : 0;
    };
  }
};
