/* Somn: the alarm wheel, the countdown that runs all night, and the alarm itself.
   The end time is a date, not a counter, so a reload or a sleeping tab never shifts it. */
const Bell = { ctx: null, unlock() { try { this.ctx ||= new (window.AudioContext || window.webkitAudioContext)(); this.ctx.resume(); } catch { } }, get ready() { return this.ctx?.state === 'running'; } };
const Sleep = {
  on: null, ringing: false, h: 7, m: 0, mode: 'bland', last: null, WINDOW: 30, SNOOZE: 9,
  get sensor() { return Dev.state === 'live'; }, get soft() { return this.sensor || DEMO; },
  async load() { const p = await DB.meta('alarma', null); if (p) Object.assign(this, p); const t = await DB.meta('timer', null); if (!t) return; this.on = t; const now = Date.now();
    // The page was closed for long: keep the night up to the alarm instead of ringing hours later.
    if (t.alarm ? now - t.alarm > 36e5 : now - t.start > 576e5) { this.on = null; DB.set('timer', null); if (t.alarm) { await this.keep(t.start, t.alarm); return 'Pagina a fost închisă în timpul nopții. Am păstrat timpul până la ora alarmei.'; } return; }
    this.run(); },
  prefs() { DB.set('alarma', { h: this.h, m: this.m, mode: this.mode }); },
  begin() { Bell.unlock(); const now = Date.now(); this.on = { start: now, alarm: this.mode === 'fara' ? null : C1.alarmAt(this.h, this.m, now), soft: this.mode === 'bland' }; this.prefs(); DB.set('timer', this.on); this.run(); this.lock(); },
  run() { clearInterval(this.tick); this.last = null; this.tick = setInterval(() => this.check(), 1000); },
  async lock() { try { this.wl = await navigator.wakeLock?.request('screen'); } catch { } },
  // Soft mode rings at the first movement inside the window. Without a sensor it waits for the exact time.
  check() {
    if (!this.on) return; const now = Date.now(), a = this.on.alarm, L = Dev.proc?.live; let moved = false;
    if (this.sensor && L) { moved = L.contact === 'motion' || !!this.last && !!L.pos && L.pos !== this.last; if (L.pos) this.last = L.pos; }
    if (a && !this.ringing && (now >= a || this.on.soft && moved && now >= a - this.WINDOW * 6e4)) this.ring();
    Dev.emit();
  },
  ring() { this.ringing = true; const beep = () => { navigator.vibrate?.([300, 200, 300]); const c = Bell.ctx; if (!c || c.state !== 'running') return; this.vol = Math.min(.5, (this.vol || .06) * 1.18); [523, 659, 784].forEach((hz, i) => { const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + i * .28; o.frequency.value = hz; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(this.vol, t + .04); g.gain.exponentialRampToValueAtTime(.001, t + .9); o.connect(g).connect(c.destination); o.start(t); o.stop(t + 1); }); }; this.vol = 0; beep(); this.bell = setInterval(beep, 2000); if (document.body.dataset.page !== 'inregistrare') nav('inregistrare'); },
  hush() { clearInterval(this.bell); this.ringing = false; },
  snooze() { this.hush(); Object.assign(this.on, { alarm: Date.now() + this.SNOOZE * 6e4, soft: false }); DB.set('timer', this.on); Dev.emit(); },
  cancel() { this.hush(); clearInterval(this.tick); this.on = null; DB.set('timer', null); this.wl?.release?.().catch(() => { }); this.wl = null; },
  async keep(from, to) { const z = { from, to }; S.sl.push(z); await DB.set('somn', S.sl); return z; },
  async end() {
    const t = this.on; this.cancel();
    if (DEMO) { await Dev.close(); await S.use('demo'); S.pick(S.demo.findLast(n => n.source === 'demo').id); toast('Noaptea simulată s-a încheiat. Vezi ultima noapte demo.'); return nav('jurnal', true); }
    if (Dev.rec) { const n = await Dev.stop(); await Dev.close(); if (n) { toast(`Noaptea de ${n.date} a fost salvată.`); return nav('jurnal', true); } } else if (Dev.state !== 'off') await Dev.close();
    if (Date.now() - t.start < 3e5) { toast('Sub 5 minute, nu am salvat nimic.'); return nav('somn', true); }
    const z = await this.keep(t.start, Date.now()); await S.use('mine'); S.slp = z; nav('jurnal', true);
  }
};
document.addEventListener('visibilitychange', () => { if (Sleep.on && !document.hidden) { Sleep.lock(); Sleep.check(); } });
const leftTo = ms => hm(Math.max(0, Math.ceil(ms / 6e4)) * 60), hhmm = ms => clock({ start: ms }, 0), win0 = (a, soft) => soft ? `Te trezim blând între ${hhmm(a - Sleep.WINDOW * 6e4)} și ${hhmm(a)}` : `Sună la ${hhmm(a)}`;
const MODES = [['bland', 'Blând'], ['fix', 'La oră fixă'], ['fara', 'Fără alarmă']];

// One column of the wheel. The values repeat, so it turns past midnight; it returns to the middle copy when it rests.
function wheel(el, vals, v, label, on) {
  const H = 64, K = vals.length, R = 5, p2 = x => String(x).padStart(2, '0'); let cur = vals.indexOf(v), t, typed = '', tt;
  el.innerHTML = `<div class="wl" tabindex="0" role="spinbutton" aria-label="${label}" aria-valuemin="${vals[0]}" aria-valuemax="${vals[K - 1]}">${Array(R).fill(vals).flat().map(x => `<span aria-hidden="true">${p2(x)}</span>`).join('')}</div>`;
  const w = el.firstChild, X = [...w.children], top = (i, b = 'instant') => w.scrollTo({ top: i * H, behavior: b }), mark = () => { const i = Math.round(w.scrollTop / H); X.forEach((x, k) => Math.abs(k - i) < 3 && x.classList.toggle('on', k === i)); return i; };
  const say = () => { w.setAttribute('aria-valuenow', vals[cur]); w.setAttribute('aria-valuetext', p2(vals[cur])); };
  const step = d => top(Math.round(w.scrollTop / H) + d, Art.still ? 'instant' : 'smooth');
  w.onscroll = () => { if (!w.isConnected) return; const i = mark(), c = (i % K + K) % K; if (c !== cur) { cur = c; say(); on(vals[cur]); } clearTimeout(t); t = setTimeout(() => { if (w.isConnected) { const m = K * (R >> 1) + cur; if (m !== i) { top(m); mark(); } } }, 160); };
  w.onkeydown = e => { if (e.key === 'ArrowUp') step(-1); else if (e.key === 'ArrowDown') step(1); else if (/^\d$/.test(e.key)) { typed = (typed + e.key).slice(-2); clearTimeout(tt); tt = setTimeout(() => { typed = ''; }, 1200); const n = vals.reduce((a, b) => Math.abs(b - typed) < Math.abs(a - typed) ? b : a); top(K * (R >> 1) + vals.indexOf(n)); } else return; e.preventDefault(); };
  w.onclick = e => { const i = X.indexOf(e.target); if (i >= 0) top(i, Art.still ? 'instant' : 'smooth'); };
  top(K * (R >> 1) + cur); mark(); say();
}
// The real moon of tonight, drawn from its age in the 29.53-day cycle.
function moonSvg(ms = Date.now()) {
  const p = ((ms - Date.UTC(2000, 0, 6, 18, 14)) / 864e5 / 29.530588853 % 1 + 1) % 1, k = Math.cos(p * 2 * Math.PI), r = 34, wax = p < .5;
  return `<svg class="moon" width="84" height="84" viewBox="0 0 84 84" aria-hidden="true"><circle cx="42" cy="42" r="${r}" fill="#23244c"/><path d="M42 ${42 - r}A${r} ${r} 0 0 ${wax ? 1 : 0} 42 ${42 + r}A${(Math.abs(k) * r).toFixed(1)} ${r} 0 0 ${(k > 0) === wax ? 0 : 1} 42 ${42 - r}" fill="#e9e6f5"/><g fill="#8f8bb5" opacity=".28"><circle cx="34" cy="32" r="6"/><circle cx="50" cy="46" r="8"/><circle cx="36" cy="56" r="4"/></g></svg>`;
}
// Threads of light. With a sensor their height follows the pulse signal, otherwise they breathe slowly.
function threads(c, sec) {
  const g = c.getContext('2d'); let last = 0, amp = .5;
  const dr = t => {
    if (!c.isConnected) return;
    if (t - last > 40 && !sec.classList.contains('dim') || !last) {
      last = t || 1; const W = c.clientWidth, H = c.clientHeight, k = devicePixelRatio || 1; if (c.width !== Math.round(W * k)) { c.width = Math.round(W * k); c.height = Math.round(H * k); } g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H);
      const w = Sleep.sensor ? Dev.proc.win : []; let to = .5 + .2 * Math.sin(t / 2600); if (w.length > 20) { const v = w.slice(-200).map(x => x[2]), lo = Math.min(...v), hi = Math.max(...v); to = .25 + .75 * (1 - (v[v.length - 1] - lo) / (hi - lo || 1)); } amp += (to - amp) * .18;
      const q = g.createLinearGradient(0, 0, W, 0); q.addColorStop(0, '#5B7CFA'); q.addColorStop(.5, '#e6e2ff'); q.addColorStop(1, '#f0689c'); g.strokeStyle = q; g.lineWidth = 1.2;
      for (let i = 0; i < 7; i++) { g.globalAlpha = i ? .5 - i * .05 : .95; g.beginPath(); for (let x = 0; x <= W; x += 4) { const u = x / W, e = Math.sin(Math.PI * u) ** 3; g.lineTo(x, H / 2 + e * H * .36 * amp * Math.sin(u * 9 + t / 1500 + i * .42) * (1 - i * .1)); } g.stroke(); } g.globalAlpha = 1;
    }
    if (!Art.still) requestAnimationFrame(dr);
  }; dr(0);
}

Object.assign(Pages, {
  somn: { t: 'Somn', i: 'moon', night: 1, r: el => {
    if (Sleep.on) { el.innerHTML = `<section class="wk0"><h1>Cronometrul merge</h1><p data-l></p><button type="button" class="btn pri go0" data-go="inregistrare">Deschide ceasul</button></section>`; const up = () => { $('[data-l]', el).textContent = Sleep.on?.alarm ? `${leftTo(Sleep.on.alarm - Date.now())} până la alarmă` : `De la ${hhmm(Sleep.on?.start ?? Date.now())}`; }; up(); onPage('somn', () => Sleep.on && up()); return; }
    el.innerHTML = `<section class="wk0"><h1 class="vh">Pune alarma și începe somnul</h1><div class="wheel"><div data-wh></div><b aria-hidden="true">:</b><div data-wm></div></div><p class="wkt" data-t aria-live="polite"></p>${seg('mode', MODES, Sleep.mode)}<button type="button" class="btn pri go0" data-begin>Pornește</button><a class="sen" href="#inregistrare"></a><p class="sm">Alarma sună doar cu pagina deschisă și ecranul pornit.</p></section>`;
    const t = $('[data-t]', el), draw = () => { const a = C1.alarmAt(Sleep.h, Sleep.m, Date.now()), b = Sleep.mode === 'bland', none = Sleep.mode === 'fara'; $('.wheel', el).classList.toggle('off', none); $('.wheel', el).inert = none;
      t.innerHTML = none ? 'Cronometrul merge până îl oprești' : `${win0(a, b && Sleep.soft)}<br><span>${leftTo(a - Date.now())} de acum${b && !Sleep.soft ? '<br>Trezirea blândă are nevoie de senzor' : ''}</span>`; $$('[data-mode]', el).forEach(x => x.setAttribute('aria-pressed', x.dataset.mode === Sleep.mode)); };
    wheel($('[data-wh]', el), [...Array(24).keys()], Sleep.h, 'Ora', v => { Sleep.h = v; draw(); }); wheel($('[data-wm]', el), [...Array(12).keys()].map(x => x * 5), Sleep.m, 'Minute', v => { Sleep.m = v; draw(); });
    $$('[data-mode]', el).forEach(b => b.onclick = () => { Sleep.mode = b.dataset.mode; Sleep.prefs(); draw(); });
    // Swiping under the wheel changes the mode too.
    let x0 = null; t.onpointerdown = e => { x0 = e.clientX; }; t.onpointerup = e => { if (x0 == null) return; const d = e.clientX - x0, i = MODES.findIndex(m => m[0] === Sleep.mode) + (d < -40 ? 1 : d > 40 ? -1 : 0); x0 = null; if (MODES[i] && MODES[i][0] !== Sleep.mode) { Sleep.mode = MODES[i][0]; Sleep.prefs(); draw(); } };
    const sen = () => { $('.sen', el).innerHTML = `${I('chip', 16)} ${DEMO && !Sleep.sensor ? 'Semnal simulat' : Sleep.sensor ? Dev.kind === 'sim' ? 'Simulare pornită' : 'Senzor conectat' : 'Fără senzor: doar timpul'}${I('chev', 15)}`; }; sen(); draw(); onPage('somn', sen);
    $('[data-begin]', el).onclick = async () => {
      if (Sleep.sensor && !DEMO) { if (Dev.okFor < 5) { toast('Așteaptă un contact bun înainte să începi.'); return nav('inregistrare'); } await Dev.start(); }
      if (DEMO && !Sleep.sensor) Dev.simulate(); Sleep.begin(); nav('inregistrare');
    };
  } },

  inregistrare: { t: 'Cronometru', p: 'somn', night: 1, bare: 1, r: el => {
    let st, dimT; const key = () => Dev.state + Dev.kind + !!Dev.rec + !!Sleep.on + Sleep.ringing;
    const stop = async () => { if (!Sleep.ringing && !await dialog('Oprești somnul?', `<p>${Dev.rec ? 'Noaptea se salvează și se analizează.' : DEMO ? 'Simularea se oprește.' : 'Se păstrează ora de culcare și ora de trezire.'}</p>`, 'Oprește')) return; if (Sleep.on) await Sleep.end(); };
    const draw = () => {
      st = key(); clearTimeout(dimT); const live = Dev.state === 'live', t = Sleep.on, err = Dev.err ? `<p class="pill warn">${I('alert', 15)} ${Dev.err}</p>` : '', vals = '<div class="lv"><div><b data-o></b><span>SpO₂ estimat</span></div><div><b data-h></b><span>puls</span></div><div><b data-p></b><span>poziție</span></div></div>';
      if (t) {
        el.innerHTML = `<section class="bedside clk0${Sleep.ringing ? ' ring' : ''}"><button type="button" class="ib back0" data-go="jurnal" aria-label="Înapoi la aplicație">${I('chev', 20)}</button><div class="bc">${moonSvg()}<h1 class="clk" data-c></h1>${Sleep.ringing ? '<p class="cd">Bună dimineața</p>' : t.alarm ? `<span class="pill">${win0(t.alarm, t.soft && Sleep.soft)}</span><p class="cd" data-cd></p>` : '<p class="cd" data-cd></p>'}<canvas class="thr" aria-hidden="true"></canvas>${live ? vals + (Dev.kind === 'sim' ? '<p class="sm">Semnal simulat.</p>' : '') : err + (Dev.rec ? connectBtns() : '')}
          ${Sleep.ringing ? `<div class="row"><button type="button" class="btn pri go0" data-end>Oprește</button><button type="button" class="btn go0" data-sn>Amână ${Sleep.SNOOZE} minute</button></div>` : `<button type="button" class="stopz" data-end>${I('chev', 20)}<span>Oprește</span></button>`}<p class="sm" data-snd></p></div></section>`;
        const sec = $('.clk0', el), wake = () => { sec.classList.remove('dim'); clearTimeout(dimT); if (!Sleep.ringing) dimT = setTimeout(() => sec.classList.add('dim'), 30000); }; sec.onpointerdown = () => { Bell.unlock(); wake(); }; sec.onpointermove = wake; sec.onfocusin = wake; wake(); threads($('.thr', el), sec);
        const b = $('[data-end]', el), sn = $('[data-sn]', el); if (sn) sn.onclick = () => Sleep.snooze(); b.onclick = () => { if (!b._up) stop(); b._up = false; };
        if (b.classList.contains('stopz')) { let y = null; b.onpointerdown = e => { y = e.clientY; b.setPointerCapture(e.pointerId); b.style.transition = 'none'; }; b.onpointermove = e => { if (y != null) b.style.translate = `0 ${Math.max(-90, Math.min(0, e.clientY - y))}px`; }; b.onpointerup = e => { const d = y == null ? 0 : e.clientY - y; y = null; b.style.transition = b.style.translate = ''; if (d < -10) { b._up = true; setTimeout(() => { b._up = false; }, 50); } if (d < -50) stop(); }; b.onpointercancel = () => { y = null; b.style.transition = b.style.translate = ''; }; }
        bindCon(el); up(); return;
      }
      el.innerHTML = `<section class="bedside"><div class="bc">${!live ? `<div class="ava lg" aria-hidden="true"><canvas></canvas></div><h1>Pregătit pentru noapte</h1><p>Prinde clema pe deget și senzorul de poziție pe piept, apoi conectează placa la laptop.</p>${err}${connectBtns()}<button type="button" class="btn" data-go="somn">Înapoi</button>` : `<span class="pill" data-ct></span><h1 class="clk" data-c></h1><p>Verific semnalul</p><canvas class="ppg" height="110" aria-hidden="true"></canvas>${vals}<div class="row"><button type="button" class="btn pri" data-start disabled>Aștept un contact bun</button><button type="button" class="btn" data-off>Renunță</button><button type="button" class="btn" data-go="somn">Înapoi la alarmă</button></div><p class="sm">${Dev.kind === 'sim' ? 'Semnal simulat, în timp real. Se păstrează separat, la nopțile demo.' : 'Înregistrarea poate începe după cinci secunde de contact bun. Ține laptopul la priză, cu capacul deschis.'}</p>`}</div></section>`;
      bindCon(el); if (!live) Art.orb($('.ava canvas', el), 2, { px: 240 }); else wave($('.ppg', el));
      const a = $('[data-start]', el), o = $('[data-off]', el); if (a) a.onclick = async () => { Sleep.begin(); await Dev.start(); }; if (o) o.onclick = () => Dev.close(); up();
    };
    const up = () => {
      const s = (q, v) => { const x = $(q, el); if (x && x.textContent !== v) x.textContent = v; }, L = Dev.proc?.live, ok = L?.contact === 'ok', t = Sleep.on, now = Date.now(); s('[data-c]', hhmm(now));
      if (t) { s('[data-cd]', t.alarm ? `${leftTo(t.alarm - now)} până la alarmă` : `De ${leftTo(now - t.start)}`); s('[data-snd]', t.alarm && !Bell.ready ? 'Atinge ecranul o dată, ca alarma să poată suna.' : Dev.rec ? 'Se salvează la fiecare 30 de secunde. Ține laptopul la priză, cu capacul deschis.' : 'Ține ecranul pornit și telefonul la încărcat.'); }
      if (!L) return; s('[data-ct]', CT[L.contact]); $('[data-ct]', el)?.classList.toggle('warn', !ok); s('[data-o]', ok ? f(liveO2(L)) + '%' : '–'); s('[data-h]', ok ? String(Math.round(L.hr)) : '–'); s('[data-p]', L.pos || '–');
      const a = $('[data-start]', el); if (a && Dev.okFor >= 5 && a.disabled) { a.disabled = false; a.textContent = 'Începe noaptea'; }
    };
    draw(); onPage('inregistrare', () => key() !== st ? draw() : up());
  } }
});
