'use strict';
/* ===== The built things that stand at a place: stations (js/sets.js puts them there; the rocks with something built on them
   are js/bases.js) =====
   Written with the ships' kit (js/hull.js, js/ships.js) and returned as a ship is (shipBegin … shipEnd): `group`, `tick`,
   `dispose`, their own turrets, dishes and lamps. A station has no drive. What it adds to a ship: other hulls moored to
   it (`moorKid`: real ships, built by their own builders and ticked with it), a rock in its grip. Its axis is +X.
   The showroom shows them (`?s=yard`, `&seed=3`). Like the ships they are our own: nobody's station from a film or a game.
   First the parts (a wheel, a wing, a trunk, a tower, tanks, the reactor, a dock), then the modules made of them and the
   assembler, then the plans. */

/* a habitat wheel turning about the axis at x: R out, N segments, wid wide, th thick, on a hub hr round the trunk; a turn in
   `period` s (ω²R: 88 m and 30 s give 0.39 g on the rim, and none anywhere else aboard) */
function habWheel(B, x, R, N, wid, hr, period, seed, th) {
  const P = B.P;
  th = th || 6;
  B.dyn.push({
    make() {
      HULL.open(seed);
      const seg = 2 * (R + th / 2) * Math.tan(Math.PI / N) + 0.05,
        h = wid / 2,
        sp = Math.max(1, Math.round(N / (R > 150 ? 6 : 4))),
        k = th / 6,
        rows = Math.max(2, Math.round(th / 3));
      for (let j = 0; j < N; j++)
        HULL.at(HULL.m4(0, 0, 0, (j * TAU) / N, 0, 0), () => {
          HULL.box(0, R, 0, wid, th, seg, P.hull);
          HULL.box(0, R + th / 2 + 0.05, 0, 3.2 * k, 0.1, seg, P.accent, HK.mark);
          if (j % 2) HULL.box(wid * 0.28, R + th / 2 + 0.1, 0, wid * 0.24, 0.2, seg * 0.7, P.plate);
          for (const f of [-1, 1])
            for (let r = 0; r < rows; r++)
              HULL.box(f * (h + 0.03), R - th / 2 + ((r + 0.5) * th) / rows, 0, 0.06, 0.5, seg * 0.5, P.lamp, HK.glow); // the decks' windows on the wheel's faces
          if (j % sp === 0) {
            HULL.box(0, (R - th / 2 + hr) / 2, 0, 6 * k, R - th / 2 - hr, 6 * k, P.hull2);
            HULL.box(0, hr + 12 * k, 3.2 * k, 2.2 * k, 3 * k, 0.5, P.dark, HK.dark);
            for (const f of [-1, 1])
              HULL.beam([f * h * 0.7, R - th / 2, 0], [f * 3 * k, hr + 4, 0], 1.2 * k, P.hull2, HK.paint);
          } // spokes, a lift on each
        });
      HULL.cyl(-h * 0.85, h * 0.85, hr, hr, 32, P.metal, HK.metal, 0, 0);
      for (const f of [-1, 1]) HULL.ring(f * h * 0.85, hr + 0.2, 0.5 * k, 32, 6, P.dark, HK.dark);
      const m = HULL.mesh(B.mat);
      m.position.x = x;
      return m;
    },
    tick(node, dt) {
      node.rotation.x += (dt * TAU) / period;
    }
  });
}
/* a wing of solar panels on a boom (in a frame: +Y out along the boom, x across it): n sections, glass on one face, foil on its back */
function solarWing(P, len, wid, n, back) {
  // back: the glass on the frame's −z face (so the wings of both sides face one way)
  const bt = Math.max(2, len / 130);
  HULL.box(0, len / 2, 0, bt, len, bt, P.metal, HK.metal);
  HULL.box(0, 3, 0, bt * 2.5, 6, bt * 2.5, P.hull2);
  const L = (len - 10) / n,
    h = wid / 2,
    glass = P.solar || 0x0b1a3c,
    g = bt * 0.7;
  for (let j = 0; j < n; j++) {
    const a = 10 + j * L + 0.7,
      b = 10 + (j + 1) * L - 0.7;
    for (const s of [-1, 1])
      for (const u of [-1, 1]) {
        const x0 = u < 0 ? -h : g,
          x1 = u < 0 ? -g : h,
          z = s * 0.16,
          Q = [
            [x0, a, z],
            [x1, a, z],
            [x1, b, z],
            [x0, b, z]
          ],
          top = back ? s < 0 : s > 0;
        HULL.face(s > 0 ? Q : [Q[1], Q[0], Q[3], Q[2]], top ? glass : P.foil, top ? HK.glass : HK.foil);
      }
    for (const y of [a, b]) HULL.box(0, y, 0, wid, 0.5, 0.5, P.metal, HK.metal);
    for (const x of [-h, h]) HULL.box(x, (a + b) / 2, 0, 0.4, b - a, 0.4, P.metal, HK.metal);
    for (const x of [-h * 0.5, h * 0.5]) HULL.box(x, (a + b) / 2, 0, 0.18, b - a, 0.36, P.dark, HK.dark);
  }
}
/* a ship of another class moored to what was built: made by her own builder, her middle put by the matrix m, ticked with it */
/* later: a list — the ships moored are put in it to be built one a frame (js/sets.js `at`, slow), not at once */
const MOOR = { later: null };
/* a station of the first wave, a century in the open (stage 30: the raiders' hideout): the hull bleached by the Sun, rust where they welded */
const DERELICT_PAL = Object.assign({}, CAPTURED_PAL, { hull: 0xb8b09f, hull2: 0x8a826f, accent: 0x6e5c44 });
function moorKid(S, key, m, pal) {
  if (MOOR.later) {
    MOOR.later.push(() => moorKid(S, key, m, pal));
    return null;
  }
  const K = buildShip(key, pal),
    h = new THREE.Group();
  K.group.position.set(-K.cx, 0, 0);
  h.add(K.group);
  h.applyMatrix4(m);
  h.userData.kid = K; // (a raft's ships drift apart at its end: js/battle.js finale)
  S.group.add(h);
  S.kids.push(K);
  S.tris += K.tris;
  return K;
}
/* the last of a built thing: its kids ticked and let go with it; `heat` how warm its radiators run (a works' glow, a den's) */
function setEnd(B, heat) {
  const S = shipEnd(B, { lids: false }),
    tick = S.tick,
    dispose = S.dispose;
  S.kids = [];
  S.tick = (dt, st) => {
    tick(dt, { drive: heat || 0, alert: st.alert, T: st.T, aimS: st.aimS, aimL: st.aimL }); // (a stronghold's guns train: plan item 19)
    for (const k of S.kids) k.tick(dt, { drive: 0, alert: false, T: st.T });
  };
  S.dispose = () => {
    for (const k of S.kids) k.dispose();
    dispose();
  };
  return S;
}
const _big = k => new THREE.Matrix4().makeScale(k, k, k);

const PORT_PAL = { hull: 0xd9d4c6, hull2: 0x9c978b, plate: 0xbeb9ab, accent: 0xc46a1e, lamp: 0xffe2b0 }; // a civil port: warm white and orange
const SPACEPORT_PAL = { hull: 0xdedfdb, hull2: 0x8d959b, plate: 0xc5c8c4, accent: 0x2f7f9a, lamp: 0xfff0d2 }; // a spaceport (stage 24): cool white and teal

/* an armoured trunk along x from x0 to x1, r its half-width: bands, strakes, odd plates, lit decks every `win` m, thrusters, guns
   every `gun` m (0: none). Returns the hull, for what sits on its flats */
function stTrunk(B, x0, x1, r, o) {
  o = o || {};
  const P = B.P,
    t = Math.min(18, r * 0.8, (x1 - x0) * 0.2),
    a = x0 + t,
    b = x1 - t,
    L = b - a;
  const C = secCitadel(B, [
    { x: x0, ry: r * 0.6, rz: r * 0.6 },
    { x: a, ry: r, rz: r },
    { x: b, ry: r, rz: r },
    { x: x1, ry: r * 0.6, rz: r * 0.6 }
  ]);
  secBands(B, C, [
    [b - 10, Math.max(2, r * 0.18), P.accent],
    [b - 10 - Math.max(3, r * 0.25), Math.max(0.6, r * 0.05), P.accent],
    [a + 6, Math.max(0.8, r * 0.05), P.warn]
  ]);
  secStrakes(B, C, [[a + 0.3, b - 0.3, 1]]);
  const np = Math.min(130, Math.floor((L - 16) / 6.4));
  if (np > 0) secOddPlates(B, C, a + 8, np, (L - 16) / np);
  const win = o.win == null ? 150 : o.win;
  if (win)
    for (const i of [0, 1, 5, 6])
      for (let x = a + 12 + (i % 2) * win * 0.3; x < b - 40; x += win) secPorts(B, C, [i], x, 9, 2);
  const nr = Math.max(1, Math.round(L / 260)),
    k = Math.max(0.6, Math.min(2.6, r / 14));
  for (let j = 0; j <= nr; j++)
    for (const i of [0, 2, 4, 6])
      C.on(a + 4 + (j * (L - 8)) / nr, i, () => HULL.at(HULL.sc(0, 0, 0, k), () => rcsBlock(P)));
  const gun = o.gun == null ? 120 : o.gun;
  if (gun)
    for (let x = a + 26, j = 0; x < b - 16; x += gun, j++)
      for (const i of j % 2 ? [7, 3] : [0, 4])
        B.spot(HULL.side(C, x + (i % 2) * 9, i).multiply(HULL.m4(0, 0.3, 0)), j % 3 === 2 ? 'M' : 'S');
  return C;
}
/* a command tower on flat i of a trunk at x, k its size: two storeys, a band of glass, a mast, dishes, a light */
function stTower(B, C, x, i, k) {
  const P = B.P;
  C.on(x, i, () =>
    HULL.at(HULL.sc(0, 0, 0, k || 1), () => {
      HULL.box(0, 5, 0, 34, 10, 22, P.hull2);
      HULL.wedge(19.4, 0, 0, 4.8, 10, 3, 22, P.hull2);
      HULL.wedge(-19.4, 0, 0, 4.8, 3, 10, 22, P.hull2);
      HULL.box(0, 13.4, 0, 22, 6.8, 16, P.hull);
      HULL.box(0, 14.4, 0, 22.1, 1.8, 16.1, P.glass, HK.glass);
      HULL.box(0, 16.9, 0, 20, 0.2, 14, P.plate);
      for (const z of [-11.03, 11.03])
        for (let j = 0; j < 8; j++) HULL.box(-14 + j * 4, 6, z, 1.2, 0.5, 0.06, P.lamp, HK.glow);
      HULL.at(HULL.m4(-6, 17, 3, 0, 0, Math.PI / 2), () => HULL.cyl(0, 26, 0.7, 0.25, 8, P.metal, HK.metal));
      B.dishAt(HULL.m4(6, 17, -4).multiply(_big(2.4)));
      B.dishAt(HULL.m4(-12, 10, -8).multiply(_big(1.6)));
      B.lamp(-6, 44, 3, P.port, 3, [1.6, 0.08, 0.1]);
    })
  );
}
/* n tanks round the axis from x0 to x1 (radius r, their middles d out), a hoop round them at each end */
function stTanks(B, x0, x1, r, d, n, ph) {
  secTanks(B, x0, x1, r, d, n, ph || 0, null, k => k % 2 === 0);
  for (const x of [x0 + 4, x1 - 4]) HULL.ring(x, d + r + 0.6, Math.max(0.7, r * 0.06), 40, 6, B.P.metal, HK.metal);
}
/* the after end: the reactor behind its shield (its face at x, k its size), a cap where a ship would carry her drive, a white light */
function stAft(B, x, k) {
  const P = B.P,
    xr = secReactor(B, x, k, true, true);
  HULL.cyl(xr - 1.8 * k, xr, 4.7 * k, 4.7 * k, 20, P.dark, HK.dark);
  HULL.cyl(xr - 8 * k, xr - 1.8 * k, 0.3 * k, 0.7 * k, 8, P.metal, HK.metal);
  B.lamp(xr - 9 * k, 0, 0, P.white, 3, [2.0, 0.07, 0.6]);
  return xr;
}
/* berths along a trunk: at each x a gangway to starboard and to port, a mooring arm 40 m forward of it */
function stBerths(B, C, xs, len) {
  const P = B.P;
  for (const s of [-1, 1])
    for (const x of xs) {
      HULL.at(HULL.side(C, x, s > 0 ? 1 : 5), () => gangway(P, len));
      HULL.at(HULL.side(C, x + 40, s > 0 ? 1 : 5), () => mooringArm(P, len * 0.7));
    }
}
/* a building dock: a neck from xn, then a cage of box girders from x0 to x1, W its half-width — longerons, square frames, braces;
   lights along it, cranes on its rails, arms to hold the hull that lies in it */
function stDock(B, xn, x0, x1, W, seed) {
  const P = B.P,
    t = clamp(W * 0.113, 6, 13),
    nk = W * 0.145,
    L = x1 - x0,
    nf = Math.max(3, Math.round(L / 90) + 1),
    mid = (x0 + x1) / 2,
    fx = k => x0 + 4 + (k * (L - 8)) / (nf - 1);
  HULL.cyl(xn, x0, nk, nk, 20, P.hull2, HK.paint, 0, 0);
  for (const u of [0.25, 0.75]) HULL.ring(xn + (x0 - xn) * u, nk + 0.3, 0.6, 20, 6, P.metal, HK.metal);
  for (const [y, z] of [
    [W, W],
    [W, -W],
    [-W, W],
    [-W, -W]
  ]) {
    HULL.box(mid, y, z, L, t, t, P.hull);
    HULL.box(mid, y + Math.sign(y) * (t / 2 + 0.06), z, L, 0.12, 1.4, P.warn, HK.mark);
    HULL.beam([xn, y * 0.2, z * 0.2], [x0 + 30, y * 0.94, z * 0.94], t * 0.5, P.hull2, HK.paint);
    for (let x = x0 + 14; x < x1; x += 18)
      HULL.box(x, y - Math.sign(y) * (t / 2 + 0.2), z - Math.sign(z) * (t / 2 + 0.2), 1.6, 0.5, 0.5, P.lamp, HK.glow);
  }
  for (let k = 0; k < nf; k++) {
    const x = fx(k);
    for (const s of [-1, 1]) {
      HULL.box(x, s * W, 0, t - 1, t - 1, 2 * W - t, P.hull2);
      HULL.box(x, 0, s * W, t - 1, 2 * W - t, t - 1, P.hull2);
      HULL.box(x, s * (W - t / 2 - 0.1), 0, 2.6, 0.14, 2 * W - 3 * t, P.warn, HK.mark);
    }
    for (const [a, b] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1]
    ]) {
      HULL.beam([x, a * (W - 3), b * W * 0.58], [x, a * W * 0.58, b * (W - 3)], t * 0.32, P.metal);
      if (k === 0 || k === nf - 1)
        B.lamp(x, a * (W + 5), b * (W + 5), P.white, 2.2, [2.4, 0.06, k * 0.2 + (a + b) * 0.07 + 0.2]);
    }
  }
  for (let k = 0; k < nf - 1; k++)
    for (const s of [-1, 1]) {
      HULL.beam([fx(k), s * W, W], [fx(k + 1), s * W, -W], t * 0.23, P.metal);
      HULL.beam([fx(k), W, s * W], [fx(k + 1), -W, s * W], t * 0.23, P.metal);
    }
  HULL.at(HULL.m4(mid, W + t / 2, W - 1), () => {
    addCrane(B, HULL.m4(-L * 0.3, 0, 0), W * 0.7, seed, 2.2);
    addCrane(B, HULL.m4(L * 0.11, 0, 0), W * 0.7, seed + 2, 1.2);
  });
  HULL.at(HULL.m4(mid, -W - t / 2, -W + 1, Math.PI, 0, 0), () =>
    addCrane(B, HULL.m4(-L * 0.06, 0, 0), W * 0.7, seed + 4, 0.4)
  );
  for (const x of [x0 + L * 0.33, x0 + L * 0.6])
    for (const [y, z] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ]) {
      HULL.beam([x, y * (W - t / 2), z * (W - t / 2)], [x, y * W * 0.27, z * W * 0.27], t * 0.37, P.warn, HK.mark);
      HULL.box(x, y * W * 0.26, z * W * 0.26, 6, y ? 2 : 6, z ? 2 : 6, P.dark, HK.dark);
    }
}

/* ===== A station is put together from modules (the user, 2026-12-14: "is there any variety among the stations? if not,
   cut them into modules and build from those" — there was none: each was one drawing) =====
   `buildStation(recipe)` lays the recipe's modules end to end along +X, each a segment of the trunk with what it
   carries; `stationPlan(type, seed)` writes the recipe — which modules, how many, how large, in what order — from a
   seeded stream, inside what the type must have (a yard always has a dock; anything with a crew has a defence module).
   **The same type at another place is another station** (`?s=yard&seed=3` in the showroom; VARIANT walks the seeds).
   Three styles of trunk: `armour` (Earth's, the civil port's: an eight-sided plated hull), `smooth` (the Consortium's:
   round, white, ringed), `slab` (the Covenant's: six-sided bronze, its modules their own).
   Every module: `len(c, o)` how much of the axis it takes, `make(c, x, o, L)` writes it from x; `def`: a defence module.
   c: { B, P, r (the trunk's half-width: the station's gauge), style, F (which flat is top / starboard / bottom / port),
   trunk(x0, x1, o), kids (ships to moor), rocks, seed, n (the module's number) }. */
const KW = {
  corvette: 12,
  frigate: 15,
  destroyer: 20,
  cruiser: 30,
  battleship: 38,
  tanker: 26,
  freighter: 22,
  lighter: 20,
  guardship: 17,
  monitor: 32,
  hulk: 22,
  cutter: 10,
  warden: 26,
  scout: 8,
  tender: 20,
  skiff: 9
}; // a moored ship's half-beam, her length
const KL = {
  corvette: 91,
  frigate: 152,
  destroyer: 225,
  cruiser: 353,
  battleship: 463,
  tanker: 200,
  freighter: 254,
  lighter: 146,
  guardship: 116,
  monitor: 269,
  hulk: 200,
  cutter: 72,
  warden: 197,
  scout: 49,
  tender: 189,
  skiff: 45
};
/* the Consortium's trunk: round (24 flats), white, a band at each end, hoops along it, four lines, lamps; guns on its diagonals */
function smTrunk(B, x0, x1, r, o, F) {
  o = o || {};
  const P = B.P,
    t = Math.min(12, r * 0.8, (x1 - x0) * 0.2),
    a = x0 + t,
    b = x1 - t,
    L = b - a;
  const C = secCitadel(
    B,
    [
      { x: x0, ry: r * 0.6, rz: r * 0.6 },
      { x: a, ry: r, rz: r },
      { x: b, ry: r, rz: r },
      { x: x1, ry: r * 0.6, rz: r * 0.6 }
    ],
    24
  );
  for (const x of [a + 3, b - 3]) HULL.ring(x, r + 0.2, 0.9, 36, 6, P.accent, HK.mark);
  for (let x = a + 14; x < b - 8; x += 24) HULL.ring(x, r + 0.1, 0.3, 36, 5, P.metal, HK.metal);
  for (let k = 0; k < 4; k++)
    HULL.at(HULL.m4(0, 0, 0, (k * TAU) / 4 + 0.4, 0, 0), () => {
      HULL.at(HULL.m4(0, r + 1.2, 0), () => HULL.cyl(a + 2, b - 2, 1.1, 1.1, 10, P.metal, HK.metal, 0, 0));
      for (let x = a + 10; x < b - 6; x += 30) HULL.box(x, r + 0.06, 2.6, 0.9, 0.12, 0.34, P.lamp, HK.glow);
    });
  if (o.win)
    for (const i of [F.top - 1, 0, F.star - 2, F.port + 2])
      for (let x = a + 8; x < b - 30; x += o.win) secPorts(B, C, [i], x, 7, 1);
  for (const x of [a + 3, b - 3]) for (const i of F.diag) C.on(x, i, () => rcsBlock(P));
  if (o.gun)
    for (let x = a + 20, j = 0; x < b - 12; x += o.gun, j++)
      for (const i of j % 2 ? [F.top, F.bot] : [F.star, F.port])
        C.on(x, i, () => {
          HULL.box(0, 0.6, 0, 6, 1.2, 6, P.hull2);
          B.spot(HULL.m4(0, 1.3, 0));
        });
  return C;
}
/* a fuelling boom out of a hull's side (in a frame on it, +Y out): a box arm, its hose reel, the probe at its end */
function fuelBoom(c, s) {
  const P = c.P,
    B = c.B,
    k = clamp(c.r / 11, 0.8, 2.4),
    len = 66 * k;
  HULL.box(0, 2, 0, 7 * k, 4, 7 * k, P.hull2);
  HULL.box(0, 4 + len / 2, 0, 2.6 * k, len, 2.6 * k, P.warn, HK.mark);
  for (let y = 10; y < len; y += 9 * k) HULL.box(0, y, 0, 2.7 * k, 1.2, 2.7 * k, P.dark, HK.dark);
  HULL.at(HULL.m4(0, 4 + len, 0, 0, 0, Math.PI / 2), () => {
    HULL.cyl(0, 4 * k, 1.8 * k, 1.4 * k, 12, P.metal, HK.metal);
    HULL.cyl(4 * k, 9 * k, 0.7 * k, 0.5 * k, 8, P.dark, HK.dark);
  });
  HULL.at(HULL.m4(3.6 * k, 20 * k, 0, Math.PI / 2, 0, 0), () =>
    HULL.cyl(-1.6 * k, 1.6 * k, 2.6 * k, 2.6 * k, 14, P.metal, HK.metal)
  );
  HULL.box(0, 5 + len, 2 * k, 0.5, 0.5, 0.5, P.lamp, HK.glow);
  B.lamp(0, 14 * k + len, 0, P.warn, 2.2, [1.8, 0.08, s * 0.2 + 0.3]);
}
/* the Covenant's parts are written for a keep 100 × 156 m through (ry 50, rz 78) and made larger or smaller whole (c.k) */
const slabAt = (c, x, fn) => HULL.at(HULL.sc(x, 0, 0, c.k), fn),
  SLAB = [50, 78];
const slabHull = (B, S) =>
  secCitadel(
    B,
    S.map(s => ({ x: s[0], ry: s[1] == null ? SLAB[0] : s[1], rz: s[2] == null ? SLAB[1] : s[2] })),
    6
  );
/* a boom with the zone's red lights, from a to tip (local) */
function zoneBoom(c, a, tip) {
  const P = c.P,
    B = c.B;
  HULL.beam(a, tip, 2.2, P.metal);
  HULL.beam(
    [a[0] * 0.6, a[1] * 1.3, a[2] * 1.3],
    [lerp(a[0], tip[0], 0.5), lerp(a[1], tip[1], 0.5), lerp(a[2], tip[2], 0.5)],
    1.4,
    P.metal
  );
  HULL.box(tip[0], tip[1], tip[2], 5, 5, 5, P.dark, HK.dark);
  B.lamp(tip[0], tip[1] + Math.sign(tip[1]) * 4, tip[2], P.port, 7 * Math.sqrt(c.k), [2.8, 0.14, 0]);
  for (const u of [0.35, 0.68])
    B.lamp(lerp(a[0], tip[0], u), lerp(a[1], tip[1], u), lerp(a[2], tip[2], u), P.port, 2.4 * Math.sqrt(c.k), [
      2.8,
      0.1,
      u
    ]);
}

const MOD = {
  /* the after end: the reactor behind its shield */
  aft: {
    len: c => (28 * c.r) / 13,
    make(c, x, o, L) {
      stAft(c.B, x + L, c.r / 13);
    }
  },
  /* banks of tanks round a slim spine, the mains along it */
  tanks: {
    len: (c, o) => {
      const rt = o.rt || c.r * 0.5;
      return (o.banks || 1) * (rt * 6.4 + 8) + 8;
    },
    make(c, x, o, L) {
      const { B, P, r } = c,
        rt = o.rt || r * 0.5,
        n = o.n || 6,
        nb = o.banks || 1,
        bl = rt * 6.4,
        rs = r * 0.42,
        d = rs + rt + 2.6;
      HULL.cyl(x, x + 4, r * 0.62, rs, 20, P.hull2, HK.paint, 0, 0);
      HULL.cyl(x + 4, x + L - 4, rs, rs, 20, P.hull2, HK.paint, 0, 0);
      HULL.cyl(x + L - 4, x + L, rs, r * 0.62, 20, P.hull2, HK.paint, 0, 0);
      for (let xx = x + 8; xx < x + L - 4; xx += 22) HULL.ring(xx, rs + 0.2, 0.4, 20, 5, P.metal, HK.metal);
      for (let k = 0; k < 4; k++)
        HULL.at(HULL.m4(0, 0, 0, (k * TAU) / 4 + 0.3, 0, 0), () =>
          HULL.at(HULL.m4(0, rs + 0.9, 0), () => {
            HULL.cyl(x + 4, x + L - 4, 0.6, 0.6, 8, P.metal, HK.metal, 0, 0);
            for (let xx = x + 12; xx < x + L - 8; xx += 40) HULL.box(xx, -0.2, 0, 1.6, 1.4, 2.2, P.dark, HK.dark);
          })
        );
      for (let j = 0; j < nb; j++) {
        const x0 = x + 8 + j * (bl + 8);
        stTanks(B, x0, x0 + bl, rt, d, n, j * 0.52);
        HULL.ring(x0 + bl / 2, d + rt + 0.4, 0.5, 40, 4, P.accent, HK.mark);
      }
    }
  },
  /* a plain length of trunk, nothing on it: where a stronghold's raiders bolt their own fittings (`P.jury`: buildStation lays `capture` on it —
     on nothing else, so nothing of theirs runs through what the station carries: the review, 2026-12-16) */
  junk: {
    len: c => Math.max(56, c.r * 3.6),
    make(c, x, o, L) {
      c.trunk(x, x + L, { win: 0, gun: 0 });
    }
  },
  /* the radiators */
  power: {
    len: c => c.r * 2.6 + 30,
    make(c, x, o, L) {
      const { B, P, r } = c,
        n = o.n || 4,
        span = o.span || r * 5.5;
      c.trunk(x, x + L, { win: 0, gun: 0 });
      secRadiators(
        B,
        x + 7,
        x + L - 7,
        r + 4,
        r + 4 + span,
        Math.max(2, Math.round(span / 26)),
        n,
        n === 4 ? Math.PI / 4 : 0,
        null,
        r
      );
      for (const xx of [x + 9, x + L - 9]) HULL.ring(xx, r + 1.2, 1, 32, 6, P.metal, HK.metal);
    }
  },
  /* decks to live and work on; `tower`: the command tower on its back (its size) */
  /* the flagship's pier (the user, 2026-12-14: "a dock module of its own for her — where there is one, the flagship docks too"): a plain length of trunk;
     the pier itself is built on it when the rest stands (`stPier`: it must reach past everything the station has) */
  /* a module not yet built (an outpost going up, stage 21): a cage of girders the length the module will have — the welders work on it (js/sets.js) */
  frame: {
    len: (c, o) => MOD[o.of[0]].len(c, o.of[1] || {}),
    make(c, x, o, L) {
      const w = c.r * 2.3;
      HULL.truss(x + 1, x + L - 1, w, w, Math.max(2, Math.round(L / 18)), Math.max(0.45, c.r * 0.06), c.P.metal);
      (c.frames = c.frames || []).push([x, L]);
    }
  },
  pier: {
    len: c => Math.max(96, c.r * 4),
    make(c, x, o, L) {
      c.trunk(x, x + L, { win: 30, gun: 0 });
    }
  },
  hab: {
    len: (c, o) => o.len || c.r * 6,
    make(c, x, o, L) {
      const { B, P, r, F } = c,
        C = c.trunk(x, x + L, { win: o.win || Math.max(40, r * 5), gun: o.gun == null ? Math.max(70, r * 6) : o.gun });
      if (o.tower) stTower(B, C, x + L * 0.5, F.top, o.tower);
      if (L > 60) {
        C.on(x + L * 0.3, F.bot, () => HULL.at(HULL.sc(0, 0, 0, Math.max(1, r / 12)), () => gondola(P)));
        secHatches(B, C, [F.star, F.port], x + L * 0.76, x + L * 0.68);
      }
      if (c.style === 'armour' && r >= 18 && L > 90)
        C.on(x + L * 0.72, F.bot, () => bigDoor(P, Math.min(44, r * 1.2), C.w(x + L * 0.72, F.bot) * 0.72));
    }
  },
  /* a habitat wheel (pair: two, turning against each other) */
  wheel: {
    len: (c, o) => {
      const w = clamp(c.r, 12, 34),
        g = c.r * 0.7 + 8;
      return o.pair ? 2 * w + 2 * g + c.r * 0.7 + 38 : w + 2 * g;
    },
    make(c, x, o, L) {
      const { B, P, r } = c,
        R = o.R || r * 4,
        w = clamp(r, 12, 34),
        th = clamp(R / 19, 6, 12),
        N = clamp(Math.round(R * 0.41), 20, 72),
        T = TAU * Math.sqrt(R / 4);
      c.trunk(x, x + L, { win: 0, gun: 0 });
      const off = w / 2 + r * 0.35 + 19,
        xs = o.pair ? [x + L / 2 - off, x + L / 2 + off] : [x + L / 2];
      xs.forEach((xc, i) => {
        for (const f of [-w / 2 - 1, w / 2 + 1]) HULL.ring(xc + f, r + 0.6, 1, 32, 6, P.metal, HK.metal);
        habWheel(B, xc, R, N, w, r * 1.12, i ? -T : T, c.seed * 10 + c.n * 2 + i, th);
      });
    }
  },
  /* **a cluster of modules** (the user, 2026-12-18: the small stations all alike): nodes on the axis, cans of decks out from each to the
     sides — a cross, a T, a star; `arms`: per node, each arm's length (0: none), `rm` their radius */
  cluster: {
    len: (c, o) => (o.arms || [[1]]).length * Math.max(48, c.r * 4.6) + 12,
    make(c, x, o, L) {
      const { P, r } = c,
        arms = o.arms || [[r * 4, r * 4, r * 4, r * 4]],
        sp = (L - 12) / arms.length,
        rn = r * 1.3,
        rm = o.rm || r * 0.78;
      c.trunk(x, x + L, { win: 0, gun: 0 });
      arms.forEach((A, i) => {
        const xc = x + 6 + sp * (i + 0.5),
          tw = (o.tw || 0) + (i * Math.PI) / 4;
        HULL.cyl(xc - rn * 1.15, xc + rn * 1.15, rn, rn, 24, P.hull, HK.paint, 0, 3); // the node
        for (const f of [-1, 1]) HULL.ring(xc + f * rn * 1.15, rn + 0.2, 0.6, 24, 5, P.accent, HK.mark);
        A.forEach((len, j) => {
          if (!len) return;
          HULL.at(HULL.m4(xc, 0, 0, tw + (j * TAU) / A.length, 0, Math.PI / 2), () => {
            const y0 = rn * 0.8,
              y1 = y0 + len;
            HULL.cyl(y0, y0 + 3, rm * 0.55, rm * 0.55, 16, P.metal, HK.metal); // its neck
            HULL.cyl(y0 + 3, y1 - rm * 0.5, rm, rm, 20, P.hull, HK.paint, 0, 0);
            HULL.cyl(y1 - rm * 0.5, y1, rm, rm * 0.62, 20, P.hull2, HK.paint, 0, 2);
            HULL.cyl(y1, y1 + 2.4, rm * 0.36, rm * 0.36, 12, P.metal, HK.metal); // a port at its end
            for (let yy = y0 + 10; yy < y1 - 6; yy += 14) HULL.ring(yy, rm + 0.2, 0.45, 20, 4, P.metal, HK.metal);
            HULL.box((y0 + y1) / 2, 0, rm + 0.05, len * 0.62, rm * 0.5, 0.2, P.plate);
            for (let yy = y0 + 8; yy < y1 - 8; yy += 3.2)
              for (const f of [-1, 1]) HULL.box(yy, f * rm * 0.42, rm * 0.92, 1.2, 0.6, 0.3, P.lamp, HK.glow); // its windows
            HULL.box((y0 + y1) / 2, rm + 0.2, 0, len * 0.7, 0.35, 1.6, P.accent, HK.mark);
          });
        });
      });
    }
  },
  /* solar wings, a pair or more */
  solar: {
    len: (c, o) => (o.pairs || 1) * (clamp(c.r * 2.9, 22, 120) + 10) + 2 * Math.min(18, c.r * 0.8),
    make(c, x, o, L) {
      const { P, r, F } = c,
        ww = clamp(r * 2.9, 22, 120),
        len = o.len || r * 11,
        n = Math.max(3, Math.round(len / 45) + 1),
        C = c.trunk(x, x + L, { win: 0, gun: 0 }),
        t = Math.min(18, r * 0.8);
      for (let i = 0; i < (o.pairs || 1); i++)
        for (const s of [-1, 1])
          HULL.at(HULL.side(C, x + t + ww / 2 + 5 + i * (ww + 10), s > 0 ? F.star : F.port), () =>
            solarWing(P, len, ww, n, s > 0)
          );
    }
  },
  /* berths: a gangway each side, a mooring arm (boom: a fuelling boom) beside it; `kids`: the ships that lie at them */
  berths: {
    len: (c, o) => (o.n || 2) * Math.max(64, c.r * 4.2) + 30,
    make(c, x, o, L) {
      const { B, P, r, F } = c,
        n = o.n || 2,
        sp = Math.max(64, r * 4.2),
        gl = clamp(r * 1.35, 16, 46),
        C = c.trunk(x, x + L, { gun: 0, win: sp }),
        kids = o.kids || [];
      for (let i = 0; i < n; i++) {
        const xg = x + 15 + sp * (i + 0.35);
        for (const s of [-1, 1]) {
          HULL.at(HULL.side(C, xg, s > 0 ? F.star : F.port), () => gangway(P, gl));
          HULL.at(HULL.side(C, Math.min(xg + sp * 0.42, x + L - 14), s > 0 ? F.star : F.port), () =>
            o.boom ? fuelBoom(c, s) : mooringArm(P, gl * 0.7)
          );
        }
        const k = kids[i];
        if (k) {
          const h = (KL[k] || 150) / 2 + 4,
            xk = clamp(xg, x + h, Math.max(x + h, x + L - h));
          c.kids.push([k, HULL.m4(xk, 0, (i % 2 ? -1 : 1) * (r + 3.2 + gl + 5 + (KW[k] || 16))), o.kidPal]);
        }
      }
    }
  },
  /* DEFENCE — a gun battery: an armoured drum thicker than the trunk, a great turret on a plinth to each side, above and below
     (L on a large station, M on a small one), lesser guns and missile cells on its shoulders between them */
  battery: {
    def: 1,
    len: c => Math.max(46, c.r * 3.2 + 10),
    make(c, x, o, L) {
      const { B, P, r } = c,
        R1 = Math.max(r + 7, r * 1.45),
        big = o.big || (r >= 18 ? 'L' : 'M'),
        xm = x + L / 2,
        bk = clamp(r / 24, 0.8, 2.2);
      const K = secCitadel(B, [
        { x, ry: r * 0.62, rz: r * 0.62 },
        { x: x + 5, ry: R1, rz: R1 },
        { x: x + L - 5, ry: R1, rz: R1 },
        { x: x + L, ry: r * 0.62, rz: r * 0.62 }
      ]);
      secBands(B, K, [
        [x + 9, 2, P.warn],
        [x + L - 9, 2, P.warn],
        [xm, 1.2, P.accent]
      ]);
      secStrakes(B, K, [[x + 5.3, x + L - 5.3, 1]]);
      [7, 1, 3, 5].forEach((i, q) => {
        secBelt(B, K, [i], xm, L - 26);
        K.on(xm, i, () => {
          const w = Math.min(K.w(xm, i) * 0.8, L * 0.5),
            h = Math.max(2, r * 0.16);
          HULL.box(0, h / 2, 0, w, h, w, P.hull2);
          HULL.wedge(w * 0.62, 0, 0, w * 0.24, h, 0.3, w, P.hull2);
          HULL.wedge(-w * 0.62, 0, 0, w * 0.24, 0.3, h, w, P.hull2);
          HULL.box(0, h + 0.1, 0, w * 0.88, 0.2, w * 0.88, P.plate);
          if (big === 'L') B.spot(HULL.m4(0, h + 0.2, 0), 'L', (q + c.n) % 2 ? 'siege' : 'heavy', bk);
          else B.spot(HULL.m4(0, h + 0.2, 0), 'M', q % 2 ? 'launcher' : 'gun');
        });
      });
      for (const i of [0, 2, 4, 6]) {
        for (const xx of [x + L * 0.28, x + L * 0.72])
          K.on(xx, i, () => B.spot(HULL.m4(0, 0.3, 0), big === 'L' && xx < xm ? 'M' : 'S'));
        K.on(xm, i, () => {
          for (let j = -1; j <= 1; j++) HULL.at(HULL.m4(j * 4.4, 0, 0), () => hatch(P, 3.6, 2.6));
        });
      }
      B.dishAt(HULL.side(K, x + 8, 0).multiply(_big(Math.max(1, r / 16))));
      for (const i of [0, 2, 4, 6])
        K.on(x + L - 8, i, () => HULL.at(HULL.sc(0, 0, 0, Math.max(0.8, r / 16)), () => rcsBlock(P)));
      for (const i of [1, 5])
        for (const xx of [x + 12, x + L - 12]) K.on(xx, i, () => HULL.box(0, 0.4, 0, 2.4, 0.8, 1.6, P.lamp, HK.glow));
    }
  },
  /* DEFENCE — a missile battery: a drum of cells, hatch by hatch, point defence at its ends */
  cells: {
    def: 1,
    len: c => Math.max(40, c.r * 2.6 + 12),
    make(c, x, o, L) {
      const { B, P, r } = c,
        R1 = Math.max(r + 5, r * 1.32),
        K = secCitadel(B, [
          { x, ry: r * 0.62, rz: r * 0.62 },
          { x: x + 5, ry: R1, rz: R1 },
          { x: x + L - 5, ry: R1, rz: R1 },
          { x: x + L, ry: r * 0.62, rz: r * 0.62 }
        ]);
      secBands(B, K, [
        [x + 8.4, 1.6, P.warn],
        [x + L - 8.4, 1.6, P.warn]
      ]);
      secStrakes(B, K, [[x + 5.3, x + L - 5.3, 1]]);
      const n = Math.max(2, Math.floor((L - 26) / 4.4)),
        rows = Math.max(1, Math.floor(K.w(x + L / 2, 0) / 3.6));
      secCells(B, K, [0, 1, 2, 3, 4, 5, 6, 7], x + L / 2 - (n - 1) * 2.2, n, rows, 4.4);
      for (const i of [7, 1, 3, 5]) {
        K.on(x + 9, i, () => B.spot(HULL.m4(0, 0.3, 0)));
        K.on(x + L - 9, i, () => B.spot(HULL.m4(0, 0.3, 0), r >= 18 ? 'M' : 'S', r >= 18 ? 'launcher' : 'rack'));
      }
      B.dishAt(HULL.side(K, x + 8, 0).multiply(_big(Math.max(1, r / 16))));
    }
  },
  /* a building dock at the forward end; `kid`: the hull in it */
  dock: {
    len: (c, o) => (o.len || 360) + (o.W || 62) * 0.6,
    make(c, x, o, L) {
      const W = o.W || 62,
        nk = W * 0.6;
      stDock(c.B, x, x + nk, x + L, W, c.seed * 100 + 5);
      if (o.kid) c.kids.push([o.kid, HULL.m4(x + nk + (L - nk) / 2, 0, 0)]);
    }
  },
  /* two building docks side by side on a yoke */
  docks2: {
    len: (c, o) => (o.len || 520) + (o.W || 100) * 0.8,
    make(c, x, o, L) {
      const { B, P } = c,
        W = o.W || 100,
        nk = W * 0.8,
        dz = W * 1.52,
        kids = o.kids || [];
      HULL.box(x + 14, 0, 0, 34, W * 0.3, dz * 2 + W * 0.3, P.hull2);
      HULL.box(x + 14, W * 0.15 + 0.1, 0, 26, 0.2, dz * 2, P.plate);
      for (const s of [-1, 1])
        HULL.beam([x - 40, 0, s * c.r * 0.8], [x + 6, 0, s * dz * 0.92], W * 0.09, P.hull2, HK.paint);
      [1, -1].forEach((s, i) => {
        HULL.at(HULL.m4(0, 0, s * dz), () => stDock(B, x + 14, x + nk, x + L, W, c.seed * 100 + 20 + i * 8));
        if (kids[i]) c.kids.push([kids[i], HULL.m4(x + nk + (L - nk) / 2, 0, s * dz)]);
      });
    }
  },
  /* a spire of berths at the forward end: collars of six gangways; `kids`: a ship at each collar */
  spire: {
    len: (c, o) => 50 + (o.collars || 3) * 80 + 40,
    make(c, x, o, L) {
      const { B, P, r } = c,
        rs = r * 0.5,
        gl = r * 2.4,
        kids = o.kids || [];
      HULL.cyl(x, x + 4, r * 0.62, rs, 20, P.hull2, HK.paint, 0, 0);
      HULL.cyl(x + 4, x + L - 20, rs, rs, 20, P.hull2, HK.paint, 0, 2);
      HULL.cyl(x + L - 20, x + L, 1.2, 0.4, 8, P.metal, HK.metal);
      B.lamp(x + L + 1, 0, 0, P.white, 3, [2.2, 0.07, 0.4]);
      for (let j = 0; j < (o.collars || 3); j++) {
        const xc = x + 50 + j * 80;
        HULL.ring(xc, rs + 1, 1.6, 24, 6, P.metal, HK.metal);
        for (let k = 0; k < 6; k++)
          HULL.at(HULL.m4(xc, 0, 0, (k * TAU) / 6, 0, 0), () => HULL.at(HULL.m4(0, rs - 1, 0), () => gangway(P, gl)));
        if (kids[j])
          c.kids.push([
            kids[j],
            HULL.m4(xc + (j ? 0 : 30), 0, 0, (((j * 2) % 6) * TAU) / 6, 0, 0).multiply(
              HULL.m4(0, rs + 2.2 + gl + 5 + (KW[kids[j]] || 20), 0)
            ),
            o.kidPal
          ]);
      }
    }
  },
  /* a mast with great dishes at the forward end (a relay's reason) */
  mast: {
    len: c => c.r * 17,
    make(c, x, o, L) {
      const { B, P, r } = c,
        n = o.dishes || 3;
      HULL.cyl(x, x + L * 0.88, r * 0.22, r * 0.13, 10, P.metal, HK.metal);
      for (let j = 1; j < 4; j++) HULL.ring(x + L * 0.22 * j, r * 0.22, 0.3, 10, 5, P.dark, HK.dark);
      for (let j = 0; j < n; j++) {
        const u = 0.3 + (0.55 * j) / Math.max(1, n - 1),
          a = [0, Math.PI, Math.PI / 2, -Math.PI / 2][j % 4];
        B.dishAt(
          HULL.m4(x + L * u, 0, 0, a, 0, 0)
            .multiply(HULL.m4(0, r * 0.16, 0))
            .multiply(_big(r * (0.66 + 0.17 * ((j * 7 + c.seed) % 3))))
        );
      }
      for (let k = 0; k < 6; k++) {
        const a = (k * TAU) / 6;
        HULL.beam([x + L * 0.86, 0, 0], [x + L * 0.94, Math.cos(a) * r * 1.5, Math.sin(a) * r * 1.5], 0.25, P.metal);
      }
      HULL.cyl(x + L * 0.88, x + L, 0.5, 0.1, 6, P.metal, HK.metal);
      B.lamp(x + L, 0, 0, P.white, 2.4, [2.2, 0.06, 0]);
    }
  },
  /* racks of cargo under the trunk (two: over it too) */
  cargo: {
    len: () => 236,
    make(c, x, o, L) {
      const { P, F } = c,
        C = c.trunk(x, x + L, { gun: 0, win: 110 }),
        xm = x + L / 2;
      for (const fl of o.two ? [F.bot, F.top] : [F.bot])
        C.on(xm, fl, () => {
          HULL.box(0, 1, 0, 214, 2, 19, P.hull2);
          for (let i = 0; i < 16; i++)
            for (let j = 0; j < 3; j++)
              for (let h = 0; h < 2; h++)
                if ((i * 7 + j * 3 + h + c.seed) % 11)
                  HULL.box(
                    -98 + i * 13,
                    4.6 + h * 5.3,
                    (j - 1) * 5.7,
                    12,
                    5,
                    5,
                    P.boxes[(i + j * 2 + h * 3 + c.seed) % P.boxes.length]
                  );
          for (let i = 0; i <= 16; i += 2) HULL.box(-104.5 + i * 13, 7.4, 0, 0.6, 11, 18.6, P.warn, HK.mark);
          for (const z of [-9, 9]) HULL.box(0, 12.9, z, 210, 0.5, 0.5, P.warn, HK.mark);
        });
    }
  },
  /* **cradles for the rockets from the ground** (stage 24): under the trunk — the planet's side, −Y — a lifter lies along the station in each,
     held by two half-collars on pylons, an umbilical down to her back; `kid`: one lying in the first (being loaded: she stays). Where each
     lies is kept (`c.cradles`: [x, y, taken]) for the ones that come and go (js/work.js `lifts`) */
  cradles: {
    len: (c, o) => (o.n || 2) * 86 + 36,
    make(c, x, o, L) {
      const { B, P, r } = c,
        n = o.n || 2,
        yc = -(r + 11.5);
      c.trunk(x, x + L, { gun: 0, win: 43 });
      for (let i = 0; i < n; i++) {
        const xc = x + 18 + 86 * (i + 0.5);
        for (const dx of [-18, 18]) {
          HULL.box(xc + dx, -(r + 2.4), 0, 3.4, 5.2, 3.4, P.hull2);
          HULL.at(HULL.m4(xc + dx, yc, 0), () => {
            HULL.ring(0, 6.9, 0.6, 24, 6, P.metal, HK.metal, 0, 7, -7);
            for (const s of [-1, 1]) HULL.box(0, 2.2, s * 6.1, 1.6, 3.4, 0.9, P.warn, HK.mark);
          });
        }
        HULL.box(xc, -(r + 3.1), 0, 3.2, 6.2, 3.2, P.plate);
        HULL.cyl(xc - 3, xc + 3, 0.8, 0.8, 10, P.dark, HK.dark);
        HULL.box(xc, -r - 0.1, 0, 60, 0.2, 6, P.warn, HK.mark);
        B.lamp(xc - 26, yc + 7.2, 0, P.warn, 1.6, [1.6, 0.12, i * 0.33]);
        B.lamp(xc + 26, yc + 7.2, 0, P.warn, 1.6, [1.6, 0.12, i * 0.33 + 0.5]);
        const kid = !i && o.kid;
        (c.cradles = c.cradles || []).push([xc, yc, !!kid]);
        if (kid) c.kids.push([kid, HULL.m4(xc, yc, 0)]);
      }
    }
  },
  /* a terminal: a drum banded with glass */
  terminal: {
    len: c => c.r * 5 + 30,
    make(c, x, o, L) {
      const { P, r } = c,
        R1 = r * 2.4;
      c.trunk(x, x + L, { win: 0, gun: 0 });
      HULL.cyl(x + 15, x + L - 15, R1, R1, 40, P.hull, HK.paint);
      const n = Math.max(2, Math.round((L - 50) / 34));
      for (let j = 0; j < n; j++) {
        const xx = x + 15 + ((L - 30) * (j + 0.5)) / n;
        HULL.cyl(xx - 5, xx + 5, R1 + 0.4, R1 + 0.4, 40, P.glass, HK.glass, 0, 0);
        HULL.ring(xx - 8, R1 + 0.5, 0.8, 40, 5, P.accent, HK.mark);
        HULL.ring(xx + 8, R1 + 0.5, 0.8, 40, 5, P.metal, HK.metal);
      }
    }
  },
  /* a city that turns: a rim R out — its floor outermost, glass towards the hub — on six spokes (ω²R: a kilometre and 63 s give full weight) */
  greatring: {
    len: () => 150,
    make(c, x, o, L) {
      const { B, P, r } = c,
        R = o.R || 1000,
        xm = x + L / 2;
      c.trunk(x, x + L, { win: 0, gun: 0 });
      for (const f of [-58, 58]) HULL.ring(xm + f, r + 1.8, 2.4, 48, 8, P.metal, HK.metal);
      B.dyn.push({
        make() {
          HULL.open(c.seed * 10 + 642);
          const N = Math.round((120 * R) / 1000 / 6) * 6,
            th = 44,
            wid = 84,
            seg = 2 * (R + th / 2) * Math.tan(Math.PI / N) + 0.1,
            sp = N / 6;
          for (let k = 0; k < N; k++)
            HULL.at(HULL.m4(0, 0, 0, (k * TAU) / N, 0, 0), () => {
              HULL.box(0, R, 0, wid, th, seg, P.hull);
              HULL.box(0, R + th / 2 + 0.2, 0, wid * 0.9, 0.4, seg * 0.92, P.plate);
              HULL.box(0, R + th / 2 + 0.5, 0, 8, 0.3, seg, P.accent, HK.mark);
              HULL.box(0, R - th / 2 - 0.3, 0, wid * 0.6, 0.6, seg * 0.96, P.glass, HK.glass);
              for (const f of [-1, 1]) {
                for (let j = 0; j < 4; j++)
                  HULL.box(f * (wid / 2 + 0.05), R - 14 + j * 9, 0, 0.1, 1.2, seg * 0.62, P.lamp, HK.glow);
                HULL.box(f * wid * 0.37, R - th / 2 - 2.6, 0, 5, 5, seg, P.hull2);
              }
              if (k % 4 === 1) HULL.box((k % 8 === 1 ? 1 : -1) * 21, R - th / 2 - 7, 0, 16, 14, seg * 0.7, P.hull2);
              if (k % sp === 0) {
                HULL.box(0, (R - th / 2 + r * 1.3) / 2, 0, 16, R - th / 2 - r * 1.3, 16, P.hull2);
                HULL.box(0, 220 + (k % 3) * 170, 9, 6, 10, 3, P.dark, HK.dark);
                for (const f of [-1, 1]) HULL.beam([f * 34, R - th / 2, 0], [f * 8, R - 270, 0], 4, P.hull2, HK.paint);
                for (let y = 120; y < R - 60; y += 60) HULL.box(0, y, 8.1, 1.2, 3, 0.2, P.lamp, HK.glow);
              }
            });
          HULL.cyl(-52, 52, r * 1.3, r * 1.3, 48, P.metal, HK.metal, 0, 0);
          for (const f of [-1, 1]) HULL.ring(f * 52, r * 1.3 + 0.4, 1.6, 48, 6, P.dark, HK.dark);
          const m = HULL.mesh(B.mat);
          m.position.x = xm;
          return m;
        },
        tick(node, dt) {
          node.rotation.x += (dt * TAU) / (TAU * Math.sqrt(R / 9.8));
        }
      });
    }
  },
  /* the Consortium's: rings of sealed ore pods */
  pods: {
    len: (c, o) => (o.rings || 3) * 68 + 12,
    make(c, x, o, L) {
      const { P, r } = c,
        d = r + 19;
      c.trunk(x, x + L, { win: 0, gun: 0 });
      for (let j = 0; j < (o.rings || 3); j++) {
        const x0 = x + 12 + j * 68;
        for (let k = 0; k < 8; k++)
          HULL.at(HULL.m4(0, 0, 0, (k * TAU) / 8 + j * 0.39, 0, 0), () => {
            HULL.at(HULL.m4(0, d, 0), () => {
              HULL.tank(x0, x0 + 56, 9, 16, P.hull, HK.paint);
              HULL.ring(x0 + 28, 9.1, 0.5, 16, 5, P.accent, HK.mark);
              for (const xx of [x0 + 8, x0 + 48]) HULL.ring(xx, 9.1, 0.3, 16, 5, P.metal, HK.metal);
              HULL.box(x0 + 28, 9.1, 0, 5, 0.3, 3, P.dark, HK.dark);
            });
            for (const xx of [x0 + 10, x0 + 46]) HULL.box(xx, r + 5, 0, 2.4, 10, 2.4, P.hull2);
          });
        for (const xx of [x0 + 10, x0 + 46]) HULL.ring(xx, r + 10, 0.9, 36, 6, P.metal, HK.metal);
      }
    }
  },
  /* the Consortium's: three furnaces round the trunk, their vents glowing, a closed conveyor to each from forward */
  furnaces: {
    len: () => 120,
    make(c, x, o, L) {
      const { P, r } = c,
        hot = P.hot || 0xff8a3a,
        d = r + 43;
      c.trunk(x, x + L, { win: 0, gun: 0 });
      for (let k = 0; k < 3; k++)
        HULL.at(HULL.m4(0, 0, 0, (k * TAU) / 3 + 0.5, 0, 0), () => {
          HULL.at(HULL.m4(0, d, 0), () => {
            HULL.lathe(
              [
                [x + 14, 2],
                [x + 20, 20],
                [x + 34, 30],
                [x + 72, 30],
                [x + 86, 20],
                [x + 92, 2]
              ],
              28,
              P.hull,
              HK.paint
            );
            for (const xx of [x + 34, x + 53, x + 72]) HULL.ring(xx, 30.4, 1.0, 28, 6, P.metal, HK.metal);
            HULL.ring(x + 53, 31.2, 0.5, 28, 4, P.accent, HK.mark);
            for (let j = 0; j < 5; j++) {
              HULL.box(x + 40 + j * 6.4, 30.2, 0, 3.6, 0.5, 9, hot, HK.glow);
              for (const z of [-5, 5]) HULL.box(x + 40 + j * 6.4, 31.2, z, 4.6, 1.6, 0.6, P.dark, HK.dark);
            }
          });
          for (const xx of [x + 22, x + 84]) HULL.box(xx, r + 7, 0, 7, 18, 7, P.hull2);
          HULL.beam([x + L, r + 1, 0], [x + 90, d + 4, 0], 3.2, P.metal);
          HULL.beam([x + 16, d, 0], [x + 2, r + 2, 0], 2.6, P.metal);
        });
    }
  },
  /* the Consortium's forward end: the throat the broken rock goes down, a ring of six jaws on its struts, a rock in their grip */
  jaws: {
    len: () => 180,
    make(c, x, o, L) {
      const { B, P, r } = c,
        xr = x + 146;
      HULL.lathe(
        [
          [x, r * 0.62],
          [x + 12, 30],
          [x + 50, 34],
          [x + 66, 22],
          [x + 74, 8]
        ],
        36,
        P.hull2,
        HK.paint
      );
      for (const xx of [x + 20, x + 46]) HULL.ring(xx, 33.4, 0.8, 36, 6, P.accent, HK.mark);
      HULL.ring(xr, 74, 4.2, 48, 10, P.hull, HK.paint);
      HULL.ring(xr, 78.3, 0.5, 48, 4, P.accent, HK.mark);
      HULL.ring(x + 80, 46, 2.6, 40, 8, P.hull2, HK.paint);
      for (let k = 0; k < 6; k++) {
        const a = (k * TAU) / 6,
          ca = Math.cos(a),
          q = Math.sin(a);
        HULL.beam([x, ca * r * 0.7, q * r * 0.7], [x + 80, ca * 46, q * 46], 4, P.hull2, HK.paint);
        HULL.beam([x + 80, ca * 46, q * 46], [xr, ca * 74, q * 74], 3.4, P.hull2, HK.paint);
        const a2 = a + TAU / 12,
          c2 = Math.cos(a2),
          q2 = Math.sin(a2);
        HULL.beam([xr, c2 * 74, q2 * 74], [xr + 24, c2 * 56, q2 * 56], 5, P.warn, HK.mark);
        HULL.beam([xr + 24, c2 * 56, q2 * 56], [xr + 10, c2 * 40, q2 * 40], 4, P.warn, HK.mark);
        HULL.box(xr + 8, c2 * 38, q2 * 38, 6, 6, 6, P.dark, HK.dark);
        HULL.box(xr, ca * 79.4, q * 79.4, 3, 2, 2, P.lamp, HK.glow);
        B.lamp(xr + 2, c2 * 80, q2 * 80, P.white, 2.6, [2.6, 0.06, k / 6]);
      }
      const rk = new THREE.Mesh(rockGeo(rockShape(c.seed * 3 + 403, { craters: 9 }), 72, 40), rockMaterial(0, true));
      rk.scale.setScalar(44);
      rk.position.set(xr, 0, 0);
      rk.rotation.set(0.4, 1.1 + c.seed, 0.2);
      rk.castShadow = rk.receiveShadow = true;
      rk.name = 'rock';
      c.rocks.push(rk);
    }
  },

  /* ---- the Covenant's: slabs of bronze. Their keeps are their defence — every one carries the siege guns ---- */
  /* the stern: a wedge, the reactor's vents glowing in it, two tall radiator blades, two of the zone's booms */
  blades: {
    len: c => 120 * c.k,
    make(c, x) {
      const { B, P, k } = c;
      slabAt(c, x, () => {
        const H = slabHull(B, [[0, 26, 40], [36], [120]]);
        secBands(B, H, [
          [48, 5, P.accent],
          [55, 1.2, P.accent]
        ]);
        secStrakes(B, H, [[36.4, 119.6, 1]]);
        secOddPlates(B, H, 42, 11, 6.4);
        for (const i of [5, 2]) secBelt(B, H, [i], 86, 44);
        for (const i of [0, 1, 3, 4]) {
          H.on(22, i, () => rcsBlock(P));
          H.on(12, i, () => B.spot(HULL.m4(0, 0.3, 0)));
        }
        for (const i of [5, 2]) H.on(26, i, () => B.spot(HULL.m4(0, 0.3, 0)));
        for (const s of [-1, 1])
          for (const y of [-1, 1]) HULL.box(-0.3, y * 11, s * 17, 0.4, 13, 19, P.hot || 0xff7a2a, HK.glow);
        secRadiators(B, 26, 112, 52, 230, 7, 2, 0, null, 46);
        zoneBoom(c, [22, 30, -44], [-108, 250, -300]);
        zoneBoom(c, [22, -30, 44], [-108, -250, 300]);
        B.lamp(-2, 0, 30, P.white, 2.4 * Math.sqrt(k));
        B.lamp(-2, 0, -30, P.white, 2.4 * Math.sqrt(k));
      });
    }
  },
  /* DEFENCE — a keep: siege guns on plinths on its back and belly, cannon on its shoulders, point defence at its ends (short: one pair of siege guns). kid: a ship at its gangway */
  keep: {
    def: 1,
    len: (c, o) => (o.short ? 110 : 190) * c.k,
    make(c, x, o) {
      const { B, P, k } = c,
        L0 = o.short ? 110 : 190,
        bk = clamp(1.7 * Math.sqrt(k), 1.2, 2.6);
      slabAt(c, x, () => {
        const H = slabHull(B, [[0], [L0]]);
        for (const i of [5, 2]) secBelt(B, H, [i], L0 / 2, L0 - 40);
        for (const i of [0, 1, 3, 4]) secBelt(B, H, [i], L0 / 2, L0 - 70);
        secOddPlates(B, H, 6, Math.floor(L0 / 6.6), 6.4);
        secStrakes(B, H, [[0.4, L0 - 0.4, 0]]);
        secBands(B, H, [
          [5, 1.4, P.warn],
          [L0 - 5, 1.4, P.warn]
        ]);
        for (const i of [0, 4]) secPorts(B, H, [i], 16, Math.floor((L0 - 30) / 9), 1, 9);
        for (const xx of o.short ? [L0 / 2] : [50, L0 - 50])
          for (const i of [5, 2])
            H.on(xx, i, () => {
              HULL.box(0, 3, 0, 34, 6, 34, P.hull2);
              HULL.wedge(21, 0, 0, 8, 6, 0.4, 34, P.hull2);
              HULL.wedge(-21, 0, 0, 8, 0.4, 6, 34, P.hull2);
              HULL.box(0, 6.1, 0, 30, 0.2, 30, P.plate);
              B.spot(HULL.m4(0, 6.2, 0), 'L', 'siege', bk);
            });
        for (const i of [0, 1, 3, 4])
          for (const xx of [22, L0 - 22])
            H.on(xx, i, () => {
              HULL.box(0, 0.8, 0, 12, 1.6, 12, P.hull2);
              B.spot(HULL.m4(0, 1.6, 0), 'M');
            });
        for (const i of [5, 2]) for (const xx of [10, L0 - 10]) H.on(xx, i, () => B.spot(HULL.m4(0, 0.3, 0)));
        secHatches(B, H, [1, 3], L0 * 0.5, L0 * 0.5 + 10);
        if (o.kid) H.on(L0 / 2, 0, () => gangway(P, 24));
      });
      if (o.kid)
        c.kids.push([
          o.kid,
          HULL.m4(x + (L0 / 2) * k, 0, 0, 0.838, 0, 0).multiply(
            HULL.m4(0, (66.9 + 27.2) * k + 8 + (KW[o.kid] || 17), 0)
          )
        ]);
    }
  },
  /* the waist: a habitat drum turning round it behind armour */
  waistdrum: {
    len: c => 80 * c.k,
    make(c, x) {
      const { B, P, k } = c;
      slabAt(c, x, () => {
        const H = slabHull(B, [[0], [12, 40, 62], [68, 40, 62], [80]]);
        secBands(B, H, [
          [14, 1.4, P.warn],
          [66, 1.4, P.warn]
        ]);
      });
      B.dyn.push({
        make() {
          HULL.open(c.seed * 10 + 502 + c.n);
          HULL.at(HULL.sc(0, 0, 0, k), () => {
            const N = 30,
              R = 92,
              seg = 2 * (R + 5) * Math.tan(Math.PI / N) + 0.05;
            for (let j = 0; j < N; j++)
              HULL.at(HULL.m4(0, 0, 0, (j * TAU) / N, 0, 0), () => {
                HULL.box(0, R, 0, 46, 10, seg, P.hull);
                HULL.box(0, R + 5.1, 0, 46, 0.24, seg * 0.86, P.plate);
                HULL.box(0, R + 5.3, 0, 4, 0.14, seg, P.accent, HK.mark);
                if (j % 3 === 0)
                  for (const f of [-1, 1]) HULL.box(f * 23.03, R + 1, 0, 0.06, 0.5, seg * 0.4, P.lamp, HK.glow);
                if (j % 5 === 0) {
                  HULL.box(0, 66, 0, 10, 42, 10, P.hull2);
                  for (const f of [-1, 1]) HULL.beam([f * 18, R - 5, 0], [f * 5, 50, 0], 2.4, P.hull2, HK.paint);
                }
              });
            HULL.cyl(-24, 24, 47, 47, 36, P.metal, HK.metal, 0, 0);
            for (const f of [-1, 1]) HULL.ring(f * 24, 47.3, 1.0, 36, 6, P.dark, HK.dark);
          });
          const m = HULL.mesh(B.mat);
          m.position.x = x + 40 * k;
          return m;
        },
        tick(node, dt) {
          node.rotation.x += (dt * TAU) / (TAU * Math.sqrt((92 * k) / 3.4));
        }
      });
    }
  },
  /* a keep with a bastion out to each side on two thick arms: docking doors in its belly, guns on its back; kid: a ship alongside one */
  bastions: {
    def: 1,
    len: c => 260 * c.k,
    make(c, x, o) {
      const { B, P, k } = c;
      slabAt(c, x, () => {
        const H = slabHull(B, [[0], [260]]);
        for (const i of [5, 2]) secBelt(B, H, [i], 130, 200);
        secOddPlates(B, H, 8, 36, 6.6);
        secStrakes(B, H, [[0.4, 259.6, 0]]);
        secBands(B, H, [
          [6, 1.4, P.warn],
          [254, 1.4, P.warn],
          [130, 5, P.accent]
        ]);
        for (const i of [5, 2])
          for (const xx of [40, 220])
            H.on(xx, i, () => {
              HULL.box(0, 0.8, 0, 12, 1.6, 12, P.hull2);
              B.spot(HULL.m4(0, 1.6, 0), 'M');
            });
        for (const i of [5, 2]) H.on(130, i, () => B.spot(HULL.m4(0, 0.3, 0)));
        for (const s of [-1, 1])
          HULL.at(HULL.m4(130, 0, s * 196), () => {
            const K = secCitadel(
              B,
              [
                { x: -128, ry: 12, rz: 14 },
                { x: -110, ry: 24, rz: 30 },
                { x: 110, ry: 24, rz: 30 },
                { x: 128, ry: 12, rz: 14 }
              ],
              6
            );
            secBands(B, K, [
              [100, 3, P.accent],
              [-100, 3, P.accent]
            ]);
            secStrakes(B, K, [[-109.6, 109.6, 1]]);
            secBelt(B, K, [5, 2], 0, 150);
            secOddPlates(B, K, -100, 30, 6.6);
            secPorts(B, K, [s > 0 ? 0 : 4], -84, 6, 1, 10);
            for (const xx of [-60, 60]) K.on(xx, 2, () => bigDoor(P, 30, K.w(xx, 2) * 0.7));
            for (const xx of [-84, 0, 84]) K.on(xx, 5, () => B.spot(HULL.m4(0, 0.3, 0), xx ? 'M' : 'S'));
            for (const xx of [-96, 96]) K.on(xx, 2, () => B.spot(HULL.m4(0, 0.3, 0)));
            for (const xx of [-118, 118])
              for (const i of [0, 1, 3, 4]) K.on(xx, i, () => HULL.at(HULL.sc(0, 0, 0, 0.9), () => rcsBlock(P)));
            for (const xx of [-74, 74]) {
              HULL.box(xx, 0, -s * 76, 26, 16, 100, P.hull2);
              HULL.box(xx, 8.1, -s * 76, 20, 0.2, 96, P.plate);
              HULL.box(xx, 0, -s * 76, 27, 4, 8, P.accent, HK.mark);
              for (const y of [-1, 1])
                HULL.beam([xx + 34, y * 6, -s * 116], [xx, y * 6, -s * 40], 5, P.hull2, HK.paint);
            }
            K.on(0, s > 0 ? 0 : 4, () => gangway(P, 24));
          });
      });
      if (o.kid) c.kids.push([o.kid, HULL.m4(x + 130 * k, 0, 286 * k + (KW[o.kid] || 17) * (1 - k))]);
    }
  },
  /* the bow: a wedge, the watch on its back — a stepped block, a slit of glass, masts — two of the zone's booms */
  prow: {
    len: c => 110 * c.k,
    make(c, x) {
      const { B, P, k } = c;
      slabAt(c, x, () => {
        const H = slabHull(B, [[0], [74], [110, 26, 40]]);
        secBands(B, H, [
          [62, 5, P.accent],
          [55, 1.2, P.accent]
        ]);
        secStrakes(B, H, [[0.4, 73.6, 0]]);
        secOddPlates(B, H, 6, 10, 6.4);
        for (const i of [0, 1, 3, 4]) {
          H.on(88, i, () => rcsBlock(P));
          H.on(98, i, () => B.spot(HULL.m4(0, 0.3, 0)));
        }
        H.on(84, 2, () => B.spot(HULL.m4(0, 0.3, 0)));
        H.on(34, 5, () => {
          HULL.box(0, 5, 0, 20, 10, 16, P.hull2);
          HULL.box(0, 14, 0, 44, 8, 30, P.hull2);
          HULL.wedge(26, 10, 0, 8, 8, 1, 30, P.hull2);
          HULL.wedge(-26, 10, 0, 8, 1, 8, 30, P.hull2);
          HULL.box(0, 21, 0, 30, 6, 22, P.hull);
          HULL.box(0, 21.6, 0, 30.1, 1.2, 22.1, P.glass, HK.glass);
          HULL.box(0, 24.1, 0, 26, 0.2, 18, P.plate);
          for (const z of [-7, 7])
            HULL.at(HULL.m4(-8, 24, z, 0, 0, Math.PI / 2), () => HULL.cyl(0, 34, 0.8, 0.3, 8, P.metal, HK.metal));
          B.dishAt(HULL.m4(9, 24.2, 0).multiply(_big(2.6)));
          B.lamp(-8, 59, 7, P.lamp, 3 * Math.sqrt(k), [3.2, 0.1, 0]);
          B.lamp(-8, 59, -7, P.lamp, 3 * Math.sqrt(k), [3.2, 0.1, 0.5]);
        });
        for (const xx of [20, 60]) H.on(xx, 2, () => bigDoor(P, 26, 40));
        zoneBoom(c, [88, 30, 44], [218, 250, 300]);
        zoneBoom(c, [88, -30, -44], [218, -250, -300]);
        B.lamp(110, 0, 30, P.stbd, 2.4 * Math.sqrt(k));
        B.lamp(110, 0, -30, P.port, 2.4 * Math.sqrt(k));
      });
    }
  },
  /* a drum of armour that turns whole between two keeps (a turn in 40 s at 330 m: weight on the inside of its skin) */
  greatdrum: {
    len: (c, o) => o.L || 1640,
    make(c, x, o, L) {
      const { B, P } = c,
        R = o.R || 330,
        half = L / 2 - 20,
        xm = x + L / 2;
      HULL.cyl(x, x + L, 38, 38, 24, P.hull2, HK.paint, 0, 0);
      B.dyn.push({
        make() {
          HULL.open(c.seed * 10 + 662);
          const D = secCitadel(
            B,
            [
              { x: -half, ry: R * 0.76, rz: R * 0.76 },
              { x: -half + 50, ry: R, rz: R },
              { x: half - 50, ry: R, rz: R },
              { x: half, ry: R * 0.76, rz: R * 0.76 }
            ],
            12
          );
          secBands(B, D, [
            [half - 110, 14, P.accent],
            [half - 134, 3, P.accent],
            [-half + 110, 14, P.accent],
            [-half + 134, 3, P.accent],
            [0, 6, P.warn]
          ]);
          secStrakes(B, D, [[-half + 50.5, half - 50.5, 1]]);
          for (let i = 0; i < 12; i++) {
            for (let xx = -half + 240; xx <= half - 230; xx += 230)
              if (xx * xx > 100 || i % 2) secBelt(B, D, [i], xx + (i % 2) * 40, 190);
            if (i % 3 === 0) for (const xx of [-half + 170, 20, half - 390]) secPorts(B, D, [i], xx, 8, 1, 26);
            if (i % 4 === 1)
              for (const xx of [-half * 0.37, half * 0.37]) D.on(xx, i, () => bigDoor(P, 60, D.w(xx, i) * 0.5));
          }
          secOddPlates(B, D, -half + 70, 120, (2 * half - 140) / 120);
          for (let i = 0; i < 12; i++)
            D.on(0, i, () => {
              const w = D.w(0, i),
                l = 2 * half - 130;
              for (const z of [-w * 0.33, w * 0.33]) {
                HULL.box(0, 1.3, z, l, 2.6, 4, P.hull2);
                HULL.box(0, 2.7, z, l, 0.2, 1.2, P.plate);
              }
              for (let xx = -Math.floor(l / 200) * 100; xx <= l / 2; xx += 100) {
                HULL.box(xx, 1.9, 0, 6, 3.8, w * 0.97, P.hull2);
                if (xx % 200 === 0 && i % 2) HULL.box(xx + 50, 0.5, w * 0.16, 30, 1.0, 14, P.plate);
              }
              if (i % 2 === 0)
                for (let xx = -l / 2 + 40; xx <= l / 2 - 40; xx += 100)
                  HULL.box(xx, 0.2, -w * 0.16, 14, 0.4, 0.9, P.lamp, HK.glow);
            });
          const m = HULL.mesh(B.mat);
          m.position.x = xm;
          return m;
        },
        tick(node, dt) {
          node.rotation.x += (dt * TAU) / (TAU * Math.sqrt(R / 8.1));
        }
      });
    }
  }
};

/* ---- the assembler: a recipe's modules end to end, the station's middle at the origin ---- */
/* ---- the flagship's pier at px along a station that is built: a box-girder arm to each side, out past everything the station has within a
   flagship's length of it (wheels, wings, ships at their berths: measured), and at each tip a landing 84 m long that her two gangways come to.
   `S.pier` = { x, reach: from the station's axis to the landing's face }. None where it would have to be longer than 900 m. ---- */
function stPier(S, c, px) {
  const g = S.group,
    r = c.r,
    P = c.P,
    bb = new THREE.Box3(),
    m4 = new THREE.Matrix4(),
    inv = new THREE.Matrix4();
  let E = r * 1.5;
  g.updateWorldMatrix(true, true);
  inv.copy(g.matrixWorld).invert();
  g.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || !o.geometry || !o.geometry.attributes.position) return;
    const a = o.geometry.attributes.position;
    if (a.count > 20000 && o.parent === g) {
      const v = a.array;
      for (let i = 0; i < v.length; i += 3)
        if (Math.abs(v[i] - px) < 300) E = Math.max(E, Math.abs(v[i + 1]), Math.abs(v[i + 2]));
      return;
    } // the hull itself: what of it lies near
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    bb.copy(o.geometry.boundingBox).applyMatrix4(m4.multiplyMatrices(inv, o.matrixWorld));
    if (bb.max.x > px - 300 && bb.min.x < px + 300) E = Math.max(E, -bb.min.y, bb.max.y, -bb.min.z, bb.max.z);
  });
  const reach = E + 70;
  if (reach > 900) return;
  HULL.open(900 + c.seed);
  for (const s of [-1, 1]) {
    const z0 = s * r * 0.8,
      z1 = s * (reach - 8),
      zm = (z0 + z1) / 2,
      len = Math.abs(z1 - z0);
    HULL.box(px, 0, zm, 13, 13, len, P.hull);
    for (const y of [-1, 1]) HULL.box(px, y * 6.6, zm, 9, 0.3, len - 6, P.plate);
    for (let d = 40; d < len - 20; d += 60) {
      HULL.box(px, 0, z0 + s * d, 13.6, 13.6, 2.2, P.dark, HK.dark);
      HULL.box(px, 6.9, z0 + s * (d + 12), 1.2, 0.3, 5, P.lamp, HK.glow);
      HULL.box(px, -6.9, z0 + s * (d + 12), 1.2, 0.3, 5, P.lamp, HK.glow);
    }
    HULL.box(px, 0, z0 + s * (len * 0.5), 13.7, 13.7, 3, P.warn, HK.mark);
    for (const f of [-1, 1])
      HULL.beam(
        [px + f * Math.min(60, c.r * 2.2), 0, s * r * 0.7],
        [px + f * 8, 0, s * reach * 0.62],
        4.2,
        P.hull2,
        HK.paint
      ); // the stays
    HULL.box(px, 0, s * (reach - 5), 84, 17, 10, P.hull2);
    HULL.box(px, 0, s * (reach - 0.2), 80, 13, 0.4, P.plate);
    HULL.box(px, 8.7, s * (reach - 5), 84, 0.4, 10.4, P.warn, HK.mark);
    HULL.box(px, -8.7, s * (reach - 5), 84, 0.4, 10.4, P.warn, HK.mark);
    for (const f of [-27, 27]) {
      HULL.box(px + f, 0, s * (reach - 0.1), 9, 9, 0.5, P.dark, HK.dark);
      HULL.box(px + f, 5.4, s * (reach + 0.1), 9.6, 0.6, 0.3, P.warn, HK.mark);
      HULL.box(px + f, -5.4, s * (reach + 0.1), 9.6, 0.6, 0.3, P.warn, HK.mark);
    } // where her gangways land
    for (let x = -39; x <= 39; x += 6)
      HULL.box(px + x, 7.6, s * (reach + 0.1), 0.7, 0.5, 0.3, x % 12 ? P.lamp : P.stbd, HK.glow);
  }
  const m = HULL.mesh(hullMaterial(S.U));
  m.castShadow = m.receiveShadow = true;
  m.name = 'pier';
  g.add(m);
  S.pier = { x: px, reach };
}
function buildStation(R, pal) {
  const style = R.style || 'armour',
    B = shipBegin(R.key, R.name, Object.assign({}, R.pal, pal), R.seed || 1),
    P = B.P,
    r = R.r;
  const c = {
    B,
    P,
    r,
    k: r / 50,
    style,
    seed: R.seed || 1,
    kids: [],
    rocks: [],
    n: 0,
    F:
      style === 'smooth'
        ? { top: 23, star: 5, bot: 11, port: 17, diag: [2, 8, 14, 20] }
        : { top: 7, star: 1, bot: 3, port: 5, diag: [0, 2, 4, 6] }
  };
  const trunks = []; // (the plain lengths of trunk, `junk`: a stronghold's home-made fittings go on them)
  c.trunk = (x0, x1, o) => {
    const H = style === 'smooth' ? smTrunk(B, x0, x1, r, o, c.F) : stTrunk(B, x0, x1, r, o);
    if (R.mods[c.n] && R.mods[c.n][0] === 'junk') trunks.push({ H, x0, x1 });
    return H;
  };
  const L = R.mods.map(([n, o]) => MOD[n].len(c, o || {})),
    tot = L.reduce((a, b) => a + b, 0),
    at = [];
  let x = -tot / 2;
  R.mods.forEach(([n, o], i) => {
    c.n = i;
    at.push({ mod: n, x, len: L[i] });
    MOD[n].make(c, x, o || {}, L[i]);
    if (i && style !== 'slab') HULL.ring(x, r * 0.64, Math.max(0.8, r * 0.07), 24, 6, P.metal, HK.metal);
    x += L[i];
  });
  /* **a stronghold's look** (the user, 2026-12-16): what the raiders bolted on — slat armour, drums strapped down, a crooked mast, daubs,
     plates welded over holes — on its plain lengths of trunk (`junk`; `capture`, js/ships.js: as on the warships they took) */
  if (P.jury && style === 'armour')
    for (const t of trunks) capture(B, t.H, t.x0 + 8, t.x1 - 8, { k: r / 10, all: 8, n: 7 });
  const lk = clamp(r / 9, 1, 3.2);
  if (style !== 'slab')
    secLamps(B, tot / 2 - 12, r + 5, -tot / 2 + 12, r + 5, [0, r + 8], [0, -r - 8], -tot / 2 - 3, r * 0.5, lk);
  const S = setEnd(B, R.heat == null ? 0.3 : R.heat);
  for (const k of c.kids) moorKid(S, k[0], k[1], k[2]);
  for (const m of c.rocks) S.group.add(m);
  const pr = at.find(a => a.mod === 'pier');
  if (pr) {
    const pier = () => stPier(S, c, pr.x + pr.len / 2);
    if (MOOR.later) MOOR.later.push(pier);
    else pier();
  } // (built on a flight, the ships moored come one a frame: the pier is measured after them — the review, 2026-12-17)
  S.mods = at;
  S.frames = c.frames || []; // (what is still a frame: where the tugs fit its sections)
  S.cradles = c.cradles || []; // (a spaceport's: where the lifters lie)
  S.plan = R;
  S.defence = at.filter(a => MOD[a.mod].def).length;
  S.R = Math.max(S.R, (tot / 2) * 1.02);
  return S;
}
/* ---- the recipe of a station of a type, from a seed: what it must have, and what the seed may vary ---- */
function stationPlan(type, seed, o) {
  const rnd = seeded((seed || 1) * 7919 + type.length * 131 + type.charCodeAt(0)),
    ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)),
    pk = (...a) => a[Math.floor(rnd() * a.length)],
    ch = p => rnd() < p,
    lite = CFG.low;
  const R = { key: type, seed: seed || 1, mods: [], plats: 0 },
    M = R.mods,
    add = (...m) => M.push(...m);
  const sh = a => {
    a = a.filter(Boolean);
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }; // the order of what lies between the ends is the seed's too
  /* **the group's own outpost** (stage 21): small and plain — a reactor, tanks, radiators, a habitat, a solar wing; then what was added to it
     (more tanks, a battery and two platforms, a repair bay, a pier). Going up (`o.prog` < 1) only what is built so far and a frame of the next;
     a module being added (`o.mk`) a frame at its end */
  if (type === 'post') {
    const m = (o && o.mods) || {},
      base = [
        ['aft'],
        ['tanks', { n: pk(2, 4), banks: 1 }],
        ['power', { n: 2, span: ri(44, 60) }],
        ['hab', { len: ri(40, 56), win: 12, gun: 16 }],
        ['solar', { pairs: 1, len: ri(70, 100) }]
      ],
      more = {
        tanks: ['tanks', { n: 4, banks: 1 }],
        def: ['battery', { big: 'M' }],
        bay: ['dock', { len: 150, W: 30 }],
        pier: ['pier']
      };
    Object.assign(R, { name: 'Task force outpost', r: ri(8, 10), heat: 0.25, plats: m.def ? 2 : 0 });
    const prog = o && o.prog != null ? o.prog : 1;
    if (prog < 1) {
      const n = Math.floor(prog * base.length);
      add(...base.slice(0, n), ['frame', { of: base[n] }]);
    } else {
      add(...base, ...['tanks', 'def', 'bay', 'pier'].filter(k => m[k]).map(k => more[k]));
      if (o && o.mk && more[o.mk]) add(['frame', { of: more[o.mk] }]);
    }
    return R;
  }
  if (type === 'relay') {
    Object.assign(R, { name: 'Relay', r: ri(5, 7), heat: 0.2 });
    add(
      ['aft'],
      ...sh([
        ch(0.6) && ['tanks', { n: 2, banks: 1 }],
        ['hab', { len: ri(30, 44), win: 12, gun: 14 }],
        ['solar', { pairs: ri(1, 2), len: ri(50, 84) }]
      ]),
      ['mast', { dishes: ri(2, 4) }]
    );
  } else if (type === 'outpost') {
    Object.assign(R, { name: 'Fleet outpost', r: ri(9, 11), heat: 0.25, plats: 1 });
    add(
      ['aft'],
      ...sh([
        ['tanks', { n: pk(4, 6), banks: 1 }],
        ['power', { n: 2, span: ri(50, 76) }]
      ]),
      ...sh([
        ['wheel', { R: ri(40, 56) }],
        ['hab', { len: ri(54, 84), tower: 0.55 }],
        [pk('battery', 'cells'), { big: 'M' }],
        ['solar', { pairs: 1, len: ri(90, 130) }],
        ch(0.3) && ['tanks', { n: 4, banks: 1 }]
      ]),
      ['berths', { n: 1, kids: [pk('corvette', 'scout', 'corvette')] }]
    );
  } else if (type === 'habitat') {
    /* **a small civil station** (the user, 2026-12-18: an evacuation at a great port read oddly — it should be at a station found for it): a
       mining or a research habitat of nobody's in particular, a wheel or decks, its tanks and wings, a drum of cells against raiders */
    Object.assign(R, { name: 'Habitat', r: ri(8, 10), pal: PORT_PAL, heat: 0.22 });
    const shape = (o && o.shape) || pk('spine', 'cross'); // (two shapes: the user, 2026-12-18 — they were all alike; a bola tried and not liked)
    R.shape = shape;
    if (shape === 'cross') {
      const arm = () => ri(30, 52),
        node = () => (ch(0.5) ? [arm(), arm(), arm(), arm()] : ch(0.5) ? [arm(), 0, arm(), 0] : [arm(), arm(), arm()]);
      add(
        ['aft'],
        ...sh([['tanks', { n: pk(2, 4), banks: 1 }], ['power', { n: 2, span: ri(40, 60) }], ch(0.5) && ['cargo']]),
        ['cluster', { arms: ch(0.5) ? [node(), node()] : [node()], tw: rnd() * 0.6 }],
        ['solar', { pairs: ri(1, 2), len: ri(70, 110) }],
        ['mast', { dishes: ri(1, 2) }]
      );
    } else
      add(
        ['aft'],
        ...sh([
          ['tanks', { n: pk(2, 4), banks: 1 }],
          ['power', { n: 2, span: ri(40, 60) }],
          ch(0.6) ? ['wheel', { R: ri(34, 48) }] : ['hab', { len: ri(44, 70), tower: 0.5 }],
          ['solar', { pairs: 1, len: ri(70, 110) }],
          ['cells'],
          ch(0.5) && ['cargo']
        ]),
        ['mast', { dishes: ri(1, 2) }]
      );
  } else if (type === 'depot') {
    Object.assign(R, { name: 'Halden-Vey depot', r: ri(10, 12), heat: 0.25, plats: 1 });
    const nb = ri(2, 4),
      rt = ri(13, 17);
    add(
      ['aft'],
      ...sh([
        ['power', { n: 2, span: ri(56, 80) }],
        ['tanks', { n: 6, rt, banks: nb > 2 ? nb - 1 : nb }],
        nb > 2 && ['tanks', { n: pk(4, 6), rt: rt - 3, banks: 1 }],
        ['cells'],
        ch(0.4) && ['solar', { pairs: 1, len: ri(100, 140) }]
      ]),
      ['hab', { len: ri(60, 90), tower: 0.5 }],
      ['berths', { n: ri(1, 2), boom: true, kids: ['tanker'] }]
    );
    /* one found at a moon (`gen`) may be a cluster of modules where the decks are (the user, 2026-12-18: the cross liked; Thera's stays) */
    if ((o && o.shape) === 'cross' || (o && o.gen && !o.shape && ch(0.5))) {
      const arm = () => ri(34, 56);
      M.splice(
        M.findIndex(m => m[0] === 'hab'),
        1,
        ['cluster', { arms: [ch(0.5) ? [arm(), arm(), arm(), arm()] : [arm(), arm(), arm()]], tw: rnd() * 0.6 }]
      );
    }
  } else if (type === 'yard') {
    Object.assign(R, { name: 'Fleet yard', r: ri(20, 24), plats: 2 });
    const W = ri(54, 72),
      dl = ri(290, 430);
    add(
      ['aft'],
      ...sh([
        ['tanks', { n: 6, rt: 11, banks: ri(1, 2) }],
        ['power', { n: 4, span: ri(100, 140) }]
      ]),
      ...sh([
        ['solar', { pairs: ri(1, 2), len: ri(200, 270) }],
        ['wheel', { R: ri(76, 96), pair: ch(0.5) }],
        ['hab', { len: ri(90, 130), tower: 1 }],
        ch(0.5) && ['solar', { pairs: 1, len: ri(200, 260) }],
        [pk('battery', 'battery', 'cells')],
        ch(0.35) && ['cargo'],
        ch(0.3) && ['wheel', { R: ri(60, 80) }]
      ]),
      ['berths', { n: ri(2, 3), kids: [pk('corvette', 'frigate'), ch(0.5) && !lite ? 'tanker' : null] }],
      ['dock', { W, len: dl, kid: dl > 380 && W > 60 ? pk('destroyer', 'frigate') : pk('frigate', 'corvette') }]
    );
  } else if (type === 'port') {
    Object.assign(R, { name: 'Free port', r: ri(22, 26), pal: PORT_PAL, plats: 2 });
    add(
      ['aft'],
      ...sh([
        ['tanks', { n: 6, rt: 11, banks: 1 }],
        ['solar', { pairs: ri(2, 3), len: ri(320, 400) }],
        ['power', { n: 2, span: ri(150, 190) }]
      ]),
      ...sh([
        ['wheel', { R: ri(160, 200) }],
        ['cargo', { two: ch(0.4) }],
        ['hab', { len: ri(110, 150), tower: 1.3 }],
        ch(0.6) && ['wheel', { R: ri(150, 200) }],
        ['battery'],
        ch(0.4) && ['cargo'],
        ch(0.4) && ['berths', { n: 2, kids: [lite ? null : 'lighter'] }]
      ]),
      ['terminal'],
      ['spire', { collars: ri(2, 3), kids: ['freighter', 'lighter', lite ? null : 'tanker'] }]
    );
  } else if (type === 'spaceport') {
    /* **a spaceport** (stage 24, the user: not an elevator — a port between the ground and space): in a low orbit; container yards, a terminal,
       haulers at its berths and lying to on its space side (+Y), and on the planet's side the rockets' cradles */
    Object.assign(R, { name: 'Spaceport', r: ri(20, 23), pal: SPACEPORT_PAL, plats: 1 });
    add(
      ['aft'],
      ...sh([
        ['tanks', { n: 6, rt: 11, banks: ri(1, 2) }],
        ['solar', { pairs: ri(1, 2), len: ri(240, 300) }],
        ['power', { n: 2, span: ri(140, 180) }]
      ]),
      ['cradles', { n: ri(2, 3), kid: 'lifter' }],
      ...sh([
        ['cargo', { two: ch(0.5) }],
        ['hab', { len: ri(100, 140), tower: 1.2 }],
        ['battery'],
        ch(0.6) && ['cargo']
      ]),
      ['cradles', { n: 2 }],
      ['terminal'],
      ['berths', { n: 2, kids: ['freighter', lite ? null : 'lighter'] }]
    );
  } else if (type === 'cspaceport') {
    /* **the Covenant's spaceport** (stage 24, the user's choice of a third: Titan — its seat; thick air and little weight, an easy climb): its
       slabs at the ends, a keep, the cradles under armoured trunks in bronze, its lifters in its paint; no pier for our flagship */
    Object.assign(R, {
      name: 'Covenant spaceport',
      style: 'slab',
      r: ri(28, 32),
      pal: COVENANT_PAL,
      heat: 0.3,
      plats: 1
    });
    add(
      ['blades'],
      ['cradles', { n: 2, kid: 'clifter' }],
      ['keep', { short: true }],
      ['cargo', { two: ch(0.5) }],
      ['cradles', { n: ri(2, 3) }],
      ['terminal'],
      ['prow']
    );
  } else if (type === 'anchorage') {
    Object.assign(R, { name: 'Fleet anchorage', r: ri(34, 38), heat: 0.34, plats: 4 });
    add(
      ['aft'],
      ...sh([
        ['tanks', { n: 8, rt: 26, banks: ri(2, 3) }],
        ['power', { n: 6, span: ri(340, 400) }],
        ['power', { n: 4, span: ri(230, 290) }],
        ['battery']
      ]),
      ...sh([
        ['solar', { pairs: 2, len: ri(500, 580) }],
        ['wheel', { R: ri(210, 240), pair: true }],
        ['hab', { len: ri(180, 240), tower: 2.4 }],
        ch(0.7) && ['wheel', { R: ri(200, 240), pair: ch(0.6) }],
        ['solar', { pairs: 2, len: ri(480, 560) }],
        ['cells'],
        ch(0.4) && ['hab', { len: ri(120, 180), tower: 1.4 }],
        ch(0.4) && ['cargo', { two: true }]
      ]),
      ['berths', { n: ri(3, 4), kids: ['cruiser', lite ? null : 'tanker', lite ? null : 'frigate'] }],
      ['battery'],
      ch(0.75)
        ? ['docks2', { W: ri(92, 104), len: ri(500, 560), kids: ['battleship', lite ? null : 'destroyer'] }]
        : ['dock', { W: ri(96, 108), len: ri(520, 600), kid: 'battleship' }]
    );
  } else if (type === 'ring') {
    Object.assign(R, { name: 'Concord ring', r: ri(42, 48), plats: 4 });
    const ring = ['greatring', { R: ri(9, 11) * 100 }],
      a1 = sh([
        ['battery'],
        ['solar', { pairs: 2, len: ri(460, 540) }],
        ch(0.5) && ['hab', { len: ri(140, 200), tower: 1.5 }]
      ]),
      a2 = sh([
        ['solar', { pairs: ri(1, 2), len: ri(460, 540) }],
        ['hab', { len: ri(200, 280), tower: 2.2 }],
        [pk('battery', 'cells')],
        ch(0.4) && ['terminal']
      ]);
    add(
      ['aft'],
      ...sh([
        ['tanks', { n: 8, rt: 20, banks: ri(1, 2) }],
        ['power', { n: 4, span: ri(300, 360) }]
      ]),
      ...a1,
      ring,
      ...a2,
      ['berths', { n: 2, kids: ['frigate', lite ? null : 'freighter'] }],
      ['dock', { W: ri(86, 96), len: ri(390, 440), kid: 'cruiser' }]
    );
  } else if (type === 'works') {
    Object.assign(R, { name: 'Halden-Vey works', r: 15, style: 'smooth', pal: CONSORTIUM_PAL, heat: 0.72, plats: 2 });
    add(
      ['aft'],
      ...sh([
        ['pods', { rings: ri(2, 4) }],
        ['wheel', { R: ri(48, 60) }],
        ['power', { n: 6, span: ri(120, 160) }],
        ['hab', { len: ri(56, 80), tower: 0.7, win: 30, gun: 30 }],
        ['berths', { n: 1, kids: ['lighter'] }],
        [pk('battery', 'cells'), { big: 'M' }],
        ch(0.4) && ['pods', { rings: ri(1, 2) }]
      ]),
      ['furnaces']
    );
    if (ch(0.35)) add(['furnaces']);
    add(['jaws']);
  } else if (type === 'fort') {
    /* **a raiders' stronghold** (plan item 19, part two): a station they took and armed — rusty, patched (CAPTURED_PAL), two gun batteries,
       a missile drum, their ships at the berths, gun platforms standing off it (as many as the place's tier: js/sets.js) */
    Object.assign(R, {
      name: 'Raider stronghold',
      r: ri(18, 21),
      pal: Object.assign({}, CAPTURED_PAL, { jury: true }),
      heat: 0.5,
      plats: 2
    });
    add(
      ['aft'],
      ...sh([
        ['tanks', { n: pk(4, 6), banks: 1 }],
        ['power', { n: 2, span: ri(70, 100) }],
        ['hab', { len: ri(50, 80), tower: 0.6 }],
        ['battery'],
        ['junk'],
        ['junk'],
        ch(0.6) && ['cargo'],
        ch(0.5) && ['wheel', { R: ri(40, 56) }]
      ]),
      ['berths', { n: 2, kids: ['hulk', pk('rfrigate', 'hulk')] }],
      ['battery'],
      ['cells']
    );
  } else if (type === 'hideout') {
    /* **a raiders' hideout** (stage 30, the user: "so we do not only fire at asteroids"): a civil station of the first wave, a century in the
       open and long given up — its paint bleached by the Sun, its wheel and wings as they were built — that the raiders took for a base:
       their junk bolted on (`junk`, `jury`), a missile drum, their ships at its berths */
    Object.assign(R, {
      name: 'Raider hideout',
      r: ri(14, 17),
      pal: Object.assign({}, DERELICT_PAL, { jury: true }),
      heat: 0.25,
      plats: ch(0.5) ? 1 : 0
    });
    add(
      ['aft'],
      ...sh([
        ['tanks', { n: 4, banks: 1 }],
        ['wheel', { R: ri(40, 54) }],
        ['solar', { pairs: 1, len: ri(90, 130) }],
        ['hab', { len: ri(40, 60), tower: 0.5 }],
        ['junk'],
        ch(0.6) && ['cargo'],
        ch(0.5) && ['power', { n: 2, span: ri(50, 70) }]
      ]),
      ['junk'],
      ['berths', { n: 2, kids: ['skiff', pk('hulk', 'minelayer')] }],
      ['cells']
    );
  } else if (type === 'raft') {
    /* **a raiders' raft** (stage 30): no station at all — ships they took, lashed to a frame round an old reactor: a thin spine of junk,
       collars with gangways, a freighter, a lighter and hulks moored all round it in their rust (`kidPal`), a missile drum. At its end it
       comes apart into its ships, drifting away (js/battle.js `finale`) */
    Object.assign(R, {
      name: 'Raider raft',
      r: ri(9, 11),
      pal: Object.assign({}, CAPTURED_PAL, { jury: true }),
      heat: 0.6,
      raft: true
    });
    add(
      ['aft'],
      ['junk'],
      ['spire', { collars: 3, kids: [pk('freighter', 'hulk'), 'lighter', 'hulk'], kidPal: CAPTURED_PAL }],
      ['junk'],
      ['berths', { n: 2, kids: ['hulk', pk('freighter', 'rfrigate')], kidPal: CAPTURED_PAL }],
      ['cells']
    );
  } else if (type === 'hold' || type === 'vigil' || type === 'watch') {
    Object.assign(R, { style: 'slab', pal: COVENANT_PAL, heat: 0.34 });
    if (type === 'vigil') {
      Object.assign(R, { name: 'Covenant vigil', r: ri(26, 32), plats: 1 });
      add(
        ['blades'],
        ...sh([
          ['keep', { short: true, kid: 'guardship' }],
          ch(0.6) && ['waistdrum'],
          ch(0.35) && ['keep', { short: true }]
        ]),
        ['prow']
      );
    } else if (type === 'hold') {
      Object.assign(R, { name: 'Covenant hold', r: ri(46, 54), plats: 2 });
      const mid = [['keep', { short: ch(0.4) }], ['waistdrum'], ['bastions', { kid: 'guardship' }]];
      if (ch(0.5)) mid.reverse();
      if (ch(0.4)) mid.push(['keep', { short: true }]);
      add(['blades'], ...mid, ['prow']);
    } else {
      Object.assign(R, { name: 'The Long Watch', r: ri(160, 176), plats: 4 });
      add(
        ['blades'],
        ['keep', { short: true }],
        ['greatdrum', { L: ri(14, 18) * 100, R: ri(31, 34) * 10 }],
        ch(0.4) ? ['bastions', { kid: 'monitor' }] : ['keep', { short: ch(0.6), kid: 'monitor' }],
        ['prow']
      );
      R.mods = R.mods.filter(Boolean);
    }
  }
  if (['yard', 'anchorage', 'port', 'spaceport'].includes(type))
    M.splice(Math.max(1, Math.floor(M.length / 2)), 0, ['pier']); // the great stations have a pier for the flagship (put in after the seed's own choices: they stay as they were)
  return R;
}

/* ---- A gun platform, 80 m: a station's outwork — it stands off the station by itself. An armoured block, a great turret on its back,
   a lesser one below, point defence at its corners, missile cells in its flanks, a small reactor and its two radiators ---- */
function buildPlatform(pal, seed) {
  const B = shipBegin('platform', 'Gun platform', pal, 700 + (seed || 0)),
    P = B.P,
    alt = (seed || 0) % 2;
  const H = secCitadel(B, [
    { x: -30, ry: 8, rz: 9 },
    { x: -22, ry: 13, rz: 15 },
    { x: 22, ry: 13, rz: 15 },
    { x: 30, ry: 8, rz: 9 }
  ]);
  secBands(B, H, [
    [18, 2, P.warn],
    [-18, 2, P.warn],
    [0, 1, P.accent]
  ]);
  secStrakes(B, H, [[-21.7, 21.7, 1]]);
  secBelt(B, H, [7, 3], 0, 30);
  secOddPlates(B, H, -18, 6, 6);
  H.on(0, 7, () => {
    HULL.box(0, 1.2, 0, 20, 2.4, 20, P.hull2);
    HULL.box(0, 2.5, 0, 18, 0.2, 18, P.plate);
    B.spot(HULL.m4(0, 2.6, 0), 'L', alt ? 'siege' : 'heavy', 0.9);
  });
  H.on(0, 3, () => {
    HULL.box(0, 0.8, 0, 11, 1.6, 11, P.hull2);
    B.spot(HULL.m4(0, 1.6, 0), 'M', alt ? 'gun' : 'launcher');
  });
  for (const i of [0, 2, 4, 6]) {
    H.on(-15, i, () => B.spot(HULL.m4(0, 0.3, 0)));
    H.on(14, i, () => HULL.at(HULL.sc(0, 0, 0, 0.8), () => rcsBlock(P)));
    H.on(-26, i, () => HULL.at(HULL.sc(0, 0, 0, 0.8), () => rcsBlock(P)));
  }
  secCells(B, H, [1, 5], -8.8, 5, 2, 4.4);
  B.dishAt(HULL.side(H, 16, 7));
  secPorts(B, H, [0, 6], 6, 3, 1);
  secBow(B, 30, 0.9);
  HULL.cyl(-40, -30, 3.4, 5, 14, P.hull2, HK.paint, 0, 0);
  secRadiators(B, -52, -34, 6, 34, 2, 2, Math.PI / 2, null, 4);
  {
    const xr = secReactor(B, -40, 0.55, false, true);
    HULL.cyl(xr - 1.2, xr, 2.6, 2.6, 14, P.dark, HK.dark);
  }
  secLamps(B, 22, 16, -22, 16, [0, 20], [0, -16], -52, 3, 1.1);
  return setEnd(B, 0.3);
}
const STATIONS = {};
for (const [k, who, plats] of [
  ['relay', 'Earth'],
  ['outpost', 'Earth'],
  ['habitat', 'Civil'],
  ['vigil', 'Covenant'],
  ['depot', 'Consortium'],
  ['yard', 'Earth'],
  ['works', 'Consortium'],
  ['hold', 'Covenant'],
  ['port', 'Civil'],
  ['spaceport', 'Civil'],
  ['cspaceport', 'Covenant'],
  ['ring', 'Earth'],
  ['watch', 'Covenant'],
  ['anchorage', 'Earth'],
  ['fort', 'Raiders'],
  ['hideout', 'Raiders'],
  ['raft', 'Raiders']
])
  STATIONS[k] = {
    name: stationPlan(k, 1).name,
    who,
    build: (pal, seed, o) => buildStation(stationPlan(k, seed || 1, o ? { shape: o.shape, gen: o.gen } : null), pal) // (`shape`: a habitat's or a depot's, chosen; `gen`: one found)
  };
STATIONS.post = {
  name: 'Task force outpost',
  who: 'Earth',
  build: (pal, seed, L) =>
    buildStation(stationPlan('post', seed || 1, L ? { prog: L.prog, mods: L.mods, mk: L.mk && L.mk.k } : null), pal)
}; // the group's own (stage 21): as far as it is built
STATIONS.platform = { name: 'Gun platform', who: 'Earth', build: (pal, seed) => buildPlatform(pal, seed || 1) }; // a station's outwork (js/sets.js stands them off it); here so the showroom can show one
Object.assign(STATIONS, {
  // the rocks with something built on them: js/bases.js
  den: { name: 'Raider den', who: 'Raiders', build: (pal, seed) => buildRockBase(basePlan('den', seed || 1), pal) },
  lair: { name: 'Raider lair', who: 'Raiders', build: (pal, seed) => buildRockBase(basePlan('lair', seed || 1), pal) },
  mine: {
    name: 'Halden-Vey mine',
    who: 'Consortium',
    build: (pal, seed) => buildRockBase(basePlan('mine', seed || 1), pal)
  }
});
