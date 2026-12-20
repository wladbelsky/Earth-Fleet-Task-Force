'use strict';
/* ===== Renderer, the two scenes, the render pipeline, the main loop, Wallpaper Engine properties =====
   The machinery round the frame is ../pit-wall's (the newest of the siblings): the canvas has no multisampling and no
   depth (each scene pass multisamples itself, CFG.samples), colour management with ACES at the end, the frame limit
   (VSYNC), the resolution that follows the frame rate (RES), the quality measured on an unknown card (AUTOQ), every
   shader made under the splash and a few frames waited for (warm, settle), perfReport / ?perf=N. */
let renderer,
  nearScene,
  sunLight,
  hemi,
  probe = null;
let T = 0,
  paused = false,
  fpsLimit = CFG.low ? 30 : 60,
  lastMs = 0,
  ready = false,
  shadersReady = false,
  shadersAll = false;
let EPOCH0 = Date.now(); // the date at the start (?date= sets another); from there on the date is the navigator's (NAV.ms): real time in orbit, days a second on a transfer

/* ---- URL test parameters (browser preview) ---- */
const QS = QS0;
if (QS.has('loc')) CFG.loc = QS.get('loc');
if (QS.has('cam')) CFG.cam = QS.get('cam');
if (QS.has('zoom')) CFG.zoom = parseFloat(QS.get('zoom'));
if (QS.has('az')) CFG.isoAngle = parseFloat(QS.get('az'));
if (QS.has('iso')) CFG.isoMode = QS.get('iso');
if (QS.has('shotlen')) CFG.shot = parseFloat(QS.get('shotlen'));
if (QS.has('bloom')) CFG.bloom = QS.get('bloom') !== '0';
if (QS.has('date')) {
  const d = Date.parse(QS.get('date'));
  if (Number.isFinite(d)) EPOCH0 = d;
}
if (QS.has('fps')) fpsLimit = parseFloat(QS.get('fps')) || 0; // 0: no limit (to measure)
const TIME_SCALE = Math.max(1, Math.round(parseFloat(QS.get('ts') || '1')));
/* the group: ?group=flagship,frigate,… (?ship=frigate: one ship, as stage 2's sheets ask); ?probe=1: none. Where it goes: ?tour=0 stays,
   ?to=mars leaves for there at once, ?stay=60 the seconds in orbit between trips, ?pace=0.3 a transfer's screen time ×; ?drive=1 the drives lit in orbit (sheets) */
const SAVED0 =
  !QS.has('group') && !QS.has('ship') && QS.get('sim') !== '0' && QS.get('probe') !== '1' && !QS.has('to')
    ? SAVE.read()
    : null;
const GROUP =
  QS.get('probe') === '1'
    ? []
    : SAVED0 && SAVED0.ships && SAVED0.ships.length && SAVED0.ships.every(s => SHIPS[s.key])
      ? SAVED0.ships.map(s => s.key)
      : (QS.get('group') || QS.get('ship') || 'flagship,destroyer,frigate,frigate,corvette,tanker,miner')
          .split(',')
          .filter(k => SHIPS[k]);
if (QS.has('tour')) NAV.tour = QS.get('tour') !== '0';
if (QS.has('stay')) NAV.stay = parseFloat(QS.get('stay')) || 150;
if (QS.has('pace')) {
  NAV.pace = clamp(parseFloat(QS.get('pace')) || 1, 0.05, 4);
  SIM.cine = true;
}
if (QS.has('map')) CFG.map = QS.get('map') !== '0';
if (QS.has('marks')) CFG.marks = QS.get('marks') !== '0';
if (QS.has('marksown')) CFG.marksOwn = QS.get('marksown') !== '0';
if (QS.has('marksally')) CFG.marksAlly = QS.get('marksally') !== '0';
if (QS.has('ui')) CFG.ui = QS.get('ui') !== '0';
/* the room at the bottom for Windows' taskbar: the interface, the map and the marks end above it; the picture stays full (?tb=48 to see it in a browser) */
function setTaskbar(v) {
  CFG.tb = Math.max(0, Math.min(200, +v || 0));
  document.documentElement.style.setProperty('--tb', CFG.tb + 'px');
  if (typeof MAP !== 'undefined' && MAP.on) MAP.size();
}
if (QS.has('tb')) setTaskbar(QS.get('tb'));
SIM.on = QS.get('sim') !== '0' && QS.get('probe') !== '1' && !QS.has('to'); // the game (?sim=0: none — the group tours, or stays with ?tour=0)
FLEET.force = QS.get('drive') === '1';

/* ---- Wallpaper Engine properties ---- */
window.wallpaperPropertyListener = {
  applyUserProperties(p, src) {
    if (src !== 'web') CFG.we = true; // 'web': js/settings.js, the settings of a browser
    const has = k => p[k] !== undefined && p[k] !== null;
    if (has('camera')) CFG.cam = p.camera.value;
    if (has('shotlength')) CFG.shot = p.shotlength.value;
    if (has('zoom')) CFG.zoom = p.zoom.value;
    if (has('isocamera')) CFG.isoMode = p.isocamera.value;
    if (has('cameraangle')) CFG.isoAngle = p.cameraangle.value;
    if (has('rotationspeed')) CFG.isoSpeed = p.rotationspeed.value;
    if (has('timescale')) {
      const r = parseInt(p.timescale.value) || 1;
      if (SIM.S) SIM.setRate(r);
      else CFG.rate = r;
    }
    if (has('audiosensitivity')) CFG.sens = +p.audiosensitivity.value || 100;
    if (has('music')) CFG.music = !!p.music.value;
    if (has('xo') && SIM.S) {
      SIM.S.xo = !!p.xo.value;
      SIM.dirty = 1;
    } else if (has('xo')) CFG.xo = !!p.xo.value;
    if (has('interface')) CFG.ui = !!p.interface.value;
    if (has('autohide')) CFG.autohide = !!p.autohide.value; // (off unless asked for: the user, 2026-12-19)
    if (has('taskbar') && src !== 'web') setTaskbar(p.taskbar.value); // Windows' taskbar lies over a wallpaper: the interface and the map keep above it (the user, 2026-12-19)
    if (has('routemap')) CFG.map = !!p.routemap.value;
    if (has('markers')) CFG.marks = !!p.markers.value;
    if (has('markersown')) CFG.marksOwn = !!p.markersown.value; // (in the isometric view: the user, 2026-12-18)
    if (has('markersally')) CFG.marksAlly = !!p.markersally.value;
    if (has('savecode') && src !== 'web') SAVEIO.prop(p.savecode.value); // a save code pasted: offered once the game is up (js/transfer.js)
    if (has('timecontrols')) CFG.timectl = !!p.timecontrols.value; // TIME and SKIP in the menu: hidden unless asked for (the user, 2026-12-15)
    if (has('bloom')) CFG.bloom = p.bloom.value && CFG.perf.bloom !== false;
    if (has('quality')) {
      // the presets build the sky and the spheres: a change starts the page again (kept, since WE gives its properties once)
      const q = ['auto', 'low', 'high'].includes(p.quality.value) ? p.quality.value : 'auto';
      let was = null;
      try {
        was = localStorage.getItem('eftf.quality');
        localStorage.setItem('eftf.quality', q);
      } catch (e) {
        /* no storage */
      }
      if (!QS.has('q') && q !== (was || 'auto') && q !== CFG.quality) {
        location.reload();
        return;
      }
    }
    applySettings();
  },
  applyGeneralProperties(p) {
    if (p.fps !== undefined) fpsLimit = p.fps;
  },
  setPaused(v) {
    paused = v;
  }
};
function applySettings() {
  if (!ready) return;
  CAM.setMode(CFG.cam);
  updatePipeline();
  resize();
  CHART.show();
  UI.show();
}
/* the group put at a place at once (`?loc=`, the tests): no transfer */
function jumpTo(loc) {
  NAV.jump(loc);
  const maps = SPACE.setLocation(NAV.loc);
  SETS.at(NAV.loc);
  CAM.shot = null;
  CAM.seen = '';
  return maps;
}

/* ---- init: the far scene is built once the maps are in (none: at once), then the renderer, then the shaders ---- */
function init() {
  const canvas = document.getElementById('c');
  renderer = new THREE.WebGPURenderer({
    canvas,
    antialias: false,
    depth: false,
    powerPreference: 'high-performance',
    forceWebGL: QS.get('gl') === 'webgl2',
    trackTimestamp: GPU.timing
  }); // the passes multisample themselves: the canvas only takes the finished picture
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, CFG.dpr));
  RES.init();
  renderer.toneMapping = {
    agx: THREE.AgXToneMapping,
    aces: THREE.ACESFilmicToneMapping,
    neutral: THREE.NeutralToneMapping
  }[QS.get('tm') || 'aces'];
  renderer.toneMappingExposure = parseFloat(QS.get('exp') || '1');
  renderer.setClearColor(0x000000, 0); // both passes clear to nothing: the near one is laid over the far one by its alpha
  nearScene = new THREE.Scene();
  nearScene.add(LOCAL);
  sunLight = new THREE.DirectionalLight(0xfff4e6, 1);
  nearScene.add(sunLight, sunLight.target);
  hemi = new THREE.HemisphereLight(0x060810, 0x000000, 0);
  nearScene.add(hemi); // planetshine from below (hemi.position = the local vertical)
  if (QS.get('probe') === '1') {
    probe = buildProbe();
    LOCAL.add(probe);
  }
  if (GROUP.length) {
    // the Sun's shadow map: one for the scene, fitted every frame to what the camera's shot is of (updateLights)
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(CFG.low ? 2048 : 4096, CFG.low ? 2048 : 4096);
    sunLight.shadow.bias = -0.0004;
    /* three gives the shadow map a colour attachment nobody reads (only `shadowMap.transmitted` would): one channel of it, not four
       (4096: 16 MB, not 64). Set as three hands the map over, before it is made on the card */
    {
      let map = null;
      Object.defineProperty(sunLight.shadow, 'map', {
        get: () => map,
        set(m) {
          map = m;
          if (m && !renderer.shadowMap.transmitted) m.texture.format = THREE.RedFormat;
        }
      });
    }
    FLEET.init(GROUP);
    if (QS.get('boats') !== '0') {
      WORK.force = QS.get('scene');
      WORK.init();
    }
    BATTLE.force = QS.get('scene');
    BATTLE.forceTier = +QS.get('tier') || 0; // (plan item 19: a scene's threat tier, without the game)
    BATTLE.forceFaction = QS.get('faction') || null; // (and whose the enemy is)
    BATTLE.init();
    MARKS.init();
    GROW.init();
    if (QS.has('demo')) AUD.demo = parseFloat(QS.get('demo')) || 124;
  }
  SETS.init();
  NAV.init(CFG.loc, EPOCH0);
  SPACE.loadMaps()
    .then(() => {
      SPACE.build();
      CAM.init();
      if (SIM.on) {
        const sv = SAVE.read();
        SIM.init(sv);
        if (CFG.xo != null) SIM.S.xo = CFG.xo;
        if (CFG.rate) SIM.setRate(CFG.rate);
        else if (!sv && !SIM.cine && (!navigator.webdriver || QS.has('rate0'))) SIM.setRate(SIM.RATE0); // a new game: Brisk (the user, 2026-12-17: the most comfortable; the tests' new games stay Realistic, `?rate0` to see it)
      } // the saved game: where the group is, the date, the time away
      SETS.at(NAV.loc);
      return SPACE.setLocation(NAV.loc);
    })
    .then(() => {
      initPipeline();
      updatePipeline();
      ready = true;
      addEventListener('resize', resize);
      resize();
      step(0);
      PERFUI.init();
      CHART.init();
      UI.init();
      if (QS.has('to')) NAV.go(QS.get('to'));
      return renderer.init();
    })
    .then(() => {
      GPU.webgpu = !!renderer.backend.isWebGPUBackend;
      return warm();
    })
    .then(settle)
    .then(
      () => {
        shadersReady = true;
        renderer.setAnimationLoop(frame);
      },
      e => {
        console.error('renderer could not start', e);
        const s = document.querySelector('#splash .s');
        if (s) s.textContent = 'NO WEBGPU / WEBGL 2 — CANNOT RENDER';
      }
    );
}
function resize() {
  if (!ready) return;
  renderer.setSize(innerWidth, innerHeight, false);
  CAM.resize();
}
/* every shader before the splash goes (../pit-wall): what is hidden is shown while it compiles, an instanced mesh with none drawn shows
   one, frustum culling is off (the compile skips what the first view does not see) — and all of it put back only once the compile is
   done; the passes one after the other (two compileAsync at once trip over each other in three). Then one whole frame is drawn: the
   bloom and the output are only made by drawing. */
async function warm() {
  const H = [],
    C = [],
    F = [];
  for (const sc of [SPACE.scene, nearScene])
    sc.traverse(o => {
      if (!o.visible) {
        H.push(o);
        o.visible = true;
      }
      if (o.isInstancedMesh && o.count === 0) {
        C.push(o);
        o.count = 1;
      }
      if (o.frustumCulled) {
        F.push(o);
        o.frustumCulled = false;
      }
    });
  try {
    await PIPE.far.compileAsync(renderer);
    await PIPE.near.compileAsync(renderer);
    renderFrame();
  } catch (e) {
    console.warn('shader warm-up failed', e);
  } finally {
    for (const o of H) o.visible = false;
    for (const o of C) o.count = 0;
    for (const o of F) o.frustumCulled = true;
  }
  shadersAll = true;
}
/* a few frames more under the splash, each waited for until the card has done it (Pit Wall: the card was still at the first frame's work) */
async function settle() {
  const d = renderer.backend.device;
  if (!d) return;
  for (let i = 0; i < SETTLE; i++) {
    renderFrame();
    await d.queue.onSubmittedWorkDone();
  }
} // WebGPU only
const SETTLE = 4;

/* A test object for the light (?probe=1): a long grey hull, a drum, radiators — no ship of ours, only something to
   see the Sun, the planet's light and the eclipse on until the real ones come (stage 2) */
function buildProbe() {
  const g = new THREE.Group(),
    m = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.6, metalness: 0.3 }),
    d = new THREE.MeshStandardMaterial({ color: 0x3a3e44, roughness: 0.8 });
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 220, 24), m);
  hull.rotation.z = Math.PI / 2;
  g.add(hull);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(34, 34, 26, 40), m);
  drum.rotation.z = Math.PI / 2;
  drum.position.x = 40;
  g.add(drum);
  for (const s of [-1, 1]) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(70, 1.2, 30), d);
    r.position.set(-50, 0, s * 32);
    g.add(r);
  }
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(10, 18, 24, 24, 1, true), d);
  bell.rotation.z = Math.PI / 2;
  bell.position.x = -122;
  g.add(bell);
  return g;
}

/* ---- the render pipeline: the far pass, the near pass over it by its alpha, bloom, the cut fade; then three's own
   output transform (ACES, sRGB) ---- */
const PIPE = { rp: null, far: null, near: null, bloom: null, key: null, fade: THREE.TSL.uniform(1) };
function initPipeline() {
  PIPE.far = THREE.TSL.pass(SPACE.scene, SPACE.cam, { samples: CFG.samples });
  PIPE.near = THREE.TSL.pass(nearScene, CAM.persp, { samples: CFG.samples });
  PIPE.rp = new THREE.RenderPipeline(renderer);
}
function updatePipeline() {
  PIPE.near.camera = CAM.view;
  const key = CFG.bloom ? 'b' : '';
  if (key === PIPE.key) return;
  PIPE.key = key;
  const { vec4 } = THREE.TSL,
    f = PIPE.far,
    n = PIPE.near;
  const comp = vec4(f.rgb.mul(n.a.oneMinus()).add(n.rgb), 1);
  if (PIPE.bloom) {
    PIPE.bloom.dispose();
    PIPE.bloom = null;
  }
  let out = comp;
  if (CFG.bloom) {
    PIPE.bloom = THREE.bloom(comp, 0.6, 0.45, 1.6);
    PIPE.bloom.smoothWidth.value = 0.6;
    out = comp.add(PIPE.bloom);
  }
  PIPE.rp.outputNode = vec4(out.rgb.mul(PIPE.fade), 1);
  PIPE.rp.needsUpdate = true;
}
function renderFrame() {
  PIPE.near.camera = CAM.view;
  PIPE.fade.value = CAM.fade;
  PIPE.rp.render();
}

/* ---- the light on the near scene: the Sun (dimmed with distance, cut by an eclipse) and the planet below ---- */
const _shine = new THREE.Color(),
  _u3 = new V3();
function updateLights() {
  const s = SKY.sun.value,
    f = CAM.focus,
    R = Math.max(40, f.R * 1.04),
    sc = sunLight.shadow.camera;
  sunLight.position
    .copy(s)
    .multiplyScalar(R * 3 + 100)
    .add(f.p);
  sunLight.target.position.copy(f.p); // the shadow map holds what the shot is of; a ship outside it is lit without shadows (far off, or out of the frame)
  if (sc.right !== R) {
    Object.assign(sc, { left: -R, right: R, top: R, bottom: -R, near: 50, far: R * 6 + 150 });
    sc.updateProjectionMatrix();
    sunLight.shadow.normalBias = (0.8 * 2 * R) / sunLight.shadow.mapSize.x;
  }
  sunLight.intensity = 3.2 * SPACE.expo * SPACE.seen;
  if (FLEET.U) FLEET.U.value = 0.3 + 0.7 * SPACE.seen;
  const ob = SPACE.orbit,
    up = _u3.set(...ob.up),
    lit = clamp(0.5 - 0.5 * up.dot(s), 0, 1),
    solid = 1 - Math.cos(SPACE.rho); // how much of the sky the planet fills, how much of it is day
  hemi.position.copy(up);
  hemi.groundColor.copy(_shine.setHex(SHINE[SPACE.body] || 0x808080)).multiplyScalar(lit * solid * 1.4);
  hemi.intensity = 2.4 * SPACE.expo;
}

/* ---- main loop ---- */
let splash = document.getElementById('splash');
function frame(ms) {
  if (paused) return;
  if (lastMs && ms - lastMs > 3000) {
    lastMs = ms - 250;
    AUTOQ.reset();
    AUD.stood();
  } // the page stood (hidden, asleep): the sky's clock jumps with the real one (EPOCH0 + T)
  VSYNC.tick(ms);
  if (VSYNC.skip(ms)) return;
  const raw = (ms - lastMs) / 1000,
    el = clamp(raw, 0, 0.25),
    n = Math.max(1, Math.ceil(el / 0.05)),
    t0 = performance.now();
  lastMs = ms;
  for (let i = 0; i < n * TIME_SCALE; i++) step(el / n);
  const t1 = performance.now();
  RES.tick(el);
  AUTOQ.tick(raw);
  MARKS.update();
  UNSEEN.tick(CFG.cam !== 'iso' && CAM.fade < 0.03 ? 1e9 : 1);
  renderFrame();
  AUTOQ.probe(performance.now() - t0);
  if (PERF.recs.length) PERF.sample(ms, t1 - t0, performance.now() - t1);
  GPU.read(ms);
}
function step(dt) {
  T += dt;
  if (splash && shadersReady && T > 0.6) {
    const s = splash;
    splash = null;
    s.classList.add('off');
    setTimeout(() => s.remove(), 700);
  }
  SKY.time.value = T;
  SIM.update(dt);
  NAV.update(dt);
  SPACE.loc = NAV.loc;
  SPACE.update(NAV.ms, NAV.at);
  CAM.frame(NAV.at);
  FLEET.update(dt, T);
  SETS.update(dt, T);
  WORK.update(dt, T);
  AUD.update(dt);
  BATTLE.update(dt, T);
  GROW.update(dt, T);
  CAM.update(dt);
  updateLights();
  CHART.tick(dt);
  MAP.tick(dt);
  UI.tick(dt);
  SAVEIO.tick();
}

/* the frame limit (../pit-wall): Wallpaper Engine's own (applyGeneralProperties), else 60 (a browser draws 165 a second on a 165 Hz
   screen: nearly three times the work for nothing), ?fps= to measure (0: none). In a browser a step of n of the screen's frames when
   that is within 5 % over the limit and 25 % under it (the frames stay even); in Wallpaper Engine its limit exactly. A late frame is
   drawn at once. */
const VSYNC = {
  last: 0,
  d: [],
  hz: 60,
  due: 0,
  tick(ms) {
    const d = ms - this.last;
    this.last = ms;
    if (d > 2 && d < 50) {
      this.d.push(d);
      if (this.d.length >= 90) {
        // the mean of the usual ones, not their median: the browser gives tenths of a millisecond, and a frame of 16.67 measured as 16.7
        const m = [...this.d].sort((a, b) => a - b)[this.d.length >> 1],
          u = this.d.filter(x => Math.abs(x - m) < m * 0.25);
        this.hz = 1000 / (u.reduce((a, x) => a + x, 0) / u.length);
        this.d = [];
      }
    }
  },
  skip(ms) {
    if (!(fpsLimit > 0)) return false;
    const vs = 1000 / this.hz,
      want = 1000 / fpsLimit,
      snap = Math.max(1, Math.round(want / vs)) * vs,
      whole = !CFG.we && snap >= want * 0.95 && snap <= want * 1.25,
      step = whole ? snap : want;
    if (ms < this.due - vs * 0.5) return true;
    // whole frames of the screen are counted from the one just shown: added up, the least error in `hz` came to a frame left out every eight
    // seconds (measured 2026-12-16: 33 ms at 60 Hz, 24 at 164)
    if (whole) {
      this.due = ms + step;
      return false;
    }
    this.due += step;
    if (this.due <= ms) this.due = ms + step;
    return false;
  }
};
/* The picture's resolution follows the frame rate (../pit-wall: a frame is spent on pixels): when the median frame of a second runs
   long the picture is drawn smaller and stretched, and grows back when there is time to spare; a step up that does not hold makes the
   next one wait longer. ?res=0.7 fixes it. */
const RES = {
  k: 1,
  base: 1,
  min: 0.5,
  d: [],
  t: 0,
  age: 0,
  wait: 6,
  calm: 0,
  up: -1e9,
  hz: 60,
  auto: !QS.has('res'),
  init() {
    this.base = renderer.getPixelRatio();
    if (!this.auto) this.set(clamp(parseFloat(QS.get('res')) || 1, 0.3, 1));
  },
  set(k) {
    k = Math.round(k * 20) / 20;
    if (k === this.k) return;
    this.k = k;
    renderer.setPixelRatio(this.base * k);
    if (ready) resize();
  },
  tick(dt) {
    if (!this.auto || !CFG.low || !(dt > 0)) return; // (the high preset is drawn whole, never lowered — the user, 2026-12-16; a card too slow for it is put on low by AUTOQ)
    dt = Math.min(dt, 0.25);
    this.age += dt;
    if (this.age < 4) return;
    this.d.push(dt);
    if ((this.t += dt) < 1) return;
    this.t = 0;
    const D = this.d.sort((a, b) => a - b),
      med = D[D.length >> 1],
      best = 1 / D[Math.floor(D.length * 0.1)];
    this.d = [];
    if (this.k === 1 && best > 40 && best < 58) this.hz = lerp(this.hz, best, 0.3);
    else if (best >= 58) this.hz = 60;
    const want = Math.min(this.hz, fpsLimit > 0 ? fpsLimit : 60),
      fps = 1 / med;
    if (fps < want * 0.8 && this.k > this.min) {
      if (this.age - this.up < 5) this.wait = Math.min(120, this.wait * 2);
      this.set(Math.max(this.min, this.k - (fps < want * 0.55 ? 0.2 : 0.1)));
      this.calm = 0;
    } else if (fps > want * 0.93 && this.k < 1) {
      if (++this.calm >= this.wait) {
        this.set(Math.min(1, this.k + 0.1));
        this.up = this.age;
        this.calm = 0;
      }
    } else this.calm = 0;
  }
};
/* `auto` measured (../pit-wall): a card `weakGPU` does not know starts on the full picture; `AFTER` s in, the frames of `WIN` s are
   looked at, `WARM` s on (the page hidden, paused or a frame over `STALL` s start them again). Over `LATE` of them longer than 1.5 of
   the limit's step, or RES at 0.8 or less all that time → slow. On time: the full picture kept for that card in eftf.autoq.
   **Slow is not yet low** (2026-12-16: tests running beside it, and an RTX 5080 was put on low for good): late frames are laid to this game
   only if the card needs over `OWN` of the step for a frame (`probe`: from the order to its end, WebGPU) or the page's own work does — else
   the PC is busy with something else, and it is looked at again `AGAIN` s later. Slow `TIMES` windows running → low, the page starts again;
   and that is tried afresh after three days (js/core.js). Not under the tests but ?autoq. */
const AUTOQ = {
  d: [],
  k: [],
  age: 0,
  WARM: 5,
  WIN: 20,
  STALL: 0.5,
  LATE: 0.15,
  AFTER: 60,
  OWN: 0.6,
  TIMES: 3,
  AGAIN: 60,
  bad: 0, // slow windows running
  card: [], // ms the card took for a frame, now and then
  work: [], // ms the page did
  n: 0,
  on() {
    return (
      CFG.quality === 'auto' && !CFG.low && !CFG.autoq && (!navigator.webdriver || QS.has('autoq')) && T > this.AFTER
    );
  },
  reset() {
    this.age = 0;
    this.d.length = this.k.length = this.card.length = this.work.length = 0;
  },
  /* a frame drawn: what it cost here, and every tenth time what it takes the card */
  probe(ms) {
    if (this.done || this.age < this.WARM || !this.on()) return;
    this.work.push(ms);
    const d = renderer.backend.device;
    if (!d || this.n++ % 10) return;
    const t = performance.now();
    d.queue.onSubmittedWorkDone().then(() => this.card.push(performance.now() - t));
  },
  tick(dt) {
    if (this.done || !this.on()) return;
    if (paused || document.hidden || !(dt > 0) || dt > this.STALL) {
      this.reset();
      return;
    }
    this.age += dt;
    if (this.age < this.WARM) return;
    this.d.push(dt);
    this.k.push(RES.k);
    if (this.age < this.WARM + this.WIN) return;
    const step = 1 / (fpsLimit > 0 ? fpsLimit : 60),
      late = this.d.filter(x => x > step * 1.5).length / this.d.length,
      // (the fifth of the least of the card's: a busy processor stretches the rest — Pit Wall's measure)
      part = (a, k) => [...a].sort((x, y) => x - y)[Math.floor(a.length * k)] || 0,
      card = part(this.card, 0.2),
      work = part(this.work, 0.5),
      own = !this.card.length || Math.max(card, work) > step * 1000 * this.OWN,
      slow = (late > this.LATE && own) || (RES.auto && Math.max(...this.k) <= 0.8);
    if (slow ? ++this.bad < this.TIMES : late > this.LATE) {
      if (!slow) this.bad = 0;
      this.reset();
      this.age = -this.AGAIN;
      return;
    }
    this.done = true;
    const rec = {
      v: 2,
      gpu: CFG.gpu,
      q: slow ? 'low' : 'high',
      late: +late.toFixed(3),
      card: +card.toFixed(1),
      work: +work.toFixed(1),
      res: RES.k,
      at: Date.now()
    };
    console.log('auto quality: ' + JSON.stringify(rec));
    try {
      localStorage.setItem('eftf.autoq', JSON.stringify(rec));
    } catch (e) {
      return;
    }
    if (slow) location.reload();
  }
};

/* ---- How fast it runs (the siblings'): in Wallpaper Engine, Settings → General → "CEF devtools port", open it in Chrome, pick the
   wallpaper, then perfReport(60); perfFlags({ gputime: true }) once (+ reload) for the card's own time, perfFlags({ bloom: false })
   to measure without it, perfFlags({}) back to normal. ?perf=60 measures by itself and shows the numbers on the screen. ---- */
const PERF = {
  recs: [],
  flags: CFG.perf,
  sample(ms, sim, draw) {
    const I = renderer.info.render;
    for (const r of this.recs) {
      if (r.last) r.frame.push(ms - r.last);
      r.last = ms;
      r.sim.push(sim);
      r.draw.push(draw);
      r.calls.push(I.drawCalls || 0);
      r.tris.push(I.triangles || 0);
      r.res.push(RES.k);
      if (GPU.timing) r.gpu.push(GPU.ms);
    }
  }
};
const GPU = {
  webgpu: false,
  timing: QS.get('gputime') === '1' || CFG.perf.gputime === true,
  ms: 0,
  tsT: 0,
  read(ms) {
    if (!this.timing || ms - this.tsT < 500 || !renderer.backend.isWebGPUBackend) return;
    this.tsT = ms;
    renderer
      .resolveTimestampsAsync(THREE.TimestampQuery.RENDER)
      .then(v => {
        if (v > 0) this.ms = v;
      })
      .catch(() => {});
  }
};
function perfFlags(f) {
  try {
    localStorage.setItem('eftf.perf', JSON.stringify(f || {}));
  } catch (e) {
    return 'localStorage unavailable';
  }
  return 'saved — reload to apply: ' + JSON.stringify(f || {});
}
function perfReport(sec = 30) {
  const r = { frame: [], sim: [], draw: [], calls: [], tris: [], res: [], gpu: [], last: 0 };
  PERF.recs.push(r);
  console.log(`perfReport: measuring ${sec} s…`);
  return new Promise(done =>
    setTimeout(() => {
      PERF.recs.splice(PERF.recs.indexOf(r), 1);
      const avg = a => (a.length ? +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2) : null),
        p95 = a => (a.length ? +[...a].sort((x, y) => x - y)[Math.floor(a.length * 0.95)].toFixed(2) : null),
        top = a => (a.length ? +Math.max(...a).toFixed(1) : null);
      const out = {
        backend: GPU.webgpu ? 'WebGPU' : 'WebGL 2',
        preset: CFG.low ? 'low' : 'high',
        quality: CFG.quality,
        samples: CFG.samples,
        bloom: CFG.bloom,
        size: `${renderer.domElement.width}x${renderer.domElement.height}`,
        resolution: avg(r.res),
        fpsLimit,
        cam: CFG.cam,
        loc: NAV.loc + ' ' + NAV.phase,
        ships: FLEET.ships.length,
        frames: r.frame.length,
        fps: r.frame.length ? +(1000 / avg(r.frame)).toFixed(1) : 0,
        frameMs: avg(r.frame),
        frameMsP95: p95(r.frame),
        frameMsMax: top(r.frame),
        hitches: r.frame.filter(t => t > (1.5 * 1000) / (fpsLimit > 0 ? fpsLimit : 60)).length,
        simMs: avg(r.sim),
        simMsMax: top(r.sim),
        drawMs: avg(r.draw),
        drawMsP95: p95(r.draw),
        drawMsMax: top(r.draw),
        gpuMs: GPU.timing ? avg(r.gpu) : 'perfFlags({ gputime: true }) + reload',
        gpuMsP95: GPU.timing ? p95(r.gpu) : null,
        drawCalls: avg(r.calls),
        triangles: avg(r.tris),
        programs: renderer.info.memory.programs,
        geometries: renderer.info.memory.geometries,
        textures: renderer.info.memory.textures,
        gpu: CFG.gpu
      };
      console.log('perfReport ' + JSON.stringify(out));
      done(out);
    }, sec * 1000)
  );
}
/* ?perf=N: the measurement by itself, its numbers on the screen (a telephone's browser has no console); a click closes it */
const PERFUI = {
  WARM: 5,
  el: null,
  init() {
    const sec = parseFloat(QS.get('perf'));
    if (!(sec > 0)) return;
    /* TO COME OUT BEFORE THE RELEASE (as in Pit Wall: fa3efd6 took it out there) */ const el = (this.el =
      document.createElement('div'));
    el.id = 'perfui';
    el.onclick = () => el.remove();
    document.body.appendChild(el);
    let left = this.WARM + sec;
    const tick = setInterval(() => {
      left--;
      if (el.dataset.done) return clearInterval(tick);
      el.textContent =
        left > sec
          ? `perf: starting in ${Math.ceil(left - sec)} s…`
          : `perf: measuring… ${Math.max(0, Math.ceil(left))} s`;
    }, 1000);
    el.textContent = `perf: starting in ${this.WARM} s…`;
    setTimeout(
      () =>
        perfReport(sec).then(o => {
          clearInterval(tick);
          el.dataset.done = 1;
          this.show(o, sec);
        }),
      this.WARM * 1000
    );
  },
  show(o, sec) {
    const gpu =
      typeof o.gpuMs === 'number' ? `${o.gpuMs} ms, p95 ${o.gpuMsP95}` : 'not measured (WebGPU and &gputime=1)';
    const ua = navigator.userAgent.replace(/^Mozilla\/5\.0 /, '');
    this.el.textContent = [
      `EARTH FLEET TASK FORCE perf — ${sec} s (tap to close)`,
      `screen ${innerWidth}x${innerHeight} css · device pixel ratio ${devicePixelRatio} · drawn at ${renderer.getPixelRatio().toFixed(2)}`,
      `${o.backend} · ${o.preset} (${o.quality}) · ${o.size} · resolution ${o.resolution} · limit ${o.fpsLimit}`,
      `fps ${o.fps} · frame ${o.frameMs} ms, p95 ${o.frameMsP95}, max ${o.frameMsMax} · hitches ${o.hitches} of ${o.frames}`,
      `cpu: sim ${o.simMs} ms (max ${o.simMsMax}) · drawing ${o.drawMs} ms, p95 ${o.drawMsP95}`,
      `gpu: ${gpu}`,
      `draw calls ${Math.round(o.drawCalls)} · triangles ${(o.triangles / 1e6).toFixed(2)} M`,
      `camera ${o.cam} · ${o.loc}`,
      `card: ${CFG.gpu || '(not probed)'}`,
      ua
    ].join('\n');
  }
};

/* Installed as an app, in a browser only (stage 10, Pit Wall's way): the manifest, the touch icon, the theme colour and the service worker
   (sw.js: the network first, a copy kept for no connection) are put in from here, so the page inside Wallpaper Engine carries none of
   them; never from a file, nor under automation (the tests) unless ?app is given (?app=0: never). The browser offers the install itself
   (its menu, the address bar); where it hands the question over (Chromium's beforeinstallprompt) the settings have a button (APP.ask). */
const APP = { on: false, ask: null, installed: false };
function appInit() {
  if (
    CFG.we ||
    window.wallpaperRegisterAudioListener ||
    !/^https?:$/.test(location.protocol) ||
    (navigator.webdriver && !QS.has('app')) ||
    QS.get('app') === '0'
  )
    return;
  const add = (tag, o) => {
    const e = document.createElement(tag);
    for (const k in o) e.setAttribute(k, o[k]);
    document.head.appendChild(e);
  };
  add('link', { rel: 'manifest', href: 'manifest.webmanifest' });
  add('link', { rel: 'apple-touch-icon', href: 'icons/icon-192.png' });
  add('meta', { name: 'theme-color', content: '#02050a' });
  add('meta', { name: 'mobile-web-app-capable', content: 'yes' });
  APP.on = true;
  APP.installed =
    matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
  addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    APP.ask = e;
  });
  addEventListener('appinstalled', () => {
    APP.ask = null;
    APP.installed = true;
  });
  if ('serviceWorker' in navigator)
    navigator.serviceWorker.register('sw.js').catch(e => console.warn('service worker: not registered', e));
}
/* the browser's install question, asked when the player presses the button */
function appInstall() {
  const a = APP.ask;
  if (!a) return;
  APP.ask = null;
  a.prompt();
  a.userChoice
    .then(c => {
      if (c && c.outcome === 'accepted') APP.installed = true;
    })
    .catch(() => {});
}
appInit();
/* once every script has run: a browser's settings (js/settings.js, after this file) are the page's before the game starts */
if (document.readyState === 'loading') addEventListener('DOMContentLoaded', init, { once: true });
else init();
