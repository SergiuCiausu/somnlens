/* Landing, opening transition, router, phone navigation, presenter keys */
const FAQ = [['Îmi spune dacă am apnee?', 'Nu. Arată semnale care merită verificate. Diagnosticul îl pune medicul, după o investigație de somn.'], ['De ce nu ajunge media pe noapte?', 'La mulți oameni, respirația se înrăutățește când dorm pe spate. Dacă stai mai puțin pe spate, media scade chiar dacă în fiecare poziție stai mai prost.'], ['Cât de precis este senzorul?', 'Senzorul din prototip nu este calibrat clinic. Scăderile relative sunt mai sigure decât valoarea absolută a saturației. Următorul pas este o noapte în paralel cu un pulsoximetru certificat.'], ['Unde ajung datele mele?', 'Rămân în browserul tău. Le poți exporta sau șterge oricând, din pagina Nopțile mele.'], ['Îmi înregistrează vocea?', 'Nu. Prototipul nu are microfon.'], ['Ce fac dacă rezultatul arată bine, dar sunt obosit?', 'Mergi la medic. O noapte liniștită nu exclude apneea, iar oboseala de peste zi contează.']].map((x, i) => `<details ${i ? '' : 'open'}><summary>${x[0]}${I('plus', 18)}</summary><p>${x[1]}</p></details>`).join('');
let landed = false;
// Four landing layouts (land*.html) share this code. Each slot is filled only if the layout has it.
function landing() {
  if (landed) return; landed = true; const L = $('#land'), q = s => $(s, L), on = (s, fn) => { const x = q(s); if (x) fn(x); }; q('[data-logo]').innerHTML = LOGO + '<b>SomnLens</b>';
  const tp = q('.top'), bar = () => tp.classList.toggle('on', scrollY > 10); addEventListener('scroll', bar, { passive: true }); bar();
  // On a phone each step carries its own picture. On wide screens the pictures share one pane that follows the text.
  on('.story', () => {
    const li = $$('.story>ol>li', L), vz = $$('.vz', L), wide = matchMedia('(min-width:900px)'), place = () => vz.forEach((v, i) => (wide.matches ? q('.pane') : li[i]).append(v)); place(); wide.onchange = place;
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { const i = li.indexOf(e.target); li.forEach((x, j) => x.classList.toggle('on', i === j)); vz.forEach((x, j) => x.classList.toggle('on', i === j)); } }), { rootMargin: '-48% 0px -48%' }); li[0].classList.add('on'); li.forEach(x => io.observe(x));
  });
  Art.slot(q('.orb')); Art.orb(q('.orb canvas'), 0, { px: phone.matches ? 520 : 760 }); on('[data-pod]', x => Art.pod(x, { px: phone.matches ? 420 : 560 }));
  // App screens: one picture at a time, arrow keys move between tabs.
  on('[role=tablist]', tl => {
    const T = $$('[role=tab]', tl), pick = (i, go) => { T.forEach((x, j) => { x.setAttribute('aria-selected', i === j); x.tabIndex = i === j ? 0 : -1; document.getElementById(x.getAttribute('aria-controls')).hidden = i !== j; }); if (go) T[i].focus(); };
    q('[data-same]').src = q('.hero .ph1 img').src; T.forEach((x, i) => { x.onclick = () => pick(i); x.onkeydown = e => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); pick((i + d + T.length) % T.length, true); } }; }); pick(0);
  });
  on('[data-f]', x => x.innerHTML = FAQ);
  // The landing always shows the demo nights, whatever the person has saved, and every figure comes from the same code as the app.
  S.demo ||= C1.demo().map(C1.analyse); const D = S.demo.filter(n => n.source === 'demo'), a = D[0], b = D[D.length - 1], c = C1.compare(a, b), T = C1.trend(D, a.share), up = (x, y) => sgn(Math.round((y / x - 1) * 100));
  const V = { obs: f(b.odi) + ' pe oră', adj: f(c.b) + ' pe oră', share: p0(b.share) + '%', share0: p0(a.share) + '%', o0: f(a.odi), o1: f(b.odi), a0: f(c.a), a1: f(c.b), used: T.used, d0: a.date, d1: b.date }; $$('[data-v]', L).forEach(x => x.textContent = V[x.dataset.v]);
  const lab = () => on('[data-lab]', x => x.firstChild || posLab(x, a, b, D));
  $$('.pick button', L).forEach(x => {
    const n = x.dataset.n === 'a' ? a : b; $('span', x).textContent = n.date; $('.big', x).innerHTML = f(n.odi) + '<small>/h</small>';
    x.onclick = () => {
      $$('.pick button', L).forEach(y => y.setAttribute('aria-pressed', y === x));
      q('.say').innerHTML = n === b ? `Așa pare, și așa ar spune o medie. Dar pe ${b.date} persoana a stat pe spate doar ${p0(b.share)}% din timp, față de ${p0(a.share)}%. În fiecare poziție, oxigenul i-a scăzut <b>mai des</b>.` : `Ai dreptate, deși numărul e mai mare. Pe ${b.date} persoana a stat mai puțin pe spate, iar asta a ascuns că oxigenul îi scade <b>mai des în fiecare poziție</b>.`;
      q('.rev').classList.add('on'); L.classList.add('picked'); lab();
    };
  });
  setTimeout(() => {
    on('.hills canvas', x => Peaks.draw(x, 'day')); on('.slp3', x => sleeper(x, b)); L.classList.add('drawn'); on('.end .sky canvas', x => Peaks.draw(x, 'day')); on('.end .ridge', x => ridge(x, b)); if (!q('.pick')) lab();
    on('[data-t]', x => trendChart(x, T, { h: phone.matches ? 250 : +x.dataset.t || 300, notes: false, same: true })); on('[data-l]', x => lanes(x, { ...b, snore: null }, { from: 5400, to: 9000 }));
    on('[data-cols]', x => backChart(x, D, 270)); on('[data-story]', x => storyScene(x, D, T, a, b));
    on('[data-c]', x => x.innerHTML = `<h4>Raport pentru medic</h4>${bars([[a.short, c.a, 's1'], [b.short, c.b, 's2']])}<ul class="chk"><li>${I('check', 16)}Rate pe poziții, ${D.length} nopți</li><li>${I('check', 16)}Ore cu semnal bun</li><li>${I('check', 16)}Limitele metodei</li></ul>`);
    on('[data-g]', x => renderCard({ card: 'PositionCompare', props: { dateA: a.date, dateB: b.date, rateA: a.rate, rateB: b.rate, adjustedA: c.a, adjustedB: c.b } }, x));
    on('[data-j]', x => x.innerHTML = `<div class="row">${TAGS.slice(0, 4).map((t, i) => `<span class="chip"${i === 2 ? ' style="background:var(--pri);color:#fff"' : ''}>${t}</span>`).join('')}</div>${Object.entries(Data.journal).map(([k, j]) => `<div class="jr"><b>${+k.slice(8)} dec.</b><span>${j.tags.join(', ')}</span><em>oboseală ${j.e}/5</em></div>`).join('')}`);
    on('[data-r]', x => x.innerHTML = `<div class="ph"><b>SomnLens</b><span>${a.short} – ${b.short}</span></div><p class="h">Rezumat de monitorizare nocturnă</p><table><tbody><tr><td>Pe spate</td><td>${f(a.rate.spate)}</td><td>${f(b.rate.spate)}</td><td>${up(a.rate.spate, b.rate.spate)}</td></tr><tr><td>Pe o parte</td><td>${f(a.rate.lateral)}</td><td>${f(b.rate.lateral)}</td><td>${up(a.rate.lateral, b.rate.lateral)}</td></tr><tr class="hl"><td>Ajustat la ${p0(c.share)}% pe spate</td><td>${f(c.a)}</td><td>${f(c.b)}</td><td>${sgn(c.pct)}</td></tr></tbody></table>`);
  }, 30);
}

// The hero: a person asleep, turning as the latest demo night's JSON says. The whole night passes in 45 seconds. Without WebGL the box goes away.
let Hero = null;
function sleeper(el, n) {
  const box = $('[data-body]', el), bar = $('[data-bar]', el), txt = $('[data-now]', el), btn = $('button', el), cls = p => p === 'spate' ? 'p-back' : p === 'ridicat' || p === 'necunoscut' ? 'p-none' : 'p-side', say = { spate: 'pe spate', 'stânga': 'pe stânga', dreapta: 'pe dreapta', 'față': 'pe burtă', ridicat: 'în picioare', necunoscut: 'poziție necunoscută' };
  bar.innerHTML = n.pos.map(g => `<i class="${cls(g.p)}" style="flex-grow:${g.to - g.from}"></i>`).join('') + '<b></b>'; let old = '';
  const show = (s, p) => { bar.lastChild.style.left = s / n.n * 100 + '%'; const t = `<b>${clock(n, Math.floor(s / 300) * 300)}</b> ${say[p]}`; if (t !== old) txt.innerHTML = old = t; };
  const gone = () => { el.hidden = true; Hero = null; };
  try { Hero = Sleep3D.mount(box, { positions: n.pos, duration: n.n, start: n.start, drops: n.events.map(e => e.at), play: 45, onTime: show, fail: gone }); } catch (e) { console.warn('Sleep3D', e.message); return gone(); }
  const at = Art.still ? n.pos.find(g => g.p === 'spate')?.from || 0 : 0; Hero.seek(at); show(at, C1.posAt(n, at)); btn.hidden = Art.still;
  const set = on => { Hero?.[on ? 'play' : 'pause'](); btn.setAttribute('aria-label', on ? 'Oprește animația' : 'Pornește animația'); btn.dataset.on = on; }; btn.onclick = () => set(btn.dataset.on !== 'true'); set(!Art.still);
}

// The story scene. Its figures are the same trend the app draws.
function storyScene(el, D, T, a, b) {
  const hi = Math.ceil(Math.max(...T.pts.flatMap(p => [p.obs || 0, p.adj || 0])) / 4) * 4;
  Scene = UI.story(el, $$('#land .beat'), { hi, first: a.short, last: b.short, pts: T.pts.map(p => ({ day: p.day, obs: p.obs, adj: p.adj, share: p.share })), t: { obs: 'observat', adj: ['la aceeași', 'poziție'], back: ['timp pe', 'spate'] } }, Art.still);
}
let Scene = null;

/* ---------- opening the app: the sphere sinks into the night's graph while its line draws. The app is live underneath from the first frame. ---------- */
function openApp() {
  const g = $('#land .orb'), r = g.getBoundingClientRect(), vis = !Art.still && !g.closest('[hidden]') && r.bottom > 80 && r.top < innerHeight - 80; let fly;
  if (vis) { fly = document.createElement('div'); fly.className = 'fly'; fly.setAttribute('aria-hidden', 'true'); Object.assign(fly.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }); const cv = document.createElement('canvas'); cv.width = cv.height = 600; try { cv.getContext('2d').drawImage($('.slot-img', g) || $('canvas', g), 0, 0, 600, 600); } catch { } fly.append(cv); }
  history.pushState(null, '', '#' + (S.seen ? 'azi' : 'start')); route(); if (Art.still) return;
  const out = 'cubic-bezier(.23,1,.32,1)', io = 'cubic-bezier(.77,0,.175,1)', an = (el, k, o) => el?.animate(k, { duration: 420, easing: out, fill: 'backwards', ...o }), V = $('#view'), box = $('.night,.relief,.fr', V);
  an($('.sky canvas', V), [{ transform: 'translateY(9%) scale(1.06)' }, { transform: 'none' }], { duration: 760 });
  an($('.ridge svg', V), [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 720, easing: io });
  [$('.fr', V), $('.fnd', V), $('.side'), $('.tabs'), ...$$('#view>.g4>*,#view>.g2>*', V)].filter(Boolean).slice(0, 9).forEach((el, i) => an(el, [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { delay: [40, 70, 70, 100, 125, 145, 165, 190, 210][i] }));
  if (!fly) return; document.body.append(fly); const t = box.getBoundingClientRect(), x = t.left + t.width * (phone.matches ? .86 : .5) - (r.left + r.width / 2), y = t.top + (phone.matches ? 26 : 92) - (r.top + r.height / 2);
  fly.animate([{ transform: 'none', opacity: 1 }, { opacity: 1, offset: .55 }, { transform: `translate(${x}px,${y}px) scale(.16)`, opacity: 0 }], { duration: 640, easing: io, fill: 'both' }).finished.catch(() => { }).then(() => fly.remove());
}

/* ---------- router: any page key opens the app, everything else is the landing ---------- */
function nav(k, force) { const h = '#' + k; if (location.hash === h) { if (force !== false) route(); } else location.hash = h; }
function theme(night) { document.body.classList.toggle('night', night); $('meta[name=theme-color]').content = night ? '#080917' : '#c3e1fb'; }
function route() {
  const k = location.hash.slice(1), P = Pages[k], L = $('#land'), A = $('#app'); Tip.hide(); $$('dialog').forEach(d => d.close());
  if (!P) { document.body.dataset.page = ''; theme(false); const was = L.hidden; L.hidden = false; A.hidden = true; Pose3D.close(); $('#view').innerHTML = ''; landing(); document.title = 'SomnLens: vezi ce ascunde media'; if (was) (k && document.getElementById(k) || document.body).scrollIntoView({ behavior: 'instant' }); return; }
  if (!S.seen && k !== 'start') return location.replace('#start');
  document.body.dataset.page = k; theme(!!P.night); L.hidden = true; A.hidden = false; A.classList.toggle('bare', !!P.bare || !!P.night);
  const on = P.p || k; $$('.nav a,.tabs a').forEach(a => a.getAttribute('href') === '#' + on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); $('.tabs a[aria-current]') ? $('.tabs button').removeAttribute('aria-current') : $('.tabs button').setAttribute('aria-current', 'true');
  $('.demo').innerHTML = `${S.set === 'demo' ? 'Nopți demo, simulate.<br>' : ''}Nu este un diagnostic.<br><a href="#nopti">Datele tale</a>`;
  const v = $('#view'); Pose3D.close(); v.innerHTML = ''; P.r(v); scrollTo({ top: 0, behavior: 'instant' }); document.title = P.t + ' · SomnLens';
}
// Phone: the first group of the sidebar is the tab bar, everything else is in the sheet.
const TABS = ['azi', 'noaptea', 'pozitii', 'tendinte'];
function more() {
  const at = document.body.dataset.page, a = (k, i, t) => `<a href="#${k}" ${k === at ? 'aria-current="page"' : ''}>${I(i, 20)}${t}</a>`, grp = g => Object.entries(Pages).filter(([, p]) => p.g === g).map(([k, p]) => a(k, p.i, p.t)).join('');
  sheet(`<h3>Mai mult</h3><div class="more"><div><h6>Interpretare</h6><div>${grp('Interpretare')}</div></div><div><h6>Tu</h6><div>${grp('Tu')}</div></div><div><h6>Nopți</h6><div>${a('sumar', 'bed', 'Sumar')}${a('nopti', 'moon', 'Nopțile mele')}${a('inregistrare', 'play', 'Înregistrează')}</div></div></div><p class="demo">${S.set === 'demo' ? 'Nopți demo, simulate. ' : ''}Nu este un diagnostic. <a href="#sus">Pagina de prezentare</a></p>`);
}

/* ---------- presenter mode: ?demo ---------- */
function presenter() {
  const page = k => { if (location.hash !== '#' + k) { location.hash = k; route(); } }, land = () => { if (document.body.dataset.page) { history.replaceState(null, '', location.pathname + location.search); route(); } }, to = s => $(s).scrollIntoView({ behavior: Art.still ? 'instant' : 'smooth' });
  const D = () => { S.set === 'demo' || S.use('demo'); S.pick(S.demo.findLast(n => n.source === 'demo').id); };
  const T = [['Prima pagină', () => { land(); scrollTo(0, 0); }], ['Care noapte a fost mai bună?', () => { land(); $('.rev')?.classList.remove('on'); $('#land').classList.remove('picked'); $$('.pick button').forEach(b => b.setAttribute('aria-pressed', false)); to('#test'); }], ['Răspunsul', () => { land(); $('.pick') ? (to('#test'), $('.pick [data-n=b]').click()) : to('#raspuns'); }],
    ['Dimineața', () => { D(); document.body.dataset.page ? page('azi') : openApp(); }], ['Cea mai adâncă scădere', () => { D(); page('noaptea'); $('[data-e]').click(); }], ['Aceeași poziție', () => { D(); page('pozitii'); }], ['Direcția', () => { D(); page('tendinte'); }],
    ['Semnal live, simulat', () => { page('inregistrare'); if (Dev.state !== 'live') Dev.simulate(); }], ['Asistentul', () => { if (Dev.kind === 'sim' && !Dev.rec) Dev.close(); D(); page('asistent'); S.ask(ANS[0].q); }], ['Raportul', () => { D(); page('rapoarte'); }]];
  let i = 0; const b = document.body.appendChild(Object.assign(document.createElement('div'), { className: 'pres off' })), show = () => { b.innerHTML = `<b>${i + 1}/${T.length}</b> ${T[i][0]}<span>← → pași · R de la capăt · H ascunde bara</span>`; }; show();
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.altKey || e.metaKey || /INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName) || $('dialog[open]')) return; const k = e.key;
    if (k === 'h' || k === 'H') b.classList.toggle('off'); else if (k === 'r' || k === 'R') { history.replaceState(null, '', location.pathname + location.search); location.reload(); }
    else if ((k === 'ArrowRight' || k === 'PageDown') && i < T.length - 1) { e.preventDefault(); i++; show(); T[i][1](); } else if ((k === 'ArrowLeft' || k === 'PageUp') && i) { e.preventDefault(); i--; show(); T[i][1](); }
  });
}

(async () => {
  const gs = [...new Set(Object.values(Pages).map(p => p.g).filter(Boolean))];
  document.body.insertAdjacentHTML('beforeend', `<div class="app" id="app" hidden><aside class="side"><a class="logo" href="#sus">${LOGO}<b>SomnLens</b></a><nav class="nav" aria-label="Pagini">${gs.map(g => `<div><h6>${g}</h6>${Object.entries(Pages).filter(([, p]) => p.g === g).map(([k, p]) => `<a href="#${k}">${I(p.i)}<span>${p.t}</span></a>`).join('')}</div>`).join('')}</nav><p class="demo"></p></aside><main id="view" tabindex="-1"></main><nav class="tabs" aria-label="Pagini">${TABS.map(k => `<a href="#${k}">${I(Pages[k].i, 20)}<span>${Pages[k].t}</span></a>`).join('')}<button type="button" data-more aria-haspopup="dialog">${I('more', 20)}<span>Mai mult</span></button></nav></div><button type="button" class="recp" hidden data-go="inregistrare"></button>`);
  try { await Promise.all([loadUI(), S.load()]); } catch (e) { console.error(e); document.body.textContent = 'Pagina nu și-a putut citi datele. Deschide-o într-o versiune recentă de Chrome, Edge, Firefox sau Safari.'; return; }
  document.addEventListener('click', async e => {
    const t = e.target.closest('[data-go],[data-open],[data-import],[data-demo],[data-more]'), m = $('.mn[open]'); if (m && !m.contains(e.target)) m.open = false; if (!t) return; const d = t.dataset;
    if ('go' in d) nav(d.go); else if ('more' in d) more(); else if ('open' in d) openApp(); else if ('import' in d) pickFile(); else { await S.use('demo'); nav('azi', true); }
  });
  addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); const x = e.dataTransfer.files[0]; if (x && S.seen && document.body.dataset.page) importFile(x); });
  const rp = $('.recp'); Dev.on(() => { rp.hidden = !Dev.rec || document.body.dataset.page === 'inregistrare'; if (Dev.rec) rp.textContent = 'Se înregistrează · ' + hms((Date.now() - Dev.rec.start) / 1000); });
  addEventListener('hashchange', () => { route(); rp.hidden = !Dev.rec || document.body.dataset.page === 'inregistrare'; }); route(); if (DEMO) presenter();
  // A night cut short by a crash or a closed lid was autosaved. Say so once.
  const open = S.mine.filter(n => n.open); for (const n of open) { delete n.open; await DB.put(raw(n)); } if (open.length) toast(`Am recuperat înregistrarea din ${open[0].date}: ${f(open[0].usable)} ore utile.`);
  document.body.dataset.ready = '1';
})();
