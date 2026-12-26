'use strict';
/* ===== The kit every ship is built from (the idea of ../pit-wall's KIT: one writer of geometry, one material) =====
   A ship is a tree of a few meshes: its static hull (one draw) and the parts that move (turrets, dishes, a drum).
   Every vertex carries its colour and `aKit` = (u, v, kind, par): the face's own metres (u along, v across) and what it
   is made of (HK) — the material draws plating seams, foil, radiator ribs and the glows from that, so no texture is
   needed and a model is sharp at any distance.
     HULL.open(); …parts…; const mesh = HULL.mesh(material)
   Parts are written in the ship's own frame, **+X the bow (the way the drive pushes), 1 unit = 1 m**; `HULL.at(m, fn)`
   writes what fn makes through the matrix m (`HULL.m4(…)`), nested as deep as needed. No Math.random here: `HULL.rnd`
   is a seeded stream, so a ship looks the same at every start. */
const HK = { paint: 0, metal: 1, dark: 2, radiator: 3, glow: 4, foil: 5, mark: 6, glass: 7, nozzle: 8 };
const HULL = {
  b: null,
  T: new THREE.Matrix4(),
  K: 1,
  rnd: seeded(1),
  hex: new Map(),
  tris: 0, // K: how much the frame in use enlarges (a face's metres grow with it)
  open(seed) {
    this.b = { pos: [], nor: [], col: [], kit: [] };
    this.T = new THREE.Matrix4();
    this.K = 1;
    this.rnd = seeded(seed || 1);
    return this.b;
  },
  c(h) {
    if (typeof h !== 'number') return h;
    const sl = (this.slots && this.slots.get(h)) || 0,
      key = h + sl * 0x1000000; // (a colour is a slot's in one palette and none in another: kept apart)
    let q = this.hex.get(key);
    if (!q) {
      this.hex.set(key, (q = new THREE.Color(h).toArray()));
      q.slot = sl;
    }
    return q;
  }, // slot: a colour of the fleet's paint that a scheme may change (stage 8)
  /* a matrix: a place, then turns about x, y, z (radians) */
  m4(x, y, z, rx, ry, rz) {
    return new THREE.Matrix4().compose(
      _hp.set(x || 0, y || 0, z || 0),
      _hq.setFromEuler(_he.set(rx || 0, ry || 0, rz || 0)),
      _hs
    );
  },
  /* a place and a size: what is written through it is k times as large (a section reused at another scale) */
  sc(x, y, z, k) {
    return new THREE.Matrix4().makeScale(k, k, k).setPosition(x || 0, y || 0, z || 0);
  },
  at(m, fn) {
    const keep = this.T,
      kk = this.K,
      s = m.getMaxScaleOnAxis();
    this.T = keep.clone().multiply(m);
    if (Math.abs(s - 1) > 1e-5) this.K = kk * s;
    try {
      fn();
    } finally {
      this.T = keep;
      this.K = kk;
    }
  },
  /* one vertex: place p, normal n (both in the part's frame) */
  v(p, n, k, u, w, kind, par) {
    const b = this.b;
    _hv.set(p[0], p[1], p[2]).applyMatrix4(this.T);
    b.pos.push(_hv.x, _hv.y, _hv.z);
    _hv.set(n[0], n[1], n[2]).transformDirection(this.T);
    b.nor.push(_hv.x, _hv.y, _hv.z);
    b.col.push(k[0], k[1], k[2]);
    b.kit.push(u * this.K, w * this.K, kind, par || ((kind === 0 || kind === 6) && k.slot) || 0); // painted faces carry their paint's slot in `par`
  },
  /* a flat polygon (counter-clockwise seen from outside); its metres measured along its first edge unless `uv` gives them */
  face(P, col, kind = 0, par = 0, uv = null) {
    const a = P[0],
      b = P[1],
      c = P[2],
      k = this.c(col);
    let nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]),
      ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]),
      nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l;
    ny /= l;
    nz /= l;
    if (!uv) {
      const w = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1,
        x = [(b[0] - a[0]) / w, (b[1] - a[1]) / w, (b[2] - a[2]) / w],
        y = [ny * x[2] - nz * x[1], nz * x[0] - nx * x[2], nx * x[1] - ny * x[0]];
      uv = P.map(q => [
        (q[0] - a[0]) * x[0] + (q[1] - a[1]) * x[1] + (q[2] - a[2]) * x[2],
        (q[0] - a[0]) * y[0] + (q[1] - a[1]) * y[1] + (q[2] - a[2]) * y[2]
      ]);
    }
    for (let i = 1; i < P.length - 1; i++)
      for (const j of [0, i, i + 1]) this.v(P[j], [nx, ny, nz], k, uv[j][0], uv[j][1], kind, par);
  },
  /* a box by its middle and size; `skip` names faces left out: x X y Y z Z (low and high side of each axis) */
  box(cx, cy, cz, sx, sy, sz, col, kind = 0, par = 0, skip = '') {
    const a = cx - sx / 2,
      b = cx + sx / 2,
      c = cy - sy / 2,
      d = cy + sy / 2,
      e = cz - sz / 2,
      f = cz + sz / 2,
      F = (P, s) => {
        if (!skip.includes(s)) this.face(P, col, kind, par);
      };
    F(
      [
        [b, c, e],
        [b, d, e],
        [b, d, f],
        [b, c, f]
      ],
      'X'
    );
    F(
      [
        [a, c, f],
        [a, d, f],
        [a, d, e],
        [a, c, e]
      ],
      'x'
    );
    F(
      [
        [a, d, e],
        [a, d, f],
        [b, d, f],
        [b, d, e]
      ],
      'Y'
    );
    F(
      [
        [a, c, f],
        [a, c, e],
        [b, c, e],
        [b, c, f]
      ],
      'y'
    );
    F(
      [
        [a, c, f],
        [b, c, f],
        [b, d, f],
        [a, d, f]
      ],
      'Z'
    );
    F(
      [
        [b, c, e],
        [a, c, e],
        [a, d, e],
        [b, d, e]
      ],
      'z'
    );
  },
  /* a wedge of a box: its top face sloped — sy0 high at the low-x end, sy1 at the high-x end (armour plates, fairings) */
  wedge(cx, cy, cz, sx, sy0, sy1, sz, col, kind = 0, par = 0) {
    const a = cx - sx / 2,
      b = cx + sx / 2,
      e = cz - sz / 2,
      f = cz + sz / 2,
      y = cy,
      F = P => this.face(P, col, kind, par);
    F([
      [a, y + sy0, e],
      [a, y + sy0, f],
      [b, y + sy1, f],
      [b, y + sy1, e]
    ]);
    F([
      [a, y, f],
      [a, y, e],
      [b, y, e],
      [b, y, f]
    ]);
    F([
      [a, y, f],
      [b, y, f],
      [b, y + sy1, f],
      [a, y + sy0, f]
    ]);
    F([
      [b, y, e],
      [a, y, e],
      [a, y + sy0, e],
      [b, y + sy1, e]
    ]);
    if (sy1 > 1e-3)
      F([
        [b, y, e],
        [b, y + sy1, e],
        [b, y + sy1, f],
        [b, y, f]
      ]);
    if (sy0 > 1e-3)
      F([
        [a, y, f],
        [a, y + sy0, f],
        [a, y + sy0, e],
        [a, y, e]
      ]);
  },
  /* a round body along x from x0 to x1, radius r0 → r1, smooth; caps: 0 none, 1 the low end, 2 the high end, 3 both. inside: seen from within (a nozzle's bell) */
  cyl(x0, x1, r0, r1, n, col, kind = 0, par = 0, caps = 3, inside = false) {
    const k = this.c(col),
      L = x1 - x0,
      sl = (r0 - r1) / (L || 1),
      g = inside ? -1 : 1;
    const put = (i, t) => {
      const a = (i / n) * TAU,
        c = Math.cos(a),
        s = Math.sin(a),
        r = t ? r1 : r0,
        nl = Math.hypot(1, sl);
      this.v(
        [t ? x1 : x0, c * r, s * r],
        [(g * sl) / nl, (g * c) / nl, (g * s) / nl],
        k,
        t * Math.hypot(L, r1 - r0),
        a * Math.max(r0, r1),
        kind,
        par
      );
    };
    for (let i = 0; i < n; i++)
      for (const [j, t] of inside
        ? [
            [i, 0],
            [i + 1, 1],
            [i + 1, 0],
            [i, 0],
            [i, 1],
            [i + 1, 1]
          ]
        : [
            [i, 0],
            [i + 1, 0],
            [i + 1, 1],
            [i, 0],
            [i + 1, 1],
            [i, 1]
          ])
        put(j, t);
    const cap = (x, r, s) => {
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * TAU,
          a1 = ((i + 1) / n) * TAU,
          P = [
            [x, 0, 0],
            [x, Math.cos(a0) * r, Math.sin(a0) * r],
            [x, Math.cos(a1) * r, Math.sin(a1) * r]
          ];
        if (s < 0) P.reverse();
        for (const p of P) this.v(p, [s, 0, 0], k, p[1], p[2], kind, par);
      }
    };
    if (caps & 1 && r0 > 1e-3) cap(x0, r0, -1);
    if (caps & 2 && r1 > 1e-3) cap(x1, r1, 1);
  },
  /* a body of revolution along x through [x, r] points, smooth (a dome, a bell, a tank's end) */
  lathe(P, n, col, kind = 0, par = 0, inside = false) {
    for (let i = 0; i < P.length - 1; i++)
      this.cyl(P[i][0], P[i + 1][0], P[i][1], P[i + 1][1], n, col, kind, par, 0, inside);
  },
  /* a tank: a cylinder with domed ends, along x */
  tank(x0, x1, r, n, col, kind = HK.foil) {
    const d = r * 0.55,
      D = [];
    for (let i = 0; i <= 5; i++) {
      const a = ((i / 5) * Math.PI) / 2;
      D.push([x0 + d * (1 - Math.sin(a)), r * Math.cos(a) || 0]);
    }
    D.reverse();
    const E = D.map(p => [x1 + x0 - p[0], p[1]]).reverse();
    this.lathe([...D, ...E], n, col, kind);
  },
  /* a ring (torus) round x at x, radius R, tube r */
  ring(x, R, r, n, m, col, kind = 0, par = 0, to = n, from = 0) {
    const k = this.c(col),
      put = (i, j) => {
        const a = (i / n) * TAU,
          b = (j / m) * TAU,
          q = R + r * Math.cos(b);
        this.v(
          [x + r * Math.sin(b), Math.cos(a) * q, Math.sin(a) * q],
          [Math.sin(b), Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b)],
          k,
          a * R,
          b * r,
          kind,
          par
        );
      };
    for (let i = from; i < to; i++)
      // (to, from: part of the way round — a ring still being built, js/poi.js)
      for (let j = 0; j < m; j++)
        for (const [a, b] of [
          [i, j],
          [i + 1, j + 1],
          [i, j + 1],
          [i, j],
          [i + 1, j],
          [i + 1, j + 1]
        ])
          put(a, b);
  },
  /* a square bar between two places */
  beam(p, q, t, col, kind = HK.metal) {
    const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]],
      l = Math.hypot(...d) || 1,
      x = d.map(v => v / l),
      s = Math.abs(x[1]) < 0.95 ? [0, 1, 0] : [1, 0, 0];
    let u = [x[1] * s[2] - x[2] * s[1], x[2] * s[0] - x[0] * s[2], x[0] * s[1] - x[1] * s[0]];
    const m = Math.hypot(...u);
    u = u.map(v => ((v / m) * t) / 2);
    const w = [x[1] * u[2] - x[2] * u[1], x[2] * u[0] - x[0] * u[2], x[0] * u[1] - x[1] * u[0]],
      P = (O, a, b) => [O[0] + u[0] * a + w[0] * b, O[1] + u[1] * a + w[1] * b, O[2] + u[2] * a + w[2] * b];
    for (const [a, b, c, e] of [
      [1, -1, 1, 1],
      [-1, 1, -1, -1],
      [1, 1, -1, 1],
      [-1, -1, 1, -1]
    ])
      this.face([P(p, a, b), P(p, c, e), P(q, c, e), P(q, a, b)], col, kind);
  },
  /* a lattice spine along x: four chords w apart (h high), cross frames every bay, diagonals on each side */
  truss(x0, x1, w, h, bays, t, col) {
    const C = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1]
      ].map(c => [(c[0] * h) / 2, (c[1] * w) / 2]),
      L = (x1 - x0) / bays;
    for (const c of C) this.beam([x0, c[0], c[1]], [x1, c[0], c[1]], t, col);
    for (let i = 0; i <= bays; i++) {
      const x = x0 + i * L;
      for (let k = 0; k < 4; k++) {
        const a = C[k],
          b = C[(k + 1) % 4];
        this.beam([x, a[0], a[1]], [x, b[0], b[1]], t * 0.8, col);
        if (i < bays) {
          const f = (i + k) % 2;
          this.beam([x + (f ? L : 0), a[0], a[1]], [x + (f ? 0 : L), b[0], b[1]], t * 0.6, col);
        }
      }
    }
  },
  /* (every part along x is written from its low x to its high x: that is what turns its faces outward)
     A hull lofted through stations along x: each a polygon of n sides, half-widths ry (up) and rz (across), its flats
     top, bottom and sides; `cut` 0…1 how much of the corners is cut (0 a rectangle, 1 a regular polygon of n). Flat
     facets, plated in the shader. S: [{ x, ry, rz, cy? }]. Returns what `HULL.side` needs. */
  loft(S, n, col, kind = HK.paint, cut = 1, caps = 3) {
    const ring = s => {
      const P = [];
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.5) / n) * TAU,
          c = Math.cos(a),
          z = Math.sin(a),
          sq = 1 / Math.max(Math.abs(c), Math.abs(z)),
          po = 1 / Math.cos(Math.PI / n),
          k = lerp(sq, po, cut);
        P.push([s.x, (s.cy || 0) + c * k * s.ry, z * k * s.rz]);
      }
      return P;
    };
    const R = S.map(ring);
    let u = 0;
    for (let j = 0; j < S.length - 1; j++) {
      const A = R[j],
        B = R[j + 1],
        du = Math.hypot(S[j + 1].x - S[j].x, S[j + 1].ry - S[j].ry);
      let v = 0;
      for (let i = 0; i < n; i++) {
        const i1 = (i + 1) % n,
          w = Math.hypot(A[i1][1] - A[i][1], A[i1][2] - A[i][2]),
          w1 = Math.hypot(B[i1][1] - B[i][1], B[i1][2] - B[i][2]);
        this.face([A[i], A[i1], B[i1], B[i]], col, kind, 0, [
          [u, v],
          [u, v + w],
          [u + du, v + w],
          [u + du, v]
        ]);
        v += Math.max(w, w1);
      }
      u += du;
    }
    if (caps & 1) this.face(R[0].slice().reverse(), col, kind);
    if (caps & 2) this.face(R[S.length - 1], col, kind);
    return { S, n, cut, R };
  },
  /* a frame on a lofted hull's side: at x, on flat i (0 the first flat from the top going to +z… see `loft`), its +Y
     out of the hull, its +X the hull's own x following the taper. Parts are then built on that face in (x, up, across). */
  side(H, x, i, off) {
    const S = H.S;
    let j = 0;
    while (j < S.length - 2 && x > S[j + 1].x) j++;
    const t = clamp((x - S[j].x) / (S[j + 1].x - S[j].x || 1), 0, 1),
      A = H.R[j],
      B = H.R[j + 1],
      i1 = (i + 1) % H.n,
      mid = (P, Q) => [
        lerp(P[i][0], Q[i][0], t),
        lerp((P[i][1] + P[i1][1]) / 2, (Q[i][1] + Q[i1][1]) / 2, t),
        lerp((P[i][2] + P[i1][2]) / 2, (Q[i][2] + Q[i1][2]) / 2, t)
      ];
    const o = mid(A, B),
      ax = _hx
        .set(
          B[i][0] - A[i][0],
          (B[i][1] + B[i1][1] - A[i][1] - A[i1][1]) / 2,
          (B[i][2] + B[i1][2] - A[i][2] - A[i1][2]) / 2
        )
        .normalize(),
      az = _hz.set(0, A[i1][1] - A[i][1], A[i1][2] - A[i][2]).normalize(),
      ay = _hy.crossVectors(az, ax).normalize();
    az.crossVectors(ax, ay);
    const m = new THREE.Matrix4().makeBasis(ax, ay, az);
    m.setPosition(o[0] + ay.x * (off || 0), o[1] + ay.y * (off || 0), o[2] + ay.z * (off || 0));
    return m;
  },
  /* how wide flat i of a lofted hull is at x */
  span(H, x, i) {
    const S = H.S;
    let j = 0;
    while (j < S.length - 2 && x > S[j + 1].x) j++;
    const t = clamp((x - S[j].x) / (S[j + 1].x - S[j].x || 1), 0, 1),
      A = H.R[j],
      B = H.R[j + 1],
      i1 = (i + 1) % H.n;
    return Math.hypot(
      lerp(A[i1][1], B[i1][1], t) - lerp(A[i][1], B[i][1], t),
      lerp(A[i1][2], B[i1][2], t) - lerp(A[i][2], B[i][2], t)
    );
  },
  /* what was written, as a mesh (the buffer is closed) */
  mesh(material) {
    const b = this.b,
      g = new THREE.BufferGeometry();
    this.b = null;
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
    g.setAttribute('aKit', new THREE.Float32BufferAttribute(b.kit, 4));
    g.computeBoundingSphere();
    g.computeBoundingBox();
    this.tris += b.pos.length / 9;
    const m = new THREE.Mesh(g, material);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
};
const _hp = new V3(),
  _hq = new THREE.Quaternion(),
  _he = new THREE.Euler(),
  _hs = new V3(1, 1, 1),
  _hv = new V3(),
  _hx = new V3(),
  _hy = new V3(),
  _hz = new V3();

/* ---- the one material of every hull. U: the ship's own uniforms — heat (radiators, 0…1), drive (the nozzle's glow,
   0…1), lights (windows and lamps, 0…1) ---- */
/* **Paint** (stage 8): a painted face (kind paint or mark) carries in `par` which of her palette's paints it has — 1 the hull's, 2 the darker hull's, 3 the plates', 4 the stripe's
   (0: none of them — as written; the slots are her own palette's, js/ships.js `shipBegin`). The ship's uniforms give each its colour (`c1`…`c4`: her palette's at first, set by
   `shipBegin`, so nothing changes until a scheme — the fleet's ships only), and a
   camouflage lays two more tones (`cc`, `cd`) over the first three by a pattern in the hull's own space (`pat`: 0 none, 1 splinter, 2 dazzle, 3 blotch). js/group.js sets them. */
function hullUniforms() {
  const { uniform } = THREE.TSL,
    C = h => uniform(new THREE.Color(h)),
    P =
      typeof FLEET_PAL !== 'undefined'
        ? FLEET_PAL
        : { hull: 0xc3c8ce, hull2: 0x9199a2, plate: 0xaab0b7, accent: 0x1d4a8c };
  return {
    heat: uniform(0),
    drive: uniform(0),
    lights: uniform(1),
    c1: C(P.hull),
    c2: C(P.hull2),
    c3: C(P.plate),
    c4: C(P.accent),
    cc: C(0x6f7780),
    cd: C(0x3f454c),
    pat: uniform(0),
    spin: uniform(new THREE.Vector3()), // the plumes' bend: her turn (rad/s, her own frame) × how long the gas at a plume's tail has flown, ÷ its length
    cut: uniform(1e6), // the plumes end here, m from the nozzle (a hull in the way: js/work.js `plumeCut`)
    /* **floodlit** (the user, 2026-12-17: a memorial beacon seen in the dark): her own light on her from below along `floodAx` — strongest
       at `floodX.x`, gone `floodX.y` further on; 0: none (every ship but the beacon). No light in the scene: the program stays the one */
    flood: uniform(0),
    floodAx: uniform(new THREE.Vector3(1, 0, 0)),
    floodX: uniform(new THREE.Vector2(0, 1)),
    /* **a blast's light on her** (the user, 2026-12-17: a ship in shadow lit by nothing when hit or firing): the nearest strong flash — a gun
       fired, a blast — as a light of her own in her material (`blastP` in her own frame, `blastC` its colour × strength, `blastR` its reach);
       js/battle.js `light` sets it each frame. No light in the scene: the program stays the one. **On WebGL 2 only**: WebGPU has real lights (`GLOW`) */
    blast: uniform(0),
    blastP: uniform(new THREE.Vector3()),
    blastC: uniform(new THREE.Color(1, 0.7, 0.4)),
    blastR: uniform(50)
  };
}
function hullMaterial(U) {
  const {
    Fn,
    attribute,
    vec2,
    vec3,
    float,
    floor,
    fract,
    min,
    max,
    mix,
    smoothstep,
    step,
    clamp,
    sin,
    dot,
    fwidth,
    positionLocal,
    normalLocal,
    normalize,
    mx_noise_float,
    select
  } = THREE.TSL;
  const m = new THREE.MeshStandardNodeMaterial();
  const kit = attribute('aKit', 'vec4'),
    uvm = kit.xy,
    kind = kit.z,
    par = kit.w,
    vc = attribute('color', 'vec3'),
    is = k => kind.sub(k).abs().lessThan(0.5);
  const rnd = c => fract(sin(dot(c, vec2(12.9898, 78.233))).mul(43758.5453));
  /* plating: sheets PW × PH m in staggered rows; a dark seam between them, each sheet a shade of its own, grime at large */
  const PW = 6.4,
    PH = 2.9,
    g = uvm.div(vec2(PW, PH)),
    row = floor(g.y),
    gx = g.x.add(rnd(vec2(row, 7.3))),
    cell = vec2(floor(gx), row),
    f = vec2(fract(gx), fract(g.y)); // rows shifted by chance: no brickwork
  const seamD = min(min(f.x, f.x.oneMinus()).mul(PW), min(f.y, f.y.oneMinus()).mul(PH)),
    px = fwidth(uvm.x).add(fwidth(uvm.y)).mul(0.7); // metres to the nearest seam; metres a pixel
  const seam = smoothstep(px.mul(0.8).add(0.03), float(0.012), seamD).mul(smoothstep(0.9, 0.12, px)); // drawn a pixel wide at least, gone when sheets are smaller than pixels
  const shade = rnd(cell)
      .mul(0.09)
      .sub(0.045)
      .mul(smoothstep(2.5, 0.6, px)),
    grime = mx_noise_float(positionLocal.mul(0.11))
      .mul(0.07)
      .add(mx_noise_float(positionLocal.mul(0.9)).mul(0.03));
  /* the paint's colour: by its slot; over slots 1–3 the camouflage's two tones */
  const pl = positionLocal,
    base = select(
      par.lessThan(0.5),
      vc,
      select(par.lessThan(1.5), U.c1, select(par.lessThan(2.5), U.c2, select(par.lessThan(3.5), U.c3, U.c4)))
    );
  const rnd3 = c => fract(sin(dot(c, vec3(12.9898, 78.233, 37.719))).mul(43758.5453)),
    q = pl.mul(0.05),
    low = mx_noise_float(pl.mul(0.03));
  const splinter = rnd3(
    floor(vec3(q.x.add(q.y.mul(0.7)), q.y.add(q.z.mul(0.6)).mul(1.8), q.z.add(q.x.mul(0.5)).mul(1.8)))
  );
  const dazzle = mix(
    fract(dot(pl, vec3(0.031, 0.052, 0.027))),
    fract(dot(pl, vec3(0.036, -0.046, 0.03))),
    step(0, low)
  );
  const blotch = clamp(
    low
      .mul(0.9)
      .add(0.5)
      .add(mx_noise_float(pl.mul(0.09)).mul(0.22)),
    0,
    1
  );
  const pr = select(U.pat.lessThan(1.5), splinter, select(U.pat.lessThan(2.5), dazzle, blotch)),
    camo = step(0.5, U.pat).mul(step(0.5, par)).mul(step(par, 3.5));
  const pc = mix(mix(base, U.cc, step(0.5, pr).mul(camo)), U.cd, step(0.78, pr).mul(camo));
  const paint = pc.mul(float(1).add(shade).add(grime)).mul(seam.mul(0.3).oneMinus());
  const foil = vc.mul(
    mx_noise_float(positionLocal.mul(2.6))
      .mul(0.22)
      .add(mx_noise_float(positionLocal.mul(9)).mul(0.1))
      .add(0.95)
  );
  const rib = smoothstep(0.42, 0.5, fract(uvm.y.mul(1.6)).sub(0.5).abs()),
    radiator = vc.mul(rib.mul(0.35).oneMinus());
  const metal = vc.mul(float(1).add(grime.mul(1.6)));
  const albedo = select(
    is(HK.paint),
    paint,
    select(
      is(HK.foil),
      foil,
      select(is(HK.radiator), radiator, select(is(HK.metal), metal, select(is(HK.mark), base, vc)))
    )
  );
  m.colorNode = albedo;
  const flood = albedo
    .mul(vec3(1.0, 0.92, 0.78))
    .mul(U.flood)
    .mul(clamp(float(1).sub(dot(positionLocal, U.floodAx).sub(U.floodX.x).div(U.floodX.y)), 0, 1).pow(1.3));
  const bd = U.blastP.sub(positionLocal),
    bk = bd.dot(bd).div(U.blastR.mul(U.blastR)).add(1).reciprocal(),
    own = albedo
      .mul(U.blastC)
      .mul(U.blast.mul(bk))
      .mul(
        clamp(dot(normalLocal, normalize(bd)), 0, 1)
          .mul(0.85)
          .add(0.15)
      ), // (lit on the side that faces it, a little all round)
    // with the real lights on (WebGPU, js/main.js `clusteredLights`) none of it is in the shader: asked when it is written, once the card is known
    blast = Fn(() => (typeof GPU !== 'undefined' && GPU.lights ? vec3(0) : own))();
  m.roughnessNode = select(
    is(HK.foil),
    float(0.42),
    select(
      is(HK.glass),
      float(0.12),
      select(is(HK.metal), float(0.5), select(is(HK.paint), shade.mul(1.2).add(0.62), float(0.8)))
    )
  );
  m.metalnessNode = select(
    is(HK.foil),
    float(0.55),
    select(is(HK.metal), float(0.45), select(is(HK.glass), float(0.3), float(0.08)))
  );
  /* what glows: windows and lamps (their own colour), a radiator by the heat it sheds (hotter at its root: par 0 root … 1 tip), a nozzle's throat */
  const hot = U.heat.mul(mix(float(1), float(0.5), par)),
    radGlow = mix(vec3(0.5, 0.03, 0.0), vec3(1.0, 0.22, 0.03), hot)
      .mul(hot.mul(hot))
      .mul(rib.mul(0.6).oneMinus())
      .mul(0.62);
  const noz = mix(vec3(1.0, 0.35, 0.08), vec3(0.75, 0.9, 1.0), U.drive)
    .mul(U.drive)
    .mul(mix(float(3.2), float(0.5), par)); // par 0 the throat … 1 the lip
  m.emissiveNode = select(
    is(HK.glow),
    vc.mul(U.lights).mul(2.2),
    select(is(HK.radiator), radGlow, select(is(HK.nozzle), noz, flood))
  ).add(blast);
  return m;
}

/* ---- the drive's plume: two nested cones of light behind the nozzle, bright enough to bloom; U.drive 0…1.
   Nothing of its size is written into its shader (how far along it a point is comes from the cone's own uv): every drive of
   every ship is the same two programs, so a ship that comes later — moored at a station — makes no shader ---- */
/* Light added in the near scene **must not write alpha**: the near pass is laid over the far one by its alpha, so a plume
   that wrote it cut a black hole in the planet behind it (the user's screenshot, 2026-12-14: black and white dashes). */
function glowBlend(m) {
  m.blending = THREE.CustomBlending;
  m.blendSrc = THREE.SrcAlphaFactor;
  m.blendDst = THREE.OneFactor;
  m.blendSrcAlpha = THREE.ZeroFactor;
  m.blendDstAlpha = THREE.OneFactor;
  return m;
}
/* **A plume that bends** (plan item 17, the user, 2026-12-17: a straight line that did not bend as a ship turned): the gas at a plume's tail
   left her nozzle a while ago, when she pointed elsewhere — in her own frame now it lies turned back by her turn since, and further off by
   how far her nozzle swung (`at`: the nozzle, her frame). Per vertex: d = −(s · spin) × (at + p), s the way along the plume; capped so
   it never folds. Cut short where a hull stands in its way (`U.cut`). Uniforms only: still the same two programs for every drive. */
function plumeMesh(U, r, len, at) {
  const {
      Fn,
      vec4,
      vec3,
      float,
      mix,
      smoothstep,
      pow,
      max,
      dot,
      normalize,
      uv,
      positionLocal,
      cameraPosition,
      positionWorld,
      normalWorld,
      mx_noise_float,
      uniform,
      cross,
      min,
      length
    } = THREE.TSL,
    g = new THREE.Group(),
    AT = uniform(at ? new THREE.Vector3(...at) : new THREE.Vector3());
  const cone = (R, L, k, col) => {
    const geo = new THREE.CylinderGeometry(R, R * 0.05, L, 28, 12, true);
    geo.rotateZ(-Math.PI / 2);
    geo.translate(-L / 2, 0, 0); // from the nozzle (x = 0) back along −x, narrowing: a torch drive's jet
    const m = glowBlend(
      new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide })
    );
    const Lu = uniform(L);
    m.positionNode = Fn(() => {
      const s = positionLocal.x.negate().max(0),
        d = cross(U.spin.mul(s), AT.add(positionLocal)).negate(),
        k = min(float(1), s.mul(0.85).div(max(length(d), 0.001)));
      return positionLocal.add(d.mul(k));
    })();
    m.colorNode = Fn(() => {
      const t = uv().y.oneMinus(),
        cut = smoothstep(U.cut.sub(Lu.mul(0.04).add(2)), U.cut, t.mul(Lu)).oneMinus(), // (a hull in the way: gone just short of it)
        V = normalize(cameraPosition.sub(positionWorld)),
        edge = pow(max(dot(normalize(normalWorld), V).abs(), 0), 1.6); // soft at its silhouette
      const flick = mx_noise_float(
        vec3(positionLocal.x.mul(0.05).add(SKY.time.mul(9)), positionLocal.y.mul(0.3), positionLocal.z.mul(0.3))
      )
        .mul(0.18)
        .add(1);
      const fall = pow(float(1).sub(t).max(0), 1.7).mul(smoothstep(0, 0.02, t));
      return vec4(
        mix(col, vec3(1, 1, 1), fall.mul(0.6))
          .mul(fall)
          .mul(edge)
          .mul(flick)
          .mul(U.drive)
          .mul(cut)
          .mul(k),
        1
      );
    })();
    const mesh = new THREE.Mesh(geo, m);
    mesh.frustumCulled = false;
    mesh.renderOrder = 10;
    return mesh;
  };
  g.add(cone(r * 0.34, len, 0.9, vec3(0.3, 0.55, 1.0)), cone(r * 0.15, len * 0.55, 1.8, vec3(0.7, 0.85, 1.0)));
  return g;
}
