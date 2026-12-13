// Review sheets, 1280x720 each, into test-results/<name>.jpg. Run in Docker:
//   powershell -ExecutionPolicy Bypass -File tools/test.ps1 -c tools/preview.config.js [-g "loc saturn"]
//   -g loc: every location, a cinematic shot of the planet; -g iso: the isometric view; -g shot: the other shot kinds
// (SwiftShader on the WebGL 2 backend: the look of a real GPU is close.)
const fs = require('fs');
const { test } = require('../tests/support/harness');

test.setTimeout(5 * 60 * 1000);
const LOCS = ['earth', 'moon', 'venus', 'mercury', 'mars', 'ceres', 'jupiter', 'europa', 'saturn', 'titan', 'uranus', 'neptune'];
const SHOTS = {};
for (const l of LOCS) SHOTS['loc ' + l] = `?loc=${l}&shot=planet`;
Object.assign(SHOTS, {
  'iso earth': '?loc=earth&cam=iso&probe=1', 'iso saturn': '?loc=saturn&cam=iso&az=60&probe=1', 'iso jupiter': '?loc=jupiter&cam=iso&az=200',
  'shot earth sun': '?loc=earth&shot=sun', 'shot earth stars': '?loc=earth&shot=stars', 'shot moon body': '?loc=moon&shot=body',
  'shot titan body': '?loc=titan&shot=body', 'shot europa body': '?loc=europa&shot=body', 'shot earth night': '?loc=earth&shot=planet&probe=1&date=2026-06-21T12:35:00Z',
  'shot earth probe': '?loc=earth&shot=planet&probe=1', 'shot saturn sun': '?loc=saturn&shot=sun', 'low earth': '?loc=earth&shot=planet&q=low&probe=1', 'low saturn': '?loc=saturn&shot=planet&q=low', 'nomaps earth': '?loc=earth&shot=planet&maps=off',
  'earth europe': '?loc=earth&shot=planet&date=2026-06-21T10:20:00Z', 'earth night lights': '?loc=earth&shot=planet&date=2026-06-21T03:01:00Z', 'earth night asia': '?loc=earth&cam=iso&date=2026-06-21T14:08:00Z&probe=1',
  'ship earth': '?loc=earth&shot=planet&ship=frigate&zoom=260', 'ship earth iso': '?loc=earth&cam=iso&ship=frigate&zoom=300', 'ship saturn burn': '?loc=saturn&shot=planet&ship=frigate&zoom=200&drive=1', 'ship moon': '?loc=moon&shot=planet&ship=frigate&zoom=260&date=2026-06-21T13:05:00Z', 'mars day': '?loc=mars&shot=planet&date=2026-06-21T12:50:00Z', 'moon day': '?loc=moon&shot=planet&date=2026-06-21T13:05:00Z'
});
// the models, in the showroom (showroom.html): -g model
const MODELS = { 'model frigate bow': '?s=frigate&az=35&el=18&d=2.3&fill=1', 'model frigate side': '?s=frigate&az=90&el=3&d=2.15&fill=1', 'model frigate stern': '?s=frigate&az=150&el=14&d=2.3&fill=1', 'model frigate top': '?s=frigate&az=90&el=82&d=2.3&fill=1',
  'model frigate below': '?s=frigate&az=60&el=-35&d=2.3&fill=1', 'model frigate hard': '?s=frigate&az=40&el=12&d=2.3&sun=120,25', 'model frigate burn': '?s=frigate&az=140&el=10&d=3.4&drive=1&t=30&sun=40,30',
  'model frigate close bow': '?s=frigate&az=40&el=20&d=0.75&look=48,4,2&fill=1', 'model frigate close mid': '?s=frigate&az=110&el=22&d=0.8&look=-12,2,4&fill=1&t=8', 'model frigate close drive': '?s=frigate&az=155&el=12&d=0.7&look=-58,0,0&drive=1&t=30' };
MODELS['lineup all'] = '?lineup=1&az=14&el=56&d=2.0&fill=1&sun=60,50'; MODELS['lineup earth'] = '?lineup=earth&az=16&el=52&d=2.0&fill=1&sun=60,50'; MODELS['lineup consortium'] = '?lineup=consortium&az=30&el=30&d=2.2&fill=1'; MODELS['lineup covenant'] = '?lineup=covenant&az=30&el=34&d=2.2&fill=1'; MODELS['lineup raiders'] = '?lineup=raiders&az=30&el=30&d=2.2&fill=1'; MODELS['lineup civil'] = '?lineup=civil&az=30&el=30&d=2.2&fill=1';
Object.assign(MODELS, { 'miner side': '?s=miner&az=92&el=6&d=2.1&fill=1', 'miner top': '?s=miner&az=90&el=74&d=2.2&fill=1', 'miner cage': '?s=miner&az=28&el=14&d=0.85&look=86,0,0&fill=1&t=6', 'miner works': '?s=miner&az=118&el=30&d=0.8&look=-6,10,0&fill=1&t=6', 'miner below': '?s=miner&az=70&el=-32&d=1.5&look=10,-4,0&fill=1', 'miner hard': '?s=miner&az=44&el=16&d=2.1&sun=110,28&drive=1&t=20' });
// every class from two sides: -g fleet
Object.assign(MODELS, { 'flagship side': '?s=flagship&az=92&el=8&d=2.0&fill=1', 'flagship deck': '?s=flagship&az=48&el=34&d=0.5&look=70,16,0&fill=1&t=6', 'flagship berth': '?s=flagship&az=112&el=10&d=0.55&look=73,0,30&fill=1', 'flagship below': '?s=flagship&az=60&el=-30&d=0.7&look=70,-10,0&fill=1&t=6', 'flagship hard': '?s=flagship&az=40&el=18&d=2.1&sun=115,30&drive=1&t=20',
  'tender deck': '?s=tender&az=120&el=34&d=0.75&look=10,14,0&fill=1&t=6', 'tender port': '?s=tender&az=-70&el=14&d=1.4&look=10,0,-10&fill=1', 'tender side': '?s=tender&az=90&el=6&d=2.1&fill=1', 'tender below': '?s=tender&az=60&el=-34&d=1.3&fill=1' });
Object.assign(MODELS, { 'battleship turrets': '?s=battleship&az=50&el=30&d=0.5&look=70,10,0&fill=1&alert=1&t=8', 'battleship side': '?s=battleship&az=92&el=10&d=2.0&fill=1', 'battleship hard': '?s=battleship&az=36&el=16&d=2.2&sun=115,30&drive=1&t=20&alert=1', 'battleship siege': '?s=battleship&az=50&el=30&d=0.5&look=70,10,0&fill=1&refit=1',
  'weapons S M': '?s=destroyer&az=70&el=24&d=0.36&look=30,2,10&fill=1&alert=1&t=6', 'weapons refit': '?s=destroyer&az=70&el=24&d=0.36&look=30,2,10&fill=1&refit=1&alert=1&t=6', 'hulk rig': '?s=hulk&az=50&el=24&d=0.42&look=70,3,0&fill=1', 'skiff rig': '?s=skiff&az=50&el=24&d=1.6&fill=1', 'hulk guns': '?s=hulk&az=120&el=30&d=0.8&look=0,10,0&fill=1' });
for (const k of ['battleship', 'tender', 'flagship', 'cruiser', 'destroyer', 'frigate', 'corvette', 'scout', 'tanker', 'miner', 'tug', 'shuttle', 'drone', 'freighter', 'lighter', 'hulk', 'skiff', 'warden', 'cutter', 'monitor', 'guardship']) {
  MODELS['fleet ' + k + ' bow'] = `?s=${k}&az=38&el=20&d=2.3&fill=1`; MODELS['fleet ' + k + ' stern'] = `?s=${k}&az=148&el=12&d=2.5&sun=40,30&drive=1&t=20`; }
for (const [name, query] of Object.entries(MODELS)) test(name, async ({ wp }) => {
  await wp.boot({ query, page: 'showroom.html' });
  await wp.sim(0.5);
  fs.mkdirSync('test-results', { recursive: true });
  await wp.shot(`test-results/${name.replace(/ /g, '-')}.jpg`);
});
for (const [name, query] of Object.entries(SHOTS)) test(name, async ({ wp }) => {
  await wp.boot({ query: query + '&shotlen=600' + (/maps=/.test(query) ? '' : '&maps=full') });   // the sheets show the fine maps, as a player sees them
  await wp.run(() => { const f = new URLSearchParams(location.search).get('shot'); CAM.force = f; CAM.shot = null; });
  await wp.sim(3);
  fs.mkdirSync('test-results', { recursive: true });
  await wp.shot(`test-results/${name.replace(/ /g, '-')}.jpg`);
});
