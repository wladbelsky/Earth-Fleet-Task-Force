// Review sheets, 1280x720 each, into test-results/<name>.jpg. Run in Docker:
//   powershell -ExecutionPolicy Bypass -File tools/test.ps1 -c tools/preview.config.js [-g "loc saturn"]
//   -g loc: every location, a cinematic shot of the planet; -g iso: the isometric view; -g shot: the other shot kinds
// (SwiftShader on the WebGL 2 backend: the look of a real GPU is close.)
const fs = require('fs');
const { test } = require('../tests/support/harness');

test.setTimeout(5 * 60 * 1000);
const LOCS = [
  'earth',
  'moon',
  'venus',
  'mercury',
  'mars',
  'ceres',
  'jupiter',
  'europa',
  'saturn',
  'titan',
  'uranus',
  'neptune'
];
const SHOTS = {};
for (const l of LOCS) SHOTS['loc ' + l] = `?loc=${l}&shot=planet`;
Object.assign(SHOTS, {
  'iso earth': '?loc=earth&cam=iso&probe=1',
  'iso saturn': '?loc=saturn&cam=iso&az=60&probe=1',
  'iso jupiter': '?loc=jupiter&cam=iso&az=200',
  'shot earth sun': '?loc=earth&shot=sun',
  'shot earth stars': '?loc=earth&shot=stars',
  'shot moon body': '?loc=moon&shot=body',
  'shot titan body': '?loc=titan&shot=body',
  'shot europa body': '?loc=europa&shot=body',
  'shot earth night': '?loc=earth&shot=planet&probe=1&date=2026-06-21T12:35:00Z',
  'shot earth probe': '?loc=earth&shot=planet&probe=1',
  'shot saturn sun': '?loc=saturn&shot=sun',
  'low earth': '?loc=earth&shot=planet&q=low&probe=1',
  'low saturn': '?loc=saturn&shot=planet&q=low',
  'nomaps earth': '?loc=earth&shot=planet&maps=off',
  'earth europe': '?loc=earth&shot=planet&date=2026-06-21T10:20:00Z',
  'clouds close': '?loc=earth&shot=planet&fov=14&date=2026-06-21T10:20:00Z', // (the clouds from a low orbit: the user, 2026-12-19)
  'clouds close low': '?loc=earth&shot=planet&fov=14&q=low&date=2026-06-21T10:20:00Z',
  'clouds iso': '?loc=earth&cam=iso&zoom=250&date=2026-06-21T10:20:00Z',
  'earth night lights': '?loc=earth&shot=planet&date=2026-06-21T03:01:00Z',
  'earth night spaceport': '?loc=spaceport&shot=planet&date=2026-06-21T03:01:00Z',
  'earth night low close': '?loc=spaceport&shot=planet&fov=18&date=2026-06-21T03:01:00Z',
  'earth night india iso': '?loc=spaceport&cam=iso&date=2026-06-22T15:50:00Z', // (the spaceport over northern India at night: a low orbit's city lights near)
  'earth night india': '?loc=spaceport&shot=planet&date=2026-06-22T15:50:00Z',
  'earth night india close': '?loc=spaceport&shot=planet&fov=18&date=2026-06-22T15:50:00Z',
  'earth night yard': '?loc=yard&shot=planet&fov=14&date=2026-06-21T03:01:00Z',
  'earth night asia': '?loc=earth&cam=iso&date=2026-06-21T14:08:00Z&probe=1',
  'ship earth': '?loc=earth&shot=planet&ship=frigate&zoom=260',
  'ship earth iso': '?loc=earth&cam=iso&ship=frigate&zoom=300',
  'ship saturn burn': '?loc=saturn&shot=planet&ship=frigate&zoom=200&drive=1',
  'ship moon': '?loc=moon&shot=planet&ship=frigate&zoom=260&date=2026-06-21T13:05:00Z',
  'mars day': '?loc=mars&shot=planet&date=2026-06-21T12:50:00Z',
  'moon day': '?loc=moon&shot=planet&date=2026-06-21T13:05:00Z'
});
// the models, in the showroom (showroom.html): -g model
const MODELS = {
  'model orecarrier': '?s=orecarrier&az=40&el=16&d=2.2&fill=1',
  'model lifter': '?s=lifter&az=40&el=14&d=2.4&fill=1',
  'model ewar': '?s=ewar&az=40&el=18&d=2.2&fill=1',
  'model ewar close': '?s=ewar&az=80&el=10&d=0.9&look=50,0,0&fill=1',
  'model ewar below': '?s=ewar&az=210&el=-22&d=2.2&fill=1',
  'model ewar decoys': '?s=ewar&az=70&el=-38&d=0.3&look=56,-7,7&fill=1', // (the user, 2026-12-20: the tubes lit inside)
  'model ewar decoys side': '?s=ewar&az=110&el=-12&d=0.3&look=56,-7,7&fill=1',
  'model minelayer': '?s=minelayer&az=40&el=16&d=2.2&fill=1',
  'model minelayer aft': '?s=minelayer&az=230&el=-18&d=2.0&fill=1',
  'model lifter stern': '?s=lifter&az=200&el=-20&d=2.2&fill=1&drive=1',
  'station spaceport': '?s=spaceport&az=56&el=24&d=2.0&fill=1&t=6',
  'station spaceport below': '?s=spaceport&az=20&el=-35&d=1.4&fill=1&t=6',
  'station cspaceport': '?s=cspaceport&az=56&el=-18&d=1.8&fill=1&t=6',
  'model barge': '?s=barge&az=35&el=22&d=2.2&fill=1',
  'model frigate bow': '?s=frigate&az=35&el=18&d=2.3&fill=1',
  'model frigate side': '?s=frigate&az=90&el=3&d=2.15&fill=1',
  'model frigate stern': '?s=frigate&az=150&el=14&d=2.3&fill=1',
  'model frigate top': '?s=frigate&az=90&el=82&d=2.3&fill=1',
  'model frigate below': '?s=frigate&az=60&el=-35&d=2.3&fill=1',
  'model frigate hard': '?s=frigate&az=40&el=12&d=2.3&sun=120,25',
  'model frigate burn': '?s=frigate&az=140&el=10&d=3.4&drive=1&t=30&sun=40,30',
  'model frigate close bow': '?s=frigate&az=40&el=20&d=0.75&look=48,4,2&fill=1',
  'model frigate close mid': '?s=frigate&az=110&el=22&d=0.8&look=-12,2,4&fill=1&t=8',
  'model frigate close drive': '?s=frigate&az=155&el=12&d=0.7&look=-58,0,0&drive=1&t=30'
};
MODELS['lineup all'] = '?lineup=1&az=14&el=56&d=2.0&fill=1&sun=60,50';
MODELS['lineup earth'] = '?lineup=earth&az=16&el=52&d=2.0&fill=1&sun=60,50';
MODELS['lineup consortium'] = '?lineup=consortium&az=30&el=30&d=2.2&fill=1';
MODELS['lineup covenant'] = '?lineup=covenant&az=30&el=34&d=2.2&fill=1';
MODELS['lineup raiders'] = '?lineup=raiders&az=30&el=30&d=2.2&fill=1';
MODELS['lineup civil'] = '?lineup=civil&az=30&el=30&d=2.2&fill=1';
// the warships the raiders took (plan item 19, part one)
MODELS['captured frigate'] = '?s=rfrigate&az=40&el=26&fill=1';
MODELS['captured destroyer'] = '?s=rdestroyer&az=-38&el=22&fill=1';
// the destroyer's three drives from astern, cold and lit (their bells ran into each other: the user, 2026-12-16)
MODELS['destroyer stern'] = '?s=destroyer&az=168&el=10&d=0.5&look=-75,0,0&fill=1';
MODELS['destroyer stern lit'] = '?s=destroyer&az=168&el=10&d=0.5&look=-75,0,0&drive=1&t=30';
MODELS['captured cruiser'] = '?s=rcruiser&az=34&el=28&fill=1';
MODELS['raider flagship'] = '?s=rflag&az=34&el=28&fill=1';
MODELS['station fort'] = '?s=fort&az=30&el=24&fill=1';
MODELS['station fort close'] = '?s=fort&az=24&el=20&d=0.55&fill=1';
MODELS['station hideout'] = '?s=hideout&az=30&el=22&fill=1'; // (stage 30: a raiders' base in a derelict station)
MODELS['station hideout 2'] = '?s=hideout&seed=2&az=-35&el=18&fill=1';
MODELS['station raft'] = '?s=raft&az=28&el=24&fill=1'; // (stage 30: a raft of hulks)
MODELS['station raft 2'] = '?s=raft&seed=3&az=-30&el=16&fill=1';
MODELS['station habitat'] = '?s=habitat&az=34&el=22&fill=1'; // (a small station an evacuation goes to: the user, 2026-12-18)
MODELS['station habitat 2'] = '?s=habitat&seed=5&az=-40&el=16&fill=1';
MODELS['station habitat cross'] = '?s=habitat&shape=cross&az=34&el=22&fill=1';
MODELS['station habitat cross 2'] = '?s=habitat&shape=cross&seed=4&az=-30&el=28&fill=1';
MODELS['station habitat cross 3'] = '?s=habitat&shape=cross&seed=7&az=60&el=14&fill=1';
MODELS['station depot cross'] = '?s=depot&shape=cross&seed=2&az=34&el=22&fill=1'; // (one found at a moon may be so)
MODELS['covenant citadel'] = '?s=citadel&az=34&el=28&fill=1';
Object.assign(MODELS, {
  'miner side': '?s=miner&az=92&el=6&d=2.1&fill=1',
  'miner top': '?s=miner&az=90&el=74&d=2.2&fill=1',
  'miner cage': '?s=miner&az=28&el=14&d=0.85&look=86,0,0&fill=1&t=6',
  'miner works': '?s=miner&az=118&el=30&d=0.8&look=-6,10,0&fill=1&t=6',
  'miner below': '?s=miner&az=70&el=-32&d=1.5&look=10,-4,0&fill=1',
  'miner hard': '?s=miner&az=44&el=16&d=2.1&sun=110,28&drive=1&t=20'
});
// every class from two sides: -g fleet
Object.assign(MODELS, {
  'flagship side': '?s=flagship&az=92&el=8&d=2.0&fill=1',
  'flagship deck': '?s=flagship&az=48&el=34&d=0.5&look=70,16,0&fill=1&t=6',
  'flagship berth': '?s=flagship&az=112&el=10&d=0.55&look=73,0,30&fill=1',
  'flagship below': '?s=flagship&az=60&el=-30&d=0.7&look=70,-10,0&fill=1&t=6',
  'flagship hard': '?s=flagship&az=40&el=18&d=2.1&sun=115,30&drive=1&t=20',
  'flagship cells': '?s=flagship&az=70&el=55&d=0.32&look=212,22,0&fill=1&t=6',
  'tender deck': '?s=tender&az=120&el=34&d=0.75&look=10,14,0&fill=1&t=6',
  'tender port': '?s=tender&az=-70&el=14&d=1.4&look=10,0,-10&fill=1',
  'tender side': '?s=tender&az=90&el=6&d=2.1&fill=1',
  'tender below': '?s=tender&az=60&el=-34&d=1.3&fill=1'
});
Object.assign(MODELS, {
  'battleship turrets': '?s=battleship&az=50&el=30&d=0.5&look=70,10,0&fill=1&alert=1&t=8',
  'battleship side': '?s=battleship&az=92&el=10&d=2.0&fill=1',
  'battleship hard': '?s=battleship&az=36&el=16&d=2.2&sun=115,30&drive=1&t=20&alert=1',
  'battleship siege': '?s=battleship&az=50&el=30&d=0.5&look=70,10,0&fill=1&refit=1',
  'weapons S M': '?s=destroyer&az=70&el=24&d=0.36&look=30,2,10&fill=1&alert=1&t=6',
  'weapons refit': '?s=destroyer&az=70&el=24&d=0.36&look=30,2,10&fill=1&refit=1&alert=1&t=6',
  'hulk rig': '?s=hulk&az=50&el=24&d=0.42&look=70,3,0&fill=1',
  'skiff rig': '?s=skiff&az=50&el=24&d=1.6&fill=1',
  'hulk guns': '?s=hulk&az=120&el=30&d=0.8&look=0,10,0&fill=1'
});
for (const k of [
  'battleship',
  'tender',
  'flagship',
  'cruiser',
  'destroyer',
  'frigate',
  'corvette',
  'scout',
  'tanker',
  'miner',
  'tug',
  'shuttle',
  'drone',
  'freighter',
  'lighter',
  'hulk',
  'skiff',
  'warden',
  'cutter',
  'monitor',
  'guardship'
]) {
  MODELS['fleet ' + k + ' bow'] = `?s=${k}&az=38&el=20&d=2.3&fill=1`;
  MODELS['fleet ' + k + ' stern'] = `?s=${k}&az=148&el=12&d=2.5&sun=40,30&drive=1&t=20`;
}
// stage 3. The stations in the showroom: -g station (each type, its first variant, and close-ups); -g variant (the same type from other seeds); -g base (the rocks built on)
Object.assign(MODELS, {
  'station relay': '?s=relay&az=60&el=20&d=2.0&fill=1&t=6',
  'station outpost': '?s=outpost&az=56&el=20&d=2.2&fill=1&t=6',
  'station vigil': '?s=vigil&az=56&el=22&d=2.2&fill=1&t=6',
  'station depot': '?s=depot&az=56&el=20&d=2.2&fill=1&t=6',
  'station yard': '?s=yard&az=58&el=22&d=1.9&fill=1&t=6',
  'station yard battery': '?s=yard&az=64&el=24&d=0.3&look=-20,10,0&fill=1&alert=1&t=8',
  'station yard hard': '?s=yard&az=40&el=18&d=1.9&sun=120,35&t=6',
  'station works': '?s=works&az=52&el=20&d=2.0&fill=1&t=6',
  'station works jaws': '?s=works&az=28&el=14&d=0.6&look=330,0,0&fill=1&t=6',
  'station hold': '?s=hold&az=48&el=24&d=2.1&fill=1&t=6',
  'station hold guns': '?s=hold&az=60&el=30&d=0.6&look=120,40,0&fill=1&alert=1&t=8',
  'station port': '?s=port&az=56&el=20&d=2.0&fill=1&t=6',
  'station port berths': '?s=port&az=40&el=22&d=0.5&look=600,0,0&fill=1&t=6',
  'station ring': '?s=ring&az=50&el=24&d=2.0&fill=1&t=6',
  'station ring hub': '?s=ring&az=62&el=20&d=0.45&look=420,0,0&fill=1&t=6',
  'station anchorage': '?s=anchorage&az=58&el=22&d=2.0&fill=1&t=6',
  'station anchorage docks': '?s=anchorage&az=118&el=20&d=0.42&look=1380,0,0&fill=1&t=6',
  'station anchorage battery': '?s=anchorage&az=60&el=24&d=0.22&look=-1180,20,0&fill=1&alert=1&t=8',
  'station anchorage hard': '?s=anchorage&az=42&el=20&d=2.0&sun=115,32&t=6',
  'station watch': '?s=watch&az=52&el=22&d=2.2&fill=1&t=6',
  'station watch keep': '?s=watch&az=40&el=24&d=0.4&look=1300,60,0&fill=1&alert=1&t=8',
  'station platform': '?s=platform&az=50&el=24&d=2.4&fill=1&alert=1&t=8'
});
for (const k of ['outpost', 'depot', 'yard', 'port', 'works', 'hold', 'ring', 'anchorage', 'watch'])
  for (const s of [2, 3, 4]) MODELS[`variant ${k} ${s}`] = `?s=${k}&seed=${s}&az=58&el=22&d=2.0&fill=1&t=6`;
Object.assign(MODELS, {
  'base den': '?s=den&az=250&el=30&d=1.9&fill=1&sun=215,40&t=6',
  'base den quarry': '?s=den&az=255&el=34&d=1.25&look=-60,60,-170&fill=1&sun=235,50&t=6',
  'base den habitat': '?s=den&az=30&el=40&d=0.62&look=120,300,40&fill=1&sun=60,50&t=6',
  'base den boom': '?s=den&az=75&el=16&d=1.0&look=560,0,40&fill=1&t=6',
  'base den hard': '?s=den&az=300&el=22&d=2.0&sun=240,30&t=6',
  'base den 2': '?s=den&seed=2&az=250&el=30&d=1.9&fill=1&sun=215,40&t=6',
  'base den 3': '?s=den&seed=3&az=250&el=30&d=1.9&fill=1&sun=215,40&t=6',
  'base lair': '?s=lair&az=40&el=26&d=2.0&fill=1&t=6',
  'base lair 2': '?s=lair&seed=2&az=40&el=26&d=2.0&fill=1&t=6',
  'base mine': '?s=mine&az=250&el=28&d=1.8&fill=1&sun=215,38&t=6',
  'base mine quarry': '?s=mine&az=255&el=36&d=1.0&look=-40,100,-260&fill=1&sun=230,48&t=6',
  'base mine hard': '?s=mine&az=285&el=20&d=1.9&sun=225,30&t=6'
});
for (const [name, query] of Object.entries(MODELS))
  test(name, async ({ wp }) => {
    await wp.boot({ query, page: 'showroom.html' });
    await wp.sim(0.5);
    fs.mkdirSync('test-results', { recursive: true });
    await wp.shot(`test-results/${name.replace(/ /g, '-')}.jpg`);
  });
for (const [name, query] of Object.entries(SHOTS))
  test(name, async ({ wp }) => {
    await wp.boot({ query: query + '&shotlen=600' + (/maps=/.test(query) ? '' : '&maps=full') }); // the sheets show the fine maps, as a player sees them
    await wp.run(() => {
      const f = new URLSearchParams(location.search).get('shot');
      CAM.force = f;
      CAM.shot = null;
    });
    await wp.sim(3);
    fs.mkdirSync('test-results', { recursive: true });
    await wp.shot(`test-results/${name.replace(/ /g, '-')}.jpg`);
  });

/* the clouds straight down from a low orbit, as the isometric view of the user's screenshot (2026-12-19): -g "clouds down" */
for (const [name, q, fov] of [
  ['clouds down', ''],
  ['clouds down low', '&q=low'],
  ['clouds down zoom', '', 12] // (a quarter of the frame, four times as large: what a pixel holds)
])
  test(name, async ({ wp }) => {
    await wp.page.setViewportSize({ width: 1920, height: 1080 });
    await wp.boot({
      query:
        (/loc=/.test(q) ? '?cam=iso' : '?loc=earth&cam=iso&date=2026-06-21T10:20:00Z') +
        '&sim=0&ui=0&map=0&maps=full' +
        q
    });
    await wp.run(fov => {
      CAM.isoTilt = F => {
        F.quaternion.setFromUnitVectors(new V3(0, 0, -1), SPACE.dirTo(SPACE.body, new V3()));
        if (fov) F.fov = fov;
      };
    }, fov);
    await wp.sim(3);
    fs.mkdirSync('test-results', { recursive: true });
    await wp.shot(`test-results/${name.replace(/ /g, '-')}.jpg`, 0.95);
  });

// stage 3. A transfer, frame by frame: -g trip. What stands at the places: -g set. The group: -g group
const TRIPS = {
  'trip earth moon': ['?loc=earth&pace=0.6&date=2026-06-21T12:00:00Z', 'moon'],
  'trip mars saturn': ['?loc=mars&pace=0.5', 'saturn'],
  'trip yard den': ['?loc=yard&pace=0.5', 'den']
};
const MARKS = [
  ['align', 14],
  ['burn1', 7],
  ['burn1', 14],
  ['burn1', 21],
  ['burn1', 40],
  ['flip', 16],
  ['flip', 32],
  ['burn2', -24],
  ['burn2', -13],
  ['burn2', -4],
  ['arrive', 16]
]; // a phase and the seconds into it (from its end if negative)
for (const [name, [query, to]] of Object.entries(TRIPS))
  test(name, async ({ wp }) => {
    test.setTimeout(20 * 60 * 1000);
    await wp.boot({ query: query + '&maps=full&map=1' });
    await wp.sim(2);
    await wp.run(to => NAV.go(to), to);
    fs.mkdirSync('test-results', { recursive: true });
    let n = 0;
    for (const [ph, t] of MARKS) {
      const ok = await wp.run(
        ([ph, t]) => {
          const ORDER = ['align', 'burn1', 'flip', 'burn2', 'arrive', 'orbit'];
          for (let i = 0; i < 20 * 400; i++) {
            const tr = NAV.trip;
            if (!tr || ORDER.indexOf(NAV.phase) > ORDER.indexOf(ph) || (ph === 'burn1' && t > tr.H1 - 1)) return false;
            const left = NAV.phase === 'burn2' ? tr.H2 - NAV.tp : 1e9;
            if (NAV.phase === ph && (t >= 0 ? NAV.tp >= t : left <= -t)) return true;
            step(0.05);
          }
          return false;
        },
        [ph, t]
      );
      if (ok) await wp.shot(`test-results/${name.replace(/ /g, '-')}-${String(++n).padStart(2, '0')}-${ph}.jpg`);
    }
  });
const PLACES = {
  'set yard scene': '?loc=yard&sub=scene&shot=planet',
  'set yard station': '?loc=yard&sub=set&shot=planet',
  'set yard iso': '?loc=yard&cam=iso&az=40',
  'set belt scene': '?loc=belt&sub=scene&shot=stars',
  'set belt rock': '?loc=belt&sub=set&shot=stars',
  'set belt ship': '?loc=belt&sub=frigate&shot=stars',
  'set works scene': '?loc=works&sub=scene&shot=planet',
  'set works station': '?loc=works&sub=set&shot=planet',
  'set hold scene': '?loc=hold&sub=scene&shot=planet',
  'set hold station': '?loc=hold&sub=set&shot=planet',
  'set den scene': '?loc=den&sub=scene&shot=stars',
  'set den rock': '?loc=den&sub=set&shot=stars',
  'set den iso': '?loc=den&cam=iso&az=220',
  'set lair rock': '?loc=lair&sub=set&shot=stars',
  'set relay station': '?loc=relay&sub=set&shot=planet',
  'set outpost scene': '?loc=outpost&sub=scene&shot=planet',
  'set vigil station': '?loc=vigil&sub=set&shot=planet',
  'set depot scene': '?loc=depot&sub=scene&shot=planet',
  'set depot station': '?loc=depot&sub=set&shot=body',
  'set port scene': '?loc=port&sub=scene&shot=planet',
  'set port flagship': '?loc=port&sub=flagship&shot=stars',
  'set ring scene': '?loc=ring&sub=scene&shot=planet',
  'set ring station': '?loc=ring&sub=set&shot=planet',
  'set ring sun': '?loc=ring&sub=set&shot=sun',
  'set ring frigate': '?loc=ring&sub=frigate&shot=planet',
  'set ring iso': '?loc=ring&cam=iso&az=40',
  'set anchorage scene': '?loc=anchorage&sub=scene&shot=planet',
  'set anchorage station': '?loc=anchorage&sub=set&shot=planet',
  'set anchorage flagship': '?loc=anchorage&sub=flagship&shot=stars',
  'set watch scene': '?loc=watch&sub=scene&shot=planet',
  'set watch station': '?loc=watch&sub=set&shot=body',
  'set watch destroyer': '?loc=watch&sub=destroyer&shot=stars',
  'group earth wide': '?loc=earth&sub=group&shot=planet',
  'group earth flagship': '?loc=earth&sub=flagship&shot=planet',
  'group earth destroyer': '?loc=earth&sub=destroyer&shot=planet',
  'group earth iso': '?loc=earth&cam=iso',
  'group saturn wide': '?loc=saturn&sub=group&shot=planet',
  'group jupiter tanker': '?loc=jupiter&sub=tanker&shot=planet',
  'group mars corvette': '?loc=mars&sub=corvette&shot=planet&date=2026-06-21T12:50:00Z',
  'group low earth': '?loc=earth&sub=group&shot=planet&q=low'
};
for (const [name, query] of Object.entries(PLACES))
  test(name, async ({ wp }) => {
    await wp.boot({ query: query + '&shotlen=600&maps=full&map=1' });
    /* a sheet is to show the thing: the date is moved on until the group is in the Sun's light over the day side */
    await wp.run(() => {
      const f = new URLSearchParams(location.search).get('shot');
      CAM.force = f;
      for (let i = 0; i < 80; i++) {
        const up = SPACE.orbit.up,
          s = SKY.sun.value,
          day = up[0] * s.x + up[1] * s.y + up[2] * s.z;
        if (SPACE.body === 'sun' || (SPACE.seen > 0.95 && day > 0.3)) break;
        NAV.ms += 4e5;
        step(0.05);
      }
      CAM.shot = null;
    });
    await wp.sim(3);
    fs.mkdirSync('test-results', { recursive: true });
    await wp.shot(`test-results/${name.replace(/ /g, '-')}.jpg`);
  });

// stage 4. The game's interface over the picture (the page itself is photographed: the interface is DOM): -g game
const GAME = {
  'game missions': [
    '?loc=earth&sim=1&shot=planet&sub=flagship',
    () => {
      SIM.accept(SIM.S.offers[0].id);
    }
  ],
  // passengers counted on the card and under way (the user, 2026-12-17)
  'game passengers': [
    '?loc=earth&sim=1&shot=planet&sub=flagship',
    () => {
      const S = SIM.S;
      for (let i = 0; i < 30; i++) {
        const m = SIM.offer(true, null, 'ferry');
        if (m) {
          S.offers.unshift(m);
          break;
        }
      }
      const a = SIM.offer(true, null, 'ferry');
      if (a) {
        S.jobs.push(a);
        a.leg = 1;
      }
      UI.tab = 'missions';
    }
  ],
  'game places': [
    '?loc=earth&sim=1&shot=planet&sub=flagship',
    () => {
      UI.tab = 'places';
    }
  ],
  'game mining': [
    '?loc=belt&sim=1&sub=scene&shot=stars',
    () => {
      SIM.S.jobs.push(Object.assign(SIM.offer(false, null, 'deliver'), { need: 120 }));
      __t.sim(300);
    }
  ],
  'game menu': [
    '?loc=earth&sim=1&shot=planet&sub=group&pace=0.4',
    () => {
      SIM.go('moon');
      __t.sim(60);
      UI.tab = 'menu';
      UI.unfold();
    }
  ],
  'plume earth': ['?loc=earth&sim=0&tour=0&drive=1&ui=0&cam=iso&zoom=60', () => {}],
  'game flight': [
    '?loc=earth&sim=1&shot=planet&sub=group',
    () => {
      SIM.setRate(100);
      SIM.go('moon');
      __t.sim(140);
      UI.tab = 'menu';
      UI.unfold();
    }
  ],
  'plume group': ['?loc=earth&sim=0&tour=0&drive=1&ui=0&shot=planet&sub=group', () => {}],
  'work mine': [
    '?loc=belt&sim=0&tour=0&ui=0&sub=scene&shot=stars',
    () => {
      for (const c of WORK.craft) c.wait = c.i * 3;
      __t.sim(75);
    }
  ],
  'work supply': [
    '?loc=yard&sim=0&tour=0&ui=0&sub=scene&shot=planet',
    () => {
      for (const c of WORK.craft) c.wait = c.i * 3;
      __t.sim(60);
    }
  ],
  'work tug': [
    '?loc=yard&sim=0&tour=0&ui=0&shot=planet',
    () => {
      for (const c of WORK.craft) c.wait = c.key === 'tug' ? c.j * 30 : 1e9;
      for (let i = 0; i < 6000 && !WORK.craft.some(c => c.load && c.leg); i++) step(0.05);
      __t.sim(9);
      const c = WORK.craft.find(c => c.load);
      CAM.subjects = () => [{ p: c.pos, R: 40, w: 1 }];
      CAM.forceSub = null;
      CAM.shot = null;
    }
  ],
  'work deck': [
    '?loc=earth&sim=0&tour=0&ui=0&shot=stars',
    () => {
      for (const c of WORK.craft) c.wait = 1e9;
      WORK.nextDock = 1e9;
      const g = FLEET.ships[0].S.group.position;
      CAM.subjects = () => [{ p: new V3(73, 14, 16).add(g), R: 70, w: 1 }];
      CAM.forceSub = null;
      CAM.shot = null;
    }
  ],
  'work dock': [
    '?loc=earth&sim=0&tour=0&ui=0&shot=planet',
    () => {
      for (const c of WORK.craft) c.wait = 1e9;
      WORK.nextDock = 0;
      step(0.05);
      const E = FLEET.ships.find(sh => sh.work && sh.work.dock);
      for (
        let i = 0;
        i < 20000 && !(E.work.m && E.work.m.lateral && E.work.stage === 'hold' && E.work.m.hold > 50);
        i++
      )
        step(0.05);
      __t.sim(5);
      const g = FLEET.ships[0].S.group.position;
      CAM.subjects = () => [{ p: new V3(70, 0, -40).add(g), R: 150, w: 1 }];
      CAM.forceSub = null;
      CAM.shot = null;
    }
  ],
  'work miner': [
    '?loc=belt&sim=0&tour=0&ui=0&cam=iso',
    () => {
      for (const c of WORK.craft) c.wait = c.key === 'drone' ? 200 + c.j * 5 : 1e9;
      WORK.nextDock = 1e9;
      const M = FLEET.ships.find(sh => sh.key === 'miner');
      for (let i = 0; i < 20000 && !(M.work && M.work.stage === 'hold'); i++) step(0.05);
      for (const c of WORK.craft) if (c.key === 'drone') c.wait = c.j * 4;
      for (let i = 0; i < 6000 && WORK.craft.filter(c => c.cut).length < 2; i++) step(0.05);
      __t.sim(4);
      const p = M.slot.clone().lerp(WORK.minerRock.p, 0.45);
      CAM.subjects = () => [{ p, R: 260, w: 1 }];
      CAM.forceSub = null;
      CAM.shot = null;
    }
  ],
  'work convoy': [
    '?loc=yard&sim=0&tour=0&ui=0&shot=planet&scene=convoy',
    () => {
      for (const c of WORK.craft) c.wait = 1e9;
      WORK.nextDock = 1e9;
      step(0.05);
      for (let i = 0; i < 30000 && !WORK.guests.every(c => c.hold > 1e8); i++) step(0.05);
      __t.sim(40);
      const a = WORK.guests[0].pos,
        b = WORK.guests[1].pos,
        p = a.clone().lerp(b, 0.5);
      CAM.subjects = () => [{ p, R: a.distanceTo(b) * 0.62, w: 1 }];
      CAM.forceSub = null;
      CAM.shot = null;
    }
  ],
  'work inspect': [
    '?loc=moon&sim=0&tour=0&ui=0&shot=planet&scene=inspect',
    () => {
      for (const c of WORK.craft) c.wait = c.key === 'shuttle' && !c.j ? 0 : 1e9;
      WORK.nextDock = 1e9;
      step(0.05);
      for (
        let i = 0;
        i < 20000 && !WORK.craft.some(c => c.out && !c.leg && c.pos.distanceTo(WORK.drifter.p) < 200);
        i++
      )
        step(0.05);
      __t.sim(5);
      const D = WORK.drifter;
      CAM.subjects = () => [{ p: D.p, R: D.R * 0.9, w: 1 }];
      CAM.forceSub = null;
      CAM.shot = null;
    }
  ],
  'work raid': [
    '?loc=belt&sim=0&tour=0&ui=0&shot=stars&scene=raid',
    () => {
      for (const c of WORK.craft) c.wait = 1e9;
      WORK.nextDock = 1e9;
      __t.sim(30);
      const m = WORK.guests[0];
      CAM.subjects = () => [{ p: m.pos, R: 200, w: 1 }];
      CAM.forceSub = null;
      CAM.shot = null;
    }
  ],
  'work berth': [
    '?loc=yard&sim=0&tour=0&ui=0&shot=planet',
    () => {
      for (const c of WORK.craft) c.wait = 1e9;
      WORK.nextDock = 1e9;
      WORK.flagDock = 0;
      step(0.05);
      const F = FLEET.ships[0];
      for (
        let i = 0;
        i < 30000 && !(F.work.m && F.work.m.lateral && F.work.stage === 'hold' && F.work.m.hold > 50);
        i++
      )
        step(0.05);
      __t.sim(5);
      const st = SETS.list[0],
        p = new V3(st.p.x + st.S.pier.x, st.p.y, (F.slot.z + st.p.z) / 2);
      CAM.subjects = () => [{ p, R: 330, w: 1 }];
      CAM.forceSub = null;
      CAM.shot = null;
    }
  ],
  'battle wide': [
    '?loc=den&sim=0&tour=0&ui=0&shot=stars&sub=scene',
    () => {
      for (const c of WORK.craft) c.wait = 1e9;
      WORK.nextDock = 1e9;
      __t.sim(70);
    }
  ],
  'battle group': [
    '?loc=den&sim=0&tour=0&ui=0&shot=stars&sub=group',
    () => {
      for (const c of WORK.craft) c.wait = 1e9;
      WORK.nextDock = 1e9;
      __t.sim(55);
    }
  ],
  'battle ship': [
    '?loc=den&sim=0&tour=0&ui=0&shot=stars&sub=destroyer',
    () => {
      for (const c of WORK.craft) c.wait = 1e9;
      WORK.nextDock = 1e9;
      __t.sim(48);
    }
  ],
  'battle iso': [
    '?loc=den&sim=0&tour=0&ui=0&cam=iso',
    () => {
      for (const c of WORK.craft) c.wait = 1e9;
      WORK.nextDock = 1e9;
      __t.sim(62);
    }
  ],
  'battle ambush': [
    '?loc=earth&sim=0&tour=0&ui=0&shot=stars&sub=group&scene=ambush&to=moon&pace=4',
    () => {
      for (let i = 0; i < 4000 && NAV.phase !== 'burn1'; i++) step(0.05);
      __t.sim(45);
    }
  ],
  'battle damage': [
    '?loc=earth&sim=1&shot=planet&sub=group',
    () => {
      SIM.S.hull = 45;
      for (const c of WORK.craft) c.wait = 1e9;
      WORK.nextDock = 1e9;
      __t.sim(8);
      const sh = FLEET.ships.find(s => s.dmg > 70);
      CAM.subjects = () => [{ p: sh.slot, R: sh.S.R, w: 1 }];
      CAM.forceSub = null;
      CAM.shot = null;
    }
  ],
  'battle damage vent': [
    '?loc=earth&sim=1&shot=stars&sub=group',
    () => {
      SIM.S.hull = 45;
      for (const c of WORK.craft) c.wait = 1e9;
      WORK.nextDock = 1e9;
      __t.sim(8);
      const sh = FLEET.ships.find(s => s.dmg > 70);
      CAM.subjects = () => [{ p: sh.slot, R: sh.S.R * 0.6, w: 1 }];
      CAM.forceSub = null;
      CAM.shot = null;
    }
  ], // (the vents' puffs against the stars: the user, 2026-12-18 — the rods read as a dashed line)
  'board flagship': [
    '?loc=earth&sim=0&tour=0&ui=0&sub=flagship',
    () => {
      CAM.force = 'board';
      CAM.shot = null;
      __t.sim(4);
    }
  ],
  'board flagship2': [
    '?loc=earth&sim=0&tour=0&ui=0&sub=flagship',
    () => {
      CAM.force = 'board';
      for (let i = 0; i < 3; i++) {
        CAM.shot = null;
        __t.sim(0.1);
      }
      __t.sim(4);
    }
  ],
  'board tanker': [
    '?loc=earth&sim=0&tour=0&ui=0&sub=tanker',
    () => {
      CAM.force = 'board';
      CAM.shot = null;
      __t.sim(4);
    }
  ],
  'board tanker2': [
    '?loc=earth&sim=0&tour=0&ui=0&sub=tanker',
    () => {
      CAM.force = 'board';
      CAM.shot = null;
      __t.sim(2);
      CAM.shot = null;
      __t.sim(2);
    }
  ],
  'board miner': [
    '?loc=earth&sim=0&tour=0&ui=0&sub=miner',
    () => {
      CAM.force = 'board';
      CAM.shot = null;
      __t.sim(4);
    }
  ],
  'board frigate': [
    '?loc=saturn&sim=0&tour=0&ui=0&sub=frigate&drive=1',
    () => {
      CAM.force = 'board';
      CAM.shot = null;
      __t.sim(4);
    }
  ],
  'board destroyer': [
    '?loc=earth&sim=0&tour=0&ui=0&sub=destroyer',
    () => {
      CAM.force = 'board';
      for (let i = 0; i < 2; i++) {
        CAM.shot = null;
        __t.sim(0.1);
      }
      __t.sim(4);
    }
  ],
  'group tab': [
    '?loc=yard&sim=1&shot=planet&sub=flagship',
    () => {
      const S = SIM.S;
      S.budget = 6200;
      S.rating = 14;
      S.ships[3].crew = 71;
      SIM.order('corvette');
      SIM.order('cruiser');
      S.orders[0].ready = 0;
      SIM.radio(
        'EARTH COMMAND',
        'Task Force 7, this is Earth. Nothing has been heard from you for 2 days. Report your state.'
      );
      UI.tab = 'group';
      for (const c of WORK.craft) c.wait = 1e9;
      __t.sim(2);
    }
  ],
  'group upgrade': [
    '?loc=yard&sim=1&shot=planet',
    () => {
      const S = SIM.S;
      S.budget = 6200;
      S.ships[1].up = { battery: 2, drive: 1 };
      S.ships[1].fit = ['missiles', 'pd', null];
      UI.tab = 'group';
      UI.sub = 'up';
      UI.pick = 1;
      for (const c of WORK.craft) c.wait = 1e9;
      WORK.nextDock = 1e9;
      WORK.flagDock = 1e9;
      UI.draw();
      __t.sim(4);
    }
  ],
  'group flagship': [
    '?loc=yard&sim=1&shot=planet',
    () => {
      const S = SIM.S;
      S.budget = 6200;
      S.mods.tanks = 1;
      S.mods.works = 0.4;
      S.ships[0].fit = ['pd', 'guns', 'missiles'];
      UI.tab = 'group';
      UI.sub = 'up';
      UI.pick = 0;
      for (const c of WORK.craft) c.wait = 1e9;
      WORK.nextDock = 1e9;
      WORK.flagDock = 1e9;
      UI.draw();
      __t.sim(4);
    }
  ],
  'group join': [
    '?loc=yard&sim=1&ui=0&shot=planet',
    () => {
      const S = SIM.S;
      for (const c of WORK.craft) c.wait = 1e9;
      WORK.nextDock = 1e9;
      WORK.flagDock = 1e9;
      __t.sim(1);
      S.ships.push(SIM.ship('frigate'));
      __t.sim(40);
    }
  ],
  'paint tab': [
    '?loc=earth&sim=1&shot=planet&sub=group',
    () => {
      const S = SIM.S;
      S.awards = { first: 1, ten: 1, base: 1, ambush: 1, rating: 1 };
      SIM.setPaint(null, 'scheme', 'navy');
      SIM.setPaint(null, 'camo', 'splinter');
      SIM.setPaint(null, 'stripe', 'red');
      UI.tab = 'group';
      UI.sub = 'paint';
      for (const c of WORK.craft) c.wait = 1e9;
      WORK.nextDock = 1e9;
      UI.draw();
      __t.sim(3);
    }
  ],
  'paint ship': [
    '?loc=earth&sim=1&shot=planet',
    () => {
      const S = SIM.S;
      S.awards = { first: 1, ten: 1, base: 1, ambush: 1, rating: 1, ore: 1 };
      SIM.setPaint(2, 'scheme', 'white');
      SIM.setPaint(2, 'camo', 'dazzle');
      UI.tab = 'group';
      UI.sub = 'paint';
      UI.pp = 2;
      for (const c of WORK.craft) c.wait = 1e9;
      WORK.nextDock = 1e9;
      CAM.force = 'stars';
      UI.draw();
      CAM.shot = null;
      __t.sim(4);
    }
  ],
  'paint rust': [
    '?loc=earth&sim=1&ui=0&shot=stars',
    () => {
      const S = SIM.S;
      for (const k in SIM.AWARDS) S.awards[k] = 1;
      SIM.setPaint(null, 'scheme', 'rust');
      SIM.setPaint(null, 'camo', 'blotch');
      SIM.setPaint(null, 'stripe', 'black');
      for (const c of WORK.craft) c.wait = 1e9;
      WORK.nextDock = 1e9;
      for (let i = 0; i < 80; i++) {
        const up = SPACE.orbit.up,
          s = SKY.sun.value;
        if (SPACE.seen > 0.95 && up[0] * s.x + up[1] * s.y + up[2] * s.z > 0.3) break;
        NAV.ms += 4e5;
        step(0.05);
      }
      CAM.force = 'planet';
      CAM.forceSub = null;
      CAM.hold = FLEET.ships[1];
      CAM.shot = null;
      __t.sim(3);
    }
  ],
  'paint navy': [
    '?loc=earth&sim=1&ui=0&shot=stars',
    () => {
      const S = SIM.S;
      for (const k in SIM.AWARDS) S.awards[k] = 1;
      SIM.setPaint(null, 'scheme', 'navy');
      SIM.setPaint(null, 'camo', 'splinter');
      SIM.setPaint(null, 'stripe', 'red');
      for (const c of WORK.craft) c.wait = 1e9;
      WORK.nextDock = 1e9;
      for (let i = 0; i < 80; i++) {
        const up = SPACE.orbit.up,
          s = SKY.sun.value;
        if (SPACE.seen > 0.95 && up[0] * s.x + up[1] * s.y + up[2] * s.z > 0.3) break;
        NAV.ms += 4e5;
        step(0.05);
      }
      CAM.force = 'planet';
      CAM.forceSub = null;
      CAM.hold = FLEET.ships[0];
      CAM.shot = null;
      __t.sim(3);
    }
  ],
  'paint dazzle': [
    '?loc=earth&sim=1&ui=0&shot=stars',
    () => {
      const S = SIM.S;
      for (const k in SIM.AWARDS) S.awards[k] = 1;
      SIM.setPaint(null, 'scheme', 'white');
      SIM.setPaint(null, 'camo', 'dazzle');
      SIM.setPaint(null, 'stripe', 'blue');
      for (const c of WORK.craft) c.wait = 1e9;
      WORK.nextDock = 1e9;
      for (let i = 0; i < 80; i++) {
        const up = SPACE.orbit.up,
          s = SKY.sun.value;
        if (SPACE.seen > 0.95 && up[0] * s.x + up[1] * s.y + up[2] * s.z > 0.3) break;
        NAV.ms += 4e5;
        step(0.05);
      }
      CAM.force = 'planet';
      CAM.forceSub = null;
      CAM.hold = FLEET.ships[2];
      CAM.shot = null;
      __t.sim(3);
    }
  ],
  'paint olive': [
    '?loc=earth&sim=1&ui=0&shot=stars',
    () => {
      const S = SIM.S;
      for (const k in SIM.AWARDS) S.awards[k] = 1;
      SIM.setPaint(null, 'scheme', 'olive');
      SIM.setPaint(null, 'camo', 'splinter');
      SIM.setPaint(null, 'stripe', 'yellow');
      for (const c of WORK.craft) c.wait = 1e9;
      WORK.nextDock = 1e9;
      for (let i = 0; i < 80; i++) {
        const up = SPACE.orbit.up,
          s = SKY.sun.value;
        if (SPACE.seen > 0.95 && up[0] * s.x + up[1] * s.y + up[2] * s.z > 0.3) break;
        NAV.ms += 4e5;
        step(0.05);
      }
      CAM.force = 'planet';
      CAM.forceSub = null;
      CAM.hold = FLEET.ships[4];
      CAM.shot = null;
      __t.sim(3);
    }
  ],
  'paint night': [
    '?loc=earth&sim=1&ui=0&shot=stars',
    () => {
      const S = SIM.S;
      for (const k in SIM.AWARDS) S.awards[k] = 1;
      SIM.setPaint(null, 'scheme', 'black');
      SIM.setPaint(null, 'camo', 'none');
      SIM.setPaint(null, 'stripe', 'red');
      for (const c of WORK.craft) c.wait = 1e9;
      WORK.nextDock = 1e9;
      for (let i = 0; i < 80; i++) {
        const up = SPACE.orbit.up,
          s = SKY.sun.value;
        if (SPACE.seen > 0.95 && up[0] * s.x + up[1] * s.y + up[2] * s.z > 0.3) break;
        NAV.ms += 4e5;
        step(0.05);
      }
      CAM.force = 'planet';
      CAM.forceSub = null;
      CAM.hold = FLEET.ships[1];
      CAM.shot = null;
      __t.sim(3);
    }
  ],
  'paint number': [
    '?loc=earth&sim=1&ui=0&shot=planet',
    () => {
      const S = SIM.S;
      S.awards = { first: 1, ten: 1, base: 1, ambush: 1, rating: 1 };
      for (const c of WORK.craft) c.wait = 1e9;
      WORK.nextDock = 1e9;
      __t.sim(2);
      const sh = FLEET.ships[1],
        sun = CAM.local(SPACE.dirTo('sun', new V3()), new V3()).applyQuaternion(sh.S.group.quaternion.clone().invert()),
        d = sh.decals.reduce((a, b) => (b.userData.at.n.dot(sun) > a.userData.at.n.dot(sun) ? b : a)),
        at = d.userData.at,
        w = d.geometry.boundingSphere || (d.geometry.computeBoundingSphere(), d.geometry.boundingSphere),
        cam = at.p
          .clone()
          .addScaledVector(at.n, w.radius * 2.1)
          .add(new V3(-w.radius * 0.3, w.radius * 0.35, 0)),
        dir = at.p.clone().sub(cam),
        B = CAM.basis([dir.x, dir.y, dir.z]);
      /* a camera fixed to her hull, square to the name (the name is laid on her plating: the user, 2026-12-17) */
      CAM.cue({
        make: () => ({
          kind: 'board',
          board: {
            sh,
            p: cam,
            q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(B[0], B[1], B[2])),
            pan: 0
          },
          sub: { p: sh.slot, R: sh.S.R, ship: sh },
          t: 0,
          dur: 60,
          fov: 40
        })
      });
      CAM.shot = null;
      __t.sim(2);
    }
  ],
  'paint miner': [
    '?loc=earth&sim=1&ui=0&shot=planet',
    () => {
      const S = SIM.S;
      S.awards = { first: 1, ten: 1, base: 1, ambush: 1, rating: 1 };
      for (const c of WORK.craft) c.wait = 1e9;
      WORK.nextDock = 1e9;
      __t.sim(2);
      const sh = FLEET.ships.find(s => s.key === 'miner'),
        sun = CAM.local(SPACE.dirTo('sun', new V3()), new V3()).applyQuaternion(sh.S.group.quaternion.clone().invert()),
        d = sh.decals.reduce((a, b) => (b.userData.at.n.dot(sun) > a.userData.at.n.dot(sun) ? b : a)),
        at = d.userData.at,
        w = d.geometry.boundingSphere || (d.geometry.computeBoundingSphere(), d.geometry.boundingSphere),
        cam = at.p
          .clone()
          .addScaledVector(at.n, w.radius * 2.1)
          .add(new V3(-w.radius * 0.3, w.radius * 0.35, 0)),
        dir = at.p.clone().sub(cam),
        B = CAM.basis([dir.x, dir.y, dir.z]);
      /* a camera fixed to her hull, square to the name (the name is laid on her plating: the user, 2026-12-17) */
      CAM.cue({
        make: () => ({
          kind: 'board',
          board: {
            sh,
            p: cam,
            q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(B[0], B[1], B[2])),
            pan: 0
          },
          sub: { p: sh.slot, R: sh.S.R, ship: sh },
          t: 0,
          dur: 60,
          fov: 40
        })
      });
      CAM.shot = null;
      __t.sim(2);
    }
  ],
  'group modules': [
    '?loc=earth&sim=1&ui=0&shot=planet',
    () => {
      const S = SIM.S;
      S.mods.tanks = 1;
      S.mods.works = 0.4;
      S.mods.quarters = 1;
      for (const c of WORK.craft) c.wait = 1e9;
      WORK.nextDock = 1e9;
      __t.sim(2);
      const g = FLEET.ships[0].S.group.position;
      CAM.subjects = () => [{ p: new V3(76, -26, 0).add(g), R: 75, w: 1 }];
      CAM.forceSub = null;
      CAM.shot = null;
    }
  ],
  'work drone': [
    '?loc=belt&sim=0&tour=0&ui=0&sub=scene&shot=stars',
    () => {
      for (const c of WORK.craft) c.wait = c.key === 'drone' ? 0 : 1e9;
      for (let i = 0; i < 4000 && !WORK.craft.some(c => c.cut); i++) step(0.05);
      __t.sim(6);
      const c = WORK.craft.find(c => c.cut);
      CAM.subjects = () => [{ p: c.pos.clone().lerp(c.spark.position, 0.5), R: 90, w: 1 }];
      CAM.forceSub = null;
      CAM.shot = null;
    }
  ],
  'game away': [
    '?loc=earth&sim=1&shot=planet&sub=group',
    () => {
      SIM.S.xo = true;
      SIM.summary = SIM.away(3.2 * 86400);
      UI.draw();
    }
  ]
};
for (const [name, [query, fn]] of Object.entries(GAME))
  test(name, async ({ wp }) => {
    await wp.boot({ query: query + '&shotlen=600&maps=full&map=1' });
    await wp.run(() => {
      CAM.force = 'planet';
      CAM.shot = null;
    });
    await wp.run(fn);
    await wp.sim(3);
    await wp.run(() => {
      UI.key = '';
      UI.draw();
      CHART.draw();
      __t.render();
    });
    fs.mkdirSync('test-results', { recursive: true });
    await wp.page.screenshot({ path: `test-results/${name.replace(/ /g, '-')}.png` });
  });

// Wallpaper Engine's thumbnail (project.json "preview"), animated (stage 9): a few seconds of the group as the cameras show it,
// two films → test-results/preview-<name>.gif (tools/gif.js, Pit Wall's writer); the one chosen is copied to preview.gif (under 1 MB for the Workshop)
const FILMS = {
  drill: '?loc=earth&sim=0&ui=0&map=0&shot=planet&sub=destroyer&scene=drill&demo=124',
  group: '?loc=earth&sim=0&ui=0&map=0&shot=planet&sub=group&scene=drill&demo=124',
  strike: '?loc=den&sim=0&ui=0&map=0&shot=stars&sub=destroyer'
};
for (const [name, query] of Object.entries(FILMS))
  test('preview gif ' + name, async ({ wp }) => {
    test.setTimeout(600000);
    const { gif } = require('./gif.js'),
      W = 320,
      N = 40,
      DT = 0.1;
    await wp.page.setViewportSize({ width: W, height: W });
    await wp.boot({ query: query + '&shotlen=600&maps=full' });
    await wp.run(() => {
      for (const c of WORK.craft) c.wait = 1e9;
      WORK.nextDock = 1e9;
      CAM.force = new URLSearchParams(location.search).get('shot'); // the group in the Sun's light over the day side, as the sheets have it
      for (let i = 0; i < 80; i++) {
        const up = SPACE.orbit.up,
          s = SKY.sun.value,
          day = up[0] * s.x + up[1] * s.y + up[2] * s.z;
        if (SPACE.body === 'sun' || (SPACE.seen > 0.95 && day > 0.3)) break;
        NAV.ms += 4e5;
        step(0.05);
      }
      CAM.shot = null;
    });
    await wp.sim(name === 'strike' ? 50 : 25);
    const frames = [];
    for (let k = 0; k < N; k++) {
      await wp.sim(DT);
      const b64 = await wp.run(W => {
        __t.render();
        const c = document.createElement('canvas');
        c.width = c.height = W;
        const x = c.getContext('2d');
        x.drawImage(renderer.domElement, 0, 0, W, W);
        const d = x.getImageData(0, 0, W, W).data;
        let s = '';
        for (let i = 0; i < d.length; i += 8192) s += String.fromCharCode.apply(null, d.subarray(i, i + 8192));
        return btoa(s);
      }, W);
      frames.push(new Uint8Array(Buffer.from(b64, 'base64')));
      if (k === N >> 1) await wp.shot(`test-results/preview-${name}.jpg`, 0.92);
    }
    const out = gif(frames, W, W, Math.round(DT * 100));
    fs.writeFileSync(`test-results/preview-${name}.gif`, out);
    console.log(`preview-${name}.gif`, out.length, 'bytes');
  });

/* **a closer film** (the user, 2026-12-21: the preview had little movement and what went on was hard to see — "the camera nearer a ship, more
   movement: a pass over the Earth, time sped up"): a camera of its own riding beside a ship (`rig`: in her group's frame, turning slowly round
   her), the time-lapse over the Earth (the orbit `K` times its pace: the ground and the clouds run below; the user: ×60 too quick, ×10).
   The flagship's is preview.gif (under 1 MB: 28 frames); a destroyer or a frigate was tried (over 1 MB at 40 frames), the burn away too (the Earth
   gone from the frame at once) */
const RIGS = {
  flyflag: {
    q: '?loc=earth&sim=0&ui=0&map=0&tour=0&marks=0',
    ship: 'flagship',
    n: 28,
    dt: 0.12,
    K: 10,
    d: 0.95,
    el: 16,
    az: 60,
    down: 0.16,
    turn: 1,
    fov: 44
  }
};
for (const [name, R] of Object.entries(RIGS))
  test('preview gif ' + name, async ({ wp }) => {
    test.setTimeout(600000);
    const { gif } = require('./gif.js'),
      W = 320,
      N = R.n || 40,
      DT = R.dt || 0.1;
    await wp.page.setViewportSize({ width: W, height: W });
    await wp.boot({ query: R.q + '&shotlen=600&maps=full' });
    await wp.run(R => {
      for (const c of WORK.craft) c.wait = 1e9;
      WORK.nextDock = 1e9;
      for (let i = 0; i < 80; i++) {
        const up = SPACE.orbit.up,
          s = SKY.sun.value,
          day = up[0] * s.x + up[1] * s.y + up[2] * s.z;
        if (SPACE.seen > 0.95 && day > 0.55) break;
        NAV.ms += 4e5;
        step(0.05);
      } // over the day side, the Sun well up
      const sh = FLEET.ships.find(s => s.key === R.ship) || FLEET.ships[0],
        L = sh.S.len,
        P = CAM.persp,
        c = new V3(),
        at = new V3(),
        q = new THREE.Quaternion(),
        sun = new V3();
      let a = 0,
        az0 = null;
      /* on her sunlit side, `az` degrees round from the Sun, `el` up, `d` of her length off; looking a little down: the ground runs below her */
      CAM.cine = dt => {
        a += dt * R.turn * 0.6 * DEG;
        if (az0 === null) {
          q.copy(LOCAL.quaternion).invert();
          sun.copy(SKY.sun.value).applyQuaternion(q);
          az0 = Math.atan2(sun.z, sun.x) + R.az * DEG;
        } // (taken once: the Sun runs round the sped-up orbit)
        const az = az0 + a,
          el = R.el * DEG,
          p = sh.S.group.position;
        c.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el))
          .multiplyScalar(R.d * L)
          .add(p)
          .applyQuaternion(LOCAL.quaternion);
        at.copy(p)
          .add(new V3(0, -R.down * L, 0))
          .applyQuaternion(LOCAL.quaternion);
        P.position.copy(c);
        P.up.set(0, 1, 0).applyQuaternion(LOCAL.quaternion);
        P.lookAt(at);
        P.fov = R.fov;
        P.near = 2;
        P.updateProjectionMatrix();
        CAM.focus.p.copy(sh.S.group.position).applyQuaternion(LOCAL.quaternion);
        CAM.focus.R = L * 1.2;
        CAM.fade = 1;
      };
      window.film = sec => {
        for (let t = 0; t < sec - 1e-6; t += 0.05) {
          if (R.K) NAV.ms += 0.05 * R.K * 1000;
          step(0.05);
        }
      };
      film(1);
    }, R);

    const frames = [];
    for (let k = 0; k < N; k++) {
      await wp.run(s => film(s), DT);
      const b64 = await wp.run(W => {
        __t.render();
        const c = document.createElement('canvas');
        c.width = c.height = W;
        const x = c.getContext('2d');
        x.drawImage(renderer.domElement, 0, 0, W, W);
        const d = x.getImageData(0, 0, W, W).data;
        let s = '';
        for (let i = 0; i < d.length; i += 8192) s += String.fromCharCode.apply(null, d.subarray(i, i + 8192));
        return btoa(s);
      }, W);
      frames.push(new Uint8Array(Buffer.from(b64, 'base64')));
      if (k === 0 || k === N >> 1 || k === N - 1) await wp.shot(`test-results/preview-${name}-${k}.jpg`, 0.92);
    }
    const out = gif(frames, W, W, Math.round(DT * 100));
    fs.writeFileSync(`test-results/preview-${name}.gif`, out);
    console.log(`preview-${name}.gif`, out.length, 'bytes');
  });

// the README's pictures (stage 9: -g readme → test-results/readme-*.jpg, copied to docs/screens/): the group in the light, the interface where it says something
const README = {
  '1-earth': [
    '?loc=earth&sim=1&shot=planet&sub=group',
    () => {
      SIM.accept(SIM.S.offers[0].id);
      UI.tab = 'missions';
    },
    true
  ],
  '2-flight': ['?loc=earth&sim=0&ui=0&drive=1&shot=planet&sub=group', () => {}],
  '3-strike': ['?loc=earth&sim=0&ui=0&shot=planet&sub=group&scene=battle', GAME['battle group'][1]],
  '4-mining': ['?loc=belt&sim=0&ui=0&shot=stars&sub=miner', GAME['work miner'][1]],
  '5-upgrade': [GAME['group upgrade'][0], GAME['group upgrade'][1], true],
  '6-paint': [GAME['paint olive'][0], GAME['paint olive'][1]],
  '7-saturn': ['?loc=saturn&ui=0&shot=planet', () => {}],
  '8-spaceport': [
    '?loc=spaceport&sim=0&ui=0&shot=planet&sub=set',
    () => {
      __t.sim(20);
      // (stage 31: Meridian Spaceport over the Earth — the camera by hand off its side, a little above it, the Earth below it)
      const it = SETS.list[0],
        at = it.p.clone(),
        sun = SKY.sun.value.clone().applyQuaternion(LOCAL.quaternion.clone().invert()),
        side = sun.clone().setY(0).normalize(),
        p = at
          .clone()
          .addScaledVector(side, it.R * 1.5)
          .add(new V3(0, it.R * 0.35, it.R * 0.3)),
        look = at.clone().add(new V3(0, -it.R * 0.45, 0));
      LOCAL.localToWorld(p);
      LOCAL.localToWorld(look);
      CAM.shot = { kind: 'planet', t: 0, dur: 1e9, sub: { p: new V3(), R: 10 } };
      CAM.update = () => {
        CAM.persp.position.copy(p);
        CAM.persp.fov = 55;
        CAM.persp.near = 1;
        CAM.persp.updateProjectionMatrix();
        CAM.persp.lookAt(look);
        CAM.persp.updateMatrixWorld();
        SPACE.cam.quaternion.copy(CAM.persp.quaternion);
        SPACE.cam.fov = 55;
        SPACE.cam.updateProjectionMatrix();
        CAM.focus.p.copy(it.p).applyQuaternion(LOCAL.quaternion);
        CAM.focus.R = it.R * 1.2;
      };
    }
  ]
};
for (const [name, [query, fn, ui]] of Object.entries(README))
  test('readme ' + name, async ({ wp }) => {
    await wp.boot({ query: query + '&shotlen=600&maps=full&map=1' });
    await wp.run(() => {
      CAM.force = new URLSearchParams(location.search).get('shot');
      for (let i = 0; i < 80; i++) {
        const up = SPACE.orbit.up,
          s = SKY.sun.value,
          day = up[0] * s.x + up[1] * s.y + up[2] * s.z;
        if (SPACE.body === 'sun' || (SPACE.seen > 0.95 && day > 0.3)) break;
        NAV.ms += 4e5;
        step(0.05);
      }
      CAM.shot = null;
    });
    await wp.run(fn);
    await wp.sim(3);
    await wp.run(() => {
      UI.key = '';
      UI.draw();
      CHART.draw();
      __t.render();
    });
    fs.mkdirSync('test-results', { recursive: true });
    if (ui) await wp.page.screenshot({ path: `test-results/readme-${name}.jpg`, quality: 86 });
    else await wp.shot(`test-results/readme-${name}.jpg`, 0.88);
  });

/* the app's icons from favicon.svg (stage 10, -g icons): 32 px for the tab as it is, 192 and 512 with square corners (an installed app's icon
   is cut to the platform's own shape; everything that matters lies inside the middle 80 %) */
test('icons', async ({ page }) => {
  const svg = fs.readFileSync('favicon.svg', 'utf8');
  fs.mkdirSync('icons', { recursive: true });
  for (const [n, square] of [
    [32, false],
    [192, true],
    [512, true]
  ]) {
    await page.setViewportSize({ width: n, height: n });
    const s = square ? svg.replace('rx="14"', 'rx="0"') : svg;
    await page.setContent(
      `<html><body style="margin:0;background:transparent"><img style="display:block;width:${n}px;height:${n}px" src="data:image/svg+xml;base64,${Buffer.from(s).toString('base64')}"></body></html>`
    );
    await page.waitForFunction(() => document.images[0].complete);
    await page.screenshot({
      path: `icons/icon-${n}.png`,
      omitBackground: true,
      clip: { x: 0, y: 0, width: n, height: n }
    });
  }
});

/* the interface (stage 11 and the review of the desktop's, -g "ui "): every tab on a desktop at two sizes, a telephone upright and sideways,
   the settings of a browser (?cfg) — the page itself photographed */
const UIS = {
  'ui desk time': [
    1920,
    1080,
    () => {
      CFG.timectl = true;
      SIM.setRate(100);
      UI.tab = 'menu';
      UI.unfold();
    }
  ],
  'ui desk save': [
    1920,
    1080,
    () => {
      UI.tab = 'menu';
      UI.open = { save: 1 };
      const o = JSON.parse(JSON.stringify(SIM.S));
      o.budget = 48250;
      o.rating = 37;
      SAVEIO.offer(SAVE.exportCode(o)); // (the question before an import: the user, 2026-12-20)
    }
  ],
  'ui desk rank': [
    1920,
    1080,
    () => {
      SIM.S.rating = 250;
      SIM.S.rk = SIM.rank(250);
      UI.tab = 'menu';
      UI.unfold();
    }
  ],
  'ui desk promoted': [
    1920,
    1080,
    () => {
      SIM.S.xo = false;
      SIM.S.rating = 35;
      document.getElementById('promo').style.transition = 'none';
      SIM.cite();
      UI.tick(0.1);
    }
  ],
  'ui phone promoted': [
    390,
    844,
    () => {
      SIM.S.xo = false;
      SIM.S.rating = 60;
      document.getElementById('promo').style.transition = 'none';
      SIM.cite();
      UI.tick(0.1);
    }
  ],
  'ui desk radio': [
    1920,
    1080,
    () => {
      const t = Date.now();
      SIM.clock = t - 26 * 3600e3;
      SIM.radio(
        'EARTH COMMAND',
        'Task Force 7, the request is granted: a frigate is laid down for you at the anchorage.'
      );
      SIM.clock = t - 3 * 3600e3;
      SIM.radio('ANCHORAGE YARD', 'Your frigate is ready. She is yours when you come for her.');
      SIM.clock = t - 40 * 60e3;
      SIM.radio('COVENANT OF THE LONG WATCH', 'You are inside our territory. Leave it.');
      SIM.clock = null;
      SIM.radio(
        'EARTH COMMAND',
        'By order of the command: Task Force 7 is now commanded by a captain. Congratulations.'
      );
    }
  ],
  'ui phone radio': [
    390,
    844,
    () => {
      SIM.radio('ANCHORAGE YARD', 'Your frigate is ready. She is yours when you come for her.');
      SIM.radio(
        'EARTH COMMAND',
        'By order of the command: Task Force 7 is now commanded by a captain. Congratulations.'
      );
      UI.tab = 'menu';
      UI.unfold();
    }
  ],
  'ui desk threat': [
    1920,
    1080,
    () => {
      const S = SIM.S;
      S.rating = 40;
      S.offers = [];
      const want = { 1: 'destroy', 2: 'defend', 3: 'intercept', 4: 'defend' };
      for (const t of [1, 2, 3, 4])
        for (let i = 0; i < 200; i++) {
          const m = SIM.offer(i % 2 === 0, null, want[t]);
          if (m && m.tier === t) {
            S.offers.push(m);
            break;
          }
        }
    }
  ],
  'ui desk standing': [
    1920,
    1080,
    () => {
      const S = SIM.S;
      S.rating = 40;
      S.standing = { consortium: -30, covenant: 18 };
      S.offers = [];
      for (const t of ['talks', 'hvwar', 'scout', 'escort'])
        for (let i = 0; i < 300; i++) {
          const m = SIM.offer(i % 2 === 0, null, t);
          if (m) {
            S.offers.push(m);
            break;
          }
        }
      UI.tab = 'missions';
    }
  ],
  'ui desk standing menu': [
    1920,
    1080,
    () => {
      SIM.S.standing = { consortium: -30, covenant: 18 };
      UI.tab = 'menu';
      UI.unfold();
    }
  ],
  /* the user, 2026-12-18: in a Covenant territory on its own mission the standing holds — the card says so */
  'ui desk standing held': [
    1920,
    1080,
    () => {
      const S = SIM.S,
        k = Object.keys(LOCATIONS).find(x => SIM.op(x) === 'watch' && !LOCATIONS[x].gen);
      jumpTo(k);
      S.loc = k;
      S.dest = null;
      S.standing = { consortium: -30, covenant: 6 };
      S.jobs = [{ id: 'h1', type: 'talks', to: k, need: 6, got: 1, base: 100, far: 0 }];
      UI.tab = 'menu';
      UI.unfold();
    }
  ],
  'ui phone standing': [
    390,
    844,
    () => {
      SIM.S.standing = { consortium: -30, covenant: 18 };
      UI.tab = 'menu';
      UI.unfold();
    }
  ],
  'ui desk missions': [
    1920,
    1080,
    () => {
      SIM.accept(SIM.S.offers[0].id);
    }
  ],
  'ui desk places': [
    1920,
    1080,
    () => {
      UI.tab = 'places';
    }
  ],
  'ui desk group': [
    1920,
    1080,
    () => {
      UI.tab = 'group';
      UI.sub = 'up';
      UI.pick = 1;
    }
  ],
  'ui desk menu': [
    1920,
    1080,
    () => {
      UI.tab = 'menu';
      UI.open = {};
    }
  ],
  'ui desk menu security': [
    1920,
    1080,
    () => {
      UI.tab = 'menu';
      UI.open = { security: 1 };
      Object.assign(SIM.S.sec, { belt: 18, outer: 12, jupiter: 34 });
    }
  ],
  'ui desk closed': [
    1920,
    1080,
    () => {
      UI.tab = null;
    }
  ],
  'ui small missions': [
    1280,
    720,
    () => {
      SIM.accept(SIM.S.offers[0].id);
    }
  ],
  'ui small paint': [
    1280,
    720,
    () => {
      UI.tab = 'group';
      UI.sub = 'paint';
      UI.pp = 'all';
    }
  ],
  'ui small menu': [
    1280,
    720,
    () => {
      UI.tab = 'menu';
      UI.unfold();
    }
  ],
  'ui phone closed': [390, 844, () => {}],
  'ui phone missions': [
    390,
    844,
    () => {
      UI.tab = 'missions';
    }
  ],
  'ui phone group': [
    390,
    844,
    () => {
      UI.tab = 'group';
      UI.sub = 'up';
      UI.pick = 2;
    }
  ],
  'ui phone menu': [
    390,
    844,
    () => {
      UI.tab = 'menu';
      UI.open = {};
    }
  ],
  'ui phone menu security': [
    390,
    844,
    () => {
      UI.tab = 'menu';
      UI.open = { security: 1 };
      Object.assign(SIM.S.sec, { belt: 18, outer: 12, jupiter: 34 });
    }
  ],
  'ui desk places outpost': [
    1920,
    1080,
    () => {
      const S = SIM.S;
      S.budget = 9000;
      S.ore = 200;
      for (const [k, body, mods] of [
        ['Lantern', 'moon', { trade: 1, tanks: 1 }],
        ['Waypoint', 'mars', { def: 1 }]
      ])
        S.places[k] = LOCATIONS[k] = {
          body,
          alt: 1800,
          inc: 12,
          name: k + ' Outpost, ' + BODIES[body].name,
          word: k,
          set: 'post',
          own: true,
          gen: true,
          born: S.ms,
          seed: 2,
          prog: 1,
          mods
        };
      UI.open = { 'p-build': 1, 'p-near': 0 };
      UI.tab = 'places';
    }
  ],
  'ui phone places outpost': [
    390,
    844,
    () => {
      const S = SIM.S;
      S.budget = 9000;
      S.ore = 200;
      const id = SIM.buildPost();
      jumpTo(id);
      S.loc = id;
      S.dest = S.trip = null;
      SIM.leaving = null;
      LOCATIONS[id].prog = 1;
      LOCATIONS[id].mods = { def: 1 };
      LOCATIONS[id].mk = { k: 'tanks', p: 0.4 };
      UI.tab = 'places';
    }
  ],
  'ui desk map': [
    1920,
    1080,
    () => {
      const S = SIM.S;
      S.places.Lantern = LOCATIONS.Lantern = {
        body: 'moon',
        alt: 1800,
        inc: 12,
        name: 'Lantern Outpost, Moon',
        word: 'Lantern',
        set: 'post',
        own: true,
        gen: true,
        born: S.ms,
        seed: 2,
        prog: 1,
        mods: {}
      };
      Object.assign(S.sec, { belt: 18, outer: 12, jupiter: 34, saturn: 52 });
      if (S.offers[0]) SIM.accept(S.offers[0].id);
      MAP.open();
    }
  ],
  /* the taskbar's room (the user, 2026-12-19): a dark strip where Windows' taskbar would lie, the interface and the map above it */
  'ui desk taskbar': [
    1920,
    1080,
    () => {
      window.wallpaperPropertyListener.applyUserProperties({ taskbar: { value: 48 } });
      const b = document.createElement('div');
      b.style.cssText = 'position:fixed;left:0;right:0;bottom:0;height:48px;background:rgba(32,32,36,.92);z-index:99';
      document.body.appendChild(b);
      UI.tab = 'missions';
    }
  ],
  'ui desk map taskbar': [
    1920,
    1080,
    () => {
      window.wallpaperPropertyListener.applyUserProperties({ taskbar: { value: 48 } });
      const b = document.createElement('div');
      b.style.cssText = 'position:fixed;left:0;right:0;bottom:0;height:48px;background:rgba(32,32,36,.92);z-index:99';
      document.body.appendChild(b);
      MAP.open();
    }
  ],
  'ui desk map mars': [
    1920,
    1080,
    () => {
      MAP.open('mars');
      MAP.sel = { body: 'mars' };
    }
  ],
  'ui desk map zoom': [
    1920,
    1080,
    () => {
      SIM.orbitAt('triton');
      SIM.orbitAt('neptune');
      MAP.open();
      MAP.draw();
      const h = MAP.hits.find(o => o.body === 'neptune'),
        r = MAP.cv.getBoundingClientRect();
      MAP.zoomAt(r.left + h.x, r.top + h.y, 9);
    } // (the user, 2026-12-17: the marks grow with the zoom)
  ],
  /* a large screen (the user, 2026-12-22: the families' places hard to hit — the map's look before and after) */
  'ui big map jupiter': [2560, 1440, () => MAP.open('jupiter')],
  'ui big map saturn': [2560, 1440, () => MAP.open('saturn')],
  'ui big map earth': [2560, 1440, () => MAP.open('earth')],
  'ui big map edges': [
    2560,
    1440,
    () => {
      CFG.we = true;
      MAP.open('jupiter');
      MAP.zoomAt(MAP.cv.getBoundingClientRect().left + MAP.bx, MAP.bx ? MAP.by : 700, 2);
      MAP.hov = { x: 18, y: 760 };
      MAP.draw();
    }
  ],
  'ui big map edges taskbar': [
    2560,
    1440,
    () => {
      window.wallpaperPropertyListener.applyUserProperties({ taskbar: { value: 48 } });
      const b = document.createElement('div');
      b.style.cssText = 'position:fixed;left:0;right:0;bottom:0;height:48px;background:rgba(32,32,36,.92);z-index:99';
      document.body.appendChild(b);
      CFG.we = true;
      MAP.open('jupiter');
      const c = MAP.cv.getBoundingClientRect();
      MAP.zoomAt(c.left + MAP.bx, c.top + MAP.by, 2);
      MAP.hov = { x: MAP.W / 2, y: MAP.H - 12 };
      MAP.draw();
    }
  ],
  'ui laptop map uranus': [
    1600,
    900,
    () => {
      MAP.open();
      MAP.sel = { body: 'uranus' };
    }
  ],
  'ui phone map': [
    390,
    844,
    () => {
      Object.assign(SIM.S.sec, { belt: 18, outer: 12 });
      MAP.open();
      MAP.sel = { body: 'uranus' };
    }
  ],
  'ui phone away': [
    390,
    844,
    () => {
      SIM.summary = SIM.away(3.2 * 86400);
    }
  ],
  'ui flat places': [
    844,
    390,
    () => {
      UI.tab = 'places';
    }
  ],
  'ui phone settings': [
    390,
    844,
    () => {
      document.getElementById('cfg').classList.add('open');
    },
    '&cfg=1'
  ],
  'ui desk settings': [
    1920,
    1080,
    () => {
      document.getElementById('cfg').classList.add('open');
    },
    '&cfg=1'
  ]
};
for (const [name, [w, h, fn, extra]] of Object.entries(UIS))
  test(name, async ({ wp }) => {
    await wp.page.setViewportSize({ width: w, height: h });
    await wp.boot({
      query: '?loc=earth&sim=1&shot=planet&sub=group&shotlen=600&maps=full&map=1' + (extra || ''),
      we: !extra
    });
    await wp.run(() => {
      CAM.force = 'planet';
      for (let i = 0; i < 80; i++) {
        const up = SPACE.orbit.up,
          s = SKY.sun.value,
          day = up[0] * s.x + up[1] * s.y + up[2] * s.z;
        if (SPACE.seen > 0.95 && day > 0.3) break;
        NAV.ms += 4e5;
        step(0.05);
      }
      CAM.shot = null;
    });
    await wp.run(fn);
    await wp.sim(3);
    await wp.run(() => {
      UI.key = '';
      UI.draw();
      CHART.draw();
      __t.render();
    });
    await wp.page.waitForTimeout(350);
    fs.mkdirSync('test-results', { recursive: true });
    await wp.page.screenshot({ path: `test-results/${name.replace(/ /g, '-')}.png` });
  });

/* the splash on a telephone (the user, 2026-12-16: it stood crooked) and on a desktop: -g splash */
for (const [name, w, h] of [
  ['splash phone', 390, 844],
  ['splash desk', 1280, 720]
])
  test(name, async ({ wp }) => {
    await wp.page.setViewportSize({ width: w, height: h });
    await wp.boot({ query: '?loc=earth', splash: true });
    await wp.page.waitForTimeout(3500);
    fs.mkdirSync('test-results', { recursive: true });
    await wp.page.screenshot({ path: `test-results/${name.replace(/ /g, '-')}.png` });
  });

/* a fight as the director now shows it (the user, 2026-12-16; -g "fight "): the plot in place of the chart, markers, tracers, a gun camera */
const FIGHT = {
  'base end chain': [
    '?loc=den&sim=0&tour=0&ui=0&map=1&shot=stars&sub=scene',
    () => {
      BATTLE.over = BATTLE.END;
      for (let i = 0; i < 20 * 6; i++) step(0.05);
    }
  ],
  'base end flash': [
    '?loc=den&sim=0&tour=0&ui=0&map=1&shot=stars&sub=scene',
    () => {
      BATTLE.over = BATTLE.END;
      for (let i = 0; i < 20 * 8.1; i++) step(0.05);
    }
  ],
  'base end fire': [
    '?loc=den&sim=0&tour=0&ui=0&map=1&shot=stars&sub=scene',
    () => {
      BATTLE.over = BATTLE.END;
      for (let i = 0; i < 20 * 9.2; i++) step(0.05);
    }
  ],
  'base end blast': [
    '?loc=den&sim=0&tour=0&ui=0&map=1&shot=stars&sub=scene',
    () => {
      BATTLE.over = BATTLE.END;
      for (let i = 0; i < 20 * 8.4; i++) step(0.05);
    }
  ],
  'base end shards': [
    '?loc=den&sim=0&tour=0&ui=0&map=1&shot=stars&sub=scene',
    () => {
      BATTLE.over = BATTLE.END;
      for (let i = 0; i < 20 * 30; i++) step(0.05);
    }
  ],
  'fight wide': ['?loc=den&sim=0&tour=0&ui=0&map=1&shot=stars&sub=group', () => {}],
  'fight foe': [
    '?loc=den&sim=0&tour=0&ui=0&map=1',
    () => {
      CAM.force = 'foe';
      CAM.shot = null;
      __t.sim(3);
    }
  ],
  'fight gun': [
    '?loc=den&sim=0&tour=0&ui=0&map=1',
    () => {
      CAM.force = 'gun';
      CAM.shot = null;
      __t.sim(1.5);
    }
  ],
  'fight raid': ['?loc=belt&sim=0&tour=0&ui=0&map=1&scene=raid&shot=stars&sub=group', () => {}],
  /* the user, 2026-12-16: a battleship's great guns as they fire; an enemy blown apart */
  'fight turret': [
    '?loc=earth&sim=0&tour=0&ui=0&map=1&scene=battle&group=flagship,battleship,destroyer,frigate',
    () => {
      for (let i = 0; i < 120; i++) {
        NAV.ms += 4e5;
        step(0.05);
        const up = SPACE.orbit.up,
          s = SKY.sun.value;
        if (SPACE.seen > 0.95 && up[0] * s.x + up[1] * s.y + up[2] * s.z > 0.5) break;
      } // (in sunlight, over the day side)
      CAM.force = 'turret';
      for (let i = 0; i < 20 * 60 && !(CAM.shot && CAM.shot.turret); i++) {
        if (!(CAM.shot && CAM.shot.turret)) CAM.shot = null;
        step(0.05);
      }
      for (let i = 0; i < 20 * 3; i++) step(0.05);
      for (let i = 0; i < 200 && !BATTLE.flashes.some(f => f.s.visible && f.t > 0.06 && f.size >= 28); i++) step(0.02);
    }
  ],
  /* stage 26: an exercise with another task force on simulated rounds; a destroyer's guns (a quarter of a battleship's flash) */
  'fight exercise': [
    '?loc=earth&sim=0&tour=0&ui=0&map=1&scene=exercise',
    () => {
      for (let i = 0; i < 20 * 40; i++) step(0.05);
      const c = WORK.guests.find(g => g.role === 'exercise' && !g.gone);
      CAM.cue({ kind: 'foe', over: true, ship: FLEET.ships[1] });
      CAM.shot = null;
      for (let i = 0; i < 20 * 3; i++) step(0.05);
    }
  ],
  'fight destroyer guns': [
    '?loc=earth&sim=0&tour=0&ui=0&map=1&scene=battle&group=flagship,destroyer',
    () => {
      CAM.force = 'gun';
      for (let i = 0; i < 20 * 60 && !(CAM.shot && CAM.shot.gun); i++) {
        if (!(CAM.shot && CAM.shot.gun)) CAM.shot = null;
        step(0.05);
      }
      CAM.shot.dur = 1e9;
      for (let i = 0; i < 300 && !BATTLE.fires.some(f => f.t > 0.12); i++) step(0.02);
    }
  ],
  'mission recorder': [
    '?loc=jupiter&sim=0&tour=0&ui=0&map=1&scene=recorder',
    () => {
      for (const c of WORK.craft) c.wait = c.key === 'shuttle' ? 2 : 1e9;
      for (let i = 0; i < 20 * 200 && !WORK.craft.some(c => c.atD); i++) step(0.05);
      const c = WORK.craft.find(c => c.atD) || WORK.craft.find(c => c.key === 'shuttle');
      CAM.cue({ kind: 'foe', over: true, ship: c });
      CAM.shot = null;
      for (let i = 0; i < 20 * 2; i++) step(0.05);
    }
  ],
  /* the great guns' recoil and their reload (the user, 2026-12-17): just after a shot, the barrels thrown back; at the loading angle */
  'fight turret recoil': [
    '?loc=earth&sim=0&tour=0&ui=0&map=1&scene=battle&group=flagship,battleship,destroyer,frigate',
    () => {
      for (let i = 0; i < 120; i++) {
        NAV.ms += 4e5;
        step(0.05);
        const up = SPACE.orbit.up,
          s = SKY.sun.value;
        if (SPACE.seen > 0.95 && up[0] * s.x + up[1] * s.y + up[2] * s.z > 0.5) break;
      } // (in sunlight, over the day side)
      CAM.force = 'turret';
      for (let i = 0; i < 20 * 60 && !(CAM.shot && CAM.shot.turret); i++) {
        if (!(CAM.shot && CAM.shot.turret)) CAM.shot = null;
        step(0.05);
      }
      CAM.shot.dur = 1e9; // (held: the frame wanted may come after the shot would have ended)
      const b = CAM.shot.board,
        near = b.sh.S.turrets
          .filter(t => t.mount.size === 'L')
          .reduce((x, t) => {
            const d = new V3().setFromMatrixPosition(t.mount.m).distanceTo(b.p);
            return !x || d < x[1] ? [t, d] : x;
          }, null)[0];
      for (let i = 0; i < 20 * 40; i++) {
        step(0.02);
        const f = near.ft / 1;
        if (near.ft < 3 && f > 0.07 && f < 0.13) break;
      }
    }
  ],
  'fight turret reload': [
    '?loc=earth&sim=0&tour=0&ui=0&map=1&scene=battle&group=flagship,battleship,destroyer,frigate',
    () => {
      for (let i = 0; i < 120; i++) {
        NAV.ms += 4e5;
        step(0.05);
        const up = SPACE.orbit.up,
          s = SKY.sun.value;
        if (SPACE.seen > 0.95 && up[0] * s.x + up[1] * s.y + up[2] * s.z > 0.5) break;
      } // (in sunlight, over the day side)
      CAM.force = 'turret';
      for (let i = 0; i < 20 * 60 && !(CAM.shot && CAM.shot.turret); i++) {
        if (!(CAM.shot && CAM.shot.turret)) CAM.shot = null;
        step(0.05);
      }
      CAM.shot.dur = 1e9; // (held: the frame wanted may come after the shot would have ended)
      const b = CAM.shot.board,
        near = b.sh.S.turrets
          .filter(t => t.mount.size === 'L')
          .reduce((x, t) => {
            const d = new V3().setFromMatrixPosition(t.mount.m).distanceTo(b.p);
            return !x || d < x[1] ? [t, d] : x;
          }, null)[0];
      for (let i = 0; i < 20 * 40; i++) {
        step(0.02);
        const f = near.ft / near.cyc;
        if (near.ft < 3 && f > 0.52 && f < 0.62) break;
      }
    }
  ],
  /* plan item 19, part one: what a heavier tier brings — a captured warship close, the raiders' flagship, the whole of it */
  'fight tier3 ship': [
    '?loc=den&sim=0&tour=0&ui=0&map=1&tier=3',
    () => {
      const h = WORK.guests.find(c => c.heavy && !c.dead && c.key !== 'hulk') || WORK.guests.find(c => c.heavy);
      CAM.cue({ kind: 'stars', ship: h });
      CAM.shot = null;
      __t.sim(4);
    }
  ],
  'fight tier4 flag': [
    '?loc=den&sim=0&tour=0&ui=0&map=1&tier=4',
    () => {
      const h = WORK.guests.find(c => c.key === 'rflag' && !c.dead) || WORK.guests.find(c => c.heavy);
      CAM.cue({ kind: 'stars', ship: h });
      CAM.shot = null;
      __t.sim(4);
    }
  ],
  'fight tier4 wide': ['?loc=den&sim=0&tour=0&ui=0&map=1&tier=4&shot=stars&sub=scene', () => {}],
  'fight salvo': [
    '?loc=den&sim=0&tour=0&ui=0&map=1',
    () => {
      for (let i = 0; i < 20 * 120 && !(CAM.shot && CAM.shot.vls && CAM.shot.t > 1.8); i++) step(0.05);
    }
  ],
  'fight chase': [
    '?loc=den&sim=0&tour=0&ui=0&map=1',
    () => {
      for (let i = 0; i < 20 * 160 && !(CAM.shot && CAM.shot.chase && CAM.shot.t > 1.6 && !CAM.shot.gone); i++)
        step(0.05);
    }
  ],
  'fight boom': [
    '?loc=den&sim=0&tour=0&ui=0&map=1',
    () => {
      CAM.force = 'foe';
      CAM.shot = null;
      __t.sim(3);
      const it = SETS.list[0],
        p = it.p.clone().addScaledVector(it.p.clone().normalize(), -it.R * 1.05);
      BATTLE.boom(p, 150, BATTLE.COL.ours);
      for (let i = 0; i < 3; i++) step(0.05);
    }
  ],
  // a hit on one of ours, near (the user, 2026-12-17: hits were balls): a shell's and a missile's, on the destroyer's near side
  'fight boom shell': ['?loc=earth&sim=0&tour=0&ui=0&map=1&sub=destroyer&shot=planet', () => hitOn(45)],
  'fight boom missile': ['?loc=earth&sim=0&tour=0&ui=0&map=1&sub=destroyer&shot=planet', () => hitOn(150)],
  'fight flight': [
    '?loc=earth&sim=0&tour=0&ui=0&map=1&scene=ambush&to=moon&pace=4&shot=stars&sub=group',
    () => {
      for (let i = 0; i < 4000 && NAV.phase !== 'burn1'; i++) step(0.05);
      __t.sim(30);
    }
  ]
};
/* stage 16, part one: the new missions (the scene alone) */
const MISSIONS = {
  'mission tow': [
    '?loc=earth&sim=0&tour=0&ui=0&map=1&scene=tow&shot=stars&sub=group',
    () => {
      __t.sim(170);
      CAM.shot = null;
      __t.sim(3);
    }
  ],
  'mission deflect': [
    '?loc=belt&sim=0&tour=0&ui=0&map=1&scene=deflect&shot=stars&sub=set',
    () => {
      __t.sim(140);
      CAM.shot = null;
      __t.sim(3);
    }
  ],
  'mission intercept': [
    '?sim=1&ui=0&map=1&shot=stars',
    () => {
      SIM.S.fuel = 100;
      for (const c of WORK.craft) c.wait = 1e9;
      SIM.go('moon');
      for (let i = 0; i < 6000 && NAV.phase !== 'burn1'; i++) step(0.05);
      SIM.interceptT = 60;
      __t.sim(25);
      CAM.force = 'foe';
      CAM.shot = null;
      __t.sim(3);
    }
  ],
  'mission escort': [
    '?loc=yard&sim=0&tour=0&ui=0&map=1&scene=escort&shot=stars&sub=group',
    () => {
      WORK.flagDock = 1e9;
      __t.sim(75);
      NAV.go('moon');
      for (let i = 0; i < 20 * 400 && NAV.phase !== 'burn1'; i++) step(0.05);
      __t.sim(12);
      CAM.shot = null;
      __t.sim(3);
    }
  ],
  'iso marks fight': [
    '?loc=den&cam=iso&scene=covally&sim=0&tour=0&ui=0&map=0',
    () => {
      __t.sim(40);
      for (let i = 0; i < 120 && BATTLE.foes().length < 2; i++) __t.sim(1); // (when the skiffs are out)
      MARKS.update();
    }
  ], // (markers in the isometric view: the enemy red, ours blue, an ally green — the user, 2026-12-18)
  'iso marks off': [
    '?loc=den&cam=iso&scene=covally&sim=0&tour=0&ui=0&map=0&marksown=0&marksally=0',
    () => {
      __t.sim(70);
      MARKS.update();
    }
  ],
  'mission evac': [
    '?loc=yard&sim=0&tour=0&ui=0&map=1&scene=evac&sub=set',
    () => {
      __t.sim(90);
    }
  ],
  'place kasei': [
    '?loc=kasei&sim=0&tour=0&ui=0&map=1&sub=set',
    () => {
      __t.sim(60);
    }
  ],
  'place asgard': [
    '?loc=asgard&sim=0&tour=0&ui=0&map=1&sub=set',
    () => {
      __t.sim(60);
    }
  ],
  'mission evac habitat': [
    '?loc=moon&sim=0&tour=0&ui=0&map=1&scene=evac&sub=set',
    () => {
      LOCATIONS.zzHab = { body: 'moon', alt: 900, inc: 20, name: 'Research station 30, Moon', set: 'habitat', gen: 1 };
      jumpTo('zzHab');
      __t.sim(90);
    }
  ],
  'mission defend': [
    '?loc=yard&sim=0&tour=0&ui=0&map=1&scene=defend',
    () => {
      __t.sim(40);
      CAM.force = 'foe';
      CAM.shot = null;
      __t.sim(4);
    }
  ],
  'mission sweep': [
    '?loc=yard&sim=0&tour=0&ui=0&map=1&scene=sweep&sub=group&shot=stars',
    () => {
      __t.sim(30);
    }
  ],
  'mission board': [
    '?loc=yard&sim=0&tour=0&ui=0&map=1&scene=board',
    () => {
      const lies = () => WORK.guests.find(c => c.role === 'insp' && !c.leg && c.hold > 1e8 && !c.stops.length);
      for (
        let i = 0;
        i < 20 * 400 &&
        !(
          lies() && WORK.craft.some(c => c.key === 'shuttle' && c.out && c.pos.distanceTo(lies().pos) < lies().S.R + 60)
        );
        i++
      )
        step(0.05);
      const c = lies();
      if (c) {
        CAM.forceSub = c.key;
        CAM.shot = null;
        __t.sim(3);
      }
    }
  ],
  'mission lane': [
    '?loc=earth&sim=0&tour=0&ui=0&map=1&scene=lane',
    () => {
      const lies = () => WORK.guests.find(c => c.role === 'insp' && !c.leg && c.hold > 1e8 && !c.stops.length);
      for (let i = 0; i < 20 * 400 && !lies(); i++) step(0.05);
      __t.sim(20);
      const c = lies();
      if (c) {
        CAM.forceSub = c.key;
        CAM.shot = null;
        __t.sim(3);
      }
    }
  ],
  'mission guard': [
    '?loc=belt&sim=0&tour=0&ui=0&map=1&scene=raid&shot=stars&sub=group',
    () => {
      BATTLE.force = 'battle';
      __t.sim(40);
    }
  ],
  'mission rescue': [
    '?loc=earth&sim=0&tour=0&ui=0&map=1&scene=rescue',
    () => {
      __t.sim(60);
      CAM.forceSub = 'drifter';
      CAM.shot = null;
      __t.sim(4);
    }
  ]
};
for (const [name, [query, fn]] of Object.entries(MISSIONS))
  test(name, async ({ wp }) => {
    await wp.boot({ query: query + '&shotlen=600&maps=full' });
    await wp.run(() => {
      WORK.nextDock = 1e9;
    });
    await wp.run(fn);
    await wp.sim(0.3);
    await wp.run(() => {
      CHART.draw();
      MARKS.update();
      __t.render();
    });
    fs.mkdirSync('test-results', { recursive: true });
    await wp.page.screenshot({ path: `test-results/${name.replace(/ /g, '-')}.png` });
  });
/* tracers far off at 1440p (the user, 2026-12-21: on a flight with music, the camera behind the ships, the tracers very fat): an ambush under the burn seen from astern, the middle cut out */
test('fight tracers far', async ({ wp }) => {
  await wp.page.setViewportSize({ width: 2560, height: 1440 });
  await wp.boot({
    query: '?loc=earth&sim=0&tour=0&ui=0&map=0&marks=0&scene=ambush&to=moon&pace=4&shot=ahead&shotlen=600&maps=far'
  });
  await wp.run(() => {
    for (let i = 0; i < 4000 && NAV.phase !== 'burn1'; i++) step(0.05);
    __t.sim(30);
    /* a camera of our own, astern of the flagship, a long lens (the director's choice is by chance) */
    CAM.update = () => {};
    const F = FLEET.ships[0].S.group,
      m = F.matrixWorld,
      o = new V3().setFromMatrixPosition(m),
      bow = new V3(1, 0, 0).transformDirection(m),
      up = new V3(0, 1, 0).transformDirection(m),
      P = CAM.persp,
      at = BATTLE.shots.length
        ? LOCAL.localToWorld(
            BATTLE.shots.reduce((a, t) => a.add(t.p), new V3()).multiplyScalar(1 / BATTLE.shots.length)
          )
        : o.clone().addScaledVector(bow, 600),
      cam = o.clone().addScaledVector(bow, -1600).addScaledVector(up, 260);
    if (P.parent) {
      P.parent.worldToLocal(cam);
      P.parent.worldToLocal(at);
    }
    P.position.copy(cam);
    P.up.copy(up);
    P.lookAt(at);
    P.fov = 20;
    P.updateProjectionMatrix();
    P.updateMatrixWorld(true);
    CAM.view = P;
    for (let i = 0; i < 6; i++) step(0.05);
  });
  await wp.sim(0.3);
  const px = await wp.run(() => {
    __t.render();
    const c = LOCAL.worldToLocal(CAM.persp.getWorldPosition(new V3())),
      k = (2 * Math.tan((CAM.persp.fov * DEG) / 2)) / (innerHeight * renderer.getPixelRatio()),
      w = BATTLE.shots
        .filter(s => !s.frag)
        .map(s => {
          const d = s.p.distanceTo(c);
          return [Math.round(d), +(s.w / (d * k)).toFixed(2), +((d * 0.0012) / (d * k)).toFixed(2)];
        });
    return { fov: CAM.persp.fov, n: w.length, kind: CAM.shot && CAM.shot.kind, w: w.slice(0, 10) };
  });
  console.log('tracers', JSON.stringify(px));
  fs.mkdirSync('test-results', { recursive: true });
  await wp.page.screenshot({
    path: 'test-results/fight-tracers-far.png',
    clip: { x: 640, y: 360, width: 1280, height: 720 }
  });
});
for (const [name, [query, fn]] of Object.entries(FIGHT))
  test(name, async ({ wp }) => {
    await wp.boot({ query: query + '&shotlen=600&maps=full' });
    await wp.run(() => {
      window.hitOn = size => {
        __t.sim(3);
        const sh = FLEET.ships.find(s => s.key === 'destroyer'),
          p = LOCAL.worldToLocal(sh.S.group.getWorldPosition(new V3())),
          c = LOCAL.worldToLocal(CAM.persp.getWorldPosition(new V3()));
        p.addScaledVector(c.sub(p).normalize(), sh.S.R * 0.3);
        BATTLE.boom(p, size, BATTLE.COL.theirs, size > 100 ? 8 : 5);
        for (let i = 0; i < 3; i++) step(0.05);
      };
    });
    await wp.run(() => {
      for (const c of WORK.craft) c.wait = 1e9;
      WORK.nextDock = 1e9;
      __t.sim(50);
    });
    await wp.run(fn);
    await wp.sim(name === 'fight boom' || name.startsWith('fight turret') ? 0 : 0.3);
    await wp.run(() => {
      CHART.draw();
      MARKS.update();
      __t.render();
    });
    fs.mkdirSync('test-results', { recursive: true });
    await wp.page.screenshot({ path: `test-results/${name.replace(/ /g, '-')}.png` });
  });

/* the status line of every mission, as the player reads it on station and under way (the user, 2026-12-17: ON STATION said nothing) — -g "status lines" */
test('ui status lines', async ({ wp }) => {
  await wp.page.setViewportSize({ width: 1400, height: 1000 });
  await wp.boot({ query: '?loc=earth&sim=1&tour=0&shot=stars&maps=full' });
  await wp.sim(2);
  await wp.run(() => {
    const S = SIM.S,
      box = document.createElement('div');
    box.style.cssText =
      'position:fixed;left:0;top:0;width:1400px;display:grid;grid-template-columns:repeat(3,440px);gap:8px;padding:10px;background:#02060a;z-index:99';
    box.style.font = getComputedStyle(document.getElementById('job')).font;
    document.body.appendChild(box);
    const add = label => {
      UI.key = '';
      UI.draw();
      const j = document.getElementById('job').cloneNode(true);
      j.style.cssText = 'position:static;width:auto;margin:0';
      const t = document.createElement('small');
      t.textContent = label;
      t.style.cssText = 'display:block;color:#7a95a8;font-size:11px;margin-bottom:2px';
      const w = document.createElement('div');
      w.append(t, j);
      box.appendChild(w);
    };
    const mk = (type, o) =>
      Object.assign({ id: 900 + Math.random(), type, to: S.loc, need: 6, got: 2.4, base: 100, far: 0 }, o);
    const set = (type, o) => {
      S.jobs = [mk(type, o)];
    };
    for (const t of ['patrol', 'survey', 'drill', 'inspect', 'convoy', 'guard', 'blockade', 'watch', 'deflect']) {
      set(t);
      add(t);
    }
    set('defend', { need: 5, got: 2 });
    add('defend');
    set('sweep', { need: 30, got: 12 });
    add('sweep');
    set('deliver', { need: 120, got: 40 });
    S.ore = 80;
    add('deliver');
    set('board');
    add('board, nothing near');
    set('rescue', { dl: NAV.ms + 3 * 3600e3, met: false, need: 2, got: 0 });
    add('rescue, not yet there');
    set('rescue', { dl: NAV.ms + 3 * 3600e3, met: true, need: 2, got: 0.5 });
    add('rescue, there');
    set('evac', { need: 3, got: 1 });
    add('evac');
    set('escort', { leg: 0, got: 0.2, dest: 'moon' });
    add('escort, forming up');
    set('ferry', { leg: 0, got: 0.4, dest: 'moon' });
    add('ferry, boarding');
    set('ferry', { leg: 1, got: 0.3 });
    add('ferry, ashore');
    set('tow', { leg: 0, got: 0.5, dest: 'moon' });
    add('tow, taken');
    S.jobs = [];
    add('nothing held');
    /* under way, with the haulers, a tow, an interception */
    S.jobs = [mk('escort', { leg: 1, got: 0, to: 'moon' })];
    S.dest = 'moon';
    add('under way, escort');
    S.jobs = [mk('tow', { leg: 1, got: 0, to: 'moon' })];
    add('under way, tow');
    S.jobs = [];
    SIM.interceptT = 60;
    add('under way, interception');
    S.dest = null;
    SIM.interceptT = 0;
    UI.draw = () => {};
  });
  await wp.page.waitForTimeout(300);
  fs.mkdirSync('test-results', { recursive: true });
  await wp.page.screenshot({ path: 'test-results/ui-status-lines.png' });
});

/* the director cued to a mission's moment (the pass over the missions, the user, 2026-12-17) — -g "cue " */
const CUES = {
  'cue rescue': ['?loc=earth&sim=0&tour=0&ui=0&map=1&scene=rescue', 'atW'],
  'cue board': ['?loc=earth&sim=0&tour=0&ui=0&map=1&scene=lane', 'atB'],
  'cue runner': ['?loc=earth&sim=0&tour=0&ui=0&map=1&scene=lane', 'rogue'],
  'cue deflect': ['?loc=belt&sim=0&tour=0&ui=0&map=1&scene=deflect', 'rock']
};
for (const [name, [query, what]] of Object.entries(CUES))
  test(name, async ({ wp }) => {
    test.setTimeout(8 * 60 * 1000);
    await wp.boot({ query: query + '&shotlen=600&maps=full' });
    const r = await wp.run(what => {
      WORK.nextDock = 1e9;
      const hit = () => {
        const s = CAM.shot && CAM.shot.sub && CAM.shot.sub.ship;
        return (
          s &&
          (what === 'rock'
            ? s === WORK.defRock && WORK.defShown && WORK.craft.some(c => c.push)
            : what === 'rogue'
              ? !!s.rogue
              : s[what]) &&
          CAM.shot.t > 3
        );
      };
      let i = 0;
      for (; i < 20 * 900 && !hit(); i++) {
        if (what === 'rogue' && !WORK.guests.some(c => c.rogue)) WORK.contraNext = 'run';
        step(0.05);
      }
      return { found: hit(), sec: i / 20 };
    }, what);
    console.log(name, JSON.stringify(r));
    await wp.run(() => {
      CHART.draw();
      MARKS.update();
      __t.render();
    });
    fs.mkdirSync('test-results', { recursive: true });
    await wp.page.screenshot({ path: `test-results/${name.replace(/ /g, '-')}.png` });
  });

/* a little life for the missions with nothing of their own (the pass over the missions, 2026-12-17) — -g "life " */
const LIFE = {
  'life patrol': [
    '?loc=earth&sim=0&tour=0&ui=0&map=1&scene=patrol',
    () => FLEET.ships.some(s => s.work && s.work.stage === 'hold')
  ],
  'life survey': [
    '?loc=moon&sim=0&tour=0&ui=0&map=1&scene=survey',
    () => WORK.craft.filter(c => c.out && !c.leg && c.key === 'drone').length >= 2
  ],
  'life watch': [
    '?loc=hold&sim=0&tour=0&ui=0&map=1&scene=watch',
    () => WORK.guests.some(c => c.role === 'shadow' && !c.leg && c.hold > 1e8)
  ]
};
for (const [name, [query, ready]] of Object.entries(LIFE))
  test(name, async ({ wp }) => {
    test.setTimeout(8 * 60 * 1000);
    await wp.boot({ query: query + '&shotlen=600&maps=full' });
    const r = await wp.run(
      ([name, src]) => {
        WORK.nextDock = 1e9;
        WORK.flagDock = 1e9;
        const ok = eval(src);
        let i = 0;
        for (; i < 20 * 600 && !ok(); i++) step(0.05);
        __t.sim(4);
        /* the subject: what the mission shows */
        const sub =
          name === 'life patrol' ? FLEET.ships.find(s => s.work).key : name === 'life watch' ? 'guardship' : 'group';
        if (name !== 'life survey') {
          CAM.cue({ ship: CAM.subjects().find(k => k.ship && k.ship.key === sub).ship, dur: 60 });
        } else CAM.cue({ ship: WORK.craft.find(c => c.atS && c.out && !c.leg), kind: 'planet', dur: 60 });
        __t.sim(4);
        return { ok: ok(), sec: i / 20, say: WORK.say(name.split(' ')[1]) };
      },
      [name, ready.toString()]
    );
    console.log(name, JSON.stringify(r));
    await wp.run(() => {
      CHART.draw();
      MARKS.update();
      __t.render();
    });
    fs.mkdirSync('test-results', { recursive: true });
    await wp.page.screenshot({ path: `test-results/${name.replace(/ /g, '-')}.png` });
  });

/* a drill to the music, said so on the plot and the status line (the user, 2026-12-17) — -g "drill said" */
test('drill said', async ({ wp }) => {
  await wp.boot({ query: '?loc=earth&sim=1&demo=124&map=1&shot=planet&sub=group&shotlen=600&maps=full' });
  const r = await wp.run(() => {
    SIM.S.jobs = [];
    for (const c of WORK.craft) c.wait = 1e9;
    WORK.nextDock = 1e9;
    __t.sim(25);
    UI.key = '';
    UI.draw();
    CHART.draw();
    MARKS.update();
    __t.render();
    return { kind: BATTLE.kind, on: BATTLE.on, job: document.getElementById('job').textContent };
  });
  console.log('drill', JSON.stringify(r));
  fs.mkdirSync('test-results', { recursive: true });
  await wp.page.screenshot({ path: 'test-results/drill-said.png' });
});

/* the command's tanker called: her way in on the plot, the group held till she casts off (the user, 2026-12-15) — -g "tanker plot" */
test('tanker plot', async ({ wp }) => {
  await wp.boot({ query: '?loc=neptune&sim=1&map=1&sub=group&shotlen=600&maps=far' });
  fs.mkdirSync('test-results', { recursive: true });
  await wp.run(() => {
    const S = SIM.S;
    S.jobs = [];
    S.loc = 'neptune';
    step(0.05);
    S.fuel = 1;
    S.rating = 3;
    SIM.callTanker();
    UI.tab = 'places';
  });
  for (const [t, name] of [
    [60, 'in'],
    [130, 'along'],
    [80, 'off']
  ]) {
    await wp.run(t => {
      for (let i = 0; i < t * 20; i++) step(0.05);
      UI.key = '';
      UI.draw();
      CHART.draw();
      __t.render();
    }, t);
    await wp.page.screenshot({ path: `test-results/tanker-plot-${name}.png` });
  }
});

/* the drill's targets: two at once now and then, and a target drone on her drive across the field (the user, 2026-12-17) — -g "drill drone" */
test('drill drone', async ({ wp }) => {
  await wp.boot({
    query: '?loc=earth&sim=0&tour=0&ui=0&map=1&scene=drill&demo=124&shot=stars&sub=group&shotlen=600&maps=full'
  });
  const r = await wp.run(() => {
    for (const c of WORK.craft) c.wait = 1e9;
    WORK.nextDock = 1e9;
    let i = 0,
      two = 0;
    const run = () => BATTLE.targets.find(t => t.run);
    for (; i < 20 * 120 && !(run() && run().p.length() < FLEET.R + 1800); i++) {
      step(0.05);
      two = Math.max(two, BATTLE.targets.filter(t => !t.run).length);
    }
    const t = run();
    if (t) {
      CAM.subjects = () => [{ p: t.p, R: 45, w: 1 }];
      CAM.forceSub = null;
      CAM.force = null;
      CAM.shot = null;
      __t.sim(2);
    }
    CHART.draw();
    MARKS.update();
    __t.render();
    return { sec: i / 20, run: !!t, two };
  });
  console.log('drill drone', JSON.stringify(r));
  fs.mkdirSync('test-results', { recursive: true });
  await wp.page.screenshot({ path: 'test-results/drill-drone.png' });
});

/* a drill's hulk for the great guns (the user: the targets went too quickly for a destroyer to turn) — -g "drill hulk": the hulk under fire,
   over the destroyer's shoulder at her, and her breaking up */
test('drill hulk', async ({ wp }) => {
  test.setTimeout(6 * 60 * 1000);
  await wp.boot({ query: '?loc=earth&sim=0&tour=0&ui=0&map=1&scene=drill&shot=stars&sub=group&shotlen=600&maps=full' });
  fs.mkdirSync('test-results', { recursive: true });
  const frame = async (file, how) => {
    const r = await wp.run(how => {
      const H = BATTLE.hulk,
        D = FLEET.ships.find(s => s.key === 'destroyer');
      CAM.forceSub = null;
      CAM.force = null;
      CAM.shot = null;
      CAM.want = null;
      CAM.subjects0 = CAM.subjects0 || CAM.subjects;
      if (how === 'over') {
        CAM.subjects = CAM.subjects0; // (the destroyer among them)
        CAM.cue({ ship: D, kind: 'foe', over: true, dur: 600 });
      } else {
        const p = H ? H.p.clone() : new V3();
        CAM.subjects = () => [{ p, R: how === 'end' ? 260 : 150, w: 1 }];
      }
      __t.sim(1.4);
      CHART.draw();
      MARKS.update();
      __t.render();
      return { hulk: !!BATTLE.hulk, under: H && Math.round(H.under), hp: H && Math.round(H.hp), aim: D && D.err };
    }, how);
    console.log('drill hulk', file, JSON.stringify(r));
    await wp.page.screenshot({ path: 'test-results/' + file });
  };
  await wp.run(() => {
    CAM.boards = false; // (no on-board shot: it would not be of the hulk)
    for (const c of WORK.craft) c.wait = 1e9;
    WORK.nextDock = 1e9;
    for (let i = 0; i < 20 * 120 && !(BATTLE.hulk && BATTLE.hulk.under > 60); i++) step(0.05);
  });
  await frame('drill-hulk.png', 'near');
  await frame('drill-hulk-over.png', 'over');
  const e = await wp.run(() => {
    const H = BATTLE.hulk,
      p = H.p.clone();
    CAM.shot = null;
    CAM.want = null;
    CAM.subjects = () => [{ p, R: 170, w: 1 }];
    CAM.boards = false;
    CAM.force = 'stars';
    __t.sim(1.4);
    H.under = H.hp;
    let i = 0;
    for (; i < 40 && BATTLE.hulk === H; i++) step(0.05);
    for (let k = 0; k < 2; k++) step(0.05);
    MARKS.update();
    __t.render();
    const cam = LOCAL.worldToLocal(CAM.persp.getWorldPosition(new V3()));
    return {
      gone: BATTLE.hulk !== H,
      wreck: BATTLE.wreck && BATTLE.wreck.length,
      d: Math.round(cam.distanceTo(p)),
      kind: CAM.shot.kind,
      R: CAM.shot.sub.R
    };
  });
  console.log('drill hulk end', JSON.stringify(e));
  await wp.page.screenshot({ path: 'test-results/drill-hulk-end.png' });
});

/* plan item 17: a boat's plume bending as she turns under her drive, and one cut at the flagship's hull as she comes in — -g "plume " */
for (const [name, want] of [
  ['plume turn', 'turn'],
  ['plume cut', 'cut']
])
  test(name, async ({ wp }) => {
    test.setTimeout(6 * 60 * 1000);
    await wp.boot({ query: '?loc=belt&sim=0&tour=0&ui=0&map=0&shot=stars&shotlen=600&maps=full' });
    const r = await wp.run(want => {
      const ok = c =>
        c.out &&
        c.drive &&
        (want === 'turn'
          ? c.S.U.spin.value.length() > 0.02
          : c.S.U.cut.value > 3 && c.S.U.cut.value < 25 && c.pos.distanceTo(WORK.flag.slot) < 400);
      let c = null,
        i = 0;
      for (; i < 20 * 400 && !c; i++) {
        step(0.05);
        c = WORK.craft.find(ok);
      }
      if (c) {
        const p = c.pos;
        CAM.subjects = () => [{ p, R: want === 'cut' ? 70 : 30, w: 1 }];
        CAM.forceSub = null;
        CAM.force = 'stars';
        CAM.F = 0.01; // (no fade: the moment is short)
        CAM.shot = null;
        step(0.05);
        step(0.05);
        __t.render();
      }
      return {
        found: !!c,
        sec: i / 20,
        key: c && c.key,
        spin: c && c.S.U.spin.value.length(),
        cut: c && c.S.U.cut.value
      };
    }, want);
    console.log(name, JSON.stringify(r));
    fs.mkdirSync('test-results', { recursive: true });
    await wp.page.screenshot({ path: `test-results/${name.replace(/ /g, '-')}.png` });
  });

/* plan item 17, the shape: a corvette's plume as she turns at 0.15 rad/s (seen from above; the turn set by hand) — -g "plume shape" */
test('plume shape', async ({ wp }) => {
  await wp.boot({ page: 'showroom.html', query: '?s=corvette&drive=1&el=82&az=90&d=7&look=-230,0,0&fill=1&t=5' });
  await wp.run(() => {
    const L = Math.max(...ship.plumes.map(p => p.children[0].geometry.parameters.height)),
      tick = ship.tick;
    ship.tick = (dt, st) => {
      tick(dt, st);
      ship.U.spin.value.set(0, (0.15 * 2.2) / L, 0);
    };
  });
  await wp.sim(0.5);
  fs.mkdirSync('test-results', { recursive: true });
  await wp.shot('test-results/plume-shape.jpg');
});

/* a plume that meets a rock (the user, 2026-12-17: it bent along the surface instead of spreading) — -g "plume rock" */
test('plume rock', async ({ wp }) => {
  test.setTimeout(6 * 60 * 1000);
  await wp.boot({ query: '?loc=belt&sim=0&tour=0&ui=0&map=0&shot=stars&shotlen=600&maps=full' });
  const r = await wp.run(() => {
    const L = WORK.rocks(),
      d = new THREE.Vector3(),
      o = new THREE.Vector3(),
      v = new THREE.Vector3(),
      hit = c => {
        if (!c.out || !c.drive || !L) return null;
        o.copy(c.S.plumes[0].position).applyQuaternion(c.S.group.quaternion).add(c.S.group.position);
        d.set(-1, 0, 0).applyQuaternion(c.S.group.quaternion);
        for (const it of L) {
          const R = (it.s.x + it.s.y + it.s.z) / 3,
            t = d.dot(v.subVectors(it.p, o)),
            m2 = v.addScaledVector(d, -t).lengthSq();
          if (m2 > R * R * 0.6) continue;
          const s = t - Math.sqrt(R * R - m2);
          if (s > 4 && s < 45) return { it, s };
        }
        return null;
      };
    let c = null,
      h = null,
      i = 0;
    for (; i < 20 * 900 && !c; i++) {
      step(0.05);
      for (const k of WORK.craft)
        if ((h = hit(k))) {
          c = k;
          break;
        }
    }
    if (c) {
      const p = o.clone().addScaledVector(d, h.s * 0.7);
      CAM.subjects = () => [{ p, R: 35, w: 1 }];
      CAM.forceSub = null;
      CAM.force = 'stars';
      CAM.F = 0.01;
      CAM.shot = null;
      step(0.05);
      step(0.05);
      __t.render();
    }
    window.__pr = c && { c, d, o };
    return { found: !!c, sec: i / 20, key: c && c.key, s: h && h.s, spin: c && c.S.U.spin.value.length() };
  });
  console.log('plume rock', JSON.stringify(r));
  fs.mkdirSync('test-results', { recursive: true });
  await wp.page.screenshot({ path: 'test-results/plume-rock.png' });
  /* and on: she comes to her stop and turns to the rock as her drive dies */
  for (let k = 1; k <= 12; k++) {
    const q = await wp.run(() => {
      for (let i = 0; i < 10; i++) step(0.05);
      __t.render();
      const c = window.__pr && window.__pr.c;
      return (
        c && {
          drive: +c.S.drive.toFixed(2),
          lit: c.drive,
          spin: +c.S.U.spin.value.length().toFixed(4),
          cut: c.S.U.cut.value
        }
      );
    });
    console.log('plume rock', k, JSON.stringify(q));
    await wp.page.screenshot({ path: `test-results/plume-rock-${k}.png` });
  }
});

/* the economy measured (the user, 2026-12-15: before and after a change of the grant for the distance) — -g economy: four games with the XO
   at the helm for seven days of the game at Realistic and at Brisk (per day: missions, the grant for the work and for the distance, the
   command's grant, what was spent, the budget's net), and the offers from the start, near and far */
test('economy', async ({ wp }) => {
  test.setTimeout(15 * 60 * 1000);
  await wp.boot({ query: '?sim=1' });
  const r = await wp.run(() => {
    const res = {};
    for (const rate of [1, 10]) {
      const runs = [];
      for (let run = 0; run < 4; run++) {
        SIM.init(null);
        jumpTo(SIM.S.loc);
        const S = SIM.S;
        S.xo = true;
        SIM.setRate(rate);
        const acc = { base: 0, far: 0, n: 0, spend: 0, grant: 0 };
        const fin = SIM.finish.bind(SIM);
        SIM.finish = m => {
          const p = SIM.pay(m);
          acc.base += m.base;
          acc.far += p - m.base;
          acc.n++;
          fin(m);
        };
        let b = S.budget;
        const b0 = S.budget;
        Object.defineProperty(S, 'budget', {
          configurable: true,
          enumerable: true,
          get: () => b,
          set: v => {
            if (v < b) acc.spend += b - v;
            b = v;
          }
        });
        for (let d = 0; d < 7; d++) {
          SIM.away(86400);
          acc.grant += SIM.grant() * 24;
        }
        SIM.finish = fin;
        delete S.budget;
        S.budget = b;
        runs.push({
          n: acc.n,
          base: Math.round(acc.base),
          far: Math.round(acc.far),
          grant: acc.grant,
          spend: Math.round(acc.spend),
          end: Math.round(b - b0)
        });
      }
      const sum = k => runs.reduce((a, x) => a + x[k], 0) / runs.length / 7;
      res[rate] = {
        perDay: {
          missions: +sum('n').toFixed(1),
          base: Math.round(sum('base')),
          far: Math.round(sum('far')),
          grant: Math.round(sum('grant')),
          spend: Math.round(sum('spend')),
          net: Math.round(sum('end'))
        },
        runs
      };
    }
    /* the offers themselves, from the start: the grant for the work and for the distance, near and far; as paid at each TIME (k = 1 / rate) */
    SIM.init(null);
    jumpTo(SIM.S.loc);
    for (const local of [true, false]) {
      const o = [];
      for (let i = 0; i < 400 && o.length < 200; i++) {
        const m = SIM.offer(local, Date.now());
        if (m) o.push(m);
      }
      const av = f => Math.round(o.reduce((a, m) => a + f(m), 0) / o.length);
      res[local ? 'near' : 'far'] = {
        n: o.length,
        base: av(m => m.base),
        far: av(m => m.far),
        farBrisk: av(m => Math.round(m.far / 10)),
        share: Math.round((100 * av(m => m.far)) / av(m => m.base + m.far)) + '%',
        zero: Math.round((100 * o.filter(m => m.far === 0).length) / o.length) + '%'
      };
    }
    return res;
  });
  console.log('econ', JSON.stringify(r));
});

/* plan item 19, part two: a raiders' stronghold fought — the whole of it under fire, a platform blown up, the station breaking up — -g "fort " */
test('fort fight', async ({ wp }) => {
  await wp.boot({ query: '?sim=1&ui=0&map=1&shot=stars&sub=scene&shotlen=600&maps=full' });
  const shot = async (name, fn) => {
    await wp.run(fn);
    await wp.run(() => {
      CHART.draw();
      MARKS.update();
      __t.render();
    });
    await wp.page.screenshot({ path: `test-results/${name}.png` });
  };
  fs.mkdirSync('test-results', { recursive: true });
  await wp.run(() => {
    const S = SIM.S;
    S.rating = 40;
    const k = SIM.spawn('fort', false) || SIM.spawn('fort', true);
    LOCATIONS[k].tier = LOCATIONS[k].plats = 3;
    jumpTo(k);
    S.loc = k;
    window._fk = k;
    for (const c of WORK.craft) c.wait = 1e9;
    WORK.nextDock = 1e9;
    __t.sim(30);
  });
  await shot('fort-wide', () => {
    CAM.cue({ kind: 'stars', wide: true });
    CAM.shot = null;
    __t.sim(3);
  });
  await shot('fort-platform', () => {
    const L = LOCATIONS[window._fk];
    L.hp = 100 - 40 / L.plats - 1;
    __t.sim(0.6);
  });
  await shot('fort-break', () => {
    LOCATIONS[window._fk].hp = 0;
    __t.sim(14);
  });
  await shot('fort-pieces', () => {
    __t.sim(20);
  });
});

/* plan item 19, part three: the factions at war — the Covenant's settlement (guardships, a monitor, its citadel), the Consortium's works
   (cutters, wardens) — -g "faction " */
for (const [name, f, loc, tier] of [
  ['faction covenant', 'covenant', 'hold', 4],
  ['faction consortium', 'consortium', 'works', 3]
])
  test(name, async ({ wp }) => {
    await wp.boot({ query: `?sim=1&ui=0&map=1&shot=stars&sub=scene&shotlen=600&maps=full&loc=${loc}&tier=${tier}` });
    await wp.run(
      ([f, loc]) => {
        const S = SIM.S;
        S.rating = 40;
        S.jobs = [];
        S.standing = { consortium: 0, covenant: 0 };
        jumpTo(loc);
        S.loc = loc;
        S.standing[f] = -40;
        for (const c of WORK.craft) c.wait = 1e9;
        WORK.nextDock = 1e9;
        __t.sim(40);
        const h = WORK.guests.find(c => c.heavy && !c.dead);
        CAM.cue(h ? { kind: 'stars', ship: h } : { kind: 'stars', wide: true });
        CAM.shot = null;
        __t.sim(4);
        CHART.draw();
        MARKS.update();
        __t.render();
      },
      [f, loc]
    );
    fs.mkdirSync('test-results', { recursive: true });
    await wp.page.screenshot({ path: `test-results/${name.replace(/ /g, '-')}.png` });
  });

/* a hauler caught with contraband, in her owner's paint (the user, 2026-12-16) — -g "contraband owner" */
for (const who of ['covenant', 'consortium'])
  test(`contraband owner ${who}`, async ({ wp }) => {
    test.setTimeout(8 * 60 * 1000);
    await wp.boot({ query: '?loc=earth&sim=0&tour=0&ui=0&map=0&scene=lane&shotlen=600&maps=full' });
    await wp.run(who => {
      WORK.nextDock = 1e9;
      const hit = () => {
        const s = CAM.shot && CAM.shot.sub && CAM.shot.sub.ship;
        return s && !!s.rogue && CAM.shot.t > 3;
      };
      for (let i = 0; i < 20 * 900 && !hit(); i++) {
        if (!WORK.guests.some(c => c.rogue)) {
          WORK.contraNext = 'run';
          WORK.contraWho = who;
        }
        step(0.05);
      }
      __t.render();
    }, who);
    fs.mkdirSync('test-results', { recursive: true });
    await wp.page.screenshot({ path: `test-results/contraband-owner-${who}.png` });
  });

/* an enemy blown apart (the user, 2026-12-16): the camera put by hand off her, the pieces flying — -g "fight apart" */
test('fight apart', async ({ wp }) => {
  await wp.boot({ query: '?loc=den&sim=0&tour=0&ui=0&map=0&tier=3&shotlen=600&maps=full' });
  await wp.run(() => {
    for (const c of WORK.craft) c.wait = 1e9;
    WORK.nextDock = 1e9;
    __t.sim(50);
    const c = BATTLE.foes().find(f => f.heavy) || BATTLE.foes()[0];
    BATTLE.down(c);
    __t.sim(3.5);
    const at = c.pos.clone(),
      p = at
        .clone()
        .add(
          new V3()
            .copy(at)
            .negate()
            .normalize()
            .multiplyScalar(c.S.R * 3.2)
        )
        .add(new V3(0, c.S.R * 0.8, 0));
    LOCAL.localToWorld(p);
    LOCAL.localToWorld(at);
    CAM.persp.position.copy(p);
    CAM.persp.lookAt(at);
    CAM.persp.updateMatrixWorld();
    __t.render();
  });
  fs.mkdirSync('test-results', { recursive: true });
  await wp.page.screenshot({ path: 'test-results/fight-apart.png' });
});

/* a short hop out in the belt (the user, 2026-12-16: on the whole system's chart it was a dot and its two names one smudge) — -g "chart hop" */
test('chart hop', async ({ wp }) => {
  test.setTimeout(6 * 60 * 1000);
  await wp.boot({ query: '?sim=1&pace=0.3&loc=belt&ui=0&map=1&shotlen=600&maps=full' });
  await wp.run(() => {
    const S = SIM.S;
    jumpTo('belt');
    S.loc = 'belt';
    const k = SIM.spawn('rocks', true);
    for (const c of WORK.craft) c.wait = 1e9;
    WORK.nextDock = 1e9;
    SIM.go(k);
    for (let i = 0; i < 20 * 600 && !(NAV.phase === 'burn1' && NAV.tp > 8); i++) step(0.05);
    CHART.draw();
    __t.render();
  });
  fs.mkdirSync('test-results', { recursive: true });
  await wp.page.screenshot({ path: 'test-results/chart-hop.png', clip: { x: 0, y: 360, width: 460, height: 360 } });
});

/* the map's button on the route map in Wallpaper Engine (the user, 2026-12-19), at rest and under the pointer, on a trip — -g "chart button" */
test('chart button', async ({ wp }) => {
  test.setTimeout(6 * 60 * 1000);
  await wp.boot({ query: '?sim=1&pace=0.3&loc=belt&ui=0&map=1&shotlen=600&maps=full' });
  fs.mkdirSync('test-results', { recursive: true });
  const shot = async n => {
    const r = await wp.run(() => {
      const c = document.getElementById('chart').getBoundingClientRect();
      return [c.left, c.top, c.width, c.height];
    });
    await wp.page.screenshot({
      path: `test-results/chart-button-${n}.png`,
      clip: { x: r[0] - 6, y: r[1] - 6, width: r[2] + 12, height: r[3] + 12 }
    });
  };
  await wp.run(() => {
    const k = SIM.spawn('rocks', true);
    SIM.go(k);
    for (let i = 0; i < 20 * 600 && !(NAV.phase === 'burn1' && NAV.tp > 8); i++) step(0.05);
    CHART.draw();
    __t.render();
  });
  await shot('rest');
  await wp.run(() => {
    CHART.hov = true;
    CHART.draw();
  });
  await shot('hover');
});
/* a flight in a planet's family on the system map (the user, 2026-12-18: from the Earth to the Moon there was no line), zoomed: the arrows
   that move it (Wallpaper Engine's way) — -g "map family trip" */
test('map family trip', async ({ wp }) => {
  test.setTimeout(6 * 60 * 1000);
  await wp.page.setViewportSize({ width: 1920, height: 1080 });
  await wp.boot({ query: '?sim=1&pace=0.3&loc=earth&map=1&maps=far' });
  await wp.run(() => {
    const S = SIM.S;
    jumpTo('earth');
    S.loc = 'earth';
    for (const c of WORK.craft) c.wait = 1e9;
    WORK.nextDock = 1e9;
    SIM.go('port');
    for (let i = 0; i < 20 * 600 && !(NAV.phase === 'burn1' && NAV.tp > 8); i++) step(0.05);
    CFG.we = true; // (the arrows are Wallpaper Engine's)
    MAP.open('earth');
    MAP.draw();
    const r = MAP.cv.getBoundingClientRect();
    MAP.zoomAt(r.left + MAP.bx, r.top + MAP.by, 1.6);
    MAP.el.querySelector('[data-pan="l"]').click();
    MAP.draw();
    __t.render();
  });
  fs.mkdirSync('test-results', { recursive: true });
  await wp.page.screenshot({ path: 'test-results/map-family-trip.png' });
});

/* zoomed on the Earth with the group coming in from the Moon (the user, 2026-12-18: the line stopped short of the place it was bound for) —
   -g "map family zoom" */
test('map family zoom', async ({ wp }) => {
  test.setTimeout(6 * 60 * 1000);
  await wp.page.setViewportSize({ width: 1920, height: 1080 });
  await wp.boot({ query: '?sim=1&pace=0.3&loc=port&map=1&maps=far' });
  await wp.run(() => {
    const S = SIM.S;
    jumpTo('port');
    S.loc = 'port';
    for (const c of WORK.craft) c.wait = 1e9;
    WORK.nextDock = 1e9;
    const k = SIM.spawn('orbit', true, false, false, 'earth') || 'earth'; // (a found orbit, with a mark of its own: the user's case)
    S.jobs = [{ id: 'z1', type: 'patrol', to: k, need: 4, got: 0, base: 100, far: 0 }]; // (a mission there: its mark, ringed)
    SIM.go(k);
    for (let i = 0; i < 20 * 900 && !(NAV.phase === 'burn2' && NAV.x > NAV.trip.d * 0.97); i++) step(0.05);
    MAP.open('earth');
    MAP.draw();
    const h = MAP.hits.find(o => o.body === 'earth'),
      r = MAP.cv.getBoundingClientRect();
    MAP.zoomAt(r.left + h.x, r.top + h.y, 3);
    MAP.draw();
    __t.render();
  });
  fs.mkdirSync('test-results', { recursive: true });
  await wp.page.screenshot({ path: 'test-results/map-family-zoom.png' });
});

/* a hop within Mars's family (the user, 2026-12-18: the line bent onto the anchorage's mark made a V) — -g "map family mars" */
test('map family mars', async ({ wp }) => {
  test.setTimeout(6 * 60 * 1000);
  await wp.page.setViewportSize({ width: 1920, height: 1080 });
  await wp.boot({ query: '?sim=1&pace=0.3&loc=mars&map=1&maps=far' });
  await wp.run(() => {
    const S = SIM.S;
    jumpTo('mars');
    S.loc = 'mars';
    for (const c of WORK.craft) c.wait = 1e9;
    WORK.nextDock = 1e9;
    SIM.go('anchorage');
    for (let i = 0; i < 20 * 900 && !(NAV.phase === 'burn1' && NAV.x > NAV.trip.d * 0.3); i++) step(0.05);
    MAP.open('mars');
    MAP.draw();
    __t.render();
  });
  fs.mkdirSync('test-results', { recursive: true });
  await wp.page.screenshot({ path: 'test-results/map-family-mars.png' });
});

/* Neptune to Triton (the user, 2026-12-17: the line went across the disc): the way passes three radii under the planet — hidden by it — -g "chart under" */
test('chart under', async ({ wp }) => {
  test.setTimeout(6 * 60 * 1000);
  await wp.boot({ query: '?sim=1&pace=0.12&ui=0&map=1&shotlen=600' });
  await wp.run(() => {
    const S = SIM.S;
    const T = SIM.orbitAt('triton');
    for (let k = 0; k < 3; k++) {
      jumpTo('neptune');
      S.loc = 'neptune';
      S.dest = S.trip = null;
      SIM.leaving = null;
      NAV.ms += 3.3e6 * k;
      S.fuel = 100;
      for (let i = 0; i < 5; i++) step(0.1);
      if (k < 2) continue;
      for (const c of WORK.craft) c.wait = 1e9;
      SIM.go(T);
      for (let i = 0; i < 3000 && NAV.phase !== 'burn1'; i++) step(0.1);
    } // (the same phase as the probe that found it: the way 0.9 radii off the middle seen from above, 3.3 under it)
    CHART.key = null;
    CHART.draw();
    __t.render();
  });
  fs.mkdirSync('test-results', { recursive: true });
  await wp.page.screenshot({ path: 'test-results/chart-under.png', clip: { x: 0, y: 360, width: 460, height: 360 } });
});

/* points of interest (the user, 2026-12-17): every kind, the camera on it by hand — -g "poi " */
for (const kind of [
  'comet',
  'binary',
  'pole',
  'derelict',
  'debris',
  'graveyard',
  'memorial',
  'build',
  'city',
  'city close',
  'shrine',
  'hvworks',
  'hulks',
  'meet',
  'scuttle',
  'drive',
  'scuttle late',
  'comet close',
  'memorial dark'
])
  test('poi ' + kind, async ({ wp }) => {
    await wp.boot({ query: '?sim=1&ui=0&map=0&shotlen=600&pace=0.12' });
    await wp.run(kk => {
      const late = kk.endsWith(' late'), // (and 'comet close': the nucleus near to)
        k = kk.split(' ')[0],
        id = SIM.poiSpawn(false, k) || SIM.poiSpawn(true, k);
      jumpTo(id);
      SIM.S.loc = id;
      for (const c of WORK.craft) c.wait = 1e9;
      __t.sim(4);
      for (let i = 0; i < 60; i++) step(0.05);
      if (late) for (let i = 0; i < 840; i++) step(1); // (the scuttled station near her end, glowing as she goes in)
      const sun = SKY.sun.value.clone().applyQuaternion(LOCAL.quaternion.clone().invert()).normalize(),
        it = SETS.list.find(s => !s.S) || SETS.list[0],
        at = it ? it.p.clone() : new V3(0, -3000, 0),
        R = it ? it.R : 2000,
        side = new V3(0, 1, 0).cross(sun).normalize();
      let p;
      if (kk === 'memorial dark')
        p = at
          .clone()
          .addScaledVector(sun, -R * 2.2)
          .addScaledVector(side, R * 0.8);
      else if (kk === 'city close') {
        const fore = new V3(1, 0, 0).applyQuaternion(SETS.list[0].S.group.quaternion); // (on its open fore end: the spokes, the town inside)
        p = at
          .clone()
          .addScaledVector(fore, R * 1.5)
          .addScaledVector(side, R * 0.45)
          .add(new V3(0, R * 0.2, 0));
      } else if (kk === 'comet close')
        p = at
          .clone()
          .addScaledVector(sun, R * 3.2)
          .addScaledVector(side, R * 1.6);
      else if (k === 'comet') {
        at.addScaledVector(sun, -40000);
        p = at.clone().addScaledVector(side, 90000).addScaledVector(sun, 15000);
      } else if (k === 'pole') p = new V3(1500, 900, 1500);
      else if (late)
        p = new V3(300, 200, 400); // (from the group, looking down after her)
      else if (k === 'drive') {
        at.set(it.p.x + 600, it.p.y, it.p.z);
        p = at
          .clone()
          .add(new V3(-900, 260, -700))
          .addScaledVector(sun, 300);
      } else
        p = at
          .clone()
          .addScaledVector(sun, R * 1.8)
          .addScaledVector(side, R * 1.1)
          .add(new V3(0, R * 0.6, 0));
      LOCAL.localToWorld(p);
      LOCAL.localToWorld(at);
      CAM.shot = { kind: 'stars', t: 0, dur: 1e9, sub: { p: new V3(), R: 10 } };
      CAM.persp.position.copy(p);
      CAM.persp.fov = k === 'comet' ? 70 : 45;
      CAM.persp.near = 1;
      CAM.persp.updateProjectionMatrix();
      CAM.persp.lookAt(at);
      CAM.persp.updateMatrixWorld();
      __t.render();
    }, kind);
    fs.mkdirSync('test-results', { recursive: true });
    await wp.page.screenshot({ path: `test-results/poi-${kind.replace(' ', '-')}.png` });
  });

/* outposts (stage 21): the site going up with the tugs at it, built, with every module — the camera on it by hand — -g "outpost " */
for (const kind of ['site', 'half', 'built', 'full'])
  test('outpost ' + kind, async ({ wp }) => {
    await wp.boot({ query: '?sim=1&ui=0&map=0&shotlen=600&pace=0.12' });
    await wp.run(kk => {
      const S = SIM.S;
      S.budget = 9000;
      S.ore = 200;
      S.loc = 'earth';
      const id = SIM.buildPost(),
        L = LOCATIONS[id];
      jumpTo(id);
      S.loc = id;
      S.dest = S.trip = null;
      SIM.leaving = null;
      L.prog = { site: 0.1, half: 0.6, built: 1, full: 1 }[kk];
      if (kk === 'full') L.mods = { tanks: 1, def: 1, bay: 1, pier: 1 };
      SETS.clear();
      SETS.at(id);
      for (const c of WORK.craft) c.wait = 1e9;
      for (let i = 0; i < 120; i++) {
        NAV.ms += 4e5;
        step(0.05);
        const up = SPACE.orbit.up,
          s = SKY.sun.value,
          day = up[0] * s.x + up[1] * s.y + up[2] * s.z;
        if (SPACE.seen > 0.95 && day > 0.6) break;
      } // (in sunlight, over the day side: a step first — the orbit read before it is the place left)
      __t.sim(4);
      for (let i = 0; i < 60; i++) step(0.05);
      const sun = SKY.sun.value.clone().applyQuaternion(LOCAL.quaternion.clone().invert()).normalize(),
        it = SETS.list[0],
        at = it.p.clone(),
        R = Math.max(it.R, kk === 'site' ? 70 : 140),
        dir = at.clone().normalize().multiplyScalar(1.2).add(sun).normalize(),
        p = at
          .clone()
          .addScaledVector(dir, R * 2.3)
          .add(new V3(0, R * 0.5, 0)); // (from beyond it, the Sun behind the camera as far as it may be)
      if (kk !== 'built')
        for (const t of WORK.craft.filter(c => c.key === 'tug')) {
          const s = WORK.frameAt(t.S.len / 2 + 13);
          LOCAL.add(t.S.group);
          t.S.group.visible = true;
          Object.assign(t, { out: true, pos: s.p.clone(), fit: s.fit, hold: 1e9, load: true, stops: [], leg: null });
          t.q.setFromUnitVectors(new V3(1, 0, 0), s.fit.clone().sub(s.p).normalize());
        } // (the tugs at its frames, a section on each collar)
      for (let i = 0; i < 4; i++) step(0.05);
      LOCAL.localToWorld(p);
      LOCAL.localToWorld(at);
      CAM.shot = { kind: 'stars', t: 0, dur: 1e9, sub: { p: new V3(), R: 10 } };
      CAM.persp.position.copy(p);
      CAM.persp.fov = 45;
      CAM.persp.near = 1;
      CAM.persp.updateProjectionMatrix();
      CAM.persp.lookAt(at);
      CAM.persp.updateMatrixWorld();
      __t.render();
    }, kind);
    fs.mkdirSync('test-results', { recursive: true });
    await wp.page.screenshot({ path: `test-results/outpost-${kind}.png` });
  });

/* stage 25: a minefield on the lane under the burn, decoys at a base, the minelayer at work — the camera by hand, the plot beside — -g "ew " */
for (const kind of ['field', 'decoys', 'minelayer'])
  test('ew ' + kind, async ({ wp }) => {
    test.setTimeout(5 * 60 * 1000);
    await wp.boot({
      query:
        kind === 'field'
          ? '?sim=0&loc=earth&scene=field&ui=0&map=1&shotlen=600'
          : kind === 'decoys'
            ? '?loc=den&scene=battle&group=flagship,ewar,frigate,corvette&ui=0&map=1&shotlen=600'
            : '?loc=belt&scene=battle&tier=2&ui=0&map=1&shotlen=600'
    });
    await wp.run(kk => {
      let look = null,
        p = null;
      const F = FLEET.ships[0];
      if (kk === 'field') {
        NAV.go('mars');
        for (let i = 0; i < 4000 && NAV.phase !== 'burn1'; i++) step(0.05);
        for (let i = 0; i < 20 * 30; i++) step(0.05);
        const bow = new V3(1, 0, 0).applyQuaternion(F.q);
        p = F.slot
          .clone()
          .addScaledVector(bow, -300)
          .add(new V3(0, 160, 0));
        look = F.slot.clone().addScaledVector(bow, 1600);
      } else if (kk === 'decoys') {
        let d = null;
        for (let i = 0; i < 20 * 200 && !d; i++) {
          step(0.05);
          d = (BATTLE.miss || []).find(m => m.lure && m.p.distanceTo(m.lure.p) < 500);
        }
        const e = FLEET.ships.find(s => s.key === 'ewar');
        if (d) {
          const sun = SKY.sun.value.clone().applyQuaternion(LOCAL.quaternion.clone().invert()).normalize();
          look = d.lure.p.clone().lerp(e.slot, 0.4);
          p = look
            .clone()
            .addScaledVector(sun, 600)
            .add(new V3(0, 250, 0));
        } else {
          look = e.slot.clone();
          p = look.clone().add(new V3(200, 120, 300));
        }
      } else {
        let ml = null;
        for (let i = 0; i < 20 * 200 && !(ml && (BATTLE.laid || []).length > 3); i++) {
          step(0.05);
          UNSEEN.tick(1e9);
          ml = ml || WORK.guests.find(c => c.key === 'minelayer');
          if (!ml && i === 100) {
            const q = WORK.prowl().p;
            q.setLength(FLEET.R + 3200);
            ml = WORK.heavy('minelayer', q, 'raid');
          }
        }
        const sun = SKY.sun.value.clone().applyQuaternion(LOCAL.quaternion.clone().invert()).normalize();
        look = ml.pos.clone().lerp(new V3(), 0.04);
        p = ml.pos
          .clone()
          .addScaledVector(sun, 330)
          .add(new V3(0, 90, 0));
      }
      LOCAL.localToWorld(p);
      LOCAL.localToWorld(look);
      CAM.shot = { kind: 'stars', t: 0, dur: 1e9, sub: { p: new V3(), R: 10 } };
      CAM.persp.position.copy(p);
      CAM.persp.fov = 50;
      CAM.persp.near = 1;
      CAM.persp.updateProjectionMatrix();
      CAM.persp.up.copy(new V3(0, 1, 0).applyQuaternion(LOCAL.quaternion));
      CAM.persp.lookAt(look);
      CAM.persp.updateMatrixWorld();
      SPACE.cam.quaternion.copy(CAM.persp.quaternion);
      SPACE.cam.fov = 50;
      SPACE.cam.updateProjectionMatrix();
      CAM.fade = 1;
      CHART.draw();
      __t.render();
    }, kind);
    fs.mkdirSync('test-results', { recursive: true });
    await wp.page.screenshot({ path: `test-results/ew-${kind}.png` });
  });

/* the fireballs' own shader (the user, 2026-12-17: the flashes were flat): five side by side at five ages — -g "fireballs" */
test('fireballs', async ({ wp }) => {
  await wp.boot({ query: '?loc=earth&sim=0&tour=0&ui=0&map=0&shotlen=600&scene=none' });
  await wp.run(() => {
    const c = new V3(0, 400, -2600);
    for (let i = 0; i < 5; i++) BATTLE.fireball(c.clone().add(new V3((i - 2) * 230, 0, 0)), 200, 1 + i * 0.35);
    for (let i = 0; i < 6; i++) step(0.05);
    for (const [i, a] of [0.05, 0.2, 0.4, 0.6, 0.85].entries()) {
      const f = BATTLE.fires[(BATTLE.fi2 - 4 + i + BATTLE.fires.length) % BATTLE.fires.length];
      f.t = f.life * (1 - a);
      f.age.value = a;
      f.s.scale.setScalar(f.size * (0.5 + 0.5 * Math.sqrt(a)));
    }
    const p = new V3(0, 400, -1900),
      look = c.clone();
    LOCAL.localToWorld(p);
    LOCAL.localToWorld(look);
    CAM.shot = { kind: 'stars', t: 0, dur: 1e9, sub: { p: new V3(), R: 10 } };
    CAM.persp.position.copy(p);
    CAM.persp.fov = 50;
    CAM.persp.updateProjectionMatrix();
    CAM.persp.lookAt(look);
    CAM.persp.updateMatrixWorld();
    SPACE.cam.quaternion.copy(CAM.persp.quaternion);
    CAM.fade = 1;
    __t.render();
  });
  fs.mkdirSync('test-results', { recursive: true });
  await wp.page.screenshot({ path: 'test-results/fireballs.png' });
});

/* the spaceports (stage 24): a lifter coming up out of the air, closing on the station, in her cradle, burning retrograde, falling away — -g "spaceport " */
for (const kind of ['up', 'close', 'dock', 'burn', 'fall', 'titan'])
  test('spaceport ' + kind, async ({ wp }) => {
    test.setTimeout(5 * 60 * 1000);
    await wp.boot({ query: '?sim=1&ui=0&map=0&shotlen=600&pace=0.12' });
    await wp.run(kk => {
      const loc = kk === 'titan' ? 'titanport' : 'spaceport';
      if (kk === 'titan') SIM.S.standing.covenant = 40;
      jumpTo(loc);
      SIM.S.loc = loc;
      kk = kk === 'titan' ? 'close' : kk;
      for (let i = 0; i < 120; i++) {
        NAV.ms += 4e5;
        step(0.05);
        const up = SPACE.orbit.up,
          s = SKY.sun.value;
        if (SPACE.seen > 0.95 && up[0] * s.x + up[1] * s.y + up[2] * s.z > 0.5) break;
      }
      WORK.liftT = 0;
      let c = null;
      const at = { up: 30, close: 25, dock: 20, burn: 12, fall: 110 }[kk];
      for (let i = 0; i < 9000; i++) {
        step(0.25);
        UNSEEN.tick(1e9);
        c = WORK.guests.find(g => g.lift && !g.gone);
        if (c && c.lift.ph === kk && c.lift.t >= at) break;
      }
      if (!c) return;
      const F = c.lift,
        g = c.S.group.parent,
        D = F.D.clone(),
        sun = SKY.sun.value.clone().applyQuaternion(LOCAL.quaternion.clone().invert()).normalize();
      let p,
        look,
        fov = 45;
      if (kk === 'up') {
        p = D.clone().add(new V3(-120, -160, 260));
        look = c.pos.clone();
        fov = 40;
      } else if (kk === 'close') {
        p = c.pos
          .clone()
          .add(new V3(160, -70, 230))
          .addScaledVector(sun, 60);
        look = c.pos.clone().add(new V3(0, 40, 0));
      } else if (kk === 'dock') {
        p = D.clone()
          .add(new V3(160, -230, 260))
          .addScaledVector(sun, 80);
        look = D.clone().add(new V3(0, 20, 0));
      } else if (kk === 'burn') {
        p = c.pos
          .clone()
          .add(new V3(240, -40, 320))
          .addScaledVector(sun, 80);
        look = c.pos.clone().add(new V3(80, 0, 0));
      } else {
        p = D.clone().add(new V3(60, -140, 220));
        look = c.pos.clone();
        fov = 40;
      }
      g.localToWorld(p);
      g.localToWorld(look);
      CAM.shot = { kind: 'stars', t: 0, dur: 1e9, sub: { p: new V3(), R: 10 } };
      CAM.persp.position.copy(p);
      CAM.persp.fov = fov;
      CAM.persp.near = 1;
      CAM.persp.updateProjectionMatrix();
      CAM.persp.up.copy(new V3(0, 1, 0).applyQuaternion(LOCAL.quaternion));
      CAM.persp.lookAt(look);
      CAM.persp.updateMatrixWorld();
      SPACE.cam.quaternion.copy(CAM.persp.quaternion);
      SPACE.cam.fov = fov;
      SPACE.cam.updateProjectionMatrix(); // (the far scene turned with it: the planet where it is from here)
      CAM.fade = 1;
      __t.render();
    }, kind);
    fs.mkdirSync('test-results', { recursive: true });
    await wp.page.screenshot({ path: `test-results/spaceport-${kind}.png` });
  });

/* civilian traffic (stage 23): a hauler lying at the port's far side; a ship met on a flight — -g "traffic " */
for (const kind of ['port', 'yard', 'works', 'pass'])
  test('traffic ' + kind, async ({ wp }) => {
    await wp.boot({
      query:
        kind === 'pass'
          ? '?sim=0&loc=earth&ui=0&map=0&shotlen=600&pace=0.12'
          : '?sim=1&ui=0&map=0&shotlen=600&pace=0.12'
    });
    await wp.run(kk => {
      let c = null;
      if (kk === 'pass') {
        NAV.go('mars');
        for (let i = 0; i < 2000 && NAV.phase !== 'burn1'; i++) step(0.1);
        WORK.trafT = 0;
        for (let i = 0; i < 1500 && !c; i++) {
          step(0.1);
          UNSEEN.tick(1e9);
          c = WORK.guests.find(g => g.role === 'pass');
        }
        for (let i = 0; i < 120; i++) step(0.1);
      } else {
        jumpTo(kk);
        SIM.S.loc = kk;
        for (let i = 0; i < 120; i++) {
          NAV.ms += 4e5;
          step(0.05);
          const up = SPACE.orbit.up,
            s = SKY.sun.value;
          if (SPACE.seen > 0.95 && up[0] * s.x + up[1] * s.y + up[2] * s.z > 0.5) break;
        }
        WORK.trafT = 0;
        for (let i = 0; i < 4000; i++) {
          step(0.25);
          UNSEEN.tick(1e9);
          c = WORK.guests.find(g => g.role === 'trade' && !g.esc && !g.leg && g.hold > 0);
          if (c) break;
        }
      }
      if (!c) return;
      const sun = SKY.sun.value.clone().applyQuaternion(LOCAL.quaternion.clone().invert()).normalize(),
        at = c.pos.clone(),
        R = Math.max(c.S.R || 120, 120),
        side = new V3(0, 1, 0).cross(sun).normalize(),
        away = kk === 'pass' ? side : at.clone().sub(SETS.list[0].p).normalize(), // (from beyond her, the station behind: not inside it)
        p = at
          .clone()
          .addScaledVector(away, R * 2.4)
          .addScaledVector(sun, R * 0.9)
          .add(new V3(0, R * 0.5, 0));
      const g = c.S.group.parent;
      g.localToWorld(p);
      g.localToWorld(at);
      CAM.shot = { kind: 'stars', t: 0, dur: 1e9, sub: { p: new V3(), R: 10 } };
      CAM.persp.position.copy(p);
      CAM.persp.fov = 45;
      CAM.persp.near = 1;
      CAM.persp.updateProjectionMatrix();
      CAM.persp.lookAt(at);
      CAM.persp.updateMatrixWorld();
      CAM.fade = 1; // (a long run may end in the dark between two shots: the frame wanted is the shot itself)
      __t.render();
    }, kind);
    fs.mkdirSync('test-results', { recursive: true });
    await wp.page.screenshot({ path: `test-results/traffic-${kind}.png` });
  });

/* stage 27, the balance measured: games with the XO at the helm for fourteen days of the game, day by day — every region's security, where the
   group is, the budget and the outposts' upkeep, redeployments, ambushes, contacts, raids on outposts — at Brisk and at Realistic, and at Brisk
   with four outposts built from the start (one with a defense and a trade office) — -g balance */
test('balance', async ({ wp }) => {
  test.setTimeout(40 * 60 * 1000);
  await wp.boot({ query: '?sim=1' });
  const r = await wp.run(() => {
    const out = {};
    const one = (rate, posts, seed) => {
      SIM.init(null);
      SIM.S.loc = 'earth'; // (a new game in the same page begins where the last ended: every run from the Earth)
      jumpTo('earth');
      const S = SIM.S,
        start = S.loc;
      S.xo = true;
      SIM.setRate(rate);
      const built = [];
      if (posts) {
        for (const [b, mods] of [
          ['mars', {}],
          ['ceres', { def: 1, trade: 1 }],
          ['europa', {}],
          ['titan', {}]
        ]) {
          S.budget += 5000;
          S.ore += 200;
          S.dest = null;
          S.trip = null;
          const k = SIM.buildPost(b);
          if (!k) continue;
          LOCATIONS[k].prog = 1;
          Object.assign(LOCATIONS[k].mods, mods);
          built.push(k);
          S.dest = null;
          S.trip = null;
          S.loc = start;
          jumpTo(start);
        }
        S.budget = 3000;
      }
      const ev = { redeploy: 0, raid: 0, dmg: 0, drove: 0 },
        note = SIM.note.bind(SIM),
        radio = SIM.radio.bind(SIM);
      SIM.note = s => {
        if (/further afield/.test(s)) ev.redeploy++;
        note(s);
      };
      SIM.radio = (f, s) => {
        if (/Raiders attacking/.test(s)) ev.raid++;
        if (/has been hit by raiders/.test(s)) ev.dmg++;
        if (/driven off/.test(s)) ev.drove++;
        radio(f, s);
      };
      const days = [];
      for (let d = 0; d < 14; d++) {
        SIM.away(86400);
        const sec = {};
        for (const k in SIM.REGIONS) sec[k] = Math.round(S.sec[k]);
        days.push({
          d: d + 1,
          at: SIM.regionOf(S.loc) || (S.dest ? '→' + SIM.regionOf(S.dest) : '?'),
          sec,
          budget: Math.round(S.budget),
          upkeep: SIM.upkeep(),
          done: S.done,
          hull: Math.round(S.hull),
          unpaid: !!S.unpaid
        });
      }
      SIM.note = note;
      SIM.radio = radio;
      return {
        days,
        ev,
        tally: Object.assign({}, S.tally),
        posts: built.map(k => ({ k: LOCATIONS[k].name, dmg: !!LOCATIONS[k].dmg, raided: !!LOCATIONS[k].raided }))
      };
    };
    out.brisk = [0, 1, 2].map(i => one(10, false, i));
    out.real = [0, 1].map(i => one(1, false, i));
    out.posts = [0, 1, 2].map(i => one(10, true, i));
    return out;
  });
  fs.mkdirSync('test-results', { recursive: true });
  fs.writeFileSync('test-results/balance.json', JSON.stringify(r, null, 1));
  console.log('balance written');
});

/* stage 30: a fight at the raiders' bases that are not rocks — a hideout in a derelict station, a raft of hulks — -g "base fight" */
for (const set of ['hideout', 'raft'])
  test('base fight ' + set, async ({ wp }) => {
    await wp.boot({ query: '?sim=1&ui=0&map=1&shot=stars&sub=scene&shotlen=600&maps=full' });
    await wp.run(set => {
      const S = SIM.S;
      const k = SIM.spawn(set, false) || SIM.spawn(set, true),
        L = LOCATIONS[k];
      for (const f of ['body', 'r', 'alt', 'inc', 'dawn', 'lead', 'deg']) delete L[f];
      Object.assign(L, { lead: 'mars', deg: 60 }); // (among Mars's Trojans, for the picture: farther out the Sun is a dim one, and the picture dark)
      jumpTo(k);
      S.loc = k;
      for (const c of WORK.craft) c.wait = 1e9;
      WORK.nextDock = 1e9;
      for (let i = 0; i < 120 && !(SPACE.seen > 0.95); i++) {
        NAV.ms += 4e5;
        step(0.05);
      } // (out of a giant's shadow: the Sun seen)
      __t.sim(30);
      // the camera by hand: behind the group and above it, the Sun behind the camera as far as it may be, the base beyond the group
      const it = SETS.list[0],
        at = it.p.clone(),
        sun = SKY.sun.value.clone().applyQuaternion(LOCAL.quaternion.clone().invert()).normalize(),
        back = at.clone().normalize().negate(),
        across = new V3(0, 1, 0).cross(sun).normalize();
      it.S.group.quaternion.setFromUnitVectors(new V3(1, 0, 0), across); // (its length across the Sun's light, for the picture: lit along it, its flank to the camera)
      const dir = back.multiplyScalar(0.25).add(sun).normalize(),
        p = at
          .clone()
          .addScaledVector(dir, it.R * 2.1)
          .add(new V3(0, it.R * 0.4, it.R * 0.5)),
        look = at.clone().addScaledVector(back, it.R * 0.2);
      LOCAL.localToWorld(p);
      LOCAL.localToWorld(look);
      CAM.shot = { kind: 'stars', t: 0, dur: 1e9, sub: { p: new V3(), R: 10 } };
      CAM.update = () => {
        CAM.persp.position.copy(p);
        CAM.persp.fov = 50;
        CAM.persp.near = 1;
        CAM.persp.updateProjectionMatrix();
        CAM.persp.lookAt(look);
        CAM.persp.updateMatrixWorld();
        SPACE.cam.quaternion.copy(CAM.persp.quaternion);
        SPACE.cam.fov = 50;
        SPACE.cam.updateProjectionMatrix();
        CAM.focus.p.copy(it.p).applyQuaternion(LOCAL.quaternion);
        CAM.focus.R = it.R * 1.2; // (the Sun's shadow map fitted to the base, as the director's own shot would: js/main.js updateLights)
      };
      for (let i = 0; i < 40; i++) step(0.05);
      CHART.draw();
      MARKS.update();
      __t.render();
    }, set);
    fs.mkdirSync('test-results', { recursive: true });
    await wp.page.screenshot({ path: `test-results/base-fight-${set}.png` });
  });
