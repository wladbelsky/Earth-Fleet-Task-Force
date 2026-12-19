'use strict';
/* ===== How the bodies look: TSL materials for surfaces, clouds, atmospheres, rings, the Sun and the sky =====
   A body is a unit sphere in its own frame (local +Y the pole, +X the prime meridian — js/sol.js `setQ`), scaled by
   js/space.js. Surfaces are worked out per pixel from the direction in the body's frame (3D noise: no seams, sharp at
   any distance), unless a real map is given in assets/planets/maps.js (MAPS) — then it is sampled by the sphere's uv
   (u = 0.5 on the prime meridian, east towards local −Z: an equirectangular map with longitude 0 in the middle).
   Lighting is done in the shader, not by three's lights: SKY.sun is the direction to the Sun (world), SKY.expo the
   exposure. Colours are sRGB hex made linear (colour management is on); what a shader returns is linear light, and
   the pipeline's ACES and sRGB come after. Nothing here moves anything. */
const T_ = THREE.TSL;
const SKY = { sun: T_.uniform(new V3(1, 0, 0)), expo: T_.uniform(1), time: T_.uniform(0), cloudDetail: T_.uniform(0) };
const col3 = hex => {
  const c = new THREE.Color(hex);
  return T_.vec3(c.r, c.g, c.b);
};

/* ---- surfaces: an albedo node from the local direction p (unit), and how the body takes the light ----
   kind: 'airless' (Lommel–Seeliger: the flat full disc of the Moon), 'rock' (Lambert with a soft edge), 'gas'
   (Lambert with limb darkening). water: a node 0–1 where the surface is sea (a sun glint). glow: night-side light. */
function fbm(p, oct, lac, gain) {
  return T_.mx_fractal_noise_float(p, oct, lac || 2.0, gain || 0.5, 1.0);
}
function surface(key, p, q) {
  const { vec3, float, mix, smoothstep, abs, max, pow, sin, mx_noise_float, mx_worley_noise_float } = T_;
  const o = q === 'low' ? -1 : 0; // one octave less on low quality
  const lat = abs(p.y);
  const rocky = (c1, c2, c3, k, maria) => {
    // a cratered grey world: broad dark seas, speckle, bright fresh craters
    const big = fbm(p.mul(1.3), 4 + o),
      small = fbm(p.mul(9).add(3.1), 5 + o),
      cr = mx_worley_noise_float(p.mul(k));
    let c = mix(col3(c1), col3(c2), smoothstep(-0.25, 0.35, big.add(small.mul(0.25))));
    if (maria) c = mix(c, col3(c3), smoothstep(0.05, 0.3, fbm(p.mul(1.8).add(9.7), 3)).mul(maria));
    const rim = smoothstep(0.05, 0.0, cr).mul(0.25),
      floor_ = smoothstep(0.32, 0.12, cr).mul(-0.08);
    return c.mul(float(1).add(rim).add(floor_).add(small.mul(0.12)));
  };
  /* bands: a gas giant's zones and belts, latitude bent by turbulence; cols [zone, belt, dark], f the band frequency */
  const bands = (cols, f, warp, contrast) => {
    const w = fbm(p.mul(vec3(3, 9, 3)), 4 + o)
      .mul(warp)
      .add(fbm(p.mul(vec3(14, 30, 14)), 3 + o).mul(warp * 0.35));
    const y = p.y.add(w),
      b1 = sin(y.mul(f)).mul(0.5).add(0.5),
      b2 = sin(y.mul(f * 2.37).add(1.3))
        .mul(0.5)
        .add(0.5);
    let c = mix(col3(cols[0]), col3(cols[1]), smoothstep(0.35, 0.75, b1).mul(contrast));
    return mix(c, col3(cols[2]), smoothstep(0.7, 0.95, b2).mul(contrast * 0.6));
  };
  const spot = (lon, la, r, hex, k) => {
    // an oval storm at longitude / latitude (degrees), r its half-width (rad)
    const c = vec3(
      Math.cos(la * DEG) * Math.cos(lon * DEG),
      Math.sin(la * DEG),
      -Math.cos(la * DEG) * Math.sin(lon * DEG)
    );
    const d = p
      .sub(c)
      .mul(vec3(0.6, 1.25, 0.6))
      .length();
    return { k: smoothstep(r, r * 0.55, d).mul(k), c: col3(hex) };
  };
  switch (key) {
    case 'earth': {
      // a stand-in until real maps are given: oceans, continents, deserts, ice
      const h = fbm(p.mul(1.6), 6 + o).add(fbm(p.mul(5.2).add(7.3), 4 + o).mul(0.3));
      const land = smoothstep(0.03, 0.07, h),
        dry = smoothstep(0.2, 0.05, abs(lat.sub(0.36))).mul(smoothstep(-0.1, 0.4, fbm(p.mul(3).add(2), 3)));
      const ice = smoothstep(0.84, 0.9, lat.add(fbm(p.mul(7), 3).mul(0.04)));
      const sea = mix(col3(0x0a2350), col3(0x1d5a8a), smoothstep(-0.12, 0.05, h));
      let ground = mix(col3(0x2e5226), col3(0x6e6640), smoothstep(0.1, 0.35, h));
      ground = mix(ground, col3(0xb89a68), dry);
      const c = mix(mix(sea, ground, land), col3(0xe8eef4), ice);
      const lights = land
        .mul(float(1).sub(ice))
        .mul(pow(max(fbm(p.mul(38), 3 + o), 0).mul(2.2), 3))
        .mul(smoothstep(0.75, 0.4, lat));
      return {
        c,
        kind: 'rock',
        water: float(1).sub(land).mul(float(1).sub(ice)),
        glow: col3(0xffb060).mul(lights.mul(0.9))
      };
    }
    case 'moon':
      return { c: rocky(0x8f8b86, 0xb2aea8, 0x4e4c4a, 7, 0.85), kind: 'airless' };
    case 'mercury':
      return { c: rocky(0x7d7368, 0xa09486, 0x5f584f, 8, 0.35), kind: 'airless' };
    case 'venus':
      return { c: bands([0xe8d6aa, 0xd2b884, 0xb89a68], 5, 0.25, 0.35), kind: 'rock' }; // the cloud tops
    case 'mars': {
      const big = fbm(p.mul(1.5), 5 + o),
        dark = smoothstep(0.0, 0.25, fbm(p.mul(2.2).add(4.4), 4 + o));
      let c = mix(col3(0xb5653a), col3(0xd08a58), smoothstep(-0.3, 0.3, big));
      c = mix(c, col3(0x6a3a26), dark.mul(0.7));
      c = mix(c, col3(0xf0ece6), smoothstep(0.9, 0.95, lat.add(big.mul(0.03))));
      return { c: c.mul(mx_noise_float(p.mul(30)).mul(0.08).add(1)), kind: 'rock' };
    }
    case 'jupiter': {
      let c = bands([0xe0d2b4, 0xb88a62, 0x8a5e40], 14, 0.045, 0.75);
      const s = spot(-40, -22, 0.12, 0xc0603a, 0.9);
      c = mix(c, s.c, s.k);
      return { c: mix(c, col3(0x9a8a78), smoothstep(0.82, 0.97, lat)), kind: 'gas' };
    }
    case 'saturn':
      return {
        c: mix(bands([0xe6d4a4, 0xccae78, 0xae8c5a], 13, 0.014, 0.5), col3(0x8a9cb0), smoothstep(0.88, 0.98, p.y)),
        kind: 'gas'
      };
    case 'uranus':
      return { c: bands([0xa8dce0, 0x94ccd4, 0x84bcc6], 8, 0.02, 0.25), kind: 'gas' };
    case 'neptune': {
      let c = bands([0x4a78d8, 0x3a62c0, 0x2c4ea4], 9, 0.04, 0.6);
      const s = spot(60, -20, 0.1, 0x1c2c70, 0.8);
      c = mix(c, s.c, s.k);
      return { c, kind: 'gas' };
    }
    case 'io': {
      const v = mx_worley_noise_float(p.mul(9)),
        f = fbm(p.mul(3), 4 + o);
      let c = mix(col3(0xe6d27a), col3(0xd8a050), smoothstep(-0.2, 0.3, f));
      c = mix(c, col3(0x3a2a20), smoothstep(0.1, 0.03, v).mul(0.85));
      return { c: mix(c, col3(0xf4eec8), smoothstep(0.35, 0.6, fbm(p.mul(6).add(1), 3)).mul(0.5)), kind: 'airless' };
    }
    case 'europa': {
      const lines = smoothstep(0.06, 0.0, abs(fbm(p.mul(4), 4 + o))).add(
        smoothstep(0.04, 0.0, abs(fbm(p.mul(11).add(5), 3))).mul(0.6)
      );
      return {
        c: mix(
          mix(col3(0xe2dccf), col3(0xc8b8a0), smoothstep(-0.2, 0.4, fbm(p.mul(2), 3))),
          col3(0x8a5a3a),
          lines.clamp(0, 1).mul(0.6)
        ),
        kind: 'airless'
      };
    }
    case 'ganymede':
      return { c: rocky(0x6e665c, 0xa09888, 0x4a443e, 6, 0.6), kind: 'airless' };
    case 'callisto':
      return {
        c: rocky(0x4e463e, 0x6a6054, 0x2e2a26, 10, 0.3).add(
          smoothstep(0.03, 0.0, mx_worley_noise_float(p.mul(14))).mul(0.25)
        ),
        kind: 'airless'
      };
    case 'titan':
      return { c: bands([0xc88a3a, 0xb87a30, 0xa06a28], 4, 0.15, 0.3), kind: 'rock' };
    case 'enceladus':
      return { c: rocky(0xe8ecf0, 0xf6f8fa, 0xcfd8e0, 9, 0.2), kind: 'airless' };
    case 'rhea':
      return { c: rocky(0xb0aca6, 0xcac6c0, 0x8a8680, 9, 0.2), kind: 'airless' };
    case 'iapetus': {
      // two-faced: its leading side dark as soot
      const dark = smoothstep(0.1, -0.35, p.z.add(fbm(p.mul(3), 3).mul(0.2)));
      return { c: mix(rocky(0xc8c4bc, 0xdcd8d0, 0xa8a49c, 8, 0.2), col3(0x2e2620), dark), kind: 'airless' };
    }
    case 'triton':
      return {
        c: mix(
          rocky(0xd4c4bc, 0xe8dcd4, 0xb89c94, 8, 0.3),
          col3(0xe8b8a8),
          smoothstep(0.2, 0.6, p.y.negate()).mul(0.4)
        ),
        kind: 'airless'
      };
    case 'ceres':
      return {
        c: rocky(0x5e5a56, 0x76726c, 0x4a4744, 9, 0.2).add(
          smoothstep(0.02, 0.0, mx_worley_noise_float(p.mul(5))).mul(0.6)
        ),
        kind: 'airless'
      };
    case 'vesta':
      return { c: rocky(0x8a8278, 0xa49c90, 0x6a645c, 8, 0.3), kind: 'airless' };
    default:
      return { c: rocky(0x5a524a, 0x7a7066, 0x3e3934, 10, 0.2), kind: 'airless' }; // Phobos, Deimos
  }
}

/* a body's surface material. U: { C (centre, world), R (equatorial radius, world), pole (world) } uniforms from
   js/space.js; ring: the ring data (shadow of the rings on the planet) */
/* the city lights' colour by how bright they are (v, linear: SPACE.lights), fitted to the map's own: near by each light is itself — orange where
   faint, nearly white in a city's heart (far 0) —, from afar a point is a whole town, yellower the brighter (far 1: the map at a quarter of 8k
   and under) */
const LIGHTS = (v, far) => {
  const { float, vec3, mix } = T_,
    u2 = v.oneMinus().mul(v.oneMinus()),
    v4 = v.mul(v).mul(v).mul(v),
    g0 = v.mul(0.15).add(v4.mul(0.4)).add(0.43),
    b0 = u2.mul(u2).mul(u2).mul(0.05).add(v4.mul(v4).mul(v4).mul(v).mul(0.65)).add(0.1),
    g1 = v.max(1e-4).pow(float(0.33)).mul(0.54).add(0.43),
    b1 = g1.mul(1.05).sub(0.49).max(0.1);
  return vec3(v, v.mul(mix(g0, g1, far)), v.mul(mix(b0, b1, far)));
};
function bodyMaterial(key, U, ring) {
  const {
    Fn,
    vec3,
    vec4,
    float,
    normalize,
    dot,
    max,
    mix,
    smoothstep,
    pow,
    reflect,
    cameraPosition,
    positionWorld,
    normalWorld,
    positionLocal,
    texture,
    uv,
    length,
    mx_noise_float
  } = T_;
  const map = MAPS[key] || {},
    q = CFG.low ? 'low' : 'high';
  const m = new THREE.MeshBasicNodeMaterial();
  // the maps' texture nodes are made here, not in the shader's function (that runs only when the shader is built): SPACE.near swaps their textures
  const nodes = (map.nodes = map.nodes || {});
  /* the day map read a little askew too (the user, 2026-12-19: from a low orbit the ground was soap — a texel of the 8k map 5 km, some 15 px):
     about a texel each way, every few km, so a bilinear blur's straight soft slopes wind as a coast or a valley would */
  if (map.day) {
    const pd = positionLocal.normalize().mul(1300);
    nodes.day = texture(
      map.day,
      key === 'earth' // (the Earth only: the Moon's, Mars's and Mercury's 8k maps were saved at JPEG 0.72 — sharpened, their blocks show)
        ? uv().add(T_.vec2(mx_noise_float(pd.add(2.3)), mx_noise_float(pd.add(11.9))).mul(1.1 / 8192))
        : uv()
    );
  }
  if (map.night) {
    const pq = positionLocal.normalize(),
      skew = uv().add(T_.vec2(mx_noise_float(pq.mul(900)), mx_noise_float(pq.mul(900).add(17.3))).mul(1.2 / 4096));
    nodes.night = texture(
      map.night,
      CFG.low
        ? skew
        : skew.add(
            T_.vec2(mx_noise_float(pq.mul(5200).add(4.1)), mx_noise_float(pq.mul(5200).add(8.7))).mul(0.6 / 4096)
          )
    ); // (and a finer one: the edges ragged — the user, 2026-12-17, from a low orbit; not on low: stage 29)
  } /* the night map read a little askew by noise: a texel's straight edges do not show near by */
  m.colorNode = Fn(() => {
    const p = positionLocal.normalize(),
      N = normalize(normalWorld),
      L = SKY.sun,
      V = normalize(cameraPosition.sub(positionWorld));
    const ndl = dot(N, L),
      ndv = max(dot(N, V), 0.001);
    const S = surface(key, p, q);
    let alb = S.c;
    if (map.day) {
      // the real map; while the task force is here, fine noise over it (a map is some km a texel, the frame much finer)
      alb = nodes.day.rgb;
      // (on low one layer of it, not two: stage 29 — the Earth from a low orbit filling the screen was the heaviest frame on the UHD 770)
      const d = CFG.low
        ? fbm(p.mul(240), 3).mul(0.8)
        : fbm(p.mul(180), 3)
            .mul(0.6)
            .add(fbm(p.mul(900).add(3.7), 3).mul(0.4));
      if (S.kind === 'gas') alb = alb.mul(float(1).add(d.mul(0.05).mul(U.detail)));
      else {
        /* **sharper than the map near by** (the user, 2026-12-19: from a low orbit the ground was soap): on high, while a texel takes more
           than a pixel or so, the map's own brightness is sharpened (unsharp: less its four neighbours a texel off) — a ridge's, a valley's,
           a field's edge from the map itself, not a noise (a fine noise, 1–3 km, was tried: sandpaper, not ground); the brightness alone,
           so the JPEG's colour noise stays down; on land, hardly on the sea. With the day map read askew (above) its edges wind */
        const sea =
            key === 'earth' ? smoothstep(0.03, 0.1, alb.b.sub(alb.r)).mul(smoothstep(0.45, 0.25, alb.g)) : float(0),
          land = float(1).sub(sea.mul(0.8));
        if (!CFG.low && key === 'earth') {
          const w = T_.textureSize(nodes.day, 0).x.toFloat(),
            t = float(1).div(w),
            near = smoothstep(0.9, 0.3, length(T_.fwidth(p)).mul(w.div(TAU))).mul(U.detail), // (texels a pixel)
            at = nodes.day.uvNode,
            DT = ((map.taps = map.taps || {}).day = []), // (SPACE.put keeps their map with the node's)
            s = (x, y) => {
              const n = texture(nodes.day.value, at.add(T_.vec2(t.mul(x), t.mul(y * 2))));
              DT.push(n);
              return n.rgb;
            },
            blur = s(1, 0).add(s(-1, 0)).add(s(0, 1)).add(s(0, -1)).mul(0.25);
          alb = max(alb.add(dot(alb.sub(blur), T_.vec3(0.3, 0.59, 0.11)).mul(near.mul(land).mul(1.2))), 0);
        }
        alb = alb.mul(float(1).add(d.mul(0.22).mul(U.detail).mul(land)));
      }
    }
    let lit;
    if (S.kind === 'airless')
      lit = max(ndl, 0)
        .mul(2)
        .div(max(ndl, 0).add(ndv))
        .mul(smoothstep(-0.02, 0.06, ndl));
    else if (S.kind === 'gas')
      lit = max(ndl, 0)
        .mul(ndv.mul(0.35).add(0.65))
        .add(smoothstep(-0.08, 0.08, ndl).mul(0.03));
    else lit = smoothstep(-0.05, 0.25, ndl).mul(0.25).add(max(ndl, 0).mul(0.85));
    if (ring && ring.shadow) {
      // the rings' shadow (Saturn's; Uranus's are too faint to cast one): from this point towards the Sun, where the ray crosses the ring plane
      const X = positionWorld,
        P = U.pole,
        den = dot(L, P),
        t = dot(U.C.sub(X), P).div(den.abs().lessThan(1e-4).select(float(1e-4), den));
      const r = length(X.add(L.mul(t)).sub(U.C)).div(U.R),
        u = r.sub(ring.in).div(ring.out - ring.in);
      const dens = texture(ring.tex, T_.vec2(u.clamp(0, 1), 0.5)).a.mul(
        u.greaterThan(0).and(u.lessThan(1)).and(t.greaterThan(0)).select(1, 0)
      );
      lit = lit.mul(float(1).sub(dens.mul(0.8)));
    }
    let c = alb.mul(lit).mul(SKY.expo);
    const water = map.day ? smoothstep(0.03, 0.1, alb.b.sub(alb.r)).mul(smoothstep(0.45, 0.25, alb.g)) : S.water;
    if (water)
      c = c.add(
        vec3(1, 0.95, 0.85)
          .mul(
            pow(max(dot(reflect(L.negate(), N), V), 0), 40)
              .mul(water)
              .mul(0.7)
              .mul(smoothstep(0, 0.15, ndl))
          )
          .mul(SKY.expo)
      );
    const night = float(1).sub(smoothstep(-0.12, 0.06, ndl));
    /* **near by, a city is points of light, not a texel's soft square** (the user's screenshot, 2026-12-17, from high Earth orbit): the map's light gathered
       into small round points (a cellular noise), as bright on the whole as the map; they fade out where they would be under a pixel (far off: the map as it is) */
    if (map.night) {
      /* **from a low orbit the map's light is a density, not a glow** (the user, 2026-12-17: at 450 km the cities were heaps of squares — a
         texel is 5–10 km): each small cell has a light or not, the likelier the brighter the map there — a city's heart all lit, its edges
         thinning out to single lights — so a texel's square scatters into points */
      const q = p.mul(4200),
        fade = smoothstep(1.2, 0.4, length(T_.fwidth(q))).mul(U.detail),
        vv = nodes.night.r.mul(2.4).clamp(0, 1).sqrt(),
        dots = CFG.low ? cheapDots(q, vv) : fineDots(q, p, vv),
        grain = mix(float(1), dots, fade),
        // how much of the 8k map a pixel takes in: by the map's own size, or by the distance
        texel = float(8192).div(T_.textureSize(nodes.night, 0).x.toFloat()),
        seen = length(T_.fwidth(p)).mul(8192 / TAU),
        far = T_.log2(max(texel, seen).max(1)).mul(0.5).clamp(0, 1);
      c = c.add(LIGHTS(nodes.night.r, far).mul(night).mul(grain).mul(1.5));
    } else if (S.glow) c = c.add(S.glow.mul(night));
    const A = ATMOS[key];
    if (A)
      c = mix(
        c,
        col3(A.col).mul(SKY.expo),
        pow(float(1).sub(ndv), 4)
          .mul(A.haze)
          .mul(smoothstep(-0.2, 0.3, ndl))
      ); // haze towards the limb, on the day side
    return vec4(c, 1);
  })();
  return m;
}

/* the city lights near by as points (bodyMaterial): a cellular noise's round points, lit by a field of noise as the map's light is dense */
function fineDots(q, p, vv) {
  const { smoothstep, float, mx_noise_float } = T_,
    h = mx_noise_float(q.mul(0.43).add(3.3)).mul(0.55).add(0.5),
    has = smoothstep(h.sub(0.06), h.add(0.06), vv);
  return smoothstep(0.42, 0.1, T_.mx_worley_noise_float(q))
    .mul(mx_noise_float(p.mul(700).add(9.1)).mul(0.4).add(0.8))
    .mul(has)
    .mul(float(2.6).div(vv.max(0.2)));
}
/* the same on low (stage 29): one point in each cell, anywhere inside it (no grid shows), lit or not by the cell's own chance — two cell
   noises for the worley's 27 cells and two noises; smaller and brighter, as bright on the whole */
function cheapDots(q, vv) {
  const { smoothstep, float, floor, fract, vec3, length } = T_,
    j = T_.mx_cell_noise_float(floor(q)),
    off = T_.mx_cell_noise_vec3(floor(q).add(7.31)).sub(0.5).mul(0.32),
    r = length(fract(q).sub(0.5).sub(off));
  return smoothstep(0.32, 0.08, r)
    .mul(fract(j.mul(91.7)).mul(0.8).add(1.6))
    .mul(smoothstep(j.sub(0.06), j.add(0.06), vv))
    .mul(float(2.6).div(vv.max(0.2)));
}

/* Clouds: a shell just over the surface (Earth only) */
/* **From a low orbit the map is no longer clouds** (the user's screenshot, 2026-12-19, at 400 km: squares): a texel of the 8k map is 5 km,
   some 15 pixels there, and its JPEG's blocks of 8 show. Near by (`near`: while the group is at this body and a texel takes more than a
   pixel or so) the map is read as how much cloud there is — four taps a texel apart round a point moved by a noise (no grid, no blocks) —
   and the clouds themselves are made of a fine noise over it, 10 km down to a few hundred metres: torn edges, thin where the map is thin,
   a little relief on the tops. From afar it is the map as it was */
function cloudMaterial(key) {
  const {
    Fn,
    vec2,
    vec4,
    float,
    normalize,
    dot,
    max,
    mix,
    length,
    smoothstep,
    positionLocal,
    normalWorld,
    texture,
    uv,
    vec3
  } = T_;
  const map = MAPS[key] || {},
    o = CFG.low ? -1 : 0;
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
  if (map.clouds) {
    const N = (map.nodes = map.nodes || {});
    N.clouds = texture(map.clouds, uv());
    (map.taps = map.taps || {}).clouds = []; // (filled below: SPACE.put sets their map with the node's)
  }
  m.colorNode = Fn(() => {
    const p = positionLocal.normalize(),
      ndl = dot(normalize(normalWorld), SKY.sun);
    let a,
      shade = float(1);
    if (map.clouds) {
      const C = map.nodes.clouds,
        T = map.taps.clouds,
        tap = u => {
          const n = texture(C.value, u);
          T.push(n);
          return n.r;
        },
        w = T_.textureSize(C, 0).x.toFloat(),
        seen = length(T_.fwidth(p)).mul(w.div(TAU)), // texels a pixel
        near = smoothstep(0.9, 0.3, seen).mul(SKY.cloudDetail),
        broad = fbm(p.mul(260), 3), // (some 25 km: read once, by the map from afar and by the clouds near by)
        far = C.r.mul(broad.mul(0.35).mul(SKY.cloudDetail).add(1)).clamp(0, 1),
        px = float(1).div(w), // a texel across in u (in v two of these: the map is 2:1)
        q = p.mul(640),
        at = uv().add(vec2(T_.mx_noise_float(q), T_.mx_noise_float(q.add(17.3))).mul(px.mul(1.4))),
        k = px.mul(0.75),
        c = tap(at.add(vec2(k, k)))
          .add(tap(at.add(vec2(k.negate(), k))))
          .add(tap(at.add(vec2(k, k.negate()))))
          .add(tap(at.sub(vec2(k, k))))
          .mul(0.25),
        d = broad.mul(0.55).add(fbm(q.mul(1.3), 4 + o, 2.2, 0.5).mul(0.45)),
        edge = c.mul(float(1).sub(c)).mul(4), // (most at a cloud's edge, none in the clear or deep inside)
        torn = max(smoothstep(0.06, 0.85, c.add(d.mul(edge).mul(0.7))), c.mul(0.45)); // (the thin haze kept, soft)
      a = mix(far, torn, near);
      shade = float(1).add(
        d
          .mul(0.22)
          .mul(near)
          .mul(smoothstep(0.2, 0.8, c))
      ); // (the tops: lit and shaded a little)
    } else
      a = smoothstep(
        0.18,
        0.55,
        fbm(p.mul(vec3(2.6, 4.2, 2.6)).add(5), 6 + o).add(fbm(p.mul(13), 3 + o).mul(0.18))
      ).mul(0.9);
    const lit = smoothstep(-0.08, 0.2, ndl).mul(0.25).add(max(ndl, 0).mul(0.85));
    return vec4(vec3(1, 1, 1).mul(lit).mul(shade).mul(SKY.expo), a.mul(float(0.92)));
  })();
  return m;
}

/* Atmospheres: col the scattered light, sun the colour at the terminator, H the scale height (in the body's radii),
   k the strength, haze how much it veils the limb of the surface beneath */
const ATMOS = {
  earth: { col: 0x5a9cff, sun: 0xff8a50, H: 0.0035, k: 1.6, haze: 0.35 },
  venus: { col: 0xf0d8a8, sun: 0xff9a50, H: 0.006, k: 1.5, haze: 0.35 },
  mars: { col: 0xd8a080, sun: 0x6aa0ff, H: 0.004, k: 0.9, haze: 0.25 },
  titan: { col: 0xd8a050, sun: 0xb07030, H: 0.03, k: 2.4, haze: 0.8 }
};
/* the glow of the air seen through a shell round the body: the optical depth along the view ray, from its closest
   approach to the centre (above the surface: exp(−h/H)), the colour from the Sun's height there */
function atmosMaterial(key, U) {
  const A = ATMOS[key],
    { Fn, vec4, float, normalize, dot, max, mix, smoothstep, pow, exp, sqrt, cameraPosition, positionWorld } = T_;
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  m.colorNode = Fn(() => {
    const O = cameraPosition,
      D = normalize(positionWorld.sub(O)),
      oc = U.C.sub(O),
      tca = dot(oc, D);
    const p2 = max(dot(oc, oc).sub(tca.mul(tca)), 0),
      p = sqrt(p2),
      Rp = U.R,
      above = p.greaterThan(Rp);
    const h = p.sub(Rp).div(Rp).max(0),
      odUp = exp(h.div(A.H).negate()).mul(A.k);
    const tHit = tca.sub(sqrt(max(Rp.mul(Rp).sub(p2), 0))),
      Xs = O.add(D.mul(tHit)),
      mu = max(dot(normalize(Xs.sub(U.C)), D.negate()), 0);
    const odDown = float(0.03)
      .add(pow(float(1).sub(mu), 4).mul(0.97))
      .mul(A.k); // meets odUp at the limb (mu = 0): no seam
    const X = above.select(O.add(D.mul(tca)), Xs),
      nX = normalize(X.sub(U.C)),
      sl = dot(nX, SKY.sun);
    const od = above.select(odUp, odDown);
    /* the sunset's colour only in a thin band at the limb, where the light has come the long way through the air; over the
       ground the air's glow dies out towards the terminator (it flooded the whole twilight side orange) */
    const tint = mix(col3(A.sun), col3(A.col), smoothstep(-0.04, 0.16, sl));
    const fwd = float(1).add(pow(max(dot(D, SKY.sun), 0), 10).mul(2.5));
    const lit = above.select(smoothstep(-0.2, 0.08, sl), smoothstep(0.0, 0.3, sl));
    const c = tint
      .mul(float(1).sub(exp(od.negate())))
      .mul(lit)
      .mul(fwd)
      .mul(SKY.expo);
    return vec4(c, 1);
  })();
  return m;
}

/* Rings: a 1-D texture across them (rgb the colour, a the density), in the planet's radii [in, out] */
const RING_PROFILES = {
  saturn(r) {
    // r in km: D, C, B (dense), the Cassini division, A with the Encke gap, the thin F ring
    const n = Math.sin(r * 0.0021) * 0.5 + Math.sin(r * 0.0137 + 1) * 0.35 + Math.sin(r * 0.031) * 0.15; // ringlets no finer than a texel or two (finer ones shimmer)
    let d = 0,
      c = [0.82, 0.74, 0.6];
    if (r < 74500) d = 0.03;
    else if (r < 92000) {
      d = 0.12 + 0.08 * n;
      c = [0.62, 0.58, 0.52];
    } else if (r < 117580) {
      d = 0.72 + 0.22 * n;
      c = [0.9, 0.82, 0.68];
    } else if (r < 122170) {
      d = 0.05 + 0.03 * n;
      c = [0.5, 0.48, 0.45];
    } else if (r < 136775) {
      d = Math.abs(r - 133589) < 170 ? 0.03 : 0.5 + 0.12 * n;
      c = [0.8, 0.74, 0.64];
    } else if (Math.abs(r - 140180) < 120) d = 0.4;
    return [c[0], c[1], c[2], clamp(d, 0, 1)];
  },
  uranus(r) {
    // a few narrow dark rings, the ε ring the widest
    const rings = [
      [41837, 30],
      [42234, 30],
      [42571, 30],
      [44718, 40],
      [45661, 40],
      [47176, 40],
      [47627, 40],
      [48300, 50],
      [51149, 90]
    ]; // drawn wider than they are (2–3 texels): narrower ones break up into dashes
    let d = 0;
    for (const [c, w] of rings) d = Math.max(d, Math.exp(-(((r - c) / w) ** 2)));
    return [0.35, 0.36, 0.38, d * 0.3];
  }
};
/* map: a real strip across the rings (Saturn's: it runs from 69 600 to 141 300 km — fitted to the B ring's edges, the Cassini division and the Encke gap) */
const RING_MAP = { saturn: [69600, 141300] };
function ringData(key, map) {
  if (map && RING_MAP[key]) {
    map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
    return { tex: map, in: RING_MAP[key][0] / BODIES[key].R, out: RING_MAP[key][1] / BODIES[key].R, shadow: true };
  }
  const b = BODIES[key],
    [r0, r1] = b.rings,
    N = 2048,
    data = new Uint8Array(N * 4);
  for (let i = 0; i < N; i++) {
    const v = RING_PROFILES[key](r0 + ((r1 - r0) * (i + 0.5)) / N);
    for (let k = 0; k < 4; k++) data[i * 4 + k] = Math.round(clamp(v[k], 0, 1) * 255);
  }
  const tex = new THREE.DataTexture(data, N, 1, THREE.RGBAFormat);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true; // mipmapped: far off, the ringlets blend instead of shimmering
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return { tex, in: r0 / b.R, out: r1 / b.R, shadow: key === 'saturn' };
}
function ringMaterial(ring, U) {
  const {
    Fn,
    vec4,
    vec2,
    float,
    normalize,
    dot,
    max,
    smoothstep,
    sqrt,
    cameraPosition,
    positionWorld,
    positionLocal,
    texture,
    length
  } = T_;
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
  m.colorNode = Fn(() => {
    const r = length(positionLocal.xy),
      u = r.sub(ring.in).div(ring.out - ring.in),
      s = texture(ring.tex, vec2(u, 0.5));
    const X = positionWorld,
      L = SKY.sun,
      P = U.pole,
      V = normalize(cameraPosition.sub(X));
    const lit = dot(P, L).mul(dot(P, V)).greaterThan(0).select(float(1), float(1).sub(s.a).mul(0.6).add(0.12)); // its unlit face: light through the gaps
    const xc = X.sub(U.C),
      b = dot(xc, L),
      disc = b.mul(b).sub(dot(xc, xc).sub(U.R.mul(U.R)));
    const shadow = b.lessThan(0).select(float(1).sub(smoothstep(0, U.R.mul(U.R).mul(0.02), disc).mul(0.95)), float(1)); // the planet's shadow across them
    const tilt = sqrt(dot(P, L).abs()).mul(0.6).add(0.4);
    return vec4(s.rgb.mul(lit).mul(shadow).mul(tilt).mul(SKY.expo), s.a);
  })();
  return m;
}

/* The Sun: a disc bright enough to bloom, darker towards its limb */
function sunMaterial() {
  const { Fn, vec4, vec3, normalize, dot, max, pow, cameraPosition, positionWorld, normalWorld } = T_;
  const m = new THREE.MeshBasicNodeMaterial();
  m.colorNode = Fn(() => {
    const mu = max(dot(normalize(normalWorld), normalize(cameraPosition.sub(positionWorld))), 0);
    return vec4(vec3(1.0, 0.93, 0.8).mul(pow(mu, 0.45).mul(0.6).add(0.4)).mul(14), 1);
  })();
  return m;
}

/* ---- the sky: stars and the Milky Way, drawn first, behind everything (depth off) ---- */
/* the galaxy's frame in the world: its north pole and its centre (J2000 equatorial) */
const GAL = { ngp: eqDir(192.85948, 27.12825), gc: eqDir(266.4051, -28.93617) };
/* A few thousand stars as tiny quads on a sphere round the camera: more of them along the galactic plane, colours by
   temperature, a seeded stream (the same sky every start) */
function buildStars(n, R) {
  const rnd = seeded(20260921),
    pos = new Float32Array(n * 12),
    colr = new Float32Array(n * 12),
    uvs = new Float32Array(n * 8),
    idx = new Uint32Array(n * 6);
  const ngp = new V3(...GAL.ngp),
    gc = new V3(...GAL.gc),
    gy = new V3().crossVectors(ngp, gc),
    d = new V3(),
    t1 = new V3(),
    t2 = new V3(),
    up = new V3();
  const temps = [
    [0.65, 0.75, 1.0],
    [0.85, 0.9, 1.0],
    [1.0, 1.0, 1.0],
    [1.0, 0.95, 0.82],
    [1.0, 0.84, 0.62],
    [1.0, 0.7, 0.48]
  ];
  for (let i = 0; i < n; i++) {
    let b, l; // galactic latitude: half the stars crowd the plane
    if (rnd() < 0.45) b = (rnd() + rnd() + rnd() - 1.5) * 0.25;
    else b = Math.asin(rnd() * 2 - 1);
    l = rnd() * TAU;
    d.copy(gc)
      .multiplyScalar(Math.cos(b) * Math.cos(l))
      .addScaledVector(gy, Math.cos(b) * Math.sin(l))
      .addScaledVector(ngp, Math.sin(b))
      .normalize();
    const mag = Math.pow(rnd(), 6); // most stars faint, a few bright
    const s = R * (0.0008 + 0.0017 * mag),
      I = 0.12 + 2.6 * mag,
      tc = temps[Math.min(5, Math.floor(rnd() * rnd() * 6 + (rnd() < 0.5 ? 2 : 0)))];
    up.set(0, 1, 0);
    if (Math.abs(d.y) > 0.9) up.set(1, 0, 0);
    t1.crossVectors(d, up).normalize().multiplyScalar(s);
    t2.crossVectors(d, t1).normalize().multiplyScalar(s);
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1]
    ].forEach(([a, c], k) => {
      const j = (i * 4 + k) * 3;
      pos[j] = d.x * R + t1.x * a + t2.x * c;
      pos[j + 1] = d.y * R + t1.y * a + t2.y * c;
      pos[j + 2] = d.z * R + t1.z * a + t2.z * c;
      colr[j] = tc[0] * I;
      colr[j + 1] = tc[1] * I;
      colr[j + 2] = tc[2] * I;
      uvs[(i * 4 + k) * 2] = a;
      uvs[(i * 4 + k) * 2 + 1] = c;
    });
    idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(colr, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  const { Fn, vec4, uv, exp, dot, vertexColor } = T_;
  const m = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide
  }); // depth-tested: a body in front hides them
  m.colorNode = Fn(() => {
    const q = uv();
    return vec4(
      vertexColor()
        .rgb.mul(exp(dot(q, q).mul(-3.2)))
        .mul(SKY.stars),
      1
    );
  })();
  const mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = -19;
  return mesh;
}
SKY.starMap = T_.uniform(3.5); // the real sky's map is dark: lifted
SKY.stars = T_.uniform(0.4); // linear light: the sRGB curve at the end lifts faint things a good deal
/* The Milky Way: a soft band along the galactic plane, a bulge towards the centre, dark lanes — worked out once on the
   CPU into an equirectangular texture in galactic coordinates (cheap to draw: one lookup a pixel) */
function milkyWay(W, H) {
  const rnd = seeded(7),
    G = 64,
    grid = new Float32Array(G * G);
  for (let i = 0; i < grid.length; i++) grid[i] = rnd();
  const vn = (x, y) => {
    // periodic value noise
    const xi = Math.floor(x),
      yi = Math.floor(y),
      fx = x - xi,
      fy = y - yi,
      sx = fx * fx * (3 - 2 * fx),
      sy = fy * fy * (3 - 2 * fy);
    const g = (a, b) => grid[(((b % G) + G) % G) * G + (((a % G) + G) % G)];
    return lerp(lerp(g(xi, yi), g(xi + 1, yi), sx), lerp(g(xi, yi + 1), g(xi + 1, yi + 1), sx), sy);
  };
  const fb = (x, y, o) => {
    let s = 0,
      a = 0.5,
      f = 1;
    for (let i = 0; i < o; i++) {
      s += a * vn(x * f, y * f);
      a *= 0.5;
      f *= 2;
    }
    return s;
  };
  const data = new Uint8Array(W * H * 4);
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const l = (i / W - 0.5) * TAU,
        b = (j / H - 0.5) * Math.PI,
        lc = Math.abs(l);
      const nx = (i / W) * 16,
        ny = (j / H) * 8;
      const band = Math.exp(-((b / (0.11 + 0.05 * fb(nx, ny, 3))) ** 2)) * (0.35 + 0.65 * fb(nx * 2, ny * 2, 4));
      const bulge = Math.exp(-((lc * lc) / 0.18 + (b * b) / 0.035)) * 1.2;
      const dust =
        Math.exp(-((b / 0.03) ** 2)) * smoothstep(0.35, 0.65, fb(nx * 3 + 11, ny * 3, 4)) * (0.6 + 0.4 * Math.exp(-lc));
      const v = Math.max(0, (band * (0.5 + 0.5 * Math.cos(l * 0.5) ** 2) + bulge) * (1 - 0.85 * dust));
      const k = (j * W + i) * 4,
        warm = Math.exp(-lc * 1.4);
      data[k] = Math.min(255, v * (150 + 60 * warm));
      data[k + 1] = Math.min(255, v * (145 + 35 * warm));
      data[k + 2] = Math.min(255, v * (160 - 20 * warm));
      data[k + 3] = 255;
    }
  const tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
function buildMilkyWay(R) {
  const real = MAPS.sky && MAPS.sky.stars,
    tex = real || milkyWay(1024, 512),
    { Fn, vec4, vec2, normalize, dot, atan, asin, positionWorld, cameraPosition, texture, uniform } = T_;
  const ngp = uniform(new V3(...GAL.ngp)),
    gc = uniform(new V3(...GAL.gc)),
    gy = uniform(new V3().crossVectors(new V3(...GAL.ngp), new V3(...GAL.gc)));
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false });
  m.colorNode = Fn(() => {
    const d = normalize(positionWorld.sub(cameraPosition)),
      l = atan(dot(d, gy), dot(d, gc)),
      b = asin(dot(d, ngp).clamp(-1, 1));
    // the real sky's picture has its longitude growing to the left and its south at the top (found by the Magellanic Clouds)
    if (real) return vec4(texture(tex, vec2(l.div(-TAU).add(0.5), b.div(-Math.PI).add(0.5))).rgb.mul(SKY.starMap), 1);
    return vec4(
      texture(tex, vec2(l.div(TAU).add(0.5), b.div(Math.PI).add(0.5)))
        .rgb.mul(0.9)
        .mul(SKY.stars),
      1
    );
  })();
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(R, 32, 16), m);
  mesh.frustumCulled = false;
  mesh.renderOrder = -20;
  return mesh;
}
