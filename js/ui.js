'use strict';
/* ===== The interface: the task force's books, the mission board, the job in hand, the word on the time away =====
   Plain DOM over the picture, redrawn twice a second from `SIM.S` (the board's cards only when they change, so a
   button is never pulled from under the pointer). Buttons only — Wallpaper Engine passes neither wheel nor keys.
   In Wallpaper Engine it dims when the pointer has been still for a while (a desktop is not a game screen); in a
   browser it stays. `CFG.ui` (the property `interface`, ?ui=0) hides it. Words: American English, plain;
   **"budget", never "money"**. */
const UI = { el: null, t: 1, key: '', idle: 0,
  init() {
    const el = this.el = document.createElement('div'); el.id = 'ui'; document.body.appendChild(el);
    el.innerHTML = '<div id="hud"></div><div id="side"><div id="job"></div><div id="boardhead"><b>MISSION BOARD</b><button id="xo"></button></div><div id="board"></div><div id="log"></div></div><div id="away"></div>';
    this.q = id => el.querySelector('#' + id);
    this.q('xo').onclick = () => { SIM.S.xo = !SIM.S.xo; SIM.wait = 0; SIM.dirty = 1; this.key = ''; this.draw(); };
    this.q('board').onclick = e => { const b = e.target.closest('button[data-id]'); if (b && SIM.take(+b.dataset.id)) { this.key = ''; this.draw(); } };
    this.q('away').onclick = e => { if (e.target.closest('button')) { SIM.summary = null; this.draw(); } };
    addEventListener('mousemove', () => { this.idle = 0; el.classList.remove('dim'); });
    this.show(); this.draw();
  },
  show() { if (this.el) this.el.style.display = CFG.ui === false || !SIM.on ? 'none' : 'block'; },
  tick(dt) { if (!this.el || CFG.ui === false || !SIM.on) return; if (CFG.we && (this.idle += dt) > 25) this.el.classList.add('dim'); if ((this.t += dt) < 0.5) return; this.t = 0; this.draw(); },
  n(v) { return Math.round(v).toLocaleString('en-US'); },
  clock(s) { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; },
  far(f) { return (f.au < 0.02 ? this.n(f.au * AU / 1000) + ' 000 km' : f.au.toFixed(2) + ' AU') + ' · ' + (f.days < 2 ? (f.days * 24).toFixed(0) + ' h' : f.days.toFixed(0) + ' days'); },
  draw() {
    const S = SIM.S; if (!S || !this.el) return; const now = Date.now(), pct = v => `<i class="${v < 30 ? 'low' : ''}">${Math.round(v)}%</i>`;
    this.q('hud').innerHTML = `<span>BUDGET <i>${this.n(S.budget)}</i></span><span>REACTION MASS ${pct(S.fuel)}</span><span>MUNITIONS ${pct(S.ammo)}</span><span>SPARES ${pct(S.spares)}</span><span>ORE <i>${this.n(S.ore)} t</i></span><span>RATING <i>${S.rating}</i></span>`;
    const j = S.job, K = j && SIM.KINDS[j.kind];
    this.q('job').innerHTML = j ? `<b>${K.name.toUpperCase()}</b><span>${LOCATIONS[j.to].name}</span><em>${j.state === 'work' ? 'ON STATION · ' + this.clock(j.left) : 'UNDER WAY'}</em><div class="bar"><u style="width:${j.state === 'work' ? Math.round(100 * (1 - j.left / j.stay)) : NAV.trip ? Math.round(100 * NAV.x / NAV.trip.d) : 0}%"></u></div>`
      : `<b>AWAITING ORDERS</b><span>${LOCATIONS[S.loc] ? LOCATIONS[S.loc].name : ''}</span><em>${S.xo ? 'THE XO WILL CHOOSE IN ' + this.clock(SIM.XO_WAIT - SIM.wait) : 'CHOOSE A MISSION'}</em>`;
    const x = this.q('xo'); x.textContent = S.xo ? 'XO: ON' : 'XO: OFF'; x.className = S.xo ? 'on' : '';
    const key = S.board.map(m => m.id).join(',') + '|' + (j ? j.id : '') + '|' + S.loc + '|' + Math.round(S.fuel / 3);
    if (key !== this.key) { this.key = key; const card = m => { const k = SIM.KINDS[m.kind], f = SIM.far(m.to), ok = !j && SIM.can(m);
        return `<div class="card"><b>${k.name.toUpperCase()}</b><span>${LOCATIONS[m.to].name}</span><small>${k.text}</small><small>${m.to === S.loc ? 'here' : this.far(f)} · risk ${'●'.repeat(m.risk)}${'○'.repeat(3 - m.risk)}</small><div><i>${m.kind === 'resupply' ? 'costs ' + this.n(SIM.bill()) : '+' + this.n(m.pay)}</i><time data-u="${m.until}"></time><button data-id="${m.id}"${ok ? '' : ' disabled'}>${j ? 'BUSY' : ok ? 'TAKE' : 'TOO FAR'}</button></div></div>`; };
      const near = S.board.filter(m => SIM.isLocal(m)).sort((a, b) => SIM.far(a.to).au - SIM.far(b.to).au), far = S.board.filter(m => !SIM.isLocal(m)).sort((a, b) => SIM.far(a.to).au - SIM.far(b.to).au);
      this.q('board').innerHTML = (near.length ? `<h4>LOCAL <em>hours away</em></h4>` + near.map(card).join('') : '') + (far.length ? `<h4>DISTANT <em>days away</em></h4>` + far.map(card).join('') : ''); }
    for (const t of this.el.querySelectorAll('time[data-u]')) t.textContent = this.clock((+t.dataset.u - now) / 1000);
    this.q('log').innerHTML = S.log.slice(0, 4).map(l => `<p>${l.s}</p>`).join('');
    const a = SIM.summary, A = this.q('away'); A.style.display = a ? 'block' : 'none';
    if (a && A.dataset.k !== String(a.hours)) { A.dataset.k = String(a.hours); A.innerHTML = `<b>WHILE YOU WERE AWAY</b><p>${a.hours < 1 ? Math.round(a.hours * 60) + ' minutes' : a.hours.toFixed(1) + ' hours'}${a.capped ? ' (the XO kept the log for the first twelve)' : ''}.</p><p>${a.missions ? `The XO flew <i>${a.missions}</i> mission${a.missions > 1 ? 's' : ''}.` : 'The group held its station.'} The budget ${a.budget >= 0 ? 'grew' : 'fell'} by <i>${this.n(Math.abs(a.budget))}</i>${a.ore ? `; <i>${a.ore} t</i> of ore came in` : ''}.</p><p>Now at ${LOCATIONS[a.at].name}.</p><button>CARRY ON</button>`; }
  }
};
