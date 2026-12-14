'use strict';
/* ===== The route map: a navigator's chart in a corner of the screen (Wireframe Skies' schematic look) =====
   A 2-D canvas over the picture, drawn four times a second. Looking down on the ecliptic from its north (the planets go
   round counter-clockwise): the orbits, the bodies where they are on the game's date,
   **the trajectory as it will be flown** (each point of it on the date the group is there — so the line bends with the
   planets' motion and ends where the target will be, not where it is), the part behind the group solid and the part
   ahead dashed, the group itself as an arrow along its way. On a trip inside one planet's family (the Earth to the
   Moon, Jupiter to Europa) the chart is that planet's, its moons going round it; otherwise the Sun's.
   Under it: the day of the flight and its length in the game's days, the distance left, the speed, the date.
   In orbit: the Sun's chart with the group's place marked, and where it goes next once that is known.
   `CFG.map` (the property `routemap`, ?map=0) hides it. Words: American English, plain. */
const CHART = {
  el: null, g: null, t: 1, W: 0, H: 0, k: 1, orbits: {}, route: null, key: '',
  PHASE: { orbit: 'IN ORBIT', align: 'TURNING TO DEPART', burn1: 'BURN', flip: 'FLIP', burn2: 'BRAKING BURN', arrive: 'ARRIVED' },
  init() {
    const c = this.el = document.createElement('canvas'); c.id = 'chart'; document.body.appendChild(c); this.g = c.getContext('2d');
    addEventListener('resize', () => this.size()); this.size(); this.show();
  },
  show() { if (this.el) this.el.style.display = CFG.map === false ? 'none' : 'block'; },
  size() {
    const W = Math.round(clamp(Math.min(innerHeight * 0.36, innerWidth * 0.46), innerWidth < 700 || innerHeight < 480 ? 150 : 250, 470)), H = Math.round(W * 0.84), k = Math.min(2, devicePixelRatio || 1);
    this.W = W; this.H = H; this.k = k; this.el.width = W * k; this.el.height = H * k; this.el.style.width = W + 'px'; this.el.style.height = H + 'px'; this.t = 1;
  },
  tick(dt) { if (!this.el || CFG.map === false) return; if ((this.t += dt) < 0.25) return; this.t = 0; this.draw(); },
  /* a body's path round its centre, once: [x, z] km from it (the Sun's planets; a planet's moons) */
  orbit(k) {
    if (this.orbits[k]) return this.orbits[k];
    const b = BODIES[k], par = b.parent || 'sun', P = b.moon ? Math.abs(b.moon.P) * 86400 : k === 'moon' ? 27.32 * 86400 : TAU * Math.sqrt((KEPLER[k === 'earth' ? 'emb' : k][0] * AU) ** 3 / BODIES.sun.GM), out = [];
    for (let i = 0; i <= 96; i++) { const t = NAV.ms + P * 1000 * i / 96, p = vsub(SOL.posAt(k, t), SOL.posAt(par, t)); out.push([p[0], p[2]]); }
    return this.orbits[k] = out;
  },
  /* the trip's line: where the group is on its way, each point on its own date, seen from the chart's centre body */
  line(tr, F) {
    const key = tr.t0 + tr.to + F; if (this.key === key) return this.route; this.key = key; const out = [];
    for (let i = 0; i <= 72; i++) { const x = tr.d * (0.5 - 0.5 * Math.cos(Math.PI * i / 72)), t = NAV.when(tr, x), p = vsub(NAV.pathAt(tr, x, t), SOL.posAt(F, t)); out.push([p[0], p[2], x]); }
    return this.route = out;
  },
  dist(km) { return km < 3e6 ? Math.round(km / 1000).toLocaleString('en-US') + ' 000 km' : (km / AU).toFixed(2) + ' AU'; },
  span(days) { return days < 2 ? (days * 24).toFixed(1) + ' h' : days.toFixed(1) + ' d'; },
  draw() {
    const g = this.g, W = this.W, H = this.H, tr = NAV.trip, ms = NAV.ms, root = E => E.free ? 'sun' : BODIES[E.body].parent || E.body;
    g.setTransform(this.k, 0, 0, this.k, 0, 0); g.clearRect(0, 0, W, H);
    const fs = Math.round(W / 30), top = fs * 3.9, bot = fs * 3.6, pad = fs * 0.9, pw = W - pad * 2, ph = H - top - bot;
    g.fillStyle = 'rgba(3,9,15,0.5)'; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(150,200,230,0.28)'; g.lineWidth = 1; g.strokeRect(0.5, 0.5, W - 1, H - 1);
    g.font = `${fs}px ui-monospace, "Cascadia Mono", Consolas, "Courier New", monospace`; g.textBaseline = 'middle';
    /* which chart: a planet's own when both ends are in its family, else the Sun's */
    const F = tr && root(tr.A) === root(tr.B) ? root(tr.A) : 'sun', fp = SOL.posAt(F, ms), me = vsub(NAV.at.pos, fp), L = tr ? this.line(tr, F) : null;
    let x0, x1, z0, z1;
    if (L) { x0 = x1 = 0; z0 = z1 = 0; for (const p of L) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); } }
    else { const r = Math.max(1.5 * AU, Math.hypot(me[0], me[2]) * 1.25); x0 = z0 = -r; x1 = z1 = r; }
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, sc = Math.min(pw / Math.max(1, x1 - x0), ph / Math.max(1, z1 - z0)) * 0.8, ox = pad + pw / 2, oy = top + ph / 2;
    const X = x => ox + (x - cx) * sc, Y = z => oy + (z - cz) * sc, at = (k, t) => { const p = vsub(SOL.posAt(k, t), SOL.posAt(F, t)); return [X(p[0]), Y(p[2])]; };
    g.save(); g.beginPath(); g.rect(pad, top, pw, ph); g.clip();
    /* the orbits and the bodies */
    const kids = BODY_KEYS.filter(k => k !== 'sun' && (BODIES[k].parent || 'sun') === F && k !== 'vesta' && k !== 'phobos' && k !== 'deimos'), ends = tr ? [tr.A, tr.B].filter(E => !E.free).map(E => E.body) : NAV.at.body !== 'sun' ? [NAV.at.body] : [];
    g.lineWidth = 1;
    for (const k of kids) { const O = this.orbit(k); g.strokeStyle = ends.includes(k) ? 'rgba(150,200,230,0.5)' : 'rgba(150,200,230,0.22)'; g.beginPath(); O.forEach((p, i) => i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1]))); g.stroke(); }
    const R = Math.max(2.5, BODIES[F].R * sc); g.fillStyle = F === 'sun' ? '#ffd27a' : '#9fd0e8'; g.beginPath(); g.arc(X(0), Y(0), Math.min(R, fs * 2), 0, TAU); g.fill(); const centre = F === 'sun' ? null : BODIES[F].name.toUpperCase();
    const label = (x, y, s, col) => { g.fillStyle = col || 'rgba(190,225,245,0.85)'; const w = g.measureText(s).width, lx = clamp(x + 6 + w > pad + pw ? x - 6 - w : x + 6, pad + 2, pad + pw - w - 2); g.textAlign = 'left'; g.fillText(s, lx, clamp(y - fs * 0.7, top + fs * 0.6, top + ph - fs * 0.6)); };   // a name stays inside the chart
    for (const k of kids) { const [x, y] = at(k, ms), end = ends.includes(k); g.fillStyle = end ? '#e8f4fb' : 'rgba(170,210,235,0.75)'; g.beginPath(); g.arc(x, y, end ? 2.6 : 1.7, 0, TAU); g.fill(); if (end || !tr && sc * vlen(vsub(SOL.posAt(k, ms), fp)) > fs * 2.2 && x > pad + 4 && x < pad + pw - 4 && y > top + 4 && y < top + ph - 4) label(x, y, BODIES[k].name.toUpperCase(), end ? null : 'rgba(170,210,235,0.5)'); }
    if (centre) label(X(0), Y(0) + fs * 1.9, centre);
    for (const E of tr ? [tr.A, tr.B] : []) {   // an end that is a body's moon on the Sun's chart, or a place of its own: a mark and its name
      if (E.free) { const p = vsub(SOL.orbit(E.loc, ms).pos, fp), x = X(p[0]), y = Y(p[2]); g.strokeStyle = '#e8f4fb'; g.strokeRect(x - 2.5, y - 2.5, 5, 5); label(x, y, LOCATIONS[E.loc].name.split(',')[0].toUpperCase()); }
      else if (!kids.includes(E.body) && E.body !== F) { const [x, y] = at(E.body, ms); g.fillStyle = '#e8f4fb'; g.beginPath(); g.arc(x, y, 2.6, 0, TAU); g.fill(); label(x, y, BODIES[E.body].name.toUpperCase()); }
    }
    /* the trajectory: flown, and to fly; where the target will be */
    if (L) {
      const run = (a, b) => { g.beginPath(); let on = false; for (const p of L) { if (p[2] < a || p[2] > b) continue; if (on) g.lineTo(X(p[0]), Y(p[1])); else { g.moveTo(X(p[0]), Y(p[1])); on = true; } } return on; };
      g.strokeStyle = 'rgba(255,180,84,0.55)'; g.setLineDash([4, 4]); if (run(NAV.x, tr.d)) { g.moveTo(X(me[0]), Y(me[2])); const n = L.find(p => p[2] >= NAV.x); if (n) g.lineTo(X(n[0]), Y(n[1])); g.stroke(); }
      g.setLineDash([]); g.strokeStyle = '#ffb454'; g.lineWidth = 1.6; if (run(0, NAV.x)) { g.lineTo(X(me[0]), Y(me[2])); g.stroke(); }
      const e = L[L.length - 1]; g.lineWidth = 1; g.strokeStyle = '#ffb454'; g.beginPath(); g.arc(X(e[0]), Y(e[1]), 4.5, 0, TAU); g.stroke();
    }
    /* the group: an arrow along its way (in orbit: a ring) */
    { const x = X(me[0]), y = Y(me[2]); g.fillStyle = '#ffffff'; g.strokeStyle = '#ffffff';
      if (L && NAV.phase !== 'align' && NAV.phase !== 'arrive') { const i = Math.max(1, L.findIndex(p => p[2] >= NAV.x)), a = L[i - 1], b = L[i] || a, an = Math.atan2(b[1] - a[1], b[0] - a[0]); g.save(); g.translate(x, y); g.rotate(an); g.beginPath(); g.moveTo(6, 0); g.lineTo(-4, 3.6); g.lineTo(-2, 0); g.lineTo(-4, -3.6); g.closePath(); g.fill(); g.restore(); }
      else { g.lineWidth = 1.4; g.beginPath(); g.arc(x, y, 4.2, 0, TAU); g.stroke(); g.beginPath(); g.arc(x, y, 1.2, 0, TAU); g.fill(); } }
    g.restore();
    /* the words */
    const hi = '#e8f4fb', lo = 'rgba(160,205,230,0.78)', line = (s, y, col, right) => { g.fillStyle = col; g.textAlign = right ? 'right' : 'left'; g.fillText(s, right ? W - pad : pad, y); };
    const name = k => LOCATIONS[k] ? LOCATIONS[k].name.toUpperCase() : '', game = typeof SIM !== 'undefined' && SIM.on && SIM.S, d = new Date(ms).toISOString(), p2 = n => String(n).padStart(2, '0'), now = new Date();   // with the game: the system's own clock (the user, 2026-12-15: not the simulation's); without it: the sky's date
    line('TASK FORCE 7', fs * 1.1, hi); line(this.PHASE[NAV.phase] || '', fs * 1.1, NAV.phase === 'orbit' ? lo : '#ffb454', true);
    if (tr) {
      const day = Math.max(0, (ms - tr.t0) / 864e5), all = (tr.t1 - tr.t0) / 864e5;
      line(name(tr.from) + '  →', fs * 2.35, lo); line(name(tr.to), fs * 3.5, hi);
      line(`${this.span(day)} OF ${this.span(all)}`, H - fs * 2.5, hi); line(`${this.dist(Math.max(0, tr.d - NAV.x))} TO GO`, H - fs * 2.5, hi, true);
      line(`${NAV.speed < 10 ? NAV.speed.toFixed(1) : Math.round(NAV.speed)} km/s  ·  ${(NAV.accel / 9.81).toFixed(2)} g`, H - fs * 1.2, lo);
    } else {
      line(name(NAV.loc), fs * 2.35, hi);
      if (NAV.next) { const s = Math.max(0, NAV.stay - NAV.stayT); line('NEXT  ' + name(NAV.next), fs * 3.5, lo); line(`DEPARTING IN ${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, H - fs * 2.5, lo); }
      line(`${(vlen(NAV.at.pos) / AU).toFixed(2)} AU FROM THE SUN`, H - fs * 1.2, lo);
    }
    line(game ? `${now.getFullYear()}-${p2(now.getMonth() + 1)}-${p2(now.getDate())}  ${p2(now.getHours())}:${p2(now.getMinutes())}` : d.slice(0, 10) + '  ' + d.slice(11, 16) + ' UTC', H - fs * 1.2, lo, true);
  }
};
