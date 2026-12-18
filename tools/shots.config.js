// Config for the README's pictures (stage 31, the user, 2026-12-18: 1080p, the high preset): the review sheets (tools/preview.spec.js) at 1920 × 1080
// in a Chrome on the PC's own card (not SwiftShader), WebGPU, `?q=high`. Run on the RTX 5080 PC without Docker:
//   EFTF_Q=high EFTF_GL=webgpu npx playwright test -c tools/shots.config.js -g "readme|base fight|outpost full|ui desk map$|spaceport "
const base = require('./preview.config.js');
module.exports = Object.assign({}, base, {
  workers: 2,
  use: Object.assign({}, base.use, {
    viewport: { width: 1920, height: 1080 },
    channel: 'chrome',
    launchOptions: {
      args: [
        '--enable-gpu',
        '--ignore-gpu-blocklist',
        '--enable-unsafe-webgpu',
        '--disable-blink-features=AutomationControlled'
      ]
    }
  })
});
