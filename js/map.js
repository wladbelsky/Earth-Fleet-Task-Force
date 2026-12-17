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
    addEventListener('resize', () => this.on && this.size());
    addEventListener('keydown', e => {
      if (this.on && e.key === 'Escape') this.close();
    });
    d.querySelector('.legend').innerHTML =
      '<span><b class="k st"></b>station</span><span><b class="k post"></b>your outpost</span><span><b class="k raid"></b>raiders</span>' +
      '<span><b class="k cov"></b>Covenant</span><span><b class="k rock"></b>claim</span><span><b class="k poi"></b>point of interest</span>' +
      '<span><b class="k job"></b>your mission</span><span class="sec">security: <i class="low">under 30</i> <i>30–70</i> <i class="up">over 70</i></span>';
  },
  open(view) {
    if (!this.el) this.init();
    this.on = true;
    this.el.style.display = 'block';
    document.body.classList.add('mapon'); // (the board and the route map put away under it)
    this.view = view || 'sun';
    this.sel = null;
    this.size();
    this.draw();
  },
  close() {
    if (!this.el) return;
    this.on = false;
    this.el.style.display = 'none';
    document.body.classList.remove('mapon');
  },
  size() {
    const k = Math.min(2, devicePixelRatio || 1);
    this.W = innerWidth;
    this.H = innerHeight;
    this.k = k;
    this.cv.width = this.W * k;
    this.cv.height = this.H * k;
    this.cv.style.width = this.W + 'px';
    this.cv.style.height = this.H + 'px';
  },
  tick(dt) {
    if (!this.on) return;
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
    return clamp(R(BODIES[k].R), 9, 22);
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
  secCol(v, a) {
    return v < 30 ? `rgba(255,107,90,${a})` : v > 70 ? `rgba(111,224,138,${a})` : `rgba(255,180,84,${a})`;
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
      cx = (W - right) / 2,
      cy = top + (H - top - bot) / 2,
      Rm = Math.max(60, Math.min((W - right) / 2, (H - top - bot) / 2) - 24),
      F = this.view,
      fam = F !== 'sun',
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
    g.font = `${fs}px ui-monospace, "Cascadia Mono", Consolas, "Courier New", monospace`;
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
          this.secCol(v, 0.85),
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
        this.secCol(v, 0.9),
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
        rr = big ? (k === 'sun' ? 7 : this.disc(R, k)) : 3.2;
      g.fillStyle = k === 'sun' ? '#ffd27a' : big ? '#9fd0e8' : 'rgba(200,225,240,0.9)';
      g.beginPath();
      g.arc(x, y, rr, 0, TAU);
      g.fill();
      if (k !== 'sun') {
        text(BODIES[k].name.toUpperCase(), x - rr - 6, y, 'rgba(200,228,245,0.85)', 'right'); // (to the left: the places' marks go round from the top, the right first)
        this.hits.push({ x, y, r: Math.max(14, rr + 6), body: k });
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
        const n = (ring[h] = (ring[h] || 0) + 1) - 1,
          base = h === F ? this.disc(R, h) + 10 : 13,
          a = -Math.PI / 2 + n * 0.62,
          rr = base + Math.floor(n / 10) * 11;
        x = pos[h][0] + Math.cos(a) * rr;
        y = pos[h][1] + Math.sin(a) * rr;
      } else if (!fam) [x, y] = P(SOL.orbit(k, ms).pos);
      else continue;
      const kd = this.kind(k) || 'orbit';
      this.mark(g, x, y, kd, 4);
      if (jobs.has(k) || offers.has(k)) {
        g.strokeStyle = '#ffb454';
        g.lineWidth = jobs.has(k) ? 1.6 : 0.8;
        g.beginPath();
        g.arc(x, y, 8, 0, TAU);
        g.stroke();
      }
      if (this.sel && this.sel.loc === k) {
        g.strokeStyle = '#ffffff';
        g.lineWidth = 1.4;
        g.strokeRect(x - 9, y - 9, 18, 18);
      }
      if ((!h || fam) && !small) {
        if (!h || L.own) text(L.name.split(',')[0], x + 9, y + fs * 0.9, 'rgba(190,220,240,0.6)');
      } // (on a telephone no names but the bodies': no room)
      this.hits.push({ x, y, r: 10, loc: k });
    }
    /* the route */
    const tr = NAV.trip;
    if (tr && !fam) {
      const Lr = CHART.line(tr, 'sun');
      g.strokeStyle = 'rgba(255,180,84,0.75)';
      g.setLineDash([5, 4]);
      g.lineWidth = 1.4;
      g.beginPath();
      Lr.forEach((p, i) => {
        const [x, y] = P([p[0], 0, p[1]]);
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      });
      g.stroke();
      g.setLineDash([]);
    }
    /* the group */
    {
      const me = NAV.at.pos,
        Lh = LOCATIONS[S.loc];
      let x, y;
      if (!fam) [x, y] = P(me);
      else if (Lh && Lh.body && (BODIES[Lh.body].parent || Lh.body) === F && !S.dest) {
        const h = Lh.body === F ? F : Lh.body;
        [x, y] = pos[h] ? [pos[h][0], pos[h][1] + (h === F ? this.disc(R, h) + 16 : 14)] : [null, null];
      }
      if (x != null) {
        g.strokeStyle = '#ffffff';
        g.fillStyle = '#ffffff';
        g.lineWidth = 1.6;
        g.beginPath();
        g.arc(x, y, 6, 0, TAU);
        g.stroke();
        g.beginPath();
        g.arc(x, y, 1.8, 0, TAU);
        g.fill();
        text('TF 7', x, y + 15, '#ffffff', 'center');
      }
    }
    this.bar();
    this.card();
  },
  /* the bar along the top: the views, CLOSE */
  bar() {
    const B = this.el.querySelector('.bar'),
      key = this.view + '|' + (this.sure || '');
    if (B.dataset.k === key) return;
    B.dataset.k = key;
    B.innerHTML =
      `<b>SYSTEM MAP</b><span class="views">` +
      ['sun', ...this.FAM]
        .map(
          v =>
            `<button data-view="${v}" class="${this.view === v ? 'on' : ''}">${v === 'sun' ? 'SYSTEM' : BODIES[v].name.toUpperCase()}</button>`
        )
        .join('') +
      `</span><button data-close="1" class="close">CLOSE</button>`;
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
          k =>
            k !== '__post' && LOCATIONS[k].body === b && !LOCATIONS[k].way && SIM.alive(k) && (this.kind(k) || k === b)
        ),
        s = this.sure === 'b' + b,
        need = w => (w === 'the budget' ? 'not enough budget' : w === 'the ore' ? 'not enough ore' : w);
      h =
        `<b>${BODIES[b].name.toUpperCase()}</b><span>${SIM.REGIONS[r].name} · security ${UI.secV(r)}</span>` +
        (post
          ? `<small>Your outpost: ${LOCATIONS[post].name.split(',')[0]} · ${SIM.tag(post).replace('OUTPOST · ', '').toLowerCase()}.</small>`
          : why === 'one is here' || why === 'here'
            ? ''
            : `<small>No outpost of yours. ${P.cost} budget, ${P.ore} t of ore, ${UI.hrs(P.hours)} of work there, upkeep ${P.upkeep} a day.</small><div><i>${why ? need(why) : ''}</i><button data-mbuild="${b}" class="${s ? 'sure' : ''}"${why ? ' disabled' : ''}>${s ? 'SURE?' : 'BUILD AN OUTPOST'}</button></div>`) +
        here.map(row).join('');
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
      if (d.view) {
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
      } else if (d.mbuild) {
        if (this.sure === 'b' + d.mbuild) {
          this.sure = null;
          SIM.buildPost(d.mbuild);
        } else {
          this.sure = 'b' + d.mbuild;
          this.sureT = Date.now();
        }
      }
      if (typeof UI !== 'undefined') UI.key = '';
      this.draw();
      return;
    }
    if (e.target !== this.cv) return;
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
      if (this.view === 'sun' && this.FAM.includes(best.body)) this.view = best.body;
      this.sel = { body: best.body };
    } else this.sel = { loc: best.loc };
    this.draw();
  }
};
