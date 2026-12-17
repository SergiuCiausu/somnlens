/* Writes the simulated nights, signal samples and journal of version 6 into data/.  node src/make_data.mjs
   Everything here is invented by this script. No recording of a real person is used. The same script always gives the same files. */
import fs from 'node:fs'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const rq = createRequire(import.meta.url), SL = rq('./demo-nights.cjs'), C = rq('./v6/core.js'), out = fileURLToPath(new URL('../data/', import.meta.url));
const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const r1 = x => Math.round(x * 10) / 10, r2 = x => Math.round(x * 100) / 100, p2 = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}:00`;
const save = (name, o) => fs.writeFileSync(out + name, '{\n' + Object.entries(o).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n}\n');

/* ---------- motion, as the GY-87 gives it ---------- */
// x, y and z are in g, from -2 to 2 with two decimals. Lying still, the axis that points up reads about 1.
const axis = g => r2(Math.max(-2, Math.min(2, g))) || 0;
const LIE = { spate: [0, .1, 1], 'stânga': [-1, .1, .15], dreapta: [1, .1, .15], 'față': [0, .1, -1], ridicat: [0, 1, .1] };
const tilt = (p, r) => { const v = LIE[p].map(a => a + (r() - .5) * .3), G = Math.hypot(...v); return Object.fromEntries(['x', 'y', 'z'].map((k, i) => [k, axis(v[i] / G)])); };

/* ---------- nights ---------- */
// Hours lying down per night. 2 and 15 December keep 6, because the 9 / 6 / 11.4 example is built on them.
const HOURS = [6, 6.4, 7.1, 5.5, 6.8, 7.4, 6, 5.2, 6.6, 7, 5.8, 6.3, 7.5, 6];
// [segment after which the person gets up, minutes]
const UP = [[3, 5], [2, 4], null, [3, 7], [2, 5], null, [2, 4], [3, 9], [2, 3], null, [3, 6], [2, 5], [3, 8], [3, 6]];
function base(i) {
  const t = SL.trend[i]; if (i === 0) return SL.A; if (i === 13) return SL.B;
  const H = HOURS[i], bh = Math.round(H * t.share * 20) / 20, sh = H - bh, nb = Math.round(t.back * bh), ns = Math.round(t.side * sh), a = Math.round(bh * 11) / 20;
  const r = SL.night({ seed: 100 + i, date: '', label: '', startMin: 0, segs: [{ p: 'stânga', h: sh / 3, n: Math.floor(ns / 3) }, { p: 'spate', h: a, n: Math.round(nb * a / bh) }, { p: 'dreapta', h: sh / 3, n: Math.floor(ns / 3) }, { p: 'spate', h: bh - a, n: nb - Math.round(nb * a / bh) }, { p: 'stânga', h: sh / 3, n: ns - 2 * Math.floor(ns / 3) }] });
  r.pos.forEach(g => { g.from = Math.round(g.from); g.to = Math.round(g.to); });
  if (i === 6) for (let k = 9000; k < 19800; k++) r.spo2[k] = r.hr[k] = NaN;      // a loose sensor
  return r;
}
// Out of bed for a few minutes: inserted between two positions, so no drop is cut.
function getUp(r, up, rand) {
  const o = { spo2: [...r.spo2], hr: [...r.hr], pos: r.pos.map(g => ({ p: g.p, from: g.from, to: g.to })) }; if (!up) return o;
  const at = o.pos[up[0] - 1].to, n = up[1] * 60; let w = 0; const ok = o.spo2[at - 1] === o.spo2[at - 1];
  const s = Array.from({ length: n }, () => ok ? 96.2 + (w = w * .96 + (rand() - .5) * .12) : NaN), h = Array.from({ length: n }, (_, k) => ok ? 60 + 12 * Math.min(1, k / 40, (n - k) / 60) + (rand() - .5) * 2 : NaN);
  o.spo2.splice(at, 0, ...s); o.hr.splice(at, 0, ...h);
  o.pos = o.pos.flatMap((g, k) => k < up[0] ? [g] : [...(k === up[0] ? [{ p: 'ridicat', from: at, to: at + n }] : []), { p: g.p, from: g.from + n, to: g.to + n }]); return o;
}
// Snoring: longer and louder on the back. It nearly stops while the oxygen falls and comes back loud with the first breaths.
function snoring(n, rand) {
  const level = new Float32Array(n.n), iv = [], add = (a, b, v) => b - a > 60 && iv.push({ from: Math.round(a), to: Math.round(b), v });
  for (const g of n.pos) {
    if (g.p === 'ridicat') continue; const back = g.p === 'spate'; let t = g.from + 240 + rand() * 420;
    while (t < g.to - 90) { const d = back ? 600 + rand() * 900 : 180 + rand() * 300; add(t, Math.min(g.to - 20, t + d), back ? .5 + rand() * .3 : .18 + rand() * .16); t += d + (back ? 150 + rand() * 260 : 1300 + rand() * 1700); }
  }
  // The deepest drops on the back happen inside snoring, so the Noaptea page has something to show.
  for (const e of [...n.events].filter(e => e.p === 'spate').sort((a, b) => a.min - b.min).slice(0, 6)) { const g = n.pos.find(g => e.at < g.to), x = iv.find(v => v.from < e.at + 90 && v.to > e.at - 150); if (x) { x.from = Math.max(g.from + 5, Math.min(x.from, e.at - 150)); x.to = Math.min(g.to - 5, Math.max(x.to, e.at + 90)); } else add(Math.max(g.from + 5, e.at - 260), Math.min(g.to - 5, e.at + 200), .6); }
  iv.sort((a, b) => a.from - b.from); for (let i = iv.length - 1; i > 0; i--) if (iv[i].from <= iv[i - 1].to + 30) { iv[i - 1].to = Math.max(iv[i - 1].to, iv[i].to); iv.splice(i, 1); }
  for (const v of iv) { let w = 0; for (let s = v.from; s < v.to; s++) { if (s % 6 === 0) w = w * .9 + (rand() - .5) * .12; level[s] = Math.max(.05, (v.v + w) * Math.min(1, .35 + (s - v.from) / 30, .35 + (v.to - s) / 30)); } }
  for (const e of n.events) for (let s = e.at - 28; s < e.at + 24; s++) if (level[s] > 0) level[s] = s < e.at + 2 ? .02 : Math.min(1, level[s] + .4 * (1 - (s - e.at) / 24));
  const L = Array.from(level, x => x ? x < .05 ? .02 : Math.round(x * 20) / 20 : 0);
  return { level: L, intervals: iv.map(v => { const x = L.slice(v.from, v.to); return { from: v.from, to: v.to, intensity: r2(x.reduce((a, b) => a + b, 0) / x.length), breathsPerMin: 13 + Math.floor(rand() * 4) }; }) };
}
// Talking in sleep: a few short episodes on four nights, in quiet moments away from drops and turns. Its own random numbers, so nothing else changes.
const TALKS = { 3: 2, 7: 1, 11: 3, 13: 1 };
function talking(n, snore, i) {
  const rand = rng(700 + i), iv = []; let tries = 0;
  while (iv.length < (TALKS[i] || 0) && tries++ < 5000) {
    const from = Math.floor(rand() * (n.n - 400)) + 200, to = from + 12 + Math.floor(rand() * 40), g = n.pos.find(g => from < g.to);
    if (g.p !== 'ridicat' && from > g.from + 60 && to < g.to - 60 && !snore.intervals.some(v => v.from < to + 60 && v.to > from - 60) && !n.events.some(e => e.start < to + 90 && e.end > from - 90) && !iv.some(v => v.from < to + 600 && v.to > from - 600)) iv.push({ from, to });
  }
  return { intervals: iv.sort((a, b) => a.from - b.from) };
}
const nul = (x, r) => x === x ? r(x) : null, recs = [];
for (let i = 0; i < 14; i++) {
  const rand = rng(900 + i), turnR = rng(500 + i), g = getUp(base(i), UP[i], rand), d = new Date(2026, 11, i + 2, 0, i === 0 ? 1405 : i === 13 ? 1420 : 1380 + (i * 17) % 50);
  const spo2 = g.spo2.map(x => nul(x, r1)), hr = g.hr.map(x => nul(x, Math.round)), f32 = a => Float32Array.from(a, x => x ?? NaN), n = C.analyse({ id: 'demo-' + i, start: +d, source: 'demo', spo2: f32(spo2), hr: f32(hr), snore: null, pos: g.pos });
  const snore = snoring(n, rand), key = C.key(+d), o = { version: 1, id: 'demo-' + i, simulated: true, start: iso(d), hz: 1, positions: g.pos.map(q => ({ p: q.p, from: q.from, to: q.to, ...tilt(q.p, turnR) })), snore, talk: talking(n, snore, i), spo2, hr };
  save(`nights/${key}.json`, o); recs.push([key, n, o]);
}

/* ---------- one-minute samples ---------- */
const waves = [], wave = (id, kind, title, about, o) => { save(`waves/${id}.json`, { version: 1, id, kind, title, about, simulated: true, seconds: 60, ...o }); waves.push(id); };
const N1 = recs[13][1], ev = [...N1.events].filter(e => e.p === 'spate').sort((a, b) => a.min - b.min)[0], turn = N1.pos[1].from;
const quiet = (() => { for (let s = 600; ; s++) if (!N1.events.some(e => e.start < s + 90 && e.end > s - 60)) return s; })();
const sensor = (from, edit) => { const ch = { red: [], ir: [], x: [], y: [], z: [] }, rand = rng(from); let i = 0; for (const l of C.board(N1, from, from + 60)) { let v = l.split(',').map(Number).slice(1); if (edit) v = edit(v, i++ / 50, rand); Object.values(ch).forEach((c, k) => c.push(k < 2 ? Math.round(v[k] / 10) * 10 : axis(v[k]))); } return { hz: 50, channels: ch }; };
wave('senzor-normal', 'sensor', 'Respirație liniștită', 'Pulsul se vede ca valuri regulate, iar mișcarea este aproape zero.', sensor(quiet));
wave('senzor-scadere', 'sensor', 'Scădere a oxigenului', 'Semnalul roșu crește față de infraroșu când oxigenul scade, apoi revine.', sensor(ev.at - 35));
wave('senzor-intoarcere', 'sensor', 'Întoarcere în somn', 'Axele de mișcare își schimbă nivelul: corpul trece pe altă parte.', sensor(turn - 30));
wave('senzor-miscare', 'sensor', 'Mișcare', 'Între secundele 20 și 40, mișcarea strică semnalul. Aplicația nu citește valori atunci.', sensor(quiet, (v, t, r) => t < 20 || t > 40 ? v : [[2600, 0], [3200, 1], [1.8, 2], [1.8, 3], [1.8, 4]].map(([m, k]) => v[k] + Math.round((r() - .5) * 16) / 16 * m)));
wave('senzor-desprins', 'sensor', 'Senzor desprins', 'Din secunda 25, clema nu mai atinge degetul și lumina nu se mai întoarce.', sensor(quiet, (v, t, r) => t < 25 ? v : [420 + r() * 60, 480 + r() * 60, v[2], v[3], v[4]]));
// Sound outline: each breath in is one rough burst, shaped by a loudness per second.
const audio = (seed, bpm, loud) => { const r = rng(seed), hz = 50, samples = []; for (let i = 0; i < 60 * hz; i++) { const t = i / hz, b = t * bpm / 60, q = b % 1, env = q < .42 ? Math.sin(Math.PI * q / .42) ** .7 : q > .55 && q < .75 ? .16 : .02; samples.push(r2(Math.round(Math.max(-1, Math.min(1, loud(t) * env * (.82 + .18 * Math.sin(b * 2.4)) * (i % 2 ? 1 : -1) * (.55 + .45 * r()))) * 16) / 16) || 0); } return { hz, breathsPerMin: bpm, samples }; };
wave('sunet-usor', 'audio', 'Sforăit ușor', 'Rafale mici și regulate, câte una la fiecare inspirație.', audio(1, 14, () => .32));
wave('sunet-puternic', 'audio', 'Sforăit puternic', 'Același ritm, dar cu rafale mult mai mari.', audio(2, 15, () => .92));
wave('sunet-pauza', 'audio', 'Pauză, apoi revenire', 'Sforăitul aproape dispare 25 de secunde, apoi revine brusc, mai tare.', audio(3, 15, t => t < 18 ? .6 : t < 43 ? .03 : Math.max(.6, 1 - (t - 43) / 20)));
wave('sunet-liniste', 'audio', 'Fără sforăit', 'Doar respirație abia auzită.', audio(4, 14, () => .05));

save('journal.json', { version: 1, simulated: true, entries: { '2026-12-15': { tags: ['Nas înfundat'], e: 4 }, '2026-12-13': { tags: ['Alcool'], e: 4 }, '2026-12-09': { tags: ['Masă târzie'], e: 3 } } });
save('index.json', { version: 1, simulated: true, note: 'Date inventate de src/make_data.mjs. Nicio înregistrare reală.', nights: recs.map(r => r[0]), waves });
for (const [k, n, o] of recs) console.log(k, 'lying', (o.spo2.length - o.positions.filter(g => g.p === 'ridicat').reduce((s, g) => s + g.to - g.from, 0)) / 3600, 'drops', n.events.length, 'odi', n.odi.toFixed(2), 'back', Math.round(n.share * 100) + '%', 'snore min', Math.round(o.snore.level.filter(x => x).length / 60), 'in', o.snore.intervals.length);
console.log(C.compare(recs[0][1], recs[13][1]), C.trend(recs.map(r => r[1]), recs[0][1].share).used);
