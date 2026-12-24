'use strict';
/* ===== The system map (stage 22, the user, 2026-12-17: the route map made large, over the whole screen) =====
   Opened by MAP on the tabs or a tap on the route map; closed by CLOSE (Escape in a browser). A 2-D canvas, drawn four times a second while it
   is open. **The whole system**: looking down on the ecliptic from its north, the Sun in the middle, **the distance from it on a logarithm**
   (Mercury and Neptune on one screen); **the regions as rings shaded by their security** (`SIM.REGIONS`: the bands `regionOf` gives a place in
   open space — the planets lie in theirs), their names and numbers; the planets on their orbits; **every place known** as a mark by its kind —
   round its body (a station, an outpost of ours, the raiders', a claim, a point of interest, the Covenant), or where it is (the belt, the
   Trojans, a comet); the missions' places ringed; the group and its route. **A planet's family** (EARTH, MARS … on the bar, or a tap on the
   planet): the planet in the middle, its moons on their orbits, the places round each. **A tap on a body** — its card: its region and
   security, our outpost there or BUILD AN OUTPOST (from afar: the site is laid out and the group sent to it), the places at it with GO; **on a
   place** — its card. No wheel (Wallpaper Engine): buttons and taps. Words: American English, plain. */
const MAP = {
  el: null,
  cv: null,
  g: null,
  on: false,
  view: 'sun',
  sel: null,
  hits: [],
  t: 0,
  W: 0,
  H: 0,
  k: 1,
  sure: null,
  sureT: 0,
  FAM: ['earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'],
  PLANETS: ['mercury', 'venus', 'earth', 'mars', 'ceres', 'vesta', 'jupiter', 'saturn', 'uranus', 'neptune'],
  BANDS: [
    ['inner', 0, 0.85],
    ['earth', 0.85, 1.25],
    ['mars', 1.25, 1.9],
    ['belt', 1.9, 4],
    ['jupiter', 4, 7],
    ['saturn', 7, 14],
    ['outer', 14, 36]
  ],
  init() {
    const d = (this.el = document.createElement('div'));
    d.id = 'sysmap';
    d.innerHTML = '<canvas></canvas><div class="bar"></div><div class="card mapcard"></div><div class="legend"></div>';
    document.body.appendChild(d);
    this.cv = d.querySelector('canvas');
    this.g = this.cv.getContext('2d');
    d.addEventListener('click', e => this.click(e));
    /* **zoom and pan** (the user, 2026-12-17: a must on a telephone): a pinch and a finger's drag, the wheel (about the pointer) and a mouse's
       drag in a browser, + − and ⟲ on the bar everywhere (Wallpaper Engine has no wheel); a drag is no tap */
    const P = new Map(),
      cv = this.cv;
    let pinch = null;
    cv.addEventListener('pointerdown', e => {
      P.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try {
        cv.setPointerCapture(e.pointerId);
      } catch (x) {} // (a pointer the browser no longer knows: no matter)
      this.moved = 0;
      if (P.size === 2) {
        const [a, b] = [...P.values()];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: this.z };
      }
    });
    cv.addEventListener('pointermove', e => {
      const rc = cv.getBoundingClientRect();
      this.hov = { x: e.clientX - rc.left, y: e.clientY - rc.top };
      const q = P.get(e.pointerId);
      if (!q) return;
      const dx = e.clientX - q.x,
        dy = e.clientY - q.y;
      q.x = e.clientX;
      q.y = e.clientY;
      if (P.size >= 2 && pinch) {
        const [a, b] = [...P.values()],
          d = Math.hypot(a.x - b.x, a.y - b.y);
        this.zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, (pinch.z * d) / Math.max(1, pinch.d));
        this.moved = 99;
      } else if (P.size === 1) {
        this.moved += Math.abs(dx) + Math.abs(dy);
        if (this.moved > 6) {
          this.ox += dx;
          this.oy += dy;
          this.draw();
        }
      }
    });
    const up = e => {
      P.delete(e.pointerId);
      if (P.size < 2) pinch = null;
      if (this.moved > 6) this.dragT = Date.now();
    };
    cv.addEventListener('pointerleave', () => (this.hov = null));
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    cv.addEventListener(
      'wheel',
      e => {
        e.preventDefault();
        this.zoomAt(e.clientX, e.clientY, this.z * Math.exp(-e.deltaY * 0.0015));
      },
      { passive: false }
    );
    addEventListener('resize', () => this.on && this.size());
    addEventListener('keydown', e => {
      if (this.on && e.key === 'Escape') this.close();
    });
    /* **a telephone's back button closes the map** (the user, 2026-12-17: it closed the page): opened, a step of the history is pushed; back
       pops it and the map is put away; CLOSE goes back that step itself */
    addEventListener('popstate', () => {
      if (!this.on) return;
      this.pushed = false;
      this.close();
    });
    d.querySelector('.legend').innerHTML =
      '<span><b class="k st"></b>station</span><span><b class="k post"></b>your outpost</span><span><b class="k raid"></b>raiders</span>' +
      '<span><b class="k cov"></b>Covenant</span><span><b class="k rock"></b>claim</span><span><b class="k poi"></b>point of interest</span>' +
      '<span><b class="k job"></b>your mission</span><span class="sec">security: <i class="low">under 30</i> <i>30–70</i> <i class="up">over 70</i></span>';
  },
  z: 1,
  ox: 0,
  oy: 0,
  moved: 0,
  dragT: 0,
  hov: null, // where the pointer rests over the map (the edges)
  uk: 1,
  /* zoomed to z (1–14), the point under (x, y) on the screen kept where it is */
  zoomAt(x, y, z) {
    z = clamp(z, 1, 14);
    const r = this.cv.getBoundingClientRect(),
      bx = this.bx || this.W / 2,
      by = this.by || this.H / 2,
      dx = x - r.left - (bx + this.ox),
      dy = y - r.top - (by + this.oy),
      k = z / this.z;
    this.ox = x - r.left - bx - dx * k;
    this.oy = y - r.top - by - dy * k;
    this.z = z;
    if (z === 1) this.ox = this.oy = 0;
    this.draw();
  },
  /* the route as seen from a planet (`CHART.line`'s, kept apart: the route map keeps its own) */
  line(tr, F) {
    const key = tr.t0 + tr.to + F;
    if (this.rkey === key) return this.route;
    this.rkey = key;
    const out = [];
    for (let i = 0; i <= 72; i++) {
      const x = tr.d * (0.5 - 0.5 * Math.cos((Math.PI * i) / 72)),
        t = NAV.when(tr, x),
        p = vsub(NAV.pathAt(tr, x, t), SOL.posAt(F, t));
      out.push([p[0], p[2], x]);
    }
    return (this.route = out);
  },
  unzoom() {
    this.z = 1;
    this.ox = this.oy = 0;
  },
  open(view) {
    if (!this.el) this.init();
    this.unzoom();
    if (!this.pushed) {
      try {
        history.pushState({ eftfMap: 1 }, '');
        this.pushed = true;
      } catch (x) {}
    }
    this.on = true;
    this.el.style.display = 'block';
    document.body.classList.add('mapon'); // (the board and the route map put away under it)
    this.view = view || 'sun';
    this.sel = null;
    this.size();
    this.draw();
  },
  pushed: false,
  close() {
    if (!this.el) return;
    if (this.pushed) {
      this.pushed = false;
      try {
        history.back();
      } catch (x) {}
    } // (the step pushed on opening taken back: the page's back stays where it was)
    this.on = false;
    this.el.style.display = 'none';
    document.body.classList.remove('mapon');
  },
  size() {
    const k = Math.min(2, devicePixelRatio || 1);
    this.W = innerWidth;
    this.H = Math.max(200, innerHeight - (CFG.tb || 0)); // (above the taskbar: #sysmap ends there)
    this.k = k;
    this.cv.width = this.W * k;
    this.cv.height = this.H * k;
    this.cv.style.width = this.W + 'px';
    this.cv.style.height = this.H + 'px';
  },
  /* **the edges move the map** (the user, 2026-12-22: in Wallpaper Engine, the pointer held near an edge — the zones seen, faint): zoomed in only,
     the deeper into the zone the quicker, up to `EDGE_V` of the screen's height a second; the arrows on the bar stay */
  EDGE_V: 0.6,
  edges() {
    if (!CFG.we || this.z <= 1 || !this.W || this.W < 700) return null;
    const W = this.W,
      H = this.H,
      E = clamp(Math.min(W, H) * 0.05, 30, 72),
      b = this.el.querySelector('.bar'),
      t = b.offsetTop + b.offsetHeight + 4; // (under the bar, however many rows its buttons take: the user, 2026-12-23)
    return {
      E,
      list: [
        ['l', 0, t, E, H - t],
        ['r', W - E, t, E, H - t],
        ['u', 0, t, W, E],
        ['d', 0, H - E, W, E]
      ]
    };
  },
  edgeAt() {
    const Z = this.edges(),
      h = this.hov;
    if (!Z || !h) return null;
    let vx = 0,
      vy = 0;
    for (const [k, x, y, w, ht] of Z.list) {
      if (h.x < x || h.x > x + w || h.y < y || h.y > y + ht) continue;
      const d =
        k === 'l'
          ? 1 - h.x / Z.E
          : k === 'r'
            ? 1 - (this.W - h.x) / Z.E
            : k === 'u'
              ? 1 - (h.y - y) / Z.E
              : 1 - (this.H - h.y) / Z.E;
      const v = 0.35 + 0.65 * clamp(d, 0, 1);
      if (k === 'l') vx += v;
      else if (k === 'r') vx -= v;
      else if (k === 'u') vy += v;
      else vy -= v;
    }
    return vx || vy ? { vx, vy } : null;
  },
  tick(dt) {
    if (!this.on) return;
    const e = this.edgeAt();
    if (e) {
      const v = this.EDGE_V * this.H * dt,
        m = this.Rm || this.H;
      this.ox = clamp(this.ox + e.vx * v, -m, m);
      this.oy = clamp(this.oy + e.vy * v, -m, m);
      this.t = 0;
      this.draw();
      return;
    } // (every frame while it moves)
    if ((this.t += dt) < 0.25) return;
    this.t = 0;
    this.draw();
  },
  /* where a place is to be drawn: round a body (the planet in the system's view, the planet or the moon in a family's), or by itself */
  host(k) {
    const L = LOCATIONS[k];
    if (!L || !L.body) return null;
    return this.view === 'sun' ? BODIES[L.body].parent || L.body : L.body;
  },
  /* the planet in the middle of its family: its size on the map's scale, but never a great flat disc */
  disc(R, k) {
    return clamp(R(BODIES[k].R), 9 * (this.uk || 1), 22 * (this.uk || 1));
  },
  /* a place to reckon a body's distance by before it has one: its nearest known place, or the planet's */
  orbitKey(b) {
    return (
      Object.keys(LOCATIONS).find(k => LOCATIONS[k].body === b) ||
      Object.keys(LOCATIONS).find(k => LOCATIONS[k].body === (BODIES[b].parent || b)) ||
      'earth'
    );
  },
  kind(k) {
    const L = LOCATIONS[k],
      op = SIM.op(k);
    if (L.own) return 'post';
    if (op === 'strike' || SIM.hostile(k)) return 'raid';
    if (op === 'watch') return 'cov';
    if (op === 'mine') return L.raid ? 'raid' : 'rock';
    if (op === 'observe') return 'poi';
    if (L.set) return 'st';
    return null; // (a bare orbit: not marked, unless a mission wants it)
  },
  COL: {
    st: '#9fd0e8',
    post: '#6fe08a',
    raid: '#ff6b5a',
    cov: '#d9a35a',
    rock: '#a8a29a',
    poi: '#c7a8ff',
    orbit: '#9fd0e8'
  },
  /* as MENU's SECURITY card has it (the user, 2026-12-17: the map showed 30–70 in amber, read as red): red under 30, green over 70 — between, the
     bars' blue for a ring and white for a word */
  secCol(v, a) {
    return v < 30 ? `rgba(255,107,90,${a})` : v > 70 ? `rgba(111,224,138,${a})` : `rgba(159,208,232,${a})`;
  },
  secTxt(v, a) {
    return v < 30 || v > 70 ? this.secCol(v, a) : `rgba(232,244,251,${a})`;
  },
  mark(g, x, y, kd, r) {
    g.fillStyle = this.COL[kd] || '#9fd0e8';
    g.strokeStyle = g.fillStyle;
    g.beginPath();
    if (kd === 'post') {
      g.moveTo(x, y - r * 1.3);
      g.lineTo(x + r * 1.1, y);
      g.lineTo(x, y + r * 1.3);
      g.lineTo(x - r * 1.1, y);
      g.closePath();
      g.fill();
    } else if (kd === 'raid') {
      g.moveTo(x, y - r * 1.2);
      g.lineTo(x + r * 1.1, y + r * 0.9);
      g.lineTo(x - r * 1.1, y + r * 0.9);
      g.closePath();
      g.fill();
    } else if (kd === 'cov') {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        i ? g.lineTo(x + Math.cos(a) * r * 1.1, y + Math.sin(a) * r * 1.1) : g.moveTo(x + r * 1.1, y);
      }
      g.closePath();
      g.fill();
    } else if (kd === 'rock' || kd === 'orbit') {
      g.arc(x, y, r * 0.9, 0, TAU);
      if (kd === 'orbit') {
        g.lineWidth = 1.2;
        g.stroke();
      } else g.fill();
    } else if (kd === 'poi') {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU - Math.PI / 2,
          q = i % 2 ? r * 0.45 : r * 1.25;
        i ? g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) : g.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
      }
      g.closePath();
      g.fill();
    } else g.fillRect(x - r, y - r, r * 2, r * 2);
  },
  draw() {
    const g = this.g,
      W = this.W,
      H = this.H,
      S = SIM.S,
      ms = NAV.ms;
    if (!g || !S) return;
    g.setTransform(this.k, 0, 0, this.k, 0, 0);
    g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(2,6,11,0.95)';
    g.fillRect(0, 0, W, H);
    const small = W < 700,
      fs = small ? 9 : clamp(Math.round(Math.min(W, H) / 62), 10, 14),
      top = small ? 62 : 58,
      bot = small ? Math.min(H * 0.36, this.el.querySelector('.mapcard').offsetHeight + 16) : 40,
      right = small ? 0 : Math.min(380, W * 0.3),
      bx = (this.bx = (W - right) / 2),
      by = (this.by = top + (H - top - bot) / 2),
      cx = bx + this.ox,
      cy = by + this.oy,
      Rm = (this.Rm = Math.max(60, Math.min((W - right) / 2, (H - top - bot) / 2) - 24) * this.z),
      F = this.view,
      fam = F !== 'sun',
      /* **the marks by the screen, not by the scale** (the user, 2026-12-22: on a large screen a family's places were hard to hit — marks of a few
         pixels huddled round their body): larger with the screen (1 at 760 px high, 1.9 at 1440), 1.4 times that in a planet's family */
      uk = (this.uk = small ? 1 : clamp(Math.min(W, H) / 760, 1, 2.2) * (fam ? 1.4 : 1)),
      zz = clamp(Math.pow(this.z, 0.6), 1, 3.5),
      zk = zz * uk, // the marks grow as the map is zoomed (the user, 2026-12-17: Neptune's stayed as small as ever)
      sp = clamp(Math.pow(this.z, 0.9), 1, 7) * uk, // and spread out from their body faster than they grow (the user: they should draw apart too)
      fp = fam ? SOL.posAt(F, ms) : [0, 0, 0],
      r0 = fam ? BODIES[F].R * 1.6 : 0.25 * AU,
      rmax = fam
        ? Math.max(
            ...BODY_KEYS.filter(k => BODIES[k].parent === F).map(k => (BODIES[k].moon ? BODIES[k].moon.a : 384400)),
            BODIES[F].R * 10
          ) * 1.12
        : 34 * AU,
      lg = Math.log(1 + rmax / r0),
      R = r => (Rm * Math.log(1 + Math.max(0, r) / r0)) / lg,
      P = p => {
        const x = p[0] - fp[0],
          z = p[2] - fp[2],
          d = Math.hypot(x, z),
          q = d > 0 ? R(d) / d : 0;
        return [cx + x * q, cy + z * q];
      };
    this.hits = [];
    g.font = `${Math.round(fs * Math.min(zz, 1.4))}px ui-monospace, "Cascadia Mono", Consolas, "Courier New", monospace`;
    g.textBaseline = 'middle';
    const text = (s, x, y, col, al) => {
      g.fillStyle = col;
      g.textAlign = al || 'left';
      g.fillText(s, x, y);
    };
    /* the regions: rings shaded by security, their names and numbers */
    if (!fam) {
      this.BANDS.forEach(([r, a, b], i) => {
        const v = SIM.sec(r),
          ri = R(a * AU),
          ro = R(b * AU);
        g.fillStyle = this.secCol(v, 0.09);
        g.beginPath();
        g.arc(cx, cy, ro, 0, TAU);
        if (ri > 0) g.arc(cx, cy, ri, 0, TAU, true);
        g.fill();
        g.strokeStyle = this.secCol(v, 0.28);
        g.lineWidth = 1;
        g.beginPath();
        g.arc(cx, cy, ro, 0, TAU);
        g.stroke();
        const a1 = -Math.PI / 2 - 0.5 + i * 0.16,
          rm = (ri + ro) / 2;
        text(
          small ? `${Math.round(v)}` : `${SIM.REGIONS[r].short.toUpperCase()} ${Math.round(v)}`,
          cx + Math.cos(a1) * rm,
          cy + Math.sin(a1) * rm,
          this.secTxt(v, 0.85),
          'center'
        );
      });
    } else {
      const r = SIM.regionOf(F),
        v = SIM.sec(r);
      g.fillStyle = this.secCol(v, 0.06);
      g.beginPath();
      g.arc(cx, cy, Rm, 0, TAU);
      g.fill();
      text(
        `${SIM.REGIONS[r].name.toUpperCase()} · SECURITY ${Math.round(v)}`,
        cx,
        top + 4,
        this.secTxt(v, 0.9),
        'center'
      );
    }
    /* the orbits and the bodies */
    const bodies = fam ? [F, ...BODY_KEYS.filter(k => BODIES[k].parent === F)] : ['sun', ...this.PLANETS];
    g.lineWidth = 1;
    for (const k of bodies) {
      if (k === 'sun' || k === F) continue;
      const O = CHART.orbit(k);
      g.strokeStyle = 'rgba(150,200,230,0.2)';
      g.beginPath();
      O.forEach((p, i) => {
        const [x, y] = P([p[0] + fp[0], 0, p[1] + fp[2]]);
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      });
      g.stroke();
    }
    const pos = {};
    for (const k of bodies) {
      const [x, y] = k === 'sun' ? [cx, cy] : P(SOL.posAt(k, ms));
      pos[k] = [x, y];
      const big = k === 'sun' || k === F,
        rr = big ? (k === 'sun' ? 7 * zk : this.disc(R, k)) : 3.2 * zk;
      g.fillStyle = k === 'sun' ? '#ffd27a' : big ? '#9fd0e8' : 'rgba(200,225,240,0.9)';
      g.beginPath();
      g.arc(x, y, rr, 0, TAU);
      g.fill();
      if (k !== 'sun') {
        text(BODIES[k].name.toUpperCase(), x - rr - 6, y, 'rgba(200,228,245,0.85)', 'right'); // (to the left: the places' marks go round from the top, the right first)
        this.hits.push({ x, y, r: Math.max(14, rr + 6 * zk), body: k });
      }
      if (this.sel && this.sel.body === k) {
        g.strokeStyle = '#ffffff';
        g.lineWidth = 1.4;
        g.beginPath();
        g.arc(x, y, rr + 6, 0, TAU);
        g.stroke();
      }
    }
    /* the places: round their body, or where they are */
    const jobs = new Set([...S.jobs.map(m => m.to), ...S.jobs.map(m => m.dest)]),
      offers = new Set(S.offers.map(m => m.to)),
      ring = {};
    const keys = Object.keys(LOCATIONS).filter(
      k => k !== '__post' && !LOCATIONS[k].way && SIM.alive(k) && (this.kind(k) || jobs.has(k))
    );
    for (const k of keys) {
      const L = LOCATIONS[k],
        h = this.host(k);
      let x, y;
      if (h) {
        if (!pos[h]) continue;
        let n = (ring[h] = (ring[h] || 0) + 1) - 1,
          rr = h === F ? this.disc(R, h) + 10 * sp : 13 * sp,
          a = 0;
        for (let i = 0; i < 9; i++) {
          const st = Math.max(0.62, (11 * zk) / rr),
            per = Math.max(3, Math.floor(TAU / st + 1e-6));
          if (n < per) {
            a = -Math.PI / 2 + n * st;
            break;
          }
          n -= per;
          rr += 11 * sp;
        } // (round from the top, the marks a mark and a half apart; a ring full, the next one out)
        x = pos[h][0] + Math.cos(a) * rr;
        y = pos[h][1] + Math.sin(a) * rr;
      } else if (!fam) [x, y] = P(SOL.orbit(k, ms).pos);
      else continue;
      const kd = this.kind(k) || 'orbit';
      this.mark(g, x, y, kd, 4 * zk);
      if (jobs.has(k) || offers.has(k)) {
        g.strokeStyle = '#ffb454';
        g.lineWidth = jobs.has(k) ? 1.6 : 0.8;
        g.beginPath();
        g.arc(x, y, 8 * zk, 0, TAU);
        g.stroke();
      }
      if (this.sel && this.sel.loc === k) {
        g.strokeStyle = '#ffffff';
        g.lineWidth = 1.4;
        g.strokeRect(x - 9 * zk, y - 9 * zk, 18 * zk, 18 * zk);
      }
      if ((!h || fam) && !small) {
        if (!h || L.own)
          text(L.name.split(',')[0], x + 9 * zk, y + fs * 0.9 * Math.min(zz, 1.4), 'rgba(190,220,240,0.6)');
      } // (on a telephone no names but the bodies': no room)
      this.hits.push({ x, y, r: 10 * zk, loc: k });
    }
    /* the route */
    /* **in a planet's family the marks stand round their body as drawn, not where the places are**, so (the user, 2026-12-18: the line
       stopped short of the mark it was bound for; then, bent onto it, made a V the route map did not show): a hop within the family is a
       straight dash from where it set out to where it is bound (a mark, or a point and a name where there is none), the group on it by the
       way flown; a flight in from or out to another family is its way until it is near the place at this end, then straight to it */
    const tr = NAV.trip,
      way = [];
    if (tr) {
      const Lr = fam ? this.line(tr, F) : CHART.line(tr, 'sun'),
        at = p => (fam ? P([p[0] + fp[0], 0, p[1] + fp[2]]) : P([p[0], 0, p[1]])),
        famOf = k => {
          const L = LOCATIONS[k];
          return L && L.body ? BODIES[L.body].parent || L.body : null;
        },
        first = Lr[0],
        last = Lr[Lr.length - 1],
        in0 = fam && famOf(tr.from) === F,
        in1 = fam && famOf(tr.to) === F,
        mk0 = in0 && this.hits.find(h => h.loc && h.loc === tr.from),
        mk1 = in1 && this.hits.find(h => h.loc && h.loc === tr.to),
        A = in0 ? (mk0 ? [mk0.x, mk0.y] : at(first)) : null,
        B = in1 ? (mk1 ? [mk1.x, mk1.y] : at(last)) : null;
      if (A && B) way.push([A[0], A[1], 0], [B[0], B[1], 1]);
      else {
        const c0 = in0 ? 0.5 * Math.hypot(first[0], first[1]) : -1,
          c1 = in1 ? 0.5 * Math.hypot(last[0], last[1]) : -1; // (near the place itself, half its distance from the planet: twice that from the planet dropped the whole line out of the Moon — the review, 2026-12-18)
        if (A) way.push([A[0], A[1], 0]);
        for (const p of Lr) {
          const r = Math.hypot(p[0], p[1]),
            u = tr.d > 0 ? p[2] / tr.d : 0;
          if (fam && r > rmax * 1.1) {
            way.push(null);
            continue;
          } // (what lies beyond the family is not drawn)
          if (
            (in0 && u < 0.5 && Math.hypot(p[0] - first[0], p[1] - first[1]) < c0) ||
            (in1 && u > 0.5 && Math.hypot(p[0] - last[0], p[1] - last[1]) < c1)
          )
            continue; // (near a place at this end: straight to it)
          const [x, y] = at(p);
          way.push([x, y, u]);
        }
        if (B) way.push([B[0], B[1], 1]);
      }
      g.strokeStyle = 'rgba(255,180,84,0.75)';
      g.setLineDash([5, 4]);
      g.lineWidth = 1.4;
      g.beginPath();
      let pen = false;
      for (const w of way) {
        if (!w) {
          pen = false;
          continue;
        }
        pen ? g.lineTo(w[0], w[1]) : g.moveTo(w[0], w[1]);
        pen = true;
      }
      g.stroke();
      g.setLineDash([]);
      /* where it set out from and where it is bound, where no mark is: a point and its name (the user, 2026-12-18: the line began in the empty) */
      for (const [E, k, mk] of [
        [in0 && A, tr.from, mk0],
        [in1 && B, tr.to, mk1]
      ]) {
        const Le = LOCATIONS[k];
        if (!E || mk) continue;
        g.fillStyle = 'rgba(255,180,84,0.9)';
        g.beginPath();
        g.arc(E[0], E[1], 3.2 * zk, 0, TAU);
        g.fill();
        if (Le && !small) text(Le.name.split(',')[0], E[0] + 8 * zk, E[1] - fs * 0.9, 'rgba(255,200,130,0.8)');
      }
    } // (in a planet's family too: the user, 2026-12-18 — from the Earth to the Moon there was no line)
    /* the group */
    {
      const me = NAV.at.pos,
        Lh = LOCATIONS[S.loc];
      let x, y;
      if (!fam) [x, y] = P(me);
      else if (NAV.trip) {
        const u = NAV.trip.d > 0 ? clamp(NAV.x / NAV.trip.d, 0, 1) : 0;
        for (let i = 1; i < way.length && x == null; i++) {
          const a = way[i - 1],
            b = way[i];
          if (a && b && u >= a[2] && u <= b[2]) {
            const f = b[2] > a[2] ? (u - a[2]) / (b[2] - a[2]) : 0;
            x = a[0] + (b[0] - a[0]) * f;
            y = a[1] + (b[1] - a[1]) * f;
          }
        } // (on the line as drawn)
        if (x == null && Math.hypot(me[0] - fp[0], me[2] - fp[2]) < rmax * 1.1) [x, y] = P(me);
      } // (under way within the family)
      else if (Lh && Lh.body && (BODIES[Lh.body].parent || Lh.body) === F) {
        const h = Lh.body === F ? F : Lh.body;
        [x, y] = pos[h] ? [pos[h][0], pos[h][1] + (h === F ? this.disc(R, h) + 16 * zk : 14 * zk)] : [null, null];
      }
      if (x != null) {
        g.strokeStyle = '#ffffff';
        g.fillStyle = '#ffffff';
        g.lineWidth = 1.6;
        g.beginPath();
        g.arc(x, y, 6 * zk, 0, TAU);
        g.stroke();
        g.beginPath();
        g.arc(x, y, 1.8 * zk, 0, TAU);
        g.fill();
        text('TF 7', x, y + 15 * zk, '#ffffff', 'center');
      }
    }
    /* the edges that move the map (Wallpaper Engine, zoomed in): faint bands with an arrow, brighter under the pointer */
    const Z = this.edges();
    if (Z) {
      const on = this.edgeAt(),
        hot = k =>
          on &&
          ((k === 'l' && on.vx > 0) ||
            (k === 'r' && on.vx < 0) ||
            (k === 'u' && on.vy > 0) ||
            (k === 'd' && on.vy < 0));
      for (const [k, x, y, w, h] of Z.list) {
        const al = hot(k) ? 0.2 : 0.075,
          gr =
            k === 'l'
              ? g.createLinearGradient(x, 0, x + w, 0)
              : k === 'r'
                ? g.createLinearGradient(x + w, 0, x, 0)
                : k === 'u'
                  ? g.createLinearGradient(0, y, 0, y + h)
                  : g.createLinearGradient(0, y + h, 0, y);
        gr.addColorStop(0, `rgba(159,208,232,${al})`);
        gr.addColorStop(1, 'rgba(159,208,232,0)');
        g.fillStyle = gr;
        g.fillRect(x, y, w, h);
        const ax = k === 'l' ? x + w * 0.4 : k === 'r' ? x + w * 0.6 : x + w / 2,
          ay = k === 'u' ? y + h * 0.4 : k === 'd' ? y + h * 0.6 : y + h / 2,
          q = Z.E * 0.22,
          [dx, dy] = k === 'l' ? [-1, 0] : k === 'r' ? [1, 0] : k === 'u' ? [0, -1] : [0, 1];
        g.strokeStyle = `rgba(200,228,245,${hot(k) ? 0.85 : 0.35})`;
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(ax - dy * q - dx * q * 0.5, ay + dx * q - dy * q * 0.5);
        g.lineTo(ax + dx * q * 0.5, ay + dy * q * 0.5);
        g.lineTo(ax + dy * q - dx * q * 0.5, ay - dx * q - dy * q * 0.5);
        g.stroke();
      }
    }
    this.bar();
    this.card();
  },
  /* the bar along the top: the views, CLOSE */
  bar() {
    const B = this.el.querySelector('.bar'),
      key = this.view + '|' + (this.sure || '') + '|' + (this.z > 1) + '|' + !!CFG.we;
    if (B.dataset.k === key) return;
    B.dataset.k = key;
    B.innerHTML =
      `<b>SYSTEM MAP</b><span class="vw"><span class="views">` +
      ['sun', ...this.FAM]
        .map(
          v =>
            `<button data-view="${v}" class="${this.view === v ? 'on' : ''}">${v === 'sun' ? 'SYSTEM' : BODIES[v].name.toUpperCase()}</button>`
        )
        .join('') +
      `</span></span><span class="zoom">` +
      (CFG.we
        ? [
            ['l', '◀'],
            ['u', '▲'],
            ['d', '▼'],
            ['r', '▶']
          ]
            .map(([k, t]) => `<button class="pan" data-pan="${k}"${this.z > 1 ? '' : ' disabled'}>${t}</button>`)
            .join('')
        : '') + // (in Wallpaper Engine only: a browser has the drag and the wheel — the user, 2026-12-18)
      `<button data-zoom="1">+</button><button data-zoom="-1">−</button><button data-zoom="0">⟲</button></span><button data-close="1" class="close">CLOSE</button>`;
    /* (the user, 2026-12-17: on a telephone the planets' buttons do not all fit — a small arrow at the side there is more to scroll to) */
    const V = B.querySelector('.views'),
      W = B.querySelector('.vw'),
      more = () => {
        W.classList.toggle('r', V.scrollLeft + V.clientWidth < V.scrollWidth - 2);
        W.classList.toggle('l', V.scrollLeft > 2);
      };
    V.addEventListener('scroll', more);
    const on = V.querySelector('.on');
    if (on && on.offsetLeft + on.offsetWidth > V.clientWidth) V.scrollLeft = on.offsetLeft - 8;
    requestAnimationFrame(more);
    more();
  },
  /* the card of what is picked */
  card() {
    const C = this.el.querySelector('.mapcard'),
      S = SIM.S,
      sel = this.sel;
    let h = '';
    const go = k => {
      if (k === S.loc && !S.dest) return `<button disabled>HERE</button>`;
      if (!S.dest) {
        const ok = SIM.can(k) && !SIM.tanking();
        return `<button data-mgo="${k}"${ok ? '' : ' disabled'}>${ok ? 'GO' : 'TOO FAR'}</button>`;
      }
      const ok = SIM.canReroute(k),
        s = this.sure === 'g' + k;
      return `<button data-mgo="${k}" class="${s ? 'sure' : ''}"${ok ? '' : ' disabled'}>${k === S.dest || k === S.next ? 'BOUND' : s ? 'SURE?' : 'REROUTE'}</button>`;
    };
    /* whose a place is and whether it supplies the group (the user, 2026-12-17: at Uranus one could not tell whether it refuels) */
    const whose = k => {
        const L = LOCATIONS[k],
          w = L.own ? 'yours' : L.hv ? 'Consortium' : L.set && STATIONS[L.set] ? STATIONS[L.set].who : null;
        return (
          {
            yours: 'your outpost',
            Earth: 'Earth fleet',
            Civil: 'civil',
            Consortium: 'Halden-Vey',
            Covenant: 'Covenant',
            Raiders: 'raiders'
          }[w] || ''
        );
      },
      row = k => {
        const w = whose(k),
          sup = SIM.supplies(k);
        return `<div class="row"><b>${LOCATIONS[k].name}</b><small>${w ? w + ' · ' : ''}${SIM.tag(k)}${sup ? ' · <i class="up">resupply here</i>' : ''}</small><small>${UI.far(k)}</small>${go(k)}</div>`;
      };
    if (sel && sel.body) {
      const b = sel.body,
        r = SIM.regionOf(b),
        post = SIM.postAt(b),
        why = SIM.postWhyAt(b),
        P = SIM.POST,
        here = Object.keys(LOCATIONS).filter(
          k => k !== '__post' && LOCATIONS[k].body === b && !LOCATIONS[k].way && SIM.alive(k)
        ), // (every place at it, a bare orbit too: the user, 2026-12-17 — Triton's orbit was on LOCAL and not here)
        s = this.sure === 'b' + b,
        need = w =>
          ({
            'the budget': 'not enough budget',
            'the ore': 'not enough ore',
            'reaction mass': 'not enough reaction mass',
            'the tanker': 'waiting for the tanker'
          })[w] || w;
      h =
        `<b>${BODIES[b].name.toUpperCase()}</b><span>${SIM.REGIONS[r].name} · security ${UI.secV(r)}</span>` +
        (post
          ? `<small>Your outpost: ${LOCATIONS[post].name.split(',')[0]} · ${SIM.tag(post).replace('OUTPOST · ', '').toLowerCase()}.</small>`
          : why === 'one is here' || why === 'here'
            ? ''
            : `<small>No outpost of yours. ${P.cost} budget, ${P.ore} t of ore, ${UI.hrs(P.hours)} of work there, upkeep ${P.upkeep} a day.</small><div><i>${why ? need(why) : ''}</i><button data-mbuild="${b}" class="${s ? 'sure' : ''}"${why ? ' disabled' : ''}>${s ? 'SURE?' : 'BUILD AN OUTPOST'}</button></div>`) +
        here.map(row).join('') +
        (here.some(k => !LOCATIONS[k].set)
          ? ''
          : `<div class="row"><b>${BODIES[b].name} orbit</b><small>ORBIT · a new one, laid out when the group is sent</small><small>${UI.far(this.orbitKey(b))}</small>${S.dest ? '<button disabled>UNDER WAY</button>' : `<button data-morbit="${b}">GO</button>`}</div>`);
    } else if (sel && sel.loc && LOCATIONS[sel.loc]) {
      const k = sel.loc,
        m = S.jobs.filter(o => o.to === k || o.dest === k).length,
        o = S.offers.filter(o => o.to === k).length;
      h =
        `<b>${LOCATIONS[k].name.toUpperCase()}</b><span>${SIM.REGIONS[SIM.regionOf(k)] ? SIM.REGIONS[SIM.regionOf(k)].name + ' · security ' + UI.secV(SIM.regionOf(k)) : ''}</span>` +
        `<small>${SIM.tag(k)}${m ? ` · ${m} mission${m > 1 ? 's' : ''} of yours` : ''}${o ? ` · ${o} offered` : ''}</small>` +
        row(k);
    } else
      h = `<b>${this.view === 'sun' ? 'THE SYSTEM' : BODIES[this.view].name.toUpperCase()}</b><small>Tap a planet, a moon or a mark. ${this.view === 'sun' ? 'A planet with moons opens its family.' : ''}</small>`;
    if (C.dataset.h !== h) {
      C.dataset.h = h;
      C.innerHTML = h;
    }
  },
  click(e) {
    const b = e.target.closest('button');
    if (this.sure && Date.now() - this.sureT > 6000) this.sure = null;
    if (b) {
      if (b.disabled) return;
      const d = b.dataset;
      if (d.close) return this.close();
      if (d.zoom != null) {
        const r = this.cv.getBoundingClientRect(),
          zz = +d.zoom;
        if (!zz) this.unzoom();
        else
          this.zoomAt(
            r.left + (this.bx || this.W / 2),
            r.top + (this.by || this.H / 2),
            this.z * (zz > 0 ? 1.6 : 1 / 1.6)
          );
        this.draw();
        return;
      } // (+ − ⟲: about the middle)
      if (d.pan) {
        const st = Math.min(this.W, this.H) * 0.25,
          m = this.Rm || st * 4;
        if (d.pan === 'l') this.ox += st;
        else if (d.pan === 'r') this.ox -= st;
        else if (d.pan === 'u') this.oy += st;
        else this.oy -= st;
        this.ox = clamp(this.ox, -m, m);
        this.oy = clamp(this.oy, -m, m);
        this.draw();
        return;
      } // (◀ ▲ ▼ ▶: the view moved a quarter of the screen — Wallpaper Engine has no drag to speak of; Motherbase's way, the user, 2026-12-18)
      if (d.view) {
        this.unzoom();
        this.view = d.view;
        this.sel = d.view === 'sun' ? null : { body: d.view };
      } else if (d.mgo) {
        const S = SIM.S;
        if (!S.dest) {
          if (SIM.go(d.mgo) && typeof MUSIC !== 'undefined') MUSIC.say('course');
        } else if (this.sure === 'g' + d.mgo) {
          this.sure = null;
          if (SIM.reroute(d.mgo) && typeof MUSIC !== 'undefined') MUSIC.say('reroute');
        } else {
          this.sure = 'g' + d.mgo;
          this.sureT = Date.now();
        }
      } else if (d.morbit) {
        const k = SIM.orbitAt(d.morbit);
        if (k && SIM.go(k) && typeof MUSIC !== 'undefined') MUSIC.say('course');
        // a body with no orbit of its own yet: one laid out, and the group sent (the user, 2026-12-17)
      } else if (d.mbuild) {
        if (this.sure === 'b' + d.mbuild) {
          this.sure = null;
          if (SIM.buildPost(d.mbuild) && typeof MUSIC !== 'undefined') MUSIC.say('build');
        } else {
          this.sure = 'b' + d.mbuild;
          this.sureT = Date.now();
        }
      }
      if (typeof UI !== 'undefined') UI.key = '';
      this.draw();
      return;
    }
    if (e.target !== this.cv || Date.now() - this.dragT < 250) return; // (a drag or a pinch is no tap)
    const r = this.cv.getBoundingClientRect(),
      x = e.clientX - r.left,
      y = e.clientY - r.top;
    let best = null,
      bd = Infinity;
    for (const h of this.hits) {
      const d = Math.hypot(h.x - x, h.y - y);
      if (d < h.r && d < bd) {
        bd = d;
        best = h;
      }
    }
    if (!best) this.sel = null;
    else if (best.body) {
      if (this.view === 'sun' && this.FAM.includes(best.body)) {
        this.view = best.body;
        this.unzoom();
      }
      this.sel = { body: best.body };
    } else this.sel = { loc: best.loc };
    this.draw();
  }
};
