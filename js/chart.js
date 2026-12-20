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
  el: null,
  g: null,
  t: 1,
  W: 0,
  H: 0,
  k: 1,
  orbits: {},
  hov: false,
  route: null,
  key: '',
  PHASE: {
    orbit: 'IN ORBIT',
    align: 'TURNING TO DEPART',
    burn1: 'BURN',
    flip: 'FLIP',
    burn2: 'BRAKING BURN',
    arrive: 'ARRIVED'
  },
  init() {
    const c = (this.el = document.createElement('canvas'));
    c.id = 'chart';
    document.body.appendChild(c);
    /* a tap on it: the system map (stage 22). In Wallpaper Engine only by the button in its top right corner (the user, 2026-12-19: the desktop is
       clicked for other things, a click on the chart by the way opened the map) */
    const at = e => {
        const b = this.knobAt();
        return b && e.offsetX >= b.x && e.offsetX <= b.x + b.s && e.offsetY >= b.y && e.offsetY <= b.y + b.s;
      },
      can = () => typeof MAP !== 'undefined' && typeof SIM !== 'undefined' && SIM.on;
    c.addEventListener('click', e => can() && (!CFG.we || at(e)) && MAP.open());
    c.addEventListener('mousemove', e => {
      const h = !!(CFG.we && at(e));
      c.style.cursor = CFG.we && !h ? 'default' : '';
      if (h !== this.hov) {
        this.hov = h;
        this.draw();
      }
    });
    c.addEventListener('mouseleave', () => {
      if (this.hov) {
        this.hov = false;
        this.draw();
      }
    });
    this.g = c.getContext('2d');
    addEventListener('resize', () => this.size());
    this.size();
    this.show();
  },
  show() {
    if (this.el) this.el.style.display = CFG.map === false ? 'none' : 'block';
  },
  size() {
    const W = Math.round(
        clamp(Math.min(innerHeight * 0.36, innerWidth * 0.46), innerWidth < 700 || innerHeight < 480 ? 150 : 250, 470)
      ),
      H = Math.round(W * 0.84),
      k = Math.min(2, devicePixelRatio || 1);
    this.W = W;
    this.H = H;
    this.k = k;
    this.el.width = W * k;
    this.el.height = H * k;
    this.el.style.width = W + 'px';
    this.el.style.height = H + 'px';
    this.t = 1;
  },
  tick(dt) {
    if (!this.el || CFG.map === false) return;
    if ((this.t += dt) < 0.25) return;
    this.t = 0;
    this.draw();
  },
  /* a body's path round its centre, once: [x, z] km from it (the Sun's planets; a planet's moons) */
  orbit(k) {
    if (this.orbits[k]) return this.orbits[k];
    const b = BODIES[k],
      par = b.parent || 'sun',
      P = b.moon
        ? Math.abs(b.moon.P) * 86400
        : k === 'moon'
          ? 27.32 * 86400
          : TAU * Math.sqrt((KEPLER[k === 'earth' ? 'emb' : k][0] * AU) ** 3 / BODIES.sun.GM),
      out = [];
    for (let i = 0; i <= 96; i++) {
      const t = NAV.ms + (P * 1000 * i) / 96,
        p = vsub(SOL.posAt(k, t), SOL.posAt(par, t));
      out.push([p[0], p[2]]);
    }
    return (this.orbits[k] = out);
  },
  /* the trip's line: where the group is on its way, each point on its own date, seen from the chart's centre body */
  line(tr, F) {
    const key = tr.t0 + tr.to + F;
    if (this.key === key) return this.route;
    this.key = key;
    const out = [];
    for (let i = 0; i <= 72; i++) {
      const x = tr.d * (0.5 - 0.5 * Math.cos((Math.PI * i) / 72)),
        t = NAV.when(tr, x),
        p = vsub(NAV.pathAt(tr, x, t), SOL.posAt(F, t));
      out.push([p[0], p[2], x, p[1]]); // (its height above the plane too: what passes under the planet is hidden by its disc)
    }
    return (this.route = out);
  },
  dist(km) {
    return km < 3e6 ? Math.round(km / 1000).toLocaleString('en-US') + ' 000 km' : (km / AU).toFixed(2) + ' AU';
  },
  span(days) {
    return days < 2 ? (days * 24).toFixed(1) + ' h' : days.toFixed(1) + ' d';
  },
  /* **the tactical plot** (in a fight, in place of the system's chart): looking down on the group's own frame — its way up the plot, starboard to the
     right — rings at round ranges, ours as arrows by their bows, the enemy as red diamonds, the base a square, missiles as dots, the drill's targets
     amber crosses (no sweep: the user did not want one); the count of contacts and the scale under it */
  radar(g, W, H, fs, top, bot, pad, pw, ph) {
    const B = BATTLE,
      ships = FLEET.ships,
      foes = B.foes(),
      it = B.kind === 'strike' && SETS.loc === NAV.loc && SETS.list[0],
      hi = '#e8f4fb',
      lo = 'rgba(190,225,245,0.7)',
      red = '#ff6a4a',
      blue = '#8fd0ff',
      tk = typeof WORK !== 'undefined' && !B.on && !WORK.insp() ? WORK.called() : null; // the called tanker's way in
    const others =
      typeof WORK !== 'undefined'
        ? WORK.guests.filter(c => !c.gone && !c.dead && !c.sim && !foes.includes(c) && c.pos.length() < 15000)
        : []; // who else is there: friends green, a hauler not yet inspected yellow (the user, 2026-12-17)
    let far = 1200;
    for (const c of foes.concat(others)) far = Math.max(far, c.pos.length());
    if (it) far = Math.max(far, it.p.length() + it.R * 0.5);
    for (const t of B.targets) far = Math.max(far, t.p.length());
    for (const t of B.laid || []) far = Math.max(far, Math.min(t.p.length(), 4000));
    if (B.hulk) far = Math.max(far, B.hulk.p.length());
    const ring = [500, 1000, 2000, 5000, 10000, 20000, 50000].find(r => r * 3 >= far * 1.1) || 50000,
      R = (Math.min(pw, ph) / 2) * 0.94,
      sc = R / (ring * 3),
      ox = pad + pw / 2,
      oy = top + ph / 2;
    const P = p => [ox + p.z * sc, oy - p.x * sc];
    g.save();
    g.beginPath();
    g.rect(pad, top, pw, ph);
    g.clip();
    g.strokeStyle = 'rgba(150,200,230,0.22)';
    g.lineWidth = 1;
    for (let k = 1; k <= 3; k++) {
      g.beginPath();
      g.arc(ox, oy, ring * k * sc, 0, TAU);
      g.stroke();
    }
    g.beginPath();
    g.moveTo(ox - R, oy);
    g.lineTo(ox + R, oy);
    g.moveTo(ox, oy - R);
    g.lineTo(ox, oy + R);
    g.stroke();
    const dot = (p, r, col) => {
      const [x, y] = P(p);
      g.fillStyle = col;
      g.beginPath();
      g.arc(x, y, r, 0, TAU);
      g.fill();
    };
    if (it) {
      const [x, y] = P(it.p),
        s = Math.max(5, it.R * 0.4 * sc);
      g.strokeStyle = red;
      g.lineWidth = 1.5;
      g.strokeRect(x - s, y - s, 2 * s, 2 * s);
      g.fillStyle = red;
      g.textAlign = 'left';
      g.fillText('BASE', x + s + 4, y);
    }
    for (const t of B.hulk ? [...B.targets, B.hulk] : B.targets) {
      const [x, y] = P(t.p),
        s = t.hulk ? 7 : 4; // the hulk for the great guns larger
      g.strokeStyle = '#ffb454';
      g.lineWidth = t.hulk ? 2 : 1.5;
      g.beginPath();
      g.moveTo(x - s, y - s);
      g.lineTo(x + s, y + s);
      g.moveTo(x + s, y - s);
      g.lineTo(x - s, y + s);
      g.stroke();
    }
    for (const t of B.laid || []) {
      const [x, y] = P(t.p);
      g.strokeStyle = red;
      g.lineWidth = 1.2;
      g.beginPath();
      g.arc(x, y, 3, 0, TAU);
      g.stroke();
    } // mines (stage 25): red rings — no marker on the screen, too many of them
    for (const m of B.miss) dot(m.p, 1.6, m.side ? red : blue);
    if (typeof WORK !== 'undefined')
      for (const c of WORK.guests)
        if (c.sim && c.simOut > 0 && !c.gone) {
          const [x, y] = P(c.pos);
          g.strokeStyle = '#ffd24a';
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(x, y - 5);
          g.lineTo(x + 4, y);
          g.lineTo(x, y + 5);
          g.lineTo(x - 4, y);
          g.closePath();
          g.stroke();
        } // (an exercise's ship ruled out for a while: hollow)
    for (const c of foes) {
      const [x, y] = P(c.pos);
      g.fillStyle = c.sim ? '#ffd24a' : red; // (an exercise's other group: amber — stage 26)
      g.beginPath();
      g.moveTo(x, y - 5);
      g.lineTo(x + 4, y);
      g.lineTo(x, y + 5);
      g.lineTo(x - 4, y);
      g.closePath();
      g.fill();
    }
    if (tk) {
      const [x, y] = P(tk.pos);
      if (tk.stops.length) {
        const [ax, ay] = P(tk.along);
        g.strokeStyle = 'rgba(111,224,138,0.75)';
        g.lineWidth = 1.2;
        g.setLineDash([4, 4]);
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(ax, ay);
        g.stroke();
        g.setLineDash([]);
      }
      g.fillStyle = '#6fe08a';
      g.textAlign = 'left';
      g.fillText('TANKER', x + 7, y);
    }
    for (const c of others) {
      const [x, y] = P(c.pos),
        unk = c.role === 'insp' && !c.done,
        s = 4;
      g.lineWidth = 1.5;
      if (unk) {
        g.strokeStyle = '#ffd24a';
        g.beginPath();
        g.rect(x - s, y - s, 2 * s, 2 * s);
        g.stroke();
      } else {
        g.fillStyle = '#6fe08a';
        g.beginPath();
        g.rect(x - s * 0.8, y - s * 0.8, s * 1.6, s * 1.6);
        g.fill();
      }
    }
    /* our boats out (the user, 2026-12-16: a shuttle seen alongside a hauler was nobody on the plot): small blue dots, a drone the smallest */
    if (typeof WORK !== 'undefined')
      for (const c of WORK.craft) if (c.out && !c.towHid) dot(c.pos, c.key === 'drone' ? 1.3 : 2.2, blue);
    for (const sh of ships) {
      const [x, y] = P(sh.slot),
        f = _rf.set(1, 0, 0).applyQuaternion(sh.q),
        a = Math.atan2(-f.x, f.z),
        s = clamp(sh.S.len * sc, 4, 9);
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.fillStyle = sh.dmg > 70 ? 'rgba(143,208,255,0.35)' : blue;
      g.beginPath();
      g.moveTo(s, 0);
      g.lineTo(-s * 0.7, s * 0.6);
      g.lineTo(-s * 0.4, 0);
      g.lineTo(-s * 0.7, -s * 0.6);
      g.closePath();
      g.fill();
      g.restore();
    }
    g.restore();
    const line = (s, y, col, right) => {
      g.fillStyle = col;
      g.textAlign = right ? 'right' : 'left';
      g.fillText(s, right ? W - pad - (y < fs * 2 && this.knobAt() ? this.knobAt().s + 3 : 0) : pad, y);
    };
    line('TACTICAL', fs * 1.1, hi);
    line(
      {
        strike: 'STRIKE',
        raid: 'RAIDERS',
        drill: 'DRILL · SIMULATED ROUNDS',
        exercise: 'EXERCISE · SIMULATED ROUNDS',
        ambush: 'AMBUSH',
        watch: 'COVENANT',
        hv: 'HALDEN-VEY',
        defend: 'DEFENSE',
        sweep: 'CLEARING',
        rogue: 'CONTRABAND',
        intercept: 'INTERCEPTION',
        field: 'MINEFIELD'
      }[B.cov() ? (B.faction() === 'consortium' ? 'hv' : 'watch') : B.kind] ||
        (B.on ? 'ENGAGED' : tk ? 'TANKER' : 'INSPECTION'),
      fs * 1.1,
      B.kind === 'drill' ? '#ffb454' : B.on ? red : tk ? '#6fe08a' : '#ffd24a',
      true
    );
    {
      const unk = others.filter(c => c.role === 'insp' && !c.done).length,
        fr = others.length - unk;
      const d = tk && tk.pos.distanceTo(FLEET.ships[0].slot),
        ds = d >= 1000 ? (d / 1000).toFixed(1) + ' km' : Math.round(d / 10) * 10 + ' m';
      line(
        tk
          ? WORK.callSay(tk) + ` · ${ds}`
          : (B.kind === 'drill'
              ? `${B.targets.length} TARGET${B.targets.length === 1 ? '' : 'S'} · PRACTICE`
              : B.kind === 'field'
                ? `${(B.laid || []).length} MINES AHEAD`
                : B.kind === 'exercise'
                  ? (() => {
                      const X = WORK.guests.filter(c => c.sim && !c.gone),
                        o = X.filter(c => c.simOut > 0).length;
                      return `TF ${X[0] ? X[0].tf : ''} · ${X.length - o} IN PLAY · ${o} RULED OUT`;
                    })()
                  : `${foes.length + (it ? 1 : 0)} CONTACT${foes.length + (it ? 1 : 0) === 1 ? '' : 'S'} · ${B.miss.filter(m => m.side).length} INBOUND` +
                    ((B.laid || []).length ? ` · ${B.laid.length} MINES` : '')) +
              (fr ? ` · ${fr} FRIENDLY` : '') +
              (unk ? ` · ${unk} UNKNOWN` : ''),
        fs * 2.35,
        lo
      );
    }
    line(`RINGS ${ring < 1000 ? ring + ' m' : ring / 1000 + ' km'}`, H - fs * 1.2, lo);
    line(`${ships.filter(s => s.dmg <= 70).length} OF ${ships.length} IN ACTION`, H - fs * 1.2, lo, true);
  },
  /* the map's button (Wallpaper Engine, with the game): a square in the top right corner, in CSS px of the chart */
  knobAt() {
    if (!CFG.we || typeof SIM === 'undefined' || !SIM.on || typeof MAP === 'undefined') return null;
    const s = Math.max(20, Math.round((this.W / 30) * 2.1));
    return { x: this.W - s - 3, y: 3, s };
  },
  draw() {
    this.paint();
    this.knob();
  },
  /* four arrows out to the corners: to the whole screen */
  knob() {
    const b = this.knobAt();
    if (!b) return;
    const g = this.g,
      c = this.hov ? '#ffb454' : 'rgba(190,225,245,0.85)',
      cx = b.x + b.s / 2,
      cy = b.y + b.s / 2,
      r = b.s / 2,
      a = r * 0.36;
    g.setTransform(this.k, 0, 0, this.k, 0, 0);
    g.fillStyle = this.hov ? 'rgba(40,28,8,0.85)' : 'rgba(3,9,15,0.8)';
    g.fillRect(b.x, b.y, b.s, b.s);
    g.strokeStyle = this.hov ? '#ffb454' : 'rgba(150,200,230,0.5)';
    g.lineWidth = 1;
    g.strokeRect(b.x + 0.5, b.y + 0.5, b.s - 1, b.s - 1);
    g.strokeStyle = c;
    g.lineWidth = Math.max(1.4, b.s / 16);
    g.lineCap = 'square';
    g.beginPath();
    for (const [dx, dy] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1]
    ]) {
      const tx = cx + dx * r * 0.62,
        ty = cy + dy * r * 0.62;
      g.moveTo(cx + dx * r * 0.14, cy + dy * r * 0.14);
      g.lineTo(tx, ty);
      g.moveTo(tx - dx * a, ty);
      g.lineTo(tx, ty);
      g.lineTo(tx, ty - dy * a);
    }
    g.stroke();
    g.lineCap = 'butt';
  },
  paint() {
    const g = this.g,
      W = this.W,
      H = this.H,
      tr = NAV.trip,
      ms = NAV.ms,
      root = E => (E.free ? 'sun' : BODIES[E.body].parent || E.body);
    g.setTransform(this.k, 0, 0, this.k, 0, 0);
    g.clearRect(0, 0, W, H);
    const fs = Math.round(W / 30),
      top = fs * 3.9,
      bot = fs * 3.6,
      pad = fs * 0.9,
      pw = W - pad * 2,
      ph = H - top - bot;
    g.fillStyle = 'rgba(3,9,15,0.5)';
    g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(150,200,230,0.28)';
    g.lineWidth = 1;
    g.strokeRect(0.5, 0.5, W - 1, H - 1);
    g.font = `${fs}px ui-monospace, "Cascadia Mono", Consolas, "Courier New", monospace`;
    g.textBaseline = 'middle';
    if (
      typeof BATTLE !== 'undefined' &&
      (BATTLE.real() ||
        (BATTLE.on && BATTLE.kind === 'drill' && NAV.phase === 'orbit') ||
        (typeof WORK !== 'undefined' && (WORK.insp() || WORK.called()) && NAV.phase === 'orbit'))
    )
      return this.radar(g, W, H, fs, top, bot, pad, pw, ph); // in a fight: the plot round the group (the user, 2026-12-16)
    /* which chart: a planet's own when both ends are in its family, else the Sun's */
    const F = tr && root(tr.A) === root(tr.B) ? root(tr.A) : 'sun',
      fp = SOL.posAt(F, ms),
      me = vsub(NAV.at.pos, fp),
      L = tr ? this.line(tr, F) : null;
    let x0, x1, z0, z1;
    if (L) {
      x0 = z0 = Infinity;
      x1 = z1 = -Infinity;
      for (const p of L) {
        x0 = Math.min(x0, p[0]);
        x1 = Math.max(x1, p[0]);
        z0 = Math.min(z0, p[1]);
        z1 = Math.max(z1, p[1]);
      }
      /* the chart's middle (the Sun, the planet) in the frame — unless the trip is small beside how far it is from it (the user, 2026-12-16:
         a hop in the belt on the whole system's chart was a dot, its two names one smudge): then the trip itself fills the chart */
      const span = Math.max(x1 - x0, z1 - z0),
        off = Math.hypot((x0 + x1) / 2, (z0 + z1) / 2);
      if (span > 0.25 * off) {
        x0 = Math.min(x0, 0);
        x1 = Math.max(x1, 0);
        z0 = Math.min(z0, 0);
        z1 = Math.max(z1, 0);
      } else {
        const h = Math.max(span * 0.7, 2e4),
          mx = (x0 + x1) / 2,
          mz = (z0 + z1) / 2;
        x0 = mx - h;
        x1 = mx + h;
        z0 = mz - h;
        z1 = mz + h;
      }
    } else {
      const r = Math.max(1.5 * AU, Math.hypot(me[0], me[2]) * 1.25);
      x0 = z0 = -r;
      x1 = z1 = r;
    }
    const cx = (x0 + x1) / 2,
      cz = (z0 + z1) / 2,
      sc = Math.min(pw / Math.max(1, x1 - x0), ph / Math.max(1, z1 - z0)) * 0.8,
      ox = pad + pw / 2,
      oy = top + ph / 2;
    const X = x => ox + (x - cx) * sc,
      Y = z => oy + (z - cz) * sc,
      at = (k, t) => {
        const p = vsub(SOL.posAt(k, t), SOL.posAt(F, t));
        return [X(p[0]), Y(p[2])];
      };
    g.save();
    g.beginPath();
    g.rect(pad, top, pw, ph);
    g.clip();
    /* the orbits and the bodies */
    const kids = BODY_KEYS.filter(
        k => k !== 'sun' && (BODIES[k].parent || 'sun') === F && k !== 'vesta' && k !== 'phobos' && k !== 'deimos'
      ),
      ends = tr ? [tr.A, tr.B].filter(E => !E.free).map(E => E.body) : NAV.at.body !== 'sun' ? [NAV.at.body] : [];
    g.lineWidth = 1;
    for (const k of kids) {
      const O = this.orbit(k);
      g.strokeStyle = ends.includes(k) ? 'rgba(150,200,230,0.5)' : 'rgba(150,200,230,0.22)';
      g.beginPath();
      O.forEach((p, i) => (i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1]))));
      g.stroke();
    }
    const R = Math.max(2.5, BODIES[F].R * sc);
    g.fillStyle = F === 'sun' ? '#ffd27a' : '#9fd0e8';
    g.beginPath();
    g.arc(X(0), Y(0), Math.min(R, fs * 2), 0, TAU);
    g.fill();
    const centre = F === 'sun' ? null : BODIES[F].name.toUpperCase();
    const put = [];
    const label = (x, y, s, col) => {
      g.fillStyle = col || 'rgba(190,225,245,0.85)';
      const w = g.measureText(s).width,
        lx = clamp(x + 6 + w > pad + pw ? x - 6 - w : x + 6, pad + 2, pad + pw - w - 2);
      let ly = clamp(y - fs * 0.7, top + fs * 0.6, top + ph - fs * 0.6);
      for (let i = 0; i < 4 && put.some(r => lx < r[0] + r[2] && r[0] < lx + w && Math.abs(ly - r[1]) < fs * 1.1); i++)
        ly = clamp(
          ly + (ly + fs * 1.3 < top + ph - fs * 0.6 ? fs * 1.3 : -fs * 1.3),
          top + fs * 0.6,
          top + ph - fs * 0.6
        ); // (one over another: moved apart)
      put.push([lx, ly, w]);
      g.textAlign = 'left';
      g.fillText(s, lx, ly);
    }; // a name stays inside the chart
    for (const k of kids) {
      const [x, y] = at(k, ms),
        end = ends.includes(k);
      g.fillStyle = end ? '#e8f4fb' : 'rgba(170,210,235,0.75)';
      g.beginPath();
      g.arc(x, y, end ? 2.6 : 1.7, 0, TAU);
      g.fill();
      if (
        end ||
        (!tr &&
          sc * vlen(vsub(SOL.posAt(k, ms), fp)) > fs * 2.2 &&
          x > pad + 4 &&
          x < pad + pw - 4 &&
          y > top + 4 &&
          y < top + ph - 4)
      )
        label(x, y, BODIES[k].name.toUpperCase(), end ? null : 'rgba(170,210,235,0.5)');
    }
    if (centre) label(X(0), Y(0) + fs * 1.9, centre);
    for (const E of tr ? [tr.A, tr.B] : []) {
      // an end that is a body's moon on the Sun's chart, or a place of its own: a mark and its name — where the group meets it (left at the
      // start, found at the arrival: the ends of the line; a place in the belt moves on faster than a short hop flies — the user, 2026-12-16)
      if (E.free) {
        const te = E === tr.B ? tr.t1 : tr.t0,
          p = vsub(SOL.orbit(E.loc, te).pos, SOL.posAt(F, te)),
          x = X(p[0]),
          y = Y(p[2]);
        g.strokeStyle = '#e8f4fb';
        g.strokeRect(x - 2.5, y - 2.5, 5, 5);
        label(x, y, LOCATIONS[E.loc].name.split(',')[0].toUpperCase());
      } else if (!kids.includes(E.body) && E.body !== F) {
        const [x, y] = at(E.body, ms);
        g.fillStyle = '#e8f4fb';
        g.beginPath();
        g.arc(x, y, 2.6, 0, TAU);
        g.fill();
        label(x, y, BODIES[E.body].name.toUpperCase());
      }
    }
    /* the trajectory: flown, and to fly; where the target will be */
    if (L) {
      /* **a way that passes under the planet is hidden by its disc** (the user, 2026-12-17: from Neptune to Triton the line went straight across
         the disc — the chart looks down from the north, and the way went three radii under it, as a way may: never through a body, js/nav.js) */
      const Rd = Math.min(R, fs * 2),
        hid = p => F !== 'sun' && p[3] < 0 && Math.hypot(X(p[0]) - X(0), Y(p[1]) - Y(0)) < Rd;
      const run = (a, b) => {
        g.beginPath();
        let on = false,
          any = false;
        for (const p of L) {
          if (p[2] < a || p[2] > b) continue;
          if (hid(p)) {
            on = false;
            continue;
          }
          if (on) g.lineTo(X(p[0]), Y(p[1]));
          else {
            g.moveTo(X(p[0]), Y(p[1]));
            on = any = true;
          }
        }
        return any;
      };
      g.strokeStyle = 'rgba(255,180,84,0.55)';
      g.setLineDash([4, 4]);
      if (run(NAV.x, tr.d)) {
        g.moveTo(X(me[0]), Y(me[2]));
        const n = L.find(p => p[2] >= NAV.x);
        if (n) g.lineTo(X(n[0]), Y(n[1]));
        g.stroke();
      }
      g.setLineDash([]);
      g.strokeStyle = '#ffb454';
      g.lineWidth = 1.6;
      if (run(0, NAV.x)) {
        g.lineTo(X(me[0]), Y(me[2]));
        g.stroke();
      }
      const e = L[L.length - 1];
      g.lineWidth = 1;
      g.strokeStyle = '#ffb454';
      g.beginPath();
      g.arc(X(e[0]), Y(e[1]), 4.5, 0, TAU);
      g.stroke();
    }
    /* the group: an arrow along its way (in orbit: a ring) */
    {
      const x = X(me[0]),
        y = Y(me[2]);
      g.fillStyle = '#ffffff';
      g.strokeStyle = '#ffffff';
      if (L && NAV.phase !== 'align' && NAV.phase !== 'arrive') {
        const i = Math.max(
            1,
            L.findIndex(p => p[2] >= NAV.x)
          ),
          a = L[i - 1],
          b = L[i] || a,
          an = Math.atan2(b[1] - a[1], b[0] - a[0]);
        g.save();
        g.translate(x, y);
        g.rotate(an);
        g.beginPath();
        g.moveTo(6, 0);
        g.lineTo(-4, 3.6);
        g.lineTo(-2, 0);
        g.lineTo(-4, -3.6);
        g.closePath();
        g.fill();
        g.restore();
      } else {
        g.lineWidth = 1.4;
        g.beginPath();
        g.arc(x, y, 4.2, 0, TAU);
        g.stroke();
        g.beginPath();
        g.arc(x, y, 1.2, 0, TAU);
        g.fill();
      }
    }
    g.restore();
    /* the words */
    const hi = '#e8f4fb',
      lo = 'rgba(160,205,230,0.78)',
      line = (s, y, col, right) => {
        g.fillStyle = col;
        g.textAlign = right ? 'right' : 'left';
        g.fillText(s, right ? W - pad - (y < fs * 2 && this.knobAt() ? this.knobAt().s + 3 : 0) : pad, y);
      };
    const name = k => (LOCATIONS[k] ? LOCATIONS[k].name.toUpperCase() : ''),
      game = typeof SIM !== 'undefined' && SIM.on && SIM.S,
      d = new Date(ms).toISOString(),
      p2 = n => String(n).padStart(2, '0'),
      now = new Date(); // with the game: the system's own clock (the user, 2026-12-15: not the simulation's); without it: the sky's date
    line('TASK FORCE 7', fs * 1.1, hi);
    line(this.PHASE[NAV.phase] || '', fs * 1.1, NAV.phase === 'orbit' ? lo : '#ffb454', true);
    if (tr) {
      const day = Math.max(0, (ms - tr.t0) / 864e5),
        all = (tr.t1 - tr.t0) / 864e5;
      line(name(tr.from) + '  →', fs * 2.35, lo);
      line(name(tr.to), fs * 3.5, hi);
      line(`${this.span(day)} OF ${this.span(all)}`, H - fs * 2.5, hi);
      line(`${this.dist(Math.max(0, tr.d - NAV.x))} TO GO`, H - fs * 2.5, hi, true);
      const bo = NAV.boost || 1,
        sp = NAV.speed / bo; // (the g: the drive's only while it burns — turning, the flip, the arrival are 0: the user, 2026-12-20)
      line(
        `${sp < 10 ? sp.toFixed(1) : Math.round(sp)} km/s  ·  ${((/^burn/.test(NAV.phase) ? NAV.accel : 0) / bo / bo / 9.81).toFixed(2)} g`,
        H - fs * 1.2,
        lo
      );
    } else {
      line(name(NAV.loc), fs * 2.35, hi);
      if (NAV.next) {
        const s = Math.max(0, NAV.stay - NAV.stayT);
        line('NEXT  ' + name(NAV.next), fs * 3.5, lo);
        line(`DEPARTING IN ${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, H - fs * 2.5, lo);
      }
      line(
        typeof SIM !== 'undefined' && SIM.on && document.body.classList.contains('phone')
          ? 'TAP FOR THE MAP'
          : `${(vlen(NAV.at.pos) / AU).toFixed(2)} AU FROM THE SUN`,
        H - fs * 1.2,
        lo
      ); // (a telephone has no MAP on its tabs: the route map opens it — stage 22)
    }
    line(
      game
        ? `${now.getFullYear()}-${p2(now.getMonth() + 1)}-${p2(now.getDate())}  ${p2(now.getHours())}:${p2(now.getMinutes())}`
        : d.slice(0, 10) + '  ' + d.slice(11, 16) + ' UTC',
      H - fs * 1.2,
      lo,
      true
    );
  }
};

const _rf = new V3();
