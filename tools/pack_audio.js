// The page's sounds as script files (js/music.js): a page opened from a file may load a script but may not read a sound file — the planets'
// maps are packed the same way (tools/pack_maps.js). Here the mp3 stays beside its script: to listen to, to edit; the page never asks for it.
//   node tools/pack_audio.js   every assets/audio/*.mp3 → <name>.mp3.js = AUDIODATA('<name>.mp3','audio/mpeg','<base64>');
// and a script whose mp3 is gone is removed. What is played, and whose it is, is written by hand in assets/audio/tracks.js (raise AUDIO_V
// there when a file changes under its name). No dependencies: any Node.
const fs = require('fs'),
  path = require('path');
const dir = path.resolve(__dirname, '..', 'assets', 'audio');
let n = 0,
  size = 0;
for (const f of fs.readdirSync(dir).sort()) {
  const p = path.join(dir, f);
  if (f.endsWith('.mp3.js') && !fs.existsSync(p.slice(0, -3))) {
    fs.unlinkSync(p);
    console.log('removed ' + f);
  } else if (f.endsWith('.mp3')) {
    const s = `AUDIODATA('${f}','audio/mpeg','${fs.readFileSync(p).toString('base64')}');\n`;
    if (!fs.existsSync(p + '.js') || fs.readFileSync(p + '.js', 'latin1') !== s) fs.writeFileSync(p + '.js', s);
    n++;
    size += s.length;
  }
}
console.log(`${n} files, ${(size / 1e6).toFixed(1)} MB as scripts`);
