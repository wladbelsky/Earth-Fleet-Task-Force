'use strict';
/* ===== The far scene: the Sun, the planets and moons, the sky — 1 unit = 1 km =====
   Drawn by its own camera (SPACE.cam) in its own pass under the near scene (js/main.js, PIPE). The task force sits at
   the origin: every body is placed relative to it (Float64 in js/sol.js, then float here). Distances past SQUEEZE_K are
   squeezed (a logarithm) and each body is shrunk by the same factor, so its size in the sky and the order of things
   along a line of sight stay right while everything fits between the near and far planes. A planet too small to
   show a disc gets a dot of its own (`dot`), so Jupiter from the Earth is a bright star. */
const SQUEEZE_K = 2e6,
  FAR_PLANE = 3e7,
  SKY_R = 2.4e7; // the sky's sphere lies past the farthest squeezed body (~1.8e7) and inside the far plane
const squeeze = d => (d < SQUEEZE_K ? d : SQUEEZE_K * (1 + Math.log(d / SQUEEZE_K)));
const MAPS = {}; // loaded textures by body (MAP_FILES in assets/planets/maps.js)
/* how bright a planet's dot is: its albedo × size (from the Sun and from us it is worked out in update) */
const DOTS = {
  mercury: 0.14,
  venus: 0.75,
  earth: 0.37,
  mars: 0.25,
  jupiter: 0.54,
  saturn: 0.5,
  uranus: 0.5,
  neptune: 0.45,
  moon: 0.12,
  ceres: 0.09,
  vesta: 0.42
};
/* the colour of a body's light thrown back on the task force (planetshine), roughly its mean albedo */
const SHINE = {
  earth: 0x5c7ea8,
  moon: 0x7a7670,
  venus: 0xd8c49a,
  mercury: 0x857a6e,
  mars: 0xa86a48,
  ceres: 0x5a5652,
  jupiter: 0xb8a080,
  europa: 0xc8c0b0,
  saturn: 0xc8b488,
  titan: 0xa87838,
  uranus: 0x90c8d0,
  neptune: 0x4a70c8
};

/* what a packed map's script calls: its bytes become a picture of the page's own (a blob), handed to who asked for it */
const MAP_WAIT = {};
function MAPDATA(file, mime, b64) {
  const w = MAP_WAIT[file];
  if (!w) return;
  w.got = true;
  const done = (fn, v) => {
    delete MAP_WAIT[file];
    fn(v);
  };
  try {
    const bin = atob(b64),
      n = bin.length,
      u8 = new Uint8Array(n);
    for (let i = 0; i < n; i++) u8[i] = bin.charCodeAt(i);
    const blob = new Blob([u8], { type: mime });
    /* a bitmap of the page's own, let go once it is on the card (`loadMap`): an <img>'s unpacked copy stayed with the browser, on the card too
       (measured 2026-12-16: 120 MB of video memory over the Earth). The right way up here: a bitmap is not turned over on its way to the card */
    if (window.createImageBitmap)
      createImageBitmap(blob, {
        imageOrientation: 'flipY',
        premultiplyAlpha: 'none',
        colorSpaceConversion: 'none'
      }).then(
        bm => done(w.res, bm),
        () => done(w.rej, new Error('not a picture'))
      );
    else
      pictureOf(
        blob,
        img => done(w.res, img),
        () => done(w.rej, new Error('not a picture'))
      );
  } catch (e) {
    done(w.rej, e);
  }
}
/* where there are no bitmaps: an <img> */
function pictureOf(blob, ok, bad) {
  const url = URL.createObjectURL(blob),
    img = new Image();
  img.onload = () => {
    URL.revokeObjectURL(url);
    ok(img);
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    bad();
  };
  img.src = url;
}
const SPACE = {
  scene: null,
  cam: null,
  bodies: {},
  sunGlare: null,
  loc: null,
  body: null,
  orbit: null,
  seen: 1,
  expo: 1,
  rho: 0,
  dAU: 1,
  nearKm: 1, // body: the one the group is at (or nearest to on a transfer): fine sphere, fine maps, detail
  /* A packed map's picture. The maps are script files (assets/planets/<name>.js = MAPDATA(name, mime, base64), made by
     tools/pack_maps): **a page opened from a file — as Wallpaper Engine opens a wallpaper, it has no web server — may not
     put an image file into a texture** (a cross-origin read to a browser: checked with tools/filecheck), but it may load
     a script, and a picture made inside the page from the script's data is the page's own. */
  image(file) {
    /* asked for again while it loads: a copy of the bitmap of her own — the first asker lets hers go once it is on the card, or the night's
       after reading it in strips (the review, 2026-12-17: the second read a closed bitmap) */
    if (this.pending[file]) return this.pending[file].then(img => (img.close ? createImageBitmap(img) : img));
    this.pending[file] = new Promise((res, rej) => {
      MAP_WAIT[file] = { res, rej };
      const s = document.createElement('script');
      s.src = 'assets/planets/' + file + '.js?v=' + MAP_V;
      s.onerror = () => {
        delete MAP_WAIT[file];
        s.remove();
        rej(new Error('no such file'));
      };
      s.onload = () => {
        s.remove();
        if (MAP_WAIT[file] && !MAP_WAIT[file].got) {
          delete MAP_WAIT[file];
          rej(new Error('not a packed map'));
        }
      };
      document.head.appendChild(s);
    }).finally(() => {
      delete this.pending[file];
    });
    return this.pending[file];
  },
  /* One map as a texture (null if it cannot be had: the body is then drawn procedurally, or keeps its far map) */
  loadMap(file, kind) {
    return this.image(file).then(
      async img => {
        const bm = !!img.close; // (a bitmap: already turned over, let go when used)
        const t = kind === 'night' ? await this.lights(img) : new THREE.Texture(img);
        if (bm && kind === 'night') img.close();
        t.needsUpdate = true;
        if (bm && kind !== 'night') t.flipY = false;
        // on the card: what it was made from is let go, its size alone kept
        t.onUpdate = () => {
          t.onUpdate = null;
          const s = t.image;
          t.image = { width: s.width, height: s.height };
          t.mipmaps = [];
          if (s.close) s.close();
        };
        t.colorSpace = kind === 'clouds' || kind === 'night' ? THREE.NoColorSpace : THREE.SRGBColorSpace;
        // the clouds are a grey map: one channel of it on the card, a quarter of the memory (8k: 43 MB, not 171)
        if (kind === 'clouds') t.format = THREE.RedFormat;
        t.anisotropy = CFG.low ? 4 : 16;
        t.wrapS = THREE.RepeatWrapping;
        t.userData.file = file;
        if (kind === 'stars') {
          t.generateMipmaps = false;
          t.minFilter = THREE.LinearFilter;
        } // the sky is always seen at one scale
        return t;
      },
      e => {
        console.warn('map not loaded: ' + file + ' (' + (e && e.message) + ')');
        return null;
      }
    );
  },
  /* **The city lights in one channel** (2026-12-16: 8k in 86 MB of the card's, not 171): how bright, linear, in half floats; their colour goes
     with the brightness and is put back in the shader (`LIGHTS`, js/planets.js). The map's red is taken (the night's dark blue has next to
     none), less the little of it the dark has. The smaller copies are made here from the linear light: averaged as the picture has it (by
     the card, in sRGB) a town seen from afar would have half its light. In strips, the page let breathe between two */
  async lights(img) {
    const W = img.width,
      H = img.height,
      N = Math.log2(W) + 1,
      lin = new Float32Array(256),
      half = THREE.DataUtils.toHalfFloat,
      lv = [];
    for (let i = 0; i < 256; i++) {
      const s = i / 255;
      lin[i] = Math.max(0, (s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)) - 0.004);
    }
    const hl = Uint16Array.from(lin, half);
    for (let k = 0; k < N; k++) {
      const w = Math.max(1, W >> k),
        h = Math.max(1, H >> k);
      lv.push({ data: new Uint16Array(w * h), width: w, height: h });
    }
    const S = 64, // rows a strip: levels 0–6 are made strip by strip, the rest from the sixth
      c = document.createElement('canvas');
    c.width = W;
    c.height = S;
    const g = c.getContext('2d', { willReadFrequently: true });
    let top = new Float32Array((W >> 6) * (H >> 6));
    const down = (a, w, h) => {
      const w2 = Math.max(1, w >> 1),
        h2 = Math.max(1, h >> 1),
        o = new Float32Array(w2 * h2);
      for (let y = 0; y < h2; y++)
        for (let x = 0; x < w2; x++) {
          const i = Math.min(2 * y, h - 1) * w,
            j = Math.min(2 * y + 1, h - 1) * w,
            x1 = Math.min(2 * x + 1, w - 1);
          o[y * w2 + x] = (a[i + 2 * x] + a[i + x1] + a[j + 2 * x] + a[j + x1]) / 4;
        }
      return o;
    };
    for (let y = 0; y < H; y += S) {
      // (an <img> has not been turned over: the strip is read from its other end, upside down)
      if (img.close) g.drawImage(img, 0, -y);
      else {
        g.setTransform(1, 0, 0, -1, 0, S);
        g.drawImage(img, 0, y + S - H);
      }
      const p = g.getImageData(0, 0, W, S).data;
      let a = new Float32Array(W * S);
      const d0 = lv[0].data,
        at = y * W;
      for (let i = 0; i < a.length; i++) {
        const r = p[i * 4];
        a[i] = lin[r];
        d0[at + i] = hl[r];
      }
      for (let k = 1, w = W, h = S; k <= 6; k++) {
        a = down(a, w, h);
        w >>= 1;
        h >>= 1;
        const d = lv[k].data,
          o = (y >> k) * w;
        for (let i = 0; i < a.length; i++) if (a[i]) d[o + i] = half(a[i]);
      }
      top.set(a, (y >> 6) * (W >> 6));
      await new Promise(r => setTimeout(r));
    }
    for (let k = 7; k < N; k++) {
      const p = lv[k - 1];
      top = down(top, p.width, p.height);
      for (let i = 0; i < top.length; i++) lv[k].data[i] = half(top[i]);
    }
    const t = new THREE.DataTexture(lv[0].data, W, H, THREE.RedFormat, THREE.HalfFloatType);
    t.mipmaps = lv;
    t.generateMipmaps = false;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    return t;
  },
  pending: {},
  files: {},
  nearOf: null,
  nearJob: 0,
  /* the maps named in MAP_FILES that are always there, loaded before anything is built. CFG.maps: 'full' | 'far' (no
     near maps: the tests) | 'off' (none: everything procedural) */
  loadMaps() {
    const jobs = [],
      pre = CFG.low ? 'low' : 'high';
    if (CFG.maps !== 'off')
      for (const k in MAP_FILES)
        for (const kind in MAP_FILES[k]) {
          const f = MAP_FILES[k][kind],
            far = typeof f === 'string' ? f : f.far || f[pre] || f.high || f.low,
            near = typeof f === 'string' || !f.far ? far : f[pre] || far;
          (this.files[k] = this.files[k] || {})[kind] = { far, near };
          jobs.push(
            this.loadMap(far, kind).then(t => {
              if (t) (MAPS[k] = MAPS[k] || {})[kind] = t;
            })
          );
        }
    return Promise.all(jobs);
  },
  /* the finer maps of the body the task force is at: loaded, put into the materials' texture nodes (MAPS[k].nodes), and
     those of the body left behind let go (its far maps back). Resolves when they are in. */
  near(body) {
    if (CFG.maps !== 'full') return Promise.resolve();
    const job = ++this.nearJob,
      old = this.nearOf,
      jobs = [];
    if (old && old !== body) this.swapBack(old);
    this.nearOf = body;
    for (const kind in this.files[body] || {}) {
      const F = this.files[body][kind],
        M = MAPS[body];
      if (F.near === F.far || !M || !M[kind]) continue;
      jobs.push(
        this.loadMap(F.near, kind).then(t => {
          if (!t) return;
          if (job !== this.nearJob || !M.nodes || !M.nodes[kind]) {
            t.dispose();
            return;
          } // gone elsewhere meanwhile
          (M.fine = M.fine || {})[kind] = t;
          this.put(M, kind, t);
        })
      );
    }
    return Promise.all(jobs);
  },
  swapBack(body) {
    const M = MAPS[body];
    if (!M || !M.fine) return;
    for (const kind in M.fine) {
      if (M.nodes && M.nodes[kind]) this.put(M, kind, M[kind]);
      M.fine[kind].dispose();
    }
    M.fine = null;
  },
  /* a map into its texture node, and into the other taps of it a material reads (M.taps: the clouds' four, js/planets.js cloudMaterial) */
  put(M, kind, t) {
    M.nodes[kind].value = t;
    for (const n of (M.taps && M.taps[kind]) || []) n.value = t;
  },
  build() {
    this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 1, FAR_PLANE);
    this.scene.add(buildMilkyWay(SKY_R * 1.1), buildStars(CFG.stars, SKY_R));
    for (const k of BODY_KEYS) this.bodies[k] = this.makeBody(k);
    const gm = new THREE.SpriteMaterial({
      map: TEX.glare,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      color: new THREE.Color(0.7, 0.64, 0.52)
    });
    this.sunGlare = new THREE.Sprite(gm);
    this.sunGlare.renderOrder = 5;
    this.scene.add(this.sunGlare);
  },
  /* one body: a group scaled to its radius (×squeeze) holding the surface, and its clouds, air and rings */
  makeBody(k) {
    const b = BODIES[k],
      g = new THREE.Group(),
      U = { C: T_.uniform(new V3()), R: T_.uniform(1), pole: T_.uniform(new V3(0, 1, 0)) };
    const o = { key: k, group: g, U, R: b.R, surf: null, clouds: null, dot: null };
    U.detail = T_.uniform(0); // 1 while the task force is at this body: fine detail over its map
    if (k === 'sun') {
      o.surf = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), sunMaterial());
      g.add(o.surf);
      this.scene.add(g);
      return o;
    }
    const ring = b.rings ? ringData(k, MAPS[k] && MAPS[k].ring) : null;
    o.surf = new THREE.Mesh(this.sphere(k, false), bodyMaterial(k, U, ring));
    o.surf.scale.y = 1 - (b.flat || 0);
    g.add(o.surf);
    if (k === 'earth') {
      o.clouds = new THREE.Mesh(this.sphere(k, false), cloudMaterial(k));
      o.clouds.scale.set(1.006, 1.006 * (1 - b.flat), 1.006);
      o.clouds.renderOrder = 1;
      g.add(o.clouds);
    }
    if (ATMOS[k]) {
      const s = 1 + 7 * ATMOS[k].H,
        a = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 48), atmosMaterial(k, U));
      a.scale.setScalar(s);
      a.renderOrder = 2;
      g.add(a);
      o.atm = a;
    }
    if (ring) {
      const r = new THREE.Mesh(new THREE.RingGeometry(ring.in, ring.out, 256, 2), ringMaterial(ring, U));
      r.rotation.x = -Math.PI / 2;
      r.renderOrder = 3;
      g.add(r);
      o.rings = r;
    }
    if (DOTS[k]) {
      const m = new THREE.SpriteMaterial({
        map: TEX.glow,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true,
        color: new THREE.Color(SHINE[k] || 0xffffff).multiplyScalar(3)
      }); // linear light: bright enough to read as a star
      o.dot = new THREE.Sprite(m);
      o.dot.renderOrder = 4;
      this.scene.add(o.dot);
    }
    this.scene.add(g);
    return o;
  },
  /* the location's body gets a fine sphere (its limb fills the screen), the others a coarse one */
  sphere(k, fine) {
    if (!fine)
      return BODIES[k].moon || k === 'moon' ? new THREE.SphereGeometry(1, 64, 32) : new THREE.SphereGeometry(1, 96, 48);
    return CFG.low ? new THREE.SphereGeometry(1, 256, 128) : new THREE.SphereGeometry(1, 384, 192);
  },
  /* the body the task force is at takes the fine sphere and the fine maps (on a transfer: the one it leaves, then from the flip the one it goes to) */
  setBody(k) {
    if (k === this.body) return Promise.resolve();
    const swap = (k, fine) => {
      const o = this.bodies[k];
      if (!o || !o.surf || k === 'sun') return;
      const old = o.surf.geometry;
      o.surf.geometry = this.sphere(k, fine);
      old.dispose();
      if (o.clouds) {
        const c = o.clouds.geometry;
        o.clouds.geometry = this.sphere(k, fine);
        c.dispose();
      }
    };
    if (this.body) swap(this.body, false);
    this.body = k;
    swap(k, true);
    for (const b of BODY_KEYS) this.bodies[b].U.detail.value = b === k ? 1 : 0;
    return this.near(k);
  },
  setLocation(loc) {
    if (!LOCATIONS[loc]) loc = 'earth';
    this.loc = loc;
    return this.setBody(LOCATIONS[loc].body || 'sun');
  },
  /* the date ms: where everything is, seen from the task force at `at` (js/nav.js NAV.at: its place and frame) */
  update(ms, at) {
    SOL.update(ms);
    const ob = (this.orbit = at),
      me = ob.pos;
    if (ob.body !== this.body) this.setBody(ob.body);
    const toSun = vsub(SOL.pos.sun, me),
      dSun = vlen(toSun);
    SKY.sun.value.set(toSun[0] / dSun, toSun[1] / dSun, toSun[2] / dSun);
    this.dAU = dSun / AU;
    this.expo = Math.pow(1 / this.dAU, 0.18); // a camera's exposure: far from the Sun it opens up, but not all the way (Neptune is still dim)
    SKY.expo.value = this.expo; // (until stage 3 this stood at the end of the comment above and was never done: the planets were not dimmed, only the ships)
    const body = BODIES[ob.body];
    this.rho = Math.asin(Math.min(1, body.R / ob.r));
    this.seen = ob.body === 'sun' ? 1 : SOL.sunSeen(me, body.parent ? [ob.body, body.parent] : [ob.body]);
    let near = Infinity;
    const pxA = (this.cam.fov * DEG) / innerHeight; // the angle a pixel covers
    for (const k of BODY_KEYS) {
      const o = this.bodies[k],
        rel = vsub(SOL.pos[k], me),
        d = vlen(rel),
        s = squeeze(d) / d,
        R = o.R * s;
      o.group.position.set(rel[0] * s, rel[1] * s, rel[2] * s);
      o.group.scale.setScalar(R);
      o.group.quaternion.copy(SOL.axes[k].q);
      o.U.C.value.copy(o.group.position);
      o.U.R.value = R;
      const pl = SOL.axes[k].pole;
      o.U.pole.value.set(pl[0], pl[1], pl[2]);
      near = Math.min(near, (d - o.R * 1.02) * s);
      o.ang = Math.asin(Math.min(1, o.R / d)); // its angular radius
      if (o.clouds) {
        o.clouds.rotation.y = ((ms / 1000 / 86400) * 0.15) % TAU;
        SKY.cloudDetail.value = o.U.detail.value;
      } // the weather drifts a little against the ground
      if (o.dot) {
        // brightness ~ albedo × (R/dSun)² × (R/d)²-ish, squashed to a range a screen can show; only while the disc is under ~2 px
        const sun = vlen(vsub(SOL.pos[k], SOL.pos.sun)) / AU,
          phase = 0.5 + 0.5 * vdot(vnorm(vsub(SOL.pos.sun, SOL.pos[k])), vnorm(vmul(rel, -1)));
        const flux = (DOTS[k] * (o.R / 6371) ** 2 * phase) / (sun * sun * (d / AU) ** 2),
          I = clamp(0.35 + 0.17 * Math.log10(flux + 1e-9) + 0.5, 0, 1.6);
        const px = o.ang / pxA,
          show = px < 2.5 && I > 0.05;
        o.dot.visible = show;
        if (show) {
          const dd = squeeze(d) * 0.999;
          o.dot.position.set((rel[0] / d) * dd, (rel[1] / d) * dd, (rel[2] / d) * dd);
          o.dot.scale.setScalar(dd * pxA * (3 + 3 * I));
          o.dot.material.opacity = I * smoothstep(2.5, 1.2, px);
        }
      }
    }
    // the near plane just short of the closest surface; the Sun's glare by how much of it is seen
    this.nearKm = clamp(near * 0.5, 0.05, 1e4);
    const sp = this.bodies.sun.group.position,
      ds = sp.length();
    this.sunGlare.position.copy(sp).multiplyScalar(0.995);
    this.sunGlare.scale.setScalar(ds * Math.tan((6 + 10 / this.dAU) * DEG));
    this.sunGlare.material.opacity = this.seen;
    this.sunGlare.visible = this.seen > 0.001;
  },
  /* a direction (world, unit) to a body, and its angular radius */
  dirTo(k, out) {
    const r = vsub(SOL.pos[k], this.orbit.pos),
      d = vlen(r);
    return out.set(r[0] / d, r[1] / d, r[2] / d);
  }
};
