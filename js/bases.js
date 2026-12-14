'use strict';
/* ===== A rock with something built on it: the raiders' den and lair, the Consortium's mine =====
   (js/stations.js names them in `STATIONS`; js/sets.js puts them at their places.)
   The user, 2026-12-14, of the first den: "the buildings are small against the rock, and the rock runs over them in
   places — make more of them, lift them clear, and add a quarry, a large one (not on every such base)". So:
   - **Everything stands on a deck on legs** (`site`): the deck is put above the highest ground under it — found by
     feeling the rock over its whole footprint — and its legs go down to the ground each by its own length. Nothing is
     sunk into the rock, and the rock comes through nothing.
   - **A base is put together from sites** as a station is from modules: a habitat (old tanks to live in, a dome), a
     reactor on a mast, a boom with a ship alongside, landing pads, stores under a crane, guns on plates. `basePlan(type,
     seed)` says how many of each and how large; they are dealt to places spread evenly over the rock, the large first.
   - **The quarry** (`plan.quarry`): an open pit cut into the rock's own shape (`rockShape`'s `pits`: a flat floor and
     benches up to the rim), lights along every bench, drill rigs on its floor, a bridge crane across it, a closed
     conveyor up to the works on its rim — crusher, silos, a furnace, sealed pods of what they took. The den has one
     and the mine a larger; the lair has none. */
const _rb = new THREE.Vector3();
function basePlan(type, seed) {
  const rnd = seeded((seed || 1) * 5381 + type.length * 97),
    ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)),
    ch = p => rnd() < p;
  if (type === 'lair')
    return {
      key: 'lair',
      name: 'Raider lair',
      pal: RAIDER_PAL,
      seed: 300 + (seed || 1),
      RR: ri(230, 280),
      rough: true,
      heat: 0.5,
      sq: [1.1 + rnd() * 0.3, 0.7 + rnd() * 0.2, 0.8 + rnd() * 0.2],
      sites: { habitat: 1, reactor: 1, boom: 1, pad: ri(1, 2), stores: ri(1, 2), guns: ri(5, 7) },
      kids: { boom: 'skiff', pad: ch(0.6) ? 'skiff' : null }
    };
  if (type === 'mine')
    return {
      key: 'mine',
      name: 'Halden-Vey mine',
      pal: CONSORTIUM_PAL,
      seed: 500 + (seed || 1),
      RR: ri(520, 600),
      rough: false,
      heat: 0.6,
      sq: [1.15 + rnd() * 0.2, 0.74 + rnd() * 0.16, 0.84 + rnd() * 0.16],
      quarry: { dir: [-0.15 + rnd() * 0.3, 0.2 + rnd() * 0.3, -1], w: 0.5 + rnd() * 0.08, depth: 0.25, steps: 4 },
      sites: { habitat: 1, reactor: 1, boom: 1, pad: 2, stores: ri(1, 2), guns: ri(3, 5) },
      kids: { boom: 'lighter', pad: 'cutter' }
    };
  return {
    key: 'den',
    name: 'Raider den',
    pal: RAIDER_PAL,
    seed: 210 + (seed || 1),
    RR: ri(380, 430),
    rough: true,
    heat: 0.5,
    sq: [1.15 + rnd() * 0.2, 0.74 + rnd() * 0.14, 0.86 + rnd() * 0.14],
    quarry:
      ch(0.8) || (seed || 1) === 1
        ? { dir: [-0.3 + rnd() * 0.3, 0.2 + rnd() * 0.3, -1], w: 0.44 + rnd() * 0.08, depth: 0.23, steps: 3 }
        : null,
    sites: { habitat: 2, reactor: 1, boom: 1, pad: ri(2, 3), stores: ri(2, 3), guns: ri(9, 12) },
    kids: { boom: 'hulk', pad: 'skiff' }
  };
}
function buildRockBase(o, pal) {
  const B = shipBegin(o.key, o.name, Object.assign({}, o.pal, pal), o.seed),
    P = B.P,
    RR = o.RR,
    r = HULL.rnd,
    hot = P.hot || 0xff8a3a,
    rough = !!o.rough,
    ks = clamp(RR / 400, 0.7, 1.25),
    Q = o.quarry,
    kids = [];
  const qd = Q ? new V3(Q.dir[0], Q.dir[1], Q.dir[2]).normalize() : null;
  const f = rockShape(o.seed + 1, {
    craters: 40,
    sq: o.sq,
    pits: Q ? [{ d: [qd.x, qd.y, qd.z], w: Q.w, depth: Q.depth, steps: Q.steps }] : null
  });
  const SQ = new V3(f.sq[0], f.sq[1], f.sq[2]),
    at = (d, out) => rockAt(f, d.x, d.y, d.z, out).multiplyScalar(RR),
    up = () => HULL.m4(0, 0, 0, 0, 0, Math.PI / 2),
    box = k => (P.boxes ? P.boxes[k % P.boxes.length] : P.plate);
  /* a deck on legs over the rock in a direction, hw × hd its half-sizes (m): above the highest ground under it by `clear`; fn writes
     what stands on it (y = 0 the deck's top). bare: no deck plate (the site brings its own). Returns the deck's frame. */
  const site = (dir, hw, hd, fn, s) => {
    s = s || {};
    const d = new V3(dir[0], dir[1], dir[2]).normalize(),
      t1 = new V3(0, 1, 0);
    if (Math.abs(d.y) > 0.9) t1.set(1, 0, 0);
    t1.cross(d).normalize();
    if (s.turn) t1.applyAxisAngle(d, s.turn);
    const t2 = new V3().crossVectors(d, t1);
    const p0 = at(d, new V3()),
      e = Math.max(hw, hd, 20) / RR,
      pa = at(d.clone().addScaledVector(t1, e), new V3()).sub(p0),
      pb = at(d.clone().addScaledVector(t2, e), new V3()).sub(p0);
    const n = pa.cross(pb).normalize();
    if (n.dot(d) < 0) n.negate();
    n.lerp(d, 0.5).normalize();
    const ax = t1.addScaledVector(n, -t1.dot(n)).normalize(),
      az = new V3().crossVectors(ax, n);
    const H = (u, v) => at(_rb.copy(p0).addScaledVector(ax, u).addScaledVector(az, v).divide(SQ), _rb).sub(p0).dot(n); // how high the ground stands under a point of the deck (the rock is not round: the way to a point of it is not the way its shape is asked)
    let top = -1e9;
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) top = Math.max(top, H((i * hw) / 3, (j * hd) / 3));
    top += s.clear == null ? 7 : s.clear;
    const m = new THREE.Matrix4().makeBasis(ax, n, az).setPosition(p0.clone().addScaledVector(n, top));
    HULL.at(m, () => {
      if (!s.bare) {
        HULL.box(0, -1.5, 0, hw * 2, 3, hd * 2, P.hull2);
        HULL.box(0, 0.06, 0, hw * 2 - 3, 0.12, hd * 2 - 3, P.plate);
        for (const q of [-1, 1]) {
          HULL.box(0, -0.3, q * (hd - 0.5), hw * 2, 3.6, 1.0, P.warn, HK.mark);
          HULL.box(q * (hw - 0.5), -0.3, 0, 1.0, 3.6, hd * 2, P.warn, HK.mark);
        }
        for (let x = -hw + 6; x <= hw - 6; x += 14)
          for (const q of [-1, 1]) HULL.box(x, 0.5, q * (hd - 1.6), 1.2, 0.5, 0.5, P.lamp, HK.glow);
      }
      const nx = Math.max(1, Math.round(hw / 30)),
        nz = Math.max(1, Math.round(hd / 30)),
        t = clamp(Math.min(hw, hd) * 0.07, 1.4, 5);
      for (let i = -nx; i <= nx; i++)
        for (let j = -nz; j <= nz; j++) {
          if (Math.abs(i) !== nx && Math.abs(j) !== nz) continue;
          const u = (i * (hw - 3)) / nx,
            v = (j * (hd - 3)) / nz,
            drop = top - H(u, v) + 12;
          HULL.box(u, -1.5 - drop / 2, v, t, drop, t, P.metal, HK.metal);
          HULL.box(u, -drop + 9, v, t * 2.4, 2, t * 2.4, P.hull2);
          if (drop > 30) HULL.beam([u, -5, v], [u * 0.6, -Math.min(drop - 6, 44), v * 0.6], t * 0.5, P.metal);
        }
      fn();
    });
    return m;
  };
  /* a frame on the bare ground in a direction (small things: a light on a post) */
  const on = (d, lift) => {
    const p = at(d, new V3()),
      n = d.clone().normalize(),
      t = new V3(0, 1, 0);
    if (Math.abs(n.y) > 0.9) t.set(1, 0, 0);
    const ax = t.cross(n).normalize(),
      az = new V3().crossVectors(ax, n);
    return new THREE.Matrix4().makeBasis(ax, n, az).setPosition(p.addScaledVector(n, lift || 0));
  };
  const mast = (h, lamp) => {
    const T = rough ? [(r() - 0.5) * 6, h, (r() - 0.5) * 6] : [0, h, 0];
    for (const [a, b] of [
      [-7, -5],
      [8, -4],
      [1, 8]
    ])
      HULL.beam([a, 0, b], T, 1.1, P.metal);
    HULL.box(T[0], T[1] + 1.6, T[2], 4.4, 3.2, 3.6, P.hull2);
    HULL.box(T[0] + 2.3, T[1] + 1.6, T[2], 0.2, 2.2, 2.6, P.lamp, HK.glow);
    HULL.beam(T, [T[0] - 2, T[1] + 12, T[2] + 1], 0.3, P.dark);
    if (rough) {
      cable(T, [-(20 + r() * 20), 0.4, 16], 6, 0.3, P.dark);
      cable(T, [18, 0.4, -(14 + r() * 16)], 5, 0.3, P.dark);
    }
    if (lamp) B.lamp(T[0] - 2, T[1] + 12.6, T[2] + 1, P.port, 3.4, [1.9 + r(), 0.1, r()]);
  };
  const stack = (x, z, nl, nw, nh, k0) => {
    for (let i = 0; i < nl; i++)
      for (let j = 0; j < nw; j++)
        for (let h = 0; h < nh; h++)
          if (!rough || (i * 5 + j * 3 + h * 7 + k0) % 9)
            HULL.box(x + i * 13, 2.7 + h * 5.3, z + j * 5.7, 12, 5, 5, box(i + j * 2 + h * 3 + k0));
    for (let i = 0; i <= nl; i++) {
      HULL.box(
        x - 6.5 + i * 13,
        nh * 2.7 + 0.4,
        z + (nw - 1) * 2.85,
        0.6,
        nh * 5.4 + 0.8,
        nw * 5.7 + 0.6,
        P.dark,
        HK.dark
      );
      for (const q of [-1, 1])
        HULL.box(x - 6.5 + i * 13, 0.3, z + (nw - 1) * 2.85 + q * (nw * 2.85 + 0.9), 1.4, 0.5, 1.2, P.metal, HK.metal);
    }
  }; // boxes lashed down: a strap over each row, to pads on the deck
  /* ---- the sites ---- */
  const SITE = {
    habitat: (d, i) =>
      site(d, 130 * ks, 92 * ks, () =>
        HULL.at(HULL.sc(0, 0, 0, ks), () => {
          const n = 5 - i;
          for (let k = 0; k < n; k++) {
            const z = -64 + k * 32,
              x0 = -112 + (k % 2) * 14;
            HULL.at(HULL.m4(0, 16, z), () => {
              HULL.tank(x0, x0 + 122, 12.5, 18, [P.hull, P.plate, P.hull2, P.hull, P.plate][k], HK.paint);
              HULL.ring(x0 + 30 + k * 6, 12.6, 0.8, 18, 4, P.accent, HK.mark);
              for (const x of [x0 + 16, x0 + 61, x0 + 106]) {
                HULL.ring(x, 12.7, 0.5, 18, 5, P.metal, HK.metal);
                HULL.box(x, -9.5, 0, 5, 13, 20, P.hull2);
              }
              for (let j = 0; j < 11; j++)
                HULL.box(x0 + 16 + j * 9, 12.3, (j % 2 ? 1 : -1) * 3, 2.6, 0.6, 1.0, P.lamp, HK.glow);
            });
            if (k < n - 1)
              HULL.at(HULL.m4(x0 + 50 + k * 8, 16, z + 16, 0, Math.PI / 2, 0), () =>
                HULL.cyl(-5, 5, 3, 3, 10, P.metal, HK.metal, 0, 0)
              );
          }
          HULL.at(HULL.m4(92, 0, -44).multiply(up()), () => {
            HULL.cyl(4, 8, 30.3, 30.3, 28, P.glass, HK.glass, 0, 0);
            HULL.lathe(
              [
                [0, 30],
                [11, 28.6],
                [20, 21],
                [26, 10],
                [27.5, 0.01]
              ],
              28,
              P.hull,
              HK.paint
            );
            HULL.ring(11.6, 28.9, 0.8, 28, 4, P.accent, HK.mark);
          });
          HULL.at(HULL.m4(96, 0, 44).multiply(up()), () => {
            HULL.cyl(0, 14, 17, 17, 20, P.hull2, HK.paint);
            HULL.cyl(8, 11, 17.3, 17.3, 20, P.glass, HK.glass, 0, 0);
            HULL.lathe(
              [
                [14, 17],
                [19, 11],
                [21, 0.01]
              ],
              20,
              P.plate,
              HK.paint
            );
          });
          HULL.at(HULL.m4(58, 0, 74), () => mast(70, true));
          HULL.at(HULL.m4(-110, 0, 78), () => mast(46, i === 0));
          B.dishAt(HULL.m4(24, 0, 76).multiply(_big(6)));
          stack(-116, 60, 4, 2, 2, i * 3);
        })
      ),
    reactor: d =>
      site(d, 30 * ks, 30 * ks, () =>
        HULL.at(HULL.sc(0, 0, 0, ks).multiply(up()), () => {
          HULL.truss(0, 70, 11, 11, 6, 0.9, P.metal);
          HULL.cyl(64, 69, 30, 33, 24, P.dark, HK.dark);
          HULL.cyl(69, 124, 15, 15, 20, P.metal, HK.metal);
          for (const x of [78, 96, 114]) HULL.ring(x, 15.3, 0.7, 20, 5, P.dark, HK.dark);
          HULL.lathe(
            [
              [124, 15],
              [131, 10],
              [135, 0.01]
            ],
            20,
            P.metal,
            HK.metal
          );
          for (let k = 0; k < 3; k++)
            HULL.at(HULL.m4(0, 0, 0, (k * TAU) / 3 + 0.3, 0, 0), () => {
              for (let j = 0; j < 4; j++) {
                const a = 18 + j * 31,
                  b = a + 30;
                for (const s of [-1, 1]) {
                  const z = s * 0.2,
                    Qd = [
                      [72, a, z],
                      [121, a, z],
                      [121, b, z],
                      [72, b, z]
                    ];
                  HULL.face(s > 0 ? Qd : [Qd[1], Qd[0], Qd[3], Qd[2]], P.rad, HK.radiator, (j + 0.5) / 4);
                }
                HULL.beam([72, a, 0], [72, b, 0], 0.7, P.metal);
                HULL.beam([121, a, 0], [121, b, 0], 0.7, P.metal);
                HULL.beam([72, b, 0], [121, b, 0], 0.6, P.metal);
                if (rough && (j + k) % 2)
                  HULL.box(
                    84 + r() * 22,
                    a + 8 + r() * 12,
                    0,
                    10 + r() * 10,
                    8 + r() * 7,
                    0.8,
                    k % 2 ? P.plate : P.hull2
                  );
              }
              HULL.beam([74, 14, 0], [66, 136, 0], 0.6, P.dark);
            });
          for (let j = 0; j < 4; j++) HULL.box(78 + j * 11, 15.3, 0, 4, 0.6, 6, hot, HK.glow);
        })
      ),
    boom: d => {
      const L = 290 * ks,
        m = site(d, 30 * ks, 30 * ks, () =>
          HULL.at(up(), () => {
            HULL.truss(0, L, 14 * ks, 14 * ks, 16, 1.0, P.metal);
            HULL.box(L, 0, 0, 9, 17 * ks, 17 * ks, P.hull2);
            for (const x of [L * 0.4, L * 0.78]) {
              HULL.box(x, 0, 24 * ks, 7, 7, 36 * ks, P.hull2);
              HULL.box(x, 0, 24 * ks, 7.2, 1.4, 36.2 * ks, P.warn, HK.mark);
              HULL.box(x, 4, 14, 1.4, 0.6, 1.4, P.lamp, HK.glow);
            }
            for (let x = 14; x < L; x += 22) HULL.box(x, 7.4 * ks, 0, 1.4, 0.6, 1.4, P.lamp, HK.glow);
            if (rough) cable([40, 6, 0], [L * 0.7, -50, -70], 12, 0.4, P.dark);
            B.lamp(L + 6, 0, 0, P.port, 4, [1.4, 0.1, 0.2]);
          })
        );
      const k = o.kids.boom;
      if (k)
        kids.push([
          k,
          m
            .clone()
            .multiply(up())
            .multiply(HULL.m4(clamp(L * 0.6, (KL[k] || 150) / 2 + 20, L), 0, 42 * ks + (KW[k] || 20)))
        ]);
    },
    pad: (d, i) => {
      const m = site(
        d,
        46 * ks,
        46 * ks,
        () =>
          HULL.at(HULL.sc(0, 0, 0, ks), () => {
            HULL.at(up(), () => {
              HULL.cyl(-3, 0, 46, 46, 32, P.hull2, HK.paint);
              HULL.cyl(0, 0.3, 44, 44, 32, P.plate, HK.paint, 0, 2);
            });
            for (let k = 0; k < 24; k++)
              if (!rough || k % 6) {
                const a = (k * TAU) / 24,
                  b = ((k + 1) * TAU) / 24;
                HULL.beam(
                  [Math.cos(a) * 30, 0.4, Math.sin(a) * 30],
                  [Math.cos(b) * 30, 0.4, Math.sin(b) * 30],
                  1.4,
                  P.accent,
                  HK.mark
                );
              }
            HULL.box(0, 0.4, 0, 26, 0.2, 2, P.accent, HK.mark);
            HULL.box(0, 0.4, 0, 2, 0.2, 26, P.accent, HK.mark);
            for (let k = 0; k < 12; k++)
              if (!rough || k !== 4)
                HULL.box(
                  Math.cos((k * TAU) / 12) * 40,
                  0.6,
                  Math.sin((k * TAU) / 12) * 40,
                  1.6,
                  0.7,
                  1.6,
                  P.lamp,
                  HK.glow
                );
            HULL.at(HULL.m4(-34, 0, 22), () => mast(30, false));
            HULL.at(HULL.m4(30, 5, -30), () => {
              HULL.tank(-9, 9, 4.4, 12, P.foilW);
              for (const x of [-5, 5]) HULL.box(x, -3.4, 0, 2, 3.4, 7, P.hull2);
            });
            HULL.box(-30, 3, -28, 12, 6, 9, P.hull2);
            HULL.box(-30, 4, -23.4, 8, 1.4, 0.2, P.lamp, HK.glow);
          }),
        { bare: true, turn: i * 1.3 }
      );
      const k = i === 0 ? o.kids.pad : null;
      if (k) kids.push([k, m.clone().multiply(HULL.m4(0, (KW[k] || 9) + 5, 0))]);
    },
    stores: (d, i) =>
      site(
        d,
        66 * ks,
        44 * ks,
        () =>
          HULL.at(HULL.sc(0, 0, 0, ks), () => {
            stack(-54, -34, 4, 3, 3, i * 5);
            stack(8, -34, 3, 2, 2, i * 5 + 2);
            stack(-54, 18, 3, 2, 3, i * 5 + 4);
            for (let j = 0; j < 8; j++)
              HULL.at(HULL.m4(18 + (j % 4) * 5, 0.2, 14 + Math.floor(j / 4) * 5, 0, 0, Math.PI / 2), () =>
                HULL.tank(0, 9, 2, 10, j % 3 ? P.foilW : P.foil)
              );
            for (const y of [4, 9.4]) {
              for (const z of [11.4, 21.6]) HULL.box(25.5, y, z, 20, 0.3, 0.3, P.warn, HK.mark);
              for (const x of [15.4, 35.6]) HULL.box(x, y, 16.5, 0.3, 0.3, 10.4, P.warn, HK.mark);
            }
            for (const x of [15.4, 35.6])
              for (const z of [11.4, 21.6]) HULL.box(x, 4.8, z, 0.4, 9.6, 0.4, P.warn, HK.mark); // gas in a cage
            HULL.box(50, 4, 30, 16, 8, 12, P.hull2);
            HULL.box(50, 5, 23.9, 10, 2, 0.2, P.lamp, HK.glow);
            addCrane(B, HULL.m4(44, 0, -6), 34, o.seed * 7 + i * 3 + 1, 2.6 + i);
          }),
        { turn: i * 0.9 }
      ),
    guns: (d, i) =>
      site(
        d,
        14,
        14,
        () =>
          HULL.at(HULL.m4(0, 0, 0, rough ? (r() - 0.5) * 0.12 : 0, 0, rough ? (r() - 0.5) * 0.12 : 0), () => {
            HULL.box(0, 2.6, 0, 22, 5.2, 22, P.plate);
            HULL.box(0, 5.4, 0, 18, 0.4, 18, P.hull2);
            for (const [a, b] of [
              [-1, -1],
              [1, 1],
              [1, -1],
              [-1, 1]
            ])
              HULL.beam([a * 13, 0, b * 13], [a * 8, 5, b * 8], 1.2, P.metal);
            B.spot(HULL.m4(0, 5.6, 0), i % 3 === 0 ? 'M' : 'S');
            HULL.box(9, 6.4, 9, 1.6, 1.6, 1.6, P.hull2);
            HULL.box(9.9, 6.4, 9, 0.2, 1.1, 1.1, P.lamp, HK.glow);
          }),
        { clear: 5, turn: i }
      )
  };
  /* places spread evenly over the rock (a spiral on the sphere), the large sites dealt first; none in the quarry or on its rim */
  const N = 44,
    slots = [],
    free = (d, need) => (!qd || d.angleTo(qd) > Q.w * 1.45 + need * 0.5) && slots.every(s => s.angleTo(d) > need);
  const want = [
      ['habitat', 0.62],
      ['boom', 0.44],
      ['reactor', 0.4],
      ['stores', 0.46],
      ['pad', 0.38],
      ['guns', 0.2]
    ],
    order = [...Array(N).keys()];
  {
    const rs = seeded(o.seed * 13 + 5);
    for (let i = N - 1; i > 0; i--) {
      const j = Math.floor(rs() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
  }
  const dirs = order.map(i => {
    const y = 1 - (2 * (i + 0.5)) / N,
      s = Math.sqrt(1 - y * y),
      a = i * 2.39996;
    return new V3(Math.cos(a) * s, y, Math.sin(a) * s);
  });
  if (o.sites.boom) {
    const d = new V3(1, 0.06, 0.04).normalize();
    slots.push(d);
    SITE.boom(d.toArray());
  } // the boom at the rock's long end, the ship clear of everything
  for (const [name, need] of want) {
    if (name === 'boom') continue;
    for (let i = 0, k = 0; i < dirs.length && k < (o.sites[name] || 0); i++) {
      const d = dirs[i];
      if (!free(d, need * (name === 'guns' ? 1 : Math.min(1.2, (400 / RR) * ks)))) continue;
      slots.push(d);
      SITE[name](d.toArray(), k++);
    }
  }
  /* ---- the quarry: lights along its benches and round its rim, drill rigs on its floor, a bridge crane across, the works on its rim ---- */
  if (Q) {
    const t1 = new V3(0, 1, 0);
    if (Math.abs(qd.y) > 0.9) t1.set(1, 0, 0);
    t1.cross(qd).normalize();
    const t2 = new V3().crossVectors(qd, t1),
      w = Q.w,
      pd = (b, ph) =>
        qd
          .clone()
          .multiplyScalar(Math.cos(b))
          .addScaledVector(t1, Math.sin(b) * Math.cos(ph))
          .addScaledVector(t2, Math.sin(b) * Math.sin(ph))
          .normalize();
    for (let s = 0; s < Q.steps; s++) {
      const b = w * (0.3 + (0.7 * (s + 0.55)) / Q.steps),
        n = 10 + s * 5;
      for (let k = 0; k < n; k++)
        HULL.at(on(pd(b, (k * TAU) / n + s * 0.4), 0), () => {
          HULL.box(0, 3, 0, 0.9, 7, 0.9, P.metal, HK.metal);
          HULL.box(0, 6.6, 0, 2.2, 1.0, 2.2, s % 2 ? P.lamp : P.warn, HK.glow);
        });
    } // every bench lit
    const wk = pd(w * 1.42, -0.5);
    for (let k = 0; k < 10; k++)
      if (pd(w * 1.13, (k * TAU) / 10 + 0.31).angleTo(wk) > 0.34 * ks + 0.06)
        site(
          pd(w * 1.13, (k * TAU) / 10 + 0.31).toArray(),
          6,
          6,
          () => {
            HULL.box(0, 16, 0, 1.6, 32, 1.6, P.metal, HK.metal);
            for (const [a, b] of [
              [-5, -4],
              [5, -3],
              [0, 6]
            ])
              HULL.beam([a, 0, b], [0, 22, 0], 0.7, P.metal);
            HULL.box(0, 33, 0, 7, 3.4, 4, P.hull2);
            HULL.box(0, 32.9, -2.1, 5.6, 2.4, 0.2, P.lamp, HK.glow);
            if (k % 3 === 0) B.lamp(0, 36, 0, P.warn, 3, [2.2, 0.12, k / 10]);
          },
          { clear: 3, bare: true }
        );
    for (let k = 0; k < 3; k++)
      site(
        pd(w * 0.14, (k * TAU) / 3 + 0.6).toArray(),
        13,
        13,
        () => {
          for (const [a, b] of [
            [-11, -11],
            [11, -11],
            [11, 11],
            [-11, 11]
          ])
            HULL.beam([a, 0, b], [a * 0.16, 62, b * 0.16], 1.5, P.metal);
          for (const y of [16, 32, 48]) {
            const q = 11 * (1 - y / 74);
            HULL.box(0, y, 0, q * 2, 0.8, q * 2, P.metal, HK.metal);
          }
          HULL.at(up(), () => {
            HULL.cyl(-16, 60, 1.3, 1.3, 10, P.dark, HK.dark);
            HULL.cyl(60, 66, 3.4, 2.6, 12, P.warn, HK.mark);
          });
          HULL.box(-7, 3.4, 6, 9, 6.8, 8, P.hull2);
          HULL.box(-7, 4.6, 10.1, 6, 1.6, 0.2, P.lamp, HK.glow);
          HULL.box(0, 63, 3, 1.4, 1.4, 0.3, hot, HK.glow);
        },
        { clear: 3 }
      );
    /* a bucket-wheel excavator on the lowest bench: its wheel on a boom against the face, the spoil boom over the floor */
    site(
      pd(w * (0.3 + (0.7 * 0.55) / Q.steps), 2.3).toArray(),
      30,
      18,
      () => {
        for (const z of [-11, 11]) {
          HULL.box(0, 2.2, z, 44, 4.4, 7, P.dark, HK.dark);
          HULL.box(0, 4.5, z, 40, 0.3, 6, P.metal, HK.metal);
        }
        HULL.box(0, 12, 0, 32, 12, 18, P.hull2);
        HULL.box(0, 18.6, 0, 26, 1.2, 14, P.warn, HK.mark);
        HULL.box(8, 22.5, 4, 9, 7, 8, P.hull);
        HULL.box(12.6, 23.5, 4, 0.2, 3, 6, P.lamp, HK.glow);
        HULL.beam([10, 18, 0], [62, 30, 0], 5, P.warn, HK.mark);
        HULL.beam([-6, 19, 0], [-58, 14, 0], 4, P.hull2, HK.paint);
        HULL.beam([0, 19, 0], [0, 46, 0], 2.4, P.metal);
        HULL.beam([0, 46, 0], [60, 32, 0], 0.7, P.dark);
        HULL.beam([0, 46, 0], [-56, 16, 0], 0.7, P.dark);
        HULL.box(-24, 22, 0, 14, 6, 10, P.plate);
        HULL.at(HULL.m4(66, 30, 0, 0, Math.PI / 2, 0), () => {
          HULL.ring(0, 14, 2.2, 24, 6, P.metal, HK.metal);
          HULL.cyl(-2, 2, 4, 4, 12, P.dark, HK.dark);
          for (let k = 0; k < 12; k++) {
            const a = (k * TAU) / 12;
            HULL.box(0, Math.cos(a) * 16, Math.sin(a) * 16, 5, 4.4, 4.4, P.hull2);
            HULL.beam([0, 0, 0], [0, Math.cos(a) * 13, Math.sin(a) * 13], 0.8, P.metal);
          }
        });
        for (const x of [-50, -20, 20, 50])
          HULL.box(x, x > 0 ? 27 + (x - 20) * 0.1 : 19, 2.6, 1.2, 1.2, 0.4, P.lamp, HK.glow);
        B.lamp(0, 49, 0, P.warn, 3.4, [1.6, 0.2, 0.3]);
      },
      { clear: 3, bare: true, turn: 1.2 }
    );
    /* the bridge crane: a tower on the rim at either side, a box girder between them over the pit, its trolley and grab */
    const tw = [0, Math.PI].map(ph =>
      site(
        pd(w * 1.16, ph + 1.1).toArray(),
        16,
        16,
        () => {
          HULL.box(0, 15, 0, 14, 30, 14, P.hull2);
          HULL.box(0, 30.6, 0, 18, 1.2, 18, P.plate);
          for (const [a, b] of [
            [-14, -14],
            [14, 14],
            [14, -14],
            [-14, 14]
          ])
            HULL.beam([a, 0, b], [a * 0.4, 24, b * 0.4], 1.6, P.metal);
          HULL.box(0, 20, 7.1, 8, 3, 0.2, P.lamp, HK.glow);
        },
        { clear: 4 }
      )
    );
    const A = new V3(0, 36, 0).applyMatrix4(tw[0]),
      Z = new V3(0, 36, 0).applyMatrix4(tw[1]),
      mid = A.clone().lerp(Z, 0.42),
      dn = qd.clone().negate();
    HULL.beam(A.toArray(), Z.toArray(), 9, P.warn, HK.mark);
    HULL.beam(A.clone().addScaledVector(qd, 7).toArray(), Z.clone().addScaledVector(qd, 7).toArray(), 2.4, P.metal);
    for (let k = 1; k < 12; k++) {
      const p = A.clone().lerp(Z, k / 12);
      HULL.beam(p.toArray(), p.clone().addScaledVector(qd, 7).toArray(), 1.4, P.metal);
      HULL.box(p.x + dn.x * 4.8, p.y + dn.y * 4.8, p.z + dn.z * 4.8, 1.6, 1.6, 1.6, P.lamp, HK.glow);
    }
    HULL.box(mid.x, mid.y, mid.z, 16, 13, 16, P.hull2);
    const hook = mid.clone().addScaledVector(dn, Q.depth * RR * 0.55);
    HULL.beam(mid.toArray(), hook.toArray(), 0.7, P.dark);
    HULL.box(hook.x, hook.y, hook.z, 12, 9, 12, P.warn, HK.mark);
    /* the works on the rim, and the closed conveyor up to it from the floor */
    const wm = site(wk.toArray(), 78 * ks, 50 * ks, () =>
      HULL.at(HULL.sc(0, 0, 0, ks), () => {
        HULL.at(HULL.m4(-44, 17, -22), () => {
          HULL.cyl(-22, 22, 15, 15, 24, P.hull2, HK.paint);
          for (const x of [-16, 0, 16]) HULL.ring(x, 15.3, 1, 24, 6, P.metal, HK.metal);
          for (const x of [-14, 14]) HULL.box(x, -9.5, 0, 6, 15, 26, P.hull2);
          HULL.ring(-22.4, 9, 1.2, 20, 5, P.warn, HK.mark);
        }); // the crusher
        for (const z of [-30, -4])
          HULL.at(HULL.m4(18, 0, z).multiply(up()), () => {
            HULL.tank(2, 58, 11, 18, P.plate, HK.paint);
            HULL.ring(30, 11.2, 0.8, 18, 4, P.accent, HK.mark);
            for (const y of [12, 46]) HULL.ring(y, 11.2, 0.4, 18, 5, P.metal, HK.metal);
          }); // silos
        HULL.at(HULL.m4(-36, 0, 26).multiply(up()), () => {
          HULL.lathe(
            [
              [0, 16],
              [8, 20],
              [26, 20],
              [36, 12],
              [40, 5]
            ],
            24,
            P.hull,
            HK.paint
          );
          for (let k = 0; k < 6; k++)
            HULL.at(HULL.m4(0, 0, 0, (k * TAU) / 6, 0, 0), () => HULL.box(17, 20.2, 0, 10, 0.6, 5, hot, HK.glow));
          HULL.cyl(40, 62, 3, 2.2, 12, P.metal, HK.metal);
        }); // the furnace, its vents
        for (const z of [34, 44])
          for (let j = 0; j < 3; j++) {
            const a = 2 + j * 15,
              b = a + 14;
            for (const s of [-1, 1]) {
              const x = 6 + s * 0.2,
                Qd = [
                  [x, a, z - 4.4],
                  [x, a, z + 4.4],
                  [x, b, z + 4.4],
                  [x, b, z - 4.4]
                ];
              HULL.face(s > 0 ? [Qd[1], Qd[0], Qd[3], Qd[2]] : Qd, P.rad, HK.radiator, (j + 0.5) / 3);
            }
            HULL.box(6, a, z, 0.6, 0.6, 9.4, P.metal, HK.metal);
            HULL.box(6, (a + b) / 2, z - 4.6, 0.6, 14, 0.6, P.metal, HK.metal);
          }
        for (let j = 0; j < 8; j++)
          HULL.at(HULL.m4(40 + (j % 4) * 9, 5.4, 16 + Math.floor(j / 4) * 16), () => {
            HULL.at(HULL.m4(0, 0, 0, 0, Math.PI / 2, 0), () => {
              HULL.tank(-7, 7, 4.2, 12, P.hull, HK.paint);
              HULL.ring(0, 4.3, 0.4, 12, 4, P.accent, HK.mark);
            });
            HULL.box(0, -3.4, 0, 6, 2.6, 10, P.hull2);
            HULL.box(0, 4.4, 0, 0.6, 0.3, 14.6, P.dark, HK.dark);
          }); // sealed pods of what they took, strapped to cradles
        HULL.box(56, 6, -34, 20, 12, 14, P.hull2);
        HULL.box(56, 8, -26.9, 14, 2.4, 0.2, P.lamp, HK.glow);
        HULL.at(HULL.m4(64, 12, -36), () => mast(26, true));
        HULL.beam([-44, 32, -22], [-36, 30, 20], 3, P.metal);
        HULL.beam([-22, 20, -22], [18, 40, -28], 3, P.metal);
      })
    );
    let prev = null;
    for (let k = 0; k <= 9; k++) {
      const u = k / 9,
        d = pd(lerp(w * 0.18, w * 1.1, u), -0.5),
        p = at(d, new V3()).addScaledVector(d, 12 + 10 * u);
      if (k === 9) p.copy(new V3(-66 * ks, 20 * ks, -22 * ks).applyMatrix4(wm));
      if (prev) {
        HULL.beam(prev.toArray(), p.toArray(), 4.2, P.hull2, HK.paint);
        if (k < 9) HULL.beam(p.toArray(), at(d, new V3()).addScaledVector(d, -4).toArray(), 1.2, P.metal);
      }
      prev = p;
    }
  }
  const S = setEnd(B, o.heat);
  const seg = Q && !CFG.low ? 320 : 256,
    rk = new THREE.Mesh(rockGeo(f, seg, seg / 2), rockMaterial(0, true));
  rk.scale.setScalar(RR);
  rk.castShadow = rk.receiveShadow = true;
  rk.name = 'rock';
  S.group.add(rk);
  S.tris += seg * seg;
  for (const k of kids) moorKid(S, k[0], k[1]);
  S.R = Math.max(S.R, RR * 1.3);
  S.plan = o;
  S.sites = slots.length;
  S.quarry = !!Q;
  S.defence = S.mounts.length;
  S.rock = { f, RR };
  return S;
}
