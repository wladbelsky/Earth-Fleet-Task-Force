'use strict';
/* ===== Shared utils, settings and the quality presets =====
   three.js r187, WebGPURenderer. **Colour management is on** (as ../pit-wall, unlike Motherbase): hex colours are sRGB,
   lit in linear light, ACES at the end of the render pipeline; light intensities are physical (no ×π). */
const V3 = THREE.Vector3;
const DEG = Math.PI / 180,
  TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const ease = t => t * t * (3 - 2 * t);
function angleWrap(a) {
  while (a > Math.PI) a -= TAU;
  while (a < -Math.PI) a += TAU;
  return a;
}
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
/* a small seeded stream (mulberry32) for what must look the same at every start: the stars, a body's surface */
function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* Settings (overridden by Wallpaper Engine user properties and ?url parameters) */
const CFG = {
  sens: 100,
  music: true, // audio sensitivity, %; whether the guns follow the music (js/audio.js, js/battle.js)
  cam: 'cine', // 'cine' (a perspective camera cutting between shots) | 'iso' (orthographic, as the siblings')
  zoom: 100, // %
  shot: 40, // s a cinematic shot lasts (± a third)
  isoMode: 'static', // iso: 'static' | 'orbit' | 'drift'
  isoAngle: 135, // iso: azimuth round the local vertical, degrees
  isoSpeed: 1, // iso: degrees per second (orbit; drift scales from it)
  isoElev: 35.264,
  loc: 'earth', // where the task force is (stage 1: a property; later the game decides) — LOCATIONS in js/sol.js
  quality: 'auto', // 'auto' | 'low' | 'high' — see the presets below
  low: false,
  samples: 4,
  dpr: 1.5,
  stars: 9000, // set by the preset
  bloom: true,
  map: true, // the route map in the corner (js/chart.js)
  ui: true, // the interface: the books, the mission board (js/ui.js)
  tb: 0, // px kept free at the bottom for Windows' taskbar (Wallpaper Engine's property; the picture itself stays full)
  we: typeof window.wallpaperRegisterAudioListener === 'function'
};

/* ===== Quality (../pit-wall's scheme) =====
   low: no multisampling (in Pit Wall it was more than half of every frame), fewer pixels, coarser spheres, fewer stars.
   auto: the graphics card's name, where the browser tells it, decides first (Intel UHD / HD / Iris, AMD's built-in Radeon
   Graphics / Vega, a telephone's, drawing without a card: low); a card it does not know starts on high and is measured
   a minute in (AUTOQ, js/main.js) — too slow, and it gets low from then on, kept by the card's name in eftf.autoq.
   ?q=low|high|auto; the WE property `quality`; in a browser the last choice is kept in eftf.quality. */
const QS0 = new URLSearchParams(location.search);
if (QS0.has('q')) CFG.quality = QS0.get('q');
else
  try {
    CFG.quality = localStorage.getItem('eftf.quality') || 'auto';
  } catch (e) {
    /* no storage: auto */
  }
/* the card's name, asked as the renderer asks (high-performance: a PC with a card and Intel graphics is judged by the card); the probe let go at once */
function gpuName() {
  try {
    const g = document.createElement('canvas').getContext('webgl', { powerPreference: 'high-performance' }),
      e = g && g.getExtension('WEBGL_debug_renderer_info'),
      n = e ? String(g.getParameter(e.UNMASKED_RENDERER_WEBGL)) : g ? String(g.getParameter(g.RENDERER)) : '';
    const lose = g && g.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    return n;
  } catch (q) {
    return '';
  }
}
function weakGPU(n) {
  return (
    (/Intel/i.test(n) && /(UHD|HD Graphics|Iris)/i.test(n) && !/Arc/i.test(n)) ||
    (/AMD|ATI/i.test(n) &&
      /Radeon/i.test(n) &&
      /(Radeon\(TM\) (R\d |Vega \d+ )?Graphics|Vega \d+|\b\d{3}M\b)/i.test(n) &&
      !/\bRX\b|\bPro\b/i.test(n)) ||
    /Mali|Adreno|PowerVR/i.test(n) ||
    (!navigator.webdriver && /SwiftShader|llvmpipe|softpipe|Basic Render/i.test(n))
  );
}
CFG.gpu = CFG.quality === 'auto' ? gpuName() : '';
CFG.autoq = (() => {
  try {
    const a = JSON.parse(localStorage.getItem('eftf.autoq') || 'null');
    // low is tried afresh after three days; one of before 2026-12-16 (no `v`) may have been a busy PC's, not the card's (AUTOQ, js/main.js)
    const old = a && a.q === 'low' && (a.v !== 2 || Date.now() - a.at > 3 * 864e5);
    return a && a.gpu === CFG.gpu && !old ? a : null;
  } catch (e) {
    return null;
  }
})();
CFG.low =
  CFG.quality === 'low' ||
  (CFG.quality === 'auto' &&
    (CFG.autoq
      ? CFG.autoq.q === 'low'
      : (typeof matchMedia === 'function' &&
          matchMedia('(pointer: coarse)').matches &&
          Math.min(screen.width, screen.height) < 900) ||
        weakGPU(CFG.gpu)));
CFG.phone =
  typeof matchMedia === 'function' &&
  matchMedia('(pointer: coarse)').matches &&
  Math.min(screen.width, screen.height) < 900;
if (CFG.low) Object.assign(CFG, { samples: 0, dpr: CFG.phone ? 2 : 1.25, stars: 5000 }); // a telephone's screen is dense (3.5 on the user's): at 1.25 it was drawn at a third of its pixels with the card 4.5 ms of 33 (2026-12-16) — RES takes it down again where a telephone cannot keep up
if (QS0.has('aa')) CFG.samples = +QS0.get('aa') || 0;
// one thing off for a measurement (perfFlags, js/main.js: Wallpaper Engine passes no address)
CFG.perf = {};
try {
  const f = (CFG.perf = JSON.parse(localStorage.getItem('eftf.perf') || '{}') || {});
  if (f.bloom === false) CFG.bloom = false;
} catch (e) {
  /* no storage */
}
CFG.maps = QS0.get('maps') || (navigator.webdriver ? 'far' : 'full'); // the real maps: 'full' | 'far' (the tests: no fine maps of the body nearby, they take seconds on SwiftShader) | 'off' (all procedural)

/* ===== Canvas-generated textures ===== */
function radialTex(stops, size) {
  size = size || 64;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(s => gr.addColorStop(s[0], s[1]));
  g.fillStyle = gr;
  g.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(c);
}
const TEX = {
  glow: radialTex([
    [0, 'rgba(255,255,255,1)'],
    [0.15, 'rgba(255,255,255,0.9)'],
    [0.4, 'rgba(255,255,255,0.25)'],
    [1, 'rgba(255,255,255,0)']
  ]),
  // the sun's glare: a bright core falling off slowly (it is drawn large, the bloom does the rest)
  glare: radialTex(
    [
      [0, 'rgba(255,255,255,1)'],
      [0.04, 'rgba(255,250,235,0.85)'],
      [0.12, 'rgba(255,235,200,0.32)'],
      [0.35, 'rgba(255,220,170,0.08)'],
      [1, 'rgba(255,210,160,0)']
    ],
    256
  )
};
