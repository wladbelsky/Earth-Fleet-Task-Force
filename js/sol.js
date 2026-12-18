'use strict';
/* ===== The Solar System: where every body is and how it is turned, on a date =====
   Pure astronomy, no drawing. Positions are heliocentric, in km, in the WORLD frame: the J2000 ecliptic turned so that
   three's +Y is ecliptic north — world (x, y, z) = ecliptic (x, z, −y). Kept in Float64 (plain arrays); only what is
   handed to the scene is made relative to the task force and squeezed (js/space.js).
   - planets: JPL's "Keplerian elements for approximate positions of the major planets" (Standish, 1800–2050 table);
   - the Moon: the Astronomical Almanac's low-precision series (~0.3°, ~500 km);
   - every other moon: a circle in its planet's equator at its real distance and period, a made-up phase;
   - poles and spin: the IAU's α0, δ0, W0, Ẇ (rates over the centuries left out). A moon keeps one face to its planet. */
const AU = 149597870.7,
  EPS = 23.4392911 * DEG,
  J2000_MS = 946728000000; // 2000-01-01 12:00 TT ≈ UTC

/* a, e, I, L, ϖ (long. of perihelion), Ω and their rates per Julian century (AU, degrees) */
const KEPLER = {
  mercury: [
    0.38709927, 0.20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593, 0.00000037, 0.00001906, -0.00594749,
    149472.67411175, 0.16047689, -0.12534081
  ],
  venus: [
    0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255, 0.0000039, -0.00004107, -0.0007889,
    58517.81538729, 0.00268329, -0.27769418
  ],
  emb: [
    1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0.0, 0.00000562, -0.00004392, -0.01294668,
    35999.37244981, 0.32327364, 0.0
  ],
  mars: [
    1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891, 0.00001847, 0.00007882, -0.00813131,
    19140.30268499, 0.44441088, -0.29257343
  ],
  jupiter: [
    5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, -0.00011607, -0.00013253, -0.00183714,
    3034.74612775, 0.21252668, 0.20469106
  ],
  saturn: [
    9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, -0.0012506, -0.00050991, 0.00193609,
    1222.49362201, -0.41897216, -0.28867794
  ],
  uranus: [
    19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.9542763, 74.01692503, -0.00196176, -0.00004397, -0.00242939,
    428.48202785, 0.40805281, 0.04240589
  ],
  neptune: [
    30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574, 0.00026291, 0.00005105, 0.00035372,
    218.45945325, -0.32241464, -0.00508664
  ],
  // the two largest of the belt: osculating elements near J2000, the rate from the period (approximate — a game's map)
  ceres: [2.7675, 0.0758, 10.594, 153.9 + 6.0, 153.9, 80.33, 0, 0, 0, 36000 / 4.6, 0, 0],
  vesta: [2.3615, 0.0887, 7.14, 255.1 + 341.0, 255.1, 103.85, 0, 0, 0, 36000 / 3.63, 0, 0]
};

/* Every body. R mean radius, flat (1 − polar/equatorial), pole [α0, δ0], spin [W0, Ẇ deg/day] (none: faces its planet),
   moon: { a km, P days, L0 deg, inc deg to the planet's equator } — the Moon has its own series. GM km³/s². */
const BODIES = {
  sun: { name: 'Sun', R: 695700, pole: [286.13, 63.87], spin: [84.176, 14.1844], GM: 1.32712440018e11 },
  mercury: { name: 'Mercury', R: 2439.7, pole: [281.0103, 61.4155], spin: [329.5988, 6.1385108], GM: 22032 },
  venus: { name: 'Venus', R: 6051.8, pole: [272.76, 67.16], spin: [160.2, -1.4813688], GM: 324859, atm: 1 },
  earth: { name: 'Earth', R: 6371.0, flat: 0.00335, pole: [0, 90], spin: [190.147, 360.9856235], GM: 398600.4, atm: 1 },
  moon: { name: 'Moon', R: 1737.4, parent: 'earth', pole: [269.9949, 66.5392], GM: 4902.8 },
  mars: {
    name: 'Mars',
    R: 3389.5,
    flat: 0.00589,
    pole: [317.269, 54.432],
    spin: [176.049, 350.89198226],
    GM: 42828.4,
    atm: 1
  },
  phobos: { name: 'Phobos', R: 11.1, parent: 'mars', moon: { a: 9376, P: 0.31891, L0: 35, inc: 1.1 }, GM: 0.0007 },
  deimos: { name: 'Deimos', R: 6.2, parent: 'mars', moon: { a: 23463, P: 1.26244, L0: 190, inc: 0.9 }, GM: 0.0001 },
  ceres: { name: 'Ceres', R: 469.7, flat: 0.075, pole: [291.418, 66.764], spin: [170.65, 952.1532], GM: 62.6 },
  vesta: { name: 'Vesta', R: 262.7, flat: 0.21, pole: [309.031, 42.235], spin: [285.39, 1617.3329428], GM: 17.3 },
  jupiter: {
    name: 'Jupiter',
    R: 69911,
    flat: 0.06487,
    pole: [268.056595, 64.495303],
    spin: [284.95, 870.536],
    GM: 1.26686534e8
  },
  io: { name: 'Io', R: 1821.6, parent: 'jupiter', moon: { a: 421700, P: 1.769138, L0: 106, inc: 0.05 }, GM: 5959.9 },
  europa: {
    name: 'Europa',
    R: 1560.8,
    parent: 'jupiter',
    moon: { a: 671034, P: 3.551181, L0: 176, inc: 0.47 },
    GM: 3202.7
  },
  ganymede: {
    name: 'Ganymede',
    R: 2634.1,
    parent: 'jupiter',
    moon: { a: 1070412, P: 7.154553, L0: 121, inc: 0.2 },
    GM: 9887.8
  },
  callisto: {
    name: 'Callisto',
    R: 2410.3,
    parent: 'jupiter',
    moon: { a: 1882709, P: 16.689017, L0: 84, inc: 0.19 },
    GM: 7179.3
  },
  saturn: {
    name: 'Saturn',
    R: 58232,
    flat: 0.09796,
    pole: [40.589, 83.537],
    spin: [38.9, 810.7939024],
    GM: 3.7931187e7,
    rings: [66900, 140220]
  },
  enceladus: {
    name: 'Enceladus',
    R: 252.1,
    parent: 'saturn',
    moon: { a: 237948, P: 1.370218, L0: 200, inc: 0.0 },
    GM: 7.2
  },
  rhea: { name: 'Rhea', R: 763.8, parent: 'saturn', moon: { a: 527108, P: 4.518212, L0: 30, inc: 0.35 }, GM: 153.9 },
  titan: {
    name: 'Titan',
    R: 2574.7,
    parent: 'saturn',
    moon: { a: 1221870, P: 15.945, L0: 260, inc: 0.35 },
    GM: 8978.1,
    atm: 1
  },
  iapetus: {
    name: 'Iapetus',
    R: 734.5,
    parent: 'saturn',
    moon: { a: 3560820, P: 79.3215, L0: 75, inc: 15.5 },
    GM: 120.5
  },
  uranus: {
    name: 'Uranus',
    R: 25362,
    flat: 0.02293,
    pole: [257.311, -15.175],
    spin: [203.81, -501.1600928],
    GM: 5.793939e6,
    rings: [41837, 51149]
  },
  neptune: {
    name: 'Neptune',
    R: 24622,
    flat: 0.01708,
    pole: [299.36, 43.46],
    spin: [249.978, 541.1397757],
    GM: 6.836529e6
  },
  triton: {
    name: 'Triton',
    R: 1353.4,
    parent: 'neptune',
    moon: { a: 354759, P: -5.876854, L0: 310, inc: 0.0 },
    GM: 1427.6
  }
};
const BODY_KEYS = Object.keys(BODIES);

/* Where the task force can be (the game's missions take it there; the property `location` is where it starts).
   alt km over the surface, or r in the body's radii; inc ° to the body's equator. Kept in this order for the property.
   dawn: a dawn–dusk orbit instead (its plane faces the Sun, tipped by `dawn` ° towards the pole): the group never
   enters the shadow and always sees the disc half lit — for the giants, seen whole from far out.
   A place of its own, round no body: `sun: { a AU, L0 °, inc ° }` a circle round the Sun, or `lead: 'jupiter', deg: 60`
   a point that far ahead of a planet on its orbit (its Trojans). `set`: what is there beside the group (js/sets.js). */
const LOCATIONS = {
  earth: { body: 'earth', alt: 520, inc: 51.6, name: 'Low Earth orbit' },
  moon: { body: 'moon', alt: 320, inc: 80, name: 'Lunar orbit' },
  venus: { body: 'venus', alt: 650, inc: 30, name: 'Venus orbit' },
  mercury: { body: 'mercury', alt: 450, inc: 60, name: 'Mercury orbit' },
  mars: { body: 'mars', alt: 700, inc: 25, name: 'Mars orbit' },
  ceres: { body: 'ceres', alt: 260, inc: 40, name: 'Ceres orbit' },
  jupiter: { body: 'jupiter', r: 7.5, dawn: 30, inc: 7, name: 'Jupiter, high orbit' },
  europa: { body: 'europa', alt: 300, inc: 20, name: 'Europa orbit' },
  saturn: { body: 'saturn', r: 3.4, dawn: 30, inc: 24, name: 'Saturn, above the rings' },
  titan: { body: 'titan', alt: 1400, inc: 25, name: 'Titan orbit' },
  uranus: { body: 'uranus', r: 3.2, dawn: 30, inc: 14, name: 'Uranus orbit' },
  neptune: { body: 'neptune', r: 3.0, dawn: 30, inc: 18, name: 'Neptune orbit' },
  yard: { body: 'earth', r: 4.6, inc: 28, name: 'Aldine Yard, high Earth orbit', set: 'yard' },
  belt: { sun: { a: 2.62, L0: 205, inc: 4 }, name: 'The belt, claim 114', set: 'rocks' },
  works: { body: 'ceres', alt: 1500, inc: 12, name: 'Occator Works, Ceres', set: 'works' },
  hold: { body: 'venus', alt: 2600, inc: 8, name: 'Ninth Hold, Venus', set: 'hold' },
  den: { lead: 'jupiter', deg: 60, name: 'Raider den, the Trojans', set: 'den' },
  port: { body: 'moon', alt: 3000, inc: 20, name: 'Grimaldi Port, the Moon', set: 'port' },
  ring: { body: 'earth', r: 7.4, inc: 12, name: 'Concord Ring, Earth', set: 'ring' },
  anchorage: { body: 'mars', r: 3.4, inc: 15, name: 'Caldera Anchorage, Mars', set: 'anchorage' },
  vigil: { body: 'mercury', alt: 2200, inc: 70, name: 'Dawn Vigil, Mercury', set: 'vigil' },
  depot: { body: 'europa', alt: 1500, inc: 10, name: 'Thera Depot, Europa', set: 'depot' },
  watch: { body: 'titan', alt: 5200, inc: 14, name: 'The Long Watch, Titan', set: 'watch' },
  outpost: { body: 'uranus', r: 4.4, inc: 20, name: 'Halcyon Outpost, Uranus', set: 'outpost' },
  relay: { body: 'neptune', r: 5.2, inc: 30, name: 'Proteus Relay, Neptune', set: 'relay' },
  lair: { lead: 'mars', deg: -60, name: 'Raider lair, Mars Trojans', set: 'lair' },
  spaceport: { body: 'earth', alt: 450, inc: 34, name: 'Meridian Spaceport, low Earth orbit', set: 'spaceport' }, // (stage 24)
  marsport: { body: 'mars', alt: 400, inc: 18, name: 'Tharsis Spaceport, low Mars orbit', set: 'spaceport' },
  titanport: { body: 'titan', alt: 700, inc: 8, name: 'The Kraken Gate, low Titan orbit', set: 'cspaceport' }, // (the Covenant's)
  kasei: { body: 'mars', r: 5.8, inc: 22, name: 'Kasei Station, high Mars orbit', set: 'habitat', shape: 'cross' }, // small civil stations (the user, 2026-12-18)
  asgard: { body: 'callisto', alt: 900, inc: 12, name: 'Asgard Station, Callisto', set: 'habitat', shape: 'cross' }
};

/* ---- vectors as [x, y, z] (Float64) ---- */
const vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const vmul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const vlen = a => Math.hypot(a[0], a[1], a[2]);
const vnorm = a => vmul(a, 1 / (vlen(a) || 1));
const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const eclToWorld = (x, y, z) => [x, z, -y];
/* an equatorial (J2000) direction from right ascension and declination, in the world frame */
function eqDir(ra, dec) {
  const a = ra * DEG,
    d = dec * DEG,
    x = Math.cos(d) * Math.cos(a),
    y = Math.cos(d) * Math.sin(a),
    z = Math.sin(d);
  return eclToWorld(x, y * Math.cos(EPS) + z * Math.sin(EPS), -y * Math.sin(EPS) + z * Math.cos(EPS));
}

const SOL = {
  ms: 0,
  T: 0,
  d: 0, // the date (ms since 1970), Julian centuries and days since J2000
  pos: {},
  axes: {}, // pos[key] = [x, y, z] km heliocentric; axes[key] = { pole, prime } unit vectors (world)
  init() {
    for (const k of BODY_KEYS) {
      this.pos[k] = [0, 0, 0];
      this.axes[k] = { pole: [0, 1, 0], prime: [1, 0, 0], q: new THREE.Quaternion() };
    }
    for (const k of BODY_KEYS) this.orient(k);
  }, // the poles at once: posAt and orbit need them before the first update
  /* the heliocentric ecliptic position of a planet from its elements, AU */
  kepler(el, T) {
    const a = el[0] + el[6] * T,
      e = el[1] + el[7] * T,
      I = (el[2] + el[8] * T) * DEG,
      L = el[3] + el[9] * T,
      wp = el[4] + el[10] * T,
      O = (el[5] + el[11] * T) * DEG;
    const w = wp * DEG - O;
    let M = ((L - wp) % 360) * DEG;
    M = angleWrap(M);
    let E = M + e * Math.sin(M);
    for (let i = 0; i < 8; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    const xp = a * (Math.cos(E) - e),
      yp = a * Math.sqrt(1 - e * e) * Math.sin(E);
    const cw = Math.cos(w),
      sw = Math.sin(w),
      cO = Math.cos(O),
      sO = Math.sin(O),
      cI = Math.cos(I),
      sI = Math.sin(I);
    return [
      (cw * cO - sw * sO * cI) * xp + (-sw * cO - cw * sO * cI) * yp,
      (cw * sO + sw * cO * cI) * xp + (-sw * sO + cw * cO * cI) * yp,
      sw * sI * xp + cw * sI * yp
    ];
  },
  /* the Moon from the Earth, km, ecliptic of date (the low-precision series) */
  lunar(T) {
    const s = x => Math.sin(x * DEG),
      c = x => Math.cos(x * DEG);
    const lam =
      218.32 +
      481267.881 * T +
      6.29 * s(135.0 + 477198.87 * T) -
      1.27 * s(259.3 - 413335.36 * T) +
      0.66 * s(235.7 + 890534.22 * T) +
      0.21 * s(269.9 + 954397.74 * T) -
      0.19 * s(357.5 + 35999.05 * T) -
      0.11 * s(186.5 + 966404.03 * T);
    const bet =
      5.13 * s(93.3 + 483202.02 * T) +
      0.28 * s(228.2 + 960400.89 * T) -
      0.28 * s(318.3 + 6003.15 * T) -
      0.17 * s(217.6 - 407332.21 * T);
    const par =
      0.9508 +
      0.0518 * c(135.0 + 477198.87 * T) +
      0.0095 * c(259.3 - 413335.36 * T) +
      0.0078 * c(235.7 + 890534.22 * T) +
      0.0028 * c(269.9 + 954397.74 * T);
    const r = 6378.14 / Math.sin(par * DEG);
    return [r * c(bet) * c(lam), r * c(bet) * s(lam), r * s(bet)];
  },
  /* move everything to the date ms */
  update(ms) {
    this.ms = ms;
    this.d = (ms - J2000_MS) / 86400000;
    this.T = this.d / 36525;
    for (const k of BODY_KEYS) this.orient(k);
    for (const k of BODY_KEYS) this.pos[k] = this.posAt(k, ms);
    for (const k of BODY_KEYS) if (BODIES[k].parent) this.faceParent(k);
  },
  /* where a body is on any date, nothing moved (the navigator looks ahead: js/nav.js). A pole and its node do not change with the date */
  posAt(k, ms) {
    if (k === 'sun') return [0, 0, 0];
    const d = (ms - J2000_MS) / 86400000,
      T = d / 36525,
      b = BODIES[k];
    if (k === 'earth' || k === 'moon') {
      // Earth and Moon round their barycentre (mass ratio 81.30)
      const emb = this.kepler(KEPLER.emb, T),
        m = this.lunar(T),
        mw = eclToWorld(m[0], m[1], m[2]),
        e = vsub(eclToWorld(emb[0] * AU, emb[1] * AU, emb[2] * AU), vmul(mw, 1 / 82.3));
      return k === 'earth' ? e : vadd(e, mw);
    }
    if (b.moon) {
      // a moon on its circle in its planet's equator
      const o = b.moon,
        ax = this.axes[b.parent],
        pole = ax.pole,
        n = ax.node,
        L = (o.L0 + (360 * d) / o.P) * DEG,
        i = o.inc * DEG,
        m = vadd(vmul(vcross(pole, n), Math.cos(i)), vmul(pole, Math.sin(i)));
      return vadd(this.posAt(b.parent, ms), vadd(vmul(n, o.a * Math.cos(L)), vmul(m, o.a * Math.sin(L))));
    }
    const p = this.kepler(KEPLER[k], T);
    return eclToWorld(p[0] * AU, p[1] * AU, p[2] * AU);
  },
  /* the pole and the prime meridian (IAU: W along the equator from the node Q at α0 + 90°) */
  orient(k) {
    const b = BODIES[k],
      ax = this.axes[k];
    const pb = b.pole || (b.parent && BODIES[b.parent].pole) || [0, 90],
      pole = eqDir(pb[0], pb[1]);
    const node = vnorm(eqDir(pb[0] + 90, 0)),
      q = vcross(pole, node); // the node lies in the ICRF equator, a quarter turn east of the pole's RA
    ax.pole = pole;
    ax.node = node;
    const W = b.spin ? (b.spin[0] + b.spin[1] * this.d) * DEG : 0;
    ax.prime = vadd(vmul(node, Math.cos(W)), vmul(q, Math.sin(W)));
    this.setQ(ax);
  },
  /* a moon's prime meridian looks at its planet (the Moon: at the Earth) */
  faceParent(k) {
    const b = BODIES[k],
      ax = this.axes[k],
      to = vnorm(vsub(this.pos[b.parent], this.pos[k])),
      p = ax.pole;
    ax.prime = vnorm(vsub(to, vmul(p, vdot(to, p))));
    this.setQ(ax);
  },
  /* the body's frame as a quaternion: local +Y = pole, local +X = prime meridian (a sphere's u = 0.5 there, see js/planets.js) */
  setQ(ax) {
    const y = ax.pole,
      x = ax.prime,
      z = vcross(x, y);
    _sm.makeBasis(_sx.set(x[0], x[1], x[2]), _sy.set(y[0], y[1], y[2]), _sz.set(z[0], z[1], z[2]));
    ax.q.setFromRotationMatrix(_sm);
  },
  /* the task force's place at a location on a date (any date: nothing is moved): its position (heliocentric km) and its
     local frame (up = away from the body, fwd = along the track, right = fwd × up). The orbit's phase is from the clock.
     c: the centre it goes round (a place of its own: itself, `free`) */
  orbit(loc, ms) {
    const L = LOCATIONS[loc] || LOCATIONS.earth;
    if (!L.body) return this.adrift(L, ms);
    const b = BODIES[L.body],
      ax = this.axes[L.body],
      c = this.posAt(L.body, ms);
    const r = L.r ? L.r * b.R : b.R + L.alt,
      Pd = TAU * Math.sqrt((r * r * r) / b.GM); // the period, s
    if (L.pole) {
      const up = vdot(ax.pole, c) > 0 ? vmul(ax.pole, -1) : ax.pole, // (the pole the Sun is on: c is from the Sun)
        fwd = ax.node;
      return { pos: vadd(c, vmul(up, r)), up, fwd, right: vcross(fwd, up), r, period: 1e9, body: L.body, c };
    } // above a body's pole, held there on the drive (a point of interest: Saturn's rings seen whole)
    let n, m; // two axes in the orbit's plane
    if (L.dawn) {
      const s = vnorm(vmul(c, -1)),
        pp = vnorm(vsub(ax.pole, vmul(s, vdot(ax.pole, s)))),
        a = L.dawn * DEG,
        nrm = vnorm(vadd(vmul(s, Math.cos(a)), vmul(pp, Math.sin(a))));
      n = vnorm(vcross(nrm, ax.pole));
      m = vcross(nrm, n);
    } else {
      const i = L.inc * DEG;
      n = ax.node;
      m = vadd(vmul(vcross(ax.pole, n), Math.cos(i)), vmul(ax.pole, Math.sin(i)));
    }
    const u = TAU * (((ms - J2000_MS) / 1000 / Pd) % 1);
    const up = vadd(vmul(n, Math.cos(u)), vmul(m, Math.sin(u))),
      fwd = vadd(vmul(n, -Math.sin(u)), vmul(m, Math.cos(u)));
    return { pos: vadd(c, vmul(up, r)), up, fwd, right: vcross(fwd, up), r, period: Pd, body: L.body, c };
  },
  /* a place round no body: on its own circle round the Sun, or a fixed angle ahead of a planet. Up is the ecliptic's north,
     fwd the way it goes round the Sun */
  adrift(L, ms) {
    if (L.fix) {
      const p = L.fix,
        q = L.q || [
          [1, 0, 0],
          [0, 1, 0],
          [0, 0, 1]
        ];
      return { pos: p, fwd: q[0], up: q[1], right: q[2], r: vlen(p), period: 1e9, body: 'sun', c: p, free: true };
    } // a point where the group stopped between places (js/nav.js halt): its own frame kept
    const at = t => {
      if (L.lead) {
        const j = this.posAt(L.lead, t),
          a = L.deg * DEG,
          c = Math.cos(a),
          s = Math.sin(a);
        return [j[0] * c + j[2] * s, j[1], -j[0] * s + j[2] * c];
      }
      const a = L.sun.a * AU,
        lam = L.sun.L0 * DEG + (Math.sqrt(BODIES.sun.GM / (a * a * a)) * (t - J2000_MS)) / 1000,
        i = (L.sun.inc || 0) * DEG;
      return [a * Math.cos(lam), a * Math.sin(lam) * Math.sin(i), -a * Math.sin(lam) * Math.cos(i)];
    };
    const p = at(ms),
      fwd = vnorm(vsub(at(ms + 3.6e6), p)),
      right = vnorm(vcross(fwd, [0, 1, 0])),
      up = vcross(right, fwd),
      r = vlen(p);
    return {
      pos: p,
      up,
      fwd,
      right,
      r,
      period: TAU * Math.sqrt((r * r * r) / BODIES.sun.GM),
      body: 'sun',
      c: p,
      free: true
    };
  },
  /* how much of the Sun is seen from p (0–1): the disc less what the location's body and its planet cover */
  sunSeen(p, keys) {
    const s = vsub(this.pos.sun, p),
      ds = vlen(s),
      a = Math.asin(BODIES.sun.R / ds);
    let k = 1;
    for (const key of keys) {
      const o = vsub(this.pos[key], p),
        d = vlen(o),
        R = BODIES[key].R;
      if (d <= R) return 0;
      const b = Math.asin(R / d),
        c = Math.acos(clamp(vdot(s, o) / (ds * d), -1, 1));
      k = Math.min(k, 1 - discOverlap(a, b, c) / (Math.PI * a * a));
    }
    return clamp(k, 0, 1);
  }
};
const _sm = new THREE.Matrix4(),
  _sx = new V3(),
  _sy = new V3(),
  _sz = new V3();
/* the area two discs of radii a, b with centres c apart have in common (small angles: flat geometry) */
function discOverlap(a, b, c) {
  if (c >= a + b) return 0;
  if (c <= Math.abs(a - b)) return Math.PI * Math.min(a, b) ** 2;
  const a2 = a * a,
    b2 = b * b;
  const ka = Math.acos(clamp((c * c + a2 - b2) / (2 * c * a), -1, 1)),
    kb = Math.acos(clamp((c * c + b2 - a2) / (2 * c * b), -1, 1));
  return a2 * ka + b2 * kb - 0.5 * Math.sqrt(Math.max(0, (-c + a + b) * (c + a - b) * (c - a + b) * (c + a + b)));
}
SOL.init();
