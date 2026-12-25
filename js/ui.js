'use strict';
/* ===== The interface: the task force's books, where it is and what goes on there, missions, places, the menu =====
   Plain DOM over the picture, redrawn twice a second from `SIM.S` (the lists only when they change, so a button is
   never pulled from under the pointer). Buttons only — Wallpaper Engine passes neither wheel nor keys.
   Four tabs down the right (GROUP — stage 7 — has three of its own: REQUEST, UPGRADE, PAINT): **MISSIONS** (the accepted ones with how far along each is; the offers, local and
   distant apart, ACCEPT on each), **PLACES** (where the group may go, local and distant apart, what goes on at each,
   GO), **MENU** (the XO on or off; SKIP THE FLIGHT — kept out of the way here on purpose, the user's word: it costs
   the grant for the distance and should not be a habit).
   A tab pressed again closes the board (the user, 2026-12-16: the board stood over the picture and could not be put away).
   In Wallpaper Engine (the property `autohide`) it dims when the pointer has been off it for a while and is gone after a minute (`DIM`,
   `HIDE`), back when the pointer comes over one of its panels (`near`); an open tab is put away after `CLOSE`; in a browser it stays. A small screen (stage 11, `layout`): `body.small`; held upright (`phone`) the board is a sheet
   along the bottom over the tabs, closed at the start; held sideways (`flat`) a narrow column on the right. `CFG.ui` (the
   property `interface`, ?ui=0) hides it. Words: American English, plain; **"budget", never "money"**. */
const UI = {
  el: null,
  t: 1,
  key: '',
  idle: 0,
  DIM: 20,
  HIDE: 60,
  PROMO: 9,
  RADIO: 5,
  radioOn: true,
  /* **MENU's cards fold** (the user, 2026-12-17: on a telephone the menu had grown long): a card's head is a button with what matters in
     one line, its body shown only when it is open; all folded at first, what is opened kept (`eftf.menu`). The cards with a switch on them
     (the XO, TIME, SKIP) stay as they are */
  open: {},
  FOLDS: ['rank', 'radio', 'standing', 'security', 'sights', 'save'],
  unfold() {
    for (const k of this.FOLDS) this.open[k] = 1;
    this.key = null;
  }, // (the tests and the sheets: every card open)
  /* **a section of the board that folds** (the user, 2026-12-17: LOCAL, DISTANT and the rest): its head a button, open at first */
  sect(k, title, sub, body) {
    this.dflt[k] = 1;
    const on = this.isOpen(k);
    return `<h4 class="fold"><button class="fh" data-fold="${k}">${title} <em>${sub}</em><u>${on ? '▾' : '▸'}</u></button></h4>${on ? body : ''}`;
  },
  dflt: {},
  isOpen(k) {
    return this.open[k] == null ? !!this.dflt[k] : !!this.open[k];
  },
  fold(k, title, sum, body, cls, dflt) {
    if (dflt) this.dflt[k] = 1;
    const on = this.isOpen(k);
    return `<div class="card fold${cls ? ' ' + cls : ''}${on ? ' on' : ''}"><button class="fh" data-fold="${k}"><b>${title}</b><span>${sum}</span><u>${on ? '▾' : '▸'}</u></button>${on ? body : ''}</div>`;
  },
  rk: '',
  prT: 0,
  AWAY: 30,
  awT: 0,
  tab: 'missions',
  sub: 'buy',
  pick: null,
  pp: null,
  /* the ship shown while the whole group is painted: an escort in the group's paint (a frigate, a destroyer… — the flagship is too long to
     see her paint close), else any in it, else the flagship */
  groupFace() {
    const S = SIM.S,
      own = i => S.ships[i] && !S.ships[i].paint,
      idx = [...S.ships.keys()];
    return (
      idx.find(i => own(i) && ['frigate', 'destroyer', 'corvette', 'cruiser', 'ewar'].includes(S.ships[i].key)) ??
      idx.find(i => i && own(i)) ??
      0
    );
  },
  OVER: 12,
  CLOSE: 90, // (s with the pointer off the panels: an open tab is put away, Wallpaper Engine — the user, 2026-12-20)
  /* whether a point is on one of the interface's panels (the books, the radio, the column, the card of the time away), give or take OVER px */
  near(x, y) {
    const d = this.OVER;
    for (const c of this.el.children) {
      const r = c.getBoundingClientRect();
      if (r.width && r.height && x > r.left - d && x < r.right + d && y > r.top - d && y < r.bottom + d) return true;
    }
    return false;
  },
  init() {
    const el = (this.el = document.createElement('div'));
    el.id = 'ui';
    document.body.appendChild(el);
    el.innerHTML =
      '<div id="hud"></div><div id="radio"></div><div id="side"><div id="job"></div><div id="tabs"><button data-tab="missions">MISSIONS</button><button data-tab="places">PLACES</button><button data-tab="group">GROUP</button><button data-tab="menu">MENU</button><button data-page="-1" class="pg">▲</button><button data-page="1" class="pg">▼</button></div><div id="board"></div></div><div id="away"></div>';
    this.q = id => el.querySelector('#' + id);
    /* a promotion (the user, 2026-12-15): a card of its own outside the board, so it shows when the board has dimmed away in Wallpaper
       Engine; gone by itself after PROMO s, or at a click */
    const P = (this.pr = document.createElement('div'));
    P.id = 'promo';
    document.body.appendChild(P);
    P.onclick = () => {
      this.prT = 0;
      P.classList.remove('on');
    };
    /* the radio log (the user, 2026-12-15: back, with a head, the time and who speaks): its head folds it */
    try {
      this.radioOn = localStorage.getItem('eftf.radio') !== '0';
      this.open = JSON.parse(localStorage.getItem('eftf.menu') || '{}') || {};
    } catch (e) {}
    this.q('radio').onclick = e => {
      if (!e.target.closest('h4')) return;
      this.radioOn = !this.radioOn;
      try {
        localStorage.setItem('eftf.radio', this.radioOn ? '1' : '0');
      } catch (e) {}
      this.rk = '';
      this.draw();
    };
    this.layout();
    addEventListener('resize', () => this.layout());
    if (document.body.classList.contains('phone')) this.tab = null; // upright: the picture first, the board on a tap
    this.q('side').onclick = e => {
      this.idle = 0; // (a press on the column is its use, however it came)
      const b = e.target.closest('button');
      if (!b || b.disabled) return;
      const d = b.dataset;
      if (d.page) {
        const B = this.q('board');
        B.scrollTop += +d.page * B.clientHeight * 0.7;
        return;
      } // no wheel in Wallpaper Engine: a long list is paged
      if (d.map) {
        MAP.open();
        return;
      } /* the system map (stage 22) */
      if (d.io) {
        SAVEIO.act(d.io);
        return;
      } /* the save out and in (js/transfer.js) */
      if (d.fold) {
        this.open[d.fold] = this.isOpen(d.fold) ? 0 : 1;
        try {
          localStorage.setItem('eftf.menu', JSON.stringify(this.open));
        } catch (e) {}
        // a MENU card opened or folded
      } else if (d.tab) {
        this.tab = this.tab === d.tab ? null : d.tab;
        this.pick = this.pp = null;
        this.q('board').scrollTop = 0;
        // the open tab pressed again: the board is put away
      } else if (d.sub) {
        this.sub = d.sub;
        this.pick = this.pp = null;
        this.q('board').scrollTop = 0;
        // leaving UPGRADE or PAINT lets the ship go: the camera too (the user)
      } else if (d.pick) {
        this.pick = +d.pick < 0 ? null : +d.pick;
        this.q('board').scrollTop = 0;
      } else if (d.pp) {
        this.pp = d.pp === 'all' ? 'all' : +d.pp < 0 ? null : +d.pp;
        this.q('board').scrollTop = 0;
      } else if (d.paint) {
        const i = this.pp === 'all' ? null : this.pp;
        if (d.paint === 'clear') SIM.unpaint(i);
        else {
          const f = d.paint.split(':');
          SIM.setPaint(i, f[0], f[1]);
        }
      } else if (d.name) SIM.rename(this.pp);
      else if (d.accept) {
        if (SIM.accept(+d.accept)) MUSIC.say('accept');
      } else if (d.drop) {
        const k = 'd' + d.drop;
        if (this.sure === k && Date.now() - this.sureT < 6000) {
          this.sure = null;
          if (SIM.drop(+d.drop)) MUSIC.say('drop');
        } else {
          this.sure = k;
          this.sureT = Date.now();
        }
        // asked twice (the user, 2026-12-17)
      } else if (d.go) {
        if (!SIM.S.dest) {
          if (SIM.go(d.go)) MUSIC.say('course');
        } else if (this.sure === d.go && Date.now() - this.sureT < 6000) {
          this.sure = null;
          if (SIM.reroute(d.go)) MUSIC.say('reroute');
        } else {
          this.sure = d.go;
          this.sureT = Date.now();
        }
      } // under way: a new course, asked twice
      else if (d.act === 'tanker') {
        if (this.sure === 'tanker' && Date.now() - this.sureT < 6000) {
          this.sure = null;
          if (SIM.callTanker()) MUSIC.say('tanker');
        } else {
          this.sure = 'tanker';
          this.sureT = Date.now();
        }
        // asked twice
      } else if (d.act === 'xo') {
        SIM.S.xo = !SIM.S.xo;
        SIM.xoT = 0;
        SIM.dirty = 1;
      } else if (d.rate) SIM.setRate(+d.rate);
      else if (d.fit) {
        const f = d.fit.split(':');
        SIM.refit(this.pick, +f[0], f[1]);
      } else if (d.up) SIM.upgrade(this.pick, d.up);
      else if (d.retire) {
        const k = 'r' + d.retire;
        if (this.sure === k && Date.now() - this.sureT < 6000) {
          this.sure = null;
          if (SIM.retire(+d.retire)) {
            MUSIC.say('handover');
            this.pick = null;
            this.pp = null;
          }
        } else {
          this.sure = k;
          this.sureT = Date.now();
        }
      } else if (d.act === 'post') {
        if (this.sure === 'post' && Date.now() - this.sureT < 6000) {
          this.sure = null;
          if (SIM.buildPost()) MUSIC.say('build');
        } else {
          this.sure = 'post';
          this.sureT = Date.now();
        }
        // an outpost: asked twice (stage 21)
      } else if (d.mod) {
        if (SIM.buildMod(d.mod)) MUSIC.say('build');
      } else if (d.sell) {
        if (this.sure === 's' + d.sell && Date.now() - this.sureT < 6000) {
          this.sure = null;
          if (SIM.sellPost(d.sell)) MUSIC.say('handover');
        } else {
          this.sure = 's' + d.sell;
          this.sureT = Date.now();
        }
      } // handed over: asked twice
      else if (d.order) SIM.order(d.order);
      else if (d.build) SIM.build(d.build);
      else if (d.act === 'skip') SIM.skip();
      else return;
      this.key = '';
      this.draw();
    };
    this.q('away').onclick = e => {
      if (e.target.closest('button')) {
        SIM.summary = null;
        this.draw();
      }
    };
    /* **back only with the pointer over it** (the user, 2026-12-19: "otherwise it would hardly ever go in Wallpaper Engine" — the mouse moves over
       the windows above the wallpaper all day): a move, a click or a touch within OVER px of one of its panels, hidden or not, wakes it;
       elsewhere the pointer counts as still. **The time is counted from the last of them, whatever the pointer does after** (the user, 2026-12-20:
       it never went — it was kept while the pointer "rested" on a panel, and Wallpaper Engine sends the page nothing once the pointer is over a
       window: left there from the board, it rested for ever) */
    const wake = e => {
      if (e.clientX !== undefined && !this.near(e.clientX, e.clientY)) return;
      this.idle = 0;
      el.classList.remove('dim', 'gone');
    };
    for (const ev of ['mousemove', 'pointerdown', 'wheel']) addEventListener(ev, wake, { passive: true });
    addEventListener('touchstart', e => e.touches[0] && wake(e.touches[0]), { passive: true });
    this.show();
    this.draw();
  },
  /* a small screen: narrower than 700 px held upright, or lower than 480 (stage 11) */
  layout() {
    const B = document.body.classList,
      w = innerWidth,
      h = innerHeight,
      phone = w < 700 && w <= h,
      flat = !phone && h < 480;
    B.toggle('phone', phone);
    B.toggle('flat', flat);
    B.toggle('small', phone || flat);
  },
  show() {
    if (this.el) this.el.style.display = CFG.ui === false || !SIM.on ? 'none' : 'block';
  },
  tick(dt) {
    if (!this.el || CFG.ui === false || !SIM.on) return;
    const i = CFG.we ? (this.idle += dt) : (this.idle = 0),
      h = !!CFG.autohide; // (hiding: Wallpaper Engine's property, off by default — the user, 2026-12-19)
    /* `!!`: a browser never sets it, and classList.toggle(name, undefined) flips the class at every frame — the whole interface faded in and
       out under the mouse (a player's comment in the Workshop, 2026-12-25) */
    this.el.classList.toggle('dim', h && i > this.DIM && i <= this.HIDE);
    this.el.classList.toggle('gone', h && i > this.HIDE);
    /* an open tab put away after CLOSE s with the pointer off the panels (Wallpaper Engine, the property or not: the user, 2026-12-20) */
    if (i > this.CLOSE && this.tab && !document.body.classList.contains('small')) {
      this.tab = null;
      this.pick = this.pp = null;
      this.draw();
    }
    this.promo(dt);
    /* the card of the time away goes by itself after AWAY s, fading over the last (the user, 2026-12-15) */
    const A = this.q('away');
    if (SIM.summary) {
      this.awT += dt;
      A.classList.toggle('out', this.awT > this.AWAY - 1);
      if (this.awT > this.AWAY) {
        SIM.summary = null;
        this.draw();
      }
    } else if (this.awT) {
      this.awT = 0;
      A.classList.remove('out');
    }
    if ((this.t += dt) < 0.5) return;
    this.t = 0;
    this.draw();
  },
  /* what a mission does to a faction's standing (plan item 19, part three): its own raise it (at war, more: peace), the command's against it lower it */
  standOf(T) {
    const N = { covenant: 'Covenant', consortium: 'Halden-Vey' };
    if (T.who) return ` · <i class="up">${N[T.who]} +${SIM.atWar(T.who) && T.peace ? 10 : 3}</i>`;
    if (T.against) return ` · <i class="low">${N[T.against]} −${T.cost || 1}</i>`;
    return '';
  },
  /* **SIGHTS** (the user, 2026-12-17): the points of interest watched — each sort's kinds as chips, bright once seen (every kind of a
     sort: a citation), and the last few logged */
  sights() {
    const S = SIM.S,
      K = S.poiK || {},
      A = S.atlas || [];
    const all = Object.keys(SIM.POI).length,
      seen = Object.keys(SIM.POI).filter(k => K[k]).length;
    return this.fold(
      'sights',
      'SIGHTS',
      `${seen} of ${all} seen`,
      `<small>Points of interest the group has watched.</small>` +
        Object.keys(SIM.POICAT)
          .map(c => {
            const ks = SIM.poiOf(c),
              n = ks.filter(k => K[k]).length;
            return (
              `<div class="stand">${SIM.POICAT[c]} <i class="${n === ks.length ? 'up' : ''}">${n} of ${ks.length}</i></div>` +
              `<small class="facts">${ks.map(k => `<em class="${K[k] ? 'pax' : 'dim'}">${SIM.POILABEL[k]}</em>`).join('')}</small>`
            );
          })
          .join('') +
        (A.length
          ? `<div class="log">${A.slice(0, 4)
              .map(a => `<p><time>${this.stamp(a.t)}</time> ${a.name}</p>`)
              .join('')}</div>`
          : ''),
      'mis sights'
    );
  },
  /* the STANDING card's lines (plan item 19, part three; the user: a list, not a sentence): each faction's name and number, then what it
     gives now (+), what it costs now (−), and what comes next (›) */
  standLine(f) {
    const S = SIM.S,
      v = S.standing[f],
      war = v <= SIM.WAR,
      cov = f === 'covenant',
      here = cov && !S.dest && SIM.op(S.loc) === 'watch',
      spy = here && S.jobs.some(m => m.to === S.loc && SIM.TYPES[m.type].against === 'covenant'),
      calm = here && SIM.truce(S.loc), // (in a territory on its own business, or just after: standing holds — js/sim.js `truce`)
      L = [];
    const ok = t => L.push(['ok', t]),
      bad = t => L.push(['bad', t]),
      next = t => L.push(['next', t]);
    /* (the user, 2026-12-16: no "it" / "its" — each line stands under the faction's name, so it is said without one) */
    if (war) {
      if (cov) bad('Guns fire on you in the territories');
      else {
        bad('Stations closed to you');
        bad('Security attacks at stations and claims');
      }
      bad('Only peace-making missions offered');
      next('Each one done: +10, until there is peace');
    } else if (cov) {
      if (v >= 15) {
        ok('Territories open to you');
        ok('Ships come to help in your fights');
        if (spy && !calm) bad('Standing drops each hour here: the command’s mission is against it');
      } else if (calm) ok('Not dropping here for now: on mission');
      else bad('Standing drops each hour you stay in the territories, unless on its own missions'); // (the user, 2026-12-18: it said so while it held)
      if (v >= 30) ok('Settlements resupply you');
      if (v < 15) next('At +15: territories open to you');
      else if (v < 30) next('At +30: settlements resupply you');
    } else {
      if (v >= 15) {
        ok('More missions, better paid');
        ok('Ships come to help at rich claims');
      } else if (v > 0) ok('Missions pay a little more');
      else if (v < 0) bad('Fewer missions offered');
      if (v < 15) next('At +15: ships come to help at rich claims');
    }
    if (!war && v < 0) next(`At ${SIM.WAR}: war`);
    return (
      `<div class="stand">${cov ? 'Covenant of the Long Watch' : 'Halden-Vey Consortium'} <i class="${war ? 'low' : v >= 15 ? 'up' : ''}">${this.sgn(v)}${war ? ' · AT WAR' : v >= 15 ? ' · TRUSTED' : ''}</i></div>` +
      `<ul class="stand-l">${L.map(([k, t]) => `<li class="${k}">${t}</li>`).join('')}</ul>`
    );
  },
  /* **an outpost** (stage 21) on PLACES: where one may be built, BUILD AN OUTPOST (asked twice); at one of the group's, its state and its modules */
  postCard(busy) {
    const S = SIM.S,
      L = LOCATIONS[S.loc],
      P = SIM.POST,
      need = w =>
        ({
          'the budget': 'not enough budget',
          'the ore': 'not enough ore',
          'reaction mass': 'not enough reaction mass',
          'the tanker': 'waiting for the tanker'
        })[w] || w;
    if (busy || !L) return '';
    if (L.own) {
      const state =
        L.prog < 1
          ? `Being built: ${Math.floor(L.prog * 100)}%, ${this.hrs(((1 - L.prog) * P.hours) / (1 + 0.33 * SIM.count('tender')))} to go.`
          : L.dmg
            ? `Damaged by raiders: it supplies nobody until repaired (${this.hrs(Math.max(0, 4 - (L.fix || 0)))}, 60 of the budget an hour).`
            : L.raided
              ? 'Under attack by raiders.'
              : S.unpaid
                ? 'Its upkeep is unpaid: it supplies nobody until the budget covers it.'
                : `Supplies the group. ${this.upkeepTxt(SIM.upkeepOf(S.loc))}.`;
      const mods = Object.keys(SIM.POSTMODS)
        .map(k => {
          const M = SIM.POSTMODS[k];
          if (L.mods[k]) return `<div class="stand">${M.name} <i class="up">BUILT</i></div>`;
          if (L.mk && L.mk.k === k)
            return `<div class="stand">${M.name} <i>BUILDING ${Math.floor(L.mk.p * 100)}%</i></div>`;
          const w = SIM.modWhy(k);
          return (
            `<div class="stand">${M.name} <i></i></div><small>${M.text}.</small>` +
            `<small class="facts"><em>${M.cost} budget</em><em>${M.ore} t of ore</em><em>${this.hrs(M.hours)}</em><em>${k === 'trade' ? `<i class="up">−${Math.round(40 + SIM.sec(SIM.regionOf(S.loc)))} a day</i>` : `+${M.upkeep} a day`}</em></small>` +
            `<div><i>${w && w !== 'building' ? need(w) : ''}</i><button data-mod="${k}"${w ? ' disabled' : ''}>BUILD</button></div>`
          );
        })
        .join('');
      return this.fold(
        'p-post',
        'OUTPOST',
        L.word,
        `<span>${L.name}</span><small>${state}</small>${L.prog < 1 ? '' : mods}`,
        'mis post',
        true
      );
    }
    const why = SIM.postWhy();
    if (why === 'here' || why === 'one is here' || why === 'under fire') return '';
    return this.fold(
      'p-build',
      'BUILD AN OUTPOST',
      `${BODIES[L.body].name}${why ? ' · ' + need(why) : ''}`,
      `<small class="facts"><em>${P.cost} budget</em><em>${P.ore} t of ore</em><em>${this.hrs(P.hours)}</em><em>upkeep ${P.upkeep} a day</em></small>` +
        `<div><i>${why ? need(why) : ''}</i><button data-act="post" class="${this.sure === 'post' ? 'sure' : ''}"${why ? ' disabled' : ''}>${this.sure === 'post' ? 'SURE?' : 'BUILD'}</button></div>`,
      'mis post'
    );
  },
  upkeepTxt(u) {
    return u > 0 ? `Upkeep ${u} a day` : u < 0 ? `It earns ${-u} a day` : 'It pays its way';
  },
  /* **the group's outposts** (stage 21): each with its state, what it costs a day and how far (the user, 2026-12-21), GO, and HAND OVER to the
     command (half back, asked twice);
     the head says how many and what they cost together */
  postsList(busy, goBtn) {
    const S = SIM.S,
      P = SIM.posts();
    if (!P.length) return '';
    const u = SIM.upkeep(),
      rows = P.map(k => {
        const L = LOCATIONS[k],
          sure = this.sure === 's' + k;
        return `<div class="row"><b>${L.name}</b><small>${SIM.tag(k).replace('OUTPOST · ', '')} · ${this.upkeepTxt(SIM.upkeepOf(k)).toLowerCase()} · ${this.far(
          k
        )
          .split(' · ')
          .map(t => `<span class="nw">${t}</span>`)
          .join(
            ' · '
          )}</small><span class="two">${goBtn(k)}<button data-sell="${k}" class="${sure ? 'sure' : ''}">${sure ? 'SURE?' : 'HAND OVER'}<small>+${SIM.backOfPost(k)}</small></button></span></div>`;
      }).join('');
    return this.sect(
      'p-posts',
      'YOUR OUTPOSTS',
      `${P.length} · ${u >= 0 ? 'upkeep ' + u : 'earning ' + -u} a day${S.unpaid ? ' · <i class="low">UNPAID</i>' : ''}`,
      rows
    );
  },
  /* **security** (stage 20): a region's number, coloured — low under 30, high over 70 */
  secV(r) {
    const v = Math.round(SIM.sec(r));
    return `<i class="${v < 30 ? 'low' : v > 70 ? 'up' : ''}">${v}</i>`;
  },
  /* the line under the place: its region and how safe it is */
  secLine(loc) {
    const r = SIM.regionOf(loc);
    return r ? `<span class="sec">${SIM.REGIONS[r].name} · security ${this.secV(r)}</span>` : '';
  },
  /* the MENU's card: every region, a bar each, the group's own marked */
  secCard() {
    const here = SIM.regionOf(SIM.here());
    return this.fold(
      'security',
      'SECURITY',
      here ? `${SIM.REGIONS[here].short} ${this.secV(here)}` : '',
      `<small>Raider activity by region.</small>` +
        Object.keys(SIM.REGIONS)
          .map(r => {
            const v = Math.round(SIM.sec(r));
            return `<div class="stand${r === here ? ' here' : ''}">${SIM.REGIONS[r].name}${r === here ? ' ‹' : ''} ${this.secV(r)}</div><div class="secbar"><u class="${v < 30 ? 'low' : v > 70 ? 'up' : ''}" style="width:${v}%"></u></div>`;
          })
          .join(''),
      'secs'
    );
  },
  /* a fighting mission's threat (plan item 19): its tier as dots, and how the group stands against it */
  dots(t) {
    return '●'.repeat(t) + '○'.repeat(4 - t);
  },
  threat(t) {
    if (!t) return '';
    const o = SIM.odds(t);
    return `<span class="thr">THREAT <i class="dots">${this.dots(t)}</i> <u class="${o}">${o}</u></span>`;
  },
  /* the last n lines of the radio, newest first: when, who, what; a line under a minute old is bright */
  radioLines(n) {
    const now = Date.now(),
      L = SIM.S.log.filter(l => l.from).slice(0, n);
    return L.length
      ? L.map(
          l => `<p class="${now - l.t < 60e3 ? 'new' : ''}"><time>${this.stamp(l.t)}</time> <b>${l.from}</b> ${l.s}</p>`
        ).join('')
      : '<p class="none">Nothing on the radio yet.</p>';
  },
  /* a radio line's time: the clock's, local; the day too if it was not today */
  stamp(t) {
    const d = new Date(t),
      hm = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    return d.toDateString() === new Date().toDateString()
      ? hm
      : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ' ' + hm;
  },
  /* the promotion card: SIM.promoted is set by SIM.promote (never with the XO on); shown once the card of the time away is gone,
     counted down, put away */
  promo(dt) {
    const P = this.pr,
      k = SIM.promoted;
    if (!P) return;
    if (k != null && !SIM.summary) {
      SIM.promoted = null;
      if (!SIM.S.xo) {
        const R = SIM.RANKS[k];
        P.innerHTML = `<b>PROMOTED</b>${this.badge(k)}<i>${R.name.toUpperCase()}</i><small>By order of the command.</small>`;
        P.classList.add('on');
        this.prT = this.PROMO;
        MUSIC.say('promoted', true);
      }
    }
    if (this.prT > 0 && ((this.prT -= dt) <= 0 || SIM.S.xo)) {
      this.prT = 0;
      P.classList.remove('on');
    }
  },
  n(v) {
    return (Math.round(v) || 0).toLocaleString('en-US'); // (no "−0")
  },
  sgn(v) {
    v = Math.round(v);
    return (v > 0 ? '+' : '') + v;
  },
  /* a rank's insignia: its sleeve lace (n a stripe, t a thin one, b a broad one), an orbit above it — inline SVG, no file */
  badge(k) {
    const L = SIM.RANKS[k].lace,
      h0 = { n: 2.2, t: 1.1, b: 4.4 },
      all = [...L].reduce((a, c) => a + h0[c], 0) + 1.6 * (L.length - 1),
      f = Math.min(1, 13 / all),
      gap = 1.6 * f;
    let y = 21,
      out = ''; // the lace in the lower 13 of 22, squeezed if it must: the emblem always above it (the review, 2026-12-17)
    for (const c of L) {
      const hh = h0[c] * f;
      y -= hh;
      out += `<rect x="2" y="${y.toFixed(1)}" width="24" height="${hh.toFixed(2)}" fill="#d6a21e"/>`;
      y -= gap;
    }
    const cy = clamp(y + gap - 4, 3.6, 7);
    return `<svg class="badge" viewBox="0 0 28 22" width="28" height="22"><rect width="28" height="22" rx="2" fill="#0d2240"/>${out}<ellipse cx="14" cy="${cy.toFixed(1)}" rx="5.5" ry="2" fill="none" stroke="#d6a21e" stroke-width="1"/><circle cx="14" cy="${cy.toFixed(1)}" r="1.6" fill="#d6a21e"/></svg>`;
  },
  span(s) {
    s = Math.max(0, s);
    const d = s / 86400,
      h = s / 3600;
    return d >= 2
      ? d.toFixed(1) + ' days'
      : h >= 1
        ? `${Math.floor(h)} h ${String(Math.floor(s / 60) % 60).padStart(2, '0')} min`
        : s >= 60
          ? Math.ceil(s / 60) + ' min'
          : Math.ceil(s) + ' s';
  }, // under an hour minutes, not a clock (the user's screenshot: "expires in 28:15")
  far(to, from) {
    from = from || SIM.here(); // (under way: from the place the group is bound for, as the board is reckoned)
    if (to === from) return from === SIM.S.loc ? 'here' : 'bound there';
    const f = SIM.far(to, from);
    return (
      (f.au < 0.02 ? this.n((f.au * AU) / 1000) + ' 000 km' : f.au.toFixed(2) + ' AU') +
      ' · flight ' +
      this.hrs(SIM.flightH(to, from), true)
    );
  }, // `from`: the second leg's flight is from the first place (the user's screenshot: "then on, undefined" — it was measured from here)
  /* hours of the game as they will pass with TIME (the user, 2026-12-17: the setting changes the times the interface shows); `fly`: a flight's, already shortened */
  hrs(h, fly) {
    const s = (h * 3600) / (fly || SIM.cine ? 1 : SIM.rate()),
      d = s / 86400;
    return d >= 2
      ? Math.round(d) + ' days'
      : s >= 3600
        ? s < 36000 && s % 3600 >= 300
          ? `${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} min`
          : Math.round(s / 3600) + ' h'
        : Math.max(1, Math.round(s / 60)) + ' min';
  },
  /* how far along a mission is, in its own words */
  prog(m) {
    const T = SIM.TYPES[m.type];
    return T.kind === 'destroy'
      ? `the base ${Math.round(100 - m.got)} %`
      : T.kind === 'deliver'
        ? `${Math.round(m.got)} of ${m.need} t`
        : T.kind === 'clear'
          ? `${Math.floor(m.got + 1e-6)} of ${m.need} ${T.unit}`
          : m.cdl
            ? SIM.S.loc === m.to && !SIM.S.dest
              ? m.leg === 1
                ? 'handing over'
                : 'taking it aboard'
              : `wanted in ${this.span((m.cdl - NAV.ms) / 1000)}`
            : T.kind === 'two'
              ? m.leg === 1
                ? SIM.S.loc === m.to && T.drop
                  ? 'going ashore'
                  : 'under way'
                : SIM.S.loc === m.to
                  ? T.join > 0.6
                    ? 'boarding'
                    : 'forming up'
                  : 'waiting'
              : m.dl && !m.met
                ? `air for ${this.span((m.dl - NAV.ms) / 1000)}`
                : `${this.hrs(Math.max(0, m.need - m.got))} to go`;
  },
  /* the mission held where the group is, as the status line says it (the user, 2026-12-17: not ON STATION for every one, and how
     long it has left): [what, how far]. A fight first, then the rest; null with none held here */
  TASK: {
    deliver: 'HANDING OVER ORE',
    patrol: 'ON PATROL',
    survey: 'SURVEYING',
    drill: 'DRILL · SIMULATED ROUNDS',
    exercise: 'EXERCISE · SIMULATED ROUNDS',
    recorder: 'RECOVERING A FLIGHT RECORDER',
    inspect: 'INSPECTING A SILENT CONTACT',
    convoy: 'COVERING THE CONVOY',
    watch: 'BORDER WATCH',
    guard: 'GUARDING THE MINERS',
    blockade: 'BLOCKADE',
    defend: 'DEFENDING THE STATION',
    sweep: 'CLEARING MINES',
    board: 'INSPECTING HAULERS',
    lane: 'INSPECTING HAULERS',
    rescue: 'TAKING THE CREW OFF',
    evac: 'EVACUATING THE STATION',
    deflect: 'TURNING A ROCK ASIDE',
    talks: 'GUARDING THE TALKS',
    scout: 'SCOUTING THE BORDER',
    cblock: 'BLOCKADING THE SETTLEMENT',
    breach: 'BREAKING THE BLOCKADE',
    cstrike: 'STRIKING THE SETTLEMENT',
    claim: 'HOLDING THE CLAIM',
    hvboard: 'BOARDING HALDEN-VEY HAULERS',
    hvwar: 'DRIVING OFF HALDEN-VEY SECURITY'
  },
  FIRST: [
    'defend',
    'hvwar',
    'breach',
    'cstrike',
    'claim',
    'sweep',
    'evac',
    'rescue',
    'blockade',
    'guard',
    'board',
    'lane',
    'hvboard'
  ],
  task() {
    const S = SIM.S,
      here = S.jobs.filter(m => m.to === S.loc && SIM.TYPES[m.type].kind !== 'destroy'),
      m = this.FIRST.map(t => here.find(o => o.type === t)).find(Boolean) || here[0];
    if (!m) return null;
    const T = SIM.TYPES[m.type],
      left = this.hrs(Math.max(0, m.need - m.got)) + ' to go';
    if (T.kind === 'two') {
      const h = this.hrs(Math.max(0, (m.leg === 1 ? T.drop || 0 : T.join) - m.got));
      if (m.type === 'courier') return [m.leg === 1 ? 'HANDING OVER THE CASE' : 'THE CASE COMES ABOARD', h];
      return m.leg === 1
        ? ['PASSENGERS GOING ASHORE', h]
        : [
            m.type === 'tow'
              ? 'THE TUGS TAKE HER IN TOW'
              : m.type === 'ferry'
                ? 'PASSENGERS BOARDING'
                : m.type === 'pilgrim'
                  ? 'THE COVENANT SHIP FORMS UP'
                  : 'THE HAULERS FORM UP',
            h
          ];
    }
    if (m.dl && !m.met) return ['DISTRESS', `air for ${this.span((m.dl - NAV.ms) / 1000)}`];
    if (T.kind === 'clear') return [this.TASK[m.type], `${Math.floor(m.got + 1e-6)} of ${m.need} ${T.unit}`];
    if (T.kind === 'deliver')
      return S.ore < 0.5
        ? ['ORE DELIVERY', 'the holds are empty']
        : [this.TASK.deliver, `${Math.round(m.got)} of ${m.need} t`];
    if (T.ammo && S.ammo <= 0) return [this.TASK[m.type] || T.name.toUpperCase(), 'out of munitions'];
    if (m.type === 'watch' && SIM.hostile(S.loc)) return ['THE COVENANT FIRES ON YOU', left];
    if (m.type === 'patrol' && SIM.contactT > 0) return ['PATROL · CONTACT', 'raiders engaged · ' + left]; // (a contact on patrol)
    const see = typeof WORK !== 'undefined' && WORK.say ? WORK.say(m.type) : '';
    return [this.TASK[m.type] || T.name.toUpperCase(), see ? see + ' · ' + left : left];
  },
  /* what goes on where the group is */
  doing() {
    const S = SIM.S,
      L = LOCATIONS[S.loc],
      op = SIM.op(S.loc);
    if (!L) return '';
    if (L.own) {
      if (op === 'build') return `BUILDING THE OUTPOST · ${Math.floor(L.prog * 100)}%`;
      if (op === 'mend') return `REPAIRING THE OUTPOST · ${this.hrs(Math.max(0, 4 - (L.fix || 0)))} to go`;
      if (L.raided) return 'RAIDERS AT THE OUTPOST';
      if (L.mk) return `BUILDING THE ${SIM.POSTMODS[L.mk.k].name.toUpperCase()} · ${Math.floor(L.mk.p * 100)}%`;
    } // (stage 21)
    return op === 'mine'
      ? L.rich > 0 && L.raid && S.ammo <= 0
        ? 'OUT OF MUNITIONS · mining stopped'
        : L.rich > 0
          ? `MINING${L.raid ? ' UNDER GUARD' : ''} · holds ${Math.round(S.ore)} of ${SIM.HOLD} t` +
            (S.ore >= SIM.HOLD ? ' · full' : '')
          : 'CLAIM WORKED OUT'
      : op === 'supply'
        ? (SIM.isYard(S.loc) ? 'SHIPYARD · ' : '') +
          (typeof WORK !== 'undefined' && WORK.docking()
            ? 'DOCKING'
            : S.fuel > 99.5 && S.ammo > 99.5 && S.spares > 99.5
              ? 'RESUPPLIED · all full'
              : S.budget < 1
                ? 'RESUPPLY · the budget is spent'
                : 'RESUPPLYING')
        : op === 'strike'
          ? L.hp > 0
            ? S.ammo > 0
              ? SIM.fort(S.loc)
                ? `ENGAGING · ${(f => (f.plats ? `gun platforms ${f.plats} of ${f.n}` : f.bat ? 'the batteries' : 'the station'))(SIM.fort(S.loc))} · ${Math.round(L.hp)} %`
                : `ENGAGING · the base ${Math.round(L.hp)} %`
              : 'OUT OF MUNITIONS'
            : 'THE BASE IS DESTROYED'
          : op === 'watch'
            ? SIM.hostile(S.loc)
              ? 'THE COVENANT FIRES ON YOU'
              : 'IN COVENANT TERRITORY · standing drops'
            : op === 'observe'
              ? L.seen
                ? 'OBSERVED · logged'
                : `OBSERVING · ${this.hrs(Math.max(0, L.obs - (L.watched || 0)) / 60)} to go` // (a point of interest: the user, 2026-12-17)
              : 'ON STATION';
  },
  draw() {
    const S = SIM.S;
    if (!S || !this.el) return;
    const now = Date.now(),
      pct = v => `<i class="${v < 30 ? 'low' : ''}">${Math.round(v)}%</i>`,
      name = k => (LOCATIONS[k] ? LOCATIONS[k].name : '—');
    /* a ship picked to be worked on: the camera goes to her and stays (js/camera.js `hold`); the whole group picked to be painted — one of
       it that wears the group's paint, close (the user, 2026-12-18: so the change is seen) */
    {
      const h =
        (this.tab === 'group' &&
          ((this.sub === 'up' && this.pick != null && FLEET.ships[this.pick]) ||
            (this.sub === 'paint' && typeof this.pp === 'number' && FLEET.ships[this.pp]) ||
            (this.sub === 'paint' && this.pp === 'all' && FLEET.ships[this.groupFace()]))) ||
        null;
      if (CAM.hold !== h) {
        const was = CAM.hold;
        CAM.hold = h;
        if ((h || was) && CAM.shot) CAM.cue({});
      }
    } /* let go (the user, 2026-12-16: the close shot of her stayed after the menu was left): the cinema takes over at once */
    this.q('hud').innerHTML =
      `<span>BUDGET <i>${this.n(S.budget)}</i></span><span>REACTION MASS ${pct(S.fuel)}</span><span>MUNITIONS ${pct(S.ammo)}</span><span>SPARES ${pct(S.spares)}</span><span>HULLS ${pct(S.hull)}${(() => {
        const st = typeof BATTLE !== 'undefined' && FLEET.ships.length ? BATTLE.state() : { out: 0 };
        return st.out ? ` <i class="low">${st.out} OUT</i>` : '';
      })()}</span><span>ORE <i>${this.n(S.ore)} t</i></span><span class="rank" title="rating ${S.rating}">${this.badge(SIM.rank())}<i>${SIM.RANKS[SIM.rank()].name.toUpperCase()}</i></span>`;
    this.q('job').innerHTML = S.dest
      ? `<b>UNDER WAY</b><span>${S.trip && S.trip.ret ? 'braking for a new course' : name(S.dest)}${S.next ? ', then ' + name(S.next) : ''}${(() => {
          const w = S.jobs.find(m => SIM.TYPES[m.type].kind === 'two' && m.leg === 1 && m.to === S.dest);
          return w
            ? w.type === 'tow'
              ? ' · a hauler in tow'
              : w.type === 'escort'
                ? ' · the haulers with us'
                : w.type === 'pilgrim'
                  ? ' · the Covenant ship with us'
                  : w.type === 'courier'
                    ? ` · the case aboard, wanted in ${this.span((w.cdl - NAV.ms) / 1000)}`
                    : w.paxN
                      ? ` · ${w.pax} aboard`
                      : ' · passengers aboard'
            : '';
        })()}</span><em>${SIM.ambushT > 0 ? 'UNDER ATTACK' : SIM.mineT > 0 ? 'MINEFIELD' : SIM.interceptT > 0 ? 'INTERCEPTING' : NAV.trip ? CHART.PHASE[NAV.phase] || '' : typeof WORK !== 'undefined' && WORK.busy() ? 'FORMING UP' : 'LEAVING'}</em>${NAV.trip && NAV.rate > 0 ? `<span>arrives in ${this.span((NAV.trip.t1 - NAV.ms) / 1000 / NAV.rate)}</span>` : ''}<div class="bar"><u style="width:${NAV.trip ? Math.round((100 * NAV.x) / NAV.trip.d) : 0}%"></u></div>`
      : (() => {
          const t = this.task(),
            op = SIM.op(S.loc);
          if (SIM.tierAt(S.loc) && SIM.broken())
            return `<b>${name(S.loc).toUpperCase()}</b><em class="low">TOO BADLY DAMAGED TO FIGHT</em><span>hulls under ${SIM.BREAK}% · the group stands off · go and be mended</span>`; // (plan item 19: under BREAK the group cannot fight)
          return t
            ? `<b>${name(S.loc).toUpperCase()}</b><em>${t[0]}</em><span>${t[1]}${op === 'supply' || op === 'mine' || op === 'strike' ? ' · ' + this.doing().toLowerCase() : ''}</span>`
            : typeof BATTLE !== 'undefined' && BATTLE.on && BATTLE.kind === 'drill'
              ? `<b>${name(S.loc).toUpperCase()}</b><em>DRILL · SIMULATED ROUNDS</em><span>to the music${this.doing() === 'ON STATION' ? '' : ' · ' + this.doing().toLowerCase()}</span>`
              : `<b>${name(S.loc).toUpperCase()}</b><em>${this.doing()}</em>`; // a drill held to the music (no mission): said so (the user, 2026-12-17)
        })() +
        this.secLine(S.dest || S.loc) +
        (S.xo ? '<span>the XO has the group</span>' : '');
    for (const b of this.el.querySelectorAll('#tabs button[data-tab]'))
      b.className = b.dataset.tab === this.tab ? 'on' : '';
    {
      const B = this.q('board');
      B.style.display = this.tab ? '' : 'none';
      document.body.classList.toggle('sheet', !!this.tab);
      const long = !!this.tab && B.scrollHeight > B.clientHeight + 4;
      for (const b of this.el.querySelectorAll('#tabs .pg')) b.style.display = long && CFG.we ? '' : 'none'; // (▲ ▼ in Wallpaper Engine only: a browser has a wheel and a finger — the user, 2026-12-16)
    }
    if (this.sure && Date.now() - this.sureT > 6000) this.sure = null;
    /* the radio log: on a desktop a panel under the books, on a small screen a card on MENU (no room over the picture) */
    {
      const L = S.log.filter(l => l.from),
        rk = [this.radioOn, L.length && L[0].t, L.length, Math.floor(now / 30e3)].join('|');
      if (rk !== this.rk) {
        this.rk = rk;
        this.q('radio').innerHTML =
          `<h4>RADIO LOG <span>${this.radioOn ? '▾' : '▸'}</span></h4>` +
          (this.radioOn ? this.radioLines(this.RADIO) : '');
      }
    }
    const key = [
      S.log.length && document.body.classList.contains('small') ? S.log[0].t : 0,
      CFG.timectl,
      SIM.stranded(),
      this.tab,
      S.rating,
      S.loc,
      S.dest,
      S.next,
      this.sure,
      NAV.phase === 'burn1',
      S.xo,
      S.rate,
      Math.round(S.standing.consortium),
      Math.round(S.standing.covenant),
      S.trip && !!S.trip.ret,
      this.tab === 'group'
        ? [
            this.sub,
            this.pick,
            this.pp,
            JSON.stringify(S.paint),
            S.ships.map(x => x.name + JSON.stringify(x.paint || 0)),
            Object.keys(S.awards).length,
            Math.floor(S.budget / 50),
            S.rating,
            SIM.atYard(),
            S.ships.map(x => x.key + x.fit + JSON.stringify(x.up) + x.crew + Math.floor(x.xp)),
            S.orders.map(o => Math.ceil((o.ready - SIM.date()) / 3.6e6)),
            Object.values(S.mods).map(p => Math.floor(p * 20))
          ]
        : 0,
      S.offers.map(m => m.id),
      Math.round(SIM.fp() * 4),
      SIM.tanking(),
      typeof WORK !== 'undefined' && WORK.callSay(), // (the tanker cast off: GO again — the review, 2026-12-16)
      S.jobs.map(m => m.id + (m.skip ? 's' : '') + (m.k < 1 ? m.k.toFixed(2) : '')),
      Object.keys(S.places),
      (S.atlas || []).length, // (a point of interest logged: SEEN, SIGHTS)
      Math.round(S.fuel / 3),
      JSON.stringify(this.open),
      this.tab === 'menu'
        ? Object.values(S.sec || {})
            .map(Math.round)
            .join() + JSON.stringify(this.open)
        : 0,
      this.tab === 'places'
        ? (L =>
            L && L.own
              ? [
                  Math.floor(L.prog * 100),
                  L.mk && Math.floor(L.mk.p * 100),
                  L.dmg,
                  L.raided,
                  Object.keys(L.mods)
                ].join()
              : '')(LOCATIONS[S.loc]) +
          SIM.postWhy() +
          Math.floor(S.ore / 10) +
          SIM.upkeep() +
          !!S.unpaid +
          SIM.posts()
            .map(k => SIM.tag(k))
            .join()
        : 0
    ].join('|');
    if (key !== this.key) {
      this.key = key;
      const B = this.q('board'),
        busy = !!S.dest,
        head = (a, b) => `<h4>${a} <em>${b}</em></h4>`,
        near = a => a.filter(k => SIM.isLocal(k.to || k)),
        away = a => a.filter(k => !SIM.isLocal(k.to || k)),
        byFar = (a, b) => SIM.far(a.to || a, SIM.here()).au - SIM.far(b.to || b, SIM.here()).au,
        nearOf = busy && SIM.here() !== S.loc ? 'near ' + name(SIM.here()) : ''; // (under way: near the place it is bound for)
      /* the button that sends the group to a place; under way it gives a new course instead (REROUTE, then SURE?) */
      const goBtn = k => {
        if (!busy) {
          const tk = SIM.tanking(),
            ok = k !== S.loc && SIM.can(k) && !tk;
          return `<button data-go="${k}"${ok ? '' : ' disabled'}>${k === S.loc ? 'HERE' : tk ? 'TANKER' : ok ? 'GO' : 'TOO FAR'}</button>`;
        }
        const ok = SIM.canReroute(k);
        return `<button data-go="${k}" class="${this.sure === k ? 'on' : ''}"${ok ? '' : ' disabled'}>${k === S.dest || k === S.next ? 'BOUND' : !ok ? 'BRAKING' : this.sure === k ? 'SURE?' : 'REROUTE'}</button>`;
      };
      if (!this.tab) B.innerHTML = '';
      else if (this.tab === 'missions') {
        const card = (m, mine) => {
          const T = SIM.TYPES[m.type];
          /* **the facts one by one** (the user, 2026-12-17: on a telephone the line wrapped anywhere): how far, the flight, the work, her air,
             the standing — a row with dots on a desktop, chips that never break inside on a small screen */
          const facts = [
            ...this.far(m.to).split(' · '),
            T.kind === 'destroy'
              ? 'until it is gone'
              : T.kind === 'deliver'
                ? m.need + ' t of ore'
                : T.kind === 'clear'
                  ? m.need + ' ' + T.unit
                  : T.kind === 'two'
                    ? m.leg === 1
                      ? 'bound there'
                      : 'onward ' + this.far(m.dest, m.to).split(' · ')[1] // (the user, 2026-12-17: "then on, flight …" read oddly)
                    : m.type === 'intercept'
                      ? 'caught on the way'
                      : this.hrs(m.need) + ' on station',
            m.air && !m.dl ? 'air for ' + m.air + ' h' : '',
            m.cdlH && !m.cdl ? 'wanted within ' + this.hrs(m.cdlH) : '',
            m.cdl ? 'wanted in ' + this.span((m.cdl - NAV.ms) / 1000) : '',
            m.type === 'exercise' ? `with TF ${m.tf || 12} · simulated rounds` : '',
            this.standOf(T).replace(/^ · /, ''),
            SIM.SEC[m.type] && !(T.against || (T.who && T.who !== 'consortium'))
              ? `<i class="up">Security +${SIM.SEC[m.type]}</i>`
              : ''
          ].filter((f, i, A) => f && A.indexOf(f) === i);
          return (
            `<div class="card mis"><b>${T.name.toUpperCase()}</b><span>${name(m.to)}${m.dest && m.leg !== 1 ? ' → ' + name(m.dest) : ''}</span>${this.threat(SIM.tierOf(m))}<small>${T.text}</small><small class="facts">${m.pax ? `<em class="pax">${m.pax}</em>` : ''}${facts.map(f => `<em>${f}</em>`).join('')}</small><div><i>+${this.n(SIM.pay(m))}${m.skip && m.far > 0 ? ' <s>+' + m.far + '</s>' : ''}</i>` +
            (mine
              ? `<time data-m="${m.id}"></time><button data-drop="${m.id}" class="drop${this.sure === 'd' + m.id ? ' sure' : ''}">${this.sure === 'd' + m.id ? 'SURE?' : 'DROP'}</button>${goBtn(m.to)}`
              : `<time data-u="${m.until}"></time><button data-accept="${m.id}"${S.jobs.length < SIM.JOBS ? '' : ' disabled'}>ACCEPT</button>`) +
            `</div></div>`
          );
        };
        const N = near(S.offers).sort(byFar),
          F = away(S.offers).sort(byFar);
        B.innerHTML =
          this.sect(
            'm-acc',
            'ACCEPTED',
            `${S.jobs.length} of ${SIM.JOBS}`,
            S.jobs.map(m => card(m, true)).join('') || '<p class="none">None yet.</p>'
          ) +
          (N.length ? this.sect('m-near', 'OFFERS · LOCAL', nearOf, N.map(m => card(m)).join('')) : '') +
          (F.length ? this.sect('m-far', 'OFFERS · DISTANT', '', F.map(m => card(m)).join('')) : '');
      } else if (this.tab === 'places') {
        const want = new Set([...S.jobs.map(m => m.to), ...S.jobs.map(m => m.dest)]),
          all = Object.keys(LOCATIONS).filter(k => (busy || k !== S.loc) && !LOCATIONS[k].way && SIM.alive(k)),
          keep = k =>
            SIM.isLocal(k) ||
            (busy && SIM.isLocal(k, S.loc)) ||
            want.has(k) ||
            SIM.supplies(k) ||
            SIM.isYard(k) ||
            LOCATIONS[k].own; // (the user, 2026-12-17: DISTANT only what matters — the missions' places, the stations, the outposts; the rest is on the map)
        /* LOCAL: every place near (under way the places near the one left too, to turn back to); DISTANT: the missions' places, the stations that
           supply, the shipyards, the outposts — anything else far off is gone to from the system map (the user, 2026-12-17) */
        const row = k => {
          const L = LOCATIONS[k];
          return `<div class="row"><b>${L.name}</b><small>${L.own ? SIM.tag(k).replace('OUTPOST', '<i class="up">YOUR OUTPOST</i>') : SIM.tag(k)}${L.rich ? ' · ' + Math.round(L.rich) + ' t' : ''}${L.hp ? ' · ' + Math.round(L.hp) + ' %' : ''}${(L.hp > 0 || L.raid) && SIM.op(k) !== 'watch' ? ' · <i class="dots">' + this.dots(L.tier || 1) + '</i>' : ''}${want.has(k) ? ' · <i>mission</i>' : ''} · ${this.far(k)}</small>${goBtn(k)}</div>`;
        };
        const P = all.filter(keep),
          N = near(P).sort(byFar),
          F = away(P).sort(byFar),
          yd = SIM.nearestOf('yard'),
          sp = SIM.nearestOf('supply'),
          pin = [yd, sp].filter(k => k && k !== S.loc); // always in sight: the nearest shipyard, the nearest supply station — however far
        const call = SIM.stranded()
          ? `<div class="card"><b>OUT OF REACTION MASS</b><small>Not enough to reach any supply station. A command tanker brings enough to reach ${LOCATIONS[SIM.supplyNear()].name}. Rating −2.</small><div><i></i><button data-act="tanker" class="${this.sure === 'tanker' ? 'sure' : ''}">${this.sure === 'tanker' ? 'SURE?' : 'CALL A TANKER'}</button></div></div>`
          : SIM.tanking()
            ? `<div class="card"><b>TANKER ${(typeof WORK !== 'undefined' && WORK.callSay()) || 'ON HER WAY IN'}</b><small>The group stays until she casts off.</small></div>`
            : '';
        B.innerHTML =
          call +
          this.postCard(busy) +
          this.postsList(busy, goBtn) +
          (pin.length ? this.sect('p-pin', 'NEAREST', 'shipyard · supply', pin.map(row).join('')) : '') +
          (N.length ? this.sect('p-near', 'LOCAL', nearOf, N.map(row).join('')) : '') +
          (F.length ? this.sect('p-far', 'DISTANT', '', F.map(row).join('')) : '') +
          `<div class="card mapnote"><small>Every other place far off is on the system map.</small><div><i></i><button data-map="1">OPEN THE MAP</button></div></div>`; // (the user, 2026-12-17)
      } else if (this.tab === 'group') {
        const yard = SIM.atYard(),
          sub = this.sub,
          RN = { guns: 'GUNS', missiles: 'MISSILES', pd: 'DEFENSE' },
          RS = { guns: '+2% dmg', missiles: '+5% dmg +ammo +wear', pd: '−3% dmg −wear' },
          pick = sub === 'up' && this.pick != null && S.ships[this.pick] ? this.pick : null;
        const nm = x => x.name || SHIPS[x.key].name,
          cls = x => SHIPS[x.key].name + (x.no ? ' ' + x.no : '');
        const state = (x, i) => {
          const C = SIM.CLASS[x.key] || { crew: x.crew },
            st = FLEET.ships[i] && typeof BATTLE !== 'undefined' ? BATTLE.dmg(FLEET.ships[i]) : 0;
          return `crew ${x.crew} of ${C.crew} · experience ${Math.floor(x.xp)}${st > 70 ? ' · <i class="low">out of action</i>' : st > 35 ? ' · <i class="low">damaged</i>' : ''}`;
        };
        let h = `<div class="subs">${[
          ['buy', 'REQUEST'],
          ['up', 'UPGRADE'],
          ['paint', 'PAINT']
        ]
          .map(([k, n]) => `<button data-sub="${k}" class="${sub === k ? 'on' : ''}">${n}</button>`)
          .join('')}</div>`;
        if (sub === 'buy') {
          const ask = Object.keys(SIM.CLASS)
            .filter(k => SIM.CLASS[k].cost)
            .map(k => {
              const C = SIM.CLASS[k],
                no = SIM.cannot(k);
              return `<div class="row"><b>${SHIPS[k].name}</b><small>${this.n(C.cost)} · ${this.hrs(C.hours)} to build · crew ${C.crew}${no ? ' · <i class="low">' + no + '</i>' : ''}</small><button data-order="${k}"${no ? ' disabled' : ''}>REQUEST</button></div>`;
            })
            .join('');
          h +=
            (S.orders.length
              ? head('BUILDING FOR YOU', 'she joins you at a shipyard') +
                S.orders
                  .map(
                    o =>
                      `<div class="row"><b>${SHIPS[o.key].name}</b><small>${o.ready <= SIM.date() ? 'ready: collect her at a shipyard' : 'ready in ' + Math.ceil((o.ready - SIM.date()) / 3.6e6) + ' h'}</small></div>`
                  )
                  .join('')
              : '') +
            head('ASK THE COMMAND', `${S.ships.length} of ${SIM.MAXSHIPS} ships in the group`) +
            ask;
        } else if (sub === 'up' && pick == null)
          h +=
            head('THE GROUP', 'pick a ship') +
            S.ships
              .map(
                (x, i) =>
                  `<div class="row"><b>${nm(x)}</b><small>${cls(x)} · ${state(x, i)}</small><button data-pick="${i}">SELECT</button></div>`
              )
              .join('');
        else if (sub === 'up') {
          const i = pick,
            x = S.ships[i],
            C = SIM.CLASS[x.key] || { fp: 0 },
            F = FLEET.ships[i],
            G = F ? F.S.groups : [],
            GN = G.length === 3 ? ['BOW', 'MIDSHIPS', 'STERN'] : G.length === 2 ? ['BOW', 'STERN'] : ['MOUNTS'];
          h +=
            `<div class="row"><b>${nm(x).toUpperCase()}</b><small>${cls(x)} · ${state(x, i)}</small><button data-pick="-1">BACK</button></div>` +
            (yard ? '' : '<p class="none">Refits and upgrades are the work of a shipyard.</p>');
          if (C.fp && G.length)
            h +=
              head('WEAPONS', `${SIM.FITCOST} a group of mounts`) +
              G.map((g, gi) => {
                const sz = {};
                for (const m of g) sz[F.S.mounts[m].size] = (sz[F.S.mounts[m].size] || 0) + 1;
                const now = x.fit[gi] || F.S.roleOf(gi);
                return `<div class="row wide"><b>${GN[gi]}</b><small>${Object.keys(sz)
                  .map(k => sz[k] + ' ' + { S: 'small', M: 'medium', L: 'great' }[k])
                  .join(
                    ', '
                  )} · ${now === 'pd' ? 'point defense' : now}${x.fit[gi] ? '' : ', as built'}</small><span class="two">${['guns', 'missiles', 'pd'].map(r => `<button data-fit="${gi}:${r}" class="${x.fit[gi] === r ? 'on' : ''}"${yard && S.budget >= SIM.FITCOST && x.fit[gi] !== r ? '' : ' disabled'}>${RN[r]}<small>${RS[r]}</small></button>`).join('')}</span></div>`;
              }).join('');
          h +=
            head('SYSTEMS', 'three steps each') +
            SIM.ups(i)
              .map(k => {
                const U = SIM.UPS[k],
                  l = x.up[k] || 0,
                  c = SIM.upCost(i, k);
                return `<div class="row"><b>${U.name} <i>${'●'.repeat(l)}${'○'.repeat(3 - l)}</i></b><small>${(() => {
                  const [st, un] = k === 'gear' ? SIM.GEAR[x.key] : [U.step, U.unit],
                    f = v => (v > 0 ? '+' : v < 0 ? '−' : '±') + Math.abs(v) + un;
                  return `${f(st)} a step${l ? ' · now ' + f(st * l) : ''}${U.text ? ' · ' + U.text : ''}`;
                })()}</small><button data-up="${k}"${yard && l < 3 && S.budget >= c ? '' : ' disabled'}>${l < 3 ? 'FIT ' + this.n(c) : 'FULL'}</button></div>`;
              })
              .join('');
          if (x.key !== 'flagship') {
            const k = 'r' + i,
              ok = SIM.canRetire(i);
            h +=
              head('HAND HER BACK', 'to the command') +
              `<div class="row"><b>Hand back</b><small>${this.n(SIM.backOf(i))} returned to the budget; her crew goes with her. At a shipyard.</small><button data-retire="${i}" class="${this.sure === k ? 'on' : ''}"${ok ? '' : ' disabled'}>${this.sure === k ? 'SURE?' : 'HAND BACK'}</button></div>`;
          }
          if (x.key === 'flagship')
            h +=
              head('MODULES', 'built anywhere') +
              Object.keys(SIM.MODS)
                .map(k => {
                  const M = SIM.MODS[k],
                    p = S.mods[k] || 0;
                  return `<div class="row"><b>${M.name}</b><small>${M.text}${p >= 1 ? ' · <i>built</i>' : p > 0 ? ' · building, ' + Math.floor(p * 100) + ' %' : ' · ' + this.hrs(M.hours)}</small><button data-build="${k}"${p > 0 || S.budget < M.cost ? ' disabled' : ''}>${p >= 1 ? 'BUILT' : p > 0 ? 'BUILDING' : 'BUILD ' + this.n(M.cost)}</button></div>`;
                })
                .join('');
        } else {
          const pp = this.pp === 'all' || S.ships[this.pp] ? this.pp : null,
            desc = p =>
              [
                SIM.SCHEMES[p.scheme].name,
                p.camo !== 'none' ? SIM.CAMOS[p.camo].name.toLowerCase() : '',
                SIM.STRIPES[p.stripe].name.toLowerCase() + ' stripe'
              ]
                .filter(Boolean)
                .join(', ');
          if (pp == null) {
            const got = Object.keys(S.awards).length;
            h +=
              head('PAINT', 'the group, or one ship') +
              `<div class="row"><b>The whole group</b><small>${desc(S.paint)}</small><button data-pp="all">SELECT</button></div>` +
              S.ships
                .map(
                  (x, i) =>
                    `<div class="row"><b>${nm(x)}</b><small>${cls(x)} · ${x.paint ? desc(x.paint) : 'as the group'}</small><button data-pp="${i}">SELECT</button></div>`
                )
                .join('');
            h +=
              head('CITATIONS', `${got} of ${Object.keys(SIM.AWARDS).length} · worn as ribbons`) +
              Object.keys(SIM.AWARDS)
                .map(k => {
                  const A = SIM.AWARDS[k],
                    g = SIM.gives(k);
                  return `<div class="row cite ${S.awards[k] ? 'won' : 'not'}"><b>${A.name}${S.awards[k] ? ' <i>AWARDED</i>' : ''}</b><small>${A.text}${g ? ' Opens ' + g + '.' : ''}</small></div>`;
                })
                .join('');
          } else {
            const x = pp === 'all' ? null : S.ships[pp],
              cur = x ? SIM.paintOf(pp) : S.paint,
              opt = (K, f) =>
                `<div class="row wide"><span class="two many">${Object.keys(SIM[K])
                  .map(
                    k =>
                      `<button data-paint="${f}:${k}" class="${cur[f] === k ? 'on' : ''}"${SIM.has(K, k) && cur[f] !== k ? '' : ' disabled'}>${SIM[K][k].name.toUpperCase()}</button>`
                  )
                  .join('')}</span></div>`;
            h += `<div class="row"><b>${x ? nm(x).toUpperCase() : 'THE WHOLE GROUP'}</b><small>${x ? cls(x) + ' · ' + (x.paint ? 'her own paint' : 'as the group') : 'every ship without paint of her own'}</small><button data-pp="-1">BACK</button></div>`;
            if (x)
              h += `<div class="row"><b>Name</b><small>${x.no} · ${nm(x)}</small><button data-name="1">NEXT NAME</button></div>`;
            h +=
              head('SCHEME', '') +
              opt('SCHEMES', 'scheme') +
              head('CAMOUFLAGE', '') +
              opt('CAMOS', 'camo') +
              head('STRIPE', '') +
              opt('STRIPES', 'stripe') +
              '<p class="none">What is grayed out is opened by a citation.</p>';
            if (x && x.paint)
              h += `<div class="row"><b>Her own paint</b><small>Back to the group's.</small><button data-paint="clear">AS THE GROUP</button></div>`;
          }
        }
        B.innerHTML = h;
      } else
        B.innerHTML =
          (() => {
            const k = SIM.rank(),
              R = SIM.RANKS,
              nx = R[k + 1];
            return this.fold(
              'rank',
              'RANK',
              `${R[k].name} · rating ${S.rating}`,
              `<span class="rank">${this.badge(k)}<i>${R[k].name.toUpperCase()}</i></span><small>Grant: ${SIM.grant()} an hour. ${nx ? `Next: ${nx.name} at rating ${nx.at} (now ${S.rating}).` : 'The highest rank.'}</small>`
            );
          })() +
          (document.body.classList.contains('small')
            ? (() => {
                const l = S.log.find(x => x.from);
                return this.fold(
                  'radio',
                  'RADIO LOG',
                  l ? `${this.stamp(l.t)} ${l.from}` : 'nothing yet',
                  this.radioLines(8),
                  'radio'
                );
              })()
            : '') +
          this.fold(
            'standing',
            'STANDING',
            `Halden-Vey <i class="${S.standing.consortium <= SIM.WAR ? 'low' : S.standing.consortium >= 15 ? 'up' : ''}">${this.sgn(S.standing.consortium)}</i> · Covenant <i class="${S.standing.covenant <= SIM.WAR ? 'low' : S.standing.covenant >= 15 ? 'up' : ''}">${this.sgn(S.standing.covenant)}</i>`,
            `<small>How the factions regard the group.</small>${this.standLine('consortium')}${this.standLine('covenant')}`
          ) +
          this.secCard() +
          this.sights() +
          `<div class="card"><b>EXECUTIVE OFFICER</b><small>On: the XO resupplies, accepts missions and flies them. Off: the group does only what you order.</small><div><i></i><button data-act="xo" class="${S.xo ? 'on' : ''}">XO: ${S.xo ? 'ON' : 'OFF'}</button></div></div>` +
          this.fold(
            'save',
            'SAVE',
            'export · import',
            `<small>${SAVEIO.note()}</small><div class="io">${SAVEIO.rows()
              .map(([a, l]) => `<button data-io="${a}">${l}</button>`)
              .join('')}</div>`
          ) +
          (CFG.timectl
            ? `<div class="card"><b>TIME</b><small>Shortens flights, and the work at a place by less; the animation keeps its speed. A shorter flight earns less of a mission's grant for the distance. A change made in flight applies once that flight is over.</small><div class="rates">${SIM.RATES.map(r => `<button data-rate="${r}" class="${S.rate === r ? 'on' : ''}"${SIM.cine ? ' disabled' : ''}>${SIM.TIMES[r].toUpperCase()}</button>`).join('')}</div></div>` +
              `<div class="card"><b>SKIP THE FLIGHT</b><small>The group is put where it is bound, at once. Every mission at that place loses the part of its grant that was for the distance.</small><div><i></i><button data-act="skip"${busy ? '' : ' disabled'}>SKIP</button></div></div>`
            : '');
    }
    for (const t of this.el.querySelectorAll('time[data-u]'))
      t.textContent = 'expires in ' + this.span((+t.dataset.u - now) / 1000); // (the user, 2026-12-17: a bare clock read as nothing)
    for (const t of this.el.querySelectorAll('time[data-m]')) {
      const m = S.jobs.find(o => o.id === +t.dataset.m);
      t.textContent = m ? this.prog(m) : '';
    }
    const a = SIM.summary,
      A = this.q('away');
    A.style.display = a ? 'block' : 'none';
    if (a && A.dataset.k !== String(a.hours)) {
      A.dataset.k = String(a.hours);
      const d = a.hours / 24;
      A.innerHTML = `<b>WHILE YOU WERE AWAY</b><p>${a.hours < 1 ? Math.round(a.hours * 60) + ' minutes' : d < 2 ? a.hours.toFixed(1) + ' hours' : d.toFixed(1) + ' days'}${a.capped ? ` (only the first ${a.capped > 1 ? ({ 2: 'two', 7: 'seven', 30: 'thirty' }[a.capped] || a.capped) + ' days count' : 'day counts'})` : ''}.</p><p>${a.missions ? `<i>${a.missions}</i> mission${a.missions > 1 ? 's' : ''} done. ` : ''}${a.trips ? `<i>${a.trips}</i> flight${a.trips > 1 ? 's' : ''} made. ` : ''}The budget ${a.budget >= 0 ? 'grew' : 'fell'} by <i>${this.n(Math.abs(a.budget))}</i>${a.ore > 0.5 ? `; <i>${Math.round(a.ore)} t</i> of ore came into the holds` : ''}.</p><p>${S.dest ? 'Now on the way to ' + name(S.dest) : 'Now at ' + name(a.at)}.</p><button>CARRY ON</button>`;
    }
  }
};
