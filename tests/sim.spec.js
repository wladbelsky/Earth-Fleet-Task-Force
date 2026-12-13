// The game (js/sim.js): the budget, the mission board, the XO, the save, the time away; and its interface (js/ui.js)
const { test, expect } = require('./support/harness');
const Q = '?sim=1&group=corvette&pace=0.12';

test('a new game: a budget allotted, a full board of offers to places of the right kind, one of them a resupply', async ({ wp }) => {
  await wp.boot({ query: Q });
  const r = await wp.run(() => { const S = SIM.S; return { budget: S.budget, fuel: S.fuel, loc: S.loc, xo: S.xo, n: S.board.length, tour: NAV.tour, kinds: S.board.map(m => m.kind), ids: new Set(S.board.map(m => m.id)).size,
    fit: S.board.every(m => SIM.KINDS[m.kind].where.includes(LOCATIONS[m.to].set || 'orbit')), pay: S.board.every(m => m.kind === 'resupply' || m.pay >= 40 && m.pay % 5 === 0), live: S.board.every(m => m.until > Date.now() + 6 * 60000), stay: S.board.every(m => m.stay >= 100 && m.stay <= 240),
    far: S.board.filter(m => !SIM.isLocal(m)).length, local: S.board.filter(m => SIM.isLocal(m)).length, heads: [...document.querySelectorAll('#board h4')].map(h => h.textContent), everyKind: Object.keys(SIM.KINDS).every(k => SIM.places(k).length > 0), pairs: new Set(S.board.map(m => m.kind + m.to)).size, ui: !!document.querySelector('#board .card'), words: document.getElementById('ui').textContent }; });
  expect(r.budget).toBeGreaterThanOrEqual(400); expect(r.fuel).toBe(100); expect(r.loc).toBe('earth'); expect(r.xo).toBe(true); expect(r.tour, 'the game flies the group, not the tour').toBe(false);
  expect(r.n).toBe(8); expect(r.ids).toBe(8); expect(r.pairs).toBe(8); expect(r.far, 'two offers of days away, the rest local').toBe(2); expect(r.local).toBeGreaterThanOrEqual(5); expect(r.heads).toEqual(['LOCAL hours away', 'DISTANT days away']); expect(r.kinds).toContain('resupply'); expect(r.fit).toBe(true); expect(r.pay).toBe(true); expect(r.live).toBe(true); expect(r.stay).toBe(true); expect(r.everyKind).toBe(true);
  expect(r.ui).toBe(true); expect(r.words).toContain('BUDGET'); expect(r.words.toLowerCase(), 'a part of a fleet has a budget, not money').not.toMatch(/money|credits|\$|cash/);
});

test('a mission from taking to booking: off the board, reaction mass spent, the group flown there, the work done, the grant added', async ({ wp }) => {
  test.setTimeout(4 * 60 * 1000);
  await wp.boot({ query: Q });
  const r = await wp.run(() => { const S = SIM.S; S.xo = false; S.board = [Object.assign(SIM.offer('patrol'), { to: 'moon', stay: 20, pay: 150, ammo: 4, risk: 1 })]; const m = S.board[0], b0 = S.budget, f0 = S.fuel, seen = [];
    const took = SIM.take(m.id), again = SIM.take(m.id), fuel1 = S.fuel, onBoard = S.board.some(o => o.id === m.id);
    for (let i = 0; i < 20 * 400 && S.job; i++) { step(0.05); const s = S.job ? S.job.state : 'done'; if (seen[seen.length - 1] !== s) seen.push(s); }
    return { took, again, onBoard, burned: f0 - fuel1, seen, loc: S.loc, nav: NAV.loc, gain: S.budget - b0, ammo: S.ammo, done: S.done, rating: S.rating, log: S.log.map(l => l.s), board: S.board.length, saved: !!localStorage.getItem('eftf.save') }; });
  expect(r.took).toBe(true); expect(r.again, 'one job at a time').toBe(false); expect(r.onBoard).toBe(false); expect(r.burned).toBeGreaterThan(2); expect(r.burned).toBeLessThan(8);
  expect(r.seen).toEqual(['transit', 'work', 'done']); expect(r.loc).toBe('moon'); expect(r.nav).toBe('moon'); expect(r.gain).toBeGreaterThan(149); expect(r.gain).toBeLessThan(156); expect(r.ammo).toBe(96); expect(r.done).toBe(1); expect(r.rating).toBe(2);
  expect(r.log.join(' | ')).toContain('Patrol done at Lunar orbit'); expect(r.board, 'the board is filled again').toBe(8); expect(r.saved).toBe(true);
});

test('the XO: waits, takes the offer that grants most for its time; low on reaction mass it resupplies first, and pays from the budget', async ({ wp }) => {
  await wp.boot({ query: Q });
  const r = await wp.run(() => { const S = SIM.S, now = Date.now(), mk = (kind, to, pay, o) => Object.assign(SIM.offer(kind, now), { to, pay }, o);
    S.board = [mk('patrol', 'moon', 90), mk('patrol', 'venus', 400), mk('inspect', 'neptune', 420), mk('resupply', 'yard', 0)]; const best = SIM.choose().to;
    S.fuel = 30; const low = SIM.choose().kind; S.fuel = 4; const far = SIM.can(S.board[2]), near = SIM.can(S.board[3]);
    S.fuel = 30; S.ammo = 50; S.budget = 500; const bill = SIM.bill(); S.job = Object.assign({ state: 'work', left: 0 }, S.board[3]); SIM.finish(); const after = { fuel: S.fuel, ammo: S.ammo, budget: S.budget };
    S.fuel = 20; S.budget = 40; const bill2 = SIM.bill(); S.job = Object.assign({ state: 'work', left: 0 }, mk('resupply', 'yard', 0)); SIM.finish(); const poor = { fuel: S.fuel, budget: S.budget };
    S.board = [mk('patrol', 'moon', 90)]; SIM.wait = 0; S.job = null; __t.sim(10); const waiting = !S.job; __t.sim(14); return { best, low, far, near, bill, after, bill2, poor, waiting, took: !!S.job }; });
  expect(r.best).toBe('venus'); expect(r.low).toBe('resupply'); expect(r.far, 'not enough in the tanks for Neptune').toBe(false); expect(r.near).toBe(true);
  expect(r.bill).toBe(Math.round(70 * 1.6 + 50 * 1.2)); expect(r.after.fuel).toBeCloseTo(100, 5); expect(r.after.ammo).toBeCloseTo(100, 5); expect(r.after.budget).toBeCloseTo(500 - r.bill, 0);
  expect(r.poor.budget, 'the budget is never overdrawn').toBeGreaterThanOrEqual(0); expect(r.poor.fuel).toBeGreaterThan(20); expect(r.poor.fuel).toBeLessThan(100);
  expect(r.waiting, 'the XO lets an offer lie a while').toBe(true); expect(r.took).toBe(true);
});

test('the save: written on events, read at the start — the books, the place and the date come back; a job in hand is found on station', async ({ wp }) => {
  test.setTimeout(4 * 60 * 1000);
  await wp.boot({ query: Q });
  const a = await wp.run(() => { const S = SIM.S; S.xo = false; S.budget = 777; S.ore = 12; S.board = [Object.assign(SIM.offer('mining'), { to: 'belt', stay: 200 })]; SIM.take(S.board[0].id); __t.sim(30); SAVE.write(); return { ms: NAV.ms, job: S.job.kind, code: SAVE.code().length, seed: S.seed, n: S.n }; });
  await wp.boot({ query: Q });
  const b = await wp.run(() => { const S = SIM.S; return { budget: Math.round(S.budget), ore: S.ore, loc: S.loc, nav: NAV.loc, set: SETS.kind, state: S.job && S.job.state, ms: NAV.ms, seed: S.seed, xo: S.xo, sum: SIM.summary }; });
  expect(a.job).toBe('mining'); expect(a.code).toBeGreaterThan(200); expect(b.budget).toBeGreaterThanOrEqual(777); expect(b.budget).toBeLessThan(780); expect(b.ore).toBe(12); expect(b.loc).toBe('belt'); expect(b.nav).toBe('belt'); expect(b.set).toBe('rocks'); expect(b.state).toBe('work');
  expect(b.ms).toBeGreaterThanOrEqual(a.ms); expect(b.seed).toBe(a.seed); expect(b.xo).toBe(false); expect(b.sum, 'no time away: nothing to tell').toBe(null);
  const c = await wp.run(() => { const code = SAVE.code(), ok = SAVE.load(code), bad = SAVE.load('not a save'); localStorage.setItem('eftf.save', '{"v":99}'); const stale = SAVE.read(); SAVE.wipe(); return { ok, bad, stale, wiped: SAVE.read() }; });
  expect(c).toEqual({ ok: true, bad: false, stale: null, wiped: null });
});

test('away for hours: the XO flew missions at his pace, the grant accrued, capped at twelve hours, told once', async ({ wp }) => {
  await wp.boot({ query: Q });
  const r = await wp.run(() => { const S = SIM.S, b0 = S.budget, ms0 = S.ms; const short = SIM.away(40), s = SIM.away(3 * 3600), mid = { done: S.done, budget: S.budget, fuel: S.fuel, loc: S.loc, nav: NAV.loc, ms: S.ms };
    const big = SIM.away(40 * 3600); const off = (() => { S.xo = false; const d = S.done; const x = SIM.away(3600); return { more: S.done - d, budget: x.budget }; })(); SIM.summary = s; UI.draw();
    return { short, s, mid, b0, ms0, big, off, card: document.getElementById('away').textContent, shown: document.getElementById('away').style.display }; });
  expect(r.short).toBe(null); expect(r.s.missions).toBeGreaterThan(8); expect(r.s.missions).toBeLessThanOrEqual(20); expect(r.s.budget).toBeGreaterThan(180); expect(r.mid.budget - r.b0).toBeCloseTo(r.s.budget, 0);
  expect(r.mid.fuel, 'he resupplied on the way').toBeGreaterThan(0); expect(r.mid.nav).toBe(r.mid.loc); expect(r.mid.ms, 'the game\'s date moved on by the flights').toBeGreaterThan(r.ms0 + 5 * 864e5);
  expect(r.big.capped).toBe(true); expect(r.big.missions).toBeLessThanOrEqual(80); expect(r.off.more, 'with the XO off the group holds its station').toBe(0); expect(r.off.budget).toBeCloseTo(60, 0);
  expect(r.shown).toBe('block'); expect(r.card).toContain('WHILE YOU WERE AWAY'); expect(r.card).toContain('3.0 hours');
});

test('the interface: TAKE on a card takes the mission, XO toggles, the properties hide it', async ({ wp }) => {
  await wp.boot({ query: Q });
  await wp.run(() => { SIM.S.xo = true; UI.key = ''; UI.draw(); });
  await wp.page.click('#xo'); expect(await wp.run(() => SIM.S.xo)).toBe(false);
  const id = await wp.run(() => { const b = document.querySelector('#board button:not([disabled])'); return +b.dataset.id; });
  await wp.page.click(`#board button[data-id="${id}"]`);
  const r = await wp.run(() => ({ job: SIM.S.job && SIM.S.job.id, busy: [...document.querySelectorAll('#board button')].every(b => b.disabled), head: document.getElementById('job').textContent }));
  expect(r.job).toBe(id); expect(r.busy).toBe(true); expect(r.head).toContain('UNDER WAY');
  expect(await wp.run(() => { wallpaperPropertyListener.applyUserProperties({ interface: { value: false }, xo: { value: true } }); return { shown: document.getElementById('ui').style.display, xo: SIM.S.xo }; })).toEqual({ shown: 'none', xo: true });
});

test('the board wherever the group is: mostly local work, a couple of distant offers — also far from anything', async ({ wp }) => {
  await wp.boot({ query: Q });
  const r = await wp.run(() => { const out = {}; for (const loc of ['earth', 'neptune', 'belt', 'den', 'titan', 'mars']) { jumpTo(loc); SIM.S.loc = loc; SIM.S.board = []; SIM.fill(); const B = SIM.S.board.filter(m => m.kind !== 'resupply');
      out[loc] = { n: SIM.S.board.length, far: B.filter(m => !SIM.isLocal(m)).length, local: B.filter(m => SIM.isLocal(m)).length, days: Math.max(...B.filter(m => SIM.isLocal(m)).map(m => SIM.far(m.to).days), 0), sup: SIM.S.board.filter(m => m.kind === 'resupply').length }; }
    jumpTo('earth'); SIM.S.loc = 'earth'; SIM.S.board = []; SIM.fill(); jumpTo('saturn'); SIM.S.loc = 'saturn'; SIM.fill(); const B = SIM.S.board.filter(m => m.kind !== 'resupply'); out.moved = { far: B.filter(m => !SIM.isLocal(m)).length, n: SIM.S.board.length }; return out; });
  for (const k of ['earth', 'neptune', 'belt', 'den', 'titan', 'mars']) { const o = r[k]; expect(o.sup, k).toBe(1); expect(o.far, k + ': distant offers').toBeLessThanOrEqual(2); expect(o.local, k + ': local work').toBeGreaterThanOrEqual(3); expect(o.local / (o.local + o.far), k + ': most of it local').toBeGreaterThanOrEqual(0.6); expect(o.days).toBeLessThan(3); }
  expect(r.earth.local).toBe(5); expect(r.moved.far, 'after a long trip the board is local again').toBeLessThanOrEqual(2);
});
