'use strict';
/* ===== The ships =====
   Our own designs (see CLAUDE.md: nothing of any existing series' or game's ships). Hard science fiction shows in the
   layout: decks stacked along the thrust axis inside an armoured citadel forward; propellant tanks on a lattice spine
   amidships; the reactor far aft behind a shadow shield, its heat shed by big radiators; fusion drives' bells.
   A ship's frame: **+X the bow, +Y up, +Z starboard**, metres, the origin amidships.
   `buildShip(key, pal)` → { key, name, group, U, len, R, turrets, dishes, lamps, plumes, tris, meshes, tick(dt, st) }.
   st: { drive 0…1 (the burn), alert (turrets track), T (the clock) }.
   **The frigate is the bar** (the user, 2026-12-13: "style and detail are excellent"): every ship is put together from
   the same sections (`sec…` below), so they share its look; a class differs in what it carries and how it is laid out. */
const FLEET_PAL = {
  hull: 0xc3c8ce,
  hull2: 0x9199a2,
  plate: 0xaab0b7,
  accent: 0x1d4a8c,
  mark: 0xeceded,
  warn: 0xd8802a,
  metal: 0x767c84,
  dark: 0x1c1f23,
  foil: 0xc9a352,
  foilW: 0xd6d8da,
  rad: 0x2b2e33,
  glass: 0x0a1522,
  lamp: 0xffe0aa,
  port: 0xff3524,
  stbd: 0x2dff74,
  white: 0xf2f6ff,
  hot: 0xff7a2a,
  deck: 0x3d4249
}; // hot: what glows with heat (a furnace's vents)
HULL.FLEET_SLOTS = HULL.slots = new Map([
  [FLEET_PAL.hull, 1],
  [FLEET_PAL.hull2, 2],
  [FLEET_PAL.plate, 3],
  [FLEET_PAL.accent, 4]
]); // the paints a scheme may change (js/hull.js): the fleet's — and while a ship is written, her own palette's (`shipBegin`, `B.slots`)

/* the others' colours (a builder reads the palette, never a bare hex). boxes: what cargo containers are painted */
FLEET_PAL.boxes = [0x8c3b2e, 0x2e5c8c, 0x3d6b4a, 0x9a9da1, 0xc9a23a, 0xd8d9da, 0x5a5d63, 0x7a4a2c];
const RAIDER_PAL = {
  hull: 0x7b7267,
  hull2: 0x514b45,
  plate: 0x8a5638,
  accent: 0xa3221c,
  warn: 0xc9a227,
  metal: 0x5c5e63,
  foil: 0x8a7848,
  foilW: 0x8f8f8b,
  lamp: 0xffb070,
  boxes: [0x7a3526, 0x514b45, 0x6b6257, 0x8a5638, 0x3c4650, 0x9a8c5a]
};
/* a warship the raiders took (plan item 19): their colours over a hull left to rust, patched with whatever they had */
const CAPTURED_PAL = Object.assign({}, RAIDER_PAL, {
  hull: 0x6f6152,
  hull2: 0x4b4038,
  plate: 0x8c4f2e,
  rust: 0x7a3a1e,
  scorch: 0x2b2622
});
const CONSORTIUM_PAL = {
  hull: 0xe4e7ea,
  hull2: 0xb4bac1,
  plate: 0xd0d4d9,
  accent: 0x1a8a84,
  warn: 0xd2a63a,
  metal: 0x8b9199,
  foil: 0xd4b05a,
  foilW: 0xe2e4e6,
  glass: 0x0c2434,
  lamp: 0xd8f0ff
};
const COVENANT_PAL = {
  hull: 0x8b7b62,
  hull2: 0x5d5343,
  plate: 0x9d8d71,
  accent: 0x7c2020,
  warn: 0xc8982c,
  metal: 0x6a645a,
  foil: 0xa8884a,
  foilW: 0xa9a394,
  lamp: 0xffd08a,
  rad: 0x2e2a28
};

/* ===== Weapons on mounts (the user, 2026-12-13) =====
   A turret stands on a **mount of a size — S, M or L** — and a mount takes any weapon of its size: that is a refit, and it
   shows. What is built into a hull is not changed: a railgun, the missile cells (they are improved — more reach, more
   harm — and so are drives and the rest: none of that shows outside).
   A weapon: { size, name, slew (how fast it turns), y0 (its barbette's height: the turning part stands on it), pivot (where
   its guns lift, from the turning part's origin), parts(P, mat) → { house, gun } geometry: the house turns about its +Y,
   the guns lift about z; +X where it looks at rest }. A mount's barbette (`barbette`) is the hull's, the same for every
   weapon of its size. */
const MOUNTS = { S: { r: 2.2, h: 0.9 }, M: { r: 3.7, h: 1.3 }, L: { r: 7.6, h: 2.2 } };
function barbette(P, size) {
  const M = MOUNTS[size];
  HULL.at(HULL.m4(0, 0, 0, 0, 0, Math.PI / 2), () => {
    HULL.cyl(0, M.h, M.r, M.r * 0.89, size === 'L' ? 28 : 16, P.hull2, HK.paint, 0, 2);
    HULL.ring((0.1 * M.r) / 2.2, M.r * 1.02, (0.12 * M.r) / 2.2, size === 'L' ? 28 : 16, 5, P.warn, HK.mark);
  });
  if (size === 'L')
    for (let k = 0; k < 8; k++)
      HULL.at(HULL.m4(0, 0, 0, 0, (k * TAU) / 8, 0), () => HULL.wedge(8.6, 0, 0, 2.4, 1.8, 0.1, 1.6, P.plate));
}
/* a weapon's parts made k times the size (an L mount's launcher and point defence are the M ones grown): the faces' own metres grow with them */
function grown(pr, k) {
  const f = g => {
    g.scale(k, k, k);
    const a = g.attributes.aKit;
    for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * k, a.getY(i) * k);
    return g;
  };
  return { house: f(pr.house), gun: f(pr.gun) };
}
const WEAPONS = {
  /* S — point defence: twin rapid guns in a small house */
  pdc: {
    size: 'S',
    name: 'Point-defence guns',
    slew: 1,
    pivot: [0.9, 0.95],
    parts(P, mat) {
      HULL.open(11);
      HULL.box(-0.25, 0.8, 0, 2.5, 1.5, 2.3, P.hull2);
      HULL.wedge(1.5, 0.05, 0, 1.0, 1.5, 0.75, 2.3, P.hull2); // the house and its sloped face
      HULL.wedge(-1.95, 0.05, 0, 0.9, 0.5, 1.5, 2.3, P.hull2);
      HULL.box(-0.3, 1.66, 0, 1.5, 0.22, 1.5, P.plate); // the back slope, a roof plate
      for (const s of [-1, 1]) {
        HULL.box(0.2, 0.85, s * 1.28, 1.9, 1.1, 0.26, P.plate);
        HULL.at(HULL.m4(-0.9, 0.9, s * 1.5, 0, (Math.PI / 2) * s, 0), () =>
          HULL.cyl(0, 0.5, 0.62, 0.62, 12, P.metal, HK.metal)
        );
      } // cheeks, ammunition drums
      HULL.box(-0.7, 1.95, 0.55, 0.5, 0.36, 0.5, P.glass, HK.glass);
      HULL.at(HULL.m4(-0.9, 1.75, -0.5, 0, 0, Math.PI / 2), () => HULL.cyl(0, 1.3, 0.05, 0.03, 5, P.dark, HK.dark)); // a sight, a whip
      const house = HULL.mesh(mat).geometry;
      HULL.open(12);
      for (const s of [-1, 1]) {
        HULL.at(HULL.m4(0, 0, s * 0.42), () => {
          HULL.cyl(-0.2, 3.6, 0.16, 0.12, 8, P.dark, HK.dark);
          HULL.cyl(3.6, 4.05, 0.2, 0.2, 8, P.metal, HK.metal);
          HULL.cyl(0.2, 1.5, 0.26, 0.26, 8, P.metal, HK.metal);
        });
      }
      HULL.box(0.5, 0, 0, 1.4, 0.5, 1.5, P.metal, HK.metal);
      return { house, gun: HULL.mesh(mat).geometry };
    }
  },
  /* S — a light missile rack: four tubes in a box on a yoke */
  rack: {
    size: 'S',
    name: 'Light missile rack',
    slew: 0.8,
    pivot: [0, 1.7],
    parts(P, mat) {
      HULL.open(13);
      HULL.at(HULL.m4(0, 0, 0, 0, 0, Math.PI / 2), () => HULL.cyl(0, 0.5, 1.5, 1.3, 14, P.metal, HK.metal));
      HULL.box(0, 0.75, 0, 1.6, 0.7, 2.8, P.hull2);
      for (const s of [-1, 1]) {
        HULL.box(0, 1.5, s * 1.5, 1.2, 1.9, 0.3, P.hull2);
        HULL.at(HULL.m4(0, 1.7, s * 1.72, Math.PI / 2, 0, 0), () =>
          HULL.at(HULL.m4(0, 0, 0, 0, 0, Math.PI / 2), () => HULL.cyl(-0.1, 0.12, 0.45, 0.45, 10, P.metal, HK.metal))
        );
      }
      HULL.box(-0.9, 1.2, 0, 0.5, 0.8, 1.2, P.plate);
      const house = HULL.mesh(mat).geometry;
      HULL.open(14);
      HULL.box(0.3, 0, 0, 3.4, 1.5, 2.5, P.hull);
      HULL.box(0.3, 0.78, 0, 3.0, 0.08, 2.1, P.plate);
      HULL.box(-0.6, 0, 0, 0.5, 1.56, 2.56, P.warn, HK.mark);
      for (const y of [-0.36, 0.36])
        for (const z of [-0.62, 0.62])
          HULL.at(HULL.m4(2.0, y, z), () => {
            HULL.cyl(-0.02, 0.06, 0.3, 0.3, 10, P.dark, HK.dark, 0, 2);
            HULL.ring(0.04, 0.31, 0.05, 10, 4, P.metal, HK.metal);
          });
      return { house, gun: HULL.mesh(mat).geometry };
    }
  },
  /* M — a medium gun: twin cannon in an armoured house */
  gun: {
    size: 'M',
    name: 'Twin cannon',
    slew: 0.6,
    pivot: [1.9, 1.5],
    parts(P, mat) {
      HULL.open(15);
      HULL.box(-0.3, 1.35, 0, 5.2, 2.5, 4.6, P.hull2);
      HULL.wedge(3.3, 0.1, 0, 2.0, 2.5, 1.2, 4.6, P.hull2);
      HULL.wedge(-3.8, 0.1, 0, 1.8, 1.0, 2.5, 4.6, P.hull2);
      HULL.box(-4.2, 0.9, 0, 1.4, 1.5, 3.4, P.plate);
      HULL.box(-0.4, 2.7, 0, 3.6, 0.24, 3.4, P.plate);
      for (const s of [-1, 1]) {
        HULL.box(0.2, 1.4, s * 2.42, 4.2, 1.9, 0.3, P.plate);
        HULL.box(-1.4, 2.95, s * 1.2, 0.8, 0.3, 0.8, P.dark, HK.dark);
        HULL.box(1.2, 1.9, s * 2.6, 0.7, 0.5, 0.2, P.glass, HK.glass);
      }
      HULL.box(0.6, 3.0, 0, 0.7, 0.5, 0.9, P.glass, HK.glass);
      HULL.at(HULL.m4(-2.2, 2.8, -1.4, 0, 0, Math.PI / 2), () => HULL.cyl(0, 2.6, 0.07, 0.03, 5, P.dark, HK.dark));
      HULL.box(-0.3, 0.14, 0, 5.6, 0.28, 5.0, P.metal, HK.metal);
      const house = HULL.mesh(mat).geometry;
      HULL.open(16);
      HULL.box(0.9, 0, 0, 1.6, 1.3, 3.4, P.metal, HK.metal);
      for (const s of [-1, 1])
        HULL.at(HULL.m4(0, 0, s * 0.95), () => {
          HULL.cyl(0.4, 3.4, 0.5, 0.42, 10, P.hull2, HK.paint);
          HULL.cyl(3.4, 8.6, 0.3, 0.24, 10, P.dark, HK.dark);
          HULL.cyl(8.6, 9.6, 0.4, 0.4, 10, P.metal, HK.metal);
          HULL.ring(9.1, 0.42, 0.07, 10, 4, P.dark, HK.dark);
        });
      return { house, gun: HULL.mesh(mat).geometry };
    }
  },
  /* M — a missile launcher: eight cells in a box that lifts */
  launcher: {
    size: 'M',
    name: 'Missile launcher',
    slew: 0.5,
    pivot: [0, 2.9],
    parts(P, mat) {
      HULL.open(17);
      HULL.at(HULL.m4(0, 0, 0, 0, 0, Math.PI / 2), () => HULL.cyl(0, 0.7, 2.8, 2.5, 16, P.metal, HK.metal));
      HULL.box(0, 1.1, 0, 2.6, 0.9, 5.2, P.hull2);
      for (const s of [-1, 1]) {
        HULL.box(0, 2.5, s * 2.8, 2.0, 3.0, 0.44, P.hull2);
        HULL.wedge(1.6, 1.0, s * 2.8, 1.2, 2.0, 0.2, 0.44, P.hull2);
        HULL.at(HULL.m4(0, 2.9, s * 3.06, Math.PI / 2, 0, 0), () =>
          HULL.at(HULL.m4(0, 0, 0, 0, 0, Math.PI / 2), () => HULL.cyl(-0.1, 0.14, 0.7, 0.7, 12, P.metal, HK.metal))
        );
      }
      HULL.box(-1.7, 1.9, 0, 0.8, 1.6, 2.4, P.plate);
      HULL.box(-1.7, 2.8, 0.6, 0.5, 0.36, 0.5, P.glass, HK.glass);
      const house = HULL.mesh(mat).geometry;
      HULL.open(18);
      HULL.box(0.4, 0, 0, 6.2, 2.6, 4.9, P.hull);
      HULL.box(0.4, 1.34, 0, 5.6, 0.1, 4.3, P.plate);
      HULL.box(-1.4, 0, 0, 0.6, 2.66, 4.96, P.warn, HK.mark);
      HULL.box(-2.9, 0, 0, 0.5, 2.0, 4.0, P.dark, HK.dark);
      for (const y of [-0.62, 0.62])
        for (let c = 0; c < 4; c++)
          HULL.at(HULL.m4(3.5, y, -1.74 + c * 1.16), () => {
            HULL.cyl(-0.02, 0.08, 0.46, 0.46, 10, P.dark, HK.dark, 0, 2);
            HULL.ring(0.05, 0.47, 0.06, 10, 4, P.metal, HK.metal);
          });
      return { house, gun: HULL.mesh(mat).geometry };
    }
  },
  /* L — the main battery of a battleship: three long guns in a great armoured house with rangefinder ears */
  heavy: {
    size: 'L',
    name: 'Heavy triple turret',
    slew: 0.3,
    pivot: [4.6, 2.9],
    parts(P, mat) {
      HULL.open(19);
      HULL.box(-1, 2.6, 0, 12, 4.6, 10.4, P.hull);
      HULL.wedge(7.6, 0.3, 0, 5.2, 4.6, 2.0, 10.4, P.hull);
      HULL.wedge(-8.6, 0.3, 0, 3.2, 2.4, 4.6, 10.4, P.hull);
      HULL.box(-9.6, 1.9, 0, 3.4, 2.8, 8.0, P.hull2);
      HULL.box(-1, 0.16, 0, 14, 0.32, 11.4, P.metal, HK.metal);
      HULL.box(-1.5, 4.98, 0, 9, 0.3, 8.2, P.plate);
      HULL.box(-1.5, 5.14, 0, 9.2, 0.06, 1.4, P.accent, HK.mark);
      for (const z of [-2.6, 2.6]) HULL.box(-3.5, 5.3, z, 1.5, 0.3, 1.5, P.dark, HK.dark);
      for (const s of [-1, 1]) {
        HULL.box(0.5, 2.7, s * 5.36, 9.5, 3.6, 0.36, P.plate);
        HULL.box(-2.5, 3.6, s * 6.6, 2.4, 1.4, 2.4, P.hull2);
        HULL.box(-2.5, 3.6, s * 7.86, 1.6, 0.9, 0.16, P.glass, HK.glass);
        HULL.box(3, 1.2, s * 5.56, 4, 0.8, 0.1, P.warn, HK.mark);
        for (let j = 0; j < 4; j++) HULL.box(-5 + j * 1.2, 2.2 + j * 0.0, s * 5.58, 0.12, 1.6, 0.08, P.dark, HK.dark);
      }
      HULL.box(1.5, 5.5, 2.4, 1.2, 0.8, 1.6, P.glass, HK.glass);
      HULL.at(HULL.m4(-5, 5.1, -3.4, 0, 0, Math.PI / 2), () => HULL.cyl(0, 5, 0.1, 0.04, 5, P.dark, HK.dark));
      HULL.at(HULL.m4(-5.6, 5.1, 3.2, 0, 0, Math.PI / 2), () => {
        HULL.cyl(0, 1.4, 0.3, 0.2, 8, P.metal, HK.metal);
        HULL.lathe(
          [
            [1.4, 0.2],
            [1.7, 0.9],
            [2.0, 1.3]
          ],
          12,
          P.plate,
          HK.paint
        );
      });
      const house = HULL.mesh(mat).geometry;
      HULL.open(20);
      HULL.box(2.2, 0, 0, 3.2, 2.6, 9.0, P.metal, HK.metal);
      HULL.wedge(4.6, -1.3, 0, 1.6, 2.6, 1.2, 9.0, P.metal, HK.metal);
      for (const z of [-2.9, 0, 2.9])
        HULL.at(HULL.m4(0, 0, z), () => {
          HULL.cyl(3.2, 5.2, 1.25, 1.05, 12, P.dark, HK.dark);
          HULL.cyl(5.2, 10, 0.9, 0.78, 12, P.hull2, HK.paint);
          HULL.cyl(10, 22, 0.62, 0.5, 12, P.dark, HK.dark);
          HULL.cyl(22, 23.6, 0.72, 0.72, 12, P.metal, HK.metal);
          for (const x of [13, 17, 22.8]) HULL.ring(x, 0.66, 0.1, 12, 4, P.metal, HK.metal);
        });
      return { house, gun: HULL.mesh(mat).geometry };
    }
  },
  /* L — a siege gun: one railgun in the same house, its rails braced far out */
  siege: {
    size: 'L',
    name: 'Siege railgun',
    slew: 0.22,
    pivot: [4.6, 2.9],
    parts(P, mat) {
      HULL.open(21);
      HULL.box(-1, 2.6, 0, 12, 4.6, 8.4, P.hull);
      HULL.wedge(7.6, 0.3, 0, 5.2, 4.6, 2.6, 8.4, P.hull);
      HULL.wedge(-8.6, 0.3, 0, 3.2, 2.4, 4.6, 8.4, P.hull);
      HULL.box(-10.4, 2.2, 0, 5, 3.4, 6.4, P.hull2);
      HULL.box(-1, 0.16, 0, 14, 0.32, 9.6, P.metal, HK.metal);
      HULL.box(-1.5, 4.98, 0, 9, 0.3, 6.4, P.plate);
      HULL.box(-1.5, 5.14, 0, 9.2, 0.06, 1.4, P.accent, HK.mark);
      for (const s of [-1, 1]) {
        HULL.box(0.5, 2.7, s * 4.36, 9.5, 3.6, 0.36, P.plate);
        for (let j = 0; j < 4; j++)
          HULL.at(HULL.m4(-7.4 + j * 2.6, 3.0, s * 4.9), () => HULL.cyl(0, 2.2, 0.8, 0.8, 10, P.metal, HK.metal));
        HULL.box(3, 1.2, s * 4.56, 4, 0.8, 0.1, P.warn, HK.mark);
      } // capacitor banks along its sides
      HULL.box(1.5, 5.5, 1.8, 1.2, 0.8, 1.6, P.glass, HK.glass);
      HULL.at(HULL.m4(-5, 5.1, -2.4, 0, 0, Math.PI / 2), () => HULL.cyl(0, 5, 0.1, 0.04, 5, P.dark, HK.dark));
      const house = HULL.mesh(mat).geometry;
      HULL.open(22);
      HULL.box(3, 0, 0, 4.8, 3.0, 4.4, P.hull2);
      HULL.wedge(6.2, -1.5, 0, 1.8, 3.0, 1.6, 4.4, P.hull2);
      for (const s of [-1, 1]) HULL.box(17, 0, s * 0.8, 24, 1.1, 0.7, P.dark, HK.dark);
      for (let x = 7; x <= 28; x += 4.2) HULL.box(x, 0, 0, 0.7, 1.9, 2.9, P.metal, HK.metal);
      HULL.box(29.4, 0, 0, 1.2, 2.2, 3.2, P.dark, HK.dark);
      HULL.box(17, 0.96, 0, 22, 0.14, 1.0, P.plate);
      return { house, gun: HULL.mesh(mat).geometry };
    }
  },
  /* S — a light gun: one long cannon in a narrow house (what "guns" are on a small mount) */
  auto: {
    size: 'S',
    name: 'Light cannon',
    slew: 0.9,
    pivot: [0.9, 1.0],
    parts(P, mat) {
      HULL.open(23);
      HULL.box(-0.2, 0.85, 0, 2.6, 1.6, 1.7, P.hull2);
      HULL.wedge(1.6, 0.05, 0, 1.0, 1.6, 0.8, 1.7, P.hull2);
      HULL.wedge(-1.95, 0.05, 0, 0.9, 0.6, 1.6, 1.7, P.hull2);
      HULL.box(-0.3, 1.76, 0, 1.6, 0.2, 1.2, P.plate);
      HULL.box(-0.5, 0.9, 1.05, 1.4, 1.1, 0.5, P.metal, HK.metal);
      HULL.box(-0.6, 2.0, -0.4, 0.5, 0.34, 0.5, P.glass, HK.glass);
      const house = HULL.mesh(mat).geometry;
      HULL.open(24);
      HULL.cyl(-0.2, 2.2, 0.3, 0.24, 8, P.hull2, HK.paint);
      HULL.cyl(2.2, 5.6, 0.17, 0.14, 8, P.dark, HK.dark);
      HULL.cyl(5.6, 6.2, 0.24, 0.24, 8, P.metal, HK.metal);
      HULL.box(0.5, 0, 0, 1.3, 0.6, 0.9, P.metal, HK.metal);
      return { house, gun: HULL.mesh(mat).geometry };
    }
  },
  /* M — point defence on a larger mount: four rapid guns, a pair to each side of a director */
  flak: {
    size: 'M',
    name: 'Quad point-defence mount',
    slew: 0.9,
    pivot: [1.2, 1.9],
    parts(P, mat) {
      HULL.open(25);
      HULL.at(HULL.m4(0, 0, 0, 0, 0, Math.PI / 2), () => HULL.cyl(0, 0.6, 3.0, 2.7, 16, P.metal, HK.metal));
      HULL.box(-0.4, 1.5, 0, 3.6, 2.0, 2.6, P.hull2);
      HULL.wedge(2.0, 0.5, 0, 1.2, 2.0, 1.0, 2.6, P.hull2);
      for (const s of [-1, 1]) {
        HULL.box(0.2, 1.9, s * 2.0, 2.6, 2.2, 0.36, P.plate);
        HULL.at(HULL.m4(-1.6, 1.5, s * 2.5, 0, (Math.PI / 2) * s, 0), () =>
          HULL.cyl(0, 0.8, 0.95, 0.95, 12, P.metal, HK.metal)
        );
      }
      HULL.box(-0.6, 2.9, 0, 1.4, 0.9, 1.4, P.plate);
      HULL.box(0.2, 3.0, 0, 0.3, 0.6, 1.0, P.glass, HK.glass);
      HULL.at(HULL.m4(-1.2, 3.3, 0.5, 0, 0, Math.PI / 2), () => HULL.cyl(0, 2.0, 0.06, 0.03, 5, P.dark, HK.dark));
      const house = HULL.mesh(mat).geometry;
      HULL.open(26);
      for (const s of [-1, 1])
        for (const y of [-0.38, 0.38])
          HULL.at(HULL.m4(0, y, s * 2.9), () => {
            HULL.cyl(-0.2, 4.6, 0.2, 0.15, 8, P.dark, HK.dark);
            HULL.cyl(4.6, 5.2, 0.25, 0.25, 8, P.metal, HK.metal);
            HULL.cyl(0.2, 1.8, 0.32, 0.32, 8, P.metal, HK.metal);
          });
      for (const s of [-1, 1]) HULL.box(0.5, 0, s * 2.9, 1.6, 1.3, 0.9, P.metal, HK.metal);
      HULL.box(0, 0, 0, 0.7, 0.7, 5.0, P.metal, HK.metal);
      return { house, gun: HULL.mesh(mat).geometry };
    }
  },
  /* L — the M launcher and the M point defence, twice the size */
  salvo: {
    size: 'L',
    name: 'Great missile launcher',
    slew: 0.3,
    pivot: [0, 5.8],
    parts(P, mat) {
      return grown(WEAPONS.launcher.parts(P, mat), 2);
    }
  },
  bastion: {
    size: 'L',
    name: 'Point-defence battery',
    slew: 0.6,
    pivot: [2.4, 3.8],
    parts(P, mat) {
      return grown(WEAPONS.flak.parts(P, mat), 2);
    }
  }
};
for (const k in WEAPONS) WEAPONS[k].key = k;
/* **what a mount is for** (the user, 2026-12-15: point defence too, and a choice of what goes where): three roles, and the weapon of each on a mount of each size.
   A ship's mounts are in three groups along her (`ship.groups`: bow, midships, stern) and a group is refitted whole (`ship.fitGroup`). */
const ROLES = {
  guns: { S: 'auto', M: 'gun', L: 'heavy' },
  missiles: { S: 'rack', M: 'launcher', L: 'salvo' },
  pd: { S: 'pdc', M: 'flak', L: 'bastion' }
};
for (const r in ROLES) for (const s in ROLES[r]) WEAPONS[ROLES[r][s]].role = r;
WEAPONS.siege.role = 'guns';
/* what a mount of a size takes; the first is what it carries unless a class says otherwise */
const FITS = { S: ['pdc', 'rack'], M: ['gun', 'launcher'], L: ['heavy', 'siege'] };

let RCS_NOW = null; // the blocks of the ship being written (shipBegin … shipEnd)
/* a reaction-control block on the hull: a housing and its small nozzles (in a face's frame: +Y out) */
function rcsBlock(P) {
  if (RCS_NOW) RCS_NOW.push(HULL.T.clone()); // where it stands on the ship: js/fleet.js lights the jets that turn her
  HULL.box(0, 0.45, 0, 1.5, 0.9, 1.5, P.hull2);
  const N = m =>
    HULL.at(m, () => {
      HULL.cyl(0, 0.7, 0.16, 0.36, 8, P.dark, HK.dark, 0, 0);
      HULL.cyl(0.03, 0.7, 0.14, 0.34, 8, 0x000000, HK.dark, 0, 0, true);
      HULL.cyl(0.02, 0.04, 0.15, 0.15, 8, 0x000000, HK.dark, 0, 2);
    }); // black inside (the user, 2026-12-13): the bore and its bottom take no light
  N(HULL.m4(0.75, 0.5, 0));
  N(HULL.m4(-0.75, 0.5, 0, 0, Math.PI, 0));
  N(HULL.m4(0, 0.5, 0.75, 0, -Math.PI / 2, 0));
  N(HULL.m4(0, 0.5, -0.75, 0, Math.PI / 2, 0));
  N(HULL.m4(0, 0.9, 0, 0, 0, Math.PI / 2));
}
/* a hatch on the hull: a raised plate with a marked edge (in a face's frame) */
function hatch(P, w, d, col) {
  HULL.box(0, 0.09, 0, w, 0.18, d, col || P.plate);
  for (const s of [-1, 1]) HULL.box(s * (w / 2 - 0.12), 0.2, 0, 0.14, 0.05, d * 0.86, P.warn, HK.mark);
  HULL.box(0, 0.24, d * 0.32, w * 0.3, 0.12, 0.2, P.dark, HK.dark);
}

/* ===== A ship in the making: `B` gathers what the sections write and ask for; `shipEnd` makes the ship of it ===== */
function shipBegin(key, name, pal, seed) {
  const P = Object.assign({}, FLEET_PAL, pal),
    U = hullUniforms(),
    mat = hullMaterial(U);
  /* her own palette's four paints are her slots, and her uniforms start as them (2026-12-16): a ship of any palette looks as written until her
     uniforms are changed (a scheme: the fleet's ships only, js/group.js) */
  const slots = (HULL.slots = new Map([
    [P.hull, 1],
    [P.hull2, 2],
    [P.plate, 3],
    [P.accent, 4]
  ])); // (put back to the fleet's at `shipEnd`; her weapons made later take hers again: `arm`)
  U.c1.value.set(P.hull);
  U.c2.value.set(P.hull2);
  U.c3.value.set(P.plate);
  U.c4.value.set(P.accent);
  const B = {
    key,
    name,
    P,
    U,
    mat,
    g: new THREE.Group(),
    tris0: HULL.tris,
    TUR: [],
    dish: [],
    lampDef: [],
    plume: [],
    dyn: [],
    rcs: [],
    slots
  };
  RCS_NOW = B.rcs;
  /* a mount: a frame on the hull (+Y out), in the frame being written; `size` S (the default), M or L — or a number: an S mount
     that much smaller, for a small hull; `kind`: the weapon it carries at first (else the first of its size) */
  B.spot = (m, size, kind, big) => {
    const w = HULL.T.clone().multiply(m),
      p = new V3(),
      q = new THREE.Quaternion(),
      s = new V3(),
      k = typeof size === 'number' ? size : big || 1,
      sz = typeof size === 'string' ? size : 'S';
    w.decompose(p, q, s); // big: a mount larger than its size's usual (a battleship's main battery grows with the ship)
    B.TUR.push({ m: new THREE.Matrix4().compose(p, q, new V3(k, k, k)), size: sz, kind: kind || FITS[sz][0], k });
  };
  B.lamp = (x, y, z, col, size, blink) => {
    const p = new V3(x, y, z).applyMatrix4(HULL.T);
    B.lampDef.push([p.x, p.y, p.z, col, size, blink]);
  };
  B.dishAt = m => B.dish.push(HULL.T.clone().multiply(m));
  HULL.open(seed);
  return B;
}
const _one = new V3(1, 1, 1);
function shipEnd(B, o) {
  const { P, U, mat, g } = B,
    turrets = [],
    dishes = [],
    lamps = [],
    plumes = [];
  for (const t of B.TUR) HULL.at(t.m, () => barbette(P, t.size)); // the mounts' barbettes are the hull's
  const hull = HULL.mesh(mat);
  hull.name = 'hull';
  g.add(hull);
  RCS_NOW = null;
  /* the missile cells' lids (the user, 2026-12-16: a launch from them, the lids opening): one instanced mesh, each lid hinged on its cell's edge */
  const cells = o.lids === false ? [] : (B.cells || []).map(m => ({ m, a: 0, want: 0 }));
  let lids = null; // lids: false — a station's or a platform's cells, which never fire a salvo: no lids of their own (their mouths baked shut)
  if (cells.length) {
    HULL.open(12);
    HULL.box(0, 0.07, 1.3, 3.6, 0.14, 2.6, P.plate);
    for (const s of [-1, 1]) HULL.box(s * 1.68, 0.16, 1.3, 0.14, 0.04, 2.24, P.warn, HK.mark);
    lids = new THREE.InstancedMesh(HULL.mesh(mat).geometry, mat, cells.length);
    lids.castShadow = lids.receiveShadow = true;
    lids.frustumCulled = false;
    lids.name = 'lids';
    g.add(lids);
  }
  const _lm = new THREE.Matrix4(),
    _lt = new THREE.Matrix4(),
    lidsAt = () => {
      if (!lids) return;
      cells.forEach((c, i) =>
        lids.setMatrixAt(
          i,
          _lm
            .copy(c.m)
            .multiply(_lt.makeTranslation(0, 0.2, -1.3))
            .multiply(_lt.makeRotationX(-c.a * 1.75))
        )
      );
      lids.instanceMatrix.needsUpdate = true;
    };
  lidsAt();
  /* the weapons on the mounts: every weapon of a kind is one instanced mesh for its houses and one for its guns (a flagship
     has over thirty turrets: two draws a kind, not two a turret). `arm()` makes them from what the mounts carry now. */
  const parts = {},
    armed = [];
  B.TUR.forEach((t, k) => turrets.push({ mount: t, a: 0, e: 0.15, ta: 0, te: 0.15, wait: k * 1.7, ft: 99, cyc: 3 }));
  const arm = () => {
    for (const a of armed) {
      g.remove(a.house, a.gun);
      a.house.dispose();
      a.gun.dispose();
    }
    armed.length = 0;
    const by = {};
    turrets.forEach(t => (by[t.mount.kind] = by[t.mount.kind] || []).push(t));
    const keep = HULL.slots;
    HULL.slots = B.slots || keep; // (her weapons in her own palette's slots, whoever was written last)
    for (const kind in by) {
      const W = WEAPONS[kind],
        pr = parts[kind] || (parts[kind] = W.parts(P, mat)),
        n = by[kind].length,
        mk = geo => {
          const im = new THREE.InstancedMesh(geo, mat, n);
          im.castShadow = im.receiveShadow = true;
          im.frustumCulled = false;
          g.add(im);
          return im;
        };
      if (pr.tip == null) {
        pr.gun.computeBoundingBox();
        pr.tip = pr.gun.boundingBox.max.x;
      } // (the barrels' ends: where a shot leaves — the user, 2026-12-18: tracers began behind the gun)
      const a = { W, list: by[kind], house: mk(pr.house), gun: mk(pr.gun), tip: pr.tip };
      a.list.forEach((t, i) => {
        t.arm = a;
        t.i = i;
      });
      armed.push(a);
    }
    HULL.slots = keep;
    place();
  };
  const _mh = new THREE.Matrix4(),
    _mg = new THREE.Matrix4(),
    _mt = new THREE.Matrix4();
  /* **a gun's recoil and its reload** (the user, 2026-12-17: for the camera on the great guns): the barrels thrown back at the shot and run out
     again over most of a second; then brought to the loading angle (`ELOAD`), held while the round is rammed, and raised to the target again
     before the next — for the eye only: what the gun is laid on (`t.e`) and when it may fire are as they were */
  const RECOIL = { L: 3.2, M: 1.3, S: 0 },
    ELOAD = 0.09,
    recoil = t => {
      const r = t.arm.W.role === 'guns' ? RECOIL[t.mount.size] : 0;
      if (!r || t.ft > 1.2) return 0;
      return t.ft < 0.06 ? (r * t.ft) / 0.06 : r * Math.pow(Math.max(0, 1 - (t.ft - 0.06) / 1.0), 2);
    },
    laidAt = t => {
      if (t.arm.W.role !== 'guns' || t.mount.size === 'S' || !(t.ft < t.cyc)) return t.e;
      const c = t.cyc,
        w = smoothstep(0.22 * c, 0.42 * c, t.ft) * (1 - smoothstep(0.68 * c, 0.94 * c, t.ft));
      return t.e + (ELOAD - t.e) * w;
    };
  const place = () => {
    for (const a of armed) {
      for (const t of a.list) {
        _mh
          .copy(t.mount.m)
          .multiply(_mt.makeTranslation(0, MOUNTS[t.mount.size].h, 0))
          .multiply(_mt.makeRotationY(t.a));
        a.house.setMatrixAt(t.i, _mh);
        _mg
          .copy(_mh)
          .multiply(_mt.makeTranslation(a.W.pivot[0], a.W.pivot[1], 0))
          .multiply(_mt.makeRotationZ(t.ev == null ? t.e : t.ev));
        const rc = recoil(t);
        if (rc) _mg.multiply(_mt.makeTranslation(-rc, 0, 0));
        a.gun.setMatrixAt(t.i, _mg);
      }
      a.house.instanceMatrix.needsUpdate = a.gun.instanceMatrix.needsUpdate = true;
    }
  };
  arm();
  if (B.dish.length) {
    // dishes: one geometry, a mast each in a mesh of its own (static)
    HULL.open(9);
    HULL.lathe(
      [
        [0, 0.25],
        [0.35, 1.3],
        [0.8, 2.0],
        [1.2, 2.35]
      ],
      18,
      P.hull,
      HK.paint
    );
    HULL.lathe(
      [
        [0, 0.2],
        [0.35, 1.25],
        [0.8, 1.95],
        [1.2, 2.3]
      ],
      18,
      P.plate,
      HK.paint,
      0,
      true
    );
    HULL.cyl(0, 2.0, 0.07, 0.05, 5, P.metal, HK.metal);
    HULL.cyl(-1.2, 0, 0.22, 0.22, 8, P.metal, HK.metal);
    const dg = HULL.mesh(mat).geometry;
    HULL.open(10);
    for (const m of B.dish)
      HULL.at(m, () =>
        HULL.at(HULL.m4(0, 0, 0, 0, 0, Math.PI / 2), () => HULL.cyl(0, 2.2, 0.3, 0.22, 8, P.metal, HK.metal))
      );
    g.add(HULL.mesh(mat));
    B.dish.forEach((m, k) => {
      const dm = new THREE.Mesh(dg, mat),
        piv = new THREE.Group(),
        mast = new THREE.Group();
      dm.castShadow = dm.receiveShadow = true;
      mast.applyMatrix4(m);
      piv.position.y = 2.2;
      dm.rotation.z = Math.PI / 2;
      piv.add(dm);
      mast.add(piv);
      g.add(mast);
      dishes.push({ piv, a: 0.4, ta: 0.4, wait: 3 + k * 5 });
    });
  }
  const dyn = B.dyn.map(d => {
    const node = d.make();
    g.add(node);
    return { node, tick: d.tick };
  }); // a class's own moving parts (a drum, a crane)
  for (const [x, y, z, col, size, blink] of B.lampDef) {
    const s = new THREE.Sprite(
      glowBlend(
        new THREE.SpriteMaterial({
          map: TEX.glow,
          color: new THREE.Color(col).multiplyScalar(2.5),
          depthWrite: false,
          transparent: true
        })
      )
    );
    s.position.set(x, y, z);
    s.scale.setScalar(size);
    g.add(s);
    lamps.push({ s, blink });
  }
  for (const [x, y, z, r, len] of B.plume) {
    const p = plumeMesh(U, r, len, [x, y, z]);
    p.position.set(x, y, z);
    g.add(p);
    plumes.push(p);
  }
  /* its length and the radius that holds all of it, measured (a part that swings — a crane, a dish — gets a little room) */
  g.updateMatrixWorld(true);
  let lo = 1e9,
    hi = -1e9,
    far = 0;
  const _v = new V3();
  g.traverse(n => {
    if (!n.isMesh || !n.geometry.attributes.aKit) return;
    const p = n.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      _v.fromBufferAttribute(p, i).applyMatrix4(n.matrixWorld);
      lo = Math.min(lo, _v.x);
      hi = Math.max(hi, _v.x);
      far = Math.max(far, _v.length());
    }
  });
  for (const t of turrets) {
    const r = t.mount.m.elements,
      d = Math.hypot(r[12], r[13], r[14]) + (t.mount.size === 'L' ? 30 : t.mount.size === 'M' ? 11 : 5) * t.mount.k;
    far = Math.max(far, d);
  } // a gun trained outboard
  const S = {
    key: B.key,
    name: B.name,
    group: g,
    U,
    len: hi - lo,
    cx: (hi + lo) / 2,
    rcs: B.rcs,
    R: Math.ceil(far * 1.04 + 1),
    mounts: B.TUR,
    turrets,
    dishes,
    lamps,
    plumes,
    plume: plumes[0],
    tris: Math.round(HULL.tris - B.tris0),
    meshes: 0,
    heat: 0.12,
    drive: 0
  };
  g.traverse(n => {
    if (n.isMesh) S.meshes++;
  });
  /* dt seconds on; st: { drive 0…1, alert, T } */
  S.cells = cells;
  /* a cell's mouth and the way out of it (the ship's frame) */
  S.cellAt = (i, p, n) => {
    const e = cells[i].m.elements;
    p.set(e[12] + e[4] * 1.2, e[13] + e[5] * 1.2, e[14] + e[6] * 1.2);
    n.set(e[4], e[5], e[6]).normalize();
    return p;
  };
  /* her turn, felt from her pose frame to frame (her own frame), eased: the plumes bend by it (plan item 17); a leap — she was put
     somewhere, or taken aboard — is no turn */
  const qPrev = g.quaternion.clone(),
    spin = new V3(),
    TAIL = 2.2 / Math.max(1, ...B.plume.map(p => p[4]));
  S.tick = (dt, st) => {
    if (plumes.length && dt > 0) {
      _qd.copy(qPrev).invert().multiply(g.quaternion);
      const w = clamp(_qd.w, -1, 1),
        sn = Math.sqrt(1 - w * w);
      let ang = 2 * Math.acos(Math.abs(w));
      if (sn > 1e-7 && ang < 0.4) _vw.set(_qd.x, _qd.y, _qd.z).multiplyScalar(((w < 0 ? -1 : 1) * ang) / sn / dt);
      else _vw.set(0, 0, 0);
      qPrev.copy(g.quaternion);
      if (!(st.drive > 0)) _vw.set(0, 0, 0); // her drive put out: what is left of the plume is no longer fed — it does not bend as she turns (a boat turning at her stop bent it round a rock)
      spin.lerp(_vw, Math.min(1, dt * 5));
      U.spin.value.copy(spin).multiplyScalar(TAIL);
    }
    if (cells.length) {
      let moved = false;
      for (const c of cells)
        if (c.a !== c.want) {
          c.a += clamp(c.want - c.a, -dt / 0.7, dt / 0.7);
          moved = true;
        }
      if (moved) lidsAt();
    }
    S.drive += clamp((st.drive || 0) - S.drive, -dt / 1.2, dt / 0.5);
    S.heat += (0.12 + 0.88 * S.drive - S.heat) * Math.min(1, dt / (S.drive > S.heat ? 4 : 14)); // the nozzle lights at once, the radiators warm and cool slowly
    U.drive.value = S.drive;
    U.heat.value = S.heat;
    for (const p of plumes) p.visible = S.drive > 0.003;
    for (const t of turrets) {
      t.ft += dt;
      {
        const want = laidAt(t),
          r = (t.mount.size === 'L' ? 0.5 : 0.9) * dt;
        t.ev = t.ev == null ? want : t.ev + clamp(want - t.ev, -r, r);
      } // (what is seen eases to it: a shot before the reload is over no longer snaps the barrels up — the user, 2026-12-17)
      // at rest a slow sweep of the sky now and then; never a jump. A larger weapon turns slower
      /* a fight (js/battle.js): the point the small mounts (aimS) or the rest (aimL) train on, in the ship's frame; a mount that cannot bear on it sweeps as ever */
      const aim = t.arm.W.role === 'pd' ? st.aimS : st.aimL;
      t.bear = false;
      if (aim) {
        _v.copy(aim).applyMatrix4(t.inv || (t.inv = t.mount.m.clone().invert()));
        _v.y -= MOUNTS[t.mount.size].h;
        const hz = Math.hypot(_v.x, _v.z),
          te = Math.atan2(_v.y, hz);
        if (hz + Math.abs(_v.y) > 2) {
          let ta = Math.atan2(-_v.z, _v.x);
          ta += Math.round((t.a - ta) / TAU) * TAU;
          t.ta = ta;
          if (te > -0.05) {
            t.te = Math.min(te, 1.45);
            t.bear = true;
          } else t.te = 0.02; // (the target under her deck: trained on its bearing all the same, laid as low as she goes — the user, 2026-12-17: one turret looked elsewhere)
          t.wait = 1.5;
        }
      }
      if (!t.bear && (t.wait -= dt) <= 0) {
        if (st.alert) {
          t.ta = clamp(t.a + (HULL.rnd() - 0.5) * 3, -2.5, 2.5);
          t.te = 0.05 + HULL.rnd() * (t.mount.size === 'L' ? 0.5 : 0.9);
          t.wait = (4 + HULL.rnd() * 6) / t.arm.W.slew;
        } // on alert with nothing in reach (a rich claim, the skiffs kilometres off — the user, 2026-12-17: they whirled once a second): a watchful look about every few seconds
        else {
          if (HULL.rnd() < 0.6) {
            t.ta = clamp(t.a + (HULL.rnd() - 0.5) * 2, -2.5, 2.5);
            t.te = 0.05 + HULL.rnd() * (t.mount.size === 'L' ? 0.3 : 0.6);
          }
          t.wait = (15 + HULL.rnd() * 30) / Math.sqrt(t.arm.W.slew);
        }
      } // at rest (the user, 2026-12-17: too quick, too often): now and then, a short way, slowly; two in five stay as they are
      const k = (st.alert ? 2.2 : 0.16) * dt * t.arm.W.slew;
      t.a += clamp(t.ta - t.a, -k, k);
      t.e += clamp(t.te - t.e, -k * 0.7, k * 0.7);
      t.on = t.bear && Math.abs(t.ta - t.a) < 0.05 && Math.abs(t.te - t.e) < 0.05; // laid on it
    }
    place();
    for (const d of S.still ? [] : dishes) {
      if ((d.wait -= dt) <= 0) {
        d.ta = (HULL.rnd() - 0.5) * 2.4;
        d.wait = 10 + HULL.rnd() * 20;
      }
      d.a += clamp(d.ta - d.a, -0.12 * dt, 0.12 * dt);
      d.piv.rotation.set(0, d.a * 0.6, d.a);
    }
    if (!S.still) for (const d of dyn) d.tick(d.node, dt, st, S); // (still: abandoned — nothing turns, js/poi.js)
    for (const l of lamps)
      if (S.still) l.s.visible = false;
      else if (l.blink) {
        const ph = ((st.T || 0) / l.blink[0] + l.blink[2]) % 1;
        l.s.visible = ph < l.blink[1];
      }
  };
  /* the way a turret's barrels (or a launcher's rails) point (the ship's frame): a missile leaves along it (js/battle.js) */
  S.bore = (t, out) => {
    _mh.copy(t.mount.m).multiply(_mt.makeRotationY(t.a)).multiply(_mt.makeRotationZ(t.e));
    return out.set(1, 0, 0).transformDirection(_mh);
  };
  /* a gun of hers has fired (js/battle.js): her recoil and her reload's cycle (`cyc` s) begin */
  S.fired = (t, cyc) => {
    t.ft = 0;
    t.cyc = Math.max(0.8, cyc || 3);
  };
  /* where a turret's muzzle is (the ship's frame) */
  S.muzzle = (t, out) => {
    _mh
      .copy(t.mount.m)
      .multiply(_mt.makeTranslation(0, MOUNTS[t.mount.size].h, 0))
      .multiply(_mt.makeRotationY(t.a))
      .multiply(_mt.makeTranslation(t.arm.W.pivot[0], t.arm.W.pivot[1], 0))
      .multiply(_mt.makeRotationZ(t.ev == null ? t.e : t.ev));
    return out.set(t.arm.tip, 0, 0).applyMatrix4(_mh);
  };
  /* a refit: mount i takes another weapon of its size (the next one, unless named); every mount at once with refitAll */
  S.refit = (i, kind) => {
    const t = B.TUR[i],
      opts = FITS[t.size];
    t.kind =
      kind && WEAPONS[kind] && WEAPONS[kind].size === t.size ? kind : opts[(opts.indexOf(t.kind) + 1) % opts.length];
    arm();
    return t.kind;
  };
  S.refitAll = () => {
    for (const t of B.TUR) {
      const opts = FITS[t.size];
      t.kind = opts[(opts.indexOf(t.kind) + 1) % opts.length];
    }
    arm();
  };
  S.fit = () => B.TUR.map(t => t.kind);
  /* the mounts in three groups along her, bow to stern (two or one on a ship with so few; mounts abreast stay together); a group takes a role whole */
  {
    const o = B.TUR.map((t, i) => [t.m.elements[12], i]).sort((a, b) => b[0] - a[0]),
      n = Math.min(3, o.length),
      cuts = [0];
    for (let k = 1; k < n; k++) {
      let c = Math.round((k * o.length) / n);
      while (c < o.length && c > 0 && Math.abs(o[c][0] - o[c - 1][0]) < 0.5) c++;
      cuts.push(Math.max(c, cuts[cuts.length - 1]));
    }
    cuts.push(o.length);
    S.groups = [];
    for (let k = 0; k < n; k++) {
      const g = o.slice(cuts[k], cuts[k + 1]).map(a => a[1]);
      if (g.length) S.groups.push(g);
    }
  }
  S.fitGroup = (gi, role) => {
    const G = S.groups[gi],
      Rl = ROLES[role];
    if (!G || !Rl) return false;
    for (const i of G) B.TUR[i].kind = Rl[B.TUR[i].size];
    arm();
    return true;
  };
  S.roleOf = gi => {
    const c = {};
    let best = null;
    for (const i of S.groups[gi] || []) {
      const r = WEAPONS[B.TUR[i].kind].role;
      c[r] = (c[r] || 0) + 1;
      if (!best || c[r] > c[best]) best = r;
    }
    return best;
  };
  /* everything of the ship let go (the weapons' parts not in use too) */
  S.dispose = () => {
    const mats = new Set(),
      geos = new Set();
    g.traverse(n => {
      if (n.geometry && !n.isSprite) geos.add(n.geometry);
      if (n.material) mats.add(n.material);
    });
    for (const k in parts) {
      geos.add(parts[k].house);
      geos.add(parts[k].gun);
    }
    for (const a of armed) {
      a.house.dispose();
      a.gun.dispose();
    }
    if (lids) lids.dispose();
    geos.forEach(x => x.dispose());
    mats.forEach(x => {
      if (!x.userData.keep) x.dispose();
    });
    if (g.parent) g.parent.remove(g);
  }; // keep: a material shared by more than this (the rocks': js/sets.js)
  HULL.slots = HULL.FLEET_SLOTS; // (what is written next, outside a ship — a flagship's module, a station's kid — is the fleet's again)
  return S;
}

/* ===== Sections. Each writes into the hull being made; x along the ship ===== */
/* the armoured hull lofted through stations (low x first); returns it for the parts that sit on its flats */
function secCitadel(B, S, n) {
  const H = HULL.loft(S, n || 8, B.P.hull);
  H.on = (x, i, fn, off) => HULL.at(HULL.side(H, x, i, off), fn);
  H.w = (x, i) => HULL.span(H, x, i);
  return H;
}
/* the bow's sensor head under a glass dome, whips round it; k its size */
function secBow(B, x, k) {
  const P = B.P;
  HULL.at(HULL.sc(x, 0, 0, k), () => {
    HULL.cyl(0, 1.1, 2.0, 1.7, 10, P.metal, HK.metal);
    HULL.lathe(
      [
        [1.1, 1.7],
        [2, 1.45],
        [2.7, 0.9],
        [3.1, 0.01]
      ],
      12,
      P.glass,
      HK.glass
    );
    for (const [y, z] of [
      [2.2, 2.6],
      [-2.2, 2.6],
      [2.2, -2.6],
      [-2.2, -2.6]
    ])
      HULL.at(HULL.m4(0, y, z), () => HULL.cyl(-3.5, 6, 0.08, 0.03, 5, P.dark, HK.dark, 0, 0));
  });
}
/* painted bands round the hull: [x, width, colour] */
function secBands(B, H, list) {
  for (const [x, w, col] of list)
    for (let i = 0; i < H.n; i++) H.on(x, i, () => HULL.box(0, 0.04, 0, w, 0.08, H.w(x, i), col, HK.mark));
}
/* a railgun along the hull: a housing L long from x0, capacitor banks beside it, twin rails out to `tip`; y the hull's surface there; up −1 for one slung below */
function secRailgun(B, x0, L, y, tip, nCap, up) {
  const P = B.P,
    t = tip - x0;
  HULL.at(HULL.m4(x0, y * (up || 1), 0, up < 0 ? Math.PI : 0, 0, 0), () => {
    HULL.box(L / 2, 1.15, 0, L, 2.3, 3.4, P.hull2);
    HULL.wedge(L + 4.5, 0, 0, 9, 3.45, 0.5, 3.4, P.hull2);
    HULL.wedge(-1.8, 0, 0, 3.6, 0.3, 3.45, 3.4, P.hull2);
    for (const s of [-1, 1]) {
      HULL.box((L - 21 + t) / 2, 1.0, s * 0.62, t - (L - 21), 0.7, 0.5, P.dark, HK.dark);
      for (let k = 0; k < nCap; k++)
        HULL.at(HULL.m4(6 + k * 3.6, 0.8, s * 2.7), () => HULL.cyl(0, 2.9, 0.85, 0.85, 10, P.metal, HK.metal));
      HULL.box(5.1 + (nCap * 3.6 + 1.8) / 2, 0.15, s * 2.7, nCap * 3.6 + 1.8, 0.3, 2.0, P.plate);
    }
    for (const x of [t - 13, t - 7, t - 1.5]) HULL.box(x, 1.0, 0, 0.5, 1.3, 2.1, P.metal, HK.metal);
    HULL.box(t + 0.4, 1.0, 0, 0.9, 1.5, 2.4, P.dark, HK.dark);
    for (let k = 0; k < Math.floor((L - 2) / 8); k++)
      HULL.box(4 + k * 8, 2.35, 0, 5.2, 0.14, 2.6, k % 2 ? P.plate : P.hull2); // plates on the housing's roof
  });
}
/* torpedo cells: hatches in rows on the given flats */
function secCells(B, H, flats, x0, n, rows, step) {
  for (const i of flats)
    for (let r = 0; r < rows; r++)
      for (let k = 0; k < n; k++)
        H.on(x0 + k * (step || 4.4), i, () =>
          HULL.at(HULL.m4(0, 0, (r - (rows - 1) / 2) * 3.2), () => {
            hatch(B.P, 3.6, 2.6);
            HULL.box(0, 0.185, 0, 3.2, 0.02, 2.2, B.P.dark, HK.dark);
            (B.cells || (B.cells = [])).push(HULL.T.clone());
          })
        );
} // the cell's mouth dark under its lid (shipEnd: the lids, which open for a launch)
/* viewports: lit slits of the decks behind them */
function secPorts(B, H, flats, x0, n, rows, step) {
  for (const i of flats)
    for (let k = 0; k < n; k++)
      for (let r = 0; r < rows; r++)
        H.on(x0 + k * (step || 3.3), i, () =>
          HULL.box(0, 0.03, (r - 0.5) * 2.6 + 1.2, 0.9, 0.06, 0.32, B.P.lamp, HK.glow)
        );
}
/* an airlock with its lamp, a service hatch */
function secHatches(B, H, flats, xAir, xSvc) {
  const P = B.P;
  for (const i of flats) {
    H.on(xAir, i, () => {
      hatch(P, 2.6, 2.6);
      HULL.box(2.2, 0.25, 0, 0.3, 0.5, 0.3, P.lamp, HK.glow);
    });
    if (xSvc != null) H.on(xSvc, i, () => HULL.at(HULL.m4(0, 0, -2.6), () => hatch(P, 4.2, 1.6, P.hull2)));
  }
}
/* a docking collar (in a face's frame, +Y out), lamps round it; k its size */
function dockCollar(P, k) {
  HULL.at(HULL.sc(0, 0, 0, k || 1), () => {
    HULL.at(HULL.m4(0, 0, 0, 0, 0, Math.PI / 2), () => {
      HULL.cyl(0, 1.3, 2.7, 2.4, 20, P.metal, HK.metal, 0, 0);
      HULL.cyl(1.3, 1.5, 2.4, 2.4, 20, P.dark, HK.dark, 0, 2);
      HULL.ring(1.3, 2.55, 0.16, 20, 6, P.warn, HK.mark);
    });
    for (const [a, b] of [
      [4, 0],
      [-4, 0],
      [0, 4],
      [0, -4]
    ])
      HULL.box(a, 0.1, b, 0.6, 0.2, 0.6, P.lamp, HK.glow);
  });
}
/* a sensor gondola: a fairing with two glass domes (in a face's frame) */
function gondola(P) {
  HULL.box(0, 0.9, 0, 9, 1.8, 4.2, P.hull2);
  HULL.wedge(6.2, 0, 0, 3.4, 1.8, 0.3, 4.2, P.hull2);
  HULL.at(HULL.m4(1.5, 1.8, 1.0, 0, 0, Math.PI / 2), () =>
    HULL.lathe(
      [
        [0, 0.9],
        [0.5, 0.86],
        [0.95, 0.55],
        [1.1, 0.01]
      ],
      12,
      P.glass,
      HK.glass
    )
  );
  HULL.at(HULL.m4(-2, 1.8, -0.9, 0, 0, Math.PI / 2), () =>
    HULL.lathe(
      [
        [0, 0.6],
        [0.4, 0.55],
        [0.7, 0.01]
      ],
      10,
      P.glass,
      HK.glass
    )
  );
}
/* odd plates here and there: repairs, access panels */
function secOddPlates(B, H, x0, n, step) {
  for (let i = 0; i < H.n; i++)
    for (let k = 0; k < n; k++)
      if ((i * 3 + k) % 4 === 1)
        H.on(x0 + k * step + (i % 2) * 1.5, i, () =>
          HULL.box(0, 0.07, (HULL.rnd() - 0.5) * 2.5, 1.6 + HULL.rnd() * 1.6, 0.14, 1.0 + HULL.rnd(), B.P.plate)
        );
}
/* strakes along the hull's edges: [from x, to x, the station the stretch begins at] */
function secStrakes(B, H, segs) {
  for (let i = 0; i < H.n; i++)
    for (const [a, b, j] of segs)
      HULL.beam(
        H.R[j][i].map((v, k) => (k ? v * 1.012 : a)),
        H.R[j + 1][i].map((v, k) => (k ? v * 1.012 : b)),
        0.34,
        B.P.hull2,
        HK.paint
      );
}
/* a raised belt of armour on a flat, lifting lugs on it */
function secBelt(B, H, flats, x, len) {
  const P = B.P;
  for (const i of flats)
    H.on(x, i, () => {
      const w = H.w(x, i) - 1.3,
        h = len / 2;
      HULL.box(0, 0.16, 0, len, 0.32, w, P.plate);
      HULL.wedge(h + 1.1, 0, 0, 2.2, 0.32, 0.02, w, P.plate);
      HULL.wedge(-h - 1.1, 0, 0, 2.2, 0.02, 0.32, w, P.plate);
      for (const xx of [-h + 2.5, 0, h - 2.5])
        for (const s of [-1, 1]) HULL.box(xx, 0.42, s * (w / 2 - 0.5), 0.5, 0.2, 0.3, P.dark, HK.dark);
      HULL.box(0, 0.34, 0, len, 0.04, 0.5, P.accent, HK.mark);
    });
}
/* the lattice spine with its lines and cable trays; `to`: how far aft the lines run (to the reactor) */
function secSpine(B, x0, x1, w, bays, to) {
  const P = B.P,
    k = w / 5.6;
  HULL.truss(x0, x1, w, w, bays, 0.36 * Math.sqrt(k), P.metal);
  for (const [y, z, r] of [
    [3.1, 1.3, 0.3],
    [3.1, -1.3, 0.3],
    [-3.1, 0.9, 0.22],
    [-3.1, -0.4, 0.42]
  ])
    HULL.at(HULL.m4(0, y * k, z * k), () =>
      HULL.cyl(to == null ? x0 - 3.4 : to, x1, r * k, r * k, 8, P.metal, HK.metal, 0, 0)
    );
  for (const s of [-1, 1]) HULL.box((x0 + x1) / 2, 0, s * 3.05 * k, x1 - x0 - 2, 1.1 * k, 0.25, P.dark, HK.dark);
}
/* n tanks round the spine from x0 to x1, radius r, their middles d from the axis; armour: { d, w } a slab outboard of each */
function secTanks(B, x0, x1, r, d, n, phase, armour, gold) {
  const P = B.P,
    xm = (x0 + x1) / 2;
  for (let k = 0; k < n; k++) {
    const a = (phase || 0) + (k * TAU) / n,
      cy = Math.cos(a),
      cz = Math.sin(a),
      rd = v => (Math.abs(v) < 1e-9 ? 0 : v);
    HULL.at(HULL.m4(0, rd(cy) * d, rd(cz) * d), () => {
      HULL.tank(x0, x1, r, 20, (gold ? gold(k) : k % 2 === 0) ? P.foil : P.foilW);
      for (const x of [x0 + 6, xm, x1 - 6]) {
        HULL.ring(x, r + 0.08, 0.2, 20, 6, P.metal, HK.metal);
        HULL.beam(
          [x, -rd(cy) * (r - 0.1), -rd(cz) * (r - 0.1)],
          [x, -rd(cy) * (d - 2.7), -rd(cz) * (d - 2.7)],
          0.5,
          P.metal
        );
      }
    });
    if (armour) {
      const len = x1 - x0 - 2,
        h = len / 2;
      HULL.at(HULL.m4(xm, rd(cy) * armour.d, rd(cz) * armour.d, a, 0, 0), () => {
        // a slab of stand-off armour on struts, the band's colour across it
        HULL.box(0, 0, 0, len, 0.5, armour.w, P.hull);
        HULL.box(-8, 0.27, 0, 1.6, 0.05, armour.w, P.accent, HK.mark);
        HULL.wedge(h + 1.5, -0.25, 0, 3, 0.5, 0.02, armour.w, P.hull);
        HULL.wedge(-h - 1.5, -0.25, 0, 3, 0.02, 0.5, armour.w, P.hull);
        for (const x of [-h + 4.5, 0, h - 4.5])
          for (const s of [-1, 1]) HULL.beam([x, -0.2, s * 2.6], [x + 1.5, -1.3, s * 1.6], 0.22, P.metal);
      });
    }
  }
}
/* n radiators round the axis: long panels of N hinged sections from r0 out to r1, cooler towards their tips
   (rectangles: swept ones read as a rocket's fins); feed: where the coolant line comes from (the reactor) */
function secRadiators(B, x0, x1, r0, r1, N, n, phase, feed, root) {
  const P = B.P;
  for (let k = 0; k < n; k++)
    HULL.at(HULL.m4(0, 0, 0, (phase == null ? Math.PI / 4 : phase) + (k * TAU) / n, 0, 0), () => {
      const L = (r1 - r0) / N;
      for (let j = 0; j < N; j++) {
        const a = r0 + j * L + 0.35,
          b = r0 + (j + 1) * L - 0.35,
          par = (j + 0.5) / N;
        for (const s of [-1, 1]) {
          const z = s * 0.14,
            Q = [
              [x0, a, z],
              [x1, a, z],
              [x1, b, z],
              [x0, b, z]
            ];
          HULL.face(s > 0 ? Q : [Q[1], Q[0], Q[3], Q[2]], P.rad, HK.radiator, par);
        }
        for (const x of [x0, x1]) HULL.beam([x, a, 0], [x, b, 0], 0.34, P.metal);
        HULL.beam([x0, a, 0], [x1, a, 0], 0.3, P.metal);
        HULL.beam([x0, b, 0], [x1, b, 0], 0.3, P.metal);
        for (const x of [x0 + 4, (x0 + x1) / 2, x1 - 4]) HULL.box(x, a - 0.35, 0, 1.1, 0.7, 0.5, P.dark, HK.dark); // hinges
      }
      for (const x of [x0 + 6, x1 - 6]) HULL.beam([x, root == null ? 2.6 : root, 0], [x, r0 + 0.3, 0], 0.5, P.metal); // the roots on the spine
      HULL.at(HULL.m4(0, r0 - 0.5, 0.5), () => HULL.cyl(x0 + 2, x1 - 2, 0.26, 0.26, 8, P.metal, HK.metal, 0, 0)); // the coolant header along the root
      if (feed != null) HULL.beam([feed, 3.4 * (r0 / 5.2), 0], [x0 + 6, r0 - 0.4, 0.5], 0.34, P.metal); // the coolant line from the reactor
    });
}
/* the reactor behind its shadow shield: the shield's forward face at x, a lattice neck, a collar with two turrets and
   thrusters, the vessel; k its size. Returns the x of the vessel's after end (where the drive goes) */
function secReactor(B, x, k, turrets, solid) {
  // solid: an armoured neck in place of the lattice
  const P = B.P;
  HULL.at(HULL.sc(x, 0, 0, k), () => {
    HULL.cyl(-2.1, -0.6, 8.6, 9.2, 28, P.dark, HK.dark);
    HULL.cyl(-0.6, 0, 9.2, 6.0, 28, P.metal, HK.metal, 0, 0);
    if (solid) {
      HULL.cyl(-8.7, -2.1, 2.6, 2.6, 16, P.hull2, HK.paint, 0, 0);
      for (const xx of [-7, -4.6]) HULL.ring(xx, 2.7, 0.2, 16, 5, P.metal, HK.metal);
    } else HULL.truss(-8.7, -2.1, 3.2, 3.2, 2, 0.3, P.metal);
    const C = HULL.loft(
      [
        { x: -10.2, ry: 4.9, rz: 4.9 },
        { x: -9.2, ry: 5.6, rz: 5.6 },
        { x: -5.2, ry: 5.6, rz: 5.6 },
        { x: -4.2, ry: 4.9, rz: 4.9 }
      ],
      8,
      P.hull2
    );
    HULL.cyl(-18.7, -10.2, 4.3, 4.3, 20, P.metal, HK.metal);
    for (const xx of [-17.3, -14.7, -12.1]) HULL.ring(xx, 4.42, 0.24, 20, 6, P.dark, HK.dark);
    for (const i of [1, 5]) HULL.at(HULL.side(C, -7.2, i), () => rcsBlock(P));
    if (turrets !== false) {
      B.spot(HULL.side(C, -7.2, 7));
      B.spot(HULL.side(C, -7.2, 3));
    }
  });
  return x - 18.7 * k;
}
/* a fusion drive: a thrust frame from x back to the bell with its field coils, the throat's glow inside; k its size; (y, z) off the axis for a cluster */
function secDrive(B, x, k, y, z) {
  const P = B.P;
  HULL.at(HULL.sc(x, y || 0, z || 0, k), () => {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU,
        c = Math.cos(a),
        s = Math.sin(a);
      HULL.beam([0, c * 4.1, s * 4.1], [-4.5, c * 2.5, s * 2.5], 0.34, P.metal);
    }
    const BELL = [
      [-20, 10.8],
      [-16, 10.1],
      [-11, 8.3],
      [-7, 5.4],
      [-4.5, 2.6]
    ];
    HULL.lathe(BELL, 32, P.dark, HK.dark);
    HULL.cyl(-4.5, -4.2, 2.6, 2.6, 32, P.dark, HK.dark, 0, 2);
    for (let j = 0; j < BELL.length - 1; j++)
      HULL.cyl(
        BELL[j][0],
        BELL[j + 1][0],
        BELL[j][1] - 0.12,
        BELL[j + 1][1] - 0.12,
        32,
        P.dark,
        HK.nozzle,
        1 - (j + 0.5) / (BELL.length - 1),
        0,
        true
      );
    HULL.cyl(-4.7, -4.4, 2.45, 2.45, 24, P.white, HK.nozzle, 0, 1);
    for (const [xx, r] of [
      [-17.5, 10.9],
      [-12.5, 9.4],
      [-8, 6.6]
    ])
      HULL.ring(xx, r, 0.5, 32, 8, P.metal, HK.metal);
    HULL.ring(-20, 10.8, 0.28, 32, 6, P.metal, HK.metal);
  });
  {
    const p = new V3(x - 7 * k, y || 0, z || 0).applyMatrix4(HULL.T),
      kk = k * HULL.K;
    B.plume.push([p.x, p.y, p.z, 10.8 * kk, 520 * Math.pow(kk, 0.7)]);
  }
  return x - 20 * k;
}
/* the usual lights: red to port, green to starboard at two stations, white strobes above and below, white stern lights */
function secLamps(B, xf, zf, xa, za, top, bot, xs, zs, k) {
  const P = B.P,
    s = k || 1;
  B.lamp(xf, 0, -zf, P.port, 1.3 * s);
  B.lamp(xf, 0, zf, P.stbd, 1.3 * s);
  B.lamp(xa, 0, -za, P.port, 1.1 * s);
  B.lamp(xa, 0, za, P.stbd, 1.1 * s);
  B.lamp(top[0], top[1], 0, P.white, 2.2 * s, [1.6, 0.06, 0]);
  B.lamp(bot[0], bot[1], 0, P.white, 2.2 * s, [1.6, 0.06, 0.5]);
  B.lamp(xs, 0, zs, P.white, s);
  B.lamp(xs, 0, -zs, P.white, s);
}

/* ===== Earth's fleet ===== */
/* The frigate, 153 m: the task force's workhorse. A railgun along the top, torpedo cells, eight turrets, four tanks, four radiators, one drive */
function buildFrigate(pal) {
  const B = shipBegin('frigate', 'Frigate', pal, 7),
    P = B.P;
  const H = secCitadel(B, [
    { x: 6, ry: 8.2, rz: 9.6 },
    { x: 13, ry: 9.6, rz: 11.6 },
    { x: 40, ry: 9.6, rz: 11.6 },
    { x: 55, ry: 7.6, rz: 9.8 },
    { x: 67, ry: 4.6, rz: 6.2 },
    { x: 73.5, ry: 2.6, rz: 3.6 }
  ]);
  secBow(B, 73.5, 1);
  secBands(B, H, [
    [45.5, 3.0, P.accent],
    [41.2, 0.7, P.accent],
    [12.2, 0.5, P.warn]
  ]);
  secRailgun(B, 6, 50, 9.6, 73, 7, 1);
  secCells(B, H, [0, 6], 20, 4, 2);
  secPorts(B, H, [1, 5], 17, 7, 2);
  secHatches(B, H, [1, 5], 47.5, 33);
  H.on(30, 3, () => dockCollar(P));
  H.on(52, 3, () => gondola(P));
  secOddPlates(B, H, 15, 5, 5.6);
  for (const i of [0, 2, 4, 6]) {
    H.on(62.5, i, () => rcsBlock(P));
    H.on(9.5, i, () => rcsBlock(P));
  }
  secStrakes(B, H, [
    [13.3, 39.7, 1],
    [40.3, 54.7, 2]
  ]);
  secBelt(B, H, [2, 4], 27.5, 21);
  for (const [x, i] of [
    [51, 0],
    [51, 2],
    [51, 4],
    [51, 6],
    [15.5, 1],
    [15.5, 5]
  ])
    B.spot(HULL.side(H, x, i));
  secSpine(B, -36, 6, 5.6, 7, -39.4);
  HULL.cyl(4.6, 6, 7.2, 7.8, 16, P.hull2, HK.paint);
  secTanks(B, -32, 3, 4.7, 8.6, 4, 0, { d: 14.4, w: 8.2 });
  secRadiators(B, -35.5, -10.5, 5.2, 38, 4, 4, Math.PI / 4, -40);
  const xr = secReactor(B, -37.3, 1);
  secDrive(B, xr, 1);
  B.dishAt(HULL.side(H, 36, 2));
  secLamps(B, 30, 11.9, -14.5, 14.9, [33, 12.3], [40, -10.0], -47, 6.0);
  if (P.jury) capture(B, H, 14, 40, { k: 1, all: 8 });
  return shipEnd(B, { len: 152.6, R: 80 });
}
/* **The electronic-warfare ship**, 160 m (stage 25, the user): the spine's lines without a railgun — phased arrays on her flanks and her belly,
   a mast of emitters on her back, two great dishes, racks of decoys aft of her citadel, point defense only. In the game the enemy's hits
   fewer (`SIM.ew`); on the screen their missiles lured off by her decoys (js/battle.js) */
function buildEwar(pal) {
  const B = shipBegin('ewar', 'EW ship', pal, 41),
    P = B.P;
  const H = secCitadel(B, [
    { x: 4, ry: 8.6, rz: 9.8 },
    { x: 12, ry: 10.2, rz: 12.4 },
    { x: 46, ry: 10.2, rz: 12.4 },
    { x: 60, ry: 8.0, rz: 10 },
    { x: 72, ry: 4.8, rz: 6.4 },
    { x: 78, ry: 2.6, rz: 3.6 }
  ]);
  secBow(B, 78, 1);
  secBands(B, H, [
    [50, 2.4, P.accent],
    [47, 0.6, P.accent],
    [11, 0.5, P.warn]
  ]);
  /* the phased arrays: dark panels in frames on her flanks and her belly */
  for (const i of [1, 5, 3])
    for (const x of [21, 36])
      H.on(x, i, () => {
        const w = H.w(x, i) * 0.82;
        HULL.box(0, 0.12, 0, 12.4, 0.24, w, P.metal, HK.metal);
        HULL.box(0, 0.26, 0, 11.6, 0.06, w - 0.8, P.glass, HK.glass);
        for (let k = -2; k <= 2; k++) HULL.box(k * 2.3, 0.31, 0, 0.08, 0.05, w - 0.8, P.metal, HK.metal);
      });
  /* **a rotodome on her back** (the user, 2026-12-17: the mast of emitters looked comic — "a disc like an airborne early-warning plane's"):
     a lens 24 m across on two struts, turning slowly; her arrays inside it */
  H.on(30, 7, () => {
    HULL.box(0, 0.6, 0, 9, 1.2, 6, P.hull2);
    for (const sx of [-1, 1]) HULL.beam([sx * 3.2, 1, 0], [sx * 1.4, 5.6, 0], 0.9, P.hull2, HK.paint);
    HULL.at(HULL.m4(0, 0, 0, 0, 0, Math.PI / 2), () => HULL.cyl(5.2, 6.4, 1.6, 1.6, 14, P.metal, HK.metal));
  });
  {
    const top = new V3(30, 0, 0);
    HULL.at(HULL.side(H, 30, 7), () => top.set(0, 6.4, 0).applyMatrix4(HULL.T));
    B.dyn.push({
      make() {
        HULL.open(411);
        HULL.at(HULL.m4(0, 0, 0, 0, 0, Math.PI / 2), () => {
          HULL.lathe(
            [
              [0, 1.4],
              [0.4, 8],
              [1.1, 11.2],
              [1.9, 12],
              [2.7, 11.2],
              [3.4, 8],
              [3.8, 1.4]
            ],
            40,
            P.hull,
            HK.paint
          );
          HULL.cyl(1.75, 2.05, 12.05, 12.05, 40, P.accent, HK.paint, 0, 0);
          HULL.cyl(3.6, 3.85, 4, 4, 24, P.hull2, HK.paint, 0, 2);
        });
        const m = HULL.mesh(B.mat);
        m.position.copy(top);
        return m;
      },
      tick(node, dt) {
        node.rotation.y += dt * 0.5;
      }
    });
  }
  /* **the jammers' housings** on her flanks (the user, 2026-12-17: the dishes looked comic — "something like a ship's EW suite"): on a plinth
     two boxy wings set at an angle, each faced with three rounded radomes, a drum between them on a box; our own shape */
  const pill = (x, y, z, len, r, col) =>
    HULL.at(new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion(), new V3(1, 0.38, 1)), () =>
      HULL.cyl(-len / 2, len / 2, r, r, 14, col, HK.paint, 0, 3)
    );
  for (const i of [1, 5])
    H.on(53, i, () => {
      HULL.box(0, 0.4, 0, 11, 0.8, 8, P.hull2);
      for (const sx of [-1, 1])
        HULL.at(HULL.m4(sx * 3.1, 0.8, 0, 0, 0, sx * 0.32), () => {
          HULL.box(0, 1.5, 0, 4.6, 3, 7.2, P.hull);
          HULL.box(0, 3.02, 0, 4.4, 0.04, 7, P.hull2);
          for (const z of [-2.35, 0, 2.35]) pill(0, 3.05, z, 3.8, 1.0, P.plate);
          HULL.box(0, 0.1, 0, 4.8, 0.2, 7.4, P.metal, HK.metal);
        });
      HULL.box(0, 1.4, 0, 2.2, 2.8, 3.4, P.hull2);
      HULL.at(HULL.m4(0, 2.4, -1.7, 0, -Math.PI / 2, 0), () => {
        HULL.cyl(0, 2.8, 1.05, 1.05, 16, P.plate, HK.paint, 0, 1);
        HULL.cyl(2.8, 3.4, 1.05, 0.7, 16, P.plate, HK.paint, 0, 2);
        HULL.ring(1.4, 1.08, 0.08, 16, 4, P.hull2, HK.paint);
      }); // the drum between them, standing up
      for (const sx of [-1, 1]) B.lamp(sx * 5.4, 0.9, 3.8, P.warn, 0.6);
    });
  /* the decoys: racks of launch tubes on her lower shoulders, aft. **Black inside** (the user, 2026-12-20: the tubes were open at the top with
     nothing in them — the deck showed lit through them): a bore, its bottom deep in the tube, a lip round the mouth (`rcsBlock`'s way) */
  for (const i of [2, 4])
    H.on(56, i, () => {
      HULL.box(0, 0.6, 0, 9, 1.2, 4.2, P.hull2);
      for (let k = 0; k < 4; k++)
        for (const z of [-1, 1])
          HULL.at(HULL.m4(-3.3 + k * 2.2, 1.2, z * 1, 0, 0, Math.PI / 2), () => {
            HULL.cyl(0, 1.4, 0.5, 0.5, 12, P.dark, HK.dark, 0, 1);
            HULL.cyl(0.3, 1.42, 0.38, 0.38, 12, 0x000000, HK.dark, 0, 0, true);
            HULL.cyl(0.28, 0.3, 0.38, 0.38, 12, 0x000000, HK.dark, 0, 2);
            HULL.ring(1.4, 0.44, 0.06, 12, 4, P.metal, HK.metal);
          });
    });
  secPorts(B, H, [1, 5], 15, 4, 2);
  H.on(42, 3, () => dockCollar(P));
  secOddPlates(B, H, 14, 5, 5.6);
  for (const i of [0, 2, 4, 6]) {
    H.on(66, i, () => rcsBlock(P));
    H.on(8, i, () => rcsBlock(P));
  }
  secStrakes(B, H, [
    [12.3, 45.7, 1],
    [46.3, 59.7, 2]
  ]);
  for (const [x, i] of [
    [64, 0],
    [64, 6],
    [14, 1],
    [14, 5]
  ])
    B.spot(HULL.side(H, x, i));
  secSpine(B, -36, 4, 5.6, 7, -39.4);
  HULL.cyl(2.6, 4, 7.2, 8.4, 16, P.hull2, HK.paint);
  secTanks(B, -32, 1, 4.7, 8.6, 4, 0, { d: 14.4, w: 8.2 });
  secRadiators(B, -35.5, -10.5, 5.2, 38, 4, 4, Math.PI / 4, -40);
  const xr = secReactor(B, -37.3, 1);
  secDrive(B, xr, 1);
  secLamps(B, 40, 12.7, -14.5, 14.9, [62, 8.2], [40, -10.6], -47, 6.0);
  return shipEnd(B, {});
}
/* The corvette, 92 m: a torpedo boat and picket. No railgun: cells, four turrets, two tanks abeam, two radiators above and below — flat where the frigate is round */
function buildCorvette(pal) {
  const B = shipBegin('corvette', 'Corvette', pal, 21),
    P = B.P;
  const H = secCitadel(B, [
    { x: 3, ry: 5.0, rz: 6.2 },
    { x: 8, ry: 6.0, rz: 7.8 },
    { x: 26, ry: 6.0, rz: 7.8 },
    { x: 35, ry: 4.6, rz: 6.0 },
    { x: 42, ry: 2.4, rz: 3.2 }
  ]);
  secBow(B, 42, 0.62);
  secBands(B, H, [
    [29, 2.0, P.accent],
    [26.6, 0.5, P.accent],
    [7.4, 0.4, P.warn]
  ]);
  secCells(B, H, [0, 6], 11.5, 3, 1);
  secPorts(B, H, [1, 5], 11, 4, 1);
  secHatches(B, H, [1, 5], 30.5, null);
  H.on(18, 3, () => dockCollar(P, 0.8));
  H.on(17, 7, () => {
    HULL.box(0, 0.5, 0, 12, 1.0, 2.6, P.hull2);
    HULL.wedge(7.4, 0, 0, 2.8, 1.0, 0.1, 2.6, P.hull2);
    HULL.wedge(-7.2, 0, 0, 2.4, 0.1, 1.0, 2.6, P.hull2);
    for (let k = 0; k < 3; k++) HULL.box(-3.6 + k * 3.6, 1.07, 0, 2.6, 0.14, 2.0, k % 2 ? P.plate : P.hull2);
  }); // a fairing along the top: the fire-control run
  secOddPlates(B, H, 10, 3, 5.2);
  for (const i of [0, 2, 4, 6]) {
    H.on(37, i, () => HULL.at(HULL.sc(0, 0, 0, 0.8), () => rcsBlock(P)));
    H.on(5.2, i, () => HULL.at(HULL.sc(0, 0, 0, 0.8), () => rcsBlock(P)));
  }
  secStrakes(B, H, [
    [8.3, 25.7, 1],
    [26.3, 34.7, 2]
  ]);
  secBelt(B, H, [2, 4], 17, 12);
  for (const [x, i] of [
    [31, 0],
    [31, 6],
    [31, 3],
    [9.5, 2],
    [9.5, 4]
  ])
    B.spot(HULL.side(H, x, i), 0.82);
  secSpine(B, -22, 3, 4.2, 5, -24.6);
  HULL.cyl(2.0, 3, 4.6, 5.0, 16, P.hull2, HK.paint);
  secTanks(B, -20, 1, 3.5, 6.4, 2, Math.PI / 2, { d: 10.6, w: 6.4 }, k => k === 0);
  secRadiators(B, -21.5, -5.5, 3.9, 25, 3, 2, 0, -24.6, 2.0);
  const xr = secReactor(B, -23, 0.62);
  secDrive(B, xr, 0.62);
  B.dishAt(HULL.side(H, 23, 2));
  secLamps(B, 20, 8.1, -10, 11.2, [22, 7.6], [24, -6.3], -29, 3.8, 0.85);
  return shipEnd(B, { len: 93, R: 50 });
}
/* The destroyer, 228 m: the group's heavy ship. Two railguns (above and below), deep torpedo batteries, a dozen turrets, six tanks, six radiators, three drives */
function buildDestroyer(pal) {
  const B = shipBegin('destroyer', 'Destroyer', pal, 33),
    P = B.P;
  const H = secCitadel(B, [
    { x: 8, ry: 11.4, rz: 13.6 },
    { x: 17, ry: 13, rz: 16.2 },
    { x: 68, ry: 13, rz: 16.2 },
    { x: 90, ry: 10, rz: 12.8 },
    { x: 106, ry: 6, rz: 8.2 },
    { x: 114, ry: 3.2, rz: 4.6 }
  ]);
  secBow(B, 114, 1.2);
  secBands(B, H, [
    [76, 3.6, P.accent],
    [71.2, 0.9, P.accent],
    [80.6, 0.9, P.accent],
    [16, 0.6, P.warn]
  ]);
  secRailgun(B, 8, 78, 13, 114, 12, 1);
  secRailgun(B, 8, 78, 13, 114, 12, -1);
  secCells(B, H, [0, 6], 26, 7, 2);
  secPorts(B, H, [1, 5], 24, 12, 2);
  secHatches(B, H, [1, 5], 84, 70);
  for (const i of [2, 4]) {
    H.on(79, i, () => dockCollar(P));
    H.on(97, i, () => gondola(P));
  }
  secOddPlates(B, H, 20, 8, 6.4);
  for (const i of [0, 2, 4, 6]) {
    H.on(101, i, () => rcsBlock(P));
    H.on(12.5, i, () => rcsBlock(P));
  }
  secStrakes(B, H, [
    [17.3, 67.7, 1],
    [68.3, 89.7, 2]
  ]);
  secBelt(B, H, [2, 4], 46, 44);
  for (const [x, i, sz] of [
    [87, 0],
    [87, 2],
    [87, 4],
    [87, 6],
    [62, 0],
    [62, 6],
    [20.5, 1, 'M'],
    [20.5, 5, 'M'],
    [66, 1, 'M'],
    [66, 5, 'M']
  ])
    B.spot(HULL.side(H, x, i), sz);
  secSpine(B, -64, 8, 7.6, 9, -67.5);
  HULL.cyl(6.2, 8, 10.2, 11, 20, P.hull2, HK.paint);
  secTanks(B, -58, 4, 5.3, 11.6, 6, 0, { d: 18.2, w: 9 });
  secRadiators(B, -62, -22, 6.6, 54, 5, 6, Math.PI / 6, -68, 3.6);
  const xr = secReactor(B, -65.5, 1.35);
  HULL.cyl(xr - 1.4, xr, 12.5, 12.5, 24, P.hull2, HK.paint);
  HULL.cyl(xr - 2.2, xr - 1.4, 12, 12.5, 24, P.metal, HK.metal, 0, 1); // the thrust plate the three drives stand on
  /* the bells clear of each other, a metre and more between their rims (the user, 2026-12-16: they ran into each other) */
  for (let k = 0; k < 3; k++) {
    const a = Math.PI / 2 + (k * TAU) / 3;
    secDrive(B, xr - 2.2, 0.66, Math.cos(a) * 9, Math.sin(a) * 9);
  }
  B.dishAt(HULL.side(H, 58, 2));
  B.dishAt(HULL.side(H, 58, 4));
  secLamps(B, 44, 16.6, -27, 18.8, [50, 16], [50, -16], -76, 8, 1.25);
  if (P.jury) capture(B, H, 18, 68, { k: 1.3, all: 8 });
  return shipEnd(B, { len: 228, R: 122 });
}
/* The raiders' handiwork (the user, 2026-12-13: they have no money for ships of their own — they take abandoned and captured
   ones and patch them; let it look home-made, done by no yard): slat armour hung on a hull's flats on stand-offs, not quite
   straight; drums strapped on; a crooked mast of three poles with a searchlight; cables slung from it; stripes daubed by hand */
function cable(a, b, sag, t, col) {
  let p = a;
  for (let j = 1; j <= 5; j++) {
    const u = j / 5,
      q = [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - Math.sin(u * Math.PI) * sag, lerp(a[2], b[2], u)];
    HULL.beam(p, q, t, col, HK.dark);
    p = q;
  }
}
function juryRig(B, H, x0, x1, o) {
  o = o || {};
  const P = B.P,
    r = HULL.rnd,
    xm = (x0 + x1) / 2,
    L = (x1 - x0) * 0.82,
    k = o.k || 1,
    F = o.flats || { slat: [1, 5], drum: [2, 6], daub: [7, 3, 4], mast: 7 },
    on = (x, i, fn) => H.on(x, i, () => HULL.at(HULL.sc(0, 0, 0, k), fn)); // (k: the fittings larger on a larger hull — a captured warship's)
  for (const i of F.slat)
    H.on(xm, i, () =>
      HULL.at(HULL.m4(0, 0, 0, 0, (r() - 0.5) * 0.07, (r() - 0.5) * 0.03), () => {
        const w = H.w(xm, i) * 0.84,
          y = 1.05 * k,
          t = 0.14 * k;
        for (let j = 0; j < 6; j++)
          HULL.box(
            (r() - 0.5) * 0.3,
            y,
            -w / 2 + (j * w) / 5,
            L * (0.9 + r() * 0.1),
            t,
            t,
            j % 3 ? P.plate : P.metal,
            HK.metal
          );
        for (let x = -L / 2; x <= L / 2 + 0.1; x += L / 4) {
          HULL.box(x, y, 0, 0.16 * k, 0.18 * k, w, P.metal, HK.metal);
          for (const s of [-1, 1])
            HULL.beam([x, 0, s * w * 0.4], [x + (r() - 0.5) * 0.7 * k, y, s * w * 0.42], t, P.metal);
        }
      })
    );
  for (const i of F.drum)
    on(lerp(x0, x1, 0.25 + r() * 0.5), i, () => {
      for (let j = 0; j < 3; j++)
        HULL.at(HULL.m4((r() - 0.5) * 0.3, 0.74, j * 1.55 - 1.55, 0, (r() - 0.5) * 0.08, 0), () =>
          HULL.tank(-1.9, 1.9, 0.72, 10, [P.foil, P.plate, P.foilW][j])
        );
      for (const x of [-1.0, 0.9]) {
        HULL.box(x, 1.5, 0, 0.2, 0.08, 5.0, P.dark, HK.dark);
        for (const s of [-1, 1]) HULL.box(x, 0.75, s * 2.5, 0.2, 1.5, 0.06, P.dark, HK.dark);
      }
    });
  for (const i of F.daub)
    H.on(lerp(x0, x1, 0.2 + r() * 0.6), i, () => {
      const w = H.w(xm, i);
      for (let j = 0; j < 3; j++)
        HULL.at(
          HULL.m4((j * 1.5 - 1.2 + (r() - 0.5) * 0.5) * k, 0.05 * k, (r() - 0.5) * 0.8 * k, 0, (r() - 0.5) * 0.22, 0),
          () => HULL.box(0, 0, 0, (0.45 + r() * 0.7) * k, 0.1 * k, w * (0.45 + r() * 0.4), P.accent, HK.mark)
        );
    });
  on(x1 - 3 * k, F.mast, () => {
    const T = [1.1, 8.2, 0.6];
    for (const [a, b] of [
      [-1.4, -1.2],
      [1.6, -0.9],
      [0.2, 1.7]
    ])
      HULL.beam([a, 0, b], T, 0.22, P.metal);
    HULL.box(T[0], T[1] + 0.4, T[2], 1.3, 0.9, 1.1, P.hull2);
    HULL.box(T[0] + 0.7, T[1] + 0.4, T[2], 0.1, 0.6, 0.8, P.lamp, HK.glow);
    HULL.beam([T[0], T[1], T[2]], [T[0] - 0.8, T[1] + 3.6, T[2] + 0.3], 0.07, P.dark);
    cable(T, [(-(x1 - x0) * 0.7) / k, 0.3, -1.5], 2.2, 0.08, P.dark);
    cable(T, [5, 0.2, 2.2], 1.2, 0.08, P.dark);
  });
}
/* **a warship the raiders took** (plan item 19, part one: "rusty, patched, home-made fittings" — they build nothing): her own hull under their
   paint (RAIDER_PAL), `juryRig` over her citadel at the size of her fittings (`o.k`), and plates welded on where she was holed (`o.all`: her
   flats). Called by a builder when the palette says so (`P.jury`) */
function capture(B, H, x0, x1, o) {
  const P = B.P,
    r = HULL.rnd,
    k = o.k || 1;
  juryRig(B, H, x0, x1, o);
  for (let i = 0; i < o.all; i++)
    for (let n = 0; n < (o.n || 9); n++)
      if (r() < 0.6)
        H.on(lerp(x0, x1, r()), i, () =>
          HULL.at(HULL.m4(0, 0, 0, 0, 0, (r() - 0.5) * 0.06), () =>
            HULL.box(
              0,
              0.16 * k,
              (r() - 0.5) * 2 * k,
              (3 + r() * 5) * k,
              0.32 * k,
              (2 + r() * 3) * k,
              [P.plate, P.hull2, P.rust, P.plate, P.scorch][Math.floor(r() * 5)]
            )
          )
        ); // armour welded over the holes, never quite square
}

/* ===== The haulers: a small crew hull, a long spine, cargo in bays of 54 m, the reactor and one drive =====
   o: { key, name, pal, seed, bays, cargo: 'tanks' | 'boxes', boom, rough (a raider's: guns bolted on, gaps, welded plates) }.
   The tanker (two bays of tanks, a refuelling boom), the freighter and the lighter (containers: the user asked for one on
   the tanker's lines), the raiders' hulk (a freighter taken and armed). */
function buildHauler(o) {
  const B = shipBegin(o.key, o.name, o.pal, o.seed),
    P = B.P,
    n = o.bays,
    A = 56 - 54 * n,
    boxes = o.cargo === 'boxes'; // A: the after frame of the cargo
  HULL.at(HULL.m4(27 * (n - 2), 0, 0), () => {
    // the ship's middle kept amidships whatever its length
    const H = secCitadel(B, [
      { x: 58, ry: 5.2, rz: 6.2 },
      { x: 62, ry: 6.2, rz: 7.6 },
      { x: 78, ry: 6.2, rz: 7.6 },
      { x: 87, ry: 4.4, rz: 5.4 },
      { x: 93, ry: 2.4, rz: 3.2 }
    ]);
    secBow(B, 93, 0.62);
    secBands(B, H, [
      [80, 1.8, P.accent],
      [61.2, 0.4, P.warn]
    ]);
    secPorts(B, H, [1, 5], 65, 4, 1);
    secHatches(B, H, [1, 5], 83, null);
    H.on(70, 3, () => dockCollar(P, 0.8));
    secOddPlates(B, H, 64, 3, 5);
    secStrakes(B, H, [
      [62.3, 77.7, 1],
      [78.3, 86.7, 2]
    ]);
    if (o.rough)
      for (let i = 0; i < 8; i++)
        for (let k = 0; k < 3; k++)
          if (HULL.rnd() < 0.6)
            H.on(64 + k * 5 + HULL.rnd() * 2, i, () =>
              HULL.box(
                0,
                0.16,
                (HULL.rnd() - 0.5) * 2,
                2.4 + HULL.rnd() * 2.4,
                0.32,
                1.6 + HULL.rnd() * 1.6,
                HULL.rnd() < 0.5 ? P.plate : P.hull2
              )
            ); // armour welded on
    for (const i of [0, 2, 4, 6]) {
      H.on(88, i, () => HULL.at(HULL.sc(0, 0, 0, 0.8), () => rcsBlock(P)));
      H.on(60, i, () => HULL.at(HULL.sc(0, 0, 0, 0.8), () => rcsBlock(P)));
    }
    for (const [x, i] of o.rough
      ? [
          [74, 0],
          [74, 4],
          [74, 2],
          [74, 6]
        ]
      : [
          [74, 0],
          [74, 4]
        ])
      B.spot(HULL.side(H, x, i));
    if (o.rough) {
      juryRig(B, H, 62.5, 77.5);
      H.on(66, 3, () => {
        HULL.box(0, 0.5, 0, 8.4, 1.0, 8, P.plate);
        for (const [a, b] of [
          [-4, 3],
          [4, -3.4],
          [-3.6, -3],
          [3.8, 3.2]
        ])
          HULL.beam([a, 0.9, b], [a * 1.5, -0.6, b * 1.2], 0.3, P.metal);
      });
      B.spot(HULL.side(H, 66, 3).multiply(HULL.m4(0, 1.0, 0)), 'M');
    } // and a cannon from some other ship on a plate welded under the bow
    secSpine(B, A - 20, 58, 6.4, 5 + 6 * n, A - 22.5);
    HULL.cyl(56.8, 58, 4.8, 5.2, 16, P.hull2, HK.paint);
    const RF = boxes ? 23.4 : 19.2; // the frames round the cargo
    for (let b = 0; b <= n && o.cargo !== 'deck'; b++) {
      const x = 56 - 54 * b;
      HULL.ring(x, RF, 0.4, 30, 6, P.metal, HK.metal);
      for (let k = 0; k < (boxes ? 4 : 6); k++) {
        const a = (boxes ? Math.PI / 4 : 0) + (k * TAU) / (boxes ? 4 : 6);
        HULL.beam(
          [x, Math.cos(a) * 3.2, Math.sin(a) * 3.2],
          [x, Math.cos(a) * (RF - 0.2), Math.sin(a) * (RF - 0.2)],
          0.4,
          P.metal
        );
      }
    }
    for (let b = 0; b < n; b++) {
      const x0 = 4 - 54 * b,
        x1 = 54 - 54 * b;
      if (o.cargo === 'pods') {
        /* **the ore carrier** (stage 23, the Consortium's): six sealed six-sided ore pods round the spine a bay, banded, clamped to it —
           nothing loose in the open (the miner's rule) */
        for (let k = 0; k < 6; k++) {
          const a = Math.PI / 6 + (k * TAU) / 6,
            cy = Math.cos(a),
            cz = Math.sin(a);
          HULL.at(HULL.m4(0, cy * 12, cz * 12, a, 0, 0), () => {
            HULL.cyl(x0 + 2, x1 - 2, 6.2, 6.2, 6, (k + b) % 2 ? P.hull : P.hull2, HK.paint, 0, 3);
            for (const x of [x0 + 7, (x0 + x1) / 2, x1 - 7])
              HULL.cyl(x - 0.7, x + 0.7, 6.45, 6.45, 6, P.accent, HK.paint, 0, 3);
            HULL.cyl(x0 + 2.4, x0 + 3.4, 6.35, 6.35, 6, P.warn, HK.mark, 0, 0);
            HULL.beam([(x0 + x1) / 2, -6.1, 0], [(x0 + x1) / 2, -8.6, 0], 0.6, P.metal);
            for (const x of [x0 + 7, x1 - 7]) HULL.beam([x, -6.1, 0], [x, -8.6, 0], 0.5, P.metal);
          });
        }
        continue;
      }
      if (o.cargo === 'mines') {
        /* **the raiders' minelayer** (stage 25): a hauler's bays turned to mine racks — on each of the spine's four quarters a rail, six mines
           hung from it on struts (nothing loose: the miner's rule) */
        for (let sd = 0; sd < 4; sd++)
          HULL.at(HULL.m4(0, 0, 0, (sd * Math.PI) / 2 + Math.PI / 4, 0, 0), () => {
            HULL.beam([x0 + 1, 8.6, 0], [x1 - 1, 8.6, 0], 0.5, P.metal);
            for (let k = 0; k < 6; k++) {
              const cx = x0 + 4.6 + k * 8.6;
              HULL.beam([cx, 3.4, 0], [cx, 9.4, 0], 0.35, P.metal);
              HULL.at(HULL.m4(cx, 11.6, 0), () => mineBody(P, 2.1));
            }
          });
        continue;
      }
      if (o.cargo === 'deck') {
        /* **the repair barge** (stage 23, the Consortium's): a work deck above the spine and one below, girders under them, spares lashed in
           racks (`lash`'s rule: nothing loose) and a crane a bay on the upper deck */
        for (const sy of [1, -1]) {
          HULL.box((x0 + x1) / 2, sy * 9.2, 0, x1 - x0 - 2, 0.9, 24, P.plate);
          for (const x of [x0 + 4, (x0 + x1) / 2, x1 - 4])
            for (const z of [-7, 7]) HULL.beam([x, sy * 5.2, z * 0.4], [x, sy * 8.8, z], 0.45, P.metal);
          for (let i = 0; i < 3; i++) {
            const cx = x0 + 9 + i * 15,
              cz = (i % 2 ? -1 : 1) * 6.5,
              c = P.boxes ? P.boxes[(i + b) % P.boxes.length] : P.hull2;
            HULL.box(cx, sy * 11.4, cz, 10, 3.6, 6.4, c);
            for (const e of [-1, 1]) HULL.box(cx + e * 5.1, sy * 11.4, cz, 0.4, 4.2, 7.0, P.metal, HK.metal);
            HULL.box(cx, sy * 13.3, cz, 10.6, 0.25, 0.5, P.warn, HK.mark);
          }
          for (const z of [-11.6, 11.6]) HULL.beam([x0 + 1, sy * 10.3, z], [x1 - 1, sy * 10.3, z], 0.3, P.warn);
        }
        addCrane(B, HULL.m4(x0 + 40, 9.7, -2, 0, 0, 0), 20, 141 + b, 1.2 + b * 2);
        continue;
      }
      if (!boxes) {
        secTanks(B, x0, x1, 7.0, 12.6, 6, Math.PI / 6, null, k => (k + b) % 2 === 0);
        continue;
      }
      /* containers: on each of the spine's four sides a stack two wide and three high, three along a bay; the top ones not all there */
      for (let sd = 0; sd < 4; sd++)
        HULL.at(HULL.m4(0, 0, 0, (sd * Math.PI) / 2, 0, 0), () => {
          for (let ix = 0; ix < 3; ix++)
            for (let iz = 0; iz < 2; iz++) {
              const top = o.rough ? (HULL.rnd() < 0.45 ? 1 : HULL.rnd() < 0.6 ? 2 : 3) : HULL.rnd() < 0.22 ? 2 : 3,
                cx = x0 + 8.6 + ix * 16.4,
                cz = (iz - 0.5) * 5.3;
              for (let iy = 0; iy < top; iy++) {
                const c = P.boxes[Math.floor(HULL.rnd() * P.boxes.length)],
                  cy = 8.1 + iy * 5.15;
                HULL.box(cx, cy, cz, 15.9, 4.9, 4.95, c);
                for (const e of [-1, 1]) HULL.box(cx + e * 7.8, cy, cz, 0.36, 5.0, 5.05, P.dark, HK.dark);
                HULL.box(cx, cy + 2.47, cz, 14.8, 0.06, 0.5, P.mark, HK.mark);
              }
              if (o.rough && top < 3 && HULL.rnd() < 0.17) {
                const cy = 5.6 + top * 5.15,
                  tilt = (HULL.rnd() - 0.5) * 0.12;
                HULL.at(HULL.m4(cx, cy + 0.3, cz, 0, HULL.rnd() * 0.5, tilt), () => {
                  HULL.box(0, 0, 0, 6, 0.6, 5, P.plate);
                  for (const [a, b] of [
                    [-2.6, 2.1],
                    [2.7, -2.2],
                    [-2.4, -2]
                  ])
                    HULL.beam([a, 0, b], [a * 1.25, -2.6, b * 1.2], 0.26, P.metal);
                });
                B.spot(HULL.m4(cx, cy + 0.6, cz, 0, 0, tilt));
              }
            } // a gun where a box was, on a plate that is not quite level
          for (const z of [-5.5, 5.5]) HULL.beam([x0 - 1, 5.5, z], [x1 + 1, 5.5, z], 0.4, P.metal);
        });
    }
    if (o.boom) {
      // the refuelling boom along the top, its hose reel, floodlights
      HULL.at(HULL.m4(0, 21.2, 0), () => {
        HULL.truss(-30, 50, 1.8, 1.8, 16, 0.2, P.metal);
        HULL.box(51.5, 0, 0, 3, 1.4, 1.4, P.warn, HK.mark);
        HULL.at(HULL.m4(-33, 0, 0, 0, Math.PI / 2, 0), () => HULL.cyl(-1.6, 1.6, 2.4, 2.4, 20, P.hull2, HK.paint));
        HULL.box(-33, -1.6, 0, 5, 1.2, 4.2, P.metal, HK.metal);
        for (const x of [-20, 10, 40]) {
          HULL.beam([x, -0.9, 0], [x, -2.1, 0], 0.5, P.metal);
          HULL.box(x + 1.2, -1.0, 0, 0.5, 0.3, 0.5, P.lamp, HK.glow);
        }
      });
      for (const x of [-30, 10, 50]) HULL.beam([x, 3.2, 0], [x, 20.3, 0], 0.5, P.metal);
    }
    if (o.cargo === 'mines')
      for (const sd of [-1, 1])
        HULL.at(HULL.m4(A + 3, -7.5, sd * 15), () => {
          HULL.box(0, 0, 0, 5, 3.6, 5, P.hull2);
          HULL.box(0, -1.9, 0, 4.4, 0.2, 4.4, P.dark, HK.dark);
          HULL.beam([0, 1.8, 0], [3, 7, -sd * 6], 0.5, P.metal);
          HULL.beam([-2, 1.8, 0], [-2, 6, -sd * 8], 0.4, P.metal);
          B.lamp(0, -2.3, sd * 2.6, P.port, 1.2, [1.2, 0.2, sd * 0.3 + 0.3]);
        }); // the two chutes aft, below: where the mines go out
    secRadiators(B, A - 18, A - 2, 5, 32, 3, 2, Math.PI / 2, A - 22, 3.2);
    if (o.rough)
      for (let k = 0; k < 2; k++)
        HULL.at(HULL.m4(0, 0, 0, Math.PI / 2 + k * Math.PI, 0, 0), () => {
          for (let j = 0; j < 3; j++)
            HULL.at(HULL.m4(A - 14 + HULL.rnd() * 9, 9 + HULL.rnd() * 18, 0.22, 0, 0, (HULL.rnd() - 0.5) * 0.3), () =>
              HULL.box(0, 0, 0, 3 + HULL.rnd() * 3, 2.4 + HULL.rnd() * 2.4, 0.1, j % 2 ? P.plate : P.hull2)
            );
        }); // radiator panels patched with whatever plate there was
    const xr = secReactor(B, A - 20.5, 0.8, !!o.rough);
    secDrive(B, xr, 0.86);
    B.dishAt(HULL.side(H, 68, 2));
    secLamps(B, 70, 8, (58 + A) / 2, RF + 0.8, [28, RF + 3.4], [28, -RF - 0.8], A - 28, 5, 1.1);
  });
  const len = 96 - (A - 20.5 - 0.8 * 18.7 - 0.86 * 20);
  return shipEnd(B, { len, R: len / 2 + 8 });
}
const buildTanker = pal =>
  buildHauler({ key: 'tanker', name: 'Tanker', pal, seed: 45, bays: 2, cargo: 'tanks', boom: true });
const buildFreighter = pal =>
  buildHauler({ key: 'freighter', name: 'Freighter', pal, seed: 91, bays: 3, cargo: 'boxes' });
const buildLighter = pal => buildHauler({ key: 'lighter', name: 'Lighter', pal, seed: 93, bays: 1, cargo: 'boxes' });
/* the Consortium's working haulers (stage 23, the user: its fleet was only warships) */
const buildOreCarrier = pal =>
  buildHauler({
    key: 'orecarrier',
    name: 'Ore carrier',
    pal: Object.assign({}, CONSORTIUM_PAL, pal),
    seed: 101,
    bays: 3,
    cargo: 'pods'
  });
const buildBarge = pal =>
  buildHauler({
    key: 'barge',
    name: 'Repair barge',
    pal: Object.assign({}, CONSORTIUM_PAL, pal),
    seed: 103,
    bays: 2,
    cargo: 'deck'
  });
/* a mine (the minelayer's racks): a ball with six horns and a band */
function mineBody(P, r) {
  HULL.lathe(
    [
      [-r, 0.01],
      [-r * 0.7, r * 0.71],
      [0, r],
      [r * 0.7, r * 0.71],
      [r, 0.01]
    ],
    10,
    P.hull2,
    HK.paint
  );
  for (const m of [
    HULL.m4(0, 0, 0),
    HULL.m4(0, 0, 0, 0, Math.PI, 0),
    HULL.m4(0, 0, 0, 0, 0, Math.PI / 2),
    HULL.m4(0, 0, 0, 0, 0, -Math.PI / 2),
    HULL.m4(0, 0, 0, 0, Math.PI / 2, 0),
    HULL.m4(0, 0, 0, 0, -Math.PI / 2, 0)
  ])
    HULL.at(m, () => HULL.cyl(r * 0.9, r * 1.35, 0.18 * r, 0.1 * r, 6, P.metal, HK.metal));
  HULL.ring(0, r * 1.01, 0.08 * r, 14, 4, P.warn, HK.mark);
}
/* **the raiders' minelayer**, 200 m (stage 25): a hauler taken (the hulk's lines), her bays mine racks, two chutes aft */
const buildMinelayer = pal =>
  buildHauler({
    key: 'minelayer',
    name: 'Raider minelayer',
    pal: Object.assign({}, RAIDER_PAL, pal),
    seed: 151,
    bays: 2,
    cargo: 'mines',
    rough: true
  });
const buildHulk = pal =>
  buildHauler({
    key: 'hulk',
    name: 'Raider hulk',
    pal: Object.assign({}, RAIDER_PAL, pal),
    seed: 97,
    bays: 2,
    cargo: 'boxes',
    rough: true
  });

/* **The lifter**, 62 m (stage 24, the user: rockets between the ground and a spaceport): a ground-to-orbit ship of nobody's in particular —
   a stout round hull, a dark heat shield across her stern with seven bells set into it (she comes down stern first: the shield takes the
   air, the bells behind it), four landing legs folded along her, a docking collar on her blunt nose, a band of windows, a cargo door. Not
   a fin, a grid or a wing: our own. Her frame is a ship's (+X the nose) */
const LIFTER_PAL = {
  hull: 0xe4e2dc,
  hull2: 0x50555c,
  plate: 0xcdcbc4,
  accent: 0x2f7f9a,
  dark: 0x15171a
};
function buildLifter(pal) {
  const B = shipBegin('lifter', 'Lifter', Object.assign({}, LIFTER_PAL, pal), 131),
    P = B.P,
    R = 5,
    xs = -27,
    xn = 18;
  HULL.cyl(xs, xn, R, R, 36, P.hull, HK.paint, 0, 0);
  HULL.lathe(
    [
      [xn, R],
      [xn + 4, R * 0.93],
      [xn + 7.5, R * 0.74],
      [xn + 9.6, R * 0.46],
      [xn + 10.4, 1.9]
    ],
    36,
    P.hull,
    HK.paint
  ); // the nose: blunt
  HULL.cyl(xn + 10.4, xn + 11.4, 1.9, 1.7, 20, P.metal, HK.metal, 0, 0);
  HULL.cyl(xn + 11.4, xn + 11.6, 1.7, 1.7, 20, P.dark, HK.dark, 0, 2);
  HULL.ring(xn + 11.2, 1.8, 0.14, 20, 6, P.warn, HK.mark);
  /* the heat shield and the scorched skin above it */
  HULL.cyl(xs - 1.4, xs, R + 0.7, R + 0.55, 40, P.dark, HK.dark, 0, 1);
  HULL.cyl(xs, xs + 7, R + 0.03, R + 0.03, 36, P.hull2, HK.paint, 0, 0);
  HULL.ring(xs - 0.7, R + 0.7, 0.3, 40, 6, P.metal, HK.metal);
  for (const [x, w, c] of [
    [xs + 7.6, 0.9, P.accent],
    [xn - 2, 0.5, P.accent],
    [xn + 0.4, 0.25, P.warn]
  ])
    HULL.cyl(x - w / 2, x + w / 2, R + 0.05, R + 0.05, 36, c, c === P.warn ? HK.mark : HK.paint, 0, 0);
  /* seven bells in the shield */
  const bell = (y, z, k) =>
    HULL.at(HULL.m4(xs - 1.4, y, z), () => {
      HULL.lathe(
        [
          [-2.6 * k, 1.05 * k],
          [-1.6 * k, 0.95 * k],
          [-0.7 * k, 0.62 * k],
          [0, 0.42 * k]
        ],
        16,
        P.dark,
        HK.dark
      );
      HULL.cyl(-2.5 * k, -0.1, 0.9 * k, 0.4 * k, 16, P.dark, HK.nozzle, 0.6, 0, true);
    });
  bell(0, 0, 1.25);
  for (let i = 0; i < 6; i++) bell(Math.cos((i / 6) * TAU) * 3.4, Math.sin((i / 6) * TAU) * 3.4, 1);
  B.plume.push([xs - 3.6, 0, 0, 4.4, 300]);
  /* four legs folded along her, their pads against the shield */
  for (let i = 0; i < 4; i++)
    HULL.at(HULL.m4(0, 0, 0, (i / 4) * TAU + Math.PI / 4, 0, 0), () => {
      HULL.box(xs + 6, R + 0.55, 0, 13, 0.9, 1.3, P.hull2);
      HULL.box(xs + 12.4, R + 0.35, 0, 1.6, 0.6, 2.2, P.metal, HK.metal);
      HULL.box(xs + 0.2, R + 0.7, 0, 1.4, 1.2, 2.6, P.metal, HK.metal);
      HULL.beam([xs + 9, R, 0.5], [xs + 3, R + 0.9, 0.5], 0.22, P.metal);
    });
  /* windows near the nose, a cargo door, the thrusters */
  for (let i = 0; i < 14; i++)
    HULL.at(HULL.m4(0, 0, 0, (i / 14) * TAU, 0, 0), () =>
      HULL.box(xn + 1.6, R + 0.02, 0, 0.7, 0.06, 0.9, P.lamp, HK.glow)
    );
  HULL.at(HULL.m4(-2, 0, 0, Math.PI / 2, 0, 0), () => HULL.at(HULL.m4(0, R, 0), () => hatch(P, 8, 2.4)));
  HULL.at(HULL.m4(-2, 0, 0, -Math.PI / 2, 0, 0), () => HULL.at(HULL.m4(0, R, 0), () => hatch(P, 3, 1.8)));
  for (const x of [xn + 3, xs + 9])
    for (let i = 0; i < 4; i++)
      HULL.at(HULL.m4(x, 0, 0, (i / 4) * TAU, 0, 0), () =>
        HULL.at(HULL.m4(0, R - 0.2, 0), () => HULL.at(HULL.sc(0, 0, 0, 0.6), () => rcsBlock(P)))
      );
  secLamps(B, xn - 4, R + 0.2, xs + 9, R + 0.2, [xn + 5, R * 0.9], [xs + 4, -R - 0.2], xs + 2, R * 0.6, 0.8);
  return shipEnd(B, {});
}

/* The tug, 46 m: all engine and arms. Four grapple arms round a pushing collar, a drive too big for its hull */
function buildTug(pal, skiff) {
  // skiff: the raiders' — the same hull, guns for arms
  const B = shipBegin(skiff ? 'skiff' : 'tug', skiff ? 'Raider skiff' : 'Tug', pal, skiff ? 59 : 57),
    P = B.P;
  const H = secCitadel(B, [
    { x: -7, ry: 3.3, rz: 3.8 },
    { x: -4, ry: 4.2, rz: 4.8 },
    { x: 8, ry: 4.2, rz: 4.8 },
    { x: 12, ry: 3.0, rz: 3.4 }
  ]);
  HULL.cyl(12, 13.4, 2.5, 2.3, 20, P.metal, HK.metal, 0, 0);
  HULL.cyl(13.4, 13.6, 2.3, 2.3, 20, P.dark, HK.dark, 0, 2);
  HULL.ring(13.4, 2.4, 0.16, 20, 6, P.warn, HK.mark); // the pushing collar
  secBands(B, H, [
    [5.2, 1.3, P.warn],
    [3.6, 0.4, P.accent],
    [-3.2, 0.4, P.warn]
  ]);
  secStrakes(B, H, [[-3.8, 7.8, 1]]);
  for (const i of [7, 0, 6]) H.on(9.6, i, () => HULL.box(0, 0.05, 0, 2.6, 0.1, H.w(9.6, i) * 0.78, P.glass, HK.glass)); // the wheelhouse's glazing
  secPorts(B, H, [1, 5], -1.5, 3, 1, 2.6);
  H.on(1, 3, () => dockCollar(P, 0.6));
  if (!skiff) H.on(1.5, 7, () => hatch(P, 2.4, 2.0));
  for (const i of [0, 2, 4, 6]) {
    H.on(6.2, i, () => rcsBlock(P));
    H.on(-2.2, i, () => rcsBlock(P));
  }
  if (skiff) {
    // a raider's: no arms — a gun along each flank, turrets above and below, plates welded on
    for (const s of [-1, 1])
      HULL.at(HULL.m4(2, 0, s * 5.6), () => {
        HULL.box(0, 0, 0, 13, 1.6, 1.6, P.hull2);
        HULL.cyl(6.5, 19, 0.34, 0.26, 8, P.dark, HK.dark);
        HULL.cyl(18.4, 19.4, 0.42, 0.42, 8, P.metal, HK.metal);
        HULL.box(-3, 0, 0, 3, 2.2, 2.2, P.plate);
      });
    B.spot(HULL.side(H, 4.5, 7), 0.8);
    B.spot(HULL.side(H, 4.5, 3), 0.8);
    for (let i = 0; i < 8; i += 2)
      H.on(-0.5 + HULL.rnd() * 5, i, () =>
        HULL.box(0, 0.16, 0, 3 + HULL.rnd() * 2, 0.32, 2.2, HULL.rnd() < 0.5 ? P.plate : P.hull2)
      );
    juryRig(B, H, -3.4, 7.4);
  } else
    for (let k = 0; k < 4; k++) {
      const a = Math.PI / 4 + (k * Math.PI) / 2,
        c = Math.cos(a),
        s = Math.sin(a); // the grapple arms: a shoulder, an elbow, a pad; a lamp at the elbow
      HULL.beam([8.5, c * 4.7, s * 5.3], [17.5, c * 7.8, s * 8.8], 0.75, P.warn, HK.mark);
      HULL.beam([17.5, c * 7.8, s * 8.8], [22.2, c * 6.0, s * 6.8], 0.6, P.metal);
      HULL.beam([10.5, c * 3.4, s * 3.9], [14.6, c * 6.6, s * 7.5], 0.36, P.metal);
      HULL.at(HULL.m4(22.5, c * 6.0, s * 6.8), () => {
        HULL.box(0, 0, 0, 0.7, 2.4, 2.4, P.dark, HK.dark);
        HULL.box(0.4, 0, 0, 0.1, 1.8, 1.8, P.warn, HK.mark);
      });
      HULL.at(HULL.m4(17.5, c * 7.8, s * 8.8), () => {
        HULL.box(0, 0, 0, 1.1, 1.1, 1.1, P.metal, HK.metal);
        HULL.box(0.65, 0, 0, 0.2, 0.5, 0.5, P.lamp, HK.glow);
      });
    }
  secTanks(B, -5.6, 6.4, 1.7, 6.6, 2, Math.PI / 2, null, () => true);
  secRadiators(B, -10.2, -3.6, 4.7, 13.5, 2, 2, 0, null, 3.0);
  const xr = secReactor(B, -7.2, 0.34, false);
  secDrive(B, xr, 0.5);
  secLamps(B, 4, 5.3, -4, 5.3, [2, 4.9], [2, -4.9], -9.5, 2.4, 0.7);
  return shipEnd(B, { len: 46.5, R: 27 });
}
/* The mining ship, 205 m (the second design — the user, 2026-12-13, of the first: "few details, and the open baskets of
   rock look odd"). Nothing is carried in the open: a capture cage at the bow swallows a boulder, petals close on it, the
   crusher's drum behind the cage grinds it; conveyor tubes run it aft over the control hull to a centrifuge and a
   smelter on top of the spine; sealed ore pods hang along both sides; slag goes out of a tube below. Two arms beside
   the cage, a gantry crane over the works, a rack of prospecting drones, four radiators for the smelter's heat. */
function buildMiner(pal) {
  const B = shipBegin('miner', 'Mining ship', pal, 63),
    P = B.P,
    HOT = P.hot;
  /* ---- the control hull amidships-forward: it flares into the crusher's housing ---- */
  const H = secCitadel(B, [
    { x: 26, ry: 5.6, rz: 6.6 },
    { x: 30, ry: 6.6, rz: 7.8 },
    { x: 52, ry: 6.6, rz: 7.8 },
    { x: 56.5, ry: 8.2, rz: 9.2 }
  ]);
  secBands(B, H, [
    [48.6, 1.8, P.warn],
    [46.4, 0.5, P.warn],
    [29.2, 0.4, P.warn],
    [33, 0.9, P.accent]
  ]);
  secPorts(B, H, [1, 5], 35.5, 4, 1);
  secHatches(B, H, [1, 5], 50.2, null);
  H.on(40, 3, () => dockCollar(P, 0.8));
  for (const i of [7, 0, 6]) H.on(50.4, i, () => HULL.box(0, 0.05, 0, 2.4, 0.1, H.w(50.4, i) * 0.8, P.glass, HK.glass)); // the works' control room looks forward over the cage
  H.on(38, 7, () => gondola(P));
  secOddPlates(B, H, 33, 3, 5.4);
  secStrakes(B, H, [[30.3, 51.7, 1]]);
  secBelt(B, H, [2, 4], 41, 12);
  for (const i of [0, 2, 4, 6]) {
    H.on(53.6, i, () => HULL.at(HULL.sc(0, 0, 0, 0.8), () => rcsBlock(P)));
    H.on(28, i, () => HULL.at(HULL.sc(0, 0, 0, 0.8), () => rcsBlock(P)));
  }
  for (const [x, i] of [
    [44.5, 0],
    [44.5, 4]
  ])
    B.spot(HULL.side(H, x, i), 0.9);
  B.dishAt(HULL.side(H, 36, 2));
  B.dishAt(HULL.side(H, 36, 6));
  /* ---- the crusher's housing (its drum turns: below) ---- */
  HULL.cyl(56.5, 69, 11, 11, 28, P.hull2, HK.paint, 0, 1);
  HULL.cyl(69, 70.2, 11, 11.8, 28, P.metal, HK.metal, 0, 0);
  HULL.ring(57, 11.1, 0.4, 28, 6, P.warn, HK.mark);
  HULL.ring(68.4, 11.1, 0.4, 28, 6, P.warn, HK.mark);
  for (let k = 0; k < 8; k++)
    HULL.at(HULL.m4(0, 0, 0, (k * TAU) / 8 + TAU / 16, 0, 0), () => {
      HULL.wedge(62.5, 11, 0, 10, 0.2, 2.4, 2.2, P.plate);
      HULL.box(66.6, 12.2, 0, 1.6, 2.4, 2.6, P.metal, HK.metal);
      if (k % 2) HULL.box(60, 11.25, 0, 3, 0.5, 1.2, P.lamp, HK.glow);
    }); // buttresses; drive motors; status lights
  for (const s of [-1, 1])
    HULL.at(HULL.m4(62.5, 0, s * 12.4), () => {
      HULL.box(0, 0, 0, 8, 6, 3, P.hull2);
      HULL.box(0, 0, s * 1.55, 6, 4, 0.1, P.dark, HK.dark);
      for (let k = 0; k < 3; k++) HULL.box(-2 + k * 2, 0, s * 1.62, 0.5, 3, 0.06, HOT, HK.glow);
    }); // the drum's gearboxes, their vents glowing
  /* ---- the capture cage: ring frames, longerons, braces; cutters inside; petals at the mouth, open ---- */
  const CR = [
    [72, 13.4],
    [84, 13.9],
    [96, 14.4],
    [107, 14.9]
  ];
  for (const [x, r] of CR)
    HULL.ring(x, r, x > 100 ? 0.6 : 0.42, 36, 6, x > 100 ? P.warn : P.metal, x > 100 ? HK.mark : HK.metal);
  for (let k = 0; k < 12; k++) {
    const a = (k * TAU) / 12,
      c = Math.cos(a),
      s = Math.sin(a);
    HULL.beam([70, c * 11.6, s * 11.6], [72, c * 13.4, s * 13.4], 0.5, P.metal);
    HULL.beam([72, c * 13.4, s * 13.4], [107, c * 14.9, s * 14.9], k % 3 ? 0.36 : 0.6, P.metal);
    for (let j = 0; j < 3; j++) {
      const a2 = ((k + (j % 2 ? 1 : -1) * 1) * TAU) / 12;
      if (k % 2 === 0)
        HULL.beam(
          [CR[j][0], c * CR[j][1], s * CR[j][1]],
          [CR[j + 1][0], Math.cos(a2) * CR[j + 1][1], Math.sin(a2) * CR[j + 1][1]],
          0.22,
          P.metal
        );
    }
  }
  for (let k = 0; k < 6; k++)
    HULL.at(HULL.m4(0, 0, 0, (k * TAU) / 6 + 0.26, 0, 0), () => {
      HULL.at(HULL.m4(84, 13.3, 0, 0, 0, -1.15), () => {
        HULL.box(0, 0, 0, 3.6, 1.6, 1.6, P.hull2);
        HULL.cyl(1.8, 3.4, 0.6, 0.45, 10, P.metal, HK.metal, 0, 0);
        HULL.cyl(3.4, 3.6, 0.36, 0.36, 10, HOT, HK.glow, 0, 2);
      });
      HULL.box(96, 14.0, 0, 0.7, 0.5, 0.7, P.lamp, HK.glow);
      HULL.box(106.4, 14.2, 0, 0.5, 0.5, 1.4, P.lamp, HK.glow);
    }); // cutting beams' emitters aimed at the middle; floodlights
  /* the petals: four tapering jaws hinged on the mouth ring, standing open; ribbed outside, their tips marked */
  for (let k = 0; k < 4; k++)
    HULL.at(HULL.m4(0, 0, 0, (k * TAU) / 4, 0, 0), () =>
      HULL.at(HULL.m4(107.4, 15.1, 0, 0, 0, 0.62), () => {
        const a = 6.8,
          b = 3.2,
          L = 12,
          t = 0.28,
          T = [
            [0, t, -a],
            [0, t, a],
            [L, t, b],
            [L, t, -b]
          ],
          U_ = T.map(q => [q[0], -t, q[2]]);
        HULL.face(T, P.hull2, HK.paint);
        HULL.face([U_[1], U_[0], U_[3], U_[2]], P.plate, HK.paint);
        for (let i = 0; i < 4; i++) {
          const n = (i + 1) % 4;
          HULL.face([T[i], U_[i], U_[n], T[n]], P.hull2, HK.paint);
        }
        for (const z of [-2.1, 0, 2.1]) HULL.box(L / 2, t + 0.12, z, L * 0.86, 0.24, 0.42, P.metal, HK.metal);
        HULL.box(L - 0.5, 0, 0, 1.0, 0.7, b * 2 + 0.2, P.warn, HK.mark);
        HULL.box(1.2, t + 0.05, 0, 0.6, 0.1, a * 1.7, P.warn, HK.mark);
        for (const z of [-4.6, 0, 4.6])
          HULL.at(HULL.m4(0, 0, z, Math.PI / 2, 0, 0), () =>
            HULL.at(HULL.m4(0, 0, 0, 0, 0, Math.PI / 2), () => HULL.cyl(-0.9, 0.9, 0.55, 0.55, 10, P.metal, HK.metal))
          ); // hinge knuckles
      })
    );
  /* ---- two arms beside the cage: shoulder on the housing, elbow, a three-fingered claw ---- */
  for (const s of [-1, 1]) {
    const A = [63, 0, s * 14],
      E = [86, 0, s * 23],
      W = [106, 0, s * 20.5];
    HULL.beam(A, E, 1.3, P.warn, HK.mark);
    HULL.beam(E, W, 1.0, P.warn, HK.mark);
    HULL.beam([67, 0, s * 15], [80, 0, s * 21.4], 0.4, P.dark);
    HULL.beam([89, 0, s * 23.2], [101, 0, s * 21.6], 0.34, P.dark);
    for (const p of [A, E, W])
      HULL.at(HULL.m4(p[0], p[1], p[2], Math.PI / 2, 0, Math.PI / 2), () =>
        HULL.cyl(-1.1, 1.1, 1.3, 1.3, 14, P.metal, HK.metal)
      );
    HULL.box(E[0], 1.5, E[2], 0.6, 0.5, 0.6, P.lamp, HK.glow);
    for (const [dy, dz] of [
      [1, 0],
      [-0.6, 0.8],
      [-0.6, -0.8]
    ]) {
      HULL.beam(W, [111, dy * 2.6, W[2] + dz * 2.6 - s * 1.5], 0.5, P.metal);
      HULL.beam([111, dy * 2.6, W[2] + dz * 2.6 - s * 1.5], [114.5, dy * 1.0, W[2] + dz * 1.0 - s * 4.2], 0.42, P.dark);
    }
  }
  /* ---- the spine; conveyor tubes from the crusher aft over the control hull ---- */
  secSpine(B, -66, 26, 6, 13, -69);
  HULL.cyl(24.8, 26, 5.0, 5.4, 16, P.hull2, HK.paint);
  for (const s of [-1, 1]) {
    HULL.at(HULL.m4(0, 8.4, s * 4.4), () => {
      HULL.cyl(-34, 58, 0.8, 0.8, 10, P.metal, HK.metal, 0, 0);
      for (let x = -30; x <= 54; x += 12) HULL.ring(x, 0.86, 0.14, 10, 5, P.dark, HK.dark);
    });
    for (let x = -30; x <= 18; x += 12) HULL.beam([x, 3, s * 3], [x, 7.7, s * 4.4], 0.34, P.metal);
    HULL.beam([56.5, 8.6, s * 4.4], [61, 10.6, s * 4.4], 1.3, P.metal);
  }
  /* ---- the works on top: the centrifuge's cradle (its drum turns: below), the smelter with its vents and stacks ---- */
  for (const x of [1.2, 14.8]) {
    HULL.ring(x, 5.2, 0.4, 24, 6, P.metal, HK.metal);
  }
  HULL.at(HULL.m4(0, 14.4, 0), () => {
    for (const x of [1.2, 14.8]) {
      HULL.ring(x, 5.3, 0.45, 24, 6, P.warn, HK.mark);
      for (const s of [-1, 1]) HULL.beam([x, -4.6, s * 2.6], [x, -11.2, s * 3], 0.5, P.metal);
    }
    HULL.box(17.4, -3.4, 0, 3.4, 3, 4.4, P.hull2);
    HULL.box(17.4, -1.8, 0, 2.4, 0.2, 3.4, HOT, HK.glow);
  });
  HULL.at(HULL.m4(-21, 9.3, 0), () => {
    HULL.box(0, 4, 0, 22, 8, 10.4, P.hull2);
    HULL.wedge(12.6, 0, 0, 3.2, 8, 3, 10.4, P.hull2);
    HULL.wedge(-12.6, 0, 0, 3.2, 3, 8, 10.4, P.hull2);
    HULL.box(0, 8.1, 0, 20, 0.2, 8.4, P.plate);
    for (const s of [-1, 1]) {
      HULL.box(0, 4.6, s * 5.25, 20.6, 0.5, 0.12, P.warn, HK.mark);
      for (let k = 0; k < 6; k++) {
        HULL.box(-8.5 + k * 3.4, 2.6, s * 5.24, 2.2, 1.5, 0.1, P.dark, HK.dark);
        HULL.box(-8.5 + k * 3.4, 2.6, s * 5.3, 1.8, 0.24, 0.06, HOT, HK.glow);
        HULL.box(-8.5 + k * 3.4, 2.1, s * 5.3, 1.8, 0.24, 0.06, HOT, HK.glow);
      }
    } // the furnace's vents
    for (const x of [-7, 0, 7])
      HULL.at(HULL.m4(x, 8.2, 0, 0, 0, Math.PI / 2), () => {
        HULL.cyl(0, 4.6, 1.0, 0.8, 12, P.metal, HK.metal, 0, 0);
        HULL.cyl(4.6, 5.2, 1.05, 1.05, 12, P.dark, HK.dark);
        HULL.cyl(0.02, 4.5, 0.6, 0.5, 10, HOT, HK.nozzle, 0.9, 0, true);
      }); // stacks
    for (const s of [-1, 1]) HULL.beam([-13, 2, s * 3.4], [-23, -5, s * 2.6], 0.6, P.metal); // heat pipes to the radiators
  });
  /* ---- a gantry crane over the works: rails on posts, the bridge with its trolley and hook ---- */
  for (const s of [-1, 1]) {
    HULL.at(HULL.m4(0, 21.6, s * 7.6), () => HULL.truss(-36, 24, 1.2, 1.2, 12, 0.16, P.warn));
    for (const x of [-36, -6, 24]) {
      HULL.beam([x, 3, s * 3], [x, 21, s * 7.6], 0.5, P.metal);
      HULL.box(x, 21.0, s * 7.6, 0.6, 0.4, 0.6, P.lamp, HK.glow);
    }
  }
  HULL.box(8, 21.6, 0, 2.6, 1.6, 16.6, P.hull2);
  HULL.box(8, 20.4, 2.5, 2.2, 1.0, 2.2, P.metal, HK.metal);
  HULL.beam([8, 19.9, 2.5], [8, 17.2, 2.5], 0.2, P.dark);
  HULL.box(8, 16.9, 2.5, 1.2, 0.6, 1.2, P.warn, HK.mark);
  /* ---- sealed ore pods along both sides: ribbed drums with a hatch, a feed from the conveyor, a status lamp ---- */
  for (const s of [-1, 1])
    for (let k = 0; k < 4; k++)
      HULL.at(HULL.m4(-33.5 + k * 14.2, 0, s * 10.4), () => {
        const C = secCitadel(B, [
          { x: -6.4, ry: 3.6, rz: 3.6 },
          { x: -5.4, ry: 4.6, rz: 4.6 },
          { x: 5.4, ry: 4.6, rz: 4.6 },
          { x: 6.4, ry: 3.6, rz: 3.6 }
        ]);
        secBands(B, C, [
          [-3.2, 0.5, P.warn],
          [3.2, 0.5, P.warn]
        ]);
        for (const x of [-5.3, 0, 5.3]) HULL.ring(x, 4.98, 0.22, 8, 5, P.metal, HK.metal);
        C.on(0, s > 0 ? 1 : 5, () => {
          hatch(P, 3.4, 2.6);
          HULL.box(-3, 0.2, 0, 0.5, 0.3, 0.5, k % 2 ? P.stbd : P.lamp, HK.glow);
        });
        HULL.beam([0, 4.6, 0], [0, 8.2, -s * 5.6], 0.7, P.metal);
        HULL.beam([0, 0, -s * 4.6], [0, 0, -s * 7.6], 1.3, P.metal);
        HULL.box(0, -5.1, 0, 2.4, 1.2, 2.4, P.hull2);
        HULL.box(0, -5.75, 0, 1.6, 0.1, 1.6, P.warn, HK.mark); // the feed, the mount, the discharge valve
      });
  /* ---- below: two tanks, the slag tube, the drones' rack ---- */
  for (const s of [-1, 1])
    HULL.at(HULL.m4(0, -7.4, s * 3.5), () => {
      HULL.tank(-36, 2, 3.0, 16, s > 0 ? P.foil : P.foilW);
      for (const x of [-30, -17, -4]) {
        HULL.ring(x, 3.08, 0.18, 16, 5, P.metal, HK.metal);
        HULL.beam([x, 3, 0], [x, 4.6, -s * 1], 0.4, P.metal);
      }
    });
  HULL.at(HULL.m4(0, -11.8, 0), () => {
    HULL.cyl(-52, -34, 1.3, 1.3, 14, P.metal, HK.metal, 0, 0);
    HULL.cyl(-55, -52, 1.9, 1.3, 14, P.dark, HK.dark, 0, 0);
    HULL.cyl(-55, -52, 1.75, 1.2, 14, HOT, HK.nozzle, 0.8, 0, true);
    HULL.ring(-52, 1.4, 0.2, 14, 5, P.warn, HK.mark);
    for (const x of [-48, -38]) HULL.beam([x, 1.2, 0], [x, 8.8, 0], 0.4, P.metal);
  });
  HULL.at(HULL.m4(14, -6.2, 0), () => {
    for (const z of [-4.2, 4.2]) for (const y of [0, -4.4]) HULL.beam([-7, y, z], [7, y, z], 0.3, P.warn, HK.mark);
    for (const x of [-7, 0, 7]) for (const z of [-4.2, 4.2]) HULL.beam([x, 3, z * 0.7], [x, -4.4, z], 0.3, P.metal);
    for (let k = 0; k < 3; k++)
      for (const z of [-2.2, 2.2])
        HULL.at(HULL.m4(-4.6 + k * 4.6, -2.2, z), () => {
          HULL.box(0, 0, 0, 2.2, 1.7, 1.7, P.hull);
          HULL.box(0, 0, 0, 0.5, 1.74, 1.74, P.accent, HK.mark);
          HULL.at(HULL.m4(1.1, 0, 0), () =>
            HULL.lathe(
              [
                [0, 0.15],
                [0.25, 0.6],
                [0.5, 0.9]
              ],
              10,
              P.plate,
              HK.paint
            )
          );
          HULL.box(-1.15, 0.5, 0, 0.1, 0.3, 0.3, P.port, HK.glow);
          for (const w of [-1, 1]) HULL.box(0, 0, w * 1.5, 1.6, 0.06, 1.3, P.rad, HK.radiator, 0.7);
        });
  }); // six prospecting drones docked
  /* ---- radiators for the smelter's heat, the reactor, the drive ---- */
  secRadiators(B, -64.5, -41.5, 5, 35, 3, 4, Math.PI / 4, -69, 3.0);
  const xr = secReactor(B, -67.5, 0.8, false);
  secDrive(B, xr, 0.8);
  secLamps(B, 44, 8.2, -26, 15.4, [-21, 23.4], [14, -11.4], -74, 4.8, 1.0);
  /* ---- what turns: the crusher's drum (its teeth seen through the cage), the centrifuge ---- */
  B.dyn.push({
    make() {
      HULL.open(64);
      HULL.cyl(-1.4, 1.6, 10, 9.4, 28, P.dark, HK.dark);
      HULL.lathe(
        [
          [1.6, 3.2],
          [3.4, 1.6],
          [4.6, 0.01]
        ],
        14,
        P.metal,
        HK.metal
      );
      for (let r = 0; r < 3; r++)
        for (let k = 0; k < 6 + r * 4; k++)
          HULL.at(HULL.m4(1.6, 0, 0, (k * TAU) / (6 + r * 4) + r * 0.4, 0, 0), () =>
            HULL.at(HULL.m4(0.6, 3.6 + r * 2.4, 0, 0, 0, -Math.PI / 2), () =>
              HULL.wedge(0, 0, 0, 1.5, 1.4, 0.15, 1.2, P.metal, HK.metal)
            )
          );
      for (let k = 0; k < 6; k++)
        HULL.at(HULL.m4(1.62, 0, 0, (k * TAU) / 6, 0, 0), () => HULL.box(0, 6, 0, 0.1, 7, 0.5, P.warn, HK.mark));
      const m = HULL.mesh(B.mat);
      m.position.x = 69.4;
      return m;
    },
    tick(node, dt) {
      node.rotation.x += dt * 0.5;
    }
  });
  B.dyn.push({
    make() {
      HULL.open(65);
      HULL.cyl(-5.6, 5.6, 4.6, 4.6, 24, P.hull, HK.paint);
      for (const x of [-4.2, 0, 4.2]) HULL.cyl(x - 0.5, x + 0.5, 4.68, 4.68, 24, x ? P.accent : P.warn, HK.mark, 0, 0);
      for (let k = 0; k < 8; k++)
        HULL.at(HULL.m4(0, 0, 0, (k * TAU) / 8, 0, 0), () => {
          HULL.box(2.1, 4.75, 0, 2.6, 0.3, 1.2, P.plate);
          HULL.box(-2.1, 4.75, 0, 2.6, 0.3, 1.2, P.plate);
          HULL.box(5.7, 2.6, 0, 0.14, 3.6, 0.6, P.metal, HK.metal);
          HULL.box(-5.7, 2.6, 0, 0.14, 3.6, 0.6, P.metal, HK.metal);
        });
      HULL.cyl(-6.6, 6.6, 0.9, 0.9, 12, P.metal, HK.metal);
      const m = HULL.mesh(B.mat);
      m.position.set(8, 14.4, 0);
      return m;
    },
    tick(node, dt) {
      node.rotation.x += dt * 2.2;
    }
  });
  return shipEnd(B, {});
}
/* The shuttle, 23 m: between ships and down to a station. A glazed nose with a docking ring, two small drives, flush radiators */
function buildShuttle(pal) {
  const B = shipBegin('shuttle', 'Shuttle', pal, 69),
    P = B.P;
  const H = secCitadel(B, [
    { x: -8, ry: 2.5, rz: 3.0 },
    { x: -6, ry: 3.0, rz: 3.6 },
    { x: 4, ry: 3.0, rz: 3.6 },
    { x: 8.5, ry: 2.1, rz: 2.6 },
    { x: 10.5, ry: 1.15, rz: 1.45 }
  ]);
  HULL.cyl(10.5, 11.3, 1.15, 1.05, 16, P.metal, HK.metal, 0, 0);
  HULL.cyl(11.3, 11.45, 1.05, 1.05, 16, P.dark, HK.dark, 0, 2);
  HULL.ring(11.3, 1.1, 0.1, 16, 6, P.warn, HK.mark);
  secBands(B, H, [
    [2.4, 0.8, P.accent],
    [-5.2, 0.3, P.warn]
  ]);
  secStrakes(B, H, [[-5.9, 3.9, 1]]);
  for (const i of [7, 0, 6]) H.on(6.4, i, () => HULL.box(0, 0.04, 0, 2.6, 0.08, H.w(6.4, i) * 0.8, P.glass, HK.glass));
  for (const i of [1, 5])
    for (let k = 0; k < 3; k++) H.on(-3.6 + k * 2.1, i, () => HULL.box(0, 0.03, 0.5, 0.8, 0.06, 0.3, P.lamp, HK.glow));
  H.on(-1, 7, () => dockCollar(P, 0.42));
  H.on(0, 3, () => hatch(P, 2.2, 1.8));
  for (const i of [2, 4])
    H.on(-1.5, i, () => {
      const w = H.w(-1.5, i) - 0.5;
      HULL.box(0, 0.06, 0, 7, 0.12, w, P.rad, HK.radiator, 0.4);
      HULL.box(0, 0.08, w / 2, 7.2, 0.16, 0.14, P.metal, HK.metal);
      HULL.box(0, 0.08, -w / 2, 7.2, 0.16, 0.14, P.metal, HK.metal);
    });
  for (const i of [0, 2, 4, 6]) {
    H.on(5.4, i, () => HULL.at(HULL.sc(0, 0, 0, 0.5), () => rcsBlock(P)));
    H.on(-5, i, () => HULL.at(HULL.sc(0, 0, 0, 0.5), () => rcsBlock(P)));
  }
  HULL.cyl(-9, -8, 2.2, 2.6, 16, P.hull2, HK.paint);
  HULL.box(-9.3, 0, 0, 0.8, 2.2, 5.4, P.metal, HK.metal);
  for (const s of [-1, 1]) secDrive(B, -9.4, 0.16, 0, s * 1.75);
  for (const [y, z] of [
    [2.6, 0],
    [-2.6, 0]
  ])
    HULL.at(HULL.m4(0, y, z), () => HULL.cyl(-4, 1, 0.04, 0.02, 5, P.dark, HK.dark, 0, 0));
  secLamps(B, 3, 3.9, -5, 3.9, [0, 3.6], [0, -3.3], -8.6, 2.2, 0.5);
  return shipEnd(B, { len: 24.2, R: 14 });
}
/* The drone, 9 m: a picket's eyes. A dish, a sensor ball, two panels, one small drive */
function buildDrone(pal) {
  const B = shipBegin('drone', 'Drone', pal, 75),
    P = B.P;
  const H = secCitadel(B, [
    { x: -2, ry: 1.05, rz: 1.05 },
    { x: 2, ry: 1.05, rz: 1.05 }
  ]);
  HULL.loft(
    [
      { x: -2.3, ry: 0.8, rz: 0.8 },
      { x: -2, ry: 1.05, rz: 1.05 }
    ],
    8,
    P.hull2,
    HK.paint,
    1,
    1
  );
  secBands(B, H, [
    [1.2, 0.4, P.accent],
    [-1.4, 0.2, P.warn]
  ]);
  HULL.at(HULL.m4(2, 0, 0), () => {
    HULL.lathe(
      [
        [0, 0.2],
        [0.3, 0.95],
        [0.7, 1.5],
        [1.0, 1.8]
      ],
      18,
      P.hull,
      HK.paint
    );
    HULL.lathe(
      [
        [0, 0.16],
        [0.3, 0.9],
        [0.7, 1.45],
        [1.0, 1.76]
      ],
      18,
      P.plate,
      HK.paint,
      0,
      true
    );
    HULL.cyl(0, 1.5, 0.05, 0.04, 5, P.metal, HK.metal);
  });
  H.on(0, 3, () =>
    HULL.at(HULL.m4(0, 0, 0, 0, 0, Math.PI / 2), () =>
      HULL.lathe(
        [
          [0, 0.55],
          [0.4, 0.5],
          [0.7, 0.3],
          [0.82, 0.01]
        ],
        12,
        P.glass,
        HK.glass
      )
    )
  );
  for (const s of [-1, 1]) {
    HULL.beam([0, 0, s * 1.0], [0, 0, s * 1.7], 0.14, P.metal);
    for (const f of [-1, 1]) {
      const z0 = s * 1.7,
        z1 = s * 5.6,
        Q = [
          [-1.3, f * 0.03, z0],
          [1.3, f * 0.03, z0],
          [1.3, f * 0.03, z1],
          [-1.3, f * 0.03, z1]
        ];
      HULL.face(f * s > 0 ? [Q[1], Q[0], Q[3], Q[2]] : Q, P.rad, HK.radiator, 0.6);
    }
    for (const x of [-1.3, 1.3]) HULL.beam([x, 0, s * 1.7], [x, 0, s * 5.6], 0.1, P.metal);
    HULL.beam([-1.3, 0, s * 5.6], [1.3, 0, s * 5.6], 0.1, P.metal);
  }
  for (const i of [0, 2, 4, 6]) H.on(-1.2, i, () => HULL.at(HULL.sc(0, 0, 0, 0.32), () => rcsBlock(P)));
  for (const [y, z] of [
    [1.0, 0.4],
    [1.0, -0.4]
  ])
    HULL.at(HULL.m4(0, y, z), () => HULL.cyl(-1.5, 2.6, 0.03, 0.015, 5, P.dark, HK.dark, 0, 0));
  secDrive(B, -2.3, 0.075);
  B.lamp(0, 1.25, 0, P.port, 0.6, [1.2, 0.08, 0]);
  return shipEnd(B, { len: 7.8, R: 6.2 });
}
/* a deck crane: a pedestal on the hull (written now, into the hull) and, turning on it, a cab and a box boom with its hook.
   m: a frame on the hull, +Y out of it; len the boom's; a0 where it rests */
function addCrane(B, m, len, seed, a0) {
  const P = B.P,
    world = HULL.T.clone().multiply(m);
  HULL.at(m, () =>
    HULL.at(HULL.m4(0, 0, 0, 0, 0, Math.PI / 2), () => {
      HULL.cyl(0, 3.2, 2.6, 2.1, 16, P.hull2, HK.paint, 0, 0);
      HULL.ring(3.2, 2.2, 0.26, 16, 5, P.warn, HK.mark);
    })
  );
  B.dyn.push({
    make() {
      HULL.open(seed);
      const up = 0.3,
        tx = 1.6 + Math.cos(up) * len,
        ty = 2.2 + Math.sin(up) * len;
      HULL.at(HULL.m4(0, 0, 0, 0, 0, Math.PI / 2), () => HULL.cyl(0, 0.5, 2.3, 2.3, 16, P.metal, HK.metal));
      HULL.box(-0.8, 1.9, 0, 5.6, 2.8, 3.8, P.hull2);
      HULL.wedge(-4.6, 0.5, 0, 2, 0.4, 2.8, 3.8, P.hull2);
      HULL.box(-2.4, 1.7, 0, 2.2, 2.4, 4.2, P.plate);
      HULL.box(1.6, 2.4, 1.1, 1.3, 1.3, 1.5, P.glass, HK.glass);
      HULL.box(-0.8, 3.36, 0, 4.4, 0.12, 2.8, P.plate);
      HULL.beam([-1.6, 3.3, 0], [-0.4, 8.2, 0], 0.5, P.metal);
      HULL.at(HULL.m4(1.6, 2.2, 0, 0, 0, up), () => {
        HULL.box(len / 2, 0, 0, len, 1.7, 1.7, P.warn, HK.mark);
        for (let x = 4; x < len - 2; x += 6) HULL.box(x, 0, 0, 0.8, 1.76, 1.76, P.dark, HK.dark);
        HULL.box(len + 0.9, 0, 0, 1.8, 2.2, 2.2, P.metal, HK.metal);
        HULL.box(len + 1.9, 0.3, 0, 0.2, 0.6, 0.6, P.lamp, HK.glow);
      });
      HULL.beam([-0.4, 8.2, 0], [tx - 1, ty + 0.7, 0], 0.16, P.dark);
      HULL.beam([-0.4, 8.2, 0], [1.6 + Math.cos(up) * len * 0.5, 2.9 + Math.sin(up) * len * 0.5, 0], 0.16, P.dark);
      HULL.beam([tx + 0.9, ty, 0], [tx + 0.9, ty - 7, 0], 0.2, P.dark);
      HULL.box(tx + 0.9, ty - 7.6, 0, 1.5, 1.2, 1.5, P.warn, HK.mark);
      const mesh = HULL.mesh(B.mat),
        piv = new THREE.Group(),
        base = new THREE.Group();
      base.applyMatrix4(world);
      piv.position.y = 3.2;
      piv.rotation.y = a0;
      piv.add(mesh);
      base.add(piv);
      piv.userData = { a: a0, ta: a0, wait: 4 + (seed % 9) };
      return base;
    },
    tick(node, dt) {
      const p = node.children[0],
        d = p.userData;
      if ((d.wait -= dt) <= 0) {
        d.ta = a0 + (HULL.rnd() - 0.5) * 3.6;
        d.wait = 14 + HULL.rnd() * 30;
      }
      d.a += clamp(d.ta - d.a, -0.06 * dt, 0.06 * dt);
      p.rotation.y = d.a;
    }
  });
}
/* a hangar's or a workshop's door on a flat (in its frame): a dark opening a long and w wide, a marked frame, light inside */
function bigDoor(P, a, w) {
  HULL.box(0, 0.36, 0, a, 0.08, w, P.dark, HK.dark);
  for (const [x, z, sx, sz] of [
    [0, w / 2, a, 0.4],
    [0, -w / 2, a, 0.4],
    [a / 2, 0, 0.4, w],
    [-a / 2, 0, 0.4, w]
  ])
    HULL.box(x, 0.4, z, sx, 0.1, sz, P.warn, HK.mark);
  for (let j = 0; j < Math.max(2, Math.round(a / 6)); j++)
    HULL.box(
      -a * 0.4 + (j * a * 0.8) / Math.max(1, Math.round(a / 6) - 1),
      0.42,
      0,
      0.4,
      0.06,
      w * 0.7,
      P.lamp,
      HK.glow
    );
}
/* a gangway out of a hull's side: a housing, two armoured tube sections, a docking collar at its end; and a mooring arm
   (both in a frame on the hull, +Y out) */
function gangway(P, len) {
  const a = len * 0.52,
    b = len - a;
  HULL.box(0, 1.6, 0, 9.5, 3.2, 9.5, P.hull2);
  HULL.box(0, 3.25, 0, 7.4, 0.14, 7.4, P.plate);
  HULL.box(0, 3.2 + a / 2, 0, 5.6, a, 5.6, P.hull);
  HULL.box(0, 3.2 + a + b / 2, 0, 4.7, b, 4.7, P.plate);
  for (const y of [3.4, 3.2 + a - 0.3, 3.2 + a + 0.3, 3.2 + len - 0.4])
    HULL.box(0, y, 0, 6.1, 0.5, 6.1, P.dark, HK.dark);
  HULL.box(0, 3.2 + a * 0.5, 0, 5.66, 1.2, 5.66, P.warn, HK.mark);
  HULL.box(0, 3.2 + a + b * 0.5, 0, 4.76, 0.8, 4.76, P.accent, HK.mark);
  for (const s of [-1, 1]) {
    for (let j = 0; j < Math.floor(len / 3.2); j++)
      HULL.box(s * 2.85, 4.6 + j * 3.2, 0, 0.1, 0.9, 0.34, P.lamp, HK.glow);
    HULL.beam([s * 4.4, 0.4, 0], [s * 2.6, 3.2 + a * 0.8, 0], 1.3, P.hull2, HK.paint);
    HULL.box(0, 2.2, s * 4.0, 2.2, 1.6, 2.2, P.metal, HK.metal);
  }
  HULL.at(HULL.m4(0, 3.2 + len, 0), () => dockCollar(P, 1.1));
}
function mooringArm(P, len) {
  HULL.box(0, 1.2, 0, 6, 2.4, 6, P.hull2);
  HULL.box(0, 2.4 + len / 2, 0, 3.4, len, 3.4, P.hull);
  HULL.box(0, 2.4 + len * 0.6, 0, 3.46, 1.0, 3.46, P.warn, HK.mark);
  for (const s of [-1, 1]) HULL.beam([s * 3.4, 0.3, 0], [s * 1.4, 2.4 + len * 0.6, 0], 1.0, P.hull2, HK.paint);
  HULL.box(0, 2.4 + len + 0.9, 0, 6.4, 1.8, 6.4, P.dark, HK.dark);
  HULL.box(0, 2.4 + len + 1.85, 0, 5.4, 0.1, 5.4, P.warn, HK.mark);
  HULL.box(2.2, 2.4 + len - 0.6, 0, 0.5, 0.5, 0.5, P.lamp, HK.glow);
}

/* The flagship-dock, 510 m: the task force's home. (Its second design — the user, 2026-12-13: more guns to defend it, a
   solid structure instead of lattice beams; a hangar and a landing deck on the hull; large ships dock alongside by a
   gangway.) A command citadel, a spinning habitat wheel (the only weight aboard), **an armoured dock hull** with a flight
   deck and a hangar on top and two gangways and two mooring arms on each side, an armoured keel through the tank farm,
   eight radiators, four drives; thirty turrets. */
function buildFlagship(pal) {
  const B = shipBegin('flagship', 'Flagship-dock', pal, 81),
    P = B.P;
  const H = secCitadel(B, [
    { x: 186, ry: 15, rz: 19 },
    { x: 197, ry: 18, rz: 23 },
    { x: 238, ry: 18, rz: 23 },
    { x: 254, ry: 12.5, rz: 16.5 },
    { x: 265, ry: 6.5, rz: 8.8 },
    { x: 272, ry: 3.4, rz: 4.8 }
  ]);
  secBow(B, 272, 1.3);
  secBands(B, H, [
    [246, 4.2, P.accent],
    [240.8, 1, P.accent],
    [251.2, 1, P.accent],
    [196, 0.7, P.warn]
  ]);
  secRailgun(B, 190, 56, 18, 272, 9, 1);
  secCells(B, H, [0, 6], 200.5, 4, 2, 4.0);
  secPorts(B, H, [1, 5], 202, 10, 2);
  secPorts(B, H, [2, 4], 204, 9, 2);
  secHatches(B, H, [1, 5], 245, 236); // (the cells in four columns, clear of the guns at 218: the user saw one stand on a hatch)
  H.on(224, 3, () => HULL.at(HULL.sc(0, 0, 0, 1.6), () => gondola(P)));
  H.on(206, 3, () => dockCollar(P, 1.2));
  secOddPlates(B, H, 200, 7, 5.6);
  for (const i of [0, 2, 4, 6]) {
    H.on(259, i, () => rcsBlock(P));
    H.on(191.5, i, () => rcsBlock(P));
  }
  secStrakes(B, H, [
    [197.3, 237.7, 1],
    [238.3, 253.7, 2]
  ]);
  for (const [x, i] of [
    [252, 0],
    [252, 2],
    [252, 4],
    [252, 6],
    [201, 1],
    [201, 5],
    [234, 0],
    [234, 6],
    [234, 2],
    [234, 4],
    [218, 0],
    [218, 6]
  ])
    B.spot(HULL.side(H, x, i));
  B.dishAt(HULL.side(H, 218, 2));
  B.dishAt(HULL.side(H, 218, 4));
  /* the neck and the hub the habitat wheel turns on (the wheel itself: below, it moves) */
  HULL.cyl(172, 186, 9.4, 14.4, 24, P.hull2, HK.paint, 0, 0);
  for (const x of [176, 181]) HULL.ring(x, 9.4 + ((x - 172) / 14) * 5 + 0.1, 0.4, 24, 6, P.metal, HK.metal);
  HULL.cyl(138, 172, 7.6, 7.6, 24, P.hull2, HK.paint);
  for (const x of [141, 171]) HULL.ring(x, 8.0, 0.7, 24, 8, P.metal, HK.metal);
  HULL.ring(156, 7.7, 0.35, 24, 6, P.warn, HK.mark);
  /* ---- the dock hull ---- */
  const D = secCitadel(B, [
    { x: 8, ry: 9, rz: 9.6 },
    { x: 18, ry: 15, rz: 20 },
    { x: 128, ry: 15, rz: 20 },
    { x: 138, ry: 8.4, rz: 9 }
  ]);
  secBands(B, D, [
    [122, 3.2, P.accent],
    [118.2, 0.8, P.accent],
    [20.4, 0.7, P.warn]
  ]);
  secStrakes(B, D, [[18.3, 127.7, 1]]);
  secBelt(B, D, [2, 4], 73, 98);
  secPorts(B, D, [1, 5], 24, 5, 2);
  secPorts(B, D, [1, 5], 60, 8, 2);
  secPorts(B, D, [1, 5], 112, 4, 2);
  secOddPlates(B, D, 22, 17, 6.2);
  for (const i of [0, 2, 4, 6]) {
    D.on(133, i, () => rcsBlock(P));
    D.on(13, i, () => rcsBlock(P));
  }
  /* the flight deck on its back: a slab wider than the hull on brackets, two pads, a centre line, lights along its edges; aft on it the hangar, its door open onto the deck, the tower on its roof */
  HULL.at(HULL.m4(73, 15, 0), () => {
    HULL.box(0, 0.8, 0, 108, 1.6, 36, P.hull2);
    HULL.box(0, 1.66, 0, 106, 0.12, 34, P.deck);
    HULL.wedge(55.6, 0, 0, 3.2, 1.6, 0.3, 36, P.hull2);
    HULL.wedge(-55.6, 0, 0, 3.2, 0.3, 1.6, 36, P.hull2);
    for (const s of [-1, 1]) {
      HULL.box(0, -1.6, s * 11.6, 104, 3.2, 6.6, P.hull);
      for (let x = -48; x <= 48; x += 12)
        HULL.at(HULL.m4(x, 0, s * 16.4, s > 0 ? Math.PI : 0, 0, 0), () =>
          HULL.at(HULL.m4(0, 0, 0, 0, Math.PI / 2, 0), () => HULL.wedge(0, 0, 0, 3.2, 0.2, 3.4, 0.8, P.plate))
        );
      HULL.box(0, 1.74, s * 16.6, 106, 0.08, 0.5, P.warn, HK.mark);
      for (let x = -50; x <= 50; x += 5) HULL.box(x, 1.8, s * 17.4, 0.5, 0.2, 0.5, P.lamp, HK.glow);
    }
    HULL.box(10, 1.74, 0, 84, 0.06, 0.5, P.mark, HK.mark);
    for (const px of [34, 0]) {
      HULL.at(HULL.m4(px, 1.74, 0, 0, 0, Math.PI / 2), () => HULL.ring(0, 9.5, 0.2, 40, 4, P.mark, HK.mark));
      HULL.box(px, 1.74, 0, 7, 0.06, 0.6, P.warn, HK.mark);
      HULL.box(px, 1.74, 0, 0.6, 0.06, 7, P.warn, HK.mark);
      for (let k = 0; k < 8; k++)
        HULL.box(px + Math.cos((k * TAU) / 8) * 11, 1.8, Math.sin((k * TAU) / 8) * 11, 0.5, 0.16, 0.5, P.stbd, HK.glow);
    }
    for (const [x, z] of [
      [18, 12],
      [14, -12.5],
      [44, 6.5]
    ]) {
      HULL.box(x, 2.3, z, 3.2, 1.2, 2.0, P.warn, HK.mark);
      HULL.box(x + 0.9, 3.1, z, 1.0, 0.5, 1.4, P.glass, HK.glass);
    } // deck tractors
    HULL.box(-38, 7, 0, 28, 10.6, 25, P.hull);
    HULL.wedge(-53.6, 1.7, 0, 3.2, 3.5, 10.6, 25, P.hull);
    HULL.box(-38, 12.37, 0, 26, 0.14, 22, P.plate);
    HULL.box(-38, 9.6, 12.56, 28, 0.9, 0.1, P.accent, HK.mark);
    HULL.box(-38, 9.6, -12.56, 28, 0.9, 0.1, P.accent, HK.mark);
    HULL.box(-23.94, 5.6, 0, 0.14, 7.8, 19, P.dark, HK.dark);
    for (const [y, z, sy, sz] of [
      [9.7, 0, 0.5, 20],
      [5.6, 9.8, 8.4, 0.5],
      [5.6, -9.8, 8.4, 0.5]
    ])
      HULL.box(-23.86, y, z, 0.12, sy, sz, P.warn, HK.mark);
    for (const z of [-6, -2, 2, 6]) HULL.box(-23.84, 8.6, z, 0.06, 0.4, 2.6, P.lamp, HK.glow);
    for (const s of [-1, 1])
      for (let k = 0; k < 6; k++) HULL.box(-49 + k * 4.4, 6.2, s * 12.54, 1.0, 0.36, 0.08, P.lamp, HK.glow);
    HULL.box(-44, 15.2, 5, 8, 5.6, 8, P.hull2);
    HULL.box(-44, 16.4, 5, 8.1, 1.1, 8.1, P.glass, HK.glass);
    HULL.box(-44, 18.07, 5, 7, 0.14, 7, P.plate);
    HULL.at(HULL.m4(-46, 18.1, 7, 0, 0, Math.PI / 2), () => HULL.cyl(0, 8, 0.4, 0.15, 8, P.metal, HK.metal));
    B.dishAt(HULL.m4(-42, 18.1, 3));
    B.dishAt(HULL.m4(-34, 12.4, -7));
    for (const [x, z, sz] of [
      [-30, 14.6],
      [-30, -14.6],
      [46, 13.4, 'M'],
      [46, -13.4, 'M'],
      [-10, 14.6],
      [-10, -14.6]
    ]) {
      HULL.box(x, 2.0, z, sz ? 8.2 : 5.4, 0.7, sz ? 8.2 : 5.4, P.hull2);
      B.spot(HULL.m4(x, 2.3, z), sz);
    } // guns at the deck's corners and waist
    for (const [x, z] of [
      [18, 12],
      [14, -12.5],
      [44, 6.5]
    ])
      for (const [dx, dz] of [
        [1.6, 1.0],
        [1.6, -1.0],
        [-1.6, 1.0],
        [-1.6, -1.0]
      ])
        HULL.beam([x + dx * 0.9, 2.8, z + dz * 0.9], [x + dx * 1.5, 1.75, z + dz * 1.7], 0.1, P.dark); // the tractors are chained down
    B.spot(HULL.m4(-34, 12.4, 4));
    B.lamp(-44, 27, 7, P.port, 2.4, [1.6, 0.08, 0.25]);
  });
  /* on each side: two gangways large ships come alongside to, a mooring arm fore and aft of them, fenders along the hull */
  for (const s of [-1, 1]) {
    const fr = x => HULL.side(D, x, s > 0 ? 1 : 5);
    for (const x of [46, 100]) HULL.at(fr(x), () => gangway(P, 27));
    for (const x of [26, 120]) HULL.at(fr(x), () => mooringArm(P, 20));
    HULL.at(fr(73), () => {
      for (const z of [-4.2, 4.2]) {
        HULL.box(0, 0.5, z, 100, 1.0, 0.9, P.dark, HK.dark);
        for (let x = -45; x <= 45; x += 15) HULL.box(x, 1.05, z, 2.4, 0.1, 0.96, P.warn, HK.mark);
      }
      for (const x of [-14, 14]) {
        HULL.at(HULL.m4(x, 1.6, 0, Math.PI / 2, 0, 0), () => HULL.cyl(-1.6, 1.6, 1.5, 1.5, 16, P.metal, HK.metal));
        HULL.box(x, 0.4, 0, 4.4, 0.8, 4, P.hull2);
      }
    });
  }
  /* below: cargo doors, a gondola, guns, the crane */
  for (const x of [38, 112]) D.on(x, 3, () => bigDoor(P, 22, D.w(x, 3) * 0.7));
  D.on(60, 3, () => HULL.at(HULL.sc(0, 0, 0, 1.3), () => gondola(P)));
  for (const [x, i] of [
    [28, 2],
    [28, 4],
    [73, 2],
    [73, 4],
    [118, 2],
    [118, 4],
    [96, 3],
    [22, 3]
  ])
    B.spot(HULL.side(D, x, i).multiply(HULL.m4(0, 0.32, 0)));
  addCrane(B, HULL.side(D, 78, 3), 30, 83, 0.6);
  /* ---- the keel: an armoured hull through the tank farm to the reactor, lines along it ---- */
  const K = secCitadel(B, [
    { x: -171, ry: 6.6, rz: 6.6 },
    { x: -166, ry: 8.6, rz: 8.6 },
    { x: 4, ry: 8.6, rz: 8.6 },
    { x: 8, ry: 9, rz: 9.6 }
  ]);
  secStrakes(B, K, [[-165.7, 3.7, 1]]);
  secOddPlates(B, K, -160, 26, 6.2);
  secBands(B, K, [
    [-97, 1.6, P.accent],
    [-164, 0.6, P.warn]
  ]);
  for (let k = 0; k < 4; k++)
    HULL.at(HULL.m4(0, 0, 0, (k * TAU) / 4 + TAU / 16, 0, 0), () =>
      HULL.at(HULL.m4(0, 9.4, 0), () => {
        HULL.cyl(-166, 6, 0.4, 0.4, 8, P.metal, HK.metal, 0, 0);
        for (let x = -160; x < 4; x += 14) HULL.box(x, -0.4, 0, 0.8, 0.9, 1.2, P.dark, HK.dark);
      })
    );
  for (const i of [0, 2, 4, 6]) B.spot(HULL.side(K, -96, i));
  for (const i of [1, 5]) K.on(-96, i, () => hatch(P, 2.6, 2.6));
  secTanks(B, -88, -30, 10.5, 19.6, 4, Math.PI / 4, null);
  secTanks(B, -26, 6, 8.4, 17.2, 4, 0, null, k => k % 2 === 1);
  for (const x of [-92, -28]) {
    HULL.ring(x, 30.4, 0.6, 36, 6, P.metal, HK.metal);
    for (let k = 0; k < 8; k++) {
      const a = (k * TAU) / 8;
      HULL.beam(
        [x, Math.cos(a) * 8.4, Math.sin(a) * 8.4],
        [x, Math.cos(a) * 30.2, Math.sin(a) * 30.2],
        0.9,
        P.hull2,
        HK.paint
      );
    }
  }
  secRadiators(B, -162, -100, 9, 80, 6, 4, Math.PI / 4, null, 8.4);
  secRadiators(B, -162, -128, 9, 52, 4, 4, 0, null, 8.4);
  const xr = secReactor(B, -169, 2.1, true, true);
  HULL.cyl(xr - 2, xr, 26.5, 26.5, 32, P.hull2, HK.paint);
  HULL.cyl(xr - 3.2, xr - 2, 24, 26.5, 32, P.metal, HK.metal, 0, 1);
  for (let k = 0; k < 4; k++) {
    const a = Math.PI / 4 + (k * TAU) / 4;
    secDrive(B, xr - 3.2, 1.0, Math.cos(a) * 15.6, Math.sin(a) * 15.6);
  }
  secLamps(B, 220, 23.4, -60, 31, [210, 21.4], [210, -18.6], -180, 12, 1.8);
  /* what moves: the habitat wheel — 46 m out, a turn in 26 s: about 0.27 g on its rim, none anywhere else */
  B.dyn.push({
    make() {
      HULL.open(82);
      const N = 28,
        R = 46,
        seg = 2 * (R + 3) * Math.tan(Math.PI / N) + 0.05;
      for (let k = 0; k < N; k++)
        HULL.at(HULL.m4(0, 0, 0, (k * TAU) / N, 0, 0), () => {
          HULL.box(0, R, 0, 22, 6, seg, P.hull);
          HULL.box(0, R + 3.05, 0, 3.2, 0.1, seg, P.accent, HK.mark);
          if (k % 2) HULL.box(6.5, R + 3.1, 0, 5, 0.2, seg * 0.7, P.plate);
          for (const f of [-1, 1])
            for (const y of [-1.2, 1.2]) HULL.box(f * 11.03, R + y, 0, 0.06, 0.5, seg * 0.5, P.lamp, HK.glow); // the decks' windows on the wheel's faces
          if (k % 7 === 0) {
            HULL.box(0, 26.5, 0, 6, 33, 6, P.hull2);
            HULL.box(0, 30, 3.2, 2.2, 3, 0.5, P.dark, HK.dark);
            HULL.beam([8, 43, 0], [3, 12, 0], 1.2, P.hull2, HK.paint);
            HULL.beam([-8, 43, 0], [-3, 12, 0], 1.2, P.hull2, HK.paint);
          } // four spokes, a lift on each
        });
      HULL.cyl(-9, 9, 9.8, 9.8, 28, P.metal, HK.metal);
      const m = HULL.mesh(B.mat);
      m.position.x = 156;
      return m;
    },
    tick(node, dt) {
      node.rotation.x += (dt * TAU) / 26;
    }
  });
  return shipEnd(B, {});
}

/* The repair ship, 190 m: a yard that comes to the damage. A wide workshop hull with doors in its flanks, a work deck on
   its back stacked with spares (plate, pipe, radiator panels, a drive's bell in its cradle, reels, gas), two cranes, two
   box-section work arms on the port side for a ship to lie against, welding drones in a rack below */
function buildTender(pal) {
  const B = shipBegin('tender', 'Repair ship', pal, 131),
    P = B.P;
  const H = secCitadel(B, [
    { x: 58, ry: 5.2, rz: 6.2 },
    { x: 62, ry: 6.2, rz: 7.6 },
    { x: 78, ry: 6.2, rz: 7.6 },
    { x: 87, ry: 4.4, rz: 5.4 },
    { x: 93, ry: 2.4, rz: 3.2 }
  ]);
  secBow(B, 93, 0.62);
  secBands(B, H, [
    [80, 1.8, P.warn],
    [77.6, 0.5, P.accent],
    [61.2, 0.4, P.warn]
  ]);
  secPorts(B, H, [1, 5], 65, 4, 1);
  secHatches(B, H, [1, 5], 83, null);
  H.on(70, 3, () => dockCollar(P, 0.8));
  H.on(70, 7, () => gondola(P));
  secOddPlates(B, H, 64, 3, 5);
  secStrakes(B, H, [
    [62.3, 77.7, 1],
    [78.3, 86.7, 2]
  ]);
  for (const i of [0, 2, 4, 6]) {
    H.on(88, i, () => HULL.at(HULL.sc(0, 0, 0, 0.8), () => rcsBlock(P)));
    H.on(60, i, () => HULL.at(HULL.sc(0, 0, 0, 0.8), () => rcsBlock(P)));
  }
  for (const [x, i] of [
    [74, 0],
    [74, 4]
  ])
    B.spot(HULL.side(H, x, i), 0.9);
  B.dishAt(HULL.side(H, 68, 2));
  /* ---- the workshop hull ---- */
  const W = secCitadel(B, [
    { x: -36, ry: 8.4, rz: 10.4 },
    { x: -29, ry: 12, rz: 16 },
    { x: 49, ry: 12, rz: 16 },
    { x: 58, ry: 5.6, rz: 6.8 }
  ]);
  secBands(B, W, [
    [44, 2.4, P.warn],
    [41.2, 0.6, P.accent],
    [-26.6, 0.6, P.warn]
  ]);
  secStrakes(B, W, [[-28.7, 48.7, 1]]);
  secBelt(B, W, [2, 4], 10, 62);
  secOddPlates(B, W, -24, 11, 6.2);
  for (const i of [1, 5]) {
    W.on(12, i, () => bigDoor(P, 30, W.w(12, i) * 0.74));
    secPorts(B, W, [i], -24, 5, 2);
    secPorts(B, W, [i], 32, 4, 2);
    W.on(-8, i, () => {
      hatch(P, 2.6, 2.6);
      HULL.box(2.2, 0.25, 0, 0.3, 0.5, 0.3, P.lamp, HK.glow);
    });
  }
  for (const i of [0, 2, 4, 6]) {
    W.on(53, i, () => rcsBlock(P));
    W.on(-32.5, i, () => rcsBlock(P));
  }
  for (const [x, i] of [
    [-22, 2],
    [-22, 4],
    [40, 2],
    [40, 4]
  ])
    B.spot(HULL.side(W, x, i).multiply(HULL.m4(0, 0.32, 0)));
  /* the work deck on its back and what lies on it */
  HULL.at(HULL.m4(10, 12, 0), () => {
    HULL.box(0, 0.6, 0, 80, 1.2, 26, P.hull2);
    HULL.box(0, 1.26, 0, 78, 0.12, 24, P.deck);
    for (const s of [-1, 1]) {
      HULL.box(0, -1.2, s * 9.4, 76, 2.4, 5, P.hull);
      HULL.box(0, 1.34, s * 11.6, 78, 0.08, 0.5, P.warn, HK.mark);
      for (let x = -36; x <= 36; x += 6) HULL.box(x, 1.4, s * 12.4, 0.5, 0.2, 0.5, P.lamp, HK.glow);
    }
    /* everything on the deck is made fast (the user, 2026-12-13: loose stores looked comical): each lot in a rack of corner posts
       with clamp bars across its top and straps over it down to pads on the deck; the deck itself studded with tie-down points */
    const lash = (x, y, z, sx, sy, sz) => {
      for (const a of [-1, 1])
        for (const b of [-1, 1])
          HULL.box(
            x + a * (sx / 2 + 0.2),
            y + (sy + 0.5) / 2,
            z + b * (sz / 2 + 0.2),
            0.32,
            sy + 0.5,
            0.32,
            P.warn,
            HK.mark
          );
      for (const a of [-1, 1]) {
        HULL.box(x + a * sx * 0.3, y + sy + 0.12, z, 0.3, 0.22, sz + 0.8, P.metal, HK.metal);
        HULL.box(x + a * sx * 0.12, y + sy + 0.05, z, 0.24, 0.07, sz + 0.2, P.dark, HK.dark);
        for (const b of [-1, 1]) {
          HULL.box(x + a * sx * 0.12, y + sy / 2, z + b * (sz / 2 + 0.08), 0.24, sy, 0.06, P.dark, HK.dark);
          HULL.box(x + a * sx * 0.12, y + 0.1, z + b * (sz / 2 + 0.3), 0.5, 0.2, 0.4, P.metal, HK.metal);
        }
      }
    };
    for (let x = -36; x <= 36; x += 4)
      for (let z = -10; z <= 10; z += 4) HULL.box(x, 1.33, z, 0.3, 0.04, 0.3, P.dark, HK.dark);
    for (const [x, z, n] of [
      [-30, 7, 6],
      [-30, 2.4, 4],
      [-21.4, 7, 3]
    ]) {
      for (let j = 0; j < n; j++) HULL.box(x, 1.5 + j * 0.42, z, 6.4, 0.36, 3.6, j % 2 ? P.plate : P.hull);
      lash(x, 1.32, z, 6.4, n * 0.42, 3.6);
    } // armour plate, squared up in its racks
    for (const z of [-7.6, -3.6]) {
      for (let j = 0; j < 7; j++)
        HULL.at(HULL.m4(-27, 1.86 + Math.floor(j / 4) * 0.66, z + (j % 4) * 0.74 - 1.11 + (j > 3 ? 0.37 : 0)), () =>
          HULL.cyl(-6, 6, 0.36, 0.36, 8, P.metal, HK.metal)
        );
      for (const x of [-31, -27, -23]) HULL.box(x, 1.44, z, 0.5, 0.24, 3.4, P.hull2);
      lash(-27, 1.32, z, 9, 1.5, 3.2);
    } // pipe in saddles
    HULL.at(HULL.m4(16, 1.4, -6.6, 0, 0, 0), () => {
      for (let j = 0; j < 5; j++) {
        const y = 0.5 + j * 0.5;
        for (const f of [-1, 1]) {
          const Q = [
            [-7, y + f * 0.06, -3.6],
            [7, y + f * 0.06, -3.6],
            [7, y + f * 0.06, 3.6],
            [-7, y + f * 0.06, 3.6]
          ];
          HULL.face(f > 0 ? [Q[0], Q[3], Q[2], Q[1]] : Q, P.rad, HK.radiator, 0.8);
        }
        for (const z of [-3.6, 3.6]) HULL.box(0, y, z, 14.2, 0.2, 0.2, P.metal, HK.metal);
      }
      for (const x of [-6.4, 0, 6.4]) {
        for (const z of [-3.9, 3.9]) HULL.box(x, 1.5, z, 0.4, 3.2, 0.4, P.warn, HK.mark);
        HULL.box(x, 3.0, 0, 0.4, 0.3, 8.2, P.warn, HK.mark);
      }
    }); // spare radiator sections clamped in a rack
    HULL.at(HULL.m4(30, 3.3, 5.6, 0, 0, Math.PI / 2), () => {
      HULL.lathe(
        [
          [-1.8, 2.9],
          [-0.6, 2.6],
          [1.0, 1.9],
          [2.2, 1.1],
          [2.9, 0.6]
        ],
        20,
        P.dark,
        HK.dark
      );
      HULL.lathe(
        [
          [-1.8, 2.8],
          [-0.6, 2.5],
          [1.0, 1.8],
          [2.2, 1.0],
          [2.9, 0.5]
        ],
        20,
        P.dark,
        HK.dark,
        0,
        true
      );
      HULL.ring(-1.6, 2.95, 0.16, 20, 5, P.metal, HK.metal);
      HULL.ring(0.4, 2.2, 0.16, 20, 5, P.metal, HK.metal);
      HULL.ring(-1.9, 3.3, 0.3, 20, 5, P.warn, HK.mark);
    }); // a spare bell, mouth down, in a clamp ring
    for (let k = 0; k < 4; k++) {
      const a = (k * TAU) / 4 + 0.6,
        c = Math.cos(a),
        q = Math.sin(a);
      HULL.beam([30 + c * 3.6, 1.3, 5.6 + q * 3.6], [30 + c * 1.9, 4.0, 5.6 + q * 1.9], 0.34, P.warn, HK.mark);
      HULL.box(30 + c * 3.6, 1.45, 5.6 + q * 3.6, 0.8, 0.3, 0.8, P.metal, HK.metal);
    }
    for (let j = 0; j < 3; j++) {
      const x = 2 + j * 4.2;
      HULL.at(HULL.m4(x, 3.0, 7.4, Math.PI / 2, 0, 0), () =>
        HULL.at(HULL.m4(0, 0, 0, 0, 0, Math.PI / 2), () => {
          HULL.cyl(-1.2, 1.2, 1.1, 1.1, 14, P.dark, HK.dark);
          for (const e of [-1.3, 1.2]) HULL.cyl(e, e + 0.1, 1.7, 1.7, 14, P.warn, HK.mark);
          HULL.cyl(-1.9, 1.9, 0.2, 0.2, 8, P.metal, HK.metal);
        })
      );
      for (const e of [-1.75, 1.75]) {
        HULL.beam([x, 3.0, 7.4 + e], [x - 1.2, 1.3, 7.4 + e], 0.26, P.metal);
        HULL.beam([x, 3.0, 7.4 + e], [x + 1.2, 1.3, 7.4 + e], 0.26, P.metal);
        HULL.box(x, 1.4, 7.4 + e, 3.0, 0.2, 0.4, P.metal, HK.metal);
      }
    } // cable reels on axle stands
    for (let j = 0; j < 10; j++)
      HULL.at(HULL.m4(-8 + (j % 5) * 1.5, 1.3, -7.2 + Math.floor(j / 5) * 1.5, 0, 0, Math.PI / 2), () =>
        HULL.tank(0, 3.4, 0.6, 10, j % 3 ? P.foilW : P.foil)
      );
    for (const y of [2.3, 4.2]) {
      for (const z of [-8.1, -4.8]) HULL.box(-5, y, z, 8, 0.16, 0.16, P.warn, HK.mark);
      for (const x of [-9, -1]) HULL.box(x, y, -6.45, 0.16, 0.16, 3.4, P.warn, HK.mark);
    }
    for (const x of [-9, -1]) for (const z of [-8.1, -4.8]) HULL.box(x, 3.0, z, 0.2, 3.4, 0.2, P.warn, HK.mark); // gas bottles in a cage
    HULL.box(-12, 2.4, 6.4, 5, 2.2, 5, P.hull2);
    HULL.wedge(-8.6, 1.3, 6.4, 1.8, 2.2, 0.8, 5, P.hull2);
    HULL.box(-12, 3.56, 6.4, 3, 0.12, 3, P.plate);
    lash(-11.6, 1.32, 6.4, 6.6, 2.3, 5); // a spare turret's house in its frame
    for (const [x, z] of [
      [-38, 11],
      [-38, -11],
      [38, 11],
      [38, -11],
      [0, 11],
      [0, -11]
    ]) {
      HULL.beam([x, 1.2, z], [x, 9, z], 0.34, P.metal);
      HULL.box(x, 9.3, z * 0.97, 1.6, 0.6, 1.0, P.hull2);
      HULL.box(x, 9.0, z * 0.95, 1.2, 0.1, 0.7, P.lamp, HK.glow);
    } // floodlight masts
    addCrane(B, HULL.m4(-14, 1.2, -1.5), 26, 133, 0.9);
    addCrane(B, HULL.m4(42, 1.2, 0), 24, 137, 2.4);
  });
  /* to port: two box-section work arms with a rail between their ends — the damaged ship lies against it; a gangway between them */
  {
    const fr = x => HULL.side(W, x, 5);
    for (const x of [-18, 42]) HULL.at(fr(x), () => mooringArm(P, 17));
    HULL.at(fr(12), () => HULL.at(HULL.m4(-8, 0, 0), () => gangway(P, 16)));
    HULL.at(fr(12), () =>
      HULL.at(HULL.m4(0, 21.4, 0), () => {
        HULL.box(0, 0, 0, 70, 1.4, 1.4, P.warn, HK.mark);
        for (let x = -30; x <= 30; x += 10) {
          HULL.box(x, 0.9, 0, 0.6, 0.4, 0.6, P.lamp, HK.glow);
          HULL.box(x + 5, 0, 0, 1.0, 1.46, 1.46, P.dark, HK.dark);
        }
      })
    );
  }
  /* to starboard: two work arms as a tug's, their hands tools */
  for (const u of [-1, 1]) {
    const A = [20 + u * 22, 2, 16.6],
      E = [20 + u * 30, 6, 27],
      Wr = [20 + u * 20, 3, 36];
    HULL.beam(A, E, 1.2, P.warn, HK.mark);
    HULL.beam(E, Wr, 0.9, P.warn, HK.mark);
    for (const p of [A, E, Wr])
      HULL.at(HULL.m4(p[0], p[1], p[2], 0, 0, Math.PI / 2), () => HULL.cyl(-1, 1, 1.2, 1.2, 12, P.metal, HK.metal));
    HULL.box(Wr[0], Wr[1], Wr[2] + 1.6, 1.6, 1.6, 2.4, P.hull2);
    HULL.box(Wr[0], Wr[1], Wr[2] + 2.9, 0.5, 0.5, 0.2, P.hot, HK.glow);
    B.lamp(Wr[0], Wr[1], Wr[2] + 3.4, P.white, 1.6, [0.37 + (u + 1) * 0.06, 0.3, u * 0.2 + 0.3]);
  } // a welding head: its arc flickers
  /* below: the drones' rack, two tanks, collars for boats */
  W.on(18, 3, () =>
    HULL.at(HULL.m4(0, 3.2, 0), () => {
      for (const z of [-4.6, 4.6]) for (const y of [-2.2, 2.2]) HULL.box(0, y, z, 26, 0.5, 0.5, P.warn, HK.mark);
      for (const x of [-12.6, 0, 12.6])
        for (const z of [-4.6, 4.6]) HULL.box(x, 0, z, 0.5, 4.9, 0.5, P.metal, HK.metal);
      for (let k = 0; k < 5; k++)
        for (const z of [-2.3, 2.3])
          HULL.at(HULL.m4(-9.6 + k * 4.8, 0, z), () => {
            HULL.box(0, 0, 0, 2.2, 1.7, 1.7, P.hull);
            HULL.box(0, 0, 0, 0.5, 1.74, 1.74, P.warn, HK.mark);
            HULL.at(HULL.m4(1.1, 0, 0), () => HULL.cyl(0, 0.9, 0.3, 0.12, 8, P.metal, HK.metal));
            HULL.box(-1.15, 0.5, 0, 0.1, 0.3, 0.3, P.stbd, HK.glow);
            for (const w of [-1, 1]) HULL.box(0, 0, w * 1.5, 1.6, 0.06, 1.3, P.rad, HK.radiator, 0.7);
          });
    })
  ); // ten welding drones docked
  W.on(-14, 3, () => dockCollar(P, 0.9));
  W.on(44, 3, () => dockCollar(P, 0.9));
  /* ---- aft: an armoured neck, two tanks, two radiators, the reactor, the drive ---- */
  HULL.cyl(-62, -36, 4.6, 5.2, 16, P.hull2, HK.paint, 0, 0);
  for (const x of [-58, -50, -42]) HULL.ring(x, 5.0, 0.3, 16, 5, P.metal, HK.metal);
  secTanks(B, -60, -38, 3.2, 8.6, 2, Math.PI / 2, null, k => k === 0);
  secRadiators(B, -61, -38, 5.6, 32, 3, 2, 0, null, 4.6);
  const xr = secReactor(B, -62.5, 0.8, false, true);
  secDrive(B, xr, 0.84);
  secLamps(B, 70, 8, 10, 17, [10, 24], [20, -16.4], -70, 5, 1.1);
  return shipEnd(B, {});
}

/* ===== The second lines: the slab — an armoured monohull, nothing outside it =====
   (the user, 2026-12-13: not every ship on the frigate's lines — two more to build versions on, and sizes that differ)
   A flat six-sided hull with a wedge bow: tanks and reactor inside; a keep amidships; a missile deck forward; two tall
   radiator blades above and below aft; a row of drives across the flat stern under armoured brows; guns along its flanks.
   o: { key, name, pal, seed, L (its length: everything is laid out from it), engines (2–4) }.
   The Covenant's guardship and monitor (heavy, slow, closed), and Earth's cruiser. */
function buildSlab(o) {
  const B = shipBegin(o.key, o.name, o.pal, o.seed),
    P = B.P,
    k = o.L / 200,
    m = o.engines || 3,
    tk = clamp(k * 1.3, 0.6, 1); // tk: mounts and fittings smaller on a small hull
  const H = secCitadel(
    B,
    [
      [-100, 12.5, 29],
      [-90, 15, 34],
      [36, 15, 34],
      [76, 9.5, 21],
      [100, 3.2, 7.5]
    ].map(([x, ry, rz]) => ({ x: x * k, ry: ry * k, rz: rz * k })),
    6
  ); // flats: 5 the top, 2 the bottom, 0 and 4 the upper flanks, 1 and 3 the lower
  secBands(B, H, [
    [62 * k, 3.2 * tk, P.accent],
    [58 * k, 0.8 * tk, P.accent],
    [-87 * k, 0.6, P.warn]
  ]);
  secStrakes(B, H, [
    [-89.6 * k, 35.6 * k, 1],
    [36.4 * k, 75.6 * k, 2]
  ]);
  secBelt(B, H, [0, 1, 3, 4], -27 * k, 100 * k);
  secPorts(B, H, [0, 4], -72 * k, Math.floor((92 * k) / 3.3), 1);
  secPorts(B, H, [1, 3], 44 * k, Math.max(2, Math.floor((22 * k) / 3.3)), 1);
  /* the keep: two tiers with sloped ends, a slit of glass, a mast with dishes */
  H.on(-8 * k, 5, () => {
    const w = H.w(-8 * k, 5),
      a = 30 * k,
      b = 16 * k,
      h1 = Math.max(2.2, 5 * k),
      h2 = Math.max(1.8, 4 * k);
    HULL.box(0, h1 / 2, 0, a, h1, w * 0.56, P.hull2);
    HULL.wedge(a / 2 + 3 * k, 0, 0, 6 * k, h1, 0.1, w * 0.56, P.hull2);
    HULL.wedge(-a / 2 - 3 * k, 0, 0, 6 * k, 0.1, h1, w * 0.56, P.hull2);
    HULL.box(-2 * k, h1 + h2 / 2, 0, b, h2, w * 0.32, P.hull);
    HULL.wedge(-2 * k + b / 2 + 2 * k, h1, 0, 4 * k, h2, 0.1, w * 0.32, P.hull);
    HULL.wedge(-2 * k - b / 2 - 2 * k, h1, 0, 4 * k, 0.1, h2, w * 0.32, P.hull);
    HULL.box(-2 * k + b / 2 - 1.2, h1 + h2 * 0.62, 0, 0.5, h2 * 0.22, w * 0.3, P.glass, HK.glass);
    HULL.box(-2 * k, h1 + h2 + 0.07, 0, b * 0.8, 0.14, w * 0.2, P.plate);
    for (const s of [-1, 1]) {
      HULL.box(0, h1 + 0.08, s * w * 0.22, a * 0.8, 0.16, w * 0.08, P.plate);
      for (let j = 0; j < Math.floor(a / 4); j++)
        HULL.box(-a / 2 + 2.5 + j * 4, h1 * 0.55, s * w * 0.281, 0.9, 0.32, 0.06, P.lamp, HK.glow);
    }
    HULL.at(HULL.m4(-2 * k - b / 2 + 2, h1 + h2, 0, 0, 0, Math.PI / 2), () =>
      HULL.cyl(0, 9 * tk, 0.5 * tk, 0.2 * tk, 8, P.metal, HK.metal)
    );
    B.dishAt(HULL.m4(-2 * k + b * 0.2, h1 + h2, w * 0.08));
    if (k > 0.8) B.dishAt(HULL.m4(-2 * k - b * 0.1, h1 + h2, -w * 0.09));
  });
  /* the missile deck forward of it, a sensor window in the bow; below: slabs of armour with trenches between, a gondola, a collar */
  if (o.cells !== false) {
    const w = H.w(34 * k, 5),
      rows = clamp(Math.floor((w - 3) / 3.2), 1, 8);
    secCells(B, H, [5], 16 * k, Math.max(1, Math.floor(((o.main ? 21 : 40) * k) / 4.4)), rows);
  }
  /* the main battery (a battleship's, a monitor's): L mounts on the back and the belly, on plinths */
  if (o.main) {
    const mk = clamp(k * 0.84, 1, 1.9);
    for (const [list, i] of [
      [o.main.top, 5],
      [o.main.bottom, 2]
    ])
      for (const [x, z] of list) {
        H.on(x * k, i, () =>
          HULL.at(HULL.sc(0, 0, z * k, mk), () => {
            HULL.at(HULL.m4(0, 0, 0, 0, 0, Math.PI / 2), () =>
              HULL.cyl(0, 0.7, 10.4, 9.6, 28, P.hull2, HK.paint, 0, 2)
            );
            HULL.at(HULL.m4(0, 0.7, 0, 0, 0, Math.PI / 2), () => HULL.ring(0, 9.2, 0.16, 28, 4, P.accent, HK.mark));
          })
        );
        B.spot(HULL.side(H, x * k, i).multiply(HULL.m4(0, 0.7 * mk, z * k)), 'L', o.main.kind, mk);
      }
  }
  for (const i of [5, 2])
    H.on(86 * k, i, () => {
      const w = H.w(86 * k, i);
      HULL.box(0, 0.06, 0, 5 * tk, 0.12, w * 0.5, P.glass, HK.glass);
      HULL.box(-4 * tk, 0.1, 0, 0.5, 0.2, w * 0.6, P.warn, HK.mark);
    });
  H.on(6 * k, 2, () => {
    const w = H.w(6 * k, 2),
      sw = (w - 4) / 3,
      len = 68 * k;
    for (let j = -1; j <= 1; j++) {
      HULL.box(0, 0.25, j * (sw + 1), len, 0.5, sw, P.plate);
      HULL.wedge(len / 2 + 1.2, 0, j * (sw + 1), 2.4, 0.5, 0.02, sw, P.plate);
      HULL.wedge(-len / 2 - 1.2, 0, j * (sw + 1), 2.4, 0.02, 0.5, sw, P.plate);
    }
    for (const s of [-1, 1]) {
      HULL.at(HULL.m4(0, 0.2, (s * (sw + 1)) / 2), () =>
        HULL.cyl(-len / 2, len / 2, 0.2, 0.2, 6, P.metal, HK.metal, 0, 0)
      );
      for (let j = 0; j < Math.floor(len / 12); j++)
        HULL.box(-len / 2 + 6 + j * 12, 0.06, (s * (sw + 1)) / 2, 2.2, 0.08, 0.3, P.lamp, HK.glow);
    }
  });
  H.on(52 * k, 2, () => HULL.at(HULL.sc(0, 0, 0, tk), () => gondola(P)));
  H.on((o.main && o.main.bottom.length > 2 ? -34 : -22) * k, 2, () =>
    HULL.at(HULL.m4(0, 0.5, 0), () => dockCollar(P, tk))
  );
  /* a hangar's door on the lower starboard flank, an airlock on the port one */
  H.on(-34 * k, 1, () => {
    const w = H.w(-34 * k, 1) * 0.5,
      a = 26 * k;
    HULL.box(0, 0.36, 0, a, 0.08, w, P.dark, HK.dark);
    for (const [x, z, sx, sz] of [
      [0, w / 2, a, 0.4],
      [0, -w / 2, a, 0.4],
      [a / 2, 0, 0.4, w],
      [-a / 2, 0, 0.4, w]
    ])
      HULL.box(x, 0.4, z, sx, 0.1, sz, P.warn, HK.mark);
    for (let j = 0; j < 4; j++) HULL.box(-a * 0.36 + j * a * 0.24, 0.42, 0, 0.4, 0.06, w * 0.7, P.lamp, HK.glow);
  });
  H.on(-34 * k, 3, () =>
    HULL.at(HULL.m4(0, 0.34, 0), () => {
      hatch(P, 2.6, 2.6);
      HULL.box(2.2, 0.25, 0, 0.3, 0.5, 0.3, P.lamp, HK.glow);
    })
  );
  /* guns along the flanks, thrusters at the corners */
  const fl = o.flank === 'M' ? 'M' : tk; // the upper flanks' mounts: M on a ship of the line, else S
  for (const i of [0, 4]) {
    const w = H.w(0, i);
    for (let x = -78 * k; x <= 30 * k; x += Math.max(o.flank === 'M' ? 34 : 24, 30 * k))
      B.spot(HULL.side(H, x, i).multiply(HULL.m4(0, 0.32, (i === 0 ? -1 : 1) * w * 0.3)), fl);
    B.spot(HULL.side(H, 52 * k, i), tk);
    if (o.flank === 'M')
      for (let x = -60 * k; x <= 20 * k; x += Math.max(34, 30 * k))
        B.spot(HULL.side(H, x, i).multiply(HULL.m4(0, 0.32, (i === 0 ? 1 : -1) * w * 0.3)), tk);
  }
  for (const i of [1, 3]) {
    const w = H.w(0, i);
    for (let x = -64 * k; x <= 30 * k; x += Math.max(34, 46 * k))
      B.spot(HULL.side(H, x, i).multiply(HULL.m4(0, 0.32, (i === 1 ? 1 : -1) * w * 0.3)), tk);
  }
  for (const i of [0, 1, 3, 4]) {
    H.on(82 * k, i, () => HULL.at(HULL.sc(0, 0, 0, tk), () => rcsBlock(P)));
    H.on(-95 * k, i, () => HULL.at(HULL.sc(0, 0, 0, tk), () => rcsBlock(P)));
  }
  /* the radiator blades above and below aft; the drives in a row under armoured brows */
  secRadiators(B, -86 * k, -34 * k, 15 * k + 0.4, 15 * k + 44 * k, 4, 2, 0, null, 15 * k - 1);
  const ke = (m === 4 ? 0.7 : m === 2 ? 1.05 : 0.95) * k,
    sp = (m === 4 ? 16.6 : m === 2 ? 28 : 22.5) * k;
  for (const s of [-1, 1]) {
    HULL.box(-105 * k, s * 12.2 * k, 0, 10 * k, 0.8, 54 * k, P.hull2);
    HULL.box(-105 * k, s * (12.2 * k + 0.45), 0, 6 * k, 0.1, 54 * k, P.accent, HK.mark);
  }
  HULL.box(-100.6 * k, 0, 0, 1.2 * k, 23 * k, 56 * k, P.metal, HK.metal);
  for (let j = 0; j < m; j++) secDrive(B, -101.2 * k, ke, 0, (j - (m - 1) / 2) * sp);
  secLamps(
    B,
    20 * k,
    39.6 * k,
    -70 * k,
    39.6 * k,
    [-30 * k, 15 * k + 45 * k],
    [-30 * k, -15 * k - 45 * k],
    -106 * k,
    26 * k,
    Math.max(0.8, k * 1.3)
  );
  if (P.jury)
    capture(B, H, -80 * k, 30 * k, {
      k: 1.3 * k,
      all: 6,
      n: 26,
      flats: { slat: [0, 4], drum: [1, 3], daub: [5, 2, 0], mast: 5 }
    }); // (the slab's flats: 5 the top, 2 the bottom, 0 and 4 the upper flanks, 1 and 3 the lower)
  return shipEnd(B, { len: o.L * 1.105, R: Math.max(o.L * 0.56, 62 * k) });
}
const buildGuardship = pal =>
  buildSlab({
    key: 'guardship',
    name: 'Covenant guardship',
    pal: Object.assign({}, COVENANT_PAL, pal),
    seed: 111,
    L: 104,
    engines: 2
  });
const buildMonitor = pal =>
  buildSlab({
    key: 'monitor',
    name: 'Covenant monitor',
    pal: Object.assign({}, COVENANT_PAL, pal),
    seed: 113,
    L: 250,
    engines: 4,
    main: { top: [[47, 0]], bottom: [[34, 0]], kind: 'siege' }
  });
/* the Covenant's battleship (plan item 19, part three): the slab larger than the monitor, two siege guns above and three below */
const buildCitadel = pal =>
  buildSlab({
    key: 'citadel',
    name: 'Covenant citadel',
    pal: Object.assign({}, COVENANT_PAL, pal),
    seed: 119,
    L: 340,
    engines: 4,
    flank: 'M',
    cells: false,
    main: {
      top: [
        [30, 0],
        [56, 0]
      ],
      bottom: [
        [44, 0],
        [16, 0],
        [-10, 0]
      ],
      kind: 'siege'
    }
  });
const buildCruiser = pal =>
  buildSlab({ key: 'cruiser', name: 'Cruiser', pal, seed: 115, L: 320, engines: 3, flank: 'M' });
/* the battleship (the user, 2026-12-13: a class with big turrets of longer reach and more harm): the slab at its largest, five great triple turrets on its centre line — two forward on its back, three below — and cannon along its flanks; no missile deck */
const buildBattleship = pal =>
  buildSlab({
    key: 'battleship',
    name: 'Battleship',
    pal,
    seed: 117,
    L: 430,
    engines: 4,
    flank: 'M',
    cells: false,
    main: {
      top: [
        [29, 0],
        [55, 0]
      ],
      bottom: [
        [42, 0],
        [14, 0],
        [-10, 0]
      ]
    }
  });

/* ===== The third lines: the outrigger — a smooth round hull, its drives out on pylons =====
   A slender body of revolution: a command section under a band of glass, a sensor ring round the nose, tanks strung in
   line aft. No drive on the axis: two or three pods, each a small reactor and its bell, carried out on radiator pylons.
   o: { key, name, pal, seed, L, pods (2 or 3) }. The Consortium's cutter and warden (new and dear), and Earth's scout. */
function buildOutrigger(o) {
  const B = shipBegin(o.key, o.name, o.pal, o.seed),
    P = B.P,
    k = o.L / 160,
    n = o.pods || 3,
    tk = clamp(k * 1.5, 0.5, 1),
    N = 28;
  const body = [
    [-52, 3.6],
    [-44, 6],
    [8, 6],
    [26, 8.6],
    [50, 8.6],
    [64, 6.2],
    [74, 3.0]
  ].map(p => [p[0] * k, p[1] * k]);
  HULL.lathe(body, N, P.hull, HK.paint);
  HULL.cyl(74 * k, 74.8 * k, 3.1 * k, 2.8 * k, N, P.metal, HK.metal, 0, 0);
  HULL.lathe(
    [
      [74.8, 2.8],
      [77, 2.3],
      [78.8, 1.2],
      [79.6, 0.01]
    ].map(p => [p[0] * k, p[1] * k]),
    16,
    P.glass,
    HK.glass
  );
  const rAt = x => {
    let j = 0;
    while (j < body.length - 2 && x > body[j + 1][0]) j++;
    return lerp(body[j][1], body[j + 1][1], clamp((x - body[j][0]) / (body[j + 1][0] - body[j][0]), 0, 1));
  };
  const on = (x, a, fn) => HULL.at(HULL.m4(0, 0, 0, a, 0, 0).multiply(HULL.m4(x, rAt(x), 0)), fn); // a frame on the body at x, turned a round the axis: +Y out
  const sleeve = (x0, x1, col, kind, d) =>
    HULL.cyl(x0, x1, rAt(x0) + (d || 0.05), rAt(x1) + (d || 0.05), N, col, kind, 0, 0);
  sleeve(43 * k, 46.5 * k, P.accent, HK.mark);
  sleeve(41 * k, 41.8 * k, P.accent, HK.mark);
  sleeve(-43 * k, -42.3 * k, P.warn, HK.mark);
  sleeve(34 * k, 34 * k + 2.4 * tk, P.glass, HK.glass, 0.07); // the line's colours, the band of glass
  for (let j = 0; j < 18; j++) {
    const a = (j * TAU) / 18;
    for (const x of [29 * k, 38.5 * k])
      on(x, a, () => HULL.box(0, 0.03, 0, 0.9 * tk, 0.06, 0.32 * tk, P.lamp, HK.glow));
    if (j % 3 === 0)
      for (let q = 0; q < Math.floor((40 * k) / 4); q++)
        on(-38 * k + q * 4, a + 0.3, () => HULL.box(0, 0.03, 0, 0.8 * tk, 0.06, 0.3 * tk, P.lamp, HK.glow));
  }
  /* the sensor ring round the nose on three struts */
  HULL.ring(58 * k, 15 * k, Math.max(0.22, 0.34 * k), 40, 6, P.metal, HK.metal);
  for (let j = 0; j < 3; j++) {
    const a = (j * TAU) / 3 + 0.5,
      c = Math.cos(a),
      s = Math.sin(a);
    HULL.beam(
      [54 * k, c * rAt(54 * k), s * rAt(54 * k)],
      [58 * k, c * 15 * k, s * 15 * k],
      Math.max(0.2, 0.3 * k),
      P.metal
    );
    on(58 * k, a, () =>
      HULL.at(HULL.m4(0, 15 * k - rAt(58 * k), 0), () => {
        HULL.box(0, 0, 0, 1.6 * tk, 1.0 * tk, 1.0 * tk, P.hull2);
        HULL.box(0.85 * tk, 0, 0, 0.1, 0.5 * tk, 0.5 * tk, P.glass, HK.glass);
      })
    );
  }
  /* fittings: collars, hatches, thrusters, guns */
  on(-4 * k, Math.PI, () => dockCollar(P, tk));
  on(18 * k, Math.PI, () => HULL.at(HULL.sc(0, 0, 0, tk), () => gondola(P)));
  for (let j = 0; j < 4; j++) {
    const a = (j * TAU) / 4 + Math.PI / 4;
    on(60 * k, a, () => HULL.at(HULL.sc(0, 0, 0, tk * 0.8), () => rcsBlock(P)));
    on(-40 * k, a, () => HULL.at(HULL.sc(0, 0, 0, tk * 0.8), () => rcsBlock(P)));
    if (j % 2 === 0) on(10 * k, a, () => HULL.at(HULL.sc(0, 0, 0, tk), () => hatch(P, 2.6, 2.4)));
  }
  const guns = n === 2 ? [0, Math.PI] : [0, TAU / 3, (2 * TAU) / 3];
  for (const a of guns) {
    B.spot(HULL.m4(0, 0, 0, a + (n === 3 ? Math.PI / 3 : 0), 0, 0).multiply(HULL.m4(40 * k, rAt(40 * k) - 0.1, 0)), tk);
    if (k > 0.6)
      B.spot(
        HULL.m4(0, 0, 0, a + (n === 3 ? Math.PI / 3 : 0), 0, 0).multiply(HULL.m4(-6 * k, rAt(-6 * k) - 0.1, 0)),
        tk
      );
  }
  B.dishAt(HULL.m4(0, 0, 0, n === 2 ? 0.9 : 0.2, 0, 0).multiply(HULL.m4(20 * k, rAt(20 * k) - 0.2, 0)));
  /* tanks strung in line aft, a tail with a collar and whips: no drive there */
  HULL.cyl(-92 * k, -52 * k, 1.6 * k, 1.6 * k, 12, P.metal, HK.metal, 0, 0);
  HULL.tank(-70 * k, -53 * k, 7.6 * k, N, P.foil);
  HULL.tank(-88 * k, -72 * k, 6.4 * k, N, P.foilW);
  for (const x of [-61.5, -80])
    HULL.ring(x * k, (x > -70 ? 7.6 : 6.4) * k + 0.06, Math.max(0.14, 0.2 * k), N, 6, P.metal, HK.metal);
  HULL.cyl(-93.5 * k, -88 * k, 2.2 * k, 2.6 * k, 16, P.hull2, HK.paint, 0, 1);
  HULL.ring(-93.5 * k, 2.2 * k, Math.max(0.1, 0.16 * k), 16, 6, P.warn, HK.mark);
  for (const [y, z] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1]
  ])
    HULL.at(HULL.m4(0, y * 2.8 * k, z * 2.8 * k), () =>
      HULL.cyl(-100 * k, -90 * k, 0.07, 0.03, 5, P.dark, HK.dark, 0, 0)
    );
  /* the pods: radiator pylons out from the body, a pod at each tip — a small reactor in a smooth shell, a bell */
  const D = 27 * k,
    ph = Math.PI / 2;
  secRadiators(B, -40 * k, -12 * k, 6 * k + 0.2, D - 3.5 * k, 2, n, ph, null, 5 * k);
  for (let j = 0; j < n; j++) {
    const a = ph + (j * TAU) / n,
      y = Math.cos(a) * D,
      z = Math.sin(a) * D;
    HULL.at(HULL.m4(0, y, z), () => {
      HULL.lathe(
        [
          [-46, 2.3],
          [-42, 3.5],
          [-10, 3.5],
          [-4, 2.6],
          [-0.5, 0.7]
        ].map(p => [p[0] * k, p[1] * k]),
        20,
        P.hull2,
        HK.paint
      );
      HULL.cyl(-0.5 * k, 0, 0.7 * k, 0.01, 12, P.glass, HK.glass, 0, 0);
      HULL.cyl(-30 * k, -27 * k, 3.56 * k, 3.56 * k, 20, P.accent, HK.mark, 0, 0);
      for (const x of [-38, -18]) HULL.ring(x * k, 3.56 * k, Math.max(0.12, 0.18 * k), 20, 6, P.metal, HK.metal);
    });
    secDrive(B, -46 * k, 0.44 * k, y, z);
    B.lamp(
      -8 * k,
      y * 1.14,
      z * 1.14,
      j === 0 ? P.stbd : j === n - 1 && n === 2 ? P.port : P.white,
      Math.max(0.6, 1.2 * k)
    );
  }
  B.lamp(50 * k, 9.4 * k, 0, P.white, Math.max(0.9, 2 * k), [1.6, 0.06, 0]);
  B.lamp(50 * k, -9.4 * k, 0, P.white, Math.max(0.9, 2 * k), [1.6, 0.06, 0.5]);
  B.lamp(-94 * k, 0, 0, P.white, Math.max(0.5, k));
  return shipEnd(B, { len: 180 * k, R: Math.max(96 * k, 34 * k + 20) });
}
const buildCutter = pal =>
  buildOutrigger({
    key: 'cutter',
    name: 'Consortium cutter',
    pal: Object.assign({}, CONSORTIUM_PAL, pal),
    seed: 121,
    L: 64,
    pods: 2
  });
const buildWarden = pal =>
  buildOutrigger({
    key: 'warden',
    name: 'Consortium warden',
    pal: Object.assign({}, CONSORTIUM_PAL, pal),
    seed: 123,
    L: 176,
    pods: 3
  });
const buildScout = pal => buildOutrigger({ key: 'scout', name: 'Scout', pal, seed: 125, L: 44, pods: 2 });

/* every class: who flies it (the showroom groups by it), and its builder */
const SHIPS = {
  flagship: { name: 'Flagship-dock', who: 'Earth', build: buildFlagship },
  battleship: { name: 'Battleship', who: 'Earth', build: buildBattleship },
  cruiser: { name: 'Cruiser', who: 'Earth', build: buildCruiser },
  destroyer: { name: 'Destroyer', who: 'Earth', build: buildDestroyer },
  frigate: { name: 'Frigate', who: 'Earth', build: buildFrigate },
  corvette: { name: 'Corvette', who: 'Earth', build: buildCorvette },
  scout: { name: 'Scout', who: 'Earth', build: buildScout },
  ewar: { name: 'EW ship', who: 'Earth', build: buildEwar }, // (stage 25)
  tender: { name: 'Repair ship', who: 'Earth', build: buildTender },
  tanker: { name: 'Tanker', who: 'Earth', build: buildTanker },
  miner: { name: 'Mining ship', who: 'Earth', build: buildMiner },
  tug: { name: 'Tug', who: 'Earth', build: buildTug },
  shuttle: { name: 'Shuttle', who: 'Earth', build: buildShuttle },
  drone: { name: 'Drone', who: 'Earth', build: buildDrone },
  freighter: { name: 'Freighter', who: 'Civil', build: buildFreighter },
  lighter: { name: 'Lighter', who: 'Civil', build: buildLighter },
  lifter: { name: 'Lifter', who: 'Civil', build: buildLifter }, // (stage 24: between the ground and a spaceport)
  hulk: { name: 'Raider hulk', who: 'Raiders', build: buildHulk },
  skiff: { name: 'Raider skiff', who: 'Raiders', build: pal => buildTug(Object.assign({}, RAIDER_PAL, pal), true) },
  minelayer: { name: 'Raider minelayer', who: 'Raiders', build: buildMinelayer }, // (stage 25)
  /* warships the raiders took (plan item 19): ours under their paint and their patches — rustier than the hulk (CAPTURED_PAL) */
  rfrigate: {
    name: 'Captured frigate',
    who: 'Raiders',
    build: pal => buildFrigate(Object.assign({}, CAPTURED_PAL, pal, { jury: true }))
  },
  rdestroyer: {
    name: 'Captured destroyer',
    who: 'Raiders',
    build: pal => buildDestroyer(Object.assign({}, CAPTURED_PAL, pal, { jury: true }))
  },
  rcruiser: {
    name: 'Captured cruiser',
    who: 'Raiders',
    build: pal => buildCruiser(Object.assign({}, CAPTURED_PAL, pal, { jury: true }))
  },
  rflag: {
    name: 'Raider flagship',
    who: 'Raiders',
    build: pal => buildBattleship(Object.assign({}, CAPTURED_PAL, pal, { jury: true }))
  },
  warden: { name: 'Warden', who: 'Consortium', build: buildWarden },
  cutter: { name: 'Cutter', who: 'Consortium', build: buildCutter },
  orecarrier: { name: 'Ore carrier', who: 'Consortium', build: buildOreCarrier },
  barge: { name: 'Repair barge', who: 'Consortium', build: buildBarge },
  monitor: { name: 'Monitor', who: 'Covenant', build: buildMonitor },
  citadel: { name: 'Citadel', who: 'Covenant', build: buildCitadel },
  guardship: { name: 'Guardship', who: 'Covenant', build: buildGuardship },
  clifter: { name: 'Covenant lifter', who: 'Covenant', build: pal => buildLifter(Object.assign({}, COVENANT_PAL, pal)) } // (stage 24: the Titan spaceport's)
};
const _qd = new THREE.Quaternion(),
  _vw = new V3(); // (her turn felt frame to frame: `tick`)
function buildShip(key, pal) {
  return (SHIPS[key] || SHIPS.frigate).build(pal);
}
