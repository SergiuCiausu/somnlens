/* Storage, state, charts, cards */
const f = x => x == null || x !== x ? '–' : SL.f(x), DEMO = /[?&]demo\b/.test(location.search), p0 = x => Math.round(x * 100), wait = ms => new Promise(r => setTimeout(r, ms));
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
const raw = n => ({ id: n.id, start: n.start, source: n.source, name: n.name, spo2: n.spo2, hr: n.hr, snore: n.snore, pos: n.pos, open: n.open });

const DJ = { '2026-12-15': { tags: ['Nas înfundat'], e: 4 }, '2026-12-13': { tags: ['Alcool'], e: 4 }, '2026-12-09': { tags: ['Masă târzie'], e: 3 } };
const S = {
  set: 'mine', mine: [], demo: null, cur: null, ref: null, risk: null, jr: {}, djr: { ...DJ }, cal: null, offset: 0, ai: false, notes: '',
  get nights() { return this.set === 'demo' ? this.demo : this.mine; }, get j() { return this.set === 'demo' ? this.djr : this.jr; },
  async use(set) { this.set = set; if (set === 'demo' && !this.demo) this.demo = C1.demo().map(C1.analyse); this.pick(); if (!DEMO) await DB.set('set', set); },
  pick(id) { const N = this.nights; this.cur = N.find(n => n.id === id) || N[N.length - 1] || null; this.ref = this.cur && N.find(n => n.start < this.cur.start && !C1.why(n)) || null; },
  async add(rec) { const n = C1.analyse({ id: 'n' + rec.start.toString(36) + Math.random().toString(36).slice(2, 6), ...rec }); if (rec.source === 'sim') { await this.use('demo'); this.demo.push(n); this.demo.sort((a, b) => a.start - b.start); } else { await DB.put(raw(n)); await this.use('mine'); this.mine.push(n); this.mine.sort((a, b) => a.start - b.start); } this.pick(n.id); return n; },
  async remove(id) { const L = this.nights, i = L.findIndex(n => n.id === id); if (i < 0) return; if (this.set === 'mine') await DB.del(id); L.splice(i, 1); this.pick(); },
  async edit(n, o) { const m = C1.analyse({ ...raw(n), ...o }), L = this.nights; L[L.indexOf(n)] = m; L.sort((a, b) => a.start - b.start); if (this.set === 'mine') await DB.put(raw(m)); this.pick(m.id); },
  async load() { await DB.open(); this.mine = (await DB.nights()).map(C1.analyse).sort((a, b) => a.start - b.start); this.risk = await DB.meta('risk', null); this.jr = await DB.meta('jurnal', {}); this.cal = await DB.meta('cal', null); this.offset = await DB.meta('offset', 0); this.ai = await DB.meta('ai', false); this.seen = await DB.meta('seen', false); if (DEMO) { this.seen = true; this.risk = [1, 1, 0, 0, 0, 0, 1, 1]; await this.use('demo'); } else await this.use(await DB.meta('set', 'mine')); }
};
const cmp = s => S.ref && S.cur ? C1.compare(S.ref, S.cur, s) : { ok: false, reason: S.cur ? (C1.why(S.cur) || 'Ai nevoie de încă o noapte cu cel puțin 30 de minute în fiecare poziție.') : 'Nu există nopți.' };
const tnd = n => C1.trend(S.nights.slice(-n), S.ref ? S.ref.share : null);

/* ---------- charts ---------- */
const bk = (a, from, to, n, fn) => { const o = [], s = (to - from) / n; for (let i = 0; i < n; i++) { const x = Math.floor(from + i * s), y = Math.max(x + 1, Math.floor(from + (i + 1) * s)); let v = fn === 'avg' ? 0 : Infinity, k = 0; for (let j = x; j < y; j++) if (a[j] === a[j]) { k++; v = fn === 'avg' ? v + a[j] : Math.min(v, a[j]); } o.push(k ? fn === 'avg' ? v / k : v : NaN); } return o; };
const gp = (a, x, y) => { let pen = 0, d = ''; a.forEach((v, i) => { if (v == null || v !== v) { pen = 0; return; } d += (pen ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1); pen = 1; }); return d; };
const gaps = n => { const o = []; let s = -1; for (let i = 0; i <= n.n; i++) { const bad = i < n.n && n.spo2[i] !== n.spo2[i]; if (bad && s < 0) s = i; if (!bad && s >= 0) { if (i - s > 30) o.push([s, i]); s = -1; } } return o; };
let hxN = 0;
function lanes(el, nt, o = {}) {
  const hx = "hx" + ++hxN;
  let from = o.from ?? 0, to = o.to ?? nt.n; const G = gaps(nt), hv = [...nt.hr].filter(x => x === x).sort((a, b) => a - b), hlo = Math.floor(((hv[hv.length * .01 | 0] ?? 50) - 5) / 10) * 10, hhi = Math.max(hlo + 30, Math.ceil(((hv[hv.length * .995 | 0] ?? 80) + 4) / 10) * 10), olo = Math.min(84, Math.floor(((nt.min ?? 84) - 1) / 4) * 4);
  const draw = (el, W) => {
    const m = W < 520, L = m ? 34 : 84, w = W - L - 12, n = Math.max(2, Math.min(Math.floor(w / 1.5), to - from)), X = s => L + (s - from) / (to - from) * w, rows = [['SpO₂', 110], ['Puls', 64], ['Poziție', 30]]; if (nt.snore) rows.push(['Sforăit', 42]);
    let y = m ? 20 : 8; const top = rows.map(r => { const t = y; y += r[1] + (m ? 26 : 18); return t; }), H = y + 12, sc = (lo, hi, t, h) => v => t + h - (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo) * h, ys = sc(olo, 99, top[0], 110), yh = sc(hlo, hhi, top[1], 64), xi = i => L + (i + .5) / n * w;
    const tk = [...[96, 92, 88, 84, 80, 76].filter(v => v > olo && v >= 96 - 4 * Math.floor((99 - olo) / 4.5)).map(v => [v, ys]), [hlo + 10, yh], [hhi - 5, yh]];
    const step = to - from > 7200 ? (m && nt.n > 18000 ? 7200 : 3600) : to - from > 1500 ? 600 : 60, d0 = new Date(nt.start + from * 1000), so = d0.getHours() * 3600 + d0.getMinutes() * 60 + d0.getSeconds(); let ax = ''; for (let s = from + (step - so % step) % step; s < to; s += step) if (X(s) < W - 22 && X(s) > L + 8) ax += `<text x="${X(s)}" y="${H - 4}" text-anchor="middle" class="t3">${clock(nt, s)}</text>`;
    const B = top[3] + 42;
    el.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="Semnalele nopții de ${nt.date}: ${nt.events.length} scăderi ale oxigenului"><defs><pattern id="${hx}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="2" height="6" fill="currentColor" opacity=".45"/></pattern></defs>${G.filter(g => g[1] > from && g[0] < to).map(g => { const a = X(Math.max(g[0], from)), b = X(Math.min(g[1], to)); return `<rect x="${a}" y="${top[0]}" width="${b - a}" height="${top[1] + 64 - top[0]}" fill="url(#${hx})"/>${b - a > 90 ? `<text x="${(a + b) / 2}" y="${top[0] + 58}" text-anchor="middle" class="t1">contact slab</text>` : ''}`; }).join('')}${tk.map(([v, q]) => `<line x1="${L}" x2="${W - 12}" y1="${q(v)}" y2="${q(v)}" class="grid"/><text x="${L - 8}" y="${q(v) + 4}" text-anchor="end" class="t3">${v}</text>`).join('')}${rows.map((r, i) => m ? `<text x="${L}" y="${top[i] - 7}">${r[0]}</text>` : `<text x="0" y="${top[i] + (i === 2 ? 19 : 12)}">${r[0]}</text>`).join('')}<path d="${gp(bk(nt.spo2, from, to, n), xi, ys)}" class="l1"/>${nt.events.filter(e => e.at >= from && e.at <= to).map(e => `<circle cx="${X(e.at)}" cy="${ys(e.min)}" r="${to - from < 2000 ? 5 : 3}" class="ev"/>`).join('')}<path d="${gp(bk(nt.hr, from, to, n, 'avg'), xi, yh)}" class="l2"/>${nt.pos.filter(g => g.to > from && g.from < to).map(g => { const a = X(Math.max(g.from, from)) + 1, b = X(Math.min(g.to, to)) - 1; return `<rect x="${a}" y="${top[2]}" width="${Math.max(1, b - a)}" height="28" rx="6" class="${g.p === 'spate' ? 'p-back' : C1.stratum(g.p) ? 'p-side' : 'p-none'}"/>${b - a > 58 ? `<text x="${(a + b) / 2}" y="${top[2] + 18}" text-anchor="middle" class="t-on">${g.p}</text>` : ''}`; }).join('')}${nt.snore ? `<path d="${gp(bk(nt.snore, from, to, n, 'avg'), xi, v => B - v * 40)}L${W - 12} ${B}L${L} ${B}Z" class="a3"/>` : ''}${ax}<line class="cross" y1="4" y2="${H - 18}" style="opacity:0"/><rect x="${L}" y="0" width="${w}" height="${H}" fill="transparent" class="hit"/></svg>`;
    const hit = $('.hit', el), cr = $('.cross', el);
    hit.onpointermove = e => { const r = hit.getBoundingClientRect(), s = Math.max(0, Math.min(nt.n - 1, Math.floor(from + (e.clientX - r.left) / r.width * (to - from)))); cr.setAttribute('x1', X(s)); cr.setAttribute('x2', X(s)); cr.style.opacity = 1; const ok = nt.spo2[s] === nt.spo2[s]; Tip.show(e.clientX, e.clientY, `<b>${clock(nt, s)}</b><br>${ok ? `SpO₂ ${f(nt.spo2[s])}%<br>Puls ${nt.hr[s] === nt.hr[s] ? Math.round(nt.hr[s]) : '–'} bpm` : 'Contact slab, fără valori'}<br>Poziție: ${C1.posAt(nt, s)}`); };
    hit.onpointerleave = () => { cr.style.opacity = 0; Tip.hide(); }; scrub(hit);
  };
  chart(el, draw); return { zoom(a, b) { from = Math.max(0, a | 0); to = Math.min(nt.n, b | 0); draw(el, el.clientWidth); } };
}
function trendChart(el, T, o = {}) {
  chart(el, (el, W) => {
    const P = T.pts, m = W < 420, H = o.h || 240, L = 30, Bm = 26, all = P.flatMap(p => [p.obs, p.adj]).filter(v => v != null), hi = Math.max(8, Math.ceil(Math.max(0, ...all) / 4) * 4), D = Math.max(1, P[P.length - 1]?.day || 1), lo = P.findLast(p => p.obs != null), la = P.findLast(p => p.adj != null);
    // End labels: the right margin is as wide as the longest line of text, so the plot gets the rest.
    const nm = [['observat'], o.same ? (m ? ['la aceeași', 'poziție'] : ['la aceeași poziție']) : ['ajustat']], R = 18 + Math.max(50, ...nm.flat().map(s => s.length * 6.2));
    const xd = d => L + d / D * (W - L - R), X = i => xd(P[i].day), Y = v => 14 + (hi - v) / hi * (H - 14 - Bm), ix = p => X(P.indexOf(p)), gap = 19 + 15 * Math.max(...nm.map(a => a.length));
    let yo = lo && Y(lo.obs), ya = la && Y(la.adj); if (lo && la && Math.abs(yo - ya) < gap) { const mid = (yo + ya) / 2, up = ya <= yo ? 1 : -1; ya = mid - gap / 2 * up; yo = mid + gap / 2 * up; }
    // Dates step back evenly from the last night.
    const pd = (W - L - R) / D, st = [1, 2, 3, 4, 5, 7, 10, 14, 21, 30].find(s => s * pd >= 58) || D, ds = []; for (let d = D; d >= 0; d -= st) ds.push(d);
    const ln = k => gp(P.map(p => p[k]), X, Y), end = P[P.length - 1];
    // A night without a score leaves a hole. A dashed link shows the line goes on, without inventing a value.
    const link = k => { let d = '', a = -1; P.forEach((p, i) => { if (p[k] == null) return; if (a >= 0 && i - a > 1) d += `M${X(a).toFixed(1)} ${Y(P[a][k]).toFixed(1)}L${X(i).toFixed(1)} ${Y(p[k]).toFixed(1)}`; a = i; }); return d; };
    const both = p => p.obs != null && p.adj != null, dif = P.slice(1).map((p, i) => both(p) && both(P[i]) ? `M${X(i)} ${Y(P[i].adj)}L${X(i + 1)} ${Y(p.adj)}V${Y(p.obs)}L${X(i)} ${Y(P[i].obs)}Z` : '').join('');
    const weak = P.filter(p => p.obs == null), tag = (p, v, y, c, k) => `<circle cx="${ix(p)}" cy="${Y(v)}" r="4.5" class="${c}"/><text x="${ix(p) + 12}" y="${y + 1}" class="t1 b">${f(v)}/h</text>${nm[k].map((s, j) => `<text x="${ix(p) + 12}" y="${y + 15 + 14 * j}">${s}</text>`).join('')}`;
    const wt = weak.length === 1 && W - L - R > 150 ? (() => { const t = weak[0].n.short + ': semnal slab', h = t.length * 3.1, x = Math.max(L + h, Math.min(W - R - h, ix(weak[0]))); return `<text x="${x}" y="${Y(0) - 14}" text-anchor="middle" class="t3">${t}</text>`; })() : '';
    el.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="Scăderi pe oră în ${P.length} nopți.${lo ? ` Ultima valoare: ${f(lo.obs)} observat` : ''}${la ? `, ${f(la.adj)} la aceeași poziție` : ''}.${weak.length ? ` ${weak.length === 1 ? 'O noapte are' : weak.length + ' nopți au'} semnal slab.` : ''}">${[0, hi / 2, hi].map(v => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" class="grid"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end" class="t3">${v}</text>`).join('')}${end ? ds.map(d => `<text x="${xd(d)}" y="${H - 6}" text-anchor="middle" class="t3">${C1.dateS(end.n.start - (D - d) * 864e5)}</text>`).join('') : ''}<path d="${dif}" class="dif"/><path d="${link('obs')}" class="l1 br"/><path d="${link('adj')}" class="l2 br"/><path d="${ln('obs')}" class="l1"/><path d="${ln('adj')}" class="l2"/>${P.map((p, i) => o.notes !== false && S.j[p.n.key]?.tags.length ? `<path d="M${X(i)} ${H - Bm - 1}l-4 -7h8z" class="note"/>` : '').join('')}${weak.map(p => `<circle cx="${ix(p)}" cy="${Y(0)}" r="3.5" class="wk"/>`).join('')}${wt}${P.length < 8 ? P.map((p, i) => (p.obs != null ? `<circle cx="${X(i)}" cy="${Y(p.obs)}" r="4" class="d1"/>` : '') + (p.adj != null ? `<circle cx="${X(i)}" cy="${Y(p.adj)}" r="4" class="d2"/>` : '')).join('') : ''}${lo ? tag(lo, lo.obs, yo, 'd1', 0) : ''}${la ? tag(la, la.adj, ya, 'd2', 1) : ''}<line class="cross" y1="14" y2="${H - Bm}" style="opacity:0"/><rect class="hit" x="${L - 10}" y="0" width="${W - L - R + 20}" height="${H}" fill="transparent"/></svg>`;
    const hit = $('.hit', el), cr = $('.cross', el); hit.onpointermove = e => { const x = e.clientX - el.getBoundingClientRect().left; let i = 0; P.forEach((_, k) => { if (Math.abs(X(k) - x) < Math.abs(X(i) - x)) i = k; }); const p = P[i]; cr.setAttribute('x1', X(i)); cr.setAttribute('x2', X(i)); cr.style.opacity = 1; Tip.show(e.clientX, e.clientY, `<b>${p.n.date}</b><br>${p.obs == null ? 'Semnal insuficient' : `Observat ${f(p.obs)}/h<br>Ajustat ${f(p.adj)}/h`}${p.share != null ? `<br>Pe spate ${p0(p.share)}%` : ''}${S.j[p.n.key]?.tags.length ? '<br>' + S.j[p.n.key].tags.map(esc).join(', ') : ''}`); }; hit.onpointerleave = () => { cr.style.opacity = 0; Tip.hide(); }; scrub(hit);
  });
}

/* ---------- pieces ---------- */
const bars = (rows, max) => { max ||= Math.max(8, ...rows.map(r => r[1] || 0)) * 1.12; return `<div class="bars">${rows.map(([l, v, c, n]) => `<div class="bar"><span>${l}</span><i><b class="${c}" style="width:${(v || 0) / max * 100}%"></b></i><strong>${f(v)}<small>/h</small></strong>${n ? `<em>${n}</em>` : ''}</div>`).join('')}</div>`; };
const leg = (a, b) => `<div class="legend"><span><i class="s1"></i>${a}</span><span><i class="s2"></i>${b}</span></div>`;
const sgn = p => p == null ? '' : (p > 0 ? '+' : p < 0 ? '−' : '') + Math.abs(p) + '%';
// On phones and tablets the sidebar note is not visible, so pages with numbers say it themselves.
const simNote = () => S.set === 'demo' && /^(noaptea|pozitii|tendinte|rapoarte|asistent)$/.test(document.body.dataset.page) ? '<span class="simn"> · date simulate</span>' : '';
const head = (h, p, r = '') => `<header class="head"><div><h1>${h}</h1><p>${p}${simNote()}</p></div>${r}</header>`;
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
let tT; const toast = m => { let t = $('.toast') || document.body.appendChild(Object.assign(document.createElement('div'), { className: 'toast', role: 'status' })); t.textContent = m; t.classList.add('on'); clearTimeout(tT); tT = setTimeout(() => t.classList.remove('on'), 4200); };
const sureT = c => c.dir === 0 ? 'Diferența este mică.' : c.sure === 'scăzută' ? 'Din două nopți, diferența poate fi întâmplătoare.' : c.sure === 'medie' ? 'Două nopți sugerează o schimbare. Mai multe o pot confirma.' : 'Diferența este mult peste variația obișnuită dintre numere.';
const verdict = (c, b) => c.dir === 0 ? `La aceeași poziție, noaptea de ${b.date} este <b>aproape la fel</b>.` : `La aceeași poziție, noaptea de ${b.date} are ${c.pct == null ? 'scăderi, iar reperul nu are' : `<b>cu ${Math.abs(c.pct)}% mai ${c.dir > 0 ? 'multe' : 'puține'}</b> scăderi pe oră`}.`;
function posLab(el, a, b, L) {
  const more = L && (() => { const T = C1.trend(L, a.share), c = C1.compare(a, b); return T.clear && c.ok && T.dir === c.dir ? ` Dar aceeași direcție apare în ${T.used} nopți.` : ''; })() || '';
  const c0 = C1.compare(a, b); if (!c0.ok) { el.innerHTML = `<div class="card empty">${I('layers', 26)}<h3>Nopțile nu se pot compara</h3><p>${c0.reason}</p></div>`; return; }
  const n = p => a.rate[p] > 0 ? sgn(Math.round((b.rate[p] / a.rate[p] - 1) * 100)) : '', s0 = p0(a.share), mx = Math.max(a.rate.spate, b.rate.spate, a.rate.lateral, b.rate.lateral, 6) * 1.32;
  el.innerHTML = `<div class="lab"><div class="card"><h3>Rata în fiecare poziție</h3>${leg(a.date, b.date)}${bars([['Spate', a.rate.spate, 's1'], ['', b.rate.spate, 's2', n('spate')], ['Lateral', a.rate.lateral, 's1'], ['', b.rate.lateral, 's2', n('lateral')]], mx)}<p class="sm">Scăderi pe oră petrecută în acea poziție. Nu depind de cât ai stat pe spate.</p></div>
  <div class="card"><h3>Dacă ai fi dormit la fel</h3><label class="rng"><span>Timp pe spate în ambele nopți <output></output></span><input type="range" min="0" max="100" value="${s0}"></label><div class="res"></div><p class="verdict" aria-live="polite"></p><p class="sm sure"></p><div class="row"><button type="button" class="btn" data-s="${s0}">Ca pe ${a.short}</button><button type="button" class="btn" data-s="${p0(b.share)}">Ca pe ${b.short}</button><button type="button" class="btn" data-s="50">Jumătate</button></div></div></div>`;
  const r = $('input', el), go = () => { const v = +r.value, c = C1.compare(a, b, v === s0 ? a.share : v === p0(b.share) ? b.share : v / 100); r.style.setProperty('--v', v + '%'); $('output', el).textContent = v + '%'; $('.res', el).innerHTML = bars([[a.short, c.a, 's1'], [b.short, c.b, 's2']], mx); $('.verdict', el).innerHTML = verdict(c, b); $('.sure', el).textContent = sureT(c) + (c.sure === 'scăzută' ? more : ''); };
  r.oninput = go; $$('[data-s]', el).forEach(x => x.onclick = () => { r.value = x.dataset.s; go(); }); go();
}

/* ---------- cards: props checked, then rendered ---------- */
const Cards = {
  NightSummary: { props: { date: 'string', usableHours: 'number', drops: 'number', perHour: 'number' }, render: p => `<h4>Noaptea de ${esc(p.date)}</h4><div class="mini"><div><b>${f(p.perHour)}<small>/h</small></b><span>scăderi pe oră</span></div><div><b>${p.drops}</b><span>în total</span></div><div><b>${f(p.lowest)}%</b><span>minim estimat</span></div><div><b>${f(p.usableHours)}</b><span>ore utile</span></div></div>` },
  PositionCompare: { props: { dateA: 'string', dateB: 'string', rateA: 'object', rateB: 'object', adjustedA: 'number', adjustedB: 'number' }, render: p => `<h4>Aceeași poziție, două nopți</h4>${leg(esc(p.dateA), esc(p.dateB))}${bars([['Spate', p.rateA.spate, 's1'], ['', p.rateB.spate, 's2'], ['Lateral', p.rateA.lateral, 's1'], ['', p.rateB.lateral, 's2'], ['Ajustat', p.adjustedA, 's1'], ['', p.adjustedB, 's2']])}` },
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
