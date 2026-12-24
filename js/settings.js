'use strict';
/* ===== The settings in a browser (stage 10; in Wallpaper Engine the wallpaper's properties are the settings) =====
   Pit Wall's drawer (../pit-wall/js/settings.js): every property of project.json (js/properties.js, made by tools/gen_properties.py), fed
   through the same wallpaperPropertyListener (with 'web': it is not Wallpaper Engine) and kept in localStorage — but not 'Start at' (the
   user, 2026-12-16). A browser hands the page no sound, so the music is the drawer's own (Danger Close's): a demo beat, or an audio file
   played here and heard through Web Audio as the same 128 bands Wallpaper Engine gives (`AUD.feed`). Only what differs from the default is kept and given at the start, so a choice made in the game
   (the XO, the clock) is not undone at every start. What the address names wins (?cam= ?loc= ?q= ?map= ?ui= ?zoom=). A gear opens it;
   below the settings the app (APP, js/main.js) and a reset. Left out under automated tests unless the address asks for it with ?cfg. */
const FILE_AUDIO = { playing: false }; // the browser's music from a file (below)
(function () {
  if (CFG.we || window.wallpaperRegisterAudioListener || (navigator.webdriver && !QS.has('cfg'))) return;
  const KEY = 'eftf.settings',
    SKIP = ['schemecolor', 'autohide', 'taskbar', 'savecode'], // (autohide, taskbar: Wallpaper Engine's alone — a browser has no taskbar over it)
    URLK = { camera: 'cam', quality: 'q', routemap: 'map', interface: 'ui', zoom: 'zoom' };
  const store = {
    load() {
      try {
        return JSON.parse(localStorage.getItem(KEY) || '{}') || {};
      } catch (e) {
        return {};
      }
    },
    save(o) {
      try {
        localStorage.setItem(KEY, JSON.stringify(o));
      } catch (e) {
        /* storage unavailable */
      }
    },
    clear() {
      try {
        localStorage.removeItem(KEY);
        localStorage.removeItem('eftf.quality');
      } catch (e) {
        /* ignore */
      }
    }
  };
  const saved = store.load(),
    vals = {};
  for (const [k, p] of Object.entries(WE_PROPERTIES))
    if (!SKIP.includes(k)) vals[k] = saved.props && k in saved.props ? saved.props[k] : p.value;
  try {
    vals.quality = localStorage.getItem('eftf.quality') || vals.quality;
  } catch (e) {
    /* the default */
  }
  const DEMO = Object.assign({ on: false, bpm: 124 }, saved.demo || {});
  AUD.demo = DEMO.on ? DEMO.bpm : 0;
  const OWN = Object.assign(MUSIC.set, saved.sound || {}); // the page's own sound (js/music.js)
  const persist = () => {
      const o = {};
      for (const k in vals) if (vals[k] !== WE_PROPERTIES[k].value) o[k] = vals[k];
      store.save({ props: o, demo: DEMO, sound: OWN });
    },
    apply = obj => window.wallpaperPropertyListener.applyUserProperties(obj, 'web');
  const initial = {};
  for (const k in vals) if (vals[k] !== WE_PROPERTIES[k].value && !QS.has(URLK[k])) initial[k] = { value: vals[k] };
  if (Object.keys(initial).length) apply(initial);

  const el = (tag, cls, txt) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  };
  const condFn = c => {
    try {
      return new Function('v', 'return (' + c.replace(/(\w+)\.value/g, 'v["$1"]') + ');');
    } catch (e) {
      return () => true;
    }
  };
  /* a section begins at the property named and goes on to the next one's: never by the numbers of `order` themselves (Wallpaper Engine's
     editor writes them anew when the wallpaper is published) */
  const GROUPS = [
    ['camera', 'Camera'],
    ['xo', 'The game'],
    ['music', 'Music'],
    ['quality', 'Picture']
  ];

  document.body.classList.add('web');
  const gear = el('button', 'cfg-gear', '⚙');
  gear.id = 'cfgGear';
  gear.title = 'Settings';
  const drawer = el('div', 'cfg');
  drawer.id = 'cfg';
  const head = el('div', 'cfg-head');
  head.append(el('span', 'cfg-title', 'SETTINGS'), el('span', 'cfg-sub', 'this browser'));
  const close = el('button', 'cfg-x', '✕');
  head.append(close);
  const body = el('div', 'cfg-body');
  drawer.append(head, body);
  document.body.append(gear, drawer);
  gear.onclick = () => {
    drawer.classList.toggle('open');
    if (MUSIC.allowed && MUSIC.wanted) MUSIC.ask(); // is there anything to play: the switches below know (all off: nothing asked for — a switch put on asks)
    app();
  };
  close.onclick = () => drawer.classList.remove('open');

  const rows = [],
    entries = Object.entries(WE_PROPERTIES)
      .filter(([k]) => !SKIP.includes(k))
      .sort((a, b) => a[1].order - b[1].order);
  const from = i => (GROUPS[i] ? WE_PROPERTIES[GROUPS[i][0]].order : Infinity);
  for (const [gi, [, gname]] of GROUPS.entries()) {
    const items = entries.filter(([, p]) => p.order >= from(gi) && p.order < from(gi + 1));
    if (!items.length) continue;
    body.append(el('div', 'cfg-sec', gname));
    for (const [k, p] of items) {
      const row = el('div', 'cfg-row'),
        lab = el('label', 'cfg-lab', p.text);
      let ctrl,
        out = null;
      const set = v => {
        vals[k] = v;
        persist();
        apply({ [k]: { value: v } });
        refresh();
      };
      if (p.type === 'slider') {
        const step = p.fraction ? Math.pow(10, -(p.precision || 1)) : p.step || 1;
        ctrl = el('input');
        Object.assign(ctrl, { type: 'range', min: p.min, max: p.max, step, value: vals[k] });
        out = el('span', 'cfg-val', String(vals[k]));
        ctrl.oninput = () => {
          out.textContent = ctrl.value;
        };
        ctrl.onchange = () => set(parseFloat(ctrl.value));
      } else if (p.type === 'bool') {
        ctrl = el('input');
        ctrl.type = 'checkbox';
        ctrl.checked = !!vals[k];
        ctrl.onchange = () => set(ctrl.checked);
        row.classList.add('cfg-bool');
      } else {
        ctrl = el('select');
        for (const o of p.options) {
          const op = el('option', null, o.label);
          op.value = o.value;
          ctrl.append(op);
        }
        ctrl.value = vals[k];
        ctrl.onchange = () => set(ctrl.value);
      }
      ctrl.classList.add('cfg-ctl');
      ctrl.dataset.k = k;
      row.append(lab, ctrl);
      if (out) row.append(out);
      body.append(row);
      rows.push({ row, cond: p.condition ? condFn(p.condition) : null });
    }
  }

  /* ---- music for the browser (Danger Close's): a demo beat, or an audio file — placed under the music's two properties ---- */
  const musicAt = body.querySelector('.cfg-ctl[data-k="audiosensitivity"]'),
    after = musicAt ? musicAt.closest('.cfg-row') : null,
    box = el('div');
  if (after) after.after(box);
  else body.append(box);
  const line = (label, make, bool) => {
    const r = el('div', 'cfg-row' + (bool ? ' cfg-bool' : ''));
    r.append(el('label', 'cfg-lab', label));
    make(r);
    box.append(r);
    return r;
  };
  /* the page's own sound: the music, the radio's chatter, the voice that answers an order. With no files for it (assets/audio left out)
     nothing here can be switched on */
  if (MUSIC.allowed) {
    const ctl = [],
      note = el('div', 'cfg-note');
    const tick = (label, k) =>
      line(
        label,
        r => {
          const c = el('input', 'cfg-ctl');
          c.type = 'checkbox';
          c.dataset.s = k;
          c.checked = OWN[k];
          c.onchange = () => {
            OWN[k] = c.checked;
            MUSIC.unlock();
            persist();
            sound();
          };
          ctl.push(c);
          r.append(c);
        },
        true
      );
    const vol = (label, k) =>
      line(label, r => {
        const c = el('input', 'cfg-ctl'),
          o = el('span', 'cfg-val', String(OWN[k]));
        Object.assign(c, { type: 'range', min: 0, max: 100, step: 1, value: OWN[k] });
        c.oninput = () => {
          OWN[k] = +c.value;
          o.textContent = c.value;
          persist();
        };
        ctl.push(c);
        r.append(c, o);
      });
    tick('Music', 'music');
    vol('Music volume', 'musicVol');
    tick('Radio chatter', 'radio');
    vol('Radio volume', 'radioVol');
    tick('Orders answered by voice', 'voice');
    box.append(note);
    const sound = () => {
      const none = MUSIC.state === 'none';
      for (const c of ctl) {
        c.disabled = none;
        if (none && c.type === 'checkbox') c.checked = false;
      }
      note.textContent = none
        ? 'No sound files in this copy.'
        : 'Starts at the first click on the page. A file of your own, or the demo beat, silences it.';
    };
    MUSIC.told = sound;
    sound();
  }
  line(
    'Demo beat',
    r => {
      const c = el('input', 'cfg-ctl');
      c.type = 'checkbox';
      c.checked = DEMO.on;
      c.onchange = () => {
        DEMO.on = c.checked;
        AUD.demo = DEMO.on ? DEMO.bpm : 0;
        persist();
      };
      r.append(c);
    },
    true
  );
  line('Tempo, BPM', r => {
    const c = el('input', 'cfg-ctl'),
      o = el('span', 'cfg-val', String(DEMO.bpm));
    Object.assign(c, { type: 'range', min: 70, max: 180, step: 1, value: DEMO.bpm });
    c.oninput = () => {
      DEMO.bpm = +c.value;
      o.textContent = c.value;
      if (DEMO.on) AUD.demo = DEMO.bpm;
      persist();
    };
    r.append(c, o);
  });
  /* an audio file, analysed with Web Audio into the 128 bins Wallpaper Engine gives (64 log-spaced bands a channel, 0..1, ~30 a second) */
  const FA = FILE_AUDIO,
    pickIn = el('input');
  pickIn.type = 'file';
  pickIn.accept = 'audio/*';
  pickIn.style.display = 'none';
  const pickBtn = el('button', 'cfg-btn', 'PLAY AN AUDIO FILE…'),
    nameEl = el('div', 'cfg-file', 'No file loaded');
  const prog = el('div', 'cfg-prog'),
    progBar = el('i');
  prog.append(progBar);
  const ctl = el('div', 'cfg-player'),
    playBtn = el('button', null, '▶ PLAY'),
    stopBtn = el('button', null, '■ STOP');
  ctl.append(playBtn, stopBtn);
  box.append(pickIn, pickBtn, nameEl, prog, ctl);
  line('Volume', r => {
    const c = el('input', 'cfg-ctl'),
      o = el('span', 'cfg-val', '80');
    Object.assign(c, { type: 'range', min: 0, max: 100, step: 1, value: 80 });
    c.oninput = () => {
      o.textContent = c.value;
      if (FA.el) FA.el.volume = c.value / 100;
    };
    r.append(c, o);
    FA.volCtl = c;
  });
  box.append(
    el(
      'div',
      'cfg-note',
      "With music a fight's guns fire on the beat, and with no enemy about the group holds a drill on simulated rounds to it. The file stays on this device; it is played only while the page is open."
    )
  );
  pickBtn.onclick = () => pickIn.click();
  pickIn.onchange = () => {
    const f = pickIn.files && pickIn.files[0];
    if (!f) return;
    if (FA.el) {
      FA.el.pause();
      URL.revokeObjectURL(FA.el.src);
    }
    if (!FA.ctx) FA.ctx = new (window.AudioContext || window.webkitAudioContext)();
    const a = new Audio(URL.createObjectURL(f));
    a.loop = true;
    a.volume = FA.volCtl.value / 100;
    const src = FA.ctx.createMediaElementSource(a);
    FA.an = analyserFor(FA.ctx);
    src.connect(FA.an);
    FA.an.connect(FA.ctx.destination);
    FA.bins = new Uint8Array(FA.an.frequencyBinCount);
    FA.el = a;
    a.onplay = () => {
      FA.playing = true;
      playBtn.textContent = '❚❚ PAUSE';
    };
    a.onpause = a.onended = () => {
      FA.playing = false;
      playBtn.textContent = '▶ PLAY';
    };
    nameEl.textContent = f.name;
    FA.ctx.resume();
    a.play();
  };
  playBtn.onclick = () => {
    if (!FA.el) return pickIn.click();
    FA.ctx.resume();
    FA.el.paused ? FA.el.play() : FA.el.pause();
  };
  stopBtn.onclick = () => {
    if (FA.el) {
      FA.el.pause();
      FA.el.currentTime = 0;
    }
  };
  prog.onclick = e => {
    if (FA.el && FA.el.duration) {
      const r = prog.getBoundingClientRect();
      FA.el.currentTime = ((e.clientX - r.left) / r.width) * FA.el.duration;
    }
  };
  setInterval(() => {
    if (FA.el && FA.el.duration) progBar.style.width = ((FA.el.currentTime / FA.el.duration) * 100).toFixed(1) + '%';
    if (!FA.playing || !FA.an) return;
    AUD.feed(bandsOf(FA.an, FA.bins, FA.ctx.sampleRate));
  }, 33);

  /* the app: installed from here where the browser hands the question over, else from its own menu */
  const appSec = el('div', 'cfg-sec', 'App'),
    appBtn = el('button', 'cfg-btn'),
    appNote = el(
      'div',
      'cfg-note',
      'Once installed it opens full screen with its own icon and works offline after the first run.'
    );
  appBtn.onclick = () => {
    appInstall();
    setTimeout(app, 500);
  };
  body.append(appSec, appBtn, appNote);
  function app() {
    const show = APP.on && !APP.installed;
    for (const e of [appSec, appBtn, appNote]) e.style.display = show ? '' : 'none';
    appBtn.disabled = !APP.ask;
    appBtn.textContent = APP.ask ? 'INSTALL AS AN APP' : 'INSTALL: IN THE BROWSER’S MENU';
  }
  app();
  /* the save out and in (js/transfer.js), as MENU's SAVE card */
  if (typeof SAVEIO !== 'undefined') {
    body.append(el('div', 'cfg-sec', 'Save'));
    for (const [a, l] of SAVEIO.rows()) {
      const b = el('button', 'cfg-btn', l);
      b.dataset.io = a;
      b.onclick = () => SAVEIO.act(a);
      body.append(b);
    }
    body.append(el('div', 'cfg-note', SAVEIO.note()));
  }
  const reset = el('button', 'cfg-btn cfg-reset', 'RESET THE SETTINGS');
  reset.onclick = () => {
    store.clear();
    location.reload();
  };
  body.append(
    el('div', 'cfg-sec', 'Reset'),
    reset,
    el('div', 'cfg-note', 'Resets the settings only; your game is kept.')
  );
  function refresh() {
    for (const r of rows) r.row.style.display = !r.cond || r.cond(vals) ? '' : 'none';
  }
  refresh();
})();
