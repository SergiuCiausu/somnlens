/* Storage, state, charts, cards */
const f = x => x == null || x !== x ? '–' : x.toFixed(1).replace('.', ',').replace(/,0+$/, ''), DEMO = /[?&]demo\b/.test(location.search), p0 = x => Math.round(x * 100), wait = ms => new Promise(r => setTimeout(r, ms));
const C1 = Core, { clock } = Core;
const DB = (() => {
  const mem = { nights: new Map(), meta: new Map() }; let db = null;
  const rq = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  return {
    async open() { if (DEMO) return; try { db = await new Promise((ok, no) => { const r = indexedDB.open('somnlens', 1); r.onupgradeneeded = () => { r.result.createObjectStore('nights', { keyPath: 'id' }); r.result.createObjectStore('meta'); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); setTimeout(() => no(Error('timeout')), 4000); }); } catch { db = null; } },
    get safe() { return !!db; },
    nights: () => db ? rq(db.transaction('nights').objectStore('nights').getAll()) : Promise.resolve([...mem.nights.values()]),
    put: n => db ? rq(db.transaction('nights', 'readwrite').objectStore('nights').put(n)) : (mem.nights.set(n.id, n), Promise.resolve()),
    del: id => db ? rq(db.transaction('nights', 'readwrite').objectStore('nights').delete(id)) : (mem.nights.delete(id), Promise.resolve()),
    async meta(k, d) { const v = db ? await rq(db.transaction('meta').objectStore('meta').get(k)) : mem.meta.get(k); return v ?? d; },
    set: (k, v) => db ? rq(db.transaction('meta', 'readwrite').objectStore('meta').put(v, k)) : (mem.meta.set(k, v), Promise.resolve()),
    async wipe() { mem.nights.clear(); mem.meta.clear(); if (db) { await rq(db.transaction('nights', 'readwrite').objectStore('nights').clear()); await rq(db.transaction('meta', 'readwrite').objectStore('meta').clear()); } }
  };
})();
const raw = n => ({ id: n.id, start: n.start, source: n.source, name: n.name, spo2: n.spo2, hr: n.hr, snore: n.snore, snoreIv: n.snoreIv, talk: n.talk, sides: n.sides, pos: n.pos, open: n.open });

const S = {
  set: 'mine', mine: [], demo: null, cur: null, ref: null, risk: null, jr: {}, djr: {}, cal: null, side: null, offset: 0, ai: false, notes: '',
  sl: [], slp: null, fr: null,            // nights timed without a sensor, the one open in Jurnal, what the person did in Forum
  get nights() { return this.set === 'demo' ? this.demo : this.mine; }, get j() { return this.set === 'demo' ? this.djr : this.jr; },
  async use(set) { this.set = set; if (set === 'demo' && !this.demo) this.demo = C1.demo().map(C1.analyse); this.pick(); if (!DEMO) await DB.set('set', set); },
  pick(id) { const N = this.nights; this.cur = N.find(n => n.id === id) || N[N.length - 1] || null; this.ref = this.cur && N.find(n => n.start < this.cur.start && !C1.why(n)) || null; const z = this.sl[this.sl.length - 1]; this.slp = !id && this.set === 'mine' && z && (!this.cur || z.from > this.cur.start) ? z : null; },
  async add(rec) { const n = C1.analyse({ id: 'n' + rec.start.toString(36) + Math.random().toString(36).slice(2, 6), ...rec }); if (rec.source === 'sim') { await this.use('demo'); this.demo.push(n); this.demo.sort((a, b) => a.start - b.start); } else { await DB.put(raw(n)); await this.use('mine'); this.mine.push(n); this.mine.sort((a, b) => a.start - b.start); } this.pick(n.id); return n; },
  async remove(id) { const L = this.nights, i = L.findIndex(n => n.id === id); if (i < 0) return; if (this.set === 'mine') await DB.del(id); L.splice(i, 1); this.pick(); },
  async edit(n, o) { const m = C1.analyse({ ...raw(n), ...o }), L = this.nights; L[L.indexOf(n)] = m; L.sort((a, b) => a.start - b.start); if (this.set === 'mine') await DB.put(raw(m)); this.pick(m.id); },
  async load() { await Data.load(); this.djr = { ...Data.journal }; await DB.open(); this.mine = (await DB.nights()).map(C1.analyse).sort((a, b) => a.start - b.start); this.risk = await DB.meta('risk', null); this.jr = await DB.meta('jurnal', {}); this.cal = await DB.meta('cal', null); this.side = await DB.meta('side', null); this.offset = await DB.meta('offset', 0); this.ai = await DB.meta('ai', false); this.seen = await DB.meta('seen', false); this.hk = await DB.meta('hk', false); this.sl = await DB.meta('somn', []); this.fr = await DB.meta('forum', null) || { posts: [], likes: {}, saved: {}, replies: {} }; if (DEMO) { this.seen = true; this.risk = [1, 1, 0, 0, 0, 0, 1, 1]; await this.use('demo'); } else await this.use(await DB.meta('set', 'mine')); }
};
const cmp = s => S.ref && S.cur ? C1.compare(S.ref, S.cur, s) : { ok: false, reason: S.cur ? (C1.why(S.cur) || 'Ai nevoie de încă o noapte cu cel puțin 30 de minute în fiecare poziție.') : 'Nu există nopți.' };
const tnd = n => C1.trend(S.nights.slice(-n), S.ref ? S.ref.share : null);

/* ---------- charts ---------- */
const bk = (a, from, to, n, fn) => { const o = [], s = (to - from) / n; for (let i = 0; i < n; i++) { const x = Math.floor(from + i * s), y = Math.max(x + 1, Math.floor(from + (i + 1) * s)); let v = fn === 'avg' ? 0 : Infinity, k = 0; for (let j = x; j < y; j++) if (a[j] === a[j]) { k++; v = fn === 'avg' ? v + a[j] : Math.min(v, a[j]); } o.push(k ? fn === 'avg' ? v / k : v : NaN); } return o; };
const gaps = n => { const o = []; let s = -1; for (let i = 0; i <= n.n; i++) { const bad = i < n.n && n.spo2[i] !== n.spo2[i]; if (bad && s < 0) s = i; if (!bad && s >= 0) { if (i - s > 30) o.push([s, i]); s = -1; } } return o; };
// The charts themselves are React components (src/ui). Here the night is turned into the rows they draw.
function lanes(el, nt, o = {}) {
  let from = o.from ?? 0, to = o.to ?? nt.n; const G = gaps(nt), hv = [...nt.hr].filter(x => x === x).sort((a, b) => a - b), hlo = Math.floor(((hv[hv.length * .01 | 0] ?? 50) - 5) / 10) * 10, hhi = Math.max(hlo + 30, Math.ceil(((hv[hv.length * .995 | 0] ?? 80) + 4) / 10) * 10), olo = Math.min(84, Math.floor(((nt.min ?? 84) - 1) / 4) * 4);
  const tip = s => { const ok = nt.spo2[s] === nt.spo2[s]; return `<b>${clock(nt, s)}</b><br>${ok ? `SpO₂ ${f(nt.spo2[s])}%<br>Puls ${nt.hr[s] === nt.hr[s] ? Math.round(nt.hr[s]) : '–'} bpm` : 'Contact slab, fără valori'}<br>Poziție: ${C1.posAt(nt, s)}${nt.snore ? `<br>Sforăit: ${nt.snore[s] > .03 ? p0(nt.snore[s]) + '% (simulat)' : 'nu'}${nt.talk?.some(v => s >= v.from && s < v.to) ? '<br>Vorbit în somn (simulat)' : ''}` : ''}`; };
  const draw = () => chart(el, W => {
    const m = W < 520, w = W - (m ? 46 : 96), n = Math.max(2, Math.min(Math.floor(w / 1.5), to - from)), o2 = bk(nt.spo2, from, to, n), hr = bk(nt.hr, from, to, n, 'avg'), nul = v => v === v ? v : null;
    const step = to - from > 7200 ? (m && nt.n > 18000 ? 7200 : 3600) : to - from > 1500 ? 600 : 60, d0 = new Date(nt.start + from * 1000), so = d0.getHours() * 3600 + d0.getMinutes() * 60 + d0.getSeconds(), xticks = []; for (let s = from + (step - so % step) % step; s < to; s += step) { const x = (s - from) / (to - from) * w; if (x > 8 && x < w - 12) xticks.push([s, clock(nt, s)]); }
    return ['Lanes', { rows: o2.map((v, i) => ({ s: from + (i + .5) / n * (to - from), o: nul(v) == null ? null : Math.max(olo, v), h: nul(hr[i]) })), from, to, olo, hlo, hhi, xticks, oticks: [96, 92, 88, 84, 80, 76].filter(v => v > olo && v >= 96 - 4 * Math.floor((99 - olo) / 4.5)), hticks: [hlo + 10, hhi - 5],
      events: nt.events.filter(e => e.at >= from && e.at <= to), few: nt.events.length < 25, gaps: G, pos: nt.pos.filter(g => g.to > from && g.from < to).map(g => ({ from: g.from, to: g.to, p: g.p, c: g.p === 'spate' ? 'p-back' : g.p === 'necunoscut' || g.p === 'ridicat' ? 'p-none' : 'p-side' })), snore: nt.snore ? C1.sound(nt, from, to, Math.floor(w / 3)) : null, talk: nt.snore && nt.talk ? nt.talk.filter(v => v.to > from && v.from < to).map(v => [(Math.max(v.from, from) - from) / (to - from), (Math.min(v.to, to) - from) / (to - from)]) : null, tip, label: `Semnalele nopții de ${nt.date}: ${nt.events.length} scăderi ale oxigenului` }];
  });
  draw(); return { zoom(a, b) { from = Math.max(0, a | 0); to = Math.min(nt.n, b | 0); draw(); } };
}
function trendChart(el, T, o = {}) {
  chart(el, W => {
    const P = T.pts, m = W < 420, all = P.flatMap(p => [p.obs, p.adj]).filter(v => v != null), D = Math.max(1, P[P.length - 1]?.day || 1), end = P[P.length - 1], weak = P.filter(p => p.obs == null), lo = P.findLast(p => p.obs != null), la = P.findLast(p => p.adj != null);
    const names = [['observat'], o.same ? (m ? ['la aceeași', 'poziție'] : ['la aceeași poziție']) : ['ajustat']], R = 22 + Math.max(56, ...names.flat().map(s => s.length * 6.2));
    // Dates step back evenly from the last night.
    const pd = (W - 30 - R) / D, st = [1, 2, 3, 4, 5, 7, 10, 14, 21, 30].find(s => s * pd >= 58) || D, ticks = []; for (let d = D; d >= 0; d -= st) ticks.unshift([d, C1.dateS(end.n.start - (D - d) * 864e5)]);
    const tip = p => `<b>${p.n.date}</b><br>${p.obs == null ? 'Semnal insuficient' : `<i class="d1"></i>Observat ${f(p.obs)}/h<br><i class="d2"></i>La aceeași poziție ${f(p.adj)}/h${p.adj != null ? `<br>Diferență ${p.adj >= p.obs ? '+' : '−'}${f(Math.abs(p.adj - p.obs))}/h` : ''}`}${p.share != null ? `<br>Pe spate ${p0(p.share)}%` : ''}${S.j[p.n.key]?.tags.length ? '<br>' + S.j[p.n.key].tags.map(esc).join(', ') : ''}`;
    return ['Trend', { pts: P.map(p => ({ n: p.n, day: p.day, obs: p.obs, adj: p.adj, share: p.share, note: o.notes !== false && !!S.j[p.n.key]?.tags.length })), hi: Math.max(8, Math.ceil(Math.max(0, ...all) / 4) * 4), D, h: o.h || 240, ticks, names, R, tip, weakText: W - 30 - R > 150 && weak.length === 1 ? weak[0].n.short + ': semnal slab' : '',
      label: `Scăderi pe oră în ${P.length} nopți.${lo ? ` Ultima valoare: ${f(lo.obs)} observat` : ''}${la ? `, ${f(la.adj)} la aceeași poziție` : ''}.${weak.length ? ` ${weak.length === 1 ? 'O noapte are' : weak.length + ' nopți au'} semnal slab.` : ''}` }];
  });
}
const backChart = (el, L, h) => chart(el, () => ['Nights', { h, nights: L.map(n => ({ v: n.share ?? null, s: n.short, d: n.date })) }]);

/* ---------- pieces ---------- */
// A row is [label, value, s1|s2, change, measured value]. Rows without a label join the group above.
const bars = (rows, max) => UI.html('Bars', { rows, max });
const leg = (a, b) => `<div class="legend"><span><i class="s1"></i>${a}</span><span><i class="s2"></i>${b}</span></div>`;
const sgn = p => p == null ? '' : (p > 0 ? '+' : p < 0 ? '−' : '') + Math.abs(p) + '%';
// On phones and tablets the sidebar note is not visible, so pages with numbers say it themselves.
const simNote = () => S.set === 'demo' && /^(noaptea|pozitii|statistici|rapoarte|asistent)$/.test(document.body.dataset.page) ? '<span class="simn"> · date simulate</span>' : '';
// Pages that open from another page have a way back to it.
const bk0 = () => { const p = Pages[document.body.dataset.page]?.p; return p ? `<a class="bk" href="#${p}">${I('chev', 16)}${Pages[p].t}</a>` : ''; };
const head = (h, p, r = '') => `<header class="head"><div>${bk0()}<h1>${h}</h1><p>${p}${simNote()}</p></div>${r}</header>`;
const phone = matchMedia('(max-width:719.98px)');
const SRC = { demo: 'simulat', sim: 'simulat', import: 'importat', sensor: 'senzor' };
const nopt = (sel, L = S.nights) => [...L].reverse().map(n => `<option value="${n.id}" ${n === sel ? 'selected' : ''}>${esc(n.name || n.date)}${n.scored ? '' : ' (semnal slab)'}</option>`).join('');
function dialog(title, body, action, danger) { return new Promise(ok => { const d = document.createElement('dialog'); d.innerHTML = `<form method="dialog"><h3>${title}</h3><div class="bd">${body}</div><div class="row"><button class="btn pri${danger ? ' dg' : ''}" value="ok">${action}</button><button class="btn" value="" formnovalidate>Renunță</button></div></form>`; document.body.append(d); d.onclose = () => { const r = d.returnValue === 'ok' && Object.fromEntries(new FormData($('form', d))); setTimeout(() => d.remove(), 240); ok(r); }; d.showModal(); }); }
// Bottom sheet: follows the finger, closes on a flick or past a third, springs back otherwise. On wider screens it is a normal dialog.
function sheet(html) {
  const d = document.createElement('dialog'); d.className = 'sheet'; d.innerHTML = `<div class="grab"><i></i></div><button type="button" class="cx" aria-label="Închide">${I('x', 20)}</button><div class="in2">${html}</div>`; document.body.append(d);
  let id = null, y0 = 0, dy = 0, v = 0, ly = 0, lt = 0, moved = false; const free = () => { d.style.transition = d.style.transform = ''; id = null; };
  d.onpointerdown = e => { if (id != null || !phone.matches || e.target.closest('.hit') || (d.classList.contains('sc') || e.pointerType === 'mouse') && !e.target.closest('.grab')) return; id = e.pointerId; y0 = ly = e.clientY; lt = e.timeStamp; dy = v = 0; moved = false; };
  d.onpointermove = e => { if (e.pointerId !== id) return; dy = e.clientY - y0; if (!moved && Math.abs(dy) < 6) return; if (!moved) { moved = true; d.setPointerCapture(id); d.style.transition = 'none'; } if (e.timeStamp > lt) { v = (e.clientY - ly) / (e.timeStamp - lt); ly = e.clientY; lt = e.timeStamp; } d.style.transform = `translateY(${dy > 0 ? dy : -8 * Math.log1p(-dy / 8)}px)`; };
  d.onpointerup = e => { if (e.pointerId !== id) return; const out = moved && (dy > d.offsetHeight / 3 || dy > 20 && v > .25 && e.timeStamp - lt < 80); free(); if (out) d.close(); };
  d.onpointercancel = e => { if (e.pointerId === id) free(); };
  d.addEventListener('click', e => { if (moved) { moved = false; e.preventDefault(); e.stopPropagation(); } else if (e.target === d || e.target.closest('.cx,a')) d.close(); }, true);
  d.onclose = () => { Tip.hide(); setTimeout(() => d.remove(), 240); }; d.showModal(); d.classList.toggle('sc', d.scrollHeight > d.clientHeight + 1); return d;
}
// Details that are read once: a small button in the corner of a card opens them.
const info = (t, html) => `<button type="button" class="inf" data-info="${esc(`<h3>${t}</h3>${html}`)}" aria-label="Detalii: ${t}">i</button>`;
document.addEventListener('click', e => { const b = e.target.closest?.('[data-info]'); if (b) sheet(b.dataset.info); });
let tT; const toast = m => { let t = $('.toast') || document.body.appendChild(Object.assign(document.createElement('div'), { className: 'toast', role: 'status' })); t.textContent = m; t.classList.add('on'); clearTimeout(tT); tT = setTimeout(() => t.classList.remove('on'), 4200); };
const sureT = c => c.dir === 0 ? 'Diferența este mică.' : c.sure === 'scăzută' ? 'Din două nopți, diferența poate fi întâmplătoare.' : c.sure === 'medie' ? 'Două nopți sugerează o schimbare. Mai multe o pot confirma.' : 'Diferența este mult peste variația obișnuită dintre numere.';
function posLab(el, a, b, L) {
  const T = L && C1.trend(L, a.share), same = c => T && T.clear && T.dir === c.dir;
  const c0 = C1.compare(a, b); if (!c0.ok) { el.innerHTML = `<div class="card empty">${I('layers', 26)}<h3>Nopțile nu se pot compara</h3><p>${c0.reason}</p></div>`; return; }
  const n = p => a.rate[p] > 0 ? sgn(Math.round((b.rate[p] / a.rate[p] - 1) * 100)) : '', s0 = p0(a.share), mx = Math.max(a.rate.spate, b.rate.spate, a.rate.lateral, b.rate.lateral, 6) * 1.04;
  el.innerHTML = `<div class="lab"><div class="card"><h3>Rata în fiecare poziție</h3>${leg(a.date, b.date)}${bars([['Spate', a.rate.spate, 's1'], ['', b.rate.spate, 's2', n('spate')], ['Lateral', a.rate.lateral, 's1'], ['', b.rate.lateral, 's2', n('lateral')]], mx)}</div>
  <div class="card same">${info('La aceeași poziție', `<p>O noapte cu mai mult timp pe o parte arată mai bine, chiar dacă nu respiri mai bine. Aici ambele nopți au același timp pe spate.</p><p>Linia neagră arată ce s-a măsurat: ${f(a.odi)} scăderi pe oră pe ${a.short} și ${f(b.odi)} pe ${b.short}.</p><p>Două nopți pot diferi din întâmplare. De aceea contează câte nopți arată aceeași direcție.</p>`)}<h3>La aceeași poziție</h3><b class="big" aria-live="polite"></b><span class="pill"></span><div class="res"></div><label class="rng"><span>Pe spate <output></output></span><input type="range" min="0" max="100" value="${s0}"></label><div class="seg" role="group"><button type="button" data-s="${s0}">ca pe ${a.short}</button><button type="button" data-s="${p0(b.share)}">ca pe ${b.short}</button></div></div></div>`;
  const r = $('input', el), go = () => { const v = +r.value, c = C1.compare(a, b, v === s0 ? a.share : v === p0(b.share) ? b.share : v / 100); r.style.setProperty('--v', v + '%'); $('output', el).textContent = v + '%'; UI.mount($('.res', el), 'Bars', { max: mx, rows: [[a.short, c.a, 's1', '', a.odi], [b.short, c.b, 's2', '', b.odi]] }); const g = $('.same>.big', el); g.textContent = c.dir === 0 ? 'La fel' : c.pct == null ? `${f(c.a)} → ${f(c.b)}` : sgn(c.pct); g.classList.toggle('up', c.dir > 0); $('.same>.pill', el).textContent = same(c) ? `Tendință în ${T.used} nopți` : c.dir === 0 ? 'Diferență mică' : c.sure === 'scăzută' ? 'Doar 2 nopți, nesigur' : c.sure === 'medie' ? 'Posibilă schimbare' : 'Diferență clară'; $$('[data-s]', el).forEach(x => x.setAttribute('aria-pressed', x.dataset.s === r.value)); };
  r.oninput = go; $$('[data-s]', el).forEach(x => x.onclick = () => { r.value = x.dataset.s; go(); }); go();
}

/* ---------- cards: props checked, then rendered ---------- */
const Cards = {
  NightSummary: { props: { date: 'string', usableHours: 'number', drops: 'number', perHour: 'number' }, render: p => `<h4>Noaptea de ${esc(p.date)}</h4><div class="mini"><div><b>${f(p.perHour)}<small>/h</small></b><span>scăderi pe oră</span></div><div><b>${p.drops}</b><span>în total</span></div><div><b>${f(p.lowest)}%</b><span>minim estimat</span></div><div><b>${f(p.usableHours)}</b><span>ore utile</span></div></div>` },
  PositionCompare: { props: { dateA: 'string', dateB: 'string', rateA: 'object', rateB: 'object', adjustedA: 'number', adjustedB: 'number' }, render: p => `<h4>Aceeași poziție, două nopți</h4>${leg(esc(p.dateA), esc(p.dateB))}${bars([['Spate', p.rateA.spate, 's1'], ['', p.rateB.spate, 's2'], ['Lateral', p.rateA.lateral, 's1'], ['', p.rateB.lateral, 's2'], ['Ajustat', p.adjustedA, 's1'], ['', p.adjustedB, 's2']])}` },
  PositionRates: { props: { nights: 'number', back: 'number', side: 'number' }, render: p => `<h4>Scăderi pe oră, din ${p.nights} nopți</h4>${bars([['Spate', p.back, 's2'], ['Lateral', p.side, 's1']])}` },
  EventList: { props: { date: 'string', events: 'array' }, render: p => `<h4>Cele mai adânci scăderi, ${esc(p.date)}</h4><table><thead><tr><th>Ora</th><th>Poziție</th><th>Minim</th><th>Durată</th></tr></thead><tbody>${p.events.map(e => `<tr><td>${esc(e.time)}</td><td>${esc(e.position)}</td><td>${f(e.min)}%</td><td>${f(e.seconds)} s</td></tr>`).join('')}</tbody></table>` },
  TrendChart: { props: { nights: 'number' }, render: p => `<h4>Ultimele ${p.nights} nopți</h4><div data-trend></div>`, mount: (el, p) => trendChart($('[data-trend]', el), tnd(p.nights), { h: 190 }) },
  SignalQuality: { props: { date: 'string', usableHours: 'number', totalHours: 'number' }, render: p => `<h4>Semnalul din ${esc(p.date)}</h4><div class="meter"><i style="width:${Math.min(100, p.usableHours / p.totalHours * 100)}%"></i></div><p class="sm">${f(p.usableHours)} din ${f(p.totalHours)} ore utile. ${p.usableHours >= 4 ? 'Destul pentru un scor.' : 'Prea puțin pentru un scor.'}</p>` },
  RiskScore: { props: { score: 'number', level: 'string' }, render: p => `<h4>STOP-BANG</h4><b class="big">${p.score}<small> din 8</small></b><p class="sm">Risc ${esc(p.level)}. Un scor mic nu exclude apneea.</p>` },
  Confirm: { props: { title: 'string', detail: 'string', action: 'string', run: 'object' }, render: p => `<h4>${esc(p.title)}</h4><p class="sm">${esc(p.detail)}</p><div class="row"><button type="button" class="btn pri" data-ok>${esc(p.action)}</button><button type="button" class="btn" data-no>Renunță</button></div>`, mount: (el, p) => { const end = t => $('.row', el).innerHTML = `<p class="sm ok">${I('check', 15)} ${t}</p>`; $('[data-ok]', el).onclick = async () => end(await runAction(p.run)); $('[data-no]', el).onclick = () => end('Anulat. Nu s-a schimbat nimic.'); } }
};
const { TAGS } = Tools;
async function runAction(a) {
  if (a.type === 'journal') { const tags = (a.tags || []).filter(t => TAGS.includes(t)), e = Math.max(1, Math.min(5, a.tiredness | 0 || 3)); if (!/^\d{4}-\d\d-\d\d$/.test(a.key)) return 'Dată greșită, nu s-a salvat nimic.'; await saveJ(a.key, { tags, e }); return 'Salvat în jurnal.'; }
  if (a.type === 'report') { S.rep = { from: a.from, to: a.to }; setTimeout(() => nav('rapoarte'), 500); return 'Raportul este pregătit.'; }
  return 'Acțiune necunoscută, nu s-a schimbat nimic.';
}
async function saveJ(k, v) { S.j[k] = v; if (S.set === 'mine') await DB.set('jurnal', S.jr); }
function renderCard(spec, el) {
  const c = Cards[spec.card], bad = !c ? ['card necunoscut'] : Object.entries(c.props).filter(([k, t]) => { const v = spec.props?.[k]; return t === 'array' ? !Array.isArray(v) : t === 'number' ? !Number.isFinite(v) : v == null || typeof v !== t; }).map(x => x[0]), d = document.createElement('div'); d.className = 'card gen';
  d.innerHTML = bad.length ? `<h4>Date incomplete</h4><p class="sm">Lipsește: ${bad.join(', ')}</p>` : c.render(spec.props);
  const j = document.createElement('details'); j.className = 'json'; j.innerHTML = `<summary>${I('code', 13)} JSON</summary><pre>${esc(JSON.stringify(spec, (k, v) => typeof v === 'number' ? +v.toFixed(2) : v, 2))}</pre>`;
  el.append(d); if (!bad.length) c.mount?.(d, spec.props); if (spec.card !== 'Confirm') d.append(j);
}
