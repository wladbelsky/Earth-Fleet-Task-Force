'use strict';
/* ===== The fight, seen =====
   For the eye, as js/work.js is: the game (js/sim.js) wears a base down by the hour and spends the munitions; this shows
   a fight going on while it does. **No sound; nothing is hidden by smoke; every shot is a thing that flies.**
   When (`kindAt`): `strike` — the group lies off a raiders' rock that still stands (and has munitions): the base and
   the group trade fire, the raiders' skiffs come out; `raid` — a rich claim: the skiffs try the group; `drill` — a
   live-fire drill is held here: targets are put out and shot down. `?scene=battle|drill` without the game.
   What is seen:
   - **the turrets train and fire** (js/ships.js: a ship's `tick` takes `aimS` for the small mounts and `aimL` for the
     rest; a turret that cannot bear does not turn to it): point-defence guns throw streams of tracers at what comes
     in, cannon and the great turrets fire shells at the base or a skiff;
   - **the ships with a railgun in the hull turn their bows to the target** (`sh.aim`, js/fleet.js) and fire when they
     bear: a streak across the whole field, a flash where it lands;
   - **missiles** from both sides, steering all the way: ours at the base (some are shot down short of it), the
     base's at our ships — the point defence meets them a few hundred metres out; now and then one gets through;
   - **the skiffs** (js/work.js: the raiders' prowlers) make passes and fire; one that has been under our guns long
     enough is knocked out — her drive dies, she tumbles away dark — and after a while another comes;
   - when the base is done for (the game's `hp` at nothing), a last run of hits and the fight is over.
   **With music** (js/audio.js: `AUD.armed`): the great guns fire on the kick, in turn; the railguns on every eighth; missiles on the
   mid beats; the point defence in bursts on the high ones; flashes swell with the kick. **Music and no enemy**: the group holds a
   live-fire drill on the beat for as long as it plays, the place's own work going on beside it. In silence: its own pace.
   **An ambush** (`kindAt` on a flight: the game's `ambushT`): three skiffs that fly with the group under its burn, the guns free, no bow is turned (the ships hold the
   burn). **The Covenant** shoots back where its zone was breached once too often: its place fights as a base does, its guardships for skiffs. **A friend**: the
   Consortium's cutter beside the group at a rich claim. **Damage shows** (`dmg`).
   Shots are instances of one mesh (`bolts`: a rod along its flight, coloured per instance), flashes a pool of glow
   sprites; both exist from the start (no shader later). */
const BATTLE = {
  on: false,
  kind: null,
  force: null,
  toughK: 1, // how much tougher the enemy's ships are by the odds (`update`)
  CAP: 900,
  bolts: null,
  shots: [],
  miss: [],
  flashes: [],
  fi: 0,
  targets: [],
  hulk: null, // a drill's hulk for the great guns (`hulkOut`)
  clk: {},
  aimP: new V3(),
  aimT: 0,
  fired: 0,
  launched: 0,
  shotDown: 0,
  hitsOnUs: 0,
  kills: 0,
  over: 0,
  COL: {
    tracer: [3.2, 1.5, 0.5],
    foe: [3.2, 0.6, 0.3],
    shell: [2.6, 2.2, 1.6],
    slug: [2.2, 3.0, 4.6],
    ours: [2.4, 3.0, 4.2],
    theirs: [4.2, 1.6, 0.7],
    sim: [3.2, 2.7, 0.7] // (stage 26: an exercise's simulated rounds, the other group's)
  },
  /* a beat (js/audio.js): kept until this frame's fire is decided. low: the great guns and the railguns; mid: missiles; high (and mid): a burst from the point defence */
  b: { low: 0, mid: 0, high: 0 },
  lowN: 0,
  midN: 0,
  music: false,
  round: 0,
  rest: 20,
  onBeat(band, k) {
    this.b[band] = k;
    if (band === 'low') this.lowN++;
    else if (band === 'mid') this.midN++;
  },
  init() {
    AUD.listeners.push((band, k) => this.onBeat(band, k));
    /* **a shot is a spindle** (the user's screenshot, 2026-12-17: from afar tracers and a blast's fragments were square, flat-ended columns): pointed at both
       ends, thickest near the head; the trails and the vents (`trails`) stay rods — spindles end to end would read as beads */
    const g = new THREE.LatheGeometry(
      [
        [0, 0],
        [0.16, 0.1],
        [0.42, 0.6],
        [0.5, 0.84],
        [0.3, 0.96],
        [0, 1]
      ].map(([r, y]) => new THREE.Vector2(r, y)),
      6
    );
    g.rotateZ(-Math.PI / 2);
    const gc = new THREE.CylinderGeometry(0.5, 0.5, 1, 6, 1, true);
    gc.rotateZ(-Math.PI / 2);
    gc.translate(0.5, 0, 0);
    const m = glowBlend(new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }));
    {
      const T = THREE.TSL,
        k = T.mix(T.float(0.1), T.float(1.9), T.pow(T.uv().y, T.float(1.6)));
      m.colorNode = T.vec4(T.vec3(k), T.float(1));
    } /* × the instance's colour; bright at the head, dying along the tail (the user, 2026-12-16: "just lines") */
    /* **a missile has a body** (the user, 2026-12-16: "just a beam"): 6.4 m, a nose, four fins, a band of her side's colour — the hull's material, so
       the Sun lights it; ours and theirs one instanced mesh each. The glow behind her is her exhaust */
    const body = (band, hullc) => {
      HULL.open(13);
      HULL.lathe(
        [
          [-3.2, 0.3],
          [2.0, 0.3],
          [2.7, 0.22],
          [3.2, 0.02]
        ],
        10,
        hullc,
        HK.paint
      );
      HULL.cyl(-3.25, -3.2, 0.24, 0.3, 10, FLEET_PAL.dark, HK.dark, 0, 1);
      HULL.cyl(0.9, 1.4, 0.305, 0.305, 10, band, HK.mark, 0, 0);
      for (let k = 0; k < 4; k++)
        HULL.at(HULL.m4(0, 0, 0, (k * Math.PI) / 2, 0, 0), () => HULL.box(-2.6, 0.55, 0, 1.1, 0.5, 0.05, hullc));
      return HULL.mesh(this.bodyMat).geometry;
    };
    this.bodyMat = hullMaterial(hullUniforms());
    this.bodies = [body(0x2a6fd6, 0xd8dde3), body(0xc23a22, 0x3a3d42)].map(geo => {
      const im = new THREE.InstancedMesh(geo, this.bodyMat, 20);
      im.count = 0;
      im.frustumCulled = false;
      im.castShadow = false;
      im.name = 'missiles';
      LOCAL.add(im);
      return im;
    });
    /* stage 16: mines and wreckage on a station's approaches (`sweep`): two instanced meshes in the missiles' material, made now (no shader is made later) */
    const mine = () => {
        HULL.open(17);
        HULL.lathe(
          [
            [-1.7, 0.05],
            [-1.3, 1.1],
            [-0.5, 1.65],
            [0.5, 1.65],
            [1.3, 1.1],
            [1.7, 0.05]
          ],
          12,
          0x4c463e,
          HK.paint
        );
        for (const [rx, ry, rz] of [
          [0, 0, 0],
          [0, 0, Math.PI / 2],
          [0, Math.PI / 2, 0]
        ])
          HULL.at(HULL.m4(0, 0, 0, rx, ry, rz), () => {
            HULL.cyl(-2.5, -1.5, 0.12, 0.2, 6, 0x8a8172, HK.metal);
            HULL.cyl(1.5, 2.5, 0.2, 0.12, 6, 0x8a8172, HK.metal);
          });
        HULL.cyl(-0.2, 0.2, 1.72, 1.72, 12, 0xb0402a, HK.mark, 0, 0);
        return HULL.mesh(this.bodyMat).geometry;
      },
      junk = () => {
        HULL.open(19);
        HULL.box(0, 0, 0, 6, 0.4, 3.2, 0x8f9298, HK.paint);
        HULL.at(HULL.m4(1.2, 0.8, 0.3, 0.5, 0.3, 0.9), () => HULL.box(0, 0, 0, 3.5, 0.3, 2.2, 0x6c7178, HK.paint));
        HULL.at(HULL.m4(-1.6, -0.5, -0.4, -0.4, 0.8, 0.2), () =>
          HULL.cyl(-1.8, 1.8, 0.45, 0.45, 8, 0x55595f, HK.metal)
        );
        return HULL.mesh(this.bodyMat).geometry;
      };
    this.mines = [mine(), junk()].map(geo => {
      const im = new THREE.InstancedMesh(geo, this.bodyMat, 16);
      im.count = 0;
      im.frustumCulled = false;
      im.name = 'mines';
      LOCAL.add(im);
      return im;
    });
    const b = (this.bolts = new THREE.InstancedMesh(g, m, this.CAP));
    b.setColorAt(0, _bc.setRGB(1, 1, 1));
    b.count = 0;
    b.frustumCulled = false;
    b.renderOrder = 11;
    b.name = 'bolts';
    LOCAL.add(b);
    const tr = (this.trails = new THREE.InstancedMesh(gc, m, 700));
    tr.setColorAt(0, _bc.setRGB(1, 1, 1));
    tr.count = 0;
    tr.frustumCulled = false;
    tr.renderOrder = 11;
    tr.name = 'trails';
    LOCAL.add(tr);
    /* **fireballs** (the user, 2026-12-17: the flashes looked flat): a sprite whose own shader is a ball of fire — a white-hot middle, tongues
       and a torn edge out of turbulent noise, swelling and cooling from white through orange to red as it goes (`age` 0 → 1); no smoke hangs
       (vacuum). 24 of them: one program, each its own material only for its age and seed — all made now, at the start, and drawn once under
       the splash (`fireWarm`) */
    {
      const { uniform, uv, vec3, float, length, smoothstep, mix, clamp, mx_fractal_noise_float } = THREE.TSL;
      this.fires = [];
      for (let i = 0; i < 24; i++) {
        const age = uniform(0),
          seed = uniform(Math.random() * 60),
          heat = uniform(1),
          m = glowBlend(new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false })),
          q = uv().mul(2).sub(1),
          r = length(q),
          n = mx_fractal_noise_float(vec3(q.mul(2.3), seed.add(age.mul(1.8))), 3, 2.1, 0.55, 1),
          edge = float(0.6).add(age.mul(0.32)).mul(n.mul(0.38).add(1)),
          body = float(1).sub(smoothstep(edge.mul(0.5), edge, r)),
          live = age.oneMinus(),
          t = clamp(float(1).sub(r.div(edge)).mul(live.mul(1.25)).add(n.mul(0.28)).add(live.mul(0.3)), 0, 1),
          col = mix(
            mix(vec3(0.7, 0.1, 0.02), vec3(3.4, 1.45, 0.32), smoothstep(0.12, 0.5, t)),
            vec3(6.2, 5.3, 4.1),
            smoothstep(0.58, 0.92, t)
          );
        m.colorNode = col.mul(heat);
        m.opacityNode = body.mul(live.pow(0.8));
        const sp = new THREE.Sprite(m);
        sp.visible = true;
        sp.scale.setScalar(0.001);
        sp.renderOrder = 12;
        sp.frustumCulled = false;
        LOCAL.add(sp);
        this.fires.push({ s: sp, age, seed, heat, t: 0, life: 1, size: 1, v: null });
      }
      this.fi2 = 0;
      this.fireWarm = 3;
    }
    for (let i = 0; i < 80; i++) {
      const s = new THREE.Sprite(
        glowBlend(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffffff, depthWrite: false, transparent: true }))
      );
      s.visible = false;
      s.renderOrder = 12;
      LOCAL.add(s);
      this.flashes.push({ s, t: 0, life: 0, size: 0 });
    }
    /* the vents' puffs (the user, 2026-12-18: four rods in a line read as a dashed line): soft white glows of the flashes' kind, a pool of
       their own so a vent never takes a fight's flashes; made here with the rest (no new program) */
    this.puffs = [];
    this.pi = 0;
    for (let i = 0; i < 56; i++) {
      const s = new THREE.Sprite(
        glowBlend(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffffff, depthWrite: false, transparent: true }))
      );
      s.visible = false;
      s.renderOrder = 12;
      LOCAL.add(s);
      this.puffs.push({ s, v: new V3(), t: 0, life: 1, size: 1 });
    }
  },
  /* a puff of gas from a vent: at p, drifting by v, size m across at its widest */
  puff(p, v, size, life, I) {
    const f = this.puffs[(this.pi = (this.pi + 1) % this.puffs.length)];
    f.s.position.copy(p);
    f.v.copy(v);
    f.size = size;
    f.t = f.life = life;
    f.I = I;
    f.s.material.color.setRGB(1.5 * I, 1.6 * I, 1.8 * I);
    f.s.visible = true;
  },
  /* **a pool's next one: a spent one, else the one nearest its end** (the user, 2026-12-18: under many hits a blast was gone at the next —
     taken in turn, the guns' own flashes took the fireballs of hits still burning) */
  slot(pool, k) {
    const n = pool.length;
    let best = null;
    for (let j = 1; j <= n; j++) {
      const f = pool[((this[k] || 0) + j) % n];
      if (f.t <= 0) {
        this[k] = ((this[k] || 0) + j) % n;
        return f;
      }
      if (!best || f.t < best.t) best = f;
    }
    return best;
  },
  // v: m/s it drifts as it burns (a base's fireball, billow by billow)
  flash(p, size, col, life, v) {
    const f = this.slot(this.flashes, 'fi');
    f.v = v || null;
    f.s.position.copy(p);
    f.size = size;
    f.life = f.t = life || 0.35;
    f.s.material.color.setRGB(col[0], col[1], col[2]);
    f.s.visible = true;
  },
  /* **the light of a flash on the hulls** (the user, 2026-12-17): a gun fired and a blast are lights for a moment — not lights in the scene
     (every program would change with their number) but a light each hull's material has of its own (`U.blast*`, js/hull.js): each frame
     every ship near one takes the strongest of them on her. **That is WebGL 2's way; on WebGPU they are real lights** (`GLOW`: the user,
     2026-12-26), on everything the Sun lights: stations, rocks, wreckage, missiles */
  lights: [],
  light(p, col, I, R, life) {
    const L = this.lights,
      cap = GLOW.on ? GLOW.CAP : 24;
    if (L.length >= cap) {
      // the weakest goes (a base's end burns for seconds: a burst of small guns must not put it out)
      const w = l => (l.I * l.R * l.t) / l.life;
      let k = 0;
      for (let i = 1; i < L.length; i++) if (w(L[i]) < w(L[k])) k = i;
      L.splice(k, 1);
    }
    L.push({ p: p.clone(), col, I, R, t: life, life });
  },
  lightHulls(dt) {
    this.lights = this.lights.filter(l => (l.t -= dt) > 0);
    if (GLOW.on) return GLOW.update(this.lights);
    const hulls = FLEET.ships.map(sh => sh.S);
    if (typeof WORK !== 'undefined') for (const c of WORK.guests) if (!c.gone && c.S && c.S.U) hulls.push(c.S);
    for (const S of hulls) {
      const g = S.group,
        U = S.U;
      if (!U || !U.blastP) continue;
      let best = null,
        bv = 0;
      for (const l of this.lights) {
        const d = l.p.distanceTo(g.position) - S.R * 0.5,
          v = (l.I * (l.t / l.life)) / (1 + Math.max(0, d) ** 2 / (l.R * l.R));
        if (v > bv) {
          bv = v;
          best = l;
        }
      }
      if (!best || bv < 0.02) {
        U.blast.value = 0;
        continue;
      }
      U.blast.value = best.I * (best.t / best.life);
      U.blastR.value = best.R;
      U.blastC.value.setRGB(best.col[0], best.col[1], best.col[2]);
      U.blastP.value.copy(best.p).sub(g.position).applyQuaternion(_blq.copy(g.quaternion).invert());
    }
  },
  /* **a great gun's flash** (the user, 2026-12-17: "a more real flash"): in vacuum no smoke and no ball of fire that hangs — a white-hot core at
     the muzzle for a blink, the propellant's gas thrown forward in a glowing tongue that swells and is gone in a fraction of a second, burning
     grains flying out in a narrow cone. dir: the way she fires */
  /* size: the gun's (the user, 2026-12-17: a destroyer's small guns flashed as a battleship's) — a great mount by its own scale, an M one a
     quarter; dimmer the nearer the camera (the user: by the guns it was too bright) */
  gunFlash(p, dir, L, glow, size) {
    const R = (a, b) => a + Math.random() * (b - a),
      k = size || (L ? 1 : 0.26),
      near = typeof _bcam !== 'undefined' ? clamp(p.distanceTo(_bcam) / (150 * k), 0.45, 1) : 1,
      dim = c => c.map(v => v * near),
      at = d => p.clone().addScaledVector(dir, d * k);
    this.light(at(4), [1, 0.78, 0.5], 3 * k * near, 70 * k, 0.16);
    this.flash(p, 22 * k * glow, dim([7, 6.4, 5.4]), 0.06);
    this.fireball(at(6), 34 * k * glow, 0.2, dir.clone().multiplyScalar(90 * k), 1.2 * near);
    for (const [d, sz, life, c] of [
      [12, 26, 0.16, [3.8, 2.0, 0.75]],
      [22, 21, 0.22, [2.6, 1.25, 0.45]],
      [34, 15, 0.3, [1.5, 0.65, 0.22]]
    ])
      this.flash(at(d), sz * k * glow, dim(c), life, dir.clone().multiplyScalar(R(90, 150) * k));
    for (let i = 0; i < (L ? 9 : 4); i++) {
      const v = dir
        .clone()
        .add(new V3(R(-1, 1), R(-1, 1), R(-1, 1)).multiplyScalar(0.22))
        .normalize();
      this.shot(p, v, R(260, 520), R(20, 60) * k + 10, 2.4, 0.18, [4.5, 2.4, 0.8], null);
    }
  },
  /* **a missile's blast** (the user, 2026-12-17): a white-hot core, an orange ball swelling and gone in a second (no air to hold it), and its fragments
     flying out glowing; size in metres */
  /* a fireball (`fires`): at p, size m across at its largest, for life s, drifting by v */
  fireball(p, size, life, v, heat) {
    const f = this.fires && this.slot(this.fires, 'fi2');
    if (!f) return;
    f.s.position.copy(p);
    f.size = size;
    f.t = f.life = life;
    f.v = v || null;
    f.seed.value = Math.random() * 60;
    f.heat.value = heat || 1;
    f.age.value = 0;
    f.s.scale.setScalar(size * 0.5);
    f.s.visible = true;
  },
  boom(p, size, col, n) {
    const R = (a, b) => a + Math.random() * (b - a);
    this.light(p, [1, 0.62, 0.32], Math.min(4, size / 30), size * 1.8, 0.4);
    this.flash(p, size * 0.35, [7, 6.2, 5.2], 0.08);
    this.fireball(p, size * 1.35, 0.7);
    if (size > 60)
      for (let k = 0; k < 2; k++)
        this.fireball(
          p.clone().add(new V3(R(-1, 1), R(-1, 1), R(-1, 1)).multiplyScalar(size * 0.3)),
          size * R(0.6, 0.9),
          R(0.5, 0.8),
          new V3(R(-1, 1), R(-1, 1), R(-1, 1)).multiplyScalar(size * 0.4)
        ); // (a great one: billows of its own)
    // (no soft ball of light hanging after it any more — the user, 2026-12-17: "funny balls"; the fireball and the fragments are the blast)
    for (let k = 0; k < (n || 12) && this.shots.length < 380; k++) {
      const v = _bb
        .set(R(-1, 1), R(-1, 1), R(-1, 1))
        .normalize()
        .multiplyScalar((R(40, 170) * size) / 150);
      const life = R(0.6, 1.6);
      this.shots.push({
        p: p.clone(),
        v: v.clone(),
        life,
        life0: life,
        len: (R(2, 5) * size) / 150,
        w: 0.25,
        col: k % 3 ? [3.2, 1.5, 0.5] : [4, 3.4, 2.6],
        hit: null,
        frag: true
      });
    }
  } /* (fragments: thin, dying as they fly) */,
  shot(p, dir, speed, dist, len, w, col, hit) {
    if (this.shots.length > 380) return;
    this.shots.push({
      p: p.clone(),
      p0: p.clone(),
      v: dir.clone().multiplyScalar(speed),
      life: dist / speed,
      len,
      w,
      col,
      hit
    });
    this.fired++;
  },
  /* a missile: steers at tgt (a thing with .p, or a point) all the way. side 0 ours, 1 theirs; ship: whom theirs is for */
  missile(p, v, tgt, side, ship) {
    if (this.miss.length > 18) return null;
    const m = {
      p0: p.clone(),
      cold: false,
      p: p.clone(),
      v: v.clone(),
      tgt,
      side,
      ship,
      hp: 0.5 + Math.random() * 1.3,
      under: 0,
      doom: side === 0 ? Math.random() < 0.3 : Math.random() < 0.94,
      t: 0,
      sim: this.kind === 'exercise' // (stage 26: a simulated round — it marks where it would have struck, nothing more)
    };
    /* **lured off by decoys** (stage 25): an electronic-warfare ship of ours puts out a decoy; some of theirs go for it and burst there */
    if (side === 1) {
      const ew = FLEET.ships.filter(s => s.key === 'ewar' && !(s.dmg > 70));
      if (ew.length && Math.random() < Math.min(0.6, 1.6 * (SIM.on && SIM.S ? SIM.ew() : 0.15 * ew.length))) {
        const e = ew[Math.floor(Math.random() * ew.length)],
          R = (a, b) => a + Math.random() * (b - a),
          d = {
            p: e.slot.clone(),
            v: new V3(R(-1, 1), R(-0.5, 0.5), R(-1, 1)).normalize(),
            t: 0,
            k: 0
          };
        d.p.addScaledVector(d.v, e.S.R * 0.6 + R(120, 220));
        d.v.multiplyScalar(R(30, 50)); // (off her side and drifting away: what goes for it bursts clear of the hulls; the point defense leaves it be)
        (this.decoys || (this.decoys = [])).push(d);
        this.flash(d.p, 12, [5, 4.6, 3.6], 0.25);
        m.lure = d;
        m.doom = false;
        this.note('decoy', { wait: 0.3 });
      }
    }
    this.miss.push(m);
    this.launched++;
    if (side) this.note('inbound', { wait: 0.4 });
    return m;
  },
  /* what kind of fight is on where the group is (null: none) */
  /* the game's mission of a type at this place (stage 16), and how many of its foes or mines are left (99: no game, the scene alone) */
  CLEARS: ['defend', 'hvwar', 'breach', 'cstrike'], // (plan item 19, part three: the factions' fights counted as a station's defense is)
  job(type) {
    const ts = type === 'defend' ? this.CLEARS : [type];
    return typeof SIM !== 'undefined' && SIM.on && SIM.S
      ? SIM.S.jobs.find(m => ts.includes(m.type) && m.to === NAV.loc) || null
      : null;
  },
  /* whose the enemy is here (plan item 19, part three): a faction at war at its own place, the one a mission of the command's is against,
     else the raiders; `?faction=` for a scene without the game */
  faction() {
    if (!(typeof SIM !== 'undefined' && SIM.on && SIM.S)) return this.forceFaction || 'raiders';
    const o = SIM.owner(NAV.loc);
    if (o && SIM.hostile(NAV.loc)) return o;
    const m = SIM.S.jobs.find(
      j => j.to === NAV.loc && SIM.FIGHT[j.type] && (SIM.TYPES[j.type].war || SIM.TYPES[j.type].against)
    );
    return m ? SIM.TYPES[m.type].war || SIM.TYPES[m.type].against : 'raiders';
  },
  left(type) {
    const m = this.job(type);
    return m ? Math.max(0, Math.ceil(m.need - m.got - 1e-6)) : 99;
  },
  /* a mine or a piece of wreckage on the approaches: between the group and the station, drifting and turning */
  mineAt(it) {
    const R = (a, b) => a + Math.random() * (b - a),
      c = it
        ? it.p.clone().multiplyScalar(R(0.3, 0.6))
        : new V3(R(-1, 1), R(-0.3, 0.3), R(-1, 1)).normalize().multiplyScalar(FLEET.R + 900),
      p = c.add(new V3(R(-1, 1), R(-0.4, 0.4), R(-1, 1)).multiplyScalar(R(150, 700)));
    if (p.length() < FLEET.R + 250) p.setLength(FLEET.R + 250);
    return {
      p,
      v: new V3(R(-1, 1), R(-1, 1), R(-1, 1)).multiplyScalar(1.2),
      hp: this.job('sweep') ? 1e9 : R(3, 7),
      under: 0,
      mine: Math.random() < 0.6 ? 0 : 1,
      ax: new V3(R(-1, 1), R(-1, 1), R(-1, 1)).normalize(),
      w: R(0.1, 0.5)
    };
  },
  END: 12,
  // **the rock split** (the user, 2026-12-17): under the great blast the base's rock gives way to its shards — the same stone
  // (`rockMaterial`, no new shader), lying where the rock was, pushed apart from its middle and drifting slowly away, turning
  shard(it, k) {
    const R = (a, b) => a + Math.random() * (b - a),
      { f, RR } = it.S.rock,
      n = 7,
      y = 1 - (2 * (k + 0.5)) / n,
      a = k * 2.39996,
      d = new V3(Math.sqrt(1 - y * y) * Math.cos(a), y, Math.sqrt(1 - y * y) * Math.sin(a)),
      m = new THREE.Mesh(
        rockGeo(rockShape(7000 + k * 13 + (it.S.plan ? it.S.plan.seed || 0 : 0), { craters: 3, lump: 1.4 }), 48, 24),
        rockMaterial(0, true)
      ),
      s = RR * R(0.38, 0.55);
    m.scale.set(s * R(0.7, 1.2), s * R(0.6, 1), s * R(0.7, 1.3));
    m.position.copy(d).multiplyScalar(RR * 0.42);
    m.castShadow = m.receiveShadow = true;
    m.visible = false;
    m.name = 'shard';
    it.S.group.add(m);
    this.shards.push({
      m,
      v: d.clone().multiplyScalar(R(2, 6)),
      ax: new V3(R(-1, 1), R(-1, 1), R(-1, 1)).normalize(),
      w: R(0.01, 0.05)
    });
  },
  // the great blast at a base's end: a white flash, a fireball half a kilometre across, sparks flying far, wreckage tumbling
  // away for a minute (`wreck`: the wreckage mesh of the mines, made large); everything built on the rock gone
  finale(it) {
    const R = (a, b) => a + Math.random() * (b - a);
    // (the user, 2026-12-17, of the first: a flat disc, and behind the station) — a white core brought out in front of the rock, and a
    // fireball of billows flung out from its middle every way, swelling and dying over two or three seconds: some in front of the
    // rock, some behind it — a blast with depth, not a disc
    const cam = CAM.persp.getWorldPosition(new V3());
    LOCAL.worldToLocal(cam);
    const toCam = cam.sub(it.p).normalize();
    this.flash(it.p.clone().addScaledVector(toCam, it.R * 0.8), it.R * 1.3, [9, 8.4, 7.4], 0.45);
    this.light(it.p.clone().addScaledVector(toCam, it.R * 1.1), [1, 0.66, 0.36], 5, it.R * 2.5, 2.6);
    const cols = [
      [4.2, 2.1, 0.7],
      [3.6, 1.4, 0.4],
      [4.6, 3.4, 1.6],
      [2.6, 0.9, 0.3]
    ];
    for (let k = 0; k < 18; k++) {
      const d = new V3(R(-1, 1), R(-1, 1), R(-1, 1)).normalize();
      this.flash(
        it.p.clone().addScaledVector(d, it.R * R(0.05, 0.3)),
        it.R * R(0.35, 0.7),
        cols[k % 4],
        R(1.6, 3.2),
        d.multiplyScalar(R(60, 200))
      );
    }
    for (let k = 0; k < 40 && this.shots.length < 380; k++) {
      const v = new V3(R(-1, 1), R(-1, 1), R(-1, 1)).normalize().multiplyScalar(R(60, 260)),
        life = R(1.5, 4);
      this.shots.push({
        p: it.p.clone().addScaledVector(v.clone().normalize(), it.R * 0.3),
        v,
        life,
        life0: life,
        len: R(8, 20),
        w: 0.8,
        col: k % 3 ? [3.4, 1.6, 0.5] : [4.5, 3.8, 3],
        hit: null,
        frag: true
      });
    }
    this.wreck = [];
    for (let k = 0; k < 14; k++)
      this.wreck.push({
        p: it.p.clone().add(new V3(R(-1, 1), R(-1, 1), R(-1, 1)).multiplyScalar(it.R * 0.25)),
        v: new V3(R(-1, 1), R(-1, 1), R(-1, 1)).normalize().multiplyScalar(R(15, 60)),
        ax: new V3(R(-1, 1), R(-1, 1), R(-1, 1)).normalize(),
        w: R(0.2, 1.2),
        s: R(3, 9),
        t: 0
      });
    /* **a raft comes apart into its ships** (stage 30): what was moored to it drifts away dark, turning slowly — not gone in the blast */
    if (it.S && it.S.plan && it.S.plan.raft)
      for (const h of it.S.group.children)
        if (h.userData.kid) {
          const K = h.userData.kid;
          K.U.lights.value = 0;
          K.still = true; // (her lamps out, nothing turning)
          h.name = 'shard';
          (this.shards = this.shards || []).push({
            m: h,
            v: h.position
              .clone()
              .setX(h.position.x * 0.3)
              .normalize()
              .multiplyScalar(R(4, 9))
              .add(new V3(R(-1, 1), R(-1, 1), R(-1, 1))),
            ax: new V3(R(-1, 1), R(-1, 1), R(-1, 1)).normalize(),
            w: R(0.004, 0.014)
          });
        }
    if (it.S && it.S.group) for (const o of it.S.group.children) o.visible = o.name === 'shard';
    if (it.S && it.S.rock && !(this.shards && this.shards.length)) for (let k = 0; k < 7; k++) this.shard(it, k);
    if (it.S && it.S.mods && !it.S.rock) this.breakUp(it); // a stronghold: the station breaks up (plan item 19, part two)
    for (const s of this.shards || []) s.m.visible = true;
    it.bare = true;
    this.finales = (this.finales || 0) + 1;
  },
  /* **a stronghold, fought in steps** (plan item 19, part two; SIM.fort): its gun platforms first — the one nearest the group under fire, each
     the game takes out blown up and sent tumbling (`platDown`) — then its batteries (`batDown`: blasts on them, fires after, their guns
     silent), then the station itself, which breaks up at its end (`breakUp`). Without the game, for the eye: a platform every 40 s, then the
     batteries. Returns { f (the game's count), alive (the platforms standing), tgt (what the guns lay on) } */
  fortNow(it, dt) {
    const L = LOCATIONS[NAV.loc];
    if (!L || L.set !== 'fort' || !it.S || !it.S.mods) return null;
    const plats = SETS.list.filter(s => s.plat);
    let f;
    if (SIM.on && SIM.S) f = SIM.fort(NAV.loc);
    else {
      const t = (this.fortT = (this.fortT || 0) + dt),
        n = plats.length;
      f = { n, plats: Math.max(0, n - Math.floor(t / 40)), bat: t < (n + 1) * 40 };
    }
    let alive = plats.filter(s => !s.dead);
    while (alive.length > f.plats) {
      this.platDown(alive.includes(this.fortTg) ? this.fortTg : alive[0]);
      alive = plats.filter(s => !s.dead);
    }
    if (!f.bat && !it.batDown) this.batDown(it);
    if (it.batDown && this.due('fire', 1.5, 4)) {
      const b = this.batPt(it, Math.floor(Math.random() * 2));
      if (b)
        this.flash(
          b.p.clone().add(_bd.set(_bR2(), _bR2(), _bR2()).multiplyScalar(b.R * 0.6)),
          b.R * 0.4,
          this.COL.theirs,
          0.6
        );
    } // (the batteries burn a while)
    if (!alive.includes(this.fortTg)) {
      const c = FLEET.ships.length ? FLEET.ships[0].slot : _bd.set(0, 0, 0);
      this.fortTg = alive.sort((a, b) => a.p.distanceTo(c) - b.p.distanceTo(c))[0] || null;
    }
    return { f, alive, tgt: this.fortTg || (f.bat ? this.batPt(it, 0) : null) };
  },
  /* the middle of a stronghold's battery (i: which of them), in the place's frame — a target the size of the battery */
  batPt(it, i) {
    const B = it.S.mods.filter(m => m.mod === 'battery'),
      m = B[i % Math.max(1, B.length)];
    if (!m) return null;
    const o = (it.bp = it.bp || [])[i] || (it.bp[i] = { p: new V3(), R: Math.max(30, m.len * 0.6) });
    o.p
      .set(m.x + m.len / 2, 0, 0)
      .applyQuaternion(it.S.group.quaternion)
      .add(it.S.group.position);
    return o;
  },
  platDown(p) {
    const R = (a, b) => a + Math.random() * (b - a);
    p.dead = true;
    p.aim = null;
    this.boom(p.p, p.R * 1.4, this.COL.theirs, 8);
    this.flash(p.p, p.R * 2.2, [9, 8.4, 7.4], 0.35);
    p.drift = new V3(R(-1, 1), R(-1, 1), R(-1, 1)).normalize().multiplyScalar(R(4, 9));
    p.ax = new V3(R(-1, 1), R(-1, 1), R(-1, 1)).normalize();
    p.w = R(0.05, 0.15);
    if (p.S.U) p.S.U.lights.value = 0.05;
    this.platKills = (this.platKills || 0) + 1;
    this.note('plat', { wait: 1 });
  },
  batDown(it) {
    it.batDown = true;
    this.note('bat', { wait: 1.5 });
    for (let i = 0; i < 2; i++) {
      const b = this.batPt(it, i);
      if (b)
        for (let k = 0; k < 3; k++)
          this.boom(
            b.p.clone().add(_bd.set(_bR2(), _bR2(), _bR2()).multiplyScalar(b.R * 0.5)),
            b.R * 0.9,
            this.COL.theirs,
            5
          );
    }
  },
  /* the platforms blown up drift and tumble, dark (their markers with them) */
  fortDead(dt) {
    for (const p of SETS.list)
      if (p.dead && p.drift) {
        p.S.group.position.addScaledVector(p.drift, dt);
        p.S.group.rotateOnAxis(p.ax, p.w * dt);
        p.p.copy(p.S.group.position);
      }
  },
  /* a stronghold's end: its hull cut into three at the joins of its modules nearest its thirds, each piece flung apart and turning slowly;
     the same material (no new shader) */
  breakUp(it) {
    const R = (a, b) => a + Math.random() * (b - a),
      g = it.S.group,
      hull = g.children.find(o => o.name === 'hull');
    if (!hull) return;
    const M = it.S.mods,
      tot = M.reduce((a, m) => a + m.len, 0),
      joins = M.slice(1).map(m => m.x),
      near = v => joins.reduce((b, x) => (Math.abs(x - v) < Math.abs(b - v) ? x : b), joins[0] || 0),
      cuts = [near(-tot / 6), near(tot / 6)].sort((a, b) => a - b),
      src = hull.geometry.index ? hull.geometry.toNonIndexed() : hull.geometry,
      P = src.attributes.position,
      names = Object.keys(src.attributes),
      bins = [[], [], []];
    for (let t = 0; t < P.count; t += 3) {
      const x = (P.getX(t) + P.getX(t + 1) + P.getX(t + 2)) / 3;
      bins[x < cuts[0] ? 0 : x < cuts[1] ? 1 : 2].push(t);
    }
    bins.forEach((tri, b) => {
      if (!tri.length) return;
      const geo = new THREE.BufferGeometry();
      for (const n of names) {
        const A = src.attributes[n],
          k = A.itemSize,
          out = new A.array.constructor(tri.length * 3 * k);
        let o = 0;
        for (const t of tri)
          for (let v = 0; v < 3; v++) for (let c = 0; c < k; c++) out[o++] = A.array[(t + v) * k + c];
        geo.setAttribute(n, new THREE.BufferAttribute(out, k, A.normalized));
      }
      const mx = b === 0 ? (-tot / 2 + cuts[0]) / 2 : b === 1 ? (cuts[0] + cuts[1]) / 2 : (cuts[1] + tot / 2) / 2;
      geo.translate(-mx, 0, 0);
      const m = new THREE.Mesh(geo, hull.material);
      m.position.set(mx, 0, 0);
      m.castShadow = m.receiveShadow = true;
      m.name = 'shard';
      g.add(m);
      (this.shards = this.shards || []).push({
        m,
        v: new V3(Math.sign(mx) * R(3, 8) || R(-1, 1), R(-2, 2), R(-2, 2)),
        ax: new V3(R(-1, 1), R(-1, 1), R(-1, 1)).normalize(),
        w: R(0.006, 0.025)
      });
      const jp = new V3(cuts[Math.min(b, 1)], 0, 0).applyQuaternion(g.quaternion).add(g.position);
      this.boom(jp, it.S.R * 0.3, this.COL.theirs, 6);
    });
    if (src !== hull.geometry) src.dispose();
    this.brokenUp = (this.brokenUp || 0) + 1;
  },
  /* a skiff knocked out: dark, tumbling away, a blast */
  down(c) {
    const R = (a, b) => a + Math.random() * (b - a);
    c.dead = true;
    c.prowler = false;
    c.leg = null;
    c.stops = [];
    c.drift = c.vel ? c.vel.clone().clampLength(0, 40) : new V3(R(-1, 1), R(-1, 1), R(-1, 1)).multiplyScalar(20);
    c.spin = new V3(R(-1, 1), R(-1, 1), R(-1, 1)).normalize();
    c.deadT = 0;
    this.kills++;
    this.boom(c.pos, Math.max(90, c.S.R * 1.3), this.COL.theirs, 14);
    this.note(c.rogue ? 'disabled' : c.heavy ? 'bigkill' : 'splash', { wait: 0.8, see: c });
    /* (the user, 2026-12-16) blown apart: blasts along her for a second or two, her hull in pieces flung from her middle, turning — a hauler
       disabled for her contraband is not (she is boarded after) */
    if (!c.rogue) {
      this.breakShip(c);
      (this.chains = this.chains || []).push({ c, t: 0, k: 0, n: c.heavy ? 5 : 2 });
    }
  },
  /* a ship's hull cut across where it is longest (two pieces, three for one over 120 m) and flung apart from her middle, each turning; what
     stood on her gone in the blast. The same material (no new shader); the pieces go with her when she is let go */
  /* her hull cut across into two or three: { m, mx } each, not yet in the scene — cut beforehand in the dark between two shots (WORK.prepare)
     where there was time: it takes 5–20 ms */
  cutShip(c) {
    const R = (a, b) => a + Math.random() * (b - a),
      hull = c.S.group.children.find(o => o.name === 'hull');
    if (!hull) return null;
    const geo = hull.geometry;
    if (!geo.boundingBox) geo.computeBoundingBox();
    const x0 = geo.boundingBox.min.x,
      x1 = geo.boundingBox.max.x,
      L = x1 - x0,
      cuts = L > 120 ? [x0 + L * R(0.3, 0.4), x0 + L * R(0.6, 0.7)] : [x0 + L * R(0.4, 0.6)],
      P = this.splitGeo(hull, cuts);
    P.mid = (x0 + x1) / 2;
    P.L = L;
    return P;
  },
  breakShip(c) {
    const R = (a, b) => a + Math.random() * (b - a),
      g = c.S.group,
      parts = c.parts || this.cutShip(c);
    if (!parts) return;
    c.parts = null;
    const { mid, L } = parts;
    for (const o of g.children) o.visible = false;
    for (const { m, mx } of parts) {
      g.add(m);
      (this.pieces = this.pieces || []).push({
        m,
        v: new V3(
          (Math.sign(mx - mid) || (Math.random() < 0.5 ? -1 : 1)) * R(9, 18) * (0.5 + L / 200),
          R(-5, 5),
          R(-5, 5)
        ),
        ax: new V3(R(-1, 1), R(-1, 1), R(-1, 1)).normalize(),
        w: R(0.25, 0.8),
        until: FLEET.T + 80
      });
    }
    this.brokenShips = (this.brokenShips || 0) + 1;
  },
  /* a hull's triangles cut at x = cuts (its own frame) into meshes of the same material, each about the middle of its own (`mx`) */
  splitGeo(hull, cuts) {
    const src = hull.geometry.index ? hull.geometry.toNonIndexed() : hull.geometry,
      P = src.attributes.position,
      names = Object.keys(src.attributes),
      bins = cuts.map(() => []).concat([[]]),
      out = [];
    for (let t = 0; t < P.count; t += 3) {
      const x = (P.getX(t) + P.getX(t + 1) + P.getX(t + 2)) / 3,
        b = cuts.findIndex(cx => x < cx);
      bins[b < 0 ? cuts.length : b].push(t);
    }
    bins.forEach(tri => {
      if (!tri.length) return;
      const geo = new THREE.BufferGeometry();
      let mx = 0;
      for (const t of tri) mx += (P.getX(t) + P.getX(t + 1) + P.getX(t + 2)) / 3;
      mx /= tri.length;
      for (const n of names) {
        const A = src.attributes[n],
          k = A.itemSize,
          o2 = new A.array.constructor(tri.length * 3 * k);
        let o = 0;
        for (const t of tri) for (let v = 0; v < 3; v++) for (let q = 0; q < k; q++) o2[o++] = A.array[(t + v) * k + q];
        geo.setAttribute(n, new THREE.BufferAttribute(o2, k, A.normalized));
      }
      geo.translate(-mx, 0, 0);
      const m = new THREE.Mesh(geo, hull.material);
      m.position.copy(hull.position).add(new V3(mx, 0, 0));
      m.quaternion.copy(hull.quaternion);
      m.castShadow = m.receiveShadow = true;
      m.name = 'shard';
      out.push({ m, mx });
    });
    if (src !== hull.geometry) src.dispose();
    return out;
  },
  /* a shot across a runner's bow (stage 16: a hauler ran from the boarding party): a slug from a railgun ship, past her a hundred metres ahead */
  warn(c) {
    const sh =
      FLEET.ships.find(s => (s.key === 'frigate' || s.key === 'destroyer') && !s.work && s.dmg <= 70) || FLEET.ships[0];
    if (!sh) return;
    const ahead = _bb.set(1, 0, 0).applyQuaternion(c.q),
      tp = c.pos.clone().addScaledVector(ahead, c.S.len * 0.5 + 120),
      d = tp.sub(sh.slot),
      L = d.length();
    d.normalize();
    const p = sh.slot.clone().addScaledVector(d, sh.S.len / 2 + 4);
    this.flash(p, 46, this.COL.slug, 0.16);
    this.light(p, [0.6, 0.8, 1], 2.5, 60, 0.16);
    this.shot(p, d, 7000, L + 2500, 240, 1.1, this.COL.slug, null);
    sh.busyT = FLEET.T;
    this.note('warn', { wait: 0.3 });
    this.warned = (this.warned || 0) + 1;
  },
  /* **a hulk for the great guns** (the user: the drill's targets go so quickly that the destroyers never turn to them): an old freighter's
     hull towed out 2.5–3.5 km off the group, dark, drifting and turning slowly. Only the cannon, the great turrets and the railguns fire at
     her — not the point defense, not missiles — and she lasts a minute or two, so a railgun ship has time to bring her bow round. Broken up
     at last: blasts along her, her wreckage tumbling away; another is put out a while later. In orbit only */
  hulkOut() {
    const R = (a, b) => a + Math.random() * (b - a),
      S = this.hulkS || this.hulkMake(), // (made ready before: stage 29 — built in the frame she came out, a step of up to 86 ms on a telephone)
      a = R(0, TAU),
      d = new V3(Math.cos(a), R(-0.3, 0.3), Math.sin(a)).normalize();
    if (this.hulkJob) UNSEEN.end(this.hulkJob);
    this.hulkS = this.hulkJob = null;
    S.group.visible = true;
    this.hulk = {
      S,
      p: d.multiplyScalar(FLEET.R + R(2500, 3500)),
      v: new V3(R(-1, 1), R(-0.3, 0.3), R(-1, 1)).normalize().multiplyScalar(R(1, 3)),
      q0: new THREE.Quaternion().setFromEuler(new THREE.Euler(R(0, TAU), R(0, TAU), R(-0.4, 0.4))),
      ax: new V3(R(-1, 1), R(-1, 1), R(-1, 1)).normalize(),
      w: R(0.01, 0.03),
      t: 0,
      R: S.R,
      len: S.len,
      hp: R(this.HULK_HP[0], this.HULK_HP[1]),
      under: 0,
      hulk: true
    };
    this.hulks = (this.hulks || 0) + 1;
    this.note('hulkout', { wait: 2 });
  },
  HULK_HP: [220, 320], // some 45–60 s under the default group's guns and three railguns
  /* the hulk's hull (stage 29): made before she is wanted — in the dark between two shots, or in a view with none (the isometric one, a
     ship held) after a while — and drawn unseen first (`UNSEEN`); one broken up is kept for the next (her hull is whole: only blasts and
     the mines' wreckage show her end). Let go when the drill is over or the group is put elsewhere */
  hulkMake() {
    const S = buildShip('freighter', RAIDER_PAL); // (rusted, an old hull)
    S.U.lights.value = 0;
    for (const l of S.lamps) l.s.visible = false;
    LOCAL.add(S.group);
    return S;
  },
  hulkPrep() {
    if (this.hulkS) return;
    const cine = typeof CAM !== 'undefined' && CFG.cam !== 'iso' && !!CAM.shot,
      dark = cine && CAM.fade < 0.03;
    if (!dark && (this.hulkW = (this.hulkW || 0) + 1) < (cine && !CAM.hold ? 900 : 90)) return;
    this.hulkW = 0;
    const S = (this.hulkS = this.hulkMake());
    this.hulkJob = UNSEEN.add(S.group, () => (S.group.visible = false));
  },
  hulkGo(keep) {
    if (this.hulk && keep && !this.hulkS) {
      this.hulk.S.group.visible = false;
      this.hulkS = this.hulk.S;
      this.hulkJob = null;
    } else if (this.hulk) this.hulk.S.dispose();
    this.hulk = null;
    if (!keep) {
      if (this.hulkJob) UNSEEN.end(this.hulkJob);
      if (this.hulkS) this.hulkS.dispose();
      this.hulkS = this.hulkJob = null;
    }
  },
  /* broken up: blasts along her length, her wreckage tumbling away (the mines' wreckage mesh, made large) */
  hulkEnd() {
    const H = this.hulk,
      R = (a, b) => a + Math.random() * (b - a),
      ax = _bb.set(1, 0, 0).applyQuaternion(H.S.group.quaternion).clone();
    for (let k = -2; k <= 2; k++)
      this.boom(H.p.clone().addScaledVector(ax, k * H.len * 0.2), R(60, 110) * (k ? 1 : 1.6), this.COL.theirs, 6);
    this.wreck = (this.wreck || []).filter(d => d.t < 60);
    for (let k = 0; k < 8; k++)
      this.wreck.push({
        p: H.p.clone().addScaledVector(ax, R(-0.45, 0.45) * H.len),
        v: new V3(R(-1, 1), R(-1, 1), R(-1, 1)).normalize().multiplyScalar(R(6, 25)).add(H.v),
        ax: new V3(R(-1, 1), R(-1, 1), R(-1, 1)).normalize(),
        w: R(0.2, 0.9),
        s: R(3, 7),
        t: 0
      });
    this.kills++;
    this.note('hulkend', { wait: 1.5 });
    this.hulkGo(true);
    this.clk.hulk = R(15, 30);
  },
  RAID_GAP: [360, 600], // s of drill on a flight between two bouts of the eye's raiders
  /* a fight that matters: not a drill, not one put on for the eye on a flight (the chart shows the way then: the review, 2026-12-17) */
  real() {
    return this.on && !this.eye && this.kind !== 'drill';
  },
  /* how hot the fight is now, 0..1 (the radio's: the user, 2026-12-15: "guarding the miners they talk as in a great battle, and one raider
     comes a minute"): 0 — nobody to fight at the moment; a half — they are far off, or only a base is under the guns; 1 — close in, or
     missiles in the air */
  heat() {
    if (this.over > 0) return 1;
    if (!this.on) return 0;
    const near = this.near();
    if (near < 3200 || this.miss.some(m => m.side)) return 1;
    if (!(near < 9000 || this.kind === 'strike')) return 0;
    // far off, or only a base: by the threat tier while a heavy or a base stands (the skiffs alone: a half)
    const big = this.kind === 'strike' || this.foes().some(c => c.heavy);
    return big ? Math.min(0.9, 0.5 + 0.13 * ((this.tier || 1) - 1)) : 0.5;
  },
  /* what the guns lay on, in the radio's words: a raider's ship, a base on a rock, a gun platform, a station */
  what(tg) {
    if (tg && tg.prowler) return 'skiff';
    if (this.fortTg && !this.fortTg.dead) return 'plat';
    const it = SETS.list[0];
    return it && it.S && it.S.mods && !it.S.rock ? 'station' : 'base';
  },
  /* the nearest of the enemy's ships, m from the group's middle */
  near() {
    let d = Infinity;
    for (const c of this.foes()) d = Math.min(d, c.pos.length());
    return d;
  },
  /* told to the radio (js/radio.js `note`): what our voices speak of */
  note(kind, o) {
    if (typeof RADIO !== 'undefined') RADIO.note(kind, o);
  },
  /* the Covenant's own zone breached too often: a strike, but on its settlement (not a raiders' base) */
  cov() {
    return (
      (this.kind === 'strike' || this.kind === 'defend') &&
      typeof SIM !== 'undefined' &&
      !!SIM.owner(NAV.loc) &&
      this.faction() !== 'raiders'
    );
  }, // (a faction's own place fought: its name on the marker and the plot, not "raider base")
  /* the music heard is the user's (Wallpaper Engine's, a file, the demo beat), not the page's own (js/music.js): the fight's own track goes on a
     while after it and is no call to a drill (the user, 2026-12-17: a smuggler disabled at an inspection, and a live-fire drill at once) */
  theirMusic() {
    return AUD.armed && (typeof MUSIC === 'undefined' || !MUSIC.allowed || MUSIC.theirs);
  },
  kindAt() {
    this.eye = false;
    if (!FLEET.ships.length) return null;
    if (NAV.phase === 'burn1' || NAV.phase === 'burn2') {
      if (this.force === 'intercept' || (SIM.on && SIM.interceptT > 0)) return 'intercept'; // an interception's raider ship, caught under the burn (stage 16)
      if (this.force === 'field' || (SIM.on && SIM.mineT > 0 && !(SIM.ambushT > 0))) return 'field'; // a minefield on the lane (stage 25)
      if (this.force === 'ambush' || (SIM.on && SIM.ambushT > 0)) {
        if (this.fl) {
          this.fl.raid = FLEET.T + this.RAID_GAP[0] + Math.random() * (this.RAID_GAP[1] - this.RAID_GAP[0]);
          this.fl.end = 0;
        } // (the game's ambush over: the drill again, the eye's raiders later)
        return 'ambush';
      } /* on a flight: the game's ambush; or, with music (the user, 2026-12-16), a drill or raiders shadowing the burn, for the eye only (nothing spent) */
      /* **a drill all the way, raiders now and then** (the user, 2026-12-21: in WE on a flight the drill stopped though the music went on — it
         was in bouts of two or three minutes with lulls of two to five, half of them raiders): the drill for as long as the music plays, as in
         orbit, and every `RAID_GAP` s raiders shadow the burn for two or three minutes instead (over when its skiffs are), then the drill again */
      if (typeof WORK !== 'undefined' && WORK.guests.some(c => c.left && !c.dead && !c.gone && c.pos.length() < 9000))
        return 'raid'; // (the raiders left behind at a place, while they are near: the user, 2026-12-16)
      if (!this.theirMusic()) return null;
      const T = FLEET.T,
        G = this.RAID_GAP,
        F =
          this.fl && this.fl.seq === NAV.seq
            ? this.fl
            : (this.fl = { seq: NAV.seq, at: T + 4, raid: T + G[0] + Math.random() * (G[1] - G[0]), end: 0 });
      if (T < F.at) return null;
      if (F.end && (T > F.end || (this.kind === 'ambush' && T > F.end - 130 && !this.foes().length))) {
        F.end = 0;
        F.raid = T + G[0] + Math.random() * (G[1] - G[0]);
      }
      if (!F.end && T >= F.raid) F.end = T + 150 + Math.random() * 90;
      this.eye = true;
      return F.end ? 'ambush' : 'drill';
    }
    if (NAV.phase !== 'orbit' && NAV.phase !== 'align') return null;
    const S = SIM.on && SIM.S,
      L = LOCATIONS[NAV.loc],
      it = SETS.loc === NAV.loc && SETS.list[0];
    if (S && S.dest && NAV.phase === 'orbit' && !(L && (L.raid || L.hp > 0))) return null; // (forming up to leave a fight's place: the fight goes on — the user, 2026-12-16)
    const ammo = (!S || S.ammo > 0) && !(S && SIM.broken()); // (plan item 19: under BREAK % of the hulls the group stands off — no fight)
    if (typeof WORK !== 'undefined') {
      if (WORK.rogue()) return 'rogue';
      if (this.CLEARS.some(t => WORK.scene(t)) && ammo) return 'defend';
      if (WORK.scene('claim') && ammo) return 'raid'; // (a Consortium claim held against its guards)
      if (WORK.scene('sweep') && ammo) return 'sweep';
    } // stage 16: a hauler that fired when boarded; raiders at a station; its approaches cleared
    if (S && SIM.contactT > 0 && ammo && !S.dest) return 'raid'; // a patrol's contact (the user, 2026-12-17)
    if (typeof WORK !== 'undefined' && WORK.scene('exercise') && NAV.phase === 'orbit') return 'exercise'; // a war game with another task force (stage 26)
    if (this.force === 'drill' || (typeof WORK !== 'undefined' && WORK.scene('drill'))) return 'drill'; // (simulated rounds: no munitions needed)
    if (L && SIM.op(NAV.loc) === 'strike' && it && ammo && (S ? L.hp > 0 : true)) return 'strike';
    if (S && L && it && ammo && SIM.hostile(NAV.loc)) return 'strike'; // the Covenant's zone, breached once too often
    if (this.force === 'battle') return it ? 'strike' : 'raid';
    if (L && L.raid && ammo && (!S || L.rich > 0)) return 'raid';
    if (this.theirMusic() && SIM.op(NAV.loc) !== 'strike') return 'drill'; // music and no enemy: a live-fire drill for as long as it plays (the user: all the time, not in rounds)
    return null;
  },
  /* **a heavy's own guns** (plan item 19, part one): her turrets train on the nearest of ours (js/work.js passes the point) and those laid fire —
     point defense in bursts of tracers, cannon and great guns shells that burst on the hull (a flash on her, now and then a blast), missile
     mounts a missile now and then. For the eye: what it costs the group is the game's (SIM.hit) */
  heavyFire(c, sh, nd, music, bt, kind) {
    const R = (a, b) => a + Math.random() * (b - a),
      g = c.S.group,
      dt = this.dt;
    let pd = 0;
    for (const t of c.S.turrets) {
      if (!t.on) continue;
      const role = t.arm.W.role;
      if (role === 'pd') {
        if (pd++ >= 2 || nd > 3200 || (t.cool = (t.cool || 0) - dt) > 0) continue;
        t.cool = t.burst > 0 ? 0.08 : R(1.2, 3);
        t.burst = t.burst > 0 ? t.burst - 1 : 10;
        c.S.muzzle(t, _ba).applyQuaternion(g.quaternion).add(g.position);
        _bb
          .subVectors(sh.slot, _ba)
          .normalize()
          .add(_bd.set(R(-1, 1), R(-1, 1), R(-1, 1)).multiplyScalar(0.03))
          .normalize();
        this.shot(_ba, _bb, 1300, _ba.distanceTo(sh.slot) * R(0.85, 1.02), 14, 0.45, this.COL.foe, null);
      } else if (role === 'missiles') {
        t.cool = (t.cool == null ? R(4, 16) : t.cool) - dt;
        if (t.cool > 0 || kind === 'drill' || this.miss.filter(m => m.side === 1).length >= 8) continue;
        t.cool = R(14, 28);
        c.S.muzzle(t, _ba).applyQuaternion(g.quaternion).add(g.position);
        const m = this.missile(_ba, c.S.bore(t, _bd).applyQuaternion(g.quaternion).multiplyScalar(60), sh, 1, sh);
        if (m) m.boost = 0.6;
        this.flash(_ba, 10, this.COL.theirs, 0.2);
      } else {
        const L = t.mount.size === 'L';
        t.cool = (t.cool == null ? R(0, 5) : t.cool) - dt;
        if (music ? !bt.low || (this.lowN + t.i) % (L ? 3 : 2) : t.cool > 0) continue;
        t.cool = L ? R(4.5, 7) : R(2, 3.5);
        c.S.muzzle(t, _ba).applyQuaternion(g.quaternion).add(g.position);
        const hitP = sh.slot.clone().add(_bd.set(R(-1, 1), R(-0.5, 0.5), R(-1, 1)).multiplyScalar(sh.S.R * 0.22)),
          d = _ba.distanceTo(hitP),
          hit = Math.random() < (L ? 0.55 : 0.4),
          sz = L ? R(40, 80) : R(16, 32);
        _bb.subVectors(hitP, _ba).normalize();
        if (!hit) _bb.add(_bd.set(R(-1, 1), R(-1, 1), R(-1, 1)).multiplyScalar(0.02)).normalize();
        if (c.S.fired) c.S.fired(t, t.cool);
        this.gunFlash(_ba, _bb, L, 1, L ? 0.85 * (t.mount.k || 1) : 0.26);
        this.heavyShots = (this.heavyShots || 0) + 1;
        this.shot(
          _ba,
          _bb,
          1000,
          hit ? d : d * R(1.2, 1.6),
          L ? 30 : 18,
          L ? 1.3 : 0.8,
          c.sim ? this.COL.sim : this.COL.foe,
          hit && c.sim
            ? () => this.flash(hitP, sz * 0.35, this.COL.sim, 0.25) // (an exercise: a marker's flash, no blast)
            : hit
              ? () => {
                  this.boom(hitP, sz * 0.55, this.COL.theirs, 5); // (a shell's hit: a small blast of its own — the user, 2026-12-17)
                  if (L && Math.random() < 0.35) {
                    this.boom(hitP, sz * 0.8, this.COL.theirs, 4);
                    this.note('hit', { wait: 0.4, see: sh, sub: sh.key }); // (the great ones only: their shells land all the time)
                  }
                  this.hitsOnUs = (this.hitsOnUs || 0) + 1;
                }
              : null
        );
      }
    }
  },
  /* **where to aim at a ship that moves** (the user, 2026-12-18: guarding the miners the shells never touched the skiff, and she was gone —
     her harm was counted as each shot left, wherever it fell): the point she will be at when the shot gets there (her way so far, `c.vel`) */
  lead(tg, from, speed, out) {
    out.copy(tg.pos);
    if (!tg.vel) return out;
    for (let k = 0; k < 2; k++) out.copy(tg.pos).addScaledVector(tg.vel, from.distanceTo(out) / speed);
    return out;
  },
  /* a shot at a ship that moves lands on her only if she is still where it was aimed: then the hit shows (a blast, or a simulated round's
     mark) and her harm is counted — not as it leaves the gun */
  landOn(tg, aim, hurt, size) {
    return () => {
      if (tg.dead || tg.gone || !tg.prowler || tg.simOut > 0 || tg.pos.distanceTo(aim) > tg.S.R * 0.6 + 20) return; // (an exercise's ship ruled out: not marked)
      const p = _bh2.copy(aim).lerp(tg.pos, 0.7);
      if (tg.sim) this.flash(p, size * 0.6, this.COL.sim, 0.25);
      else if (size > 12) this.boom(p, size, this.COL.theirs, 3);
      else this.flash(p, size, [3.4, 2.2, 1], 0.12);
      tg.hurt = (tg.hurt || 0) + hurt;
    };
  },
  /* **a skiff is a boat with a gun** (the user, 2026-12-18: so many hits on her, and she held together): six to twelve strikes seen on her
     take her out — a few of the point defense's tracers that reach her are seen to strike, each telling, a shell's more (it was some six
     hundred, a third of the tracers each counting for a sliver); a heavy, a guardship, a cutter, a hauler turned rogue as before */
  small(c) {
    return c.key === 'skiff' && !c.heavy;
  }, // (a skiff only: a guardship's or a cutter's toughness is its own)
  foes() {
    return typeof WORK !== 'undefined'
      ? WORK.guests.filter(c => c.prowler && !c.ally && !c.dead && !c.gone && !(c.simOut > 0))
      : [];
  }, // (an exercise's ship ruled out for a while is nobody's target: `simOut`)
  /* **damage that shows** (stage 6): the game keeps one number for the hulls; what each ship has of it is read from that — the same ships always take the most (by the save's seed;
     the flagship the least). Over 35: lights failing, a vent streaming from her side. Over 70: out of action — dark, her guns still, two vents. Mended with the hulls. */
  dmg(sh) {
    return SIM.on && SIM.S ? SIM.dmgOf(sh.i, FLEET.ships.length) : 0;
  },
  state() {
    let hurt = 0,
      out = 0;
    for (const sh of FLEET.ships) {
      const d = this.dmg(sh);
      if (d > 70) out++;
      else if (d > 35) hurt++;
    }
    return { hurt, out };
  },
  due(k, a, b) {
    if (this.clk[k] == null) this.clk[k] = a * Math.random();
    if ((this.clk[k] -= this.dt) > 0) return false;
    this.clk[k] = a + Math.random() * (b - a);
    return true;
  },
  stop() {
    this.on = false;
    this.kind = null;
    this.targets = [];
    this.hulkGo();
    this.clk = {};
    for (const sh of FLEET.ships) {
      if (sh.vls) for (const c of sh.vls.pick) sh.S.cells[c].want = 0;
      sh.vls = null;
    }
    for (const sh of FLEET.ships) {
      sh.alert = false;
      sh.aim = sh.aimS = sh.aimL = null;
    }
  },
  update(dt, T) {
    if (!this.bolts) return;
    this.dt = dt;
    if (NAV.seq !== this.seq) {
      this.seq = NAV.seq;
      this.shots = [];
      this.miss = [];
      this.laid = [];
      this.decoys = [];
      this.over = 0;
      this.wreck = null;
      this.shards = null;
      this.chains = this.pieces = null;
      this.fortT = 0;
      this.fortTg = this.fortB = null;
      this.csLeft = null;
      this.hulkGo();
    } // the group was put elsewhere: nothing flies on
    for (const sh of FLEET.ships) {
      const d = (sh.dmg = this.dmg(sh));
      sh.S.U.lights.value =
        d > 70 ? 0.05 : d > 35 ? 0.55 + 0.25 * Math.sin(T * 13 + sh.i) * Math.sin(T * 1.7 + sh.i * 2) : 1;
    }
    const kind = this.kindAt(),
      music = (this.music = AUD.armed),
      SS = SIM.on && SIM.S;
    /* the fight's threat tier (plan item 19): what the enemy brings (js/work.js HEAVY); `?tier=` for a scene without the game */
    this.tier =
      !kind || kind === 'drill' || kind === 'sweep' || kind === 'exercise' || this.eye
        ? 1
        : this.forceTier ||
          (!SS
            ? 1
            : kind === 'ambush'
              ? (SS.trip && SS.trip.at) || 1
              : kind === 'intercept'
                ? SIM.tierOf(SS.jobs.find(m => m.type === 'intercept' && m.to === SS.dest)) || 2
                : SIM.contactT > 0 && kind === 'raid'
                  ? SIM.contactTier || 1
                  : SIM.tierAt(NAV.loc) || 1);
    /* **the enemy holds out by the odds** (the user, 2026-12-17: outmatched, and the raiders' flagships went down as quickly as ever): their
       ships on the screen are tougher by how far the group is outmatched by the tier (÷ `SIM.gain`, × 0.7 – 3) */
    this.toughK =
      SS && kind && !this.eye && kind !== 'drill' && kind !== 'exercise' ? clamp(1 / SIM.gain(this.tier), 0.7, 3) : 1;
    if (typeof WORK !== 'undefined')
      for (const c of WORK.guests) if (c.simOut > 0 && (c.simOut -= dt) <= 0) c.simOut = 0; // (an exercise's ship back in)
    const bt = this.b,
      glow = 1 + (music ? AUD.pulse * 0.8 : 0);
    if (kind !== this.kind) {
      if (this.kind === 'strike' && !kind && SIM.on && SIM.S && LOCATIONS[NAV.loc] && LOCATIONS[NAV.loc].hp <= 0) {
        this.over = this.END;
        this.note('base', { wait: 2.5 });
        // the director to the base, the whole of it, for its end
        if (typeof CAM !== 'undefined' && CAM.shot && !CAM.hold) CAM.cue({ kind: 'stars', dur: 22, wide: true });
      }
      if (typeof WORK !== 'undefined' && WORK.craft.length) {
        if (kind === 'ambush') {
          WORK.ambush(3, this.tier);
          this.note('ambush', { wait: 1 });
          if (typeof CAM !== 'undefined' && CAM.shot) CAM.cue({ kind: 'stars', dur: 40, wide: true });
        } else if (this.kind === 'ambush') WORK.ambushOff();
        if (kind === 'field' && typeof CAM !== 'undefined' && CAM.shot) CAM.cue({ kind: 'stars', dur: 30, wide: true }); // (stage 25)
        if (kind === 'intercept') {
          WORK.intercept(this.tier);
          this.note('caught', { wait: 2 });
          if (typeof CAM !== 'undefined' && CAM.shot) CAM.cue({ kind: 'stars', dur: 40, wide: true });
        } else if (this.kind === 'intercept') WORK.interceptOff();
      }
      if (this.kind === 'defend' && kind !== 'defend' && this.on && SIM.on && !this.job('defend'))
        for (const c of this.foes()) this.down(c); // done: the last of them
      if (this.kind === 'sweep' && kind !== 'sweep' && SIM.on && !this.job('sweep'))
        for (const t of this.targets) this.boom(t.p, 30, [3, 1.6, 0.6], 5);
      this.stop();
      this.kind = kind;
      this.on = !!kind;
      if (NAV.phase !== 'orbit') {
        this.shots = [];
        this.miss = [];
      }
    }
    const it = SETS.loc === NAV.loc && SETS.list[0],
      ships = FLEET.ships,
      R = (a, b) => a + Math.random() * (b - a);
    // **a base's end** (the user, 2026-12-17: "a juicy blast at the end, a reward for the wait"): blasts all over it for eight
    // seconds, quicker and quicker, its lights failing; then the great one (`finale`); the rock is left bare
    if (this.over > 0 && it) {
      const t0 = this.END - this.over;
      this.over -= dt;
      const t = this.END - this.over;
      if (t < 8) {
        if (Math.random() < dt * (1.5 + t * 1.2)) {
          const p = new V3(R(-1, 1), R(-0.6, 0.6), R(-1, 1))
            .normalize()
            .multiplyScalar(it.R * R(0.2, 0.45))
            .add(it.p);
          this.boom(p, R(60, 160), this.COL.theirs, 6);
        }
        if (it.S && it.S.U) it.S.U.lights.value = Math.max(0.05, 1 - t / 8) * (Math.random() < 0.3 ? 0.4 : 1);
        // the rock's shards made one a second, hidden till the great blast (a rock's shape is some milliseconds of work each)
        if (it.S && it.S.rock && Math.floor(t) !== Math.floor(t0) && (this.shards || (this.shards = [])).length < 7)
          this.shard(it, this.shards.length);
      }
      if (t0 < 8 && t >= 8) this.finale(it);
      else if (t > 8.6 && t < 11.5 && Math.random() < dt * 2.5)
        this.boom(
          new V3(R(-1, 1), R(-1, 1), R(-1, 1))
            .normalize()
            .multiplyScalar(it.R * R(0.3, 0.7))
            .add(it.p),
          R(50, 120),
          this.COL.theirs,
          4
        );
    }
    // a base gone stays gone: nothing built shows again (the station's own blinking lamps would), no light aboard
    if (it && it.bare) {
      for (const o of it.S.group.children) if (o.name !== 'shard') o.visible = false;
      if (it.S.U) it.S.U.lights.value = 0;
    }
    for (const s of SETS.list) s.aim = null; // (a stronghold's guns: set again below while it fights)
    this.fortDead(dt);
    if (this.on) {
      const F = kind === 'strike' && it ? this.fortNow(it, dt) : null,
        foes = this.foes(),
        base = kind === 'strike' && it ? (F && F.tgt) || it : null;
      if (F && base !== this.fortB) {
        this.fortB = base;
        this.aimT = 0;
      } // (a new target: the guns lay on it at once)
      if ((this.aimT -= dt) <= 0 && base) {
        this.aimT = R(3, 7);
        this.aimP
          .set(R(-1, 1), R(-1, 1), R(-1, 1))
          .multiplyScalar(base.R * 0.28)
          .add(base.p);
      }
      /* a drill: targets put out, shot down, put out again */
      if (kind === 'drill') {
        /* targets put out — now and then two at once (the user, 2026-12-17: only ever one was seen) */
        if (this.targets.filter(t => !t.run).length < 3 && this.due('tgt', 2, 5))
          for (let k = Math.random() < 0.4 ? 2 : 1; k > 0; k--) {
            const d = _ba.set(R(-1, 1), R(-0.5, 0.5), R(-1, 1)).normalize();
            this.targets.push({
              p: d.clone().multiplyScalar(FLEET.R + R(500, 1200)),
              v: new V3(R(-1, 1), R(-1, 1), R(-1, 1)).multiplyScalar(14),
              hp: R(5, 11),
              under: 0
            });
          }
        /* **a target drone on her drive** (the user): out of the dark on one side, across the field at 110–150 m/s a kilometre or so off
           the group, tougher — the point defense must follow her; gone past 4 km if she lives through it */
        if (!this.targets.some(t => t.run) && this.due('run', 18, 35)) {
          const a = R(0, TAU),
            side = _ba.set(Math.cos(a), R(-0.25, 0.25), Math.sin(a)).normalize(),
            across = new V3().crossVectors(side, _bb.set(0, 1, 0)).normalize(),
            pass = FLEET.R + R(700, 1400);
          this.targets.push({
            p: side.clone().multiplyScalar(pass).addScaledVector(across, -3500),
            v: across.multiplyScalar(R(110, 150)),
            hp: R(18, 30),
            under: 0,
            run: true
          });
        }
        for (const t of this.targets) {
          t.p.addScaledVector(t.v, dt);
          if (Math.sin(T * 9 + t.hp * 7) > 0.6) this.flash(t.p, t.run ? 7 : 9, [3, 0.4, 0.3], 0.08);
        }
        this.targets = this.targets.filter(t => !t.run || t.p.length() < FLEET.R + 4200); // (a drone that lived through it: gone into the dark)
        if (NAV.phase !== 'orbit')
          this.hulkGo(); // (the group under way: she is left behind)
        else if (!this.hulk) {
          this.hulkPrep();
          const ready =
            this.hulkS && (!this.hulkJob || this.hulkJob.done || (this.hulkJob.n = (this.hulkJob.n || 0) + 1) > 600);
          if (ready && this.due('hulk', 8, 20)) this.hulkOut(); // (drawn unseen first; ten seconds or so at most — no frames drawn, a test)
        }
        const H = this.hulk;
        if (H) {
          H.t += dt;
          H.p.addScaledVector(H.v, dt);
          const g = H.S.group;
          g.quaternion.setFromAxisAngle(H.ax, H.w * H.t).multiply(H.q0);
          g.position.set(-H.S.cx, 0, 0).applyQuaternion(g.quaternion).add(H.p);
          H.S.tick(dt, { drive: 0, alert: false, T });
          if (H.under >= H.hp) this.hulkEnd();
        }
      }
      /* clearing the approaches (stage 16): as many out as are left (a dozen at most); one is gone each time the game counts one, the most shot at first */
      if (kind === 'sweep') {
        const job = this.job('sweep'),
          left = job ? this.left('sweep') : 99;
        while (this.targets.length < Math.min(12, left)) this.targets.push(this.mineAt(it));
        if (job && this.targets.length > left) {
          this.targets.sort((a, b) => b.under - a.under);
          const t = this.targets.shift();
          this.boom(t.p, 30, [3, 1.6, 0.6], 5);
          this.kills++;
        }
        for (const t of this.targets) {
          t.p.addScaledVector(t.v, dt);
          if (Math.sin(T * 5 + t.w * 40) > 0.93) this.flash(t.p, 6, [3, 0.4, 0.3], 0.1);
        }
      }
      /* raiders at a station (stage 16): one is knocked out each time the game counts one */
      if (kind === 'defend' && this.job('defend')) {
        const live = foes.filter(c => !c.dead),
          left = this.left('defend'),
          J = this.job('defend');
        if (J.type === 'cstrike') {
          /* a settlement struck (plan item 19, part three): its gun platforms first, then its guardships, one each time the game counts one */
          if (this.csLeft != null && left < this.csLeft) {
            const pl = SETS.list.filter(x => x.plat && !x.dead);
            if (pl.length) this.platDown(pl[0]);
            else if (live.length) this.down(live[0]);
          }
          this.csLeft = left;
        } else if (live.length > left) this.down(live[0]);
      }
      /* every ship: on alert, what her small and her great mounts train on, where her bow should point */
      for (const sh of ships) {
        if (sh.dmg > 70) {
          if (sh.vls) {
            for (const c of sh.vls.pick) sh.S.cells[c].want = 0;
            sh.vls = null;
          }
          sh.alert = false;
          sh.aim = sh.aimS = sh.aimL = null;
          continue;
        } // out of action (her lids shut, her salvo given up)
        sh.alert = true;
        let near = null,
          nd = 2600; // (the ranges grew with the skiffs' distance: the user, 2026-12-17)
        for (const m of this.miss)
          if (m.side === 1 && !m.lure) {
            const d = m.p.distanceTo(sh.slot);
            if (d < nd) {
              nd = d;
              near = m;
            }
          }
        if (!near)
          for (const c of foes) {
            const d = c.pos.distanceTo(sh.slot);
            if (d < nd) {
              nd = d;
              near = c;
            }
          }
        if (!near && this.laid)
          for (const t of this.laid) {
            const d = t.p.distanceTo(sh.slot);
            if (d < 2400 && (!near || d < nd)) {
              nd = d;
              near = t;
            }
          } // mines laid in a fight, or a field on the lane (stage 25)
        if (!near && (kind === 'drill' || kind === 'sweep'))
          for (const t of this.targets) {
            const d = t.p.distanceTo(sh.slot);
            if (d < 2400 && (!near || d < nd)) {
              nd = d;
              near = t;
            }
          }
        sh.tS = near;
        sh.aimS = near ? near.pos || near.p : null;
        let big = base ? { p: this.aimP } : null;
        if (!base || Math.random() < 0) big = null;
        const fo = foes.find(c => c.pos.distanceTo(sh.slot) < 7000);
        if (!big && fo) big = fo;
        if (!big && kind === 'drill') big = this.hulk || this.targets[sh.i % Math.max(1, this.targets.length)] || null;
        sh.tL = big;
        sh.aimL = big ? big.pos || big.p : null;
        const rail = sh.key === 'frigate' || sh.key === 'destroyer';
        sh.aim =
          rail && big && !sh.work && NAV.phase === 'orbit'
            ? (sh.aim || new V3()).subVectors(sh.aimL, sh.slot).normalize()
            : null;
        /* her guns: those that bear and are laid fire */
        const g = sh.S.group;
        let pd = 0;
        if (music) {
          if (bt.high || bt.mid) sh.burstT = 0.24;
          sh.burstT = (sh.burstT || 0) - dt;
        }
        for (const t of sh.S.turrets) {
          if (!t.on) continue;
          const role = t.arm.W.role,
            small = role === 'pd',
            tg = small ? sh.tS : sh.tL;
          if (!tg) continue;
          const tp = tg.pos || tg.p;
          if (small) {
            if (music && !(sh.burstT > 0)) continue;
            if (pd++ >= 3 || (t.cool = (t.cool || 0) - dt) > 0) continue;
            t.cool = 0.07;
            sh.busyT = T;
            sh.S.muzzle(t, _ba).applyQuaternion(g.quaternion).add(g.position);
            const aim = tg.prowler ? this.lead(tg, _ba, 1500, new V3()) : null;
            _bb.subVectors(aim || tp, _ba);
            const d = _bb.length();
            _bb
              .multiplyScalar(1 / d)
              .add(_bd.set(R(-1, 1), R(-1, 1), R(-1, 1)).multiplyScalar(0.012))
              .normalize();
            this.shot(
              _ba,
              _bb,
              1500,
              aim ? d : d * R(0.92, 1.12),
              15,
              0.45,
              this.COL.tracer,
              aim && Math.random() < (this.small(tg) ? 0.06 : 0.35)
                ? this.landOn(tg, aim, this.small(tg) ? 1 : (0.07 / 3) * 2.8, 7)
                : null
            ); // (at a ship: a third of the tracers that reach her are seen to strike, and count for the rest; at a skiff few, each one telling)
            if (tg.under != null) tg.under += 0.07 / 3;
          } else if (role === 'missiles') {
            if (tg.hulk) continue; // (the hulk is the guns')
            t.cool = (t.cool == null ? R(0, 12) : t.cool) - dt;
            if (music ? !bt.mid || (this.midN + t.i + sh.i * 3) % 8 : t.cool > 0) continue;
            t.cool = R(10, 22);
            if (this.miss.filter(m => !m.side && m.tur).length >= 6) continue; // (the launchers' own six: the cells' salvos took them all — the user, 2026-12-18)
            sh.S.muzzle(t, _ba).applyQuaternion(g.quaternion).add(g.position);
            _bb.subVectors(tp, _ba).normalize();
            sh.busyT = T;
            this.flash(_ba, 10 * glow, this.COL.ours, 0.2);
            this.light(_ba, [1, 0.8, 0.55], 1.2, 22, 0.25);
            const m = this.missile(
              _ba,
              sh.S.bore(t, _bb).applyQuaternion(g.quaternion).multiplyScalar(60),
              tg === big && base ? { p: this.aimP.clone() } : tg,
              0
            );
            if (m) {
              m.boost = 0.6;
              m.tur = true;
            } // (out along the launcher's rails first, then on her target: the user, 2026-12-17 — they went into the hull)
          } else {
            const L = t.mount.size === 'L';
            if (t.pend == null) {
              t.cool = (t.cool == null ? R(0, 4) : t.cool) - dt;
              if (music ? !bt.low || (this.lowN + t.i + sh.i) % (L ? 2 : 1) : t.cool > 0) continue;
              t.cool = L ? R(3, 4.5) : R(1.2, 2); // twice the pace it was (the user, 2026-12-17: the guns were seldom seen against the tracers)
              t.pend = music ? 0 : (t.i % 4) * 0.22; // **in turn** (the user, 2026-12-17): a ship's turrets one after another, not all at once (to the music: on the beats, in turn as they come)
            }
            if ((t.pend -= dt) > 0) continue;
            t.pend = null;
            sh.S.muzzle(t, _ba).applyQuaternion(g.quaternion).add(g.position);
            const aim = tg.prowler ? this.lead(tg, _ba, 1100, new V3()) : null;
            _bb.subVectors(aim || tp, _ba);
            const d = _bb.length();
            _bb.multiplyScalar(1 / d);
            sh.busyT = T;
            sh.S.fired(t, t.cool);
            this.gunFlash(_ba, _bb, L, glow, L ? 0.85 * (t.mount.k || 1) : 0.26);
            const hitP = tp
                .clone()
                .add(
                  _bd
                    .set(R(-1, 1), R(-1, 1), R(-1, 1))
                    .multiplyScalar(base ? base.R * 0.05 : tg.hulk ? tg.R * 0.18 : 12)
                ),
              col = this.COL.theirs,
              sz = L ? R(60, 110) : R(24, 44);
            this.shot(
              _ba,
              _bb,
              1100,
              d,
              L ? 30 : 18,
              L ? 1.3 : 0.8,
              this.COL.shell,
              tg === big && base
                ? () => this.boom(hitP, sz * 0.6, col, 5)
                : tg.hulk
                  ? () => this.boom(hitP, sz * 0.3, col, 3)
                  : aim
                    ? this.landOn(tg, aim, this.small(tg) ? 4 : 0.6, sz * 0.3)
                    : null
            );
            if (tg.under != null) tg.under += 0.5;
          }
        }
        /* the railgun in her hull: her bow on the target, a streak, a flash where it lands */
        if (
          rail &&
          kind !== 'ambush' &&
          sh.aim &&
          sh.err < 0.04 &&
          (music ? bt.low && (this.lowN + sh.i * 3) % 8 === 0 : this.due('rail' + sh.i, 8, 15))
        ) {
          _bb.copy(sh.aim);
          _ba.copy(sh.slot).addScaledVector(_bb, sh.S.len / 2 + 4);
          const d = _ba.distanceTo(sh.aimL),
            hitP = sh.aimL.clone(),
            tg = sh.tL;
          this.flash(_ba, 46, this.COL.slug, 0.16);
          this.light(_ba, [0.6, 0.8, 1], 2.5, 60, 0.16);
          if (tg ? tg.prowler || base : base)
            this.note('rail', { wait: 0.2, see: sh, sub: this.what(tg).replace('plat', 'station') });
          this.shot(_ba, _bb, 7000, d, 240, 1.1, this.COL.slug, () => {
            if (tg && tg.sim) this.flash(hitP, 30, this.COL.sim, 0.3);
            else this.boom(hitP, base ? R(70, 110) : 35, this.COL.slug, 8); // (an exercise's ship: a marker's flash — the review, 2026-12-18)
            if (tg && tg.prowler) tg.hurt = (tg.hurt || 0) + 30;
            if (tg && tg.under != null) tg.under += 20;
          });
        }
        /* **a salvo from her cells** (the user, 2026-12-16): the lids open, the missiles leave one after another along the cells, turn on their target, and the lids close.
           At the base; at a skiff of a raid or an ambush too. A ship without cells fires as before, from her side */
        const vt = base ? { p: this.aimP.clone(), base } : sh.tL && sh.tL.prowler ? sh.tL : null,
          C = sh.S.cells;
        if (
          vt &&
          !sh.vls &&
          ((C && C.length) || (base && ['destroyer', 'frigate', 'cruiser', 'battleship'].includes(sh.key))) &&
          (music ? bt.mid && (this.midN + sh.i * 5) % 12 === 0 : this.due('msl' + sh.i, 14, 28))
        ) {
          if (C && C.length) {
            const n = Math.min(C.length, 2 + Math.floor(Math.random() * 3)),
              pick = [...C.keys()].sort(() => Math.random() - 0.5).slice(0, n);
            for (const c of pick) C[c].want = 1;
            sh.vls = { pick, t: 0, k: 0, tg: vt, first: null };
            if (typeof CAM !== 'undefined') CAM.salvo(sh, sh.vls);
            this.note('launch', sh.vls.wait ? { wait: sh.vls.wait - 0.4, see: true } : { wait: 0.8, see: sh }); // (on the screen: as the first one leaves)
          } else {
            _ba.copy(sh.slot).add(_bd.set(0, sh.i % 2 ? -18 : 18, 0));
            this.missile(_ba, _bd.set(0, sh.i % 2 ? -40 : 40, 0), vt, 0);
            this.flash(_ba, 12, this.COL.ours, 0.2);
          }
        }
        if (sh.vls) {
          const V = sh.vls;
          V.t += dt;
          if (V.k < V.pick.length && V.t > (V.wait || 1.0) + V.k * 0.4) {
            const c = V.pick[V.k++],
              gq = sh.S.group.quaternion;
            sh.S.cellAt(c, _ba, _bd);
            _ba.applyQuaternion(gq).add(sh.S.group.position);
            _bd.applyQuaternion(gq);
            const m = this.missile(_ba, _bd.multiplyScalar(45), V.tg, 0);
            if (m) m.cold = true;
            if (m && !V.first) V.first = m;
            this.flash(_ba, 9, [3, 2.6, 2.2], 0.25);
            sh.busyT = T;
          }
          if (V.k >= V.pick.length && V.t > (V.wait || 1.0) + V.k * 0.4 + 2.2) {
            for (const c of V.pick) sh.S.cells[c].want = 0;
            sh.vls = null;
          }
        }
      }
      /* the base's answer: a missile at one of ours; the skiffs' fire on their passes */
      if (base && (music ? bt.mid && this.midN % 6 === 3 : this.due('base', 4.5, 10))) {
        const sh = ships[Math.floor(Math.random() * ships.length)],
          d = _bb.subVectors(sh.slot, base.p).normalize();
        _ba
          .copy(base.p)
          .addScaledVector(d, base.R * 0.45)
          .add(_bd.set(R(-1, 1), R(-1, 1), R(-1, 1)).multiplyScalar(base.R * 0.2));
        this.missile(_ba, d.multiplyScalar(60), sh, 1, sh);
        this.flash(_ba, 22, this.COL.theirs, 0.25);
      }
      /* a stronghold's own guns (plan item 19, part two): its platforms while they stand, its batteries until they are put out */
      const G = F
        ? F.alive.concat(F.f.bat ? [it] : [])
        : it && it.S && it.S.mods && (kind === 'strike' || kind === 'defend') && this.faction() !== 'raiders'
          ? SETS.list.filter(x => (x.plat && !x.dead) || x === it)
          : null; // (plan item 19, part three: a faction's station fought fires its own guns and its platforms')
      if (G)
        for (const g of G) {
          let sh = null,
            nd = 9000;
          for (const s of ships) {
            const d = g.p.distanceTo(s.slot);
            if (d < nd && !(s.dmg > 70)) {
              nd = d;
              sh = s;
            }
          }
          g.aim = sh ? sh.slot : null;
          if (sh) this.heavyFire({ S: g.S, pos: g.p }, sh, nd, music, bt, kind);
        }
      for (const c of foes) {
        let sh = null,
          nd = c.heavy ? 9000 : 4000; // (a heavy's great guns reach farther)
        for (const s of ships) {
          const d = c.pos.distanceTo(s.slot);
          if (d < nd) {
            nd = d;
            sh = s;
          }
        }
        if (c.heavy) {
          c.aimS = c.aimL = sh ? sh.slot : null;
          if (sh) this.heavyFire(c, sh, nd, music, bt, kind);
        } else if (sh && (c.gun = (c.gun || 0) - dt) <= 0) {
          c.gun = c.burst > 0 ? 0.09 : R(1.5, 4);
          c.burst = c.burst > 0 ? c.burst - 1 : 14;
          _bb
            .subVectors(sh.slot, c.pos)
            .normalize()
            .add(_bd.set(R(-1, 1), R(-1, 1), R(-1, 1)).multiplyScalar(0.035))
            .normalize();
          this.shot(c.pos, _bb, 1300, nd * R(0.8, 1.02), 14, 0.45, this.COL.foe, null);
        }
        if (sh && kind !== 'drill' && this.due('fm' + (c.S.group.id % 7), 18, 40))
          this.missile(c.pos, _bd.subVectors(sh.slot, c.pos).normalize().multiplyScalar(80), sh, 1, sh);
        if (
          (c.hurt || 0) >
          (c.tough || (c.tough = this.small(c) ? R(6, 12) : R(22, 60))) *
            (this.small(c) ? Math.min(this.toughK, 1.5) : this.toughK)
        ) {
          if (c.sim) {
            c.simOut = R(12, 20);
            c.hurt = 0;
            c.aimS = c.aimL = null;
            this.flash(c.pos, 26, [3, 2.6, 0.8], 0.5);
            this.simKills = (this.simKills || 0) + 1;
            this.note('ruledout', { wait: 0.6, see: c });
          } else this.down(c);
        } // (an exercise: ruled out for a while — simulated rounds, nothing blows up — then back in)
      }
      /* a friend's cutter fires on what tries the group */
      for (const c of WORK.guests)
        if (c.ally && !c.gone && foes.length) {
          let f = null,
            nd = 6000;
          for (const o of foes) {
            const d = o.pos.distanceTo(c.pos);
            if (d < nd) {
              nd = d;
              f = o;
            }
          }
          if (f && (c.gun = (c.gun || 0) - dt) <= 0) {
            c.gun = c.burst > 0 ? 0.08 : R(1, 2.5);
            c.burst = c.burst > 0 ? c.burst - 1 : 16;
            const aim = this.lead(f, c.pos, 1500, new V3());
            _bb
              .subVectors(aim, c.pos)
              .normalize()
              .add(_bd.set(R(-1, 1), R(-1, 1), R(-1, 1)).multiplyScalar(0.02))
              .normalize();
            this.shot(
              c.pos,
              _bb,
              1500,
              c.pos.distanceTo(aim),
              15,
              0.45,
              this.COL.tracer,
              Math.random() < (this.small(f) ? 0.06 : 0.35)
                ? this.landOn(f, aim, this.small(f) ? 1 : 0.1 / 0.35, 7)
                : null
            ); // (counted where it lands, as ours are: it was as each left the gun — the review, 2026-12-18)
          }
        }
      if (kind === 'drill' || kind === 'sweep')
        this.targets = this.targets.filter(t => {
          if (t.under < t.hp) return true;
          if (t.ax) this.boom(t.p, 30, [3, 1.6, 0.6], 5);
          else this.boom(t.p, 22, this.COL.tracer, 4);
          this.kills++;
          return false;
        });
    }
    /* **mines laid** (stage 25): a field on the lane (`field`: they come streaming past under the burn, from ahead) and those the raiders'
       minelayer puts out in a fight (from her chutes, drifting to the group); the point defense takes them; one that comes within a hull's
       reach bursts on it */
    {
      const L = this.laid || (this.laid = []);
      if (kind === 'field' && FLEET.ships[0]) {
        const bow = _bd.set(1, 0, 0).applyQuaternion(FLEET.ships[0].q);
        if ((this.fieldT = (this.fieldT || 0) - dt) <= 0 && L.length < 12) {
          this.fieldT = R(1.2, 3);
          const a = new V3(0, 1, 0).cross(bow).normalize(),
            b = a.clone().cross(bow).normalize(),
            t = this.mineAt(null);
          t.p
            .copy(bow)
            .multiplyScalar(R(2800, 3600))
            .addScaledVector(a, R(-1, 1) * (FLEET.R + 500))
            .addScaledVector(b, R(-1, 1) * (FLEET.R * 0.6 + 300));
          t.v.copy(bow).multiplyScalar(-R(55, 95)).addScaledVector(a, R(-4, 4));
          t.hp = R(2, 4);
          t.mine = 0;
          t.bow = bow.clone();
          L.push(t);
        }
      }
      if (kind && typeof WORK !== 'undefined')
        for (const c of WORK.guests)
          if (
            c.key === 'minelayer' &&
            !c.dead &&
            !c.gone &&
            L.length < 14 &&
            (c.layT = (c.layT == null ? R(3, 6) : c.layT) - dt) <= 0
          ) {
            c.layT = R(5, 9);
            const t = this.mineAt(null),
              side = _bd.set(0, 0, Math.random() < 0.5 ? -1 : 1).applyQuaternion(c.q);
            t.p.copy(c.pos).addScaledVector(side, 16);
            t.v.copy(c.pos).negate().normalize().multiplyScalar(R(14, 22)).addScaledVector(side, 3);
            t.hp = R(2, 4);
            t.mine = 0;
            L.push(t);
            this.flash(t.p, 8, [3, 0.4, 0.3], 0.2);
            this.note('minelay', { wait: 0.5, see: c });
          } // the minelayer at work: one out of a chute every few seconds
      this.laid = L.filter(t => {
        t.p.addScaledVector(t.v, dt);
        if (Math.sin(T * 5 + t.w * 40) > 0.93) this.flash(t.p, 6, [3, 0.4, 0.3], 0.1);
        if (t.under >= t.hp || (!kind && Math.random() < dt * 0.8)) {
          this.boom(t.p, 30, [3, 1.6, 0.6], 5);
          this.kills++;
          return false;
        } // (the fight over: the point defense clears the last of them, none comes through to a hull — the review, 2026-12-18)
        if (kind)
          for (const sh of ships)
            if (t.p.distanceTo(sh.slot) < sh.S.R * 0.35 + 25) {
              this.boom(t.p, 70, this.COL.theirs, 6);
              this.hitsOnUs++;
              this.note('hit', { wait: 0.5, see: sh, sub: sh.key });
              return false;
            }
        return t.p.length() < 9000 && !(t.bow && t.p.dot(t.bow) < -3500);
      });
    }
    /* decoys: a bright flare drifting off, for some seconds */
    if (this.decoys)
      this.decoys = this.decoys.filter(d => {
        d.t += dt;
        d.p.addScaledVector(d.v, dt);
        if ((d.k -= dt) <= 0) {
          d.k = 0.09;
          this.flash(d.p, 7 + Math.random() * 3, [5, 4.4, 3.4], 0.13);
        }
        return d.t < 9;
      });
    /* what flies */
    /* a streak is never thinner than a pixel and a half nor shorter than a dash, however far the camera (grow) — and **dimmer as it was
       made wider** (the user, 2026-12-21: from afar the tracers looked far thicker than near by — the least was 1.2 mrad whatever the
       lens and the screen: with a long lens, on a large screen, in the isometric view (whose distance was the idle perspective camera's) it
       was several pixels, all of it at full light) */
    let iso = false,
      pxK = 0.0008;
    if (typeof CAM !== 'undefined') {
      const V = CAM.view || CAM.persp,
        hp = Math.max(1, innerHeight * (typeof renderer !== 'undefined' && renderer ? renderer.getPixelRatio() : 1));
      iso = V !== CAM.persp;
      pxK = iso ? (V.top - V.bottom) / hp : (2 * Math.tan((V.fov * DEG) / 2)) / hp;
      V.getWorldPosition(_bcam);
      LOCAL.worldToLocal(_bcam);
    }
    const px = p => (iso ? pxK : p.distanceTo(_bcam) * pxK); // (a pixel's size there, m)
    let n = 0,
      nt = 0;
    const B = this.bolts,
      TR = this.trails,
      put = (p, v, len, w, col, grow, tr, max) => {
        if (tr ? nt >= 700 : n >= this.CAP) return;
        const sp = v.length();
        if (sp < 1e-6) return;
        let k = 1;
        if (grow) {
          const q = px(p),
            wm = q * 1.5;
          if (w < wm) {
            k = Math.max(0.3, Math.sqrt(w / wm));
            w = wm;
          }
          if (grow !== 2) len = Math.max(len, iso ? q * 30 : p.distanceTo(_bcam) * 0.02); // (the dash as it was: by the angle)
        }
        if (max < len) len = max; // (no longer than the way she has come: a tracer's tail began behind the gun — the user, 2026-12-18)
        /* 2: the width only */ _bq.setFromUnitVectors(_bX, _bd.copy(v).multiplyScalar(1 / sp));
        _bp.copy(p).addScaledVector(_bd, -len);
        const M = tr ? TR : B,
          i = tr ? nt++ : n++;
        M.setMatrixAt(i, _bm.compose(_bp, _bq, _bs.set(len, w, w)));
        M.setColorAt(i, _bc.setRGB(col[0] * k, col[1] * k, col[2] * k));
      };
    for (const im of this.bodies) im.count = 0;
    this.miss = this.miss.filter(m => {
      m.t += dt;
      const tp = m.lure ? m.lure.p : m.tgt.slot || m.tgt.pos || m.tgt.p,
        d = _ba.subVectors(tp, m.p),
        dist = d.length();
      d.multiplyScalar(1 / dist);
      const sp = Math.min(460, m.v.length() + 90 * dt);
      if (m.boost > m.t)
        m.v.setLength(sp); // (straight out of her launcher at first)
      else m.v.lerp(_bb.copy(d).multiplyScalar(sp), Math.min(1, 2.2 * dt)).setLength(sp);
      m.p.addScaledVector(m.v, dt);
      const col = m.side ? this.COL.theirs : this.COL.ours;
      _bv.copy(m.v).normalize();
      _bt.copy(m.p).addScaledVector(_bv, -3.4);
      const lit = m.t > (m.cold ? 0.45 : 0);
      /* **her exhaust follows the way she came** (the user, 2026-12-16: it should bend when she turns hard): a point every 8 m of her flight once lit
         (every other frame at her full speed), drawn as straight streaks from one to the next back to 110 m behind her, dimmer and thinner towards
         the tail — a hard turn leaves it curved; a hot flame at her nozzle */
      if (lit) {
        const H = m.hist || (m.hist = []);
        if (!H.length || H[H.length - 1].distanceToSquared(_bt) > 16)
          H.push((H.length >= 30 ? H.shift() : new V3()).copy(_bt));
        let a = _bt,
          run = 0;
        const TL = 110;
        for (let i = H.length - 1; i >= 0 && run < TL; i--) {
          const b = H[i],
            d = _bh.subVectors(a, b);
          let L = d.length();
          if (L > 0.3) {
            L = Math.min(L, TL - run);
            const f = 1 - run / TL,
              k = 0.2 + 0.8 * f;
            _bha2[0] = col[0] * k;
            _bha2[1] = col[1] * k;
            _bha2[2] = col[2] * k;
            put(a, d, L + 0.6, 1.1 * (0.4 + 0.6 * f), _bha2, 2, true);
            run += L;
          }
          a = b;
        }
        put(_bp.copy(_bt), m.v, 5, 1.5, [5, 4.4, 3.6], 2, true);
      } // her exhaust behind her body: lit once she is clear of her cell (a cold launch), never longer than the way she has come — it showed through small hulls (the user)
      {
        const im = this.bodies[m.side ? 1 : 0];
        if (im.count < 20) {
          _bq.setFromUnitVectors(_bX, _bv);
          im.setMatrixAt(im.count++, _bm.compose(_bp.copy(m.p).addScaledVector(_bv, -3.2), _bq, _bs.set(1, 1, 1)));
        }
      }
      if (m.side === 1 ? m.under > m.hp || (m.doom && dist < 260) : m.doom && dist < 420) {
        if (m.sim) this.flash(m.p, 18, this.COL.sim, 0.25);
        else this.boom(m.p, 40, col, 4); // (a simulated round shot down: a marker's flash, no blast — the review, 2026-12-18)
        this.shotDown++;
        if (m.side) this.note('intercept', { wait: 0.5 });
        return false;
      }
      if (m.lure && (dist < 30 || m.t > 40)) {
        if (m.sim) this.flash(m.p, 18, this.COL.sim, 0.25);
        else this.boom(m.p, 45, col, 4);
        this.lured = (this.lured || 0) + 1;
        this.note('lured', { wait: 0.3 });
        return false;
      } // (gone for the decoy: burst on nothing)
      if (m.sim && (dist < (m.side ? 30 + (m.ship ? m.ship.S.len * 0.12 : 0) : 40) || m.t > 40)) {
        this.flash(m.p, 22, this.COL.sim, 0.3);
        if (!m.side && m.tgt.prowler && m.t <= 40) m.tgt.hurt = (m.tgt.hurt || 0) + 14; // (one out of time hit nothing: the review)
        return false;
      } // (an exercise: a simulated round marks the hit, nothing blows up)
      if (!m.lure && (dist < (m.side ? 30 + (m.ship ? m.ship.S.len * 0.12 : 0) : 40) || m.t > 40)) {
        this.boom(m.p, m.side ? 70 : 150, col);
        if (m.side) {
          this.hitsOnUs++;
          this.note('hit', { wait: 0.5, see: m.ship, sub: m.ship && m.ship.key });
        } else if (m.tgt.prowler && m.t <= 40)
          m.tgt.hurt = (m.tgt.hurt || 0) + 14; // (one out of time bursts where it is, on nothing: the review, 2026-12-18)
        else if (m.tgt.under != null && m.t <= 40) m.tgt.under += 6;
        return false;
      }
      return true;
    });
    /* a target drone: a missile's body (theirs) and her drive's streak behind her (no new shader: both are the missiles') */
    if (this.kind === 'drill')
      for (const t of this.targets)
        if (t.run) {
          _bv.copy(t.v).normalize();
          const im = this.bodies[1];
          if (im.count < 20) {
            _bq.setFromUnitVectors(_bX, _bv);
            im.setMatrixAt(im.count++, _bm.compose(_bt.copy(t.p), _bq, _bs.set(1.6, 1.6, 1.6)));
          }
          put(_bt.copy(t.p).addScaledVector(_bv, -6), t.v, 90, 1.6, [3.2, 1.9, 0.9], 2, true);
          put(_bt.copy(t.p).addScaledVector(_bv, -6), t.v, 6, 2.2, [5, 4.4, 3.6], 2, true);
        }
    /* the vents of the damaged: gas streaming from her side */
    for (const sh of FLEET.ships)
      if (sh.dmg > 35) {
        const g = sh.S.group,
          nv = sh.dmg > 70 ? 2 : 1;
        for (let v = 0; v < nv; v++) {
          const a = sh.i * 2.4 + v * 2.1;
          _bb
            .set(0.15 * (v ? -1 : 1), Math.cos(a), Math.sin(a))
            .normalize()
            .applyQuaternion(g.quaternion);
          _ba
            .set((v ? -0.22 : 0.18) * sh.S.len, 0, 0)
            .applyQuaternion(g.quaternion)
            .add(sh.slot)
            .addScaledVector(_bb, 5 + sh.S.len * 0.02);
          /* puffs of white gas, as a gun's flash without its fire (the user): out of her side in a cone, swelling and thinning away */
          const key = sh.i * 2 + v;
          this.ventT = this.ventT || {};
          for (
            this.ventT[key] = (this.ventT[key] || 0) - dt;
            this.ventT[key] < 0;
            this.ventT[key] += 0.07 + Math.random() * 0.05
          )
            this.puff(
              _bp2.copy(_ba).addScaledVector(_bb, 3),
              _bt
                .copy(_bb)
                .add(_bv.set(_bR2(), _bR2(), _bR2()).multiplyScalar(0.28))
                .normalize()
                .multiplyScalar(22 + Math.random() * 26),
              7 + sh.S.len * 0.035 + Math.random() * 5,
              0.9 + Math.random() * 0.6,
              0.18 + Math.random() * 0.12
            );
          if (sh.dmg > 70 && Math.random() < dt * 0.6) this.flash(_ba, 8, [3, 1.6, 0.6], 0.15);
        }
      }
    // a station being evacuated (stage 16, part two): its lights failing, air streaming from three places, now and then a fire's blast
    {
      const E = typeof WORK !== 'undefined' && WORK.scene('evac') && SETS.loc === NAV.loc && SETS.list[0];
      if (E && E.S && E.S.U) {
        this.evacS = E.S;
        E.S.U.lights.value = Math.sin(T * 17) * Math.sin(T * 2.3) > 0.25 ? 0.45 : 0.08;
        const sz = E.box ? E.box.getSize(_bh) : _bh.setScalar(E.R),
          D = [
            [0.3, 1, 0.2],
            [-0.5, -0.8, 0.4],
            [0.9, 0.1, -0.5]
          ];
        D.forEach((d, v) => {
          _bb.set(d[0], d[1], d[2]).normalize();
          _ba
            .set(_bb.x * sz.x * 0.35, _bb.y * sz.y * 0.35, _bb.z * sz.z * 0.35)
            .add(E.p)
            .add(E.box ? E.box.getCenter(_bt) : _bt.set(0, 0, 0)); // (the box is in the station's own frame, about its place)
          for (let k = 0; k < 4; k++) {
            const u = (T * 0.7 + k / 4 + v * 0.33) % 1,
              c = 0.6 * (1 - u);
            put(
              _bp2.copy(_ba).addScaledVector(_bb, 8 + u * 80),
              _bb,
              14 * (1 - u * 0.5),
              1 + u * 3,
              [c, c * 1.05, c * 1.15],
              0,
              true
            );
          }
          if (Math.random() < dt * 0.25) this.boom(_ba, 45, [3, 1.6, 0.6], 3);
        });
      } else if (this.evacS) {
        this.evacS.U.lights.value = 1;
        this.evacS = null;
      }
    }
    /* a ship in distress (stage 16): air streaming from two places, her beacon blinking amber */
    {
      const D = typeof WORK !== 'undefined' && WORK.drifter;
      if (D && D.distress) {
        const g = D.S.group;
        for (let v = 0; v < 2; v++) {
          _bb
            .set(0.2, v ? -1 : 1, 0.3 * v)
            .normalize()
            .applyQuaternion(g.quaternion);
          _ba
            .set((v ? -0.2 : 0.25) * D.S.len, 0, 0)
            .applyQuaternion(g.quaternion)
            .add(D.p)
            .addScaledVector(_bb, D.S.R * 0.15);
          for (let k = 0; k < 4; k++) {
            const u = (T * 0.7 + k / 4 + v * 0.5) % 1,
              c = 0.6 * (1 - u);
            put(
              _bp2.copy(_ba).addScaledVector(_bb, 6 + u * 60),
              _bb,
              12 * (1 - u * 0.5),
              0.8 + u * 2.2,
              [c, c * 1.05, c * 1.15],
              0,
              true
            );
          }
        }
        if (Math.floor(T / 1.4) !== D.blink) {
          D.blink = Math.floor(T / 1.4);
          this.flash(
            _ba
              .set(0, D.S.R * 0.3, 0)
              .applyQuaternion(g.quaternion)
              .add(D.p),
            22,
            [4, 2.2, 0.4],
            0.35
          );
        }
      }
    }
    for (const im of this.mines) im.count = 0;
    if (kind === 'sweep')
      for (const t of this.targets)
        if (t.ax) {
          const im = this.mines[t.mine];
          if (im.count < 16) {
            _bq.setFromAxisAngle(t.ax, t.w * T);
            im.setMatrixAt(im.count++, _bm.compose(t.p, _bq, _bs.set(1, 1, 1)));
          }
        }
    for (const t of this.laid || []) {
      const im = this.mines[0];
      if (im.count < 16) {
        _bq.setFromAxisAngle(t.ax, t.w * T);
        im.setMatrixAt(im.count++, _bm.compose(t.p, _bq, _bs.set(1, 1, 1)));
      }
    } // (stage 25: laid in a fight, or a field on the lane)
    // a base's wreckage tumbling away for a minute, its rock's shards drifting apart
    if (this.wreck)
      for (const d of this.wreck) {
        d.p.addScaledVector(d.v, dt);
        d.t += dt;
        const im = this.mines[1];
        if (d.t < 60 && im.count < 16) {
          _bq.setFromAxisAngle(d.ax, d.w * d.t);
          im.setMatrixAt(im.count++, _bm.compose(d.p, _bq, _bs.setScalar(d.s)));
        }
      }
    /* a ship blown apart: blasts along her, one after another (`down`) */
    if (this.chains)
      this.chains = this.chains.filter(ch => {
        ch.t += dt;
        if (ch.k < ch.n && ch.t > 0.3 + ch.k * 0.4) {
          ch.k++;
          const c = ch.c;
          this.boom(
            _bd
              .set(_bR2(), _bR2(), _bR2())
              .multiplyScalar(c.S.R * 0.35)
              .add(c.pos)
              .clone(),
            Math.max(50, c.S.R * 0.8),
            this.COL.theirs,
            6
          );
        }
        return ch.k < ch.n && !ch.c.gone;
      });
    /* a ship's pieces (apart from a base's shards: those are counted for its rock) */
    if (this.pieces) {
      this.pieces = this.pieces.filter(s => FLEET.T < s.until && s.m.parent);
      for (const s of this.pieces) {
        s.m.position.addScaledVector(s.v, dt);
        s.m.rotateOnAxis(s.ax, s.w * dt);
      }
    }
    if (this.shards)
      for (const s of this.shards)
        if (s.m.visible) {
          s.m.position.addScaledVector(s.v, dt);
          s.m.rotateOnAxis(s.ax, s.w * dt);
        }
    for (const im of this.mines) if (im.count) im.instanceMatrix.needsUpdate = true;
    /* the shots last (the review, 2026-12-17): at the cap it is the farthest tracers that go, not the missiles' trails or the vents */
    this.shots = this.shots.filter(s => {
      s.p.addScaledVector(s.v, dt);
      if ((s.life -= dt) <= 0) {
        if (s.hit) s.hit(s.p);
        return false;
      }
      if (s.frag) {
        const k = s.life / s.life0;
        put(s.p, s.v, s.len, s.w, _bh.set(s.col[0] * k, s.col[1] * k, s.col[2] * k).toArray(_bha), 2);
        return true;
      } /* a fragment: no head, no dash grown with distance, dimmer as it dies */
      const way = s.p0 ? s.p.distanceTo(s.p0) : Infinity;
      put(s.p, s.v, s.len, s.w, s.col, true, false, way);
      if (s.len < 100 && (iso ? px(s.p) * 30 : s.p.distanceTo(_bcam) * 0.02) < s.len * 0.6)
        put(
          s.p,
          s.v,
          s.len * 0.22,
          s.w * 2.4,
          _bh.set(s.col[0] * 1.6, s.col[1] * 1.5, s.col[2] * 1.4).toArray(_bha),
          true,
          false,
          way
        );
      return true;
    }); // a hot head on every shell and tracer near enough for it to show
    bt.low = bt.mid = bt.high = 0;
    B.count = n;
    if (n) {
      B.instanceMatrix.needsUpdate = true;
      B.instanceColor.needsUpdate = true;
    }
    TR.count = nt;
    if (nt) {
      TR.instanceMatrix.needsUpdate = true;
      TR.instanceColor.needsUpdate = true;
    }
    for (const im of this.bodies) if (im.count) im.instanceMatrix.needsUpdate = true;
    this.lightHulls(dt);
    if (this.fires) {
      if (this.fireWarm > 0 && --this.fireWarm === 0) for (const f of this.fires) if (f.t <= 0) f.s.visible = false; // (drawn once under the splash)
      for (const f of this.fires)
        if (f.t > 0) {
          f.t -= dt;
          if (f.v) f.s.position.addScaledVector(f.v, dt);
          const a = clamp(1 - f.t / f.life, 0, 1);
          f.age.value = a;
          f.s.scale.setScalar(f.size * (0.5 + 0.5 * Math.sqrt(a)));
          f.s.visible = f.t > 0;
        }
    }
    for (const f of this.puffs || [])
      if (f.t > 0) {
        f.t -= dt;
        f.s.position.addScaledVector(f.v, dt);
        const k = Math.max(0, f.t / f.life);
        f.s.scale.setScalar(f.size * (0.35 + 1.4 * (1 - k)));
        f.s.material.opacity = k * k;
        f.s.visible = f.t > 0;
      } // (a vent's puff: it swells as it thins)
    for (const f of this.flashes)
      if (f.t > 0) {
        f.t -= dt;
        if (f.v) f.s.position.addScaledVector(f.v, dt);
        const k = Math.max(0, f.t / f.life);
        f.s.scale.setScalar(f.size * (1.25 - 0.5 * k));
        f.s.material.opacity = k;
        f.s.visible = f.t > 0;
      }
  }
};
const _blq = new THREE.Quaternion(),
  _bR2 = () => Math.random() * 2 - 1,
  _bha2 = [0, 0, 0],
  _bv = new V3(),
  _bh2 = new V3(),
  _bt = new V3(),
  _bcam = new V3(),
  _bh = new V3(),
  _bha = [0, 0, 0],
  _bp2 = new V3(),
  _ba = new V3(),
  _bb = new V3(),
  _bd = new V3(),
  _bp = new V3(),
  _bs = new V3(),
  _bX = new V3(1, 0, 0),
  _bq = new THREE.Quaternion(),
  _bm = new THREE.Matrix4(),
  _bc = new THREE.Color();

/* ===== Markers on what fights the group (the user, 2026-12-16; the property `markers`, ?marks=0): a thin diamond round each enemy ship, the base
   and the drill's targets, the name and the range under them. DOM over the picture, placed every frame from the near camera; never a click. ===== */
const MARKS = {
  el: null,
  pool: [],
  init() {
    const el = (this.el = document.createElement('div'));
    el.id = 'marks';
    document.body.appendChild(el);
  },
  list() {
    const B = BATTLE,
      out = [],
      iso = CFG.cam === 'iso';
    /* **in the isometric view: ours and our allies too** (the user, 2026-12-18; each its own property): our ships by their names, blue; an
       ally fighting beside the group, the haulers it escorts, green — with the range */
    if (iso && CFG.marksOwn !== false)
      FLEET.ships.forEach((sh, i) => {
        const s = SIM.on && SIM.S && SIM.S.ships[i],
          cls = (SHIPS[sh.key] ? SHIPS[sh.key].name : sh.key).toUpperCase();
        out.push({ p: sh.slot, R: sh.S.R, name: s && s.name ? s.name.toUpperCase() : cls, own: true }); // (her name; her class without the game)
      });
    if (iso && CFG.marksAlly !== false && typeof WORK !== 'undefined')
      for (const c of WORK.guests)
        if (!c.gone && !c.dead && c.S && (c.ally || c.role === 'escort' || c.role === 'convoy'))
          out.push({ p: c.pos, R: c.S.R, name: (SHIPS[c.key] ? SHIPS[c.key].name : c.key).toUpperCase(), ally: true });
    if (!B.on || CFG.marks === false) return out;
    for (const c of B.foes())
      out.push({
        p: c.pos,
        R: c.S.R,
        name: (c.sim ? `TF ${c.tf} · ` : '') + (SHIPS[c.key] ? SHIPS[c.key].name : c.key).toUpperCase(),
        foe: !c.sim
      }); // (an exercise's other group: its number, not marked as the enemy — stage 26)
    const it = B.kind === 'strike' && SETS.loc === NAV.loc && SETS.list[0],
      L = LOCATIONS[NAV.loc];
    if (it)
      out.push({
        p: it.p,
        R: it.R * 0.6,
        name:
          B.cov() && L
            ? L.name.split(',')[0].toUpperCase()
            : L && L.set === 'fort'
              ? 'RAIDER STRONGHOLD'
              : L && L.set === 'hideout'
                ? 'RAIDER HIDEOUT'
                : L && L.set === 'raft'
                  ? 'RAIDER RAFT'
                  : 'RAIDER BASE',
        foe: true,
        base: true
      });
    if (it && L && L.set === 'fort')
      for (const s of SETS.list) if (s.plat && !s.dead) out.push({ p: s.p, R: s.R, name: 'GUN PLATFORM', foe: true });
    if (B.kind === 'drill') for (const t of B.targets) out.push({ p: t.p, R: 6, name: 'TARGET', foe: false });
    if (B.kind === 'drill' && B.hulk) out.push({ p: B.hulk.p, R: B.hulk.R * 0.3, name: 'TARGET HULK', foe: false });
    return out;
  },
  update() {
    if (!this.el) return;
    const L = this.list(),
      iso = CFG.cam === 'iso',
      P = iso ? CAM.ortho : CAM.persp,
      F = FLEET.ships[0],
      h = iso ? innerHeight / Math.max(1, P.top - P.bottom) : innerHeight / 2 / Math.tan((P.fov * DEG) / 2), // (iso: pixels a metre)
      tbY = (CFG.tb || 0) / Math.max(1, innerHeight),
      hy = 0.86 - tbY,
      at = [];
    if (L.length) {
      LOCAL.updateMatrixWorld();
      P.updateMatrixWorld();
    } // the camera as it will be drawn (js/main.js frame: once a frame, just before it is)
    if (L.length && !(CAM.fade < 0.5))
      for (const m of L) {
        _mk.copy(m.p);
        LOCAL.localToWorld(_mk);
        const d = _mk.distanceTo(P.position);
        _mk.project(P);
        /* the isometric frame holds the group: the enemy out of it is marked at the edge, the way it lies (the user, 2026-12-18) */
        _mk.y -= tbY;
        const edge = iso && !m.own && (Math.abs(_mk.x) > 0.94 || Math.abs(_mk.y) > hy);
        if (edge) {
          const k = Math.max(Math.abs(_mk.x) / 0.94, Math.abs(_mk.y) / hy);
          _mk.x /= k;
          _mk.y /= k;
        }
        _mk.y += tbY; // (the frame's lower edge above the taskbar: CFG.tb)
        if (_mk.z > 1 || Math.abs(_mk.x) > 1.1 || Math.abs(_mk.y) > 1.1) continue;
        at.push({
          m,
          edge,
          side: m.own ? 'own' : m.ally ? 'ally' : m.foe ? 'foe' : 'tgt',
          x: ((_mk.x + 1) / 2) * innerWidth,
          y: ((1 - _mk.y) / 2) * innerHeight,
          r: edge
            ? 6
            : iso && (m.own || m.ally)
              ? 8
              : clamp(iso ? m.R * h * 0.9 : (m.R / Math.max(1, d)) * h * 1.3, 10, 140), // (ours and allies in the isometric view: a small diamond each, one size)
          rg: F ? m.p.distanceTo(F.slot) : d,
          n: 1
        });
      }
    /* **marks too close together are one** (the isometric view; the user, 2026-12-18): of one side, each within 48 px of another of them — the largest named and
       how many more ("FLAGSHIP-DOCK +3", "3 × RAIDER SKIFF"), at their middle, the nearest's range */
    const show = [];
    if (iso)
      for (const a of at) {
        if (a.in || a.m.base) {
          if (a.m.base) show.push(a);
          continue;
        }
        const g = [a];
        a.in = true;
        for (let i = 0; i < g.length; i++)
          for (const b of at)
            if (!b.in && !b.m.base && b.side === a.side && Math.hypot(b.x - g[i].x, b.y - g[i].y) < 48) {
              b.in = true;
              g.push(b);
            } // (a chain: one near any of them is one of them)
        if (g.length < 2) {
          show.push(a);
          continue;
        }
        g.sort((u, v) => v.m.R - u.m.R);
        const same = g.every(b => b.m.name === g[0].m.name);
        show.push({
          m: Object.assign({}, g[0].m, {
            name: same ? `${g.length} × ${g[0].m.name}` : `${g[0].m.name} +${g.length - 1}`
          }),
          side: a.side,
          edge: g.every(b => b.edge),
          x: g.reduce((s, b) => s + b.x, 0) / g.length,
          y: g.reduce((s, b) => s + b.y, 0) / g.length,
          r: Math.max(...g.map(b => b.r)) + 2,
          rg: Math.min(...g.map(b => b.rg)),
          n: g.length
        });
      }
    else show.push(...at);
    let n = 0;
    const taken = []; // (the isometric view's words placed so far: one that would lie over another goes lower)
    for (const a of show) {
      const { m, x, y, r, edge } = a,
        e = this.pool[n] || (this.pool[n] = this.make());
      n++;
      const tf = `translate(${(x - r).toFixed(1)}px, ${(y - r).toFixed(1)}px)`,
        wd = (2 * r).toFixed(0) + 'px',
        cl =
          'mk' +
          (a.side === 'foe' ? '' : ' ' + a.side) +
          (m.base ? ' base' : '') +
          (edge ? ' edge' : '') +
          (a.n > 1 ? ' many' : ''); /* written only when changed: each write costs the page a restyle */
      if (e.style.display) e.style.display = '';
      if (e._tf !== tf) e.style.transform = e._tf = tf;
      if (e._wd !== wd) e.style.width = e.style.height = e._wd = wd;
      if (e.className !== cl) e.className = cl;
      const rg = a.rg,
        txt = m.own
          ? m.name
          : `${m.name} · ${rg < 1000 ? Math.round(rg / 10) * 10 + ' m' : (rg / 1000).toFixed(1) + ' km'}`; // (ours: the name alone)
      if (e.lastChild.textContent !== txt) e.lastChild.textContent = txt;
      let dy = 0;
      if (iso) {
        const w = txt.length * 7.4 + 6,
          ty = y + r + 12;
        for (
          let k = 0;
          k < 8 && taken.some(b => Math.abs(b[0] - x) < (b[2] + w) / 2 && Math.abs(b[1] - (ty + dy)) < 12);
          k++
        )
          dy += 12;
        taken.push([x, ty + dy, w]);
      }
      const my = m.base ? '' : 12 + dy + 'px'; // (a base's words stand on it, as the sheet has them: the review, 2026-12-18)
      if (e._my !== my) {
        e._my = my;
        e.lastChild.style.marginTop = my;
        e.children[1].style.height = my ? 10 + dy + 'px' : '';
      }
    }
    for (let i = n; i < this.pool.length; i++)
      if (this.pool[i].style.display !== 'none') this.pool[i].style.display = 'none';
  },
  make() {
    const e = document.createElement('div');
    e.className = 'mk';
    e.innerHTML = '<i></i><u></u><b></b>';
    this.el.appendChild(e);
    return e;
  } // the diamond, the leader down to the words, the words
};
const _mk = new V3();
