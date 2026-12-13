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
  'earth europe': '?loc=earth&shot=planet&date=2026-06-21T10:20:00Z', 'earth night lights': '?loc=earth&shot=planet&date=2026-06-21T03:01:00Z', 'earth night asia': '?loc=earth&cam=iso&date=2026-06-21T14:08:00Z&probe=1', 'mars day': '?loc=mars&shot=planet&date=2026-06-21T12:50:00Z', 'moon day': '?loc=moon&shot=planet&date=2026-06-21T13:05:00Z'
});
for (const [name, query] of Object.entries(SHOTS)) test(name, async ({ wp }) => {
  await wp.boot({ query: query + '&shotlen=600' + (/maps=/.test(query) ? '' : '&maps=full') });   // the sheets show the fine maps, as a player sees them
  await wp.run(() => { const f = new URLSearchParams(location.search).get('shot'); CAM.force = f; CAM.shot = null; });
  await wp.sim(3);
  fs.mkdirSync('test-results', { recursive: true });
  await wp.shot(`test-results/${name.replace(/ /g, '-')}.jpg`);
});
