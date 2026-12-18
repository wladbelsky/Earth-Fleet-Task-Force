// Points of interest (the user, 2026-12-17): places with nothing to do but go and look — found as the rest, watched for 10–30 minutes,
// logged, a citation for every kind of a sort; each built on the screen of what exists
const { test, expect } = require('./support/harness');

test('points of interest: found near and far, every kind; watched, logged and said; a citation for every kind of a sort', async ({
  wp
}) => {
  test.setTimeout(4 * 60 * 1000);
  await wp.boot({ query: '?sim=1&group=corvette&pace=0.12' });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = { kinds: {} };
    SIM.fill();
    const P = Object.keys(S.places).filter(k => S.places[k].poi);
    out.found = [P.filter(k => SIM.isLocal(k)).length, P.filter(k => !SIM.isLocal(k)).length];
    for (const kind of Object.keys(SIM.POI)) {
      const k = SIM.poiSpawn(false, kind) || SIM.poiSpawn(true, kind),
        L = LOCATIONS[k];
      out.kinds[kind] = k
        ? {
            name: L.name,
            tag: SIM.tag(k),
            sort: SIM.sort(k),
            ev: SIM.POI[kind].cat === 'event' ? L.until > NAV.ms : true,
            obs: L.obs
          }
        : null;
    }
    /* there: watched for its minutes, then logged */
    const k = SIM.poiSpawn(false, 'binary') || SIM.poiSpawn(true, 'binary');
    jumpTo(k);
    S.loc = k;
    const L = LOCATIONS[k];
    SIM.work((L.obs - 1) / 60);
    out.before = [!!L.seen, UI.doing()];
    SIM.work(2 / 60);
    out.after = [
      !!L.seen,
      UI.doing(),
      SIM.tag(k),
      (S.atlas || []).length,
      S.log.find(l => l.from === 'SURVEY') ? 1 : 0
    ];
    /* a memorial beacon answers a hail: whom it keeps the memory of, on the radio as the group comes */
    const mb = SIM.poiSpawn(false, 'memorial') || SIM.poiSpawn(true, 'memorial');
    jumpTo(mb);
    S.loc = mb;
    SIM.work(1 / 60);
    const hail = S.log.find(l => l.from === 'MEMORIAL BEACON');
    out.hail = [LOCATIONS[mb].names, hail ? hail.s : ''];
    /* the citation for the natural kinds */
    S.poiK = S.poiK || {};
    for (const kk of SIM.poiOf('nature')) S.poiK[kk] = 1;
    SIM.cite();
    out.cited = !!S.awards.nature;
    out.paint = SIM.gives('nature');
    /* no mission is offered at one */
    out.noMission = Object.keys(SIM.TYPES).every(t => SIM.TYPES[t].at !== 'poi');
    /* the card */
    UI.tab = 'menu';
    UI.unfold();
    UI.key = null;
    UI.draw();
    out.card = document.querySelector('#board').textContent;
    return out;
  });
  console.log('poi', JSON.stringify(r));
  expect(r.found[0] + r.found[1]).toBeGreaterThan(1);
  expect(r.found[1], 'two far').toBeGreaterThanOrEqual(2);
  for (const [k, v] of Object.entries(r.kinds)) {
    expect(v, k).not.toBeNull();
    expect(v.name, k).not.toMatch(/undefined|NaN/);
    expect(v.tag, k).toMatch(/POINT OF INTEREST|EVENT/);
    expect(v.sort, k).toBe('poi');
    expect(v.ev, k + ': an event ends').toBe(true);
    expect(v.obs).toBeGreaterThanOrEqual(10);
    expect(v.obs).toBeLessThanOrEqual(30);
  }
  expect(r.before[0]).toBe(false);
  expect(r.before[1]).toContain('OBSERVING');
  expect(r.after[0]).toBe(true);
  expect(r.after[1]).toContain('OBSERVED');
  expect(r.after[2]).toContain('SEEN');
  expect(r.after[3]).toBe(1);
  expect(r.after[4], 'said on the radio').toBe(1);
  expect(r.hail[0].length).toBeGreaterThan(0);
  expect(r.hail[1]).toContain(r.hail[0][0]);
  expect(r.cited).toBe(true);
  expect(r.paint).toContain('teal');
  expect(r.noMission).toBe(true);
  expect(r.card).toContain('SIGHTS');
  expect(r.card).toContain('Natural 3 of 3');
});

test('points of interest on the screen: every kind built of what exists, its motion ticked, let go with the place', async ({
  wp
}) => {
  test.setTimeout(6 * 60 * 1000);
  await wp.boot({ query: '?sim=1&group=corvette&pace=0.12' });
  const r = await wp.run(() => {
    const out = {};
    jumpTo('earth');
    __t.sim(1);
    const g0 = renderer.info.memory.geometries;
    for (const kind of Object.keys(SIM.POI)) {
      const k = SIM.poiSpawn(false, kind) || SIM.poiSpawn(true, kind);
      jumpTo(k);
      SIM.S.loc = k;
      __t.sim(2);
      const p0 = SETS.list.map(s => s.p.clone());
      for (let i = 0; i < 40; i++) step(0.05);
      out[kind] = {
        kind: SETS.kind,
        things: SETS.list.length + SETS.root.children.length,
        moved: SETS.list.some((s, i) => p0[i] && s.p.distanceTo(p0[i]) > 1),
        tails: POIS.tails.filter(t => t.visible).length,
        err: null
      };
    }
    jumpTo('earth');
    __t.sim(1);
    out.geo = [g0, renderer.info.memory.geometries];
    out.tailsAfter = POIS.tails.filter(t => t.visible).length;
    return out;
  });
  console.log('poi screen', JSON.stringify(r));
  for (const kind of Object.keys(r).filter(k => !['geo', 'tailsAfter'].includes(k))) {
    expect(r[kind].kind, kind).toBe('poi');
    if (kind !== 'pole') expect(r[kind].things, kind).toBeGreaterThan(0);
  }
  expect(r.comet.tails).toBe(2);
  expect(r.scuttle.moved, 'the station going down').toBe(true);
  expect(r.drive.moved, 'the trial ship on her run').toBe(true);
  expect(r.tailsAfter).toBe(0);
  expect(r.geo[1], 'nothing left behind').toBeLessThanOrEqual(r.geo[0] + 4);
});

test('points of interest near a point of the belt or the Trojans are near it; a course given past the midpoint is kept; a Covenant ship goes to a settlement near the first', async ({
  wp
}) => {
  await wp.boot({ query: '?sim=1&group=corvette&pace=0.12' });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = {};
    /* the review, 2026-12-17: a near one was put at a longitude by chance, days off — none near, and one made every five seconds */
    for (const [key, L] of [
      ['tbelt', { sun: { a: 2.6, L0: 40, inc: 3 } }],
      ['ttroj', { lead: 'jupiter', deg: 60 }]
    ]) {
      S.places[key] = LOCATIONS[key] = Object.assign(L, { name: key, gen: true, born: S.ms, seed: 1 });
      jumpTo(key);
      S.loc = key;
      const got = [];
      for (let i = 0; i < 6; i++) {
        const k = SIM.poiSpawn(true, 'binary');
        if (k) {
          got.push(SIM.isLocal(k));
          LOCATIONS[k].seen = true;
        }
      }
      SIM.fill();
      const pois = () => Object.keys(S.places).filter(k => S.places[k].poi).length,
        n0 = pois();
      for (let i = 0; i < 20; i++) SIM.fill();
      out[key] = {
        got,
        grew: pois() - n0,
        near: Object.keys(S.places).filter(k => S.places[k].poi && !S.places[k].seen && SIM.isLocal(k)).length
      };
    }
    jumpTo('earth');
    S.loc = 'earth';
    /* S.next: a found place the group goes on to is never forgotten */
    const nx = SIM.poiSpawn(false, 'binary');
    S.next = nx;
    for (let i = 0; i < 24; i++) SIM.spawn('orbit', false);
    SIM.fill();
    out.next = !!LOCATIONS[nx] && !!S.places[nx];
    S.next = null;
    /* a Covenant ship: on to a settlement near the first, wherever the first is */
    out.pilgrim = [];
    for (let i = 0; i < 30 && out.pilgrim.length < 4; i++) {
      const m = SIM.offer(false, Date.now(), 'pilgrim');
      if (m && m.dest) out.pilgrim.push(SIM.isLocal(m.dest, m.to));
    }
    return out;
  });
  for (const key of ['tbelt', 'ttroj']) {
    expect(r[key].got.length).toBeGreaterThan(0);
    expect(r[key].got.every(Boolean)).toBe(true);
    expect(r[key].grew, 'no point of interest made every five seconds').toBeLessThan(3);
  }
  expect(r.next).toBe(true);
  expect(r.pilgrim.length).toBeGreaterThan(0);
  expect(r.pilgrim.every(Boolean)).toBe(true);
});

/* the user, 2026-12-18: at the comet it was never filmed — half the shots at a point of interest are of it, whatever the light */
test('the director films a point of interest itself, the comet too', async ({ wp }) => {
  test.setTimeout(3 * 60 * 1000);
  await wp.boot({ query: '?sim=1&shotlen=8' });
  const r = await wp.run(() => {
    const out = {};
    for (const kind of ['comet', 'graveyard']) {
      const k = SIM.poiSpawn(false, kind) || SIM.poiSpawn(true, kind);
      jumpTo(k);
      SIM.S.loc = k;
      __t.sim(2);
      let n = 0,
        poi = 0;
      for (let i = 0; i < 60; i++) {
        CAM.shot = null;
        step(0.05);
        const s = CAM.shot;
        if (!s || s.board) continue;
        n++;
        if (s.sub && s.sub.poi) poi++;
      }
      out[kind] = { n, poi };
    }
    return out;
  });
  console.log('poi shots', JSON.stringify(r));
  for (const k in r) expect(r[k].poi / r[k].n, k + ': filmed').toBeGreaterThan(0.3);
});
