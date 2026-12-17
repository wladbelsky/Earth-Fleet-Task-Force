// Start-up: the page boots cleanly, draws the sky and the planet, and stays clean while it runs
const { test, expect } = require('./support/harness');

test('boots with a renderer backend, every body built, the task force in orbit', async ({ wp }) => {
  await wp.boot();
  const r = await wp.run(() => ({
    gl: !!(renderer.backend.gl || renderer.backend.device),
    bodies: Object.keys(SPACE.bodies).length,
    loc: SPACE.loc,
    alt: Math.round(SPACE.orbit.r - BODIES.earth.R),
    near: SPACE.nearKm > 0 && SPACE.nearKm < 1000,
    keys: BODY_KEYS.length
  }));
  expect(r).toEqual({ gl: true, bodies: r.keys, keys: r.keys, loc: 'earth', alt: 520, near: true });
});

test('low Earth orbit: the planet fills part of the frame, the sky is dark', async ({ wp }) => {
  await wp.boot({ query: '?loc=earth&shotlen=600' });
  await wp.run(() => {
    CAM.force = 'planet';
    CAM.shot = null;
  });
  await wp.sim(2);
  const s = await wp.run(() => __t.stats());
  expect(s.spread, 'not a blank frame').toBeGreaterThan(60);
  expect(s.lit, 'the planet covers some of it').toBeGreaterThan(0.08);
  expect(s.lit, 'and space the rest').toBeLessThan(0.9);
});

test('every location boots and shows its body', async ({ wp }) => {
  await wp.boot();
  for (const loc of await wp.run(() => Object.keys(LOCATIONS))) {
    const s = await wp.run(l => {
      jumpTo(l);
      CAM.force = LOCATIONS[l].body ? 'planet' : 'stars';
      CAM.shot = null;
      __t.sim(1);
      return {
        loc: SPACE.loc,
        body: !!LOCATIONS[l].body,
        day:
          SPACE.orbit.up[0] * SKY.sun.value.x +
          SPACE.orbit.up[1] * SKY.sun.value.y +
          SPACE.orbit.up[2] * SKY.sun.value.z,
        st: __t.stats(12),
        nan: !Number.isFinite(SPACE.cam.quaternion.x)
      };
    }, loc);
    expect(s.loc).toBe(loc);
    expect(s.nan).toBe(false);
    expect(s.st.spread, loc + ': stars at least').toBeGreaterThan(30);
    if (s.day > 0.35 && s.body)
      expect(s.st.lit, loc + ': over the day side, the lit ground in the frame').toBeGreaterThan(0.01); // over the night side and the terminator a dark planet is right (the Sun may still be seen there)
  }
});

test('the splash hides once the scene runs', async ({ wp }) => {
  await wp.boot({ splash: true });
  await wp.sim(2);
  expect(
    await wp.run(() => {
      const s = document.getElementById('splash');
      return !s || s.classList.contains('off');
    })
  ).toBe(true);
});

test('ten minutes of cuts in one orbit: nothing piles up, the camera stays sane', async ({ wp }) => {
  await wp.boot({ query: '?loc=earth&shotlen=20' });
  await wp.sim(5);
  const a = await wp.run(() => {
    __t.render();
    return { geo: renderer.info.memory.geometries, n: CAM.shotN };
  });
  await wp.sim(600);
  const b = await wp.run(() => {
    __t.render();
    return {
      geo: renderer.info.memory.geometries,
      calls: renderer.info.render.drawCalls,
      n: CAM.shotN,
      nan: [CAM.persp.position.x, SPACE.cam.quaternion.w, SKY.expo.value].some(v => !Number.isFinite(v))
    };
  });
  expect(b.nan).toBe(false);
  expect(b.geo).toBe(a.geo);
  expect(b.n - a.n, 'the director cut between shots').toBeGreaterThan(15);
  expect(b.calls, 'the group of six, its shadows and the sky').toBeLessThan(420);
});

/* every shader is made before the splash goes (../pit-wall): a cut between shots must not stutter — nor a transfer, nor what stands
   at the place the group comes to (a station's hull is the ships' material, a rock's is made under the splash too) */
test('no shader is made after the start: cuts, a transfer, a set at the other end', async ({ wp }) => {
  test.setTimeout(8 * 60 * 1000);
  await wp.boot({ query: '?loc=saturn&shotlen=6&pace=0.12&group=flagship,frigate,corvette' });
  await wp.run(() => {
    const P = renderer._pipelines,
      f = P.getForRender.bind(P);
    window.__late = [];
    P.getForRender = (e, t) => {
      const n0 = P.programs.vertex.size + P.programs.fragment.size,
        r = f(e, t);
      if (P.programs.vertex.size + P.programs.fragment.size > n0)
        __late.push(`${e.material && e.material.type} ${e.object.name || e.object.type} t ${T.toFixed(0)}`);
      return r;
    };
  });
  for (let i = 0; i < 8; i++) {
    await wp.sim(2);
    await wp.run(() => __t.render());
  }
  await wp.run(() => NAV.go('den'));
  for (let i = 0; i < 120 && (await wp.run(() => NAV.phase !== 'orbit')); i++) {
    await wp.sim(3);
    await wp.run(() => __t.render());
  }
  expect(await wp.run(() => ({ loc: NAV.loc, phase: NAV.phase, set: SETS.kind }))).toEqual({
    loc: 'den',
    phase: 'orbit',
    set: 'den'
  });
  for (let i = 0; i < 5; i++) {
    await wp.sim(2);
    await wp.run(() => __t.render());
  }
  expect(await wp.run(() => __late)).toEqual([]);
});

test('quality: ?q=low is the low preset; weak cards are known by name', async ({ wp }) => {
  await wp.boot({ query: '?q=low' });
  expect(await wp.run(() => ({ low: CFG.low, samples: CFG.samples, stars: CFG.stars }))).toEqual({
    low: true,
    samples: 0,
    stars: 5000
  });
  expect(
    await wp.run(() => [
      weakGPU('ANGLE (Intel, Intel(R) UHD Graphics 770 (0x00004680) Direct3D11 vs_5_0 ps_5_0, D3D11)'),
      weakGPU('ANGLE (NVIDIA, NVIDIA GeForce RTX 5080 Direct3D11 vs_5_0 ps_5_0, D3D11)'),
      weakGPU('ANGLE (Intel, Intel(R) Arc(TM) A770 Graphics Direct3D11)'),
      weakGPU('ANGLE (AMD, AMD Radeon(TM) Graphics Direct3D11)'),
      weakGPU('ANGLE (AMD, AMD Radeon RX 7800 XT Direct3D11)')
    ])
  ).toEqual([true, false, false, true, false]);
});

test('the frame limit leaves out no frame of its own: ten minutes at 60, 120, 164, 165 and 240 Hz, the time given in tenths', async ({
  wp
}) => {
  await wp.boot();
  const r = await wp.run(() => {
    CFG.we = false; // (Wallpaper Engine's own limit is kept to the letter, two frames and three in turn)
    fpsLimit = 60;
    const out = {};
    for (const hz of [60, 59.94, 120, 164, 165, 240]) {
      Object.assign(VSYNC, { last: 0, d: [], hz: 60, due: 0 });
      const gaps = {};
      let last = 0;
      for (let i = 1; i < hz * 600; i++) {
        const ms = Math.round(((i * 1000) / hz) * 10) / 10;
        VSYNC.tick(ms);
        if (VSYNC.skip(ms)) continue;
        const k = Math.round(((ms - last) * hz) / 1000);
        if (i > hz * 5) gaps[k] = (gaps[k] || 0) + 1;
        last = ms;
      }
      out[hz] = Object.keys(gaps).map(Number);
    }
    return out;
  });
  expect(r).toEqual({ 60: [1], 59.94: [1], 120: [2], 164: [3], 165: [3], 240: [4] });
});

test('auto quality: a busy PC does not put a good card on low; a slow card three windows running does; an old verdict of low is tried afresh', async ({
  wp
}) => {
  await wp.boot({ query: '?autoq=1' });
  const r = await wp.run(() => {
    const A = AUTOQ,
      out = {};
    let wrote = null;
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k === 'eftf.autoq') {
        wrote = JSON.parse(v);
        throw new Error('no reload'); // (kept, the page would start again)
      }
      return set.call(this, k, v);
    };
    A.on = () => true;
    fpsLimit = 60;
    RES.auto = false;
    const begin = () => {
      wrote = null;
      A.done = false;
      A.bad = 0;
      A.reset();
    };
    // sec of frames, a share of them late, the card's and the page's ms for one
    const play = (sec, late, card, work) => {
      for (let t = 0, i = 0; t < sec && !A.done; i++) {
        const dt = i % 10 < late * 10 ? 0.04 : 0.0167;
        t += dt;
        A.tick(dt);
        if (A.age > A.WARM) {
          A.card.push(card);
          A.work.push(work);
        }
      }
      return wrote && wrote.q;
    };
    begin();
    out.good = play(30, 0, 2, 3);
    begin();
    out.busy = play(900, 0.4, 2, 5); // late all along, yet neither the card nor the page is at fault
    out.after = play(120, 0, 2, 3); // the PC free again
    begin();
    out.once = play(28, 0.4, 20, 3);
    out.slow = play(400, 0.4, 20, 3);
    begin();
    out.page = play(400, 0.4, 2, 14);
    Storage.prototype.setItem = set;
    return out;
  });
  expect(r).toEqual({ good: 'high', busy: null, after: 'high', once: null, slow: 'low', page: 'low' });
});

test('isometric view boots and turns', async ({ wp }) => {
  await wp.boot({ query: '?cam=iso&iso=orbit&probe=1' });
  await wp.sim(1);
  const a = await wp.run(() => CAM.isoAz);
  await wp.sim(10);
  const b = await wp.run(() => ({
    az: CAM.isoAz,
    st: __t.stats(),
    ortho: CAM.view.projectionMatrix.elements[15] === 1
  }));
  expect(b.ortho).toBe(true);
  expect(b.az - a).toBeGreaterThan(0.1);
  expect(b.st.spread).toBeGreaterThan(60);
});

/* ?perf= (a telephone's browser has no console; Pit Wall's): the measurement by itself, its numbers on the screen, a tap closes them —
   TO COME OUT BEFORE THE RELEASE, with PERFUI and its style */
test('?perf= measures by itself and shows the numbers', async ({ wp }) => {
  await wp.boot({ query: '?perf=1' });
  await wp.run(
    () =>
      new Promise(ok => {
        const t = setInterval(() => {
          __t.sim(0.05);
          const e = document.getElementById('perfui');
          if (e && e.dataset.done) {
            clearInterval(t);
            ok();
          }
        }, 30);
      })
  );
  const t = await wp.run(() => document.getElementById('perfui').textContent);
  expect(t).toContain('EARTH FLEET TASK FORCE perf');
  expect(t).toContain('draw calls');
  expect(t).toContain('device pixel ratio');
  expect(
    await wp.run(() => {
      document.getElementById('perfui').click();
      return !!document.getElementById('perfui');
    })
  ).toBe(false);
});

test("the low preset holds 30 frames a second, the high one 60 (Wallpaper Engine's own limit wins)", async ({ wp }) => {
  await wp.boot({ query: '?q=low' });
  expect(await wp.run(() => [CFG.low, fpsLimit])).toEqual([true, 30]);
  await wp.run(() => window.wallpaperPropertyListener.applyGeneralProperties({ fps: 45 }));
  expect(await wp.run(() => fpsLimit)).toBe(45);
});
