'use strict';
/* ===== What stands at a place beside the group: rocks, a station, a den (`LOCATIONS[k].set`) =====
   A set is built when the group is bound for its place (or put there) and let go when it has left: a wallpaper runs
   for days and holds only what is on the screen. It hangs in the near scene (metres) in the place's own frame — the
   group's frame while it is there — and **stays behind when the group leaves** (`SETS.update` puts it where the place
   is, seen from the group; past `FAR` it is hidden), so a station falls astern as the drives light and grows ahead on
   the way in.
   - `rocks`: a claim in the belt — a worked asteroid some kilometres off, rubble round it; all turning slowly.
   - `yard` (Earth's fleet), `works` (the Consortium's refinery), `hold` (the Covenant's), `den` (the raiders'): built
     things, js/stations.js — written with the ships' kit and returned like ships (`tick`, `dispose`).
   Rocks: a sphere pushed out and in by noise and craters (`rockShape` → `rockGeo`), one material (`rockMaterial`:
   its colour's mottling in the shader, a shade of its own for every instance). */

/* ---- value noise in 3-D, −1…1 (the rocks' shapes are made in JS, once) ---- */
function vnoise(x, y, z) {
  const xi = Math.floor(x),
    yi = Math.floor(y),
    zi = Math.floor(z),
    u = x - xi,
    v = y - yi,
    w = z - zi,
    f = t => t * t * (3 - 2 * t),
    a = f(u),
    b = f(v),
    c = f(w);
  const h = (i, j, k) => {
    let n = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 2147483647 - 1274126177);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 2147483648 - 1;
  };
  const l = (p, q, t) => p + (q - p) * t;
  return l(
    l(l(h(xi, yi, zi), h(xi + 1, yi, zi), a), l(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), a), b),
    l(l(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), a), l(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), a), b),
    c
  );
}
/* a rock's shape: how far out its surface is in a direction (1 = its nominal radius). o: { craters, lump (how far from round), sq: [x, y, z] its proportions } */
function rockShape(seed, o) {
  o = o || {};
  const rnd = seeded(seed),
    ph = [rnd() * 40, rnd() * 40, rnd() * 40],
    cr = [],
    lump = o.lump == null ? 1 : o.lump,
    pits = (o.pits || []).map(p => ({ d: p.d, w: p.w, c: Math.cos(p.w), depth: p.depth, steps: p.steps || 4 }));
  for (let i = 0; i < (o.craters == null ? 16 : o.craters); i++) {
    const z = rnd() * 2 - 1,
      a = rnd() * TAU,
      s = Math.sqrt(1 - z * z),
      w = 0.075 + rnd() * rnd() * rnd() * 0.5;
    cr.push([s * Math.cos(a), z, s * Math.sin(a), w, Math.cos(w * 1.35), 0.5 + rnd() * 0.5]);
  }
  const f = (x, y, z) => {
    let r =
      1 +
      lump *
        (0.24 * vnoise(x * 1.2 + ph[0], y * 1.2 + ph[1], z * 1.2 + ph[2]) +
          0.1 * vnoise(x * 2.9 + ph[1], y * 2.9 + ph[2], z * 2.9 + ph[0]) +
          0.045 * vnoise(x * 6.7 + ph[2], y * 6.7 + ph[0], z * 6.7 + ph[1]) +
          0.02 * vnoise(x * 15 + ph[0], y * 15 + ph[2], z * 15 + ph[1]) +
          0.009 * vnoise(x * 33 + ph[1], y * 33 + ph[0], z * 33 + ph[2]));
    for (const c of cr) {
      const d = x * c[0] + y * c[1] + z * c[2];
      if (d < c[4]) continue;
      const t = Math.acos(Math.min(1, d)) / c[3];
      r += c[3] * c[5] * (t < 1 ? -0.36 * (1 - t * t) : 0) + c[3] * c[5] * 0.09 * Math.exp(-(((t - 1) / 0.14) ** 2));
    } // a bowl and its raised rim
    for (const p of pits) {
      const d = x * p.d[0] + y * p.d[1] + z * p.d[2];
      if (d < p.c) continue;
      const t = Math.acos(Math.min(1, d)) / p.w;
      if (t >= 1) continue; // a quarry: a flat floor, benches up to the rim; the ground's own lumps mostly cut away
      const q = Math.max(0, (t - 0.3) / 0.7) * p.steps,
        fl = Math.floor(q),
        lvl = (fl + smoothstep(0.72, 1, q - fl)) / p.steps;
      r = lerp(r, 1, 0.8 * smoothstep(1, 0.92, t)) - p.depth * (1 - lvl);
    } // each bench level, then a sloped face up to the next
    return r;
  };
  f.cut = (x, y, z) => {
    let c = 0;
    for (const p of pits) {
      const d = x * p.d[0] + y * p.d[1] + z * p.d[2];
      if (d > p.c) c = Math.max(c, smoothstep(1.02, 0.94, Math.acos(Math.min(1, d)) / p.w));
    }
    return c;
  }; // 1 in a quarry (cut rock is paler), 0 on the old ground
  f.sq = o.sq || [1, 0.72 + rnd() * 0.2, 0.62 + rnd() * 0.28];
  return f;
}
/* where its surface is in a direction (unit), its proportions applied */
function rockAt(f, x, y, z, out) {
  const l = Math.hypot(x, y, z) || 1,
    r = f(x / l, y / l, z / l);
  return out.set((x / l) * r * f.sq[0], (y / l) * r * f.sq[1], (z / l) * r * f.sq[2]);
}
/* the shape as a mesh's geometry (radius 1: scale it): a sphere's vertices moved, their normals from the surface beside each */
function rockGeo(f, w, h) {
  const g = new THREE.SphereGeometry(1, w, h),
    P = g.attributes.position,
    N = g.attributes.normal,
    p0 = new V3(),
    p1 = new V3(),
    p2 = new V3(),
    d = new V3(),
    t1 = new V3(),
    t2 = new V3(),
    e = 1.4 / w,
    C = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) {
    d.fromBufferAttribute(P, i).normalize();
    t1.set(0, 1, 0);
    if (Math.abs(d.y) > 0.9) t1.set(1, 0, 0);
    t1.cross(d).normalize();
    t2.crossVectors(d, t1);
    rockAt(f, d.x, d.y, d.z, p0);
    rockAt(f, d.x + t1.x * e, d.y + t1.y * e, d.z + t1.z * e, p1);
    rockAt(f, d.x + t2.x * e, d.y + t2.y * e, d.z + t2.z * e, p2);
    P.setXYZ(i, p0.x, p0.y, p0.z);
    p1.sub(p0);
    p2.sub(p0);
    p1.cross(p2).normalize();
    if (p1.dot(d) < 0) p1.negate();
    N.setXYZ(i, p1.x, p1.y, p1.z);
    const c = f.cut ? f.cut(d.x, d.y, d.z) : 0;
    C[i * 3] = 1 + 0.5 * c;
    C[i * 3 + 1] = 1 + 0.42 * c;
    C[i * 3 + 2] = 1 + 0.26 * c;
  }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); // the rocks' material reads it: every rock's geometry has it (white but in a quarry)
  g.computeBoundingSphere();
  g.computeBoundingBox();
  g.userData.shape = f; // (where a boat's plume meets the rock: js/work.js `rockHit`)
  return g;
}
/* the rocks' material: **two materials for every rock there will ever be**, made once and never let go (`userData.keep`: the
   disposers pass them by) — the rubble's (instanced) and a great rock's (`rough`: the grain of its surface worked into the light;
   not for the rubble, whose turn the shader does not know). The same objects are on the two meshes drawn under the splash
   (SETS.init), so a rock that comes later finds its shader made: a like material made anew is not sure to come out as the
   same program (three numbers a shader's uniforms as it meets them). Mottled by noise in the rock's own frame, drifts of paler
   dust, every instance a shade of its own. */
const ROCKMAT = {};
function rockMaterial(col, rough) {
  const key = rough ? 'rough' : 'plain';
  if (ROCKMAT[key]) return ROCKMAT[key];
  const {
      float,
      fract,
      sin,
      positionGeometry,
      normalLocal,
      mx_noise_float,
      mx_noise_vec3,
      instanceIndex,
      transformNormalToView,
      smoothstep,
      uniform,
      attribute
    } = THREE.TSL,
    m = new THREE.MeshStandardNodeMaterial(),
    p = positionGeometry;
  const tone = fract(sin(float(instanceIndex).mul(12.9898)).mul(43758.5453))
    .mul(0.36)
    .add(0.8);
  const n = mx_noise_float(p.mul(2.3))
    .mul(0.3)
    .add(mx_noise_float(p.mul(7.1)).mul(0.2))
    .add(mx_noise_float(p.mul(23)).mul(0.14))
    .add(mx_noise_float(p.mul(71)).mul(0.1));
  const dust = smoothstep(0.1, 0.5, mx_noise_float(p.mul(4.3).add(7))).mul(0.22);
  m.colorNode = uniform(new THREE.Color(0x857b70))
    .mul(attribute('color', 'vec3'))
    .mul(n.add(1))
    .mul(tone)
    .mul(dust.add(0.92));
  m.roughnessNode = float(0.96);
  m.metalnessNode = float(0);
  if (rough)
    m.normalNode = transformNormalToView(
      normalLocal
        .add(mx_noise_vec3(p.mul(34)).mul(0.3))
        .add(mx_noise_vec3(p.mul(110)).mul(0.22))
        .add(mx_noise_vec3(p.mul(330)).mul(0.14))
        .normalize()
    );
  m.userData.keep = true;
  return (ROCKMAT[key] = m);
}

/* **Made ready unseen** (2026-12-16): the first frame a thing is in, three makes every part of it ready at once — 15–90 ms, a frame seen to
   stick. Here its parts are drawn before it is wanted, at a size nobody sees (`S` of the group's scale), a few a frame (`tick`, once a frame:
   js/main.js; in the dark between two shots all of them); then everything is put back and `then` called. For the next ships of a fight
   (js/work.js) and for the place at the other end of a flight (below) */
const UNSEEN = {
  S: 1e-5,
  jobs: [],
  add(g, then) {
    const j = { g, then, k: g.scale.x, was: [], parts: [], on: [], age: 0, done: false };
    g.scale.setScalar(this.S);
    g.traverse(o => {
      if (!(o.isMesh || o.isSprite || o.isPoints || o.isLine)) return;
      j.was.push([o, o.visible, o.frustumCulled]);
      j.parts.push(o); // (what is hidden too: a drive's plume is first seen at the first burn)
      o.visible = o.frustumCulled = false;
    });
    this.jobs.push(j);
    return j;
  },
  end(j) {
    if (j.done) return;
    j.done = true;
    this.jobs = this.jobs.filter(x => x !== j);
    j.g.scale.setScalar(j.k);
    for (const [o, v, c] of j.was) {
      o.visible = v;
      o.frustumCulled = c;
    }
    if (j.then) j.then();
  },
  tick(n) {
    for (const j of [...this.jobs]) {
      if (n < 10 && j.age++ < 5) continue; // (not in the frame it was built in)
      for (const o of j.on) o.visible = false;
      j.on = j.parts.splice(0, n);
      for (const o of j.on) o.visible = true;
      if (!j.on.length) this.end(j);
    }
  }
};
const SETS = {
  root: null,
  kind: null,
  loc: null,
  list: [],
  obst: [],
  tumble: [],
  warm: null,
  FAR: 3.6e5, // FAR: past this (m) a set is hidden; a great station is seen from farther (at)
  SEED: {
    yard: 1,
    works: 1,
    hold: 1,
    den: 1,
    lair: 1,
    fort: 1,
    belt: 1,
    port: 1,
    ring: 1,
    anchorage: 1,
    vigil: 1,
    depot: 1,
    watch: 1,
    outpost: 1,
    relay: 1
  }, // which of a type's variants stands at a place (the type's plan, seeded: js/stations.js stationPlan, js/bases.js basePlan)
  DIR: {
    rocks: [0.3, -0.08, 0.95],
    lair: [0.2, 0.1, -0.97],
    yard: [0.17, 0.04, 0.98],
    works: [0.12, -0.07, 0.99],
    hold: [0.16, 0.07, -0.98],
    den: [0.26, -0.1, 0.96],
    fort: [0.24, -0.08, 0.97],
    port: [0.1, 0.1, -0.99],
    ring: [0.2, -0.12, 0.97],
    anchorage: [-0.1, 0.1, 0.99],
    watch: [0.14, 0.12, -0.98]
  }, // which way a set's middle lies from the group's (the place's frame); how far: by its size
  init() {
    this.root = new THREE.Group();
    this.root.name = 'set';
    nearScene.add(this.root);
    /* the rocks' shaders — the rubble's (instanced) and a great rock's (its grain in the light) — made with the rest under the splash, and kept: a set built later finds them */
    const g = rockGeo(rockShape(1, { craters: 0 }), 6, 4),
      w = new THREE.InstancedMesh(g, rockMaterial(0x6b6259), 1),
      w2 = new THREE.Mesh(g, rockMaterial(0x6b6259, true));
    w2.name = 'rock';
    for (const m of [w, w2]) {
      m.visible = false;
      m.castShadow = m.receiveShadow = true;
      m.scale.setScalar(0.01);
      nearScene.add(m);
    }
    this.warm = [w, w2];
    if (typeof POIS !== 'undefined') POIS.init(); // (the comet's tails: made now, with the rest)
  },
  /* the set of the place the group is at, or is bound for (none: the last one goes) */
  /* slow: on a flight, with time to spare — the hull at once, then what is moored to it and its gun platforms one a frame (`todo`), then all of it made
     ready unseen: the greatest place took 450 ms of one frame, hidden by the dark between two shots and plain to see where there is none (the
     isometric view; the user, 2026-12-16) */
  todo: [],
  job: null,
  at(loc, slow) {
    const kind = (LOCATIONS[loc] && LOCATIONS[loc].set) || null;
    if (loc === this.loc && kind === this.kind) return;
    this.clear();
    this.loc = loc;
    this.kind = kind;
    if (!kind) return;
    if (kind === 'poi') {
      POIS.make(this, loc); // a point of interest (js/poi.js)
      this.measure();
      return;
    }
    const fr0 = typeof FLEET !== 'undefined' && FLEET.ships.length ? FLEET.R : 300,
      D = this.DIR[kind] || [0.15, -0.05, 0.985],
      key = kind === 'rocks' ? 'mine' : kind;
    const later = (MOOR.later = slow ? this.todo : null);
    const S = STATIONS[key].build(null, this.SEED[loc] || LOCATIONS[loc].seed || 1, LOCATIONS[loc]),
      c = new V3(D[0], D[1], D[2]).normalize().multiplyScalar(S.R + fr0 + 380);
    this.add(S, c, 2.5); // js/stations.js, js/bases.js: clear of the formation by its own size
    if (kind === 'rocks') this.rocks(c, S.R / 1.3, 7); // the claim: the mine and the rubble round it
    /* its outworks: gun platforms standing off it, above and below, along its length */
    const np = kind === 'fort' ? LOCATIONS[loc].plats || 2 : (S.plan && S.plan.plats) || 0; // (a stronghold: as many as its tier)
    const plat = i => {
      const G = buildPlatform(S.plan.pal, i),
        u = np > 1 ? i / (np - 1) - 0.5 : 0.2,
        up = (i % 2 ? -1 : 1) * (Math.max(S.R * 0.28, 240) + 120);
      this.add(G, c.clone().add(new V3(u * S.R * 1.3, up, -Math.sign(c.z) * S.R * 0.12 * ((i % 3) - 1))), 0.5).plat =
        true;
      G.group.rotation.y = (i % 2 ? 0.5 : -0.4) + i;
    };
    MOOR.later = null;
    if (later) later.push(() => {}); // (nothing moored, no platforms: made ready all the same)
    for (let i = 0; i < np; i++) later ? later.push(() => plat(i)) : plat(i);
    this.measure();
    if (kind === 'post') this.post(loc, S);
  },
  /* **an outpost of the group's** (stage 21): as far as it is built — its look kept (`look`: rebuilt when that changes, in the dark between
     two shots), lights low while it is damaged, the welders at its frames while the group lies there */
  look: '',
  lookT: 0,
  lookOf(L) {
    return L && L.own
      ? [
          L.prog >= 1 ? 9 : Math.floor(L.prog * 5),
          Object.keys(L.mods || {}).sort(),
          L.mk ? L.mk.k : '',
          L.dmg ? 1 : 0
        ].join('|')
      : '';
  },
  post(loc, S) {
    const L = LOCATIONS[loc];
    this.look = this.lookOf(L);
    this.lookT = 0;
    if (L.dmg) S.U.lights.value = 0.12;
    const F = S.frames || [];
    if (!F.length) return;
    let w = 0;
    const p = new V3();
    this.ptick = dt => {
      if ((w -= dt) > 0 || !this.root.visible || NAV.loc !== loc || NAV.phase !== 'orbit') return;
      w = 0.12 + Math.random() * 0.45;
      if (typeof BATTLE === 'undefined' || !BATTLE.flashes) return;
      const [x, len] = F[Math.floor(Math.random() * F.length)],
        r = (S.plan.r || 9) * 1.15,
        a = Math.random() * TAU;
      p.set(x + Math.random() * len, Math.cos(a) * r, Math.sin(a) * r).applyMatrix4(S.group.matrix);
      BATTLE.flash(p, 4 + Math.random() * 5, [2.4, 2.8, 4.4], 0.1 + Math.random() * 0.1);
    }; // the welders
  },
  /* how far it all reaches */
  measure() {
    const far = this.list.reduce((m, s) => Math.max(m, s.p.length() + s.R), 0),
      fr = typeof FLEET !== 'undefined' ? FLEET.R : 300;
    if (this.list.length) {
      const s = this.list[0];
      this.scene = {
        p: s.p.clone().multiplyScalar(0.5),
        R: Math.max(fr, s.p.length() / 2 + Math.max(fr, s.R * 0.85)),
        w: 2.5,
        group: true,
        scene: true
      };
    } else this.scene = null;
    this.R = far;
    this.FAR = clamp(far * 260, 3.6e5, 1.8e6);
    /* (no renderer.compileAsync of the set here: it compiles for the canvas, not for the passes the scene is drawn in — it made a shader
       nothing uses, and one that outlived a set cleared meanwhile. Every program a set needs exists from the start; the first frame it is in makes its pipelines.) */
  },
  /* a built thing (a station, the den: as a ship from js/ships.js) put at c */
  add(S, c, w) {
    S.group.position.copy(c);
    this.root.add(S.group);
    const it = { S, p: c, R: S.R, w };
    this.list.push(it);
    return it;
  },
  /* rubble round a great rock at B (its radius BR): a few rocks of middling size, a cloud of small ones; each turning about its own axis */
  rocks(B, BR, seed) {
    const rnd = seeded(seed),
      mat = rockMaterial(),
      c = new V3();
    const slots = typeof FLEET !== 'undefined' ? FLEET.ships.map(s => [s.slot, s.S.R]) : [[new V3(), 300]],
      ok = (p, r) =>
        p.distanceTo(B) > BR * 1.5 + r &&
        slots.every(s => p.distanceTo(s[0]) > s[1] + r + 90) &&
        this.obst.every(o => p.distanceTo(o.p) > o.R + r + 20) &&
        this.list.every(o => !o.plat || p.distanceTo(o.p) > o.R + r + 40);
    const p = new V3();
    const field = (n, geo, r0, r1, near, wide, cast) => {
      const im = new THREE.InstancedMesh(geo, mat, n),
        list = [];
      im.castShadow = cast;
      im.receiveShadow = true;
      im.frustumCulled = false;
      let k = 0;
      for (let tries = 0; k < n && tries < n * 30; tries++) {
        const r = r0 + (r1 - r0) * rnd() * rnd(),
          cl = rnd() < near;
        if (cl) {
          const z = rnd() * 2 - 1,
            a = rnd() * TAU,
            s = Math.sqrt(1 - z * z),
            d = BR * (1.6 + 2.4 * rnd() * rnd());
          p.set(s * Math.cos(a) * d, z * d * 0.7, s * Math.sin(a) * d).add(B);
        } else p.set((rnd() - 0.5) * 2 * wide, (rnd() - 0.5) * wide * 0.7, (rnd() - 0.5) * 2 * wide).add(c);
        if (!ok(p, r)) continue;
        const it = {
          f: geo.userData.shape,
          p: p.clone(),
          s: new V3(r, r * (0.7 + rnd() * 0.3), r * (0.6 + rnd() * 0.4)),
          q0: new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd() * TAU, rnd() * TAU, rnd() * TAU)),
          ax: new V3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(),
          w: (0.004 + rnd() * 0.03) * (rnd() < 0.5 ? -1 : 1)
        };
        list.push(it);
        if (r > 35) this.obst.push({ p: it.p, R: r, w: 0 });
        k++;
      }
      im.count = k;
      this.root.add(im);
      this.fields.push({ im, list });
    };
    this.fields = [];
    field(5, rockGeo(rockShape(seed + 2, { craters: 12 }), 72, 40), 90, 220, 0.5, 4200, true);
    for (let v = 0; v < 3; v++)
      field(46, rockGeo(rockShape(seed + 3 + v, { craters: 5 }), 14, 10), 3, 48, 0.6, 3600, false);
    this.spin(0);
  },
  spin(T) {
    const _m = _sm4,
      _q = _sq;
    for (const f of this.fields || []) {
      f.list.forEach((it, i) => {
        _q.setFromAxisAngle(it.ax, it.w * T).multiply(it.q0);
        f.im.setMatrixAt(i, _m.compose(it.p, _q, it.s));
      });
      f.im.instanceMatrix.needsUpdate = true;
    }
    for (const t of this.tumble) t.o.quaternion.setFromAxisAngle(t.ax, t.w * T);
  },
  clear() {
    this.todo.length = 0;
    if (this.job) UNSEEN.end(this.job);
    this.job = null;
    for (const s of this.list) if (s.S) s.S.dispose();
    const geos = new Set(),
      mats = new Set();
    this.root.traverse(n => {
      if (n.geometry && !n.isSprite && !n.geometry.userData.keep) geos.add(n.geometry);
      if (n.material) mats.add(n.material);
      if (n.isInstancedMesh) n.dispose();
    });
    geos.forEach(g => g.dispose());
    mats.forEach(m => {
      if (!m.userData.keep) m.dispose();
    });
    this.root.clear();
    this.list = [];
    this.obst = [];
    this.tumble = [];
    this.fields = [];
    this.lamps = [];
    this.scene = null;
    this.kind = this.loc = null;
    this.ptick = null;
    if (typeof POIS !== 'undefined' && POIS.tails) for (const t of POIS.tails) t.visible = false;
  },
  ptick: null, // a point of interest's own motion (js/poi.js)
  lamps: [],
  fields: [],
  scene: null,
  R: 0,
  /* dt on. Where the set is, seen from the group: beside it while it is at the place; astern as it leaves, ahead as it comes */
  update(dt, T) {
    const tr = NAV.trip,
      ph = NAV.phase;
    if (this.todo.length) {
      this.todo.shift()();
      if (!this.todo.length) {
        this.measure();
        this.job = UNSEEN.add(this.root, () => (this.job = null));
      }
    }
    if (tr && ph === 'flip' && this.loc !== tr.to && (CAM.fade < 0.06 || NAV.tp > 3))
      this.at(tr.to, true); // … in the dark between two shots (the flip cuts to its own): building takes a moment                              // what is at the other end is built at the midpoint, well before it is seen
    else if (!tr && ph === 'orbit' && this.loc !== NAV.loc) this.at(NAV.loc);
    else if (
      this.kind === 'post' &&
      !tr &&
      this.loc === NAV.loc &&
      !this.todo.length &&
      !this.job &&
      this.lookOf(LOCATIONS[this.loc]) !== this.look &&
      ((this.lookT += dt) > 45 || (typeof CAM !== 'undefined' && CAM.fade < 0.06))
    ) {
      const l = this.loc;
      if (typeof WORK !== 'undefined') WORK.recall(true);
      this.clear();
      this.at(l);
    } // (an outpost grown or mended: built again as it is now, in the dark between two shots)
    if (!this.kind) return;
    const R = this.root;
    let show = true;
    if (tr && (ph === 'burn1' || ph === 'flip' || ph === 'burn2')) {
      const E = this.loc === tr.from ? tr.A : tr.B,
        a = NAV.anchor(E, NAV.ms),
        p = NAV.at.pos;
      R.position.set((a[0] - p[0]) * 1000, (a[1] - p[1]) * 1000, (a[2] - p[2]) * 1000);
      R.quaternion.copy(E.q);
      show = R.position.length() < this.FAR;
    } else {
      R.position.set(0, 0, 0);
      R.quaternion.copy(LOCAL.quaternion);
    }
    /* close enough to be seen and not yet all made ready (the group came sooner — a short hop, a skip, a great station): all of it now, at
       its size (the review, 2026-12-17: it came in at 1e-5 of it for seconds) */
    if (show && (this.todo.length || this.job)) {
      while (this.todo.length) this.todo.shift()();
      this.measure();
      if (this.job) UNSEEN.end(this.job);
    }
    R.visible = show || !!this.job; // (made ready unseen, its size next to nothing)
    if (this.ptick) this.ptick(dt, T);
    if (!show) return;
    this.spin(T);
    for (const s of this.list)
      if (s.S)
        s.S.tick(dt, {
          drive: s.drive || 0,
          alert: !!s.aim,
          T,
          aimS: s.aim && !s.dead ? this.inS(s, s.aim, _sA) : null,
          aimL: s.aim && !s.dead ? this.inS(s, s.aim, _sB) : null
        }); // (a stronghold and its platforms train on our ships: js/battle.js sets `aim`)
    for (const l of this.lamps) l.s.visible = (T / 2.2 + l.ph) % 1 < 0.07;
  },
  /* a point of the place's frame in a set's own (its guns' aim) */
  inS(s, P, o) {
    const g = s.S.group;
    return o.copy(P).sub(g.position).applyQuaternion(_sq.copy(g.quaternion).invert());
  },
  /* what the cameras may look at here (the place's frame is the group's while it is there): the things, the whole scene; and what a camera must keep out of */
  subjects() {
    return this.kind ? [...this.list, ...(this.scene ? [this.scene] : []), ...this.obst] : [];
  }
};
const _sm4 = new THREE.Matrix4(),
  _sq = new THREE.Quaternion(),
  _sA = new V3(),
  _sB = new V3();
