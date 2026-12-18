'use strict';
/* ===== The showroom: one ship on a dark ground, lit as in space (showroom.html) =====
   ?s=frigate  ?az=35 ?el=18 ?d=2.3 (the camera: round, up, how many of the ship's radii away)  ?drive=1  ?heat=1  ?alert=1
   ?lineup=1 (every class side by side to one scale; =earth / civil / raiders / consortium / covenant: one side's)
   ?fill=1 (a studio's fill light: the shapes read; 0: the hard light of space)  ?spin=0  ?sun=40,35 (the Sun's azimuth and height)
   ?look=x,y,z (what the camera looks at, metres in the ship's frame: close-ups)  ?t=20 (seconds run before the first frame)
   Buttons do the same; no wheel and no keyboard, as in the wallpaper. The globals the tests' harness drives are here too. */
const QS = QS0,
  MAPS = {};
let renderer,
  scene,
  camera,
  sun,
  fill,
  ship,
  T = 0,
  shadersAll = false,
  lastMs = 0;
const SHOW = {
  key: QS.get('s') || 'frigate',
  az: parseFloat(QS.get('az') || '35'),
  el: parseFloat(QS.get('el') || '18'),
  d: parseFloat(QS.get('d') || '2.3'),
  drive: QS.get('drive') === '1' ? 1 : 0,
  alert: QS.get('alert') === '1',
  refit: parseInt(QS.get('refit') || '0', 10),
  seed: parseInt(QS.get('seed') || '1', 10),
  fill: QS.get('fill') === '1',
  spin: QS.get('spin') === '1',
  lineup: QS.get('lineup') || '',
  all: [],
  sun: (QS.get('sun') || '55,32').split(',').map(Number),
  look: (QS.get('look') || '0,0,0').split(',').map(Number),
  ready: false,
  info: '',
  rp: null,
  VIEWS: [
    ['3/4 BOW', 35, 18, 2.3],
    ['SIDE', 90, 4, 2.2],
    ['3/4 STERN', 150, 14, 2.4],
    ['TOP', 90, 80, 2.4],
    ['BOW', 8, 6, 1.5],
    ['STERN', 172, 8, 1.6]
  ],
  view: 0,
  load() {
    for (const s of this.all) s.dispose();
    this.all = [];
    if (this.lineup) {
      // ?lineup=1: every class side by side, bows in line, the largest at the back — the sizes against each other
      const keys = Object.keys(SHIPS).filter(k => this.lineup === '1' || SHIPS[k].who.toLowerCase() === this.lineup),
        built = keys.map(k => buildShip(k)).sort((a, b) => b.len - a.len);
      let z = 0,
        far = 0;
      const box = new THREE.Box3();
      for (const s of built) {
        box.setFromObject(s.group);
        const w = Math.min(box.max.z - box.min.z, s.len * 0.5 + 20);
        z += w / 2 + 14;
        s.group.position.set(-box.max.x, 0, z);
        z += w / 2;
        far = Math.max(far, s.len);
        scene.add(s.group);
        this.all.push(s);
      }
      for (const s of this.all) s.group.position.z -= z / 2;
      ship = {
        group: new THREE.Group(),
        turrets: [],
        plumes: [],
        lamps: [],
        R: Math.hypot(z, far) * 0.5,
        name: 'Line-up',
        len: far,
        tris: built.reduce((a, s) => a + s.tris, 0),
        meshes: built.reduce((a, s) => a + s.meshes, 0),
        tick: (dt, st) => {
          for (const s of built) s.tick(dt, st);
        }
      };
      this.look = [-far * 0.36, 0, 0];
    } else {
      ship = STATIONS[this.key]
        ? STATIONS[this.key].build(null, this.seed, { shape: QS.get('shape') })
        : buildShip(this.key);
      scene.add(ship.group);
      this.all.push(ship);
    } // a station or the den too (js/stations.js): ?s=yard
    for (let i = 0; i < this.refit; i++) for (const s of this.all) s.refitAll(); // ?refit=1: the other weapons
    const R = ship.R,
      c = sun.shadow.camera;
    Object.assign(c, { left: -R, right: R, top: R, bottom: -R, near: 10, far: R * 6 });
    c.updateProjectionMatrix();
    this.info = this.lineup
      ? `${this.all.length} CLASSES, ${this.all[this.all.length - 1].len.toFixed(0)} – ${ship.len.toFixed(0)} m · ${ship.tris} triangles · ${ship.meshes} meshes`
      : `${ship.name.toUpperCase()} (${(SHIPS[this.key] || STATIONS[this.key] || SHIPS.frigate).who}) · ${ship.len.toFixed(0)} m · ${ship.tris} triangles · ${ship.meshes} meshes`;
    if (!this.lineup && ship.mods) this.info += ` · variant ${this.seed} · ` + ship.mods.map(m => m.mod).join(' + ');
    if (!this.lineup && ship.plan && ship.plan.sites)
      this.info += ` · variant ${this.seed} · ${ship.sites} sites` + (ship.quarry ? ' · a quarry' : '');
    document.getElementById('info').textContent = this.info;
  },
  place() {
    const R = ship.R,
      a = this.az * DEG,
      e = this.el * DEG,
      d = this.d * R,
      L = this.look; // az 0: from dead ahead; 90: from the starboard beam
    camera.position.set(
      L[0] + Math.cos(e) * Math.cos(a) * d,
      L[1] + Math.sin(e) * d,
      L[2] + Math.cos(e) * Math.sin(a) * d
    );
    camera.lookAt(L[0], L[1], L[2]);
    camera.near = Math.max(0.5, d - R * 1.6);
    camera.far = d + R * 12;
    camera.updateProjectionMatrix();
    const sa = this.sun[0] * DEG,
      se = this.sun[1] * DEG;
    sun.position.set(Math.cos(se) * Math.cos(sa), Math.sin(se), Math.cos(se) * Math.sin(sa)).multiplyScalar(R * 3);
    sun.target.position.set(0, 0, 0);
    fill.intensity = this.fill ? 0.9 : 0.03;
  },
  buttons() {
    const el = document.getElementById('showbtns'),
      B = (t, fn, on) => {
        const b = document.createElement('button');
        b.textContent = t;
        if (on) b.className = 'on';
        b.onclick = () => {
          fn();
          this.buttons();
        };
        el.appendChild(b);
      };
    el.textContent = '';
    let who = '';
    for (const k in SHIPS) {
      if (SHIPS[k].who !== who) {
        who = SHIPS[k].who;
        const l = document.createElement('span');
        l.textContent = who.toUpperCase();
        el.appendChild(l);
      }
      B(
        SHIPS[k].name.toUpperCase(),
        () => {
          this.key = k;
          this.lineup = '';
          this.look = [0, 0, 0];
          this.load();
        },
        !this.lineup && k === this.key
      );
    }
    {
      const l = document.createElement('span');
      l.textContent = 'STATIONS';
      el.appendChild(l);
      for (const k in STATIONS)
        B(
          STATIONS[k].name.toUpperCase(),
          () => {
            this.key = k;
            this.lineup = '';
            this.seed = 1;
            this.look = [0, 0, 0];
            this.load();
          },
          !this.lineup && k === this.key
        );
    }
    const br = document.createElement('i');
    el.appendChild(br);
    if (STATIONS[this.key] && !this.lineup)
      B('VARIANT ' + this.seed, () => {
        this.seed = (this.seed % 9) + 1;
        this.load();
      }); // the same type from another seed: another station
    B(
      'LINE-UP',
      () => {
        this.lineup = this.lineup ? '' : '1';
        this.look = [0, 0, 0];
        this.load();
        if (this.lineup) {
          this.az = 14;
          this.el = 56;
          this.d = 2.0;
        }
      },
      !!this.lineup
    );
    B('VIEW: ' + this.VIEWS[this.view][0], () => {
      this.view = (this.view + 1) % this.VIEWS.length;
      const v = this.VIEWS[this.view];
      this.az = v[1];
      this.el = v[2];
      this.d = v[3];
      this.look = [0, 0, 0];
    });
    B('◀', () => {
      this.az -= 15;
    });
    B('▶', () => {
      this.az += 15;
    });
    B('▲', () => {
      this.el = Math.min(88, this.el + 10);
    });
    B('▼', () => {
      this.el = Math.max(-88, this.el - 10);
    });
    B('+', () => {
      this.d = Math.max(0.3, this.d * 0.8);
    });
    B('−', () => {
      this.d = Math.min(8, this.d * 1.25);
    });
    B('REFIT', () => {
      for (const s of this.all) s.refitAll();
    }); // every mount takes the next weapon of its size
    B(
      'DRIVE',
      () => {
        this.drive = this.drive ? 0 : 1;
      },
      !!this.drive
    );
    B(
      'ALERT',
      () => {
        this.alert = !this.alert;
      },
      this.alert
    );
    B(
      'FILL LIGHT',
      () => {
        this.fill = !this.fill;
      },
      this.fill
    );
    B(
      'SPIN',
      () => {
        this.spin = !this.spin;
      },
      this.spin
    );
  }
};
function step(dt) {
  T += dt;
  SKY.time.value = T;
  if (SHOW.spin) SHOW.az += dt * 6;
  ship.tick(dt, { drive: SHOW.drive, alert: SHOW.alert, T });
  SHOW.place();
}
function renderFrame() {
  SHOW.rp.render();
}
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
function frame(ms) {
  const el = clamp((ms - lastMs) / 1000, 0, 0.1);
  lastMs = ms;
  step(el);
  renderFrame();
}
(function init() {
  renderer = new THREE.WebGPURenderer({
    canvas: document.getElementById('c'),
    antialias: false,
    depth: false,
    powerPreference: 'high-performance',
    forceWebGL: QS.get('gl') === 'webgl2'
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, CFG.dpr));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050608);
  camera = new THREE.PerspectiveCamera(28, 1, 1, 5000);
  sun = new THREE.DirectionalLight(0xfff4e6, 3.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(CFG.low ? 2048 : 4096, CFG.low ? 2048 : 4096);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.06;
  scene.add(sun, sun.target);
  fill = new THREE.HemisphereLight(0xb8c6dc, 0x4a4e58, 0.03);
  scene.add(fill);
  SHOW.load();
  SHOW.buttons();
  addEventListener('resize', resize);
  resize();
  const pass = THREE.TSL.pass(scene, camera, { samples: CFG.samples }),
    bloom = THREE.bloom(pass, 0.6, 0.45, 1.6);
  bloom.smoothWidth.value = 0.6;
  SHOW.rp = new THREE.RenderPipeline(renderer);
  SHOW.rp.outputNode = pass.add(bloom);
  for (let t = parseFloat(QS.get('t') || '0'); t > 0; t -= 0.05) step(0.05);
  step(0);
  renderer
    .init()
    .then(() => pass.compileAsync(renderer))
    .catch(e => console.warn('shader warm-up failed', e))
    .then(() => {
      renderFrame();
      shadersAll = SHOW.ready = true;
      renderer.setAnimationLoop(frame);
    });
})();
