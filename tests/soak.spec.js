// A soak (stage 9): the wallpaper runs for days, so a long game with the XO at the helm — flights, places built and let go,
// missions, fights, drills on a beat, ambushes, repainting — must leave nothing behind: geometries, textures, objects in the
// scenes, the save, the log. Counted every game-minute; the group is put back at the Earth at the start and at the end and the
// two counts compared. (`SEED=n` gives another game.)
const { test, expect } = require('./support/harness');

test('a long game with the XO at the helm leaves nothing behind', async ({ wp }) => {
  test.setTimeout(30 * 60 * 1000);
  await wp.boot({ query: '?sim=1&pace=0.1&demo=124' });
  const count = () =>
    wp.run(() => {
      __t.render();
      let objs = 0;
      for (const sc of [SPACE.scene, nearScene]) sc.traverse(() => objs++);
      const M = renderer.info.memory,
        S = SIM.S;
      const names = {};
      for (const sc of [SPACE.scene, nearScene]) {
        const seen = new Set();
        sc.traverse(o => {
          if (o.geometry && !seen.has(o.geometry)) {
            seen.add(o.geometry);
            let n = o,
              path = [];
            while (n && path.length < 3) {
              if (n.name) path.push(n.name);
              n = n.parent;
            }
            const k = path.join('<') || o.type;
            names[k] = (names[k] || 0) + 1;
          }
        });
      }
      return {
        names,
        guests: WORK.guests.map(c => `${c.role}:${c.key}${c.S.group.parent === WORK.root ? '' : '(local)'}`).join(' '),
        jobs2: S.jobs.map(m => `${m.type}@${m.to}${m.leg ? '/' + m.leg : ''}`).join(' '),
        tanker: SIM.tanker || null,
        towed: !!WORK.towed,
        ships: FLEET.ships.length,
        geo: M.geometries,
        tex: M.textures,
        objs,
        save: JSON.stringify(S).length,
        log: S.log.length,
        places: Object.keys(S.places).length,
        offers: S.offers.length,
        jobs: S.jobs.length,
        loc: S.loc,
        done: S.done,
        budget: Math.round(S.budget)
      };
    });
  const home = end =>
    wp.run(end => {
      const S = SIM.S;
      S.xo = false;
      S.trip = null;
      S.dest = null;
      S.next = null;
      SIM.leaving = null; // (forming up to leave: else the group sets out from the Earth in the half minute after, and what is counted is the place it flies to)
      if (end) S.jobs = S.jobs.filter(m => m.to !== 'earth'); // (a mission held at the Earth brings its own guests — haulers to inspect, a convoy — a scene, not a leak)
      if (end) SIM.tanker = false; // (nor a tanker called somewhere on the way)
      WORK.recall(true);
      jumpTo('earth');
      S.loc = 'earth';
      __t.sim(30);
      return true;
    }, end);
  await wp.run(() => {
    const S = SIM.S;
    S.xo = true;
    S.budget = 5000;
    __t.sim(20);
  });
  await home();
  const a = await count();
  await wp.run(() => {
    SIM.S.xo = true;
  });
  const seen = new Set(),
    rows = [];
  let paints = 0;
  for (let k = 0; k < 180; k++) {
    await wp.run(k => {
      const S = SIM.S,
        P = ['scheme', 'camo', 'stripe'],
        f = P[k % 3],
        v = Object.keys(SIM[{ scheme: 'SCHEMES', camo: 'CAMOS', stripe: 'STRIPES' }[f]]);
      for (const x in SIM.AWARDS) S.awards[x] = S.awards[x] || 1;
      SIM.setPaint(k % 4 ? null : k % S.ships.length, f, v[k % v.length]);
      __t.sim(60);
    }, k); // a game-minute, repainted first (everything opened)
    paints++;
    const c = await count();
    rows.push(c);
    seen.add(c.loc);
  }
  await home(true);
  const b = await count();
  const S = rows.map(r => `${r.loc}:${r.geo}/${r.tex}/${r.objs}`).join(' ');
  for (const r of rows) delete r.names;
  console.log(
    `soak: ${rows.length} game-minutes, ${seen.size} places (${[...seen].join(', ')}), ${b.done} missions done, ${paints} repaints; at the Earth before ${JSON.stringify(a)} after ${JSON.stringify(b)}\n${S}`
  );
  expect(seen.size, 'the XO flew the group about').toBeGreaterThan(3);
  const more = Object.keys(b.names)
    .filter(k => (b.names[k] || 0) > (a.names[k] || 0))
    .map(k => `${k} ${a.names[k] || 0}->${b.names[k]}`)
    .join(', ');
  expect(
    b.geo - a.geo,
    `geometries at the Earth, before and after (ships ${a.ships}->${b.ships}; more in the scenes: ${more}; guests [${b.guests}], jobs [${b.jobs2}], tanker ${b.tanker}, towed ${b.towed})`
  ).toBeLessThanOrEqual(4);
  expect(b.tex - a.tex, 'textures').toBeLessThanOrEqual(1);
  expect(b.objs - a.objs, `objects in the two scenes (more in the scenes: ${more})`).toBeLessThanOrEqual(20);
  expect(Math.max(...rows.map(r => r.geo)), 'geometries anywhere on the way').toBeLessThan(a.geo + 900);
  expect(b.log).toBeLessThanOrEqual(30);
  expect(b.places, 'places found are forgotten again').toBeLessThan(40);
  expect(b.save, 'the save stays small').toBeLessThan(60000);
});
