'use strict';
/* ===== The ships =====
   Our own designs (see CLAUDE.md: nothing of any existing series' or game's ships). Hard science fiction shows in the
   layout: decks stacked along the thrust axis inside an armoured citadel forward; propellant tanks on a lattice spine
   amidships; the reactor far aft behind a shadow shield, its heat shed by four big radiators; one fusion drive's bell.
   A ship's frame: **+X the bow, +Y up (the railgun's side), +Z starboard**, metres, the origin amidships.
   `buildShip(key, pal)` → { key, name, group, U, len, R, turrets, dishes, lamps, plume, tris, meshes, tick(dt, st) }.
   st: { drive 0…1 (the burn), alert (turrets track), T (the clock) }. Stage 2's concept: the frigate; the others
   follow when its look is accepted. */
const FLEET_PAL = { hull: 0xc3c8ce, hull2: 0x9199a2, plate: 0xaab0b7, accent: 0x1d4a8c, mark: 0xeceded, warn: 0xd8802a, metal: 0x767c84, dark: 0x1c1f23, foil: 0xc9a352, foilW: 0xd6d8da, rad: 0x2b2e33,
  glass: 0x0a1522, lamp: 0xffe0aa, port: 0xff3524, stbd: 0x2dff74, white: 0xf2f6ff };

/* a point-defence turret's two moving parts, as geometry made once and shared: the housing (turns about its +Y) and the twin guns (lift about z).
   Its frame: +Y out of the hull, +X where it looks at rest. */
function turretParts(P, mat) {
  HULL.open(11);
  HULL.box(-0.25, 0.8, 0, 2.5, 1.5, 2.3, P.hull2); HULL.wedge(1.5, 0.05, 0, 1.0, 1.5, 0.75, 2.3, P.hull2);             // the house and its sloped face
  HULL.wedge(-1.95, 0.05, 0, 0.9, 0.5, 1.5, 2.3, P.hull2); HULL.box(-0.3, 1.66, 0, 1.5, 0.22, 1.5, P.plate);            // the back slope, a roof plate
  for (const s of [-1, 1]) { HULL.box(0.2, 0.85, s * 1.28, 1.9, 1.1, 0.26, P.plate); HULL.at(HULL.m4(-0.9, 0.9, s * 1.5, 0, Math.PI / 2 * s, 0), () => HULL.cyl(0, 0.5, 0.62, 0.62, 12, P.metal, HK.metal)); }   // cheeks, ammunition drums
  HULL.box(-0.7, 1.95, 0.55, 0.5, 0.36, 0.5, P.glass, HK.glass); HULL.at(HULL.m4(-0.9, 1.75, -0.5, 0, 0, Math.PI / 2), () => HULL.cyl(0, 1.3, 0.05, 0.03, 5, P.dark, HK.dark));   // a sight, a whip
  const house = HULL.mesh(mat);
  HULL.open(12);
  for (const s of [-1, 1]) { HULL.at(HULL.m4(0, 0, s * 0.42), () => { HULL.cyl(-0.2, 3.6, 0.16, 0.12, 8, P.dark, HK.dark); HULL.cyl(3.6, 4.05, 0.2, 0.2, 8, P.metal, HK.metal); HULL.cyl(0.2, 1.5, 0.26, 0.26, 8, P.metal, HK.metal); }); }
  HULL.box(0.5, 0, 0, 1.4, 0.5, 1.5, P.metal, HK.metal);
  const gun = HULL.mesh(mat);
  return { house: house.geometry, gun: gun.geometry };
}
/* a reaction-control block on the hull: a housing and its small nozzles (in a face's frame: +Y out) */
function rcsBlock(P) {
  HULL.box(0, 0.45, 0, 1.5, 0.9, 1.5, P.hull2);
  const N = (m) => HULL.at(m, () => { HULL.cyl(0, 0.7, 0.16, 0.36, 8, P.dark, HK.dark, 0, 0); HULL.cyl(0, 0.7, 0.14, 0.34, 8, P.dark, HK.dark, 0, 0, true); });
  N(HULL.m4(0.75, 0.5, 0)); N(HULL.m4(-0.75, 0.5, 0, 0, Math.PI, 0)); N(HULL.m4(0, 0.5, 0.75, 0, -Math.PI / 2, 0)); N(HULL.m4(0, 0.5, -0.75, 0, Math.PI / 2, 0)); N(HULL.m4(0, 0.9, 0, 0, 0, Math.PI / 2));
}
/* a hatch on the hull: a raised plate with a marked edge (in a face's frame) */
function hatch(P, w, d, col) { HULL.box(0, 0.09, 0, w, 0.18, d, col || P.plate); for (const s of [-1, 1]) HULL.box(s * (w / 2 - 0.12), 0.2, 0, 0.14, 0.05, d * 0.86, P.warn, HK.mark); HULL.box(0, 0.24, d * 0.32, w * 0.3, 0.12, 0.2, P.dark, HK.dark); }

function buildFrigate(pal) {
  const P = Object.assign({}, FLEET_PAL, pal), U = hullUniforms(), mat = hullMaterial(U), g = new THREE.Group(), tris0 = HULL.tris, turrets = [], dishes = [], lamps = [];
  const TP = turretParts(P, mat);
  HULL.open(7);
  /* ---- the citadel: the armoured forward hull (decks across the thrust axis inside), a blunt chisel bow ---- */
  const H = HULL.loft([{ x: 6, ry: 8.2, rz: 9.6 }, { x: 13, ry: 9.6, rz: 11.6 }, { x: 40, ry: 9.6, rz: 11.6 }, { x: 55, ry: 7.6, rz: 9.8 }, { x: 67, ry: 4.6, rz: 6.2 }, { x: 73.5, ry: 2.6, rz: 3.6 }], 8, P.hull);
  const flatW = (x, i) => HULL.span(H, x, i);
  const on = (x, i, fn, off) => HULL.at(HULL.side(H, x, i, off), fn);
  // the bow: a sensor head under a glass dome, whips
  HULL.cyl(73.5, 74.6, 2.0, 1.7, 10, P.metal, HK.metal); HULL.lathe([[74.6, 1.7], [75.5, 1.45], [76.2, 0.9], [76.6, 0.01]], 12, P.glass, HK.glass);
  for (const [y, z] of [[2.2, 2.6], [-2.2, 2.6], [2.2, -2.6], [-2.2, -2.6]]) HULL.at(HULL.m4(0, y, z), () => HULL.cyl(70, 79.5, 0.08, 0.03, 5, P.dark, HK.dark, 0, 0));
  // the fleet's band round the hull, a thinner one aft of it; marked edges at the citadel's after end
  for (let i = 0; i < 8; i++) { on(45.5, i, () => HULL.box(0, 0.04, 0, 3.0, 0.08, flatW(45.5, i), P.accent, HK.mark)); on(41.2, i, () => HULL.box(0, 0.04, 0, 0.7, 0.08, flatW(41.2, i), P.accent, HK.mark)); on(12.2, i, () => HULL.box(0, 0.04, 0, 0.5, 0.08, flatW(12.2, i), P.warn, HK.mark)); }
  /* ---- the railgun along the keel line on top: a long housing, capacitor banks beside it, twin rails out over the bow ---- */
  HULL.box(31, 10.75, 0, 50, 2.3, 3.4, P.hull2); HULL.wedge(60.5, 9.6, 0, 9, 2.3 + 1.15, 0.5, 3.4, P.hull2); HULL.wedge(4.2, 9.6, 0, 3.6, 0.3, 3.45, 3.4, P.hull2);
  for (const s of [-1, 1]) { HULL.box(54, 9.6 + 1.0, s * 0.62, 38, 0.7, 0.5, P.dark, HK.dark); for (let k = 0; k < 7; k++) HULL.at(HULL.m4(12 + k * 3.6, 10.4, s * 2.7), () => HULL.cyl(0, 2.9, 0.85, 0.85, 10, P.metal, HK.metal)); HULL.box(24.6, 9.75, s * 2.7, 27, 0.3, 2.0, P.plate); }
  for (const x of [60, 66, 71.5]) HULL.box(x, 10.6, 0, 0.5, 1.3, 2.1, P.metal, HK.metal);
  HULL.box(73.4, 10.6, 0, 0.9, 1.5, 2.4, P.dark, HK.dark);
  for (let k = 0; k < 6; k++) HULL.box(10 + k * 8, 11.95, 0, 5.2, 0.14, 2.6, k % 2 ? P.plate : P.hull2);   // plates on the housing's roof
  /* ---- torpedo cells on the upper flanks, hatches and ports on the sides, a docking collar below ---- */
  for (const i of [0, 6]) for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) on(20 + k * 4.4, i, () => HULL.at(HULL.m4(0, 0, (r - 0.5) * 3.2), () => hatch(P, 3.6, 2.6)));
  for (const i of [1, 5]) { for (let k = 0; k < 7; k++) for (let r = 0; r < 2; r++) on(17 + k * 3.3, i, () => HULL.box(0, 0.03, (r - 0.5) * 2.6 + 1.2, 0.9, 0.06, 0.32, P.lamp, HK.glow));   // viewports of two decks
    on(47.5, i, () => { hatch(P, 2.6, 2.6); HULL.box(2.2, 0.25, 0, 0.3, 0.5, 0.3, P.lamp, HK.glow); }); on(33, i, () => HULL.at(HULL.m4(0, 0, -2.6), () => hatch(P, 4.2, 1.6, P.hull2))); }
  on(30, 3, () => { HULL.at(HULL.m4(0, 0, 0, 0, 0, Math.PI / 2), () => { HULL.cyl(0, 1.3, 2.7, 2.4, 20, P.metal, HK.metal, 0, 0); HULL.cyl(1.3, 1.5, 2.4, 2.4, 20, P.dark, HK.dark, 0, 2); HULL.ring(1.3, 2.55, 0.16, 20, 6, P.warn, HK.mark); }); for (const [a, b] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) HULL.box(a, 0.1, b, 0.6, 0.2, 0.6, P.lamp, HK.glow); });
  on(52, 3, () => { HULL.box(0, 0.9, 0, 9, 1.8, 4.2, P.hull2); HULL.wedge(6.2, 0, 0, 3.4, 1.8, 0.3, 4.2, P.hull2); HULL.at(HULL.m4(1.5, 1.8, 1.0, 0, 0, Math.PI / 2), () => HULL.lathe([[0, 0.9], [0.5, 0.86], [0.95, 0.55], [1.1, 0.01]], 12, P.glass, HK.glass)); HULL.at(HULL.m4(-2, 1.8, -0.9, 0, 0, Math.PI / 2), () => HULL.lathe([[0, 0.6], [0.4, 0.55], [0.7, 0.01]], 10, P.glass, HK.glass)); });   // the sensor gondola
  for (let i = 0; i < 8; i++) for (let k = 0; k < 5; k++) if ((i * 3 + k) % 4 === 1) on(15 + k * 5.6 + (i % 2) * 1.5, i, () => HULL.box(0, 0.07, (HULL.rnd() - 0.5) * 2.5, 1.6 + HULL.rnd() * 1.6, 0.14, 1.0 + HULL.rnd(), P.plate));   // odd plates: repairs, access panels
  for (const i of [0, 2, 4, 6]) { on(62.5, i, () => rcsBlock(P)); on(9.5, i, () => rcsBlock(P)); }
  // strakes along the hull's eight edges; a raised belt of armour on the lower flanks, lifting lugs on it
  for (let i = 0; i < 8; i++) for (const [a, b] of [[13.3, 39.7], [40.3, 54.7]]) HULL.beam(H.R[a < 20 ? 1 : 2][i].map((v, k) => k ? v * 1.012 : a), H.R[a < 20 ? 2 : 3][i].map((v, k) => k ? v * 1.012 : b), 0.34, P.hull2, HK.paint);
  for (const i of [2, 4]) on(27.5, i, () => { const w = flatW(27.5, i) - 1.3; HULL.box(0, 0.16, 0, 21, 0.32, w, P.plate); HULL.wedge(11.6, 0, 0, 2.2, 0.32, 0.02, w, P.plate); HULL.wedge(-11.6, 0, 0, 2.2, 0.02, 0.32, w, P.plate);
    for (const x of [-8, 0, 8]) for (const s of [-1, 1]) HULL.box(x, 0.42, s * (w / 2 - 0.5), 0.5, 0.2, 0.3, P.dark, HK.dark); HULL.box(0, 0.34, 0, 21, 0.04, 0.5, P.accent, HK.mark); });
  /* ---- turrets' barbettes (the turrets themselves turn: below) ---- */
  const TUR = [[51, 0], [51, 2], [51, 4], [51, 6], [15.5, 1], [15.5, 5]].map(([x, i]) => HULL.side(H, x, i));
  /* ---- amidships: the lattice spine, four tanks round it behind stand-off armour ---- */
  HULL.truss(-36, 6, 5.6, 5.6, 7, 0.36, P.metal);
  for (const [y, z, r] of [[3.1, 1.3, 0.3], [3.1, -1.3, 0.3], [-3.1, 0.9, 0.22], [-3.1, -0.4, 0.42]]) HULL.at(HULL.m4(0, y, z), () => HULL.cyl(-39.4, 6, r, r, 8, P.metal, HK.metal, 0, 0));   // propellant and coolant lines along the spine
  HULL.box(-15, 0, 3.05, 40, 1.1, 0.25, P.dark, HK.dark); HULL.box(-15, 0, -3.05, 40, 1.1, 0.25, P.dark, HK.dark);   // cable trays
  HULL.cyl(4.6, 6, 7.2, 7.8, 16, P.hull2, HK.paint);
  [[1, 0], [0, 1], [-1, 0], [0, -1]].forEach(([cy, cz], k) => {
    const y = cy * 8.6, z = cz * 8.6, gold = k % 2 === 0;
    HULL.at(HULL.m4(0, y, z), () => { HULL.tank(-32, 3, 4.7, 20, gold ? P.foil : P.foilW); for (const x of [-26, -14.5, -3]) { HULL.ring(x, 4.78, 0.2, 20, 6, P.metal, HK.metal); HULL.beam([x, -cy * 4.6, -cz * 4.6], [x, -cy * 5.9, -cz * 5.9], 0.5, P.metal); } });
    // a slab of stand-off armour outboard of each tank, on struts, the band's colour across it
    HULL.at(HULL.m4(-14.5, cy * 14.4, cz * 14.4, cz ? Math.PI / 2 * cz : (cy < 0 ? Math.PI : 0), 0, 0), () => {
      HULL.box(0, 0, 0, 33, 0.5, 8.2, P.hull); HULL.box(-8, 0.27, 0, 1.6, 0.05, 8.2, P.accent, HK.mark); HULL.wedge(18, -0.25, 0, 3, 0.5, 0.02, 8.2, P.hull); HULL.wedge(-18, -0.25, 0, 3, 0.02, 0.5, 8.2, P.hull);
      for (const x of [-12, 0, 12]) for (const s of [-1, 1]) HULL.beam([x, -0.2, s * 2.6], [x + 1.5, -1.3, s * 1.6], 0.22, P.metal);
    });
  });
  /* ---- radiators: four long panels on the diagonals, each of four hinged sections, cooler towards their tips
     (rectangles: swept ones read as a rocket's fins) ---- */
  for (let k = 0; k < 4; k++) HULL.at(HULL.m4(0, 0, 0, Math.PI / 4 + k * Math.PI / 2, 0, 0), () => {
    const N = 4, r0 = 5.2, r1 = 38, x0 = -35.5, x1 = -10.5, L = (r1 - r0) / N;
    for (let j = 0; j < N; j++) { const a = r0 + j * L + 0.35, b = r0 + (j + 1) * L - 0.35, par = (j + 0.5) / N;
      for (const s of [-1, 1]) { const z = s * 0.14, Q = [[x0, a, z], [x1, a, z], [x1, b, z], [x0, b, z]]; HULL.face(s > 0 ? Q : [Q[1], Q[0], Q[3], Q[2]], P.rad, HK.radiator, par); }
      for (const x of [x0, x1]) HULL.beam([x, a, 0], [x, b, 0], 0.34, P.metal); HULL.beam([x0, a, 0], [x1, a, 0], 0.3, P.metal); HULL.beam([x0, b, 0], [x1, b, 0], 0.3, P.metal);
      for (const x of [x0 + 4, (x0 + x1) / 2, x1 - 4]) HULL.box(x, a - 0.35, 0, 1.1, 0.7, 0.5, P.dark, HK.dark);   // hinges
    }
    for (const x of [x0 + 6, x1 - 6]) HULL.beam([x, 2.6, 0], [x, r0 + 0.3, 0], 0.5, P.metal);                        // the roots on the spine
    HULL.at(HULL.m4(0, r0 - 0.5, 0.5), () => HULL.cyl(x0 + 2, x1 - 2, 0.26, 0.26, 8, P.metal, HK.metal, 0, 0));   // the coolant header along the root
    HULL.beam([-40, 3.4, 0], [x0 + 6, r0 - 0.4, 0.5], 0.34, P.metal);                                              // the coolant line from the reactor
  });
  /* ---- the reactor behind its shadow shield, the after collar with two more turrets ---- */
  HULL.cyl(-39.4, -37.9, 8.6, 9.2, 28, P.dark, HK.dark); HULL.cyl(-37.9, -37.3, 9.2, 6.0, 28, P.metal, HK.metal, 0, 0);
  HULL.truss(-46, -39.4, 3.2, 3.2, 2, 0.3, P.metal);
  const C = HULL.loft([{ x: -47.5, ry: 4.9, rz: 4.9 }, { x: -46.5, ry: 5.6, rz: 5.6 }, { x: -42.5, ry: 5.6, rz: 5.6 }, { x: -41.5, ry: 4.9, rz: 4.9 }], 8, P.hull2);
  HULL.cyl(-56, -47.5, 4.3, 4.3, 20, P.metal, HK.metal); for (const x of [-54.6, -52, -49.4]) HULL.ring(x, 4.42, 0.24, 20, 6, P.dark, HK.dark);
  for (const i of [1, 5]) HULL.at(HULL.side(C, -44.5, i), () => rcsBlock(P));
  TUR.push(HULL.side(C, -44.5, 7), HULL.side(C, -44.5, 3));
  for (const m of TUR) HULL.at(m, () => HULL.at(HULL.m4(0, 0, 0, 0, 0, Math.PI / 2), () => { HULL.cyl(0, 0.9, 2.2, 1.95, 16, P.hull2, HK.paint, 0, 2); HULL.ring(0.1, 2.25, 0.12, 16, 5, P.warn, HK.mark); }));
  /* ---- the drive: a thrust frame, the bell with its field coils, the throat's glow inside ---- */
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, c = Math.cos(a), s = Math.sin(a); HULL.beam([-56, c * 4.1, s * 4.1], [-60.5, c * 2.5, s * 2.5], 0.34, P.metal); }
  const BELL = [[-76, 10.8], [-72, 10.1], [-67, 8.3], [-63, 5.4], [-60.5, 2.6]];
  HULL.lathe(BELL, 32, P.dark, HK.dark); HULL.cyl(-60.5, -60.2, 2.6, 2.6, 32, P.dark, HK.dark, 0, 2);
  for (let j = 0; j < BELL.length - 1; j++) HULL.cyl(BELL[j][0], BELL[j + 1][0], BELL[j][1] - 0.12, BELL[j + 1][1] - 0.12, 32, P.dark, HK.nozzle, 1 - (j + 0.5) / (BELL.length - 1), 0, true);
  HULL.cyl(-60.7, -60.4, 2.45, 2.45, 24, P.white, HK.nozzle, 0, 1);
  for (const [x, r] of [[-73.5, 10.9], [-68.5, 9.4], [-64, 6.6]]) HULL.ring(x, r, 0.5, 32, 8, P.metal, HK.metal);
  HULL.ring(-76, 10.8, 0.28, 32, 6, P.metal, HK.metal);
  const hull = HULL.mesh(mat); hull.name = 'hull'; g.add(hull);

  /* ---- what moves: the turrets, a dish ---- */
  TUR.forEach((m, k) => {
    const base = new THREE.Group(); base.applyMatrix4(m); const yaw = new THREE.Group(); yaw.position.y = 0.9; const gun = new THREE.Group(); gun.position.set(0.9, 0.95, 0);
    const hm = new THREE.Mesh(TP.house, mat), gm = new THREE.Mesh(TP.gun, mat); hm.castShadow = hm.receiveShadow = gm.castShadow = gm.receiveShadow = true; yaw.add(hm); gun.add(gm); yaw.add(gun); base.add(yaw); g.add(base);
    turrets.push({ base, yaw, gun, a: 0, e: 0.15, ta: 0, te: 0.15, wait: k * 1.7 });
  });
  HULL.open(9);
  HULL.lathe([[0, 0.25], [0.35, 1.3], [0.8, 2.0], [1.2, 2.35]], 18, P.hull, HK.paint); HULL.lathe([[0, 0.2], [0.35, 1.25], [0.8, 1.95], [1.2, 2.3]], 18, P.plate, HK.paint, 0, true);
  HULL.cyl(0, 2.0, 0.07, 0.05, 5, P.metal, HK.metal); HULL.cyl(-1.2, 0, 0.22, 0.22, 8, P.metal, HK.metal);
  { const dm = HULL.mesh(mat), piv = new THREE.Group(), mast = new THREE.Group(); mast.applyMatrix4(HULL.side(H, 36, 2)); piv.position.y = 2.2; dm.rotation.z = Math.PI / 2; piv.add(dm); mast.add(piv); g.add(mast); dishes.push({ piv, a: 0.4, ta: 0.4, wait: 3 }); }
  HULL.open(10); HULL.at(HULL.side(H, 36, 2), () => HULL.at(HULL.m4(0, 0, 0, 0, 0, Math.PI / 2), () => HULL.cyl(0, 2.2, 0.3, 0.22, 8, P.metal, HK.metal))); g.add(HULL.mesh(mat));

  /* ---- lights: red to port, green to starboard, white strobes above and below, a white stern light ---- */
  const lamp = (x, y, z, col, size, blink) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: new THREE.Color(col).multiplyScalar(2.5), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); s.position.set(x, y, z); s.scale.setScalar(size); g.add(s); lamps.push({ s, blink }); };
  lamp(30, 0, -11.9, P.port, 1.3); lamp(30, 0, 11.9, P.stbd, 1.3); lamp(-14.5, 0, -14.9, P.port, 1.1); lamp(-14.5, 0, 14.9, P.stbd, 1.1);
  lamp(33, 12.3, 0, P.white, 2.2, [1.6, 0.06, 0]); lamp(40, -10.0, 0, P.white, 2.2, [1.6, 0.06, 0.5]); lamp(-47, 0, 6.0, P.white, 1.0); lamp(-47, 0, -6.0, P.white, 1.0);
  const plume = plumeMesh(U, 10.8, 520); plume.position.x = -63; g.add(plume);

  const S = { key: 'frigate', name: 'Frigate', group: g, U, len: 152.6, R: 80, turrets, dishes, lamps, plume, tris: Math.round(HULL.tris - tris0), meshes: 0, heat: 0.12, drive: 0 };
  g.traverse(o => { if (o.isMesh) S.meshes++; });
  /* dt seconds on; st: { drive 0…1, alert, T } */
  S.tick = (dt, st) => {
    S.drive += clamp((st.drive || 0) - S.drive, -dt / 1.2, dt / 0.5); S.heat += ((0.12 + 0.88 * S.drive) - S.heat) * Math.min(1, dt / (S.drive > S.heat ? 4 : 14));   // the nozzle lights at once, the radiators warm and cool slowly
    U.drive.value = S.drive; U.heat.value = S.heat; plume.visible = S.drive > 0.003;
    for (const t of turrets) {   // at rest a slow sweep of the sky now and then; never a jump
      if ((t.wait -= dt) <= 0) { t.ta = (HULL.rnd() - 0.5) * 5; t.te = 0.05 + HULL.rnd() * 0.9; t.wait = st.alert ? 0.8 + HULL.rnd() * 1.5 : 4 + HULL.rnd() * 9; }
      const k = (st.alert ? 2.2 : 0.5) * dt; t.a += clamp(t.ta - t.a, -k, k); t.e += clamp(t.te - t.e, -k * 0.7, k * 0.7); t.yaw.rotation.y = t.a; t.gun.rotation.z = t.e;
    }
    for (const d of dishes) { if ((d.wait -= dt) <= 0) { d.ta = (HULL.rnd() - 0.5) * 2.4; d.wait = 10 + HULL.rnd() * 20; } d.a += clamp(d.ta - d.a, -0.12 * dt, 0.12 * dt); d.piv.rotation.set(0, d.a * 0.6, d.a); }
    for (const l of lamps) if (l.blink) { const ph = ((st.T || 0) / l.blink[0] + l.blink[2]) % 1; l.s.visible = ph < l.blink[1]; }
  };
  return S;
}

const SHIPS = { frigate: { name: 'Frigate', build: buildFrigate } };
function buildShip(key, pal) { return (SHIPS[key] || SHIPS.frigate).build(pal); }
