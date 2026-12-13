'use strict';
/* ===== The interface: the task force's books, where it is and what goes on there, missions, places, the menu =====
   Plain DOM over the picture, redrawn twice a second from `SIM.S` (the lists only when they change, so a button is
   never pulled from under the pointer). Buttons only — Wallpaper Engine passes neither wheel nor keys.
   Three tabs down the right: **MISSIONS** (the accepted ones with how far along each is; the offers, local and
   distant apart, ACCEPT on each), **PLACES** (where the group may go, local and distant apart, what goes on at each,
   GO), **MENU** (the XO on or off; SKIP THE FLIGHT — kept out of the way here on purpose, the user's word: it costs
   the grant for the distance and should not be a habit).
   In Wallpaper Engine it dims when the pointer has been still for a while; in a browser it stays. `CFG.ui` (the
   property `interface`, ?ui=0) hides it. Words: American English, plain; **"budget", never "money"**. */
const UI = { el: null, t: 1, key: '', idle: 0, tab: 'missions',
  init() {
    const el = this.el = document.createElement('div'); el.id = 'ui'; document.body.appendChild(el);
    el.innerHTML = '<div id="hud"></div><div id="side"><div id="job"></div><div id="tabs"><button data-tab="missions">MISSIONS</button><button data-tab="places">PLACES</button><button data-tab="menu">MENU</button><button data-page="-1" class="pg">▲</button><button data-page="1" class="pg">▼</button></div><div id="board"></div><div id="log"></div></div><div id="away"></div>';
    this.q = id => el.querySelector('#' + id);
    this.q('side').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
      if (d.page) { const B = this.q('board'); B.scrollTop += +d.page * B.clientHeight * 0.7; return; }   // no wheel in Wallpaper Engine: a long list is paged
      if (d.tab) { this.tab = d.tab; this.q('board').scrollTop = 0; } else if (d.accept) SIM.accept(+d.accept); else if (d.drop) SIM.drop(+d.drop); else if (d.go) { if (!SIM.S.dest) SIM.go(d.go); else if (this.sure === d.go && Date.now() - this.sureT < 6000) { this.sure = null; SIM.reroute(d.go); } else { this.sure = d.go; this.sureT = Date.now(); } }   // under way: a new course, asked twice
       else if (d.act === 'xo') { SIM.S.xo = !SIM.S.xo; SIM.xoT = 0; SIM.dirty = 1; } else if (d.rate) SIM.setRate(+d.rate); else if (d.act === 'skip') SIM.skip(); else return;
      this.key = ''; this.draw(); };
    this.q('away').onclick = e => { if (e.target.closest('button')) { SIM.summary = null; this.draw(); } };
    addEventListener('mousemove', () => { this.idle = 0; el.classList.remove('dim'); });
    this.show(); this.draw();
  },
  show() { if (this.el) this.el.style.display = CFG.ui === false || !SIM.on ? 'none' : 'block'; },
  tick(dt) { if (!this.el || CFG.ui === false || !SIM.on) return; if (CFG.we && (this.idle += dt) > 25) this.el.classList.add('dim'); if ((this.t += dt) < 0.5) return; this.t = 0; this.draw(); },
  n(v) { return Math.round(v).toLocaleString('en-US'); },
  span(s) { s = Math.max(0, s); const d = s / 86400, h = s / 3600; return d >= 2 ? d.toFixed(1) + ' days' : h >= 1 ? `${Math.floor(h)} h ${String(Math.floor(s / 60) % 60).padStart(2, '0')} min` : this.clock(s); },
  clock(s) { s = Math.max(0, Math.round(s)); if (s >= 3600) return `${Math.floor(s / 3600)} h ${String(Math.floor(s / 60) % 60).padStart(2, '0')}`; return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; },
  far(to) { if (to === SIM.S.loc) return 'here'; const f = SIM.far(to); return (f.au < 0.02 ? this.n(f.au * AU / 1000) + ' 000 km' : f.au.toFixed(2) + ' AU') + ' · ' + (f.days < 2 ? (f.days * 24).toFixed(0) + ' h' : f.days.toFixed(0) + ' days'); },
  /* how far along a mission is, in its own words */
  prog(m) { const T = SIM.TYPES[m.type]; return T.kind === 'destroy' ? `the base ${Math.round(100 - m.got)} %` : T.kind === 'deliver' ? `${Math.round(m.got)} of ${m.need} t` : `${m.got.toFixed(0)} of ${m.need} h`; },
  /* what goes on where the group is */
  doing() { const S = SIM.S, L = LOCATIONS[S.loc], op = SIM.op(S.loc); if (!L) return '';
    return op === 'mine' ? (L.rich > 0 && L.raid && S.ammo <= 0 ? 'OUT OF MUNITIONS · the boats are in' : L.rich > 0 ? `MINING${L.raid ? ' UNDER GUARD' : ''} · holds ${Math.round(S.ore)} of ${SIM.HOLD} t` + (S.ore >= SIM.HOLD ? ' · full' : '') : 'WORKED OUT') : op === 'supply' ? (SIM.isYard(S.loc) ? 'SHIPYARD · ' : '') + (S.fuel > 99.5 && S.ammo > 99.5 && S.spares > 99.5 ? 'RESUPPLIED · all full' : S.budget < 1 ? 'RESUPPLY · the budget is spent' : 'RESUPPLYING') : op === 'strike' ? (L.hp > 0 ? (S.ammo > 0 ? `ENGAGING · the base ${Math.round(L.hp)} %` : 'OUT OF MUNITIONS') : 'THE BASE IS DESTROYED') : op === 'watch' ? (SIM.hostile(S.loc) ? 'THE COVENANT FIRES ON YOU' : 'IN THE COVENANT\'S ZONE · it is held against you') : 'ON STATION'; },
  draw() {
    const S = SIM.S; if (!S || !this.el) return; const now = Date.now(), pct = v => `<i class="${v < 30 ? 'low' : ''}">${Math.round(v)}%</i>`, name = k => LOCATIONS[k] ? LOCATIONS[k].name : '—';
    this.q('hud').innerHTML = `<span>BUDGET <i>${this.n(S.budget)}</i></span><span>REACTION MASS ${pct(S.fuel)}</span><span>MUNITIONS ${pct(S.ammo)}</span><span>SPARES ${pct(S.spares)}</span><span>HULLS ${pct(S.hull)}${(() => { const st = typeof BATTLE !== 'undefined' && FLEET.ships.length ? BATTLE.state() : { out: 0 }; return st.out ? ` <i class="low">${st.out} OUT</i>` : ''; })()}</span><span>ORE <i>${this.n(S.ore)} t</i></span><span>RATING <i>${S.rating}</i></span>`;
    this.q('job').innerHTML = S.dest ? `<b>UNDER WAY</b><span>${S.trip && S.trip.ret ? 'braking for a new course' : name(S.dest)}${S.next ? ', then ' + name(S.next) : ''}</span><em>${SIM.ambushT > 0 ? 'UNDER ATTACK' : NAV.trip ? CHART.PHASE[NAV.phase] || '' : typeof WORK !== 'undefined' && WORK.busy() ? 'FORMING UP' : 'LEAVING'}</em>${NAV.trip && NAV.rate > 0 ? `<span>arrives in ${this.span((NAV.trip.t1 - NAV.ms) / 1000 / NAV.rate)}</span>` : ''}<div class="bar"><u style="width:${NAV.trip ? Math.round(100 * NAV.x / NAV.trip.d) : 0}%"></u></div>` : `<b>${name(S.loc).toUpperCase()}</b><em>${this.doing()}</em>` + (S.xo ? '<span>the XO has the group</span>' : '');
    for (const b of this.el.querySelectorAll('#tabs button[data-tab]')) b.className = b.dataset.tab === this.tab ? 'on' : ''; { const B = this.q('board'), long = B.scrollHeight > B.clientHeight + 4; for (const b of this.el.querySelectorAll('#tabs .pg')) b.style.display = long ? '' : 'none'; }
    if (this.sure && Date.now() - this.sureT > 6000) this.sure = null;
    const key = [this.tab, S.loc, S.dest, S.next, this.sure, NAV.phase === 'burn1', S.xo, S.rate, Math.round(S.standing.consortium), Math.round(S.standing.covenant), S.trip && !!S.trip.ret, S.offers.map(m => m.id), S.jobs.map(m => m.id + (m.skip ? 's' : '') + (m.k < 1 ? m.k.toFixed(2) : '')), Object.keys(S.places), Math.round(S.fuel / 3)].join('|');
    if (key !== this.key) { this.key = key; const B = this.q('board'), busy = !!S.dest, head = (a, b) => `<h4>${a} <em>${b}</em></h4>`, near = a => a.filter(k => SIM.isLocal(k.to || k)), away = a => a.filter(k => !SIM.isLocal(k.to || k)), byFar = (a, b) => SIM.far(a.to || a).au - SIM.far(b.to || b).au;
      /* the button that sends the group to a place; under way it gives a new course instead (REROUTE, then SURE?) */
      const goBtn = k => { if (!busy) { const ok = k !== S.loc && SIM.can(k); return `<button data-go="${k}"${ok ? '' : ' disabled'}>${k === S.loc ? 'HERE' : ok ? 'GO' : 'TOO FAR'}</button>`; }
        const ok = SIM.canReroute(k); return `<button data-go="${k}" class="${this.sure === k ? 'on' : ''}"${ok ? '' : ' disabled'}>${k === S.dest || k === S.next ? 'BOUND' : !ok ? 'BRAKING' : this.sure === k ? 'SURE?' : 'REROUTE'}</button>`; };
      if (this.tab === 'missions') { const card = (m, mine) => { const T = SIM.TYPES[m.type];
          return `<div class="card"><b>${T.name.toUpperCase()}</b><span>${name(m.to)}</span><small>${T.text}</small><small>${this.far(m.to)} · ${T.kind === 'destroy' ? 'until it is gone' : T.kind === 'deliver' ? m.need + ' t of ore' : m.need + ' h on station'}</small><div><i>+${this.n(SIM.pay(m))}${m.skip ? ' <s>+' + m.far + '</s>' : m.k < 1 ? ' <s>+' + (m.far - Math.round(m.far * m.k)) + '</s>' : ''}</i>` +
            (mine ? `<time data-m="${m.id}"></time>${goBtn(m.to)}` : `<time data-u="${m.until}"></time><button data-accept="${m.id}"${S.jobs.length < SIM.JOBS ? '' : ' disabled'}>ACCEPT</button>`) + `</div></div>`; };
        const N = near(S.offers).sort(byFar), F = away(S.offers).sort(byFar);
        B.innerHTML = head('ACCEPTED', `${S.jobs.length} of ${SIM.JOBS}`) + (S.jobs.map(m => card(m, true)).join('') || '<p class="none">None yet. An offer you accept stays until it is done.</p>') + (N.length ? head('OFFERS · LOCAL', 'hours away') + N.map(m => card(m)).join('') : '') + (F.length ? head('OFFERS · DISTANT', 'days away') + F.map(m => card(m)).join('') : ''); }
      else if (this.tab === 'places') { const want = new Set(S.jobs.map(m => m.to)), all = Object.keys(LOCATIONS).filter(k => (busy || k !== S.loc) && !LOCATIONS[k].way && SIM.alive(k)), keep = k => SIM.isLocal(k) || want.has(k) || LOCATIONS[k].gen && LOCATIONS[k].set || SIM.op(k) === 'supply';
        const row = k => { const L = LOCATIONS[k]; return `<div class="row"><b>${L.name}</b><small>${SIM.tag(k)}${L.rich ? ' · ' + Math.round(L.rich) + ' t' : ''}${L.hp ? ' · ' + Math.round(L.hp) + ' %' : ''}${want.has(k) ? ' · <i>mission</i>' : ''} · ${this.far(k)}</small>${goBtn(k)}</div>`; };
        const P = all.filter(keep), N = near(P).sort(byFar), F = away(P).sort(byFar), yd = SIM.nearestOf('yard'), sp = SIM.nearestOf('supply'), pin = [yd, sp].filter(k => k && k !== S.loc);   // always in sight: the nearest shipyard, the nearest supply station — however far
        B.innerHTML = (pin.length ? head('NEAREST', 'shipyard · supply') + pin.map(row).join('') : '') + (N.length ? head('LOCAL', 'hours away') + N.map(row).join('') : '') + (F.length ? head('DISTANT', 'days away') + F.map(row).join('') : ''); }
      else B.innerHTML = `<div class="card"><b>STANDING</b><small>Halden-Vey Consortium: ${Math.round(S.standing.consortium)}${S.standing.consortium >= 15 ? ' — its cutters stand by you' : ''}<br>Covenant of the Long Watch: ${Math.round(S.standing.covenant)}${S.standing.covenant <= -25 ? ' — it fires on you in its zones' : ''}</small></div>` +
        `<div class="card"><b>EXECUTIVE OFFICER</b><small>When he has the group he resupplies it, accepts missions and flies them. Off: the group does what you tell it and no more.</small><div><i></i><button data-act="xo" class="${S.xo ? 'on' : ''}">XO: ${S.xo ? 'ON' : 'OFF'}</button></div></div>` +
        `<div class="card"><b>TIME</b><small>How fast the game's clock runs against yours. ×1: a day's flight takes a day. A flight sped up earns that many times less of a mission's grant for the distance.</small><div class="rates">${SIM.RATES.map(r => `<button data-rate="${r}" class="${S.rate === r ? 'on' : ''}"${SIM.cine ? ' disabled' : ''}>×${r}</button>`).join('')}</div></div>` +
        `<div class="card"><b>SKIP THE FLIGHT</b><small>The group is put where it is bound, at once. Every mission at that place loses the part of its grant that was for the distance.</small><div><i></i><button data-act="skip"${busy ? '' : ' disabled'}>SKIP</button></div></div>`; }
    for (const t of this.el.querySelectorAll('time[data-u]')) t.textContent = this.clock((+t.dataset.u - now) / 1000);
    for (const t of this.el.querySelectorAll('time[data-m]')) { const m = S.jobs.find(o => o.id === +t.dataset.m); t.textContent = m ? this.prog(m) : ''; }
    this.q('log').innerHTML = S.log.slice(0, 3).map(l => `<p>${l.s}</p>`).join('');
    const a = SIM.summary, A = this.q('away'); A.style.display = a ? 'block' : 'none';
    if (a && A.dataset.k !== String(a.hours)) { A.dataset.k = String(a.hours); const d = a.hours / 24;
      A.innerHTML = `<b>WHILE YOU WERE AWAY</b><p>${a.hours < 1 ? Math.round(a.hours * 60) + ' minutes' : d < 2 ? a.hours.toFixed(1) + ' hours' : d.toFixed(1) + ' days'}${a.capped ? ' (the log was kept for the first thirty days)' : ''}.</p><p>${a.missions ? `<i>${a.missions}</i> mission${a.missions > 1 ? 's' : ''} done. ` : ''}${a.trips ? `<i>${a.trips}</i> flight${a.trips > 1 ? 's' : ''} made. ` : 'The group kept its station. '}The budget ${a.budget >= 0 ? 'grew' : 'fell'} by <i>${this.n(Math.abs(a.budget))}</i>${a.ore > 0.5 ? `; <i>${Math.round(a.ore)} t</i> of ore came into the holds` : ''}.</p><p>Now at ${name(a.at)}.</p><button>CARRY ON</button>`; }
  }
};
