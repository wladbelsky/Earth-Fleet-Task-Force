'use strict';
/* ===== A save out of the game and into it (the user, 2026-12-20: "as Pit Wall has it, without the QR code") =====
   The code is EF1.<base64 of the save>.<checksum> (`SAVE.exportCode`, js/sim.js). In a browser: a file down and a file up, the clipboard
   both ways. In Wallpaper Engine (no file dialog, no keyboard): COPY tries the clipboard, and a code pasted into the "Import save code"
   property is taken in — once (`eftf.prop.savecode`), since Wallpaper Engine sends every property at each start. A code is always looked
   at first and asked about (`ask`) before it replaces the game; the present game is kept as a backup (`eftf.save.backup`), and the page
   starts again on the one imported, from the moment it is taken in (the time since it was exported is not worked out here: the game it came
   from had it). Where the buttons are: MENU's SAVE card (js/ui.js), and in a browser the settings (js/settings.js). */
const SAVEIO = {
  BACKUP: 'eftf.save.backup',
  PROP: 'eftf.prop.savecode',
  pend: null,
  input: null,
  toastEl: null,
  askEl: null,
  code: null,
  why(e) {
    return (
      {
        format: 'That is not a save code.',
        checksum: 'The save code is damaged: its checksum does not match.',
        state: 'The save code holds a game this version cannot run.'
      }[e] || 'The save could not be imported.'
    );
  },
  name() {
    const d = new Date(),
      p = n => String(n).padStart(2, '0');
    return `earth-fleet-save-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.txt`;
  },
  can() {
    return typeof SIM !== 'undefined' && SIM.on && !!SIM.S;
  },
  /* what a click can do here: [act, label] — files and pasting only where there is a file dialog and a keyboard */
  rows() {
    const we = CFG.we;
    return [
      we ? null : ['savefile', 'EXPORT TO A FILE'],
      we ? null : ['loadfile', 'IMPORT FROM A FILE'],
      ['savecopy', 'COPY THE SAVE CODE'],
      we ? null : ['loadpaste', 'IMPORT A COPIED CODE']
    ].filter(Boolean);
  },
  note() {
    return (
      (CFG.we
        ? 'To import here: paste a save code into the wallpaper’s “Import save code” property.'
        : 'A save moves between browsers, the installed app and Wallpaper Engine as a file or as a code.') +
      ' Importing keeps your present game as a backup.'
    );
  },
  act(a) {
    if (!this.can() && a.startsWith('save')) {
      this.say('There is no game to export.');
      return;
    }
    ({
      savefile: () => this.download(),
      loadfile: () => this.pick(),
      savecopy: () => this.copy(),
      loadpaste: () => this.paste()
    })[a]();
  },
  /* a line at the bottom of the screen for a few seconds: what came of it */
  say(text) {
    if (!this.toastEl) {
      const e = (this.toastEl = document.createElement('div'));
      e.id = 'toast';
      document.body.appendChild(e);
    }
    const e = this.toastEl;
    e.textContent = text;
    e.classList.add('on');
    clearTimeout(this.toastT);
    this.toastT = setTimeout(() => e.classList.remove('on'), 4500);
    return text;
  },
  download() {
    SAVE.write();
    const a = document.createElement('a'),
      url = URL.createObjectURL(new Blob([SAVE.exportCode()], { type: 'text/plain' }));
    a.href = url;
    a.download = this.name();
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    this.say(`Save exported to ${a.download}.`);
    return a.download;
  },
  async copy() {
    SAVE.write();
    const s = SAVE.exportCode();
    let ok = false;
    try {
      await navigator.clipboard.writeText(s);
      ok = true;
    } catch (e) {
      try {
        const t = document.createElement('textarea');
        t.value = s;
        t.style.position = 'fixed';
        t.style.opacity = '0';
        document.body.appendChild(t);
        t.select();
        ok = document.execCommand('copy');
        t.remove();
      } catch (e2) {
        ok = false;
      }
    }
    this.say(
      ok
        ? `Save code copied: ${s.length.toLocaleString('en-US')} characters.`
        : 'The save code could not be copied here.'
    );
    return ok;
  },
  pick() {
    if (!this.input) {
      const i = (this.input = document.createElement('input'));
      i.type = 'file';
      i.accept = '.txt,text/plain';
      i.id = 'saveFile';
      i.style.display = 'none';
      i.onchange = () => {
        const f = i.files && i.files[0];
        if (f)
          f.text().then(
            t => this.offer(t),
            () => this.say('That file could not be read.')
          );
      };
      document.body.appendChild(i);
    }
    this.input.value = '';
    this.input.click();
  },
  async paste() {
    let t = null;
    try {
      t = await navigator.clipboard.readText();
    } catch (e) {
      this.say('The clipboard cannot be read here: import a file instead.');
      return null;
    }
    return this.offer(t);
  },
  /* a code looked at; a good one is asked about before it replaces the game */
  offer(code) {
    const r = SAVE.importCode(code);
    if (!r.state) {
      this.say(this.why(r.error));
      return r;
    }
    this.ask(r.state, code);
    return r;
  },
  ask(S, code) {
    if (!this.askEl) {
      const e = (this.askEl = document.createElement('div'));
      e.id = 'ask';
      e.hidden = true;
      document.body.appendChild(e);
      e.addEventListener('click', ev => {
        const b = ev.target.closest('[data-a]');
        if (!b) return;
        e.hidden = true;
        if (b.dataset.a === 'yes' && this.code) this.take(this.code);
        this.code = null;
      });
    }
    const e = x => String(x == null ? '' : x).replace(/[&<>"'`]/g, ch => '&#' + ch.charCodeAt(0) + ';'),
      n = x => Number(x) || 0,
      R = SIM.RANKS,
      k = R.reduce((a, r, i) => (n(S.rating) >= r.at ? i : a), 0),
      L = (S.places && S.places[S.loc]) || LOCATIONS[S.loc],
      to = S.dest && ((S.places && S.places[S.dest]) || LOCATIONS[S.dest]),
      when = n(S.seen) ? new Date(n(S.seen)) : null; // everything from the code is text here, never markup
    this.code = code;
    this.askEl.innerHTML =
      `<div class="box"><b>IMPORT THIS SAVE?</b><p>${e(R[k].name)} · rating ${n(S.rating)} · budget ${Math.round(n(S.budget)).toLocaleString('en-US')} · ${(S.ships || []).length} ships</p>` +
      `<p>${to ? 'On the way to ' + e(to.name) : L ? 'At ' + e(L.name) : ''}${when ? ` · saved ${when.toISOString().slice(0, 10)} ${when.toTimeString().slice(0, 5)}` : ''}.</p>` +
      '<p class="dim">Your present game is kept as a backup.</p><div class="two"><button data-a="yes">IMPORT</button><button data-a="no">CANCEL</button></div></div>';
    this.askEl.hidden = false;
  },
  /* the game replaced: the present one kept, the new one written, the page started again on it */
  take(code) {
    const r = SAVE.importCode(code);
    if (!r.state) {
      this.say(this.why(r.error));
      return r;
    }
    const S = r.state;
    S.seen = Date.now();
    try {
      if (SIM.S) {
        SAVE.write();
        localStorage.setItem(this.BACKUP, localStorage.getItem(SAVE.KEY) || '');
      }
      localStorage.setItem(SAVE.KEY, JSON.stringify(S));
    } catch (e) {
      this.say('There is no room to keep the save here: nothing was changed.');
      return { error: 'room' };
    }
    SAVE.off = true; // (the game on the screen writes nothing more over it)
    this.say('Save imported.');
    this.restart();
    return r;
  },
  restart() {
    setTimeout(() => location.reload(), 600);
  },
  /* the "Import save code" property of Wallpaper Engine: a code not seen before is offered (tick, once the game is up) */
  prop(v) {
    this.pend = String(v == null ? '' : v);
  },
  tick() {
    if (this.pend === null || !this.can()) return;
    const code = this.pend.replace(/\s+/g, '');
    this.pend = null;
    if (!code) return;
    const key = code.length + ':' + code.slice(-8);
    let was = null;
    try {
      was = localStorage.getItem(this.PROP);
      localStorage.setItem(this.PROP, key);
    } catch (e) {
      /* asked again next time */
    }
    if (was !== key) this.offer(code);
  }
};
