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
