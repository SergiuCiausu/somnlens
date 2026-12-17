/* SomnLens engine. No DOM. All medical numbers come from here, never from the interface or the model. */
const Core = (() => {
  const Src = typeof Data !== 'undefined' ? Data : require('./nights.js');
  const RULE = { drop: 3, seconds: 10, baseline: 120, minUsable: 4, minStratum: .5, minPosition: 2 };
  const MO = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'];
  const p2 = n => String(n).padStart(2, '0');
  // A night belongs to the evening it started on.
  const eve = ms => { const d = new Date(ms); if (d.getHours() < 12) d.setDate(d.getDate() - 1); return d; };
  const key = ms => { const d = eve(ms); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
  const dateL = ms => { const d = eve(ms); return `${d.getDate()} ${MO[d.getMonth()]}`; };
  const dateS = ms => { const d = eve(ms); return `${d.getDate()} ${MO[d.getMonth()].slice(0, 3)}.`; };
  const clock = (n, s) => { const d = new Date(n.start + s * 1000); return p2(d.getHours()) + ':' + p2(d.getMinutes()); };

  function detect(x) {
    const out = [], n = x.length, w = new Float32Array(RULE.baseline + 1); let base = NaN, start = -1, ref = 0;
    for (let i = 0; i < n; i++) {
      if (i % 5 === 0) { let k = 0; for (let j = Math.max(0, i - RULE.baseline); j <= i; j++) if (x[j] === x[j]) w[k++] = x[j]; const v = w.subarray(0, k).sort(); base = k >= Math.min(30, i + 1) ? v[k >> 1] : NaN; }
      if (x[i] !== x[i]) { start = -1; continue; }           // contact lost: an unfinished drop is not counted
      if (start < 0) { if (x[i] <= base - RULE.drop) { start = i; ref = base; } }
      else if (x[i] > ref - RULE.drop) {
        if (i - start >= RULE.seconds) { let m = 101, at = start; for (let j = start; j < i; j++) if (x[j] < m) { m = x[j]; at = j; } out.push({ start, end: i, at, dur: i - start, min: m, depth: ref - m }); }
        start = -1;
      }
    }
    return out;
  }
  const stratum = p => p === 'spate' ? 'spate' : p === 'stânga' || p === 'dreapta' || p === 'față' ? 'lateral' : null;
  const posAt = (r, s) => (r.pos.find(g => s < g.to) || r.pos[r.pos.length - 1] || { p: 'necunoscut' }).p;

  function analyse(r) {
    const n = r.spo2.length, hours = { spate: 0, lateral: 0, other: 0 }, cnt = { spate: 0, lateral: 0, other: 0 }; let ok = 0, low = 0, min = 101, hs = 0, hn = 0;
    for (const g of r.pos) { const k = stratum(g.p) || 'other'; if (g.p === 'ridicat') continue; for (let i = g.from; i < Math.min(n, g.to); i++) if (r.spo2[i] === r.spo2[i]) { hours[k] += 1 / 3600; ok++; if (r.spo2[i] < 90) low++; if (r.spo2[i] < min) min = r.spo2[i]; } }
    for (const g of r.pos) if (g.p !== 'ridicat') for (let i = g.from; i < Math.min(n, g.to); i++) if (r.hr[i] === r.hr[i]) { hs += r.hr[i]; hn++; }
    const events = detect(r.spo2).map(e => { const p = posAt(r, e.at), pre = r.hr[Math.max(0, e.start - 10)]; let pk = 0; for (let j = e.at; j < Math.min(n, e.at + 40); j++) if (r.hr[j] > pk) pk = r.hr[j]; return { ...e, p, rise: pk && pre === pre ? Math.max(0, pk - pre) : null }; }).filter(e => e.p !== 'ridicat').map((e, i) => ({ ...e, i }));
    events.forEach(e => cnt[stratum(e.p) || 'other']++);
    for (const k in hours) hours[k] = Math.round(hours[k] * 3600) / 3600;
    const by = {}; for (const g of r.pos) { const o = by[g.p] ||= { s: 0, c: 0 }; for (let i = g.from; i < Math.min(n, g.to); i++) if (r.spo2[i] === r.spo2[i]) o.s++; } events.forEach(e => by[e.p] && by[e.p].c++);
    const usable = ok / 3600, known = hours.spate + hours.lateral;
    return { ...r, n, events, hours, cnt, by, usable, H: n / 3600, odi: usable ? events.length / usable : 0, rate: { spate: hours.spate ? cnt.spate / hours.spate : null, lateral: hours.lateral ? cnt.lateral / hours.lateral : null }, share: known ? hours.spate / known : null, low: low / 60, min: ok ? min : null, hrAvg: hn ? hs / hn : null, scored: usable >= RULE.minUsable, date: dateL(r.start), short: dateS(r.start), key: key(r.start) };
  }
  const adj = (n, s) => (s ? n.rate.spate * s : 0) + (s < 1 ? n.rate.lateral * (1 - s) : 0);
  const se = (n, s) => Math.sqrt(s * s * Math.max(1, n.cnt.spate) / n.hours.spate ** 2 + (1 - s) ** 2 * Math.max(1, n.cnt.lateral) / n.hours.lateral ** 2);
  function why(n) {
    if (!n.scored) return `Noaptea de ${n.date} are sub ${RULE.minUsable} ore cu semnal bun.`;
    if (n.share == null) return `Noaptea de ${n.date} nu are date despre poziție.`;
    if (n.hours.spate < RULE.minStratum) return `Noaptea de ${n.date} are sub 30 de minute pe spate, prea puțin pentru o rată.`;
    if (n.hours.lateral < RULE.minStratum) return `Noaptea de ${n.date} are sub 30 de minute pe o parte, prea puțin pentru o rată.`;
    return '';
  }
  // Two nights at the same position mix. Sure = how far the gap is from counting noise.
  function compare(a, b, share) {
    const reason = why(a) || why(b); if (reason) return { ok: false, reason };
    const s = share ?? a.share, x = adj(a, s), y = adj(b, s), z = Math.abs(y - x) / Math.hypot(se(a, s), se(b, s));
    const pc = x > 0 ? Math.round((y / x - 1) * 100) : null, oc = a.odi > 0 ? Math.round((b.odi / a.odi - 1) * 100) : null;
    return { ok: true, share: s, a: x, b: y, pct: pc, obsPct: oc, dir: pc == null ? (y > 0 ? 1 : 0) : pc >= 10 ? 1 : pc <= -10 ? -1 : 0, sure: z >= 2.5 ? 'ridicată' : z >= 1.6 ? 'medie' : 'scăzută' };
  }
  function trend(nights, share) {
    const t0 = nights.length ? nights[0].start : 0;
    const pts = nights.map(n => ({ n, day: Math.round((n.start - t0) / 864e5), obs: n.scored ? n.odi : null, adj: why(n) || share == null ? null : adj(n, share), share: n.share }));
    const v = pts.filter(p => p.adj != null); let slope = null, clear = false;
    if (v.length >= 5) { const mx = v.reduce((s, p) => s + p.day, 0) / v.length, my = v.reduce((s, p) => s + p.adj, 0) / v.length, sx = v.reduce((s, p) => s + (p.day - mx) ** 2, 0); if (sx) { slope = v.reduce((s, p) => s + (p.day - mx) * (p.adj - my), 0) / sx; const rs = v.reduce((s, p) => s + (p.adj - my - slope * (p.day - mx)) ** 2, 0), e = Math.sqrt(rs / (v.length - 2) / sx); clear = Math.abs(slope) > 3 * e && Math.abs(slope) * 7 > .5; } }
    return { pts, slope, clear, dir: clear ? Math.sign(slope) : 0, used: v.length };
  }

  /* ---------- positions over many nights: drops and hours are added up first, so a short stretch never weighs as much as a long one ---------- */
  const pool = (h, c) => ({ h, c, rate: h ? c / h : null, enough: h >= RULE.minPosition });
  const sum = (L, g) => pool(L.reduce((s, n) => s + g(n)[0], 0), L.reduce((s, n) => s + g(n)[1], 0));
  // A gap is clear when it is far above counting noise and at least 30%.
  const gap = (x, y) => { const a = x.rate, b = y.rate, z = Math.abs(a - b) / Math.sqrt(Math.max(1, x.c) / x.h ** 2 + Math.max(1, y.c) / y.h ** 2); return { a, b, clear: z >= 2.5 && Math.max(a, b) >= 1.3 * Math.min(a, b) }; };
  function positions(nights) {
    const used = nights.filter(n => n.scored && n.share != null), st = (L, k) => sum(L, n => [n.hours[k], n.cnt[k]]), back = st(used, 'spate'), side = st(used, 'lateral'), by = {};
    for (const p of ['spate', 'stânga', 'dreapta', 'față']) by[p] = sum(used, n => { const o = n.by?.[p], sure = p === 'spate' || p === 'față' || (n.sides ?? n.source !== 'sensor'); return o && sure ? [o.s / 3600, o.c] : [0, 0]; });
    const ready = back.enough && side.enough, g = ready ? gap(back, side) : null, dir = g?.clear ? Math.sign(back.rate - side.rate) : 0, lo = ready ? Math.min(back.rate, side.rate) : 0;
    let change = null;
    if (used.length >= 10) {
      const A = used.slice(0, 5), B = used.slice(-5), q = [A, B].map(L => ({ b: st(L, 'spate'), s: st(L, 'lateral'), o: sum(L, n => [n.usable, n.events?.length ?? n.drops]) }));
      // The direction comes from all comparable nights at one position mix. It is only said when both positions moved the same way.
      if (q.every(x => x.b.enough && x.s.enough)) { const ref = used.find(n => !why(n)), t = trend(used, ref ? ref.share : null), k = t.dir && Math.sign(q[1].b.rate - q[0].b.rate) === t.dir && Math.sign(q[1].s.rate - q[0].s.rate) === t.dir ? t.dir : 0; change = { first: A, last: B, back: q.map(x => x.b.rate), side: q.map(x => x.s.rate), avg: q.map(x => x.o.rate), share: q.map(x => x.b.h / (x.b.h + x.s.h)), dir: k, nights: t.used }; }
    }
    return { used, back, side, by, ready, dir, ratio: dir && lo ? Math.max(back.rate, side.rate) / lo : null, change };
  }

  /* ---------- raw sensor lines: ms,red,ir,x,y,z ----------
     The GY-87 sends x, y, z in g, from -2 to 2 with two decimals. Only direction and relative change are used, so raw MPU6050 counts work too.
     Three zeros mean the motion sensor doesn't answer. */
  function Proc(opt = {}) {
    let win = [], last = null, off = 0, sec = -1, lines = 0, bad = 0; const spo2 = [], hr = [], pos = [], cal = opt.cal || [0, 0, 1], unit = v => { const g = Math.hypot(...v) || 1; return v.map(x => x / g); };
    // With the chest direction saved on the left side too, the board can sit on the chest at any angle.
    const left = opt.side && (() => { const z = unit(cal), k = opt.side.reduce((s, v, i) => s + v * z[i], 0); return unit(opt.side.map((v, i) => v - k * z[i])); })(), up = left && [cal[1] * left[2] - cal[2] * left[1], cal[2] * left[0] - cal[0] * left[2], cal[0] * left[1] - cal[1] * left[0]]; let live = { contact: 'none' };
    const mean = (a, k) => { let s = 0; for (const x of a) s += x[k]; return s / a.length; };
    function second() {
      const w = win, n = w.length, dur = n > 1 ? w[n - 1][0] - w[0][0] : 0; let o = NaN, h = NaN, p = 'necunoscut', c = 'none';
      if (n > 20 && dur > 2) {
        const fs = (n - 1) / dur, R = mean(w, 1), IR = mean(w, 2), g = [mean(w, 3), mean(w, 4), mean(w, 5)], G = Math.hypot(...g);
        if (G > 0) { const d = g.map(v => v / G), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], z = dot(d, cal), y = up ? dot(d, up) : d[1], x = left ? -dot(d, left) : dot(d, [cal[2], 0, -cal[0]]); const m = Math.max(Math.abs(z), Math.abs(y), Math.abs(x)); p = m === Math.abs(z) ? (z > 0 ? 'spate' : 'față') : m === Math.abs(y) ? 'ridicat' : x < 0 ? 'stânga' : 'dreapta'; live.g = d; }
        const mag = w.map(s => Math.hypot(s[3], s[4], s[5])), mm = mag.reduce((a, b) => a + b, 0) / n, mv = mm ? Math.sqrt(mag.reduce((a, b) => a + (b - mm) ** 2, 0) / n) / mm : 0;
        const k = Math.max(2, Math.round(fs * .4)), hp = j => { const cs = [0]; for (const s of w) cs.push(cs[cs.length - 1] + s[j]); return w.map((s, i) => { const a = Math.max(0, i - k), b = Math.min(n, i + k + 1); return s[j] - (cs[b] - cs[a]) / (b - a); }).slice(k, n - k); };
        const r = hp(1), q = hp(2), rms = a => Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length), ar = rms(r), ai = rms(q), pi = ai / IR;
        if (IR < (opt.minIR ?? 20000)) c = 'none'; else if (mv > .12) c = 'motion'; else if (!(pi > .0003 && pi < .08)) c = 'weak'; else {
          const ac = L => { let s = 0, a = 0, b = 0; for (let i = L; i < q.length; i++) { s += q[i] * q[i - L]; a += q[i] ** 2; b += q[i - L] ** 2; } return s / Math.sqrt(a * b || 1); };
          const lo = Math.floor(fs * .33), hi = Math.min(q.length >> 1, Math.ceil(fs * 1.5)), v = []; for (let L = lo; L <= hi; L++) v.push(ac(L)); const mx = Math.max(...v); let bi = -1; for (let i = 1; i < v.length - 1; i++) if (v[i] >= v[i - 1] && v[i] >= v[i + 1] && v[i] > mx * .88) { bi = i; break; }
          if (bi > 0 && v[bi] > .5) { const D = v[bi - 1] - 2 * v[bi] + v[bi + 1], L = lo + bi + (D ? .5 * (v[bi - 1] - v[bi + 1]) / D : 0); h = 60 * fs / L; const ratio = (ar / R) / (ai / IR); o = Math.max(60, Math.min(100, 110 - 25 * ratio)); c = 'ok'; } else c = 'weak';
        }
        live.fs = fs;
      }
      spo2.push(o); hr.push(h); pos.push(p); live = { ...live, contact: c, spo2: o, hr: h, pos: p, sec: spo2.length };
    }
    return {
      push(line, wall) {
        const v = line.trim().split(/[,;\t ]+/).map(Number); if (v.length !== 6 || v.some(x => !Number.isFinite(x))) { if (line.trim()) bad++; return false; }
        lines++; if (last != null && v[0] < last.ms - 1000) off = last.t + Math.max(0, wall != null && last.wall != null ? (wall - last.wall) / 1000 : 0) - v[0] / 1000; else if (last == null) off = -v[0] / 1000;
        const t = off + v[0] / 1000; last = { ms: v[0], t, wall }; v[0] = t; const s = Math.floor(t); if (s - sec > 43200) return false;
        while (sec < s) { if (sec >= 0) { if (win.length && win[win.length - 1][0] < sec - .5) win = []; second(); } sec++; while (win.length && win[0][0] < sec - 5) win.shift(); }
        win.push(v); return true;
      },
      get live() { return live; }, get stats() { return { lines, bad, fs: live.fs }; }, get win() { return win; },
      record(start, source) { const n = spo2.length, sm = new Float32Array(n); for (let i = 0; i < n; i++) { const a = spo2.slice(Math.max(0, i - 2), i + 3).filter(x => x === x).sort((a, b) => a - b); sm[i] = spo2[i] === spo2[i] ? a[a.length >> 1] : NaN; } return { start, source, spo2: sm, hr: Float32Array.from(hr), snore: null, pos: segs(pos), sides: !!left }; }
    };
  }
  function segs(p, short = 20) { let o = []; p.forEach((v, i) => { const l = o[o.length - 1]; if (l && l.p === v) l.to = i + 1; else o.push({ p: v, from: i, to: i + 1 }); }); const r = []; for (const g of o) { const l = r[r.length - 1]; if (l && (l.p === g.p || g.to - g.from < short)) l.to = g.to; else if (l && l.to - l.from < short && r.length === 1) { r[0] = { p: g.p, from: 0, to: g.to }; } else r.push({ ...g }); } return r; }

  /* A board that prints what the real one should, built from a known night. Used for tests and the labelled simulation. */
  function* board(n, from = 0, to = n.n, fs = 50) {
    let ph = 0, ms = 0; const G = { spate: [0, 0, 1], 'stânga': [-1, 0, 0], dreapta: [1, 0, 0], 'față': [0, 0, -1], ridicat: [0, 1, 0] };
    for (let i = from * fs; i < to * fs; i++) { const s = Math.min(n.n - 1, i / fs | 0), g = G[posAt(n, s)], h = n.hr[s], o = n.spo2[s]; ph += h / 60 / fs; const f = ph % 1, b = Math.exp(-(((f - .2) / .1) ** 2)) + .35 * Math.exp(-(((f - .5) / .12) ** 2)), R = (110 - o) / 25, nz = Math.sin(i * 12.9898) * 6; yield `${Math.round(ms)},${Math.round(90000 * (1 - .012 * R * b) + nz)},${Math.round(120000 * (1 - .012 * b) + nz)},${g.map((a, k) => (a + (k === 2 ? Math.sin(i / fs * 1.5) * .0055 : 0)).toFixed(2).replace('-0.00', '0.00')).join()}`; ms += 1000 / fs; }
  }

  /* ---------- import ---------- */
  const POS = { spate: 'spate', back: 'spate', supine: 'spate', stanga: 'stânga', left: 'stânga', dreapta: 'dreapta', right: 'dreapta', fata: 'față', front: 'față', prone: 'față', burta: 'față', ridicat: 'ridicat', upright: 'ridicat' };
  const plain = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/["']/g, '').trim();
  function importCSV(text, fallbackStart) {
    const L = text.replace(/^﻿/, '').split(/\r?\n/).filter(x => x.trim() && !x.startsWith('#')); if (L.length < 3) throw Error('Fișierul este gol sau are mai puțin de trei rânduri.');
    const sep = ['\t', ';', ','].map(c => [c, L[1].split(c).length]).sort((a, b) => b[1] - a[1])[0][0], head = L[0].split(sep).map(plain), hasHead = head.some(h => /[a-z]{2}/.test(h) && !/^\d/.test(h));
    const iRed = head.findIndex(h => h === 'red' || h === 'rosu'), cols = L[1].split(sep).length;
    if (iRed >= 0 || (!hasHead && cols === 6)) {
      const p = Proc(); for (let i = hasHead ? 1 : 0; i < L.length; i++) p.push(L[i]); const r = p.record(fallbackStart, 'import'); if (r.spo2.length < 60) throw Error('Semnalul brut are sub un minut de date citibile.');
      return { rec: r, skipped: p.stats.bad, kind: 'semnal brut' };
    }
    const find = re => head.findIndex(h => re.test(h)), io = find(/spo2|oxig|oxyg|satur/), ih = find(/puls|\bhr\b|bpm|heart|^pr\b/), it = find(/time|timp|ora|date|data|second|^s$|^t$/), ip = find(/pozi|posi/);
    if (io < 0) throw Error('Nu găsesc o coloană cu oxigenul. Numele ei trebuie să conțină „SpO2” sau „oxygen”.');
    const num = s => { const v = parseFloat(String(s ?? '').replace(/["%\s]/g, '').replace(',', '.')); return Number.isFinite(v) ? v : NaN; };
    let t0 = null, start = fallbackStart, skipped = 0, prev = -1, add = 0; const rows = [];
    for (let i = 1; i < L.length; i++) {
      const c = L[i].split(sep); if (c.length < head.length - 1) { skipped++; continue; } let t = i - 1;
      if (it >= 0) { const s = c[it].replace(/"/g, '').trim(), m = s.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/); if (m && /\d{4}/.test(s)) { const D = s.match(/(\d{4})-(\d{2})-(\d{2})/) || (x => x && [0, x[3], x[2], x[1]])(s.match(/(\d{2})[./](\d{2})[./](\d{4})/)); if (!D) { skipped++; continue; } const ms = +new Date(+D[1], D[2] - 1, +D[3], +m[1], +m[2], +(m[3] || 0)); if (t0 == null) { t0 = ms; start = ms; } t = (ms - t0) / 1000; } else if (m) { const q = +m[1] * 3600 + +m[2] * 60 + +(m[3] || 0); if (t0 == null) { t0 = q; const d = new Date(fallbackStart); d.setHours(+m[1], +m[2], +(m[3] || 0), 0); start = +d; } if (q + add - t0 < prev - 43200) add += 86400; t = q + add - t0; } else { const q = num(s); if (q !== q) { skipped++; continue; } if (t0 == null) t0 = q; t = q - t0; } }
      if (t < prev || t > 57600) { skipped++; continue; } prev = t; rows.push([t, num(c[io]), ih >= 0 ? num(c[ih]) : NaN, ip >= 0 ? POS[plain(c[ip] || '')] || 'necunoscut' : 'necunoscut']);
    }
    if (rows.length < 2) throw Error('Nu am putut citi ora din fișier. Folosește secunde sau HH:MM:SS.');
    const n = Math.floor(rows[rows.length - 1][0]) + 1; if (n < 60) throw Error('Înregistrarea are sub un minut.');
    const d = rows.slice(1).map((r, i) => r[0] - rows[i][0]).sort((a, b) => a - b), step = Math.max(1, d[d.length >> 1]); if (step > 10) throw Error(`Există o valoare la fiecare ${Math.round(step)} secunde. Pentru scăderi este nevoie de cel mult 10 secunde.`);
    const spo2 = new Float32Array(n).fill(NaN), hr = new Float32Array(n).fill(NaN), pos = Array(n).fill(null);
    for (const [t, o, h, p] of rows) for (let k = 0; k < step; k++) { const i = Math.floor(t) + k; if (i < n) { spo2[i] = o >= 50 && o <= 100 ? o : NaN; hr[i] = h >= 25 && h <= 220 ? h : NaN; pos[i] = p; } }
    let lp = 'necunoscut'; for (let i = 0; i < n; i++) pos[i] ? lp = pos[i] : pos[i] = lp;
    if (!spo2.some(x => x === x)) throw Error('Coloana cu oxigenul nu are valori între 50 și 100.');
    return { rec: { start, source: 'import', spo2, hr, snore: null, pos: segs(pos, 1) }, skipped, kind: 'valori pe secundă' };
  }
  function toCSV(n) { const o = ['timp,spo2,puls,pozitie'], d = s => { const x = new Date(n.start + s * 1000); return `${x.getFullYear()}-${p2(x.getMonth() + 1)}-${p2(x.getDate())} ${p2(x.getHours())}:${p2(x.getMinutes())}:${p2(x.getSeconds())}`; }; for (let i = 0; i < n.n; i++) o.push(`${d(i)},${n.spo2[i] === n.spo2[i] ? n.spo2[i].toFixed(1) : ''},${n.hr[i] === n.hr[i] ? n.hr[i].toFixed(0) : ''},${posAt(n, i)}`); return o.join('\n'); }

  // The simulated nights of data/nights, one JSON file each.
  const fl = a => Float32Array.from(a, x => x ?? NaN);
  const rec = o => ({ start: +new Date(o.start), spo2: fl(o.spo2), hr: fl(o.hr), snore: o.snore ? fl(o.snore.level) : null, snoreIv: o.snore?.intervals ?? null, talk: o.talk?.intervals ?? null, pos: o.positions.map(g => ({ ...g })) });
  const demo = () => Src.nights.map(o => ({ id: o.id, source: 'demo', ...rec(o) }));
  function importJSON(text) {
    let o; try { o = JSON.parse(text); } catch { throw Error('Fișierul JSON nu este scris corect.'); }
    const no = m => { throw Error(`Fișierul JSON nu are formatul unei nopți: ${m}.`); }, n = o?.spo2?.length;
    if (o?.version !== 1) no('lipsește versiunea 1'); if (!Array.isArray(o.spo2) || !Array.isArray(o.hr) || o.hr.length !== n) no('oxigenul și pulsul trebuie să aibă la fel de multe valori'); if (n < 60 || n > 57600) no('durata trebuie să fie între un minut și 16 ore');
    if (!(+new Date(o.start) > 0)) no('ora de început nu se poate citi'); const num = (a, lo, hi) => a.map(x => typeof x === 'number' && x >= lo && x <= hi ? x : null);
    let t = 0; const P = Array.isArray(o.positions) ? o.positions : []; for (const g of P) { if (g?.from !== t || !(g.to > t) || !Object.values(POS).concat('necunoscut').includes(g.p)) no('pozițiile trebuie să se lege una de alta'); t = g.to; } if (P.length && t !== n) no('pozițiile nu acoperă toată noaptea');
    const sn = o.snore, iv = sn?.intervals; if (sn && (!Array.isArray(sn.level) || sn.level.length !== n || !Array.isArray(iv) || iv.some(v => !(v?.from >= 0 && v.to > v.from && v.to <= n && v.breathsPerMin > 0)))) no('sforăitul nu se potrivește cu durata nopții');
    const tk = o.talk?.intervals; if (o.talk && (!Array.isArray(tk) || tk.some(v => !(v?.from >= 0 && v.to > v.from && v.to <= n)))) no('vorbitul în somn nu se potrivește cu durata nopții');
    const clean = { talk: tk ? { intervals: tk.map(v => ({ from: v.from, to: v.to })) } : null, start: o.start, spo2: num(o.spo2, 50, 100), hr: num(o.hr, 25, 220), positions: P.length ? P.map(g => ({ p: g.p, from: g.from, to: g.to })) : [{ p: 'necunoscut', from: 0, to: n }], snore: sn ? { level: num(sn.level, 0, 1).map(x => x ?? 0), intervals: iv.map(v => ({ from: v.from, to: v.to, intensity: +v.intensity || 0, breathsPerMin: +v.breathsPerMin })) } : null };
    if (!clean.spo2.some(x => x != null)) no('oxigenul nu are valori între 50 și 100');
    return { rec: { source: 'import', ...(o.simulated ? { name: 'Noapte simulată' } : {}), ...rec(clean) }, skipped: 0, kind: 'JSON SomnLens' };
  }

  // The night in a few numbers. Only the time lying down counts: the sensors can't tell sleep from rest.
  function overview(n) {
    const lie = n.pos.filter(g => g.p !== 'ridicat' && g.from < n.n), sec = L => L.reduce((s, g) => s + Math.min(n.n, g.to) - g.from, 0), pos = {}; for (const g of lie) pos[g.p] = (pos[g.p] || 0) + Math.min(n.n, g.to) - g.from;
    const st = a => { let mx = null, mn = null, s = 0, k = 0; for (const g of lie) for (let i = g.from; i < Math.min(n.n, g.to); i++) { const v = a[i]; if (v !== v) continue; s += v; k++; if (!mx || v > mx.v) mx = { v, at: i }; if (!mn || v < mn.v) mn = { v, at: i }; } return { avg: k ? s / k : null, max: mx, min: mn }; };
    const jp = n.events.reduce((m, e) => e.rise > (m?.rise ?? 0) ? e : m, null), from = lie[0]?.from ?? 0, to = lie.length ? Math.min(n.n, lie[lie.length - 1].to) : n.n;
    let snore = null; if (n.snore) { const on = k => { let s = 0, t = 0; for (const g of lie) if (k === 'all' || stratum(g.p) === k) for (let i = g.from; i < Math.min(n.n, g.to); i++) { t++; if (n.snore[i] > 0) s++; } return [s, t]; }, sh = k => { const [s, t] = on(k); return t ? s / t : null; }; snore = { secs: on('all')[0], back: sh('spate'), side: sh('lateral'), loud: (n.snoreIv || []).reduce((m, v) => v.intensity > (m?.intensity ?? 0) ? v : m, null) }; }
    return { sleep: sec(lie), up: n.pos.filter(g => g.p === 'ridicat' && g.from > from && g.to < to).reduce((s, g) => s + g.to - g.from, 0), from, to, pos, hr: { ...st(n.hr), jump: jp && { v: jp.rise, at: jp.at } }, o2: st(n.spo2), snore };
  }
  /* ---------- sounds and sleeper profiles ----------
     The limits are product choices, not medical ones. */
  const PROFILE = { position: .55, side: .55, snore: .1, talks: 2, hours: 4, nights: 3 };
  const heard = new WeakMap(), part = () => ({ sec: 0, snore: 0, talk: 0, quiet: 0 });
  // Seconds of snoring, talking and quiet while lying down, in total and per position. Without sound data only `sec` is filled.
  function sounds(n) {
    if (heard.has(n)) return heard.get(n);
    const o = { ...part(), known: 0, talks: 0, measured: !!n.snore, sides: n.sides ?? n.source !== 'sensor', pos: {} }, tk = n.talk || [], T = new Uint8Array(n.n); for (const v of tk) T.fill(1, Math.floor(v.from), Math.ceil(v.to));
    for (const g of n.pos) {
      if (g.p === 'ridicat') continue; const p = !o.sides && (g.p === 'stânga' || g.p === 'dreapta') ? 'lateral' : g.p, to = Math.min(n.n, g.to), q = o.pos[p] ||= part();
      for (let i = g.from; i < to; i++) { q.sec++; o.sec++; if (o.measured) { const k = n.snore[i] > 0 ? 'snore' : T[i] ? 'talk' : 'quiet'; q[k]++; o[k]++; } } if (p !== 'necunoscut') o.known += Math.max(0, to - g.from);
      if (o.measured) o.talks += tk.filter(v => v.from >= g.from && v.from < to).length;
    }
    heard.set(n, o); return o;
  }
  const merge = L => L.reduce((a, s) => { for (const k of ['sec', 'snore', 'talk', 'quiet', 'known', 'talks']) a[k] += s[k]; for (const p in s.pos) { const q = a.pos[p] ||= part(); for (const k in q) q[k] += s.pos[p][k]; } return a; }, { ...part(), known: 0, talks: 0, pos: {} });
  // One position and one sound for a group of nights, or null when no night has enough data. `sound` is null when it was not measured.
  function profile(nights) {
    const U = nights.map(sounds).filter(s => s.known >= PROFILE.hours * 3600); if (!U.length) return null;
    const a = merge(U), M = U.filter(s => s.measured), m = merge(M), at = p => a.pos[p]?.sec || 0, l = at('stânga'), r = at('dreapta'), side = l + r + at('lateral'), big = x => x / a.known >= PROFILE.position;
    const position = big(at('spate')) ? 'spate' : big(side) ? at('lateral') ? 'lateral' : l / side >= PROFILE.side ? 'stânga' : r / side >= PROFILE.side ? 'dreapta' : 'ambele' : big(at('față')) ? 'față' : 'mixt';
    const sn = M.length && m.snore / m.sec >= PROFILE.snore, tk = M.length && m.talks / M.length >= PROFILE.talks, sound = !M.length ? null : sn && tk ? 'ambele' : sn ? 'sforait' : tk ? 'vorbit' : 'liniste';
    return { position, sound, nights: U.length, provisional: U.length < PROFILE.nights };
  }
  // The 7 evenings that end `back` weeks before the evening of night n. Evenings without a recording stay empty.
  function week(nights, n, back = 0) {
    const day = k => Date.UTC(+k.slice(0, 4), k.slice(5, 7) - 1, +k.slice(8)) / 864e5, d1 = day(n.key) - 7 * back, L = nights.filter(x => { const d = day(x.key); return d > d1 - 7 && d <= d1; }), M = L.map(sounds).filter(s => s.measured);
    return { nights: L, days: Array.from({ length: 7 }, (_, i) => ({ day: new Date((d1 - 6 + i) * 864e5).getUTCDate(), n: L.findLast(x => day(x.key) === d1 - 6 + i) || null })), evenings: new Set(L.map(x => x.key)).size, measured: M.length, sum: M.length ? merge(M) : null };
  }
  // Loudness for each of k bars. Over a long stretch a bar is the average of its time; close up, every breath is one burst.
  function sound(n, from, to, k) {
    const st = (to - from) / k, iv = n.snoreIv || [], hash = i => { const x = Math.sin(i * 78.233 + 4.1) * 43758.5453; return x - Math.floor(x); };
    return Array.from({ length: k }, (_, i) => {
      const a = from + i * st, b = a + st, jit = .78 + .22 * hash(Math.round(a * 4)), lv = s => n.snore[Math.max(0, Math.min(n.n - 1, Math.floor(s)))] || 0;
      if (st > 2) { let s = 0, c = 0; for (let x = Math.floor(a); x < Math.max(Math.floor(a) + 1, b) && x < n.n; x++, c++) s += n.snore[x] || 0; return c ? Math.min(1, s / c * jit) : 0; }
      let top = 0; for (let j = 0; j < 5; j++) {                  // the loudest moment inside the bar, so no burst falls between two bars
        const t = a + (j + .5) / 5 * st, v = iv.find(v => t >= v.from && t < v.to); if (!v) continue;
        const p = (t - v.from) * v.breathsPerMin / 60, q = p % 1, env = q < .42 ? Math.sin(Math.PI * q / .42) ** .7 : q > .55 && q < .75 ? .14 : .02; top = Math.max(top, lv(t) * env * (.8 + .2 * hash(Math.floor(p))));
      }
      return Math.min(1, top * jit);
    });
  }
  // The 3D landscape's JSON: the lowest oxygen in each minute, null without signal. Only for drawing, never for rates.
  function scene(n) {
    const d = new Date(n.start), v = [], g = [...n.spo2].filter(x => x === x).sort((a, b) => a - b), r = x => Math.round(x * 10) / 10;
    for (let i = 0; i < n.n; i += 60) { let m = null; for (let j = i; j < Math.min(n.n, i + 60); j++) if (n.spo2[j] === n.spo2[j] && (m == null || n.spo2[j] < m)) m = n.spo2[j]; v.push(m == null ? null : r(m)); }
    return { id: n.id, start: `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`, source: n.source, scored: n.scored, usableHours: r(n.usable), usual: g.length ? r(g[g.length >> 1]) : null, spo2: v, pos: n.pos.map(s => [Math.round(s.from / 6) / 10, Math.round(s.to / 6) / 10, s.p]), drops: n.events.map(e => [e.at, e.dur, r(e.min)]) };
  }
  const top = (n, k = 4, p) => n.events.filter(e => !p || stratum(e.p) === p).sort((a, b) => a.min - b.min).slice(0, k).map(e => ({ time: clock(n, e.at), position: e.p, min: Math.round(e.min), seconds: e.dur }));
  const r1 = x => x == null ? null : Math.round(x * 10) / 10;
  const brief = n => ({ id: n.id, date: n.date, usableHours: r1(n.usable), totalHours: r1(n.H), scored: n.scored, drops: n.events.length, perHour: r1(n.odi), backPercent: n.share == null ? null : Math.round(n.share * 100), backRate: r1(n.rate.spate), sideRate: r1(n.rate.lateral), lowest: n.min == null ? null : Math.round(n.min), minutesBelow90: r1(n.low), pulse: n.hrAvg == null ? null : Math.round(n.hrAvg) });
  return { RULE, detect, analyse, adj, compare, trend, positions, gap, why, scene, Proc, board, importCSV, importJSON, toCSV, demo, PROFILE, sounds, profile, week, overview, sound, top, brief, posAt, stratum, clock, dateL, dateS, key, segs, r1 };
})();
if (typeof module !== 'undefined') module.exports = Core;
