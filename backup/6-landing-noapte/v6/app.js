/* Landing, night-to-morning transition, router, presenter keys */
let landed = false, cutNext = false;
function landing() {
  if (landed) return; landed = true; const L = $('#land'); $('[data-logo]', L).innerHTML = LOGO + '<b>SomnLens</b>';
  const tp = $('.top', L); addEventListener('scroll', () => tp.classList.toggle('on', scrollY > 10), { passive: true });
  Art.slot($('.globe', L)); Art.orb($('.globe canvas', L), 2, { px: 760 }); Art.pod($('.hw canvas', L), { px: 620 });
  $('.beam', L).innerHTML = [...Array(16)].map((_, i) => `<i style="left:${4 + i * 6}%;--d:${(1.6 + (i * 37 % 17) / 8).toFixed(2)}s;--o:-${(i * 53 % 29) / 10}s;${Art.still ? `top:${i * 31 % 70}%` : ''}"></i>`).join('');
  $('[data-h]', L).innerHTML = [['drop', 'MAX30102, pe deget', 'Oxigen estimat și puls, din lumină roșie și infraroșie'], ['layers', 'MPU6050, pe piept', 'Poziția corpului, din direcția gravitației'], ['chip', 'ESP32', 'Trimite semnalul brut, iar analiza rulează pe laptop']].map(r => `<li>${I(r[0])}<span><b>${r[1]}</b>${r[2]}</span></li>`).join('');
  // The landing always shows the demo nights, whatever the person has saved.
  setTimeout(() => {
    S.demo ||= C1.demo().map(C1.analyse); const D = S.demo.filter(n => n.source === 'demo'), a = D[0], b = D[D.length - 1], c = C1.compare(a, b);
    lanes($('[data-l]', L), b); posLab($('[data-p]', L), a, b, D); trendChart($('[data-t]', L), C1.trend(D, a.share), { h: 280 });
    renderCard({ card: 'EventList', props: { date: b.date, events: C1.top(b) } }, $('[data-g]', L));
    $$('.pick button', L).forEach(x => x.onclick = () => {
      $$('.pick button', L).forEach(y => y.setAttribute('aria-pressed', y === x));
      $('.say', L).innerHTML = x.dataset.n === 'b' ? `Așa pare, și așa ar spune o medie. Dar pe 15 decembrie persoana a stat pe spate doar ${p0(b.share)}% din timp, față de ${p0(a.share)}%. În fiecare poziție, oxigenul i-a scăzut <b>mai des</b>.` : `Ai dreptate, deși numărul e mai mare. Pe 15 decembrie persoana a stat mai puțin pe spate, iar asta a ascuns că oxigenul îi scade <b>mai des în fiecare poziție</b>.`;
      $('[data-lab]', L).innerHTML = `<div class="card">${leg(a.date, b.date)}${bars([['Spate', a.rate.spate, 's1'], ['', b.rate.spate, 's2'], ['Lateral', a.rate.lateral, 's1'], ['', b.rate.lateral, 's2'], ['Ajustat', c.a, 's1'], ['', c.b, 's2']])}<p class="sm">Ajustat înseamnă: ambele nopți, recalculate cu ${p0(c.share)}% din timp pe spate.</p></div>`; $('.rev', L).classList.add('on');
    });
    Peaks.draw($('.peaks canvas', L), 'night'); setTimeout(() => Peaks.get('day'), 300);
  }, 30);
}

/* ---------- night to morning ---------- */
let dawnOn = false;
async function dawn(go) {
  if (dawnOn) return; if (Art.still) return go(); dawnOn = true;
  const d = document.createElement('div'); d.className = 'dawn'; d.setAttribute('aria-hidden', 'true'); d.innerHTML = '<i class="n"></i><i class="v"></i><i class="p"></i><b><canvas></canvas><i></i></b><canvas class="m"></canvas>';
  const g = $('#land .globe'), r = g.getBoundingClientRect(), vis = r.bottom > 0 && r.top < innerHeight, img = $('.slot-img', g), src = img || $('canvas', g), q = $('b', d), z = vis ? r.width : Math.min(360, innerWidth * .6), x = vis ? r.left : (innerWidth - z) / 2, y = vis ? r.top : innerHeight * .7, cv = $('canvas', q);
  cv.width = cv.height = 760; try { cv.getContext('2d').drawImage(src, 0, 0, 760, 760); } catch { } Object.assign(q.style, { left: x + 'px', top: y + 'px', width: z + 'px', height: z + 'px' });
  Peaks.draw($('.m', d), 'day'); document.body.append(d); await new Promise(requestAnimationFrame);
  const an = (s, k, o) => $(s, d).animate(k, { duration: 1150, easing: 'cubic-bezier(.45,.05,.25,1)', fill: 'both', ...o }), tx = innerWidth * .62 - (x + z / 2), ty = innerHeight * .24 - (y + z / 2);
  const A = [an('.v', [{ opacity: 0 }, { opacity: 1, offset: .45 }, { opacity: 1 }]), an('.p', [{ opacity: 0 }, { opacity: 0, offset: .4 }, { opacity: 1 }]), an('b', [{ transform: 'none' }, { transform: `translate(${tx}px,${ty}px) scale(.4)` }]), an('b>i', [{ opacity: 0 }, { opacity: 0, offset: .3 }, { opacity: 1 }]), an('.m', [{ transform: 'translateY(75%)' }, { transform: 'none' }])];
  let skip; const stop = new Promise(ok => { skip = ok; addEventListener('pointerdown', ok, { once: true }); addEventListener('keydown', ok, { once: true }); });
  await Promise.race([stop, Promise.all(A.map(a => a.finished))]); removeEventListener('pointerdown', skip); removeEventListener('keydown', skip); A.forEach(a => a.finish());
  go(); await new Promise(requestAnimationFrame); const out = d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, easing: 'ease-out', fill: 'both' }); await out.finished.catch(() => { }); d.remove(); dawnOn = false;
}

/* ---------- router: any page key opens the app, everything else is the landing ---------- */
function nav(k, force) { const h = '#' + k; if (location.hash === h) { if (force !== false) route(); } else location.hash = h; }
function theme(night) { document.body.classList.toggle('night', night); }
function route() {
  const k = location.hash.slice(1), P = Pages[k], L = $('#land'), A = $('#app'); Tip.hide(); $$('dialog').forEach(d => d.close());
  if (!P) { document.body.dataset.page = ''; theme(true); const was = L.hidden; L.hidden = false; A.hidden = true; $('#view').innerHTML = ''; landing(); document.title = 'SomnLens: ce se schimbă când dormi'; if (was) (k && document.getElementById(k) || document.body).scrollIntoView({ behavior: 'instant' }); return; }
  if (!S.seen && k !== 'start') return location.replace('#start');
  document.body.dataset.page = k; theme(!!P.night); L.hidden = true; A.hidden = false; A.classList.toggle('bare', !!P.bare || !!P.night);
  const on = P.p || k; $$('.nav a').forEach(a => a.getAttribute('href') === '#' + on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  $('.demo').innerHTML = `${S.set === 'demo' ? 'Nopți demo, simulate.<br>' : ''}Nu este un diagnostic.<br><a href="#nopti">Datele tale</a>`;
  const v = $('#view'); v.innerHTML = ''; P.r(v); scrollTo({ top: 0, behavior: 'instant' }); document.title = P.t + ' · SomnLens';
  $(`.nav a[href="#${on}"]`)?.scrollIntoView({ block: 'nearest', inline: 'center' });
}
const openApp = () => dawn(() => { $('#land').hidden = true; nav(S.seen ? 'azi' : 'start'); route(); });

/* ---------- presenter mode: ?demo ---------- */
function presenter() {
  const page = k => { if (location.hash !== '#' + k) { location.hash = k; route(); } }, land = () => { if (document.body.dataset.page) { history.replaceState(null, '', location.pathname + location.search); route(); } }, to = s => $(s).scrollIntoView({ behavior: Art.still ? 'instant' : 'smooth' });
  const D = () => { S.set === 'demo' || S.use('demo'); S.pick(S.demo.findLast(n => n.source === 'demo').id); };
  const T = [['Prima pagină', () => { land(); scrollTo(0, 0); }], ['Care noapte a fost mai bună?', () => { land(); $('.rev').classList.remove('on'); $$('.pick button').forEach(b => b.setAttribute('aria-pressed', false)); to('#ghiceste'); }], ['Răspunsul', () => { land(); to('#ghiceste'); $('.pick [data-n=b]').click(); }],
    ['Dimineața', () => { D(); document.body.dataset.page ? page('azi') : openApp(); }], ['Cea mai adâncă scădere', () => { D(); page('noaptea'); $('[data-e]').click(); }], ['Aceeași poziție', () => { D(); page('pozitii'); }], ['Direcția', () => { D(); page('tendinte'); }],
    ['Semnal live, simulat', () => { page('inregistrare'); if (Dev.state !== 'live') Dev.simulate(); }], ['Asistentul', () => { if (Dev.kind === 'sim' && !Dev.rec) Dev.close(); D(); page('asistent'); S.ask(ANS[0].q); }], ['Raportul', () => { D(); page('rapoarte'); }]];
  let i = 0; const b = document.body.appendChild(Object.assign(document.createElement('div'), { className: 'pres off' })), show = () => { b.innerHTML = `<b>${i + 1}/${T.length}</b> ${T[i][0]}<span>← → pași · R de la capăt · H ascunde bara</span>`; }; show();
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.altKey || e.metaKey || /INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName) || $('dialog[open]') || dawnOn) return; const k = e.key;
    if (k === 'h' || k === 'H') b.classList.toggle('off'); else if (k === 'r' || k === 'R') { history.replaceState(null, '', location.pathname + location.search); location.reload(); }
    else if ((k === 'ArrowRight' || k === 'PageDown') && i < T.length - 1) { e.preventDefault(); i++; show(); T[i][1](); } else if ((k === 'ArrowLeft' || k === 'PageUp') && i) { e.preventDefault(); i--; show(); T[i][1](); }
  });
}

(async () => {
  const gs = [...new Set(Object.values(Pages).map(p => p.g).filter(Boolean))];
  document.body.insertAdjacentHTML('beforeend', `<div class="app" id="app" hidden><aside class="side"><a class="logo" href="#sus">${LOGO}<b>SomnLens</b></a><nav class="nav" aria-label="Pagini">${gs.map(g => `<div><h6>${g}</h6>${Object.entries(Pages).filter(([, p]) => p.g === g).map(([k, p]) => `<a href="#${k}">${I(p.i)}<span>${p.t}</span></a>`).join('')}</div>`).join('')}</nav><p class="demo"></p></aside><main id="view" tabindex="-1"></main></div><button type="button" class="recp" hidden data-go="inregistrare"></button>`);
  theme(!Pages[location.hash.slice(1)]); await S.load();
  document.addEventListener('click', async e => {
    const t = e.target.closest('[data-go],[data-open],[data-import],[data-demo]'), m = $('.mn[open]'); if (m && !m.contains(e.target)) m.open = false; if (!t) return; const d = t.dataset;
    if ('go' in d) nav(d.go); else if ('open' in d) openApp(); else if ('import' in d) pickFile(); else { await S.use('demo'); nav('azi', true); }
  });
  addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); const x = e.dataTransfer.files[0]; if (x && S.seen && document.body.dataset.page) importFile(x); });
  const rp = $('.recp'); Dev.on(() => { rp.hidden = !Dev.rec || document.body.dataset.page === 'inregistrare'; if (Dev.rec) rp.textContent = 'Se înregistrează · ' + hms((Date.now() - Dev.rec.start) / 1000); });
  addEventListener('hashchange', () => { if (!dawnOn) { route(); rp.hidden = !Dev.rec || document.body.dataset.page === 'inregistrare'; } }); route(); if (DEMO) presenter();
  // A night cut short by a crash or a closed lid was autosaved. Say so once.
  const open = S.mine.filter(n => n.open); for (const n of open) { delete n.open; await DB.put(raw(n)); } if (open.length) toast(`Am recuperat înregistrarea din ${open[0].date}: ${f(open[0].usable)} ore utile.`);
})();
