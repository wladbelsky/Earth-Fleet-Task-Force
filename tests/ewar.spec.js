// Stage 25: Earth's electronic-warfare ship (the enemy's hits fewer, their missiles lured off by decoys), the raiders' minelayer, mines on a lane
const { test, expect } = require('./support/harness');

test('the EW ship and the minelayer: built, asked for at a yard; each EW ship takes 15 % off the enemy hits, more with her gear, 35 % at most', async ({
  wp
}) => {
  await wp.boot({ query: '?sim=1&pace=0.12' });
  const r = await wp.run(() => {
    const out = {};
    for (const k of ['ewar', 'minelayer']) {
      const S = buildShip(k);
      out[k] = [SHIPS[k].who, Math.round(S.len), S.turrets.length];
      S.dispose();
    }
    const S = SIM.S;
    out.ew0 = SIM.ew();
    const h0 = SIM.hit(1);
    S.ships.push(SIM.ship('ewar'));
    out.ew1 = SIM.ew();
    out.hitK = SIM.hit(1) / h0;
    S.ships[S.ships.length - 1].up.gear = 3;
    out.ew1g = SIM.ew();
    S.ships.push(SIM.ship('ewar'));
    out.ew2 = SIM.ew();
    UI.tab = 'group';
    UI.sub = 'buy';
    UI.draw();
    out.ask =
      [...document.querySelectorAll('#board .row')].map(x => x.textContent).find(t => t.startsWith('EW ship')) || '';
    return out;
  });
  console.log('ewar', JSON.stringify(r));
  expect(r.ewar[0]).toBe('Earth');
  expect(r.ewar[1]).toBeGreaterThan(140);
  expect(r.ewar[2], 'point defense, no great guns').toBeLessThanOrEqual(6);
  expect(r.minelayer[0]).toBe('Raiders');
  expect(r.ew0).toBe(0);
  expect(r.ew1).toBeCloseTo(0.15, 5);
  expect(r.hitK, 'her 15 % off (and her own little firepower)').toBeLessThan(0.86);
  expect(r.ew1g).toBeCloseTo(0.3, 5);
  expect(r.ew2, 'capped').toBeCloseTo(0.35, 5);
  expect(r.ask, 'no line of what she does: no other class has one').not.toContain('enemy hits');
});

test('decoys: with an EW ship in the group some of the enemy missiles go for her decoys and burst on nothing', async ({
  wp
}) => {
  test.setTimeout(3 * 60 * 1000);
  await wp.boot({ query: '?loc=den&scene=battle&group=flagship,ewar,frigate,corvette' });
  const r = await wp.run(() => {
    let decoys = 0;
    for (let i = 0; i < 20 * 150; i++) {
      step(0.05);
      decoys = Math.max(decoys, (BATTLE.decoys || []).length);
    }
    return { lured: BATTLE.lured || 0, decoys, launched: BATTLE.launched };
  });
  console.log('decoys', JSON.stringify(r));
  expect(r.lured, 'missiles lured off').toBeGreaterThan(0);
  expect(r.decoys).toBeGreaterThan(0);
});

test('mines on a lane: the game lays a field on some flights by the regions danger; met, munitions spent; seen, mines stream past under the burn and the point defense takes them', async ({
  wp
}) => {
  test.setTimeout(3 * 60 * 1000);
  await wp.boot({ query: '?sim=1&pace=0.12' });
  const g = await wp.run(() => {
    const S = SIM.S,
      out = {};
    SIM.MINE_P = 10;
    S.loc = 'earth';
    jumpTo('earth');
    SIM.go('mars');
    out.mf = S.trip.mf;
    const a0 = S.ammo,
      h0 = S.hull;
    SIM.minefield(false);
    out.spent = a0 - S.ammo;
    out.hull = h0 - S.hull;
    S.ammo = 0;
    const h1 = S.hull;
    SIM.minefield(false);
    out.dryHull = h1 - S.hull;
    out.note = S.log && S.log[0] ? S.log[0].text || S.log[0] : '';
    return out;
  });
  console.log('lane', JSON.stringify(g));
  expect(g.mf).toBeGreaterThan(0.19);
  expect(g.spent).toBeGreaterThan(0);
  expect(g.hull).toBeLessThan(3);
  expect(g.dryHull, 'no munitions: the field takes the hulls').toBeGreaterThanOrEqual(3);
  await wp.boot({ query: '?sim=0&loc=earth&scene=field' });
  const r = await wp.run(() => {
    NAV.go('mars');
    for (let i = 0; i < 4000 && NAV.phase !== 'burn1'; i++) step(0.05);
    let most = 0,
      ahead = 0;
    const k0 = BATTLE.kills;
    for (let i = 0; i < 20 * 60; i++) {
      step(0.05);
      const L = BATTLE.laid || [];
      most = Math.max(most, L.length);
      if (L.length) {
        const bow = new V3(1, 0, 0).applyQuaternion(FLEET.ships[0].q);
        ahead = Math.max(ahead, ...L.map(t => t.p.dot(bow)));
      }
    }
    return {
      kind: BATTLE.kind,
      most,
      ahead: Math.round(ahead),
      kills: BATTLE.kills - k0,
      drawn: BATTLE.mines[0].count
    };
  });
  console.log('field', JSON.stringify(r));
  expect(r.kind).toBe('field');
  expect(r.most).toBeGreaterThan(3);
  expect(r.ahead, 'they come from ahead').toBeGreaterThan(2000);
  expect(r.kills, 'the point defense takes them').toBeGreaterThan(0);
  expect(r.drawn).toBeGreaterThan(0);
});

test('the minelayer in a fight lays mines out of her chutes', async ({ wp }) => {
  test.setTimeout(3 * 60 * 1000);
  await wp.boot({ query: '?loc=belt&scene=battle&tier=2' });
  const r = await wp.run(() => {
    let ml = null,
      laid = 0;
    for (let i = 0; i < 20 * 200 && !(ml && laid > 2); i++) {
      step(0.05);
      UNSEEN.tick(1e9);
      ml = ml || WORK.guests.find(c => c.key === 'minelayer');
      if (!ml && i === 20 * 5) {
        const p = WORK.prowl().p;
        p.setLength(FLEET.R + 5600);
        ml = WORK.heavy('minelayer', p, 'raid');
      }
      laid = Math.max(laid, (BATTLE.laid || []).length);
    }
    return { ml: !!ml, laid };
  });
  console.log('minelayer', JSON.stringify(r));
  expect(r.ml).toBe(true);
  expect(r.laid).toBeGreaterThan(1);
});
